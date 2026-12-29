import { useEffect, useMemo, useRef, useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { dbGet } from '../../data/db';
import { getBusbarPreset } from '../../data/busbarPresets';
import { getFuseBoxPreset } from '../../data/fuseBoxPresets';
import {
  ELECTRONIC_COMPONENTS_CATALOG,
  ElectronicComponentId,
  ElectronicMountFace,
  InstalledElectronicItem,
  InstalledWireRoute,
} from '../../types';
import { resolveWiringDragPosition } from '../../utils/moduleWiringDrag';
import {
  computeAutoWireRoutes,
  computeCrossLevelWireRoutes,
  mapSchematicNodeToComponentId,
} from '../../utils/autoWireRouter';
import {
  BoxDimsMm,
  buildUnfoldedRects,
  computeDimsForBox,
  DEFAULT_BOX_DIMS,
  getFaceSizeForDims,
  getItemDimsMmWithPresets,
  resolveItemUVForDims,
  syncEnclosureChildrenForDims,
} from './moduleWiringGeometry';
import {
  buildConfigKeyForSchematicNode,
  FACE_LABELS,
  getItemConfigKey,
  getItemKey,
  MULTI_INSTANCE_IDS,
  PaletteEntry,
  readSavedPanelWidth,
  SchematicEdgeLite,
  SchematicNodeLite,
} from './moduleWiringTypes';

export function useModuleWiringState() {
  const {
    viewMode,
    internalBoxes,
    setInternalBoxes,
    internalGrid,
    flashToast,
    setHoverInfo,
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

  const [selectedBoxId, setSelectedBoxId] = useState<string>(() => {
    try {
      return localStorage.getItem('doblo_wiring_selected_box_id') || '';
    } catch {
      return '';
    }
  });
  const [focusedFace, setFocusedFace] = useState<ElectronicMountFace | 'all'>(() => {
    try {
      return (localStorage.getItem('doblo_wiring_focused_face') as ElectronicMountFace | 'all') || 'all';
    } catch {
      return 'all';
    }
  });
  const [activeFaceForAdd, setActiveFaceForAdd] = useState<ElectronicMountFace>('rear_wall');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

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

  const svgRef = useRef<SVGSVGElement | null>(null);
  const [activePart, setActivePart] = useState<'lower' | 'upper'>(() => {
    try {
      return localStorage.getItem('doblo_wiring_active_part') === 'upper' ? 'upper' : 'lower';
    } catch {
      return 'lower';
    }
  });

  useEffect(() => {
    try {
      if (selectedBoxId) localStorage.setItem('doblo_wiring_selected_box_id', selectedBoxId);
      localStorage.setItem('doblo_wiring_focused_face', focusedFace);
      localStorage.setItem('doblo_wiring_active_part', activePart);
    } catch { /* ignore */ }
  }, [selectedBoxId, focusedFace, activePart]);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [hoveredWireId, setHoveredWireId] = useState<string | null>(null);
  const [zoom2d, setZoom2d] = useState<number>(1);
  const [pan2d, setPan2d] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [panning2d, setPanning2d] = useState<{
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);
  const [dragging, setDragging] = useState<{
    part: 'lower' | 'upper';
    key: string;
    face: ElectronicMountFace;
    grabOffsetX: number;
    grabOffsetY: number;
  } | null>(null);

  useEffect(() => {
    if (viewMode !== 'module_wiring') {
      setHoveredKey(null);
      setHoveredWireId(null);
      setHoverInfo(null);
    }
  }, [viewMode, setHoverInfo]);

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
    const getPeerConnectionLine = (nodeId: string): string | undefined => {
      const inPeers: string[] = [];
      const outPeers: string[] = [];
      for (const e of schematicEdges) {
        if (e.source !== nodeId && e.target !== nodeId) continue;
        const isFrom = e.source === nodeId;
        const peerId = isFrom ? e.target : e.source;
        const peerNode = nodeById.get(peerId);
        const peerRaw = (peerNode?.data?.label || '').trim();
        const peerClean = peerRaw.replace(/\s*\([^)]*\)/g, '').trim() || peerRaw;
        if (!peerClean) continue;
        const target = isFrom ? outPeers : inPeers;
        if (!target.includes(peerClean)) target.push(peerClean);
      }
      if (inPeers.length > 0 && outPeers.length > 0) return `${inPeers.join(', ')} → ${outPeers.join(', ')}`;
      if (inPeers.length > 0) return `← ${inPeers.join(', ')}`;
      if (outPeers.length > 0) return `→ ${outPeers.join(', ')}`;
      return undefined;
    };

    const seqByComp: Record<string, number> = {};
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
      } else if (compId === 'breaker') {
        const breakerSeq = (seqByComp[compId] = (seqByComp[compId] || 0) + 1);
        const ampsRaw = node.data?.breakerAmps || node.data?.amps;
        const amps = ampsRaw && ampsRaw > 0 ? Math.round(ampsRaw) : 0;
        const isAcBreaker = node.data?.catalogId === 'breaker_ac';
        const rawLbl = isAcBreaker ? 'Disjuntor AC' : (node.data?.label || meta.shortName).trim();
        map.set(entryKey, {
          entryKey,
          compId,
          displayLabel: `${rawLbl} #${breakerSeq}${amps > 0 ? ` (${amps}A)` : ''}`,
          subLabel: getPeerConnectionLine(node.id),
          maxQty: 1,
          breakerAmps: amps > 0 ? amps : undefined,
          breakerPoles: node.data?.breakerPoles,
          nodeLabel: `${rawLbl} #${breakerSeq}`,
        });
      } else if (compId === 'switch_12v' || compId === 'outlet_12v' || compId === 'outlet_usb') {
        const seq = (seqByComp[compId] = (seqByComp[compId] || 0) + 1);
        const rawLbl = (node.data?.label || meta.shortName).trim();
        map.set(entryKey, {
          entryKey,
          compId,
          displayLabel: `${rawLbl} #${seq}`,
          subLabel: getPeerConnectionLine(node.id),
          maxQty: 1,
          nodeLabel: `${meta.shortName} #${seq}`,
        });
      } else {
        map.set(entryKey, { entryKey, compId, displayLabel: meta.shortName, maxQty: 1 });
      }
    }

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

    if (!map.has('breaker_enclosure')) {
      const encMeta = ELECTRONIC_COMPONENTS_CATALOG.breaker_enclosure;
      map.set('breaker_enclosure', {
        entryKey: 'breaker_enclosure',
        compId: 'breaker_enclosure',
        displayLabel: encMeta.shortName,
        subLabel: 'Agrupa disjuntores no trilho DIN',
        maxQty: Infinity,
      });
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
    const perNodeKeys: Record<string, string[]> = {};
    for (const cid of ['breaker', 'switch_12v', 'outlet_12v', 'outlet_usb'] as const) {
      perNodeKeys[cid] = schematicNodes
        .filter((n) => mapSchematicNodeToComponentId(n.data) === cid)
        .map((n) => `${cid}::${n.id}`);
    }
    const legacyFallbackIdx: Record<string, number> = {};
    const bumpItem = (item: InstalledElectronicItem, boxName: string) => {
      const cfgKey = getItemConfigKey(item);
      bump(cfgKey, boxName);
      if (cfgKey !== item.id) {
        bump(item.id, boxName);
      } else if (perNodeKeys[item.id]) {
        const keys = perNodeKeys[item.id];
        const m = (item.label || '').match(/#(\d+)/);
        const idx = m ? Number(m[1]) - 1 : (legacyFallbackIdx[item.id] = (legacyFallbackIdx[item.id] ?? 0) + 1) - 1;
        const mappedKey = keys[idx];
        if (mappedKey) bump(mappedKey, boxName);
      }
    };
    for (const b of internalBoxes || []) {
      const elecs = b.electronics || [];
      for (const e of elecs) bumpItem(e, b.name);
      if (b.hasBattery && !elecs.some((e) => e.id === 'battery')) bump('battery', b.name);
      if (b.hasFridge && !elecs.some((e) => e.id === 'fridge')) bump('fridge', b.name);
      if (b.hasWaterJug && !elecs.some((e) => e.id === 'water_jug')) bump('water_jug', b.name);
      if (b.hasSink && !elecs.some((e) => e.id === 'sink')) bump('sink', b.name);
      if (b.hasStove && !elecs.some((e) => e.id === 'stove')) bump('stove', b.name);
      for (const ue of b.upperCabinetElectronics || []) bumpItem(ue, `Armário Aéreo — ${b.name}`);
    }
    return { counts, where };
  }, [internalBoxes, schematicNodes]);

  const rawSelectedBoxId = selectedBoxId.startsWith('upper::')
    ? selectedBoxId.replace(/^upper::/, '')
    : selectedBoxId;

  const baseBox = useMemo(() => {
    if (!internalBoxes || internalBoxes.length === 0) return null;
    const byId = internalBoxes.find((b) => b.id === rawSelectedBoxId);
    if (byId) return byId;
    const withElec = internalBoxes.find((b) => (b.electronics?.length || 0) > 0 || b.hasBattery || b.hasFridge || b.hasWaterJug || b.hasSink || b.hasStove);
    return withElec || internalBoxes[0];
  }, [internalBoxes, rawSelectedBoxId]);

  useEffect(() => {
    if (!baseBox?.upperCabinet && activePart === 'upper') setActivePart('lower');
  }, [baseBox?.id, baseBox?.upperCabinet, activePart]);

  const dedupeElectronics = (list?: InstalledElectronicItem[]) => {
    if (!list || list.length <= 1) return list || [];
    const seen = new Set<string>();
    return list.filter((it) => {
      const k = getItemKey(it);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };

  const lowerBox = useMemo(() => {
    if (!baseBox) return null;
    const cleaned = dedupeElectronics(baseBox.electronics);
    return cleaned.length === (baseBox.electronics?.length || 0) ? baseBox : { ...baseBox, electronics: cleaned };
  }, [baseBox]);

  const upperVirtualBox = useMemo(() => {
    if (!baseBox?.upperCabinet) return null;
    return {
      ...baseBox,
      id: `upper::${baseBox.id}`,
      name: `Armário Aéreo — ${baseBox.name}`,
      hasBattery: false,
      hasFridge: false,
      hasWaterJug: false,
      hasSink: false,
      hasStove: false,
      electronics: dedupeElectronics(baseBox.upperCabinetElectronics),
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
  }, [baseBox]);

  const isUpperSelected = activePart === 'upper' && Boolean(upperVirtualBox);
  const selectedBox = isUpperSelected && upperVirtualBox ? upperVirtualBox : lowerBox;

  useEffect(() => {
    if (!baseBox || viewMode !== 'module_wiring') return;
    const cur = baseBox.electronics || [];
    const additions: InstalledElectronicItem[] = [];
    if (baseBox.hasBattery && !cur.some((e) => e.id === 'battery')) {
      additions.push({ id: 'battery', mountFace: 'bottom', position: 'rear_center', rotationDeg: 0, presetId: baseBox.batteryPresetId });
    }
    if (baseBox.hasFridge && !cur.some((e) => e.id === 'fridge')) {
      additions.push({ id: 'fridge', mountFace: 'bottom', position: 'center', rotationDeg: 0, presetId: baseBox.fridgePresetId });
    }
    if (baseBox.hasWaterJug && !cur.some((e) => e.id === 'water_jug')) {
      additions.push({ id: 'water_jug', mountFace: 'bottom', position: 'center', rotationDeg: 0, presetId: baseBox.waterJugPresetId });
    }
    if (baseBox.hasSink && !cur.some((e) => e.id === 'sink')) {
      additions.push({ id: 'sink', mountFace: 'bottom', position: 'center', rotationDeg: 0, presetId: baseBox.sinkPresetId });
    }
    if (baseBox.hasStove && !cur.some((e) => e.id === 'stove')) {
      additions.push({ id: 'stove', mountFace: 'bottom', position: 'center', rotationDeg: 0, presetId: baseBox.stovePresetId });
    }
    if (additions.length > 0) {
      setInternalBoxes((prev) =>
        prev.map((b) => (b.id === baseBox.id ? { ...b, electronics: [...(b.electronics || []), ...additions] } : b))
      );
    }
  }, [baseBox, viewMode, setInternalBoxes]);

  const lowerDims = useMemo(
    () => (lowerBox ? computeDimsForBox(lowerBox, internalGrid, false) : DEFAULT_BOX_DIMS),
    [lowerBox, internalGrid]
  );

  const upperDims = useMemo(
    () => (upperVirtualBox ? computeDimsForBox(upperVirtualBox, internalGrid, true) : null),
    [upperVirtualBox, internalGrid]
  );

  const upperOffsetMm = useMemo(() => {
    if (!baseBox?.upperCabinet || !upperDims) return { xMm: 0, yMm: 0, zMm: 0 };
    const side =
      baseBox.upperCabinetSides?.[0] ||
      (baseBox.upperCabinetAlign && baseBox.upperCabinetAlign !== 'all' ? baseBox.upperCabinetAlign : 'rear');
    const gapMm = Math.max(0, baseBox.upperCabinetBottomGapMm ?? 0);
    const yMm = lowerDims.hMm / 2 + gapMm + upperDims.hMm / 2;
    const offsetMm = baseBox.upperCabinetOffsetMm ?? 0;
    const depthOffsetMm = baseBox.upperCabinetDepthOffsetMm ?? 0;
    const behindOffsetMm = Math.max(0, baseBox.upperCabinetBehindOffsetMm ?? 0);
    const besideOffsetMm = Math.max(0, baseBox.upperCabinetBesideOffsetMm ?? 0);
    const besideSide = baseBox.upperCabinetBesideSide || 'corridor';
    const posMode = baseBox.upperCabinetPositionMode || 'on_box';
    const transMode = baseBox.upperCabinetTransverseMode || 'on_box';
    const hasTrimFields = baseBox.upperCabinetTrimStartMm !== undefined || baseBox.upperCabinetTrimEndMm !== undefined;
    const isLateral = side === 'left' || side === 'right';

    if (!isLateral) {
      const useTrimMode = transMode === 'on_box' && (hasTrimFields || baseBox.upperCabinetWidthMm === undefined);
      const trimStartMm = transMode === 'on_box' ? Math.max(0, Math.min(lowerDims.wMm - 100, baseBox.upperCabinetTrimStartMm ?? 0)) : 0;
      const trimEndMm = transMode === 'on_box' ? Math.max(0, Math.min(lowerDims.wMm - 100 - trimStartMm, baseBox.upperCabinetTrimEndMm ?? 0)) : 0;
      let xMm = useTrimMode ? (trimStartMm - trimEndMm) / 2 : -lowerDims.wMm / 2 + upperDims.wMm / 2 + offsetMm;
      if (transMode === 'beside_box') {
        xMm = besideSide === 'outer' ? -lowerDims.wMm / 2 - upperDims.wMm / 2 - besideOffsetMm : lowerDims.wMm / 2 + upperDims.wMm / 2 + besideOffsetMm;
      }
      const zMm =
        posMode === 'behind_box'
          ? side === 'rear'
            ? -lowerDims.lMm / 2 - upperDims.lMm / 2 - behindOffsetMm
            : lowerDims.lMm / 2 + upperDims.lMm / 2 + behindOffsetMm
          : side === 'rear'
            ? -lowerDims.lMm / 2 + upperDims.lMm / 2 + depthOffsetMm
            : lowerDims.lMm / 2 - upperDims.lMm / 2 - depthOffsetMm;
      return { xMm, yMm, zMm };
    }

    const useTrimMode = posMode === 'on_box' && (hasTrimFields || baseBox.upperCabinetWidthMm === undefined);
    const trimStartMm = posMode === 'on_box' ? Math.max(0, Math.min(lowerDims.lMm - 100, baseBox.upperCabinetTrimStartMm ?? 0)) : 0;
    const trimEndMm = posMode === 'on_box' ? Math.max(0, Math.min(lowerDims.lMm - 100 - trimStartMm, baseBox.upperCabinetTrimEndMm ?? 0)) : 0;
    let xMm = side === 'left' ? lowerDims.wMm / 2 - upperDims.wMm / 2 - depthOffsetMm : -lowerDims.wMm / 2 + upperDims.wMm / 2 + depthOffsetMm;
    if (transMode === 'beside_box') {
      if (side === 'left') {
        xMm = besideSide === 'outer' ? lowerDims.wMm / 2 + upperDims.wMm / 2 + besideOffsetMm : -lowerDims.wMm / 2 - upperDims.wMm / 2 - besideOffsetMm;
      } else {
        xMm = besideSide === 'outer' ? -lowerDims.wMm / 2 - upperDims.wMm / 2 - besideOffsetMm : lowerDims.wMm / 2 + upperDims.wMm / 2 + besideOffsetMm;
      }
    }
    const zMm =
      posMode === 'behind_box'
        ? -lowerDims.lMm / 2 - upperDims.lMm / 2 - behindOffsetMm
        : useTrimMode
          ? (trimEndMm - trimStartMm) / 2
          : lowerDims.lMm / 2 - upperDims.lMm / 2 - offsetMm;
    return { xMm, yMm, zMm };
  }, [baseBox, lowerDims, upperDims]);

  const boxDims = isUpperSelected && upperDims ? upperDims : lowerDims;
  const getItemDimsMm = (item: InstalledElectronicItem) =>
    getItemDimsMmWithPresets(item, activeMpptPresetId, activeB2bPresetId, inverterPresets, activeInverterPresetId);
  const resolveItemUV = (item: InstalledElectronicItem, dimsOverride?: BoxDimsMm) =>
    resolveItemUVForDims(item, dimsOverride || boxDims, getItemDimsMm);

  const unfoldedLayout = useMemo(() => {
    const low = buildUnfoldedRects(lowerDims, focusedFace);
    if (!upperDims) {
      return {
        totalW: low.totalW,
        totalH: low.totalH,
        lowerRects: low.rects,
        upperRects: null as Partial<Record<ElectronicMountFace, { x: number; y: number; w: number; h: number }>> | null,
        upperHeaderY: null as number | null,
        lowerHeaderY: null as number | null,
        dividerY: null as number | null,
      };
    }
    const upp = buildUnfoldedRects(upperDims, focusedFace);
    const totalW = Math.max(low.totalW, upp.totalW);
    const uppOffX = (totalW - upp.totalW) / 2;
    const lowOffX = (totalW - low.totalW) / 2;
    const upperHeaderY = 22;
    const uppOffY = 30;
    const dividerY = uppOffY + upp.totalH + 18;
    const lowerHeaderY = dividerY + 26;
    const lowOffY = lowerHeaderY + 8;

    const shiftRects = (
      rects: Partial<Record<ElectronicMountFace, { x: number; y: number; w: number; h: number }>>,
      dx: number,
      dy: number
    ) => {
      const out: Partial<Record<ElectronicMountFace, { x: number; y: number; w: number; h: number }>> = {};
      (Object.entries(rects) as [ElectronicMountFace, { x: number; y: number; w: number; h: number }][]).forEach(([k, r]) => {
        out[k] = { x: r.x + dx, y: r.y + dy, w: r.w, h: r.h };
      });
      return out;
    };

    return {
      totalW,
      totalH: lowOffY + low.totalH,
      upperRects: shiftRects(upp.rects, uppOffX, uppOffY),
      lowerRects: shiftRects(low.rects, lowOffX, lowOffY),
      upperHeaderY,
      lowerHeaderY,
      dividerY,
    };
  }, [lowerDims, upperDims, focusedFace]);

  const unfoldedBoxes = { totalW: unfoldedLayout.totalW, totalH: unfoldedLayout.totalH };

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

  const handleAddComponent = (
    compId: ElectronicComponentId,
    entry?: PaletteEntry,
    parentEnclosureKey?: string
  ) => {
    if (!selectedBox) return;
    const isMulti = MULTI_INSTANCE_IDS.has(compId);
    const meta = ELECTRONIC_COMPONENTS_CATALOG[compId];
    const entryKey = entry?.entryKey || compId;
    const maxQty = compId === 'wire_exit' || compId === 'breaker_enclosure' ? Infinity : entry?.maxQty || 0;
    const usedQty = globalUsedByConfig.counts[entryKey] || 0;

    if (compId !== 'wire_exit' && compId !== 'breaker_enclosure' && usedQty >= maxQty) {
      const places = (globalUsedByConfig.where[entryKey] || []).join(', ');
      flashToast(
        maxQty === 0
          ? `${meta.icon} ${meta.shortName} não está adicionado na aba 6. Elétrica.`
          : `✓ Limite atingido: ${usedQty}/${maxQty} de ${entry?.displayLabel || meta.shortName} já instalado em: ${places || 'outro módulo'}.`
      );
      return;
    }

    const targetFace: ElectronicMountFace =
      compId === 'battery' ? 'bottom' : focusedFace !== 'all' ? focusedFace : activeFaceForAdd;
    const { fw, fh } = getFaceSizeForDims(boxDims, targetFace);

    if (!isMulti && (selectedBox.electronics || []).some((e) => e.id === compId)) {
      const existing = selectedBox.electronics!.find((e) => e.id === compId)!;
      setSelectedKey(getItemKey(existing));
      flashToast(`${meta.icon} ${meta.shortName} já está neste módulo — selecionado para ajuste.`);
      return;
    }

    const existingCount = (selectedBox.electronics || []).filter((e) => e.id === compId).length;
    const usedNums = new Set<number>();
    for (const bx of internalBoxes) {
      for (const it of [...(bx.electronics || []), ...(bx.upperCabinetElectronics || [])]) {
        if (it.id !== compId) continue;
        const m = (it.label || '').match(/#(\d+)/);
        if (m) usedNums.add(Number(m[1]));
      }
    }
    let nextNum = 1;
    while (usedNums.has(nextNum)) nextNum += 1;

    const instanceId = isMulti ? `${compId}_${Date.now().toString(36)}_${nextNum}` : undefined;
    const stagger = (existingCount % 4) * 35;
    const effectiveFace: ElectronicMountFace = compId === 'battery' || compId === 'fridge' || compId === 'water_jug' || compId === 'sink' || compId === 'stove' ? 'bottom' : targetFace;

    const newItem: InstalledElectronicItem = {
      id: compId,
      instanceId,
      configKey: entry?.entryKey,
      label: isMulti ? entry?.nodeLabel || `${meta.shortName} #${nextNum}` : undefined,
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
      ...(entry?.breakerAmps ? { breakerAmps: entry.breakerAmps } : {}),
      ...(entry?.breakerPoles ? { breakerPoles: entry.breakerPoles } : {}),
      ...(parentEnclosureKey ? { parentEnclosureKey } : {}),
      ...(compId === 'breaker_enclosure' ? { enclosureWays: 12 } : {}),
    };

    const targetDims = isUpperSelected && upperDims ? upperDims : lowerDims;
    setInternalBoxes((prev) =>
      prev.map((b) => {
        if (baseBox && b.id === baseBox.id) {
          if (isUpperSelected) {
            const baseList = isMulti
              ? b.upperCabinetElectronics || []
              : (b.upperCabinetElectronics || []).filter((e) => e.id !== compId);
            const nextList = [...baseList, newItem];
            return {
              ...b,
              upperCabinetElectronics: parentEnclosureKey
                ? syncEnclosureChildrenForDims(nextList, targetDims, getItemDimsMm)
                : nextList,
            };
          }
          const baseList = isMulti ? b.electronics || [] : (b.electronics || []).filter((e) => e.id !== compId);
          const nextList = [...baseList, newItem];
          return {
            ...b,
            ...(compId === 'fridge' ? { hasFridge: true } : {}),
            ...(compId === 'water_jug' ? { hasWaterJug: true } : {}),
            ...(compId === 'sink' ? { hasSink: true } : {}),
            ...(compId === 'stove' ? { hasStove: true } : {}),
            ...(compId === 'battery' ? { hasBattery: true } : {}),
            electronics: parentEnclosureKey
              ? syncEnclosureChildrenForDims(nextList, targetDims, getItemDimsMm)
              : nextList,
          };
        }
        if (!isMulti) {
          return {
            ...b,
            ...(compId === 'fridge' ? { hasFridge: false } : {}),
            ...(compId === 'water_jug' ? { hasWaterJug: false } : {}),
            ...(compId === 'sink' ? { hasSink: false } : {}),
            ...(compId === 'stove' ? { hasStove: false } : {}),
            ...(compId === 'battery' ? { hasBattery: false } : {}),
            electronics: (b.electronics || []).filter((e) => e.id !== compId),
            upperCabinetElectronics: (b.upperCabinetElectronics || []).filter((e) => e.id !== compId),
          };
        }
        return b;
      })
    );
    if (!parentEnclosureKey) {
      setSelectedKey(instanceId || compId);
    }
    flashToast(`${meta.icon} ${entry?.nodeLabel || meta.shortName} instalado em ${FACE_LABELS[effectiveFace]}!`);
  };

  const handleUpdateItem = (key: string, patch: Partial<InstalledElectronicItem>) => {
    const dimsObj = isUpperSelected && upperDims ? upperDims : lowerDims;
    updateSelectedBox((b) => {
      if (!b) return b;
      const updated = (b.electronics || []).map((it) => (getItemKey(it) === key ? { ...it, ...patch } : it));
      return { ...b, electronics: syncEnclosureChildrenForDims(updated, dimsObj, getItemDimsMm) };
    });
  };

  const handleReorderAttachedBreaker = (encKey: string, bkKey: string, toIndex: number) => {
    const dimsObj = isUpperSelected && upperDims ? upperDims : lowerDims;
    updateSelectedBox((b) => {
      if (!b) return b;
      const list = [...(b.electronics || [])];
      const attachedIndices: number[] = [];
      list.forEach((it, idx) => {
        if (it.id === 'breaker' && it.parentEnclosureKey === encKey) {
          attachedIndices.push(idx);
        }
      });
      const attachedItems = attachedIndices.map((i) => list[i]);
      const fromIndex = attachedItems.findIndex((it) => getItemKey(it) === bkKey);
      if (fromIndex < 0 || toIndex < 0 || toIndex >= attachedItems.length || fromIndex === toIndex) {
        return b;
      }
      const [movedItem] = attachedItems.splice(fromIndex, 1);
      attachedItems.splice(toIndex, 0, movedItem);
      attachedIndices.forEach((origIdx, pos) => {
        list[origIdx] = attachedItems[pos];
      });
      return { ...b, electronics: syncEnclosureChildrenForDims(list, dimsObj, getItemDimsMm) };
    });
  };

  const handleRemoveItem = (key: string) => {
    const dimsObj = isUpperSelected && upperDims ? upperDims : lowerDims;
    updateSelectedBox((b) => {
      if (!b) return b;
      const remaining = (b.electronics || [])
        .filter((it) => getItemKey(it) !== key)
        .map((it) => (it.parentEnclosureKey === key ? { ...it, parentEnclosureKey: undefined } : it));
      return {
        ...b,
        ...(key === 'fridge' ? { hasFridge: false } : {}),
        ...(key === 'water_jug' ? { hasWaterJug: false } : {}),
        ...(key === 'sink' ? { hasSink: false } : {}),
        ...(key === 'stove' ? { hasStove: false } : {}),
        ...(key === 'battery' ? { hasBattery: false } : {}),
        electronics: syncEnclosureChildrenForDims(remaining, dimsObj, getItemDimsMm),
        wireRoutes: (b.wireRoutes || []).filter((r) => r.fromKey !== key && r.toKey !== key),
      };
    });
    if (selectedKey === key) setSelectedKey(null);
  };

  const handleTransferItemPart = (key: string, targetPart: 'lower' | 'upper') => {
    if (!baseBox || !upperVirtualBox || !upperDims) return;
    const currentPart: 'lower' | 'upper' = isUpperSelected ? 'upper' : 'lower';
    if (currentPart === targetPart) return;

    const targetDims = targetPart === 'upper' ? upperDims : lowerDims;
    let moved = false;

    setInternalBoxes((prev) =>
      prev.map((b) => {
        if (b.id !== baseBox.id) return b;
        const srcList = currentPart === 'upper' ? b.upperCabinetElectronics || [] : b.electronics || [];
        const dstList = targetPart === 'upper' ? b.upperCabinetElectronics || [] : b.electronics || [];
        const itemToMove = srcList.find((it) => getItemKey(it) === key);
        if (!itemToMove) return b;

        moved = true;
        const attachedKeys =
          itemToMove.id === 'breaker_enclosure'
            ? new Set(srcList.filter((e) => e.parentEnclosureKey === key).map((e) => getItemKey(e)))
            : new Set<string>();
        const movingKeys = new Set<string>([key, ...attachedKeys]);

        const remainingSrc = srcList
          .filter((it) => !movingKeys.has(getItemKey(it)))
          .map((it) => (it.parentEnclosureKey === key ? { ...it, parentEnclosureKey: undefined } : it));

        const movedItems = srcList
          .filter((it) => movingKeys.has(getItemKey(it)))
          .map((it) => {
            const { fw, fh } = getFaceSizeForDims(targetDims, it.mountFace || 'rear_wall');
            const isMovingChildBreaker = attachedKeys.has(getItemKey(it));
            return {
              ...it,
              parentEnclosureKey: isMovingChildBreaker
                ? it.parentEnclosureKey
                : it.id === 'breaker'
                  ? undefined
                  : it.parentEnclosureKey,
              wallUMm: it.wallUMm !== undefined ? Math.round(Math.max(24, Math.min(fw - 24, it.wallUMm))) : undefined,
              wallVMm: it.wallVMm !== undefined ? Math.round(Math.max(24, Math.min(fh - 24, it.wallVMm))) : undefined,
            };
          });

        const nextLower = targetPart === 'lower' ? [...dstList, ...movedItems] : remainingSrc;
        const nextUpper = targetPart === 'upper' ? [...dstList, ...movedItems] : remainingSrc;

        return {
          ...b,
          electronics: syncEnclosureChildrenForDims(nextLower, lowerDims, getItemDimsMm),
          upperCabinetElectronics: syncEnclosureChildrenForDims(nextUpper, upperDims, getItemDimsMm),
          wireRoutes: (b.wireRoutes || []).filter((r) => !movingKeys.has(r.fromKey) && !movingKeys.has(r.toKey)),
          upperCabinetWireRoutes: (b.upperCabinetWireRoutes || []).filter(
            (r) => !movingKeys.has(r.fromKey) && !movingKeys.has(r.toKey)
          ),
        };
      })
    );

    if (moved) {
      setActivePart(targetPart);
      setSelectedKey(key);
      flashToast(
        targetPart === 'lower'
          ? '⬇️ Componente transferido para a Parte Inferior!'
          : '⬆️ Componente transferido para o Armário Aéreo!'
      );
    }
  };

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
    return {
      x: (clientX - rect.left - (rect.width - renderedW) / 2) / scale,
      y: (clientY - rect.top - (rect.height - renderedH) / 2) / scale,
    };
  };

  useEffect(() => {
    setZoom2d(1);
    setPan2d({ x: 0, y: 0 });
  }, [baseBox?.id, focusedFace]);

  const reset2dView = () => {
    setZoom2d(1);
    setPan2d({ x: 0, y: 0 });
  };

  const apply2dZoom = (factor: number, anchorClientX?: number, anchorClientY?: number) => {
    const nextZoom = Math.min(8, Math.max(0.5, +(zoom2d * factor).toFixed(3)));
    if (nextZoom === zoom2d) return;

    if (anchorClientX !== undefined && anchorClientY !== undefined) {
      const pt = clientToSvgMm(anchorClientX, anchorClientY);
      if (pt) {
        const oldW = unfoldedBoxes.totalW / zoom2d;
        const oldH = unfoldedBoxes.totalH / zoom2d;
        const newW = unfoldedBoxes.totalW / nextZoom;
        const newH = unfoldedBoxes.totalH / nextZoom;
        const curX = (unfoldedBoxes.totalW - oldW) / 2 + pan2d.x;
        const curY = (unfoldedBoxes.totalH - oldH) / 2 + pan2d.y;
        const fx = (pt.x - curX) / oldW;
        const fy = (pt.y - curY) / oldH;
        setPan2d({
          x: pt.x - fx * newW - (unfoldedBoxes.totalW - newW) / 2,
          y: pt.y - fy * newH - (unfoldedBoxes.totalH - newH) / 2,
        });
      }
    }
    setZoom2d(nextZoom);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (panning2d) {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const scale = Math.min(rect.width / (unfoldedBoxes.totalW / zoom2d), rect.height / (unfoldedBoxes.totalH / zoom2d));
      setPan2d({
        x: panning2d.startPanX - (e.clientX - panning2d.startClientX) / scale,
        y: panning2d.startPanY - (e.clientY - panning2d.startClientY) / scale,
      });
      return;
    }
    if (!dragging) return;
    const pt = clientToSvgMm(e.clientX, e.clientY);
    if (!pt) return;

    const targetBox = dragging.part === 'upper' ? upperVirtualBox : lowerBox;
    const targetDims = dragging.part === 'upper' && upperDims ? upperDims : lowerDims;
    const targetRects =
      dragging.part === 'upper' && unfoldedLayout.upperRects ? unfoldedLayout.upperRects : unfoldedLayout.lowerRects;

    const item = (targetBox?.electronics || []).find((it) => getItemKey(it) === dragging.key);
    if (!item) return;

    const { targetFace, nextU, nextV } = resolveWiringDragPosition({
      currentFace: dragging.face,
      rects: targetRects,
      pointerPt: pt,
      centerPt: { x: pt.x - dragging.grabOffsetX, y: pt.y - dragging.grabOffsetY },
      itemId: item.id,
      getFaceDims: (f) => getFaceSizeForDims(targetDims, f),
      getItemDims: (face) => getItemDimsMm({ ...item, mountFace: face }),
    });

    if (targetFace !== dragging.face) {
      setDragging((prev) => (prev ? { ...prev, face: targetFace } : null));
    }
    setInternalBoxes((prev) =>
      prev.map((b) => {
        if (!baseBox || b.id !== baseBox.id) return b;
        const patch = { mountFace: targetFace, wallUMm: nextU, wallVMm: nextV };
        if (dragging.part === 'upper') {
          const updated = (b.upperCabinetElectronics || []).map((it) =>
            getItemKey(it) === dragging.key ? { ...it, ...patch } : it
          );
          return { ...b, upperCabinetElectronics: syncEnclosureChildrenForDims(updated, targetDims, getItemDimsMm) };
        }
        const updated = (b.electronics || []).map((it) => (getItemKey(it) === dragging.key ? { ...it, ...patch } : it));
        return { ...b, electronics: syncEnclosureChildrenForDims(updated, targetDims, getItemDimsMm) };
      })
    );
  };

  const handleSvgPointerUp = () => {
    setDragging(null);
    setPanning2d(null);
  };

  const buildPlacedList = (elecs: InstalledElectronicItem[], dimsObj: BoxDimsMm) =>
    elecs.map((item) => {
      const face = item.mountFace || 'bottom';
      const uv = resolveItemUV(item, dimsObj);
      const { cw, ch } = getItemDimsMm(item);
      return { key: getItemKey(item), item, face, uMm: uv.u, vMm: uv.v, cwMm: cw, chMm: ch };
    });

  const lowerAutoWireRoutes = useMemo<InstalledWireRoute[]>(() => {
    if (viewMode !== 'module_wiring' || !lowerBox) return [];
    const elecs = lowerBox.electronics || [];
    if (elecs.length < 2 || schematicEdges.length === 0) return [];
    return computeAutoWireRoutes({
      schematicNodes,
      schematicEdges,
      placedItems: buildPlacedList(elecs, lowerDims),
      dims: lowerDims,
      cellSizeMm: 16,
      routingOverrides: baseBox?.wireRoutingOverrides,
    });
  }, [viewMode, lowerBox?.id, lowerBox?.electronics, baseBox?.wireRoutingOverrides, schematicNodes, schematicEdges, lowerDims, activeMpptPresetId, activeB2bPresetId, activeInverterPresetId]);

  const upperAutoWireRoutes = useMemo<InstalledWireRoute[]>(() => {
    if (viewMode !== 'module_wiring' || !upperVirtualBox || !upperDims) return [];
    const elecs = upperVirtualBox.electronics || [];
    if (elecs.length < 2 || schematicEdges.length === 0) return [];
    return computeAutoWireRoutes({
      schematicNodes,
      schematicEdges,
      placedItems: buildPlacedList(elecs, upperDims),
      dims: upperDims,
      cellSizeMm: 16,
      routingOverrides: baseBox?.wireRoutingOverrides,
    });
  }, [viewMode, upperVirtualBox?.id, upperVirtualBox?.electronics, baseBox?.wireRoutingOverrides, schematicNodes, schematicEdges, upperDims, activeMpptPresetId, activeB2bPresetId, activeInverterPresetId]);

  const crossLevelRoutes = useMemo<InstalledWireRoute[]>(() => {
    if (viewMode !== 'module_wiring' || !lowerBox || !upperVirtualBox || !upperDims) return [];
    const lowElecs = lowerBox.electronics || [];
    const uppElecs = upperVirtualBox.electronics || [];
    if (lowElecs.length === 0 || uppElecs.length === 0 || schematicEdges.length === 0) return [];
    return computeCrossLevelWireRoutes({
      schematicNodes,
      schematicEdges,
      lowerItems: buildPlacedList(lowElecs, lowerDims),
      upperItems: buildPlacedList(uppElecs, upperDims),
      lowerDims,
      upperDims,
      upperOffsetMm,
    });
  }, [viewMode, lowerBox?.id, lowerBox?.electronics, upperVirtualBox?.electronics, schematicNodes, schematicEdges, lowerDims, upperDims, upperOffsetMm, activeMpptPresetId, activeB2bPresetId, activeInverterPresetId]);

  const autoWireRoutes = useMemo(
    () => (isUpperSelected ? upperAutoWireRoutes : [...lowerAutoWireRoutes, ...crossLevelRoutes]),
    [isUpperSelected, upperAutoWireRoutes, lowerAutoWireRoutes, crossLevelRoutes]
  );

  const schematicGraphIndex = useMemo(() => {
    const byId = new Map<string, SchematicNodeLite>();
    const byCompId = new Map<ElectronicComponentId, SchematicNodeLite[]>();
    for (const n of schematicNodes) {
      byId.set(n.id, n);
      const cid = mapSchematicNodeToComponentId(n.data);
      if (cid) {
        const list = byCompId.get(cid) || [];
        list.push(n);
        byCompId.set(cid, list);
      }
    }
    return { byId, byCompId };
  }, [schematicNodes]);

  const cleanPeerDisplayName = (raw: string): string =>
    raw
      .replace(/\s*\(\d+\s*lig\.:[^)]*\)/gi, '')
      .replace(/\s*·\s*\d+\s*lig\.:.*$/gi, '')
      .trim();

  const getItemWiringSummary = (
    it: InstalledElectronicItem,
    sameIdIndex = 0
  ): { text: string | null; amps?: number; isAc?: boolean } => {
    let matchedNode: SchematicNodeLite | undefined;
    if (it.configKey && it.configKey.includes('::')) {
      const lastSeg = it.configKey.split('::').pop();
      if (lastSeg) matchedNode = schematicGraphIndex.byId.get(lastSeg);
    }
    if (!matchedNode) {
      const candidates = schematicGraphIndex.byCompId.get(it.id) || [];
      if (candidates.length === 1) {
        matchedNode = candidates[0];
      } else if (candidates.length > 1) {
        const numMatch = (it.label || '').match(/#(\d+)/);
        const idx = numMatch ? Math.max(0, Number(numMatch[1]) - 1) : sameIdIndex;
        matchedNode = candidates[idx] || candidates[sameIdIndex];
      }
    }

    if (matchedNode) {
      const ampsRaw = matchedNode.data?.breakerAmps || matchedNode.data?.amps;
      const amps = ampsRaw && ampsRaw > 0 ? Math.round(ampsRaw) : undefined;
      const isAc = matchedNode.data?.catalogId === 'breaker_ac';
      const inPeers: string[] = [];
      const outPeers: string[] = [];
      for (const e of schematicEdges) {
        if (e.source !== matchedNode.id && e.target !== matchedNode.id) continue;
        const isFrom = e.source === matchedNode.id;
        const peerId = isFrom ? e.target : e.source;
        const peerNode = schematicGraphIndex.byId.get(peerId);
        const rawLbl = (peerNode?.data?.label || peerId).trim();
        const peerName = cleanPeerDisplayName(rawLbl) || rawLbl;
        const target = isFrom ? outPeers : inPeers;
        if (!target.includes(peerName)) target.push(peerName);
      }
      if (inPeers.length > 0 && outPeers.length > 0) return { text: `${inPeers.join(', ')} → ${outPeers.join(', ')}`, amps, isAc };
      if (inPeers.length > 0) return { text: `← ${inPeers.join(', ')}`, amps, isAc };
      if (outPeers.length > 0) return { text: `→ ${outPeers.join(', ')}`, amps, isAc };
      if (amps || isAc) return { text: null, amps, isAc };
    }

    const k = getItemKey(it);
    const allElecs = [...(lowerBox?.electronics || []), ...(upperVirtualBox?.electronics || [])];
    const allRoutes = [...lowerAutoWireRoutes, ...upperAutoWireRoutes, ...crossLevelRoutes];
    const inPeers: string[] = [];
    const outPeers: string[] = [];
    allRoutes
      .filter((rt) => rt.fromKey === k || rt.toKey === k)
      .forEach((rt) => {
        const isFrom = rt.fromKey === k;
        const peerKey = isFrom ? rt.toKey : rt.fromKey;
        const peerIt = allElecs.find((e) => getItemKey(e) === peerKey);
        const rawName = peerIt?.label || (peerIt && ELECTRONIC_COMPONENTS_CATALOG[peerIt.id]?.shortName) || peerKey;
        const peerName = cleanPeerDisplayName(rawName) || rawName;
        const target = isFrom ? outPeers : inPeers;
        if (!target.includes(peerName)) target.push(peerName);
      });
    if (inPeers.length > 0 && outPeers.length > 0) return { text: `${inPeers.join(', ')} → ${outPeers.join(', ')}` };
    if (inPeers.length > 0) return { text: `← ${inPeers.join(', ')}` };
    if (outPeers.length > 0) return { text: `→ ${outPeers.join(', ')}` };
    return { text: null };
  };

  const wireSig = (routes: InstalledWireRoute[]) =>
    JSON.stringify(
      routes.map((r) => ({
        id: r.id,
        g: r.gaugeMm2,
        p: r.polarity,
        x: r.relaxed ? 1 : 0,
        c: r.crossLevel ? 1 : 0,
        w: r.waypoints2d?.map((pt) => `${pt.face[0]}:${pt.uMm},${pt.vMm}`),
      }))
    );

  useEffect(() => {
    if (viewMode !== 'module_wiring' || !baseBox) return;
    if (schematicNodes.length === 0 && schematicEdges.length === 0) return;

    const nextLower = [...lowerAutoWireRoutes, ...crossLevelRoutes];
    const nextUpper = upperAutoWireRoutes;

    const lowerChanged = wireSig(baseBox.wireRoutes || []) !== wireSig(nextLower);
    const upperChanged = Boolean(baseBox.upperCabinet) && wireSig(baseBox.upperCabinetWireRoutes || []) !== wireSig(nextUpper);
    if (!lowerChanged && !upperChanged) return;

    setInternalBoxes((prev) =>
      prev.map((b) =>
        b.id === baseBox.id
          ? {
              ...b,
              ...(lowerChanged ? { wireRoutes: nextLower } : {}),
              ...(upperChanged ? { upperCabinetWireRoutes: nextUpper } : {}),
            }
          : b
      )
    );
  }, [viewMode, baseBox?.id, baseBox?.upperCabinet, lowerAutoWireRoutes, upperAutoWireRoutes, crossLevelRoutes, schematicNodes.length, schematicEdges.length]);

  const selectedItem = (selectedBox?.electronics || []).find((it) => getItemKey(it) === selectedKey) || null;
  const selectedMeta = selectedItem ? ELECTRONIC_COMPONENTS_CATALOG[selectedItem.id] : null;
  const selectedUV = selectedItem ? resolveItemUV(selectedItem) : null;

  return {
    viewMode,
    internalBoxes,
    setInternalBoxes,
    internalGrid,
    setHoverInfo,
    mpptPresets,
    activeMpptPresetId,
    selectMpptPreset,
    b2bPresets,
    activeB2bPresetId,
    selectB2bPreset,
    inverterPresets,
    activeInverterPresetId,
    selectInverterPreset,
    setSelectedBoxId,
    focusedFace,
    setFocusedFace,
    activeFaceForAdd,
    setActiveFaceForAdd,
    selectedKey,
    setSelectedKey,
    leftPanelWidth,
    setLeftPanelWidth,
    preview3dWidth,
    setPreview3dWidth,
    rightPanelWidth,
    setRightPanelWidth,
    svgRef,
    setActivePart,
    hoveredKey,
    setHoveredKey,
    hoveredWireId,
    setHoveredWireId,
    zoom2d,
    pan2d,
    panning2d,
    setPanning2d,
    dragging,
    setDragging,
    electricalPaletteEntries,
    globalUsedByConfig,
    baseBox,
    lowerBox,
    upperVirtualBox,
    isUpperSelected,
    selectedBox,
    lowerDims,
    upperDims,
    boxDims,
    getItemDimsMm,
    resolveItemUV,
    unfoldedLayout,
    unfoldedBoxes,
    handleAddComponent,
    handleUpdateItem,
    handleReorderAttachedBreaker,
    handleRemoveItem,
    handleTransferItemPart,
    clientToSvgMm,
    reset2dView,
    apply2dZoom,
    handleSvgPointerMove,
    handleSvgPointerUp,
    lowerAutoWireRoutes,
    upperAutoWireRoutes,
    crossLevelRoutes,
    autoWireRoutes,
    getItemWiringSummary,
    selectedItem,
    selectedMeta,
    selectedUV,
  };
}
