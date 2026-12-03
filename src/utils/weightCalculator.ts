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
  SinkPreset,
  B2BChargerConfig,
  UsinaChargerConfig,
  HumanFigureItem,
  CabinCargoItem,
  StructureMaterial,
  SlideRailType,
  RackJointType,
  AwningSide,
  LevelConfig,
} from '../types';
import { calculateFurnitureWeightItems } from './furnitureWeightCalculator';
import { calculateRackWeightItems } from './rackWeightCalculator';
import { calculateInstalledItemsAndOccupants } from './installedItemsWeightCalculator';

export type WeightCategory = 'roof' | 'furniture' | 'electrical' | 'appliances' | 'water' | 'occupants' | 'cabin_cargo';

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
  staticStabilityFactor: number;        // SSF nominal NHTSA: T / (2 * H)
  effectiveLateralSsf: number;          // SSF efetivo considerando desvio lateral: (T/2 - |X|) / H
  rolloverAngleDeg: number;             // arctan(SSF nominal)
  effectiveRolloverAngleDeg: number;    // arctan(SSF efetivo lateral)
  // Classificação geral de estabilidade
  stabilityRating: 'excellent' | 'good' | 'warning' | 'critical';
  stabilityScore: number; // 0 a 100
  stabilityMessage: string;
  stabilityReasons: string[];
  // Impacto de cada categoria na altura do CG combinado
  categoryImpact: Array<{
    category: WeightCategory;
    label: string;
    totalKg: number;
    avgYMm: number;
    avgXMm: number;
    avgZMm: number;
    cgDeltaYMm: number; // + eleva o CG (piora SSF) | - rebaixa o CG (melhora SSF)
  }>;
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
  occupantsTotalKg: number;
  cabinCargoTotalKg: number;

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
  level1?: LevelConfig;
  level2?: LevelConfig;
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
  activeSinkPreset?: SinkPreset | null;
  batteryPresets?: BatteryPreset[];
  mpptPresets?: MpptPreset[];
  b2bPresets?: B2bPreset[];
  fridgePresets?: FridgePreset[];
  portaPottiPresets?: PortaPottiPreset[];
  stovePresets?: StovePreset[];
  sinkPresets?: SinkPreset[];
  b2bCharger?: B2BChargerConfig | null;
  usinaCharger?: UsinaChargerConfig | null;
  humanFigures?: HumanFigureItem[];
  includeOccupants?: boolean;
  cabinCargoItems?: CabinCargoItem[];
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
    level1,
    level2,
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
    activeSinkPreset,
    batteryPresets,
    mpptPresets,
    b2bPresets,
    fridgePresets,
    portaPottiPresets,
    stovePresets,
    sinkPresets,
    b2bCharger,
    usinaCharger,
    humanFigures,
    includeOccupants = true,
    cabinCargoItems,
    isWaterFull = true,
    isPortaPottiFull = false,
  } = params;

  const items: InstalledWeightItem[] = [];

  // ==========================================
  // 1. TETO & ESTRUTURA METÁLICA (ROOF RACK COMPLETO)
  // ==========================================
  const rackResult = calculateRackWeightItems({
    structureMaterial,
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
    isWaterFull,
  });

  items.push(...rackResult.items);
  const {
    cargoBoxItemsWeightKg,
    cargoBoxMaxLoadKg,
    isCargoBoxOverloaded,
    cargoBoxPayloadUsagePct,
    waterLiters,
    pipeWeightKg: pipeWeight,
  } = rackResult;

  // ==========================================
  // 2. MARCENARIA & MÓDULOS INTERNOS (COMPLETO)
  // ==========================================
  items.push(...calculateFurnitureWeightItems(internalGrid, internalBoxes));

  // ==========================================
  // 3, 4 & 5. ELÉTRICA, ELETRODOMÉSTICOS INSTALADOS & OCUPANTES (BONECOS)
  // ==========================================
  const installedResult = calculateInstalledItemsAndOccupants({
    internalGrid,
    internalBoxes,
    waterTank,
    activeBatteryPreset,
    activeMpptPreset,
    activeB2bPreset,
    activeFridgePreset,
    activePortaPottiPreset,
    activeStovePreset,
    activeSinkPreset,
    batteryPresets,
    mpptPresets,
    b2bPresets,
    fridgePresets,
    portaPottiPresets,
    stovePresets,
    sinkPresets,
    b2bCharger,
    usinaCharger,
    isPortaPottiFull,
    humanFigures,
    includeOccupants,
    cabinCargoItems,
  });

  items.push(...installedResult.items);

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
  let occupantsTotalKg = 0;
  let cabinCargoTotalKg = 0;

  items.forEach((item) => {
    activeTotalKg += item.totalWeightKg;

    // Categorias
    if (item.category === 'roof') roofTotalKg += item.totalWeightKg;
    if (item.category === 'furniture') furnitureTotalKg += item.totalWeightKg;
    if (item.category === 'electrical') electricalTotalKg += item.totalWeightKg;
    if (item.category === 'appliances') appliancesTotalKg += item.totalWeightKg;
    if (item.category === 'water') waterTotalKg += item.totalWeightKg;
    if (item.category === 'occupants') occupantsTotalKg += item.totalWeightKg;
    if (item.category === 'cabin_cargo') cabinCargoTotalKg += item.totalWeightKg;

    // Cálculo Seco vs Cheio
    if (item.id === 'water_liquid') {
      totalFullKg += waterLiters;
    } else if (item.id.startsWith('porta_potti')) {
      // Somado abaixo a partir dos totais consolidados seco/cheio de todos os Porta Pottis instalados
    } else {
      totalDryKg += item.totalWeightKg;
      totalFullKg += item.totalWeightKg;
    }
  });

  totalDryKg += installedResult.pottiDryTotalKg;
  totalFullKg += installedResult.pottiFullTotalKg;

  // Arredonda valores
  roofTotalKg = +roofTotalKg.toFixed(1);
  furnitureTotalKg = +furnitureTotalKg.toFixed(1);
  electricalTotalKg = +electricalTotalKg.toFixed(1);
  appliancesTotalKg = +appliancesTotalKg.toFixed(1);
  waterTotalKg = +waterTotalKg.toFixed(1);
  occupantsTotalKg = +occupantsTotalKg.toFixed(1);
  cabinCargoTotalKg = +cabinCargoTotalKg.toFixed(1);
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

  const roofSharePct = activeTotalKg > 0 ? Math.round((totalRoofWithWater / activeTotalKg) * 100) : 0;
  const floorSharePct = Math.max(0, 100 - roofSharePct);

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
  // Fórmula oficial NHTSA (simétrica): SSF = T / (2 * H)
  const ssf = +(trackWidthM / (2 * combinedY)).toFixed(2);
  const rolloverAngleRad = Math.atan(ssf);
  const rolloverAngleDeg = Math.round((rolloverAngleRad * 180) / Math.PI);

  // SSF efetivo lateral (SAE J670): considera a redução da meia-bitola útil para o lado mais pesado
  const effectiveHalfTrackM = Math.max(0.1, trackWidthM / 2 - Math.abs(combinedX));
  const effectiveLateralSsf = +(effectiveHalfTrackM / combinedY).toFixed(2);
  const effectiveRolloverAngleDeg = Math.round((Math.atan(effectiveLateralSsf) * 180) / Math.PI);

  // Breakdown de impacto na altura do CG (e no SSF) por categoria
  const catBuckets = new Map<
    WeightCategory,
    { label: string; mass: number; mx: number; my: number; mz: number }
  >();
  items.forEach((item) => {
    const m = item.totalWeightKg;
    if (m <= 0) return;
    const c = item.coords!;
    const existing = catBuckets.get(item.category) || {
      label: item.categoryLabel,
      mass: 0,
      mx: 0,
      my: 0,
      mz: 0,
    };
    existing.mass += m;
    existing.mx += m * c.x;
    existing.my += m * c.y;
    existing.mz += m * c.z;
    catBuckets.set(item.category, existing);
  });

  const categoryImpact = Array.from(catBuckets.entries())
    .map(([category, b]) => {
      const avgY = b.my / b.mass;
      const avgX = b.mx / b.mass;
      const avgZ = b.mz / b.mass;
      const massWithoutCat = Math.max(1, totalVehicleMassKg - b.mass);
      const yWithoutCat = (vehicleBaseMassKg * vehicleBaseCg.y + sumMassY - b.my) / massWithoutCat;
      const cgDeltaYMm = Math.round((combinedY - yWithoutCat) * 1000);
      return {
        category,
        label: b.label,
        totalKg: +b.mass.toFixed(1),
        avgYMm: Math.round(avgY * 1000),
        avgXMm: Math.round(avgX * 1000),
        avgZMm: Math.round(avgZ * 1000),
        cgDeltaYMm,
      };
    })
    .sort((a, b) => b.cgDeltaYMm - a.cgDeltaYMm);

  // Classificação de estabilidade sincronizada com a escala NHTSA + limites dinâmicos
  const governingSsf = Math.min(ssf, effectiveLateralSsf);
  const stabilityReasons: string[] = [];

  if (ssf < 1.00) {
    stabilityReasons.push(
      `SSF nominal em ${ssf} (< 1.00) — altura do CG combinado em ${Math.round(combinedY * 1000)} mm ultrapassa o limite seguro de tombamento.`
    );
  } else if (effectiveLateralSsf < 1.00) {
    stabilityReasons.push(
      `Desvio lateral de ${Math.abs(Math.round(combinedX * 1000))} mm reduz o SSF efetivo para ${effectiveLateralSsf} (< 1.00) do lado ${combinedX > 0 ? 'direito (passageiro)' : 'esquerdo (motorista)'}.`
    );
  } else if (governingSsf < 1.15) {
    stabilityReasons.push(
      `SSF em faixa de atenção (${governingSsf} — entre 1.00 e 1.14), exigindo cautela em curvas fechadas e vento lateral.`
    );
  }

  if (isRoofOverloaded) {
    stabilityReasons.push(
      `Carga no teto (${totalRoofWithWater} kg) excede o limite dinâmico de ${roofDynamicLimitKg} kg da Fiat Doblò.`
    );
  }
  if (isVehicleOverloaded) {
    stabilityReasons.push(
      `Carga útil total (${activeTotalKg} kg) excede o limite homologado de ${dobloPayloadLimitKg} kg.`
    );
  }
  if (roofSharePct > 35) {
    stabilityReasons.push(
      `Teto concentra ${roofSharePct}% da carga ativa (recomendado manter abaixo de 25%).`
    );
  }
  if (Math.abs(combinedX) > 0.05) {
    stabilityReasons.push(
      `Desbalanceamento lateral de ${Math.abs(Math.round(combinedX * 1000))} mm para o lado ${combinedX > 0 ? 'direito (passageiro)' : 'esquerdo (motorista)'}.`
    );
  }

  let stabilityRating: 'excellent' | 'good' | 'warning' | 'critical' = 'excellent';
  let stabilityScore = 95;
  let stabilityMessage =
    'Excelente distribuição de peso: centro de gravidade baixo (SSF ≥ 1.30) com estabilidade dinâmica exemplar.';

  if (governingSsf < 1.00 || isRoofOverloaded || isVehicleOverloaded || roofSharePct > 45) {
    stabilityRating = 'critical';
    stabilityScore = governingSsf < 0.95 ? 30 : 42;
    stabilityMessage =
      stabilityReasons[0] ||
      'Alerta de sobrecarga ou centro de gravidade alto: risco elevado de instabilidade em curvas e ventos laterais.';
  } else if (governingSsf < 1.15 || roofSharePct > 35 || Math.abs(combinedX) > 0.06) {
    stabilityRating = 'warning';
    stabilityScore = 65;
    stabilityMessage =
      stabilityReasons[0] ||
      'Atenção ao peso elevado no teto ou assimetria lateral: reduza a velocidade em curvas fechadas e dias de ventania forte.';
  } else if (governingSsf < 1.30 || roofSharePct > 25) {
    stabilityRating = 'good';
    stabilityScore = 82;
    stabilityMessage =
      'Boa estabilidade (padrão SUV/van segura): distribuição equilibrada entre assoalho técnico e teto solar.';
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
    effectiveLateralSsf,
    rolloverAngleDeg,
    effectiveRolloverAngleDeg,
    stabilityRating,
    stabilityScore,
    stabilityMessage,
    stabilityReasons,
    categoryImpact,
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
    occupantsTotalKg,
    cabinCargoTotalKg,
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
  if (id.startsWith('water_')) return { x: 0, y: 1.98, z: -0.15 };
  if (id.startsWith('awning')) {
    if (awningSide === 'rear') return { x: 0, y: 1.96, z: -1.35 };
    return { x: awningSide === 'driver' ? -0.78 : 0.78, y: 1.96, z: -0.20 };
  }
  if (id.startsWith('rack_hardware')) return { x: 0, y: 1.92, z: -0.10 };
  if (id.startsWith('ceiling_')) return { x: 0, y: 1.75, z: -0.50 };
  if (id.startsWith('battery_lifepo4') || id.startsWith('lithium_battery')) return { x: -0.38, y: 0.62, z: -0.50 };
  if (id.startsWith('mppt_')) return { x: -0.45, y: 0.80, z: -0.45 };
  if (id.startsWith('b2b_')) return { x: -0.45, y: 0.80, z: -0.40 };
  if (id.startsWith('usina_') || id.startsWith('inverter')) return { x: -0.45, y: 0.85, z: -0.35 };
  if (id.startsWith('electrical_cables') || id.startsWith('electrical_wiring')) return { x: -0.20, y: 0.68, z: -0.45 };
  if (id.startsWith('fridge_')) return { x: 0.32, y: 0.75, z: -0.80 };
  if (id.startsWith('porta_potti')) return { x: -0.15, y: 0.68, z: -0.60 };
  if (id.startsWith('gas_stove')) return { x: 0.35, y: 0.85, z: -1.45 };
  if (id.startsWith('water_pump')) return { x: 0.45, y: 0.62, z: -0.70 };
  if (item.category === 'roof') return { x: 0, y: 2.00, z: -0.10 };
  return { x: 0, y: 0.70, z: -0.60 };
}
