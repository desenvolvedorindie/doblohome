import * as THREE from 'three';
import { InternalBoxItem, BoxPanelsConfig, BoxPanelFaceKey, BoxPanelTrimsConfig, UpperCabinetSide, SinkShape, SinkPreset } from '../../types';
import { DEFAULT_SINK_PRESETS, loadSinkPresets } from '../../data/sinkPresets';

export const PLYWOOD_THICKNESS = 0.015; // 15mm
export const FLOOR_Y = 0.48;
export const CEILING_Y = 1.72;

export function getBoxThickness(box?: InternalBoxItem) {
  const dMm = box?.thicknessMm || 15;
  const p = box?.panelThickness;
  const cabinetMm = (p?.cabinet ?? dMm) || 15;
  const isSlidingUpper =
    box?.upperCabinet &&
    (box.upperCabinetClosure === 'sliding_doors' ||
      (box.upperCabinetClosure === undefined && box.upperCabinetDoors === undefined));
  const defaultDoorMm = isSlidingUpper ? 6 : cabinetMm;
  return {
    default: dMm / 1000,
    top: ((p?.top ?? dMm) || 15) / 1000,
    bottom: ((p?.bottom ?? dMm) || 15) / 1000,
    left: ((p?.left ?? dMm) || 15) / 1000,
    right: ((p?.right ?? dMm) || 15) / 1000,
    front: ((p?.front ?? dMm) || 15) / 1000,
    rear: ((p?.rear ?? dMm) || 15) / 1000,
    cabinet: cabinetMm / 1000,
    door: ((p?.door ?? defaultDoorMm) || defaultDoorMm) / 1000,
    tray: ((p?.tray ?? dMm) || 15) / 1000,
    slat: ((p?.slat ?? dMm) || 15) / 1000,
    shelf: ((p?.shelf ?? dMm) || 15) / 1000
  };
}

export function isBoxSlideTray(box?: InternalBoxItem): boolean {
  if (!box) return false;
  return box.type === 'slide_tray' || box.drawerMode === 'slide_tray';
}

/**
 * Aplica recorte/redução (em mm) nas 4 bordas de um tampo ou parede do módulo,
 * deslocando o centro da chapa para que apenas a borda recortada recue e as demais
 * permaneçam exatamente ancoradas no lugar.
 */
export function applyPanelEdgeTrim(
  face: BoxPanelFaceKey,
  w: number,
  h: number,
  l: number,
  posX: number,
  posY: number,
  posZ: number,
  trims?: BoxPanelTrimsConfig
): { w: number; h: number; l: number; posX: number; posY: number; posZ: number; trimmed: boolean } {
  const cfg = trims?.[face];
  if (!cfg) {
    return { w, h, l, posX, posY, posZ, trimmed: false };
  }

  const MIN_M = 0.02; // Mínimo 20mm para evitar geometria degenerada
  const rawTop = Math.max(0, (cfg.topMm || 0) / 1000);
  const rawBottom = Math.max(0, (cfg.bottomMm || 0) / 1000);
  const rawLeft = Math.max(0, (cfg.leftMm || 0) / 1000);
  const rawRight = Math.max(0, (cfg.rightMm || 0) / 1000);

  if (rawTop === 0 && rawBottom === 0 && rawLeft === 0 && rawRight === 0) {
    return { w, h, l, posX, posY, posZ, trimmed: false };
  }

  let nw = w;
  let nh = h;
  let nl = l;
  let nx = posX;
  let ny = posY;
  let nz = posZ;

  const clampAxisPair = (size: number, a: number, b: number): [number, number] => {
    const maxCut = Math.max(0, size - MIN_M);
    const total = a + b;
    if (total <= maxCut || total === 0) return [a, b];
    const scale = maxCut / total;
    return [a * scale, b * scale];
  };

  if (face === 'left' || face === 'right') {
    // Chapa vertical no plano Y × Z (espessura = w)
    const [cutTop, cutBot] = clampAxisPair(h, rawTop, rawBottom);
    const [cutFront, cutRear] = clampAxisPair(l, rawLeft, rawRight);
    nh = Math.max(MIN_M, h - cutTop - cutBot);
    ny = posY + (cutBot - cutTop) / 2;
    nl = Math.max(MIN_M, l - cutFront - cutRear);
    nz = posZ + (cutRear - cutFront) / 2;
  } else if (face === 'front' || face === 'rear') {
    // Chapa vertical no plano X × Y (espessura = l)
    const [cutTop, cutBot] = clampAxisPair(h, rawTop, rawBottom);
    const [cutLeft, cutRight] = clampAxisPair(w, rawLeft, rawRight);
    nh = Math.max(MIN_M, h - cutTop - cutBot);
    ny = posY + (cutBot - cutTop) / 2;
    nw = Math.max(MIN_M, w - cutLeft - cutRight);
    nx = posX + (cutRight - cutLeft) / 2;
  } else {
    // Chapa horizontal ('top' | 'bottom') no plano X × Z (espessura = h)
    // topMm = Frente (+Z), bottomMm = Traseira (-Z), leftMm = Esq (+X), rightMm = Dir (-X)
    const [cutFront, cutRear] = clampAxisPair(l, rawTop, rawBottom);
    const [cutLeft, cutRight] = clampAxisPair(w, rawLeft, rawRight);
    nl = Math.max(MIN_M, l - cutFront - cutRear);
    nz = posZ + (cutRear - cutFront) / 2;
    nw = Math.max(MIN_M, w - cutLeft - cutRight);
    nx = posX + (cutRight - cutLeft) / 2;
  }

  return { w: nw, h: nh, l: nl, posX: nx, posY: ny, posZ: nz, trimmed: true };
}

