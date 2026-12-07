import React, { useState } from 'react';
import { FUSE_COLOR_TABLE } from '../../../types/electricalPlanar';
import { ElectricalBomSummary } from '../../../utils/electricalCalculations';
import { ConnectorIllustration } from '../schematic/ConnectorIllustration';
import { useElectricalIconScale } from '../planar/ElectricalIconScaleContext';

interface ElectricalBomTabProps {
  bom: ElectricalBomSummary;
  nodesCount: number;
}

export const ElectricalBomTab: React.FC<ElectricalBomTabProps> = ({
  bom,
  nodesCount
}) => {
  const iconScale = useElectricalIconScale();
  const [bomSearch, setBomSearch] = useState('');
  const q = bomSearch.trim().toLowerCase();

  const filteredCables = q
    ? bom.cables.filter((c) => `${c.polarityLabel} ${c.gaugeMm2}mm`.toLowerCase().includes(q))
    : bom.cables;
  const filteredConnectors = q
    ? bom.connectors.filter((c) => `${c.label} ${c.shortLabel} ${c.gaugeMm2 || ''}`.toLowerCase().includes(q))
    : bom.connectors;
  const filteredSwitches = q
    ? bom.switchesAndBreakers.filter((s) => `${s.label} ${s.ratedAmps || ''}a`.toLowerCase().includes(q))
    : bom.switchesAndBreakers;
  const filteredFuses = q
    ? bom.fuses.filter((f) => `${f.amps}a ${f.colorName}`.toLowerCase().includes(q))
    : bom.fuses;
  const filteredEquipment = q
    ? bom.equipment.filter((eq) => `${eq.label} ${eq.detail || ''}`.toLowerCase().includes(q))
    : bom.equipment;

  return (
    <>
      <input
        type="text"
        value={bomSearch}
        onChange={(e) => setBomSearch(e.target.value)}
        placeholder="🔎 Filtrar cabos, conectores, fusíveis..."
        style={{
          width: '100%',
          boxSizing: 'border-box',
          padding: '6px 9px',
          borderRadius: '7px',
          border: '1px solid rgba(148, 163, 184, 0.25)',
          background: 'rgba(15, 23, 42, 0.85)',
          color: '#f8fafc',
          fontSize: '11px',
          outline: 'none',
        }}
      />
      {/* Lista de Cabos */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.7)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: '8px',
          padding: '9px'
        }}
      >
        <div style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8', marginBottom: '6px' }}>
          🧵 Cabos Flexíveis ({bom.totalCableMeters}m total)
        </div>
        {bom.cables.length === 0 ? (
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>
            Ligue os componentes com fios no diagrama para calcular a metragem por cor e bitola.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            {filteredCables.map((c) => (
              <div
                key={`${c.polarity}_${c.gaugeMm2}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '5px 7px',
                  borderRadius: '6px',
                  background: 'rgba(2, 6, 23, 0.45)',
                  border: '1px solid rgba(148, 163, 184, 0.14)',
                  fontSize: '11px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      background: c.polarity === 'neg' ? '#334155' : c.color,
                      border: '1px solid rgba(255,255,255,0.4)'
                    }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, color: '#f1f5f9' }}>
                      {c.gaugeMm2} mm² · {c.polarityLabel}
                    </div>
                    <div style={{ fontSize: '9.5px', color: '#94a3b8' }}>
                      {c.wireCount} trecho(s)
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 800,
                    color: '#38bdf8'
                  }}
                >
                  {c.totalMeters} m
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lista de Conectores & Terminais */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.7)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: '8px',
          padding: '9px'
        }}
      >
        <div style={{ fontSize: '11px', fontWeight: 800, color: '#a78bfa', marginBottom: '6px' }}>
          🔌 Conectores & Terminais ({bom.totalConnectors} un)
        </div>
        {bom.connectors.length === 0 ? (
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>
            Conecte os componentes no diagrama para calcular os terminais e conectores por bitola.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {filteredConnectors.map((conn) => (
              <div
                key={conn.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '4px 7px',
                  borderRadius: '6px',
                  background: 'rgba(2, 6, 23, 0.45)',
                  border: '1px solid rgba(148, 163, 184, 0.14)',
                  fontSize: '10.5px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
                  <ConnectorIllustration type={conn.connectorType} size={26} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: '#f1f5f9' }}>{conn.label}</div>
                    {conn.gaugeMm2 !== undefined && (
                      <div
                        style={{
                          color: '#94a3b8',
                          fontSize: '9.5px',
                          fontFamily: 'var(--font-mono)'
                        }}
                      >
                        Bitola {conn.gaugeMm2} mm²
                      </div>
                    )}
                  </div>
                </div>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 800,
                    color: '#a78bfa',
                    marginLeft: '6px'
                  }}
                >
                  ×{conn.qty}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lista de Chaves, Interruptores & Disjuntores */}
      {bom.switchesAndBreakers.length > 0 && (
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.7)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '8px',
            padding: '9px'
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8', marginBottom: '6px' }}>
            🔘 Chaves, Interruptores &amp; Disjuntores ({bom.totalSwitchesAndBreakers} un)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {filteredSwitches.map((sb) => (
              <div
                key={sb.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '5px 7px',
                  borderRadius: '6px',
                  background: sb.isOverloaded
                    ? 'rgba(127, 29, 29, 0.35)'
                    : 'rgba(2, 6, 23, 0.45)',
                  border: sb.isOverloaded
                    ? '1px solid rgba(239, 68, 68, 0.55)'
                    : '1px solid rgba(148, 163, 184, 0.14)',
                  fontSize: '10.5px',
                  gap: '6px'
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: `${Math.round(12 * iconScale)}px` }}>{sb.icon}</span>
                    <span style={{ fontWeight: 700, color: '#f1f5f9' }}>{sb.label}</span>
                  </div>
                  <div
                    style={{
                      fontSize: '9.5px',
                      color: sb.isOverloaded ? '#fca5a5' : '#94a3b8',
                      fontFamily: 'var(--font-mono)',
                      marginTop: '1px'
                    }}
                  >
                    {sb.ratedAmps ? `${sb.ratedAmps}A` : 'Auto'}
                    {sb.poles ? ` · ${sb.poles}P` : ''}
                    {' · '}
                    {sb.isManual ? 'Manual' : '⚡ Auto'}
                    {sb.measuredAmps > 0 ? ` · carga ${sb.measuredAmps}A` : ' · sem carga'}
                    {sb.isOverloaded ? ' · ⚠️ Sobrecarga' : ''}
                  </div>
                </div>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 800,
                    color: sb.isOverloaded ? '#f87171' : '#38bdf8',
                    flexShrink: 0
                  }}
                >
                  ×{sb.qty}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lista de Fusíveis */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.7)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: '8px',
          padding: '9px'
        }}
      >
        <div style={{ fontSize: '11px', fontWeight: 800, color: '#fbbf24', marginBottom: '6px' }}>
          🛡️ Fusíveis Lâmina ({bom.totalFuses} un)
        </div>
        {bom.fuses.length === 0 ? (
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>
            Nenhuma Caixa de Fusíveis adicionada ao diagrama ainda.
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
            {filteredFuses.map((f) => (
              <div
                key={f.amps}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '4px 7px',
                  borderRadius: '6px',
                  background: 'rgba(2, 6, 23, 0.5)',
                  border: '1px solid rgba(148, 163, 184, 0.2)',
                  fontSize: '10.5px'
                }}
              >
                <span
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '2px',
                    background: f.hex
                  }}
                />
                <span style={{ fontWeight: 800, color: '#f8fafc' }}>{f.amps}A</span>
                <span style={{ color: '#94a3b8' }}>({f.colorName})</span>
                <span style={{ fontWeight: 800, color: '#fbbf24' }}>×{f.qty}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Equipamentos e Proteções */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.7)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: '8px',
          padding: '9px'
        }}
      >
        <div style={{ fontSize: '11px', fontWeight: 800, color: '#34d399', marginBottom: '6px' }}>
          📦 Componentes no Diagrama ({nodesCount})
        </div>
        {bom.equipment.length === 0 ? (
          <div style={{ fontSize: '10.5px', color: '#64748b' }}>
            Diagrama vazio.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {filteredEquipment.map((eq) => (
              <div
                key={eq.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '4px 7px',
                  borderRadius: '6px',
                  background: 'rgba(2, 6, 23, 0.45)',
                  fontSize: '10.5px'
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <span style={{ marginRight: '5px', fontSize: `${Math.round(12 * iconScale)}px` }}>
                    {eq.icon}
                  </span>
                  <span style={{ fontWeight: 700, color: '#f1f5f9' }}>{eq.label}</span>
                  <span style={{ color: '#94a3b8', marginLeft: '5px', fontSize: '9.5px' }}>
                    {eq.detail}
                  </span>
                </div>
                <span style={{ fontWeight: 800, color: '#34d399', marginLeft: '6px' }}>
                  ×{eq.qty}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tabela de Referência de Cores de Fusíveis Automotivos */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.6)',
          border: '1px solid rgba(148, 163, 184, 0.16)',
          borderRadius: '8px',
          padding: '8px'
        }}
      >
        <div style={{ fontSize: '10px', fontWeight: 800, color: '#cbd5e1', marginBottom: '5px' }}>
          🎨 Referência Padrão de Fusíveis Automotivos
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
          {FUSE_COLOR_TABLE.map((f) => (
            <div
              key={f.amps}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '9.5px',
                color: '#cbd5e1'
              }}
            >
              <span
                style={{
                  display: 'inline-block',
                  minWidth: '28px',
                  textAlign: 'center',
                  fontWeight: 800,
                  borderRadius: '3px',
                  background: f.hex,
                  color: f.textColor,
                  padding: '1px 3px'
                }}
              >
                {f.amps}A
              </span>
              <span>{f.colorName}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};
