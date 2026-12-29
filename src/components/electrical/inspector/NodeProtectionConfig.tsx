import React from 'react';
import type { Edge, Node } from '@xyflow/react';
import {
  CONNECTOR_META,
  ElectricalConnectorType,
  ElectricalEdgeData,
  ElectricalNodeData,
  FUSE_COLOR_TABLE,
  INLINE_FUSE_META,
  InlineFuseType,
  buildBreakerPorts,
  buildBusbarPorts,
  buildFuseBoxPorts,
  getFuseColorSpec,
  suggestBladeFuseAmps
} from '../../../types/electricalPlanar';
import {
  STANDARD_AC_BREAKER_RATINGS,
  STANDARD_DC_BREAKER_RATINGS,
  STANDARD_BATTERY_SWITCH_RATINGS,
  STANDARD_DC_SWITCH_RATINGS,
  STANDARD_PROTECTION_RATINGS,
  STANDARD_TRANSFER_SWITCH_RATINGS,
  computeSwitchOrBreakerCurrent,
  getWireMaxAmps,
  isBatteryDisconnectNode,
  isBreakerNode,
  isInlineFuseNode,
  isSwitchNode,
  isTransferSwitchNode,
  normalizeBreakerRating,
  suggestBreakerRating,
  suggestInlineFuseRating,
  suggestSwitchRating,
  suggestTransferSwitchRating
} from '../../../utils/electricalCalculations';
import { ConnectorIllustration } from '../schematic/ConnectorIllustration';
import { FUSE_BOX_PRESETS, getFuseBoxPreset } from '../../../data/fuseBoxPresets';
import { BUSBAR_PRESETS, getBusbarPreset } from '../../../data/busbarPresets';

interface NodeProtectionConfigProps {
  selectedNode: Node<ElectricalNodeData>;
  edges: Edge<ElectricalEdgeData>[];
  onUpdateNodeData: (
    nodeId: string,
    updater: (prev: ElectricalNodeData) => ElectricalNodeData
  ) => void;
}

