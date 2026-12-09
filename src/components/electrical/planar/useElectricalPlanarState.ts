import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Connection,
  Edge,
  EdgeChange,
  Node,
  NodeChange,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges
} from '@xyflow/react';
import { useSolar } from '../../../context/SolarContext';
import { dbGet, dbSet } from '../../../data/db';
import {
  ElectricalCatalogTemplate,
  ElectricalEdgeData,
  ElectricalEdgeStyle,
  ElectricalNodeData,
  POLARITY_META
} from '../../../types/electricalPlanar';
import {
  buildApplianceTemplate,
  buildSolarPanelDataFromPreset,
  buildSolarPanelPorts,
  buildSystemFixedTemplates,
  getDefaultHoursForCatalogId,
  isSchematicConsumerNode,
  matchesApplianceForSchematicNode,
  templateToNodeData
} from '../../../utils/electricalCatalog';
import {
  recalculateDiagramEdges,
  syncElectricalProtectionNodes,
  validateElectricalConnection
} from '../../../utils/electricalCalculations';
import {
  STORAGE_KEY_CUSTOM_TPL,
  STORAGE_KEY_DIAGRAM,
  SavedDiagramState,
  normalizeBusbarNode,
  normalizeSolarPanelNode,
  normalizeSwitchNode,
  normalizeUsinaNode,
  normalizeB2bNode
} from './planarNodeNormalizers';
import { useDiagramHistoryAndClipboard } from '../../../hooks/useDiagramHistoryAndClipboard';

