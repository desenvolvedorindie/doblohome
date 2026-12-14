import {
  StructureMaterial,
  SteelProfileUnit,
  getProfileDimM,
  SlideRailType,
  RackJointType,
  SolarPanelPreset,
  CargoBoxConfig,
  CargoBoxPreset,
  WaterTankConfig,
  AwningConfig,
  ShowerTentConfig,
  LevelConfig,
} from '../types';
import { extractAwningHardwareStats } from './awningHardwareUtils';
import { extractShowerTentHardwareStats } from './showerTentHardwareUtils';
import { extractPvcCutStats } from './pvcUtils';
import type { InstalledWeightItem } from './weightCalculator';
import { MIN_RACK_WIDTH_M } from '../three/solar/SolarDefaults';

const VAN_ROOF_BASE_Y = 1.92; // Altura base das longarinas do teto da Fiat Doblò em metros
const PROFILE_40 = 0.04;
const PROFILE_30 = 0.03;

/**
 * Massa linear real (kg/m) do perfil estrutural 40x40 ou 30x30:
 * - Aço carbono (Metalon): densidade 7850 kg/m³ × área da seção oca 4·t·(s - t)
 * - Tubo de Alumínio 6063: densidade 2700 kg/m³ × área da seção oca 4·t·(s - t)
 * - Perfil T-Slot industrial: catálogo padrão (40x40 = 1,55 kg/m; 30x30 = 0,90 kg/m)
 */
export function getProfileLinearWeightKgPerM(
  material: StructureMaterial,
  sizeMm: 40 | 30,
  wallThicknessMm: number,
  unit: SteelProfileUnit = 'mm'
): number {
  if (material === 'aluminum') {
    return sizeMm === 40 ? 1.55 : 0.90;
  }
  const s = getProfileDimM(sizeMm, unit);
  const t = Math.max(0.0005, Math.min(s * 0.4, (wallThicknessMm || (sizeMm === 40 ? 2.0 : 1.5)) / 1000));
  const areaM2 = 4 * t * (s - t);
  const density = material === 'steel' ? 7850 : 2700;
  return areaM2 * density;
}

/**
 * Massa linear real (kg/m) de tubo PVC rígido (série reforçada / NBR 5688, ρ ≈ 1420 kg/m³)
 * conforme o diâmetro nominal em mm.
 */
export function getPvcPipeWeightKgPerM(diameterMm: number): number {
  const d = Math.max(50, Math.min(350, diameterMm || 100));
  const wallMm = Math.max(2.2, d * 0.028);
  const rOut = d / 2000;
  const rIn = Math.max(0.005, rOut - wallMm / 1000);
  const areaM2 = Math.PI * (rOut * rOut - rIn * rIn);
  return areaM2 * 1420;
}

function getPanelDimsM(preset?: SolarPanelPreset | null): { widthM: number; lengthM: number } {
  if (!preset) return { widthM: 0.59, lengthM: 0.875 };
  const anyPreset = preset as any;
  // Suporta presets padrão (width/length em metros) e mocks de teste (widthMm/lengthMm em mm)
  const w =
    typeof preset.width === 'number' && preset.width > 0
      ? preset.width
      : typeof anyPreset.widthMm === 'number' && anyPreset.widthMm > 0
        ? anyPreset.widthMm / 1000
        : 0.59;
  const l =
    typeof preset.length === 'number' && preset.length > 0
      ? preset.length
      : typeof anyPreset.lengthMm === 'number' && anyPreset.lengthMm > 0
        ? anyPreset.lengthMm / 1000
        : 0.875;
  return { widthM: w, lengthM: l };
}

function computeTrayDimsM(
  panels: number,
  orientation: 'longitudinal' | 'transverse',
  panelW: number,
  panelL: number,
  hasAluminumFrame: boolean,
  isSingleFixedLevel: boolean = false
): { trayW: number; trayL: number; cols: number; rows: number; panelsNetW: number } {
  const pW = orientation === 'longitudinal' ? panelW : panelL;
  const pL = orientation === 'longitudinal' ? panelL : panelW;

  let cols = 1;
  let rows = 1;
  if (panels <= 1) {
    cols = 1;
    rows = 1;
  } else if (panels === 2) {
    if (orientation === 'longitudinal') {
      cols = 2;
      rows = 1;
    } else {
      cols = 1;
      rows = 2;
    }
  } else if (panels === 3) {
    if (orientation === 'longitudinal') {
      cols = 2;
      rows = 2;
    } else {
      cols = 1;
      rows = 3;
    }
  } else {
    cols = 2;
    rows = 2;
  }

  const gapCol = isSingleFixedLevel && cols > 1 ? 0.042 : (hasAluminumFrame ? 0.002 : 0.01);
  const gapRow = hasAluminumFrame ? 0.002 : 0.01;
  const profileSize = isSingleFixedLevel ? PROFILE_40 : PROFILE_30;
  const margin = profileSize * 2 + 0.002;
  const panelsNetW = cols * pW + Math.max(0, cols - 1) * gapCol;
  const trayW = panelsNetW + margin;
  const trayL = rows * pL + Math.max(0, rows - 1) * gapRow + margin;
  return { trayW, trayL, cols, rows, panelsNetW };
}