export function getBoxVerticalWallPresence(box?: InternalBoxItem): {
  hasLeft: boolean;
  hasRight: boolean;
  hasFront: boolean;
  hasRear: boolean;
} {
  if (!box) {
    return { hasLeft: true, hasRight: true, hasFront: true, hasRear: true };
  }

  let hasLeft = box.panels?.left ?? true;
  let hasRight = box.panels?.right ?? true;
  let hasFront = box.panels?.front ?? true;
  let hasRear = box.panels?.rear ?? true;

  // Se for gaveta ou bandeja corrediça, a face na direção de deslizamento é 100% vazada na carcaça
  if (box.type === 'drawer' || box.type === 'slide_tray') {
    const slideDir = box.slideDirection || 'rear';
    if (slideDir === 'rear') hasRear = false;
    else if (slideDir === 'front') hasFront = false;
    else if (slideDir === 'left') hasLeft = false;
    else if (slideDir === 'right') hasRight = false;
  } else if (
    box.type === 'slat_bed' &&
    box.bedMode !== 'hinged' &&
    box.slatBedSupportMode === 'leg_panel'
  ) {
    const dir = box.slatBedDirection || 'left';
    if (dir === 'left') hasLeft = false;
    else if (dir === 'right') hasRight = false;
    else if (dir === 'front') hasFront = false;
    else if (dir === 'rear') hasRear = false;
  }

  return { hasLeft, hasRight, hasFront, hasRear };
}

export function getWoodMaterialName(material?: string): string {
  switch (material) {
    case 'dark_wood':
      return 'Madeira Nobre Maciça';
    case 'white_mdf':
      return 'MDF Branco Ultra';
    case 'aluminum':
    case 'aluminum_box':
      return 'Gabinete Alumínio Modular';
    case 'plywood':
    default:
      return 'Compensado Naval';
  }
}

export function createBoxMaterial(box: InternalBoxItem, _isSelected: boolean): THREE.Material {
  const color = new THREE.Color(box.color || '#d97706').getHex();

  switch (box.material) {
    case 'plywood':
      return new THREE.MeshStandardMaterial({
        color: 0xd4a373,
        roughness: 0.75,
        metalness: 0.05
      });
    case 'dark_wood':
      return new THREE.MeshStandardMaterial({
        color: 0x78350f,
        roughness: 0.65,
        metalness: 0.05
      });
    case 'white_mdf':
      return new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.35,
        metalness: 0.1
      });
    case 'aluminum_box':
      return new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.25,
        metalness: 0.8
      });
    default:
      return new THREE.MeshStandardMaterial({
        color,
        roughness: 0.65,
        metalness: 0.08
      });
  }
}

