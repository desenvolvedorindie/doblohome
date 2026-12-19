import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { dbGet } from '../../data/db';
import {
  FUSE_BOX_PRESETS,
  getFuseBoxPreset,
  normalizeFuseWayCount,
} from '../../data/fuseBoxPresets';
import {
  BUSBAR_PRESETS,
  getBusbarPreset,
} from '../../data/busbarPresets';
import { getMpptPresetById } from '../../data/mpptPresets';
import { getB2bPresetById } from '../../data/b2bPresets';
import {
  ELECTRONIC_COMPONENTS_CATALOG,
  ElectronicComponentId,
  ElectronicMountFace,
  InstalledElectronicItem,
  InstalledWireRoute,
} from '../../types';
import { getBoxThickness, PLYWOOD_THICKNESS } from '../../three/boxes/BoxGeometryHelpers';
import { resolveWiringDragPosition } from '../../utils/moduleWiringDrag';
import {
  computeAutoWireRoutes,
  getRealWireRadiusMm,
  mapSchematicNodeToComponentId,
  SchematicEdgeForWiring,
} from '../../utils/autoWireRouter';
import { Module3DPreview } from './Module3DPreview';
import { SidebarResizer } from '../layout/SidebarResizer';

function readSavedPanelWidth(key: string, fallback: number, min: number, max: number): number {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n)) return Math.min(max, Math.max(min, n));
    }
  } catch { /* ignore */ }
  return fallback;
}

export { mapSchematicNodeToComponentId };

interface SchematicNodeLite {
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
    amps?: number;
  };
}

type SchematicEdgeLite = SchematicEdgeForWiring;

interface PaletteEntry {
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
  nodeLabel?: string;
}

function buildConfigKeyForSchematicNode(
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
  return compId;
}

