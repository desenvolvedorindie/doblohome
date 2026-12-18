import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { dbGet } from '../../data/db';
import {
  ELECTRONIC_COMPONENTS_CATALOG,
  ElectronicComponentId,
  ElectronicMountFace,
  InstalledElectronicItem,
  InstalledWireRoute,
} from '../../types';
import { getBoxThickness, PLYWOOD_THICKNESS } from '../../three/boxes/BoxGeometryHelpers';
import { Module3DPreview } from './Module3DPreview';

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
    fuseWayCount?: number;
  };
}

interface SchematicEdgeLite {
  id: string;
  source: string;
  target: string;
}

interface PaletteEntry {
  entryKey: string;
  compId: ElectronicComponentId;
  displayLabel: string;
  subLabel?: string;
  maxQty: number;
  busbarTermCount?: number;
  busbarStudSize?: 'M4' | 'M5' | 'M6' | 'M8' | 'M10';
  fuseWayCount?: number;
  nodeLabel?: string;
}

function buildConfigKeyForSchematicNode(
  compId: ElectronicComponentId,
  node: SchematicNodeLite
): string {
  const d = node.data;
  if (compId === 'busbar_pos' || compId === 'busbar_neg') {
    const terms = Math.max(2, Math.min(20, Math.round(d?.busbarTermCount || 8)));
    const stud = d?.busbarStudSize || 'M8';
    const lbl = (d?.label || '').trim();
    return `${compId}::${lbl}::${terms}::${stud}::${node.id}`;
  }
  if (compId === 'fuse_box') {
    const ways = Math.max(2, Math.min(24, Math.round(d?.fuseWayCount || 12)));
    const lbl = (d?.label || '').trim();
    return `${compId}::${lbl}::${ways}::${node.id}`;
  }
  return compId;
}

function getItemConfigKey(item: InstalledElectronicItem): string {
  if (item.configKey) return item.configKey;
  if (item.id === 'busbar_pos' || item.id === 'busbar_neg') {
    const terms = Math.max(2, Math.min(20, Math.round(item.busbarTermCount || 8)));
    const stud = item.busbarStudSize || 'M8';
    const lbl = (item.label || '').trim();
    return `${item.id}::${lbl}::${terms}::${stud}`;
  }
  if (item.id === 'fuse_box') {
    const ways = Math.max(2, Math.min(24, Math.round(item.fuseWayCount || 12)));
    const lbl = (item.label || '').trim();
    return `${item.id}::${lbl}::${ways}`;
  }
  return item.id;
}

const BUSBAR_PITCH_MM: Record<'M4' | 'M5' | 'M6' | 'M8' | 'M10', number> = {
  M4: 18,
  M5: 20,
  M6: 24,
  M8: 28,
  M10: 34,
};

const BUSBAR_STUD_RADIUS_MM: Record<'M4' | 'M5' | 'M6' | 'M8' | 'M10', number> = {
  M4: 2.0,
  M5: 2.5,
  M6: 3.0,
  M8: 4.0,
  M10: 5.0,
};