export function getUpperCabinetExclusionZones(
  box: InternalBoxItem,
  boxWM: number,
  boxLM: number,
  options?: { maxGapMm?: number; marginM?: number }
): Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> {
  if (!box.upperCabinet) return [];

  const maxGapMm = options?.maxGapMm ?? 25;
  const marginM = options?.marginM ?? 0.015;

  // Se houver espaçamento inferior significativo (> maxGapMm), o armário não encosta na tampa de cima
  const bottomGapMm = box.upperCabinetBottomGapMm ?? 0;
  if (bottomGapMm > maxGapMm) return [];

  const positionMode = box.upperCabinetPositionMode || 'on_box';
  const transverseMode = box.upperCabinetTransverseMode || 'on_box';
  const besideSide = box.upperCabinetBesideSide || 'outer';
  const besideOffsetM = (box.upperCabinetBesideOffsetMm ?? 0) / 1000;
  const behindOffsetM = (box.upperCabinetBehindOffsetMm ?? 0) / 1000;

  const offsetM = (box.upperCabinetOffsetMm ?? 0) / 1000;
  const depthOffsetM = (box.upperCabinetDepthOffsetMm ?? 0) / 1000;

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

  const zones: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];

  const tCfg = getBoxThickness(box);
  const doorT = box.panelThickness?.door !== undefined ? (Math.max(0.004, tCfg.door) + 0.002) : 0.016; // 15mm espessura da porta/trilho + folga

  activeSides.forEach(side => {
    if (side === 'rear' || side === 'front') {
      const maxDepthMm = Math.max(Math.round(boxLM * 1000), 1200);
      const depthMm = Math.max(50, Math.min(maxDepthMm, box.upperCabinetDepthMm ?? 250));
      const cabinetDepthM = depthMm / 1000;

      const maxWMm = Math.max(Math.round(boxWM * 1000), 1600);
      const widthMm = Math.max(100, Math.min(maxWMm, box.upperCabinetWidthMm ?? Math.round(boxWM * 1000)));
      const cabinetWidthM = widthMm / 1000;

      let cabinetCenterX = (-boxWM / 2 + cabinetWidthM / 2) + offsetM;
      let cabinetCenterZ = side === 'rear'
        ? (-boxLM / 2 + cabinetDepthM / 2 + depthOffsetM)
        : (boxLM / 2 - cabinetDepthM / 2 - depthOffsetM);

      if (transverseMode === 'beside_box') {
        cabinetCenterX = (besideSide === 'outer')
          ? (-boxWM / 2 - cabinetWidthM / 2 - besideOffsetM)
          : (boxWM / 2 + cabinetWidthM / 2 + besideOffsetM);
      }
      if (positionMode === 'behind_box') {
        cabinetCenterZ = side === 'rear'
          ? (-boxLM / 2 - cabinetDepthM / 2 - behindOffsetM)
          : (boxLM / 2 + cabinetDepthM / 2 + behindOffsetM);
      }

      const minZ = side === 'rear'
        ? (cabinetCenterZ - cabinetDepthM / 2 - marginM)
        : (cabinetCenterZ - cabinetDepthM / 2 - doorT - marginM);
      const maxZ = side === 'rear'
        ? (cabinetCenterZ + cabinetDepthM / 2 + doorT + marginM)
        : (cabinetCenterZ + cabinetDepthM / 2 + marginM);

      zones.push({
        minX: cabinetCenterX - cabinetWidthM / 2 - marginM,
        maxX: cabinetCenterX + cabinetWidthM / 2 + marginM,
        minZ,
        maxZ
      });
    } else {
      const maxDepthMm = Math.max(Math.round(boxWM * 1000), 800);
      const depthMm = Math.max(50, Math.min(maxDepthMm, box.upperCabinetDepthMm ?? 250));
      const cabinetDepthM = depthMm / 1000;

      const maxLMm = Math.max(Math.round(boxLM * 1000), 2000);
      const lengthMm = Math.max(100, Math.min(maxLMm, box.upperCabinetWidthMm ?? Math.round(boxLM * 1000)));
      const cabinetLengthM = lengthMm / 1000;

      let cabinetCenterX = side === 'left'
        ? (boxWM / 2 - cabinetDepthM / 2 - depthOffsetM)
        : (-boxWM / 2 + cabinetDepthM / 2 + depthOffsetM);
      let cabinetCenterZ = (-boxLM / 2 + cabinetLengthM / 2) + offsetM;

      if (transverseMode === 'beside_box') {
        if (side === 'left') {
          cabinetCenterX = (besideSide === 'outer')
            ? (boxWM / 2 + cabinetDepthM / 2 + besideOffsetM)
            : (-boxWM / 2 - cabinetDepthM / 2 - besideOffsetM);
        } else {
          cabinetCenterX = (besideSide === 'outer')
            ? (-boxWM / 2 - cabinetDepthM / 2 - besideOffsetM)
            : (boxWM / 2 + cabinetDepthM / 2 + besideOffsetM);
        }
      }
      if (positionMode === 'behind_box') {
        cabinetCenterZ = (-boxLM / 2 - cabinetLengthM / 2) - behindOffsetM;
      }

      const minX = side === 'left'
        ? (cabinetCenterX - cabinetDepthM / 2 - doorT - marginM)
        : (cabinetCenterX - cabinetDepthM / 2 - marginM);
      const maxX = side === 'left'
        ? (cabinetCenterX + cabinetDepthM / 2 + marginM)
        : (cabinetCenterX + cabinetDepthM / 2 + doorT + marginM);

      zones.push({
        minX,
        maxX,
        minZ: cabinetCenterZ - cabinetLengthM / 2 - marginM,
        maxZ: cabinetCenterZ + cabinetLengthM / 2 + marginM
      });
    }
  });

  return zones;
}

/**
 * Constrói a geometria de uma chapa com furos circulares passantes CNC para alívio de peso e aeração do colchão.
 * Centralizada em (0, 0, 0), com largura w (eixo X), espessura h (eixo Y) e comprimento l (eixo Z).
 */