function getItemConfigKey(item: InstalledElectronicItem): string {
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

const MULTI_INSTANCE_IDS = new Set<ElectronicComponentId>([
  'busbar_pos',
  'busbar_neg',
  'fuse_box',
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

const FACE_LABELS: Record<ElectronicMountFace, string> = {
  rear_wall: 'Parede Traseira',
  front_wall: 'Parede Dianteira',
  left_wall: 'Parede Esquerda',
  right_wall: 'Parede Direita',
  bottom: 'Fundo / Base',
};

const FACE_COLORS: Record<ElectronicMountFace, string> = {
  rear_wall: '#f43f5e',
  front_wall: '#a855f7',
  left_wall: '#38bdf8',
  right_wall: '#34d399',
  bottom: '#f59e0b',
};

const WIRE_POLARITY_META: Record<InstalledWireRoute['polarity'], { label: string; color: string }> = {
  pos: { label: '+ Positivo', color: '#ef4444' },
  neg: { label: '- Negativo', color: '#64748b' },
  signal: { label: 'Sinal / Solar', color: '#eab308' },
  ac: { label: 'AC 127/220V', color: '#f97316' },
};

function getItemKey(item: InstalledElectronicItem): string {
  return item.instanceId || item.id;
}

export const ModuleWiringView: React.FC = () => {
  const {
    viewMode,
    internalBoxes,
    setInternalBoxes,
    internalGrid,
    flashToast,
    mpptPresets,
    activeMpptPresetId,
    selectMpptPreset,
    b2bPresets,
    activeB2bPresetId,
    selectB2bPreset,
    inverterPresets,
    activeInverterPresetId,
    selectInverterPreset,
  } = useSolar();

  const [selectedBoxId, setSelectedBoxId] = useState<string>('');
  const [focusedFace, setFocusedFace] = useState<ElectronicMountFace | 'all'>('all');
  const [activeFaceForAdd, setActiveFaceForAdd] = useState<ElectronicMountFace>('rear_wall');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  // Larguras ajustáveis dos painéis (Paleta, Preview 3D e Inspetor)
  const [leftPanelWidth, setLeftPanelWidth] = useState<number>(() =>
    readSavedPanelWidth('doblo_wiring_left_w', 220, 170, 480)
  );
  const [preview3dWidth, setPreview3dWidth] = useState<number>(() =>
    readSavedPanelWidth('doblo_wiring_3d_w', 420, 220, 900)
  );
  const [rightPanelWidth, setRightPanelWidth] = useState<number>(() =>
    readSavedPanelWidth('doblo_wiring_right_w', 265, 210, 520)
  );

  useEffect(() => {
    try {
      localStorage.setItem('doblo_wiring_left_w', String(Math.round(leftPanelWidth)));
      localStorage.setItem('doblo_wiring_3d_w', String(Math.round(preview3dWidth)));
      localStorage.setItem('doblo_wiring_right_w', String(Math.round(rightPanelWidth)));
    } catch { /* ignore */ }
  }, [leftPanelWidth, preview3dWidth, rightPanelWidth]);

  // Dragging 2D state
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState<{
    key: string;
    face: ElectronicMountFace;
    grabOffsetX: number;
    grabOffsetY: number;
  } | null>(null);

  // Sincronização com 5. Elétrica: apenas os componentes presentes no esquema elétrico (e suas quantidades máximas)
  const [schematicNodes, setSchematicNodes] = useState<SchematicNodeLite[]>([]);
  const [schematicEdges, setSchematicEdges] = useState<SchematicEdgeLite[]>([]);
  useEffect(() => {
    if (viewMode !== 'module_wiring') return;
    let cancelled = false;
    const loadDiagram = () => {
      dbGet<{ nodes?: SchematicNodeLite[]; edges?: SchematicEdgeLite[] }>('doblo_electrical_planar_v1').then((saved) => {
        if (!cancelled) {
          setSchematicNodes(saved?.nodes ?? []);
          setSchematicEdges(saved?.edges ?? []);
        }
      });
    };
    loadDiagram();
    window.addEventListener('doblo-project-imported', loadDiagram);
    window.addEventListener('focus', loadDiagram);
    return () => {
      cancelled = true;
      window.removeEventListener('doblo-project-imported', loadDiagram);
      window.removeEventListener('focus', loadDiagram);
    };
  }, [viewMode]);

  const electricalPaletteEntries = useMemo(() => {
    const nodeById = new Map<string, SchematicNodeLite>();
    for (const n of schematicNodes) nodeById.set(n.id, n);

    const getConnectedSummary = (nodeId: string): string | undefined => {
      const peerNames = new Set<string>();
      for (const e of schematicEdges) {
        const peerId = e.source === nodeId ? e.target : e.target === nodeId ? e.source : null;
        if (!peerId) continue;
        const peer = nodeById.get(peerId);
        const rawLabel = (peer?.data?.label || '').trim();
        if (!rawLabel) continue;
        const short = rawLabel.replace(/\s*\([^)]*\)/g, '').trim();
        if (short) peerNames.add(short);
      }
      if (peerNames.size === 0) return undefined;
      const list = Array.from(peerNames);
      const preview = list.slice(0, 2).join(', ');
      return list.length > 2 ? `${list.length} lig.: ${preview} +${list.length - 2}` : `${list.length} lig.: ${preview}`;
    };

    const map = new Map<string, PaletteEntry>();
    for (const node of schematicNodes) {
      const compId = mapSchematicNodeToComponentId(node.data);
      if (!compId) continue;
      const meta = ELECTRONIC_COMPONENTS_CATALOG[compId];
      const entryKey = buildConfigKeyForSchematicNode(compId, node);
      const existing = map.get(entryKey);
      if (existing) {
        existing.maxQty += 1;
        continue;
      }
      if (compId === 'busbar_pos' || compId === 'busbar_neg') {
        const bbPreset = getBusbarPreset({
          presetId: node.data?.busbarPresetId,
          termCount: node.data?.busbarTermCount,
          studSize: node.data?.busbarStudSize,
        });
        const terms = Math.max(1, Math.min(20, Math.round(node.data?.busbarTermCount || bbPreset.defaultTermCount)));
        const connSummary = getConnectedSummary(node.id);
        map.set(entryKey, {
          entryKey,
          compId,
          displayLabel: `${node.data?.label || meta.shortName} (${bbPreset.shortName} · ${bbPreset.dimensionsMm.width}×${bbPreset.dimensionsMm.height}mm)`,
          subLabel: connSummary,
          maxQty: 1,
          busbarTermCount: terms,
          busbarStudSize: bbPreset.studSize,
          busbarPresetId: bbPreset.id,
          nodeLabel: connSummary ? `${node.data?.label || meta.shortName} (${connSummary})` : node.data?.label,
        });
      } else if (compId === 'fuse_box') {
        const preset = getFuseBoxPreset(node.data?.fuseBoxPresetId || node.data?.fuseWayCount);
        const ways = preset.wayCount;
        const rawLbl = (node.data?.label || meta.shortName).trim();
        const hasWaysInLabel = new RegExp(`${ways}\\s*vias`, 'i').test(rawLbl);
        const connSummary = getConnectedSummary(node.id);
        map.set(entryKey, {
          entryKey,
          compId,
          displayLabel: hasWaysInLabel ? rawLbl : `${rawLbl} (${ways} Vias · ${preset.dimensionsMm.width}×${preset.dimensionsMm.height}mm)`,
          subLabel: connSummary,
          maxQty: 1,
          fuseWayCount: ways,
          fuseBoxPresetId: preset.id,
          nodeLabel: connSummary ? `${rawLbl} · ${connSummary}` : rawLbl,
        });
      } else if (compId === 'inline_fuse') {
        const fuseType = (node.data?.inlineFuseType || 'midi').toLowerCase();
        const typeLabel = fuseType === 'anl' ? 'ANL' : fuseType === 'blade' ? 'Lâmina' : 'MIDI';
        const amps =
          node.data?.breakerAmps && node.data.breakerAmps > 0
            ? Math.round(node.data.breakerAmps)
            : node.data?.amps && node.data.amps > 0
              ? Math.round(node.data.amps)
              : 0;
        const baseName = `Fusível ${typeLabel}${amps > 0 ? ` ${amps}A` : ' (Auto)'}`;
        const connSummary = getConnectedSummary(node.id);
        map.set(entryKey, {
          entryKey,
          compId,
          displayLabel: baseName,
          subLabel: connSummary,
          maxQty: 1,
          nodeLabel: connSummary ? `${baseName} · ${connSummary}` : baseName,
        });
      } else {
        map.set(entryKey, {
          entryKey,
          compId,
          displayLabel: meta.shortName,
          maxQty: 1,
        });
      }
    }
    // Garante que equipamentos já instalados em 2. Módulos (ex.: Inversor) também apareçam na paleta de 7. Montagem
    for (const b of internalBoxes || []) {
      for (const it of [...(b.electronics || []), ...(b.upperCabinetElectronics || [])]) {
        if (!map.has(it.id) && !MULTI_INSTANCE_IDS.has(it.id)) {
          const meta = ELECTRONIC_COMPONENTS_CATALOG[it.id];
          if (meta) {
            map.set(it.id, {
              entryKey: it.id,
              compId: it.id,
              displayLabel: meta.shortName,
              subLabel: 'Instalado em 2. Módulos',
              maxQty: 1,
            });
          }
        }
      }
    }
    return Array.from(map.values());
  }, [schematicNodes, schematicEdges, internalBoxes]);

  const globalUsedByConfig = useMemo(() => {
    const counts: Record<string, number> = {};
    const where: Record<string, string[]> = {};
    const bump = (key: string, boxName: string) => {
      counts[key] = (counts[key] || 0) + 1;
      if (!where[key]) where[key] = [];
      if (!where[key].includes(boxName)) where[key].push(boxName);
    };
    for (const b of internalBoxes || []) {
      const elecs = b.electronics || [];
      for (const e of elecs) {
        const cfgKey = getItemConfigKey(e);
        bump(cfgKey, b.name);
        if (cfgKey !== e.id) {
          bump(e.id, b.name);
        }
      }
      if (b.hasBattery && !elecs.some((e) => e.id === 'battery')) {
        bump('battery', b.name);
      }
      if (b.hasFridge && !elecs.some((e) => e.id === 'fridge')) {
        bump('fridge', b.name);
      }
      for (const ue of b.upperCabinetElectronics || []) {
        const uKey = getItemConfigKey(ue);
        bump(uKey, `Armário Aéreo — ${b.name}`);
        if (uKey !== ue.id) {
          bump(ue.id, `Armário Aéreo — ${b.name}`);
        }
      }
    }
    return { counts, where };
  }, [internalBoxes]);

  const isUpperSelected = selectedBoxId.startsWith('upper::');
  const rawSelectedBoxId = isUpperSelected ? selectedBoxId.replace(/^upper::/, '') : selectedBoxId;

  const baseBox = useMemo(() => {
    if (!internalBoxes || internalBoxes.length === 0) return null;
    const byId = internalBoxes.find((b) => b.id === rawSelectedBoxId);
    if (byId) return byId;
    const withElec = internalBoxes.find(
      (b) => (b.electronics?.length || 0) > 0 || b.hasBattery || b.hasFridge
    );
    return withElec || internalBoxes[0];
  }, [internalBoxes, rawSelectedBoxId]);

  const selectedBox = useMemo(() => {
    if (!baseBox) return null;
    const dedupe = (list?: InstalledElectronicItem[]) => {
      if (!list || list.length <= 1) return list || [];
      const seen = new Set<string>();
      return list.filter((it) => {
        const k = getItemKey(it);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    };
    if (!isUpperSelected) {
      const cleaned = dedupe(baseBox.electronics);
      return cleaned.length === (baseBox.electronics?.length || 0)
        ? baseBox
        : { ...baseBox, electronics: cleaned };
    }
    return {
      ...baseBox,
      id: `upper::${baseBox.id}`,
      name: `Armário Aéreo — ${baseBox.name}`,
      hasBattery: false,
      hasFridge: false,
      electronics: dedupe(baseBox.upperCabinetElectronics),
      wireRoutes: baseBox.upperCabinetWireRoutes || [],
      panels: {
        bottom: baseBox.upperCabinetHasBasePanel ?? true,
        top: true,
        left: true,
        right: true,
        rear: true,
        front: false,
      },
    };
  }, [baseBox, isUpperSelected]);

  // Garante que bateria/geladeira já instaladas via 1. Módulos apareçam em box.electronics para posicionamento 2D/3D
  useEffect(() => {
    if (!selectedBox || viewMode !== 'module_wiring') return;
    const cur = selectedBox.electronics || [];
    const additions: InstalledElectronicItem[] = [];
    if (selectedBox.hasBattery && !cur.some((e) => e.id === 'battery')) {
      additions.push({
        id: 'battery',
        mountFace: 'bottom',
        position: 'rear_center',
        rotationDeg: 0,
        presetId: selectedBox.batteryPresetId,
      });
    }
    if (selectedBox.hasFridge && !cur.some((e) => e.id === 'fridge')) {
      additions.push({
        id: 'fridge',
        mountFace: 'bottom',
        position: 'center',
        rotationDeg: 0,
        presetId: selectedBox.fridgePresetId,
      });
    }
    if (additions.length > 0) {
      setInternalBoxes((prev) =>
        prev.map((b) =>
          b.id === selectedBox.id ? { ...b, electronics: [...(b.electronics || []), ...additions] } : b
        )
      );
    }
  }, [selectedBox, viewMode, setInternalBoxes]);

  const boxDims = useMemo(() => {
    if (!selectedBox || !baseBox) return { wMm: 500, lMm: 600, hMm: 400, wInMm: 470, lInMm: 570, hInMm: 370 };
    const colW = internalGrid.widthMm / Math.max(1, internalGrid.colsX);
    const rowL = internalGrid.lengthMm / Math.max(1, internalGrid.rowsZ);
    const baseWMm = Math.round(colW * (baseBox.colSpan || 1));
    const baseLMm = Math.round(rowL * (baseBox.rowSpan || 1));
    const baseHMm = Math.round(baseBox.heightMm || internalGrid.heightMm || 400);

    let wMm = baseWMm;
    let lMm = baseLMm;
    let hMm = baseHMm;
    if (isUpperSelected) {
      const side = baseBox.upperCabinetSides?.[0] || (baseBox.upperCabinetAlign && baseBox.upperCabinetAlign !== 'all' ? baseBox.upperCabinetAlign : 'rear');
      const isLateral = side === 'left' || side === 'right';
      const depth = baseBox.upperCabinetDepthMm || 280;
      const width = baseBox.upperCabinetWidthMm || (isLateral ? baseLMm : baseWMm);
      const interiorH = internalGrid.interiorHeightMm || 1240;
      const gap = baseBox.upperCabinetBottomGapMm || 0;
      wMm = Math.max(180, Math.round(isLateral ? depth : width));
      lMm = Math.max(180, Math.round(isLateral ? width : depth));
      hMm = Math.max(180, Math.round(interiorH - baseHMm - gap));
    }

    const tc = getBoxThickness(selectedBox);
    const tDef = tc.default || PLYWOOD_THICKNESS;
    const tLeft = Math.round((tc.left ?? tDef) * 1000);
    const tRight = Math.round((tc.right ?? tDef) * 1000);
    const tFront = Math.round((tc.front ?? tDef) * 1000);
    const tRear = Math.round((tc.rear ?? tDef) * 1000);
    const hasBottom = Boolean(selectedBox.panels?.bottom ?? true);
    const hasTop = selectedBox.panels?.top ?? selectedBox.type === 'chest';
    const tBot = hasBottom ? Math.round((tc.bottom ?? tDef) * 1000) : 0;
    const tTop = hasTop ? Math.round((tc.top ?? tDef) * 1000) : 0;

    return {
      wMm,
      lMm,
      hMm,
      tLeftMm: tLeft,
      tRightMm: tRight,
      tFrontMm: tFront,
      tRearMm: tRear,
      tBottomMm: tBot,
      tTopMm: tTop,
      wInMm: Math.max(100, wMm - tLeft - tRight),
      lInMm: Math.max(100, lMm - tFront - tRear),
      hInMm: Math.max(100, hMm - tBot - tTop),
    };
  }, [selectedBox, internalGrid]);

  const getFaceSizeMm = (face: ElectronicMountFace) => {
    if (face === 'rear_wall' || face === 'front_wall') {
      return { fw: boxDims.wInMm, fh: boxDims.hInMm };
    }
    if (face === 'left_wall' || face === 'right_wall') {
      return { fw: boxDims.lInMm, fh: boxDims.hInMm };
    }
    return { fw: boxDims.wInMm, fh: boxDims.lInMm };
  };

  const getItemDimsMm = (item: InstalledElectronicItem) => {
    const meta = ELECTRONIC_COMPONENTS_CATALOG[item.id];
    if (item.id === 'busbar_pos' || item.id === 'busbar_neg') {
      const preset = getBusbarPreset({
        presetId: item.presetId,
        termCount: item.busbarTermCount,
        studSize: item.busbarStudSize,
      });
      const rotDeg = Number(item.rotationDeg || 0);
      const isRot90 = rotDeg === 90 || rotDeg === 270;
      return {
        cw: isRot90 ? preset.dimensionsMm.height : preset.dimensionsMm.width,
        ch: isRot90 ? preset.dimensionsMm.width : preset.dimensionsMm.height,
      };
    }
    if (item.id === 'fuse_box') {
      const preset = getFuseBoxPreset(item.presetId || item.fuseWayCount);
      const rotDeg = Number(item.rotationDeg || 0);
      const isRot90 = rotDeg === 90 || rotDeg === 270;
      return {
        cw: isRot90 ? preset.dimensionsMm.height : preset.dimensionsMm.width,
        ch: isRot90 ? preset.dimensionsMm.width : preset.dimensionsMm.height,
      };
    }
    if (item.id === 'mppt') {
      const preset = getMpptPresetById(item.presetId || activeMpptPresetId);
      const rotDeg = Number(item.rotationDeg || 0);
      const isRot90 = rotDeg === 90 || rotDeg === 270;
      return {
        cw: isRot90 ? preset.dimensionsMm.height : preset.dimensionsMm.width,
        ch: isRot90 ? preset.dimensionsMm.width : preset.dimensionsMm.height,
      };
    }
    if (item.id === 'b2b') {
      const preset = getB2bPresetById(item.presetId || activeB2bPresetId);
      const rotDeg = Number(item.rotationDeg || 0);
      const isRot90 = rotDeg === 90 || rotDeg === 270;
      return {
        cw: isRot90 ? preset.dimensionsMm.height : preset.dimensionsMm.width,
        ch: isRot90 ? preset.dimensionsMm.width : preset.dimensionsMm.height,
      };
    }
    if (item.id === 'inverter') {
      const preset =
        inverterPresets.find((p) => p.id === (item.presetId || activeInverterPresetId)) ||
        inverterPresets[0];
      const rawW = preset?.dimensionsMm.width || meta?.dimensionsMm.width || 275;
      const rawH = preset?.dimensionsMm.height || meta?.dimensionsMm.height || 78;
      const rawD = preset?.dimensionsMm.depth || meta?.dimensionsMm.depth || 320;
      const rotDeg = Number(item.rotationDeg || 0);
      const isRot90 = rotDeg === 90 || rotDeg === 270;
      // No piso (bottom): largura × profundidade; na parede: largura × profundidade (tampa virada para dentro)
      return {
        cw: isRot90 ? rawD : rawW,
        ch: isRot90 ? rawW : rawD,
      };
    }
    const rawW = meta?.dimensionsMm.width || 100;
    const rawH = meta?.dimensionsMm.height || 80;
    const rawD = meta?.dimensionsMm.depth || 50;
    const rotDeg = Number(item.rotationDeg || 0);
    const isRot90 = rotDeg === 90 || rotDeg === 270;
    const isFloorNativeDevice =
      item.id === 'battery' ||
      item.id === 'fridge' ||
      item.id === 'usina' ||
      item.id === 'seaflo_pump';
    if (isFloorNativeDevice) {
      return {
        cw: isRot90 ? rawD : rawW,
        ch: isRot90 ? rawW : rawD,
      };
    }
    return {
      cw: isRot90 ? rawH : rawW,
      ch: isRot90 ? rawW : rawH,
    };
  };

  const resolveItemUV = (item: InstalledElectronicItem): { u: number; v: number } => {
    const face = item.mountFace || 'rear_wall';
    const { fw, fh } = getFaceSizeMm(face);
    const { cw, ch } = getItemDimsMm(item);
    if (item.wallUMm !== undefined && item.wallVMm !== undefined) {
      return {
        u: Math.max(cw / 2, Math.min(fw - cw / 2, item.wallUMm)),
        v: Math.max(ch / 2, Math.min(fh - ch / 2, item.wallVMm)),
      };
    }
    const pos = item.position || 'center';
    let u = fw / 2;
    let v = fh / 2;
    if (pos.includes('left')) u = Math.min(fw - cw / 2, cw / 2 + 12);
    else if (pos.includes('right')) u = Math.max(cw / 2, fw - cw / 2 - 12);
    if (face === 'bottom') {
      if (pos.includes('rear')) v = Math.min(fh - ch / 2, ch / 2 + 12);
      else if (pos.includes('front')) v = Math.max(ch / 2, fh - ch / 2 - 12);
    } else {
      if (pos.startsWith('top')) v = Math.min(fh - ch / 2, ch / 2 + 12);
      else if (pos.startsWith('bottom')) v = Math.max(ch / 2, fh - ch / 2 - 12);
    }
    return { u: Math.round(u), v: Math.round(v) };
  };

  // Layout 2D planificado ("cruz") das 5 faces em coordenadas SVG
  const netLayout = useMemo(() => {
    const pad = 28;
    const gap = 22;
    const { wInMm: W, lInMm: L, hInMm: H } = boxDims;

    if (focusedFace !== 'all') {
      const { fw, fh } = getFaceSizeMm(focusedFace);
      return {
        totalW: fw + pad * 2,
        totalH: fh + pad * 2,
        faces: {
          [focusedFace]: { x: pad, y: pad, w: fw, h: fh },
        } as Partial<Record<ElectronicMountFace, { x: number; y: number; w: number; h: number }>>,
      };
    }

    const centerX = pad + H + gap;
    const centerY = pad + H + gap;
    return {
      totalW: pad * 2 + H * 2 + W + gap * 2,
      totalH: pad * 2 + H * 2 + L + gap * 2,
      faces: {
        rear_wall: { x: centerX, y: pad, w: W, h: H },
        left_wall: { x: pad, y: centerY, w: H, h: L }, // Na planificação lateral girada ou largura L: usamos L x H abaixo? Vamos manter w=L, h=H
        bottom: { x: centerX, y: centerY, w: W, h: L },
        right_wall: { x: centerX + W + gap, y: centerY, w: L, h: H },
        front_wall: { x: centerX, y: centerY + L + gap, w: W, h: H },
      } as Record<ElectronicMountFace, { x: number; y: number; w: number; h: number }>,
    };
  }, [boxDims, focusedFace]);

  // Ajusta largura da parede esquerda quando no modo 'all' para exibir L x H sem sobrepor o fundo
  const unfoldedBoxes = useMemo(() => {
    const pad = 28;
    const gap = 36;
    const { wInMm: W, lInMm: L, hInMm: H } = boxDims;
    if (focusedFace !== 'all') {
      const { fw, fh } = getFaceSizeMm(focusedFace);
      return {
        totalW: fw + pad * 2,
        totalH: fh + pad * 2,
        rects: {
          [focusedFace]: { x: pad, y: pad, w: fw, h: fh },
        } as Partial<Record<ElectronicMountFace, { x: number; y: number; w: number; h: number }>>,
      };
    }
    const centerX = pad + L + gap;
    const centerY = pad + H + gap;
    return {
      totalW: pad * 2 + L * 2 + W + gap * 2,
      totalH: pad * 2 + H * 2 + L + gap * 2,
      rects: {
        rear_wall: { x: centerX, y: pad, w: W, h: H },
        left_wall: { x: pad, y: centerY + Math.max(0, (L - H) / 2), w: L, h: H },
        bottom: { x: centerX, y: centerY, w: W, h: L },
        right_wall: { x: centerX + W + gap, y: centerY + Math.max(0, (L - H) / 2), w: L, h: H },
        front_wall: { x: centerX, y: centerY + L + gap, w: W, h: H },
      } as Record<ElectronicMountFace, { x: number; y: number; w: number; h: number }>,
    };
  }, [boxDims, focusedFace]);

  void netLayout;

  const updateSelectedBox = (updater: (box: typeof selectedBox) => typeof selectedBox) => {
    if (!selectedBox || !baseBox) return;
    const nextVirtual = updater(selectedBox);
    if (!nextVirtual) return;
    setInternalBoxes((prev) =>
      prev.map((b) => {
        if (b.id !== baseBox.id) return b;
        if (isUpperSelected) {
          return {
            ...b,
            upperCabinetElectronics: nextVirtual.electronics || [],
            upperCabinetWireRoutes: nextVirtual.wireRoutes || [],
          };
        }
        return nextVirtual as typeof b;
      })
    );
  };

  const handleAddComponent = (compId: ElectronicComponentId, entry?: PaletteEntry) => {
    if (!selectedBox) return;
    const isMulti = MULTI_INSTANCE_IDS.has(compId);
    const meta = ELECTRONIC_COMPONENTS_CATALOG[compId];
    const entryKey = entry?.entryKey || compId;
    const maxQty = compId === 'wire_exit' ? Infinity : (entry?.maxQty || 0);
    const usedQty = globalUsedByConfig.counts[entryKey] || 0;

    if (compId !== 'wire_exit' && usedQty >= maxQty) {
      const places = (globalUsedByConfig.where[entryKey] || []).join(', ');
      flashToast(
        maxQty === 0
          ? `${meta.icon} ${meta.shortName} não está adicionado na aba 6. Elétrica.`
          : `✓ Limite atingido: ${usedQty}/${maxQty} de ${entry?.displayLabel || meta.shortName} já instalado em: ${places || 'outro módulo'}.`
      );
      return;
    }

    const targetFace: ElectronicMountFace =
      compId === 'battery'
        ? 'bottom'
        : focusedFace !== 'all'
          ? focusedFace
          : activeFaceForAdd;
    const { fw, fh } = getFaceSizeMm(targetFace);

    // Se for singleton (ex.: MPPT, B2B, Usina, Inversor, Bateria, Geladeira), move/ativa apenas neste módulo
    if (!isMulti && (selectedBox.electronics || []).some((e) => e.id === compId)) {
      const existing = selectedBox.electronics!.find((e) => e.id === compId)!;
      setSelectedKey(getItemKey(existing));
      flashToast(`${meta.icon} ${meta.shortName} já está neste módulo — selecionado para ajuste.`);
      return;
    }

    const existingCount = (selectedBox.electronics || []).filter((e) => e.id === compId).length;
    const instanceId = isMulti
      ? `${compId}_${Date.now().toString(36)}_${existingCount + 1}`
      : undefined;
    const stagger = (existingCount % 4) * 35;

    const effectiveFace: ElectronicMountFace =
      compId === 'battery' || compId === 'fridge' ? 'bottom' : targetFace;

    const newItem: InstalledElectronicItem = {
      id: compId,
      instanceId,
      configKey: entry?.entryKey,
      label: isMulti ? (entry?.nodeLabel || `${meta.shortName} #${existingCount + 1}`) : undefined,
      mountFace: effectiveFace,
      position: 'center',
      rotationDeg: 0,
      wallUMm: Math.round(Math.min(fw - 40, Math.max(40, fw / 2 + stagger - 40))),
      wallVMm: Math.round(Math.min(fh - 35, Math.max(35, fh / 2 + stagger - 35))),
      mountSide: 'inner',
      ...(entry?.busbarTermCount ? { busbarTermCount: entry.busbarTermCount } : {}),
      ...(entry?.busbarStudSize ? { busbarStudSize: entry.busbarStudSize } : {}),
      ...(entry?.busbarPresetId ? { presetId: entry.busbarPresetId } : {}),
      ...(entry?.fuseWayCount ? { fuseWayCount: entry.fuseWayCount } : {}),
      ...(entry?.fuseBoxPresetId ? { presetId: entry.fuseBoxPresetId } : {}),
    };

    setInternalBoxes((prev) =>
      prev.map((b) => {
        if (baseBox && b.id === baseBox.id) {
          if (isUpperSelected) {
            const baseList = isMulti
              ? (b.upperCabinetElectronics || [])
              : (b.upperCabinetElectronics || []).filter((e) => e.id !== compId);
            return {
              ...b,
              upperCabinetElectronics: [...baseList, newItem],
            };
          }
          const baseList = isMulti
            ? (b.electronics || [])
            : (b.electronics || []).filter((e) => e.id !== compId);
          return {
            ...b,
            ...(compId === 'fridge' ? { hasFridge: true } : {}),
            ...(compId === 'battery' ? { hasBattery: true } : {}),
            electronics: [...baseList, newItem],
          };
        }
        // Para itens únicos (geladeira, bateria, mppt, etc.), remove de outro módulo/armário ao mover para este
        if (!isMulti) {
          return {
            ...b,
            ...(compId === 'fridge' ? { hasFridge: false } : {}),
            ...(compId === 'battery' ? { hasBattery: false } : {}),
            electronics: (b.electronics || []).filter((e) => e.id !== compId),
            upperCabinetElectronics: (b.upperCabinetElectronics || []).filter((e) => e.id !== compId),
          };
        }
        return b;
      })
    );
    setSelectedKey(instanceId || compId);
    flashToast(`${meta.icon} ${meta.shortName} instalado em ${FACE_LABELS[effectiveFace]}!`);
  };

  const handleUpdateItem = (key: string, patch: Partial<InstalledElectronicItem>) => {
    updateSelectedBox((b) => {
      if (!b) return b;
      return {
        ...b,
        electronics: (b.electronics || []).map((it) =>
          getItemKey(it) === key ? { ...it, ...patch } : it
        ),
      };
    });
  };

  const handleRemoveItem = (key: string) => {
    updateSelectedBox((b) => {
      if (!b) return b;
      return {
        ...b,
        ...(key === 'fridge' ? { hasFridge: false } : {}),
        ...(key === 'battery' ? { hasBattery: false } : {}),
        electronics: (b.electronics || []).filter((it) => getItemKey(it) !== key),
        wireRoutes: (b.wireRoutes || []).filter((r) => r.fromKey !== key && r.toKey !== key),
      };
    });
    if (selectedKey === key) setSelectedKey(null);
  };

  // Atalho de teclado Delete / Backspace para remover o componente selecionado na montagem
  useEffect(() => {
    if (viewMode !== 'module_wiring' || !selectedKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      e.preventDefault();
      handleRemoveItem(selectedKey);
      flashToast('🗑️ Componente removido da montagem.');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, selectedKey, selectedBox?.id]);

  const clientToSvgMm = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    if (typeof svg.getScreenCTM === 'function' && typeof svg.createSVGPoint === 'function') {
      const ctm = svg.getScreenCTM();
      if (ctm) {
        const pt = svg.createSVGPoint();
        pt.x = clientX;
        pt.y = clientY;
        const local = pt.matrixTransform(ctm.inverse());
        return { x: local.x, y: local.y };
      }
    }
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const scale = Math.min(rect.width / unfoldedBoxes.totalW, rect.height / unfoldedBoxes.totalH);
    const renderedW = unfoldedBoxes.totalW * scale;
    const renderedH = unfoldedBoxes.totalH * scale;
    const offsetX = (rect.width - renderedW) / 2;
    const offsetY = (rect.height - renderedH) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    const pt = clientToSvgMm(e.clientX, e.clientY);
    if (!pt) return;

    const item = (selectedBox?.electronics || []).find((it) => getItemKey(it) === dragging.key);
    if (!item) return;

    const centerX = pt.x - dragging.grabOffsetX;
    const centerY = pt.y - dragging.grabOffsetY;

    const { targetFace, nextU, nextV } = resolveWiringDragPosition({
      currentFace: dragging.face,
      rects: unfoldedBoxes.rects,
      pointerPt: pt,
      centerPt: { x: centerX, y: centerY },
      itemId: item.id,
      getFaceDims: getFaceSizeMm,
      getItemDims: (face) => getItemDimsMm({ ...item, mountFace: face }),
    });

    if (targetFace !== dragging.face) {
      setDragging((prev) => (prev ? { ...prev, face: targetFace } : null));
    }
    handleUpdateItem(dragging.key, {
      mountFace: targetFace,
      wallUMm: nextU,
      wallVMm: nextV,
    });
  };

  const handleSvgPointerUp = () => {
    setDragging(null);
  };

  // Fiação automática baseada em 6. Elétrica (menor caminho pelas paredes, evitando cruzamentos/sobreposições;
  // apenas bateria usa rota relaxada)
  const autoWireRoutes = useMemo<InstalledWireRoute[]>(() => {
    if (viewMode !== 'module_wiring' || !selectedBox) return [];
    const elecs = selectedBox.electronics || [];
    if (elecs.length < 2 || schematicEdges.length === 0) return [];
    const placedItems = elecs.map((item) => {
      const face = item.mountFace || 'bottom';
      const uv = resolveItemUV(item);
      const { cw, ch } = getItemDimsMm(item);
      return {
        key: getItemKey(item),
        item,
        face,
        uMm: uv.u,
        vMm: uv.v,
        cwMm: cw,
        chMm: ch,
      };
    });
    return computeAutoWireRoutes({
      schematicNodes,
      schematicEdges,
      placedItems,
      dims: boxDims,
      cellSizeMm: 16,
    });
  }, [
    viewMode,
    selectedBox?.id,
    selectedBox?.electronics,
    schematicNodes,
    schematicEdges,
    boxDims,
    activeMpptPresetId,
    activeB2bPresetId,
    activeInverterPresetId,
  ]);

  const autoWireSig = useMemo(
    () =>
      JSON.stringify(
        autoWireRoutes.map((r) => ({
          id: r.id,
          g: r.gaugeMm2,
          p: r.polarity,
          x: r.relaxed ? 1 : 0,
          w: r.waypoints2d?.map((pt) => `${pt.face[0]}:${pt.uMm},${pt.vMm}`),
        }))
      ),
    [autoWireRoutes]
  );

  // Sincroniza rotas automáticas no módulo para refletir também no 3D (3. Doblò e preview)
  useEffect(() => {
    if (viewMode !== 'module_wiring' || !selectedBox || !baseBox) return;
    if (schematicNodes.length === 0 && schematicEdges.length === 0) return;
    const cur = selectedBox.wireRoutes || [];
    const curSig = JSON.stringify(
      cur.map((r) => ({
        id: r.id,
        g: r.gaugeMm2,
        p: r.polarity,
        x: r.relaxed ? 1 : 0,
        w: r.waypoints2d?.map((pt) => `${pt.face[0]}:${pt.uMm},${pt.vMm}`),
      }))
    );
    if (curSig === autoWireSig) return;
    updateSelectedBox((b) => (b ? { ...b, wireRoutes: autoWireRoutes } : b));
  }, [viewMode, selectedBox?.id, autoWireSig, schematicNodes.length, schematicEdges.length]);

  if (viewMode !== 'module_wiring') return null;

  const selectedItem =
    (selectedBox?.electronics || []).find((it) => getItemKey(it) === selectedKey) || null;
  const selectedMeta = selectedItem ? ELECTRONIC_COMPONENTS_CATALOG[selectedItem.id] : null;
  const selectedUV = selectedItem ? resolveItemUV(selectedItem) : null;

  const paletteSections: Array<{ title: string; ids: ElectronicComponentId[] }> = [
    {
      title: 'Barramentos',
      ids: ['busbar_pos', 'busbar_neg'],
    },
    {
      title: 'Proteção & Distribuição',
      ids: ['fuse_box', 'breaker', 'inline_fuse', 'battery_switch', 'shunt_monitor'],
    },
    {
      title: 'Equipamentos',
      ids: ['battery', 'fridge', 'mppt', 'b2b', 'usina', 'inverter', 'seaflo_pump', 'dcdc_converter'],
    },
    {
      title: 'Comando & Tomadas',
      ids: ['switch_12v', 'outlet_usb', 'outlet_12v'],
    },
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        background: '#060b16',
        color: '#f8fafc',
        overflow: 'hidden',
      }}
    >
      {/* ─── TOP BAR: MÓDULO + CONTROLES DO EDITOR 2D/3D ─── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          padding: '8px 14px',
          background: 'rgba(15, 23, 42, 0.95)',
          borderBottom: '1px solid rgba(56, 189, 248, 0.25)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <strong style={{ fontSize: '13px', color: '#38bdf8' }}>
            🔩 Montagem Elétrica nas Paredes
          </strong>

          {selectedBox && (
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                color: '#f8fafc',
                background: 'rgba(2, 6, 23, 0.75)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                borderRadius: '6px',
                padding: '3px 9px',
              }}
            >
              {selectedBox.id.startsWith('upper::') ? '🗄️ ' : '📦 '}
              {selectedBox.name}
            </span>
          )}

          {selectedBox && (
            <span style={{ fontSize: '11px', color: '#94a3b8' }}>
              Interno: <strong style={{ color: '#cbd5e1' }}>{boxDims.wInMm} × {boxDims.lInMm} × {boxDims.hInMm} mm</strong>
            </span>
          )}
        </div>

        {/* Status da Fiação Automática (6. Elétrica) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span
            style={{
              padding: '5px 10px',
              borderRadius: '6px',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              background: 'rgba(14, 165, 233, 0.14)',
              color: '#bae6fd',
              fontSize: '11px',
              fontWeight: 700,
            }}
            title="Os fios são roteados automaticamente conforme as ligações de 6. Elétrica pelo menor caminho na parede, partindo dos bornes reais e evitando cruzamentos (apenas bateria usa rota direta)"
          >
            ⚡ Fiação Automática · {autoWireRoutes.length}{' '}
            {autoWireRoutes.length === 1 ? 'cabo' : 'cabos'}
          </span>
        </div>
      </div>

      {/* ─── CORPO PRINCIPAL: PALETA ESQ | 2D PLANIFICADO | 3D AO VIVO | INSPETOR DIR ─── */}
      {!selectedBox ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
          Nenhum módulo cadastrado na aba 2. Módulos.
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            overflow: 'hidden',
          }}
        >
          {/* 1. PALETA DE COMPONENTES */}
          <div
            style={{
              position: 'relative',
              width: `${leftPanelWidth}px`,
              flexShrink: 0,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              background: 'rgba(15, 23, 42, 0.85)',
              borderRight: '1px solid rgba(148, 163, 184, 0.18)',
            }}
          >
            <SidebarResizer
              side="left"
              width={leftPanelWidth}
              setWidth={setLeftPanelWidth}
              minWidth={170}
              maxWidth={480}
            />
            <div
              style={{
                flex: 1,
                minHeight: 0,
                padding: '10px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
            <div>
              <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700, marginBottom: '4px' }}>
                MÓDULOS / ARMÁRIOS:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {(internalBoxes || []).flatMap((b) => {
                  const entries = [
                    {
                      id: b.id,
                      icon: '📦',
                      label: b.name,
                      itemsCount: b.electronics?.length || 0,
                      wiresCount: b.wireRoutes?.length || 0,
                    },
                  ];
                  if (b.upperCabinet) {
                    entries.push({
                      id: `upper::${b.id}`,
                      icon: '🗄️',
                      label: `Armário Aéreo — ${b.name}`,
                      itemsCount: b.upperCabinetElectronics?.length || 0,
                      wiresCount: b.upperCabinetWireRoutes?.length || 0,
                    });
                  }
                  return entries.map((entry) => {
                    const isActive = selectedBox?.id === entry.id;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => {
                          setSelectedBoxId(entry.id);
                          setSelectedKey(null);
                        }}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '5px 7px',
                          borderRadius: '6px',
                          border: isActive
                            ? '1px solid #38bdf8'
                            : '1px solid rgba(148, 163, 184, 0.2)',
                          background: isActive
                            ? 'rgba(56, 189, 248, 0.18)'
                            : 'rgba(2, 6, 23, 0.65)',
                          color: isActive ? '#f8fafc' : '#cbd5e1',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={entry.label}
                        >
                          {entry.icon} {entry.label}
                        </div>
                        <div style={{ fontSize: '9.5px', color: isActive ? '#7dd3fc' : '#64748b' }}>
                          {entry.itemsCount} itens · {entry.wiresCount} fios
                        </div>
                      </button>
                    );
                  });
                })}
              </div>
            </div>

            <div style={{ borderTop: '1px solid rgba(148, 163, 184, 0.15)', paddingTop: '8px' }}>
              <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700, marginBottom: '4px' }}>
                PAREDE ALVO PARA ADICIONAR:
              </div>
              <select
                value={focusedFace !== 'all' ? focusedFace : activeFaceForAdd}
                onChange={(e) => setActiveFaceForAdd(e.target.value as ElectronicMountFace)}
                disabled={focusedFace !== 'all'}
                style={{
                  width: '100%',
                  background: 'rgba(2, 6, 23, 0.9)',
                  color: '#38bdf8',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  borderRadius: '6px',
                  padding: '4px 6px',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                {(['rear_wall', 'left_wall', 'right_wall', 'front_wall', 'bottom'] as ElectronicMountFace[]).map((f) => (
                  <option key={f} value={f}>
                    {FACE_LABELS[f]}
                  </option>
                ))}
              </select>
            </div>

            {paletteSections.map((sec) => {
              const sectionEntries = electricalPaletteEntries.filter((ent) =>
                sec.ids.includes(ent.compId)
              );
              if (sectionEntries.length === 0) return null;
              return (
                <div key={sec.title} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ fontSize: '10px', fontWeight: 800, color: '#fbbf24', textTransform: 'uppercase' }}>
                    {sec.title}
                  </div>
                  {sectionEntries.map((ent) => {
                    const meta = ELECTRONIC_COMPONENTS_CATALOG[ent.compId];
                    const usedQty = globalUsedByConfig.counts[ent.entryKey] || 0;
                    const isFull = usedQty >= ent.maxQty;
                    const places = (globalUsedByConfig.where[ent.entryKey] || []).join(', ');
                    return (
                      <button
                        key={ent.entryKey}
                        type="button"
                        onClick={() => handleAddComponent(ent.compId, ent)}
                        title={
                          isFull
                            ? `Todos os ${ent.maxQty} de 6. Elétrica já instalados em: ${places}`
                            : `${usedQty} de ${ent.maxQty} instalados (vindo de 6. Elétrica) — clique para adicionar`
                        }
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '6px',
                          padding: '6px 8px',
                          borderRadius: '6px',
                          border: isFull
                            ? '1px solid rgba(52, 211, 153, 0.45)'
                            : '1px solid rgba(148, 163, 184, 0.2)',
                          background: isFull
                            ? 'rgba(16, 185, 129, 0.12)'
                            : 'rgba(30, 41, 59, 0.65)',
                          color: '#f8fafc',
                          fontSize: '10.5px',
                          fontWeight: 600,
                          opacity: isFull ? 0.72 : 1,
                          cursor: isFull ? 'not-allowed' : 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                          <span>{meta.icon}</span>
                          <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {ent.displayLabel}
                            </span>
                            {ent.subLabel && (
                              <span style={{ fontSize: '9px', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {ent.subLabel}
                              </span>
                            )}
                          </span>
                        </span>
                        <span
                          style={{
                            fontSize: '9.5px',
                            color: isFull ? '#34d399' : '#38bdf8',
                            fontWeight: 800,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {isFull ? `✓ ${usedQty}/${ent.maxQty}` : `${usedQty}/${ent.maxQty} +`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
          </div>

          {/* 2. EDITOR 2D DAS PAREDES (PLANIFICAÇÃO / FACE ÚNICA) */}
          <div
            style={{
              flex: 1,
              minWidth: '260px',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              borderRight: '1px solid rgba(148, 163, 184, 0.18)',
              background: '#080e1c',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                flexWrap: 'wrap',
                padding: '6px 10px',
                background: 'rgba(15, 23, 42, 0.9)',
                borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
              }}
            >
              {(
                [
                  { id: 'all', label: '🗺️ Todas as 5 Faces' },
                  { id: 'rear_wall', label: 'Traseira' },
                  { id: 'left_wall', label: 'Esquerda' },
                  { id: 'bottom', label: 'Fundo' },
                  { id: 'right_wall', label: 'Direita' },
                  { id: 'front_wall', label: 'Dianteira' },
                ] as { id: ElectronicMountFace | 'all'; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFocusedFace(tab.id);
                    if (tab.id !== 'all') setActiveFaceForAdd(tab.id);
                  }}
                  style={{
                    padding: '3px 8px',
                    borderRadius: '4px',
                    border:
                      focusedFace === tab.id
                        ? '1px solid #38bdf8'
                        : '1px solid rgba(148, 163, 184, 0.25)',
                    background:
                      focusedFace === tab.id ? 'rgba(56, 189, 248, 0.22)' : 'rgba(30, 41, 59, 0.65)',
                    color: focusedFace === tab.id ? '#7dd3fc' : '#cbd5e1',
                    fontSize: '10px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div style={{ flex: 1, minHeight: 0, padding: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg
                key={selectedBox.id}
                ref={svgRef}
                viewBox={`0 0 ${unfoldedBoxes.totalW} ${unfoldedBoxes.totalH}`}
                onPointerMove={handleSvgPointerMove}
                onPointerUp={handleSvgPointerUp}
                onPointerLeave={handleSvgPointerUp}
                style={{
                  width: '100%',
                  height: '100%',
                  background: '#050912',
                  borderRadius: '8px',
                  border: '1px solid rgba(148, 163, 184, 0.2)',
                  userSelect: 'none',
                  touchAction: 'none',
                }}
              >
                {/* Paredes 2D */}
                {(Object.entries(unfoldedBoxes.rects) as [ElectronicMountFace, { x: number; y: number; w: number; h: number }][]).map(
                  ([face, r]) => (
                    <g key={face}>
                      <rect
                        x={r.x}
                        y={r.y}
                        width={r.w}
                        height={r.h}
                        fill="#18130c"
                        stroke={FACE_COLORS[face]}
                        strokeWidth={2}
                        rx={3}
                      />
                      <text
                        x={r.x + 6}
                        y={r.y + 14}
                        fill={FACE_COLORS[face]}
                        fontSize={12}
                        fontWeight={800}
                      >
                        {FACE_LABELS[face]} ({r.w}×{r.h}mm)
                        {face === 'left_wall' || face === 'right_wall'
                          ? ' · ← Traseira | Dianteira →'
                          : face === 'rear_wall' || face === 'front_wall'
                            ? ' · ← Esq. | Dir. →'
                            : ''}
                      </text>
                    </g>
                  )
                )}

                {/* Fixação do móvel no chão (Grampos Toggle Clamp ou Cantoneira L 90°, translúcidos) */}
                {!isUpperSelected && (() => {
                  const mountType = selectedBox.floorMountType || 'clamps';
                  const isCorner = mountType === 'corner_bracket';
                  const rects = unfoldedBoxes.rects;
                  const clampW = isCorner ? 22 : 26;
                  const clampH = isCorner ? 26 : 55;
                  const clampFloorD = isCorner ? 26 : 35;
                  const accentColor = isCorner ? '#38bdf8' : '#ef4444';
                  const mZ = Math.min(80, Math.max(30, boxDims.lInMm * 0.14));
                  const mX = Math.min(65, Math.max(25, boxDims.wInMm * 0.18));
                  const hasLeft = selectedBox.panels?.left ?? true;
                  const hasRight = selectedBox.panels?.right ?? true;
                  const hasFront = selectedBox.panels?.front ?? true;
                  const hasRear = selectedBox.panels?.rear ?? true;
                  const markers: Array<{ key: string; x: number; y: number; w: number; h: number }> = [];

                  const pushWall = (face: ElectronicMountFace, uPositions: number[]) => {
                    const r = rects[face];
                    if (!r) return;
                    uPositions.forEach((u, idx) => {
                      markers.push({
                        key: `fc_${face}_${idx}`,
                        x: r.x + u - clampW / 2,
                        y: r.y + r.h - clampH,
                        w: clampW,
                        h: clampH,
                      });
                    });
                  };
                  if (hasRear) pushWall('rear_wall', [mX, boxDims.wInMm - mX]);
                  if (hasFront) pushWall('front_wall', [mX, boxDims.wInMm - mX]);
                  if (hasLeft) pushWall('left_wall', [mZ, boxDims.lInMm - mZ]);
                  if (hasRight) pushWall('right_wall', [mZ, boxDims.lInMm - mZ]);

                  const bot = rects.bottom;
                  if (bot) {
                    if (hasRear) {
                      [mX, boxDims.wInMm - mX].forEach((u, i) =>
                        markers.push({ key: `fc_bot_r_${i}`, x: bot.x + u - clampW / 2, y: bot.y, w: clampW, h: clampFloorD })
                      );
                    }
                    if (hasFront) {
                      [mX, boxDims.wInMm - mX].forEach((u, i) =>
                        markers.push({ key: `fc_bot_f_${i}`, x: bot.x + u - clampW / 2, y: bot.y + bot.h - clampFloorD, w: clampW, h: clampFloorD })
                      );
                    }
                    if (hasLeft) {
                      [mZ, boxDims.lInMm - mZ].forEach((v, i) =>
                        markers.push({ key: `fc_bot_l_${i}`, x: bot.x, y: bot.y + v - clampW / 2, w: clampFloorD, h: clampW })
                      );
                    }
                    if (hasRight) {
                      [mZ, boxDims.lInMm - mZ].forEach((v, i) =>
                        markers.push({ key: `fc_bot_ri_${i}`, x: bot.x + bot.w - clampFloorD, y: bot.y + v - clampW / 2, w: clampFloorD, h: clampW })
                      );
                    }
                  }

                  return (
                    <g style={{ pointerEvents: 'none' }} opacity={0.35}>
                      {markers.map((m) => (
                        <g key={m.key}>
                          <rect
                            x={m.x}
                            y={m.y}
                            width={m.w}
                            height={m.h}
                            rx={isCorner ? 1.5 : 3}
                            fill="#94a3b8"
                            fillOpacity={0.35}
                            stroke={accentColor}
                            strokeWidth={1.2}
                            strokeDasharray="3 2"
                          />
                          <circle cx={m.x + m.w / 2} cy={m.y + m.h / 2} r={2.2} fill={accentColor} />
                        </g>
                      ))}
                    </g>
                  );
                })()}

                {/* Componentes instalados */}
                {(selectedBox.electronics || []).map((item) => {
                  const face = item.mountFace || 'bottom';
                  const r = unfoldedBoxes.rects[face];
                  if (!r) return null;
                  const uv = resolveItemUV(item);
                  const { cw, ch } = getItemDimsMm(item);
                  const k = getItemKey(item);
                  const isSel = selectedKey === k;
                  const meta = ELECTRONIC_COMPONENTS_CATALOG[item.id];
                  const cx = r.x + uv.u;
                  const cy = r.y + uv.v;

                  return (
                    <g
                      key={k}
                      style={{ cursor: 'grab' }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedKey(k);
                        const pt = clientToSvgMm(e.clientX, e.clientY);
                        setDragging({
                          key: k,
                          face,
                          grabOffsetX: pt ? pt.x - cx : 0,
                          grabOffsetY: pt ? pt.y - cy : 0,
                        });
                      }}
                    >
                      <rect
                        x={cx - cw / 2}
                        y={cy - ch / 2}
                        width={cw}
                        height={ch}
                        rx={
                          item.id === 'busbar_pos' || item.id === 'busbar_neg'
                            ? (() => {
                                const bb = getBusbarPreset({
                                  presetId: item.presetId,
                                  termCount: item.busbarTermCount,
                                  studSize: item.busbarStudSize,
                                });
                                return bb.style === 'heavy_duty_studs' ? Math.min(cw, ch) / 2 : 4;
                              })()
                            : 4
                        }
                        fill={
                          item.id === 'busbar_pos'
                            ? '#b91c1c'
                            : item.id === 'busbar_neg'
                              ? '#181a1e'
                              : item.id === 'wire_exit'
                                ? '#451a03'
                                : item.id === 'battery' && face === 'bottom'
                                  ? '#1b1d20'
                                  : item.id === 'fuse_box'
                                    ? '#16181c'
                                    : item.id === 'usina'
                                      ? '#14161a'
                                      : item.id === 'mppt'
                                        ? '#d1d5db'
                                        : item.id === 'dcdc_converter'
                                          ? '#9ca3af'
                                          : item.id === 'inverter'
                                            ? '#16181c'
                                            : '#0f2942'
                        }
                        stroke={isSel ? '#38bdf8' : item.mountSide === 'outer' && face !== 'bottom' ? '#f97316' : '#94a3b8'}
                        strokeWidth={isSel ? 3 : 1.5}
                        strokeDasharray={item.mountSide === 'outer' && face !== 'bottom' ? '6 3' : undefined}
                        opacity={
                          (item.id === 'busbar_pos' || item.id === 'busbar_neg') &&
                          getBusbarPreset({ presetId: item.presetId, termCount: item.busbarTermCount, studSize: item.busbarStudSize }).style === 'single_post'
                            ? 0.01
                            : 1
                        }
                      />
                      {/* Indicadores dos 4 parafusos de fixação na parede */}
                      {item.id !== 'wire_exit' && item.id !== 'fuse_box' && item.id !== 'usina' && item.id !== 'mppt' && item.id !== 'dcdc_converter' && item.id !== 'inverter' && item.id !== 'busbar_pos' && item.id !== 'busbar_neg' && !(item.id === 'battery' && face === 'bottom') &&
                        [
                          [-cw / 2 + 5, -ch / 2 + 5],
                          [cw / 2 - 5, -ch / 2 + 5],
                          [-cw / 2 + 5, ch / 2 - 5],
                          [cw / 2 - 5, ch / 2 - 5],
                        ].map(([sx, sy], idx) => (
                          <circle
                            key={idx}
                            cx={cx + sx}
                            cy={cy + sy}
                            r={2.5}
                            fill="#e2e8f0"
                          />
                        ))}
                      {/* Desenho técnico superior fiel da Bateria Kingbo MB-12560 (bornes, tela JK 4.3", botão, disjuntor e alças) */}
                      {item.id === 'battery' && face === 'bottom' && (() => {
                        const baseW = meta?.dimensionsMm.width || 272;
                        const baseD = meta?.dimensionsMm.depth || 398;
                        const sx = baseW / 272;
                        const sz = baseD / 398;
                        const rotDeg = Number(item.rotationDeg || 0);
                        const edgeX = baseW / 2 - 8;
                        const edgeZ = baseD / 2 - 8;
                        const zStops = [edgeZ, edgeZ / 2, 0, -edgeZ / 2, -edgeZ];
                        const xMids = [edgeX / 3, -edgeX / 3];
                        const lidScrews: [number, number][] = [];
                        [edgeX, -edgeX].forEach((px) => zStops.forEach((pz) => lidScrews.push([px, pz])));
                        [edgeZ, -edgeZ].forEach((pz) => xMids.forEach((px) => lidScrews.push([px, pz])));

                        return (
                          <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
                            {/* Contorno sutil da carcaça interna sob a tampa */}
                            <rect
                              x={cx - (baseW - 24 * sx) / 2}
                              y={cy - (baseD - 26 * sz) / 2}
                              width={baseW - 24 * sx}
                              height={baseD - 26 * sz}
                              rx={2}
                              fill="none"
                              stroke="#334155"
                              strokeWidth={1}
                              strokeDasharray="4 3"
                            />
                            {/* 14 parafusos perimetrais da tampa */}
                            {lidScrews.map(([px, pz], idx) => (
                              <circle
                                key={`bs_${idx}`}
                                cx={cx + px}
                                cy={cy + pz}
                                r={2.2}
                                fill="#64748b"
                                stroke="#0f172a"
                                strokeWidth={0.6}
                              />
                            ))}
                            {/* Alças laterais em inox nas faces estreitas (±Z) */}
                            <rect
                              x={cx - 48 * sx}
                              y={cy + baseD / 2 - 3}
                              width={96 * sx}
                              height={6}
                              rx={2}
                              fill="#cbd5e1"
                              stroke="#0f172a"
                              strokeWidth={0.8}
                            />
                            <rect
                              x={cx - 48 * sx}
                              y={cy - baseD / 2 - 3}
                              width={96 * sx}
                              height={6}
                              rx={2}
                              fill="#cbd5e1"
                              stroke="#0f172a"
                              strokeWidth={0.8}
                            />
                            {/* Disjuntor de segurança embutido na parede +Z (lado dos bornes) */}
                            <rect
                              x={cx - 26 * sx}
                              y={cy + baseD / 2 - 8}
                              width={52 * sx}
                              height={5}
                              rx={1}
                              fill="#dc2626"
                              stroke="#f8fafc"
                              strokeWidth={0.6}
                            />
                            {/* Borne Positivo (+) laranja à frente-esquerda (du = -62, dv = +140) */}
                            <rect
                              x={cx - 62 * sx - 25 * sx}
                              y={cy + 140 * sz - 25 * sz}
                              width={50 * sx}
                              height={50 * sz}
                              rx={4}
                              fill="#f95716"
                              stroke="#fed7aa"
                              strokeWidth={1.2}
                            />
                            <text
                              x={cx - 62 * sx}
                              y={cy + 140 * sz + 7}
                              textAnchor="middle"
                              fill="#ffffff"
                              fontSize={22}
                              fontWeight={900}
                            >
                              +
                            </text>
                            {/* Borne Negativo (-) preto ao lado (du = -62, dv = +68) */}
                            <rect
                              x={cx - 62 * sx - 25 * sx}
                              y={cy + 68 * sz - 25 * sz}
                              width={50 * sx}
                              height={50 * sz}
                              rx={4}
                              fill="#18181b"
                              stroke="#94a3b8"
                              strokeWidth={1.4}
                            />
                            <text
                              x={cx - 62 * sx}
                              y={cy + 68 * sz + 7}
                              textAnchor="middle"
                              fill="#ffffff"
                              fontSize={24}
                              fontWeight={900}
                            >
                              −
                            </text>
                            {/* Tela Touch JK Smart BMS 4.3" (du = -64, dv = -48) */}
                            <rect
                              x={cx - 64 * sx - 44 * sx}
                              y={cy - 48 * sz - 69 * sz}
                              width={88 * sx}
                              height={138 * sz}
                              rx={4}
                              fill="#111317"
                              stroke="#475569"
                              strokeWidth={1.2}
                            />
                            <rect
                              x={cx - 64 * sx - 28 * sx}
                              y={cy - 48 * sz - 48 * sz}
                              width={56 * sx}
                              height={96 * sz}
                              rx={2}
                              fill="#1d4ed8"
                              stroke="#38bdf8"
                              strokeWidth={1.2}
                            />
                            <text
                              x={cx - 64 * sx}
                              y={cy - 48 * sz + 4}
                              textAnchor="middle"
                              fill="#e0f2fe"
                              fontSize={10}
                              fontWeight={800}
                            >
                              JK 4.3&quot;
                            </text>
                            {/* Botão power metálico com anel LED (du = -96, dv = -150) */}
                            <circle
                              cx={cx - 96 * sx}
                              cy={cy - 150 * sz}
                              r={11}
                              fill="#cbd5e1"
                              stroke="#0f172a"
                              strokeWidth={1.2}
                            />
                            <circle
                              cx={cx - 96 * sx}
                              cy={cy - 150 * sz}
                              r={7.5}
                              fill="none"
                              stroke="#38bdf8"
                              strokeWidth={1.8}
                            />
                            {/* Indicação frontal KINGBO na metade traseira livre da tampa */}
                            <text
                              x={cx + 56 * sx}
                              y={cy + 4}
                              textAnchor="middle"
                              fill="#58c92c"
                              fontSize={13}
                              fontWeight={900}
                            >
                              KINGBO
                            </text>
                          </g>
                        );
                      })()}
                      {/* Desenho técnico fiel dos 4 modelos predefinidos de Barramento */}
                      {(item.id === 'busbar_pos' || item.id === 'busbar_neg') && (() => {
                        const preset = getBusbarPreset({
                          presetId: item.presetId,
                          termCount: item.busbarTermCount,
                          studSize: item.busbarStudSize,
                        });
                        const isPos = item.id === 'busbar_pos';
                        const baseFill = isPos ? '#dc2626' : '#181a1e';
                        const rotDeg = Number(item.rotationDeg || 0);
                        const bw = preset.dimensionsMm.width;
                        const bh = preset.dimensionsMm.height;
                        const holeOff = preset.mountingHoleSpacingMm / 2;

                        return (
                          <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
                            {preset.style === 'heavy_duty_studs' && (() => {
                              const plateW = bw - 44;
                              const studSpan = plateW - 22;
                              const pitch = preset.studCount > 1 ? studSpan / (preset.studCount - 1) : 0;
                              return (
                                <>
                                  {/* 2 furos de fixação nas extremidades arredondadas */}
                                  <circle cx={cx - holeOff} cy={cy} r={4.2} fill="#090b0e" stroke="#cbd5e1" strokeWidth={0.9} />
                                  <circle cx={cx + holeOff} cy={cy} r={4.2} fill="#090b0e" stroke="#cbd5e1" strokeWidth={0.9} />
                                  {/* Barra de cobre estanhado + contorno translúcido da tampa */}
                                  <rect x={cx - plateW / 2} y={cy - 10} width={plateW} height={20} rx={10} fill="#e2e8f0" stroke="#64748b" strokeWidth={1} />
                                  <rect x={cx - (plateW + 4) / 2} y={cy - 12} width={plateW + 4} height={24} rx={12} fill="none" stroke="rgba(241,245,249,0.65)" strokeWidth={1.1} strokeDasharray="4 2" />
                                  {/* Prisioneiros M8 inox + 2 porcas pretas isolantes nas pontas */}
                                  {Array.from({ length: preset.studCount }).map((_, idx) => {
                                    const sx = cx - studSpan / 2 + idx * pitch;
                                    const isOuter = idx === 0 || idx === preset.studCount - 1;
                                    return (
                                      <g key={`hd_s_${idx}`}>
                                        <circle cx={sx} cy={cy} r={7.2} fill="#cbd5e1" stroke="#334155" strokeWidth={0.8} />
                                        <circle cx={sx} cy={cy} r={isOuter ? 6.2 : 3.8} fill={isOuter ? '#111317' : '#f8fafc'} stroke={isOuter ? '#475569' : '#334155'} strokeWidth={0.8} />
                                      </g>
                                    );
                                  })}
                                </>
                              );
                            })()}
                            {preset.style === 'hybrid_stud_screw' && (
                              <>
                                {/* 2 furos de fixação nas pontas */}
                                <circle cx={cx - holeOff} cy={cy} r={3.8} fill="#090b0e" stroke="#94a3b8" strokeWidth={0.8} />
                                <circle cx={cx + holeOff} cy={cy} r={3.8} fill="#090b0e" stroke="#94a3b8" strokeWidth={0.8} />
                                {/* Tira condutora central */}
                                <rect x={cx - 57} y={cy - 7.5} width={114} height={15} rx={1.5} fill="#e2e8f0" stroke="#64748b" strokeWidth={0.9} />
                                {/* 2 prisioneiros M6 externos c/ porcas cegas pretas */}
                                {[-49, 49].map((ox) => (
                                  <g key={`hy_m6_${ox}`}>
                                    <circle cx={cx + ox} cy={cy} r={6.0} fill="#111317" stroke="#94a3b8" strokeWidth={0.9} />
                                    <circle cx={cx + ox} cy={cy} r={2.8} fill="#334155" />
                                  </g>
                                ))}
                                {/* 6 parafusos M4 internos Phillips */}
                                {Array.from({ length: 6 }).map((_, idx) => {
                                  const sx = cx - 32.5 + idx * 13;
                                  return (
                                    <g key={`hy_m4_${idx}`}>
                                      <circle cx={sx} cy={cy} r={3.8} fill="#f1f5f9" stroke="#334155" strokeWidth={0.7} />
                                      <line x1={sx - 2.2} y1={cy} x2={sx + 2.2} y2={cy} stroke="#0f172a" strokeWidth={0.9} />
                                      <line x1={sx} y1={cy - 2.2} x2={sx} y2={cy + 2.2} stroke="#0f172a" strokeWidth={0.9} />
                                    </g>
                                  );
                                })}
                              </>
                            )}
                            {preset.style === 'single_post' && (
                              <>
                                {/* Base em cruz: abas verticais + corpo stadium horizontal */}
                                <rect x={cx - 9} y={cy - bh / 2} width={18} height={bh} rx={9} fill={baseFill} stroke={isSel ? '#38bdf8' : '#94a3b8'} strokeWidth={1.3} />
                                <rect x={cx - bw / 2} y={cy - 12} width={bw} height={24} rx={12} fill={baseFill} stroke={isSel ? '#38bdf8' : '#94a3b8'} strokeWidth={1.3} />
                                {/* 2 furos de fixação nas abas verticais */}
                                <circle cx={cx} cy={cy - holeOff} r={3.2} fill="#090b0e" stroke="#cbd5e1" strokeWidth={0.8} />
                                <circle cx={cx} cy={cy + holeOff} r={3.2} fill="#090b0e" stroke="#cbd5e1" strokeWidth={0.8} />
                                {/* 2 furos de alívio nas pontas */}
                                <circle cx={cx - 15.5} cy={cy} r={3.4} fill="#090b0e" stroke="#475569" strokeWidth={0.7} />
                                <circle cx={cx + 15.5} cy={cy} r={3.4} fill="#090b0e" stroke="#475569" strokeWidth={0.7} />
                                {/* Prisioneiro central M8 pesado */}
                                <circle cx={cx} cy={cy} r={8.0} fill="#cbd5e1" stroke="#334155" strokeWidth={0.9} />
                                <circle cx={cx} cy={cy} r={4.2} fill="#f8fafc" stroke="#334155" strokeWidth={0.8} />
                              </>
                            )}
                          </g>
                        );
                      })()}
                      {/* Slots/Saídas reais da caixa de fusíveis em duas fileiras */}
                      {/* Desenho técnico fiel dos modelos predefinidos da Caixa de Fusíveis (6WAY 54×131 / 12WAY 84×163) */}
                      {item.id === 'fuse_box' && (() => {
                        const preset = getFuseBoxPreset(item.presetId || item.fuseWayCount);
                        const is12Way = preset.id === 'fuse_box_12way';
                        const rotDeg = Number(item.rotationDeg || 0);
                        const rowColors = ['#f97316', '#dc2626', '#dc2626', '#2563eb', '#2563eb', '#eab308'];

                        return (
                          <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
                            {/* Trava amarela superior de pressão */}
                            <rect
                              x={cx - (is12Way ? 8 : 6.5)}
                              y={cy - (is12Way ? 79 : 63)}
                              width={is12Way ? 16 : 13}
                              height={is12Way ? 12 : 11}
                              rx={2}
                              fill="#facc15"
                              stroke="#854d0e"
                              strokeWidth={0.8}
                            />

                            {!is12Way ? (
                              <>
                                {/* 2 furos diagonais M4 (35 × 107 mm) */}
                                <circle cx={cx - 17.5} cy={cy - 53.5} r={3.6} fill="#090b0e" stroke="#94a3b8" strokeWidth={0.8} />
                                <circle cx={cx + 17.5} cy={cy + 53.5} r={3.6} fill="#090b0e" stroke="#94a3b8" strokeWidth={0.8} />

                                {/* 1 coluna × 6 fusíveis horizontais ATO/ATC + 6 parafusos #8-32 por lado */}
                                {rowColors.map((colHex, row) => {
                                  const fy = cy - 33 + row * 15;
                                  return (
                                    <g key={`fb6_r${row}`}>
                                      <rect
                                        x={cx - 9.5}
                                        y={fy - 2.8}
                                        width={19}
                                        height={5.6}
                                        rx={1}
                                        fill={colHex}
                                        stroke="#0f172a"
                                        strokeWidth={0.6}
                                      />
                                      <circle cx={cx - 19.5} cy={fy} r={3.2} fill="#e2e8f0" stroke="#334155" strokeWidth={0.7} />
                                      <circle cx={cx + 19.5} cy={fy} r={3.2} fill="#e2e8f0" stroke="#334155" strokeWidth={0.7} />
                                    </g>
                                  );
                                })}
                              </>
                            ) : (
                              <>
                                {/* 4 furos M4 nos cantos (63.5 × 139 mm) */}
                                {[
                                  [-31.75, -69.5],
                                  [31.75, -69.5],
                                  [-31.75, 69.5],
                                  [31.75, 69.5],
                                ].map(([hx, hy], idx) => (
                                  <circle
                                    key={`fb12_h${idx}`}
                                    cx={cx + hx}
                                    cy={cy + hy}
                                    r={3.8}
                                    fill="#090b0e"
                                    stroke="#94a3b8"
                                    strokeWidth={0.8}
                                  />
                                ))}

                                {/* Prisioneiro principal negativo (−) superior #10-32 */}
                                <circle cx={cx} cy={cy - 70} r={6} fill="#cbd5e1" stroke="#0f172a" strokeWidth={0.9} />
                                <text x={cx - 16} y={cy - 67} textAnchor="middle" fill="#e2e8f0" fontSize={9} fontWeight={900}>−</text>
                                <text x={cx + 16} y={cy - 67} textAnchor="middle" fill="#e2e8f0" fontSize={9} fontWeight={900}>−</text>

                                {/* 2 bancos superiores de barramento negativo comum (12 parafusos #8-32) */}
                                <rect x={cx - 35} y={cy - 57} width={21} height={29} rx={1.5} fill="#94a3b8" opacity={0.4} />
                                <rect x={cx + 14} y={cy - 57} width={21} height={29} rx={1.5} fill="#94a3b8" opacity={0.4} />
                                {[-31, -18, 18, 31].map((nx, ci) =>
                                  [-53, -43, -33].map((ny, ri) => (
                                    <circle
                                      key={`fb12_n_${ci}_${ri}`}
                                      cx={cx + nx}
                                      cy={cy + ny}
                                      r={3}
                                      fill="#e2e8f0"
                                      stroke="#334155"
                                      strokeWidth={0.6}
                                    />
                                  ))
                                )}

                                {/* 2 colunas × 6 linhas de fusíveis ATO/ATC + 6 parafusos de saída por lado */}
                                {rowColors.map((colHex, row) => {
                                  const fy = cy - 12 + row * 13;
                                  return (
                                    <g key={`fb12_r${row}`}>
                                      <rect
                                        x={cx - 22}
                                        y={fy - 2.6}
                                        width={19}
                                        height={5.2}
                                        rx={1}
                                        fill={colHex}
                                        stroke="#0f172a"
                                        strokeWidth={0.6}
                                      />
                                      <rect
                                        x={cx + 3}
                                        y={fy - 2.6}
                                        width={19}
                                        height={5.2}
                                        rx={1}
                                        fill={colHex}
                                        stroke="#0f172a"
                                        strokeWidth={0.6}
                                      />
                                      <circle cx={cx - 33.5} cy={fy} r={3.1} fill="#e2e8f0" stroke="#334155" strokeWidth={0.7} />
                                      <circle cx={cx + 33.5} cy={fy} r={3.1} fill="#e2e8f0" stroke="#334155" strokeWidth={0.7} />
                                    </g>
                                  );
                                })}

                                {/* Prisioneiro principal positivo (+) inferior #10-32 */}
                                <circle cx={cx} cy={cy + 70} r={6} fill="#cbd5e1" stroke="#0f172a" strokeWidth={0.9} />
                                <text x={cx - 16} y={cy + 73} textAnchor="middle" fill="#fca5a5" fontSize={9} fontWeight={900}>+</text>
                                <text x={cx + 16} y={cy + 73} textAnchor="middle" fill="#fca5a5" fontSize={9} fontWeight={900}>+</text>
                              </>
                            )}
                          </g>
                        );
                      })()}
                      {/* Desenho técnico fiel da Fonte Spark Usina Smart Connect 150A (360 × 200 mm) */}
                      {item.id === 'usina' && (() => {
                        const rotDeg = Number(item.rotationDeg || 0);
                        return (
                          <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
                            {/* Laterais moldadas em ABS preto + 4 furos M5 de fixação nos cantos */}
                            <rect x={cx - 180} y={cy - 100} width={46} height={200} rx={3} fill="#0e1014" stroke="#334155" strokeWidth={0.9} />
                            <rect x={cx + 134} y={cy - 100} width={46} height={200} rx={3} fill="#0e1014" stroke="#334155" strokeWidth={0.9} />
                            {[
                              [-170, -82],
                              [170, -82],
                              [-170, 82],
                              [170, 82],
                            ].map(([hx, hy], idx) => (
                              <circle key={`us_h_${idx}`} cx={cx + hx} cy={cy + hy} r={3.5} fill="#cbd5e1" stroke="#0f172a" strokeWidth={0.8} />
                            ))}

                            {/* Chave gangorra AC branca (inferior direita) + logo Spark */}
                            <rect x={cx + 148} y={cy + 55} width={18} height={24} rx={2} fill="#05070a" stroke="#475569" strokeWidth={0.8} />
                            <rect x={cx + 151} y={cy + 59} width={12} height={16} rx={1} fill="#e2e8f0" />
                            <text x={cx + 124} y={cy + 78} textAnchor="end" fill="#ef4444" fontSize={14} fontWeight={900} fontStyle="italic">Spark</text>

                            {/* Smart Cooler (traseira esquerda) */}
                            <circle cx={cx - 168} cy={cy - 40} r={14} fill="#05070a" stroke="#475569" strokeWidth={1.1} />
                            <circle cx={cx - 168} cy={cy - 40} r={8} fill="none" stroke="#334155" strokeWidth={0.9} />

                            {/* Bloco duplo DC 35mm² em alumínio usinado (baia frontal esquerda, alinhado ao 3D) */}
                            <rect x={cx - 171} y={cy + 36} width={30} height={44} rx={2} fill="#dbe2ea" stroke="#475569" strokeWidth={1} />
                            <circle cx={cx - 158} cy={cy + 47} r={5.2} fill="#0f172a" stroke="#64748b" strokeWidth={0.8} />
                            <circle cx={cx - 158} cy={cy + 69} r={5.2} fill="#0f172a" stroke="#64748b" strokeWidth={0.8} />

                            {/* Emblema central amarelo USINA / SMART CONNECT + display 14.4 */}
                            <rect x={cx - 68} y={cy - 78} width={136} height={34} rx={6} fill="#facc15" stroke="#e2e8f0" strokeWidth={1.5} />
                            <text x={cx} y={cy - 54} textAnchor="middle" fill="#111827" fontSize={23} fontWeight={900}>USINA</text>
                            <circle cx={cx} cy={cy + 14} r={54} fill="#facc15" stroke="#e2e8f0" strokeWidth={1.8} />
                            <path d={`M ${cx} ${cy + 14} L ${cx - 42} ${cy - 22} A 54 54 0 0 1 ${cx + 42} ${cy - 22} Z`} fill="#121417" />
                            <text x={cx} y={cy - 10} textAnchor="middle" fill="#ef4444" fontSize={14} fontWeight={900} fontStyle="italic">SMART</text>
                            <rect x={cx - 28} y={cy + 22} width={56} height={22} rx={3} fill="#0b111b" stroke="#334155" strokeWidth={1.1} />
                            <text x={cx} y={cy + 37} textAnchor="middle" fill="#e0f2fe" fontSize={14} fontWeight={900} fontFamily="monospace">14.4</text>

                            {/* Selo 150A / 12 VOLTS (inferior esquerdo) */}
                            <text x={cx - 124} y={cy + 60} textAnchor="start" fill="#facc15" fontSize={22} fontWeight={900} fontStyle="italic">150A</text>
                            <rect x={cx - 124} y={cy + 66} width={56} height={14} rx={2} fill="#dc2626" />
                            <text x={cx - 96} y={cy + 76} textAnchor="middle" fill="#ffffff" fontSize={8.5} fontWeight={900}>12 VOLTS</text>
                          </g>
                        );
                      })()}
                      {/* Desenho técnico fiel dos 3 modelos MPPT 60A */}
                      {item.id === 'mppt' && (() => {
                        const preset = getMpptPresetById(item.presetId || activeMpptPresetId);
                        const style =
                          preset.visualStyle ||
                          (preset.id === 'mppt-60a-150v-white'
                            ? 'compact_white_150v'
                            : preset.id === 'fglmvz-mppt-60a-180v'
                              ? 'fglmvz_silver_180v'
                              : 'kingbo_mpk8');
                        const bw = preset.dimensionsMm.width;
                        const bh = preset.dimensionsMm.height;
                        const rotDeg = Number(item.rotationDeg || 0);

                        return (
                          <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
                            {style === 'kingbo_mpk8' && (
                              <>
                                <rect x={cx - bw / 2} y={cy - bh / 2} width={bw} height={bh} rx={2} fill="#14161a" />
                                <rect x={cx - bw / 2 + 12} y={cy - bh / 2} width={bw - 24} height={bh - 35} rx={3} fill="#d4d8de" />
                                <rect x={cx - bw / 2 + 12} y={cy + bh / 2 - 35} width={bw - 24} height={35} rx={2} fill="#111317" />
                                <rect x={cx - 60} y={cy - 86} width={120} height={116} rx={10} fill="#0c0f14" stroke="#f1f5f9" strokeWidth={1.6} />
                                <rect x={cx - 46} y={cy - 64} width={92} height={38} rx={3} fill="#041024" stroke="#64748b" strokeWidth={0.9} />
                                <text x={cx} y={cy - 41} textAnchor="middle" fill="#38bdf8" fontSize={10} fontWeight={900} fontFamily="monospace">42.6V · 38A</text>
                                {[-32, 0, 32].map((dx) => (
                                  <circle key={`kb_b_${dx}`} cx={cx + dx} cy={cy - 6} r={5.5} fill="#e2e8f0" />
                                ))}
                                <text x={cx} y={cy + 18} textAnchor="middle" fill="#f8fafc" fontSize={10} fontWeight={900}>KINGBO</text>
                                <text x={cx} y={cy + 58} textAnchor="middle" fill="#111827" fontSize={11} fontWeight={900}>/// SOLAR</text>
                              </>
                            )}
                            {style === 'compact_white_150v' && (
                              <>
                                <rect x={cx - bw / 2} y={cy - bh / 2} width={bw} height={bh} rx={2} fill="#14161a" />
                                <rect x={cx - bw / 2 + 11} y={cy - bh / 2} width={bw - 22} height={bh - 28} rx={3} fill="#f1f5f9" />
                                <rect x={cx - bw / 2 + 11} y={cy + bh / 2 - 28} width={bw - 22} height={28} rx={2} fill="#111317" />
                                <rect x={cx - 50} y={cy - 78} width={100} height={58} rx={7} fill="#090c10" />
                                <text x={cx - 10} y={cy - 48} textAnchor="middle" fill="#38bdf8" fontSize={9.5} fontWeight={900} fontFamily="monospace">20.7V 9.3A</text>
                                <circle cx={cx + 34} cy={cy - 34} r={7.5} fill="#38bdf8" />
                                <text x={cx + 34} y={cy - 31} textAnchor="middle" fill="#ffffff" fontSize={5.5} fontWeight={800}>Set</text>
                                <text x={cx} y={cy + 18} textAnchor="middle" fill="#111827" fontSize={22} fontWeight={900}>MPPT</text>
                                <text x={cx} y={cy + 36} textAnchor="middle" fill="#1f2937" fontSize={7.5} fontWeight={700}>MAX PV: 150VDC</text>
                              </>
                            )}
                            {style === 'fglmvz_silver_180v' && (
                              <>
                                <rect x={cx - bw / 2} y={cy - bh / 2} width={bw} height={bh} rx={4} fill="#c8ced6" stroke="#14161a" strokeWidth={1.2} />
                                {[-1, 1].map((s) =>
                                  [-76, 76].map((ey) => (
                                    <rect key={`fg_e_${s}_${ey}`} x={s < 0 ? cx - bw / 2 - 1 : cx + bw / 2 - 5} y={cy + ey - 14} width={6} height={28} rx={1.5} fill="#14161a" />
                                  ))
                                )}
                                <path d={`M ${cx - 64} ${cy - 86} Q ${cx} ${cy - 106} ${cx + 64} ${cy - 86} L ${cx + 58} ${cy - 14} Q ${cx + 52} ${cy + 16} ${cx} ${cy + 36} Q ${cx - 52} ${cy + 16} ${cx - 58} ${cy - 14} Z`} fill="#0c0f14" />
                                <rect x={cx - 42} y={cy - 68} width={84} height={54} rx={2} fill="#0a1428" stroke="#94a3b8" strokeWidth={1} />
                                <text x={cx} y={cy - 38} textAnchor="middle" fill="#93c5fd" fontSize={9.5} fontWeight={800}>MPPT-PV</text>
                                <text x={cx} y={cy + 6} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={800}>12V 24V 48V</text>
                                <text x={cx} y={cy + 66} textAnchor="middle" fill="#111827" fontSize={14} fontWeight={900}>MPPT SOLAR</text>
                                <rect x={cx - 66} y={cy + 88} width={132} height={24} rx={2} fill="#111317" />
                                <text x={cx} y={cy + 104} textAnchor="middle" fill="#f8fafc" fontSize={13} fontWeight={900}>FGLMVZ</text>
                              </>
                            )}
                          </g>
                        );
                      })()}
                      {/* Desenho técnico fiel OLYS DC-DC B2B 30A / 60A */}
                      {item.id === 'b2b' && (() => {
                        const preset = getB2bPresetById(item.presetId || activeB2bPresetId);
                        const is60 = preset.chargingAmps >= 60;
                        const bw = preset.dimensionsMm.width;
                        const bh = preset.dimensionsMm.height;
                        const rotDeg = Number(item.rotationDeg || 0);
                        const top = cy - bh / 2;
                        const bodyBottom = cy + bh / 2 - 30;
                        const left = cx - bw / 2;
                        const sx = cx - 3 + 19.5;
                        const stripL = cx - 3;
                        const stripW = 39;
                        const fins = [] as number[];
                        for (let x = cx - 83; x <= stripL - 3; x += 9) fins.push(x);
                        for (let x = stripL + stripW + 3; x <= cx + 83; x += 9) fins.push(x);
                        return (
                          <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
                            <rect x={left} y={top} width={bw} height={bodyBottom - top} fill="#1a1c20" />
                            <rect x={cx - 85} y={top} width={170} height={bodyBottom - top} fill="#14161a" />
                            {fins.map((x) => (
                              <line key={`b2b_fin_${x}`} x1={x} y1={top + 2} x2={x} y2={bodyBottom - 2} stroke="#2b2f36" strokeWidth={2.4} />
                            ))}
                            <rect x={stripL} y={top} width={stripW} height={bodyBottom - top} fill="#16181c" stroke="#2b2f36" strokeWidth={0.6} />
                            {[-1, 1].map((s) => [top + 28, bodyBottom - 28].map((yy) => (
                              <rect key={`b2b_slot_${s}_${yy}`} x={cx + s * 90 - 2.5} y={yy - 6} width={5} height={12} rx={2.5} fill="#050505" />
                            )))}
                            <text transform={`translate(${sx - 6} ${bodyBottom - 38}) rotate(-90)`} fill="#f1f5f9" fontSize={17} fontWeight={900} textAnchor="start">OLYS</text>
                            <text transform={`translate(${sx - 5} ${cy - 20}) rotate(-90)`} fill="#e2e8f0" fontSize={8} fontWeight={800} textAnchor="middle">DC-DC BATTERY CHARGER</text>
                            <text transform={`translate(${sx + 8} ${cy - 20}) rotate(-90)`} fill="#cbd5e1" fontSize={6.5} fontWeight={600} textAnchor="middle">{`B2B: 12V-12V,${is60 ? 60 : 30}A`}</text>
                            {[{ dx: -30, c: '#9f232c' }, { dx: -10, c: '#181a1e' }, { dx: 10, c: '#9f232c' }].map((tm) => (
                              <g key={`b2b_term_${tm.dx}`}>
                                <rect x={cx + tm.dx - 9.5} y={bodyBottom} width={19} height={30} rx={2} fill={tm.c} stroke="#0a0a0a" strokeWidth={0.6} />
                                <circle cx={cx + tm.dx} cy={bodyBottom + 7} r={3} fill="#d1d5db" />
                                <rect x={cx + tm.dx - 4.5} y={bodyBottom + 17} width={9} height={12} rx={is60 ? 4.5 : 1} fill="#e5e7eb" />
                              </g>
                            ))}
                            <rect x={cx + 32} y={bodyBottom + 8} width={26} height={14} rx={1.5} fill="#22c55e" />
                            {[0, 1, 2, 3, 4, 5].map((i) => (
                              <rect key={`b2b_pin_${i}`} x={cx + 34 + i * 4.2} y={bodyBottom + 13} width={3} height={7} fill="#14532d" />
                            ))}
                            <rect x={cx + 36} y={bodyBottom + 1} width={20} height={6} fill="#e11d48" />
                            <rect x={cx + 64} y={bodyBottom + 2} width={12} height={6} fill="#f1f5f9" />
                            <rect x={cx + 64} y={bodyBottom + 16} width={12} height={10} fill="#0a0a0a" />
                            {[28, 36, 44, 52].map((lx, i) => (
                              <circle key={`b2b_led_${lx}`} cx={cx + lx} cy={bodyBottom - 3} r={1.6} fill={['#22c55e', '#facc15', '#22c55e', '#ef4444'][i]} />
                            ))}
                          </g>
                        );
                      })()}
                      {/* Desenho técnico fiel do Conversor DC-DC 100×80×39 mm (furação 70×48 mm · Ø5 mm) */}
                      {item.id === 'dcdc_converter' && (() => {
                        const bw = 80;
                        const bh = 100;
                        const rotDeg = Number(item.rotationDeg || 0);
                        const top = cy - bh / 2;
                        const bottom = cy + bh / 2;
                        const left = cx - bw / 2;
                        const bodyW = 55;
                        const bodyL = cx - bodyW / 2;
                        const fins = Array.from({ length: 11 }, (_, i) => top + 4 + (i * 92) / 10);
                        const bosses: Array<[number, number]> = [
                          [cx, cy - 21.5],
                          [cx, cy + 21.5],
                          [cx - 15.5, cy + 41.5],
                          [cx + 15.5, cy + 41.5],
                        ];
                        const leads = [
                          { dx: -12, c: '#eab308' },
                          { dx: -4, c: '#111827' },
                          { dx: 4, c: '#f8fafc' },
                          { dx: 12, c: '#dc2626' },
                        ];
                        return (
                          <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
                            {/* 4 fios saindo da extremidade inferior (-Y no 3D) */}
                            {leads.map((l) => (
                              <rect
                                key={`dcdc_lead_${l.dx}`}
                                x={cx + l.dx - 1.8}
                                y={bottom}
                                width={3.6}
                                height={12}
                                rx={1}
                                fill={l.c}
                                stroke="#0f172a"
                                strokeWidth={0.5}
                              />
                            ))}
                            {/* Bloco de resina epóxi na saída dos fios */}
                            <rect x={cx - 18} y={bottom - 3} width={36} height={3.5} rx={0.8} fill="#15181c" />
                            {/* Carcaça/abas laterais de alumínio fundido */}
                            <rect x={left} y={top} width={bw} height={bh} rx={3} fill="#9ca3af" stroke="#4b5563" strokeWidth={0.9} />
                            <rect x={bodyL} y={top} width={bodyW} height={bh} rx={1.5} fill="#b0b6bf" stroke="#64748b" strokeWidth={0.7} />
                            {/* 11 aletas transversais */}
                            {fins.map((fy, i) => (
                              <rect key={`dcdc_fin_${i}`} x={bodyL + 1} y={fy - 1.6} width={bodyW - 2} height={3.2} rx={0.5} fill="#cbd5e1" stroke="#475569" strokeWidth={0.5} />
                            ))}
                            {/* 4 pinos de ejeção/moldagem circulares */}
                            {bosses.map(([bx, by], i) => (
                              <circle key={`dcdc_boss_${i}`} cx={bx} cy={by} r={3.4} fill="#d1d5db" stroke="#64748b" strokeWidth={0.7} />
                            ))}
                            {/* 4 furos de montagem Ø5 mm (70 × 48 mm · margens 26 mm) */}
                            {[-35, 35].map((dx) =>
                              [-24, 24].map((dy) => (
                                <g key={`dcdc_hole_${dx}_${dy}`}>
                                  <circle cx={cx + dx} cy={cy + dy} r={3.2} fill="#6b7280" />
                                  <circle cx={cx + dx} cy={cy + dy} r={2.4} fill="#0f172a" stroke="#e2e8f0" strokeWidth={0.7} />
                                </g>
                              ))
                            )}
                          </g>
                        );
                      })()}
                      {/* Desenho técnico fiel do Inversor Spark Usina Connect 2000W / 1000W */}
                      {item.id === 'inverter' && (() => {
                        const preset =
                          inverterPresets.find((p) => p.id === (item.presetId || activeInverterPresetId)) ||
                          inverterPresets[0];
                        const bw = preset?.dimensionsMm.width || 275;
                        const bd = preset?.dimensionsMm.depth || 320;
                        const watts = Math.round(preset?.continuousWatts || 2000);
                        const peak = Math.round(preset?.peakWatts || 4000);
                        const dcV = Math.round(preset?.dcVoltage || 12);
                        const acV = Math.round(preset?.acVoltage || 220);
                        const rotDeg = Number(item.rotationDeg || 0);
                        const left = cx - bw / 2;
                        const top = cy - bd / 2;
                        const bodyTop = top + 11;
                        const bodyBottom = cy + bd / 2 - 11;
                        const bandH = 44;
                        const s = bw / 275;
                        return (
                          <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
                            {/* Borne verde 3 vias + Tomada NBR na borda SAÍDA AC (-Z) */}
                            <rect x={cx - bw * 0.16 - 21 * s} y={top} width={42 * s} height={11} rx={1.5} fill="#22c55e" stroke="#052e16" strokeWidth={0.7} />
                            {[-13, 0, 13].map((ox) => (
                              <rect key={`inv_ac_${ox}`} x={cx - bw * 0.16 + ox * s - 3.5 * s} y={top + 2} width={7 * s} height={6} fill="#090b0e" />
                            ))}
                            <rect x={cx + bw * 0.095 - 20 * s} y={top} width={40 * s} height={11} rx={1.5} fill="#0f1115" stroke="#475569" strokeWidth={0.6} />
                            {/* Bloco acrílico DC (+ / -) na borda ENTRADA (+Z) */}
                            <rect x={cx - 33 * s} y={bodyBottom} width={66 * s} height={11} rx={1.5} fill="#bae6fd" fillOpacity={0.55} stroke="#94a3b8" strokeWidth={0.7} />
                            <circle cx={cx - 19 * s} cy={bodyBottom + 5.5} r={4.5} fill="#d1d5db" stroke="#334155" strokeWidth={0.8} />
                            <circle cx={cx + 19 * s} cy={bodyBottom + 5.5} r={4.5} fill="#d1d5db" stroke="#334155" strokeWidth={0.8} />
                            <circle cx={cx} cy={bodyBottom + 5.5} r={2} fill="#cbd5e1" />
                            {/* Tampa preta fosca */}
                            <rect x={left} y={bodyTop} width={bw} height={bodyBottom - bodyTop} rx={3} fill="#181a1e" stroke="#475569" strokeWidth={1} />
                            {/* 4 parafusos laterais da tampa */}
                            {[-1, 1].map((sx) =>
                              [-0.25, 0.25].map((kz) => (
                                <circle
                                  key={`inv_scr_${sx}_${kz}`}
                                  cx={cx + sx * (bw / 2 - 8)}
                                  cy={cy + kz * (bodyBottom - bodyTop)}
                                  r={3}
                                  fill="#334155"
                                  stroke="#94a3b8"
                                  strokeWidth={0.6}
                                />
                              ))
                            )}
                            {/* Faixa verde/preta USINA INVERTER CONNECT */}
                            <rect x={left + 2} y={cy - bandH / 2} width={bw - 4} height={bandH} fill="#1b1d21" />
                            <rect x={left + 2} y={cy - bandH / 2} width={bw - 4} height={3.5} fill="#16a34a" />
                            <rect x={left + 2} y={cy + bandH / 2 - 3.5} width={bw - 4} height={3.5} fill="#16a34a" />
                            {/* Emblema central */}
                            <circle cx={cx} cy={cy + 3} r={24 * s} fill="#16a34a" />
                            <circle cx={cx} cy={cy + 3} r={19.5 * s} fill="#181a1e" />
                            <circle cx={cx} cy={cy + 3} r={14 * s} fill="#facc15" />
                            <circle cx={cx} cy={cy + 3} r={5 * s} fill="#181a1e" />
                            <rect x={cx - 29 * s} y={cy - bandH / 2 - 11} width={58 * s} height={19} rx={3} fill="#16a34a" />
                            <text x={cx} y={cy - bandH / 2 + 2} textAnchor="middle" fill="#facc15" fontSize={14 * s} fontWeight={900}>USINA</text>
                            <rect x={cx + 8 * s} y={cy - 8} width={34 * s} height={10} rx={2} fill="#16a34a" />
                            <text x={cx + 25 * s} y={cy} textAnchor="middle" fill="#ffffff" fontSize={5.5 * s} fontWeight={800}>INVERTER</text>
                            {/* Badge tensão + ON/OFF + LED Status */}
                            <rect x={left + 8 * s} y={cy - 9} width={40 * s} height={11} rx={2} fill="#16a34a" />
                            <text x={left + 28 * s} y={cy - 1} textAnchor="middle" fill="#ffffff" fontSize={6.5 * s} fontWeight={900}>{`${dcV}V/${acV}V`}</text>
                            <text x={left + 28 * s} y={cy + 12} textAnchor="middle" fill="#ec4899" fontSize={6.5 * s} fontWeight={900} fontStyle="italic">Spark</text>
                            <circle cx={cx - 82 * s} cy={cy - 1} r={6.5 * s} fill="#111317" stroke="#facc15" strokeWidth={1.8} />
                            <circle cx={cx - 63 * s} cy={cy - 1} r={4.2 * s} fill="#22c55e" stroke="#facc15" strokeWidth={1.2} />
                            {/* Potência direita */}
                            <text x={cx + bw / 2 - 8 * s} y={cy + 1} textAnchor="end" fill="#facc15" fontSize={13 * s} fontWeight={900}>{`${watts}W`}</text>
                            <text x={cx + bw / 2 - 8 * s} y={cy + 12} textAnchor="end" fill="#86efac" fontSize={7.5 * s} fontWeight={800}>{`${peak}W PEAK`}</text>
                            {/* Etiquetas de borda */}
                            <text x={cx - bw * 0.16} y={bodyTop + 12} textAnchor="middle" fill="#86efac" fontSize={7 * s} fontWeight={700}>SAÍDA AC (F/F/⏚)</text>
                            <text x={cx} y={bodyBottom - 6} textAnchor="middle" fill="#fde047" fontSize={7 * s} fontWeight={700}>ENTRADA DC (+ / −) · 2× COOLER</text>
                          </g>
                        );
                      })()}
                      <text
                        x={cx}
                        y={
                          item.id === 'busbar_pos' ||
                          item.id === 'busbar_neg' ||
                          item.id === 'fuse_box' ||
                          item.id === 'usina' ||
                          item.id === 'mppt' ||
                          item.id === 'b2b' ||
                          item.id === 'dcdc_converter' ||
                          item.id === 'inverter' ||
                          (item.id === 'battery' && face === 'bottom')
                            ? cy - ch / 2 - 6
                            : cy + 3
                        }
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize={Math.max(9, Math.min(13, cw * 0.16))}
                        fontWeight={800}
                      >
                        {item.id === 'busbar_pos' || item.id === 'busbar_neg'
                          ? (() => {
                              const bb = getBusbarPreset({
                                presetId: item.presetId,
                                termCount: item.busbarTermCount,
                                studSize: item.busbarStudSize,
                              });
                              return `${item.label || meta?.shortName} (${bb.shortName} · ${bb.dimensionsMm.width}×${bb.dimensionsMm.height}mm)`;
                            })()
                          : item.id === 'fuse_box'
                            ? (() => {
                                const fb = getFuseBoxPreset(item.presetId || item.fuseWayCount);
                                return `${item.label || meta?.shortName} (${fb.wayCount}V · ${fb.dimensionsMm.width}×${fb.dimensionsMm.height}mm)`;
                              })()
                            : item.label || meta?.shortName || item.id}
                        {item.mountSide === 'outer' && face !== 'bottom' ? ' [EXT]' : ''}
                      </text>
                    </g>
                  );
                })}

                {/* Fios automáticos 2D renderizados acima dos componentes para evidenciar saída/chegada nos bornes */}
                {autoWireRoutes.map((route) => {
                  const color = WIRE_POLARITY_META[route.polarity].color;
                  const strokeW = Math.max(1.8, Math.min(10.0, getRealWireRadiusMm(route.gaugeMm2) * 1.15));
                  const wps = route.waypoints2d;
                  if (!wps || wps.length < 2) return null;

                  const pStart = wps[0];
                  const pEnd = wps[wps.length - 1];
                  const rStart = unfoldedBoxes.rects[pStart.face];
                  const rEnd = unfoldedBoxes.rects[pEnd.face];

                  if (route.relaxed) {
                    if (!rStart || !rEnd) return null;
                    const x1 = rStart.x + pStart.uMm;
                    const y1 = rStart.y + pStart.vMm;
                    const x2 = rEnd.x + pEnd.uMm;
                    const y2 = rEnd.y + pEnd.vMm;
                    return (
                      <g key={route.id} style={{ pointerEvents: 'none' }}>
                        <line
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke={color}
                          strokeWidth={strokeW}
                          strokeDasharray="10 6"
                          strokeLinecap="round"
                          strokeOpacity={0.85}
                        />
                        <circle cx={x1} cy={y1} r={4} fill={color} stroke="#f8fafc" strokeWidth={1.1} />
                        <circle cx={x2} cy={y2} r={4} fill={color} stroke="#f8fafc" strokeWidth={1.1} />
                      </g>
                    );
                  }

                  // Agrupa trechos contíguos por face + conectores tracejados entre arestas de faces diferentes
                  const faceSegments: Array<{ face: ElectronicMountFace; pts: string[] }> = [];
                  const hingeJumpers: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
                  for (let i = 0; i < wps.length; i++) {
                    const wp = wps[i];
                    const rect = unfoldedBoxes.rects[wp.face];
                    if (!rect) continue;
                    const sx = rect.x + wp.uMm;
                    const sy = rect.y + wp.vMm;
                    const prev = i > 0 ? wps[i - 1] : null;
                    const lastSeg = faceSegments[faceSegments.length - 1];
                    if (!prev || prev.face !== wp.face || !lastSeg) {
                      if (prev && prev.face !== wp.face) {
                        const prevRect = unfoldedBoxes.rects[prev.face];
                        if (prevRect) {
                          hingeJumpers.push({
                            x1: prevRect.x + prev.uMm,
                            y1: prevRect.y + prev.vMm,
                            x2: sx,
                            y2: sy,
                          });
                        }
                      }
                      faceSegments.push({ face: wp.face, pts: [`${sx},${sy}`] });
                    } else {
                      lastSeg.pts.push(`${sx},${sy}`);
                    }
                  }

                  return (
                    <g key={route.id} style={{ pointerEvents: 'none' }}>
                      {faceSegments.map((seg, si) =>
                        seg.pts.length >= 2 ? (
                          <polyline
                            key={`${route.id}_s${si}`}
                            points={seg.pts.join(' ')}
                            fill="none"
                            stroke={color}
                            strokeWidth={strokeW}
                            strokeLinejoin="round"
                            strokeLinecap="round"
                            strokeOpacity={0.92}
                          />
                        ) : null
                      )}
                      {hingeJumpers.map((h, hi) => (
                        <line
                          key={`${route.id}_h${hi}`}
                          x1={h.x1}
                          y1={h.y1}
                          x2={h.x2}
                          y2={h.y2}
                          stroke={color}
                          strokeWidth={Math.max(1.8, strokeW * 0.65)}
                          strokeDasharray="4 4"
                          strokeOpacity={0.62}
                        />
                      ))}
                      {rStart && (
                        <circle
                          cx={rStart.x + pStart.uMm}
                          cy={rStart.y + pStart.vMm}
                          r={3.8}
                          fill={color}
                          stroke="#f8fafc"
                          strokeWidth={1.1}
                        />
                      )}
                      {rEnd && (
                        <circle
                          cx={rEnd.x + pEnd.uMm}
                          cy={rEnd.y + pEnd.vMm}
                          r={3.8}
                          fill={color}
                          stroke="#f8fafc"
                          strokeWidth={1.1}
                        />
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* 3. PREVIEW 3D AO VIVO DO MÓDULO */}
          <div
            style={{
              position: 'relative',
              width: `${preview3dWidth}px`,
              flexShrink: 0,
              minWidth: '220px',
              minHeight: 0,
              borderRight: '1px solid rgba(148, 163, 184, 0.18)',
            }}
          >
            <SidebarResizer
              side="right"
              width={preview3dWidth}
              setWidth={setPreview3dWidth}
              minWidth={220}
              maxWidth={900}
            />
            <Module3DPreview
              key={selectedBox.id}
              box={selectedBox}
              boxWMm={boxDims.wMm}
              boxLMm={boxDims.lMm}
              boxHMm={boxDims.hMm}
              selectedKey={selectedKey}
            />
          </div>

          {/* 4. INSPETOR LATERAL (PARAFUSAMENTO, ROTAÇÃO E FIOS) */}
          <div
            style={{
              position: 'relative',
              width: `${rightPanelWidth}px`,
              flexShrink: 0,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              background: 'rgba(15, 23, 42, 0.88)',
            }}
          >
            <SidebarResizer
              side="right"
              width={rightPanelWidth}
              setWidth={setRightPanelWidth}
              minWidth={210}
              maxWidth={520}
            />
            <div
              style={{
                flex: 1,
                minHeight: 0,
                padding: '10px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                fontSize: '11px',
              }}
            >
            {selectedItem && selectedMeta && selectedUV ? (
              <div
                style={{
                  padding: '9px',
                  borderRadius: '8px',
                  background: 'rgba(2, 6, 23, 0.6)',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ color: '#38bdf8' }}>
                    {selectedMeta.icon} {selectedItem.label || selectedMeta.shortName}
                  </strong>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(getItemKey(selectedItem))}
                    style={{
                      background: 'rgba(239, 68, 68, 0.18)',
                      border: '1px solid rgba(239, 68, 68, 0.45)',
                      color: '#fca5a5',
                      borderRadius: '4px',
                      padding: '2px 6px',
                      fontSize: '10px',
                      cursor: 'pointer',
                    }}
                  >
                    Remover
                  </button>
                </div>

                {MULTI_INSTANCE_IDS.has(selectedItem.id) && (
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '2px', color: '#94a3b8' }}>
                    <span>Identificação / Rótulo:</span>
                    <input
                      type="text"
                      value={selectedItem.label || ''}
                      onChange={(e) => handleUpdateItem(getItemKey(selectedItem), { label: e.target.value })}
                      style={{
                        background: 'rgba(15, 23, 42, 0.9)',
                        color: '#f8fafc',
                        border: '1px solid rgba(148, 163, 184, 0.3)',
                        borderRadius: '4px',
                        padding: '4px 6px',
                        fontSize: '11px',
                      }}
                    />
                  </label>
                )}

                {selectedItem.id === 'inverter' && (() => {
                  const activePreset =
                    inverterPresets.find((p) => p.id === (selectedItem.presetId || activeInverterPresetId)) ||
                    inverterPresets[0];
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ color: '#94a3b8' }}>Modelo do Inversor:</span>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {inverterPresets.map((preset) => {
                          const isAct = activePreset?.id === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                handleUpdateItem(getItemKey(selectedItem), { presetId: preset.id });
                                selectInverterPreset(preset.id);
                              }}
                              style={{
                                padding: '5px 7px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '9.5px',
                                fontWeight: 700,
                                textAlign: 'left',
                                border: isAct ? '1.5px solid #22c55e' : '1px solid rgba(148, 163, 184, 0.3)',
                                background: isAct ? 'rgba(34, 197, 94, 0.2)' : 'rgba(15, 23, 42, 0.9)',
                                color: isAct ? '#86efac' : '#cbd5e1',
                                lineHeight: 1.25,
                              }}
                            >
                              <div>{preset.name}</div>
                              <div style={{ fontSize: '8.5px', opacity: 0.85, fontWeight: 500 }}>
                                {preset.dimensionsMm.depth}×{preset.dimensionsMm.width}×{preset.dimensionsMm.height} mm · {preset.continuousWatts}W (pico {preset.peakWatts}W) · {preset.weightKg.toFixed(2).replace('.', ',')} kg
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {(selectedItem.id === 'busbar_pos' || selectedItem.id === 'busbar_neg') && (() => {
                  const activePreset = getBusbarPreset({
                    presetId: selectedItem.presetId,
                    termCount: selectedItem.busbarTermCount,
                    studSize: selectedItem.busbarStudSize,
                  });
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ color: '#94a3b8' }}>Modelo Predefinido:</span>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                        {BUSBAR_PRESETS.map((preset) => {
                          const isAct = activePreset.id === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() =>
                                handleUpdateItem(getItemKey(selectedItem), {
                                  presetId: preset.id,
                                  busbarTermCount: preset.defaultTermCount,
                                  busbarStudSize: preset.studSize,
                                })
                              }
                              style={{
                                padding: '5px 4px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '9.5px',
                                fontWeight: 700,
                                textAlign: 'center',
                                border: isAct
                                  ? '1.5px solid #34d399'
                                  : '1px solid rgba(148, 163, 184, 0.3)',
                                background: isAct
                                  ? 'rgba(52, 211, 153, 0.22)'
                                  : 'rgba(15, 23, 42, 0.9)',
                                color: isAct ? '#a7f3d0' : '#cbd5e1',
                                lineHeight: 1.25,
                              }}
                            >
                              <div>{preset.shortName}</div>
                              <div style={{ fontSize: '8px', opacity: 0.85 }}>
                                {preset.dimensionsMm.width}×{preset.dimensionsMm.height}mm
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <div
                        style={{
                          padding: '4px 6px',
                          borderRadius: '4px',
                          background: 'rgba(15, 23, 42, 0.7)',
                          color: '#94a3b8',
                          fontSize: '9px',
                          lineHeight: 1.35,
                        }}
                      >
                        {activePreset.dimensionsMm.width} × {activePreset.dimensionsMm.height} × {activePreset.dimensionsMm.depth} mm ·{' '}
                        {activePreset.maxAmps}A · Furos {activePreset.mountingHoleSpacingMm} mm ·{' '}
                        {activePreset.weightKg.toFixed(2).replace('.', ',')} kg
                      </div>
                    </div>
                  );
                })()}

                {selectedItem.id === 'mppt' && (() => {
                  const activePreset = getMpptPresetById(selectedItem.presetId || activeMpptPresetId);
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ color: '#94a3b8' }}>Modelo do MPPT:</span>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {mpptPresets.map((preset) => {
                          const isAct = activePreset.id === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                handleUpdateItem(getItemKey(selectedItem), {
                                  presetId: preset.id,
                                });
                                selectMpptPreset(preset.id);
                              }}
                              style={{
                                padding: '5px 7px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '9.5px',
                                fontWeight: 700,
                                textAlign: 'left',
                                border: isAct
                                  ? '1.5px solid #10b981'
                                  : '1px solid rgba(148, 163, 184, 0.3)',
                                background: isAct
                                  ? 'rgba(16, 185, 129, 0.2)'
                                  : 'rgba(15, 23, 42, 0.9)',
                                color: isAct ? '#a7f3d0' : '#cbd5e1',
                                lineHeight: 1.25,
                              }}
                            >
                              <div>{preset.name}</div>
                              <div style={{ fontSize: '8.5px', opacity: 0.85, fontWeight: 500 }}>
                                {preset.dimensionsMm.width}×{preset.dimensionsMm.height}×{preset.dimensionsMm.depth} mm · {preset.maxPvVoltage}Vdc · {preset.weightKg.toFixed(2).replace('.', ',')} kg
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {selectedItem.id === 'b2b' && (() => {
                  const activePreset = getB2bPresetById(selectedItem.presetId || activeB2bPresetId);
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ color: '#94a3b8' }}>Modelo do B2B:</span>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                        {b2bPresets.map((preset) => {
                          const isAct = activePreset.id === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                handleUpdateItem(getItemKey(selectedItem), { presetId: preset.id });
                                selectB2bPreset(preset.id);
                              }}
                              style={{
                                padding: '5px 7px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '9.5px',
                                fontWeight: 700,
                                textAlign: 'left',
                                border: isAct ? '1.5px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.3)',
                                background: isAct ? 'rgba(56, 189, 248, 0.2)' : 'rgba(15, 23, 42, 0.9)',
                                color: isAct ? '#bae6fd' : '#cbd5e1',
                                lineHeight: 1.25,
                              }}
                            >
                              <div>OLYS {preset.chargingAmps}A</div>
                              <div style={{ fontSize: '8.5px', opacity: 0.85, fontWeight: 500 }}>
                                {preset.dimensionsMm.width}×{preset.dimensionsMm.height}×{preset.dimensionsMm.depth} mm · {preset.weightKg.toFixed(1).replace('.', ',')} kg
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {selectedItem.id === 'fuse_box' && (() => {
                  const activePreset = getFuseBoxPreset(selectedItem.presetId || selectedItem.fuseWayCount);
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ color: '#94a3b8' }}>Modelo Predefinido:</span>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                        {FUSE_BOX_PRESETS.map((preset) => {
                          const isAct = activePreset.id === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() =>
                                handleUpdateItem(getItemKey(selectedItem), {
                                  presetId: preset.id,
                                  fuseWayCount: preset.wayCount,
                                })
                              }
                              style={{
                                padding: '5px 4px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '10px',
                                fontWeight: 700,
                                textAlign: 'center',
                                border: isAct
                                  ? '1.5px solid #fbbf24'
                                  : '1px solid rgba(148, 163, 184, 0.3)',
                                background: isAct
                                  ? 'rgba(251, 191, 36, 0.22)'
                                  : 'rgba(15, 23, 42, 0.9)',
                                color: isAct ? '#fef08a' : '#cbd5e1',
                                lineHeight: 1.25,
                              }}
                            >
                              <div>{preset.wayCount} Vias</div>
                              <div style={{ fontSize: '8.5px', opacity: 0.85 }}>
                                {preset.dimensionsMm.width}×{preset.dimensionsMm.height}mm
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <div
                        style={{
                          padding: '4px 6px',
                          borderRadius: '4px',
                          background: 'rgba(15, 23, 42, 0.7)',
                          color: '#94a3b8',
                          fontSize: '9px',
                          lineHeight: 1.35,
                        }}
                      >
                        {activePreset.dimensionsMm.width} × {activePreset.dimensionsMm.height} × {activePreset.dimensionsMm.depth} mm ·{' '}
                        {activePreset.mountingHolesMm.count} furos M4 ({activePreset.mountingHolesMm.dx}×{activePreset.mountingHolesMm.dy}) ·{' '}
                        {activePreset.weightKg.toFixed(2).replace('.', ',')} kg
                      </div>
                    </div>
                  );
                })()}

                <label style={{ display: 'flex', flexDirection: 'column', gap: '2px', color: '#94a3b8' }}>
                  <span>Parede de Fixação (Parafusamento):</span>
                  <select
                    value={selectedItem.mountFace}
                    onChange={(e) =>
                      handleUpdateItem(getItemKey(selectedItem), {
                        mountFace: e.target.value as ElectronicMountFace,
                        wallUMm: undefined,
                        wallVMm: undefined,
                      })
                    }
                    style={{
                      background: 'rgba(15, 23, 42, 0.9)',
                      color: '#f8fafc',
                      border: '1px solid rgba(148, 163, 184, 0.3)',
                      borderRadius: '4px',
                      padding: '4px 6px',
                      fontSize: '11px',
                    }}
                  >
                    {selectedMeta.allowedFaces.map((f) => (
                      <option key={f} value={f}>
                        {FACE_LABELS[f]}
                      </option>
                    ))}
                  </select>
                </label>

                {selectedItem.mountFace !== 'bottom' &&
                  selectedItem.id !== 'battery' &&
                  selectedItem.id !== 'fridge' && (
                    <div>
                      <div style={{ color: '#94a3b8', marginBottom: '4px' }}>
                        Lado da Chapa (Instalação):
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                        {(
                          [
                            { id: 'inner', label: '📥 Por dentro' },
                            { id: 'outer', label: '📤 Por fora' },
                          ] as const
                        ).map((opt) => {
                          const isAct = (selectedItem.mountSide || 'inner') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                handleUpdateItem(getItemKey(selectedItem), {
                                  mountSide: opt.id,
                                })
                              }
                              style={{
                                padding: '4px 6px',
                                borderRadius: '4px',
                                border: isAct
                                  ? opt.id === 'outer'
                                    ? '1px solid #f97316'
                                    : '1px solid #38bdf8'
                                  : '1px solid rgba(148, 163, 184, 0.25)',
                                background: isAct
                                  ? opt.id === 'outer'
                                    ? 'rgba(249, 115, 22, 0.22)'
                                    : 'rgba(56, 189, 248, 0.22)'
                                  : 'rgba(30, 41, 59, 0.6)',
                                color: isAct
                                  ? opt.id === 'outer'
                                    ? '#fdba74'
                                    : '#7dd3fc'
                                  : '#cbd5e1',
                                fontWeight: 700,
                                fontSize: '10.5px',
                                cursor: 'pointer',
                              }}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                <div>
                  <div style={{ color: '#94a3b8', marginBottom: '4px' }}>
                    Rotação / Lado dos Bornes & Parafusos:
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                    {[0, 90, 180, 270].map((deg) => {
                      const act = (selectedItem.rotationDeg || 0) === deg;
                      return (
                        <button
                          key={deg}
                          type="button"
                          onClick={() => handleUpdateItem(getItemKey(selectedItem), { rotationDeg: deg })}
                          style={{
                            padding: '4px',
                            borderRadius: '4px',
                            border: act ? '1px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.25)',
                            background: act ? 'rgba(56, 189, 248, 0.22)' : 'rgba(30, 41, 59, 0.6)',
                            color: act ? '#7dd3fc' : '#cbd5e1',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {deg}°
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <label style={{ color: '#94a3b8' }}>
                    Pos. Horizontal (mm)
                    <input
                      type="number"
                      step={5}
                      value={selectedUV.u}
                      onChange={(e) =>
                        handleUpdateItem(getItemKey(selectedItem), {
                          wallUMm: Number(e.target.value) || 0,
                        })
                      }
                      style={{
                        width: '100%',
                        marginTop: '2px',
                        background: 'rgba(15, 23, 42, 0.9)',
                        color: '#fbbf24',
                        border: '1px solid rgba(148, 163, 184, 0.3)',
                        borderRadius: '4px',
                        padding: '3px 6px',
                      }}
                    />
                  </label>
                  <label style={{ color: '#94a3b8' }}>
                    Pos. Vertical (mm)
                    <input
                      type="number"
                      step={5}
                      value={selectedUV.v}
                      onChange={(e) =>
                        handleUpdateItem(getItemKey(selectedItem), {
                          wallVMm: Number(e.target.value) || 0,
                        })
                      }
                      style={{
                        width: '100%',
                        marginTop: '2px',
                        background: 'rgba(15, 23, 42, 0.9)',
                        color: '#fbbf24',
                        border: '1px solid rgba(148, 163, 184, 0.3)',
                        borderRadius: '4px',
                        padding: '3px 6px',
                      }}
                    />
                  </label>
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: '10px',
                  borderRadius: '8px',
                  background: 'rgba(2, 6, 23, 0.45)',
                  border: '1px dashed rgba(148, 163, 184, 0.25)',
                  color: '#94a3b8',
                  fontSize: '10.5px',
                  lineHeight: 1.45,
                }}
              >
                Clique em um componente no mapa 2D para arrastar na parede, girar o lado dos parafusos/bornes ou ligar fios até os barramentos e saídas de fio.
              </div>
            )}

            {/* Lista de Todos os Componentes Instalados no Módulo */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#38bdf8' }}>
                📦 Instalados neste Módulo ({selectedBox.electronics?.length || 0})
              </div>
              {(selectedBox.electronics || []).length === 0 ? (
                <div style={{ fontSize: '10px', color: '#64748b' }}>
                  Nenhum componente instalado ainda neste módulo.
                </div>
              ) : (
                (selectedBox.electronics || []).map((it) => {
                  const k = getItemKey(it);
                  const meta = ELECTRONIC_COMPONENTS_CATALOG[it.id];
                  const isSel = selectedKey === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSelectedKey(k)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px',
                        padding: '5px 7px',
                        borderRadius: '5px',
                        border: isSel ? '1px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.2)',
                        background: isSel ? 'rgba(56, 189, 248, 0.18)' : 'rgba(30, 41, 59, 0.5)',
                        color: '#f8fafc',
                        fontSize: '10px',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span>
                        {meta?.icon} {it.label || meta?.shortName || it.id}
                        {it.mountSide === 'outer' && it.mountFace !== 'bottom' ? ' [EXT]' : ''}
                      </span>
                      <span style={{ color: FACE_COLORS[it.mountFace || 'bottom'], fontWeight: 700 }}>
                        {FACE_LABELS[it.mountFace || 'bottom']}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Lista de Fios Automáticos (sincronizados com 6. Elétrica) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#38bdf8' }}>
                ⚡ Fios Automáticos do Módulo ({autoWireRoutes.length})
              </div>
              {autoWireRoutes.length === 0 ? (
                <div style={{ fontSize: '10px', color: '#64748b', lineHeight: 1.4 }}>
                  Nenhuma ligação de 6. Elétrica possui as duas pontas neste módulo ainda. Adicione os componentes conectados aqui para gerar os cabos automaticamente.
                </div>
              ) : (
                autoWireRoutes.map((r) => {
                  const fromIt = (selectedBox.electronics || []).find((e) => getItemKey(e) === r.fromKey);
                  const toIt = (selectedBox.electronics || []).find((e) => getItemKey(e) === r.toKey);
                  const fromName = fromIt?.label || (fromIt && ELECTRONIC_COMPONENTS_CATALOG[fromIt.id]?.shortName) || r.fromKey;
                  const toName = toIt?.label || (toIt && ELECTRONIC_COMPONENTS_CATALOG[toIt.id]?.shortName) || r.toKey;
                  const lenText = r.lengthMm
                    ? r.lengthMm >= 1000
                      ? `${(r.lengthMm / 1000).toFixed(2).replace('.', ',')} m`
                      : `${r.lengthMm} mm`
                    : '';
                  return (
                    <div
                      key={r.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px',
                        padding: '5px 7px',
                        borderRadius: '5px',
                        background: 'rgba(30, 41, 59, 0.6)',
                        borderLeft: `3px solid ${WIRE_POLARITY_META[r.polarity].color}`,
                        fontSize: '10px',
                      }}
                    >
                      <span style={{ color: '#e2e8f0', fontWeight: 600 }}>
                        {fromName} → {toName}
                      </span>
                      <span style={{ color: '#94a3b8', fontSize: '9.5px', display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
                        <span>
                          {r.gaugeMm2 || 10}mm²{lenText ? ` · ${lenText}` : ''}
                        </span>
                        <span
                          style={{
                            color: r.relaxed ? '#fde047' : '#7dd3fc',
                            fontWeight: 700,
                          }}
                        >
                          {r.relaxed ? 'Direto' : 'Parede'}
                        </span>
                      </span>
                    </div>
                  );
                })
              )}
            </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
