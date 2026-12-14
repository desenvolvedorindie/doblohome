import type { ShowerTentConfig } from './showerTent';
import type {
  StackLevels,
  SlideDirection,
  SlideRailType,
  RackJointType,
  PanelOrientation,
  StructureMaterial,
  SteelProfileUnit,
  AluminumColor
} from './structure';
import type { AwningConfig } from './awning';
import type { AirConditionerConfig } from './airConditioner';
import type { StarlinkMiniConfig } from './starlinkMini';
import type { TvMonitorConfig } from './tvMonitor';
import type { CabinFansConfig } from './cabinFans';
import type { InternalBoxItem, InternalGridConfig } from './internalBoxes';

export type CameraPreset = 'iso' | 'top' | 'front' | 'side' | 'left' | 'panels' | 'driver';

export type RackLayerMask = 'all' | 'lower' | 'upper';

export type HumanFigureGender = 'man' | 'woman' | 'child';

export interface HumanFigureItem {
  id: string;
  type: HumanFigureGender;
  heightM: number;
  weightKg?: number;
  label?: string;
  isOwner?: boolean;
  role?: string;
  includeInWeight?: boolean;
  /** 'standing' = em pé ao lado da Doblò (padrão) | 'seated' = sentado dentro do carro */
  pose?: 'standing' | 'seated';
}

/**
 * Estima o peso corporal (kg) de um boneco/ocupante com base no tipo e altura
 * caso um peso personalizado não tenha sido informado.
 */
export function estimateHumanFigureWeightKg(
  fig: Pick<HumanFigureItem, 'type' | 'heightM' | 'weightKg'>
): number {
  if (typeof fig.weightKg === 'number' && Number.isFinite(fig.weightKg) && fig.weightKg > 0) {
    return +fig.weightKg.toFixed(1);
  }
  const h = Math.max(0.65, Math.min(2.3, fig.heightM || 1.75));
  const bmi = fig.type === 'child' ? 17.5 : fig.type === 'woman' ? 22.5 : 25.0;
  return Math.max(10, Math.round(bmi * h * h));
}

export const DEFAULT_HUMAN_FIGURES: HumanFigureItem[] = [
  { id: 'fig-1', type: 'man', heightM: 1.75, weightKg: 77, label: 'Homem' }
];

export interface CargoItemCategory {
  id: string;
  name: string;
  icon?: string;
  isDefault?: boolean; // Categorias padrão do sistema não podem ser excluídas
}

export interface CargoBoxItem {
  id: string;
  name: string;        // Nome do item (ex: "Barraca Iglu 3 Pessoas", "Caixa de Ferramentas")
  weightKg: number;    // Peso unitário em kg (ex: 4.5)
  quantity: number;    // Quantidade (padrão: 1)
  category?: string;   // Categoria cadastrada (ex: "Camping", "Ferramentas", "Cozinha", "Moto / Bike")
  notes?: string;      // Observações adicionais
  enabled?: boolean;   // Se false, item fica salvo na lista mas fora do cálculo de peso e CG (padrão: true)
}

export type CabinCargoZone =
  | 'center_aisle' // Corredor central entre os armários (ex: Moto Pop 100, bike)
  | 'rear_floor'   // Traseira / porta-malas
  | 'front_floor'  // Dianteira (logo atrás dos bancos)
  | 'left_side'    // Lado esquerdo (motorista)
  | 'right_side';  // Lado direito (passageiro)

export interface CabinCargoItem extends CargoBoxItem {
  zone?: CabinCargoZone; // Predefinição de zona no interior da Doblò
  posXMm?: number; // Posição lateral no eixo X em mm (-600 Esq/Motorista a +600 Dir/Passageiro; 0 = centro)
  posZMm?: number; // Posição longitudinal no eixo Z em mm (-1400 Traseira a +350 Atrás dos bancos)
  posYMm?: number; // Altura do CG do item a partir do solo em mm (ex: 520 piso baixo a 1400 alto)
}

export interface CargoBoxConfig {
  enabled: boolean;
  length: number;    // em mm (padrão: 1600mm)
  width: number;     // em mm (padrão: 1000mm)
  height: number;    // em mm (padrão: 330mm)
  isTelescopic?: boolean; // Se false: torres fixas sem mecanismo de subir/descer (padrão: true)
  verticalLiftMm?: number; // abertura / deslocamento vertical extra (mm) para ajuste de altura do vão do baú
  hingeSide: 'driver' | 'passenger'; // lado da dobradiça (padrão: 'driver', abre para calçada/passageiro)
  tiltAngle: number; // ângulo de basculamento da estrutura solar em graus (0 a 70°)
  lidAngle: number;  // ângulo de abertura da tampa do próprio baú em graus (0 a 45°)
  items?: CargoBoxItem[]; // Itens cadastrados guardados dentro do baú para cálculo de peso e centro de gravidade
}

export type WaterTankFaucetSide = 'left' | 'right' | 'both' | 'none';
export type WaterTankPipePlacement = 'inside' | 'outside';

