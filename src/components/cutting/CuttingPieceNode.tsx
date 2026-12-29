import React from 'react';
import { PlacedPiece, checkPiecePlacement } from '../../utils/cuttingOptimizer';
import type { CuttingElementCategory } from './CuttingElementLegend';

const getDisplayLabel = (label: string, maxLen = 22): string => {
  if (!label) return '';
  let partName = label;
  if (label.includes('•')) {
    const parts = label.split('•');
    partName = parts[parts.length - 1].trim();
  }
  partName = partName
    .replace(/\s*\(\d+.*?\)$/, '')
    .replace(/\(\s*left\s*\)/gi, '(Esq.)')
    .replace(/\(\s*right\s*\)/gi, '(Dir.)');
  if (/cama dobradiça.*pé|pé articulado/i.test(partName)) {
    return 'Pé Articulado';
  }
  if (partName.length <= maxLen) return partName;
  return partName.substring(0, maxLen - 2) + '..';
};

const estimateMaxChars = (spanMm: number, fontSize: number, reservedChars = 0): number =>
  Math.max(12, Math.floor((spanMm - 14) / (fontSize * 0.56)) - reservedChars);

interface CuttingPieceNodeProps {
  piece: PlacedPiece;
  placedPieces: PlacedPiece[];
  sheetWidthMm: number;
  sheetHeightMm: number;
  marginMm: number;
  kerfMm: number;
  isSelected: boolean;
  isDragging: boolean;
  dragPos: { x: number; y: number } | null;
  isLight: boolean;
  showMachining: boolean;
  elVis: Record<CuttingElementCategory, boolean>;
  onPointerDownPiece: (e: React.PointerEvent, piece: PlacedPiece) => void;
}

