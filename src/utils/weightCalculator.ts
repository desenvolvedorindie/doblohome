import {
  InternalBoxItem,
  InternalGridConfig,
  SavedConfig,
  SolarPanelPreset,
  CargoBoxConfig,
  CargoBoxPreset,
  WaterTankConfig,
  AwningConfig,
  BatteryPreset,
  MpptPreset,
  B2bPreset,
  FridgePreset,
  PortaPottiPreset,
  StovePreset,
  StructureMaterial,
  SlideRailType,
  RackJointType,
  AwningSide,
} from '../types';

export type WeightCategory = 'roof' | 'furniture' | 'electrical' | 'appliances' | 'water';

export interface InstalledWeightItem {
  id: string;
  name: string;
  specification: string;
  category: WeightCategory;
  categoryLabel: string;
  location: string;
  quantity: number;
  unitWeightKg: number;
  totalWeightKg: number;
  isOptionalOrVariable?: boolean;
  notes?: string;
  icon?: string;
  coords?: { x: number; y: number; z: number }; // Coordenadas aproximadas no veículo (em metros)
}

export interface CenterOfGravityInfo {
  // Posição do CG da Carga Adicionada (m e mm)
  payloadCg: {
    xMm: number; // Lateral: - para esquerda (motorista), + para direita (passageiro)
    yMm: number; // Altura a partir do solo
    zMm: number; // Longitudinal: + para dianteira, - para traseira
    xM: number;
    yM: number;
    zM: number;
  };
  // Posição do CG Combinado (Veículo Base 1250kg + Carga Adicionada)
  combinedCg: {
    xMm: number;
    yMm: number;
    zMm: number;
    xM: number;
    yM: number;
    zM: number;
  };
  // Distribuição de carga nos eixos (Veículo total)
  frontAxlePct: number;
  rearAxlePct: number;
  frontAxleKg: number;
  rearAxleKg: number;
  // Distribuição lateral (Veículo total)
  leftSidePct: number;
  rightSidePct: number;
  leftSideKg: number;
  rightSideKg: number;
  // Fator de estabilidade estática e ângulo de tombamento (SSF - Static Stability Factor)
  staticStabilityFactor: number;
  rolloverAngleDeg: number;
  // Classificação geral de estabilidade
  stabilityRating: 'excellent' | 'good' | 'warning' | 'critical';
  stabilityScore: number; // 0 a 100
  stabilityMessage: string;
}

export interface WeightBalanceSummary {
  items: InstalledWeightItem[];
  totalDryKg: number;
  totalFullKg: number;
  activeTotalKg: number;

  // Detalhamento por categoria
  roofTotalKg: number;
  furnitureTotalKg: number;
  electricalTotalKg: number;
  appliancesTotalKg: number;
  waterTotalKg: number;

  // Limites da Fiat Doblò
  dobloPayloadLimitKg: number; // 620 kg de capacidade de carga útil
  remainingPayloadKg: number;
  payloadUsagePct: number;

  // Limites do Teto
  roofDynamicLimitKg: number; // 100 kg (em movimento)
  roofStaticLimitKg: number;  // 300 kg (acampamento parado)
  roofDynamicUsagePct: number;

  // Carga e Itens no Baú de Teto
  cargoBoxItemsWeightKg: number;
  cargoBoxMaxLoadKg: number;
  isCargoBoxOverloaded: boolean;
  cargoBoxPayloadUsagePct: number;

  // Centro de Gravidade / Distribuição
  roofSharePct: number;
  floorSharePct: number;
  cg: CenterOfGravityInfo;

  isRoofOverloaded: boolean;
  isVehicleOverloaded: boolean;
}

export interface WeightCalculatorParams {
  structureMaterial: StructureMaterial;
  metalonThickness40?: number;
  metalonThickness30?: number;
  slideRailType?: SlideRailType;
  rackJointType?: RackJointType;
  stackLevels: number;
  panelCount: number;
  activePanelPreset?: SolarPanelPreset | null;
  cargoBox: CargoBoxConfig;
  activeCargoBoxPreset?: CargoBoxPreset | null;
  waterTank: WaterTankConfig;
  awning: AwningConfig;
  internalGrid: InternalGridConfig;
  internalBoxes: InternalBoxItem[];
  activeBatteryPreset?: BatteryPreset | null;
  activeMpptPreset?: MpptPreset | null;
  activeB2bPreset?: B2bPreset | null;
  activeFridgePreset?: FridgePreset | null;
  activePortaPottiPreset?: PortaPottiPreset | null;
  activeStovePreset?: StovePreset | null;
  isWaterFull?: boolean;
  isPortaPottiFull?: boolean;
}

