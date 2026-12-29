import React, { useState } from 'react';
import type { Edge, Node } from '@xyflow/react';
import {
  CONNECTOR_META,
  ElectricalConnectorType,
  ElectricalEdgeData,
  ElectricalNodeData,
  ElectricalPort,
  ElectricalPortDirection,
  ElectricalPortPolarity,
  ElectricalPortSide,
  POLARITY_META,
  STANDARD_ELECTRICAL_VOLTAGES
} from '../../../types/electricalPlanar';
import { COPPER_WIRE_TABLE, suggestConnectorForPort } from '../../../utils/electricalCalculations';
import {
  buildSolarPanelDataFromPreset,
  buildSolarPanelPorts,
  recomputeSolarPanelPorts
} from '../../../utils/electricalCatalog';
import { buildMc4SplitterPorts } from '../../../types/electrical/infrastructureCatalog';
import { useSolar } from '../../../context/SolarContext';
import { NodeProtectionConfig } from './NodeProtectionConfig';
import { ConnectorIllustration } from '../schematic/ConnectorIllustration';

interface NodeInspectorSectionProps {
  selectedNode: Node<ElectricalNodeData>;
  nodes?: Node<ElectricalNodeData>[];
  edges: Edge<ElectricalEdgeData>[];
  onUpdateNodeData: (
    nodeId: string,
    updater: (prev: ElectricalNodeData) => ElectricalNodeData
  ) => void;
  onDeleteNode: (nodeId: string) => void;
  onUpdateEdgeData?: (
    edgeId: string,
    updater: (prev: ElectricalEdgeData) => ElectricalEdgeData
  ) => void;
  onDeleteEdge?: (edgeId: string) => void;
  onSelectEdge?: (edgeId: string) => void;
}