export function createPerforatedGeometry(
  w: number,
  h: number,
  l: number,
  options?: {
    holeDiameterMm?: number;
    spacingMm?: number;
    exclusionZones?: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  }
): THREE.BufferGeometry {
  const hw = w / 2;
  const hl = l / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hl);
  shape.lineTo(hw, -hl);
  shape.lineTo(hw, hl);
  shape.lineTo(-hw, hl);
  shape.closePath();

  // Diâmetro configurável do furo (padrão 40mm / 4cm)
  const diameterMm = Math.max(15, Math.min(85, options?.holeDiameterMm ?? 40));
  const customHoleRadius = (diameterMm / 1000) / 2;

  // Espaçamento configurável entre centros (padrão 85mm)
  const spacingMm = Math.max(diameterMm + 12, Math.min(180, options?.spacingMm ?? 85));
  const targetSpacing = spacingMm / 1000;

  const margin = Math.min(0.05, Math.min(w, l) * 0.12);
  const usableW = Math.max(0.02, w - 2 * margin);
  const usableL = Math.max(0.02, l - 2 * margin);

  const cols = Math.max(1, Math.round(usableW / targetSpacing));
  const rows = Math.max(1, Math.round(usableL / targetSpacing));
  const stepX = usableW / cols;
  const stepZ = usableL / rows;

  // Garante borda estrutural de madeira de segurança
  const maxSafeRadius = Math.max(0.008, Math.min(stepX, stepZ) * 0.46);
  const holeRadius = Math.min(customHoleRadius, maxSafeRadius);

  const exclusionZones = options?.exclusionZones || [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = -hw + margin + (c + 0.5) * stepX;
      const cz = -hl + margin + (r + 0.5) * stepZ;

      // Se o furo estiver sob a área de contato do armário aéreo encostado na tampa, NÃO perfura
      const isExcluded = exclusionZones.some(zone =>
        (cx + holeRadius >= zone.minX) &&
        (cx - holeRadius <= zone.maxX) &&
        (cz + holeRadius >= zone.minZ) &&
        (cz - holeRadius <= zone.maxZ)
      );

      if (isExcluded) continue;

      // Nota: ExtrudeGeometry é girado em -90° no eixo X (rotateX(-PI/2)),
      // o que projeta o eixo Y 2D da Shape diretamente no eixo -Z 3D.
      // Portanto, para que o centro 3D do furo coincida com o cz calculado e testado,
      // o centro Y no plano 2D é -cz (pois -(-cz) = +cz em 3D).
      const holePath = new THREE.Path();
      holePath.absarc(cx, -cz, holeRadius, 0, Math.PI * 2, true);
      shape.holes.push(holePath);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: false,
    curveSegments: 16
  });

  // ExtrudeGeometry extruda para +Z. Giramos -90° em X para o plano horizontal XZ
  // e transladamos em Y para centralizar perfeitamente [-h/2, +h/2].
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -h / 2, 0);

  return geo;
}

