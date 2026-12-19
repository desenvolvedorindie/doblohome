import type { ElectronicComponentId, ElectronicMountFace } from '../types';

export interface WiringFaceRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ResolveWiringDragParams {
  currentFace: ElectronicMountFace;
  rects: Partial<Record<ElectronicMountFace, WiringFaceRect>>;
  pointerPt: { x: number; y: number };
  centerPt: { x: number; y: number };
  itemId: ElectronicComponentId;
  getFaceDims: (face: ElectronicMountFace) => { fw: number; fh: number };
  getItemDims: (face: ElectronicMountFace) => { cw: number; ch: number };
  gridSnapMm?: number;
  edgeSnapMm?: number;
}

export interface ResolveWiringDragResult {
  targetFace: ElectronicMountFace;
  nextU: number;
  nextV: number;
}

const STAY_GRACE_MM = 6;
const MAX_TRANSFER_INWARD_MM = 42;
const TRANSFER_INWARD_RATIO = 0.22;

function snapWithEdgeMagnet(
  raw: number,
  minVal: number,
  maxVal: number,
  gridSnapMm: number,
  edgeSnapMm: number
): number {
  if (minVal >= maxVal) return (minVal + maxVal) / 2;
  if (raw <= minVal + edgeSnapMm) return minVal;
  if (raw >= maxVal - edgeSnapMm) return maxVal;
  const snapped = Math.round(raw / gridSnapMm) * gridSnapMm;
  return Math.max(minVal, Math.min(maxVal, snapped));
}

/**
 * Resolve a face de destino e as coordenadas (U, V) ao arrastar um componente no mapa 2D.
 * Evita pulos acidentais de parede ao encostar o elemento nas quinas/bordas:
 * - Mantém o componente preso na parede atual enquanto o cursor estiver dentro dela (+6 mm de tolerância).
 * - Só transfere para outra parede quando o cursor penetrar com margem interna (até 42 mm / 22% da face).
 * - Faz snap magnético exatamente na quina quando estiver a até 4 mm dos limites.
 */
export function resolveWiringDragPosition(
  params: ResolveWiringDragParams
): ResolveWiringDragResult {
  const {
    currentFace,
    rects,
    pointerPt,
    centerPt,
    itemId,
    getFaceDims,
    getItemDims,
    gridSnapMm = 5,
    edgeSnapMm = 4,
  } = params;

  let targetFace: ElectronicMountFace = currentFace;
  const currentRect = rects[currentFace];
  const canTransfer = itemId !== 'battery' && itemId !== 'fridge';

  if (canTransfer) {
    const insideCurrentGrace = Boolean(
      currentRect &&
        pointerPt.x >= currentRect.x - STAY_GRACE_MM &&
        pointerPt.x <= currentRect.x + currentRect.w + STAY_GRACE_MM &&
        pointerPt.y >= currentRect.y - STAY_GRACE_MM &&
        pointerPt.y <= currentRect.y + currentRect.h + STAY_GRACE_MM
    );

    if (!insideCurrentGrace) {
      const entries = Object.entries(rects) as [ElectronicMountFace, WiringFaceRect][];
      const hit = entries.find(([face, r]) => {
        if (face === currentFace) return false;
        const inwardMargin = Math.min(
          MAX_TRANSFER_INWARD_MM,
          Math.min(r.w, r.h) * TRANSFER_INWARD_RATIO
        );
        return (
          pointerPt.x >= r.x + inwardMargin &&
          pointerPt.x <= r.x + r.w - inwardMargin &&
          pointerPt.y >= r.y + inwardMargin &&
          pointerPt.y <= r.y + r.h - inwardMargin
        );
      });
      if (hit) {
        targetFace = hit[0];
      }
    }
  }

  const targetRect = rects[targetFace] || currentRect;
  const { fw, fh } = getFaceDims(targetFace);
  const { cw, ch } = getItemDims(targetFace);

  const rawU = targetRect ? centerPt.x - targetRect.x : fw / 2;
  const rawV = targetRect ? centerPt.y - targetRect.y : fh / 2;

  const minU = cw / 2;
  const maxU = fw - cw / 2;
  const minV = ch / 2;
  const maxV = fh - ch / 2;

  return {
    targetFace,
    nextU: snapWithEdgeMagnet(rawU, minU, maxU, gridSnapMm, edgeSnapMm),
    nextV: snapWithEdgeMagnet(rawV, minV, maxV, gridSnapMm, edgeSnapMm),
  };
}
