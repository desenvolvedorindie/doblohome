export type WaterJugSize = '10l' | '20l';
export type WaterJugPlacement = 'inside' | 'top';

export interface WaterJugPreset {
  id: string;
  size: WaterJugSize;
  name: string;
  shortName: string;
  capacityLiters: number;

  // Dimensões nominais em milímetros (mm)
  heightMm: number;        // Altura total (ex: 360 mm para 10L, 490 mm para 20L)
  diameterMm: number;      // Diâmetro externo do corpo (ex: 235 mm para 10L, 275 mm para 20L)
  mouthDiameterMm: number; // Diâmetro da boca / gargalo (ex: 50 mm)

  weightEmptyKg: number;   // Peso do garrafão vazio (kg)
  weightFullKg: number;    // Peso cheio com água (kg)
  material: string;
  features: string[];
  description: string;
  isDefault?: boolean;
}
