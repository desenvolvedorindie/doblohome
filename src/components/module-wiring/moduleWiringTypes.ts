import { normalizeFuseWayCount } from '../../data/fuseBoxPresets';
import {
  ElectronicComponentId,
  ElectronicMountFace,
  InstalledElectronicItem,
  InstalledWireRoute,
} from '../../types';
import { SchematicEdgeForWiring } from '../../utils/autoWireRouter';

export function readSavedPanelWidth(key: string, fallback: number, min: number, max: number): number {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n)) return Math.min(max, Math.max(min, n));
    }
  } catch { /* ignore */ }
  return fallback;
}

export interface SchematicNodeLite {
  id: string;
  data?: {
    catalogId?: string;
    systemKey?: string;
    kind?: string;
    label?: string;
    isEnabled?: boolean;
    busbarTermCount?: number;
    busbarStudSize?: 'M4' | 'M5' | 'M6' | 'M8' | 'M10';
    busbarPresetId?: string;
    fuseWayCount?: number;
    fuseBoxPresetId?: string;
    inlineFuseType?: 'midi' | 'anl' | 'blade';
    breakerAmps?: number;
    breakerPoles?: 1 | 2;
    amps?: number;
  };
}

export type SchematicEdgeLite = SchematicEdgeForWiring;

export interface PaletteEntry {
  entryKey: string;
  compId: ElectronicComponentId;
  displayLabel: string;
  subLabel?: string;
  maxQty: number;
  busbarTermCount?: number;
  busbarStudSize?: 'M4' | 'M5' | 'M6' | 'M8' | 'M10';
  busbarPresetId?: string;
  fuseWayCount?: number;
  fuseBoxPresetId?: string;
  breakerAmps?: number;
  breakerPoles?: 1 | 2;
  nodeLabel?: string;
}

export function buildConfigKeyForSchematicNode(
  compId: ElectronicComponentId,
  node: SchematicNodeLite
): string {
  const d = node.data;
  if (compId === 'busbar_pos' || compId === 'busbar_neg') {
    const terms = Math.max(1, Math.min(20, Math.round(d?.busbarTermCount || 8)));
    const stud = d?.busbarStudSize || 'M8';
    const lbl = (d?.label || '').trim();
    return `${compId}::${lbl}::${terms}::${stud}::${node.id}`;
  }
  if (compId === 'fuse_box') {
    const ways = normalizeFuseWayCount(d?.fuseWayCount);
    const lbl = (d?.label || '').trim();
    return `${compId}::${lbl}::${ways}::${node.id}`;
  }
  if (compId === 'inline_fuse') {
    const fuseType = (d?.inlineFuseType || 'midi').toLowerCase();
    const amps =
      d?.breakerAmps && d.breakerAmps > 0
        ? Math.round(d.breakerAmps)
        : d?.amps && d.amps > 0
          ? Math.round(d.amps)
          : 0;
    return `inline_fuse::${fuseType}::${amps || 'auto'}::${node.id}`;
  }
  if (
    compId === 'breaker' ||
    compId === 'switch_12v' ||
    compId === 'outlet_12v' ||
    compId === 'outlet_usb'
  ) {
    return `${compId}::${node.id}`;
  }
  return compId;
}

export function getItemConfigKey(item: InstalledElectronicItem): string {
  if (item.configKey) return item.configKey;
  if (item.id === 'busbar_pos' || item.id === 'busbar_neg') {
    const terms = Math.max(1, Math.min(20, Math.round(item.busbarTermCount || 8)));
    const stud = item.busbarStudSize || 'M8';
    const lbl = (item.label || '').trim();
    return `${item.id}::${lbl}::${terms}::${stud}`;
  }
  if (item.id === 'fuse_box') {
    const ways = normalizeFuseWayCount(item.fuseWayCount);
    const lbl = (item.label || '').trim();
    return `${item.id}::${lbl}::${ways}`;
  }
  return item.id;
}

