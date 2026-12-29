import {
  ELECTRONIC_COMPONENTS_CATALOG,
  ElectronicComponentId,
  ElectronicMountFace,
  InstalledElectronicItem,
  InstalledWireRoute,
  WireWaypoint2D,
  WireWaypoint3D,
} from '../types';

export interface SchematicNodeForWiring {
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

export interface SchematicEdgeForWiring {
  id: string;
  source: string;
  target: string;
  data?: {
    polarity?: string;
    gaugeMm2?: number;
    customLabel?: string;
  };
}

export interface ModuleInnerDimsMm {
  wInMm: number;
  lInMm: number;
  hInMm: number;
  /** Coordenadas das faces internas em mm no espaço local do container 3D */
  wMm?: number;
  lMm?: number;
  hMm?: number;
  tLeftMm?: number;
  tRightMm?: number;
  tFrontMm?: number;
  tRearMm?: number;
  tBottomMm?: number;
  tTopMm?: number;
}

export interface PlacedWiringItem {
  key: string;
  item: InstalledElectronicItem;
  face: ElectronicMountFace;
  uMm: number;
  vMm: number;
  cwMm: number;
  chMm: number;
}

/** Apenas a bateria segue regra relaxada (rota mais direta); usina e inversor seguem a parede evitando cruzamentos */
export const RELAXED_WIRE_COMPONENT_IDS = new Set<ElectronicComponentId>([
  'battery',
]);

/**
 * Raio externo real (em mm, incluindo isolamento) de cabos flexíveis automotivos/solares por bitola (mm²).
 * Ex.: 1,5 mm² → Ø2,8 mm (r=1,4) · 10 mm² → Ø6,0 mm (r=3,0) · 35 mm² → Ø10,8 mm (r=5,4) · 70 mm² → Ø14,8 mm (r=7,4).
 */
const REAL_WIRE_RADIUS_MM: Array<[number, number]> = [
  [1.5, 1.4],
  [2.5, 1.7],
  [4, 2.0],
  [6, 2.3],
  [10, 3.0],
  [16, 3.7],
  [25, 4.6],
  [35, 5.4],
  [50, 6.4],
  [70, 7.4],
  [95, 8.6],
  [120, 9.6],
];

export function getRealWireRadiusMm(gaugeMm2?: number): number {
  const g = Number(gaugeMm2);
  if (!Number.isFinite(g) || g <= 0) return 3.0; // padrão 10 mm²
  const exact = REAL_WIRE_RADIUS_MM.find(([mm2]) => Math.abs(mm2 - g) < 0.05);
  if (exact) return exact[1];
  // Núcleo de cobre + espessura realista de isolamento PVC/silicone
  const coreRadius = Math.sqrt(g / Math.PI);
  const insulationMm = g <= 6 ? 0.72 : g <= 25 ? 1.15 : 1.75;
  return +(coreRadius + insulationMm).toFixed(2);
}

export function isRelaxedWireItem(id?: ElectronicComponentId): boolean {
  return Boolean(id && RELAXED_WIRE_COMPONENT_IDS.has(id));
}

/**
 * Altura/projeção perpendicular à parede ou piso (em mm) onde ficam os bornes reais
 * de cada equipamento no modelo 3D.
 */
export function getComponentTerminalLiftMm(
  id: ElectronicComponentId,
  baseLiftMm: number
): number {
  switch (id) {
    case 'battery':
      // Bornes + e − ficam no topo da bateria Kingbo (335 mm de altura)
      return 330;
    case 'b2b':
      // Bornes frontais do OLYS B2B ficam a ~31 mm da chapa de montagem
      return 31;
    case 'inverter':
      return 38;
    case 'usina':
      return 28;
    case 'mppt':
      // Bloco de bornes na face inferior (-Y) do MPPT, a ~26 mm da parede
      return 26;
    case 'fuse_box':
      return 22;
    case 'busbar_pos':
    case 'busbar_neg':
    case 'shunt_monitor':
    case 'battery_switch':
      return 24;
    case 'breaker':
      return 39;
    default:
      return baseLiftMm;
  }
}

export function getInstalledItemKey(item: InstalledElectronicItem): string {
  return item.instanceId || item.id;
}

export function mapSchematicNodeToComponentId(
  d?: SchematicNodeForWiring['data']
): ElectronicComponentId | null {
  if (!d || d.isEnabled === false) return null;
  const cat = (d.catalogId || '').toLowerCase();
  const sys = (d.systemKey || '').toLowerCase();
  const kind = (d.kind || '').toLowerCase();
  const label = (d.label || '').toLowerCase();

  if (sys === 'battery' || cat === 'sys_battery') return 'battery';
  if (sys === 'mppt' || cat === 'sys_mppt') return 'mppt';
  if (sys === 'b2b' || cat === 'sys_b2b') return 'b2b';
  if (sys === 'usina' || cat === 'sys_usina') return 'usina';
  if (
    sys === 'inverter' ||
    cat === 'inverter_2500' ||
    cat === 'sys_inverter' ||
    cat.startsWith('inverter') ||
    (kind !== 'switch' &&
      kind !== 'transfer_switch' &&
      (label.includes('inversor') || label.includes('inverter')))
  ) {
    return 'inverter';
  }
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

function mapEdgePolarity(raw?: string): InstalledWireRoute['polarity'] {
  const p = (raw || '').toLowerCase();
  if (p === 'pos') return 'pos';
  if (p === 'neg') return 'neg';
  if (p.startsWith('ac')) return 'ac';
  return 'signal';
}

function normalizeText(s?: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Converte coordenadas 2D locais de uma face interna (uMm, vMm) em coordenadas 3D locais (xMm, yMm, zMm)
 * dentro do módulo — idêntico às fórmulas de BoxElectronicsBuilder.
 */
export function faceUVToBox3DMm(
  face: ElectronicMountFace,
  uMm: number,
  vMm: number,
  dims: ModuleInnerDimsMm,
  inwardLiftMm = 0
): WireWaypoint3D {
  const W = dims.wMm ?? dims.wInMm;
  const L = dims.lMm ?? dims.lInMm;
  const H = dims.hMm ?? dims.hInMm;
  const tLeft = dims.tLeftMm ?? (W - dims.wInMm) / 2;
  const tRight = dims.tRightMm ?? (W - dims.wInMm) / 2;
  const tRear = dims.tRearMm ?? (L - dims.lInMm) / 2;
  const tFront = dims.tFrontMm ?? (L - dims.lInMm) / 2;
  const tBottom = dims.tBottomMm ?? (H - dims.hInMm) / 2;
  const tTop = dims.tTopMm ?? (H - dims.hInMm) / 2;

  const xLeftInner = W / 2 - tLeft;
  const xRightInner = -W / 2 + tRight;
  const zRearInner = -L / 2 + tRear;
  const zFrontInner = L / 2 - tFront;
  const yTopInner = H / 2 - tTop;
  const yBottomInner = -H / 2 + tBottom;

  if (face === 'rear_wall') {
    return {
      xMm: +(xLeftInner - uMm).toFixed(2),
      yMm: +(yTopInner - vMm).toFixed(2),
      zMm: +(zRearInner + inwardLiftMm).toFixed(2),
    };
  }
  if (face === 'front_wall') {
    return {
      xMm: +(xLeftInner - uMm).toFixed(2),
      yMm: +(yTopInner - vMm).toFixed(2),
      zMm: +(zFrontInner - inwardLiftMm).toFixed(2),
    };
  }
  if (face === 'left_wall') {
    return {
      xMm: +(xLeftInner - inwardLiftMm).toFixed(2),
      yMm: +(yTopInner - vMm).toFixed(2),
      zMm: +(zRearInner + uMm).toFixed(2),
    };
  }
  if (face === 'right_wall') {
    return {
      xMm: +(xRightInner + inwardLiftMm).toFixed(2),
      yMm: +(yTopInner - vMm).toFixed(2),
      zMm: +(zRearInner + uMm).toFixed(2),
    };
  }
  // bottom
  return {
    xMm: +(xLeftInner - uMm).toFixed(2),
    yMm: +(yBottomInner + inwardLiftMm).toFixed(2),
    zMm: +(zRearInner + vMm).toFixed(2),
  };
}

function getFaceBackLiftMm(
  face: ElectronicMountFace,
  dims: ModuleInnerDimsMm,
  clearanceMm = 8
): number {
  const W = dims.wMm ?? dims.wInMm;
  const L = dims.lMm ?? dims.lInMm;
  const H = dims.hMm ?? dims.hInMm;
  const tWall =
    face === 'left_wall' ? (dims.tLeftMm ?? (W - dims.wInMm) / 2)
    : face === 'right_wall' ? (dims.tRightMm ?? (W - dims.wInMm) / 2)
    : face === 'rear_wall' ? (dims.tRearMm ?? (L - dims.lInMm) / 2)
    : face === 'front_wall' ? (dims.tFrontMm ?? (L - dims.lInMm) / 2)
    : (dims.tBottomMm ?? (H - dims.hInMm) / 2);
  return -(Math.max(6, tWall) + clearanceMm);
}

function getFaceSize(face: ElectronicMountFace, dims: ModuleInnerDimsMm): { fw: number; fh: number } {
  if (face === 'bottom') return { fw: dims.wInMm, fh: dims.lInMm };
  if (face === 'left_wall' || face === 'right_wall') return { fw: dims.lInMm, fh: dims.hInMm };
  return { fw: dims.wInMm, fh: dims.hInMm };
}

/**
 * Resolve o mapeamento entre nós de 6. Elétrica (`schematicNodes`) e componentes
 * instalados no módulo (`placedItems`).
 */
export function mapSchematicNodesToPlacedKeys(
  schematicNodes: SchematicNodeForWiring[],
  placedItems: PlacedWiringItem[]
): Map<string, string> {
  const result = new Map<string, string>();
  const usedMultiKeys = new Set<string>();

  // Passada 1: match exato via configKey contendo `::${node.id}` ou configKey agrupado (ex.: inline_fuse::anl::250)
  for (const node of schematicNodes) {
    const compId = mapSchematicNodeToComponentId(node.data);
    if (!compId) continue;
    let exact = placedItems.find(
      (p) => p.item.id === compId && p.item.configKey && p.item.configKey.endsWith(`::${node.id}`)
    );
    if (!exact && compId === 'inline_fuse') {
      const fuseType = (node.data?.inlineFuseType || 'midi').toLowerCase();
      const amps =
        node.data?.breakerAmps && node.data.breakerAmps > 0
          ? Math.round(node.data.breakerAmps)
          : node.data?.amps && node.data.amps > 0
            ? Math.round(node.data.amps)
            : 0;
      const groupKey = `inline_fuse::${fuseType}::${amps || 'auto'}`;
      exact = placedItems.find(
        (p) => !usedMultiKeys.has(p.key) && p.item.id === 'inline_fuse' && p.item.configKey === groupKey
      );
    }
    if (exact) {
      result.set(node.id, exact.key);
      usedMultiKeys.add(exact.key);
    }
  }

  const STRICT_CONFIG_COMP_IDS = new Set<ElectronicComponentId>([
    'inline_fuse',
    'busbar_pos',
    'busbar_neg',
    'fuse_box',
  ]);

  // Passada 2: singletons e fallback apenas para itens livres e sem vínculo exato a outro nó
  for (const node of schematicNodes) {
    if (result.has(node.id)) continue;
    const compId = mapSchematicNodeToComponentId(node.data);
    if (!compId) continue;
    const allForComp = placedItems.filter((p) => p.item.id === compId);
    if (allForComp.length === 0) continue;

    // Nunca reutiliza um item já casado na Passada 1 ou vinculado por configKey a outro nó
    const freeCandidates = allForComp.filter((p) => {
      if (usedMultiKeys.has(p.key)) return false;
      if (STRICT_CONFIG_COMP_IDS.has(compId) && p.item.configKey) return false;
      return true;
    });
    if (freeCandidates.length === 0) continue;

    if (freeCandidates.length === 1) {
      result.set(node.id, freeCandidates[0].key);
      usedMultiKeys.add(freeCandidates[0].key);
      continue;
    }

    const nodeLabel = normalizeText(node.data?.label);
    const byLabel = freeCandidates.find(
      (p) =>
        nodeLabel.length > 0 &&
        normalizeText(p.item.label).includes(nodeLabel)
    );
    if (byLabel) {
      result.set(node.id, byLabel.key);
      usedMultiKeys.add(byLabel.key);
    } else {
      result.set(node.id, freeCandidates[0].key);
      usedMultiKeys.add(freeCandidates[0].key);
    }
  }

  return result;
}

interface GridCell {
  face: ElectronicMountFace;
  gx: number;
  gy: number;
}

interface FaceGridInfo {
  face: ElectronicMountFace;
  fw: number;
  fh: number;
  nx: number;
  ny: number;
  stepX: number;
  stepY: number;
}

const ALL_FACES: ElectronicMountFace[] = [
  'rear_wall',
  'front_wall',
  'left_wall',
  'right_wall',
  'bottom',
];

function cellKey(face: ElectronicMountFace, gx: number, gy: number): string {
  return `${face}:${gx}:${gy}`;
}

function cellToUV(info: FaceGridInfo, gx: number, gy: number): { uMm: number; vMm: number } {
  return {
    uMm: Math.min(info.fw, Math.max(0, (gx + 0.5) * info.stepX)),
    vMm: Math.min(info.fh, Math.max(0, (gy + 0.5) * info.stepY)),
  };
}

function uvToCell(info: FaceGridInfo, uMm: number, vMm: number): { gx: number; gy: number } {
  return {
    gx: Math.min(info.nx - 1, Math.max(0, Math.floor(uMm / info.stepX))),
    gy: Math.min(info.ny - 1, Math.max(0, Math.floor(vMm / info.stepY))),
  };
}

class MinHeap<T> {
  private data: Array<{ item: T; prio: number }> = [];
  get size(): number {
    return this.data.length;
  }
  push(item: T, prio: number): void {
    this.data.push({ item, prio });
    this.siftUp(this.data.length - 1);
  }
  pop(): T | undefined {
    if (this.data.length === 0) return undefined;
    const top = this.data[0].item;
    const last = this.data.pop()!;
    if (this.data.length > 0) {
      this.data[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  private siftUp(i: number): void {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.data[p].prio <= this.data[i].prio) break;
      [this.data[p], this.data[i]] = [this.data[i], this.data[p]];
      i = p;
    }
  }
  private siftDown(i: number): void {
    const n = this.data.length;
    while (true) {
      let s = i;
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      if (l < n && this.data[l].prio < this.data[s].prio) s = l;
      if (r < n && this.data[r].prio < this.data[s].prio) s = r;
      if (s === i) break;
      [this.data[s], this.data[i]] = [this.data[i], this.data[s]];
      i = s;
    }
  }
}

/**
 * Vizinhos ortogonais de uma célula na superfície interna da caixa (5 faces conectadas em 3D).
 */
function getSurfaceNeighbors(
  cur: GridCell,
  grids: Record<ElectronicMountFace, FaceGridInfo>
): Array<{ cell: GridCell; dir: 'H' | 'V' | 'HINGE'; cost: number }> {
  const g = grids[cur.face];
  const out: Array<{ cell: GridCell; dir: 'H' | 'V' | 'HINGE'; cost: number }> = [];

  // Movimentos dentro da própria face
  if (cur.gx > 0) out.push({ cell: { face: cur.face, gx: cur.gx - 1, gy: cur.gy }, dir: 'H', cost: g.stepX });
  if (cur.gx < g.nx - 1) out.push({ cell: { face: cur.face, gx: cur.gx + 1, gy: cur.gy }, dir: 'H', cost: g.stepX });
  if (cur.gy > 0) out.push({ cell: { face: cur.face, gx: cur.gx, gy: cur.gy - 1 }, dir: 'V', cost: g.stepY });
  if (cur.gy < g.ny - 1) out.push({ cell: { face: cur.face, gx: cur.gx, gy: cur.gy + 1 }, dir: 'V', cost: g.stepY });

  const clamp = (val: number, max: number) => Math.min(max - 1, Math.max(0, val));
  const mapIdx = (idx: number, fromMax: number, toMax: number) =>
    clamp(Math.round(((idx + 0.5) / fromMax) * toMax - 0.5), toMax);

  const hingeCost = Math.max(g.stepX, g.stepY) * 1.15;

  // Transições pelas 8 arestas/quinas reais da caixa
  if (cur.face === 'rear_wall') {
    if (cur.gy === g.ny - 1) {
      const b = grids.bottom;
      out.push({ cell: { face: 'bottom', gx: mapIdx(cur.gx, g.nx, b.nx), gy: 0 }, dir: 'HINGE', cost: hingeCost });
    }
    if (cur.gx === 0) {
      const l = grids.left_wall;
      out.push({ cell: { face: 'left_wall', gx: 0, gy: mapIdx(cur.gy, g.ny, l.ny) }, dir: 'HINGE', cost: hingeCost });
    }
    if (cur.gx === g.nx - 1) {
      const r = grids.right_wall;
      out.push({ cell: { face: 'right_wall', gx: 0, gy: mapIdx(cur.gy, g.ny, r.ny) }, dir: 'HINGE', cost: hingeCost });
    }
  } else if (cur.face === 'front_wall') {
    if (cur.gy === g.ny - 1) {
      const b = grids.bottom;
      out.push({ cell: { face: 'bottom', gx: mapIdx(cur.gx, g.nx, b.nx), gy: b.ny - 1 }, dir: 'HINGE', cost: hingeCost });
    }
    if (cur.gx === 0) {
      const l = grids.left_wall;
      out.push({ cell: { face: 'left_wall', gx: l.nx - 1, gy: mapIdx(cur.gy, g.ny, l.ny) }, dir: 'HINGE', cost: hingeCost });
    }
    if (cur.gx === g.nx - 1) {
      const r = grids.right_wall;
      out.push({ cell: { face: 'right_wall', gx: r.nx - 1, gy: mapIdx(cur.gy, g.ny, r.ny) }, dir: 'HINGE', cost: hingeCost });
    }
  } else if (cur.face === 'left_wall') {
    if (cur.gy === g.ny - 1) {
      const b = grids.bottom;
      out.push({ cell: { face: 'bottom', gx: 0, gy: mapIdx(cur.gx, g.nx, b.ny) }, dir: 'HINGE', cost: hingeCost });
    }
    if (cur.gx === 0) {
      const rw = grids.rear_wall;
      out.push({ cell: { face: 'rear_wall', gx: 0, gy: mapIdx(cur.gy, g.ny, rw.ny) }, dir: 'HINGE', cost: hingeCost });
    }
    if (cur.gx === g.nx - 1) {
      const fw = grids.front_wall;
      out.push({ cell: { face: 'front_wall', gx: 0, gy: mapIdx(cur.gy, g.ny, fw.ny) }, dir: 'HINGE', cost: hingeCost });
    }
  } else if (cur.face === 'right_wall') {
    if (cur.gy === g.ny - 1) {
      const b = grids.bottom;
      out.push({ cell: { face: 'bottom', gx: b.nx - 1, gy: mapIdx(cur.gx, g.nx, b.ny) }, dir: 'HINGE', cost: hingeCost });
    }
    if (cur.gx === 0) {
      const rw = grids.rear_wall;
      out.push({ cell: { face: 'rear_wall', gx: rw.nx - 1, gy: mapIdx(cur.gy, g.ny, rw.ny) }, dir: 'HINGE', cost: hingeCost });
    }
    if (cur.gx === g.nx - 1) {
      const fw = grids.front_wall;
      out.push({ cell: { face: 'front_wall', gx: fw.nx - 1, gy: mapIdx(cur.gy, g.ny, fw.ny) }, dir: 'HINGE', cost: hingeCost });
    }
  } else if (cur.face === 'bottom') {
    if (cur.gy === 0) {
      const rw = grids.rear_wall;
      out.push({ cell: { face: 'rear_wall', gx: mapIdx(cur.gx, g.nx, rw.nx), gy: rw.ny - 1 }, dir: 'HINGE', cost: hingeCost });
    }
    if (cur.gy === g.ny - 1) {
      const fw = grids.front_wall;
      out.push({ cell: { face: 'front_wall', gx: mapIdx(cur.gx, g.nx, fw.nx), gy: fw.ny - 1 }, dir: 'HINGE', cost: hingeCost });
    }
    if (cur.gx === 0) {
      const l = grids.left_wall;
      out.push({ cell: { face: 'left_wall', gx: mapIdx(cur.gy, g.ny, l.nx), gy: l.ny - 1 }, dir: 'HINGE', cost: hingeCost });
    }
    if (cur.gx === g.nx - 1) {
      const r = grids.right_wall;
      out.push({ cell: { face: 'right_wall', gx: mapIdx(cur.gy, g.ny, r.nx), gy: r.ny - 1 }, dir: 'HINGE', cost: hingeCost });
    }
  }

  return out;
}

/**
 * Remove pontos colineares dentro da mesma face mantendo apenas curvas e trocas de face.
 */
function compressWaypoints2D(raw: WireWaypoint2D[]): WireWaypoint2D[] {
  if (raw.length <= 2) return raw;
  const out: WireWaypoint2D[] = [raw[0]];
  for (let i = 1; i < raw.length - 1; i++) {
    const prev = out[out.length - 1];
    const cur = raw[i];
    const next = raw[i + 1];
    if (prev.face !== cur.face || cur.face !== next.face) {
      out.push(cur);
      continue;
    }
    const sameU = Math.abs(prev.uMm - cur.uMm) < 0.5 && Math.abs(cur.uMm - next.uMm) < 0.5;
    const sameV = Math.abs(prev.vMm - cur.vMm) < 0.5 && Math.abs(cur.vMm - next.vMm) < 0.5;
    if (!sameU && !sameV) out.push(cur);
  }
  out.push(raw[raw.length - 1]);
  return out;
}

function estimateLength3D(pts: WireWaypoint3D[]): number {
  let sum = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].xMm - pts[i - 1].xMm;
    const dy = pts[i].yMm - pts[i - 1].yMm;
    const dz = pts[i].zMm - pts[i - 1].zMm;
    sum += Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  return Math.round(sum);
}

export interface AutoWireRouterInput {
  schematicNodes: SchematicNodeForWiring[];
  schematicEdges: SchematicEdgeForWiring[];
  placedItems: PlacedWiringItem[];
  dims: ModuleInnerDimsMm;
  /** Tamanho alvo da célula do grid em mm (padrão 16 mm para bom equilíbrio entre precisão e performance) */
  cellSizeMm?: number;
  /** Sobrescrita manual por rota (`routeId` -> 'wall' | 'direct') */
  routingOverrides?: Record<string, 'wall' | 'direct'>;
}

interface PendingRouteSpec {
  id: string;
  from: PlacedWiringItem;
  to: PlacedWiringItem;
  polarity: InstalledWireRoute['polarity'];
  gaugeMm2: number;
  label?: string;
  relaxed: boolean;
  directDistMm: number;
}

function clampToFace(face: ElectronicMountFace, u: number, v: number, dims: ModuleInnerDimsMm): { uMm: number; vMm: number } {
  const { fw, fh } = getFaceSize(face, dims);
  return {
    uMm: Math.min(fw, Math.max(0, u)),
    vMm: Math.min(fh, Math.max(0, v)),
  };
}

/**
 * Calcula a coordenada exata do borne (em mm locais da face) onde o fio deve partir/chegar,
 * respeitando o desenho físico do componente, a polaridade e a rotação (`rotationDeg`).
 */
export function resolveComponentTerminalUV(
  p: PlacedWiringItem,
  polarity: InstalledWireRoute['polarity'],
  dims: ModuleInnerDimsMm,
  slotIndex = 0,
  slotCount = 1,
  peer?: PlacedWiringItem
): { uMm: number; vMm: number } {
  const rotDeg = Number(p.item.rotationDeg || 0);
  const isRot90 = rotDeg === 90 || rotDeg === 270;
  // Dimensões não rotacionadas (mesmo referencial do SVG interno antes do rotate)
  const bw = isRot90 ? p.chMm : p.cwMm;
  const bh = isRot90 ? p.cwMm : p.chMm;
  const id = p.item.id;

  let lx = 0;
  let ly = 0;

  if (id === 'battery') {
    const sx = bw / 272;
    const sz = bh / 398;
    if (polarity === 'pos') {
      lx = -62 * sx;
      ly = 140 * sz;
    } else if (polarity === 'neg') {
      lx = -62 * sx;
      ly = 68 * sz;
    } else {
      lx = 0;
      ly = 140 * sz;
    }
  } else if (id === 'usina') {
    // Fonte Spark Usina Smart Connect 150A (360 × 200 mm)
    // Furos reais dos cabos 35mm² no bloco de alumínio: x = +170 mm, z = +47 mm (+) / +69 mm (−)
    const sx = bw / 360;
    const sy = bh / 200;
    let lx3d = 170 * sx;
    let lz3d = 47 * sy;
    if (polarity === 'pos') {
      lx3d = 170 * sx;
      lz3d = 47 * sy;
    } else if (polarity === 'neg') {
      lx3d = 170 * sx;
      lz3d = 69 * sy;
    } else if (polarity === 'ac') {
      lx3d = -168 * sx;
      lz3d = 68 * sy;
    } else {
      lx3d = -168 * sx;
      lz3d = 55 * sy;
    }
    const rad = (rotDeg * Math.PI) / 180;
    const du =
      p.face === 'bottom'
        ? -lx3d * Math.cos(rad) - lz3d * Math.sin(rad)
        : -lx3d * Math.cos(rad) + lz3d * Math.sin(rad);
    const dv =
      p.face === 'bottom'
        ? -lx3d * Math.sin(rad) + lz3d * Math.cos(rad)
        : lx3d * Math.sin(rad) + lz3d * Math.cos(rad);
    return clampToFace(p.face, p.uMm + du, p.vMm + dv, dims);
  } else if (id === 'inverter') {
    // Inversor Spark Usina Connect 2000W (275 × 320 mm) / 1000W (220 × 250 mm)
    const s = bw / 275;
    if (polarity === 'pos') {
      lx = -19 * s;
      ly = bh / 2 - 5.5;
    } else if (polarity === 'neg') {
      lx = 19 * s;
      ly = bh / 2 - 5.5;
    } else if (polarity === 'ac') {
      lx = -bw * 0.16;
      ly = -bh / 2 + 5.5;
    } else {
      // Conector RJ Usina Connect
      lx = -bw * 0.165;
      ly = bh / 2 - 11;
    }
  } else if (id === 'b2b') {
    // OLYS DC-DC B2B 30A / 60A: Start II (+), Com. (−), Bord I (+), bloco verde 6 pinos
    if (polarity === 'pos') {
      const peerIsHouse = peer?.item.id === 'battery' || peer?.item.id === 'busbar_pos';
      if (slotCount >= 2) {
        lx = slotIndex % 2 === 0 ? -30 : 10;
      } else {
        lx = peerIsHouse ? 10 : -30;
      }
      ly = bh / 2 - 7;
    } else if (polarity === 'neg') {
      lx = -10;
      ly = bh / 2 - 7;
    } else {
      lx = 45;
      ly = bh / 2 - 15;
    }
  } else if (id === 'mppt') {
    // Bornes inferiores do MPPT (borda -Y do chassi: PV+/−, BAT+/−, LOAD+/−)
    ly = bh / 2 - 2;
    const isSolarPeer = peer?.item.id === 'wire_exit' || (peer?.item.label || '').toLowerCase().includes('solar');
    if (polarity === 'signal') {
      lx = -bw * 0.32;
    } else if (polarity === 'pos') {
      if (isSolarPeer) {
        lx = -28;
      } else {
        const spread = slotCount > 1 ? (slotIndex / Math.max(1, slotCount - 1)) * 2 - 1 : 0;
        lx = -8 + spread * 14;
      }
    } else {
      lx = isSolarPeer ? -16 : 16;
    }
  } else if (id === 'dcdc_converter') {
    // 4 rabichos inferiores: Amarelo, Preto, Branco, Vermelho
    ly = bh / 2 + 6;
    if (polarity === 'pos') {
      lx = slotIndex % 2 === 0 ? 12 : -12;
    } else if (polarity === 'neg') {
      lx = slotIndex % 2 === 0 ? 4 : -4;
    } else {
      lx = -12;
    }
  } else if (id === 'busbar_pos' || id === 'busbar_neg') {
    // Distribui conexões ao longo dos prisioneiros da barra (1×M8 fica no centro)
    if (bw <= 56) {
      lx = 0;
      ly = 0;
    } else {
      const usableHalf = Math.max(10, bw / 2 - 22);
      if (slotCount <= 1) {
        lx = 0;
      } else {
        const t = slotIndex / (slotCount - 1);
        lx = -usableHalf + t * (usableHalf * 2);
      }
      ly = 0;
    }
  } else if (id === 'fuse_box') {
    const is12Way = bh >= 150 || p.item.presetId === 'fuse_box_12way' || (p.item.fuseWayCount || 0) >= 12;
    if (is12Way) {
      if (polarity === 'neg') {
        lx = 0;
        ly = -70;
      } else if (slotIndex === 0 && (peer?.item.id === 'busbar_pos' || peer?.item.id === 'battery' || peer?.item.id === 'breaker')) {
        lx = 0;
        ly = 70;
      } else {
        const row = slotIndex % 6;
        lx = slotIndex % 2 === 0 ? -33.5 : 33.5;
        ly = -12 + row * 13;
      }
    } else {
      const row = slotIndex % 6;
      lx = polarity === 'neg' ? -19.5 : 19.5;
      ly = -33 + row * 15;
    }
  } else if (id === 'shunt_monitor' || id === 'battery_switch') {
    const side = slotIndex % 2 === 0 ? -1 : 1;
    lx = side * Math.max(8, bw / 2 - 12);
    ly = 0;
  } else if (id === 'inline_fuse') {
    // Porta-fusível ANL/MIDI (88 × 38 mm): dois parafusos/bornes nas extremidades (±28 mm em X)
    const side = slotIndex % 2 === 0 ? -1 : 1;
    lx = side * Math.max(12, bw / 2 - 16);
    ly = 0;
  } else if (id === 'breaker') {
    // Disjuntor bipolar DIHOOL (54 × 80 mm): polo (-) à esquerda (-13,5mm) e polo (+) à direita (+13,5mm),
    // com entradas de cabo superior (1/2) e inferior (3/4) a ±38,5mm do centro
    const poleSign = polarity === 'neg' ? -1 : 1;
    lx = poleSign * Math.max(10, bw * 0.25);
    const preferTop =
      peer && peer.face === p.face
        ? peer.vMm < p.vMm
        : slotIndex % 2 === 1;
    ly = (preferTop ? -1 : 1) * Math.max(10, bh * 0.48);
  } else if (id === 'wire_exit') {
    lx = 0;
    ly = 0;
  } else {
    // Demais componentes (tomadas, interruptores, bomba, geladeira): polos separados na borda
    const halfSpread = Math.min(18, bw * 0.22);
    lx = polarity === 'pos' ? -halfSpread : polarity === 'neg' ? halfSpread : 0;
    ly = Math.max(4, bh / 2 - 4);
  }

  const rad = (rotDeg * Math.PI) / 180;
  const rx = lx * Math.cos(rad) - ly * Math.sin(rad);
  const ry = lx * Math.sin(rad) + ly * Math.cos(rad);

  return clampToFace(p.face, p.uMm + rx, p.vMm + ry, dims);
}

/**
 * Calcula automaticamente as ligações internas de um módulo a partir do esquema de 6. Elétrica,
 * buscando o menor caminho ortogonal pelas paredes evitando cruzamentos e sobreposições.
 * Os fios partem dos bornes reais de cada equipamento (bateria segue rota direta relaxada).
 */
export function computeAutoWireRoutes(input: AutoWireRouterInput): InstalledWireRoute[] {
  const { schematicNodes, schematicEdges, placedItems, dims, routingOverrides } = input;
  if (placedItems.length < 2 || schematicEdges.length === 0) return [];

  const nodeToKey = mapSchematicNodesToPlacedKeys(schematicNodes, placedItems);
  const placedByKey = new Map<string, PlacedWiringItem>();
  placedItems.forEach((p) => placedByKey.set(p.key, p));

  // Extrai e deduplica arestas cujas duas pontas estão instaladas neste módulo
  const dedup = new Map<string, PendingRouteSpec>();
  for (const edge of schematicEdges) {
    const kA = nodeToKey.get(edge.source);
    const kB = nodeToKey.get(edge.target);
    if (!kA || !kB || kA === kB) continue;
    const pA = placedByKey.get(kA);
    const pB = placedByKey.get(kB);
    if (!pA || !pB) continue;

    const polarity = mapEdgePolarity(edge.data?.polarity);
    const pairKey = [kA, kB].sort().join('||') + `::${polarity}`;
    const gaugeMm2 = Number(edge.data?.gaugeMm2) > 0 ? Number(edge.data?.gaugeMm2) : 10;
    const existing = dedup.get(pairKey);
    if (existing) {
      if (gaugeMm2 > existing.gaugeMm2) existing.gaugeMm2 = gaugeMm2;
      continue;
    }

    const posA = faceUVToBox3DMm(pA.face, pA.uMm, pA.vMm, dims, 0);
    const posB = faceUVToBox3DMm(pB.face, pB.uMm, pB.vMm, dims, 0);
    const directDistMm = Math.sqrt(
      (posA.xMm - posB.xMm) ** 2 +
      (posA.yMm - posB.yMm) ** 2 +
      (posA.zMm - posB.zMm) ** 2
    );

    const routeId = `auto_${pairKey.replace(/[^a-zA-Z0-9_:-]/g, '_')}`;
    const override = routingOverrides?.[routeId];
    const relaxed = override
      ? override === 'direct'
      : (isRelaxedWireItem(pA.item.id) || isRelaxedWireItem(pB.item.id));
    const fromName = pA.item.label || ELECTRONIC_COMPONENTS_CATALOG[pA.item.id]?.shortName || pA.key;
    const toName = pB.item.label || ELECTRONIC_COMPONENTS_CATALOG[pB.item.id]?.shortName || pB.key;

    dedup.set(pairKey, {
      id: routeId,
      from: pA,
      to: pB,
      polarity,
      gaugeMm2,
      label: edge.data?.customLabel || `${fromName} → ${toName} (${gaugeMm2}mm²)`,
      relaxed,
      directDistMm,
    });
  }

  const specs = Array.from(dedup.values());
  if (specs.length === 0) return [];

  // Ordena: primeiro rotas normais (menores primeiro para ocuparem corredores limpos), depois relaxadas
  specs.sort((a, b) => {
    if (a.relaxed !== b.relaxed) return a.relaxed ? 1 : -1;
    return a.directDistMm - b.directDistMm;
  });

  // Constrói grids discretos das 5 faces internas
  const targetStep = Math.max(10, Math.min(28, input.cellSizeMm ?? 16));
  const grids = {} as Record<ElectronicMountFace, FaceGridInfo>;
  for (const face of ALL_FACES) {
    const { fw, fh } = getFaceSize(face, dims);
    const nx = Math.max(4, Math.min(48, Math.round(fw / targetStep)));
    const ny = Math.max(4, Math.min(48, Math.round(fh / targetStep)));
    grids[face] = {
      face,
      fw,
      fh,
      nx,
      ny,
      stepX: fw / nx,
      stepY: fh / ny,
    };
  }

  // Marca células ocupadas por corpos de componentes (para desvio dos fios normais)
  const obstacleOwners = new Map<string, Set<string>>();
  for (const p of placedItems) {
    const g = grids[p.face];
    const minU = Math.max(0, p.uMm - p.cwMm / 2 - 4);
    const maxU = Math.min(g.fw, p.uMm + p.cwMm / 2 + 4);
    const minV = Math.max(0, p.vMm - p.chMm / 2 - 4);
    const maxV = Math.min(g.fh, p.vMm + p.chMm / 2 + 4);
    const c0 = uvToCell(g, minU, minV);
    const c1 = uvToCell(g, maxU, maxV);
    for (let gx = c0.gx; gx <= c1.gx; gx++) {
      for (let gy = c0.gy; gy <= c1.gy; gy++) {
        const ck = cellKey(p.face, gx, gy);
        let s = obstacleOwners.get(ck);
        if (!s) {
          s = new Set();
          obstacleOwners.set(ck, s);
        }
        s.add(p.key);
      }
    }
  }

  // Conta quantas conexões de cada polaridade chegam em cada componente (para distribuir nos bornes/prisioneiros)
  const slotCounters = new Map<string, number>();
  const slotTotals = new Map<string, number>();
  for (const spec of specs) {
    const kFrom = `${spec.from.key}::${spec.polarity}`;
    const kTo = `${spec.to.key}::${spec.polarity}`;
    slotTotals.set(kFrom, (slotTotals.get(kFrom) || 0) + 1);
    slotTotals.set(kTo, (slotTotals.get(kTo) || 0) + 1);
  }
  const takeSlot = (key: string, polarity: InstalledWireRoute['polarity']) => {
    const ck = `${key}::${polarity}`;
    const idx = slotCounters.get(ck) || 0;
    slotCounters.set(ck, idx + 1);
    return { slotIndex: idx, slotCount: slotTotals.get(ck) || 1 };
  };

  // Rastreia células e direções já ocupadas por fios anteriores para evitar sobreposição/cruzamento
  const wireOccupied = new Map<string, Set<'H' | 'V' | 'HINGE'>>();

  const results: InstalledWireRoute[] = [];

  for (let rIdx = 0; rIdx < specs.length; rIdx++) {
    const spec = specs[rIdx];
    const radiusMm = getRealWireRadiusMm(spec.gaugeMm2);
    const liftMm = Math.round((radiusMm + 1.5 + (rIdx % 3) * 0.3) * 10) / 10;

    // Resolve exatamente os bornes de origem e destino (respeitando polaridade, rotação e múltiplos pinos)
    const fromSlot = takeSlot(spec.from.key, spec.polarity);
    const toSlot = takeSlot(spec.to.key, spec.polarity);
    const fromTerm = resolveComponentTerminalUV(
      spec.from,
      spec.polarity,
      dims,
      fromSlot.slotIndex,
      fromSlot.slotCount,
      spec.to
    );
    const toTerm = resolveComponentTerminalUV(
      spec.to,
      spec.polarity,
      dims,
      toSlot.slotIndex,
      toSlot.slotCount,
      spec.from
    );

    const fromLift3D = getComponentTerminalLiftMm(spec.from.item.id, liftMm);
    const toLift3D = getComponentTerminalLiftMm(spec.to.item.id, liftMm);

    // ─── ROTA RELAXADA (Apenas Bateria) ────────────────────────────────────
    if (spec.relaxed) {
      const pFrom3D = faceUVToBox3DMm(spec.from.face, fromTerm.uMm, fromTerm.vMm, dims, fromLift3D);
      const pTo3D = faceUVToBox3DMm(spec.to.face, toTerm.uMm, toTerm.vMm, dims, toLift3D);
      const mid3D: WireWaypoint3D = {
        xMm: +((pFrom3D.xMm + pTo3D.xMm) / 2).toFixed(2),
        yMm: +(Math.max(pFrom3D.yMm, pTo3D.yMm) * 0.92 + Math.min(pFrom3D.yMm, pTo3D.yMm) * 0.08).toFixed(2),
        zMm: +((pFrom3D.zMm + pTo3D.zMm) / 2).toFixed(2),
      };
      const waypoints2d: WireWaypoint2D[] = [
        { face: spec.from.face, uMm: Math.round(fromTerm.uMm), vMm: Math.round(fromTerm.vMm) },
        { face: spec.to.face, uMm: Math.round(toTerm.uMm), vMm: Math.round(toTerm.vMm) },
      ];
      const waypoints3d = [pFrom3D, mid3D, pTo3D];
      results.push({
        id: spec.id,
        fromKey: spec.from.key,
        toKey: spec.to.key,
        polarity: spec.polarity,
        gaugeMm2: spec.gaugeMm2,
        label: spec.label,
        autoGenerated: true,
        relaxed: true,
        waypoints2d,
        waypoints3d,
        lengthMm: estimateLength3D(waypoints3d),
      });
      continue;
    }

    // ─── ROTA AUTOMÁTICA A* PELA PAREDE EVITANDO SOBREPOSIÇÃO / CRUZAMENTO ──
    const getUsinaStubUV = (p: PlacedWiringItem, fallback: { uMm: number; vMm: number }) => {
      if (p.item.id !== 'usina' || (spec.polarity !== 'pos' && spec.polarity !== 'neg')) return fallback;
      const rotDeg = Number(p.item.rotationDeg || 0);
      const isRot90 = rotDeg === 90 || rotDeg === 270;
      const bw = isRot90 ? p.chMm : p.cwMm;
      const bh = isRot90 ? p.cwMm : p.chMm;
      const sx = bw / 360;
      const sy = bh / 200;
      const lx3d = 188 * sx;
      const lz3d = (spec.polarity === 'pos' ? 47 : 69) * sy;
      const rad = (rotDeg * Math.PI) / 180;
      const du = p.face === 'bottom' ? -lx3d * Math.cos(rad) - lz3d * Math.sin(rad) : -lx3d * Math.cos(rad) + lz3d * Math.sin(rad);
      const dv = p.face === 'bottom' ? -lx3d * Math.sin(rad) + lz3d * Math.cos(rad) : lx3d * Math.sin(rad) + lz3d * Math.cos(rad);
      return clampToFace(p.face, p.uMm + du, p.vMm + dv, dims);
    };
    const fromExit = getUsinaStubUV(spec.from, fromTerm);
    const toEntry = getUsinaStubUV(spec.to, toTerm);

    const startG = grids[spec.from.face];
    const goalG = grids[spec.to.face];
    const startC = uvToCell(startG, fromExit.uMm, fromExit.vMm);
    const goalC = uvToCell(goalG, toEntry.uMm, toEntry.vMm);
    const startCell: GridCell = { face: spec.from.face, gx: startC.gx, gy: startC.gy };
    const goalCell: GridCell = { face: spec.to.face, gx: goalC.gx, gy: goalC.gy };
    const startKey = cellKey(startCell.face, startCell.gx, startCell.gy);
    const goalKey = cellKey(goalCell.face, goalCell.gx, goalCell.gy);

    const goal3D = faceUVToBox3DMm(spec.to.face, toEntry.uMm, toEntry.vMm, dims, 0);

    const heuristic = (c: GridCell) => {
      const uv = cellToUV(grids[c.face], c.gx, c.gy);
      const p3 = faceUVToBox3DMm(c.face, uv.uMm, uv.vMm, dims, 0);
      return (
        Math.abs(p3.xMm - goal3D.xMm) +
        Math.abs(p3.yMm - goal3D.yMm) +
        Math.abs(p3.zMm - goal3D.zMm)
      );
    };

    const OBSTACLE_PENALTY = 55;
    const OVERLAP_PENALTY = 190;
    const CROSS_PENALTY = 340;
    const TURN_PENALTY = 10;
    const ADJACENT_PENALTY = 26;

    const gScore = new Map<string, number>();
    const cameFrom = new Map<string, { prevKey: string; cell: GridCell; dir: 'H' | 'V' | 'HINGE' }>();
    const stateCell = new Map<string, GridCell>();
    const open = new MinHeap<string>();
    const closed = new Set<string>();

    gScore.set(startKey, 0);
    stateCell.set(startKey, startCell);
    open.push(startKey, heuristic(startCell));

    let foundKey: string | null = null;
    const maxIters = 14000;
    let iters = 0;

    while (open.size > 0 && iters < maxIters) {
      iters++;
      const curKey = open.pop()!;
      if (closed.has(curKey)) continue;
      if (curKey === goalKey) {
        foundKey = curKey;
        break;
      }
      closed.add(curKey);

      const cur = stateCell.get(curKey)!;
      const curG = gScore.get(curKey) ?? Infinity;
      const prevDir = cameFrom.get(curKey)?.dir;

      for (const nb of getSurfaceNeighbors(cur, grids)) {
        const nbKey = cellKey(nb.cell.face, nb.cell.gx, nb.cell.gy);
        if (closed.has(nbKey)) continue;

        let stepCost = nb.cost;

        // Penalidade leve em curvas para manter chicote limpo e reto
        if (prevDir && prevDir !== nb.dir) {
          stepCost += TURN_PENALTY;
        }

        // Não penaliza apenas o ponto de saída/chegada imediato; desvia do corpo dos componentes (inclusive o próprio)
        const nearStart =
          nb.cell.face === startCell.face &&
          Math.abs(nb.cell.gx - startCell.gx) <= 1 &&
          Math.abs(nb.cell.gy - startCell.gy) <= 1;
        const nearGoal =
          nb.cell.face === goalCell.face &&
          Math.abs(nb.cell.gx - goalCell.gx) <= 1 &&
          Math.abs(nb.cell.gy - goalCell.gy) <= 1;

        if (nbKey !== startKey && nbKey !== goalKey) {
          const owners = obstacleOwners.get(nbKey);
          if (owners && owners.size > 0 && !nearStart && !nearGoal) {
            stepCost += OBSTACLE_PENALTY;
          }

          // Evita passar por cima ou cruzar fios já roteados
          const occDirs = wireOccupied.get(nbKey);
          if (occDirs) {
            if (occDirs.has(nb.dir)) {
              stepCost += OVERLAP_PENALTY;
            } else {
              stepCost += CROSS_PENALTY;
            }
          } else {
            // Pequena preferência por deixar 1 célula de respiro lateral ao lado de outro fio
            const gInfo = grids[nb.cell.face];
            const adj =
              wireOccupied.has(cellKey(nb.cell.face, nb.cell.gx - 1, nb.cell.gy)) ||
              wireOccupied.has(cellKey(nb.cell.face, nb.cell.gx + 1, nb.cell.gy)) ||
              wireOccupied.has(cellKey(nb.cell.face, nb.cell.gx, Math.max(0, nb.cell.gy - 1))) ||
              wireOccupied.has(cellKey(nb.cell.face, nb.cell.gx, Math.min(gInfo.ny - 1, nb.cell.gy + 1)));
            if (adj) stepCost += ADJACENT_PENALTY;
          }
        }

        const tentative = curG + stepCost;
        if (tentative < (gScore.get(nbKey) ?? Infinity)) {
          gScore.set(nbKey, tentative);
          cameFrom.set(nbKey, { prevKey: curKey, cell: cur, dir: nb.dir });
          stateCell.set(nbKey, nb.cell);
          open.push(nbKey, tentative + heuristic(nb.cell));
        }
      }
    }

    // Reconstrói o caminho e registra células ocupadas
    const pathCells: GridCell[] = [];
    const pathDirs: Array<'H' | 'V' | 'HINGE'> = [];
    if (foundKey) {
      let curK = foundKey;
      while (curK) {
        const c = stateCell.get(curK)!;
        pathCells.push(c);
        const rec = cameFrom.get(curK);
        if (!rec) break;
        pathDirs.push(rec.dir);
        curK = rec.prevKey;
      }
      pathCells.reverse();
      pathDirs.reverse();
    } else {
      // Fallback seguro: origem → destino
      pathCells.push(startCell, goalCell);
      pathDirs.push('HINGE');
    }

    // Registra ocupação das células intermediárias
    for (let i = 1; i < pathCells.length - 1; i++) {
      const c = pathCells[i];
      const d = pathDirs[i - 1] || 'H';
      const ck = cellKey(c.face, c.gx, c.gy);
      let s = wireOccupied.get(ck);
      if (!s) {
        s = new Set();
        wireOccupied.set(ck, s);
      }
      s.add(d);
    }

    // Converte para waypoints 2D (partindo e chegando exatamente nos bornes reais dos componentes)
    const raw2d: WireWaypoint2D[] = [
      { face: spec.from.face, uMm: Math.round(fromTerm.uMm), vMm: Math.round(fromTerm.vMm) },
    ];
    if (Math.abs(fromExit.uMm - fromTerm.uMm) > 1 || Math.abs(fromExit.vMm - fromTerm.vMm) > 1) {
      raw2d.push({ face: spec.from.face, uMm: Math.round(fromExit.uMm), vMm: Math.round(fromExit.vMm) });
    }
    for (let i = 1; i < pathCells.length - 1; i++) {
      const c = pathCells[i];
      const prev = pathCells[i - 1];
      const g = grids[c.face];
      const uv = cellToUV(g, c.gx, c.gy);
      // Saída ortogonal do borne inicial até a primeira célula
      if (i === 1 && prev.face === c.face) {
        const last = raw2d[raw2d.length - 1];
        const nextU = Math.round(uv.uMm);
        const nextV = Math.round(uv.vMm);
        if (Math.abs(last.uMm - nextU) > 1 && Math.abs(last.vMm - nextV) > 1) {
          raw2d.push({ face: c.face, uMm: nextU, vMm: last.vMm });
        }
      }
      // Ao trocar de face, ancora um ponto exatamente na aresta da face anterior e na aresta da nova face
      if (prev.face !== c.face) {
        const prevG = grids[prev.face];
        const prevUV = cellToUV(prevG, prev.gx, prev.gy);
        raw2d.push({
          face: prev.face,
          uMm: Math.round(snapToEdgeU(prev.face, c.face, prevUV.uMm, prevG.fw)),
          vMm: Math.round(snapToEdgeV(prev.face, c.face, prevUV.vMm, prevG.fh)),
        });
        raw2d.push({
          face: c.face,
          uMm: Math.round(snapToEdgeU(c.face, prev.face, uv.uMm, g.fw)),
          vMm: Math.round(snapToEdgeV(c.face, prev.face, uv.vMm, g.fh)),
        });
      }
      raw2d.push({
        face: c.face,
        uMm: Math.round(uv.uMm),
        vMm: Math.round(uv.vMm),
      });
    }
    const endU = Math.round(toTerm.uMm);
    const endV = Math.round(toTerm.vMm);
    const entryU = Math.round(toEntry.uMm);
    const entryV = Math.round(toEntry.vMm);
    const prevEnd = raw2d[raw2d.length - 1];
    if (prevEnd.face === spec.to.face && Math.abs(prevEnd.uMm - entryU) > 1 && Math.abs(prevEnd.vMm - entryV) > 1) {
      raw2d.push({ face: spec.to.face, uMm: entryU, vMm: prevEnd.vMm });
    }
    if (Math.abs(entryU - endU) > 1 || Math.abs(entryV - endV) > 1) {
      raw2d.push({ face: spec.to.face, uMm: entryU, vMm: entryV });
    }
    raw2d.push({ face: spec.to.face, uMm: endU, vMm: endV });

    const waypoints2d = compressWaypoints2D(raw2d);
    const isBackRouted = (id: string) => id === 'fuse_box' || id === 'breaker' || id === 'breaker_enclosure';
    const fromIsFuseBox = isBackRouted(spec.from.item.id);
    const toIsFuseBox = isBackRouted(spec.to.item.id);
    let waypoints3d = waypoints2d.map((wp, idx) => {
      const isStart = idx === 0;
      const isEnd = idx === waypoints2d.length - 1;
      const routeBehindFace =
        (fromIsFuseBox && wp.face === spec.from.face) ||
        (toIsFuseBox && wp.face === spec.to.face);
      const wpLift = isStart
        ? fromLift3D
        : isEnd
          ? toLift3D
          : routeBehindFace
            ? getFaceBackLiftMm(wp.face, dims)
            : liftMm;
      return faceUVToBox3DMm(wp.face, wp.uMm, wp.vMm, dims, wpLift);
    });
    if (fromIsFuseBox && waypoints3d.length >= 2) {
      const backStart = faceUVToBox3DMm(
        spec.from.face,
        fromTerm.uMm,
        fromTerm.vMm,
        dims,
        getFaceBackLiftMm(spec.from.face, dims)
      );
      waypoints3d = [waypoints3d[0], backStart, ...waypoints3d.slice(1)];
    }
    if (toIsFuseBox && waypoints3d.length >= 2) {
      const backEnd = faceUVToBox3DMm(
        spec.to.face,
        toTerm.uMm,
        toTerm.vMm,
        dims,
        getFaceBackLiftMm(spec.to.face, dims)
      );
      waypoints3d = [...waypoints3d.slice(0, -1), backEnd, waypoints3d[waypoints3d.length - 1]];
    }

    results.push({
      id: spec.id,
      fromKey: spec.from.key,
      toKey: spec.to.key,
      polarity: spec.polarity,
      gaugeMm2: spec.gaugeMm2,
      label: spec.label,
      autoGenerated: true,
      relaxed: false,
      waypoints2d,
      waypoints3d,
      lengthMm: estimateLength3D(waypoints3d),
    });
  }

  return results;
}

function snapToEdgeU(face: ElectronicMountFace, other: ElectronicMountFace, u: number, fw: number): number {
  if ((face === 'rear_wall' || face === 'front_wall' || face === 'bottom') && other === 'left_wall') return 0;
  if ((face === 'rear_wall' || face === 'front_wall' || face === 'bottom') && other === 'right_wall') return fw;
  if ((face === 'left_wall' || face === 'right_wall') && other === 'rear_wall') return 0;
  if ((face === 'left_wall' || face === 'right_wall') && other === 'front_wall') return fw;
  return u;
}

function snapToEdgeV(face: ElectronicMountFace, other: ElectronicMountFace, v: number, fh: number): number {
  if (face !== 'bottom' && other === 'bottom') return fh;
  if (face === 'bottom' && other === 'rear_wall') return 0;
  if (face === 'bottom' && other === 'front_wall') return fh;
  return v;
}

export interface CrossLevelWireRouterInput {
  schematicNodes: SchematicNodeForWiring[];
  schematicEdges: SchematicEdgeForWiring[];
  lowerItems: PlacedWiringItem[];
  upperItems: PlacedWiringItem[];
  lowerDims: ModuleInnerDimsMm;
  upperDims: ModuleInnerDimsMm;
  upperOffsetMm: { xMm: number; yMm: number; zMm: number };
}

/**
 * Calcula rotas de fiação entre componentes da parte inferior e do armário aéreo superior
 * pertencentes ao mesmo módulo.
 */
export function computeCrossLevelWireRoutes(input: CrossLevelWireRouterInput): InstalledWireRoute[] {
  const {
    schematicNodes,
    schematicEdges,
    lowerItems,
    upperItems,
    lowerDims,
    upperDims,
    upperOffsetMm,
  } = input;

  if (lowerItems.length === 0 || upperItems.length === 0 || schematicEdges.length === 0) return [];

  const lowerKeys = new Set(lowerItems.map((p) => p.key));
  const upperKeys = new Set(upperItems.map((p) => p.key));
  const allItems = [...lowerItems, ...upperItems];
  const nodeToKey = mapSchematicNodesToPlacedKeys(schematicNodes, allItems);
  const placedByKey = new Map<string, PlacedWiringItem>();
  allItems.forEach((p) => placedByKey.set(p.key, p));

  const dedup = new Map<string, {
    id: string;
    from: PlacedWiringItem;
    to: PlacedWiringItem;
    fromIsUpper: boolean;
    polarity: InstalledWireRoute['polarity'];
    gaugeMm2: number;
    label: string;
  }>();

  for (const edge of schematicEdges) {
    const kA = nodeToKey.get(edge.source);
    const kB = nodeToKey.get(edge.target);
    if (!kA || !kB || kA === kB) continue;

    const aInLower = lowerKeys.has(kA);
    const aInUpper = upperKeys.has(kA);
    const bInLower = lowerKeys.has(kB);
    const bInUpper = upperKeys.has(kB);

    // Somente arestas que cruzam parte inferior <-> armário aéreo
    if (!((aInLower && bInUpper) || (aInUpper && bInLower))) continue;

    const pA = placedByKey.get(kA);
    const pB = placedByKey.get(kB);
    if (!pA || !pB) continue;

    const polarity = mapEdgePolarity(edge.data?.polarity);
    const pairKey = [kA, kB].sort().join('||') + `::${polarity}`;
    const gaugeMm2 = Number(edge.data?.gaugeMm2) > 0 ? Number(edge.data?.gaugeMm2) : 10;
    const existing = dedup.get(pairKey);
    if (existing) {
      if (gaugeMm2 > existing.gaugeMm2) existing.gaugeMm2 = gaugeMm2;
      continue;
    }

    const fromName = pA.item.label || ELECTRONIC_COMPONENTS_CATALOG[pA.item.id]?.shortName || pA.key;
    const toName = pB.item.label || ELECTRONIC_COMPONENTS_CATALOG[pB.item.id]?.shortName || pB.key;

    dedup.set(pairKey, {
      id: `cross_${pairKey.replace(/[^a-zA-Z0-9_:-]/g, '_')}`,
      from: pA,
      to: pB,
      fromIsUpper: aInUpper,
      polarity,
      gaugeMm2,
      label: edge.data?.customLabel || `${fromName} → ${toName} (${gaugeMm2}mm²)`,
    });
  }

  const specs = Array.from(dedup.values());
  if (specs.length === 0) return [];

  const slotTotals = new Map<string, number>();
  const slotCounters = new Map<string, number>();
  for (const s of specs) {
    const k1 = `${s.from.key}::${s.polarity}`;
    const k2 = `${s.to.key}::${s.polarity}`;
    slotTotals.set(k1, (slotTotals.get(k1) || 0) + 1);
    slotTotals.set(k2, (slotTotals.get(k2) || 0) + 1);
  }
  const takeSlot = (key: string, polarity: InstalledWireRoute['polarity']) => {
    const ck = `${key}::${polarity}`;
    const idx = slotCounters.get(ck) || 0;
    slotCounters.set(ck, idx + 1);
    return { slotIndex: idx, slotCount: slotTotals.get(ck) || 1 };
  };

  const results: InstalledWireRoute[] = [];
  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const radiusMm = getRealWireRadiusMm(spec.gaugeMm2);
    const liftMm = Math.round((radiusMm + 1.5 + (i % 3) * 0.3) * 10) / 10;

    const fromDims = spec.fromIsUpper ? upperDims : lowerDims;
    const toDims = spec.fromIsUpper ? lowerDims : upperDims;

    const fromSlot = takeSlot(spec.from.key, spec.polarity);
    const toSlot = takeSlot(spec.to.key, spec.polarity);
    const fromPeer = {
      ...spec.to,
      face: spec.from.face,
      vMm: spec.fromIsUpper ? spec.from.vMm + 10000 : spec.from.vMm - 10000,
    };
    const toPeer = {
      ...spec.from,
      face: spec.to.face,
      vMm: spec.fromIsUpper ? spec.to.vMm - 10000 : spec.to.vMm + 10000,
    };
    const fromTerm = resolveComponentTerminalUV(spec.from, spec.polarity, fromDims, fromSlot.slotIndex, fromSlot.slotCount, fromPeer);
    const toTerm = resolveComponentTerminalUV(spec.to, spec.polarity, toDims, toSlot.slotIndex, toSlot.slotCount, toPeer);

    const fromLift3D = getComponentTerminalLiftMm(spec.from.item.id, liftMm);
    const toLift3D = getComponentTerminalLiftMm(spec.to.item.id, liftMm);

    const rawFrom3D = faceUVToBox3DMm(spec.from.face, fromTerm.uMm, fromTerm.vMm, fromDims, fromLift3D);
    const rawTo3D = faceUVToBox3DMm(spec.to.face, toTerm.uMm, toTerm.vMm, toDims, toLift3D);

    const pFrom3D: WireWaypoint3D = spec.fromIsUpper
      ? {
          xMm: +(rawFrom3D.xMm + upperOffsetMm.xMm).toFixed(2),
          yMm: +(rawFrom3D.yMm + upperOffsetMm.yMm).toFixed(2),
          zMm: +(rawFrom3D.zMm + upperOffsetMm.zMm).toFixed(2),
        }
      : rawFrom3D;

    const pTo3D: WireWaypoint3D = !spec.fromIsUpper
      ? {
          xMm: +(rawTo3D.xMm + upperOffsetMm.xMm).toFixed(2),
          yMm: +(rawTo3D.yMm + upperOffsetMm.yMm).toFixed(2),
          zMm: +(rawTo3D.zMm + upperOffsetMm.zMm).toFixed(2),
        }
      : rawTo3D;

    const lowerTopY = lowerDims.hMm / 2 - 14;
    const upperBotY = upperOffsetMm.yMm - upperDims.hMm / 2 + 14;
    const isBackRouted = (id: string) => id === 'fuse_box' || id === 'breaker' || id === 'breaker_enclosure';
    const fromIsFuseBox = isBackRouted(spec.from.item.id);
    const toIsFuseBox = isBackRouted(spec.to.item.id);

    const addOffset = (wp: WireWaypoint3D, apply: boolean): WireWaypoint3D =>
      apply
        ? {
            xMm: +(wp.xMm + upperOffsetMm.xMm).toFixed(2),
            yMm: +(wp.yMm + upperOffsetMm.yMm).toFixed(2),
            zMm: +(wp.zMm + upperOffsetMm.zMm).toFixed(2),
          }
        : wp;

    const pBackFrom = fromIsFuseBox
      ? addOffset(
          faceUVToBox3DMm(spec.from.face, fromTerm.uMm, fromTerm.vMm, fromDims, getFaceBackLiftMm(spec.from.face, fromDims)),
          spec.fromIsUpper
        )
      : pFrom3D;
    const pBackTo = toIsFuseBox
      ? addOffset(
          faceUVToBox3DMm(spec.to.face, toTerm.uMm, toTerm.vMm, toDims, getFaceBackLiftMm(spec.to.face, toDims)),
          !spec.fromIsUpper
        )
      : pTo3D;

    const wpMid1: WireWaypoint3D = {
      xMm: pBackFrom.xMm,
      yMm: +(spec.fromIsUpper ? upperBotY : lowerTopY).toFixed(2),
      zMm: pBackFrom.zMm,
    };
    const wpMid2: WireWaypoint3D = {
      xMm: pBackTo.xMm,
      yMm: +(spec.fromIsUpper ? lowerTopY : upperBotY).toFixed(2),
      zMm: pBackTo.zMm,
    };

    const waypoints3d: WireWaypoint3D[] = [
      pFrom3D,
      ...(fromIsFuseBox ? [pBackFrom] : []),
      wpMid1,
      wpMid2,
      ...(toIsFuseBox ? [pBackTo] : []),
      pTo3D,
    ];
    const waypoints2d: WireWaypoint2D[] = [
      { face: spec.from.face, uMm: Math.round(fromTerm.uMm), vMm: Math.round(fromTerm.vMm) },
      { face: spec.to.face, uMm: Math.round(toTerm.uMm), vMm: Math.round(toTerm.vMm) },
    ];

    results.push({
      id: spec.id,
      fromKey: spec.from.key,
      toKey: spec.to.key,
      polarity: spec.polarity,
      gaugeMm2: spec.gaugeMm2,
      label: spec.label,
      autoGenerated: true,
      relaxed: true,
      crossLevel: true,
      waypoints2d,
      waypoints3d,
      lengthMm: estimateLength3D(waypoints3d),
    });
  }

  return results;
}
