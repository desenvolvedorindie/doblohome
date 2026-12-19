import { describe, it, expect } from 'vitest';
import { resolveWiringDragPosition, type WiringFaceRect } from '../src/utils/moduleWiringDrag';
import type { ElectronicMountFace } from '../src/types';

// Layout típico equivalente ao modo 'all' (W=370, L=820, H=420, pad=28, gap=36)
const W = 370;
const L = 820;
const H = 420;
const PAD = 28;
const GAP = 36;
const CX = PAD + L + GAP;
const CY = PAD + H + GAP;

const RECTS: Record<ElectronicMountFace, WiringFaceRect> = {
  rear_wall: { x: CX, y: PAD, w: W, h: H },
  left_wall: { x: PAD, y: CY + (L - H) / 2, w: L, h: H },
  bottom: { x: CX, y: CY, w: W, h: L },
  right_wall: { x: CX + W + GAP, y: CY + (L - H) / 2, w: L, h: H },
  front_wall: { x: CX, y: CY + L + GAP, w: W, h: H },
};

const getFaceDims = (face: ElectronicMountFace) => ({
  fw: RECTS[face].w,
  fh: RECTS[face].h,
});

describe('Arraste 2D nas paredes da Fiação do Módulo (histerese e snap de quina)', () => {
  const itemDims = () => ({ cw: 45, ch: 43 }); // Borne 1× M8

  it('1. Não pula para a parede de cima (bottom) ao encostar ou passar levemente da borda superior da Parede Dianteira', () => {
    const fwRect = RECTS.front_wall;
    // Passa 20 mm acima da borda superior (ainda dentro do vão de 36 mm)
    const rGap = resolveWiringDragPosition({
      currentFace: 'front_wall',
      rects: RECTS,
      pointerPt: { x: fwRect.x + fwRect.w - 15, y: fwRect.y - 20 },
      centerPt: { x: fwRect.x + fwRect.w - 15, y: fwRect.y - 20 },
      itemId: 'busbar_neg',
      getFaceDims,
      getItemDims: itemDims,
    });
    expect(rGap.targetFace).toBe('front_wall');
    expect(rGap.nextU).toBe(fwRect.w - 22.5);
    expect(rGap.nextV).toBe(21.5);

    // Invade a parede de cima (bottom) por apenas 20 mm (< 42 mm de margem interna)
    const bottomRect = RECTS.bottom;
    const rShallow = resolveWiringDragPosition({
      currentFace: 'front_wall',
      rects: RECTS,
      pointerPt: { x: bottomRect.x + bottomRect.w - 20, y: bottomRect.y + bottomRect.h - 20 },
      centerPt: { x: bottomRect.x + bottomRect.w - 20, y: bottomRect.y + bottomRect.h - 20 },
      itemId: 'busbar_neg',
      getFaceDims,
      getItemDims: itemDims,
    });
    expect(rShallow.targetFace).toBe('front_wall');
    expect(rShallow.nextU).toBe(fwRect.w - 22.5);
    expect(rShallow.nextV).toBe(21.5);
  });

  it('2. Faz snap magnético exatamente nas 4 quinas quando o centro está a até 4 mm dos limites', () => {
    const fwRect = RECTS.front_wall;
    const cases = [
      { rawU: 25, rawV: 24, expU: 22.5, expV: 21.5 }, // sup. esq.
      { rawU: fwRect.w - 25, rawV: 24, expU: fwRect.w - 22.5, expV: 21.5 }, // sup. dir.
      { rawU: 25, rawV: fwRect.h - 24, expU: 22.5, expV: fwRect.h - 21.5 }, // inf. esq.
      { rawU: fwRect.w - 25, rawV: fwRect.h - 24, expU: fwRect.w - 22.5, expV: fwRect.h - 21.5 }, // inf. dir.
    ];

    for (const c of cases) {
      const res = resolveWiringDragPosition({
        currentFace: 'front_wall',
        rects: RECTS,
        pointerPt: { x: fwRect.x + c.rawU, y: fwRect.y + c.rawV },
        centerPt: { x: fwRect.x + c.rawU, y: fwRect.y + c.rawV },
        itemId: 'busbar_neg',
        getFaceDims,
        getItemDims: itemDims,
      });
      expect(res.targetFace).toBe('front_wall');
      expect(res.nextU).toBe(c.expU);
      expect(res.nextV).toBe(c.expV);
    }
  });

  it('3. Transfere normalmente para a parede de cima ao arrastar com folga (> 42 mm) para dentro dela', () => {
    const bottomRect = RECTS.bottom;
    const res = resolveWiringDragPosition({
      currentFace: 'front_wall',
      rects: RECTS,
      pointerPt: { x: bottomRect.x + bottomRect.w / 2, y: bottomRect.y + bottomRect.h - 80 },
      centerPt: { x: bottomRect.x + bottomRect.w / 2, y: bottomRect.y + bottomRect.h - 80 },
      itemId: 'busbar_neg',
      getFaceDims,
      getItemDims: itemDims,
    });
    expect(res.targetFace).toBe('bottom');
  });

  it('4. Mantém bateria e geladeira travadas na base (bottom)', () => {
    const fwRect = RECTS.front_wall;
    for (const id of ['battery', 'fridge'] as const) {
      const res = resolveWiringDragPosition({
        currentFace: 'bottom',
        rects: RECTS,
        pointerPt: { x: fwRect.x + fwRect.w / 2, y: fwRect.y + fwRect.h / 2 },
        centerPt: { x: fwRect.x + fwRect.w / 2, y: fwRect.y + fwRect.h / 2 },
        itemId: id,
        getFaceDims,
        getItemDims: () => ({ cw: 272, ch: 398 }),
      });
      expect(res.targetFace).toBe('bottom');
    }
  });
});
