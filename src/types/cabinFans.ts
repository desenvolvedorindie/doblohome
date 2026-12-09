export type CabinFansMountPreset = 'camper_sides' | 'dashboard' | 'rear_bed';

export interface CabinFansConfig {
  enabled: boolean;
  quantity: number;        // 2 unidades padrão
  powerWattsEach: number;  // ~12W cada (24W o par)
  dailyHours: number;      // Horas médias por dia (padrão 6h)
  voltage: number;         // 12.8V DC (12/24V)
  mountPreset: CabinFansMountPreset;
  isRunning: boolean;      // Girando visualmente em 3D
  diameterMm: number;      // 170 mm (17 cm grade)
  heightMm: number;        // 200 mm (20 cm total com garra)
  weightKgEach: number;    // ~0.45 kg cada (0.90 kg os 2)
}

export const DEFAULT_CABIN_FANS_CONFIG: CabinFansConfig = {
  enabled: false,
  quantity: 2,
  powerWattsEach: 12,
  dailyHours: 6,
  voltage: 12.8,
  mountPreset: 'camper_sides',
  isRunning: true,
  diameterMm: 170,
  heightMm: 200,
  weightKgEach: 0.45,
};