export interface WaterTankConfig {
  enabled: boolean;    // Checkbox: inclui 2 canos de 200mm (1 de cada lado)
  lengthMm: number;    // Comprimento de cada cano em mm (limite máx = 2200mm, comprimento da base da estrutura)
  diameterMm: number;  // Diâmetro do cano em mm (200mm)
  pipePlacement?: WaterTankPipePlacement; // Posição dos canos em relação à estrutura: 'inside' (por dentro) | 'outside' (por fora)
  connectionPosition?: 'front' | 'rear'; // Posição da conexão/curva U: 'front' (dianteira) | 'rear' (traseira)
  inletLocation?: 'transverse' | 'lateral'; // Local do cano T: 'transverse' (travessa frontal/traseira) | 'lateral' (no cano lateral)
  connectionSide?: 'left' | 'center' | 'right'; // Lado da entrada de água (cano T): 'left' (motorista) | 'center' (centro) | 'right' (passageiro)
  teeOffsetMm?: number; // Ajuste fino opcional de posição lateral do Tê em mm (-X esquerda, +X direita)
  lateralTeePosition?: 'front' | 'middle' | 'rear'; // Posição ao longo da lateral: 'front' (dianteira) | 'middle' (meio) | 'rear' (traseira)
  lateralTeeOffsetMm?: number; // Ajuste fino longitudinal no cano lateral em mm
  outletFaucetSide?: WaterTankFaucetSide; // Lado da torneira de saída de água no CAP de extremidade ('left' | 'right' | 'both' | 'none')
}

export type UnderbodyWaterTankMaterial = 'polyethylene' | 'stainless' | 'aluminum';

export interface UnderbodyWaterTankConfig {
  enabled: boolean;        // Checkbox: inclui caixa d'água no espaço do step (debaixo da Doblò Adventure)
  capacityLiters: number;  // Capacidade útil nominal em litros (ex: 45, 60, 75 L)
  widthMm: number;         // Largura transversal (X) em mm (ex: 500 a 720)
  lengthMm: number;        // Comprimento longitudinal (Z) em mm (ex: 400 a 600)
  heightMm: number;        // Altura vertical (Y) em mm (ex: 150 a 220)
  offsetZMm?: number;      // Ajuste longitudinal fino no vão do step em mm (-80 a +80)
  material?: UnderbodyWaterTankMaterial; // Material do reservatório
  fillSide?: 'driver' | 'passenger';     // Lado do bocal de abastecimento
}

export interface CargoBoxPreset {
  id: string;
  name: string;
  brand?: string;
  model?: string;
  volumeLiters: number;
  length: number;      // em mm (ex: 1600)
  width: number;       // em mm (ex: 1000)
  height: number;      // em mm (ex: 330)
  weightKg: number;    // em kg (ex: 18)
  maxLoadKg: number;   // em kg (ex: 50)
  material: string;
  color?: string;
  hingeSide?: 'driver' | 'passenger';
  features?: string[];
  description?: string;
  isDefault?: boolean;
}

export interface B2BChargerConfig {
  enabled: boolean;
  isEngineRunning: boolean; // Alternador da Doblò em funcionamento
  engineHoursPerDay: number; // Tempo diário com motor ligado / rodando (em horas)
  chargingAmps: number;     // 30A nominal
  voltageIn: number;        // Tensão do alternador (~13.8V–14.4V)
  voltageOut: number;       // Tensão de carga LiFePO4 (~14.4V)
  watts: number;            // Potência injetada (~390W–420W)
  bluetoothConnected: boolean;
}

export type UsinaModelRating = 70 | 120 | 150 | 200;

export interface UsinaChargerConfig {
  enabled: boolean;
  isConnectedAC: boolean;   // Conectado à rede elétrica 110V/220V (Shore Power / Camping)
  modelRating: UsinaModelRating; // Modelo: 70A | 120A | 150A | 200A
  chargingAmps: number;     // Ajustável até o limite do modelo (nominal)
  voltageOut: number;       // Ajuste fino Smart Connect (12.5V a 14.4V)
  watts: number;            // Watts gerados na tensão ajustada
  acVoltage: 110 | 220;     // Bivolt automático
  smartConnectActive: boolean;
}

export interface LevelConfig {
  panels: number;
  direction: SlideDirection;
  orientation: PanelOrientation;
  subLevels?: boolean; // Se true, distribui as placas/gavetas deslizantes em 2 sub-níveis de altura (escalonadas)
}

export interface SolarPanelPreset {
  id: string;
  name: string;
  brand?: string;
  model?: string;
  powerWatts: number;
  vmp: number;
  imp: number;
  voc: number;
  isc: number;
  maxSystemVoltage?: number;
  efficiencyPercent: number;
  cellType: string;
  cellCount?: number;
  cols?: number;
  rows?: number;
  material: string;
  width: number;       // em metros (ex: 0.590 ou 0.880)
  length: number;      // em metros (ex: 0.875 ou 1.145)
  thickness: number;   // em metros (ex: 0.003)
  weightKg: number;    // em kg (ex: 1.8 ou 4.0)
  connector?: string;
  features?: string[];
  description?: string;
  isDefault?: boolean;
  hasAluminumFrame?: boolean; // Se possui estrutura / moldura de alumínio (painel rígido ou com armação)
  frameProfileMm?: number;    // Altura / espessura do perfil de alumínio em mm (ex: 30mm, 35mm)
  frameWidthMm?: number;      // Largura da borda/aba da moldura em mm (ex: 30mm)
  frameColor?: 'silver' | 'black'; // Cor da moldura de alumínio ('silver' | 'black')
}