export interface RackWeightParams {
  structureMaterial: StructureMaterial;
  steelProfileUnit?: SteelProfileUnit;
  metalonThickness40: number;
  metalonThickness30: number;
  slideRailType: SlideRailType;
  rackJointType: RackJointType;
  stackLevels: number;
  panelCount: number;
  level1?: LevelConfig;
  level2?: LevelConfig;
  activePanelPreset?: SolarPanelPreset | null;
  cargoBox: CargoBoxConfig;
  activeCargoBoxPreset?: CargoBoxPreset | null;
  waterTank: WaterTankConfig;
  awning: AwningConfig;
  showerTent?: ShowerTentConfig;
  isWaterFull: boolean;
  isCargoBoxFull?: boolean;
}

export interface RackWeightResult {
  items: InstalledWeightItem[];
  cargoBoxTareKg: number;
  cargoBoxItemsWeightKg: number;
  cargoBoxPotentialItemsWeightKg: number;
  cargoBoxMaxLoadKg: number;
  isCargoBoxOverloaded: boolean;
  cargoBoxPayloadUsagePct: number;
  waterLiters: number;
  pipeWeightKg: number;
}

/**
 * Calcula TODOS os itens do Rack de Teto, Baú, Toldo, Reservatório PVC e Ferragens
 * usando metragem real das barras 40x40 / 30x30, dimensões reais do subchassi/bandejas,
 * utilitários oficiais do toldo e PVC, e alturas reais no Centro de Gravidade (CG / SSF).
 */
