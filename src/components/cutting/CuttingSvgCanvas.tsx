import React from 'react';
import { PlacedPiece, SheetPlan } from '../../utils/cuttingOptimizer';
import { useIsLightTheme } from '../../hooks/useAppTheme';
import { SheetStraightCutLinesSvg } from './SheetStraightCutLinesSvg';
import type { CuttingElementCategory } from './CuttingElementLegend';
import { CuttingPieceNode } from './CuttingPieceNode';

interface CuttingSvgCanvasProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  currentSheet: SheetPlan | null;
  sheetWidthMm: number;
  sheetHeightMm: number;
  marginMm: number;
  kerfMm: number;
  selectedPlacedPieceId: string | null;
  selectedPieceKey?: string | null;
  draggingPieceId: string | null;
  dragPos: { x: number; y: number } | null;
  showMachining?: boolean;
  showCutLines?: boolean;
  visibleElements?: Record<CuttingElementCategory, boolean>;
  onPointerDownPiece: (e: React.PointerEvent, piece: PlacedPiece) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: (e: React.PointerEvent) => void;
}

export const CuttingSvgCanvas: React.FC<CuttingSvgCanvasProps> = ({
  svgRef,
  currentSheet,
  sheetWidthMm,
  sheetHeightMm,
  marginMm,
  kerfMm,
  selectedPlacedPieceId,
  selectedPieceKey,
  draggingPieceId,
  dragPos,
  showMachining = true,
  showCutLines = true,
  visibleElements,
  onPointerDownPiece,
  onPointerMove,
  onPointerUp
}) => {
  const isLight = useIsLightTheme();
  const elVis: Record<CuttingElementCategory, boolean> = visibleElements ?? {
    perforated: true,
    holes: true,
    exclusion: true,
    upholstery: true,
    awning: true,
    rounding: true,
    floor_curves: true
  };

  const isSheetFoam = Boolean(
    currentSheet?.material?.includes('Espuma') ||
    currentSheet?.woodMaterial?.includes('Espuma') ||
    currentSheet?.placedPieces.some((p) => p.isUpholstery)
  );

  return (
    <div
      style={{
        flex: 1,
        minHeight: '260px',
        background: isLight ? '#e8eef5' : 'radial-gradient(ellipse at center, #1e293b 0%, #0f172a 100%)',
        borderRadius: '8px',
        border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.25)',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '8px',
        userSelect: 'none'
      }}
    >
      {currentSheet ? (
        <svg
          ref={svgRef}
          viewBox={`0 0 ${sheetWidthMm} ${sheetHeightMm}`}
          style={{
            width: '100%',
            height: '100%',
            minHeight: 0,
            display: 'block'
          }}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          <defs>
            <pattern id="woodGrainPattern" width="40" height="40" patternUnits="userSpaceOnUse">
              <rect width="40" height="40" fill={isLight ? (isSheetFoam ? '#eff6ff' : '#fef9c3') : '#1e293b'} />
              <path
                d="M 0 10 L 40 10 M 0 20 L 40 20 M 0 30 L 40 30"
                stroke={isLight ? 'rgba(180, 83, 9, 0.08)' : 'rgba(245, 158, 11, 0.05)'}
                strokeWidth="1"
              />
            </pattern>
            <pattern id="exclusionHatch" width="8" height="8" patternUnits="userSpaceOnUse">
              <path
                d="M 0 8 L 8 0 M -2 2 L 2 -2 M 6 10 L 10 6"
                stroke="rgba(239, 68, 68, 0.5)"
                strokeWidth="1.5"
              />
            </pattern>
          </defs>

          <rect
            x="0"
            y="0"
            width={sheetWidthMm}
            height={sheetHeightMm}
            fill="url(#woodGrainPattern)"
            stroke={isSheetFoam ? '#0284c7' : (isLight ? '#d97706' : '#b45309')}
            strokeWidth="4"
          />

          <rect
            x={marginMm}
            y={marginMm}
            width={sheetWidthMm - 2 * marginMm}
            height={sheetHeightMm - 2 * marginMm}
            fill="none"
            stroke="rgba(245, 158, 11, 0.35)"
            strokeWidth="2"
            strokeDasharray="6,4"
          />

          {showCutLines && <SheetStraightCutLinesSvg sheet={currentSheet} />}

          {currentSheet.placedPieces.map((piece) => (
            <CuttingPieceNode
              key={piece.id}
              piece={piece}
              placedPieces={currentSheet.placedPieces}
              sheetWidthMm={sheetWidthMm}
              sheetHeightMm={sheetHeightMm}
              marginMm={marginMm}
              kerfMm={kerfMm}
              isSelected={piece.id === selectedPlacedPieceId || piece.pieceId === selectedPieceKey}
              isDragging={piece.id === draggingPieceId}
              dragPos={dragPos}
              isLight={isLight}
              showMachining={showMachining}
              elVis={elVis}
              onPointerDownPiece={onPointerDownPiece}
            />
          ))}
        </svg>
      ) : (
        <div style={{ color: '#94a3b8', fontSize: '12px' }}>Nenhuma peça para este material</div>
      )}
    </div>
  );
};
