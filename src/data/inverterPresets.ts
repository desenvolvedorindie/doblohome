import { InverterPreset } from '../types';
import { dbGet, dbSet } from './db';

export const DEFAULT_INVERTER_PRESETS: InverterPreset[] = [
  {
    id: 'usina-connect-2000w-12v-220v',
    name: 'Inversor Usina Connect 2000W (Padrão)',
    brand: 'Spark Usina',
    model: 'Usina Connect 2000W 12V/220V Senoidal Pura',
    dcVoltage: 12.8,
    acVoltage: 220,
    continuousWatts: 2000,
    peakWatts: 4000,
    maxInputAmps: 237,
    nominalOutputAmps: 9.1,
    peakOutputAmps: 18.2,
    efficiencyPct: 92,
    recommendedWireMm2: 70,
    recommendedFuseAmps: 250,
    waveform: 'Senoidal Pura',
    dimensionsMm: { width: 275, height: 78, depth: 320 },
    weightKg: 3.8,
    features: [
      'Onda Senoidal Pura 220Vca (±3%) · 60Hz (±1%)',
      '2000W contínuos · Pico de 4000W (1s)',
      'Eficiência máxima 92% · Tecnologia Connect',
      'Saída borne AC (F / F / PE) + Tomada NBR 14.136 2P+T 20A',
      'Cabo entrada recomendado: 70mm² · Fusível: 250A'
    ],
    description:
      'Inversor de tensão Spark Usina Connect 2000W 12V para 220V Senoidal Pura, com dupla ventoinha termo-controlada, entrada DC até 237A e saída AC estabilizada.',
    isDefault: true
  },
  {
    id: 'usina-connect-1000w-12v-220v',
    name: 'Inversor Usina Connect 1000W 12V/220V',
    brand: 'Spark Usina',
    model: 'Usina Connect 1000W 12V/220V Senoidal Pura',
    dcVoltage: 12.8,
    acVoltage: 220,
    continuousWatts: 1000,
    peakWatts: 2000,
    maxInputAmps: 118,
    nominalOutputAmps: 4.5,
    peakOutputAmps: 9.1,
    efficiencyPct: 91,
    recommendedWireMm2: 35,
    recommendedFuseAmps: 125,
    waveform: 'Senoidal Pura',
    dimensionsMm: { width: 220, height: 75, depth: 250 },
    weightKg: 2.5,
    features: [
      'Onda Senoidal Pura 220Vca · 60Hz',
      '1000W contínuos · Pico de 2000W',
      'Cabo entrada recomendado: 35mm² · Fusível: 125A'
    ],
    description: 'Versão compacta de 1000W para cargas AC moderadas como notebooks, cafeteira pequena e eletrodomésticos leves.',
    isDefault: true
  }
];

const INVERTER_PRESETS_STORAGE_KEY = 'doblo_inverter_presets';
const ACTIVE_INVERTER_PRESET_KEY = 'doblo_inverter_preset_active';

let memoryInverterPresets: InverterPreset[] = [...DEFAULT_INVERTER_PRESETS];
let memoryActiveInverterPresetId: string = DEFAULT_INVERTER_PRESETS[0].id;

export function loadInverterPresets(): InverterPreset[] {
  try {
    const raw = localStorage.getItem(INVERTER_PRESETS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        memoryInverterPresets = parsed;
        return parsed;
      }
    }
  } catch {}

  dbGet<InverterPreset[]>(INVERTER_PRESETS_STORAGE_KEY)
    .then((fromDb) => {
      if (fromDb && Array.isArray(fromDb) && fromDb.length > 0) {
        memoryInverterPresets = fromDb;
      }
    })
    .catch(() => {});

  return memoryInverterPresets;
}

export function saveInverterPresets(presets: InverterPreset[]): void {
  memoryInverterPresets = presets;
  try {
    localStorage.setItem(INVERTER_PRESETS_STORAGE_KEY, JSON.stringify(presets));
  } catch {}
  dbSet(INVERTER_PRESETS_STORAGE_KEY, presets).catch(() => {});
}

export function loadActiveInverterPresetId(): string {
  try {
    const raw = localStorage.getItem(ACTIVE_INVERTER_PRESET_KEY);
    if (raw) {
      memoryActiveInverterPresetId = raw;
      return raw;
    }
  } catch {}

  dbGet<string>(ACTIVE_INVERTER_PRESET_KEY)
    .then((fromDb) => {
      if (fromDb) memoryActiveInverterPresetId = fromDb;
    })
    .catch(() => {});

  return memoryActiveInverterPresetId;
}

export function saveActiveInverterPresetId(id: string): void {
  memoryActiveInverterPresetId = id;
  try {
    localStorage.setItem(ACTIVE_INVERTER_PRESET_KEY, id);
  } catch {}
  dbSet(ACTIVE_INVERTER_PRESET_KEY, id).catch(() => {});
}

export function resetInverterPresets(): InverterPreset[] {
  const defaults = [...DEFAULT_INVERTER_PRESETS];
  saveInverterPresets(defaults);
  saveActiveInverterPresetId(defaults[0].id);
  return defaults;
}
