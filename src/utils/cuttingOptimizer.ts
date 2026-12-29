/**
 * cuttingOptimizer.ts
 *
 * Algoritmo profissional de Plano de Corte & Otimização 2D (Estilo Corte Cloud / Seccionadora CNC)
 * com suporte a furações passantes de tampos (usinagens CNC), refilo de borda,
 * espessura de corte de serra (kerf), rotação 90° e manipulação manual interativa.
 */

import {
  CutPieceInput,
  PlacedPiece,
  SheetPlan,
  CuttingOptimizerOptions,
  CuttingResult
} from './cuttingOptimizerTypes';
import { computePerforationHoles } from './cuttingValidation';

export * from './cuttingOptimizerTypes';
export * from './cuttingValidation';

interface FreeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Algoritmo 2D Guillotine Bin Packing com Best-Fit e rotação 90°
 */
interface FreeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type SplitRule = 'max_area' | 'horizontal' | 'vertical';
type SortRule = 'area_desc' | 'max_side_desc' | 'height_desc' | 'width_desc';

function splitGuillotineFreeRect(
  freeRects: FreeRect[],
  rect: FreeRect,
  px: number,
  py: number,
  pieceW: number,
  pieceH: number,
  kerfMm: number,
  splitRule: SplitRule
) {
  const remW = rect.w - pieceW - kerfMm;
  const remH = rect.h - pieceH - kerfMm;

  let useHorizontal = false;
  if (splitRule === 'horizontal') {
    useHorizontal = true;
  } else if (splitRule === 'max_area') {
    const vertMax = Math.max(Math.max(0, remW) * rect.h, pieceW * Math.max(0, remH));
    const horizMax = Math.max(Math.max(0, remW) * pieceH, rect.w * Math.max(0, remH));
    useHorizontal = horizMax > vertMax;
  }

  if (useHorizontal) {
    if (remW > 15 && pieceH > 15) {
      freeRects.push({ x: px + pieceW + kerfMm, y: py, w: remW, h: pieceH });
    }
    if (remH > 15 && rect.w > 15) {
      freeRects.push({ x: px, y: py + pieceH + kerfMm, w: rect.w, h: remH });
    }
  } else {
    if (remW > 15 && rect.h > 15) {
      freeRects.push({ x: px + pieceW + kerfMm, y: py, w: remW, h: rect.h });
    }
    if (remH > 15 && pieceW > 15) {
      freeRects.push({ x: px, y: py + pieceH + kerfMm, w: pieceW, h: remH });
    }
  }
}

function hasPieceMachining(p: CutPieceInput): boolean {
  return Boolean(
    p.isPerforated ||
    p.hasCabinetCutout ||
    (p.cutOutlineNorm && p.cutOutlineNorm.length > 0) ||
    p.partType === 'floor'
  );
}

function sortItemsForPacking(items: CutPieceInput[], rule: SortRule): CutPieceInput[] {
  return [...items].sort((a, b) => {
    const machDiff = (hasPieceMachining(b) ? 1 : 0) - (hasPieceMachining(a) ? 1 : 0);
    if (machDiff !== 0) return machDiff;

    if (rule === 'max_side_desc') {
      const diff = Math.max(b.lengthMm, b.widthMm) - Math.max(a.lengthMm, a.widthMm);
      if (diff !== 0) return diff;
    } else if (rule === 'height_desc') {
      const diff = Math.min(b.lengthMm, b.widthMm) - Math.min(a.lengthMm, a.widthMm);
      if (diff !== 0) return diff;
    } else if (rule === 'width_desc') {
      const diff = b.lengthMm - a.lengthMm;
      if (diff !== 0) return diff;
    }
    const areaA = a.lengthMm * a.widthMm;
    const areaB = b.lengthMm * b.widthMm;
    if (Math.abs(areaB - areaA) > 100) return areaB - areaA;
    return Math.max(b.lengthMm, b.widthMm) - Math.max(a.lengthMm, a.widthMm);
  });
}

