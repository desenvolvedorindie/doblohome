import React, { useState, useMemo, useEffect } from 'react';
import { CorkStatsResult, optimizeCorkRollPlan, optimizeCorkSheetPlan } from '../../utils/corkUtils';
import { useIsLightTheme } from '../../hooks/useAppTheme';
import { CorkSheetCuttingSection } from './CorkSheetCuttingSection';
import { CorkRollCuttingSection } from './CorkRollCuttingSection';

const CORK_PREFS_KEY = 'doblo_cork_cut_prefs_v1';

interface CorkCutPrefs {
  mode: 'sheet' | 'roll';
  sheetLengthMm: number;
  sheetWidthMm: number;
  rollLengthM: number;
}

function loadCorkPrefs(): CorkCutPrefs {
  try {
    const raw = localStorage.getItem(CORK_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        mode: parsed.mode === 'roll' ? 'roll' : 'sheet',
        sheetLengthMm: Number(parsed.sheetLengthMm) >= 200 ? Number(parsed.sheetLengthMm) : 1000,
        sheetWidthMm: Number(parsed.sheetWidthMm) >= 100 ? Number(parsed.sheetWidthMm) : 500,
        rollLengthM: Number(parsed.rollLengthM) >= 1 ? Number(parsed.rollLengthM) : 10,
      };
    }
  } catch { /* ignore */ }
  return { mode: 'sheet', sheetLengthMm: 1000, sheetWidthMm: 500, rollLengthM: 10 };
}

export interface CorkPiecesTabProps {
  corkStats: CorkStatsResult;
  isCorkVisible?: boolean;
  toggleCorkVisibility?: () => void;
  setViewMode?: (mode: any) => void;
  setPartsFilter?: (filter: any) => void;
}

