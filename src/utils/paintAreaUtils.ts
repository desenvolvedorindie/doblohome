import type { WoodCutGroupInput } from '../components/cutting/types';
import { isSolidWoodMaterial } from './woodUtils';

export interface DobloExposedPaintAreaSummary {
  totalM2: number;
  sheetM2: number;
  lumberM2: number;
  byGroup: Record<string, number>;
}

/**
 * Calcula a área externa exposta (m²) de cada peça de marcenaria para pintura/seladora/verniz.
 * Desconta faces que ficam coladas/encostadas na carroceria (assoalho, forro de teto, parede).
 */
export function computeWoodGroupExposedPaintAreaM2(g: WoodCutGroupInput): number {
  const mat = (g.woodMaterial || g.material || '').toLowerCase();
  if (
    mat.includes('espuma') ||
    mat.includes('tecido') ||
    g.isUpholstery ||
    g.partType === 'awning_fabric' ||
    g.partType === 'metal_bar'
  ) {
    return 0;
  }

  const l = (g.lengthMm || 0) / 1000;
  const w = (g.widthMm || 0) / 1000;
  const t = (g.thicknessMm || 15) / 1000;
  const qty = Math.max(1, g.qty || 1);
  const label = (g.label || '').toLowerCase();
  const key = (g.key || '').toLowerCase();

  let facePairs = 2;
  let longEdges = 2;
  let endEdges = 2;

  if (
    key.includes('floor') ||
    key.includes('ceiling') ||
    label.includes('contrapiso') ||
    label.includes('assoalho') ||
    label.includes('forro') ||
    label.includes('parede')
  ) {
    // Face colada/encostada na lataria não recebe verniz
    facePairs = 1;
  } else if (isSolidWoodMaterial(g.woodMaterial || g.material)) {
    // Sarrafos e barrotes: topos apoiados/encaixados
    endEdges = 0;
  }

  return (facePairs * l * w + longEdges * l * t + endEdges * w * t) * qty;
}

export function computeDobloExposedPaintAreaM2(
  woodCutGroups: WoodCutGroupInput[]
): DobloExposedPaintAreaSummary {
  let sheetM2 = 0;
  let lumberM2 = 0;
  const byGroup: Record<string, number> = {};

  for (const g of woodCutGroups) {
    const area = computeWoodGroupExposedPaintAreaM2(g);
    if (area <= 0) continue;

    const woodMat =
      g.woodMaterial ||
      (g.material.includes('MDF')
        ? 'MDF Branco Ultra'
        : g.material.includes('Maciça')
          ? 'Madeira Nobre Maciça'
          : 'Compensado Naval');
    const thick = g.thicknessMm || 15;
    const isSolidWood = isSolidWoodMaterial(woodMat);
    const sectionWidthMm = isSolidWood ? Math.round(Math.min(g.lengthMm, g.widthMm)) : undefined;
    const groupKey = isSolidWood ? `${woodMat}__${sectionWidthMm}x${thick}` : `${woodMat}__${thick}`;

    if (isSolidWood) lumberM2 += area;
    else sheetM2 += area;

    byGroup[groupKey] = (byGroup[groupKey] ?? 0) + area;
  }

  for (const k of Object.keys(byGroup)) {
    byGroup[k] = Number(byGroup[k].toFixed(2));
  }

  return {
    totalM2: Number((sheetM2 + lumberM2).toFixed(2)),
    sheetM2: Number(sheetM2.toFixed(2)),
    lumberM2: Number(lumberM2.toFixed(2)),
    byGroup,
  };
}
