import { MpptPreset } from '../types';
import { dbGet, dbSet } from './db';

export const DEFAULT_MPPT_PRESETS: MpptPreset[] = [
  {
    id: 'kingbo-mppt-60a',
    visualStyle: 'kingbo_mpk8',
    name: 'Kingbo MPK8-6048 60A 250V (Padrão)',
    brand: 'Kingbo Power',
    model: 'MPK8-6048 · 60A 250Vdc FV',
    maxAmps: 60,
    maxPvVoltage: 250,
    dimensionsMm: { width: 202, height: 215, depth: 100 },
    weightKg: 3.2,
    features: [
      'Entrada FV até 250Vdc · Eficiência até 97%',
      'Sistema 12V / 24V / 36V / 48V automático',
      'Bluetooth (APP) + Porta RS485 + Sensor de Temperatura',
      'Carga multiestágio (MPPT, Absorção, Flutuação, Equalização)',
      '6 bornes inferiores (PV / BAT / LOAD) + abas keyhole'
    ],
    description:
      'Controlador solar Kingbo MPK8-6048 de 60A com carcaça prata escovada, painel LCD preto central, comunicação RS485/Bluetooth, sensor de temperatura e abas laterais de fixação.',
    isDefault: true
  },
  {
    id: 'mppt-60a-150v-white',
    visualStyle: 'compact_white_150v',
    name: 'MPPT-60A 150V Compacto (Branco)',
    brand: 'MPPT Solar',
    model: 'MPPT-60A · 18–150Vdc FV',
    maxAmps: 60,
    maxPvVoltage: 150,
    dimensionsMm: { width: 165, height: 210, depth: 90 },
    weightKg: 1.65,
    features: [
      'Entrada FV 18–150Vdc c/ ativação de bateria',
      'Sistema 12V / 24V / 48V automático',
      'Corpo branco compacto (21 × 9 × 16,5 cm · 1,65 kg)',
      'Display colorido horizontal c/ botão azul Set',
      'Cooler superior + grade ventilada inferior'
    ],
    description:
      'Controlador compacto 60A (18–150Vdc) em carcaça branca com saia inferior preta, botão azul Set, cooler superior e proteção automática contra sobrecarga.',
    isDefault: true
  },
  {
    id: 'fglmvz-mppt-60a-180v',
    visualStyle: 'fglmvz_silver_180v',
    name: 'FGLMVZ MPPT 60A 180V (Prata)',
    brand: 'FGLMVZ',
    model: 'MPPT-60A · 18–180Vdc FV',
    maxAmps: 60,
    maxPvVoltage: 180,
    dimensionsMm: { width: 230, height: 240, depth: 100 },
    weightKg: 2.5,
    features: [
      'Entrada FV 18–180Vdc · 12V (870W) / 24V (1740W) / 48V (3480W)',
      'Compatível com Lead-Acid, Gel, LiFePO4 e NCM',
      'Dimensões 23 × 24 × 10 cm · Peso 2,5 kg',
      'Display em moldura escudo preta (MPPT-PV)',
      '4 orelhas laterais pretas para fixação em parede'
    ],
    description:
      'Controlador solar FGLMVZ 60A (18–180Vdc) em carcaça prata escovada com bordas arredondadas, moldura frontal em escudo preto e 4 abas laterais de fixação.',
    isDefault: true
  }
];

const MPPT_PRESETS_STORAGE_KEY = 'doblo_mppt_presets';
const ACTIVE_MPPT_PRESET_KEY = 'doblo_mppt_preset_active';

let memoryMpptPresets: MpptPreset[] = [...DEFAULT_MPPT_PRESETS];
let memoryActiveMpptPresetId: string = DEFAULT_MPPT_PRESETS[0].id;

/**
 * Garante que os 3 modelos padrão estejam presentes e com especificações/dimensões atualizadas,
 * preservando quaisquer controladores customizados adicionados pelo usuário.
 */
function reconcileMpptPresets(saved: MpptPreset[]): MpptPreset[] {
  const defaultById = new Map(DEFAULT_MPPT_PRESETS.map((p) => [p.id, p]));
  const result: MpptPreset[] = DEFAULT_MPPT_PRESETS.map((def) => ({ ...def }));
  for (const item of saved) {
    if (!item || !item.id) continue;
    if (defaultById.has(item.id)) continue;
    result.push(item);
  }
  return result;
}

export function loadMpptPresets(): MpptPreset[] {
  try {
    const raw = localStorage.getItem(MPPT_PRESETS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const reconciled = reconcileMpptPresets(parsed);
        memoryMpptPresets = reconciled;
        return reconciled;
      }
    }
  } catch { }

  dbGet<MpptPreset[]>(MPPT_PRESETS_STORAGE_KEY).then((fromDb) => {
    if (fromDb && Array.isArray(fromDb) && fromDb.length > 0) {
      memoryMpptPresets = reconcileMpptPresets(fromDb);
    }
  }).catch(() => { });

  return memoryMpptPresets;
}

export function getMpptPresetById(id?: string): MpptPreset {
  const list = loadMpptPresets();
  if (id) {
    const found = list.find((p) => p.id === id);
    if (found) return found;
  }
  return list[0] || DEFAULT_MPPT_PRESETS[0];
}

export function saveMpptPresets(presets: MpptPreset[]): void {
  memoryMpptPresets = presets;
  try {
    localStorage.setItem(MPPT_PRESETS_STORAGE_KEY, JSON.stringify(presets));
  } catch { }
  dbSet(MPPT_PRESETS_STORAGE_KEY, presets).catch(() => { });
}

export function loadActiveMpptPresetId(): string {
  try {
    const raw = localStorage.getItem(ACTIVE_MPPT_PRESET_KEY);
    if (raw) {
      memoryActiveMpptPresetId = raw;
      return raw;
    }
  } catch { }

  dbGet<string>(ACTIVE_MPPT_PRESET_KEY).then((fromDb) => {
    if (fromDb) memoryActiveMpptPresetId = fromDb;
  }).catch(() => { });

  return memoryActiveMpptPresetId;
}

export function saveActiveMpptPresetId(id: string): void {
  memoryActiveMpptPresetId = id;
  try {
    localStorage.setItem(ACTIVE_MPPT_PRESET_KEY, id);
  } catch { }
  dbSet(ACTIVE_MPPT_PRESET_KEY, id).catch(() => { });
}

export function resetMpptPresets(): MpptPreset[] {
  const defaults = [...DEFAULT_MPPT_PRESETS];
  saveMpptPresets(defaults);
  saveActiveMpptPresetId(defaults[0].id);
  return defaults;
}
