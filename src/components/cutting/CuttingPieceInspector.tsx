import React from 'react';
import { PlacedPiece, CuttingResult } from '../../utils/cuttingOptimizer';
import { useIsLightTheme } from '../../hooks/useAppTheme';

interface CuttingPieceInspectorProps {
  selectedPiece?: PlacedPiece;
  currentPlan: CuttingResult | null;
  activeSheetIdx: number;
  kerfMm: number;
  marginMm: number;
  onRotateSelectedPiece: () => void;
  onMovePieceToSheet: (targetSheetIdx: number) => void;
}

export const CuttingPieceInspector: React.FC<CuttingPieceInspectorProps> = ({
  selectedPiece,
  currentPlan,
  activeSheetIdx,
  kerfMm,
  marginMm,
  onRotateSelectedPiece,
  onMovePieceToSheet
}) => {
  const isLight = useIsLightTheme();
  return (
    <div
      style={{
        marginTop: '8px',
        padding: '8px 10px',
        background: isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.85)',
        borderRadius: '6px',
        border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.25)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px'
      }}
    >
      {selectedPiece ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div>
            <span style={{ fontSize: '10px', color: isLight ? '#475569' : '#94a3b8' }}>Selecionada: </span>
            <strong style={{ fontSize: '11px', color: isLight ? '#0284c7' : '#38bdf8' }}>{selectedPiece.label}</strong>
            <span
              style={{
                fontSize: '10px',
                color: isLight ? '#334155' : '#cbd5e1',
                marginLeft: '6px',
                fontFamily: 'var(--font-mono)'
              }}
            >
              {selectedPiece.w} × {selectedPiece.h} × {selectedPiece.thicknessMm} mm
            </span>
            {selectedPiece.isPerforated && (
              <span
                style={{
                  fontSize: '9px',
                  color: '#34d399',
                  background: 'rgba(52, 211, 153, 0.15)',
                  padding: '1px 5px',
                  borderRadius: '3px',
                  marginLeft: '6px'
                }}
              >
                🕳️ Tampo Vazado CNC
              </span>
            )}
            {selectedPiece.isUpholstery && (
              <span
                style={{
                  fontSize: '9px',
                  color: '#38bdf8',
                  background: 'rgba(56, 189, 248, 0.15)',
                  padding: '1px 5px',
                  borderRadius: '3px',
                  marginLeft: '6px'
                }}
              >
                🛏️ {selectedPiece.woodMaterial?.replace(/\s*\(Colchão\)/i, '') || 'Espuma D33'}
              </span>
            )}
            {selectedPiece.hasCabinetCutout && (
              <span
                style={{
                  fontSize: '9px',
                  color: '#f59e0b',
                  background: 'rgba(245, 158, 11, 0.15)',
                  padding: '1px 5px',
                  borderRadius: '3px',
                  marginLeft: '6px'
                }}
              >
                ✂️ Recorte Armário Aéreo
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              onClick={onRotateSelectedPiece}
              className="btn-compact"
              title="Girar peça 90°"
              style={{
                padding: '3px 8px',
                fontSize: '10px',
                fontWeight: 800,
                background: 'rgba(56, 189, 248, 0.2)',
                borderColor: '#38bdf8',
                color: '#38bdf8'
              }}
            >
              ↻ Girar 90°
            </button>

            {currentPlan && currentPlan.sheets.length > 1 && (
              <select
                value={activeSheetIdx}
                onChange={(e) => onMovePieceToSheet(Number(e.target.value))}
                style={{
                  padding: '3px 6px',
                  fontSize: '10px',
                  borderRadius: '4px',
                  background: isLight ? '#f1f5f9' : 'rgba(30, 41, 59, 0.8)',
                  color: isLight ? '#0f172a' : '#f8fafc',
                  border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.3)'
                }}
              >
                {currentPlan.sheets.map((_, idx) => (
                  <option key={idx} value={idx}>
                    Mover p/ Folha {idx + 1}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      ) : (
        <div style={{ fontSize: '10.5px', color: isLight ? '#475569' : '#94a3b8' }}>
          💡 <em>Clique em uma peça na chapa para girar 90°, arrastar para reposicionar ou mover entre folhas.</em>
        </div>
      )}

      <div style={{ fontSize: '9.5px', color: '#64748b' }}>
        Serra (Kerf): {kerfMm}mm · Refilo: {marginMm}mm
      </div>
    </div>
  );
};