export function calculateWeightBalance(params: WeightCalculatorParams): WeightBalanceSummary {
  const {
    structureMaterial,
    metalonThickness40 = 2.0,
    metalonThickness30 = 1.5,
    slideRailType = 'window_profile',
    rackJointType = 'welded',
    stackLevels = 2,
    panelCount = 4,
    activePanelPreset,
    cargoBox,
    activeCargoBoxPreset,
    waterTank,
    awning,
    internalGrid,
    internalBoxes,
    activeBatteryPreset,
    activeMpptPreset,
    activeB2bPreset,
    activeFridgePreset,
    activePortaPottiPreset,
    activeStovePreset,
    isWaterFull = true,
    isPortaPottiFull = false,
  } = params;

  const items: InstalledWeightItem[] = [];

  // ==========================================
  // 1. TETO & ESTRUTURA METÁLICA (ROOF RACK)
  // ==========================================
  const isSteel = structureMaterial === 'steel';
  const isAluTube = structureMaterial === 'aluminum_tube';
  const isTelescopic = cargoBox?.isTelescopic !== false;

  const refArea40 = 4 * 0.0020 * (0.040 - 0.0020);
  const curArea40 = 4 * (metalonThickness40 / 1000) * (0.040 - metalonThickness40 / 1000);
  const k40 = (isSteel || isAluTube) ? (curArea40 / refArea40) : 1.0;

  const refArea30 = 4 * 0.0015 * (0.030 - 0.0015);
  const curArea30 = 4 * (metalonThickness30 / 1000) * (0.030 - metalonThickness30 / 1000);
  const k30 = (isSteel || isAluTube) ? (curArea30 / refArea30) : 1.0;

  // Base do Rack e Torres
  const nominalBase = cargoBox.enabled
    ? (isSteel ? (isTelescopic ? 28.5 : 25.5) : isAluTube ? (isTelescopic ? 9.5 : 8.2) : (isTelescopic ? 14.5 : 12.5))
    : (isSteel ? 26.0 : isAluTube ? 8.5 : 11.5);
  const baseWeight = +(nominalBase * k40).toFixed(1);

  items.push({
    id: 'rack_base_frame',
    name: 'Chassi do Rack & Torres de Fixação',
    specification: isSteel ? 'Metalon Aço 40x40mm' : isAluTube ? 'Tubo Alumínio 40x40mm' : 'Perfil Estrutural T-Slot 40x40',
    category: 'roof',
    categoryLabel: 'Teto & Estrutura',
    location: 'Teto da Doblò',
    quantity: 1,
    unitWeightKg: baseWeight,
    totalWeightKg: baseWeight,
    icon: '🏗️',
  });

  // Bandejas retráteis dos leitos solares
  const isHeavyDuty = slideRailType === 'heavy_duty';
  const isThreeBolts = slideRailType === 'three_bolts';
  const nominalTrays = stackLevels * (isSteel ? 5.2 : isAluTube ? 1.2 : 2.3);
  const traysWeight = +(nominalTrays * k30).toFixed(1);
  const guideHardwareWeight = isHeavyDuty
    ? Math.max(0, stackLevels - 1) * 7.5 // Par de Corrediças Telescópicas Heavy Duty industrial de aço (~7.5 kg)
    : isThreeBolts
      ? Math.max(0, stackLevels - 1) * 1.5 // 2 Tubos retangulares de alumínio 30×20mm c/ fenda longitudinal + 6 parafusos guia M8 inox c/ teflon (~1.5 kg)
      : Math.max(0, stackLevels - 1) * 0.8; // Trilhos de alumínio de janela + roldanas de nylon c/ rolamento inox
  const slidingSystemWeight = +(traysWeight + guideHardwareWeight).toFixed(1);

  items.push({
    id: 'sliding_trays_slides',
    name: isHeavyDuty
      ? 'Bandejas Solares & Corrediças Telescópicas Heavy Duty'
      : isThreeBolts
        ? 'Bandejas Solares & Sistema Deslizante 3 Parafusos Guia'
        : 'Bandejas Solares & Trilhos de Janela de Correr',
    specification: isHeavyDuty
      ? `${stackLevels} Níveis retráteis c/ corrediças telescópicas industriais Heavy Duty em aço laminado zincado (esferas inox, cap. 150kg)`
      : isThreeBolts
        ? `${stackLevels} Níveis retráteis c/ tubo retangular alumínio 30×20mm cavado/fenda contínua e 3 parafusos M8 inox (2 anti-tombamento + 1 de trava)`
        : `${stackLevels} Níveis retráteis c/ trilhos de alumínio para janela de correr e roldanas de nylon blindadas (sem corrediças metálicas)`,
    category: 'roof',
    categoryLabel: 'Teto & Estrutura',
    location: 'Rack de Teto',
    quantity: 1,
    unitWeightKg: slidingSystemWeight,
    totalWeightKg: slidingSystemWeight,
    icon: isHeavyDuty ? '🗄️' : isThreeBolts ? '🔩' : '🪟',
  });

  // Junções por Cantoneiras de Alumínio e Parafusos Inox
  if (rackJointType === 'aluminum_corner_bracket') {
    const brackets40Count = 4 + 4 * 2 + (cargoBox.enabled ? 4 + 4 : 0);
    const isSelfFramed = Boolean(isThreeBolts && activePanelPreset?.hasAluminumFrame);
    const brackets30Count = isSelfFramed ? 0 : stackLevels * 4 + 4;
    const totalBrackets = brackets40Count + brackets30Count;
    const totalScrews = totalBrackets * 4;
    const bracketsWeight = +(brackets40Count * 0.045 + brackets30Count * 0.025 + totalScrews * 0.005).toFixed(1);

    items.push({
      id: 'rack_corner_brackets',
      name: 'Cantoneiras de Alumínio & Parafusos Inox (Junção do Rack)',
      specification: `${brackets40Count} cantoneiras 40×40mm, ${brackets30Count} cantoneiras 30×30mm e ${totalScrews} parafusos autobrocantes inox`,
      category: 'roof',
      categoryLabel: 'Teto & Estrutura',
      location: 'Rack de Teto',
      quantity: totalBrackets,
      unitWeightKg: +(bracketsWeight / Math.max(1, totalBrackets)).toFixed(3),
      totalWeightKg: bracketsWeight,
      icon: '📐',
    });
  }

  // Placas Solares
  const panelUnitKg = activePanelPreset?.weightKg ?? 1.8;
  const panelsTotalKg = +(panelCount * panelUnitKg).toFixed(1);
  const panelNameLabel = activePanelPreset?.hasAluminumFrame
    ? 'Painéis Fotovoltaicos com Moldura de Alumínio'
    : 'Painéis Fotovoltaicos Flexíveis';
  items.push({
    id: 'solar_panels',
    name: panelNameLabel,
    specification: activePanelPreset ? `${activePanelPreset.name} (${activePanelPreset.powerWatts}W)` : 'Placas Flexíveis 100W',
    category: 'roof',
    categoryLabel: 'Teto & Estrutura',
    location: 'Rack de Teto',
    quantity: panelCount,
    unitWeightKg: panelUnitKg,
    totalWeightKg: panelsTotalKg,
    icon: '☀️',
  });

  // Baú de Teto Motobul
  let cargoBoxItemsWeightKg = 0;
  if (cargoBox.enabled) {
    const cargoWeight = activeCargoBoxPreset?.weightKg ?? (cargoBox.length >= 1800 ? 21.0 : cargoBox.length <= 1500 ? 15.5 : 18.0);
    items.push({
      id: 'cargo_box',
      name: 'Baú de Teto Motobul Off-Road',
      specification: activeCargoBoxPreset ? `${activeCargoBoxPreset.name} (ABS UV)` : 'Baú Automotivo 550L',
      category: 'roof',
      categoryLabel: 'Teto & Estrutura',
      location: 'Rack de Teto',
      quantity: 1,
      unitWeightKg: cargoWeight,
      totalWeightKg: cargoWeight,
      icon: '🧰',
    });

    // Carga / Itens Cadastrados no Baú de Teto
    if (cargoBox.items && cargoBox.items.length > 0) {
      cargoBox.items.forEach((cItem) => {
        const itemQty = cItem.quantity && cItem.quantity > 0 ? cItem.quantity : 1;
        const itemTotalKg = +(cItem.weightKg * itemQty).toFixed(2);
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
        });
      });
    }
  }
  const cargoBoxMaxLoadKg = activeCargoBoxPreset?.maxLoadKg ?? 50;
  const isCargoBoxOverloaded = cargoBoxItemsWeightKg > cargoBoxMaxLoadKg;
  const cargoBoxPayloadUsagePct = cargoBoxMaxLoadKg > 0 ? Math.round((cargoBoxItemsWeightKg / cargoBoxMaxLoadKg) * 100) : 0;

  // Toldo Retrátil
  if (awning.enabled) {
    const awningKg = awning.type === 'batwing_270' ? 20.0 : 10.5;
    items.push({
      id: 'awning',
      name: awning.type === 'batwing_270' ? 'Toldo Asa de Morcego 270°' : 'Toldo Traseiro Reto',
      specification: `Lona Ripstop impermeável + braços articulados (${awning.lengthMm}mm)`,
      category: 'roof',
      categoryLabel: 'Teto & Estrutura',
      location: 'Lateral do Rack',
      quantity: 1,
      unitWeightKg: awningKg,
      totalWeightKg: awningKg,
      icon: '⛺',
    });
  }

  // Caixa d'água tubular (Tubulação PVC)
  let waterLiters = 0;
  let pipeWeight = 0;
  if (waterTank.enabled) {
    const diamMm = waterTank.diameterMm || 100;
    const lenMm = waterTank.lengthMm || 1600;
    const pipeRadiusMm = Math.round(diamMm / 2);
    const pipeRadiusDm = pipeRadiusMm / 100;
    const pipeRadiusM = pipeRadiusMm / 1000;
    const frameInnerX = 0.70 - 0.04;
    const pipeOffsetX = frameInnerX - pipeRadiusM;
    const bendR = Math.max(0.06, pipeRadiusM * 1.35);
    const frontPipeSpanM = Math.max(0.20, (pipeOffsetX - bendR) * 2);
    const frontCircuitAddonM = frontPipeSpanM + Math.PI * bendR;
    const singlePipeLiters = Math.PI * pipeRadiusDm * pipeRadiusDm * (lenMm / 100);
    const frontCircuitLiters = Math.PI * pipeRadiusDm * pipeRadiusDm * (frontCircuitAddonM * 10);
    waterLiters = +(singlePipeLiters * 2 + frontCircuitLiters).toFixed(1);
    pipeWeight = +(Math.round((diamMm / 100) * 8.5 * 10) / 10).toFixed(1);

    items.push({
      id: 'water_tank_tubes',
      name: 'Reservatório Tubular PVC (Estrutura Seca)',
      specification: `2× Canos PVC Ø${diamMm}mm × ${lenMm}mm + Curva Frontal`,
      category: 'water',
      categoryLabel: 'Água & Hidráulica',
      location: 'Laterais do Rack',
      quantity: 1,
      unitWeightKg: pipeWeight,
      totalWeightKg: pipeWeight,
      icon: '🚰',
    });

    const activeWaterKg = isWaterFull ? waterLiters : 0;
    items.push({
      id: 'water_liquid',
      name: 'Água Potável no Reservatório',
      specification: `${waterLiters} Litros (${isWaterFull ? 'Tanque Cheio' : 'Tanque Vazio'})`,
      category: 'water',
      categoryLabel: 'Água & Hidráulica',
      location: 'Interno nos Tubos',
      quantity: 1,
      unitWeightKg: activeWaterKg,
      totalWeightKg: activeWaterKg,
      isOptionalOrVariable: true,
      notes: isWaterFull ? 'Peso da água cheia operacional' : 'Sem água (transporte seco)',
      icon: '💧',
    });
  }

  // Ferragens e fixadores do rack
  const rackHardwareKg = cargoBox.enabled ? 5.0 : 3.2;
  items.push({
    id: 'rack_hardware',
    name: 'Parafusos Inox, Suportes & Pistões a Gás',
    specification: 'Fixadores bicromatizados/inox + amortecedores a gás',
    category: 'roof',
    categoryLabel: 'Teto & Estrutura',
    location: 'Rack de Teto',
    quantity: 1,
    unitWeightKg: rackHardwareKg,
    totalWeightKg: rackHardwareKg,
    icon: '🔩',
  });

  // ==========================================
  // 2. MARCENARIA & MÓDULOS INTERNOS
  // ==========================================
  const colWidthM = (internalGrid.widthMm / (internalGrid.colsX || 3)) / 1000;
  const rowLengthM = (internalGrid.lengthMm / (internalGrid.rowsZ || 4)) / 1000;

  internalBoxes.forEach((box) => {
    const widthM = (box.colSpan || 1) * colWidthM;
    const lengthM = (box.rowSpan || 1) * rowLengthM;
    const heightM = (box.heightMm || 400) / 1000;

    // Área de superfície aproximada da caixa em m²:
    // Fundo (L×W) + Frente/Trás (2×W×H) + Laterais (2×L×H) + Tampa superior (L×W)
    const areaM2 = (lengthM * widthM) * 2 + (2 * widthM * heightM) + (2 * lengthM * heightM);
    // Compensado 15mm ~9.75 kg/m², MDF 15mm ~11.25 kg/m²
    const unitDensity = box.material === 'white_mdf' ? 11.25 : box.material === 'dark_wood' ? 10.5 : 9.75;
    const woodKg = +(areaM2 * unitDensity).toFixed(1);
    const hardwareKg = box.type === 'drawer' ? 3.5 : box.type === 'vertical_lift' ? 4.5 : 1.5; // Corrediças, barras pantográficas de elevação ou dobradiças
    const boxTotalKg = +(woodKg + hardwareKg).toFixed(1);

    const typeDesc =
      box.type === 'drawer'
        ? 'Gavetão Telescópico'
        : box.type === 'vertical_lift'
        ? 'Módulo Elevatório Vertical (Extensível)'
        : box.type === 'slat_bed'
      ? 'Base de Cama / Estrado Ripado'
      : box.type === 'chest'
        ? 'Baú com Tampa Articulada'
        : box.type === 'slide_tray'
          ? 'Bandeja Deslizante'
          : 'Módulo Aberto';

    const boxCenterX = -((internalGrid.widthMm || 1200) / 2000) + ((box.colStart ?? 0) + (box.colSpan || 1) / 2) * colWidthM;
    const boxCenterZ = 0.20 - ((box.rowStart ?? 0) + (box.rowSpan || 1) / 2) * rowLengthM;
    const boxCenterY = 0.55 + ((box.heightMm || 400) / 2000);

    items.push({
      id: `box_${box.id}`,
      name: `Módulo: ${box.name}`,
      specification: `${typeDesc} (${Math.round(widthM * 1000)}×${Math.round(lengthM * 1000)}×${box.heightMm}mm) em ${box.material === 'white_mdf' ? 'MDF Branco' : box.material === 'dark_wood' ? 'Madeira Escura' : 'Compensado Naval 15mm'}`,
      category: 'furniture',
      categoryLabel: 'Marcenaria & Móveis',
      location: 'Interior da Doblò',
      quantity: 1,
      unitWeightKg: boxTotalKg,
      totalWeightKg: boxTotalKg,
      icon: box.type === 'drawer' ? '🗄️' : box.type === 'vertical_lift' ? '🏗️' : '📦',
      coords: {
        x: +boxCenterX.toFixed(2),
        y: +boxCenterY.toFixed(2),
        z: +boxCenterZ.toFixed(2),
      },
    });

    // Carga / Itens Guardados dentro do Baú Interno
    if (box.chestItems && box.chestItems.length > 0) {
      box.chestItems.forEach((cItem) => {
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
            x: +boxCenterX.toFixed(2),
            y: +boxCenterY.toFixed(2),
            z: +boxCenterZ.toFixed(2),
          },
        });
      });
    }
  });

  // Forro de teto ripado (Ceiling)
  if (internalGrid.ceiling?.enabled) {
    const ceilingKg = internalGrid.ceiling.type === 'slatted' ? 13.5 : 8.5;
    items.push({
      id: 'ceiling_lining',
      name: 'Forro de Teto Termoacústico c/ LEDs',
      specification: `Ripado em madeira nobre ${internalGrid.ceiling.slattedWood || 'Freijó'} + Feltro acústico`,
      category: 'furniture',
      categoryLabel: 'Marcenaria & Móveis',
      location: 'Teto Interno (Forro)',
      quantity: 1,
      unitWeightKg: ceilingKg,
      totalWeightKg: ceilingKg,
      icon: '✨',
    });
  }

  // Colchão & Estofados D33
  items.push({
    id: 'mattress_upholstery',
    name: 'Colchão Tri-Partite D33 Naval',
    specification: 'Espuma ortopédica alta densidade D33 + Tecido impermeável náutico',
    category: 'furniture',
    categoryLabel: 'Marcenaria & Móveis',
    location: 'Sobre os Baús/Cama',
    quantity: 1,
    unitWeightKg: 8.5,
    totalWeightKg: 8.5,
    icon: '🛏️',
  });

  // ==========================================
  // 3. SISTEMA ELÉTRICO & ENERGIA
  // ==========================================
  // Bateria LiFePO4
  const batteryKg = activeBatteryPreset?.weightKg ?? 26.5;
  items.push({
    id: 'battery_lifepo4',
    name: 'Banco de Bateria LiFePO4',
    specification: activeBatteryPreset ? `${activeBatteryPreset.name} (${activeBatteryPreset.capacityAh}Ah / 12.8V)` : 'LiFePO4 200Ah Smart BMS',
    category: 'electrical',
    categoryLabel: 'Sistema Elétrico',
    location: 'Baú Elétrico (Assoalho)',
    quantity: 1,
    unitWeightKg: batteryKg,
    totalWeightKg: batteryKg,
    icon: '🔋',
  });

  // Controlador MPPT
  const mpptKg = activeMpptPreset?.weightKg ?? 2.8;
  items.push({
    id: 'mppt_controller',
    name: 'Controlador Solar MPPT',
    specification: activeMpptPreset ? `${activeMpptPreset.name}` : 'MPPT 40A c/ Display LCD',
    category: 'electrical',
    categoryLabel: 'Sistema Elétrico',
    location: 'Painel Elétrico',
    quantity: 1,
    unitWeightKg: mpptKg,
    totalWeightKg: mpptKg,
    icon: '⚡',
  });

  // Carregador B2B (Alternador)
  const b2bKg = activeB2bPreset?.weightKg ?? 1.8;
  items.push({
    id: 'b2b_charger',
    name: 'Carregador DC-DC Alternador (B2B)',
    specification: activeB2bPreset ? `${activeB2bPreset.name}` : 'B2B 30A Smart Charger',
    category: 'electrical',
    categoryLabel: 'Sistema Elétrico',
    location: 'Painel Elétrico',
    quantity: 1,
    unitWeightKg: b2bKg,
    totalWeightKg: b2bKg,
    icon: '🔄',
  });

  // Fonte Usina Smart Connect
  items.push({
    id: 'usina_charger',
    name: 'Fonte Carregador Usina Smart Connect',
    specification: 'Usina 150A Bivolt c/ Voltímetro/Amperímetro integrado',
    category: 'electrical',
    categoryLabel: 'Sistema Elétrico',
    location: 'Painel Elétrico',
    quantity: 1,
    unitWeightKg: 3.5,
    totalWeightKg: 3.5,
    icon: '🔌',
  });

  // Chicotes Elétricos, Disjuntores & Barramentos
  items.push({
    id: 'electrical_cables_busbars',
    name: 'Cabeamento de Cobre 35mm² & Barramentos',
    specification: 'Chicotes automotivos anti-chama, porta-fusíveis MEGA/MIDI e disjuntores',
    category: 'electrical',
    categoryLabel: 'Sistema Elétrico',
    location: 'Passagens e Dutos',
    quantity: 1,
    unitWeightKg: 4.2,
    totalWeightKg: 4.2,
    icon: '🧵',
  });

  // ==========================================
  // 4. ELETRODOMÉSTICOS & EQUIPAMENTOS
  // ==========================================
  // Geladeira 12V
  const fridgeKg = activeFridgePreset?.weightKg ?? 13.5;
  items.push({
    id: 'fridge_12v',
    name: 'Geladeira Automotiva 12V / 24V',
    specification: activeFridgePreset ? `${activeFridgePreset.name} (Compressor Hermético)` : 'Geladeira 31 Litros',
    category: 'appliances',
    categoryLabel: 'Eletrodomésticos',
    location: 'Gavetão / Baú Deslizante',
    quantity: 1,
    unitWeightKg: fridgeKg,
    totalWeightKg: fridgeKg,
    icon: '❄️',
  });

  // Vaso Sanitário Químico (Porta Potti)
  const pottiDryKg = activePortaPottiPreset?.weightEmptyKg ?? 5.4;
  const pottiFullKg = activePortaPottiPreset?.weightFullKg ?? 15.4;
  const activePottiKg = isPortaPottiFull ? pottiFullKg : pottiDryKg;
  items.push({
    id: 'porta_potti',
    name: 'Vaso Sanitário Químico (Porta Potti)',
    specification: activePortaPottiPreset
      ? `${activePortaPottiPreset.name} (${isPortaPottiFull ? 'Cheio operacional' : 'Vazio seco'})`
      : 'Porta Potti 20L',
    category: 'appliances',
    categoryLabel: 'Eletrodomésticos',
    location: 'Módulo Retrátil Embutido',
    quantity: 1,
    unitWeightKg: activePottiKg,
    totalWeightKg: activePottiKg,
    isOptionalOrVariable: true,
    icon: '🚽',
  });

  // Fogão Cooktop
  const stoveKg = activeStovePreset?.weightKg ?? 2.2;
  items.push({
    id: 'gas_stove',
    name: 'Fogareiro / Fogão Cooktop a Gás',
    specification: activeStovePreset ? `${activeStovePreset.name} + Cartuchos/Botijão` : 'Fogão 2 bocas portátil',
    category: 'appliances',
    categoryLabel: 'Eletrodomésticos',
    location: 'Gaveta Cozinha Traseira',
    quantity: 1,
    unitWeightKg: +(stoveKg + 1.5).toFixed(1),
    totalWeightKg: +(stoveKg + 1.5).toFixed(1),
    icon: '🍳',
  });

  // Bomba d'água 12V e conexões
  items.push({
    id: 'water_pump_fixtures',
    name: 'Bomba d\'Água 12V Pressurizada & Conexões',
    specification: 'Seaflo 3.0 GPM 45 PSI + Vaso de Expansão + Mangueiras PEX',
    category: 'appliances',
    categoryLabel: 'Eletrodomésticos',
    location: 'Assoalho Lateral',
    quantity: 1,
    unitWeightKg: 2.8,
    totalWeightKg: 2.8,
    icon: '⚙️',
  });

  // ==========================================
  // TOTAIS E BALANÇO DE CARGA
  // ==========================================
  let totalDryKg = 0;
  let totalFullKg = 0;
  let activeTotalKg = 0;

  let roofTotalKg = 0;
  let furnitureTotalKg = 0;
  let electricalTotalKg = 0;
  let appliancesTotalKg = 0;
  let waterTotalKg = 0;

  items.forEach((item) => {
    activeTotalKg += item.totalWeightKg;

    // Categorias
    if (item.category === 'roof') roofTotalKg += item.totalWeightKg;
    if (item.category === 'furniture') furnitureTotalKg += item.totalWeightKg;
    if (item.category === 'electrical') electricalTotalKg += item.totalWeightKg;
    if (item.category === 'appliances') appliancesTotalKg += item.totalWeightKg;
    if (item.category === 'water') waterTotalKg += item.totalWeightKg;

    // Cálculo Seco vs Cheio
    if (item.id === 'water_liquid') {
      totalFullKg += item.totalWeightKg;
    } else if (item.id === 'porta_potti') {
      totalDryKg += pottiDryKg;
      totalFullKg += pottiFullKg;
    } else {
      totalDryKg += item.totalWeightKg;
      totalFullKg += item.totalWeightKg;
    }
  });

  // Arredonda valores
  roofTotalKg = +roofTotalKg.toFixed(1);
  furnitureTotalKg = +furnitureTotalKg.toFixed(1);
  electricalTotalKg = +electricalTotalKg.toFixed(1);
  appliancesTotalKg = +appliancesTotalKg.toFixed(1);
  waterTotalKg = +waterTotalKg.toFixed(1);
  totalDryKg = +totalDryKg.toFixed(1);
  totalFullKg = +totalFullKg.toFixed(1);
  activeTotalKg = +activeTotalKg.toFixed(1);

  // Capacidades da Fiat Doblò
  const dobloPayloadLimitKg = 620; // 620 kg capacidade de carga útil
  const remainingPayloadKg = +(dobloPayloadLimitKg - activeTotalKg).toFixed(1);
  const payloadUsagePct = Math.round((activeTotalKg / dobloPayloadLimitKg) * 100);

  // Teto (Atenção: a água no teto conta como peso no teto!)
  const roofDynamicLimitKg = 100; // Limite dinâmico em movimento recomendado pela Fiat
  const roofStaticLimitKg = 300;  // Limite estático em acampamento

  const totalRoofWithWater = +(roofTotalKg + (waterTank.enabled ? (isWaterFull ? waterLiters : 0) + pipeWeight : 0)).toFixed(1);
  const roofDynamicUsagePct = Math.round((totalRoofWithWater / roofDynamicLimitKg) * 100);

  const roofSharePct = Math.round((totalRoofWithWater / activeTotalKg) * 100);
  const floorSharePct = 100 - roofSharePct;

  const isRoofOverloaded = totalRoofWithWater > roofDynamicLimitKg;
  const isVehicleOverloaded = activeTotalKg > dobloPayloadLimitKg;

  // ==========================================
  // CÁLCULO DO CENTRO DE GRAVIDADE (CG) E EIXOS
  // ==========================================
  // Tara Fiat Doblò Cargo / Passageiro (veículo vazio)
  const vehicleBaseMassKg = 1250;
  // CG de fábrica: centrado no eixo X (0 mm), altura Y de 0.62 m do solo,
  // e Z ligeiramente adiantado (+0.12 m do centro do entre-eixos) devido ao grupo motopropulsor dianteiro.
  const vehicleBaseCg = { x: 0.0, y: 0.62, z: 0.12 };

  let sumMassX = 0;
  let sumMassY = 0;
  let sumMassZ = 0;
  let validPayloadMass = 0;

  items.forEach((item) => {
    const coords = item.coords || getItemDefaultCoords(item, awning?.side);
    item.coords = coords;
    const m = item.totalWeightKg;
    sumMassX += m * coords.x;
    sumMassY += m * coords.y;
    sumMassZ += m * coords.z;
    validPayloadMass += m;
  });

  const payloadX = validPayloadMass > 0 ? +(sumMassX / validPayloadMass).toFixed(3) : 0;
  const payloadY = validPayloadMass > 0 ? +(sumMassY / validPayloadMass).toFixed(3) : 1.0;
  const payloadZ = validPayloadMass > 0 ? +(sumMassZ / validPayloadMass).toFixed(3) : -0.4;

  const totalVehicleMassKg = vehicleBaseMassKg + validPayloadMass;
  const combinedX = +((vehicleBaseMassKg * vehicleBaseCg.x + sumMassX) / totalVehicleMassKg).toFixed(3);
  const combinedY = +((vehicleBaseMassKg * vehicleBaseCg.y + sumMassY) / totalVehicleMassKg).toFixed(3);
  const combinedZ = +((vehicleBaseMassKg * vehicleBaseCg.z + sumMassZ) / totalVehicleMassKg).toFixed(3);

  // Parâmetros Veiculares da Doblò
  const wheelbaseM = 2.566; // Entre-eixos Fiat Doblò (2566 mm)
  const frontAxleZ = +(wheelbaseM / 2).toFixed(3); // +1.283 m
  const rearAxleZ = -(wheelbaseM / 2).toFixed(3);  // -1.283 m
  const trackWidthM = 1.514; // Bitola média Fiat Doblò (1514 mm)

  // Distribuição de carga nos eixos (Longitudinal - Eixo Z)
  const rearAxleWeightKg = Math.max(0, +(totalVehicleMassKg * ((frontAxleZ - combinedZ) / wheelbaseM)).toFixed(1));
  const frontAxleWeightKg = Math.max(0, +(totalVehicleMassKg - rearAxleWeightKg).toFixed(1));
  const frontAxlePct = Math.round((frontAxleWeightKg / totalVehicleMassKg) * 100);
  const rearAxlePct = 100 - frontAxlePct;

  // Distribuição lateral (Eixo X)
  const rightSideWeightKg = Math.max(0, +(totalVehicleMassKg * (0.5 + (combinedX / trackWidthM))).toFixed(1));
  const leftSideWeightKg = Math.max(0, +(totalVehicleMassKg - rightSideWeightKg).toFixed(1));
  const leftSidePct = Math.round((leftSideWeightKg / totalVehicleMassKg) * 100);
  const rightSidePct = 100 - leftSidePct;

  // Fator de Estabilidade Estática (SSF) e Ângulo de Tombamento Estático (Rollover Angle)
  const ssf = +(trackWidthM / (2 * combinedY)).toFixed(2);
  const rolloverAngleRad = Math.atan(ssf);
  const rolloverAngleDeg = Math.round((rolloverAngleRad * 180) / Math.PI);

  // Classificação de estabilidade
  let stabilityRating: 'excellent' | 'good' | 'warning' | 'critical' = 'excellent';
  let stabilityScore = 95;
  let stabilityMessage = 'Excelente distribuição de peso: centro de gravidade rebaixado com estabilidade dinâmica exemplar.';

  if (combinedY > 0.85 || roofSharePct > 45 || isRoofOverloaded || isVehicleOverloaded) {
    stabilityRating = 'critical';
    stabilityScore = 40;
    stabilityMessage = 'Alerta de sobrecarga e centro de gravidade excessivamente alto: risco de instabilidade em ventos laterais e curvas.';
  } else if (combinedY > 0.78 || roofSharePct > 35) {
    stabilityRating = 'warning';
    stabilityScore = 65;
    stabilityMessage = 'Atenção ao peso elevado no teto: reduza a velocidade em curvas fechadas e dias de ventania forte.';
  } else if (combinedY > 0.72 || roofSharePct > 25) {
    stabilityRating = 'good';
    stabilityScore = 82;
    stabilityMessage = 'Boa estabilidade: distribuição bem equilibrada entre assoalho técnico e teto solar.';
  }

  const cg: CenterOfGravityInfo = {
    payloadCg: {
      xMm: Math.round(payloadX * 1000),
      yMm: Math.round(payloadY * 1000),
      zMm: Math.round(payloadZ * 1000),
      xM: payloadX,
      yM: payloadY,
      zM: payloadZ,
    },
    combinedCg: {
      xMm: Math.round(combinedX * 1000),
      yMm: Math.round(combinedY * 1000),
      zMm: Math.round(combinedZ * 1000),
      xM: combinedX,
      yM: combinedY,
      zM: combinedZ,
    },
    frontAxlePct,
    rearAxlePct,
    frontAxleKg: frontAxleWeightKg,
    rearAxleKg: rearAxleWeightKg,
    leftSidePct,
    rightSidePct,
    leftSideKg: leftSideWeightKg,
    rightSideKg: rightSideWeightKg,
    staticStabilityFactor: ssf,
    rolloverAngleDeg,
    stabilityRating,
    stabilityScore,
    stabilityMessage,
  };

  return {
    items,
    totalDryKg,
    totalFullKg,
    activeTotalKg,
    roofTotalKg: totalRoofWithWater,
    furnitureTotalKg,
    electricalTotalKg,
    appliancesTotalKg,
    waterTotalKg,
    dobloPayloadLimitKg,
    remainingPayloadKg,
    payloadUsagePct,
    roofDynamicLimitKg,
    roofStaticLimitKg,
    roofDynamicUsagePct,
    cargoBoxItemsWeightKg,
    cargoBoxMaxLoadKg,
    isCargoBoxOverloaded,
    cargoBoxPayloadUsagePct,
    roofSharePct,
    floorSharePct,
    cg,
    isRoofOverloaded,
    isVehicleOverloaded,
  };
}