export interface SavedConfig {
  stackLevels: StackLevels;
  level1: LevelConfig;
  level2: LevelConfig;
  level3?: LevelConfig;
  structureMaterial: StructureMaterial;
  steelProfileUnit?: SteelProfileUnit;
  aluminumColor: AluminumColor;
  metalonColor?: string;
  metalonWallThickness?: number;
  metalonThickness40?: number;
  metalonThickness30?: number;
  slideRailType?: SlideRailType;
  rackJointType?: RackJointType;
  cargoBox?: CargoBoxConfig;
  cabinCargoItems?: CabinCargoItem[];
  waterTank?: WaterTankConfig;
  underbodyWaterTank?: UnderbodyWaterTankConfig;
  awning?: AwningConfig;
  showerTent?: ShowerTentConfig;
  airConditioner?: AirConditionerConfig;
  starlinkMini?: StarlinkMiniConfig;
  tvMonitor?: TvMonitorConfig;
  cabinFans?: CabinFansConfig;
  offsetZ?: number;
  offsetY?: number;
  expansionProgress?: number;
  b2bEngineHours?: number;
  panelPresetId?: string;
  cargoBoxPresetId?: string;
  fridgePresetId?: string;
  portaPottiPresetId?: string;
  stovePresetId?: string;
  batteryPresetId?: string;
  mpptPresetId?: string;
  b2bPresetId?: string;
  waterPumpPresetId?: string;
  inverterPresetId?: string;
  internalBoxes?: InternalBoxItem[];
  internalGrid?: InternalGridConfig;
  isVehicleVisible?: boolean;
  vehicleOpacity?: number;
  isLeftSlidingDoorOpen?: boolean;
  isLeftFrontDoorOpen?: boolean;
  isRightFrontDoorOpen?: boolean;
  isRightSlidingDoorOpen?: boolean;
  isSlidingDoorsVisible?: boolean;
  windowTintVlt?: number;
  passengerSeatAngleDeg?: number;
  isDimensionsVisible?: boolean;
  isTransparent?: boolean;
  isSoundEnabled?: boolean;
  isWireframe?: boolean;
  showWeldBeads?: boolean;
  isPanelsVisible?: boolean;
  isCargoBoxVisible?: boolean;
  isWaterTankVisible?: boolean;
  isUnderbodyWaterTankVisible?: boolean;
  isBaseRackVisible?: boolean;
  isTraysVisible?: boolean;
  isRailsVisible?: boolean;
  isAwningVisible?: boolean;
  isAirConditionerVisible?: boolean;
  isAirConditionerStructureVisible?: boolean;
  isCorkVisible?: boolean;
  panelSpacingMm?: number;
  panelFrameGapMm?: number;
  isWaterWeightFull?: boolean;
  isUnderbodyWaterWeightFull?: boolean;
  isCargoBoxWeightFull?: boolean;
  isPortaPottiWeightFull?: boolean;
  includeOccupantsInWeight?: boolean;
}

export interface ApplianceItem {
  id: string;
  name: string;
  watts: number;
  hours: number;
  qty: number;
  enabled: boolean;
  whPerDay?: number;
}

export interface LoadsSummary {
  count: number;
  activeCount: number;
  totalWatts: number;
  totalWh: number;
  totalAh: number;
  totalKWh: number;
}

export interface BatteryPerformance {
  dailyWhGenerated: number;
  solarDailyWh?: number;
  b2bDailyWh?: number;
  usinaDailyWh?: number;
  mpptMaxWatts?: number;
  solarWattsLimited?: number;
  isSolarMpptLimited?: boolean;
  dailyConsumptionWh: number;
  surplusWh: number;
  isAutonomous: boolean;
  percent: number;
  solarAmps12V: number;
  dailyAhInjected: number;
  solarDailyAh?: number;
  b2bDailyAh?: number;
  usinaDailyAh?: number;
  solarHoursToFull: number;
  solarDaysToFull: number;
  daysRainAutonomy: number;
  daysRainAutonomyWithEngine?: number;
  batCapacityWh: number;
  batUsableWh: number;
  appliances: ApplianceItem[];
  loadsSummary: LoadsSummary;
}

export interface EnergyStats {
  nominalPowerW: number;
  effectiveWatts: number;
  dailyKWh: number;
  panelCount: number;
  efficiencyPercent: number;
  systemVoltage: number;
  mpptCurrentAmps: number;
  voc?: string;
  vmp?: string;
  isc?: string;
  presetName?: string;
  level1Panels: number;
  level2Panels: number;
  level3Panels?: number;
  stackLevels: StackLevels;
}
