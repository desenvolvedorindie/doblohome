import {
  InternalBoxItem,
  InternalGridConfig,
  UpperCabinetSide,
  BoxSlideDirection,
  MattressFoamDensity,
  getMattressFoamName,
  getAvailableSlideDirections,
  getFoldingBracketForHeight,
  getUpperCabinetClosure,
  getUpperCabinetShelfDoorDiscountMm,
} from '../types';
import { DEFAULT_SINK_PRESETS } from '../data/sinkPresets';
import type { InstalledWeightItem } from './weightCalculator';

const FLOOR_Y = 0.48;
const CEILING_Y = 1.72;
const SLIDE_CLEARANCE_PER_SIDE = 0.013;

/**
 * Densidade volumétrica real (kg/m³) por tipo de material / madeira.
 * Em 15 mm: Compensado Naval = 9.75 kg/m², Madeira Nobre = 10.50 kg/m², MDF = 11.25 kg/m².
 */
export function getWoodDensityKgM3(material?: string): number {
  switch (material) {
    case 'white_mdf':
    case 'gray_mdf':
    case 'wood_mdf':
    case 'black_mdf':
    case 'sand_mdf':
      return 750;
    case 'dark_wood':
      return 700;
    case 'teak':
      return 660;
    case 'plywood':
      return 650;
    case 'freijo':
      return 600;
    case 'cedro':
      return 530;
    case 'pinus':
    case 'pine_block':
      return 520;
    case 'aluminum_box':
    case 'aluminum':
      // Equivalente a painel modular estrutural em alumínio composto/oco (15mm -> ~6.3 kg/m²)
      return 420;
    default:
      return 650;
  }
}

function getBoxMaterialLabel(material?: string): string {
  switch (material) {
    case 'white_mdf':
      return 'MDF Branco';
    case 'dark_wood':
      return 'Madeira Nobre';
    case 'aluminum_box':
      return 'Alumínio Modular';
    case 'plywood':
    default:
      return 'Compensado Naval';
  }
}

function getCeilingWoodLabel(wood?: string): string {
  switch (wood) {
    case 'pinus':
      return 'Pinus Claro';
    case 'freijo':
      return 'Freijó Nobre';
    case 'teak':
      return 'Teca Náutica';
    case 'dark_wood':
      return 'Imbuia Nobre';
    case 'cedro':
      return 'Cedro Rosa';
    case 'plywood':
      return 'Compensado Naval';
    case 'white_mdf':
      return 'MDF Branco';
    default:
      return 'Freijó Nobre';
  }
}

function getCeilingSheetLabel(mat?: string): string {
  switch (mat) {
    case 'plywood':
      return 'Compensado Naval';
    case 'gray_mdf':
      return 'MDF Cinza';
    case 'wood_mdf':
      return 'MDF Amadeirado';
    case 'black_mdf':
      return 'MDF Preto';
    case 'sand_mdf':
      return 'MDF Areia';
    case 'white_mdf':
    default:
      return 'MDF Branco';
  }
}

function getRearShelfFinishLabel(finish?: string): string {
  switch (finish) {
    case 'teak':
      return 'Teca Naval';
    case 'dark_wood':
      return 'Imbuia Nobre';
    case 'plywood':
      return 'Compensado Naval';
    case 'pine_block':
    default:
      return 'Pinus Finger-Joint';
  }
}

function getBoxThicknessM(box: InternalBoxItem) {
  const dMm = box.thicknessMm || 15;
  const p = box.panelThickness;
  const cabinetMm = (p?.cabinet ?? dMm) || 15;
  const isSlidingUpper =
    box.upperCabinet &&
    (box.upperCabinetClosure === 'sliding_doors' ||
      (box.upperCabinetClosure === undefined && box.upperCabinetDoors === undefined));
  const defaultDoorMm = isSlidingUpper ? 6 : cabinetMm;

  return {
    defaultMm: dMm,
    default: dMm / 1000,
    top: ((p?.top ?? dMm) || 15) / 1000,
    bottom: ((p?.bottom ?? dMm) || 15) / 1000,
    left: ((p?.left ?? dMm) || 15) / 1000,
    right: ((p?.right ?? dMm) || 15) / 1000,
    front: ((p?.front ?? dMm) || 15) / 1000,
    rear: ((p?.rear ?? dMm) || 15) / 1000,
    cabinet: cabinetMm / 1000,
    cabinetMm,
    door: ((p?.door ?? defaultDoorMm) || defaultDoorMm) / 1000,
    doorMm: (p?.door ?? defaultDoorMm) || defaultDoorMm,
    tray: ((p?.tray ?? dMm) || 15) / 1000,
    trayMm: (p?.tray ?? dMm) || 15,
    slat: ((p?.slat ?? dMm) || 15) / 1000,
    slatMm: (p?.slat ?? dMm) || 15,
    shelf: ((p?.shelf ?? dMm) || 15) / 1000,
    shelfMm: (p?.shelf ?? dMm) || 15,
  };
}

function resolveSlideDirection(box: InternalBoxItem, allBoxes: InternalBoxItem[]): BoxSlideDirection {
  if (box.slideDirection) return box.slideDirection;
  const availableDirs = getAvailableSlideDirections(box, allBoxes);
  const firstFree = availableDirs.find((d) => d.isAvailable)?.direction;
  return firstFree || 'rear';
}

function getSinkCutoutAreaM2(box: InternalBoxItem): number {
  const preset = DEFAULT_SINK_PRESETS.find((p) => p.id === box.sinkPresetId);
  if (preset) {
    const wM = (preset.cutoutWidthMm || preset.width || 340) / 1000;
    const lM = (preset.cutoutLengthMm || preset.length || 280) / 1000;
    if (preset.shape === 'round') {
      const r = Math.min(wM, lM) / 2;
      return Math.PI * r * r;
    }
    return wM * lM;
  }
  return 0.34 * 0.28;
}

function getFoldingBracketPairWeightKg(inches: number): number {
  if (inches <= 8) return 0.7;
  if (inches <= 10) return 0.85;
  if (inches <= 12) return 1.0;
  if (inches <= 16) return 1.3;
  if (inches <= 18) return 1.5;
  return 1.7;
}

