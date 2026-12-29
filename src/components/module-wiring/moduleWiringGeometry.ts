import { getB2bPresetById } from '../../data/b2bPresets';
import { getBusbarPreset } from '../../data/busbarPresets';
import { getFuseBoxPreset } from '../../data/fuseBoxPresets';
import { getMpptPresetById } from '../../data/mpptPresets';
import { getBoxThickness, PLYWOOD_THICKNESS } from '../../three/boxes/BoxGeometryHelpers';
import {
  ELECTRONIC_COMPONENTS_CATALOG,
  ElectronicComponentId,
  ElectronicMountFace,
  getBreakerDimensionsMm,
  getBreakerEnclosurePreset,
  suggestBreakerEnclosureWays,
  InstalledElectronicItem,
  InternalBoxItem,
  InternalGridConfig,
  InverterPreset,
} from '../../types';
import { getItemKey } from './moduleWiringTypes';

export interface BoxDimsMm {
  wMm: number;
  lMm: number;
  hMm: number;
  baseWMm: number;
  baseLMm: number;
  baseHMm: number;
  tLeftMm: number;
  tRightMm: number;
  tFrontMm: number;
  tRearMm: number;
  tBottomMm: number;
  tTopMm: number;
  wInMm: number;
  lInMm: number;
  hInMm: number;
}

export const DEFAULT_BOX_DIMS: BoxDimsMm = {
  wMm: 500,
  lMm: 600,
  hMm: 400,
  baseWMm: 500,
  baseLMm: 600,
  baseHMm: 400,
  tLeftMm: 15,
  tRightMm: 15,
  tFrontMm: 15,
  tRearMm: 15,
  tBottomMm: 15,
  tTopMm: 15,
  wInMm: 470,
  lInMm: 570,
  hInMm: 370,
};

export const PALETTE_SECTIONS: Array<{ title: string; ids: ElectronicComponentId[] }> = [
  { title: 'Barramentos', ids: ['busbar_pos', 'busbar_neg'] },
  {
    title: 'Proteção & Distribuição',
    ids: ['fuse_box', 'breaker_enclosure', 'breaker', 'inline_fuse', 'battery_switch', 'shunt_monitor'],
  },
  {
    title: 'Equipamentos',
    ids: ['battery', 'fridge', 'water_jug', 'sink', 'stove', 'mppt', 'b2b', 'usina', 'inverter', 'seaflo_pump', 'dcdc_converter'],
  },
  { title: 'Comando & Tomadas', ids: ['switch_12v', 'outlet_usb', 'outlet_12v'] },
];