function getItemDefaultCoords(item: InstalledWeightItem, awningSide?: AwningSide): { x: number; y: number; z: number } {
  if (item.coords) return item.coords;
  const id = item.id;
  if (id.startsWith('rack_base')) return { x: 0, y: 1.95, z: -0.10 };
  if (id.startsWith('solar_')) return { x: 0, y: 2.05, z: -0.05 };
  if (id.startsWith('cargo_box')) return { x: 0, y: 2.25, z: -0.40 };
  if (id.startsWith('water_')) return { x: awningSide === 'driver' ? 0.60 : -0.60, y: 1.98, z: -0.15 };
  if (id.startsWith('awning')) {
    if (awningSide === 'rear') return { x: 0, y: 1.96, z: -1.35 };
    return { x: awningSide === 'driver' ? -0.78 : 0.78, y: 1.96, z: -0.20 };
  }
  if (id.startsWith('rack_hardware')) return { x: 0, y: 1.92, z: -0.10 };
  if (id.startsWith('ceiling_')) return { x: 0, y: 1.75, z: -0.50 };
  if (id.startsWith('lithium_battery')) return { x: -0.38, y: 0.65, z: -0.50 };
  if (id.startsWith('mppt_')) return { x: -0.45, y: 0.80, z: -0.45 };
  if (id.startsWith('b2b_')) return { x: -0.45, y: 0.80, z: -0.40 };
  if (id.startsWith('inverter')) return { x: -0.45, y: 0.85, z: -0.35 };
  if (id.startsWith('electrical_wiring')) return { x: -0.20, y: 0.70, z: -0.40 };
  if (id.startsWith('fridge_')) return { x: 0.32, y: 0.75, z: -0.80 };
  if (id.startsWith('porta_potti')) return { x: -0.15, y: 0.68, z: -0.60 };
  if (id.startsWith('gas_stove')) return { x: 0.35, y: 0.85, z: -1.45 };
  if (id.startsWith('water_pump')) return { x: 0.45, y: 0.62, z: -0.70 };
  if (item.category === 'roof') return { x: 0, y: 2.00, z: -0.10 };
  return { x: 0, y: 0.70, z: -0.60 };
}