export function addPerforatedPanel(
  parent: THREE.Group,
  w: number,
  h: number,
  l: number,
  posX: number,
  posY: number,
  posZ: number,
  mat: THREE.Material,
  edgeMat?: THREE.LineBasicMaterial,
  boxId?: string,
  boxRoot?: THREE.Group,
  panelLabel?: string,
  box?: InternalBoxItem,
  extraUserData?: Record<string, any>
): THREE.Mesh {
  const isVerticalX = w <= h && w <= l;
  const isVerticalZ = !isVerticalX && l <= w && l <= h;
  const isHorizontalTop = !isVerticalX && !isVerticalZ && extraUserData?.partType !== 'bottom';

  const exclusionZones = box && isHorizontalTop ? getUpperCabinetExclusionZones(box, w, l) : [];
  const hasCabinetExclusion = exclusionZones.length > 0;
  const geo = isVerticalX
    ? createPerforatedGeometry(h, w, l, {
        holeDiameterMm: box?.perforationHoleDiameterMm,
        spacingMm: box?.perforationSpacingMm,
      })
    : isVerticalZ
      ? createPerforatedGeometry(w, l, h, {
          holeDiameterMm: box?.perforationHoleDiameterMm,
          spacingMm: box?.perforationSpacingMm,
        })
      : createPerforatedGeometry(w, h, l, {
          holeDiameterMm: box?.perforationHoleDiameterMm,
          spacingMm: box?.perforationSpacingMm,
          exclusionZones,
        });
  if (isVerticalX) geo.rotateZ(Math.PI / 2);
  else if (isVerticalZ) geo.rotateX(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(posX, posY, posZ);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const woodMaterial = getWoodMaterialName(box?.material);
  const thickMm = extraUserData?.thicknessMm || Math.round(Math.min(w, h, l) * 1000);
  mesh.userData = {
    isWoodPart: true,
    dimW: w,
    dimH: h,
    dimL: l,
    thicknessMm: thickMm,
    partLabel: panelLabel || (hasCabinetExclusion
      ? `Tampo Superior Vazado CNC c/ Apoio Maciço de Armário (${thickMm}mm)`
      : `Tampo Superior Vazado ${thickMm}mm (Alívio de Peso)`),
    material: `${woodMaterial} ${thickMm}mm ${hasCabinetExclusion ? 'Vazado CNC c/ Apoio do Aéreo' : 'Vazado (Alívio Peso)'}`,
    woodMaterial,
    moduleName: box?.name || '',
    partType: extraUserData?.partType || 'top',
    isInternalBox: Boolean(boxId),
    boxId,
    boxRoot,
    isPerforated: true,
    hasCabinetExclusion,
    exclusionZones,
    holeDiameterMm: box?.perforationHoleDiameterMm || 40,
    spacingMm: box?.perforationSpacingMm || 85,
    ...extraUserData
  };
  parent.add(mesh);

  if (edgeMat) {
    const edgeGeo = new THREE.EdgesGeometry(geo, 25);
    const edgeLine = new THREE.LineSegments(edgeGeo, edgeMat);
    edgeLine.position.set(posX, posY, posZ);
    parent.add(edgeLine);
  }

  return mesh;
}

/**
 * Constrói a geometria do tampo de madeira vazado com o recorte passante CNC exato
 * para a cuba (redonda ou retangular) e furação passante da torneira de bancada.
 */
export function computeSinkPositionOnBox(
  w: number,
  l: number,
  sWM: number,
  sLM: number,
  box: InternalBoxItem
): { sinkX: number; sinkZ: number } {
  const sinkElec = (box.electronics || []).find((e) => e.id === 'sink');
  const maxX = Math.max(0, w / 2 - sWM / 2 - 0.03);
  const maxZ = Math.max(0, l / 2 - sLM / 2 - 0.03);

  if (sinkElec && sinkElec.wallUMm !== undefined && sinkElec.wallVMm !== undefined) {
    const tConfig = getBoxThickness(box);
    const tLeft = (box.panels?.left ?? true) ? tConfig.left : 0;
    const tRear = (box.panels?.rear ?? true) ? tConfig.rear : 0;
    const rawX = (w / 2 - tLeft) - sinkElec.wallUMm / 1000;
    const rawZ = (-l / 2 + tRear) + sinkElec.wallVMm / 1000;
    return {
      sinkX: Math.max(-maxX, Math.min(maxX, rawX)) + (sinkElec.customOffsetXmm || 0) / 1000,
      sinkZ: Math.max(-maxZ, Math.min(maxZ, rawZ)) + (sinkElec.customOffsetZmm || 0) / 1000,
    };
  }
  if (sinkElec) {
    const p = sinkElec.position || 'center';
    let sinkX = 0;
    if (p.includes('left')) sinkX = maxX;
    else if (p.includes('right')) sinkX = -maxX;
    let sinkZ = 0;
    if (p.includes('front')) sinkZ = maxZ;
    else if (p.includes('rear')) sinkZ = -maxZ;
    return {
      sinkX: sinkX + (sinkElec.customOffsetXmm || 0) / 1000,
      sinkZ: sinkZ + (sinkElec.customOffsetZmm || 0) / 1000,
    };
  }

  const alignX = box.sinkAlignX || 'center';
  const alignZ = box.sinkAlignZ || 'center';
  const offsetX = (box.sinkOffsetX || 0) / 1000;
  const offsetZ = (box.sinkOffsetZ || 0) / 1000;

  let sinkX = 0;
  if (alignX === 'left') sinkX = maxX;
  else if (alignX === 'right') sinkX = -maxX;
  sinkX += offsetX;

  let sinkZ = 0;
  if (alignZ === 'front') sinkZ = maxZ;
  else if (alignZ === 'back') sinkZ = -maxZ;
  sinkZ += offsetZ;

  return { sinkX, sinkZ };
}

export function createSinkCutoutGeometry(
  w: number,
  h: number,
  l: number,
  box: InternalBoxItem,
  panelOffsetX: number = 0,
  panelOffsetZ: number = 0
): THREE.BufferGeometry {
  const hw = w / 2;
  const hl = l / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hl);
  shape.lineTo(hw, -hl);
  shape.lineTo(hw, hl);
  shape.lineTo(-hw, hl);
  shape.closePath();

  const allPresets = loadSinkPresets();
  const preset: SinkPreset =
    (box.sinkPresetId && allPresets.find(p => p.id === box.sinkPresetId)) ||
    DEFAULT_SINK_PRESETS[0];

  const shapeType: SinkShape = box.sinkShape || preset.shape || 'round';
  const isRound = shapeType === 'round';
  const rawW = box.sinkWidthMm || preset.width || (isRound ? 300 : 340);
  const rawL = isRound ? rawW : (box.sinkLengthMm || preset.length || 300);
  const flangeMm = box.sinkFlangeMm || preset.flangeWidthMm || 18;

  const sWM = rawW / 1000;
  const sLM = rawL / 1000;
  const flangeM = flangeMm / 1000;

  const { sinkX, sinkZ } = computeSinkPositionOnBox(w, l, sWM, sLM, box);

  // Ajusta a posição da cuba para o sistema de coordenadas local da chapa
  const relX = sinkX - panelOffsetX;
  const relZ = sinkZ - panelOffsetZ;

  // Dimensões do furo CNC no tampo (desconta a aba perimetral com folga técnica de 4mm)
  const isRotated = box.sinkRotation === 90 || box.sinkRotation === 270;
  const cutoutWidthMm = Math.max(120, rawW - 2 * flangeMm + 4);
  const cutoutLengthMm = Math.max(120, rawL - 2 * flangeMm + 4);

  if (isRound) {
    const cutoutRadius = (cutoutWidthMm / 1000) / 2;
    const holePath = new THREE.Path();
    // No plano 2D ExtrudeGeometry: X = relX, Y = -relZ (devido ao rotateX(-PI/2))
    holePath.absarc(relX, -relZ, cutoutRadius, 0, Math.PI * 2, true);
    shape.holes.push(holePath);
  } else {
    const cutW = (isRotated ? cutoutLengthMm : cutoutWidthMm) / 1000;
    const cutL = (isRotated ? cutoutWidthMm : cutoutLengthMm) / 1000;
    const cornerR = Math.min(0.025, Math.min(cutW, cutL) * 0.15);

    const holePath = new THREE.Path();
    const hcw = cutW / 2;
    const hcl = cutL / 2;
    const cx = relX;
    const cy = -relZ; // Invertido para o plano XZ

    holePath.moveTo(cx - hcw + cornerR, cy + hcl);
    holePath.lineTo(cx + hcw - cornerR, cy + hcl);
    holePath.quadraticCurveTo(cx + hcw, cy + hcl, cx + hcw, cy + hcl - cornerR);
    holePath.lineTo(cx + hcw, cy - hcl + cornerR);
    holePath.quadraticCurveTo(cx + hcw, cy - hcl, cx + hcw - cornerR, cy - hcl);
    holePath.lineTo(cx - hcw + cornerR, cy - hcl);
    holePath.quadraticCurveTo(cx - hcw, cy - hcl, cx - hcw, cy - hcl + cornerR);
    holePath.lineTo(cx - hcw, cy + hcl - cornerR);
    holePath.quadraticCurveTo(cx - hcw, cy + hcl, cx - hcw + cornerR, cy + hcl);

    shape.holes.push(holePath);
  }

  // A torneira é um acessório independente com sua própria roseta de vedação sobre a bancada.
  // O recorte CNC do tampo contempla o berço passante do bojo da cuba sem arrastar vértices
  // na triangulação do compensado quando a torneira for posicionada livremente ou fora da bancada.

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: false,
    curveSegments: 32
  });

  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -h / 2, 0);

  return geo;
}