export interface InternalBoxPlanRectMm {
  id: string;
  name: string;
  color: string;
  type: InternalBoxItem['type'];
  xMinMm: number;
  xMaxMm: number;
  zMinMm: number;
  zMaxMm: number;
  yMinMm: number;
  yMaxMm: number;
  centerXMm: number;
  centerZMm: number;
  hasUpperCabinet: boolean;
}

export function getInternalLayoutPlanMm(
  internalGrid: InternalGridConfig,
  internalBoxes: InternalBoxItem[]
): {
  gridXMinMm: number;
  gridXMaxMm: number;
  gridZMinMm: number;
  gridZMaxMm: number;
  colsX: number;
  rowsZ: number;
  boxes: InternalBoxPlanRectMm[];
} {
  const colsX = Math.max(1, internalGrid.colsX || 3);
  const rowsZ = Math.max(1, internalGrid.rowsZ || 4);
  const gridWMm = internalGrid.widthMm || 1200;
  const gridLMm = internalGrid.lengthMm || 1700;

  const boxes: InternalBoxPlanRectMm[] = internalBoxes.map((box) => {
    const g = getBoxEffectiveGeometry(box, internalGrid);
    const halfWMm = (g.widthM * 1000) / 2;
    const halfLMm = (g.lengthM * 1000) / 2;
    const cxMm = g.centerX * 1000;
    const czMm = g.centerZ * 1000;
    const yMinMm = Math.round(FLOOR_Y * 1000);
    const yMaxMm = Math.round((FLOOR_Y + g.heightM) * 1000);
    return {
      id: box.id,
      name: box.name,
      color: box.color || '#38bdf8',
      type: box.type,
      xMinMm: Math.round(cxMm - halfWMm),
      xMaxMm: Math.round(cxMm + halfWMm),
      zMinMm: Math.round(czMm - halfLMm),
      zMaxMm: Math.round(czMm + halfLMm),
      yMinMm,
      yMaxMm,
      centerXMm: Math.round(cxMm),
      centerZMm: Math.round(czMm),
      hasUpperCabinet: Boolean(box.upperCabinet),
    };
  });

  return {
    gridXMinMm: Math.round(-gridWMm / 2),
    gridXMaxMm: Math.round(gridWMm / 2),
    gridZMinMm: Math.round(200 - gridLMm),
    gridZMaxMm: 200,
    colsX,
    rowsZ,
    boxes,
  };
}

function getBoxEffectiveGeometry(box: InternalBoxItem, grid: InternalGridConfig) {
  const cols = Math.max(1, grid.colsX || 3);
  const rows = Math.max(1, grid.rowsZ || 4);
  const gridWM = (grid.widthMm || 1200) / 1000;
  const gridLM = (grid.lengthMm || 1700) / 1000;
  const colWidthM = gridWM / cols;
  const rowLengthM = gridLM / rows;

  const colStart = Math.min(cols - 1, Math.max(0, box.colStart ?? 0));
  const colSpan = Math.min(cols - colStart, Math.max(1, box.colSpan || 1));
  const rowStart = Math.min(rows - 1, Math.max(0, box.rowStart ?? 0));
  const rowSpan = Math.min(rows - rowStart, Math.max(1, box.rowSpan || 1));

  const widthM = Math.max(0.05, colSpan * colWidthM + (box.extraWidthMm || 0) / 1000);
  const lengthM = Math.max(0.05, rowSpan * rowLengthM + (box.extraLengthMm || 0) / 1000);
  const heightM = Math.max(0.05, (box.heightMm ?? grid.heightMm ?? 400) / 1000);

  // Coordenadas no referencial do CG veicular:
  // X: - esquerda (motorista), + direita (passageiro)
  // Y: altura a partir do solo (piso interno em FLOOR_Y = 0.48m)
  // Z: + dianteira, - traseira
  const centerX = -(gridWM / 2) + (colStart + colSpan / 2) * colWidthM - (box.offsetXMm || 0) / 1000;
  const centerZ = 0.20 - (rowStart + rowSpan / 2) * rowLengthM + (box.offsetZMm || 0) / 1000;
  const centerY = FLOOR_Y + heightM / 2;

  return { widthM, lengthM, heightM, centerX, centerY, centerZ, gridWM, gridLM };
}

/**
 * Calcula TODOS os elementos de marcenaria, ferragens de móveis e estofaria da campervan:
 * - Assoalho base em compensado naval
 * - Carcaças dos módulos respeitando painéis ativos, espessuras individuais, ajustes finos e recortes
 * - Gavetas internas e bandejas corrediças + corrediças telescópicas
 * - Prateleiras internas e beradinhas de nichos abertos
 * - Sarrafos de reforço e mecanismos/atuadores (pistão a gás vs atuador linear 12V) de módulos elevatórios
 * - Estrados ripados e camas articuladas com dobradiça + pés de apoio
 * - Armários aéreos (todas as faces ativas, portas, prateleiras e posição real elevada no CG)
 * - Prateleiras / mesas rebatíveis traseiras + mãos francesas dobráveis
 * - Tábuas de corte embutidas na pia
 * - Forro de teto paramétrico (ripado c/ feltro acústico ou chapa + perfis LED)
 * - Colchão / estofado D33 dimensionado pela área de cama e espessura real
 */
