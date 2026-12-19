export type BusbarPresetId =
  | 'busbar_hd_6m8'
  | 'busbar_hd_4m8'
  | 'busbar_combo_2m6_6m4'
  | 'busbar_single_m8';

export type BusbarStyle =
  | 'heavy_duty_studs'
  | 'hybrid_stud_screw'
  | 'single_post';

export interface BusbarPreset {
  id: BusbarPresetId;
  name: string;
  shortName: string;
  style: BusbarStyle;
  studCount: number;
  studSize: 'M6' | 'M8' | 'M10';
  screwCount: number;
  screwSize?: 'M4';
  defaultTermCount: number;
  maxAmps: number;
  maxVoltage: number;
  dimensionsMm: {
    width: number;
    height: number;
    depth: number;
  };
  mountingHoleSpacingMm: number;
  hasCover: boolean;
  weightKg: number;
  description: string;
  features: string[];
}

export const BUSBAR_PRESETS: readonly BusbarPreset[] = [
  {
    id: 'busbar_hd_6m8',
    name: 'Barramento Heavy Duty 6× M8 (250A)',
    shortName: '6× M8 · 250A',
    style: 'heavy_duty_studs',
    studCount: 6,
    studSize: 'M8',
    screwCount: 0,
    defaultTermCount: 6,
    maxAmps: 250,
    maxVoltage: 48,
    dimensionsMm: { width: 170, height: 32, depth: 43 },
    mountingHoleSpacingMm: 152,
    hasCover: true,
    weightKg: 0.34,
    description:
      'Barramento Heavy Duty de alta corrente (250A contínuos, 12–48V DC) com base em nylon arredondada, barra de cobre estanhado, 6 prisioneiros M8 inox c/ porca flangeada e tampa em policarbonato com porcas de borracha isolantes.',
    features: [
      '250A contínuos · 12–48V DC',
      '6× prisioneiros M8 em aço inox c/ porca flangeada',
      'Dimensões reais: 170 × 32 × 43 mm · 0,34 kg',
      'Furação de fixação: 2 furos (152 mm entre centros)',
      'Tampa em policarbonato translúcido + 2 porcas de borracha',
    ],
  },
  {
    id: 'busbar_hd_4m8',
    name: 'Barramento Heavy Duty 4× M8 (250A)',
    shortName: '4× M8 · 250A',
    style: 'heavy_duty_studs',
    studCount: 4,
    studSize: 'M8',
    screwCount: 0,
    defaultTermCount: 4,
    maxAmps: 250,
    maxVoltage: 48,
    dimensionsMm: { width: 138, height: 32, depth: 43 },
    mountingHoleSpacingMm: 120,
    hasCover: true,
    weightKg: 0.26,
    description:
      'Versão compacta do barramento Heavy Duty 250A (12–48V DC) com base em nylon arredondada, barra de cobre estanhado, 4 prisioneiros M8 inox e tampa em policarbonato com porcas de borracha.',
    features: [
      '250A contínuos · 12–48V DC',
      '4× prisioneiros M8 em aço inox c/ porca flangeada',
      'Dimensões reais: 138 × 32 × 43 mm · 0,26 kg',
      'Furação de fixação: 2 furos (120 mm entre centros)',
      'Tampa em policarbonato translúcido + 2 porcas de borracha',
    ],
  },
  {
    id: 'busbar_combo_2m6_6m4',
    name: 'Barramento Híbrido 2× M6 + 6× M4 (150A)',
    shortName: '2×M6+6×M4 · 150A',
    style: 'hybrid_stud_screw',
    studCount: 2,
    studSize: 'M6',
    screwCount: 6,
    screwSize: 'M4',
    defaultTermCount: 8,
    maxAmps: 150,
    maxVoltage: 48,
    dimensionsMm: { width: 148, height: 28, depth: 38 },
    mountingHoleSpacingMm: 130,
    hasCover: true,
    weightKg: 0.18,
    description:
      'Barramento híbrido (150A, 12–48V DC) com base em nylon retangular chanfrada, 2 prisioneiros externos M6 para entrada/saída de maior bitola, 6 parafusos internos M4 Phillips e tampa acrílica com porcas cegas pretas.',
    features: [
      '150A contínuos · 12–48V DC',
      '2× prisioneiros M6 externos + 6× parafusos M4 internos',
      'Dimensões reais: 148 × 28 × 38 mm · 0,18 kg',
      'Furação de fixação: 2 furos (130 mm entre centros)',
      'Tampa transparente c/ 2 porcas cegas (acorn) pretas',
    ],
  },
  {
    id: 'busbar_single_m8',
    name: 'Borne de Junção 1× M8 (250A)',
    shortName: 'Borne 1× M8',
    style: 'single_post',
    studCount: 1,
    studSize: 'M8',
    screwCount: 0,
    defaultTermCount: 1,
    maxAmps: 250,
    maxVoltage: 48,
    dimensionsMm: { width: 45, height: 43, depth: 45 },
    mountingHoleSpacingMm: 31,
    hasCover: false,
    weightKg: 0.09,
    description:
      'Borne de junção simples em nylon reforçado com fibra de vidro (250A, 12–48V DC), corpo em cruz com 2 abas laterais de fixação e 1 prisioneiro central pesado M8 inox com dupla porca.',
    features: [
      '250A contínuos · 12–48V DC',
      '1× prisioneiro central M8 inox c/ dupla porca',
      'Dimensões reais: 45 × 43 × 45 mm · 0,09 kg',
      'Furação de fixação: 2 abas laterais (31 mm entre centros)',
      'Aceita múltiplos terminais olhal empilhados',
    ],
  },
] as const;

export function getBusbarPreset(
  input?: string | { presetId?: string; termCount?: number; studSize?: string }
): BusbarPreset {
  if (typeof input === 'string') {
    const match = BUSBAR_PRESETS.find((p) => p.id === input);
    if (match) return match;
    return BUSBAR_PRESETS[0];
  }
  if (input?.presetId) {
    const match = BUSBAR_PRESETS.find((p) => p.id === input.presetId);
    if (match) return match;
  }
  const sz = (input?.studSize || '').toUpperCase();
  if (sz === 'M4' || sz === 'M5' || sz === 'M6') {
    return BUSBAR_PRESETS[2]; // busbar_combo_2m6_6m4
  }
  if (input?.termCount === 1) {
    return BUSBAR_PRESETS[3]; // busbar_single_m8
  }
  if (input?.termCount !== undefined && input.termCount <= 4) {
    return BUSBAR_PRESETS[1]; // busbar_hd_4m8
  }
  return BUSBAR_PRESETS[0]; // busbar_hd_6m8
}
