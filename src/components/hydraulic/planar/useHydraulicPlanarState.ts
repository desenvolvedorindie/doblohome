import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Connection,
  Edge,
  EdgeChange,
  Node,
  NodeChange,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  useReactFlow
} from '@xyflow/react';
import { useSolar } from '../../../context/SolarContext';
import {
  FLUID_META,
  HydraulicCatalogTemplate,
  HydraulicEdgeData,
  HydraulicEdgeStyle,
  HydraulicNodeData
} from '../../../types/hydraulicPlanar';
import { hydraulicTemplateToNodeData } from '../../../utils/hydraulicCatalog';
import {
  calculateHydraulicBom,
  recalculateHydraulicEdges
} from '../../../utils/hydraulicCalculations';
import { useHydraulicPlanarPersistence } from './useHydraulicPlanarPersistence';
import { useDiagramHistoryAndClipboard } from '../../../hooks/useDiagramHistoryAndClipboard';

export function useHydraulicPlanarState() {
  const { flashToast } = useSolar();
  const { screenToFlowPosition, fitView } = useReactFlow();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [rightTab, setRightTab] = useState<'inspector' | 'bom'>('inspector');

  const [nodes, setNodes] = useState<Node<HydraulicNodeData>[]>([]);
  const [edges, setEdges] = useState<Edge<HydraulicEdgeData>[]>([]);
  const [edgeStyle, setEdgeStyle] = useState<HydraulicEdgeStyle>('smoothstep');
  const [customTemplates, setCustomTemplates] = useState<HydraulicCatalogTemplate[]>([]);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [toolMode, setToolMode] = useState<'pan' | 'select'>('pan');
  const [isSpaceDown, setIsSpaceDown] = useState(false);
  const [isGridSnapEnabled, setIsGridSnapEnabled] = useState(true);

  useHydraulicPlanarPersistence({
    nodes,
    setNodes,
    edges,
    setEdges,
    edgeStyle,
    setEdgeStyle,
    customTemplates,
    setCustomTemplates
  });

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
  } = useDiagramHistoryAndClipboard<HydraulicNodeData, HydraulicEdgeData>({
    nodes,
    edges,
    setNodes,
    setEdges,
    selectedNodeId,
    setSelectedNodeId,
    setSelectedEdgeId,
    nodeIdPrefix: 'hnode',
    edgeIdPrefix: 'hedge',
    recalculateEdges: recalculateHydraulicEdges,
    flashToast
  });

  const onNodesChange = useCallback((changes: NodeChange<Node<HydraulicNodeData>>[]) => {
    if (changes.some((c) => c.type === 'remove')) {
      pushHistory({ coalesceKey: 'remove', coalesceMs: 100 });
    }
    setNodes((nds) => {
      const updated = applyNodeChanges(changes, nds);
      if (changes.some((c) => c.type === 'remove')) {
        const remainingIds = new Set(updated.map((n) => n.id));
        setEdges((eds) =>
          recalculateHydraulicEdges(
            updated,
            eds.filter((ed) => remainingIds.has(ed.source) && remainingIds.has(ed.target))
          )
        );
      }
      return updated;
    });
  }, [pushHistory]);

  const onEdgesChange = useCallback(
    (changes: EdgeChange<Edge<HydraulicEdgeData>>[]) => {
      if (changes.some((c) => c.type === 'remove')) {
        pushHistory({ coalesceKey: 'remove', coalesceMs: 100 });
      }
      setEdges((eds) => {
        const updated = applyEdgeChanges(changes, eds);
        if (changes.some((c) => c.type === 'remove')) {
          return recalculateHydraulicEdges(nodes, updated);
        }
        return updated;
      });
    },
    [nodes, pushHistory]
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      const sNode = nodes.find((n) => n.id === connection.source);
      const tNode = nodes.find((n) => n.id === connection.target);
      const sPort = sNode?.data.ports.find((p) => p.id === connection.sourceHandle);
      const tPort = tNode?.data.ports.find((p) => p.id === connection.targetHandle);

      const fluidType = sPort?.fluidType || tPort?.fluidType || 'cold';
      const meta = FLUID_META[fluidType] || FLUID_META.cold;
      const newId = `hedge_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      const newEdge: Edge<HydraulicEdgeData & { edgeStyle?: HydraulicEdgeStyle }> = {
        id: newId,
        source: connection.source,
        target: connection.target,
        sourceHandle: connection.sourceHandle,
        targetHandle: connection.targetHandle,
        type: 'hydraulicPipe',
        data: {
          fluidType,
          color: meta.color,
          material: meta.defaultMaterial,
          lengthMeters: 1.5,
          flowLpm: 0,
          pressurePsi: fluidType === 'gray_drain' || fluidType === 'vent' ? 0 : 35,
          suggestedDiameterMm: meta.defaultDiameterMm,
          diameterMm: meta.defaultDiameterMm,
          velocityMs: 0,
          headLossPsi: 0,
          isOverloaded: false,
          edgeStyle
        }
      };

      pushHistory();
      setEdges((eds) => {
        const added = addEdge(newEdge, eds);
        return recalculateHydraulicEdges(nodes, added);
      });
      setSelectedEdgeId(newId);
      setSelectedNodeId(null);
    },
    [nodes, edgeStyle, pushHistory]
  );

  const insertTemplateAt = useCallback(
    (template: HydraulicCatalogTemplate, flowPos: { x: number; y: number }) => {
      pushHistory();
      const id = `hnode_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const newNode: Node<HydraulicNodeData> = {
        id,
        type: 'hydraulicSchematic',
        position: flowPos,
        data: hydraulicTemplateToNodeData(template)
      };
      setNodes((prev) => [...prev, newNode]);
      setSelectedNodeId(id);
      setSelectedEdgeId(null);
    },
    [pushHistory]
  );

  const handleAddTemplateClick = useCallback(
    (template: HydraulicCatalogTemplate) => {
      const rect = wrapperRef.current?.getBoundingClientRect();
      const offset = (nodes.length % 6) * 28;
      const center = rect
        ? screenToFlowPosition({
            x: rect.left + rect.width / 2 - 90 + offset,
            y: rect.top + rect.height / 2 - 50 + offset
          })
        : { x: 180 + offset, y: 120 + offset };

      insertTemplateAt(template, center);
    },
    [nodes.length, screenToFlowPosition, insertTemplateAt]
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData('application/hydraulic-template');
      if (!raw) return;
      try {
        const template = JSON.parse(raw) as HydraulicCatalogTemplate;
        const pos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
        insertTemplateAt(template, pos);
      } catch (err) {
        console.warn('Erro ao soltar componente hidráulico:', err);
      }
    },
    [screenToFlowPosition, insertTemplateAt]
  );

  const handleUpdateNodeData = useCallback(
    (nodeId: string, updater: (prev: HydraulicNodeData) => HydraulicNodeData) => {
      pushHistory({ coalesceKey: `hnode-${nodeId}`, coalesceMs: 600 });
      setNodes((prevNodes) => {
        const nextNodes = prevNodes.map((n) =>
          n.id === nodeId ? { ...n, data: updater(n.data) } : n
        );
        setEdges((prevEdges) => recalculateHydraulicEdges(nextNodes, prevEdges));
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
        recalculateHydraulicEdges(
          nextNodes,
          prevEdges.filter((e) => e.source !== nodeId && e.target !== nodeId)
        )
      );
      return nextNodes;
    });
    setSelectedNodeId((curr) => (curr === nodeId ? null : curr));
  }, [pushHistory]);

  const handleUpdateEdgeData = useCallback(
    (edgeId: string, updater: (prev: HydraulicEdgeData) => HydraulicEdgeData) => {
      pushHistory({ coalesceKey: `hedge-${edgeId}`, coalesceMs: 600 });
      setEdges((prevEdges) => {
        const nextEdges = prevEdges.map((e) =>
          e.id === edgeId
            ? {
                ...e,
                data: {
                  ...updater(e.data as HydraulicEdgeData),
                  edgeStyle
                }
              }
            : e
        );
        return recalculateHydraulicEdges(nodes, nextEdges);
      });
    },
    [nodes, edgeStyle, pushHistory]
  );

  const handleDeleteEdge = useCallback(
    (edgeId: string) => {
      pushHistory();
      setEdges((prevEdges) =>
        recalculateHydraulicEdges(
          nodes,
          prevEdges.filter((e) => e.id !== edgeId)
        )
      );
      setSelectedEdgeId((curr) => (curr === edgeId ? null : curr));
    },
    [nodes, pushHistory]
  );

  const handleEdgeStyleChange = (nextStyle: HydraulicEdgeStyle) => {
    pushHistory();
    setEdgeStyle(nextStyle);
    setEdges((prev) =>
      prev.map((e) => ({
        ...e,
        data: { ...(e.data as HydraulicEdgeData), edgeStyle: nextStyle }
      }))
    );
  };

  const handleClearCanvas = () => {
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
    flashToast('🧹 Diagrama hidráulico limpo');
  };

  const placedCatalogIds = useMemo(
    () => new Set(nodes.map((n) => n.data.catalogId)),
    [nodes]
  );

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId]
  );

  const selectedEdge = useMemo(
    () => edges.find((e) => e.id === selectedEdgeId) || null,
    [edges, selectedEdgeId]
  );

  const bomSummary = useMemo(() => calculateHydraulicBom(nodes, edges), [nodes, edges]);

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

        const getCenterX = (n: Node<HydraulicNodeData>) => n.position.x + ((n.measured?.width || 120) / 2);
        const getCenterY = (n: Node<HydraulicNodeData>) => n.position.y + ((n.measured?.height || 80) / 2);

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

        setEdges((prevEdges) => recalculateHydraulicEdges(updated, prevEdges));
        return updated;
      });
    },
    [selectedNodeIds, pushHistory]
  );

  return {
    wrapperRef,
    fitView,
    rightTab,
    setRightTab,
    nodes,
    edges,
    edgeStyle,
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
    onConnect,
    handleAddTemplateClick,
    handleDragOver,
    handleDrop,
    handleUpdateNodeData,
    handleDeleteNode,
    handleUpdateEdgeData,
    handleDeleteEdge,
    handleEdgeStyleChange,
    handleClearCanvas,
    placedCatalogIds,
    selectedNode,
    selectedEdge,
    bomSummary,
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