function mapSchematicNodeToComponentId(d?: SchematicNodeLite['data']): ElectronicComponentId | null {
  if (!d || d.isEnabled === false) return null;
  const cat = (d.catalogId || '').toLowerCase();
  const sys = (d.systemKey || '').toLowerCase();
  const kind = (d.kind || '').toLowerCase();
  const label = (d.label || '').toLowerCase();

  if (sys === 'battery' || cat === 'sys_battery') return 'battery';
  if (sys === 'mppt' || cat === 'sys_mppt') return 'mppt';
  if (sys === 'b2b' || cat === 'sys_b2b') return 'b2b';
  if (sys === 'usina' || cat === 'sys_usina') return 'usina';
  if (sys === 'inverter' || cat === 'inverter_2500' || cat === 'sys_inverter') return 'inverter';
  if (sys === 'water_pump' || cat === 'sys_water_pump' || label.includes('seaflo')) return 'seaflo_pump';
  if (cat === 'busbar_pos' || (kind === 'busbar' && label.includes('+'))) return 'busbar_pos';
  if (cat === 'busbar_neg' || (kind === 'busbar' && (label.includes('-') || label.includes('neg')))) return 'busbar_neg';
  if (kind === 'fuse_box' || cat.startsWith('fuse_box')) return 'fuse_box';
  if (kind === 'breaker' || cat.startsWith('breaker')) return 'breaker';
  if (kind === 'inline_fuse' || cat === 'inline_fuse_dc') return 'inline_fuse';
  if (cat === 'battery_switch_dc' || (kind === 'switch' && label.includes('geral'))) return 'battery_switch';
  if (cat === 'switch_12v' || cat === 'relay_12v' || kind === 'switch') return 'switch_12v';
  if (cat === 'dcdc_step_12_19' || label.includes('conversor dc')) return 'dcdc_converter';
  if (cat === 'outlet_usb' || (label.includes('usb') && !label.includes('12v'))) return 'outlet_usb';
  if (cat === 'outlet_12v_usb' || (label.includes('tomada') && label.includes('12v'))) return 'outlet_12v';
  if (cat === 'shunt_monitor' || label.includes('shunt')) return 'shunt_monitor';
  if (label.includes('geladeira') || label.includes('resfri') || label.includes('fridge')) return 'fridge';
  return null;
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
  const { viewMode, internalBoxes, setInternalBoxes, internalGrid, flashToast } = useSolar();

  const [selectedBoxId, setSelectedBoxId] = useState<string>('');
  const [focusedFace, setFocusedFace] = useState<ElectronicMountFace | 'all'>('all');
  const [activeFaceForAdd, setActiveFaceForAdd] = useState<ElectronicMountFace>('rear_wall');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  // Modo de ligação de fios
  const [wireMode, setWireMode] = useState<boolean>(false);
  const [wireSourceKey, setWireSourceKey] = useState<string | null>(null);
  const [wirePolarity, setWirePolarity] = useState<InstalledWireRoute['polarity']>('pos');
  const [wireGaugeMm2, setWireGaugeMm2] = useState<number>(10);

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
    dbGet<{ nodes?: SchematicNodeLite[]; edges?: SchematicEdgeLite[] }>('doblo_electrical_planar_v1').then((saved) => {
      if (!cancelled) {
        setSchematicNodes(saved?.nodes ?? []);
        setSchematicEdges(saved?.edges ?? []);
      }
    });
    return () => {
      cancelled = true;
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
        const terms = Math.max(2, Math.min(20, Math.round(node.data?.busbarTermCount || 8)));
        const stud = node.data?.busbarStudSize || 'M8';
        const connSummary = getConnectedSummary(node.id);
        map.set(entryKey, {
          entryKey,
          compId,
          displayLabel: `${node.data?.label || meta.shortName} (${terms}× ${stud})`,
          subLabel: connSummary,
          maxQty: 1,
          busbarTermCount: terms,
          busbarStudSize: stud,
          nodeLabel: connSummary ? `${node.data?.label || meta.shortName} (${connSummary})` : node.data?.label,
        });
      } else if (compId === 'fuse_box') {
        const ways = Math.max(2, Math.min(24, Math.round(node.data?.fuseWayCount || 12)));
        const rawLbl = (node.data?.label || meta.shortName).trim();
        const hasWaysInLabel = new RegExp(`${ways}\\s*vias`, 'i').test(rawLbl);
        const connSummary = getConnectedSummary(node.id);
        map.set(entryKey, {
          entryKey,
          compId,
          displayLabel: hasWaysInLabel ? rawLbl : `${rawLbl} (${ways} Vias)`,
          subLabel: connSummary,
          maxQty: 1,
          fuseWayCount: ways,
          nodeLabel: connSummary ? `${rawLbl} · ${connSummary}` : rawLbl,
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
    return Array.from(map.values());
  }, [schematicNodes, schematicEdges]);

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
      const count = Math.max(2, Math.min(20, Math.round(item.busbarTermCount || 6)));
      const studSize = item.busbarStudSize || 'M8';
      const pitch = BUSBAR_PITCH_MM[studSize];
      const studR = BUSBAR_STUD_RADIUS_MM[studSize];
      const barW = Math.max(64, (count - 1) * pitch + Math.max(28, studR * 7));
      const baseW = barW + 34;
      const baseH = Math.max(34, Math.max(18, studR * 5.2) + 16);
      const rotDeg = Number(item.rotationDeg || 0);
      const isRot90 = rotDeg === 90 || rotDeg === 270;
      return {
        cw: isRot90 ? baseH : baseW,
        ch: isRot90 ? baseW : baseH,
      };
    }
    if (item.id === 'fuse_box') {
      const ways = Math.max(2, Math.min(24, Math.round(item.fuseWayCount || 12)));
      const cols = Math.max(1, Math.ceil(ways / 2));
      const bodyW = Math.max(88, cols * 17 + 44);
      const bodyH = 85;
      const rotDeg = Number(item.rotationDeg || 0);
      const isRot90 = rotDeg === 90 || rotDeg === 270;
      return {
        cw: isRot90 ? bodyH : bodyW,
        ch: isRot90 ? bodyW : bodyH,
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
      item.id === 'inverter' ||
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
    const gap = 24;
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
          ? `${meta.icon} ${meta.shortName} não está adicionado na aba 5. Elétrica.`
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
      ...(entry?.fuseWayCount ? { fuseWayCount: entry.fuseWayCount } : {}),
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

  if (viewMode !== 'module_wiring') return null;

  const clientToSvgMm = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * unfoldedBoxes.totalW,
      y: ((clientY - rect.top) / rect.height) * unfoldedBoxes.totalH,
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

    // Permite transferir qualquer componente para outra parede ao arrastar sobre o retângulo dela no mapa 2D
    let targetFace: ElectronicMountFace = dragging.face;
    const entries = Object.entries(unfoldedBoxes.rects) as [
      ElectronicMountFace,
      { x: number; y: number; w: number; h: number }
    ][];
    const hit = entries.find(
      ([, r]) =>
        pt.x >= r.x - 8 &&
        pt.x <= r.x + r.w + 8 &&
        pt.y >= r.y - 8 &&
        pt.y <= r.y + r.h + 8
    );
    if (hit) {
      targetFace = hit[0];
    }

    const targetRect = unfoldedBoxes.rects[targetFace];
    if (!targetRect) return;

    const snap = (v: number) => Math.round(v / 5) * 5;
    const { fw, fh } = getFaceSizeMm(targetFace);
    const { cw, ch } = getItemDimsMm({ ...item, mountFace: targetFace });

    const rawU = centerX - targetRect.x;
    const rawV = centerY - targetRect.y;
    const nextU = Math.max(cw / 2, Math.min(fw - cw / 2, snap(rawU)));
    const nextV = Math.max(ch / 2, Math.min(fh - ch / 2, snap(rawV)));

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

  const handleComponentClick = (item: InstalledElectronicItem) => {
    const k = getItemKey(item);
    if (!wireMode) {
      setSelectedKey(k);
      return;
    }
    if (!wireSourceKey) {
      setWireSourceKey(k);
      setSelectedKey(k);
      return;
    }
    if (wireSourceKey === k) {
      setWireSourceKey(null);
      return;
    }
    const newRoute: InstalledWireRoute = {
      id: `wr_${Date.now().toString(36)}`,
      fromKey: wireSourceKey,
      toKey: k,
      polarity: wirePolarity,
      gaugeMm2: wireGaugeMm2,
    };
    updateSelectedBox((b) => {
      if (!b) return b;
      return {
        ...b,
        wireRoutes: [...(b.wireRoutes || []), newRoute],
      };
    });
    setWireSourceKey(null);
    flashToast(`🔌 Fio ${WIRE_POLARITY_META[wirePolarity].label} (${wireGaugeMm2}mm²) conectado!`);
  };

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

          <select
            value={selectedBox?.id || ''}
            onChange={(e) => {
              setSelectedBoxId(e.target.value);
              setSelectedKey(null);
              setWireSourceKey(null);
            }}
            style={{
              background: 'rgba(2, 6, 23, 0.9)',
              color: '#f8fafc',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              borderRadius: '6px',
              padding: '4px 10px',
              fontSize: '11.5px',
              fontWeight: 700,
            }}
          >
            {(internalBoxes || []).flatMap((b) => {
              const opts = [
                <option key={b.id} value={b.id}>
                  📦 {b.name} ({b.electronics?.length || 0} itens · {b.wireRoutes?.length || 0} fios)
                </option>,
              ];
              if (b.upperCabinet) {
                opts.push(
                  <option key={`upper::${b.id}`} value={`upper::${b.id}`}>
                    🗄️ Armário Aéreo — {b.name} ({b.upperCabinetElectronics?.length || 0} itens · {b.upperCabinetWireRoutes?.length || 0} fios)
                  </option>
                );
              }
              return opts;
            })}
          </select>

          {selectedBox && (
            <span style={{ fontSize: '11px', color: '#94a3b8' }}>
              Interno: <strong style={{ color: '#cbd5e1' }}>{boxDims.wInMm} × {boxDims.lInMm} × {boxDims.hInMm} mm</strong>
            </span>
          )}
        </div>

        {/* Ferramenta de Ligação de Fio */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              setWireMode((v) => !v);
              setWireSourceKey(null);
            }}
            style={{
              padding: '5px 11px',
              borderRadius: '6px',
              border: wireMode ? '1px solid #f59e0b' : '1px solid rgba(148, 163, 184, 0.3)',
              background: wireMode ? 'rgba(245, 158, 11, 0.25)' : 'rgba(30, 41, 59, 0.8)',
              color: wireMode ? '#fde68a' : '#e2e8f0',
              fontSize: '11px',
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            {wireMode
              ? wireSourceKey
                ? '🔌 Clique no destino do fio...'
                : '🔌 Modo Ligar Fio (Ativo)'
              : '🔌 Ligar Fio'}
          </button>

          {wireMode && (
            <>
              <select
                value={wirePolarity}
                onChange={(e) => setWirePolarity(e.target.value as InstalledWireRoute['polarity'])}
                style={{
                  background: 'rgba(15, 23, 42, 0.95)',
                  color: WIRE_POLARITY_META[wirePolarity].color,
                  border: '1px solid rgba(148, 163, 184, 0.35)',
                  borderRadius: '6px',
                  padding: '4px 7px',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                <option value="pos">+ Positivo (Vermelho)</option>
                <option value="neg">- Negativo (Preto/Cinza)</option>
                <option value="signal">Sinal / Solar (Amarelo)</option>
                <option value="ac">AC 127/220V (Laranja)</option>
              </select>

              <select
                value={wireGaugeMm2}
                onChange={(e) => setWireGaugeMm2(Number(e.target.value))}
                style={{
                  background: 'rgba(15, 23, 42, 0.95)',
                  color: '#cbd5e1',
                  border: '1px solid rgba(148, 163, 184, 0.35)',
                  borderRadius: '6px',
                  padding: '4px 7px',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                {[1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70].map((g) => (
                  <option key={g} value={g}>
                    {g} mm²
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
      </div>

      {/* ─── CORPO PRINCIPAL: PALETA ESQ | 2D PLANIFICADO | 3D AO VIVO | INSPETOR DIR ─── */}
      {!selectedBox ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
          Nenhum módulo cadastrado na aba 1. Módulos.
        </div>
      ) : (
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'grid',
            gridTemplateColumns: '220px minmax(360px, 1.15fr) minmax(320px, 1fr) 265px',
          }}
        >
          {/* 1. PALETA DE COMPONENTES */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.85)',
              borderRight: '1px solid rgba(148, 163, 184, 0.18)',
              padding: '10px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div>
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
                            ? `Todos os ${ent.maxQty} de 5. Elétrica já instalados em: ${places}`
                            : `${usedQty} de ${ent.maxQty} instalados (vindo de 5. Elétrica) — clique para adicionar`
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

          {/* 2. EDITOR 2D DAS PAREDES (PLANIFICAÇÃO / FACE ÚNICA) */}
          <div
            style={{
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

                {/* Fios 2D entre componentes */}
                {(selectedBox.wireRoutes || []).map((route) => {
                  const fromItem = (selectedBox.electronics || []).find((it) => getItemKey(it) === route.fromKey);
                  const toItem = (selectedBox.electronics || []).find((it) => getItemKey(it) === route.toKey);
                  if (!fromItem || !toItem) return null;
                  const fFace = fromItem.mountFace || 'bottom';
                  const tFace = toItem.mountFace || 'bottom';
                  const fRect = unfoldedBoxes.rects[fFace];
                  const tRect = unfoldedBoxes.rects[tFace];
                  if (!fRect || !tRect) return null;
                  const fUV = resolveItemUV(fromItem);
                  const tUV = resolveItemUV(toItem);
                  const x1 = fRect.x + fUV.u;
                  const y1 = fRect.y + fUV.v;
                  const x2 = tRect.x + tUV.u;
                  const y2 = tRect.y + tUV.v;
                  return (
                    <line
                      key={route.id}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={WIRE_POLARITY_META[route.polarity].color}
                      strokeWidth={4}
                      strokeLinecap="round"
                      strokeOpacity={0.85}
                    />
                  );
                })}

                {/* Componentes instalados */}
                {(selectedBox.electronics || []).map((item) => {
                  const face = item.mountFace || 'bottom';
                  const r = unfoldedBoxes.rects[face];
                  if (!r) return null;
                  const uv = resolveItemUV(item);
                  const { cw, ch } = getItemDimsMm(item);
                  const k = getItemKey(item);
                  const isSel = selectedKey === k;
                  const isWireSrc = wireSourceKey === k;
                  const meta = ELECTRONIC_COMPONENTS_CATALOG[item.id];
                  const cx = r.x + uv.u;
                  const cy = r.y + uv.v;

                  return (
                    <g
                      key={k}
                      style={{ cursor: wireMode ? 'crosshair' : 'grab' }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        if (wireMode) {
                          handleComponentClick(item);
                          return;
                        }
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
                        rx={4}
                        fill={
                          item.id === 'busbar_pos'
                            ? '#7f1d1d'
                            : item.id === 'busbar_neg'
                              ? '#1e293b'
                              : item.id === 'wire_exit'
                                ? '#451a03'
                                : '#0f2942'
                        }
                        stroke={isWireSrc ? '#fbbf24' : isSel ? '#38bdf8' : item.mountSide === 'outer' && face !== 'bottom' ? '#f97316' : '#94a3b8'}
                        strokeWidth={isSel || isWireSrc ? 3 : 1.5}
                        strokeDasharray={item.mountSide === 'outer' && face !== 'bottom' ? '6 3' : undefined}
                      />
                      {/* Indicadores dos 4 parafusos de fixação na parede */}
                      {item.id !== 'wire_exit' &&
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
                      {/* Pinos/Prisioneiros reais do barramento com diâmetro proporcional (M4..M10) */}
                      {(item.id === 'busbar_pos' || item.id === 'busbar_neg') && (() => {
                        const count = Math.max(2, Math.min(20, Math.round(item.busbarTermCount || 6)));
                        const studSize = item.busbarStudSize || 'M8';
                        const pitch = BUSBAR_PITCH_MM[studSize];
                        const studR = Math.max(2.6, BUSBAR_STUD_RADIUS_MM[studSize] * 1.15);
                        const isRot90 = (item.rotationDeg === 90 || item.rotationDeg === 270);
                        const span = (count - 1) * pitch;
                        return Array.from({ length: count }).map((_, pIdx) => {
                          const offset = -span / 2 + pIdx * pitch;
                          const px = isRot90 ? cx : cx + offset;
                          const py = isRot90 ? cy + offset : cy;
                          return (
                            <circle
                              key={`pin_${pIdx}`}
                              cx={px}
                              cy={py}
                              r={studR}
                              fill="#fbbf24"
                              stroke="#0f172a"
                              strokeWidth={1.2}
                            />
                          );
                        });
                      })()}
                      {/* Slots/Saídas reais da caixa de fusíveis em duas fileiras */}
                      {item.id === 'fuse_box' && (() => {
                        const ways = Math.max(2, Math.min(24, Math.round(item.fuseWayCount || 12)));
                        const cols = Math.max(1, Math.ceil(ways / 2));
                        const pitch = 17;
                        const isRot90 = (item.rotationDeg === 90 || item.rotationDeg === 270);
                        const span = (cols - 1) * pitch;
                        const fColors = ['#ef4444', '#3b82f6', '#eab308', '#22c55e', '#f97316', '#a855f7'];
                        return Array.from({ length: ways }).map((_, fIdx) => {
                          const col = fIdx % cols;
                          const isTopRow = fIdx < cols;
                          const along = -span / 2 + col * pitch + (isRot90 ? 0 : 10);
                          const across = isTopRow ? -18 : 18;
                          const fx = isRot90 ? cx + across : cx + along;
                          const fy = isRot90 ? cy + along : cy + across;
                          return (
                            <rect
                              key={`fuse_${fIdx}`}
                              x={fx - 5}
                              y={fy - 7}
                              width={10}
                              height={14}
                              rx={1.5}
                              fill={fColors[fIdx % fColors.length]}
                              stroke="#0f172a"
                              strokeWidth={1}
                            />
                          );
                        });
                      })()}
                      <text
                        x={cx}
                        y={
                          item.id === 'busbar_pos' || item.id === 'busbar_neg' || item.id === 'fuse_box'
                            ? cy - ch / 2 - 4
                            : cy + 3
                        }
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize={Math.max(9, Math.min(13, cw * 0.16))}
                        fontWeight={800}
                      >
                        {item.id === 'busbar_pos' || item.id === 'busbar_neg'
                          ? `${item.label || meta?.shortName} (${Math.max(2, item.busbarTermCount || 6)}× ${item.busbarStudSize || 'M8'})`
                          : item.id === 'fuse_box'
                            ? `${item.label || meta?.shortName} (${Math.max(2, item.fuseWayCount || 12)} Vias)`
                            : item.label || meta?.shortName || item.id}
                        {item.mountSide === 'outer' && face !== 'bottom' ? ' [EXT]' : ''}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* 3. PREVIEW 3D AO VIVO DO MÓDULO */}
          <div style={{ minHeight: 0, borderRight: '1px solid rgba(148, 163, 184, 0.18)' }}>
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
              background: 'rgba(15, 23, 42, 0.88)',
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

                {(selectedItem.id === 'busbar_pos' || selectedItem.id === 'busbar_neg') && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                    <label style={{ color: '#94a3b8' }}>
                      Qtd. de Pinos
                      <input
                        type="number"
                        min={2}
                        max={20}
                        value={selectedItem.busbarTermCount || 6}
                        onChange={(e) =>
                          handleUpdateItem(getItemKey(selectedItem), {
                            busbarTermCount: Math.max(2, Math.min(20, Number(e.target.value) || 6)),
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
                      Parafuso (Rosca)
                      <select
                        value={selectedItem.busbarStudSize || 'M8'}
                        onChange={(e) =>
                          handleUpdateItem(getItemKey(selectedItem), {
                            busbarStudSize: e.target.value as 'M4' | 'M5' | 'M6' | 'M8' | 'M10',
                          })
                        }
                        style={{
                          width: '100%',
                          marginTop: '2px',
                          background: 'rgba(15, 23, 42, 0.9)',
                          color: '#38bdf8',
                          border: '1px solid rgba(148, 163, 184, 0.3)',
                          borderRadius: '4px',
                          padding: '3px 6px',
                        }}
                      >
                        {(['M4', 'M5', 'M6', 'M8', 'M10'] as const).map((sz) => (
                          <option key={sz} value={sz}>
                            {sz}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}

                {selectedItem.id === 'fuse_box' && (
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '2px', color: '#94a3b8' }}>
                    <span>Quantidade de Saídas / Vias:</span>
                    <input
                      type="number"
                      min={2}
                      max={24}
                      value={selectedItem.fuseWayCount || 12}
                      onChange={(e) =>
                        handleUpdateItem(getItemKey(selectedItem), {
                          fuseWayCount: Math.max(2, Math.min(24, Number(e.target.value) || 12)),
                        })
                      }
                      style={{
                        background: 'rgba(15, 23, 42, 0.9)',
                        color: '#fbbf24',
                        border: '1px solid rgba(148, 163, 184, 0.3)',
                        borderRadius: '4px',
                        padding: '3px 6px',
                      }}
                    />
                  </label>
                )}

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

            {/* Lista de Fios Conectados no Módulo */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#f59e0b' }}>
                🔌 Fios Internos do Módulo ({selectedBox.wireRoutes?.length || 0})
              </div>
              {(selectedBox.wireRoutes || []).length === 0 ? (
                <div style={{ fontSize: '10px', color: '#64748b' }}>
                  Use o botão "Ligar Fio" no topo para interligar equipamentos, barramentos e saídas de fio.
                </div>
              ) : (
                (selectedBox.wireRoutes || []).map((r) => {
                  const fromIt = (selectedBox.electronics || []).find((e) => getItemKey(e) === r.fromKey);
                  const toIt = (selectedBox.electronics || []).find((e) => getItemKey(e) === r.toKey);
                  const fromName = fromIt?.label || (fromIt && ELECTRONIC_COMPONENTS_CATALOG[fromIt.id]?.shortName) || r.fromKey;
                  const toName = toIt?.label || (toIt && ELECTRONIC_COMPONENTS_CATALOG[toIt.id]?.shortName) || r.toKey;
                  return (
                    <div
                      key={r.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '6px',
                        padding: '5px 7px',
                        borderRadius: '5px',
                        background: 'rgba(30, 41, 59, 0.6)',
                        borderLeft: `3px solid ${WIRE_POLARITY_META[r.polarity].color}`,
                        fontSize: '10px',
                      }}
                    >
                      <span style={{ color: '#e2e8f0' }}>
                        {fromName} → {toName} ({r.gaugeMm2 || 10}mm²)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedBox((b) =>
                            b ? { ...b, wireRoutes: (b.wireRoutes || []).filter((w) => w.id !== r.id) } : b
                          )
                        }
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#f87171',
                          cursor: 'pointer',
                          fontWeight: 800,
                        }}
                        title="Remover fio"
                      >
                        ✕
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