export const MULTI_INSTANCE_IDS = new Set<ElectronicComponentId>([
  'busbar_pos',
  'busbar_neg',
  'fuse_box',
  'breaker_enclosure',
  'breaker',
  'inline_fuse',
  'battery_switch',
  'shunt_monitor',
  'wire_exit',
  'dcdc_converter',
  'switch_12v',
  'outlet_usb',
  'outlet_12v',
]);

export const FACE_LABELS: Record<ElectronicMountFace, string> = {
  rear_wall: 'Parede Traseira',
  front_wall: 'Parede Dianteira',
  left_wall: 'Parede Esquerda',
  right_wall: 'Parede Direita',
  bottom: 'Fundo / Base',
};

export const FACE_COLORS: Record<ElectronicMountFace, string> = {
  rear_wall: '#f43f5e',
  front_wall: '#a855f7',
  left_wall: '#38bdf8',
  right_wall: '#34d399',
  bottom: '#f59e0b',
};

export const WIRE_POLARITY_META: Record<InstalledWireRoute['polarity'], { label: string; color: string }> = {
  pos: { label: '+ Positivo', color: '#ef4444' },
  neg: { label: '- Negativo', color: '#64748b' },
  signal: { label: 'Sinal / Solar', color: '#eab308' },
  ac: { label: 'AC 127/220V', color: '#f97316' },
};

export function getItemKey(item: InstalledElectronicItem): string {
  return item.instanceId || item.id;
}

export function getModuleWiringTheme(isLight: boolean) {
  return isLight
    ? {
        rootBg: '#f1f5f9',
        rootText: '#0f172a',
        panelBg: '#ffffff',
        panelHeaderBg: '#f8fafc',
        cardBg: '#ffffff',
        cardAltBg: '#f8fafc',
        activeBg: 'rgba(14, 165, 233, 0.12)',
        activeBorder: '#0284c7',
        activeText: '#0369a1',
        upperActiveBg: 'rgba(147, 51, 234, 0.12)',
        upperActiveBorder: '#9333ea',
        upperActiveText: '#6b21a8',
        doneBg: 'rgba(16, 185, 129, 0.12)',
        doneBorder: 'rgba(5, 150, 105, 0.45)',
        doneText: '#065f46',
        doneBadge: '#059669',
        border: '#cbd5e1',
        borderSubtle: '#e2e8f0',
        text: '#0f172a',
        textSecondary: '#334155',
        textMuted: '#475569',
        accent: '#0284c7',
        accentWarn: '#b45309',
        inputBg: '#ffffff',
        inputText: '#0f172a',
        canvasBg: '#e2e8f0',
        wallFillActive: '#fef3c7',
        wallFillInactive: '#f1f5f9',
        labelOut: '#0f172a',
      }
    : {
        rootBg: '#060b16',
        rootText: '#f8fafc',
        panelBg: 'rgba(15, 23, 42, 0.88)',
        panelHeaderBg: 'rgba(15, 23, 42, 0.95)',
        cardBg: 'rgba(30, 41, 59, 0.6)',
        cardAltBg: 'rgba(2, 6, 23, 0.65)',
        activeBg: 'rgba(56, 189, 248, 0.18)',
        activeBorder: '#38bdf8',
        activeText: '#7dd3fc',
        upperActiveBg: 'rgba(168, 85, 247, 0.22)',
        upperActiveBorder: '#a855f7',
        upperActiveText: '#e9d5ff',
        doneBg: 'rgba(16, 185, 129, 0.12)',
        doneBorder: 'rgba(52, 211, 153, 0.45)',
        doneText: '#f8fafc',
        doneBadge: '#34d399',
        border: 'rgba(148, 163, 184, 0.22)',
        borderSubtle: 'rgba(148, 163, 184, 0.15)',
        text: '#f8fafc',
        textSecondary: '#cbd5e1',
        textMuted: '#94a3b8',
        accent: '#38bdf8',
        accentWarn: '#fbbf24',
        inputBg: 'rgba(15, 23, 42, 0.9)',
        inputText: '#f8fafc',
        canvasBg: '#050912',
        wallFillActive: '#18130c',
        wallFillInactive: '#11100c',
        labelOut: '#f8fafc',
      };
}

export type ModuleWiringTheme = ReturnType<typeof getModuleWiringTheme>;
