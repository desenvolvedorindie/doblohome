import { BatteryPreset } from '../types';
import { dbGet, dbSet } from './db';

/**
 * Catálogo curado de presets de bateria (mantido manualmente no código).
 * Para adicionar novos modelos no futuro, inclua um novo item neste array.
 */
export const DEFAULT_BATTERY_PRESETS: BatteryPreset[] = [
  {
    id: 'kingbo-lifepo4-560ah',
    name: 'Kingbo LiFePO4 560Ah (Padrão)',
    brand: 'Kingbo Power',
    model: 'MB-12560 · LiFePO4 12.8V 560Ah c/ Smart BMS 4.3"',
    chemistry: 'LiFePO4',
    voltageNominal: 12.8,
    capacityAh: 560,
    bmsAmps: 200,
    dimensionsMm: { width: 272, height: 335, depth: 398 },
    weightKg: 46.5,
    features: [
      'JK Smart BMS 200A c/ Balanceamento Ativo 2A',
      'Display Digital Touchscreen 4.3" Integrado',
      'Interruptor de Segurança Embutido (Disjuntor DC)',
      'Células Prismáticas Grau A (≥9.000 ciclos)',
      'Conexão Bluetooth em tempo real'
    ],
    description: 'Bateria prismática pesada de alta capacidade (398 × 272 × 335 mm). Por segurança física e centro de gravidade, deve sempre ser instalada na base do móvel.',
    isDefault: true
  }
];

const BATTERY_PRESETS_STORAGE_KEY = 'doblo_battery_presets';
const ACTIVE_BATTERY_PRESET_KEY = 'doblo_battery_preset_active';

let memoryActiveBatteryPresetId: string = DEFAULT_BATTERY_PRESETS[0].id;

function resolveValidActiveId(id: string | null | undefined): string {
  if (id && DEFAULT_BATTERY_PRESETS.some((p) => p.id === id)) {
    return id;
  }
  return DEFAULT_BATTERY_PRESETS[0].id;
}

/**
 * Retorna exclusivamente os presets curados em DEFAULT_BATTERY_PRESETS
 * (ignora qualquer lista customizada/legada salva em localStorage ou IndexedDB).
 */
export function loadBatteryPresets(): BatteryPreset[] {
  return [...DEFAULT_BATTERY_PRESETS];
}

/**
 * Mantida para compatibilidade com o syncEngine; não altera a lista curada retornada por loadBatteryPresets().
 */
export function saveBatteryPresets(presets: BatteryPreset[]): void {
  try {
    localStorage.setItem(BATTERY_PRESETS_STORAGE_KEY, JSON.stringify(presets));
  } catch { }
  dbSet(BATTERY_PRESETS_STORAGE_KEY, presets).catch(() => { });
}

export function loadActiveBatteryPresetId(): string {
  try {
    const raw = localStorage.getItem(ACTIVE_BATTERY_PRESET_KEY);
    if (raw) {
      const valid = resolveValidActiveId(raw);
      memoryActiveBatteryPresetId = valid;
      return valid;
    }
  } catch { }

  dbGet<string>(ACTIVE_BATTERY_PRESET_KEY).then((fromDb) => {
    if (fromDb) memoryActiveBatteryPresetId = resolveValidActiveId(fromDb);
  }).catch(() => { });

  return resolveValidActiveId(memoryActiveBatteryPresetId);
}

export function saveActiveBatteryPresetId(id: string): void {
  const valid = resolveValidActiveId(id);
  memoryActiveBatteryPresetId = valid;
  try {
    localStorage.setItem(ACTIVE_BATTERY_PRESET_KEY, valid);
  } catch { }
  dbSet(ACTIVE_BATTERY_PRESET_KEY, valid).catch(() => { });
}

export function resetBatteryPresets(): BatteryPreset[] {
  const defaults = [...DEFAULT_BATTERY_PRESETS];
  saveActiveBatteryPresetId(defaults[0].id);
  return defaults;
}