export const CorkPiecesTab: React.FC<CorkPiecesTabProps> = ({
  corkStats,
  isCorkVisible = true,
  toggleCorkVisibility,
  setViewMode,
  setPartsFilter,
}) => {
  const isLight = useIsLightTheme();
  const cardBg = isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.8)';
  const cardTableBg = isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.9)';
  const theadBg = isLight ? '#f1f5f9' : 'rgba(30, 41, 59, 0.85)';
  const cardAltBg = isLight ? '#f8fafc' : 'rgba(15, 23, 42, 0.7)';
  const cardBorder = isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.2)';
  const textPrimary = isLight ? '#0f172a' : '#f8fafc';
  const textSecondary = isLight ? '#334155' : '#cbd5e1';
  const textMuted = isLight ? '#475569' : '#94a3b8';
  const cyanAccent = isLight ? '#0284c7' : '#38bdf8';
  const amberAccent = isLight ? '#b45309' : '#f59e0b';
  const amberLight = isLight ? '#b45309' : '#fbbf24';
  const emeraldAccent = isLight ? '#047857' : '#34d399';
  const rowBorder = isLight ? '1px solid #e2e8f0' : '1px solid rgba(148, 163, 184, 0.1)';
  const initialPrefs = useMemo(() => loadCorkPrefs(), []);
  const [cutMode, setCutMode] = useState<'sheet' | 'roll'>(initialPrefs.mode);
  const [sheetLengthMm, setSheetLengthMm] = useState<number>(initialPrefs.sheetLengthMm);
  const [sheetWidthMm, setSheetWidthMm] = useState<number>(initialPrefs.sheetWidthMm);
  const [rollLengthM, setRollLengthM] = useState<number>(initialPrefs.rollLengthM);
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        CORK_PREFS_KEY,
        JSON.stringify({ mode: cutMode, sheetLengthMm, sheetWidthMm, rollLengthM })
      );
    } catch { /* ignore */ }
  }, [cutMode, sheetLengthMm, sheetWidthMm, rollLengthM]);

  const rollPlan = useMemo(() => {
    return optimizeCorkRollPlan(corkStats.items, rollLengthM);
  }, [corkStats.items, rollLengthM]);

  const sheetPlan = useMemo(() => {
    return optimizeCorkSheetPlan(corkStats.items, sheetLengthMm, sheetWidthMm, 2);
  }, [corkStats.items, sheetLengthMm, sheetWidthMm]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minHeight: 0, overflowY: 'auto' }}>
      {/* ─── 1. RESUMO GERAL KPI ─── */}
      <div
        style={{
          padding: '10px 12px',
          background: 'linear-gradient(135deg, rgba(180, 83, 9, 0.16), rgba(120, 53, 15, 0.28))',
          borderRadius: '8px',
          border: '1px solid rgba(217, 119, 6, 0.4)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>🪵</span>
            <div>
              <strong style={{ fontSize: '12.5px', color: '#f59e0b' }}>
                FITAS &amp; FILETES DE CORTIÇA EMBORRACHADA ({Array.from(new Set(corkStats.items.map((i) => i.thicknessMm))).sort((a, b) => a - b).map((t) => `${t} mm`).join(' / ') || '1 mm'})
              </strong>
              <div style={{ fontSize: '10px', color: '#fde68a' }}>
                Amortecimento Veicular • Isolamento Galvânico Alumínio-Metalon • Juntas Anti-Atrito
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            {toggleCorkVisibility && (
              <button
                className={`btn-compact ${isCorkVisible ? 'secondary' : 'warning'}`}
                onClick={toggleCorkVisibility}
                style={{ fontSize: '10px', padding: '4px 8px' }}
                title="Exibir ou ocultar os filetes de cortiça no modelo 3D"
              >
                {isCorkVisible ? '👁️ Ocultar na Cena' : '👁️ Exibir na Cena'}
              </button>
            )}

            {setViewMode && setPartsFilter && (
              <button
                className="btn-compact primary"
                onClick={() => {
                  setPartsFilter('cork');
                  setViewMode('bars_lineup');
                }}
                style={{
                  fontSize: '10.5px',
                  padding: '4px 10px',
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #d97706, #b45309)',
                  borderColor: '#f59e0b',
                  color: '#ffffff'
                }}
                title="Visualizar todos os filetes de cortiça lado a lado na bancada 3D no solo"
              >
                🔍 Ver Peças no Solo 3D
              </button>
            )}
          </div>
        </div>

        {/* Grade de Estatísticas */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))', gap: '6px' }}>
          <div style={{ background: cardAltBg, padding: '6px 8px', borderRadius: '6px', border: isLight ? '1px solid #fde68a' : '1px solid rgba(217, 119, 6, 0.25)' }}>
            <span style={{ fontSize: '9px', color: textMuted }}>Total de Filetes:</span>
            <div style={{ fontSize: '13px', fontWeight: 800, color: amberAccent }}>{corkStats.totalPieces} peças</div>
          </div>

          <div style={{ background: cardAltBg, padding: '6px 8px', borderRadius: '6px', border: isLight ? '1px solid #bae6fd' : '1px solid rgba(217, 119, 6, 0.25)' }}>
            <span style={{ fontSize: '9px', color: textMuted }}>Metragem Linear:</span>
            <div style={{ fontSize: '13px', fontWeight: 800, color: cyanAccent }}>{corkStats.totalLinearMeters} m</div>
          </div>

          <div style={{ background: cardAltBg, padding: '6px 8px', borderRadius: '6px', border: isLight ? '1px solid #a7f3d0' : '1px solid rgba(217, 119, 6, 0.25)' }}>
            <span style={{ fontSize: '9px', color: textMuted }}>Área Superficial:</span>
            <div style={{ fontSize: '13px', fontWeight: 800, color: emeraldAccent }}>{corkStats.totalAreaM2} m²</div>
          </div>

          <div style={{ background: cardAltBg, padding: '6px 8px', borderRadius: '6px', border: isLight ? '1px solid #fde68a' : '1px solid rgba(217, 119, 6, 0.25)' }}>
            <span style={{ fontSize: '9px', color: textMuted }}>
              {cutMode === 'sheet'
                ? `Folhas (${sheetPlan.sheetLengthMm}×${sheetPlan.sheetWidthMm}mm):`
                : `Rolos (${rollLengthM}m):`}
            </span>
            <div style={{ fontSize: '13px', fontWeight: 800, color: amberLight }}>
              {cutMode === 'sheet'
                ? `${sheetPlan.totalSheets} un (${sheetPlan.overallEfficiencyPct}%)`
                : `${rollPlan.totalRolls} un (${rollPlan.overallEfficiencyPct}%)`}
            </div>
          </div>
        </div>

        {/* Quebra separada por espessura */}
        {(() => {
          const byThk = new Map<number, { qty: number; meters: number; area: number }>();
          corkStats.items.forEach((it) => {
            const cur = byThk.get(it.thicknessMm) || { qty: 0, meters: 0, area: 0 };
            cur.qty += it.qty;
            cur.meters += it.totalLengthM;
            cur.area += it.totalAreaM2;
            byThk.set(it.thicknessMm, cur);
          });
          const entries = Array.from(byThk.entries()).sort((a, b) => a[0] - b[0]);
          if (entries.length === 0) return null;
          return (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '2px' }}>
              {entries.map(([thk, data]) => (
                <div
                  key={thk}
                  style={{
                    fontSize: '10px',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    background: 'rgba(217, 119, 6, 0.14)',
                    border: '1px solid rgba(245, 158, 11, 0.35)',
                    color: '#fde68a',
                    fontWeight: 700
                  }}
                >
                  🪵 Espessura {thk} mm: {data.qty} pç • {data.meters.toFixed(2)} m • {data.area.toFixed(3)} m²
                </div>
              ))}
            </div>
          );
        })()}
      </div>

      {/* ─── 2. PLANO DE CORTE LINEAR EM ROLO DE CORTIÇA (1D ROLL CUTTING PLAN) ─── */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.85))',
          border: '1px solid rgba(217, 119, 6, 0.45)',
          borderRadius: '8px',
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '18px' }}>📐</span>
            <div>
              <strong style={{ fontSize: '12px', color: '#f59e0b' }}>
                {cutMode === 'sheet'
                  ? 'Plano de Corte em Folha de Cortiça (2D com Estilete)'
                  : 'Plano de Corte Linear da Fita em Rolo (1D)'}
              </strong>
              <div style={{ fontSize: '9.5px', color: '#cbd5e1' }}>
                {cutMode === 'sheet'
                  ? 'Corte em faixas paralelas na folha comercial (peças maiores que a folha são divididas para emenda de topo)'
                  : 'Distribuição otimizada das peças cortadas em cada rolo contínuo de fita de cortiça'}
              </div>
            </div>
          </div>

          {/* Seletor de Formato: Folha vs Rolo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>Formato:</span>
            {(
              [
                { id: 'sheet', label: '📄 Folha (Plana)' },
                { id: 'roll', label: '🧻 Rolo (Fita)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`btn-compact ${cutMode === opt.id ? 'primary' : 'secondary'}`}
                style={{
                  fontSize: '9.5px',
                  padding: '3px 9px',
                  fontWeight: cutMode === opt.id ? 800 : 500,
                  background: cutMode === opt.id ? 'linear-gradient(135deg, #d97706, #b45309)' : undefined,
                  borderColor: cutMode === opt.id ? '#f59e0b' : undefined,
                }}
                onClick={() => setCutMode(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {cutMode === 'sheet' ? (
          <CorkSheetCuttingSection
            sheetLengthMm={sheetLengthMm}
            sheetWidthMm={sheetWidthMm}
            sheetPlan={sheetPlan}
            selectedPieceId={selectedPieceId}
            onChangeLength={setSheetLengthMm}
            onChangeWidth={setSheetWidthMm}
            onSelectPieceId={setSelectedPieceId}
          />
        ) : (
          <CorkRollCuttingSection
            rollLengthM={rollLengthM}
            rollPlan={rollPlan}
            selectedPieceId={selectedPieceId}
            onChangeRollLengthM={setRollLengthM}
            onSelectPieceId={setSelectedPieceId}
          />
        )}
      </div>

      {/* ─── 2. CARTOES TÉCNICOS INFORMATIVOS ─── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
        <div style={{ background: cardBg, border: isLight ? '1px solid #fde68a' : '1px solid rgba(217, 119, 6, 0.3)', borderRadius: '6px', padding: '8px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 800, color: amberAccent, marginBottom: '4px' }}>
            🪵 Assentamento de Placas
          </div>
          <div style={{ fontSize: '9.5px', color: textSecondary, lineHeight: 1.45 }}>
            Filete adesivado de <strong>1mm × 30mm</strong> colocado diretamente sob o perfil de alumínio das placas. Bloqueia a reação galvânica contra o rack de aço carbono e dissipa micro-vibrações da estrada.
          </div>
        </div>

        <div style={{ background: cardBg, border: isLight ? '1px solid #bae6fd' : '1px solid rgba(56, 189, 248, 0.3)', borderRadius: '6px', padding: '8px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 800, color: cyanAccent, marginBottom: '4px' }}>
            ↔️ Juntas de Dilatação
          </div>
          <div style={{ fontSize: '9.5px', color: textSecondary, lineHeight: 1.45 }}>
            Filetes no espaçamento de <strong>1mm</strong> entre placas solares contíguas. Compensam a expansão térmica sob sol intenso e impedem ruído de atrito placa-a-placa em pistas irregulares.
          </div>
        </div>

        <div style={{ background: cardBg, border: isLight ? '1px solid #a7f3d0' : '1px solid rgba(52, 211, 153, 0.3)', borderRadius: '6px', padding: '8px' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 800, color: emeraldAccent, marginBottom: '4px' }}>
            🔲 Perímetro Placa-Estrutura
          </div>
          <div style={{ fontSize: '9.5px', color: textSecondary, lineHeight: 1.45 }}>
            Fitas amortecedoras nas bordas externas contra as longarinas e travessas. Garante vão livre perimetral de <strong>1mm</strong> e evita contato metal-metal com as gavetas.
          </div>
        </div>
      </div>

      {/* ─── 3. TABELAS DE CORTE POR CATEGORIA ─── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, color: textPrimary }}>
            📋 Lista Executiva de Peças e Filetes de Cortiça ({corkStats.totalPieces} peças):
          </span>
          <span style={{ fontSize: '10px', color: textMuted }}>
            Espessura padrão: 1.0 mm • Material: Cortiça Emborrachada Alta Densidade
          </span>
        </div>

        {corkStats.categories.map((cat) => (
          <div
            key={cat.categoryKey}
            style={{
              background: cardTableBg,
              border: cardBorder,
              borderRadius: '8px',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                padding: '8px 10px',
                background: theadBg,
                borderBottom: cardBorder,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '4px'
              }}
            >
              <div>
                <strong style={{ fontSize: '11px', color: amberAccent }}>{cat.name}</strong>
                <div style={{ fontSize: '9.5px', color: textMuted }}>{cat.description}</div>
              </div>
              <div style={{ fontSize: '10.5px', fontWeight: 700, color: cyanAccent }}>
                {cat.totalPieces} {cat.totalPieces === 1 ? 'peça' : 'peças'} • {cat.totalLinearMeters.toFixed(2)} m
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px' }}>
              <thead>
                <tr style={{ background: cardAltBg, borderBottom: rowBorder, color: textMuted }}>
                  <th style={{ padding: '6px 8px', textAlign: 'left' }}>Item / Descrição</th>
                  <th style={{ padding: '6px 8px', textAlign: 'center' }}>Comprimento (mm)</th>
                  <th style={{ padding: '6px 8px', textAlign: 'center' }}>Largura (mm)</th>
                  <th style={{ padding: '6px 8px', textAlign: 'center' }}>Espessura</th>
                  <th style={{ padding: '6px 8px', textAlign: 'center' }}>Qtd</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>Total (m)</th>
                </tr>
              </thead>
              <tbody>
                {cat.items.map((item, idx) => (
                  <tr
                    key={item.id}
                    style={{
                      borderBottom: idx < cat.items.length - 1 ? rowBorder : 'none',
                      background: idx % 2 === 0 ? 'transparent' : (isLight ? '#f8fafc' : 'rgba(30, 41, 59, 0.25)')
                    }}
                  >
                    <td style={{ padding: '6px 8px', color: textPrimary }}>
                      <div style={{ fontWeight: 700 }}>{item.name}</div>
                      <div style={{ fontSize: '9px', color: '#64748b' }}>{item.purpose}</div>
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'center', color: cyanAccent, fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                      {item.lengthMm} mm
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'center', color: textSecondary, fontFamily: 'var(--font-mono)' }}>
                      {item.widthMm} mm
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'center', color: amberAccent, fontFamily: 'var(--font-mono)' }}>
                      {item.thicknessMm} mm
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'center', fontWeight: 800, color: emeraldAccent }}>
                      {item.qty} un
                    </td>
                    <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 800, color: cyanAccent, fontFamily: 'var(--font-mono)' }}>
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