export function addSinkCutoutPanel(
  parent: THREE.Group,
  w: number,
  h: number,
  l: number,
  posX: number,
  posY: number,
  posZ: number,
  mat: THREE.Material,
  edgeMat?: THREE.LineBasicMaterial,
  boxId?: string,
  boxRoot?: THREE.Group,
  panelLabel?: string,
  box?: InternalBoxItem,
  extraUserData?: Record<string, any>
): THREE.Mesh {
  const geo = box
    ? createSinkCutoutGeometry(w, h, l, box, posX, posZ)
    : new THREE.BoxGeometry(w, h, l);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(posX, posY, posZ);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const woodMaterial = getWoodMaterialName(box?.material);
  const thickMm = extraUserData?.thicknessMm || Math.round(Math.min(w, h, l) * 1000);
  mesh.userData = {
    isWoodPart: true,
    dimW: w,
    dimH: h,
    dimL: l,
    thicknessMm: thickMm,
    woodMaterial,
    boxId: boxId || box?.id,
    boxRoot: boxRoot || parent,
    moduleName: box?.name,
    category: '🪵 Peças em Compensado Naval',
    ...extraUserData,
    partLabel: panelLabel || `Tampo Superior c/ Recorte CNC para Cuba (${thickMm}mm)`,
    material: `${woodMaterial} ${thickMm}mm Usinado CNC (Berço Cuba)`,
    hasSinkCutout: true
  };

  parent.add(mesh);

  if (edgeMat) {
    const wireGeo = new THREE.EdgesGeometry(geo, 25);
    const wire = new THREE.LineSegments(wireGeo, edgeMat);
    wire.position.set(posX, posY, posZ);
    parent.add(wire);
  }

  return mesh;
}

/**
 * Cria o painel superior (tampo) inteligente:
 * 1. Se possuir cuba instalada (box.hasSink), constrói o tampo vazado com o berço CNC da cuba e furo da torneira.
 * 2. Se for perfurado para aeração do colchão (box.topPerforated), constrói perfurado.
 * 3. Caso contrário, constrói chapa contínua sólida.
 */
export function addTopPanel(
  parent: THREE.Group,
  w: number,
  h: number,
  l: number,
  posX: number,
  posY: number,
  posZ: number,
  mat: THREE.Material,
  edgeMat?: THREE.LineBasicMaterial,
  boxId?: string,
  boxRoot?: THREE.Group,
  panelLabel?: string,
  box?: InternalBoxItem,
  extraUserData?: Record<string, any>
): THREE.Mesh {
  const tr = applyPanelEdgeTrim('top', w, h, l, posX, posY, posZ, box?.panelTrims);
  const effW = tr.w;
  const effH = tr.h;
  const effL = tr.l;
  const effX = tr.posX;
  const effY = tr.posY;
  const effZ = tr.posZ;
  const tMm = extraUserData?.thicknessMm || Math.round(effH * 1000);
  const effLabel = tr.trimmed && panelLabel
    ? `${panelLabel.replace(/\s*\(\d+×\d+(?:×\d+)?mm\)/, '')} (${Math.round(effW * 1000)}×${Math.round(effL * 1000)}×${tMm}mm)`
    : panelLabel;

  if (box?.hasSink) {
    const sinkLabel = effLabel
      ? `${effLabel} c/ Recorte CNC Cuba`
      : `${box.name} • Tampo c/ Recorte CNC Cuba (${tMm}mm)`;
    return addSinkCutoutPanel(parent, effW, effH, effL, effX, effY, effZ, mat, edgeMat, boxId, boxRoot, sinkLabel, box, extraUserData);
  }

  if (box?.topPerforated) {
    return addPerforatedPanel(parent, effW, effH, effL, effX, effY, effZ, mat, edgeMat, boxId, boxRoot, effLabel, box, extraUserData);
  }

  return addPanel(parent, effW, effH, effL, effX, effY, effZ, mat, edgeMat, boxId, boxRoot, effLabel, extraUserData);
}