export function calculateFurnitureWeightItems(
  internalGrid: InternalGridConfig,
  internalBoxes: InternalBoxItem[]
): InstalledWeightItem[] {
  const items: InstalledWeightItem[] = [];

  const gridWidthMm = internalGrid.widthMm || 1200;
  const gridLengthMm = internalGrid.lengthMm || 1700;
  const gridWM = gridWidthMm / 1000;
  const gridLM = gridLengthMm / 1000;

  // ==========================================
  // 2.1 ASSOALHO BASE DE COMPENSADO NAVAL
  // ==========================================
  if (internalGrid.hasFloor !== false) {
    const floorThickMm = internalGrid.floorThicknessMm || 15;
    const floorThickM = floorThickMm / 1000;
    const floorAreaM2 = gridWM * gridLM;
    const floorWeightKg = +(floorAreaM2 * floorThickM * getWoodDensityKgM3('plywood')).toFixed(1);

    items.push({
      id: 'floor_base_plywood',
      name: 'Assoalho Base Campervan',
      specification: `Compensado Naval ${floorThickMm}mm (${gridWidthMm}×${gridLengthMm}mm • ${floorAreaM2.toFixed(2)} m²)`,
      category: 'furniture',
      categoryLabel: 'Marcenaria & Móveis',
      location: 'Piso da Doblò',
      quantity: 1,
      unitWeightKg: floorWeightKg,
      totalWeightKg: floorWeightKg,
      icon: '🪵',
      coords: {
        x: 0,
        y: +(FLOOR_Y - floorThickM / 2).toFixed(2),
        z: +(0.20 - gridLM / 2).toFixed(2),
      },
    });
  }

  // ==========================================
  // 2.2 MÓDULOS INTERNOS + SUBCOMPONENTES
  // ==========================================
  const bedBoxes: Array<{ box: InternalBoxItem; w: number; l: number; h: number }> = [];

  internalBoxes.forEach((box) => {
    const geom = getBoxEffectiveGeometry(box, internalGrid);
    const { widthM: w, lengthM: l, heightM: h, centerX, centerY, centerZ } = geom;
    const t = getBoxThicknessM(box);
    const density = getWoodDensityKgM3(box.material);
    const matLabel = getBoxMaterialLabel(box.material);

    const isSlideTray = box.type === 'slide_tray' || box.drawerMode === 'slide_tray';
    const isDrawer = box.type === 'drawer' && !isSlideTray;
    const isSlatBedBase = box.type === 'slat_bed';
    const isHingedBed = box.bedMode === 'hinged';
    const slideDir = (isDrawer || isSlideTray) ? resolveSlideDirection(box, internalBoxes) : 'rear';
    const slatDir = box.slatBedDirection || 'left';

    // Painéis ativos da carcaça externa (espelha BoxGeometryHelpers + builders 3D)
    const hasBottom = box.panels?.bottom ?? false;
    const hasTop = isSlatBedBase
      ? false
      : box.type === 'open'
        ? (box.panels?.top ?? false)
        : (box.panels?.top ?? true);

    let hasLeft = box.panels?.left ?? true;
    let hasRight = box.panels?.right ?? true;
    let hasFront = box.panels?.front ?? true;
    let hasRear = box.panels?.rear ?? true;

    if (isDrawer || isSlideTray) {
      if (slideDir === 'rear') hasRear = false;
      else if (slideDir === 'front') hasFront = false;
      else if (slideDir === 'left') hasLeft = false;
      else if (slideDir === 'right') hasRight = false;
    } else if (isSlatBedBase && !isHingedBed) {
      if (slatDir === 'left') hasLeft = false;
      else if (slatDir === 'right') hasRight = false;
      else if (slatDir === 'front') hasFront = false;
      else if (slatDir === 'rear') hasRear = false;
    }

    const baseShellH = isSlatBedBase ? Math.max(0.05, h - t.slat) : h;
    const wallInnerH = Math.max(0.02, baseShellH - (hasTop ? t.top : 0) - (hasBottom ? t.bottom : 0));
    const innerW = Math.max(0.02, w - (hasLeft ? t.left : 0) - (hasRight ? t.right : 0));
    const innerL = Math.max(0.02, l - (hasFront ? t.front : 0) - (hasRear ? t.rear : 0));

    // Volume da carcaça externa (m³) considerando cada face ativa e sua espessura real
    let shellVolM3 = 0;
    let activePanelsCount = 0;

    if (hasTop) {
      let topArea = w * l;
      if (box.topPerforated) {
        topArea *= 0.88; // Desconto dos furos de ventilação Ø40mm
      }
      if (box.hasSink && (box.sinkPlacement || 'top') === 'top') {
        const cutout = Math.min(topArea * 0.5, getSinkCutoutAreaM2(box));
        topArea = Math.max(0.02, topArea - cutout);
      }
      shellVolM3 += topArea * t.top;
      activePanelsCount++;
    }
    if (hasBottom) {
      shellVolM3 += w * l * t.bottom;
      activePanelsCount++;
    }
    if (hasLeft) {
      shellVolM3 += l * wallInnerH * t.left;
      activePanelsCount++;
    }
    if (hasRight) {
      shellVolM3 += l * wallInnerH * t.right;
      activePanelsCount++;
    }
    if (hasFront) {
      shellVolM3 += innerW * wallInnerH * t.front;
      activePanelsCount++;
    }
    if (hasRear) {
      shellVolM3 += innerW * wallInnerH * t.rear;
      activePanelsCount++;
    }

    const shellWoodKg = shellVolM3 * density;
    let internalSubWoodKg = 0;
    let hardwareKg = 0.6; // Base: cantoneiras L inox, parafusos e fechos de piso toggle clamp
    const detailParts: string[] = [`Carcaça ${activePanelsCount} faces`];

    // --- Subcomponente interno: GAVETÃO (caixa interna + frente externa + corrediças) ---
    if (isDrawer) {
      const isTransverse = slideDir === 'left' || slideDir === 'right';
      const dW = isTransverse
        ? Math.max(0.05, innerW - 0.015)
        : Math.max(0.05, innerW - 2 * SLIDE_CLEARANCE_PER_SIDE);
      const dL = isTransverse
        ? Math.max(0.05, innerL - 2 * SLIDE_CLEARANCE_PER_SIDE)
        : Math.max(0.05, innerL - 0.015);
      const dH = Math.max(0.05, wallInnerH - 0.025);

      const drawerBottomVol = dW * dL * t.tray;
      const drawerSidesVol = 2 * dL * dH * t.tray + 2 * Math.max(0.02, dW - 2 * t.tray) * dH * t.tray;
      const doorSpan = isTransverse ? Math.max(0.05, l - 0.008) : Math.max(0.05, w - 0.008);
      const doorHeight = Math.max(0.05, h - 0.008);
      const drawerFrontVol = doorSpan * doorHeight * t.door;

      internalSubWoodKg += (drawerBottomVol + drawerSidesVol + drawerFrontVol) * density;
      hardwareKg += 2.4 + (box.drawerHandle !== false ? 0.2 : 0); // Par corrediças 45kg + puxador
      detailParts.push(`Gaveta interna ${t.trayMm}mm + frente ${t.doorMm}mm`);
    }

    // --- Subcomponente interno: BANDEJA CORREDIÇA RASA (base + 4 abas 45mm + corrediças H45) ---
    if (isSlideTray) {
      const isTransverse = slideDir === 'left' || slideDir === 'right';
      const dW = isTransverse
        ? Math.max(0.05, innerW - 0.015)
        : Math.max(0.05, innerW - 2 * SLIDE_CLEARANCE_PER_SIDE);
      const dL = isTransverse
        ? Math.max(0.05, innerL - 2 * SLIDE_CLEARANCE_PER_SIDE)
        : Math.max(0.05, innerL - 0.015);
      const lipH = 0.045;

      const trayBaseVol = dW * dL * t.tray;
      const trayLipsVol =
        2 * dL * lipH * t.tray +
        2 * Math.max(0.02, dW - 2 * t.tray) * lipH * t.tray;

      internalSubWoodKg += (trayBaseVol + trayLipsVol) * density;
      const hasSlides = box.slideTrayHasSlides ?? (box.slideTrayRunner !== 'wheels');
      const hasWheels = box.slideTrayHasWheels ?? (box.slideTrayRunner === 'wheels');
      const runnerKg =
        (hasSlides ? 2.2 : 0) +
        (hasWheels ? 0.012 * 2 * Math.max(2, Math.min(4, Math.round(box.slideTrayWheelsPerSide ?? 2))) : 0);
      hardwareKg += runnerKg + (box.drawerHandle !== false ? 0.2 : 0); // + puxador
      detailParts.push(`Bandeja rasa ${t.trayMm}mm`);
    }

    // --- Subcomponente interno: PRATELEIRAS DE NICHO ABERTO + BERADINHAS 25mm ---
    if (box.type === 'open' && box.openShelves && box.openShelves > 0) {
      const numShelves = Math.max(1, Math.min(3, box.openShelves));
      const usableL = Math.max(0.02, l - (hasRear ? t.rear : 0));
      let shelvesVol = numShelves * innerW * usableL * t.shelf;

      const lipH = 0.025;
      const openFrontRearCount = (box.panels?.front === false ? 1 : 0) + (box.panels?.rear === false ? 1 : 0);
      if (openFrontRearCount > 0) {
        shelvesVol += numShelves * openFrontRearCount * innerW * lipH * t.default;
      }

      internalSubWoodKg += shelvesVol * density;
      detailParts.push(`${numShelves} prateleira${numShelves > 1 ? 's' : ''} interna${numShelves > 1 ? 's' : ''}`);
    }

    // --- Subcomponente interno: MÓDULO ELEVATÓRIO VERTICAL (sarrafos + mecanismo + atuador) ---
    if (box.type === 'vertical_lift') {
      const battenLen = Math.max(0.05, l - 0.05);
      const battensVol = 2 * 0.025 * 0.035 * battenLen; // 2 sarrafos reforço sob tampo (25×35mm)
      internalSubWoodKg += battensVol * density;

      const isDiagonal = box.liftMechanism === 'telescopic';
      const mechKg = isDiagonal ? 1.6 : 3.6; // 2 colunas guia telescópicas em diagonal vs pantográfico em X
      const actQty = isDiagonal ? 2 : 1;
      const actKg = actQty * (box.liftActuatorType === 'linear_actuator' ? 1.6 : 0.45);
      hardwareKg += mechKg + actKg;

      detailParts.push(
        box.liftActuatorType === 'linear_actuator'
          ? `${actQty}× Atuador Linear 12V${isDiagonal ? ' + 2 guias diagonais' : ''} + sarrafos`
          : `${actQty}× Pistão a Gás${isDiagonal ? ' + 2 guias diagonais' : ''} + sarrafos`
      );
    }

    // --- Ferragens de Baú ---
    if (box.type === 'chest' && hasTop) {
      hardwareKg += 0.9; // Dobradiças + pistões a gás da tampa + fecho
    }

    const totalModuleKg = +(shellWoodKg + internalSubWoodKg + hardwareKg).toFixed(1);

    const typeDesc =
      isDrawer
        ? 'Gavetão Telescópico'
        : isSlideTray
          ? 'Bandeja Deslizante'
          : box.type === 'vertical_lift'
            ? 'Módulo Elevatório Vertical'
            : isSlatBedBase
              ? 'Base Estrutural da Cama'
              : box.type === 'chest'
                ? 'Baú com Tampa Articulada'
                : 'Nicho Aberto';

    items.push({
      id: `box_${box.id}`,
      name: `Módulo: ${box.name}`,
      specification: `${typeDesc} (${Math.round(w * 1000)}×${Math.round(l * 1000)}×${Math.round(h * 1000)}mm) • ${matLabel} ${t.defaultMm}mm • ${detailParts.join(' + ')}`,
      category: 'furniture',
      categoryLabel: 'Marcenaria & Móveis',
      location: 'Interior da Doblò',
      quantity: 1,
      unitWeightKg: totalModuleKg,
      totalWeightKg: totalModuleKg,
      icon: isDrawer || isSlideTray ? '🗄️' : box.type === 'vertical_lift' ? '🏗️' : '📦',
      coords: {
        x: +centerX.toFixed(2),
        y: +centerY.toFixed(2),
        z: +centerZ.toFixed(2),
      },
    });

    // ==========================================
    // 2.3 ESTRADO RIPADO / CAMA DOBRADIÇA
    // ==========================================
    if (isSlatBedBase || box.hasBed) {
      bedBoxes.push({ box, w, l, h });

      const slatMatKey = box.slatMaterial ?? box.material;
      const legMatKey = box.bedLegMaterial ?? box.material;
      const slatDensity = getWoodDensityKgM3(slatMatKey);
      const legDensity = getWoodDensityKgM3(legMatKey);
      const isLateral = slatDir === 'left' || slatDir === 'right';
      const span = isLateral ? l : w;
      const depth = isLateral ? w : l;
      const skipBaseBox = !isSlatBedBase && Boolean(box.hasBed);

      let bedWoodKg = 0;
      let bedHardwareKg = 0;
      let bedSpec = '';

      if (isHingedBed) {
        const isSlattedSurface = box.hingedBedSurface === 'slatted';
        const surfaceFill = isSlattedSurface ? 0.91 : 1.0;
        const leafDepthM = box.hingedBedLeafSizeMm
          ? Math.max(0.10, box.hingedBedLeafSizeMm / 1000)
          : depth;

        // Tampo fixo base + folha articulada dobrável
        const fixedTopVol = w * l * t.slat * surfaceFill;
        const leafVol = span * leafDepthM * t.slat * surfaceFill;

        // Pés articulados da cama dobradiça (2 pés padrão, 3 se vão > 1.2m)
        const legCount = span > 1.2 ? 3 : 2;
        const legH = skipBaseBox ? h : Math.max(0.05, h - t.slat);
        const legsVol = legCount * legH * 0.055 * t.slat;

        bedWoodKg = (fixedTopVol + leafVol) * slatDensity + legsVol * legDensity;
        bedHardwareKg = 0.9; // Dobradiças reforçadas / piano + articulação dos pés
        bedSpec = `Cama Dobradiça (${isSlattedSurface ? 'Ripada' : 'Tampo Inteiriço'} ${t.slatMm}mm • Folha ${Math.round(leafDepthM * 1000)}mm + ${legCount} pés)`;
      } else {
        // Cama retrátil de ripas intercaladas (fixas + móveis) + painel frontal em L
        const targetSlatW = 0.07;
        let numSlats = Math.max(6, Math.floor(span / targetSlatW));
        if (numSlats % 2 !== 0) numSlats += 1;
        const pitch = span / numSlats;
        const slatDim = Math.max(0.025, pitch - 0.006);

        const slatsVol = numSlats * depth * slatDim * t.slat;
        const railsVol = 2 * span * 0.045 * t.slat; // Longarinas de amarração das ripas
        const legH = skipBaseBox ? h : Math.max(0.05, h - t.slat);
        const verticalLegVol = span * legH * t.default; // Perna vertical do quadro móvel em L

        bedWoodKg = (slatsVol + railsVol) * slatDensity + verticalLegVol * legDensity;
        bedHardwareKg = 0.5; // Guias + puxador metálico da longarina
        bedSpec = `Estrado Ripado Retrátil (${numSlats} ripas ${t.slatMm}mm + painel de apoio vertical)`;
      }

      const bedTotalKg = +(bedWoodKg + bedHardwareKg).toFixed(1);
      items.push({
        id: `bed_${box.id}`,
        name: `Estrado / Cama: ${box.name}`,
        specification: `${bedSpec} em ${getBoxMaterialLabel(slatMatKey)}`,
        category: 'furniture',
        categoryLabel: 'Marcenaria & Móveis',
        location: `Topo: ${box.name}`,
        quantity: 1,
        unitWeightKg: bedTotalKg,
        totalWeightKg: bedTotalKg,
        icon: '🛏️',
        coords: {
          x: +centerX.toFixed(2),
          y: +(FLOOR_Y + h).toFixed(2),
          z: +centerZ.toFixed(2),
        },
      });
    }

    // ==========================================
    // 2.4 ARMÁRIOS AÉREOS (COM ALTURA REAL NO CG!)
    // ==========================================
    if (box.upperCabinet) {
      const ceilingHeightOffsetM = (internalGrid.ceiling?.heightOffsetMm ?? 0) / 1000;
      const isCeilingSlatted = (internalGrid.ceiling?.type || 'slatted') === 'slatted';
      const ceilingThickM =
        internalGrid.ceiling && internalGrid.ceiling.enabled !== false
          ? isCeilingSlatted
            ? (internalGrid.ceiling.slatThicknessMm || 12) / 1000
            : (internalGrid.ceiling.thicknessMm || 9) / 1000
          : 0;
      const cabinetCeilingLimitY = CEILING_Y + ceilingHeightOffsetM - ceilingThickM;
      const boxTopY = FLOOR_Y + h;
      const bottomGapM = Math.max(0, box.upperCabinetBottomGapMm ?? 0) / 1000;
      const cabinetH = Math.max(0.15, cabinetCeilingLimitY - (boxTopY + bottomGapM));
      const cabinetCenterY = boxTopY + bottomGapM + cabinetH / 2;

      const offsetM = (box.upperCabinetOffsetMm ?? 0) / 1000;
      const depthOffsetM = (box.upperCabinetDepthOffsetMm ?? 0) / 1000;
      const positionMode = box.upperCabinetPositionMode || 'on_box';
      const transverseMode = box.upperCabinetTransverseMode || 'on_box';
      const isOverhanging =
        Math.abs(offsetM) > 0.05 ||
        Math.abs(depthOffsetM) > 0.05 ||
        positionMode === 'behind_box' ||
        transverseMode === 'beside_box';
      const hasBasePanelAuto = bottomGapM > 0.001 || box.panels?.top === false || isOverhanging;
      const hasBasePanel =
        box.upperCabinetHasBasePanel !== undefined ? box.upperCabinetHasBasePanel : hasBasePanelAuto;

      const closure = getUpperCabinetClosure(box);
      const numShelves = Math.max(0, Math.min(3, box.upperCabinetShelves ?? 1));
      const shelfDiscountM = getUpperCabinetShelfDoorDiscountMm(box) / 1000;

      const activeSides: UpperCabinetSide[] = (() => {
        if (box.upperCabinetSides && box.upperCabinetSides.length > 0) {
          return Array.from(new Set(box.upperCabinetSides));
        }
        if (box.upperCabinetAlign === 'all') return ['rear', 'front', 'left', 'right'];
        if (box.upperCabinetAlign === 'left') return ['left'];
        if (box.upperCabinetAlign === 'right') return ['right'];
        if (box.upperCabinetAlign === 'front') return ['front'];
        return ['rear'];
      })();

      activeSides.forEach((side) => {
        const isTransverseSide = side === 'rear' || side === 'front';
        const maxDepthMm = isTransverseSide
          ? Math.max(Math.round(l * 1000), 1200)
          : Math.max(Math.round(w * 1000), 1000);
        const depthM = Math.max(50, Math.min(maxDepthMm, box.upperCabinetDepthMm ?? 250)) / 1000;

        const maxSpanMm = isTransverseSide
          ? Math.max(Math.round(w * 1000), 1600)
          : Math.max(Math.round(l * 1000), 1800);
        const defaultSpanMm = isTransverseSide ? Math.round(w * 1000) : Math.round(l * 1000);
        const spanM = Math.max(100, Math.min(maxSpanMm, box.upperCabinetWidthMm ?? defaultSpanMm)) / 1000;

        const innerSpan = Math.max(0.04, spanM - 2 * t.cabinet);
        const innerDepth = Math.max(0.03, depthM - t.cabinet);
        const innerH = Math.max(0.05, hasBasePanel ? cabinetH - 2 * t.cabinet : cabinetH - t.cabinet);

        // Carcaça: 2 laterais + tampo superior + fundo + base opcional
        let cabVolM3 =
          2 * depthM * cabinetH * t.cabinet +
          innerSpan * depthM * t.cabinet +
          innerSpan * innerH * t.cabinet +
          (hasBasePanel ? innerSpan * depthM * t.cabinet : 0);

        // Prateleiras internas
        const shelfDepthM = Math.max(0.03, innerDepth - shelfDiscountM);
        cabVolM3 += numShelves * innerSpan * shelfDepthM * t.cabinet;

        // Fechamento frontal (portas de correr, porta basculante ou nicho com friso anti-queda)
        const upperDoorMm = box.upperCabinetDoorThicknessMm ?? box.panelThickness?.door ?? 6;
        const upperDoorT = upperDoorMm / 1000;
        let cabHardwareKg = 0.4; // Cantoneiras e fixação na longarina do teto
        let closureDesc = `Nicho Aberto (Frisos ${upperDoorMm}mm)`;
        if (closure === 'sliding_doors') {
          // 2 folhas com sobreposição de 20mm
          const leafSpan = innerSpan / 2 + 0.01;
          cabVolM3 += 2 * leafSpan * innerH * upperDoorT;
          cabHardwareKg += 0.7; // Trilho duplo alumínio + puxadores embutidos + trava
          closureDesc = `Portas de Correr ${upperDoorMm}mm`;
        } else if (closure === 'doors') {
          cabVolM3 += innerSpan * innerH * upperDoorT;
          cabHardwareKg += 0.9; // Dobradiças caneco + pistões + fecho push-lock
          closureDesc = `Porta Basculante ${upperDoorMm}mm`;
        } else {
          // Frisos anti-queda 25mm nas prateleiras e base
          cabVolM3 += (numShelves + 1) * innerSpan * 0.025 * upperDoorT;
        }

        const cabTotalKg = +(cabVolM3 * density + cabHardwareKg).toFixed(1);

        // Coordenadas X/Z reais da lateral do armário aéreo
        let cabX = centerX;
        let cabZ = centerZ;
        if (side === 'left') cabX = centerX - (w / 2 - depthM / 2);
        else if (side === 'right') cabX = centerX + (w / 2 - depthM / 2);
        else if (side === 'rear') cabZ = centerZ - (l / 2 - depthM / 2);
        else if (side === 'front') cabZ = centerZ + (l / 2 - depthM / 2);

        const sideLabel =
          side === 'left'
            ? 'Esq.'
            : side === 'right'
              ? 'Dir.'
              : side === 'front'
                ? 'Frente'
                : 'Traseiro';

        const cabId =
          activeSides.length > 1 ? `upper_cabinet_${box.id}_${side}` : `upper_cabinet_${box.id}`;

        items.push({
          id: cabId,
          name: `Armário Aéreo (${sideLabel}): ${box.name}`,
          specification: `${Math.round(spanM * 1000)}×${Math.round(depthM * 1000)}×${Math.round(cabinetH * 1000)}mm • ${matLabel} ${t.cabinetMm}mm • ${numShelves} prat. • ${closureDesc}`,
          category: 'furniture',
          categoryLabel: 'Marcenaria & Móveis',
          location: `Aéreo Superior (${box.name})`,
          quantity: 1,
          unitWeightKg: cabTotalKg,
          totalWeightKg: cabTotalKg,
          icon: '🗄️',
          coords: {
            x: +cabX.toFixed(2),
            y: +cabinetCenterY.toFixed(2),
            z: +cabZ.toFixed(2),
          },
        });
      });
    }

    // ==========================================
    // 2.5 PRATELEIRA / MESA REBATÍVEL TRASEIRA
    // ==========================================
    if (box.rearFoldShelf) {
      const BASE_TOP_MARGIN_M = 0.022;
      const BOTTOM_CLEARANCE_M = 0.018;
      const rawOffsetY = (box.rearShelfOffsetYMm || 0) / 1000;
      const maxDownM = Math.max(0, h - BASE_TOP_MARGIN_M - BOTTOM_CLEARANCE_M - 0.08);
      const offsetY = Math.max(-0.010, Math.min(maxDownM, rawOffsetY));
      const pivotY = h / 2 - BASE_TOP_MARGIN_M - offsetY;
      const maxAllowedDepthM = Math.max(0.08, pivotY + h / 2 - BOTTOM_CLEARANCE_M);

      const configuredDepthM = box.rearShelfDepthMm ? box.rearShelfDepthMm / 1000 : undefined;
      const shelfDepthM = configuredDepthM ? Math.min(configuredDepthM, maxAllowedDepthM) : maxAllowedDepthM;

      const maxAllowedWidthM = Math.max(0.15, w - 0.020);
      const configuredWidthM = box.rearShelfWidthMm ? box.rearShelfWidthMm / 1000 : undefined;
      const shelfWidthM = configuredWidthM
        ? Math.min(configuredWidthM, maxAllowedWidthM)
        : Math.max(0.15, w - 0.030);

      const shelfTMm = box.panelThickness?.shelf || 18;
      const shelfTM = shelfTMm / 1000;
      const finish = box.rearShelfFinish || 'pine_block';
      const shelfDensity = getWoodDensityKgM3(finish);

      const bracketSpec = getFoldingBracketForHeight(
        Math.round(h * 1000),
        box.rearShelfBracketInches,
        Math.round(shelfDepthM * 1000)
      );
      const bracketWeightKg = getFoldingBracketPairWeightKg(bracketSpec.inches);
      const shelfWoodKg = shelfWidthM * shelfDepthM * shelfTM * shelfDensity;
      const shelfTotalKg = +(shelfWoodKg + bracketWeightKg).toFixed(1);

      items.push({
        id: `rear_shelf_${box.id}`,
        name: `Prateleira Rebatível Traseira: ${box.name}`,
        specification: `${Math.round(shelfWidthM * 1000)}×${Math.round(shelfDepthM * 1000)}×${shelfTMm}mm (${getRearShelfFinishLabel(finish)}) + Par Mão Francesa Inox ${bracketSpec.inches}"`,
        category: 'furniture',
        categoryLabel: 'Marcenaria & Móveis',
        location: `Traseira: ${box.name}`,
        quantity: 1,
        unitWeightKg: shelfTotalKg,
        totalWeightKg: shelfTotalKg,
        icon: '🍽️',
        coords: {
          x: +centerX.toFixed(2),
          y: +(FLOOR_Y + h * 0.6).toFixed(2),
          z: +(centerZ - l / 2).toFixed(2),
        },
      });
    }

    // ==========================================
    // 2.6 TÁBUA DE CORTE EMBUTIDA NA PIA
    // ==========================================
    if (box.hasSink && box.hasCuttingBoard) {
      const preset = DEFAULT_SINK_PRESETS.find((p) => p.id === box.sinkPresetId);
      const flangeM = (preset?.flangeWidthMm ?? 15) / 1000;
      const sWM = (preset?.width ?? 340) / 1000;
      const sLM = (preset?.length ?? 280) / 1000;
      const cbThickM = 0.018; // 18mm Teca Maciça

      let boardAreaM2: number;
      let boardDimLabel: string;
      if (preset?.shape === 'round') {
        const radius = Math.max(0.05, Math.min(sWM, sLM) / 2 - flangeM - 0.002);
        boardAreaM2 = Math.PI * radius * radius;
        boardDimLabel = `Ø${Math.round(radius * 2000)}×18mm`;
      } else {
        const bw = Math.max(0.076, sWM - 2 * flangeM - 0.004);
        const bl = Math.max(0.076, sLM - 2 * flangeM - 0.004);
        boardAreaM2 = bw * bl;
        boardDimLabel = `${Math.round(bw * 1000)}×${Math.round(bl * 1000)}×18mm`;
      }

      const isRoundBoard = preset?.shape === 'round';
      const basketKg = isRoundBoard ? 0 : 0.45; // Cesto coador inox (~450g)
      const boardKg = +(Math.max(0.2, boardAreaM2 * cbThickM * getWoodDensityKgM3('teak')) + basketKg).toFixed(1);
      items.push({
        id: `cutting_board_${box.id}`,
        name: `Tábua de Corte Embutida${isRoundBoard ? '' : ' + Cesto Inox'}: ${box.name}`,
        specification: `Teca Nobre Maciça ${boardDimLabel}${isRoundBoard ? '' : ' + Cesto Coador Inox'} (embutida na cuba)`,
        category: 'furniture',
        categoryLabel: 'Marcenaria & Móveis',
        location: `Bancada: ${box.name}`,
        quantity: 1,
        unitWeightKg: boardKg,
        totalWeightKg: boardKg,
        icon: '🔪',
        coords: {
          x: +centerX.toFixed(2),
          y: +(FLOOR_Y + h).toFixed(2),
          z: +centerZ.toFixed(2),
        },
      });
    }

    // ==========================================
    // 2.7 CARGA / ITENS GUARDADOS NO BAÚ INTERNO
    // ==========================================
    if (box.chestItems && box.chestItems.length > 0) {
      box.chestItems.forEach((cItem) => {
        if (cItem.enabled === false) return;
        const itemQty = cItem.quantity && cItem.quantity > 0 ? cItem.quantity : 1;
        const itemTotalKg = +(cItem.weightKg * itemQty).toFixed(2);
        items.push({
          id: `chest_item_${box.id}_${cItem.id}`,
          name: `${cItem.name} (${box.name})`,
          specification: `${itemQty} un × ${cItem.weightKg} kg ${cItem.category ? `• ${cItem.category}` : ''} • Carga no Baú Interno`,
          category: 'furniture',
          categoryLabel: 'Marcenaria & Móveis',
          location: `Interior: ${box.name}`,
          quantity: itemQty,
          unitWeightKg: cItem.weightKg,
          totalWeightKg: itemTotalKg,
          icon: '📦',
          coords: {
            x: +centerX.toFixed(2),
            y: +centerY.toFixed(2),
            z: +centerZ.toFixed(2),
          },
        });
      });
    }
  });

  // ==========================================
  // 2.8 FORRO DE TETO PARAMÉTRICO (RIPADO / CHAPA)
  // ==========================================
  if (internalGrid.ceiling?.enabled) {
    const ceiling = internalGrid.ceiling;
    const ceilWidthMm = ceiling.widthMm || gridWidthMm;
    const ceilLengthMm = ceiling.lengthMm || gridLengthMm;
    const ceilWM = ceilWidthMm / 1000;
    const ceilLM = ceilLengthMm / 1000;
    const ceilAreaM2 = ceilWM * ceilLM;
    const ceilY = +(CEILING_Y + (ceiling.heightOffsetMm ?? 0) / 1000).toFixed(2);
    const hasLed = ceiling.led && ceiling.led.enabled !== false;
    const ledHardwareKg = hasLed ? 0.6 : 0;

    let ceilingKg: number;
    let ceilingSpec: string;

    if ((ceiling.type || 'slatted') === 'slatted') {
      const slatWMm = ceiling.slatWidthMm || 40;
      const slatGapMm = ceiling.slatGapMm || 10;
      const slatThickMm = ceiling.slatThicknessMm || 12;
      const fillRatio = slatWMm / Math.max(1, slatWMm + slatGapMm);
      const woodDensity = getWoodDensityKgM3(ceiling.slattedWood || 'freijo');

      const slatsWoodKg = ceilAreaM2 * fillRatio * (slatThickMm / 1000) * woodDensity;
      // Fundo preto acústico (feltro automotivo / Eucatex 3mm ~1.6 kg/m²)
      const feltKg = ceiling.acousticFeltBacking !== false ? ceilAreaM2 * 1.6 : 0;
      ceilingKg = +(slatsWoodKg + feltKg + ledHardwareKg).toFixed(1);

      ceilingSpec = `Ripado ${getCeilingWoodLabel(ceiling.slattedWood)} (${ceilWidthMm}×${ceilLengthMm}mm • ripas ${slatWMm}×${slatThickMm}mm, vão ${slatGapMm}mm)${ceiling.acousticFeltBacking !== false ? ' + Feltro Acústico' : ''}${hasLed ? ' + LED' : ''}`;
    } else {
      const sheetThickMm = ceiling.thicknessMm || 10;
      const sheetMat = ceiling.sheetMaterial || 'white_mdf';
      const sheetDensity = getWoodDensityKgM3(sheetMat);
      const sheetWoodKg = ceilAreaM2 * (sheetThickMm / 1000) * sheetDensity;
      ceilingKg = +(sheetWoodKg + ledHardwareKg).toFixed(1);

      ceilingSpec = `Chapa ${getCeilingSheetLabel(sheetMat)} ${sheetThickMm}mm (${ceilWidthMm}×${ceilLengthMm}mm • ${ceilAreaM2.toFixed(2)} m²)${hasLed ? ' + LED' : ''}`;
    }

    items.push({
      id: 'ceiling_lining',
      name: 'Forro de Teto Termoacústico',
      specification: ceilingSpec,
      category: 'furniture',
      categoryLabel: 'Marcenaria & Móveis',
      location: 'Teto Interno (Forro)',
      quantity: 1,
      unitWeightKg: ceilingKg,
      totalWeightKg: ceilingKg,
      icon: '✨',
      coords: {
        x: 0,
        y: ceilY,
        z: +(0.20 - ceilLM / 2).toFixed(2),
      },
    });
  }

  // ==========================================
  // 2.9 COLCHÃO & ESTOFADOS D33 (QUANDO HÁ MÓDULOS)
  // ==========================================
  if (internalBoxes.length > 0) {
    let mattressAreaM2 = 0;
    let avgThicknessMm = 80;
    let avgBedTopY = FLOOR_Y + (internalGrid.heightMm || 400) / 1000;

    if (bedBoxes.length > 0) {
      let thickSum = 0;
      let ySum = 0;
      bedBoxes.forEach(({ box, w, l, h }) => {
        const dir = box.slatBedDirection || 'left';
        const isLateral = dir === 'left' || dir === 'right';
        const span = isLateral ? l : w;
        const baseDepth = isLateral ? w : l;
        const extDepth = box.hingedBedLeafSizeMm
          ? Math.max(0.10, box.hingedBedLeafSizeMm / 1000)
          : baseDepth;
        const totalDepth = Math.min(isLateral ? gridWM : gridLM, baseDepth + extDepth);
        mattressAreaM2 += span * totalDepth;
        thickSum += box.mattressThicknessMm || 80;
        ySum += FLOOR_Y + h;
      });
      mattressAreaM2 = Math.min(gridWM * gridLM * 1.15, mattressAreaM2);
      avgThicknessMm = Math.round(thickSum / bedBoxes.length);
      avgBedTopY = ySum / bedBoxes.length;
    } else {
      // Layout de baús formando cama (ex: Campervan Clássico)
      const boxesFootprintM2 = internalBoxes.reduce((acc, b) => {
        const g = getBoxEffectiveGeometry(b, internalGrid);
        return acc + g.widthM * g.lengthM;
      }, 0);
      mattressAreaM2 = Math.min(gridWM * gridLM, Math.max(1.2, boxesFootprintM2));
    }

    const primaryFoam: MattressFoamDensity =
      bedBoxes.find((b) => b.box.mattressFoam)?.box.mattressFoam ||
      internalBoxes.find((b) => b.mattressFoam)?.mattressFoam ||
      'D33';
    const foamDensityKgM3 =
      primaryFoam === 'D28'
        ? 28
        : primaryFoam === 'D45'
          ? 45
          : primaryFoam === 'AG80'
            ? 80
            : 33;
    const foamName = getMattressFoamName(primaryFoam);

    const thickM = avgThicknessMm / 1000;
    const foamKg = mattressAreaM2 * thickM * foamDensityKgM3;
    // Tecido náutico impermeável (tampo + fundo + faixas laterais + zíperes)
    const approxPerimeterM = 4 * Math.sqrt(Math.max(0.1, mattressAreaM2));
    const fabricAreaM2 = 2 * mattressAreaM2 + approxPerimeterM * thickM;
    const fabricAndZipperKg = fabricAreaM2 * 0.45 + 0.3;
    const mattressTotalKg = +(foamKg + fabricAndZipperKg).toFixed(1);

    items.push({
      id: 'mattress_upholstery',
      name: `Colchão Modular ${primaryFoam.replace('_SOFT', ' Soft')} Naval`,
      specification: `${foamName} ${avgThicknessMm}mm (${mattressAreaM2.toFixed(2)} m²) + Capa Tecido Impermeável Náutico`,
      category: 'furniture',
      categoryLabel: 'Marcenaria & Móveis',
      location: 'Sobre os Baús/Cama',
      quantity: 1,
      unitWeightKg: mattressTotalKg,
      totalWeightKg: mattressTotalKg,
      icon: '🛏️',
      coords: {
        x: 0,
        y: +(avgBedTopY + thickM / 2).toFixed(2),
        z: +(0.20 - gridLM / 2).toFixed(2),
      },
    });
  }

  return items;
}
