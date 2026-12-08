import React from 'react';
import { CorkStatsResult } from '../../../utils/corkUtils';

interface BomCorkTabProps {
  corkStats: CorkStatsResult;
  isCorkVisible?: boolean;
  toggleCorkVisibility?: () => void;
  setViewMode?: (mode: any) => void;
  setPartsFilter?: (filter: any) => void;
  closeModal?: () => void;
}

export const BomCorkTab: React.FC<BomCorkTabProps> = ({
  corkStats,
  isCorkVisible = true,
  toggleCorkVisibility,
  setViewMode,
  setPartsFilter,
  closeModal
}) => {
  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingRight: '4px', marginTop: '10px' }}>
      {/* ─── 1. BANNER PRINCIPAL ─── */}
      <div
        style={{
          marginBottom: '12px',
          padding: '12px 14px',
          background: 'linear-gradient(135deg, rgba(180, 83, 9, 0.18), rgba(120, 53, 15, 0.28))',
          borderLeft: '4px solid #f59e0b',
          borderRadius: '6px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px'
        }}
      >
        <div>
          <div style={{ fontSize: '13px', fontWeight: 800, color: '#f59e0b', letterSpacing: '0.5px' }}>
            🪵 LISTA DE MATERIAIS &amp; FITAS DE CORTIÇA EMBORRACHADA ({Array.from(new Set(corkStats.items.map((i) => i.thicknessMm))).sort((a, b) => a - b).map((t) => `${t} mm`).join(' / ') || '1 mm'})
          </div>
          <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px' }}>
            Vedações acústicas • Amortecimento de vibração veicular • Isolamento galvânico alumínio-metalon • Juntas anti-atrito
          </div>
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          {toggleCorkVisibility && (
            <button
              className={`btn-compact ${isCorkVisible ? 'secondary' : 'warning'}`}
              onClick={toggleCorkVisibility}
              style={{ fontSize: '10px', padding: '4px 10px', fontWeight: 700 }}
              title="Exibir ou ocultar os filetes de cortiça no modelo 3D"
            >
              {isCorkVisible ? '👁️ Ocultar no 3D' : '👁️ Exibir no 3D'}
            </button>
          )}

          {setViewMode && setPartsFilter && (
            <button
              className="btn-compact primary"
              onClick={() => {
                setPartsFilter('cork');
                setViewMode('bars_lineup');
                closeModal?.();
              }}
              style={{
                fontSize: '10.5px',
                padding: '4px 12px',
                fontWeight: 800,
                background: 'linear-gradient(135deg, #d97706, #b45309)',
                borderColor: '#f59e0b',
                color: '#ffffff'
              }}
              title="Ir para a visualização 3D de peças alinhadas no solo"
            >
              🔍 Ver Peças no Solo 3D
            </button>
          )}
        </div>
      </div>

      {/* ─── 2. KPI CARDS ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px', marginBottom: '14px' }}>
        <div style={{ background: 'rgba(15, 23, 42, 0.75)', padding: '8px 10px', borderRadius: '6px', border: '1px solid rgba(217, 119, 6, 0.3)' }}>
          <span style={{ fontSize: '10px', color: '#94a3b8' }}>Total de Peças:</span>
          <div style={{ fontSize: '15px', fontWeight: 800, color: '#f59e0b', marginTop: '2px' }}>
            {corkStats.totalPieces} peças
          </div>
        </div>

        <div style={{ background: 'rgba(15, 23, 42, 0.75)', padding: '8px 10px', borderRadius: '6px', border: '1px solid rgba(217, 119, 6, 0.3)' }}>
          <span style={{ fontSize: '10px', color: '#94a3b8' }}>Metragem Linear Total:</span>
          <div style={{ fontSize: '15px', fontWeight: 800, color: '#38bdf8', marginTop: '2px' }}>
            {corkStats.totalLinearMeters} m
          </div>
        </div>

        <div style={{ background: 'rgba(15, 23, 42, 0.75)', padding: '8px 10px', borderRadius: '6px', border: '1px solid rgba(217, 119, 6, 0.3)' }}>
          <span style={{ fontSize: '10px', color: '#94a3b8' }}>Área de Contato:</span>
          <div style={{ fontSize: '15px', fontWeight: 800, color: '#34d399', marginTop: '2px' }}>
            {corkStats.totalAreaM2} m²
          </div>
        </div>

        <div style={{ background: 'rgba(15, 23, 42, 0.75)', padding: '8px 10px', borderRadius: '6px', border: '1px solid rgba(217, 119, 6, 0.3)' }}>
          <span style={{ fontSize: '10px', color: '#94a3b8' }}>Rolos de Fita (5m):</span>
          <div style={{ fontSize: '15px', fontWeight: 800, color: '#fbbf24', marginTop: '2px' }}>
            ~{corkStats.standardRolls5m} rolos
          </div>
        </div>
      </div>

      {/* ─── 3. TABELA DETALHADA POR CATEGORIA ─── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {corkStats.categories.map((cat) => (
          <div
            key={cat.categoryKey}
            style={{
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              borderRadius: '8px',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                padding: '10px 12px',
                background: 'rgba(30, 41, 59, 0.85)',
                borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '4px'
              }}
            >
              <div>
                <strong style={{ fontSize: '11.5px', color: '#f59e0b' }}>{cat.name}</strong>
                <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>{cat.description}</div>
              </div>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
                {cat.totalPieces} {cat.totalPieces === 1 ? 'peça' : 'peças'} • {cat.totalLinearMeters.toFixed(2)} m
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px' }}>
              <thead>
                <tr style={{ background: 'rgba(15, 23, 42, 0.6)', borderBottom: '1px solid rgba(148, 163, 184, 0.15)', color: '#94a3b8' }}>
                  <th style={{ padding: '8px 10px', textAlign: 'left' }}>Item / Descrição</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center' }}>Comprimento</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center' }}>Largura</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center' }}>Espessura</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center' }}>Qtd</th>
                  <th style={{ padding: '8px 10px', textAlign: 'right' }}>Total (m)</th>
                </tr>
              </thead>
              <tbody>
                {cat.items.map((item, idx) => (
                  <tr
                    key={item.id}
                    style={{
                      borderBottom: idx < cat.items.length - 1 ? '1px solid rgba(148, 163, 184, 0.1)' : 'none',
                      background: idx % 2 === 0 ? 'transparent' : 'rgba(30, 41, 59, 0.25)'
                    }}
                  >
                    <td style={{ padding: '8px 10px', color: '#f8fafc' }}>
                      <div style={{ fontWeight: 700 }}>{item.name}</div>
                      <div style={{ fontSize: '9.5px', color: '#64748b', marginTop: '2px' }}>{item.purpose}</div>
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'center', color: '#38bdf8', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                      {item.lengthMm} mm
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'center', color: '#cbd5e1', fontFamily: 'var(--font-mono)' }}>
                      {item.widthMm} mm
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'center', color: '#f59e0b', fontFamily: 'var(--font-mono)' }}>
                      {item.thicknessMm} mm
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 800, color: '#34d399' }}>
                      {item.qty} un
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 800, color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                      {item.totalLengthM.toFixed(2)} m
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
};