export function addPanel(
  parent: THREE.Group,
  w: number,
  h: number,
  l: number,
  posX: number,
  posY: number,
  posZ: number,
  mat: THREE.Material,
  edgeMat?: THREE.LineBasicMaterial,
  boxId?: string,
  boxRoot?: THREE.Group,
  panelLabel?: string,
  extraUserData?: Record<string, any>
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, l);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(posX, posY, posZ);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const sortedDims = [w, h, l].sort((a, b) => a - b);
  const thickMm = extraUserData?.thicknessMm || Math.round(sortedDims[0] * 1000);
  const woodMaterial = extraUserData?.woodMaterial || 'Compensado Naval';
  mesh.userData = {
    isWoodPart: true,
    dimW: w,
    dimH: h,
    dimL: l,
    thicknessMm: thickMm,
    partLabel: panelLabel || `Chapa ${woodMaterial} ${thickMm}mm`,
    material: extraUserData?.material || `${woodMaterial} ${thickMm}mm Impermeabilizado`,
    woodMaterial,
    moduleName: extraUserData?.moduleName || '',
    partType: extraUserData?.partType || 'panel',
    isInternalBox: Boolean(boxId),
    boxId,
    boxRoot,
    ...extraUserData
  };
  parent.add(mesh);

  if (edgeMat) {
    const edgeGeo = new THREE.EdgesGeometry(geo);
    const edgeLine = new THREE.LineSegments(edgeGeo, edgeMat);
    edgeLine.position.set(posX, posY, posZ);
    parent.add(edgeLine);
  }

  return mesh;
}

/**
 * Constrói paredes perimetrais de 15mm conforme a configuração de tamponamento
 * Por padrão NÃO possui fundo, pois o fundo de todas as caixas é a própria
 * chapa de compensado naval de 15mm da base da Doblò.
 * includeBottom só é true para a gaveta corrediça móvel (que sai para fora da van no ar) ou se selecionado.
 */

