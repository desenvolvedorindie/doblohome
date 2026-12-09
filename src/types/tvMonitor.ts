export type TvMonitorModelId = 'lg-ultragear-27g411b' | 'lg-24ms500-b' | 'lg-ultragear-24g411b' | 'lg-27ms500-b';
export type TvMonitorMountPreset = 'left_wall' | 'right_wall' | 'cabin_overhead';

export interface TvMonitorPreset {
  id: TvMonitorModelId;
  brand: string;
  model: string;
  name: string;
  inches: number;
  widthMm: number;
  heightMm: number;
  depthMm: number;
  weightKg: number;
  powerWatts: number;
  voltage: number;
  voltageText: string;
  vesaMm: string;
  description: string;
}

export const TV_MONITOR_PRESETS: TvMonitorPreset[] = [
  {
    id: 'lg-ultragear-27g411b',
    brand: 'LG UltraGear',
    model: '27G411B',
    name: 'LG UltraGear 27G411B (27" IPS 144Hz 1ms HDR10)',
    inches: 27,
    widthMm: 611.5,
    heightMm: 357.8,
    depthMm: 38.5,
    weightKg: 2.9,
    powerWatts: 20,
    voltage: 19,
    voltageText: '19V DC (Fonte Externa 110/220V ou Step-Up 12V→19V)',
    vesaMm: '100 × 100 mm',
    description: 'Monitor Gamer IPS 27" FHD, 144Hz nativo, 1ms (MBR), NVIDIA G-SYNC, AMD FreeSync, HDR10, sRGB 99%, HDMI, DP e saída fone de ouvido.',
  },
  {
    id: 'lg-24ms500-b',
    brand: 'LG',
    model: '24MS500-B',
    name: 'Monitor LG 24MS500-B (24" IPS Full HD 100Hz)',
    inches: 24,
    widthMm: 539.9,
    heightMm: 321.4,
    depthMm: 56.2,
    weightKg: 2.3,
    powerWatts: 16,
    voltage: 19,
    voltageText: '19V DC (Fonte 110/220V ou Step-Up 12V→19V)',
    vesaMm: '75 × 75 mm',
    description: 'Monitor IPS 23,8" Full HD 100Hz bordas finas, baixíssimo consumo (16W típicos) e furação VESA 75×75 mm.',
  },
  {
    id: 'lg-ultragear-24g411b',
    brand: 'LG UltraGear',
    model: '24G411B',
    name: 'LG UltraGear 24G411B (24" IPS 144Hz 1ms HDR10)',
    inches: 24,
    widthMm: 539.4,
    heightMm: 317.1,
    depthMm: 38.7,
    weightKg: 2.4,
    powerWatts: 18,
    voltage: 19,
    voltageText: '19V DC (Fonte Externa 110/220V ou Step-Up 12V→19V)',
    vesaMm: '100 × 100 mm',
    description: 'Monitor Gamer IPS 24" 144Hz nativo, 1ms (MBR), Full HD (1920×1080), HDR10, NVIDIA G-SYNC e AMD FreeSync.',
  },
  {
    id: 'lg-27ms500-b',
    brand: 'LG',
    model: '27MS500-B',
    name: 'Monitor LG 27MS500-B (27" IPS Full HD 100Hz)',
    inches: 27,
    widthMm: 612,
    heightMm: 363,
    depthMm: 56.2,
    weightKg: 3.1,
    powerWatts: 22,
    voltage: 19,
    voltageText: '19V DC (Fonte 110/220V ou Step-Up 12V→19V)',
    vesaMm: '75 × 75 mm',
    description: 'Versão 27" IPS Full HD 100Hz com furação VESA 75×75 mm e consumo típico de 22W.',
  },
];

export interface TvMonitorConfig {
  enabled: boolean;
  modelId: TvMonitorModelId;
  mountPreset: TvMonitorMountPreset;
  powerWatts: number;
  dailyHours: number;
  voltage: number;
  offsetXMm: number;   // Ajuste fino lateral (mm)
  offsetYMm: number;   // Altura a partir do assoalho (~1350mm padrão)
  offsetZMm: number;   // Posição frente/trás na cabine (mm)
  swivelDeg: number;   // Giro horizontal do suporte articulado (-90° a +90°)
  tiltDeg: number;     // Inclinação vertical (-15° a +15°)
  isOn: boolean;       // Tela ligada/desligada visualmente
}

export const DEFAULT_TV_MONITOR_CONFIG: TvMonitorConfig = {
  enabled: false,
  modelId: 'lg-ultragear-27g411b',
  mountPreset: 'left_wall',
  powerWatts: 20,
  dailyHours: 3,
  voltage: 19,
  offsetXMm: 0,
  offsetYMm: 1380,
  offsetZMm: -450,
  swivelDeg: 0,
  tiltDeg: 5,
  isOn: true,
};
