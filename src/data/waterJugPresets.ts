import { WaterJugPreset } from '../types';

export const DEFAULT_WATER_JUG_PRESETS: WaterJugPreset[] = [
  {
    id: 'water-jug-10l',
    size: '10l',
    name: 'Garrafão de Água Mineral 10L (Compacto)',
    shortName: 'Garrafão 10L',
    capacityLiters: 10,
    heightMm: 360,        // 36 cm de altura
    diameterMm: 235,      // 23,5 cm de diâmetro
    mouthDiameterMm: 50,  // 5 cm de diâmetro da boca
    weightEmptyKg: 0.45,
    weightFullKg: 10.45,
    material: 'Polipropileno / PET Grau Alimentício (Azul Cristal Retornável)',
    features: [
      'Capacidade de 10 Litros de água potável',
      'Altura compacta de 36 cm (360 mm) — cabe em módulos padrão de 40 cm',
      'Diâmetro externo de 23,5 cm (235 mm)',
      'Boca padrão de 5 cm (50 mm) compatível com bombas USB e dispensadores',
      'Frisos estruturais horizontais e alça ergonômica integrada'
    ],
    description:
      'Garrafão de água mineral retornável de 10 litros (36 × Ø23,5 cm, boca Ø5 cm). Ideal para instalação sob bancadas e em módulos compactos de campervan.',
    isDefault: true
  },
  {
    id: 'water-jug-20l',
    size: '20l',
    name: 'Garrafão de Água Mineral 20L (Padrão ABNT)',
    shortName: 'Garrafão 20L',
    capacityLiters: 20,
    heightMm: 490,        // 49 cm de altura (padrão ABNT NBR 14222)
    diameterMm: 275,      // 27,5 cm de diâmetro
    mouthDiameterMm: 50,  // 5 cm de diâmetro da boca
    weightEmptyKg: 0.75,
    weightFullKg: 20.75,
    material: 'Polipropileno / PET Grau Alimentício (Azul Cristal Retornável)',
    features: [
      'Capacidade de 20 Litros de água potável (padrão ABNT NBR 14222)',
      'Altura total de 49 cm (490 mm)',
      'Diâmetro externo de 27,5 cm (275 mm)',
      'Boca padrão de 5 cm (50 mm) compatível com bombas USB e dispensadores',
      'Anéis de reforço estrutural e alça lateral de transporte'
    ],
    description:
      'Garrafão de água mineral padrão de 20 litros (49 × Ø27,5 cm, boca Ø5 cm). Alta autonomia de água potável para módulos altos ou sobre bancadas.',
    isDefault: false
  }
];

export function getWaterJugPresetById(presetId?: string): WaterJugPreset {
  if (!presetId) return DEFAULT_WATER_JUG_PRESETS[0];
  return (
    DEFAULT_WATER_JUG_PRESETS.find((p) => p.id === presetId || p.size === presetId) ||
    DEFAULT_WATER_JUG_PRESETS[0]
  );
}
