import { WaterPumpPreset } from '../types';
import { dbGet, dbSet } from './db';

export const DEFAULT_WATER_PUMP_PRESETS: WaterPumpPreset[] = [
  {
    id: 'seaflo-30gpm-55psi',
    name: 'Bomba Seaflo 3.0 GPM (Padrão)',
    brand: 'SEAFLO',
    model: 'SFDP1-030-055-42 (42-Series)',
    voltage: 12.8,
    flowLpm: 11.3,
    pressurePsi: 55,
    nominalAmps: 3.5,
    maxAmps: 7.5,
    watts: 45,
    dimensionsMm: { width: 203, height: 111, depth: 125 },
    weightKg: 2.2,
    features: [
      'Vazão 11.3 L/min (3.0 GPM) · Pressão 55 PSI / 3.8 Bar',
      'Consumo 3.5A nominal (7.5A máx @ 12V)',
      'Conexões 1/2" NPT + filtro de entrada transparente',
      'Auto-escorvante e proteção térmica integrada'
    ],
    description:
      'Bomba de pressurização de diafragma 4 câmaras para motorhome, com pressostato automático 55 PSI e base antivibração.',
    isDefault: true
  },
  {
    id: 'seaflo-21gpm-45psi',
    name: 'Bomba Seaflo Compacta 2.1 GPM',
    brand: 'SEAFLO',
    model: 'SFDP1-021-045-33 (33-Series)',
    voltage: 12.8,
    flowLpm: 8.0,
    pressurePsi: 45,
    nominalAmps: 2.5,
    maxAmps: 5.0,
    watts: 32,
    dimensionsMm: { width: 170, height: 100, depth: 105 },
    weightKg: 1.4,
    features: [
      'Vazão 8.0 L/min (2.1 GPM) · Pressão 45 PSI',
      'Compacta e silenciosa para pia e ducha',
      'Consumo 2.5A nominal (5.0A máx @ 12V)'
    ],
    description: 'Versão compacta de menor vazão para sistemas enxutos de pia e ducha camper.',
    isDefault: true
  }
];

const WATER_PUMP_PRESETS_STORAGE_KEY = 'doblo_water_pump_presets';
const ACTIVE_WATER_PUMP_PRESET_KEY = 'doblo_water_pump_preset_active';

let memoryWaterPumpPresets: WaterPumpPreset[] = [...DEFAULT_WATER_PUMP_PRESETS];
let memoryActiveWaterPumpPresetId: string = DEFAULT_WATER_PUMP_PRESETS[0].id;

export function loadWaterPumpPresets(): WaterPumpPreset[] {
  try {
    const raw = localStorage.getItem(WATER_PUMP_PRESETS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        memoryWaterPumpPresets = parsed;
        return parsed;
      }
    }
  } catch {}

  dbGet<WaterPumpPreset[]>(WATER_PUMP_PRESETS_STORAGE_KEY)
    .then((fromDb) => {
      if (fromDb && Array.isArray(fromDb) && fromDb.length > 0) {
        memoryWaterPumpPresets = fromDb;
      }
    })
    .catch(() => {});

  return memoryWaterPumpPresets;
}

export function saveWaterPumpPresets(presets: WaterPumpPreset[]): void {
  memoryWaterPumpPresets = presets;
  try {
    localStorage.setItem(WATER_PUMP_PRESETS_STORAGE_KEY, JSON.stringify(presets));
  } catch {}
  dbSet(WATER_PUMP_PRESETS_STORAGE_KEY, presets).catch(() => {});
}

export function loadActiveWaterPumpPresetId(): string {
  try {
    const raw = localStorage.getItem(ACTIVE_WATER_PUMP_PRESET_KEY);
    if (raw) {
      memoryActiveWaterPumpPresetId = raw;
      return raw;
    }
  } catch {}

  dbGet<string>(ACTIVE_WATER_PUMP_PRESET_KEY)
    .then((fromDb) => {
      if (fromDb) memoryActiveWaterPumpPresetId = fromDb;
    })
    .catch(() => {});

  return memoryActiveWaterPumpPresetId;
}

export function saveActiveWaterPumpPresetId(id: string): void {
  memoryActiveWaterPumpPresetId = id;
  try {
    localStorage.setItem(ACTIVE_WATER_PUMP_PRESET_KEY, id);
  } catch {}
  dbSet(ACTIVE_WATER_PUMP_PRESET_KEY, id).catch(() => {});
}

export function resetWaterPumpPresets(): WaterPumpPreset[] {
  const defaults = [...DEFAULT_WATER_PUMP_PRESETS];
  saveWaterPumpPresets(defaults);
  saveActiveWaterPumpPresetId(defaults[0].id);
  return defaults;
}
