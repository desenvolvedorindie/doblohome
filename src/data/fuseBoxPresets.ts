export type FuseBoxPresetId = 'fuse_box_6way' | 'fuse_box_12way';

export interface FuseBoxPreset {
  id: FuseBoxPresetId;
  name: string;
  shortName: string;
  wayCount: 6 | 12;
  hasNegativeBus: boolean;
  maxBlockAmps: number;
  maxCircuitAmps: number;
  maxVoltage: number;
  dimensionsMm: {
    width: number;
    height: number;
    depth: number;
  };
  mountingHolesMm: {
    dx: number;
    dy: number;
    count: 2 | 4;
    pattern: 'diagonal_tl_br' | 'four_corners';
  };
  mainStudSize?: string;
  terminalScrewSize: string;
  torqueNm: number;
  weightKg: number;
  description: string;
  features: string[];
}

export const FUSE_BOX_PRESETS: readonly FuseBoxPreset[] = [
  {
    id: 'fuse_box_6way',
    name: 'Caixa de Fusíveis 6 Vias (6WAY)',
    shortName: 'Caixa Fusíveis 6V',
    wayCount: 6,
    hasNegativeBus: false,
    maxBlockAmps: 100,
    maxCircuitAmps: 30,
    maxVoltage: 32,
    dimensionsMm: { width: 54, height: 131, depth: 38.5 },
    mountingHolesMm: {
      dx: 35,
      dy: 107,
      count: 2,
      pattern: 'diagonal_tl_br',
    },
    terminalScrewSize: '#8-32',
    torqueNm: 2.03,
    weightKg: 0.16,
    description:
      'Bloco compacto de 6 vias para fusíveis lâmina ATO/ATC (até 30A/via e 40A por grupo jumpeado), tampa translúcida com trava amarela de pressão e 2 furos diagonais M4 (35 × 107 mm).',
    features: [
      '6 circuitos ATO/ATC (30A máx/via · 40A grupo)',
      'Dimensões reais: 54 × 131 × 38,5 mm · 0,16 kg',
      '2 furos diagonais M4 (#8) — espaçamento 35 × 107 mm',
      '12 parafusos terminais #8-32 c/ arruela estrela (2,03 Nm)',
      'Tampa em policarbonato translúcido c/ trava amarela',
    ],
  },
  {
    id: 'fuse_box_12way',
    name: 'Caixa de Fusíveis 12 Vias c/ Barra Negativa (12WAY)',
    shortName: 'Caixa Fusíveis 12V',
    wayCount: 12,
    hasNegativeBus: true,
    maxBlockAmps: 100,
    maxCircuitAmps: 30,
    maxVoltage: 32,
    dimensionsMm: { width: 84, height: 163, depth: 38.5 },
    mountingHolesMm: {
      dx: 63.5,
      dy: 139,
      count: 4,
      pattern: 'four_corners',
    },
    mainStudSize: '#10-32 (M5)',
    terminalScrewSize: '#8-32',
    torqueNm: 2.03,
    weightKg: 0.31,
    description:
      'Subpainel DC de 12 vias ATO/ATC com barramento negativo comum integrado (12 parafusos #8-32), prisioneiros principais #10-32 (+/−), 100A por bloco e tampa translúcida com trava amarela.',
    features: [
      '12 circuitos ATO/ATC (100A bloco · 30A máx/via)',
      'Dimensões reais: 84 × 163 × 38,5 mm · 0,31 kg',
      '4 furos M4 (#8) nos cantos — espaçamento 63,5 × 139 mm',
      'Prisioneiros principais #10-32 (+ inferior / − superior)',
      'Barramento negativo comum c/ 12 parafusos #8-32',
      'Tampa em policarbonato translúcido c/ trava amarela',
    ],
  },
] as const;

export function normalizeFuseWayCount(wayCount?: number): 6 | 12 {
  return wayCount !== undefined && wayCount <= 6 ? 6 : 12;
}

export function getFuseBoxPreset(presetIdOrWays?: string | number): FuseBoxPreset {
  if (typeof presetIdOrWays === 'string') {
    const low = presetIdOrWays.toLowerCase();
    if (low === 'fuse_box_6way' || low === 'fuse_box_6') {
      return FUSE_BOX_PRESETS[0];
    }
    if (low === 'fuse_box_12way' || low === 'fuse_box_12') {
      return FUSE_BOX_PRESETS[1];
    }
    const parsed = parseInt(low, 10);
    if (!Number.isNaN(parsed)) {
      return parsed <= 6 ? FUSE_BOX_PRESETS[0] : FUSE_BOX_PRESETS[1];
    }
    return FUSE_BOX_PRESETS[1];
  }
  if (typeof presetIdOrWays === 'number' && presetIdOrWays <= 6) {
    return FUSE_BOX_PRESETS[0];
  }
  return FUSE_BOX_PRESETS[1];
}
