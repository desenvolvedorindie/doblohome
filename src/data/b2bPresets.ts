import { B2bPreset } from '../types';
import { dbGet, dbSet } from './db';

/**
 * Catálogo curado de carregadores DC-DC B2B (mantido manualmente no código).
 * Para adicionar novos modelos no futuro, inclua um novo item neste array.
 *
 * Dimensões: largura 190 (entre flanges) × altura (corpo 194/215 + 30 mm de
 * bornes) × profundidade 70 mm — conforme desenho técnico do fabricante.
 */
export const DEFAULT_B2B_PRESETS: B2bPreset[] = [
  {
    id: 'b2b1230-30a',
    name: 'OLYS DC-DC B2B 30A (12V–12V)',
    brand: 'OLYS',
    model: 'B2B 12V-12V 30A · Start II / Bord I',
    chargingAmps: 30,
    voltageIn: 12,
    voltageOut: 14.4,
    dimensionsMm: { width: 190, height: 224, depth: 70 },
    weightKg: 1.8,
    features: [
      'Chave DIP para tipo de bateria (GEL, Selada, Aberta, LiFePO4, Li-ion)',
      'Entrada Start II (alternador) + saída Bord I (serviço)',
      'Bluetooth e porta Display RJ11',
      'Bornes com capa e terminal de 6 pinos (T, T, Ss-, Ss+, OK/TR, D+)'
    ],
    description: 'Carregador B2B em alumínio anodizado preto com aletas. Corpo 194 mm + 30 mm de bornes frontais. Fixação por flanges laterais.',
    isDefault: true
  },
  {
    id: 'olys-b2b-60a',
    name: 'OLYS DC-DC B2B 60A (12V–12V)',
    brand: 'OLYS',
    model: 'B2B 12V-12V 60A · Start II / Bord I',
    chargingAmps: 60,
    voltageIn: 12,
    voltageOut: 14.4,
    dimensionsMm: { width: 190, height: 245, depth: 70 },
    weightKg: 2.4,
    features: [
      'Chave DIP para tipo de bateria (GEL, Selada, Aberta, LiFePO4, Li-ion)',
      'Entrada Start II (alternador) + saída Bord I (serviço)',
      'Bluetooth e porta Display RJ11',
      'Terminais tubulares de alta corrente'
    ],
    description: 'Versão 60A, corpo 215 mm + 30 mm de bornes frontais, mesma largura e profundidade do modelo 30A.',
    isDefault: true
  }
];

const B2B_PRESETS_STORAGE_KEY = 'doblo_b2b_presets';
const ACTIVE_B2B_PRESET_KEY = 'doblo_b2b_preset_active';

let memoryActiveB2bPresetId: string = DEFAULT_B2B_PRESETS[0].id;

function resolveValidActiveId(id: string | null | undefined): string {
  if (id && DEFAULT_B2B_PRESETS.some((p) => p.id === id)) return id;
  return DEFAULT_B2B_PRESETS[0].id;
}

/** Retorna somente os presets curados (ignora listas legadas/customizadas salvas). */
export function loadB2bPresets(): B2bPreset[] {
  return [...DEFAULT_B2B_PRESETS];
}

export function getB2bPresetById(id?: string | null): B2bPreset {
  return DEFAULT_B2B_PRESETS.find((p) => p.id === id) || DEFAULT_B2B_PRESETS[0];
}

/** Compatibilidade com o syncEngine; não altera a lista curada. */
export function saveB2bPresets(presets: B2bPreset[]): void {
  try {
    localStorage.setItem(B2B_PRESETS_STORAGE_KEY, JSON.stringify(presets));
  } catch { }
  dbSet(B2B_PRESETS_STORAGE_KEY, presets).catch(() => { });
}

export function loadActiveB2bPresetId(): string {
  try {
    const raw = localStorage.getItem(ACTIVE_B2B_PRESET_KEY);
    if (raw) {
      const valid = resolveValidActiveId(raw);
      memoryActiveB2bPresetId = valid;
      return valid;
    }
  } catch { }

  dbGet<string>(ACTIVE_B2B_PRESET_KEY).then((fromDb) => {
    if (fromDb) memoryActiveB2bPresetId = resolveValidActiveId(fromDb);
  }).catch(() => { });

  return resolveValidActiveId(memoryActiveB2bPresetId);
}

export function saveActiveB2bPresetId(id: string): void {
  const valid = resolveValidActiveId(id);
  memoryActiveB2bPresetId = valid;
  try {
    localStorage.setItem(ACTIVE_B2B_PRESET_KEY, valid);
  } catch { }
  dbSet(ACTIVE_B2B_PRESET_KEY, valid).catch(() => { });
}

export function resetB2bPresets(): B2bPreset[] {
  const defaults = [...DEFAULT_B2B_PRESETS];
  saveActiveB2bPresetId(defaults[0].id);
  return defaults;
}