export const NodeInspectorSection: React.FC<NodeInspectorSectionProps> = ({
  selectedNode,
  nodes = [],
  edges,
  onUpdateNodeData,
  onDeleteNode,
  onUpdateEdgeData,
  onDeleteEdge,
  onSelectEdge
}) => {
  const { panelPresets, activePanelPreset, energyStats, openModal } = useSolar();

  const [newPortLabel, setNewPortLabel] = useState('');
  const [newPortVoltage, setNewPortVoltage] = useState<string>('');
  const [newPortPolarity, setNewPortPolarity] = useState<ElectricalPortPolarity>('pos');
  const [newPortSide, setNewPortSide] = useState<ElectricalPortSide>('right');
  const [newPortDir, setNewPortDir] = useState<ElectricalPortDirection>('bidirectional');
  const [editingPortId, setEditingPortId] = useState<string | null>(null);

  const isBusbar = selectedNode.data.kind === 'busbar';
  const isSolarPanelNode =
    selectedNode.data.systemKey === 'solar_panels' ||
    selectedNode.data.catalogId === 'sys_solar_panels';
  const selectedSolarPreset = selectedNode.data.solarPanelPresetId
    ? panelPresets.find((p) => p.id === selectedNode.data.solarPanelPresetId)
    : undefined;

  const effectivePanelCount =
    selectedNode.data.solarPanelQty ?? energyStats.panelCount ?? 8;
  const isIndividualSolar =
    selectedNode.data.solarOutputMode === 'individual' ||
    (selectedNode.data.ports && selectedNode.data.ports.length > 2);

  const handleToggleSolarOutputMode = (mode: 'combined' | 'individual') => {
    const refPreset = selectedSolarPreset || activePanelPreset;
    const unitVmp = refPreset ? +(refPreset.vmp > 0 ? refPreset.vmp : refPreset.voc).toFixed(1) : undefined;
    const totalWatts = selectedNode.data.watts || (refPreset ? Math.round(refPreset.powerWatts * effectivePanelCount) : energyStats.nominalPowerW || 800);
    const portVoltage =
      mode === 'individual' && unitVmp
        ? unitVmp
        : selectedNode.data.voltage || unitVmp || parseFloat(energyStats.vmp || energyStats.voc || '18') || 18;
    const totalAmps =
      mode === 'individual' && refPreset
        ? +(refPreset.imp * effectivePanelCount).toFixed(1)
        : selectedNode.data.amps || +(totalWatts / Math.max(12, portVoltage)).toFixed(1);
    const perPanelMax = refPreset
      ? Math.max(15, Math.ceil((refPreset.isc || refPreset.imp) * 1.35))
      : undefined;
    const newPorts = buildSolarPanelPorts(
      effectivePanelCount,
      mode,
      totalWatts,
      portVoltage,
      totalAmps,
      perPanelMax
    );
    onUpdateNodeData(selectedNode.id, (prev) => ({
      ...prev,
      solarOutputMode: mode,
      ports: newPorts
    }));
  };

  const isMc4Splitter =
    selectedNode.data.catalogId === 'mc4_splitter' ||
    selectedNode.data.catalogId === 'mc4_splitter_8' ||
    selectedNode.data.catalogId?.startsWith('mc4_splitter');
  const currentMc4Ways =
    selectedNode.data.ports?.filter((p) => p.direction === 'in').length || 4;
  const currentMc4Polarity: ElectricalPortPolarity =
    selectedNode.data.ports?.find((p) => p.direction === 'in')?.polarity === 'neg' ? 'neg' : 'pos';

  const handleSetMc4Ways = (ways: number) => {
    const ports = buildMc4SplitterPorts(ways, currentMc4Polarity);
    const is8Plus = ways >= 8;
    onUpdateNodeData(selectedNode.id, (prev) => ({
      ...prev,
      catalogId: is8Plus ? 'mc4_splitter_8' : 'mc4_splitter',
      label: `Conector MC4 Ramo Y (${ways} Vias)`,
      subtitle: `${currentMc4Polarity === 'pos' ? 'Positivo' : 'Negativo'} / Paralelo ${ways}T`,
      amps: is8Plus ? 60 : 35,
      ports
    }));
  };

  const handleSetMc4Polarity = (pol: 'pos' | 'neg') => {
    onUpdateNodeData(selectedNode.id, (prev) => ({
      ...prev,
      subtitle: `${pol === 'pos' ? 'Positivo' : 'Negativo'} / Paralelo ${currentMc4Ways}T`,
      ports: prev.ports.map((p) => ({
        ...p,
        polarity: pol
      }))
    }));
  };

  const applySolarPresetSelection = (
    presetId: string,
    qty: number,
    wiring: 'parallel' | 'series'
  ) => {
    const mode: 'combined' | 'individual' = isIndividualSolar ? 'individual' : 'combined';
    if (!presetId) {
      const panelCount = Math.max(1, energyStats.panelCount || 1);
      const unitVmp = activePanelPreset
        ? +(activePanelPreset.vmp > 0 ? activePanelPreset.vmp : activePanelPreset.voc).toFixed(1)
        : +(parseFloat(energyStats.vmp || energyStats.voc || '18') || 18).toFixed(1);
      const unitVoc = activePanelPreset
        ? +activePanelPreset.voc.toFixed(1)
        : +(parseFloat(energyStats.voc || String(unitVmp)) || unitVmp).toFixed(1);
      const solarWatts = activePanelPreset
        ? Math.round(activePanelPreset.powerWatts * panelCount)
        : energyStats.nominalPowerW || 400;
      const solarAmps = activePanelPreset
        ? +(activePanelPreset.imp * panelCount).toFixed(1)
        : +(solarWatts / Math.max(12, unitVmp)).toFixed(1);
      const perPanelMax = activePanelPreset
        ? Math.max(15, Math.ceil((activePanelPreset.isc || activePanelPreset.imp) * 1.35))
        : undefined;
      const modelTag = activePanelPreset
        ? activePanelPreset.model || activePanelPreset.brand || activePanelPreset.name
        : 'Arranjo Teto';
      onUpdateNodeData(selectedNode.id, (prev) => ({
        ...prev,
        solarPanelPresetId: undefined,
        solarPanelQty: undefined,
        solarPanelWiring: undefined,
        label: `Placas Solares (${panelCount}x)`,
        subtitle: `${modelTag} · ${solarWatts}W · Vmp ${unitVmp}V · Voc ${unitVoc}V`,
        voltage: unitVmp,
        watts: solarWatts,
        amps: solarAmps,
        ports: buildSolarPanelPorts(panelCount, mode, solarWatts, unitVmp, solarAmps, perPanelMax)
      }));
      return;
    }

    const preset = panelPresets.find((p) => p.id === presetId);
    if (!preset) return;
    const next = buildSolarPanelDataFromPreset(preset, qty, wiring);
    const unitVmp = +(preset.vmp > 0 ? preset.vmp : preset.voc).toFixed(1);
    const unitMax = Math.max(15, Math.ceil((preset.isc || preset.imp) * 1.35));
    onUpdateNodeData(selectedNode.id, (prev) => ({
      ...prev,
      label: next.label,
      subtitle: next.subtitle,
      voltage: next.voltage,
      watts: next.watts,
      amps: next.amps,
      solarPanelPresetId: next.solarPanelPresetId,
      solarPanelQty: next.solarPanelQty,
      solarPanelWiring: next.solarPanelWiring,
      ports: buildSolarPanelPorts(
        qty,
        mode,
        next.watts,
        mode === 'individual' ? unitVmp : next.voltage,
        mode === 'individual' ? +(preset.imp * qty).toFixed(1) : next.amps,
        mode === 'individual' ? unitMax : next.suggestedMaxAmps
      )
    }));
  };

  const connectedEdges = edges.filter(
    (e) => e.source === selectedNode.id || e.target === selectedNode.id
  );

  const handleMovePort = (portId: string, dir: -1 | 1) => {
    onUpdateNodeData(selectedNode.id, (prev) => {
      const idx = prev.ports.findIndex((p) => p.id === portId);
      if (idx < 0) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.ports.length) return prev;
      const next = [...prev.ports];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, ports: next };
    });
  };

  const handleUpdatePort = (portId: string, patch: Partial<ElectricalPort>) => {
    onUpdateNodeData(selectedNode.id, (prev) => ({
      ...prev,
      ports: prev.ports.map((p) => (p.id === portId ? { ...p, ...patch } : p))
    }));
  };

  const handleAddPort = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPortLabel.trim()) return;
    const parsedVoltage = newPortVoltage ? parseFloat(newPortVoltage) : undefined;
    const port: ElectricalPort = {
      id: `port_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: newPortLabel.trim(),
      polarity: newPortPolarity,
      side: isBusbar ? 'left' : newPortSide,
      direction: isBusbar ? 'bidirectional' : newPortDir,
      voltage: parsedVoltage && parsedVoltage > 0 ? parsedVoltage : undefined
    };
    onUpdateNodeData(selectedNode.id, (prev) => {
      const nextPorts = [...prev.ports, port];
      return {
        ...prev,
        ports: isSolarPanelNode ? recomputeSolarPanelPorts({ ...prev, ports: nextPorts }) : nextPorts
      };
    });
    setNewPortLabel('');
    setNewPortVoltage('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.75)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          borderRadius: '8px',
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', fontWeight: 800, color: '#38bdf8' }}>
            {selectedNode.data.icon} Editar Componente
          </span>
          <button
            type="button"
            onClick={() => onDeleteNode(selectedNode.id)}
            style={{
              background: 'rgba(239, 68, 68, 0.18)',
              border: '1px solid rgba(239, 68, 68, 0.45)',
              color: '#ef4444',
              borderRadius: '5px',
              padding: '3px 7px',
              fontSize: '10px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            🗑️ Excluir
          </button>
        </div>

        {isSolarPanelNode && (
          <div
            style={{
              padding: '8px',
              borderRadius: '6px',
              background: 'rgba(245, 158, 11, 0.08)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '10px', fontWeight: 800, color: '#fbbf24' }}>
                ☀️ Preset da Placa Solar
              </span>
              <button
                type="button"
                onClick={() => openModal('panel-presets')}
                title="Abrir catálogo / criar presets de placas solares"
                style={{
                  background: 'rgba(245, 158, 11, 0.16)',
                  border: '1px solid rgba(245, 158, 11, 0.4)',
                  color: '#fde68a',
                  borderRadius: '4px',
                  padding: '2px 6px',
                  fontSize: '9px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                ⚙️ Presets...
              </button>
            </div>

            <select
              value={selectedNode.data.solarPanelPresetId || ''}
              onChange={(e) => {
                const pid = e.target.value;
                applySolarPresetSelection(
                  pid,
                  selectedNode.data.solarPanelQty ?? 1,
                  selectedNode.data.solarPanelWiring ?? 'parallel'
                );
              }}
              style={{
                width: '100%',
                padding: '5px 6px',
                borderRadius: '5px',
                background: 'rgba(2, 6, 23, 0.9)',
                border: '1px solid rgba(245, 158, 11, 0.4)',
                color: '#fef3c7',
                fontSize: '10.5px',
                fontWeight: 600
              }}
            >
              <option value="">
                🏠 Arranjo do Teto ({energyStats.panelCount}x ·{' '}
                {activePanelPreset
                  ? `${activePanelPreset.powerWatts * energyStats.panelCount}W · ${activePanelPreset.vmp}V · ${activePanelPreset.imp}A`
                  : `${energyStats.nominalPowerW}W`}
                )
              </option>
              {panelPresets.map((p) => (
                <option key={p.id} value={p.id}>
                  ☀️ {p.name} ({p.powerWatts}W · {p.vmp}V · {p.imp}A)
                </option>
              ))}
            </select>

            {selectedSolarPreset && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.2fr', gap: '5px' }}>
                  <label style={{ fontSize: '9px', color: '#cbd5e1' }}>
                    Qtd. Placas
                    <input
                      type="number"
                      min="1"
                      max="24"
                      step="1"
                      value={selectedNode.data.solarPanelQty ?? 1}
                      onChange={(e) => {
                        const qty = Math.max(1, Math.min(24, parseInt(e.target.value) || 1));
                        applySolarPresetSelection(
                          selectedSolarPreset.id,
                          qty,
                          selectedNode.data.solarPanelWiring ?? 'parallel'
                        );
                      }}
                      style={{
                        width: '100%',
                        marginTop: '2px',
                        padding: '3px 5px',
                        borderRadius: '4px',
                        background: 'rgba(2, 6, 23, 0.9)',
                        border: '1px solid rgba(148, 163, 184, 0.25)',
                        color: '#fff',
                        fontSize: '10.5px'
                      }}
                    />
                  </label>
                  <label style={{ fontSize: '9px', color: '#cbd5e1' }}>
                    Ligação do Grupo
                    <select
                      value={selectedNode.data.solarPanelWiring ?? 'parallel'}
                      disabled={(selectedNode.data.solarPanelQty ?? 1) <= 1}
                      onChange={(e) => {
                        const wiring = e.target.value as 'parallel' | 'series';
                        applySolarPresetSelection(
                          selectedSolarPreset.id,
                          selectedNode.data.solarPanelQty ?? 1,
                          wiring
                        );
                      }}
                      style={{
                        width: '100%',
                        marginTop: '2px',
                        padding: '3px 4px',
                        borderRadius: '4px',
                        background: 'rgba(2, 6, 23, 0.9)',
                        border: '1px solid rgba(148, 163, 184, 0.25)',
                        color: '#fff',
                        fontSize: '10px',
                        opacity: (selectedNode.data.solarPanelQty ?? 1) <= 1 ? 0.5 : 1
                      }}
                    >
                      <option value="parallel">Paralelo (soma A)</option>
                      <option value="series">Série (soma V)</option>
                    </select>
                  </label>
                </div>

                <div
                  style={{
                    fontSize: '9px',
                    color: '#fde68a',
                    background: 'rgba(2, 6, 23, 0.55)',
                    padding: '4px 6px',
                    borderRadius: '4px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '6px'
                  }}
                >
                  <span>Vmp: <strong>{selectedSolarPreset.vmp}V</strong></span>
                  <span>Voc: <strong>{selectedSolarPreset.voc}V</strong></span>
                  <span>Imp: <strong>{selectedSolarPreset.imp}A</strong></span>
                  <span>Isc: <strong>{selectedSolarPreset.isc}A</strong></span>
                </div>
              </>
            )}

            {/* Modo de Saída MC4 */}
            <div
              style={{
                marginTop: '4px',
                paddingTop: '6px',
                borderTop: '1px dashed rgba(245, 158, 11, 0.3)',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '9.5px', fontWeight: 700, color: '#fde68a' }}>
                  Conexões MC4 ({effectivePanelCount} Painéis):
                </span>
                <span style={{ fontSize: '8.5px', color: isIndividualSolar ? '#4ade80' : '#94a3b8' }}>
                  {isIndividualSolar ? `${effectivePanelCount}x Pares MC4` : '1 Par Combinado'}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                <button
                  type="button"
                  onClick={() => handleToggleSolarOutputMode('individual')}
                  style={{
                    padding: '5px 4px',
                    borderRadius: '4px',
                    fontSize: '9.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: isIndividualSolar
                      ? 'rgba(245, 158, 11, 0.35)'
                      : 'rgba(2, 6, 23, 0.6)',
                    border: isIndividualSolar
                      ? '1.5px solid #fbbf24'
                      : '1px solid rgba(148, 163, 184, 0.3)',
                    color: isIndividualSolar ? '#fef3c7' : '#94a3b8'
                  }}
                >
                  ⚡ {effectivePanelCount}x Conexões MC4
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleSolarOutputMode('combined')}
                  style={{
                    padding: '5px 4px',
                    borderRadius: '4px',
                    fontSize: '9.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: !isIndividualSolar
                      ? 'rgba(56, 189, 248, 0.3)'
                      : 'rgba(2, 6, 23, 0.6)',
                    border: !isIndividualSolar
                      ? '1.5px solid #38bdf8'
                      : '1px solid rgba(148, 163, 184, 0.3)',
                    color: !isIndividualSolar ? '#e0f2fe' : '#94a3b8'
                  }}
                >
                  🔗 1 Par Combinado
                </button>
              </div>
              <div style={{ fontSize: '8.5px', color: '#94a3b8', lineHeight: '1.25' }}>
                {isIndividualSolar
                  ? `Fornece ${effectivePanelCount} saídas (+ Placa 1..${effectivePanelCount}) e ${effectivePanelCount} saídas (- Placa 1..${effectivePanelCount}) MC4 individuais (~${Math.round((selectedNode.data.watts || 800) / effectivePanelCount)}W cada), prontas para ligar no Conector MC4 Ramo Y.`
                  : 'Fornece apenas 1 par combinado (+ FV Solar e - FV Solar) com toda a potência consolidada do arranjo.'}
              </div>
            </div>
          </div>
        )}

        {isMc4Splitter && (
          <div
            style={{
              padding: '8px',
              borderRadius: '6px',
              background: 'rgba(56, 189, 248, 0.08)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <span style={{ fontSize: '10px', fontWeight: 800, color: '#38bdf8' }}>
              🔀 Configuração do Conector MC4 Ramo Y
            </span>

            {/* Vias */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span style={{ fontSize: '9px', color: '#cbd5e1' }}>
                Entradas (Vias em Paralelo):
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
                {[2, 3, 4, 5, 6, 8].map((ways) => (
                  <button
                    key={ways}
                    type="button"
                    onClick={() => handleSetMc4Ways(ways)}
                    style={{
                      padding: '4px 2px',
                      borderRadius: '4px',
                      fontSize: '9.5px',
                      fontWeight: currentMc4Ways === ways ? 800 : 600,
                      cursor: 'pointer',
                      background:
                        currentMc4Ways === ways
                          ? 'rgba(56, 189, 248, 0.35)'
                          : 'rgba(2, 6, 23, 0.6)',
                      border:
                        currentMc4Ways === ways
                          ? '1.5px solid #38bdf8'
                          : '1px solid rgba(148, 163, 184, 0.25)',
                      color: currentMc4Ways === ways ? '#ffffff' : '#94a3b8'
                    }}
                  >
                    {ways} Vias
                  </button>
                ))}
              </div>
            </div>

            {/* Polaridade */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span style={{ fontSize: '9px', color: '#cbd5e1' }}>
                Polaridade deste Conector:
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                <button
                  type="button"
                  onClick={() => handleSetMc4Polarity('pos')}
                  style={{
                    padding: '4px',
                    borderRadius: '4px',
                    fontSize: '9.5px',
                    fontWeight: currentMc4Polarity === 'pos' ? 800 : 600,
                    cursor: 'pointer',
                    background:
                      currentMc4Polarity === 'pos'
                        ? 'rgba(239, 68, 68, 0.3)'
                        : 'rgba(2, 6, 23, 0.6)',
                    border:
                      currentMc4Polarity === 'pos'
                        ? '1.5px solid #ef4444'
                        : '1px solid rgba(148, 163, 184, 0.25)',
                    color: currentMc4Polarity === 'pos' ? '#fca5a5' : '#94a3b8'
                  }}
                >
                  + Positivo (Vermelho)
                </button>
                <button
                  type="button"
                  onClick={() => handleSetMc4Polarity('neg')}
                  style={{
                    padding: '4px',
                    borderRadius: '4px',
                    fontSize: '9.5px',
                    fontWeight: currentMc4Polarity === 'neg' ? 800 : 600,
                    cursor: 'pointer',
                    background:
                      currentMc4Polarity === 'neg'
                        ? 'rgba(59, 130, 246, 0.3)'
                        : 'rgba(2, 6, 23, 0.6)',
                    border:
                      currentMc4Polarity === 'neg'
                        ? '1.5px solid #3b82f6'
                        : '1px solid rgba(148, 163, 184, 0.25)',
                    color: currentMc4Polarity === 'neg' ? '#93c5fd' : '#94a3b8'
                  }}
                >
                  - Negativo (Preto)
                </button>
              </div>
            </div>
          </div>
        )}

        <label style={{ fontSize: '10px', color: '#94a3b8' }}>
          Nome
          <input
            type="text"
            value={selectedNode.data.label}
            onChange={(e) =>
              onUpdateNodeData(selectedNode.id, (prev) => ({
                ...prev,
                label: e.target.value
              }))
            }
            style={{
              width: '100%',
              marginTop: '2px',
              padding: '5px 7px',
              borderRadius: '5px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-main)',
              fontSize: '11px'
            }}
          />
        </label>

        <label style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
          Subtítulo / Observação
          <input
            type="text"
            value={selectedNode.data.subtitle || ''}
            onChange={(e) =>
              onUpdateNodeData(selectedNode.id, (prev) => ({
                ...prev,
                subtitle: e.target.value
              }))
            }
            style={{
              width: '100%',
              marginTop: '2px',
              padding: '5px 7px',
              borderRadius: '5px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-main)',
              fontSize: '11px'
            }}
          />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '5px' }}>
          <label style={{ fontSize: '9.5px', color: 'var(--text-muted)' }}>
            Tensão (V)
            <input
              type="number"
              step="0.1"
              value={selectedNode.data.voltage}
              onChange={(e) => {
                const v = Math.max(1, parseFloat(e.target.value) || 12.8);
                onUpdateNodeData(selectedNode.id, (prev) => {
                  const next = {
                    ...prev,
                    voltage: v,
                    amps: prev.watts > 0 ? +(prev.watts / v).toFixed(1) : prev.amps
                  };
                  return isSolarPanelNode ? { ...next, ports: recomputeSolarPanelPorts(next) } : next;
                });
              }}
              style={{
                width: '100%',
                marginTop: '2px',
                padding: '4px 5px',
                borderRadius: '5px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-main)',
                fontSize: '11px'
              }}
            />
          </label>
          <label style={{ fontSize: '9.5px', color: 'var(--text-muted)' }}>
            {selectedNode.data.catalogId === 'outlet_12v_usb' || selectedNode.data.catalogId === 'outlet_usb'
              ? 'Potência Máx. (W)'
              : 'Potência (W)'}
            <input
              type="number"
              step="1"
              value={selectedNode.data.watts}
              onChange={(e) => {
                const w = Math.max(0, parseFloat(e.target.value) || 0);
                onUpdateNodeData(selectedNode.id, (prev) => {
                  const next = {
                    ...prev,
                    watts: w,
                    amps: prev.voltage > 0 ? +(w / prev.voltage).toFixed(1) : prev.amps
                  };
                  return isSolarPanelNode ? { ...next, ports: recomputeSolarPanelPorts(next) } : next;
                });
              }}
              style={{
                width: '100%',
                marginTop: '2px',
                padding: '4px 5px',
                borderRadius: '5px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-main)',
                fontSize: '11px'
              }}
            />
          </label>
          <label style={{ fontSize: '9.5px', color: 'var(--text-muted)' }}>
            {selectedNode.data.catalogId === 'outlet_12v_usb' || selectedNode.data.catalogId === 'outlet_usb'
              ? 'Corr. Máx. (A)'
              : 'Corr. (A)'}
            <input
              type="number"
              step="0.1"
              value={selectedNode.data.amps}
              onChange={(e) => {
                const a = Math.max(0, parseFloat(e.target.value) || 0);
                onUpdateNodeData(selectedNode.id, (prev) => {
                  const next = {
                    ...prev,
                    amps: a,
                    watts: prev.voltage > 0 ? +(a * prev.voltage).toFixed(1) : prev.watts
                  };
                  return isSolarPanelNode ? { ...next, ports: recomputeSolarPanelPorts(next) } : next;
                });
              }}
              style={{
                width: '100%',
                marginTop: '2px',
                padding: '4px 5px',
                borderRadius: '5px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-main)',
                fontSize: '11px'
              }}
            />
          </label>
        </div>

        <NodeProtectionConfig
          selectedNode={selectedNode}
          edges={edges}
          onUpdateNodeData={onUpdateNodeData}
        />

        {/* ─── Cabos / Conexões Ligadas a este Componente ─── */}
        {connectedEdges.length > 0 && (
          <div
            style={{
              padding: '8px',
              borderRadius: '6px',
              background: 'var(--bg-surface)',
              border: '1px solid rgba(56, 189, 248, 0.22)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <div style={{ fontSize: '10px', fontWeight: 800, color: '#38bdf8' }}>
              〰️ Cabos Conectados ({connectedEdges.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              {connectedEdges.map((edge) => {
                const isSource = edge.source === selectedNode.id;
                const otherNodeId = isSource ? edge.target : edge.source;
                const otherNode = nodes.find((n) => n.id === otherNodeId);
                const myHandleId = isSource ? edge.sourceHandle : edge.targetHandle;
                const myPort = selectedNode.data.ports.find((p) => p.id === myHandleId);
                const pol = edge.data?.polarity || myPort?.polarity || 'pos';
                const polMeta = POLARITY_META[pol] || POLARITY_META.pos;

                return (
                  <div
                    key={edge.id}
                    style={{
                      padding: '6px 7px',
                      borderRadius: '5px',
                      background: 'rgba(15, 23, 42, 0.85)',
                      border: `1px solid ${edge.data?.isOverloaded ? 'rgba(239, 68, 68, 0.6)' : 'rgba(148, 163, 184, 0.2)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '5px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0 }}>
                        <span
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            background: polMeta.color,
                            flexShrink: 0
                          }}
                        />
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            color: 'var(--text-main)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                          title={`${myPort?.label || 'Pino'} ➔ ${otherNode?.data.label || otherNodeId}`}
                        >
                          {myPort?.label || 'Pino'} ➔ {otherNode?.data.label || 'Componente'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}>
                        {onSelectEdge && (
                          <button
                            type="button"
                            onClick={() => onSelectEdge(edge.id)}
                            title="Abrir inspetor completo deste cabo"
                            style={{
                              background: 'rgba(56, 189, 248, 0.15)',
                              border: '1px solid rgba(56, 189, 248, 0.35)',
                              color: '#0284c7',
                              borderRadius: '4px',
                              padding: '1px 5px',
                              fontSize: '9px',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            🔍 Fio
                          </button>
                        )}
                        {onDeleteEdge && (
                          <button
                            type="button"
                            onClick={() => onDeleteEdge(edge.id)}
                            title="Desconectar / excluir este cabo"
                            style={{
                              background: 'rgba(239, 68, 68, 0.15)',
                              border: '1px solid rgba(239, 68, 68, 0.35)',
                              color: '#f87171',
                              borderRadius: '4px',
                              padding: '1px 5px',
                              fontSize: '9px',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </div>

                    {edge.data?.isOverloaded && edge.data.overloadWarning && (
                      <div
                        style={{
                          padding: '4px 6px',
                          borderRadius: '4px',
                          background: 'rgba(239, 68, 68, 0.2)',
                          border: '1px solid rgba(239, 68, 68, 0.5)',
                          color: '#fecaca',
                          fontSize: '9px',
                          fontWeight: 700,
                          lineHeight: 1.3
                        }}
                      >
                        ⚠️ {edge.data.overloadWarning}
                      </div>
                    )}

                    {/* Edição rápida de Bitola, Comprimento, Tensão e Polaridade direto no Componente */}
                    {onUpdateEdgeData && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                        <label style={{ fontSize: '8.5px', color: 'var(--text-muted)' }}>
                          Bitola (mm²)
                          <select
                            value={edge.data?.gaugeMm2 ?? 2.5}
                            onChange={(e) => {
                              const g = parseFloat(e.target.value) || 2.5;
                              onUpdateEdgeData(edge.id, (prev) => ({
                                ...prev,
                                gaugeMm2: g,
                                isManualGauge: true
                              }));
                            }}
                            style={{
                              width: '100%',
                              marginTop: '1px',
                              padding: '2px 3px',
                              borderRadius: '4px',
                              background: 'var(--bg-surface)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-main)',
                              fontSize: '9.5px',
                              fontWeight: 700
                            }}
                          >
                            {COPPER_WIRE_TABLE.map((w) => (
                              <option key={w.mm2} value={w.mm2}>
                                {w.mm2} mm²
                              </option>
                            ))}
                          </select>
                        </label>

                        <label style={{ fontSize: '8.5px', color: 'var(--text-muted)' }}>
                          Comp. (m)
                          <input
                            type="number"
                            min="0.1"
                            max="50"
                            step="0.1"
                            value={edge.data?.lengthMeters ?? 1.5}
                            onChange={(e) => {
                              const len = Math.max(0.1, parseFloat(e.target.value) || 0.5);
                              onUpdateEdgeData(edge.id, (prev) => ({
                                ...prev,
                                lengthMeters: len
                              }));
                            }}
                            style={{
                              width: '100%',
                              marginTop: '1px',
                              padding: '2px 4px',
                              borderRadius: '4px',
                              background: 'var(--bg-surface)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-main)',
                              fontSize: '9.5px'
                            }}
                          />
                        </label>

                        <label style={{ fontSize: '8.5px', color: 'var(--text-muted)' }}>
                          Tensão (V)
                          <select
                            value={edge.data?.isManualVoltage ? String(edge.data.voltage) : 'auto'}
                            onChange={(e) => {
                              const raw = e.target.value;
                              if (raw === 'auto') {
                                onUpdateEdgeData(edge.id, (prev) => ({
                                  ...prev,
                                  isManualVoltage: false
                                }));
                              } else {
                                const v = parseFloat(raw) || 12;
                                onUpdateEdgeData(edge.id, (prev) => ({
                                  ...prev,
                                  voltage: v,
                                  isManualVoltage: true
                                }));
                              }
                            }}
                            style={{
                              width: '100%',
                              marginTop: '1px',
                              padding: '2px 3px',
                              borderRadius: '4px',
                              background: 'var(--bg-surface)',
                              border: `1px solid ${edge.data?.hasVoltageMismatch ? 'rgba(239, 68, 68, 0.7)' : 'var(--border-color)'}`,
                              color: edge.data?.hasVoltageMismatch ? '#ef4444' : 'var(--text-main)',
                              fontSize: '9.5px',
                              fontWeight: 700
                            }}
                          >
                            <option value="auto">Auto ({edge.data?.voltage ?? 12.8}V)</option>
                            {STANDARD_ELECTRICAL_VOLTAGES.map((v) => (
                              <option key={v.value} value={String(v.value)}>
                                {v.label}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label style={{ fontSize: '8.5px', color: 'var(--text-muted)' }}>
                          Linha
                          <select
                            value={edge.data?.polarity || 'pos'}
                            onChange={(e) => {
                              const newPol = e.target.value as ElectricalPortPolarity;
                              onUpdateEdgeData(edge.id, (prev) => ({
                                ...prev,
                                polarity: newPol,
                                color: POLARITY_META[newPol].color
                              }));
                            }}
                            style={{
                              width: '100%',
                              marginTop: '1px',
                              padding: '2px 3px',
                              borderRadius: '4px',
                              background: 'var(--bg-surface)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-main)',
                              fontSize: '9.5px'
                            }}
                          >
                            <option value="pos">+ Pos</option>
                            <option value="neg">- Neg</option>
                            <option value="ac_phase">Fase AC</option>
                            <option value="ac_neutral">Neutro AC</option>
                            <option value="ac_ground">Terra PE</option>
                            <option value="signal">Sinal D+</option>
                          </select>
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ─── Editor Completo de Terminais / Pinos do Componente ─── */}
        <div
          style={{
            padding: '7px',
            borderRadius: '6px',
            background: 'rgba(2, 6, 23, 0.5)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '10px', fontWeight: 800, color: '#cbd5e1' }}>
              🔌 Pinos / Terminais ({selectedNode.data.ports.length})
            </span>
            <span style={{ fontSize: '8.5px', color: '#64748b' }}>
              Clique em ✏️ para editar pino
            </span>
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              maxHeight: '210px',
              overflowY: 'auto'
            }}
          >
            {selectedNode.data.ports.map((port) => {
              const meta = POLARITY_META[port.polarity] || POLARITY_META.pos;
              const isEditing = editingPortId === port.id;
              return (
                <div
                  key={port.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                    fontSize: '10px',
                    padding: '4px 6px',
                    borderRadius: '5px',
                    background: isEditing ? 'rgba(30, 41, 59, 0.95)' : 'rgba(15, 23, 42, 0.7)',
                    border: isEditing ? '1px solid rgba(56, 189, 248, 0.45)' : '1px solid transparent'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer', flex: 1 }}
                      onClick={() => setEditingPortId(isEditing ? null : port.id)}
                      title="Clique para editar nome, polaridade, lado e direção desta conexão"
                    >
                      <span
                        style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          background: meta.color,
                          border: `1px solid ${meta.handleBorder}`,
                          flexShrink: 0
                        }}
                      />
                      <span style={{ color: '#e2e8f0', fontWeight: isEditing ? 700 : 500 }}>{port.label}</span>
                      {port.voltage && port.voltage > 0 && (
                        <span
                          style={{
                            color: '#fbbf24',
                            background: 'rgba(245, 158, 11, 0.14)',
                            border: '1px solid rgba(245, 158, 11, 0.35)',
                            borderRadius: '3px',
                            padding: '0 4px',
                            fontSize: '8.5px',
                            fontWeight: 700
                          }}
                        >
                          {port.voltage}V
                        </span>
                      )}
                      {port.amps && port.amps > 0 && (
                        <span
                          style={{
                            color: '#38bdf8',
                            background: 'rgba(56, 189, 248, 0.14)',
                            border: '1px solid rgba(56, 189, 248, 0.32)',
                            borderRadius: '3px',
                            padding: '0 4px',
                            fontSize: '8.5px',
                            fontWeight: 700
                          }}
                        >
                          {port.watts ? `${port.watts}W · ` : ''}{port.amps}A
                        </span>
                      )}
                      {port.connectorType && (
                        <span
                          style={{
                            color: '#c4b5fd',
                            background: 'rgba(167, 139, 250, 0.14)',
                            border: '1px solid rgba(167, 139, 250, 0.3)',
                            borderRadius: '3px',
                            padding: '0 4px',
                            fontSize: '8.5px',
                            fontWeight: 700
                          }}
                        >
                          {CONNECTOR_META[port.connectorType]?.shortLabel || port.connectorType}
                        </span>
                      )}
                      {!isBusbar && (
                        <span style={{ color: '#64748b', fontSize: '9px' }}>
                          ({port.side} · {port.direction === 'in' ? 'IN' : port.direction === 'out' ? 'OUT' : 'Bi'})
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                      <button
                        type="button"
                        onClick={() => setEditingPortId(isEditing ? null : port.id)}
                        title={isEditing ? 'Fechar edição' : 'Editar pino/conexão'}
                        style={{
                          background: isEditing ? 'rgba(56, 189, 248, 0.2)' : 'transparent',
                          border: 'none',
                          borderRadius: '3px',
                          color: isEditing ? '#38bdf8' : '#94a3b8',
                          cursor: 'pointer',
                          fontSize: '10px',
                          padding: '1px 3px',
                          lineHeight: 1
                        }}
                      >
                        ✏️
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMovePort(port.id, -1)}
                        title="Mover para cima"
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#64748b',
                          cursor: 'pointer',
                          fontSize: '10px',
                          padding: '0 2px',
                          lineHeight: 1
                        }}
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMovePort(port.id, 1)}
                        title="Mover para baixo"
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#64748b',
                          cursor: 'pointer',
                          fontSize: '10px',
                          padding: '0 2px',
                          lineHeight: 1
                        }}
                      >
                        ▼
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateNodeData(selectedNode.id, (prev) => ({
                            ...prev,
                            ports: prev.ports.filter((p) => p.id !== port.id)
                          }))
                        }
                        title="Remover pino"
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#f87171',
                          cursor: 'pointer',
                          fontSize: '11px',
                          padding: '0 2px'
                        }}
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  {/* Painel Expandido de Edição Inline do Pino */}
                  {isEditing && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                        paddingTop: '4px',
                        borderTop: '1px solid rgba(148, 163, 184, 0.15)'
                      }}
                    >
                      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '4px' }}>
                        <input
                          type="text"
                          value={port.label}
                          onChange={(e) => handleUpdatePort(port.id, { label: e.target.value })}
                          placeholder="Nome do terminal"
                          style={{
                            padding: '3px 6px',
                            borderRadius: '4px',
                            background: 'rgba(2, 6, 23, 0.9)',
                            border: '1px solid rgba(56, 189, 248, 0.35)',
                            color: '#fff',
                            fontSize: '10px',
                            minWidth: 0
                          }}
                        />
                        <select
                          value={port.voltage ? String(port.voltage) : 'auto'}
                          onChange={(e) => {
                            const raw = e.target.value;
                            handleUpdatePort(port.id, {
                              voltage: raw === 'auto' ? undefined : parseFloat(raw)
                            });
                          }}
                          title="Tensão nominal deste pino/terminal"
                          style={{
                            padding: '3px',
                            borderRadius: '4px',
                            background: 'rgba(2, 6, 23, 0.9)',
                            border: '1px solid rgba(245, 158, 11, 0.35)',
                            color: '#fbbf24',
                            fontSize: '9.5px',
                            fontWeight: 700
                          }}
                        >
                          <option value="auto">Auto ({selectedNode.data.voltage}V)</option>
                          {STANDARD_ELECTRICAL_VOLTAGES.map((v) => (
                            <option key={v.value} value={String(v.value)}>
                              {v.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: isBusbar ? '1fr' : '1fr 1fr 1fr', gap: '4px' }}>
                        <select
                          value={port.polarity}
                          onChange={(e) =>
                            handleUpdatePort(port.id, { polarity: e.target.value as ElectricalPortPolarity })
                          }
                          style={{
                            padding: '3px',
                            borderRadius: '4px',
                            background: 'rgba(2, 6, 23, 0.9)',
                            border: '1px solid rgba(148, 163, 184, 0.25)',
                            color: '#fff',
                            fontSize: '9.5px'
                          }}
                        >
                          <option value="pos">+ Pos</option>
                          <option value="neg">- Neg</option>
                          <option value="ac_phase">Fase AC</option>
                          <option value="ac_neutral">Neutro AC</option>
                          <option value="ac_ground">Terra PE</option>
                          <option value="signal">Sinal D+</option>
                        </select>
                        {!isBusbar && (
                          <select
                            value={port.side}
                            onChange={(e) =>
                              handleUpdatePort(port.id, { side: e.target.value as ElectricalPortSide })
                            }
                            style={{
                              padding: '3px',
                              borderRadius: '4px',
                              background: 'rgba(2, 6, 23, 0.9)',
                              border: '1px solid rgba(148, 163, 184, 0.25)',
                              color: '#fff',
                              fontSize: '9.5px'
                            }}
                          >
                            <option value="left">Esq</option>
                            <option value="right">Dir</option>
                            <option value="top">Topo</option>
                            <option value="bottom">Base</option>
                          </select>
                        )}
                        {!isBusbar && (
                          <select
                            value={port.direction}
                            onChange={(e) =>
                              handleUpdatePort(port.id, { direction: e.target.value as ElectricalPortDirection })
                            }
                            style={{
                              padding: '3px',
                              borderRadius: '4px',
                              background: 'rgba(2, 6, 23, 0.9)',
                              border: '1px solid rgba(148, 163, 184, 0.25)',
                              color: '#fff',
                              fontSize: '9.5px'
                            }}
                          >
                            <option value="bidirectional">Bi</option>
                            <option value="in">IN</option>
                            <option value="out">OUT</option>
                          </select>
                        )}
                      </div>
                      <label style={{ fontSize: '9px', color: '#94a3b8' }}>
                        Tipo de Conector do Terminal
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                          <ConnectorIllustration
                            type={port.connectorType || suggestConnectorForPort(selectedNode, port)}
                            size={26}
                          />
                          <select
                            value={port.connectorType || 'auto'}
                            onChange={(e) => {
                              const raw = e.target.value;
                              handleUpdatePort(port.id, {
                                connectorType:
                                  raw === 'auto' ? undefined : (raw as ElectricalConnectorType)
                              });
                            }}
                            style={{
                              flex: 1,
                              padding: '3px',
                              borderRadius: '4px',
                              background: 'rgba(2, 6, 23, 0.9)',
                              border: '1px solid rgba(148, 163, 184, 0.25)',
                              color: '#e2e8f0',
                              fontSize: '9.5px'
                            }}
                          >
                            <option value="auto">⚡ Automático (Padrão do Componente)</option>
                            {Object.values(CONNECTOR_META).map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Adicionar Novo Pino */}
          <form
            onSubmit={handleAddPort}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              borderTop: '1px solid rgba(148, 163, 184, 0.14)',
              paddingTop: '6px'
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '4px' }}>
              <input
                type="text"
                placeholder="Novo pino (ex: + 12V Aux)"
                value={newPortLabel}
                onChange={(e) => setNewPortLabel(e.target.value)}
                style={{
                  padding: '4px 6px',
                  borderRadius: '4px',
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  color: '#fff',
                  fontSize: '10px',
                  minWidth: 0
                }}
              />
              <select
                value={newPortVoltage}
                onChange={(e) => setNewPortVoltage(e.target.value)}
                title="Voltagem do novo pino"
                style={{
                  padding: '4px 4px',
                  borderRadius: '4px',
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(245, 158, 11, 0.35)',
                  color: '#fbbf24',
                  fontSize: '9.5px',
                  fontWeight: 700
                }}
              >
                <option value="">Auto ({selectedNode.data.voltage}V)</option>
                {STANDARD_ELECTRICAL_VOLTAGES.map((v) => (
                  <option key={v.value} value={String(v.value)}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: isBusbar ? '1fr' : '1fr 1fr 1fr', gap: '4px' }}>
              <select
                value={newPortPolarity}
                onChange={(e) => setNewPortPolarity(e.target.value as ElectricalPortPolarity)}
                style={{
                  padding: '3px',
                  borderRadius: '4px',
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  color: '#fff',
                  fontSize: '9.5px'
                }}
              >
                <option value="pos">+ Pos</option>
                <option value="neg">- Neg</option>
                <option value="ac_phase">Fase AC</option>
                <option value="ac_neutral">Neutro AC</option>
                <option value="ac_ground">Terra PE</option>
                <option value="signal">Sinal D+</option>
              </select>
              {!isBusbar && (
                <select
                  value={newPortSide}
                  onChange={(e) => setNewPortSide(e.target.value as ElectricalPortSide)}
                  style={{
                    padding: '3px',
                    borderRadius: '4px',
                    background: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                    color: '#fff',
                    fontSize: '9.5px'
                  }}
                >
                  <option value="left">Esq</option>
                  <option value="right">Dir</option>
                  <option value="top">Topo</option>
                  <option value="bottom">Base</option>
                </select>
              )}
              {!isBusbar && (
                <select
                  value={newPortDir}
                  onChange={(e) => setNewPortDir(e.target.value as ElectricalPortDirection)}
                  style={{
                    padding: '3px',
                    borderRadius: '4px',
                    background: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                    color: '#fff',
                    fontSize: '9.5px'
                  }}
                >
                  <option value="bidirectional">Bi</option>
                  <option value="in">IN</option>
                  <option value="out">OUT</option>
                </select>
              )}
            </div>
            <button
              type="submit"
              className="btn-compact primary"
              style={{ fontSize: '10px', padding: '4px', fontWeight: 700 }}
            >
              + Adicionar Pino
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