export const NodeProtectionConfig: React.FC<NodeProtectionConfigProps> = ({
  selectedNode,
  edges,
  onUpdateNodeData
}) => {
  const isSwitch = isSwitchNode(selectedNode.data);
  const isTransfer = isTransferSwitchNode(selectedNode.data);
  const isBreaker = isBreakerNode(selectedNode.data);
  const isInlineFuse = isInlineFuseNode(selectedNode.data);
  const isBatteryDisconnect = isBatteryDisconnectNode(selectedNode.data);
  const isAcBreaker =
    isBreaker &&
    (selectedNode.data.catalogId === 'breaker_ac' ||
      selectedNode.data.ports.some(
        (p) => p.polarity === 'ac_phase' || p.polarity === 'ac_neutral'
      ));

  const circuitAmps =
    isSwitch || isTransfer || isBreaker || isInlineFuse
      ? computeSwitchOrBreakerCurrent(
          selectedNode,
          edges,
          (e) => e.data?.currentAmps || 0
        )
      : 0;

  const suggestedSwitchAmps = isTransfer
    ? suggestTransferSwitchRating(circuitAmps)
    : suggestSwitchRating(circuitAmps, isBatteryDisconnect);
  const switchRatingOptions = isTransfer
    ? STANDARD_TRANSFER_SWITCH_RATINGS
    : isBatteryDisconnect
      ? STANDARD_BATTERY_SWITCH_RATINGS
      : STANDARD_DC_SWITCH_RATINGS;
  const activeSwitchAmps =
    selectedNode.data.isManualSwitchAmps && selectedNode.data.switchAmps
      ? selectedNode.data.switchAmps
      : circuitAmps > 0
        ? suggestedSwitchAmps
        : undefined;
  const isSwitchOverloaded = Boolean(
    activeSwitchAmps && activeSwitchAmps > 0 && circuitAmps > activeSwitchAmps
  );

  const connectedWireAmpacities = edges
    .filter((e) => e.source === selectedNode.id || e.target === selectedNode.id)
    .map((e) => e.data?.gaugeMm2)
    .filter((g): g is number => typeof g === 'number' && g > 0)
    .map((g) => getWireMaxAmps(g));
  const maxConnectedWireAmpacity =
    connectedWireAmpacities.length > 0 ? Math.min(...connectedWireAmpacities) : undefined;

  const suggestedBreakerAmps = suggestBreakerRating(circuitAmps, isAcBreaker, maxConnectedWireAmpacity);
  const breakerRatingOptions = isAcBreaker
    ? STANDARD_AC_BREAKER_RATINGS
    : STANDARD_DC_BREAKER_RATINGS;
  const activeBreakerAmps =
    selectedNode.data.isManualBreaker && selectedNode.data.breakerAmps
      ? normalizeBreakerRating(selectedNode.data.breakerAmps, isAcBreaker)
      : circuitAmps > 0
        ? suggestedBreakerAmps
        : undefined;
  const isBreakerOverloaded = Boolean(
    activeBreakerAmps && activeBreakerAmps > 0 && circuitAmps > activeBreakerAmps
  );

  return (
    <>
      {/* Config específica: Tomada Externa AC (127V / 220V) */}
      {selectedNode.data.catalogId === 'outlet_ac_ext' && (
        <div
          style={{
            padding: '7px',
            borderRadius: '6px',
            background: 'rgba(2, 6, 23, 0.5)',
            border: '1px solid rgba(249, 115, 22, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          <div style={{ fontSize: '10px', fontWeight: 800, color: '#fb923c' }}>
            🔌 Tensão da Tomada Externa (AC)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
            {([127, 220] as const).map((v) => {
              const isActive =
                v === 127
                  ? selectedNode.data.voltage >= 100 && selectedNode.data.voltage <= 135
                  : selectedNode.data.voltage >= 200;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() =>
                    onUpdateNodeData(selectedNode.id, (prev) => ({
                      ...prev,
                      voltage: v,
                      amps: prev.watts > 0 ? +(prev.watts / v).toFixed(1) : prev.amps
                    }))
                  }
                  style={{
                    padding: '6px 8px',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    fontSize: '11px',
                    fontWeight: 800,
                    fontFamily: 'var(--font-mono)',
                    background: isActive
                      ? 'rgba(249, 115, 22, 0.25)'
                      : 'rgba(15, 23, 42, 0.85)',
                    border: isActive
                      ? '1.5px solid #fb923c'
                      : '1px solid rgba(148, 163, 184, 0.25)',
                    color: isActive ? '#fed7aa' : '#94a3b8'
                  }}
                >
                  {v}V AC
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: '8.5px', color: '#94a3b8', lineHeight: 1.35 }}>
            Seleciona a tensão da rede elétrica externa (127V ou 220V). Cabos AC e a corrente da Fonte Usina Bivolt são recalculados automaticamente.
          </div>
        </div>
      )}

      {/* Config específica: Fonte Usina (Bivolt Automático 127V / 220V) */}
      {(selectedNode.data.systemKey === 'usina' ||
        selectedNode.data.catalogId === 'sys_usina') && (
        <div
          style={{
            padding: '7px',
            borderRadius: '6px',
            background: 'rgba(2, 6, 23, 0.5)',
            border: '1px solid rgba(56, 189, 248, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          <div style={{ fontSize: '10px', fontWeight: 800, color: '#38bdf8' }}>
            ⚡ Entrada AC — Bivolt (127V / 220V)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '5px' }}>
            {(
              [
                { key: 'auto', label: 'Bivolt', value: undefined },
                { key: '127', label: '127V', value: 127 as const },
                { key: '220', label: '220V', value: 220 as const }
              ] as const
            ).map((opt) => {
              const isActive = selectedNode.data.acInputVoltage === opt.value;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() =>
                    onUpdateNodeData(selectedNode.id, (prev) => ({
                      ...prev,
                      acInputVoltage: opt.value
                    }))
                  }
                  style={{
                    padding: '5px 6px',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    fontSize: '10.5px',
                    fontWeight: 800,
                    fontFamily: 'var(--font-mono)',
                    background: isActive
                      ? 'rgba(56, 189, 248, 0.24)'
                      : 'rgba(15, 23, 42, 0.85)',
                    border: isActive
                      ? '1.5px solid #38bdf8'
                      : '1px solid rgba(148, 163, 184, 0.25)',
                    color: isActive ? '#e0f2fe' : '#94a3b8'
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: '8.5px', color: '#94a3b8', lineHeight: 1.35 }}>
            Bivolt automático (100V–250V AC). Em <strong>Bivolt</strong>, acompanha automaticamente a tensão da Tomada Externa (127V ou 220V) sem alerta de incompatibilidade.
          </div>
        </div>
      )}

      {/* Config específica: Conector / Emenda */}
      {selectedNode.data.kind === 'connector' && (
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
          <div style={{ fontSize: '10px', fontWeight: 800, color: '#a78bfa' }}>
            🔌 Tipo de Conector
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ConnectorIllustration
              type={selectedNode.data.connectorType || 'anderson'}
              size={38}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <select
                value={selectedNode.data.connectorType || 'anderson'}
                onChange={(e) => {
                  const nextType = e.target.value as ElectricalConnectorType;
                  const meta = CONNECTOR_META[nextType];
                  onUpdateNodeData(selectedNode.id, (prev) => ({
                    ...prev,
                    connectorType: nextType,
                    subtitle: meta ? `${meta.label}` : prev.subtitle,
                    ports: prev.ports.map((p) => ({
                      ...p,
                      connectorType: nextType
                    }))
                  }));
                }}
                style={{
                  width: '100%',
                  padding: '5px 6px',
                  borderRadius: '5px',
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  color: '#fff',
                  fontSize: '11px'
                }}
              >
                {Object.values(CONNECTOR_META)
                  .filter((c) => c.id !== 'none')
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
              </select>
              <div style={{ fontSize: '8.5px', color: '#94a3b8', marginTop: '3px' }}>
                {CONNECTOR_META[selectedNode.data.connectorType || 'anderson']?.description}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Config específica: Interruptor 12V, Chave Geral DC e Chave Comutadora AC */}
      {(isSwitch || isTransfer) && (
        <div
          style={{
            padding: '8px',
            borderRadius: '6px',
            background: 'rgba(2, 6, 23, 0.5)',
            border: isSwitchOverloaded
              ? '1px solid rgba(239, 68, 68, 0.65)'
              : '1px solid rgba(56, 189, 248, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          <div style={{ fontSize: '10px', fontWeight: 800, color: isSwitchOverloaded ? '#f87171' : '#38bdf8' }}>
            {isTransfer
              ? '🎛️ Dimensionamento da Chave Comutadora AC'
              : isBatteryDisconnect
                ? '🔑 Dimensionamento da Chave Geral DC'
                : '🔘 Dimensionamento do Interruptor / Chave'}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '5px',
              background: 'rgba(15, 23, 42, 0.7)',
              padding: '6px',
              borderRadius: '5px',
              fontSize: '9.5px'
            }}
          >
            <div>
              <div style={{ color: '#94a3b8' }}>Corrente no Circuito</div>
              <div
                style={{
                  fontWeight: 800,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11.5px',
                  color: circuitAmps > 0 ? '#f8fafc' : '#64748b'
                }}
              >
                {circuitAmps > 0 ? `${circuitAmps} A` : 'Sem carga'}
              </div>
            </div>
            <div>
              <div style={{ color: '#94a3b8' }}>Sugerido (+25%)</div>
              <div
                style={{
                  fontWeight: 800,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11.5px',
                  color: circuitAmps > 0 ? '#34d399' : '#64748b'
                }}
              >
                {circuitAmps > 0 ? `${suggestedSwitchAmps} A` : '—'}
              </div>
            </div>
          </div>

          <label style={{ fontSize: '9.5px', color: '#94a3b8' }}>
            Amperagem da Chave (A)
            <select
              value={
                selectedNode.data.isManualSwitchAmps && selectedNode.data.switchAmps
                  ? String(selectedNode.data.switchAmps)
                  : 'auto'
              }
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === 'auto') {
                  const autoAmps = circuitAmps > 0 ? suggestedSwitchAmps : undefined;
                  onUpdateNodeData(selectedNode.id, (prev) => ({
                    ...prev,
                    switchAmps: autoAmps,
                    isManualSwitchAmps: false,
                    measuredAmps: circuitAmps,
                    ports: prev.ports.map((p) =>
                      (isSwitch && p.id === 'led_neg') || p.polarity === 'signal' || p.polarity === 'ac_ground'
                        ? p
                        : { ...p, maxAmps: autoAmps }
                    )
                  }));
                  return;
                }
                const amps = parseInt(raw, 10) || 20;
                onUpdateNodeData(selectedNode.id, (prev) => ({
                  ...prev,
                  switchAmps: amps,
                  isManualSwitchAmps: true,
                  measuredAmps: circuitAmps,
                  ports: prev.ports.map((p) =>
                    (isSwitch && p.id === 'led_neg') || p.polarity === 'signal' || p.polarity === 'ac_ground'
                      ? p
                      : { ...p, maxAmps: amps }
                  )
                }));
              }}
              style={{
                width: '100%',
                marginTop: '3px',
                padding: '5px 6px',
                borderRadius: '5px',
                background: 'rgba(15, 23, 42, 0.9)',
                border: '1px solid rgba(148, 163, 184, 0.25)',
                color: '#fff',
                fontSize: '11px'
              }}
            >
              <option value="auto">
                ⚡ Auto ({circuitAmps > 0 ? `${suggestedSwitchAmps}A` : 'Pela Carga'})
              </option>
              {switchRatingOptions.map((r) => (
                <option key={r} value={String(r)}>
                  {r}A (Manual)
                </option>
              ))}
            </select>
          </label>

          {isSwitchOverloaded && (
            <div
              style={{
                padding: '5px 6px',
                borderRadius: '4px',
                background: 'rgba(239, 68, 68, 0.2)',
                border: '1px solid rgba(239, 68, 68, 0.55)',
                color: '#fecaca',
                fontSize: '9.5px',
                fontWeight: 700
              }}
            >
              ⚠️ Sobrecarga! O circuito exige {circuitAmps}A, acima da chave manual de {activeSwitchAmps}A (use {suggestedSwitchAmps}A+).
            </div>
          )}

          {isSwitch && !isBatteryDisconnect && circuitAmps > 24 && (
            <div
              style={{
                padding: '5px 6px',
                borderRadius: '4px',
                background: 'rgba(245, 158, 11, 0.14)',
                border: '1px solid rgba(245, 158, 11, 0.45)',
                color: '#fde68a',
                fontSize: '9px',
                lineHeight: 1.35
              }}
            >
              💡 Corrente acima de 24A ({suggestedSwitchAmps}A sugerido): prefira relé automotivo ou Chave Geral / Seccionadora DC em vez de botão gangorra comum.
            </div>
          )}

          <div style={{ fontSize: '8.5px', color: '#94a3b8', lineHeight: 1.35 }}>
            {isTransfer
              ? 'Calculada pela maior corrente entre as fontes (Rede Externa ou Inversor) e as cargas na saída, com margem de segurança de 25%.'
              : 'Calculada automaticamente pela soma das cargas ligadas na chave com folga de segurança de 25%.'}
          </div>
        </div>
      )}

      {/* Config específica: Fusível Avulso (MIDI / ANL / Lâmina) */}
      {isInlineFuse && (() => {
        const fuseType: InlineFuseType = selectedNode.data.inlineFuseType || 'midi';
        const fuseMeta = INLINE_FUSE_META[fuseType] || INLINE_FUSE_META.midi;
        const suggestedInlineAmps = suggestInlineFuseRating(circuitAmps, fuseType, maxConnectedWireAmpacity);
        const activeInlineAmps =
          selectedNode.data.isManualBreaker && selectedNode.data.breakerAmps
            ? selectedNode.data.breakerAmps
            : circuitAmps > 0
              ? suggestedInlineAmps
              : undefined;
        const isInlineOverloaded = Boolean(
          activeInlineAmps && activeInlineAmps > 0 && circuitAmps > activeInlineAmps
        );

        return (
          <div
            style={{
              padding: '8px',
              borderRadius: '6px',
              background: 'rgba(2, 6, 23, 0.5)',
              border: isInlineOverloaded
                ? '1px solid rgba(239, 68, 68, 0.65)'
                : '1px solid rgba(245, 158, 11, 0.4)',
              display: 'flex',
              flexDirection: 'column',
              gap: '7px'
            }}
          >
            <div style={{ fontSize: '10px', fontWeight: 800, color: isInlineOverloaded ? '#f87171' : '#fbbf24' }}>
              🧨 Fusível Avulso (MIDI / ANL / Lâmina)
            </div>

            <div>
              <div style={{ fontSize: '9.5px', color: '#94a3b8', marginBottom: '4px' }}>
                Tipo do Fusível:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
                {(['midi', 'anl', 'blade'] as InlineFuseType[]).map((ft) => {
                  const meta = INLINE_FUSE_META[ft];
                  const isActive = fuseType === ft;
                  return (
                    <button
                      key={ft}
                      type="button"
                      onClick={() =>
                        onUpdateNodeData(selectedNode.id, (prev) => {
                          const nextRatings = meta.ratings;
                          const nextAuto = circuitAmps > 0 ? suggestInlineFuseRating(circuitAmps, ft, maxConnectedWireAmpacity) : undefined;
                          const nextManual =
                            prev.isManualBreaker && prev.breakerAmps && nextRatings.includes(prev.breakerAmps)
                              ? prev.breakerAmps
                              : undefined;
                          const nextAmps = nextManual ?? nextAuto;
                          return {
                            ...prev,
                            inlineFuseType: ft,
                            isManualBreaker: Boolean(nextManual),
                            breakerAmps: nextAmps,
                            subtitle: `${meta.label} (${ft === 'blade' ? 'ATO/ATC' : ft === 'anl' ? 'Alta Corrente' : 'Parafusado'}) · ${nextManual ? 'Manual' : 'Auto'}`,
                            ports: prev.ports.map((p) => ({ ...p, maxAmps: nextAmps }))
                          };
                        })
                      }
                      style={{
                        padding: '5px 4px',
                        borderRadius: '5px',
                        cursor: 'pointer',
                        fontSize: '10px',
                        fontWeight: 800,
                        background: isActive ? 'rgba(245, 158, 11, 0.25)' : 'rgba(15, 23, 42, 0.75)',
                        border: isActive ? '1px solid #f59e0b' : '1px solid rgba(148, 163, 184, 0.25)',
                        color: isActive ? '#fde68a' : '#cbd5e1'
                      }}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>
              <div style={{ fontSize: '8.5px', color: '#94a3b8', marginTop: '3px', lineHeight: 1.3 }}>
                {fuseMeta.description}
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '5px',
                background: 'rgba(15, 23, 42, 0.7)',
                padding: '6px',
                borderRadius: '5px',
                fontSize: '10px'
              }}
            >
              <div>
                <div style={{ fontSize: '8.5px', color: '#94a3b8' }}>Carga do Circuito</div>
                <strong style={{ color: '#e2e8f0', fontFamily: 'var(--font-mono)' }}>
                  {circuitAmps > 0 ? `${circuitAmps}A` : '0A'}
                </strong>
              </div>
              <div>
                <div style={{ fontSize: '8.5px', color: '#94a3b8' }}>Fusível ({fuseMeta.label})</div>
                <strong
                  style={{
                    color: isInlineOverloaded ? '#f87171' : '#34d399',
                    fontFamily: 'var(--font-mono)'
                  }}
                >
                  {activeInlineAmps ? `${activeInlineAmps}A` : 'Auto'}
                </strong>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>Amperagem Nominal:</span>
                {selectedNode.data.isManualBreaker && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateNodeData(selectedNode.id, (prev) => ({
                        ...prev,
                        isManualBreaker: false,
                        breakerAmps: circuitAmps > 0 ? suggestedInlineAmps : undefined,
                        ports: prev.ports.map((p) => ({
                          ...p,
                          maxAmps: circuitAmps > 0 ? suggestedInlineAmps : undefined
                        }))
                      }))
                    }
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#38bdf8',
                      fontSize: '9px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    ↺ Voltar p/ Auto
                  </button>
                )}
              </div>
              <select
                value={selectedNode.data.isManualBreaker && selectedNode.data.breakerAmps ? String(selectedNode.data.breakerAmps) : 'auto'}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'auto') {
                    onUpdateNodeData(selectedNode.id, (prev) => ({
                      ...prev,
                      isManualBreaker: false,
                      breakerAmps: circuitAmps > 0 ? suggestedInlineAmps : undefined,
                      ports: prev.ports.map((p) => ({
                        ...p,
                        maxAmps: circuitAmps > 0 ? suggestedInlineAmps : undefined
                      }))
                    }));
                  } else {
                    const ampsVal = parseFloat(val);
                    onUpdateNodeData(selectedNode.id, (prev) => ({
                      ...prev,
                      isManualBreaker: true,
                      breakerAmps: ampsVal,
                      ports: prev.ports.map((p) => ({ ...p, maxAmps: ampsVal }))
                    }));
                  }
                }}
                style={{
                  width: '100%',
                  padding: '5px 6px',
                  borderRadius: '5px',
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  color: '#fff',
                  fontSize: '11px'
                }}
              >
                <option value="auto">
                  ⚡ Automático ({circuitAmps > 0 ? `${suggestedInlineAmps}A` : 'Aguardando carga'})
                </option>
                {fuseMeta.ratings.map((r) => (
                  <option key={r} value={String(r)}>
                    {r}A · {fuseMeta.label}
                  </option>
                ))}
              </select>
            </div>

            {isInlineOverloaded && (
              <div
                style={{
                  padding: '5px 6px',
                  borderRadius: '4px',
                  background: 'rgba(239, 68, 68, 0.16)',
                  border: '1px solid rgba(239, 68, 68, 0.45)',
                  color: '#fca5a5',
                  fontSize: '9.5px',
                  fontWeight: 700
                }}
              >
                ⚠️ Sobrecarga! O circuito exige {circuitAmps}A, acima do fusível de {activeInlineAmps}A (use {suggestedInlineAmps}A).
              </div>
            )}
          </div>
        );
      })()}

      {/* Config específica: Caixa de Disjuntor */}
      {isBreaker && (
        <div
          style={{
            padding: '7px',
            borderRadius: '6px',
            background: 'rgba(2, 6, 23, 0.5)',
            border: isBreakerOverloaded
              ? '1px solid rgba(239, 68, 68, 0.65)'
              : '1px solid rgba(248, 113, 113, 0.3)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          <div style={{ fontSize: '10px', fontWeight: 800, color: '#f87171' }}>
            🛡️ Configuração do Disjuntor
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '5px',
              background: 'rgba(15, 23, 42, 0.7)',
              padding: '5px 6px',
              borderRadius: '5px',
              fontSize: '9.5px'
            }}
          >
            <div>
              <div style={{ color: '#94a3b8' }}>Corrente no Circuito</div>
              <div
                style={{
                  fontWeight: 800,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  color: circuitAmps > 0 ? '#f8fafc' : '#64748b'
                }}
              >
                {circuitAmps > 0 ? `${circuitAmps} A` : 'Sem carga'}
              </div>
            </div>
            <div>
              <div style={{ color: '#94a3b8' }}>Sugerido (+25%)</div>
              <div
                style={{
                  fontWeight: 800,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  color: circuitAmps > 0 ? '#34d399' : '#64748b'
                }}
              >
                {circuitAmps > 0 ? `${suggestedBreakerAmps} A` : '—'}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <label style={{ fontSize: '9.5px', color: '#94a3b8' }}>
              Amperagem (A)
              <select
                value={
                  selectedNode.data.isManualBreaker && selectedNode.data.breakerAmps
                    ? String(normalizeBreakerRating(selectedNode.data.breakerAmps, isAcBreaker))
                    : 'auto'
                }
                onChange={(e) => {
                  const raw = e.target.value;
                  const poles = selectedNode.data.breakerPoles || 2;
                  if (raw === 'auto') {
                    const autoAmps = circuitAmps > 0 ? suggestedBreakerAmps : undefined;
                    onUpdateNodeData(selectedNode.id, (prev) => ({
                      ...prev,
                      breakerAmps: autoAmps,
                      isManualBreaker: false,
                      measuredAmps: circuitAmps,
                      ports: buildBreakerPorts(autoAmps, poles, isAcBreaker)
                    }));
                    return;
                  }
                  const amps = parseInt(raw, 10) || (isAcBreaker ? 20 : 63);
                  onUpdateNodeData(selectedNode.id, (prev) => ({
                    ...prev,
                    breakerAmps: amps,
                    isManualBreaker: true,
                    measuredAmps: circuitAmps,
                    ports: buildBreakerPorts(amps, poles, isAcBreaker)
                  }));
                }}
                style={{
                  width: '100%',
                  marginTop: '2px',
                  padding: '4px',
                  borderRadius: '5px',
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  color: '#fff',
                  fontSize: '11px'
                }}
              >
                <option value="auto">
                  ⚡ Auto ({circuitAmps > 0 ? `${suggestedBreakerAmps}A` : 'Pela Carga'})
                </option>
                {breakerRatingOptions.map((r) => (
                  <option key={r} value={String(r)}>
                    {r}A
                  </option>
                ))}
              </select>
            </label>
            <label style={{ fontSize: '9.5px', color: '#94a3b8' }}>
              Polos
              <select
                value={selectedNode.data.breakerPoles || 2}
                onChange={(e) => {
                  const poles = (parseInt(e.target.value) === 1 ? 1 : 2) as 1 | 2;
                  onUpdateNodeData(selectedNode.id, (prev) => ({
                    ...prev,
                    breakerPoles: poles,
                    ports: buildBreakerPorts(activeBreakerAmps, poles, isAcBreaker)
                  }));
                }}
                style={{
                  width: '100%',
                  marginTop: '2px',
                  padding: '4px',
                  borderRadius: '5px',
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  color: '#fff',
                  fontSize: '11px'
                }}
              >
                <option value={1}>1 Polo (Unipolar)</option>
                <option value={2}>2 Polos (Bipolar)</option>
              </select>
            </label>
          </div>

          {isBreakerOverloaded && (
            <div
              style={{
                padding: '5px 6px',
                borderRadius: '4px',
                background: 'rgba(239, 68, 68, 0.2)',
                border: '1px solid rgba(239, 68, 68, 0.55)',
                color: '#fecaca',
                fontSize: '9.5px',
                fontWeight: 700
              }}
            >
              ⚠️ Sobrecarga! O circuito exige {circuitAmps}A, acima do disjuntor manual de {activeBreakerAmps}A (use {suggestedBreakerAmps}A+).
            </div>
          )}
        </div>
      )}

      {/* Config específica: Barramento (Modelos Predefinidos) */}
      {selectedNode.data.kind === 'busbar' && (() => {
        const isAcBusbar = selectedNode.data.busbarPolarity === 'ac_phase';
        const activeBbPreset = !isAcBusbar
          ? getBusbarPreset({
              presetId: selectedNode.data.busbarPresetId,
              termCount: selectedNode.data.busbarTermCount,
              studSize: selectedNode.data.busbarStudSize
            })
          : null;
        return (
        <div
          style={{
            padding: '7px',
            borderRadius: '6px',
            background: 'rgba(2, 6, 23, 0.5)',
            border: !isAcBusbar ? '1px solid rgba(52, 211, 153, 0.35)' : undefined,
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          {activeBbPreset && (
            <>
              <div style={{ fontSize: '10px', fontWeight: 800, color: '#34d399' }}>
                🧱 Modelo do Barramento ({activeBbPreset.maxAmps}A)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                {BUSBAR_PRESETS.map((preset) => {
                  const isAct = activeBbPreset.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        const pol = selectedNode.data.busbarPolarity || 'pos';
                        onUpdateNodeData(selectedNode.id, (prev) => ({
                          ...prev,
                          busbarPresetId: preset.id,
                          busbarStudSize: preset.studSize,
                          busbarTermCount: preset.defaultTermCount,
                          subtitle: `${preset.shortName} (${preset.dimensionsMm.width}×${preset.dimensionsMm.height}mm) · ${preset.maxAmps}A`,
                          ports: buildBusbarPorts(pol, preset.defaultTermCount)
                        }));
                      }}
                      style={{
                        padding: '5px 4px',
                        borderRadius: '5px',
                        cursor: 'pointer',
                        fontSize: '9.5px',
                        fontWeight: 800,
                        textAlign: 'center',
                        background: isAct
                          ? 'rgba(52, 211, 153, 0.22)'
                          : 'rgba(15, 23, 42, 0.85)',
                        border: isAct
                          ? '1.5px solid #34d399'
                          : '1px solid rgba(148, 163, 184, 0.25)',
                        color: isAct ? '#a7f3d0' : '#cbd5e1',
                        lineHeight: 1.25
                      }}
                    >
                      <div>{preset.shortName}</div>
                      <div style={{ fontSize: '8px', fontWeight: 600, opacity: 0.85 }}>
                        {preset.dimensionsMm.width}×{preset.dimensionsMm.height}mm
                      </div>
                    </button>
                  );
                })}
              </div>
              <div
                style={{
                  padding: '4px 6px',
                  borderRadius: '4px',
                  background: 'rgba(15, 23, 42, 0.72)',
                  fontSize: '8.8px',
                  color: '#94a3b8',
                  lineHeight: 1.35
                }}
              >
                {activeBbPreset.dimensionsMm.width} × {activeBbPreset.dimensionsMm.height} × {activeBbPreset.dimensionsMm.depth} mm ·{' '}
                {activeBbPreset.maxAmps}A · {activeBbPreset.weightKg.toFixed(2).replace('.', ',')} kg · Furos {activeBbPreset.mountingHoleSpacingMm} mm
              </div>
            </>
          )}
          <div style={{ fontSize: '10px', fontWeight: 800, color: '#34d399' }}>
            Conexões do Barramento
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '10.5px', color: '#cbd5e1' }}>
              Quantidade: <strong>{selectedNode.data.busbarTermCount || 8}</strong>
            </span>
            <div style={{ display: 'flex', gap: '4px' }}>
              <button
                type="button"
                className="btn-compact"
                onClick={() => {
                  const next = Math.max(1, (selectedNode.data.busbarTermCount || 8) - 1);
                  const pol = selectedNode.data.busbarPolarity || 'pos';
                  onUpdateNodeData(selectedNode.id, (prev) => ({
                    ...prev,
                    busbarTermCount: next,
                    ports: buildBusbarPorts(pol, next)
                  }));
                }}
              >
                -
              </button>
              <button
                type="button"
                className="btn-compact"
                onClick={() => {
                  const next = Math.min(20, (selectedNode.data.busbarTermCount || 8) + 1);
                  const pol = selectedNode.data.busbarPolarity || 'pos';
                  onUpdateNodeData(selectedNode.id, (prev) => ({
                    ...prev,
                    busbarTermCount: next,
                    ports: buildBusbarPorts(pol, next)
                  }));
                }}
              >
                +
              </button>
            </div>
          </div>

          <div style={{ borderTop: '1px solid rgba(148, 163, 184, 0.16)', paddingTop: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>Simultaneidade das Cargas:</span>
              <strong style={{ fontSize: '10px', color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                {selectedNode.data.busbarSimultaneityPct ?? 75}%
              </strong>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px' }}>
              {[100, 80, 75, 70, 60].map((pct) => {
                const isActive = (selectedNode.data.busbarSimultaneityPct ?? 75) === pct;
                return (
                  <button
                    key={pct}
                    type="button"
                    className={`btn-compact ${isActive ? 'active' : ''}`}
                    onClick={() =>
                      onUpdateNodeData(selectedNode.id, (prev) => ({
                        ...prev,
                        busbarSimultaneityPct: pct
                      }))
                    }
                    style={{ fontSize: '9px', padding: '3px 2px', fontWeight: isActive ? 800 : 600 }}
                    title={`Considerar ${pct}% das cargas ligadas simultaneamente no cabo tronco da bateria`}
                  >
                    {pct}%
                  </button>
                );
              })}
            </div>
            <div style={{ fontSize: '8.5px', color: '#64748b', marginTop: '3px', lineHeight: 1.3 }}>
              Fontes exclusivas (Usina 150A vs Solar+B2B) usam automaticamente o maior valor sem somar.
            </div>
          </div>
        </div>
        );
      })()}

      {/* Config específica: Caixa de Fusíveis (Modelos Predefinidos 6WAY / 12WAY) */}
      {selectedNode.data.kind === 'fuse_box' && (() => {
        const activePreset = getFuseBoxPreset(
          selectedNode.data.fuseBoxPresetId || selectedNode.data.fuseWayCount
        );
        return (
        <div
          style={{
            padding: '7px',
            borderRadius: '6px',
            background: 'var(--bg-surface)',
            border: '1px solid rgba(245, 158, 11, 0.45)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          <div style={{ fontSize: '10px', fontWeight: 800, color: '#d97706' }}>
            🧰 Modelo da Caixa de Fusíveis ({activePreset.wayCount} Vias)
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
            {FUSE_BOX_PRESETS.map((preset) => {
              const isAct = activePreset.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onUpdateNodeData(selectedNode.id, (prev) => ({
                      ...prev,
                      fuseWayCount: preset.wayCount,
                      fuseBoxPresetId: preset.id,
                      catalogId: preset.wayCount === 6 ? 'fuse_box_6' : 'fuse_box_12',
                      subtitle: preset.hasNegativeBus
                        ? `Modelo 12WAY (${preset.dimensionsMm.width}×${preset.dimensionsMm.height}mm) · Barra Negativa + 100A`
                        : `Modelo 6WAY (${preset.dimensionsMm.width}×${preset.dimensionsMm.height}mm) · Compacta 30A/via`,
                      ports: buildFuseBoxPorts(preset.wayCount, prev.ports)
                    }))
                  }
                  style={{
                    padding: '5px 6px',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    fontSize: '10px',
                    fontWeight: 800,
                    textAlign: 'center',
                    background: isAct
                      ? 'rgba(245, 158, 11, 0.22)'
                      : 'var(--bg-surface)',
                    border: isAct
                      ? '1.5px solid #f59e0b'
                      : '1px solid var(--border-color)',
                    color: isAct ? 'var(--text-main)' : 'var(--text-muted)',
                    lineHeight: 1.25
                  }}
                >
                  <div>{preset.wayCount} Vias</div>
                  <div style={{ fontSize: '8.5px', fontWeight: 600, opacity: 0.85 }}>
                    {preset.dimensionsMm.width}×{preset.dimensionsMm.height}mm
                  </div>
                </button>
              );
            })}
          </div>

          <div
            style={{
              padding: '5px 6px',
              borderRadius: '4px',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              fontSize: '9px',
              color: 'var(--text-muted)',
              lineHeight: 1.35
            }}
          >
            {activePreset.dimensionsMm.width} × {activePreset.dimensionsMm.height} × {activePreset.dimensionsMm.depth} mm ·{' '}
            {activePreset.weightKg.toFixed(2).replace('.', ',')} kg ·{' '}
            {activePreset.mountingHolesMm.count} furos M4 ({activePreset.mountingHolesMm.dx}×{activePreset.mountingHolesMm.dy})
            {activePreset.hasNegativeBus ? ` · ${activePreset.maxBlockAmps}A · Barra Negativa` : ` · ${activePreset.maxCircuitAmps}A/via`}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              maxHeight: '185px',
              overflowY: 'auto'
            }}
          >
            {selectedNode.data.ports
              .filter((p) => p.id.startsWith('fuse_'))
              .map((fp) => {
                const connectedEdges = edges.filter(
                  (ed) =>
                    (ed.source === selectedNode.id && ed.sourceHandle === fp.id) ||
                    (ed.target === selectedNode.id && ed.targetHandle === fp.id)
                );
                const connectedAmps = connectedEdges.reduce(
                  (sum, ed) => sum + (ed.data?.currentAmps || 0),
                  0
                );
                const hasActiveFuse = Boolean(fp.fuseAmps && fp.fuseAmps > 0);
                const spec = hasActiveFuse ? getFuseColorSpec(fp.fuseAmps!) : null;
                return (
                  <div
                    key={fp.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '6px',
                      fontSize: '10px'
                    }}
                  >
                    <span style={{ color: 'var(--text-main)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      Via {fp.wayIndex}{' '}
                      <span
                        style={{
                          fontSize: '9px',
                          fontWeight: 500,
                          color: 'var(--text-muted)'
                        }}
                      >
                        {spec ? `${spec.amps}A (${spec.colorName})` : 'Livre'}
                      </span>
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <span
                        style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '2px',
                          background: spec ? spec.hex : 'rgba(148, 163, 184, 0.2)',
                          border: spec ? 'none' : '1px dashed rgba(148, 163, 184, 0.45)'
                        }}
                      />
                      <select
                        value={fp.isManualFuse && fp.fuseAmps ? String(fp.fuseAmps) : 'auto'}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === 'auto') {
                            const autoAmps =
                              connectedEdges.length > 0
                                ? suggestBladeFuseAmps(connectedAmps)
                                : undefined;
                            onUpdateNodeData(selectedNode.id, (prev) => ({
                              ...prev,
                              ports: prev.ports.map((p) =>
                                p.id === fp.id
                                  ? {
                                      ...p,
                                      fuseAmps: autoAmps,
                                      isManualFuse: false,
                                      maxAmps: autoAmps ?? 40,
                                      label: autoAmps
                                        ? `F${p.wayIndex} (${autoAmps}A)`
                                        : `F${p.wayIndex}`
                                    }
                                  : p
                              )
                            }));
                            return;
                          }
                          const amps = parseInt(raw, 10) || 10;
                          onUpdateNodeData(selectedNode.id, (prev) => ({
                            ...prev,
                            ports: prev.ports.map((p) =>
                              p.id === fp.id
                                ? {
                                    ...p,
                                    fuseAmps: amps,
                                    isManualFuse: true,
                                    maxAmps: amps,
                                    label: `F${p.wayIndex} (${amps}A)`
                                  }
                                : p
                            )
                          }));
                        }}
                        style={{
                          padding: '2px 5px',
                          borderRadius: '4px',
                          background: 'rgba(15, 23, 42, 0.9)',
                          border: '1px solid rgba(148, 163, 184, 0.25)',
                          color: '#fff',
                          fontSize: '10px'
                        }}
                      >
                        <option value="auto">
                          ⚡ Auto ({connectedEdges.length > 0 ? `${suggestBladeFuseAmps(connectedAmps)}A` : 'Pela Carga'})
                        </option>
                        {FUSE_COLOR_TABLE.map((fc) => (
                          <option key={fc.amps} value={String(fc.amps)}>
                            {fc.amps}A ({fc.colorName})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
        );
      })()}
    </>
  );
};