export const CuttingPieceNode: React.FC<CuttingPieceNodeProps> = ({
  piece,
  placedPieces,
  sheetWidthMm,
  sheetHeightMm,
  marginMm,
  kerfMm,
  isSelected,
  isDragging,
  dragPos,
  isLight,
  showMachining,
  elVis,
  onPointerDownPiece
}) => {
  const px = isDragging && dragPos ? dragPos.x : piece.x;
  const py = isDragging && dragPos ? dragPos.y : piece.y;

  const collisionCheck =
    isDragging && dragPos
      ? checkPiecePlacement(
          { ...piece, x: px, y: py },
          placedPieces,
          sheetWidthMm,
          sheetHeightMm,
          marginMm,
          kerfMm
        )
      : { isValid: true };

  const hasHoles = Boolean(piece.holes && piece.holes.length > 0);
  const isFoamPiece = Boolean(piece.isUpholstery || piece.woodMaterial?.includes('Espuma'));
  const isAwningFabric = piece.partType === 'awning_fabric';
  const isAwningContinuous =
    isAwningFabric &&
    (piece.label.includes('Contínuo') || piece.label.includes('Monobloco')) &&
    !piece.label.includes('Gomo Radial');
  const isAwningSector = isAwningFabric && piece.label.includes('Gomo Radial');
  const hasCustomOutline = Array.isArray(piece.cutOutlineNorm) && piece.cutOutlineNorm.length >= 4;

  const pieceFill = !collisionCheck.isValid
    ? 'rgba(239, 68, 68, 0.45)'
    : isSelected
      ? (isLight ? 'rgba(14, 165, 233, 0.25)' : 'rgba(56, 189, 248, 0.38)')
      : isAwningFabric
        ? 'rgba(245, 158, 11, 0.22)'
        : isFoamPiece
          ? piece.hasCabinetCutout
            ? 'rgba(245, 158, 11, 0.28)'
            : (isLight ? 'rgba(59, 130, 246, 0.16)' : 'rgba(30, 58, 138, 0.45)')
          : piece.isPerforated
            ? 'rgba(52, 211, 153, 0.22)'
            : (isLight ? 'rgba(217, 119, 6, 0.16)' : 'rgba(51, 65, 85, 0.85)');

  const pieceStroke = !collisionCheck.isValid
    ? '#ef4444'
    : isSelected
      ? '#38bdf8'
      : isAwningFabric
        ? '#f59e0b'
        : isFoamPiece
          ? piece.hasCabinetCutout
            ? '#f59e0b'
            : '#60a5fa'
          : piece.isPerforated
            ? '#34d399'
            : 'rgba(245, 158, 11, 0.65)';

  const fanCx = piece.w * 0.62;
  const fanCy = piece.h * 0.52;
  const fanRadius = Math.max(
    20,
    Math.min(fanCx * 0.95, fanCy * 0.95, (piece.w - fanCx) * 0.95, (piece.h - fanCy) * 0.95)
  );
  const fanArms = isAwningContinuous
    ? [0, 1, 2, 3, 4].map((idx) => {
        const deg = 90 + idx * 67.5;
        const rad = (deg * Math.PI) / 180;
        return {
          idx: idx + 1,
          deg,
          x: +(fanCx + fanRadius * Math.cos(rad)).toFixed(1),
          y: +(fanCy - fanRadius * Math.sin(rad)).toFixed(1)
        };
      })
    : [];
  const fanPolyPoints = isAwningContinuous
    ? [`${fanCx.toFixed(1)},${fanCy.toFixed(1)}`, ...fanArms.map((a) => `${a.x},${a.y}`)].join(' ')
    : '';

  return (
    <g
      transform={`translate(${px}, ${py})`}
      onPointerDown={(e) => onPointerDownPiece(e, piece)}
      style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
    >
      <title>{piece.label} ({piece.w}×{piece.h} mm)</title>

      {isAwningContinuous ? (
        <>
          <rect
            x="0"
            y="0"
            width={piece.w}
            height={piece.h}
            rx="3"
            ry="3"
            fill="rgba(15, 23, 42, 0.22)"
            stroke="rgba(245, 158, 11, 0.35)"
            strokeWidth={1}
            strokeDasharray="6,4"
          />
          <polygon
            points={fanPolyPoints}
            fill={pieceFill}
            stroke={pieceStroke}
            strokeWidth={isSelected || !collisionCheck.isValid ? 3 : 2}
            strokeLinejoin="round"
          />
          {fanArms.map((arm) => (
            <g key={`fan-arm-${arm.idx}`}>
              <line
                x1={fanCx}
                y1={fanCy}
                x2={arm.x}
                y2={arm.y}
                stroke="#fbbf24"
                strokeWidth="1.8"
                strokeDasharray="5,3"
              />
              <circle cx={arm.x} cy={arm.y} r="3.5" fill="#fbbf24" stroke="#090d16" strokeWidth="1" />
            </g>
          ))}
          <circle
            cx={fanCx}
            cy={fanCy}
            r={Math.max(6, fanRadius * 0.1)}
            fill="rgba(239, 68, 68, 0.55)"
            stroke="#ef4444"
            strokeWidth="1.5"
          />
          {fanArms.slice(0, 4).map((arm, gIdx) => {
            const nextArm = fanArms[gIdx + 1];
            const midAng = ((arm.deg + nextArm.deg) / 2) * (Math.PI / 180);
            const midDist = fanRadius * 0.58;
            return (
              <text
                key={`fan-gomo-${gIdx}`}
                x={fanCx + midDist * Math.cos(midAng)}
                y={fanCy - midDist * Math.sin(midAng)}
                fontSize={Math.max(7, Math.min(11, fanRadius * 0.1))}
                fontWeight="800"
                fill="#fef08a"
                textAnchor="middle"
                dominantBaseline="middle"
                pointerEvents="none"
              >
                Gomo #{gIdx + 1}
              </text>
            );
          })}
          <text
            x={fanCx}
            y={fanCy + fanRadius * 0.3}
            fontSize={Math.max(7, Math.min(10, fanRadius * 0.08))}
            fontWeight="800"
            fill="#38bdf8"
            textAnchor="middle"
            dominantBaseline="middle"
            pointerEvents="none"
          >
            270° Monobloco (Peça Única)
          </text>
        </>
      ) : isAwningSector ? (
        <polygon
          points={
            piece.rotated
              ? piece.flipped180
                ? `${(piece.w * 0.45).toFixed(1)},0 ${(piece.w * 0.55).toFixed(1)},0 ${piece.w},${piece.h} 0,${piece.h}`
                : `0,0 ${piece.w},0 ${(piece.w * 0.55).toFixed(1)},${piece.h} ${(piece.w * 0.45).toFixed(1)},${piece.h}`
              : piece.flipped180
                ? `0,0 ${piece.w},${(piece.h * 0.45).toFixed(1)} ${piece.w},${(piece.h * 0.55).toFixed(1)} 0,${piece.h}`
                : `0,${(piece.h * 0.45).toFixed(1)} ${piece.w},0 ${piece.w},${piece.h} 0,${(piece.h * 0.55).toFixed(1)}`
          }
          fill={pieceFill}
          stroke={pieceStroke}
          strokeWidth={isSelected || !collisionCheck.isValid ? 3 : 2}
          strokeLinejoin="round"
        />
      ) : hasCustomOutline ? (
        <>
          <rect
            x="0"
            y="0"
            width={piece.w}
            height={piece.h}
            rx="3"
            ry="3"
            fill="rgba(15, 23, 42, 0.18)"
            stroke="rgba(148, 163, 184, 0.32)"
            strokeWidth={1}
            strokeDasharray="6,4"
          />
          <polygon
            points={piece.cutOutlineNorm!
              .map((pt) =>
                piece.rotated
                  ? `${(pt.v * piece.w).toFixed(1)},${(pt.u * piece.h).toFixed(1)}`
                  : `${(pt.u * piece.w).toFixed(1)},${(pt.v * piece.h).toFixed(1)}`
              )
              .join(' ')}
            fill={pieceFill}
            stroke={pieceStroke}
            strokeWidth={isSelected || !collisionCheck.isValid ? 3 : 1.8}
            strokeLinejoin="round"
          />
        </>
      ) : (
        <rect
          x="0"
          y="0"
          width={piece.w}
          height={piece.h}
          rx="3"
          ry="3"
          fill={pieceFill}
          stroke={pieceStroke}
          strokeWidth={isSelected || !collisionCheck.isValid ? 3 : 1.5}
        />
      )}

      {showMachining && elVis.holes && hasHoles &&
        piece.holes!.map((hole, hIdx) => (
          <circle
            key={hIdx}
            cx={hole.x}
            cy={hole.y}
            r={hole.r}
            fill="#090d16"
            stroke={isSelected ? '#38bdf8' : '#fbbf24'}
            strokeWidth="1.2"
            strokeDasharray="3,2"
            opacity={0.88}
          >
            <title>{`Furo passante Ø ${(hole.r * 2).toFixed(0)} mm — Esq: ${Math.round(hole.x)} mm • Sup: ${Math.round(hole.y)} mm`}</title>
          </circle>
        ))}

      {showMachining && elVis.exclusion && piece.exclusionZones && piece.exclusionZones.length > 0 && (
        <rect
          x={piece.w * 0.15}
          y={piece.h * 0.7}
          width={piece.w * 0.7}
          height={piece.h * 0.25}
          fill="url(#exclusionHatch)"
          stroke="#f87171"
          strokeWidth="1"
          opacity={0.65}
        />
      )}

      {showMachining && elVis.rounding && !isFoamPiece && !isAwningFabric && piece.w >= 140 && piece.h >= 140 && (() => {
        const r = Math.min(18, Math.round(Math.min(piece.w, piece.h) * 0.08));
        const w = piece.w;
        const h = piece.h;
        return (
          <g opacity={0.85}>
            <path d={`M 0,0 L ${r},0 A ${r},${r} 0 0,0 0,${r} Z`} fill="rgba(249,115,22,0.3)" stroke="#f97316" strokeWidth={1.6}>
              <title>{`Arredondamento de quina (Quebra-quina R${r} mm)`}</title>
            </path>
            <path d={`M ${w},0 L ${w},${r} A ${r},${r} 0 0,0 ${w - r},0 Z`} fill="rgba(249,115,22,0.3)" stroke="#f97316" strokeWidth={1.6} />
            <path d={`M ${w},${h} L ${w - r},${h} A ${r},${r} 0 0,0 ${w},${h - r} Z`} fill="rgba(249,115,22,0.3)" stroke="#f97316" strokeWidth={1.6} />
            <path d={`M 0,${h} L 0,${h - r} A ${r},${r} 0 0,0 ${r},${h} Z`} fill="rgba(249,115,22,0.3)" stroke="#f97316" strokeWidth={1.6} />
          </g>
        );
      })()}

      {isAwningContinuous ? (
        <g pointerEvents="none">
          <rect x="8" y="8" width="190" height="22" rx="3" fill="rgba(15, 23, 42, 0.9)" stroke="rgba(245, 158, 11, 0.5)" strokeWidth="1" />
          <text x="14" y="22" fill="#fbbf24" fontSize="10" fontWeight="800">
            ✂️ {getDisplayLabel(piece.label, 22)} ({piece.w}×{piece.h}mm)
          </text>
        </g>
      ) : (
        <>
          {piece.w > 70 && piece.h > 40 && (() => {
            const titleFontSize = Math.min(18, Math.max(10, piece.w / 14));
            const maxChars = estimateMaxChars(piece.w, titleFontSize);
            return (
              <>
                <text
                  x={piece.w / 2}
                  y={piece.h / 2 - (piece.h > 65 ? 8 : 0)}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={isLight ? '#0f172a' : (isSelected ? '#ffffff' : '#f1f5f9')}
                  fontSize={titleFontSize}
                  fontWeight="800"
                  fontFamily="sans-serif"
                  pointerEvents="none"
                >
                  {getDisplayLabel(piece.label, maxChars)}
                </text>
                {piece.h > 65 && (
                  <text
                    x={piece.w / 2}
                    y={piece.h / 2 + 12}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={isLight ? '#0369a1' : '#38bdf8'}
                    fontSize={Math.min(15, Math.max(9, piece.w / 16))}
                    fontWeight="700"
                    fontFamily="monospace"
                    pointerEvents="none"
                  >
                    {piece.w} × {piece.h} mm {piece.rotated ? '↻' : ''}
                  </text>
                )}
              </>
            );
          })()}

          {piece.w >= 50 && (piece.h <= 40 || (piece.w <= 70 && piece.h <= 65)) && piece.h >= 16 && (() => {
            const stripFontSize = Math.min(11, Math.max(6.5, piece.h * 0.44));
            const maxChars = estimateMaxChars(piece.w, stripFontSize, 10);
            return (
              <text
                x={piece.w / 2}
                y={piece.h / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={isLight ? '#0f172a' : (isSelected ? '#ffffff' : '#f1f5f9')}
                fontSize={stripFontSize}
                fontWeight="800"
                fontFamily="sans-serif"
                pointerEvents="none"
              >
                {getDisplayLabel(piece.label, maxChars)} ({piece.w}×{piece.h})
              </text>
            );
          })()}
        </>
      )}

      {piece.w <= 70 && piece.w >= 16 && piece.h >= 50 && (() => {
        const vertFontSize = Math.min(11, Math.max(6.5, piece.w * 0.44));
        const maxChars = estimateMaxChars(piece.h, vertFontSize, 10);
        return (
          <g transform={`rotate(-90, ${piece.w / 2}, ${piece.h / 2})`}>
            <text
              x={piece.w / 2}
              y={piece.h / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={isLight ? '#0f172a' : (isSelected ? '#ffffff' : '#f1f5f9')}
              fontSize={vertFontSize}
              fontWeight="800"
              fontFamily="sans-serif"
              pointerEvents="none"
            >
              {getDisplayLabel(piece.label, maxChars)} ({piece.h}×{piece.w})
            </text>
          </g>
        );
      })()}

      {showMachining && elVis.perforated && piece.isPerforated && piece.w > 90 && piece.h > 90 && (
        <text
          x={piece.w / 2}
          y={piece.h / 2 + 28}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#34d399"
          fontSize="9"
          fontWeight="700"
          fontFamily="sans-serif"
          pointerEvents="none"
        >
          🕳️ Vazado CNC ({piece.holes?.length || 0} furos)
        </text>
      )}

      {showMachining && elVis.upholstery && piece.hasCabinetCutout && piece.w > 90 && piece.h > 90 && (
        <text
          x={piece.w / 2}
          y={piece.h / 2 + 28}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#fbbf24"
          fontSize="9"
          fontWeight="700"
          fontFamily="sans-serif"
          pointerEvents="none"
        >
          ✂️ Recorte p/ Armário Aéreo
        </text>
      )}

      {showMachining && elVis.floor_curves && piece.partType === 'floor' && piece.w > 200 && piece.h > 150 && (
        <g pointerEvents="none">
          {/* Indicação visual dos recortes curvos em tico-tico (caixas de roda e soleiras) */}
          <path
            d={`M ${piece.w * 0.14} 0 Q ${piece.w * 0.18} ${piece.h * 0.11} ${piece.w * 0.34} ${piece.h * 0.08} Q ${piece.w * 0.42} ${piece.h * 0.06} ${piece.w * 0.45} 0`}
            fill="none"
            stroke="#fb923c"
            strokeWidth="3"
            strokeDasharray="10,6"
          />
          <path
            d={`M ${piece.w * 0.14} ${piece.h} Q ${piece.w * 0.18} ${piece.h * 0.89} ${piece.w * 0.34} ${piece.h * 0.92} Q ${piece.w * 0.42} ${piece.h * 0.94} ${piece.w * 0.45} ${piece.h}`}
            fill="none"
            stroke="#fb923c"
            strokeWidth="3"
            strokeDasharray="10,6"
          />
          <text
            x={piece.w / 2}
            y={piece.h / 2 + 34}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#fb923c"
            fontSize="12"
            fontWeight="700"
            fontFamily="sans-serif"
          >
            🌀 Cortes em Curva (Tico-Tico / Caixas de Roda) • Chapa Dedicada
          </text>
        </g>
      )}
    </g>
  );
};