export function useElectricalPlanarState() {
  const {
    energyStats,
    b2bCharger,
    usinaCharger,
    airConditioner,
    starlinkMini,
    tvMonitor,
    cabinFans,
    appliances,
    panelPresets,
    activePanelPreset,
    activeBatteryPreset,
    activeMpptPreset,
    activeB2bPreset,
    activeWaterPumpPreset,
    activeInverterPreset,
    activeFridgePreset,
    addAppliance,
    flashToast
  } = useSolar();

  const [nodes, setNodes] = useState<Node<ElectricalNodeData>[]>([]);
  const [edges, setEdges] = useState<Edge<ElectricalEdgeData>[]>([]);
  const [edgeStyle, setEdgeStyle] = useState<ElectricalEdgeStyle>('smoothstep');
  const [iconScale, setIconScale] = useState<number>(1);
  const [customTemplates, setCustomTemplates] = useState<ElectricalCatalogTemplate[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [toolMode, setToolMode] = useState<'pan' | 'select'>('pan');
  const [isSpaceDown, setIsSpaceDown] = useState(false);
  const [isGridSnapEnabled, setIsGridSnapEnabled] = useState(true);

  // Carrega diagrama e modelos customizados salvos no IndexedDB (e recarrega ao importar JSON)
  useEffect(() => {
    let mounted = true;
    const loadFromDb = async () => {
      try {
        const saved = await dbGet<SavedDiagramState>(STORAGE_KEY_DIAGRAM);
        if (mounted && saved && Array.isArray(saved.nodes) && Array.isArray(saved.edges)) {
          const style = saved.edgeStyle || 'smoothstep';
          setEdgeStyle(style);
          if (typeof saved.iconScale === 'number' && saved.iconScale >= 0.8 && saved.iconScale <= 2.5) {
            setIconScale(saved.iconScale);
          }
          const styledEdges = saved.edges.map((e) => ({
            ...e,
            type: 'wire',
            data: { ...(e.data as ElectricalEdgeData), edgeStyle: style }
          }));
          const normalizedNodes = saved.nodes.map((n) =>
            normalizeSolarPanelNode(
              normalizeSwitchNode(normalizeB2bNode(normalizeUsinaNode(normalizeBusbarNode(n, styledEdges))))
            )
          );
          const recalc = recalculateDiagramEdges(normalizedNodes, styledEdges);
          const syncedNodes = syncElectricalProtectionNodes(normalizedNodes, recalc);
          setNodes(syncedNodes);
          setEdges(recalc);
        }

        const savedCustom = await dbGet<ElectricalCatalogTemplate[]>(STORAGE_KEY_CUSTOM_TPL);
        if (mounted && Array.isArray(savedCustom)) {
          setCustomTemplates(savedCustom);
        }
      } catch (err) {
        console.warn('Erro ao carregar diagrama elétrico:', err);
      } finally {
        if (mounted) setIsLoaded(true);
      }
    };

    loadFromDb();
    const handleImported = () => {
      loadFromDb();
    };
    window.addEventListener('doblo-project-imported', handleImported);
    return () => {
      mounted = false;
      window.removeEventListener('doblo-project-imported', handleImported);
    };
  }, []);

  // Salva automaticamente no IndexedDB sempre que houver alteração
  useEffect(() => {
    if (!isLoaded) return;
    dbSet(STORAGE_KEY_DIAGRAM, { nodes, edges, edgeStyle, iconScale });
  }, [nodes, edges, edgeStyle, iconScale, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    dbSet(STORAGE_KEY_CUSTOM_TPL, customTemplates);
  }, [customTemplates, isLoaded]);

  // Calcula automaticamente os fusíveis, chaves, interruptores e disjuntores conforme conexões e cargas no canvas
  useEffect(() => {
    if (!isLoaded) return;
    setNodes((prevNodes) => syncElectricalProtectionNodes(prevNodes, edges));
  }, [edges, isLoaded]);

  // Sincronização reativa de placas solares, B2B, Usina e cargas do Consumo nos nós já presentes no canvas
  useEffect(() => {
    if (!isLoaded) return;
    setNodes((prevNodes) => {
      if (prevNodes.length === 0) return prevNodes;
      const sysTemplates = buildSystemFixedTemplates(
        energyStats,
        b2bCharger,
        usinaCharger,
        activeBatteryPreset,
        activeMpptPreset,
        activeB2bPreset,
        activePanelPreset,
        airConditioner,
        activeWaterPumpPreset,
        activeInverterPreset,
        activeFridgePreset,
        starlinkMini,
        tvMonitor,
        cabinFans
      );
      const sysMap = new Map(sysTemplates.map((t) => [t.catalogId, t]));
      const appMap = new Map(appliances.map((a) => [`load_${a.id}`, a]));
      const panelPresetMap = new Map(panelPresets.map((p) => [p.id, p]));

      const solarPortsDiffer = (
        curr: ElectricalNodeData['ports'],
        next: ElectricalNodeData['ports']
      ): boolean => {
        if (curr.length !== next.length) return true;
        for (let i = 0; i < curr.length; i++) {
          const a = curr[i];
          const b = next[i];
          if (
            a.id !== b.id ||
            a.voltage !== b.voltage ||
            a.watts !== b.watts ||
            a.amps !== b.amps ||
            a.maxAmps !== b.maxAmps
          ) {
            return true;
          }
        }
        return false;
      };

      let changed = false;
      const nextNodes = prevNodes.map((node) => {
        const d = node.data;
        if (d.category === 'system_fixed' && d.catalogId === 'sys_solar_panels' && d.solarPanelPresetId) {
          const preset = panelPresetMap.get(d.solarPanelPresetId);
          if (preset) {
            const qty = d.solarPanelQty ?? 1;
            const wiring = d.solarPanelWiring ?? 'parallel';
            const currentMode = d.solarOutputMode || (d.ports.length > 2 ? 'individual' : 'combined');
            const presetData = buildSolarPanelDataFromPreset(preset, qty, wiring);
            const unitVmp = +(preset.vmp > 0 ? preset.vmp : preset.voc).toFixed(1);
            const unitMax = Math.max(15, Math.ceil((preset.isc || preset.imp) * 1.35));
            const expectedPorts = buildSolarPanelPorts(
              qty,
              currentMode,
              presetData.watts,
              currentMode === 'individual' ? unitVmp : presetData.voltage,
              currentMode === 'individual' ? +(preset.imp * qty).toFixed(1) : presetData.amps,
              currentMode === 'individual' ? unitMax : presetData.suggestedMaxAmps
            );
            const portsChanged = solarPortsDiffer(d.ports, expectedPorts);
            if (
              portsChanged ||
              d.label !== presetData.label ||
              d.subtitle !== presetData.subtitle ||
              d.voltage !== presetData.voltage ||
              d.watts !== presetData.watts ||
              d.amps !== presetData.amps
            ) {
              changed = true;
              return {
                ...node,
                data: {
                  ...d,
                  label: presetData.label,
                  subtitle: presetData.subtitle,
                  voltage: presetData.voltage,
                  watts: presetData.watts,
                  amps: presetData.amps,
                  solarOutputMode: currentMode,
                  ports: portsChanged ? expectedPorts : d.ports
                }
              };
            }
          }
          return node;
        }
        if (d.category === 'system_fixed' && sysMap.has(d.catalogId)) {
          const tpl = sysMap.get(d.catalogId)!;
          if (d.catalogId === 'sys_solar_panels') {
            const currentMode = d.solarOutputMode || (d.ports.length > 2 ? 'individual' : 'combined');
            const panelCount = Math.max(1, energyStats.panelCount || 1);
            const perPanelMax = activePanelPreset
              ? Math.max(15, Math.ceil((activePanelPreset.isc || activePanelPreset.imp) * 1.35))
              : undefined;
            const expectedPorts = buildSolarPanelPorts(
              panelCount,
              currentMode,
              tpl.watts,
              tpl.voltage,
              tpl.amps,
              perPanelMax
            );
            const portsChanged = solarPortsDiffer(d.ports, expectedPorts);
            if (
              portsChanged ||
              d.label !== tpl.label ||
              d.subtitle !== tpl.subtitle ||
              d.watts !== tpl.watts ||
              d.amps !== tpl.amps ||
              d.voltage !== tpl.voltage
            ) {
              changed = true;
              return {
                ...node,
                data: {
                  ...node.data,
                  label: tpl.label,
                  subtitle: tpl.subtitle,
                  voltage: tpl.voltage,
                  watts: tpl.watts,
                  amps: tpl.amps,
                  solarOutputMode: currentMode,
                  ports: portsChanged ? expectedPorts : d.ports
                }
              };
            }
            return node;
          }
          const normalizedNode = normalizeB2bNode(normalizeUsinaNode(node));
          let portsChanged = normalizedNode !== node;
          let nextPorts = normalizedNode.data.ports;
          if (d.catalogId === 'sys_battery' && tpl.amps > 0) {
            const needsBatMaxSync = nextPorts.some((p) => p.maxAmps !== tpl.amps);
            if (needsBatMaxSync) {
              nextPorts = nextPorts.map((p) => ({ ...p, maxAmps: tpl.amps }));
              portsChanged = true;
            }
          } else if (
            d.catalogId === 'sys_mppt' ||
            d.catalogId === 'sys_b2b' ||
            d.catalogId === 'sys_usina' ||
            d.catalogId === 'sys_inverter'
          ) {
            const tplPortMap = new Map(tpl.ports.map((tp) => [tp.id, tp]));
            const needsPortSync = nextPorts.some((p) => {
              const tp = tplPortMap.get(p.id);
              return tp && tp.maxAmps !== undefined && p.maxAmps !== tp.maxAmps;
            });
            if (needsPortSync) {
              nextPorts = nextPorts.map((p) => {
                const tp = tplPortMap.get(p.id);
                return tp && tp.maxAmps !== undefined ? { ...p, maxAmps: tp.maxAmps } : p;
              });
              portsChanged = true;
            }
          }
          if (
            portsChanged ||
            d.label !== tpl.label ||
            d.subtitle !== tpl.subtitle ||
            d.watts !== tpl.watts ||
            d.amps !== tpl.amps ||
            d.voltage !== tpl.voltage ||
            Boolean(d.isSource) !== Boolean(tpl.isSource)
          ) {
            changed = true;
            return {
              ...normalizedNode,
              data: {
                ...normalizedNode.data,
                label: tpl.label,
                subtitle: tpl.subtitle,
                voltage: tpl.voltage,
                watts: tpl.watts,
                amps: tpl.amps,
                isSource: tpl.isSource ?? normalizedNode.data.isSource,
                ports: nextPorts
              }
            };
          }
        } else if (d.category === 'consumption_load' && d.catalogId.startsWith('load_')) {
          const app = appMap.get(d.catalogId);
          if (app) {
            const tpl = buildApplianceTemplate(app);
            // Preserva a tensão configurada manualmente no diagrama (ex.: CPAP 24V, TV/Notebook 19V)
            const effectiveVoltage = d.voltage > 0 ? d.voltage : tpl.voltage;
            const expectedAmps = +(tpl.watts / effectiveVoltage).toFixed(1);
            if (
              d.label !== tpl.label ||
              d.subtitle !== tpl.subtitle ||
              d.watts !== tpl.watts ||
              d.amps !== expectedAmps ||
              d.isEnabled !== app.enabled
            ) {
              changed = true;
              return {
                ...node,
                data: {
                  ...d,
                  label: tpl.label,
                  subtitle: tpl.subtitle,
                  voltage: effectiveVoltage,
                  watts: tpl.watts,
                  amps: expectedAmps,
                  isEnabled: app.enabled
                }
              };
            }
          } else if (d.isEnabled !== false) {
            changed = true;
            return {
              ...node,
              data: {
                ...d,
                isEnabled: false,
                subtitle: 'Removido da lista de Consumo'
              }
            };
          }
        }
        return node;
      });

      if (!changed) return prevNodes;
      setEdges((prevEdges) => recalculateDiagramEdges(nextNodes, prevEdges));
      return nextNodes;
    });
  }, [
    energyStats,
    b2bCharger,
    usinaCharger,
    airConditioner,
    starlinkMini,
    tvMonitor,
    cabinFans,
    appliances,
    panelPresets,
    activePanelPreset,
    activeBatteryPreset,
    activeMpptPreset,
    activeB2bPreset,
    activeWaterPumpPreset,
    activeInverterPreset,
    activeFridgePreset,
    starlinkMini,
    tvMonitor,
    cabinFans,
    isLoaded
  ]);

  const {
    canUndo,
    canRedo,
    hasClipboard,
    hasSelection,
    pushHistory,
    undo,
    redo,
    copySelection,
    cutSelection,
    pasteClipboard,
    selectAll,
    handleNodeDragStart
  } = useDiagramHistoryAndClipboard<ElectricalNodeData, ElectricalEdgeData>({
    nodes,
    edges,
    setNodes,
    setEdges,
    selectedNodeId,
    setSelectedNodeId,
    setSelectedEdgeId,
    nodeIdPrefix: 'node',
    edgeIdPrefix: 'edge',
    recalculateEdges: recalculateDiagramEdges,
    flashToast
  });

  const onNodesChange = useCallback((changes: NodeChange<Node<ElectricalNodeData>>[]) => {
    if (changes.some((c) => c.type === 'remove')) {
      pushHistory({ coalesceKey: 'remove', coalesceMs: 100 });
    }
    setNodes((nds) => {
      const updated = applyNodeChanges(changes, nds);
      if (changes.some((c) => c.type === 'remove')) {
        const remainingIds = new Set(updated.map((n) => n.id));
        setEdges((eds) =>
          recalculateDiagramEdges(
            updated,
            eds.filter((ed) => remainingIds.has(ed.source) && remainingIds.has(ed.target))
          )
        );
      }
      return updated;
    });
  }, [pushHistory]);

  const onEdgesChange = useCallback((changes: EdgeChange<Edge<ElectricalEdgeData>>[]) => {
    if (changes.some((c) => c.type === 'remove')) {
      pushHistory({ coalesceKey: 'remove', coalesceMs: 100 });
    }
    setEdges((eds) => {
      const updated = applyEdgeChanges(changes, eds);
      if (changes.some((c) => c.type === 'remove')) {
        return recalculateDiagramEdges(nodes, updated);
      }
      return updated;
    });
  }, [nodes, pushHistory]);

  const isValidConnection = useCallback(
    (connection: Edge | Connection) => {
      return validateElectricalConnection(connection, nodes).valid;
    },
    [nodes]
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      const validation = validateElectricalConnection(connection, nodes);
      if (!validation.valid) {
        if (validation.reason) {
          flashToast(`⚠️ ${validation.reason}`);
        }
        return;
      }

      const polarity = validation.resolvedPolarity || 'pos';
      const newId = `edge_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      const newEdge: Edge<ElectricalEdgeData & { edgeStyle?: ElectricalEdgeStyle }> = {
        id: newId,
        source: connection.source,
        target: connection.target,
        sourceHandle: connection.sourceHandle,
        targetHandle: connection.targetHandle,
        type: 'wire',
        data: {
          polarity,
          color: POLARITY_META[polarity].color,
          lengthMeters: 1.5,
          currentAmps: 0,
          voltage: 12.8,
          suggestedGaugeMm2: 2.5,
          gaugeMm2: 2.5,
          suggestedProtectionAmps: 5,
          voltageDropVolts: 0,
          voltageDropPercent: 0,
          isOverloaded: false,
          edgeStyle
        }
      };

      pushHistory();
      setEdges((eds) => {
        const added = addEdge(newEdge, eds);
        return recalculateDiagramEdges(nodes, added);
      });
      setSelectedEdgeId(newId);
      setSelectedNodeId(null);
    },
    [nodes, edgeStyle, flashToast, pushHistory]
  );

  const insertTemplateAt = useCallback(
    (template: ElectricalCatalogTemplate, flowPos: { x: number; y: number }) => {
      pushHistory();
      const id = `node_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const newNode: Node<ElectricalNodeData> = {
        id,
        type: 'schematic',
        position: flowPos,
        data: templateToNodeData(template)
      };
      setNodes((prev) => [...prev, newNode]);
      setSelectedNodeId(id);
      setSelectedEdgeId(null);

      // Garante que qualquer componente consumidor inserido no esquema entre também no cálculo de consumo
      if (isSchematicConsumerNode(template)) {
        const exists = appliances.some((a) =>
          matchesApplianceForSchematicNode(a.name, template.catalogId, template.label)
        );
        if (!exists) {
          const defaultHours = getDefaultHoursForCatalogId(
            template.catalogId,
            activeFridgePreset?.dailyHours || 10
          );
          addAppliance(template.label, template.watts, defaultHours, 1);
          flashToast(`⚡ "${template.label}" adicionado também ao Consumo`);
        }
      }
    },
    [pushHistory, appliances, activeFridgePreset, addAppliance, flashToast]
  );

  const handleUpdateNodeData = useCallback(
    (nodeId: string, updater: (prev: ElectricalNodeData) => ElectricalNodeData) => {
      pushHistory({ coalesceKey: `node-${nodeId}`, coalesceMs: 600 });
      setNodes((prevNodes) => {
        const nextNodes = prevNodes.map((n) =>
          n.id === nodeId ? { ...n, data: updater(n.data) } : n
        );
        setEdges((prevEdges) => recalculateDiagramEdges(nextNodes, prevEdges));
        return nextNodes;
      });
    },
    [pushHistory]
  );

  const handleDeleteNode = useCallback((nodeId: string) => {
    pushHistory();
    setNodes((prevNodes) => {
      const nextNodes = prevNodes.filter((n) => n.id !== nodeId);
      setEdges((prevEdges) =>
        recalculateDiagramEdges(
          nextNodes,
          prevEdges.filter((e) => e.source !== nodeId && e.target !== nodeId)
        )
      );
      return nextNodes;
    });
    setSelectedNodeId((curr) => (curr === nodeId ? null : curr));
  }, [pushHistory]);

  const handleUpdateEdgeData = useCallback(
    (edgeId: string, updater: (prev: ElectricalEdgeData) => ElectricalEdgeData) => {
      pushHistory({ coalesceKey: `edge-${edgeId}`, coalesceMs: 600 });
      setEdges((prevEdges) => {
        const nextEdges = prevEdges.map((e) =>
          e.id === edgeId
            ? {
              ...e,
              data: {
                ...updater(e.data as ElectricalEdgeData),
                edgeStyle
              }
            }
            : e
        );
        return recalculateDiagramEdges(nodes, nextEdges);
      });
    },
    [nodes, edgeStyle, pushHistory]
  );

  const handleDeleteEdge = useCallback(
    (edgeId: string) => {
      pushHistory();
      setEdges((prevEdges) =>
        recalculateDiagramEdges(
          nodes,
          prevEdges.filter((e) => e.id !== edgeId)
        )
      );
      setSelectedEdgeId((curr) => (curr === edgeId ? null : curr));
    },
    [nodes, pushHistory]
  );

  const handleEdgeStyleChange = useCallback((nextStyle: ElectricalEdgeStyle) => {
    pushHistory();
    setEdgeStyle(nextStyle);
    setEdges((prev) =>
      prev.map((e) => ({
        ...e,
        data: { ...(e.data as ElectricalEdgeData), edgeStyle: nextStyle }
      }))
    );
  }, [pushHistory]);

  const handleClearCanvas = useCallback(() => {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    pushHistory();
    setNodes([]);
    setEdges([]);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setConfirmClear(false);
    flashToast('🧹 Diagrama elétrico limpo');
  }, [confirmClear, flashToast, pushHistory]);

  const selectedNodeIds = useMemo(() => {
    const fromNodes = nodes.filter((n) => n.selected).map((n) => n.id);
    if (fromNodes.length > 0) return fromNodes;
    return selectedNodeId ? [selectedNodeId] : [];
  }, [nodes, selectedNodeId]);

  const alignNodes = useCallback(
    (
      alignment: 'vertical-center' | 'horizontal-center' | 'distribute-vertical' | 'distribute-horizontal',
      targetIds?: string[]
    ) => {
      const ids = targetIds && targetIds.length > 1 ? targetIds : selectedNodeIds;
      if (ids.length < 2) return;

      pushHistory();
      setNodes((currentNodes) => {
        const selected = currentNodes.filter((n) => ids.includes(n.id));
        if (selected.length < 2) return currentNodes;

        const getCenterX = (n: Node<ElectricalNodeData>) => n.position.x + ((n.measured?.width || 120) / 2);
        const getCenterY = (n: Node<ElectricalNodeData>) => n.position.y + ((n.measured?.height || 80) / 2);

        const centerXs = selected.map(getCenterX);
        const centerYs = selected.map(getCenterY);

        const avgCenterX = (Math.min(...centerXs) + Math.max(...centerXs)) / 2;
        const avgCenterY = (Math.min(...centerYs) + Math.max(...centerYs)) / 2;

        const sortedByX = [...selected].sort((a, b) => getCenterX(a) - getCenterX(b));
        const sortedByY = [...selected].sort((a, b) => getCenterY(a) - getCenterY(b));

        const minCX = Math.min(...centerXs);
        const maxCX = Math.max(...centerXs);
        const minCY = Math.min(...centerYs);
        const maxCY = Math.max(...centerYs);

        const updated = currentNodes.map((node) => {
          if (!ids.includes(node.id)) return node;

          const nodeW = node.measured?.width || 120;
          const nodeH = node.measured?.height || 80;
          let newPos = { ...node.position };

          switch (alignment) {
            case 'vertical-center':
              newPos.x = avgCenterX - nodeW / 2;
              break;
            case 'horizontal-center':
              newPos.y = avgCenterY - nodeH / 2;
              break;
            case 'distribute-horizontal': {
              const spanX = maxCX - minCX;
              const spacingX = spanX / (selected.length - 1);
              const index = sortedByX.findIndex((n) => n.id === node.id);
              newPos.x = minCX + index * spacingX - nodeW / 2;
              break;
            }
            case 'distribute-vertical': {
              const spanY = maxCY - minCY;
              const spacingY = spanY / (selected.length - 1);
              const index = sortedByY.findIndex((n) => n.id === node.id);
              newPos.y = minCY + index * spacingY - nodeH / 2;
              break;
            }
          }
          return { ...node, position: newPos };
        });

        setEdges((prevEdges) => recalculateDiagramEdges(updated, prevEdges));
        return updated;
      });
    },
    [selectedNodeIds, pushHistory]
  );

  return {
    nodes,
    edges,
    edgeStyle,
    iconScale,
    setIconScale,
    customTemplates,
    setCustomTemplates,
    selectedNodeId,
    setSelectedNodeId,
    selectedEdgeId,
    setSelectedEdgeId,
    confirmClear,
    canUndo,
    canRedo,
    hasClipboard,
    hasSelection,
    undo,
    redo,
    copySelection,
    cutSelection,
    pasteClipboard,
    selectAll,
    handleNodeDragStart,
    onNodesChange,
    onEdgesChange,
    isValidConnection,
    onConnect,
    insertTemplateAt,
    handleUpdateNodeData,
    handleDeleteNode,
    handleUpdateEdgeData,
    handleDeleteEdge,
    handleEdgeStyleChange,
    handleClearCanvas,
    toolMode,
    setToolMode,
    isSpaceDown,
    setIsSpaceDown,
    isGridSnapEnabled,
    setIsGridSnapEnabled,
    selectedNodeIds,
    alignNodes
  };
}
