export type SinkShape = 'round' | 'rectangular';
export type SinkFinish = 'inox' | 'black' | 'gold';
export type FaucetType = 'folding' | 'fixed_gooseneck';
export type FaucetPosition = 'back' | 'left' | 'right' | 'front';

export interface SinkPreset {
  id: string;
  name: string;
  brand: string;
  model: string;
  shape: SinkShape;
  width: number;            // Diâmetro externo (se redonda) ou Largura externa (se retangular) em mm
  length: number;           // Comprimento externo em mm (igual a width se for redonda)
  depth: number;            // Profundidade do bojo da cuba em mm (altura útil)
  flangeWidthMm: number;    // Largura da aba perimetral de sobrepor em mm (ex: 15 a 20 mm)
  drainDiameterMm: number;  // Diâmetro do ralo/válvula em mm (70 mm para válvula 2" ou 90 mm para válvula 3 1/2")
  cornerRadMm?: number;     // Raio dos cantos arredondados (apenas se retangular, ex: 20 mm)
  weightKg: number;
  material: string;         // Ex: 'Aço Inox AISI 304 Escovado (Espessura 0.8 mm)'
  finish: SinkFinish;
  hasFaucetHole?: boolean;  // Furação para torneira integrada na aba
  faucetHoleDiameterMm?: number; // Diâmetro do furo da torneira em mm (ex: 35 mm)
  cutoutWidthMm: number;    // Gabarito de corte no tampo (Largura/Diâmetro em mm)
  cutoutLengthMm: number;   // Gabarito de corte no tampo (Comprimento em mm)
  features: string[];
  description: string;
  isDefault?: boolean;
}
