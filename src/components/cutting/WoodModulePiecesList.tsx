import React from 'react';
import { ModulePiecesSummary } from '../../utils/woodUtils';

export interface WoodTabThemeColors {
  isLight: boolean;
  cardBg: string;
  cardAltBg: string;
  cardBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  cyanAccent: string;
  amberAccent: string;
  purpleAccent: string;
  greenAccent: string;
  theadBg: string;
}

interface WoodModulePiecesListProps {
  modules: ModulePiecesSummary[];
  collapsedModules: Record<string, boolean>;
  selectedPieceKey: string | null;
  theme: WoodTabThemeColors;
  onToggleCollapse: (id: string) => void;
  onSelectPiece: (pieceKey: string, catKey: string) => void;
}

export const WoodModulePiecesList: React.FC<WoodModulePiecesListProps> = ({
  modules,
  collapsedModules,
  selectedPieceKey,
  theme,
  onToggleCollapse,
  onSelectPiece
}) => {
  const {
    isLight,
    cardBg,
    cardAltBg,
    cardBorder,
    textPrimary,
    textSecondary,
    textMuted,
    cyanAccent,
    amberAccent,
    purpleAccent,
    greenAccent,
    theadBg
  } = theme;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {modules.map((m) => {
        const isCollapsed = Boolean(collapsedModules[m.moduleId]);

        return (
          <div
            key={m.moduleId}
            style={{
              background: cardBg,
              border: cardBorder,
              borderRadius: '8px',
              padding: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '6px',
                cursor: 'pointer',
                userSelect: 'none'
              }}
              onClick={() => onToggleCollapse(m.moduleId)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px', color: textPrimary }}>{isCollapsed ? '▶' : '▼'}</span>
                <div>
                  <strong style={{ fontSize: '12.5px', color: cyanAccent }}>{m.moduleName}</strong>
                  <span
                    style={{
                      fontSize: '10px',
                      background: isLight ? '#e0f2fe' : 'rgba(56, 189, 248, 0.15)',
                      color: isLight ? '#0369a1' : '#7dd3fc',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      marginLeft: '8px',
                      border: isLight ? '1px solid #bae6fd' : '1px solid rgba(56, 189, 248, 0.3)'
                    }}
                  >
                    {m.moduleType}
                  </span>
                  {m.dimensions && (
                    <span style={{ fontSize: '10px', color: textMuted, marginLeft: '6px' }}>
                      ({m.dimensions.widthMm} × {m.dimensions.lengthMm} × {m.dimensions.heightMm} mm)
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px' }}>
                <span
                  style={{
                    background: isLight ? '#fef3c7' : 'rgba(245, 158, 11, 0.15)',
                    color: amberAccent,
                    padding: '2px 6px',
                    borderRadius: '4px',
                    border: isLight ? '1px solid #fde68a' : '1px solid rgba(245, 158, 11, 0.3)'
                  }}
                >
                  🪵 {m.totalWoodPieces} peças ({m.totalWoodAreaM2.toFixed(2)} m²)
                </span>
                {m.totalConnectors > 0 && (
                  <span
                    style={{
                      background: isLight ? '#e0f2fe' : 'rgba(56, 189, 248, 0.15)',
                      color: cyanAccent,
                      padding: '2px 6px',
                      borderRadius: '4px',
                      border: isLight ? '1px solid #bae6fd' : '1px solid rgba(56, 189, 248, 0.3)'
                    }}
                  >
                    📐 {m.totalConnectors} cantoneiras L
                  </span>
                )}
                {m.totalHardware > 0 && (
                  <span
                    style={{
                      background: isLight ? '#f3e8ff' : 'rgba(168, 85, 247, 0.15)',
                      color: purpleAccent,
                      padding: '2px 6px',
                      borderRadius: '4px',
                      border: isLight ? '1px solid #e9d5ff' : '1px solid rgba(168, 85, 247, 0.3)'
                    }}
                  >
                    🔩 {m.totalHardware} ferragens
                  </span>
                )}
              </div>
            </div>

            {!isCollapsed && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '2px' }}>
                {m.woodPieces.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        color: amberAccent,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <span>
                        🪵 Peças de Madeira Cortadas ({m.woodPieces.length} tipos • {m.totalWoodPieces} un)
                      </span>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px' }}>
                        <thead>
                          <tr style={{ background: theadBg, color: textMuted, textAlign: 'left' }}>
                            <th style={{ padding: '4px 6px' }}>Peça</th>
                            <th style={{ padding: '4px 6px' }}>Medidas (mm)</th>
                            <th style={{ padding: '4px 6px' }}>Qtd</th>
                            <th style={{ padding: '4px 6px' }}>Material</th>
                            <th style={{ padding: '4px 6px', textAlign: 'center' }}>Ação</th>
                          </tr>
                        </thead>
                        <tbody>
                          {m.woodPieces.map((p) => {
                            const isSelected = selectedPieceKey === p.key;
                            const displayPieceName = p.label.includes('•')
                              ? p.label.split('•').slice(1).join('•').trim().replace(/\s*\(\d+.*?\)$/, '')
                              : p.label.replace(/\s*\(\d+.*?\)$/, '');
                            const catKey = `${p.woodMaterial || 'Compensado Naval'}__${p.thicknessMm || 15}`;

                            return (
                              <tr
                                key={p.key}
                                style={{
                                  borderBottom: isLight
                                    ? '1px solid #e2e8f0'
                                    : '1px solid rgba(148, 163, 184, 0.15)',
                                  background: isSelected
                                    ? isLight
                                      ? '#e0f2fe'
                                      : 'rgba(56, 189, 248, 0.18)'
                                    : 'transparent'
                                }}
                              >
                                <td
                                  style={{
                                    padding: '4px 6px',
                                    fontWeight: 600,
                                    color: isSelected ? cyanAccent : textPrimary
                                  }}
                                  title={p.label}
                                >
                                  {displayPieceName}
                                  {p.isPerforated && (
                                    <span style={{ fontSize: '9px', color: greenAccent, marginLeft: '4px' }}>
                                      🕳️ Furos CNC
                                    </span>
                                  )}
                                  {p.isRearShelf && (
                                    <span style={{ fontSize: '9px', color: amberAccent, marginLeft: '4px' }}>
                                      🪑 Tampo Rebatível
                                    </span>
                                  )}
                                </td>
                                <td style={{ padding: '4px 6px', fontFamily: 'var(--font-mono)', color: textPrimary }}>
                                  {p.lengthMm} × {p.widthMm} × {p.thicknessMm}
                                </td>
                                <td style={{ padding: '4px 6px', fontWeight: 700, color: amberAccent }}>
                                  {p.qty}
                                </td>
                                <td style={{ padding: '4px 6px', color: textSecondary }}>
                                  {p.woodMaterial} {p.thicknessMm}mm
                                </td>
                                <td style={{ padding: '4px 6px', textAlign: 'center' }}>
                                  <button
                                    className="btn-compact"
                                    onClick={() => onSelectPiece(p.key, catKey)}
                                    style={{ fontSize: '9.5px', padding: '2px 6px' }}
                                    title="Destacar no plano de corte 2D"
                                  >
                                    🔍 Ver
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {m.connectors.length > 0 && (
                  <div
                    style={{
                      background: 'rgba(2, 132, 199, 0.08)',
                      border: '1px solid rgba(56, 189, 248, 0.25)',
                      borderRadius: '6px',
                      padding: '8px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '4px'
                      }}
                    >
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: cyanAccent,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <span>📐 Conectores Metálicos de União 90° (Cantoneiras Inox)</span>
                      </span>
                      <span style={{ fontSize: '10px', color: textMuted }}>
                        Estampa com reforço central anti-flexão e 4 furos escareados
                      </span>
                    </div>
                    {m.connectors.map((c) => (
                      <div
                        key={c.key}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: cardAltBg,
                          padding: '6px 8px',
                          borderRadius: '4px',
                          border: cardBorder,
                          fontSize: '10.5px'
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <strong style={{ color: textPrimary }}>
                            {c.icon || '📐'} {c.label}
                          </strong>
                          <span style={{ fontSize: '10px', color: textMuted }}>{c.spec}</span>
                          <span style={{ fontSize: '9.5px', color: cyanAccent }}>
                            🔩 Fixação: {c.screwsQty}× {c.screwSpec} (4 por cantoneira)
                          </span>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '13px', fontWeight: 800, color: cyanAccent }}>{c.qty} un</div>
                          <span style={{ fontSize: '9px', color: textSecondary }}>
                            ({c.screwsQty} parafusos)
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {m.hardware.length > 0 && (
                  <div
                    style={{
                      background: isLight ? '#faf5ff' : 'rgba(147, 51, 234, 0.08)',
                      border: isLight ? '1px solid #e9d5ff' : '1px solid rgba(168, 85, 247, 0.25)',
                      borderRadius: '6px',
                      padding: '8px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '4px'
                      }}
                    >
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: purpleAccent,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        <span>🔩 Ferragens Mecânicas, Pistão a Gás & Articulações</span>
                      </span>
                      <span style={{ fontSize: '10px', color: textMuted }}>
                        {m.hardware.length} {m.hardware.length === 1 ? 'item' : 'itens'} • {m.totalHardware} un
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {m.hardware.map((h) => (
                        <div
                          key={h.key}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: cardAltBg,
                            padding: '6px 8px',
                            borderRadius: '4px',
                            border: cardBorder,
                            fontSize: '10.5px'
                          }}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1, paddingRight: '8px' }}>
                            <strong style={{ color: textPrimary }}>
                              {h.icon || '🔩'} {h.label}
                            </strong>
                            {h.spec && <span style={{ fontSize: '10px', color: textSecondary }}>{h.spec}</span>}
                            {h.purpose && (
                              <span style={{ fontSize: '9.5px', color: purpleAccent }}>🎯 {h.purpose}</span>
                            )}
                            {h.notes && (
                              <span style={{ fontSize: '9.5px', color: amberAccent }}>ℹ️ {h.notes}</span>
                            )}
                          </div>
                          <div style={{ fontSize: '13px', fontWeight: 800, color: purpleAccent, whiteSpace: 'nowrap' }}>
                            {h.qty} un
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
