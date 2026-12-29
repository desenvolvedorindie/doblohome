import React from 'react';
import { MaterialGroup } from './types';

interface CuttingMaterialGroupsNavProps {
  materialGroups: MaterialGroup[];
  activeGroupKey: string;
  onSelectGroupKey: (key: string) => void;
  isLight: boolean;
}

export const CuttingMaterialGroupsNav: React.FC<CuttingMaterialGroupsNavProps> = ({
  materialGroups,
  activeGroupKey,
  onSelectGroupKey,
  isLight,
}) => {
  if (materialGroups.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <div
        style={{
          fontSize: 10.5,
          fontWeight: 700,
          color: 'var(--text-muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
          padding: '0 2px',
        }}
      >
        Materiais / Chapas ({materialGroups.length})
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          background: isLight ? '#f1f5f9' : 'rgba(15, 23, 42, 0.7)',
          border: isLight ? '1px solid #cbd5e1' : 'none',
          padding: '5px',
          borderRadius: '8px',
        }}
      >
        {materialGroups.map((g) => {
          const isSelected = g.key === activeGroupKey;
          const isFoam = Boolean(g.isUpholstery || g.woodMaterial.includes('Espuma'));
          const activeBg = isLight
            ? isFoam
              ? '#e0f2fe'
              : '#fef3c7'
            : isFoam
              ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.35), rgba(14, 165, 233, 0.2))'
              : 'linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(217, 119, 6, 0.35))';
          const activeBorder = isLight
            ? isFoam
              ? '#0284c7'
              : '#d97706'
            : isFoam
              ? '#38bdf8'
              : '#f59e0b';
          const activeText = isLight
            ? isFoam
              ? '#0369a1'
              : '#92400e'
            : isFoam
              ? '#7dd3fc'
              : '#fef08a';

          return (
            <button
              key={g.key}
              onClick={() => onSelectGroupKey(g.key)}
              type="button"
              style={{
                width: '100%',
                padding: '6px 8px',
                borderRadius: '6px',
                border: isSelected
                  ? `1.5px solid ${activeBorder}`
                  : isLight
                    ? '1px solid #cbd5e1'
                    : '1px solid rgba(148, 163, 184, 0.2)',
                background: isSelected
                  ? activeBg
                  : isLight
                    ? '#ffffff'
                    : 'rgba(15, 23, 42, 0.65)',
                color: isSelected ? activeText : isLight ? '#334155' : '#94a3b8',
                fontSize: '10.5px',
                fontWeight: isSelected ? 800 : 600,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'stretch',
                gap: '3px',
                textAlign: 'left',
                transition: 'all 0.15s ease',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    minWidth: 0,
                  }}
                >
                  <span style={{ fontSize: '12px', flexShrink: 0 }}>
                    {isFoam ? '🛏️' : g.isMetalBar ? '🔩' : '🪵'}
                  </span>
                  <span
                    style={{
                      color: isSelected ? activeText : isLight ? '#0f172a' : '#f8fafc',
                      fontWeight: 700,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={
                      g.isSolidWood && !g.isMetalBar
                        ? `Barrote ${g.woodMaterial}`
                        : g.woodMaterial
                    }
                  >
                    {g.isSolidWood && !g.isMetalBar
                      ? `Barrote ${g.woodMaterial}`
                      : g.woodMaterial}
                  </span>
                </span>
                <span
                  style={{
                    background: isSelected
                      ? isFoam
                        ? '#0284c7'
                        : '#d97706'
                      : isLight
                        ? '#e2e8f0'
                        : 'rgba(148, 163, 184, 0.2)',
                    color: isSelected ? '#ffffff' : isLight ? '#334155' : '#cbd5e1',
                    borderRadius: '4px',
                    padding: '1px 5px',
                    fontSize: '9.5px',
                    fontWeight: 800,
                    flexShrink: 0,
                  }}
                >
                  {g.thicknessMm}mm
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '9.5px',
                  opacity: 0.9,
                }}
              >
                <span>
                  {g.totalPieces} {g.totalPieces === 1 ? 'peça' : 'peças'}
                  {g.isSolidWood && g.barWidthMm
                    ? ` · ${g.barWidthMm}×${g.thicknessMm}mm (${(g.totalLinearM || 0).toFixed(2)}m)`
                    : ''}
                </span>
                {isSelected && (
                  <span
                    style={{
                      color: isLight ? '#92400e' : '#f59e0b',
                      fontWeight: 800,
                    }}
                  >
                    ✓ Ativo
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