export function computeDimsForBox(
  boxObj: InternalBoxItem,
  internalGrid: InternalGridConfig,
  asUpper: boolean
): BoxDimsMm {
  const colW = internalGrid.widthMm / Math.max(1, internalGrid.colsX);
  const rowL = internalGrid.lengthMm / Math.max(1, internalGrid.rowsZ);
  const baseWMm = Math.round(colW * (boxObj.colSpan || 1));
  const baseLMm = Math.round(rowL * (boxObj.rowSpan || 1));
  const baseHMm = Math.round(boxObj.heightMm || internalGrid.heightMm || 400);

  let wMm = baseWMm;
  let lMm = baseLMm;
  let hMm = baseHMm;
  if (asUpper) {
    const side =
      boxObj.upperCabinetSides?.[0] ||
      (boxObj.upperCabinetAlign && boxObj.upperCabinetAlign !== 'all' ? boxObj.upperCabinetAlign : 'rear');
    const isLateral = side === 'left' || side === 'right';
    const maxDepthMm = isLateral ? Math.max(baseWMm, 1000) : Math.max(baseLMm, 1200);
    const depth = Math.max(50, Math.min(maxDepthMm, boxObj.upperCabinetDepthMm ?? 250));
    const posMode = boxObj.upperCabinetPositionMode || 'on_box';
    const transMode = boxObj.upperCabinetTransverseMode || 'on_box';
    const hasTrimFields = boxObj.upperCabinetTrimStartMm !== undefined || boxObj.upperCabinetTrimEndMm !== undefined;
    const spanRefMm = isLateral ? baseLMm : baseWMm;
    const isOnBoxMode = isLateral ? posMode === 'on_box' : transMode === 'on_box';
    const trimStartMm = isOnBoxMode ? Math.max(0, Math.min(spanRefMm - 100, boxObj.upperCabinetTrimStartMm ?? 0)) : 0;
    const trimEndMm = isOnBoxMode
      ? Math.max(0, Math.min(spanRefMm - 100 - trimStartMm, boxObj.upperCabinetTrimEndMm ?? 0))
      : 0;
    const useTrimMode = isOnBoxMode && (hasTrimFields || boxObj.upperCabinetWidthMm === undefined);
    const maxSpanMm = isOnBoxMode ? spanRefMm : Math.max(spanRefMm, isLateral ? 1800 : 1600);
    const width = useTrimMode
      ? Math.max(100, spanRefMm - trimStartMm - trimEndMm)
      : Math.max(100, Math.min(maxSpanMm, boxObj.upperCabinetWidthMm ?? spanRefMm));

    const heightOffsetMm = internalGrid.ceiling?.heightOffsetMm ?? 0;
    const isSlatted = (internalGrid.ceiling?.type || 'slatted') === 'slatted';
    const ceilingThickMm =
      internalGrid.ceiling && internalGrid.ceiling.enabled !== false
        ? isSlatted
          ? internalGrid.ceiling.slatThicknessMm || 12
          : internalGrid.ceiling.thicknessMm || 10
        : 0;
    const interiorH = (internalGrid.interiorHeightMm || 1240) + heightOffsetMm - ceilingThickMm;
    const gap = Math.max(0, boxObj.upperCabinetBottomGapMm ?? 0);
    wMm = Math.max(150, Math.round(isLateral ? depth : width));
    lMm = Math.max(150, Math.round(isLateral ? width : depth));
    hMm = Math.max(150, Math.round(interiorH - baseHMm - gap));
  }

  const tc = getBoxThickness(boxObj);
  const tDef = tc.default || PLYWOOD_THICKNESS;
  const tLeft = Math.round((asUpper ? tc.cabinet : tc.left ?? tDef) * 1000);
  const tRight = Math.round((asUpper ? tc.cabinet : tc.right ?? tDef) * 1000);
  const tFront = Math.round((asUpper ? tc.door ?? tc.cabinet : tc.front ?? tDef) * 1000);
  const tRear = Math.round((asUpper ? tc.cabinet : tc.rear ?? tDef) * 1000);
  const hasBottom = Boolean(boxObj.panels?.bottom ?? true);
  const hasTop = boxObj.panels?.top ?? boxObj.type === 'chest';
  const tBot = hasBottom ? Math.round((asUpper ? tc.cabinet : tc.bottom ?? tDef) * 1000) : 0;
  const tTop = hasTop ? Math.round((asUpper ? tc.cabinet : tc.top ?? tDef) * 1000) : 0;

  return {
    wMm,
    lMm,
    hMm,
    baseWMm,
    baseLMm,
    baseHMm,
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
}

export function getFaceSizeForDims(dimsObj: BoxDimsMm, face: ElectronicMountFace) {
  if (face === 'rear_wall' || face === 'front_wall') {
    return { fw: dimsObj.wInMm, fh: dimsObj.hInMm };
  }
  if (face === 'left_wall' || face === 'right_wall') {
    return { fw: dimsObj.lInMm, fh: dimsObj.hInMm };
  }
  return { fw: dimsObj.wInMm, fh: dimsObj.lInMm };
}

export function getItemDimsMmWithPresets(
  item: InstalledElectronicItem,
  activeMpptPresetId: string,
  activeB2bPresetId: string,
  inverterPresets: InverterPreset[],
  activeInverterPresetId: string
) {
  const meta = ELECTRONIC_COMPONENTS_CATALOG[item.id];
  const rotDeg = Number(item.rotationDeg || 0);
  const isRot90 = rotDeg === 90 || rotDeg === 270;

  if (item.id === 'busbar_pos' || item.id === 'busbar_neg') {
    const preset = getBusbarPreset({
      presetId: item.presetId,
      termCount: item.busbarTermCount,
      studSize: item.busbarStudSize,
    });
    return {
      cw: isRot90 ? preset.dimensionsMm.height : preset.dimensionsMm.width,
      ch: isRot90 ? preset.dimensionsMm.width : preset.dimensionsMm.height,
    };
  }
  if (item.id === 'fuse_box') {
    const preset = getFuseBoxPreset(item.presetId || item.fuseWayCount);
    return {
      cw: isRot90 ? preset.dimensionsMm.height : preset.dimensionsMm.width,
      ch: isRot90 ? preset.dimensionsMm.width : preset.dimensionsMm.height,
    };
  }
  if (item.id === 'breaker') {
    const bDim = getBreakerDimensionsMm(item.breakerAmps, item.breakerPoles);
    return {
      cw: isRot90 ? bDim.height : bDim.width,
      ch: isRot90 ? bDim.width : bDim.height,
    };
  }
  if (item.id === 'breaker_enclosure') {
    const preset = getBreakerEnclosurePreset(item.enclosureWays);
    return {
      cw: isRot90 ? preset.dimensionsMm.height : preset.dimensionsMm.width,
      ch: isRot90 ? preset.dimensionsMm.width : preset.dimensionsMm.height,
    };
  }
  if (item.id === 'mppt') {
    const preset = getMpptPresetById(item.presetId || activeMpptPresetId);
    return {
      cw: isRot90 ? preset.dimensionsMm.height : preset.dimensionsMm.width,
      ch: isRot90 ? preset.dimensionsMm.width : preset.dimensionsMm.height,
    };
  }
  if (item.id === 'b2b') {
    const preset = getB2bPresetById(item.presetId || activeB2bPresetId);
    return {
      cw: isRot90 ? preset.dimensionsMm.height : preset.dimensionsMm.width,
      ch: isRot90 ? preset.dimensionsMm.width : preset.dimensionsMm.height,
    };
  }
  if (item.id === 'inverter') {
    const preset = inverterPresets.find((p) => p.id === (item.presetId || activeInverterPresetId)) || inverterPresets[0];
    const rawW = preset?.dimensionsMm.width || meta?.dimensionsMm.width || 275;
    const rawD = preset?.dimensionsMm.depth || meta?.dimensionsMm.depth || 320;
    return { cw: isRot90 ? rawD : rawW, ch: isRot90 ? rawW : rawD };
  }
  const rawW = meta?.dimensionsMm.width || 100;
  const rawH = meta?.dimensionsMm.height || 80;
  const rawD = meta?.dimensionsMm.depth || 50;
  const isFloorNativeDevice =
    item.id === 'battery' || item.id === 'fridge' || item.id === 'water_jug' || item.id === 'sink' || item.id === 'stove' || item.id === 'usina' || item.id === 'seaflo_pump';
  if (isFloorNativeDevice) {
    return { cw: isRot90 ? rawD : rawW, ch: isRot90 ? rawW : rawD };
  }
  return { cw: isRot90 ? rawH : rawW, ch: isRot90 ? rawW : rawH };
}

export function resolveItemUVForDims(
  item: InstalledElectronicItem,
  dimsObj: BoxDimsMm,
  getItemDims: (item: InstalledElectronicItem) => { cw: number; ch: number }
): { u: number; v: number } {
  const face = item.mountFace || 'rear_wall';
  const { fw, fh } = getFaceSizeForDims(dimsObj, face);
  const { cw, ch } = getItemDims(item);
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
}

export function buildUnfoldedRects(dimsObj: BoxDimsMm, focusedFace: ElectronicMountFace | 'all') {
  const pad = 28;
  const gap = 36;
  const { wInMm: W, lInMm: L, hInMm: H } = dimsObj;
  if (focusedFace !== 'all') {
    const { fw, fh } = getFaceSizeForDims(dimsObj, focusedFace);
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
    } as Partial<Record<ElectronicMountFace, { x: number; y: number; w: number; h: number }>>,
  };
}

