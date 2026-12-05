import React from 'react';
import { PlacedPiece, SheetPlan, checkPiecePlacement } from '../../utils/cuttingOptimizer';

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
  onPointerDownPiece: (e: React.PointerEvent, piece: PlacedPiece) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: (e: React.PointerEvent) => void;
}

const getDisplayLabel = (label: string, maxLen = 22): string => {
  if (!label) return '';
  let partName = label;
  if (label.includes('•')) {
    const parts = label.split('•');
    partName = parts[parts.length - 1].trim();
  }
  partName = partName.replace(/\s*\(\d+.*?\)$/, '');
  if (/cama dobradiça.*pé|pé articulado/i.test(partName)) {
    return 'Pé Articulado';
  }
  if (partName.length <= maxLen) {
    return partName;
  }
  return partName.substring(0, maxLen - 2) + '..';
};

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
  onPointerDownPiece,
  onPointerMove,
  onPointerUp
}) => {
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
        background: 'radial-gradient(ellipse at center, #1e293b 0%, #0f172a 100%)',
        borderRadius: '8px',
        border: '1px solid rgba(148, 163, 184, 0.25)',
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
            maxHeight: '460px',
            borderRadius: '4px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)',
            background: isSheetFoam ? '#081426' : '#090d16',
            border: isSheetFoam ? '2px solid #0284c7' : '2px solid #b45309'
          }}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          {/* Definições de Gradientes e Padrões */}
          <defs>
            <pattern id="woodGrainPattern" width="40" height="40" patternUnits="userSpaceOnUse">
              <rect width="40" height="40" fill="#1e293b" />
              <path
                d="M 0 10 L 40 10 M 0 20 L 40 20 M 0 30 L 40 30"
                stroke="rgba(245, 158, 11, 0.05)"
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

          {/* Fundo da Folha de Madeira */}
          <rect
            x="0"
            y="0"
            width={sheetWidthMm}
            height={sheetHeightMm}
            fill="url(#woodGrainPattern)"
          />

          {/* Linha Tracejada de Refilo (Margem de Segurança da Serra) */}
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

          {/* Peças Posicionadas */}
          {currentSheet.placedPieces.map((piece) => {
            const isSelected = piece.id === selectedPlacedPieceId || piece.pieceId === selectedPieceKey;
            const isDragging = piece.id === draggingPieceId;

            const px = isDragging && dragPos ? dragPos.x : piece.x;
            const py = isDragging && dragPos ? dragPos.y : piece.y;

            const collisionCheck =
              isDragging && dragPos
                ? checkPiecePlacement(
                    { ...piece, x: px, y: py },
                    currentSheet.placedPieces,
                    sheetWidthMm,
                    sheetHeightMm,
                    marginMm,
                    kerfMm
                  )
                : { isValid: true };

            const hasHoles = piece.holes && piece.holes.length > 0;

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
                ? 'rgba(56, 189, 248, 0.38)'
                : isAwningFabric
                  ? 'rgba(245, 158, 11, 0.22)'
                  : isFoamPiece
                    ? piece.hasCabinetCutout
                      ? 'rgba(245, 158, 11, 0.28)'
                      : 'rgba(30, 58, 138, 0.45)'
                    : piece.isPerforated
                      ? 'rgba(52, 211, 153, 0.22)'
                      : 'rgba(51, 65, 85, 0.85)';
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

            // Geometria do leque 270° monobloco em peça única
            const fanCx = piece.w * 0.62;
            const fanCy = piece.h * 0.52;
            const fanRadius = Math.max(20, Math.min(fanCx * 0.95, fanCy * 0.95, (piece.w - fanCx) * 0.95, (piece.h - fanCy) * 0.95));
            const fanArms = isAwningContinuous
              ? [0, 1, 2, 3, 4].map((idx) => {
                  const deg = 90 + idx * 67.5;
                  const rad = (deg * Math.PI) / 180;
                  return {
                    idx: idx + 1,
                    deg,
                    x: +(fanCx + fanRadius * Math.cos(rad)).toFixed(1),
                    y: +(fanCy - fanRadius * Math.sin(rad)).toFixed(1),
                  };
                })
              : [];
            const fanPolyPoints = isAwningContinuous
              ? [
                  `${fanCx.toFixed(1)},${fanCy.toFixed(1)}`,
                  ...fanArms.map((a) => `${a.x},${a.y}`),
                ].join(' ')
              : '';

            return (
              <g
                key={piece.id}
                transform={`translate(${px}, ${py})`}
                onPointerDown={(e) => onPointerDownPiece(e, piece)}
                style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
              >
                <title>{piece.label} ({piece.w}×{piece.h} mm)</title>
                {isAwningContinuous ? (
                  <>
                    {/* Bounding Box Pontilhada da Lona Bruta */}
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

                    {/* Polígono da Lona Contínua 270° Monobloco (Peça Única) */}
                    <polygon
                      points={fanPolyPoints}
                      fill={pieceFill}
                      stroke={pieceStroke}
                      strokeWidth={isSelected || !collisionCheck.isValid ? 3 : 2}
                      strokeLinejoin="round"
                    />

                    {/* 5 Linhas Radiais das Uniões / Fitas Passadeiras dos Braços */}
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
                        {/* Ilhós de latão no terminal de cada braço */}
                        <circle cx={arm.x} cy={arm.y} r="3.5" fill="#fbbf24" stroke="#090d16" strokeWidth="1" />
                      </g>
                    ))}

                    {/* Vértice do Mancal / Pivô com Reforço em PVC Náutico */}
                    <circle cx={fanCx} cy={fanCy} r={Math.max(6, fanRadius * 0.1)} fill="rgba(239, 68, 68, 0.55)" stroke="#ef4444" strokeWidth="1.5" />

                    {/* Rótulos dos Gomos dentro da Peça Única */}
                    {fanArms.slice(0, 4).map((arm, gIdx) => {
                      const nextArm = fanArms[gIdx + 1];
                      const midAng = ((arm.deg + nextArm.deg) / 2) * (Math.PI / 180);
                      const midDist = fanRadius * 0.58;
                      const gx = fanCx + midDist * Math.cos(midAng);
                      const gy = fanCy - midDist * Math.sin(midAng);
                      return (
                        <text
                          key={`fan-gomo-${gIdx}`}
                          x={gx}
                          y={gy}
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

                    {/* Cota Central do Ângulo e Medidas */}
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
                  <>
                    {/* Gomo Radial Individual (1 setor triangular alternado) */}
                    <polygon
                      points={
                        piece.rotated
                          ? (piece.flipped180
                              ? `${(piece.w * 0.45).toFixed(1)},0 ${(piece.w * 0.55).toFixed(1)},0 ${piece.w},${piece.h} 0,${piece.h}`
                              : `0,0 ${piece.w},0 ${(piece.w * 0.55).toFixed(1)},${piece.h} ${(piece.w * 0.45).toFixed(1)},${piece.h}`)
                          : (piece.flipped180
                              ? `0,0 ${piece.w},${(piece.h * 0.45).toFixed(1)} ${piece.w},${(piece.h * 0.55).toFixed(1)} 0,${piece.h}`
                              : `0,${(piece.h * 0.45).toFixed(1)} ${piece.w},0 ${piece.w},${piece.h} 0,${(piece.h * 0.55).toFixed(1)}`)
                      }
                      fill={pieceFill}
                      stroke={pieceStroke}
                      strokeWidth={isSelected || !collisionCheck.isValid ? 3 : 2}
                      strokeLinejoin="round"
                    />
                  </>
                ) : hasCustomOutline ? (
                  <>
                    {/* Contorno pontilhado sutil da área bruta do bloco necessária para o corte */}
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
                    {/* Polígono exato do corte (formato L / T / degrau preservado) */}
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
                  /* Retângulo Principal da Peça */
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

                {/* Furações Passantes CNC do Tampo */}
                {hasHoles &&
                  piece.holes!.map((hole, hIdx) => (
                    <circle
                      key={hIdx}
                      cx={hole.x}
                      cy={hole.y}
                      r={hole.r}
                      fill="#090d16"
                      stroke={isSelected ? '#38bdf8' : '#34d399'}
                      strokeWidth="1.2"
                      strokeDasharray="3,2"
                      opacity={0.85}
                    />
                  ))}

                {/* Zonas de Exclusão CNC (Apoio Maciço do Armário Aéreo) */}
                {piece.exclusionZones && piece.exclusionZones.length > 0 && (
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

                {/* Texto da Peça: Nome e Medidas em mm */}
                {isAwningContinuous ? (
                  <g pointerEvents="none">
                    <rect x="8" y="8" width="190" height="22" rx="3" fill="rgba(15, 23, 42, 0.9)" stroke="rgba(245, 158, 11, 0.5)" strokeWidth="1" />
                    <text x="14" y="22" fill="#fbbf24" fontSize="10" fontWeight="800">
                      ✂️ {getDisplayLabel(piece.label, 22)} ({piece.w}×{piece.h}mm)
                    </text>
                  </g>
                ) : (
                  <>
                    {/* 1. Peças Normais e Largas */}
                    {piece.w > 70 && piece.h > 40 && (
                      <>
                        <text
                          x={piece.w / 2}
                          y={piece.h / 2 - (piece.h > 65 ? 8 : 0)}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill={isSelected ? '#ffffff' : '#f1f5f9'}
                          fontSize={Math.min(18, Math.max(10, piece.w / 14))}
                          fontWeight="800"
                          fontFamily="sans-serif"
                          pointerEvents="none"
                        >
                          {getDisplayLabel(piece.label, 26)}
                        </text>

                        {piece.h > 65 && (
                          <text
                            x={piece.w / 2}
                            y={piece.h / 2 + 12}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fill="#38bdf8"
                            fontSize={Math.min(15, Math.max(9, piece.w / 16))}
                            fontWeight="700"
                            fontFamily="monospace"
                            pointerEvents="none"
                          >
                            {piece.w} × {piece.h} mm {piece.rotated ? '↻' : ''}
                          </text>
                        )}
                      </>
                    )}

                    {/* 2. Peças Estreitas Horizontais (ex: Ripas ou Pés de 35mm a 65mm na horizontal) */}
                    {piece.w >= 50 && (piece.h <= 40 || (piece.w <= 70 && piece.h <= 65)) && piece.h >= 16 && (
                      <text
                        x={piece.w / 2}
                        y={piece.h / 2}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill={isSelected ? '#ffffff' : '#f1f5f9'}
                        fontSize={Math.min(11, Math.max(6.5, piece.h * 0.44))}
                        fontWeight="800"
                        fontFamily="sans-serif"
                        pointerEvents="none"
                      >
                        {getDisplayLabel(piece.label, 22)} ({piece.w}×{piece.h})
                      </text>
                    )}
                  </>
                )}

                {/* 3. Peças Estreitas Verticais (ex: Ripas ou Pés de 35mm a 65mm de largura na vertical) */}
                {piece.w <= 70 && piece.w >= 16 && piece.h >= 50 && (
                  <g transform={`rotate(-90, ${piece.w / 2}, ${piece.h / 2})`}>
                    <text
                      x={piece.w / 2}
                      y={piece.h / 2}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={isSelected ? '#ffffff' : '#f1f5f9'}
                      fontSize={Math.min(11, Math.max(6.5, piece.w * 0.44))}
                      fontWeight="800"
                      fontFamily="sans-serif"
                      pointerEvents="none"
                    >
                      {getDisplayLabel(piece.label, 22)} ({piece.h}×{piece.w})
                    </text>
                  </g>
                )}

                {/* Indicador de Furação CNC */}
                {piece.isPerforated && piece.w > 90 && piece.h > 90 && (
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

                {/* Indicador de Recorte Especial de Armário Aéreo */}
                {piece.hasCabinetCutout && piece.w > 90 && piece.h > 90 && (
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
              </g>
            );
          })}
        </svg>
      ) : (
        <div style={{ color: '#94a3b8', fontSize: '12px' }}>Nenhuma peça para este material</div>
      )}
    </div>
  );
};