export function calculateRackWeightItems(params: RackWeightParams): RackWeightResult {
  const {
    structureMaterial,
    steelProfileUnit = 'mm',
    metalonThickness40,
    metalonThickness30,
    slideRailType,
    rackJointType,
    stackLevels,
    panelCount,
    level1,
    level2,
    activePanelPreset,
    cargoBox,
    activeCargoBoxPreset,
    waterTank,
    awning,
    showerTent,
    isWaterFull,
    isCargoBoxFull = true,
  } = params;

  const items: InstalledWeightItem[] = [];

  const isSteel = structureMaterial === 'steel';
  const isAluTube = structureMaterial === 'aluminum_tube';
  const isTSlot = structureMaterial === 'aluminum';
  const isTelescopic = cargoBox?.isTelescopic !== false;
  const isHeavyDuty = slideRailType === 'heavy_duty';
  const isThreeBolts = slideRailType === 'three_bolts';
  const hasOwnPanelFrame = Boolean(activePanelPreset?.hasAluminumFrame);
  const isSelfFramed = Boolean(isThreeBolts && hasOwnPanelFrame);

  const kgPerM40 = getProfileLinearWeightKgPerM(structureMaterial, 40, metalonThickness40, steelProfileUnit);
  const kgPerM30 = getProfileLinearWeightKgPerM(structureMaterial, 30, metalonThickness30, steelProfileUnit);

  // Dimensões efetivas dos níveis solares
  const { widthM: panelW, lengthM: panelL } = getPanelDimsM(activePanelPreset);
  const defaultPanelsPerLevel = stackLevels === 2 ? Math.max(1, Math.round(panelCount / 2)) : Math.max(1, panelCount);
  const l1Panels = level1?.panels ?? defaultPanelsPerLevel;
  const l1Orient = level1?.orientation ?? 'longitudinal';
  const l1Dir = level1?.direction ?? 'longitudinal';
  const l1SubLevels = Boolean(level1?.subLevels);

  const l2Panels = level2?.panels ?? (stackLevels === 2 ? Math.max(1, panelCount - l1Panels) : 0);
  const l2Orient = level2?.orientation ?? 'longitudinal';
  const l2Dir = level2?.direction ?? 'fixed';

  const l1Slides = l1Dir !== 'fixed';
  const l2Slides = stackLevels === 2 && l2Dir !== 'fixed';
  const isSingleFixedLevel = stackLevels === 1 && !l1Slides;

  const dimsL1 = computeTrayDimsM(l1Panels, l1Orient, panelW, panelL, hasOwnPanelFrame, isSingleFixedLevel);
  const dimsL2 =
    stackLevels === 2
      ? computeTrayDimsM(Math.max(1, l2Panels), l2Orient, panelW, panelL, hasOwnPanelFrame)
      : dimsL1;

  const maxTrayW = stackLevels === 2 ? Math.max(dimsL1.trayW, dimsL2.trayW) : dimsL1.trayW;
  const maxTrayL = stackLevels === 2 ? Math.max(dimsL1.trayL, dimsL2.trayL) : dimsL1.trayL;

  // Dimensões reais do subchassi (espelhando CargoBoxSystem.calculateSubchassisDimensions)
  const boxW = (cargoBox?.width || activeCargoBoxPreset?.width || 1000) / 1000;
  const boxL = (cargoBox?.length || activeCargoBoxPreset?.length || 1600) / 1000;
  const boxH = (cargoBox?.height || activeCargoBoxPreset?.height || 330) / 1000;
  const waterDiamMm = Math.max(80, Math.min(350, Math.round(waterTank?.diameterMm || 200)));
  const pipeRadiusM = waterDiamMm / 2000;

  let subW = MIN_RACK_WIDTH_M;
  let subL = 1.80;
  if (cargoBox?.enabled) {
    if (waterTank?.enabled && waterTank?.pipePlacement !== 'outside') {
      subW = Math.max(MIN_RACK_WIDTH_M, +(boxW + 4 * pipeRadiusM + 0.020).toFixed(3));
      subL = Math.max(1.80, +(boxL * 1.025 + 2 * pipeRadiusM + 2 * PROFILE_40 + 0.035).toFixed(3));
    } else {
      subW = Math.max(MIN_RACK_WIDTH_M, +(boxW + 2 * PROFILE_40 + 0.06).toFixed(3));
      subL = Math.max(1.80, +(boxL * 1.025 + 2 * PROFILE_40 + 0.035).toFixed(3));
    }
  }

  const neededRackW = isSingleFixedLevel
    ? +(Math.max(MIN_RACK_WIDTH_M, maxTrayW)).toFixed(3)
    : +(Math.max(MIN_RACK_WIDTH_M, maxTrayW + 0.06)).toFixed(3);
  const rackW = cargoBox?.enabled
    ? Math.max(subW, neededRackW)
    : neededRackW;
  const minRackL = Math.max(1.80, maxTrayL);
  const rackL = cargoBox?.enabled ? Math.max(subL, minRackL) : minRackL;

  // Alturas reais em Y para o CG (com baú, o rack solar sobe por cima do baú!)
  const maxLiftM = isTelescopic ? Math.max(0.06, boxH - 0.10) : 0;
  const liftM = isTelescopic ? Math.min(maxLiftM, Math.max(0, (cargoBox?.verticalLiftMm || 0) / 1000)) : 0;
  const upperRackBaseY = cargoBox?.enabled
    ? VAN_ROOF_BASE_Y + PROFILE_40 / 2 + boxH - 0.007 + PROFILE_40 / 2 + liftM
    : VAN_ROOF_BASE_Y;

  const slidingLevelsCount = (l1Slides ? 1 : 0) + (l2Slides ? 1 : 0);

  // Quadro superior do rack solar (2 longarinas + 2 travessas 40x40 + longarinas internas quando 1 nível fixo direto)
  const outerLongX = rackW / 2 - PROFILE_40 / 2;
  const edgeFrameX = dimsL1.panelsNetW / 2 + 0.001 + PROFILE_40 / 2;
  const gapToOuterBar = outerLongX - edgeFrameX;
  const hasEdgeBars = gapToOuterBar >= PROFILE_40 + 0.005 ? 2 : 0;
  const internalLongarinasCount = isSingleFixedLevel
    ? (dimsL1.cols <= 1 ? hasEdgeBars : 1 + hasEdgeBars)
    : 0;
  const internalLongarinas40M =
    internalLongarinasCount * Math.max(0.2, rackL - 2 * PROFILE_40);
  const upperFrame40M =
    2 * rackL + 2 * Math.max(0.2, rackW - 2 * PROFILE_40) + internalLongarinas40M;

  // Subchassi inferior do baú + 4 torres verticais (quando baú ativo)
  let lowerSubchassis40M = 0;
  let towers40M = 0;
  let towers30M = 0;

  if (cargoBox?.enabled) {
    // 2 longarinas + 4 travessas transversais 40x40 (2 extremidades + 2 de apoio ao baú)
    lowerSubchassis40M = 2 * subL + 4 * Math.max(0.2, subW - 2 * PROFILE_40);
    if (isTelescopic) {
      towers40M = 4 * Math.max(0.18, boxH);
      towers30M = 4 * (Math.max(0.18, boxH) + 0.02);
    } else {
      towers40M = 4 * Math.max(0.18, boxH - 0.015);
    }
  }

  // Pilares verticais + berço superior 30x30 do Nível 2 (SpacerPostsBuilder)
  let spacerCradle30M = 0;
  if (stackLevels === 2) {
    const postH = 0.066 + (l1SubLevels ? 0.038 : 0);
    spacerCradle30M = 4 * postH + 2 * rackW + 2 * dimsL2.trayL;
  }

  const totalMeters40 = +(upperFrame40M + lowerSubchassis40M + towers40M).toFixed(2);
  const totalMeters30Frame = +(towers30M + spacerCradle30M).toFixed(2);
  const baseWeightKg = +(totalMeters40 * kgPerM40 + totalMeters30Frame * kgPerM30).toFixed(1);

  // Altura Y ponderada do chassi no CG
  const lowerMass = lowerSubchassis40M * kgPerM40;
  const towerMass = towers40M * kgPerM40 + towers30M * kgPerM30;
  const upperMass = upperFrame40M * kgPerM40 + spacerCradle30M * kgPerM30;
  const totalFrameMass = Math.max(0.1, lowerMass + towerMass + upperMass);
  const rackFrameCgY = +(
    (lowerMass * VAN_ROOF_BASE_Y +
      towerMass * (VAN_ROOF_BASE_Y + boxH / 2) +
      upperMass * (upperRackBaseY + (stackLevels === 2 ? 0.03 : 0))) /
    totalFrameMass
  ).toFixed(2);

  const profile40Label = isSteel
    ? `Metalon Aço 40×40×${metalonThickness40.toFixed(1)}mm`
    : isAluTube
      ? `Tubo Alumínio 40×40×${metalonThickness40.toFixed(1)}mm`
      : 'Perfil T-Slot 40×40';

  const frameExtras: string[] = [
    `${totalMeters40}m perfil 40×40${isSingleFixedLevel ? ` (incl. ${internalLongarinasCount} longarinas de apoio)` : ''}`,
  ];
  if (totalMeters30Frame > 0) {
    frameExtras.push(`${totalMeters30Frame}m perfil 30×30 (${cargoBox?.enabled && isTelescopic ? 'torres telescópicas' : ''}${cargoBox?.enabled && isTelescopic && stackLevels === 2 ? ' + ' : ''}${stackLevels === 2 ? 'berço L2' : ''})`);
  }

  items.push({
    id: 'rack_base_frame',
    name: cargoBox?.enabled ? 'Chassi do Rack, Subchassi & Torres' : 'Chassi do Rack Base',
    specification: `${profile40Label} (${Math.round(rackW * 1000)}×${Math.round(rackL * 1000)}mm • ${frameExtras.join(' + ')})`,
    category: 'roof',
    categoryLabel: 'Teto & Estrutura',
    location: 'Teto da Doblò',
    quantity: 1,
    unitWeightKg: baseWeightKg,
    totalWeightKg: baseWeightKg,
    icon: '🏗️',
    coords: { x: 0, y: rackFrameCgY, z: -0.10 },
  });

  // ==========================================
  // 1.2 BANDEJAS SOLARES & SISTEMA DESLIZANTE
  // ==========================================
  // Em sub-níveis no Nível 1 há 2 pares de trilhos independentes
  const effectiveSlideSets = (l1Slides ? (l1SubLevels ? 1.5 : 1) : 0) + (l2Slides ? 1 : 0);

  let traysMeters30 = 0;
  if (!isSelfFramed && !isSingleFixedLevel) {
    const tailExt = isThreeBolts ? 0.22 : 0;
    const calcLevelTrayMeters = (dims: { trayW: number; trayL: number }, slides: boolean, splitTwo: boolean) => {
      const longLen = dims.trayL + (slides ? tailExt : 0);
      const innerW = Math.max(0.1, dims.trayW - 2 * PROFILE_30);
      // 2 longarinas + 2 travessas (+ travessa de cauda na extensão de 3 parafusos)
      let meters = 2 * longLen + (slides && tailExt > 0 ? 3 : 2) * innerW;
      // Quando divide em 2 gavetas opostas, adiciona 2 travessas internas de divisão
      if (splitTwo) {
        meters += 2 * innerW * 0.5;
      }
      return meters;
    };

    const l1Split = l1Slides && (l1Dir === 'longitudinal' || l1Dir === 'lateral') && l1Panels >= 2;
    traysMeters30 += calcLevelTrayMeters(dimsL1, l1Slides, l1Split);

    if (stackLevels === 2) {
      const l2Split = l2Slides && (l2Dir === 'longitudinal' || l2Dir === 'lateral') && l2Panels >= 2;
      traysMeters30 += calcLevelTrayMeters(dimsL2, l2Slides, l2Split);
    }
  }

  const traysWeightKg = traysMeters30 * kgPerM30;
  const guideHardwareKg = isHeavyDuty
    ? effectiveSlideSets * 7.5 // Par de corrediças telescópicas industriais Heavy Duty 150kg
    : isThreeBolts
      ? effectiveSlideSets * 1.5 // 2 tubos retangulares alumínio 40×20mm c/ fenda + 6 parafusos M8 inox c/ teflon
      : effectiveSlideSets * 0.8; // Trilhos de alumínio janela de correr + roldanas nylon blindadas

  const slidingSystemWeightKg = +(traysWeightKg + guideHardwareKg).toFixed(1);
  const traysCgY = +(upperRackBaseY + (stackLevels === 2 ? 0.08 : isSingleFixedLevel ? 0.0 : 0.045)).toFixed(2);

  items.push({
    id: 'sliding_trays_slides',
    name: isSingleFixedLevel
      ? 'Apoio Direto das Placas no Rack Base (Sem Bandeja Sobreposta)'
      : isHeavyDuty
        ? 'Bandejas Solares & Corrediças Telescópicas Heavy Duty'
        : isThreeBolts
          ? 'Bandejas Solares & Sistema Deslizante 3 Parafusos Guia'
          : 'Bandejas Solares & Trilhos de Janela de Correr',
    specification: isSingleFixedLevel
      ? `1 nível fixo assentado direto no rack 40×40 + ${internalLongarinasCount} longarinas internas (sem quadro 30×30 sobreposto)`
      : isSelfFramed
        ? `${stackLevels} nível(is) c/ painéis de moldura própria (sem quadro 30×30) + ${slidingLevelsCount} nível(is) deslizante(s) em tubo retangular alumínio 40×20mm e parafusos M8 inox`
        : isHeavyDuty
          ? `${stackLevels} nível(is) (${traysMeters30.toFixed(1)}m perfil 30×30) c/ ${slidingLevelsCount} conj. corrediças telescópicas Heavy Duty aço 150kg`
          : isThreeBolts
            ? `${stackLevels} nível(is) (${traysMeters30.toFixed(1)}m perfil 30×30) c/ tubo retangular alumínio 40×20mm cavado e 3 parafusos M8 inox por trilho`
            : `${stackLevels} nível(is) (${traysMeters30.toFixed(1)}m perfil 30×30) c/ trilhos de alumínio para janela de correr e roldanas de nylon (sem corrediças metálicas)`,
    category: 'roof',
    categoryLabel: 'Teto & Estrutura',
    location: 'Rack de Teto',
    quantity: 1,
    unitWeightKg: slidingSystemWeightKg,
    totalWeightKg: slidingSystemWeightKg,
    icon: isSingleFixedLevel ? '🔩' : isHeavyDuty ? '🗄️' : isThreeBolts ? '🔩' : '🪟',
    coords: { x: 0, y: traysCgY, z: -0.08 },
  });

  // ==========================================
  // 1.3 CANTONEIRAS DE ALUMÍNIO & PARAFUSOS INOX (T-SLOT OU JUNÇÃO PARAFUSADA)
  // ==========================================
  if (rackJointType === 'aluminum_corner_bracket' || isTSlot) {
    const brackets40Count = 4 + internalLongarinasCount * 2 + (cargoBox?.enabled ? 16 : 0); // 4 cantos rack superior + pontas longarinas + subchassi/torres
    const brackets30Count = (isSelfFramed || isSingleFixedLevel ? 0 : stackLevels * 4) + (stackLevels === 2 ? 8 : 0);
    const totalBrackets = brackets40Count + brackets30Count;
    const totalScrews = totalBrackets * 4;
    const bracketsWeightKg = +(brackets40Count * 0.045 + brackets30Count * 0.025 + totalScrews * 0.005).toFixed(1);

    items.push({
      id: 'rack_corner_brackets',
      name: 'Cantoneiras de Alumínio & Parafusos Inox (Junção do Rack)',
      specification: `${brackets40Count} cantoneiras 40×40mm, ${brackets30Count} cantoneiras 30×30mm e ${totalScrews} parafusos inox`,
      category: 'roof',
      categoryLabel: 'Teto & Estrutura',
      location: 'Rack de Teto',
      quantity: totalBrackets,
      unitWeightKg: +(bracketsWeightKg / Math.max(1, totalBrackets)).toFixed(3),
      totalWeightKg: bracketsWeightKg,
      icon: '📐',
      coords: { x: 0, y: rackFrameCgY, z: -0.10 },
    });
  }

  // ==========================================
  // 1.4 PAINÉIS SOLARES FOTOVOLTAICOS
  // ==========================================
  const panelUnitKg = activePanelPreset?.weightKg ?? 1.8;
  const panelsTotalKg = +(panelCount * panelUnitKg).toFixed(1);
  const panelNameLabel = hasOwnPanelFrame
    ? 'Painéis Fotovoltaicos com Moldura de Alumínio'
    : 'Painéis Fotovoltaicos Flexíveis';
  const panelsCgY = +(upperRackBaseY + (stackLevels === 2 ? 0.11 : isSingleFixedLevel ? 0.015 : 0.07)).toFixed(2);

  items.push({
    id: 'solar_panels',
    name: panelNameLabel,
    specification: activePanelPreset
      ? `${activePanelPreset.name} (${activePanelPreset.powerWatts}W)`
      : 'Placas Flexíveis 100W',
    category: 'roof',
    categoryLabel: 'Teto & Estrutura',
    location: cargoBox?.enabled ? 'Rack Solar (Acima do Baú)' : 'Rack de Teto',
    quantity: panelCount,
    unitWeightKg: panelUnitKg,
    totalWeightKg: panelsTotalKg,
    icon: '☀️',
    coords: { x: 0, y: panelsCgY, z: -0.05 },
  });

  // ==========================================
  // 1.5 BAÚ DE TETO MOTOBUL & CARGA INTERNA
  // ==========================================
  let cargoBoxTareKg = 0;
  let cargoBoxItemsWeightKg = 0;
  let cargoBoxPotentialItemsWeightKg = 0;
  const cargoBoxCgY = +(VAN_ROOF_BASE_Y + PROFILE_40 / 2 + boxH / 2).toFixed(2);
  const cargoBoxCgZ = waterTank?.enabled && waterTank?.connectionPosition === 'rear' ? -0.15 : -0.35;

  if (cargoBox?.enabled) {
    const cargoWeight =
      activeCargoBoxPreset?.weightKg ??
      (cargoBox.length >= 1800 ? 21.0 : cargoBox.length <= 1500 ? 15.5 : 18.0);
    cargoBoxTareKg = +cargoWeight.toFixed(2);

    items.push({
      id: 'cargo_box',
      name: 'Baú de Teto Motobul Off-Road',
      specification: activeCargoBoxPreset
        ? `${activeCargoBoxPreset.name} (ABS UV • ${Math.round(boxL * 1000)}×${Math.round(boxW * 1000)}×${Math.round(boxH * 1000)}mm)`
        : 'Baú Automotivo 550L',
      category: 'roof',
      categoryLabel: 'Teto & Estrutura',
      location: 'Rack de Teto (Subchassi)',
      quantity: 1,
      unitWeightKg: cargoWeight,
      totalWeightKg: cargoWeight,
      icon: '🧰',
      coords: { x: 0, y: cargoBoxCgY, z: cargoBoxCgZ },
    });

    if (cargoBox.items && cargoBox.items.length > 0) {
      cargoBox.items.forEach((cItem) => {
        if (cItem.enabled === false) return;
        const itemQty = cItem.quantity && cItem.quantity > 0 ? cItem.quantity : 1;
        const itemTotalKg = +(cItem.weightKg * itemQty).toFixed(2);
        cargoBoxPotentialItemsWeightKg = +(cargoBoxPotentialItemsWeightKg + itemTotalKg).toFixed(2);
        if (isCargoBoxFull) {
          cargoBoxItemsWeightKg = +(cargoBoxItemsWeightKg + itemTotalKg).toFixed(2);
          items.push({
            id: `cargo_box_item_${cItem.id}`,
            name: `${cItem.name} (no Baú)`,
            specification: `${itemQty} un × ${cItem.weightKg} kg ${cItem.category ? `• ${cItem.category}` : ''} • Carga Interna do Baú`,
            category: 'roof',
            categoryLabel: 'Teto & Estrutura',
            location: 'Interior do Baú de Teto',
            quantity: itemQty,
            unitWeightKg: cItem.weightKg,
            totalWeightKg: itemTotalKg,
            icon: '🎒',
            coords: { x: 0, y: cargoBoxCgY, z: cargoBoxCgZ },
          });
        }
      });
    }
  }

  const cargoBoxMaxLoadKg = activeCargoBoxPreset?.maxLoadKg ?? 50;
  const isCargoBoxOverloaded = cargoBoxItemsWeightKg > cargoBoxMaxLoadKg;
  const cargoBoxPayloadUsagePct =
    cargoBoxMaxLoadKg > 0 ? Math.round((cargoBoxItemsWeightKg / cargoBoxMaxLoadKg) * 100) : 0;

  // ==========================================
  // 1.6 TOLDO RETRÁTIL (VIA extractAwningHardwareStats)
  // ==========================================
  if (awning?.enabled) {
    const awningStats = extractAwningHardwareStats(awning);
    const awningKg = awningStats.totalAwningWeightKg;
    const awningCoords =
      awning.side === 'rear'
        ? { x: 0, y: +(VAN_ROOF_BASE_Y + 0.04).toFixed(2), z: -1.20 }
        : {
            x: awning.side === 'driver' ? -+(rackW / 2 + 0.06).toFixed(2) : +(rackW / 2 + 0.06).toFixed(2),
            y: +(VAN_ROOF_BASE_Y + 0.04).toFixed(2),
            z: -0.15,
          };

    items.push({
      id: 'awning',
      name: awning.type === 'batwing_270' ? 'Toldo Asa de Morcego 270°' : 'Toldo Traseiro Reto',
      specification: `Perfis alumínio (${awningStats.totalLinearMeters}m • ${awningStats.profilesWeightKg}kg) + Ferragens (${awningStats.fittingsWeightKg}kg) + Lona (${awningStats.fabricWeightKg}kg) • ${awningStats.lengthMm}×${awningStats.extensionMm}mm`,
      category: 'roof',
      categoryLabel: 'Teto & Estrutura',
      location: awning.side === 'rear' ? 'Traseira do Rack' : 'Lateral do Rack',
      quantity: 1,
      unitWeightKg: awningKg,
      totalWeightKg: awningKg,
      icon: '⛺',
      coords: awningCoords,
    });
  }

  // ==========================================
  // 1.6b BANHEIRO DOBRÁVEL OVERLAND (LADO OPOSTO AO TOLDO)
  // ==========================================
  if (showerTent?.enabled) {
    const showerStats = extractShowerTentHardwareStats(showerTent, awning?.side || 'passenger');
    const showerKg = showerStats.totalWeightKg;
    const showerX = showerStats.mountSide === 'driver'
      ? -+(rackW / 2 + 0.06).toFixed(2)
      : +(rackW / 2 + 0.06).toFixed(2);

    items.push({
      id: 'shower_tent',
      name: 'Banheiro Dobrável Overland (Lado Oposto)',
      specification: `Perfis alumínio (${showerStats.totalLinearMeters}m • ${showerStats.profilesWeightKg}kg) + Ferragens (${showerStats.fittingsWeightKg}kg) + Cabine/Bolsa (${showerStats.fabricWeightKg}kg) • ${showerStats.widthMm}×${showerStats.extensionMm}mm`,
      category: 'roof',
      categoryLabel: 'Teto & Estrutura',
      location: `${showerStats.mountSideLabel} (Rack)`,
      quantity: 1,
      unitWeightKg: showerKg,
      totalWeightKg: showerKg,
      icon: '🚿',
      coords: {
        x: showerX,
        y: +(VAN_ROOF_BASE_Y + 0.04).toFixed(2),
        z: -0.15,
      },
    });
  }

  // ==========================================
  // 1.7 RESERVATÓRIO TUBULAR PVC & ÁGUA (VIA extractPvcCutStats)
  // ==========================================
  let waterLiters = 0;
  let pipeWeightKg = 0;

  if (waterTank?.enabled) {
    const pvcStats = extractPvcCutStats({
      ...waterTank,
      subchassisWidthMm: Math.round(subW * 1000)
    });
    const extraWidthM = Math.max(0, subW - 1.40);
    const totalPipeLengthM = +(pvcStats.totalEffectiveLengthM + extraWidthM).toFixed(2);
    const radiusDm = (pvcStats.diameterMm / 2) / 100;
    waterLiters = +(Math.PI * radiusDm * radiusDm * (totalPipeLengthM * 10)).toFixed(1);

    const pvcKgPerM = getPvcPipeWeightKgPerM(pvcStats.diameterMm);
    // Conexões (2 joelhos 90°, 1 Tê 90°, 3 caps, válvula e abraçadeiras inox) escalam com o diâmetro
    const fittingsAndClampsKg = +(0.45 + Math.pow(pvcStats.diameterMm / 100, 1.8) * 0.55).toFixed(2);
    pipeWeightKg = +(totalPipeLengthM * pvcKgPerM + fittingsAndClampsKg).toFixed(1);

    // Reservatório em U é simétrico nas 2 laterais -> CG lateral X ≈ 0!
    const waterCgY = +(VAN_ROOF_BASE_Y + PROFILE_40 / 2 + pipeRadiusM).toFixed(2);
    const waterCgZ = pvcStats.connectionPosition === 'rear' ? -0.30 : -0.05;

    items.push({
      id: 'water_tank_tubes',
      name: 'Reservatório Tubular PVC (Estrutura Seca)',
      specification: `Tubulação em U Ø${pvcStats.diameterMm}mm (${totalPipeLengthM}m lineares + 2 joelhos + Tê + 3 caps + abraçadeiras inox)`,
      category: 'water',
      categoryLabel: 'Água & Hidráulica',
      location: 'Laterais & Travessa do Rack',
      quantity: 1,
      unitWeightKg: pipeWeightKg,
      totalWeightKg: pipeWeightKg,
      icon: '🚰',
      coords: { x: 0, y: waterCgY, z: waterCgZ },
    });

    const activeWaterKg = isWaterFull ? waterLiters : 0;
    items.push({
      id: 'water_liquid',
      name: 'Água Potável no Reservatório',
      specification: `${waterLiters} Litros (${isWaterFull ? 'Tanque Cheio' : 'Tanque Vazio'})`,
      category: 'water',
      categoryLabel: 'Água & Hidráulica',
      location: 'Interno nos Tubos (Simétrico)',
      quantity: 1,
      unitWeightKg: activeWaterKg,
      totalWeightKg: activeWaterKg,
      isOptionalOrVariable: true,
      notes: isWaterFull ? 'Peso da água cheia operacional' : 'Sem água (transporte seco)',
      icon: '💧',
      coords: { x: 0, y: waterCgY, z: waterCgZ },
    });
  }

  // ==========================================
  // 1.8 FERRAGENS DE FIXAÇÃO, BASCULANTE & CORTIÇA
  // ==========================================
  // 4 presilhas em U c/ 8 parafusos M8 nas longarinas da Doblò (~1.4 kg) + filetes de cortiça (~0.4 kg)
  const baseClampsAndCorkKg = 1.8;
  // Quando há baú: 2 dobradiças inox 304 (0.8) + 2 fechos toggle clamp (0.5) + 2 pistões a gás (1.2) + sapatas EPDM/pinos (0.5 ou 0.9 se telescópico)
  const tiltingMechanismKg = cargoBox?.enabled ? (isTelescopic ? 3.4 : 3.0) : 0;
  const rackHardwareKg = +(baseClampsAndCorkKg + tiltingMechanismKg).toFixed(1);

  items.push({
    id: 'rack_hardware',
    name: cargoBox?.enabled
      ? 'Presilhas em U, Dobradiças Inox, Pistões a Gás & Cortiça'
      : 'Presilhas em U, Parafusos Inox & Filetes de Cortiça',
    specification: cargoBox?.enabled
      ? `4 presilhas em U (longarinas Doblò), 2 dobradiças inox 304, 2 fechos toggle clamp inox 304, 2 pistões a gás${isTelescopic ? ', pinos telescópicos' : ''}, sapatas EPDM e cortiça`
      : '4 presilhas em U c/ 8 parafusos M8 inox (fixação nas longarinas da Doblò) + filetes de cortiça emborrachada',
    category: 'roof',
    categoryLabel: 'Teto & Estrutura',
    location: 'Rack de Teto',
    quantity: 1,
    unitWeightKg: rackHardwareKg,
    totalWeightKg: rackHardwareKg,
    icon: '🔩',
    coords: { x: 0, y: rackFrameCgY, z: -0.10 },
  });

  return {
    items,
    cargoBoxTareKg,
    cargoBoxItemsWeightKg,
    cargoBoxPotentialItemsWeightKg,
    cargoBoxMaxLoadKg,
    isCargoBoxOverloaded,
    cargoBoxPayloadUsagePct,
    waterLiters,
    pipeWeightKg,
  };
}
