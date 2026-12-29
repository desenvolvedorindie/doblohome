import { isSolidWoodMaterial } from '../../utils/woodUtils';
import { MaterialGroup, SheetStandard, WoodCutGroupInput } from './types';

const SHEET_DIMENSION_PRESETS: Partial<Record<SheetStandard, { widthMm: number; heightMm: number }>> = {
  plywood_2440: { widthMm: 2440, heightMm: 1220 },
  plywood_2200_1600: { widthMm: 2200, heightMm: 1600 },
  plywood_2200_1100: { widthMm: 2200, heightMm: 1100 },
  plywood_2500_1250: { widthMm: 2500, heightMm: 1250 },
  plywood_1600_1100: { widthMm: 1600, heightMm: 1100 },
  plywood_1220_1220: { widthMm: 1220, heightMm: 1220 },
  mdf_2750: { widthMm: 2750, heightMm: 1830 },
  foam_1900: { widthMm: 1900, heightMm: 1400 },
  foam_2000: { widthMm: 2000, heightMm: 1400 },
  fabric_roll: { widthMm: 5000, heightMm: 2200 },
};

export function resolveSheetDimensions(
  sheetStandard: SheetStandard,
  customSheetW: number,
  customSheetH: number
): { sheetWidthMm: number; sheetHeightMm: number } {
  const preset = SHEET_DIMENSION_PRESETS[sheetStandard];
  if (preset) {
    return { sheetWidthMm: preset.widthMm, sheetHeightMm: preset.heightMm };
  }

  const sheetWidthMm =
    sheetStandard === 'barrote_6000'
      ? 6000
      : sheetStandard === 'barrote_3000'
        ? 3000
        : sheetStandard === 'barrote_2500'
          ? 2500
          : sheetStandard === 'barrote_2000'
            ? 2000
            : customSheetW;

  return { sheetWidthMm, sheetHeightMm: customSheetH };
}

export function buildMaterialGroups(woodCutGroups: WoodCutGroupInput[]): MaterialGroup[] {
  const map = new Map<string, MaterialGroup>();

  woodCutGroups.forEach((g) => {
    const woodMat =
      g.woodMaterial ||
      (g.material.includes('MDF')
        ? 'MDF Branco Ultra'
        : g.material.includes('Maciça')
          ? 'Madeira Nobre Maciça'
          : 'Compensado Naval');
    const thick = g.thicknessMm || 15;
    const isMetalBar = g.partType === 'metal_bar';
    const isSolidWood = isSolidWoodMaterial(woodMat) || isMetalBar;
    const sectionWidthMm = isSolidWood ? Math.round(Math.min(g.lengthMm, g.widthMm)) : undefined;
    const cutLengthMm = isSolidWood ? Math.round(Math.max(g.lengthMm, g.widthMm)) : 0;
    const key = isSolidWood ? `${woodMat}__${sectionWidthMm}x${thick}` : `${woodMat}__${thick}`;
    const isUpholstery = Boolean(g.isUpholstery || g.woodMaterial?.includes('Espuma'));

    if (!map.has(key)) {
      map.set(key, {
        key,
        woodMaterial: woodMat,
        thicknessMm: thick,
        pieces: [],
        totalPieces: 0,
        isUpholstery,
        isSolidWood,
        isMetalBar,
        barWidthMm: sectionWidthMm,
        totalLinearM: 0
      });
    }

    const group = map.get(key)!;
    for (let i = 0; i < g.qty; i++) {
      group.pieces.push({
        id: `${g.key}_${i}`,
        pieceId: g.key,
        label: g.label,
        moduleName: g.moduleName,
        lengthMm: g.lengthMm,
        widthMm: g.widthMm,
        thicknessMm: thick,
        material: g.material,
        woodMaterial: woodMat,
        isPerforated: g.isPerforated,
        holeDiameterMm: g.holeDiameterMm,
        spacingMm: g.spacingMm,
        exclusionZones: g.exclusionZones,
        partType: g.partType,
        isUpholstery: g.isUpholstery,
        hasCabinetCutout: g.hasCabinetCutout,
        cutOutlineNorm: g.cutOutlineNorm,
        canRotate: !isSolidWood
      });
      group.totalPieces += 1;
      if (isSolidWood) {
        group.totalLinearM = +((group.totalLinearM || 0) + cutLengthMm / 1000).toFixed(3);
      }
    }
  });

  return Array.from(map.values()).sort((a, b) => {
    const nameA = a.isSolidWood && !a.isMetalBar ? `Barrote ${a.woodMaterial}` : a.woodMaterial;
    const nameB = b.isSolidWood && !b.isMetalBar ? `Barrote ${b.woodMaterial}` : b.woodMaterial;
    const cmp = nameA.localeCompare(nameB, 'pt-BR', { numeric: true, sensitivity: 'base' });
    if (cmp !== 0) return cmp;
    return a.thicknessMm - b.thicknessMm;
  });
}