export function buildHollowBox(
  parent: THREE.Group,
  w: number,
  h: number,
  l: number,
  t: number,
  mat: THREE.Material,
  edgeMat: THREE.LineBasicMaterial,
  includeBottom: boolean = false,
  boxId?: string,
  boxRoot?: THREE.Group,
  panelsConfig?: BoxPanelsConfig,
  boxName?: string,
  box?: InternalBoxItem
) {
  const hasBottom = panelsConfig?.bottom ?? includeBottom;
  const hasLeft = panelsConfig?.left ?? true;
  const hasRight = panelsConfig?.right ?? true;
  const hasFront = panelsConfig?.front ?? true;
  const hasRear = panelsConfig?.rear ?? true;
  const hasTop = panelsConfig?.top ?? false;

  const tConfig = getBoxThickness(box);
  const tBottom = tConfig.bottom;
  const tTop = tConfig.top;
  const tLeft = tConfig.left;
  const tRight = tConfig.right;
  const tFront = tConfig.front;
  const tRear = tConfig.rear;
  const woodMat = getWoodMaterialName(box?.material);

  const jointStyle = box?.boxJointStyle || 'top_bottom_cap';
  const backCoverMode = box?.boxBackCoverMode || (jointStyle === 'back_over_all' ? 'overlay_all' : 'inset');
  const isBackOverlay = hasRear && (backCoverMode === 'overlay_all' || jointStyle === 'back_over_all');
  const isSidesOutside = jointStyle === 'sides_outside';

  // Se o fundo (rear) for sobreposto cobrindo tudo (5 partes), todas as paredes laterais, fundo base e tampo descontam tRear na traseira (-Z)
  const zBackDiscount = isBackOverlay ? tRear : 0;
  const usableL = Math.max(0.01, l - zBackDiscount);
  const zCenterOffset = zBackDiscount / 2; // Desloca o corpo +tRear/2 para frente para deixar o espaço da chapa traseira inteiriça

  // Tamponamento correto:
  // Se 'sides_outside', as laterais vão até o teto/piso (-h/2 a +h/2, altura h).
  // Se 'top_bottom_cap' (padrão), o tampo e o fundo cobrem as laterais, portanto as laterais devem descontar tTop e tBottom.
  const wallH = !isSidesOutside
    ? Math.max(0.01, h - (hasBottom ? tBottom : 0) - (hasTop ? tTop : 0))
    : (hasBottom ? Math.max(0.01, h - tBottom) : h);
  const wallY = !isSidesOutside
    ? (-h / 2 + (hasBottom ? tBottom : 0) + wallH / 2)
    : (hasBottom ? (-h / 2 + tBottom + wallH / 2) : 0);
  const prefix = boxName ? `${boxName} • ` : '';

  const xMin = hasRight ? (-w / 2 + tRight) : (-w / 2);
  const xMax = hasLeft ? (w / 2 - tLeft) : (w / 2);
  const innerW = Math.max(0.01, xMax - xMin);
  const centerInnerX = (xMin + xMax) / 2;

  // Fundo: APENAS se hasBottom for true
  if (hasBottom) {
    const tBMm = Math.round(tBottom * 1000);
    const bottomW = isSidesOutside ? innerW : w;
    const bottomX = isSidesOutside ? centerInnerX : 0;
    const bt = applyPanelEdgeTrim('bottom', bottomW, tBottom, usableL, bottomX, -h / 2 + tBottom / 2, zCenterOffset, box?.panelTrims);
    const fn = box?.perforatedSides?.bottom ? addPerforatedPanel : addPanel;
    fn(
      parent, bt.w, bt.h, bt.l, bt.posX, bt.posY, bt.posZ, mat, edgeMat, boxId, boxRoot,
      `${prefix}Fundo Base (${Math.round(bt.w * 1000)}×${Math.round(bt.l * 1000)}×${tBMm}mm)`,
      ...(box?.perforatedSides?.bottom ? [box] as const : [] as const),
      { thicknessMm: tBMm, woodMaterial: woodMat, moduleName: boxName, partType: 'bottom', material: `${woodMat} ${tBMm}mm Impermeabilizado` }
    );
  }

  // Lateral Esquerda (+X / motorista)
  if (hasLeft) {
    const tLMm = Math.round(tLeft * 1000);
    const lt = applyPanelEdgeTrim('left', tLeft, wallH, usableL, w / 2 - tLeft / 2, wallY, zCenterOffset, box?.panelTrims);
    const fn = box?.perforatedSides?.left ? addPerforatedPanel : addPanel;
    fn(
      parent, lt.w, lt.h, lt.l, lt.posX, lt.posY, lt.posZ, mat, edgeMat, boxId, boxRoot,
      `${prefix}Lateral Esquerda (${Math.round(lt.l * 1000)}×${Math.round(lt.h * 1000)}×${tLMm}mm)`,
      ...(box?.perforatedSides?.left ? [box] as const : [] as const),
      { thicknessMm: tLMm, woodMaterial: woodMat, moduleName: boxName, partType: 'left', material: `${woodMat} ${tLMm}mm Impermeabilizado` }
    );
  }

  // Lateral Direita (-X / passageiro)
  if (hasRight) {
    const tRMm = Math.round(tRight * 1000);
    const rt = applyPanelEdgeTrim('right', tRight, wallH, usableL, -w / 2 + tRight / 2, wallY, zCenterOffset, box?.panelTrims);
    const fn = box?.perforatedSides?.right ? addPerforatedPanel : addPanel;
    fn(
      parent, rt.w, rt.h, rt.l, rt.posX, rt.posY, rt.posZ, mat, edgeMat, boxId, boxRoot,
      `${prefix}Lateral Direita (${Math.round(rt.l * 1000)}×${Math.round(rt.h * 1000)}×${tRMm}mm)`,
      ...(box?.perforatedSides?.right ? [box] as const : [] as const),
      { thicknessMm: tRMm, woodMaterial: woodMat, moduleName: boxName, partType: 'right', material: `${woodMat} ${tRMm}mm Impermeabilizado` }
    );
  }

  // Altura e Y da parede frontal e do fundo embutido (descontando a base e o tampo superior para encaixe perfeito)
  const frontRearH = Math.max(0.01, h - (hasBottom ? tBottom : 0) - (hasTop ? tTop : 0));
  const frontRearY = -h / 2 + (hasBottom ? tBottom : 0) + frontRearH / 2;

  // Parede Frontal (+Z, em direção aos bancos dianteiros)
  if (hasFront) {
    const tFMm = Math.round(tFront * 1000);
    const ft = applyPanelEdgeTrim('front', innerW, frontRearH, tFront, centerInnerX, frontRearY, l / 2 - tFront / 2, box?.panelTrims);
    const fn = box?.perforatedSides?.front ? addPerforatedPanel : addPanel;
    fn(
      parent, ft.w, ft.h, ft.l, ft.posX, ft.posY, ft.posZ, mat, edgeMat, boxId, boxRoot,
      `${prefix}Parede Frontal (${Math.round(ft.w * 1000)}×${Math.round(ft.h * 1000)}×${tFMm}mm)`,
      ...(box?.perforatedSides?.front ? [box] as const : [] as const),
      { thicknessMm: tFMm, woodMaterial: woodMat, moduleName: boxName, partType: 'front', material: `${woodMat} ${tFMm}mm Impermeabilizado` }
    );
  }

  // Parede Traseira / Tampo de Fundo (-Z, em direção ao porta-malas)
  if (hasRear) {
    const tRMm = Math.round(tRear * 1000);
    const rearW = isBackOverlay ? w : innerW;
    const rearH = isBackOverlay ? h : frontRearH;
    const rearX = isBackOverlay ? 0 : centerInnerX;
    const rearY = isBackOverlay ? 0 : frontRearY;
    const rtr = applyPanelEdgeTrim('rear', rearW, rearH, tRear, rearX, rearY, -l / 2 + tRear / 2, box?.panelTrims);
    const rearLabel = isBackOverlay
      ? `${prefix}Tampo Traseiro Total (Fecha 5 Partes • ${Math.round(rtr.w * 1000)}×${Math.round(rtr.h * 1000)}×${tRMm}mm)`
      : `${prefix}Fundo Traseiro Embutido (4 Partes em Volta • ${Math.round(rtr.w * 1000)}×${Math.round(rtr.h * 1000)}×${tRMm}mm)`;
    const fn = box?.perforatedSides?.rear ? addPerforatedPanel : addPanel;
    fn(
      parent, rtr.w, rtr.h, rtr.l, rtr.posX, rtr.posY, rtr.posZ, mat, edgeMat, boxId, boxRoot,
      rearLabel,
      ...(box?.perforatedSides?.rear ? [box] as const : [] as const),
      { thicknessMm: tRMm, woodMaterial: woodMat, moduleName: boxName, partType: 'rear', material: `${woodMat} ${tRMm}mm Impermeabilizado` }
    );
  }
}


