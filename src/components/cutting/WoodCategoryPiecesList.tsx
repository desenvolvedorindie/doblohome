import React from 'react';
import { WoodGroupByCategory } from '../../utils/woodUtils';
import type { WoodTabThemeColors } from './WoodModulePiecesList';

interface WoodCategoryPiecesListProps {
  woodCategories: WoodGroupByCategory[];
  selectedPieceKey: string | null;
  theme: WoodTabThemeColors;
  onOpenGroup: (catKey: string) => void;
  onSelectPiece: (pieceKey: string, catKey: string) => void;
}

export const WoodCategoryPiecesList: React.FC<WoodCategoryPiecesListProps> = ({
  woodCategories,
  selectedPieceKey,
  theme,
  onOpenGroup,
  onSelectPiece
}) => {
  const {
    isLight,
    cardBg,
    cardBorder,
    textPrimary,
    textSecondary,
    textMuted,
    cyanAccent,
    amberAccent,
    greenAccent,
    theadBg
  } = theme;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {woodCategories.map((cat) => (
        <div
          key={cat.key}
          style={{
            background: cardBg,
            border: cardBorder,
            borderRadius: '8px',
            padding: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <div>
              <strong style={{ fontSize: '12px', color: cyanAccent }}>
                {cat.isSolidWood
                  ? `Barrote ${cat.woodMaterial} ${cat.barWidthMm || 45}×${cat.thicknessMm}mm`
                  : `${cat.woodMaterial} ${cat.thicknessMm}mm`}
              </strong>
              <span style={{ fontSize: '10.5px', color: textMuted, marginLeft: '6px' }}>
                {cat.isSolidWood
                  ? `(${cat.totalPieces} ${cat.totalPieces === 1 ? 'peça' : 'peças'} • ${(cat.totalLinearM || 0).toFixed(2)} m · ~${cat.estimatedBars || 1} ${(cat.estimatedBars || 1) === 1 ? 'barrote' : 'barrotes'} de 3m)`
                  : `(${cat.totalPieces} ${cat.totalPieces === 1 ? 'peça' : 'peças'} • ${cat.totalAreaM2.toFixed(2)} m²)`}
              </span>
            </div>
            <button
              className="btn-compact primary"
              onClick={() => onOpenGroup(cat.key)}
              style={{ fontSize: '10px', padding: '3px 8px' }}
            >
              📐 Ver no Plano de Corte
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px' }}>
              <thead>
                <tr style={{ background: theadBg, color: textMuted, textAlign: 'left' }}>
                  <th style={{ padding: '4px 6px' }}>Peça</th>
                  <th style={{ padding: '4px 6px' }}>Medidas (mm)</th>
                  <th style={{ padding: '4px 6px' }}>Qtd</th>
                  <th style={{ padding: '4px 6px' }}>Módulo</th>
                  <th style={{ padding: '4px 6px', textAlign: 'center' }}>Ação</th>
                </tr>
              </thead>
              <tbody>
                {cat.pieces.map((p) => {
                  const isSelected = selectedPieceKey === p.key;
                  const displayPieceName = p.label.includes('•')
                    ? p.label.split('•').slice(1).join('•').trim().replace(/\s*\(\d+.*?\)$/, '')
                    : p.label.replace(/\s*\(\d+.*?\)$/, '');
                  return (
                    <tr
                      key={p.key}
                      style={{
                        borderBottom: isLight ? '1px solid #e2e8f0' : '1px solid rgba(148, 163, 184, 0.15)',
                        background: isSelected ? (isLight ? '#e0f2fe' : 'rgba(56, 189, 248, 0.18)') : 'transparent'
                      }}
                    >
                      <td
                        style={{ padding: '4px 6px', fontWeight: 600, color: isSelected ? cyanAccent : textPrimary }}
                        title={p.label}
                      >
                        {displayPieceName}
                        {p.isPerforated && (
                          <span style={{ fontSize: '9px', color: greenAccent, marginLeft: '4px' }}>
                            🕳️ Furos CNC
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
                        {p.moduleName || '-'}
                      </td>
                      <td style={{ padding: '4px 6px', textAlign: 'center' }}>
                        <button
                          className="btn-compact"
                          onClick={() => onSelectPiece(p.key, cat.key)}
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
      ))}
    </div>
  );
};