export function syncEnclosureChildrenForDims(
  elecs: InstalledElectronicItem[],
  dimsObj: BoxDimsMm,
  getItemDims: (item: InstalledElectronicItem) => { cw: number; ch: number }
): InstalledElectronicItem[] {
  const rawEncKeys = new Set(
    elecs.filter((e) => e.id === 'breaker_enclosure').map((e) => getItemKey(e))
  );
  if (rawEncKeys.size === 0) {
    return elecs.map((e) => (e.parentEnclosureKey ? { ...e, parentEnclosureKey: undefined } : e));
  }

  const childrenByEnc = new Map<string, string[]>();
  elecs.forEach((e) => {
    if (e.id === 'breaker' && e.parentEnclosureKey && rawEncKeys.has(e.parentEnclosureKey)) {
      const arr = childrenByEnc.get(e.parentEnclosureKey) || [];
      arr.push(getItemKey(e));
      childrenByEnc.set(e.parentEnclosureKey, arr);
    }
  });

  // Ajusta automaticamente o tamanho (ways) das caixas em modo automático conforme os disjuntores dentro
  const sizedElecs = elecs.map((e) => {
    if (e.id !== 'breaker_enclosure' || e.isManualEnclosureSize) return e;
    const ek = getItemKey(e);
    const childKeys = childrenByEnc.get(ek) || [];
    if (childKeys.length === 0) return e;
    const totalMods = childKeys.reduce((sum, ck) => {
      const bk = elecs.find((x) => getItemKey(x) === ck);
      return sum + getBreakerDimensionsMm(bk?.breakerAmps, bk?.breakerPoles).dinModules;
    }, 0);
    const autoWays = suggestBreakerEnclosureWays(totalMods);
    return e.enclosureWays === autoWays ? e : { ...e, enclosureWays: autoWays };
  });

  const encMap = new Map<string, InstalledElectronicItem>();
  sizedElecs.forEach((e) => {
    if (e.id === 'breaker_enclosure') encMap.set(getItemKey(e), e);
  });

  return sizedElecs.map((e) => {
    if (e.id !== 'breaker' || !e.parentEnclosureKey) return e;
    const enc = encMap.get(e.parentEnclosureKey);
    if (!enc) return { ...e, parentEnclosureKey: undefined };

    const list = childrenByEnc.get(e.parentEnclosureKey) || [];
    const slotIdx = Math.max(0, list.indexOf(getItemKey(e)));
    const preset = getBreakerEnclosurePreset(enc.enclosureWays);
    const encUV = resolveItemUVForDims(enc, dimsObj, getItemDims);
    const rotDeg = Number(enc.rotationDeg || 0);
    const rad = (rotDeg * Math.PI) / 180;

    const perRow = preset.rows === 1 ? Math.max(1, list.length) : preset.breakersPerRow;
    const rowIdx = Math.floor(slotIdx / perRow);
    const colIdx = slotIdx % perRow;
    const rowStart = rowIdx * perRow;
    const rowEnd = Math.min(list.length, rowStart + perRow);
    const rowKeys = list.slice(rowStart, rowEnd);
    const rowWidths = rowKeys.map((k) => {
      const bItem = sizedElecs.find((x) => getItemKey(x) === k);
      return getBreakerDimensionsMm(bItem?.breakerAmps, bItem?.breakerPoles).width;
    });
    const totalRowWidth = rowWidths.reduce((s, w) => s + w, 0);
    let cursor = -totalRowWidth / 2;
    for (let i = 0; i < colIdx; i++) {
      cursor += rowWidths[i] || 36;
    }
    const localX = cursor + (rowWidths[colIdx] || 36) / 2;
    const localY =
      preset.rows === 2
        ? rowIdx === 0
          ? -preset.dimensionsMm.height * 0.22
          : preset.dimensionsMm.height * 0.22
        : rowIdx * 84;

    const rx = localX * Math.cos(rad) - localY * Math.sin(rad);
    const ry = localX * Math.sin(rad) + localY * Math.cos(rad);
    const { fw, fh } = getFaceSizeForDims(dimsObj, enc.mountFace);

    return {
      ...e,
      mountFace: enc.mountFace,
      mountSide: enc.mountSide,
      rotationDeg: enc.rotationDeg,
      wallUMm: Math.round(Math.max(28, Math.min(fw - 28, encUV.u + rx))),
      wallVMm: Math.round(Math.max(40, Math.min(fh - 40, encUV.v + ry))),
    };
  });
}
