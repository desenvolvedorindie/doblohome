export type MpptVisualStyle =
  | 'kingbo_mpk8'
  | 'compact_white_150v'
  | 'fglmvz_silver_180v';

export interface MpptPreset {
  id: string;
  isDefault?: boolean;
  visualStyle?: MpptVisualStyle;
  name: string;         // ex: 'Kingbo MPK8-6048 60A 250V'
  brand: string;
  model: string;
  maxAmps: number;      // 60
  maxPvVoltage: number; // 250 / 150 / 180
  dimensionsMm: { width: number; height: number; depth: number };
  weightKg: number;
  features?: string[];
  description?: string;
}
