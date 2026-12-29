import React from 'react';
import {
  areSubpartsAdjacent,
  buildGlobalMattressPartitions,
  computeRectUnionPolygons,
  GlobalMattressSubpart
} from '../../utils/mattressGrouping';

type Partition = ReturnType<typeof buildGlobalMattressPartitions>[number];

interface MattressPartitionSvgLayerProps {
  partitions: Partition[];
  allSubparts: GlobalMattressSubpart[];
  selectedSet: Set<string>;
  toSvgX: (xMm: number) => number;
  toSvgY: (zMm: number) => number;
  onTogglePartition: (ids: string[]) => void;
}

export const MattressPartitionSvgLayer: React.FC<MattressPartitionSvgLayerProps> = ({
  partitions,
  allSubparts,
  selectedSet,
  toSvgX,
  toSvgY,
  onTogglePartition
}) => (
  <>
    {partitions.map((part, pIdx) => {
      const pMinX = Math.min(...part.subparts.map((s) => s.minX * 1000));
      const pMaxX = Math.max(...part.subparts.map((s) => s.maxX * 1000));
      const pMinZ = Math.min(...part.subparts.map((s) => s.minZ * 1000));
      const pMaxZ = Math.max(...part.subparts.map((s) => s.maxZ * 1000));

      const isPartSelected = part.ids.every((id) => selectedSet.has(id));
      const isMerged = part.isMerged;

      const fillColor = isPartSelected
        ? 'rgba(251, 191, 36, 0.32)'
        : isMerged
          ? 'rgba(16, 185, 129, 0.28)'
          : 'rgba(56, 189, 248, 0.15)';
      const strokeColor = isPartSelected ? '#fbbf24' : isMerged ? '#10b981' : '#38bdf8';

      const bx1 = toSvgX(pMaxX);
      const bx2 = toSvgX(pMinX);
      const by1 = toSvgY(pMaxZ);
      const by2 = toSvgY(pMinZ);
      const bw = Math.max(10, bx2 - bx1);
      const bh = Math.max(10, by2 - by1);

      const svgSubRects = part.subparts.map((sp) => ({
        minX: toSvgX(sp.maxX * 1000),
        maxX: toSvgX(sp.minX * 1000),
        minY: toSvgY(sp.maxZ * 1000),
        maxY: toSvgY(sp.minZ * 1000)
      }));
      const unionPolygons = isMerged ? computeRectUnionPolygons(svgSubRects, 8) : [];

      const largestSp = part.subparts.reduce((best, cur) => {
        const areaBest = (best.maxX - best.minX) * (best.maxZ - best.minZ);
        const areaCur = (cur.maxX - cur.minX) * (cur.maxZ - cur.minZ);
        return areaCur > areaBest ? cur : best;
      }, part.subparts[0]);

      const labelRect = isMerged
        ? {
            x1: toSvgX(largestSp.maxX * 1000),
            x2: toSvgX(largestSp.minX * 1000),
            y1: toSvgY(largestSp.maxZ * 1000),
            y2: toSvgY(largestSp.minZ * 1000)
          }
        : { x1: bx1, x2: bx2, y1: by1, y2: by2 };

      const sumAreas = part.subparts.reduce((acc, sp) => acc + (sp.maxX - sp.minX) * (sp.maxZ - sp.minZ), 0);
      const bboxArea = ((pMaxX - pMinX) / 1000) * ((pMaxZ - pMinZ) / 1000);
      const isFullRect = Math.abs(sumAreas - bboxArea) < 0.01;
      const cx = isFullRect ? bx1 + bw / 2 : (labelRect.x1 + labelRect.x2) / 2;
      const cy = isFullRect ? by1 + bh / 2 : (labelRect.y1 + labelRect.y2) / 2;
      const labelW = isFullRect ? bw : labelRect.x2 - labelRect.x1;
      const labelH = isFullRect ? bh : labelRect.y2 - labelRect.y1;
      const isNarrow = labelW < 230 && labelH > labelW * 1.4;

      const totalWMm = Math.round(pMaxX - pMinX);
      const totalLMm = Math.round(pMaxZ - pMinZ);
      const distinctBoxes = new Set(part.subparts.map((s) => s.boxId)).size;

      const titleText = isMerged
        ? part.ids.length === allSubparts.length
          ? '🔗 INTEIRO'
          : distinctBoxes > 1
            ? `🔗 UNIÃO (${part.ids.length}p)`
            : `🔗 GRUPO (${part.ids.length}p)`
        : part.subparts[0].shortLabel;

      return (
        <g
          key={`gpart-${pIdx}-${part.ids.join('_')}`}
          onClick={() => onTogglePartition(part.ids)}
          style={{ cursor: 'pointer' }}
        >
          {isMerged && unionPolygons.length > 0 ? (
            <>
              {unionPolygons.map((poly, polyIdx) => (
                <polygon
                  key={`poly-${polyIdx}`}
                  points={poly.map((pt) => `${pt.x},${pt.y}`).join(' ')}
                  fill={fillColor}
                  stroke={strokeColor}
                  strokeWidth={isPartSelected ? 11 : 8}
                  strokeLinejoin="round"
                />
              ))}
            </>
          ) : (
            part.subparts.map((sp) => {
              const sx1 = toSvgX(sp.maxX * 1000);
              const sx2 = toSvgX(sp.minX * 1000);
              const sy1 = toSvgY(sp.maxZ * 1000);
              const sy2 = toSvgY(sp.minZ * 1000);
              return (
                <rect
                  key={sp.id}
                  x={sx1 + 4}
                  y={sy1 + 4}
                  width={Math.max(4, sx2 - sx1 - 8)}
                  height={Math.max(4, sy2 - sy1 - 8)}
                  rx={12}
                  fill={fillColor}
                  stroke={strokeColor}
                  strokeWidth={isPartSelected ? 9 : 5}
                  strokeDasharray={isPartSelected ? undefined : '16 10'}
                />
              );
            })
          )}

          {isMerged &&
            part.subparts.map((spA, iA) =>
              part.subparts.slice(iA + 1).map((spB) => {
                if (!areSubpartsAdjacent(spA, spB)) return null;
                const touchX =
                  Math.abs(spA.maxX - spB.minX) <= 0.025 || Math.abs(spB.maxX - spA.minX) <= 0.025;
                if (touchX) {
                  const sharedX = Math.abs(spA.maxX - spB.minX) <= 0.025 ? spA.maxX : spA.minX;
                  const ovMinZ = Math.max(spA.minZ, spB.minZ) * 1000;
                  const ovMaxZ = Math.min(spA.maxZ, spB.maxZ) * 1000;
                  const sx = toSvgX(sharedX * 1000);
                  return (
                    <line
                      key={`link-${spA.id}-${spB.id}`}
                      x1={sx}
                      y1={toSvgY(ovMaxZ) + 18}
                      x2={sx}
                      y2={toSvgY(ovMinZ) - 18}
                      stroke="rgba(52, 211, 153, 0.55)"
                      strokeWidth={4}
                      strokeDasharray="10 10"
                    />
                  );
                }
                const sharedZ = Math.abs(spA.maxZ - spB.minZ) <= 0.025 ? spA.maxZ : spA.minZ;
                const ovMinX = Math.max(spA.minX, spB.minX) * 1000;
                const ovMaxX = Math.min(spA.maxX, spB.maxX) * 1000;
                const sy = toSvgY(sharedZ * 1000);
                return (
                  <line
                    key={`link-${spA.id}-${spB.id}`}
                    x1={toSvgX(ovMaxX) + 18}
                    y1={sy}
                    x2={toSvgX(ovMinX) - 18}
                    y2={sy}
                    stroke="rgba(52, 211, 153, 0.55)"
                    strokeWidth={4}
                    strokeDasharray="10 10"
                  />
                );
              })
            )}

          <text
            x={cx}
            y={cy - (isNarrow ? 24 : 18)}
            textAnchor="middle"
            fill={isPartSelected ? '#fde68a' : isMerged ? '#6ee7b7' : '#e2e8f0'}
            fontSize={isNarrow ? 34 : 42}
            fontWeight={800}
            transform={isNarrow ? `rotate(-90 ${cx} ${cy})` : undefined}
          >
            {isPartSelected ? `✓ ${titleText}` : titleText}
          </text>
          <text
            x={cx}
            y={cy + (isNarrow ? 24 : 34)}
            textAnchor="middle"
            fill="#cbd5e1"
            fontSize={isNarrow ? 30 : 36}
            fontWeight={600}
            fontFamily="monospace"
            transform={isNarrow ? `rotate(-90 ${cx} ${cy})` : undefined}
          >
            {totalWMm}×{totalLMm}mm
          </text>
        </g>
      );
    })}
  </>
);
