export type StarlinkMountType = 'windshield' | 'rack';

export interface StarlinkMiniConfig {
  enabled: boolean;
  mountType?: StarlinkMountType; // 'windshield' = Para-brisa interno c/ 4 ventosas | 'rack' = Rack de teto
  powerWatts: number;      // Consumo médio DC: 25W (pico 40W)
  maxPowerWatts: number;
  dailyHours: number;      // Horas médias de uso diário (padrão 6h)
  voltage: number;         // 12.8V DC (aceita 12-48V DC)
  weightKg: number;        // ~1.1 kg antena + ~0.4 kg suporte = 1.5 kg
  widthMm: number;         // 298.5 mm
  depthMm: number;         // 259 mm
  heightMm: number;        // 38.5 mm
  offsetXMm: number;       // Deslocamento lateral (mm)
  offsetZMm: number;       // No para-brisa: altura ao longo do vidro (mm); no rack: frente/trás (mm)
  tiltDeg: number;         // Inclinação do suporte no rack (0° a 25°)
}

export const DEFAULT_STARLINK_MINI_CONFIG: StarlinkMiniConfig = {
  enabled: false,
  mountType: 'windshield',
  powerWatts: 25,
  maxPowerWatts: 40,
  dailyHours: 6,
  voltage: 12.8,
  weightKg: 1.5,
  widthMm: 298.5,
  depthMm: 259,
  heightMm: 38.5,
  offsetXMm: -380,
  offsetZMm: 160,
  tiltDeg: 5,
};
