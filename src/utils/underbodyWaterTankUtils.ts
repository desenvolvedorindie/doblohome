import { UnderbodyWaterTankConfig, UnderbodyWaterTankMaterial } from '../types';

export const UNDERBODY_TANK_LIMITS = {
  widthMinMm: 450,
  widthMaxMm: 720,
  lengthMinMm: 400,
  lengthMaxMm: 600,
  heightMinMm: 140,
  heightMaxMm: 220,
  offsetZMinMm: -80,
  offsetZMaxMm: 80,
  /** Centro Z padrão do vão do step na Doblò Adventure (entre eixo traseiro ~ -1.35m e para-choque ~ -2.05m) */
  baseCenterZM: -1.68,
  /** Topo do reservatório sob o assoalho traseiro (100mm abaixo do compensado em 0.465m, totalmente abaixo das caixas) */
  topYM: 0.365,
} as const;

export interface UnderbodyTankPreset {
  id: '45l' | '60l' | '75l';
  label: string;
  capacityLiters: number;
  widthMm: number;
  lengthMm: number;
  heightMm: number;
  description: string;
}

export const UNDERBODY_TANK_PRESETS: UnderbodyTankPreset[] = [
  {
    id: '45l',
    label: '45 L',
    capacityLiters: 45,
    widthMm: 550,
    lengthMm: 500,
    heightMm: 180,
    description: 'Compacta (folga extra)'
  },
  {
    id: '60l',
    label: '60 L',
    capacityLiters: 60,
    widthMm: 600,
    lengthMm: 550,
    heightMm: 200,
    description: 'Padrão Step Doblò'
  },
  {
    id: '75l',
    label: '75 L',
    capacityLiters: 75,
    widthMm: 700,
    lengthMm: 550,
    heightMm: 210,
    description: 'Máximo Vão'
  }
];

export interface UnderbodyWaterTankStats {
  widthMm: number;
  lengthMm: number;
  heightMm: number;
  offsetZMm: number;
  widthM: number;
  lengthM: number;
  heightM: number;
  centerXM: number;
  centerYM: number;
  centerZM: number;
  topYM: number;
  bottomYM: number;
  groundClearanceMm: number;
  grossLiters: number;
  usableLiters: number;
  dryWeightKg: number;
  fullWeightKg: number;
  material: UnderbodyWaterTankMaterial;
  materialLabel: string;
}

export function clampUnderbodyValue(val: number | undefined, min: number, max: number, fallback: number): number {
  const num = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function getUnderbodyMaterialLabel(material?: UnderbodyWaterTankMaterial): string {
  switch (material) {
    case 'stainless':
      return 'Aço Inox 304 (1,5mm)';
    case 'aluminum':
      return 'Alumínio Naval (2,0mm)';
    case 'polyethylene':
    default:
      return 'PEAD Rotomoldado (4mm)';
  }
}

export function calculateUnderbodyWaterTankStats(config?: Partial<UnderbodyWaterTankConfig> | null): UnderbodyWaterTankStats {
  const widthMm = clampUnderbodyValue(config?.widthMm, UNDERBODY_TANK_LIMITS.widthMinMm, UNDERBODY_TANK_LIMITS.widthMaxMm, 600);
  const lengthMm = clampUnderbodyValue(config?.lengthMm, UNDERBODY_TANK_LIMITS.lengthMinMm, UNDERBODY_TANK_LIMITS.lengthMaxMm, 550);
  const heightMm = clampUnderbodyValue(config?.heightMm, UNDERBODY_TANK_LIMITS.heightMinMm, UNDERBODY_TANK_LIMITS.heightMaxMm, 200);
  const offsetZMm = clampUnderbodyValue(config?.offsetZMm, UNDERBODY_TANK_LIMITS.offsetZMinMm, UNDERBODY_TANK_LIMITS.offsetZMaxMm, 0);
  const material: UnderbodyWaterTankMaterial = config?.material || 'polyethylene';

  const widthM = widthMm / 1000;
  const lengthM = lengthMm / 1000;
  const heightM = heightMm / 1000;

  const topYM = UNDERBODY_TANK_LIMITS.topYM;
  const bottomYM = +(topYM - heightM).toFixed(4);
  const centerYM = +(topYM - heightM / 2).toFixed(4);
  const centerZM = +(UNDERBODY_TANK_LIMITS.baseCenterZM + offsetZMm / 1000).toFixed(4);
  const groundClearanceMm = Math.round(bottomYM * 1000);

  const grossLiters = +((widthMm * lengthMm * heightMm) / 1_000_000).toFixed(1);
  // Fator 0.91 considera chanfros/parede do molde e folga superior de ar/respiro (~9%)
  const usableLiters = +(grossLiters * 0.91).toFixed(1);

  // Área superficial aproximada em m² para cálculo realista do peso seco do casco + cintas metálicas
  const surfaceAreaM2 = 2 * (widthM * lengthM + widthM * heightM + lengthM * heightM);
  const strapsWeightKg = 1.6; // 2x cintas de aço galvanizado/inox + parafusos M10
  let shellWeightKg: number;
  if (material === 'stainless') {
    shellWeightKg = surfaceAreaM2 * 0.0015 * 7900; // 1.5mm inox
  } else if (material === 'aluminum') {
    shellWeightKg = surfaceAreaM2 * 0.0020 * 2700; // 2.0mm alumínio
  } else {
    shellWeightKg = surfaceAreaM2 * 0.0045 * 950; // 4.5mm PEAD rotomoldado
  }

  const dryWeightKg = +(shellWeightKg + strapsWeightKg).toFixed(1);
  const fullWeightKg = +(dryWeightKg + usableLiters).toFixed(1);

  return {
    widthMm,
    lengthMm,
    heightMm,
    offsetZMm,
    widthM,
    lengthM,
    heightM,
    centerXM: 0,
    centerYM,
    centerZM,
    topYM,
    bottomYM,
    groundClearanceMm,
    grossLiters,
    usableLiters,
    dryWeightKg,
    fullWeightKg,
    material,
    materialLabel: getUnderbodyMaterialLabel(material)
  };
}