export function optimizeCuttingPlan(
  pieces: CutPieceInput[],
  materialKey: string,
  woodMaterial: string,
  thicknessMm: number,
  options?: CuttingOptimizerOptions
): CuttingResult {
  const sheetWidthMm = options?.sheetWidthMm ?? 2440;
  const sheetHeightMm = options?.sheetHeightMm ?? 1220;
  const kerfMm = options?.kerfMm ?? 3;
  const marginMm = options?.marginMm ?? 10;
  const allowRotation = options?.allowRotation ?? true;

  // 1. Descompacta peças e ordena por maior área e maior dimensão (Best-Fit Decreasing)
  const itemsToPack: CutPieceInput[] = [...pieces].sort((a, b) => {
    const areaA = a.lengthMm * a.widthMm;
    const areaB = b.lengthMm * b.widthMm;
    if (Math.abs(areaB - areaA) > 100) return areaB - areaA;
    return Math.max(b.lengthMm, b.widthMm) - Math.max(a.lengthMm, a.widthMm);
  });

  const sheets: SheetPlan[] = [];
  const unplaced: CutPieceInput[] = [];

  function createNewSheet(index: number): SheetPlan {
    return {
      sheetIndex: index,
      sheetWidthMm,
      sheetHeightMm,
      material: materialKey,
      woodMaterial,
      thicknessMm,
      marginMm,
      kerfMm,
      placedPieces: [],
      usedAreaM2: 0,
      totalAreaM2: (sheetWidthMm * sheetHeightMm) / 1_000_000,
      efficiencyPct: 0,
      wastePct: 100
    };
  }

  interface SheetState {
    plan: SheetPlan;
    freeRects: FreeRect[];
  }

  const sheetStates: SheetState[] = [];

  function addSheet(): SheetState {
    const plan = createNewSheet(sheetStates.length + 1);
    const freeRects: FreeRect[] = [
      {
        x: marginMm,
        y: marginMm,
        w: sheetWidthMm - 2 * marginMm,
        h: sheetHeightMm - 2 * marginMm
      }
    ];
    const state: SheetState = { plan, freeRects };
    sheetStates.push(state);
    return state;
  }

  if (itemsToPack.length > 0) {
    addSheet();
  }

  // Caso especial: encaixe alternado (180°) para gomos triangulares do toldo 270° em ROLO ÚNICO CONTÍNUO
  const isAllAwningSectors =
    itemsToPack.length > 1 &&
    itemsToPack.every((it) => it.partType === 'awning_fabric' && it.label.includes('Gomo Radial'));

  if (isAllAwningSectors && sheetStates.length > 0) {
    const first = itemsToPack[0];
    const L = first.lengthMm;
    const W = first.widthMm;
    const tipW = Math.round(W * 0.10);
    const gap = Math.max(kerfMm, 8);
    const pitch = Math.ceil((W + tipW) / 2) + gap;

    // Sempre usa 1 única folha contínua de tecido (rolo), expandindo o comprimento conforme necessário
    const state = sheetStates[0];
    const useVertical = L <= (state.plan.sheetHeightMm - 2 * marginMm) || L <= 2200;
    const pieceW = useVertical ? W : L;
    const pieceH = useVertical ? L : W;

    if (useVertical) {
      const minRollH = Math.max(state.plan.sheetHeightMm, L + 2 * marginMm);
      const neededRollW = Math.max(
        state.plan.sheetWidthMm,
        marginMm * 2 + (itemsToPack.length - 1) * pitch + pieceW
      );
      state.plan.sheetWidthMm = neededRollW;
      state.plan.sheetHeightMm = minRollH;
      state.plan.totalAreaM2 = (neededRollW * minRollH) / 1_000_000;
    } else {
      const minRollW = Math.max(state.plan.sheetWidthMm, L + 2 * marginMm);
      const neededRollH = Math.max(
        state.plan.sheetHeightMm,
        marginMm * 2 + (itemsToPack.length - 1) * pitch + pieceH
      );
      state.plan.sheetWidthMm = minRollW;
      state.plan.sheetHeightMm = neededRollH;
      state.plan.totalAreaM2 = (minRollW * neededRollH) / 1_000_000;
    }

    itemsToPack.forEach((item, idxInSheet) => {
      const px = useVertical ? marginMm + idxInSheet * pitch : marginMm;
      const py = useVertical ? marginMm : marginMm + idxInSheet * pitch;

      state.plan.placedPieces.push({
        id: `${item.id}_${state.plan.sheetIndex}`,
        pieceId: item.pieceId || item.id,
        label: item.label,
        moduleName: item.moduleName,
        x: px,
        y: py,
        w: pieceW,
        h: pieceH,
        originalLength: item.lengthMm,
        originalWidth: item.widthMm,
        thicknessMm: item.thicknessMm,
        rotated: useVertical,
        flipped180: idxInSheet % 2 === 1,
        material: item.material,
        woodMaterial: item.woodMaterial,
        partType: item.partType,
        isUpholstery: item.isUpholstery
      });
    });

    itemsToPack.length = 0;
  }

  // Caso especial: peça única de tecido maior que a folha padrão — expande a folha única para comportar sem subdividir
  if (itemsToPack.length === 1 && itemsToPack[0].partType === 'awning_fabric' && sheetStates.length > 0) {
    const item = itemsToPack[0];
    const state = sheetStates[0];
    const w = Math.max(item.lengthMm, item.widthMm);
    const h = Math.min(item.lengthMm, item.widthMm);
    const neededW = Math.max(state.plan.sheetWidthMm, w + 2 * marginMm);
    const neededH = Math.max(state.plan.sheetHeightMm, h + 2 * marginMm);
    state.plan.sheetWidthMm = neededW;
    state.plan.sheetHeightMm = neededH;
    state.plan.totalAreaM2 = (neededW * neededH) / 1_000_000;
    state.freeRects[0].w = neededW - 2 * marginMm;
    state.freeRects[0].h = neededH - 2 * marginMm;
  }

  for (const item of itemsToPack) {
    // Caso especial já resolvido acima para tecido/lona; se ainda houver itens, usa otimização multi-estratégia
    void item;
    break;
  }

  if (itemsToPack.length > 0) {
    interface SheetPackState {
      plan: SheetPlan;
      freeRects: FreeRect[];
    }

    const runStrategy = (sortRule: SortRule, splitRule: SplitRule) => {
      const ordered = sortItemsForPacking(itemsToPack, sortRule);
      const strategySheets: SheetPackState[] = sheetStates.map((s) => ({
        plan: { ...s.plan, placedPieces: [...s.plan.placedPieces] },
        freeRects: s.freeRects.map((r) => ({ ...r }))
      }));
      const strategyUnplaced: CutPieceInput[] = [];

      const createStrategySheet = (): SheetPackState => {
        const s: SheetPackState = {
          plan: createNewSheet(strategySheets.length + 1),
          freeRects: [
            {
              x: marginMm,
              y: marginMm,
              w: sheetWidthMm - 2 * marginMm,
              h: sheetHeightMm - 2 * marginMm
            }
          ]
        };
        strategySheets.push(s);
        return s;
      };

      for (const item of ordered) {
        let placed = false;
        const isDedicatedFloorSheet = item.partType === 'floor';

        const dim1 = { w: item.lengthMm, h: item.widthMm, rot: false };
        const dim2 = { w: item.widthMm, h: item.lengthMm, rot: true };
        const orientations = allowRotation && item.canRotate !== false ? [dim1, dim2] : [dim1];

        for (const state of strategySheets) {
          if (state.plan.placedPieces.some((p) => p.partType === 'floor')) continue;
          if (isDedicatedFloorSheet && state.plan.placedPieces.length > 0) continue;

          let bestRectIdx = -1;
          let bestOrientation: { w: number; h: number; rot: boolean } | null = null;
          let minLeftoverArea = Infinity;

          for (let rIdx = 0; rIdx < state.freeRects.length; rIdx++) {
            const rect = state.freeRects[rIdx];
            for (const orient of orientations) {
              if (orient.w <= rect.w && orient.h <= rect.h) {
                const leftover = rect.w * rect.h - orient.w * orient.h;
                if (leftover < minLeftoverArea) {
                  minLeftoverArea = leftover;
                  bestRectIdx = rIdx;
                  bestOrientation = orient;
                }
              }
            }
          }

          if (bestRectIdx >= 0 && bestOrientation) {
            const targetRect = state.freeRects[bestRectIdx];
            state.freeRects.splice(bestRectIdx, 1);

            const pieceW = bestOrientation.w;
            const pieceH = bestOrientation.h;
            const px = targetRect.x;
            const py = targetRect.y;

            const holes = item.isPerforated
              ? computePerforationHoles(pieceW, pieceH, {
                  holeDiameterMm: item.holeDiameterMm,
                  spacingMm: item.spacingMm,
                  exclusionZones: item.exclusionZones
                })
              : undefined;

            state.plan.placedPieces.push({
              id: `p-${item.id}-${Math.random().toString(36).substring(2, 7)}`,
              pieceId: item.id,
              label: item.label,
              moduleName: item.moduleName,
              x: px,
              y: py,
              w: pieceW,
              h: pieceH,
              originalLength: item.lengthMm,
              originalWidth: item.widthMm,
              thicknessMm: item.thicknessMm,
              rotated: bestOrientation.rot,
              material: item.material,
              woodMaterial: item.woodMaterial || woodMaterial,
              isPerforated: item.isPerforated,
              holeDiameterMm: item.holeDiameterMm,
              spacingMm: item.spacingMm,
              exclusionZones: item.exclusionZones,
              holes,
              partType: item.partType,
              isUpholstery: item.isUpholstery,
              hasCabinetCutout: item.hasCabinetCutout,
              cutOutlineNorm: item.cutOutlineNorm
            });

            if (isDedicatedFloorSheet) {
              state.freeRects.length = 0;
            } else {
              splitGuillotineFreeRect(
                state.freeRects,
                targetRect,
                px,
                py,
                pieceW,
                pieceH,
                kerfMm,
                splitRule
              );
            }
            placed = true;
            break;
          }
        }

        if (!placed) {
          const maxW = sheetWidthMm - 2 * marginMm;
          const maxH = sheetHeightMm - 2 * marginMm;
          let pickedOrient: { w: number; h: number; rot: boolean } | null = null;
          for (const orient of orientations) {
            if (orient.w <= maxW && orient.h <= maxH) {
              pickedOrient = orient;
              break;
            }
          }

          if (pickedOrient) {
            const newState = createStrategySheet();
            const rect = newState.freeRects[0];
            newState.freeRects.shift();
            const pieceW = pickedOrient.w;
            const pieceH = pickedOrient.h;
            const px = rect.x;
            const py = rect.y;

            const holes = item.isPerforated
              ? computePerforationHoles(pieceW, pieceH, {
                  holeDiameterMm: item.holeDiameterMm,
                  spacingMm: item.spacingMm,
                  exclusionZones: item.exclusionZones
                })
              : undefined;

            newState.plan.placedPieces.push({
              id: `p-${item.id}-${Math.random().toString(36).substring(2, 7)}`,
              pieceId: item.id,
              label: item.label,
              moduleName: item.moduleName,
              x: px,
              y: py,
              w: pieceW,
              h: pieceH,
              originalLength: item.lengthMm,
              originalWidth: item.widthMm,
              thicknessMm: item.thicknessMm,
              rotated: pickedOrient.rot,
              material: item.material,
              woodMaterial: item.woodMaterial || woodMaterial,
              isPerforated: item.isPerforated,
              holeDiameterMm: item.holeDiameterMm,
              spacingMm: item.spacingMm,
              exclusionZones: item.exclusionZones,
              holes,
              partType: item.partType,
              isUpholstery: item.isUpholstery,
              hasCabinetCutout: item.hasCabinetCutout,
              cutOutlineNorm: item.cutOutlineNorm
            });

            if (isDedicatedFloorSheet) {
              newState.freeRects.length = 0;
            } else {
              splitGuillotineFreeRect(
                newState.freeRects,
                rect,
                px,
                py,
                pieceW,
                pieceH,
                kerfMm,
                splitRule
              );
            }
          } else {
            strategyUnplaced.push(item);
          }
        }
      }

      const lastSheet = strategySheets[strategySheets.length - 1];
      const lastSheetUsedArea = lastSheet
        ? lastSheet.plan.placedPieces.reduce((acc, p) => acc + p.w * p.h, 0)
        : 0;
      const machinedSheetScore = strategySheets.reduce(
        (acc, s, sIdx) =>
          acc +
          (s.plan.placedPieces.some(
            (p) =>
              p.isPerforated ||
              p.hasCabinetCutout ||
              (p.cutOutlineNorm && p.cutOutlineNorm.length > 0) ||
              p.partType === 'floor'
          )
            ? sIdx + 1
            : 0),
        0
      );

      return {
        sheets: strategySheets,
        unplaced: strategyUnplaced,
        lastSheetUsedArea,
        machinedSheetScore
      };
    };

    const candidates: Array<[SortRule, SplitRule]> = [
      ['area_desc', 'max_area'],
      ['area_desc', 'horizontal'],
      ['area_desc', 'vertical'],
      ['max_side_desc', 'max_area'],
      ['height_desc', 'horizontal'],
      ['width_desc', 'vertical']
    ];

    let best = runStrategy(candidates[0][0], candidates[0][1]);
    for (let i = 1; i < candidates.length; i++) {
      const candidate = runStrategy(candidates[i][0], candidates[i][1]);
      if (
        candidate.unplaced.length < best.unplaced.length ||
        (candidate.unplaced.length === best.unplaced.length &&
          (candidate.sheets.length < best.sheets.length ||
            (candidate.sheets.length === best.sheets.length &&
              (candidate.machinedSheetScore < best.machinedSheetScore ||
                (candidate.machinedSheetScore === best.machinedSheetScore &&
                  candidate.lastSheetUsedArea < best.lastSheetUsedArea)))))
      ) {
        best = candidate;
      }
    }

    sheetStates.length = 0;
    sheetStates.push(...best.sheets);
    unplaced.push(...best.unplaced);
  }

  // Calcula estatísticas finais de cada folha
  let totalAreaUsed = 0;
  let totalPiecesCount = 0;

  for (const state of sheetStates) {
    const plan = state.plan;
    let sheetUsedM2 = 0;
    for (const p of plan.placedPieces) {
      if (p.partType === 'awning_fabric' && p.label.includes('Gomo Radial')) {
        const wAvg = (p.originalWidth + p.originalWidth * 0.10) / 2;
        sheetUsedM2 += (wAvg * p.originalLength) / 1_000_000;
      } else {
        sheetUsedM2 += (p.w * p.h) / 1_000_000;
      }
    }
    plan.usedAreaM2 = Number(sheetUsedM2.toFixed(3));
    plan.efficiencyPct = Number(((sheetUsedM2 / plan.totalAreaM2) * 100).toFixed(1));
    plan.wastePct = Number((100 - plan.efficiencyPct).toFixed(1));

    totalAreaUsed += sheetUsedM2;
    totalPiecesCount += plan.placedPieces.length;
    sheets.push(plan);
  }

  const totalSheetsArea = sheets.reduce((acc, s) => acc + s.totalAreaM2, 0);
  const overallEfficiency = totalSheetsArea > 0 ? Number(((totalAreaUsed / totalSheetsArea) * 100).toFixed(1)) : 0;

  return {
    materialGroupKey: materialKey,
    materialName: `${woodMaterial} ${thicknessMm}mm`,
    woodMaterial,
    thicknessMm,
    sheets,
    unplacedPieces: unplaced,
    totalSheets: sheets.length,
    totalPiecesCount,
    totalAreaUsedM2: Number(totalAreaUsed.toFixed(3)),
    overallEfficiencyPct: overallEfficiency
  };
}
