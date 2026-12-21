import { SceneManager } from '../../three/SceneManager';
import { CollisionSummary } from '../../three/CollisionChecker';
import { FloatingSummary } from '../../three/FloatingChecker';
import {
  StackLevels,
  SlideDirection,
  SlideRailType,
  RackJointType,
  PanelOrientation,
  StructureMaterial,
  SteelProfileUnit,
  AluminumColor,
  ViewMode,
  PartsGroupFilter,
  CameraPreset,
  RackLayerMask,
  HumanFigureGender,
  HumanFigureItem,
  LevelConfig,
  CargoBoxConfig,
  CargoBoxPreset,
  CargoBoxItem,
  CargoItemCategory,
  CabinCargoItem,
  WaterTankConfig,
  UnderbodyWaterTankConfig,
  AwningConfig,
  ShowerTentConfig,
  AirConditionerConfig,
  StarlinkMiniConfig,
  TvMonitorConfig,
  CabinFansConfig,
  SolarPanelPreset,
  FridgePreset,
  PortaPottiPreset,
  StovePreset,
  SinkPreset,
  BatteryPreset,
  MpptPreset,
  B2bPreset,
  WaterPumpPreset,
  InverterPreset,
  B2BChargerConfig,
  UsinaChargerConfig,
  UsinaModelRating,
  ApplianceItem,
  LoadsSummary,
  BatteryPerformance,
  EnergyStats,
  BarMeasurementData,
  InternalBoxItem,
  InternalGridConfig,
  CeilingConfig,
  RulerLiveState,
  RulerAxisLock
} from '../../types';

export type ActiveModalId =
  | 'loads'
  | 'battery'
  | 'mppt'
  | 'bom'
  | 'b2b'
  | 'usina'
  | 'panel-presets'
  | 'cargo-presets'
  | 'cargo-items'
  | 'cabin-items'
  | 'cargo-categories'
  | 'fridge-presets'
  | 'portapotti-presets'
  | 'stove-presets'
  | 'battery-presets'
  | 'mppt-presets'
  | 'b2b-presets'
  | 'water-pump-presets'
  | 'inverter-presets'
  | 'technical-drawing'
  | 'help'
  | 'about'
  | null;

export interface SolarContextType {
  sceneManager: SceneManager | null;
  setSceneManager: (mgr: SceneManager | null) => void;
  loadProjectData?: (data: any) => void;

  stackLevels: StackLevels;
  level1: LevelConfig;
  level2: LevelConfig;
  level3: LevelConfig;
  structureMaterial: StructureMaterial;
  steelProfileUnit: SteelProfileUnit;
  aluminumColor: AluminumColor;
  metalonColor: string;
  slideRailType: SlideRailType;
  rackJointType: RackJointType;
  offsetZ: number;
  offsetY: number;
  expansionProgress: number;

  // Baú de Teto Motobul Off Road & Basculamento
  cargoBox: CargoBoxConfig;
  // Itens e Carga no Interior da Doblò (Corredor Central / Cabine — ex: Moto Pop 100)
  cabinCargoItems: CabinCargoItem[];
  // Categorias cadastráveis de itens de carga (padrões protegidas contra exclusão)
  cargoItemCategories: CargoItemCategory[];
  addCargoItemCategory: (cat: Omit<CargoItemCategory, 'id' | 'isDefault'>) => boolean;
  updateCargoItemCategory: (id: string, updates: Partial<Omit<CargoItemCategory, 'id' | 'isDefault'>>) => boolean;
  removeCargoItemCategory: (id: string) => boolean;

  // Caixa d'Água Lateral (2× Canos PVC 200mm — 1 de cada lado)
  waterTank: WaterTankConfig;

  // Caixa d'Água do Step (Sob o Assoalho Traseiro da Doblò Adventure)
  underbodyWaterTank: UnderbodyWaterTankConfig;

  // Toldo Retrátil Overland (Traseiro ou Asa de Morcego 270°)
  awning: AwningConfig;
  setAwning: (updates: Partial<AwningConfig>) => void;
  toggleAwningOpen: () => void;

  showerTent: ShowerTentConfig;
  setShowerTent: (updates: Partial<ShowerTentConfig>) => void;
  toggleShowerTentOpen: () => void;

  // Ar Condicionado Split 12V 12000 BTU (Porta Direita Traseira)
  airConditioner: AirConditionerConfig;
  setAirConditioner: (updates: Partial<AirConditionerConfig>) => void;
  starlinkMini: StarlinkMiniConfig;
  setStarlinkMini: (updates: Partial<StarlinkMiniConfig>) => void;
  tvMonitor: TvMonitorConfig;
  setTvMonitor: (updates: Partial<TvMonitorConfig>) => void;
  cabinFans: CabinFansConfig;
  setCabinFans: (updates: Partial<CabinFansConfig>) => void;
  toggleAirConditionerRunning: () => void;

  // Preferências operacionais de Pesos & Cargas (persistidas)
  isWaterWeightFull: boolean;
  setIsWaterWeightFull: (full: boolean) => void;
  isUnderbodyWaterWeightFull: boolean;
  setIsUnderbodyWaterWeightFull: (full: boolean) => void;
  isCargoBoxWeightFull: boolean;
  setIsCargoBoxWeightFull: (full: boolean) => void;
  isPortaPottiWeightFull: boolean;
  setIsPortaPottiWeightFull: (full: boolean) => void;
  includeOccupantsInWeight: boolean;
  setIncludeOccupantsInWeight: (include: boolean) => void;

  // Carregador Inteligente DC-DC B2B1230 (Alternador Doblò -> LiFePO4)
  b2bCharger: B2BChargerConfig;

  // Fonte e Carregador Usina 150A Smart Connect (Shore Power / Camping)
  usinaCharger: UsinaChargerConfig;

  isVehicleVisible: boolean;
  isPanelsVisible: boolean;
  isCargoBoxVisible: boolean;
  isWaterTankVisible: boolean;
  isUnderbodyWaterTankVisible: boolean;
  isBaseRackVisible: boolean;
  isTraysVisible: boolean;
  isRailsVisible: boolean;
  isAwningVisible: boolean;
  isAirConditionerVisible: boolean;
  isAirConditionerStructureVisible: boolean;
  isCorkVisible: boolean;
  vehicleOpacity: number;
  setVehicleOpacity: (opacity: number) => void;
  isLeftSlidingDoorOpen: boolean;
  isRightSlidingDoorOpen: boolean;
  isSlidingDoorsVisible: boolean;
  isLeftFrontDoorOpen: boolean;
  isRightFrontDoorOpen: boolean;
  windowTintVlt: number;
  setWindowTintVlt: (vlt: number) => void;
  passengerSeatAngleDeg: number;
  setPassengerSeatAngleDeg: (deg: number) => void;
  isDimensionsVisible: boolean;
  isChainVisible: boolean;
  isTransparent: boolean;
  isSoundEnabled: boolean;
  isAutoAnimating: boolean;
  viewMode: ViewMode;
  partsFilter: PartsGroupFilter;
  activeCameraPreset: CameraPreset;
  sunHour: number;

  // Bonecos de referência humana (até 3 bonecos: homem, mulher, criança)
  humanFigureVisible: boolean;
  humanFigureHeightM: number;
  humanFigures: HumanFigureItem[];
  toggleHumanFigure: () => void;
  setHumanFigureHeight: (heightM: number) => void;
  addHumanFigure: (type?: HumanFigureGender) => void;
  removeHumanFigure: (id: string) => void;
  updateHumanFigure: (id: string, updates: Partial<HumanFigureItem>) => void;
  setHumanFigures: (figures: HumanFigureItem[]) => void;

  hoveredBar: BarMeasurementData | null;
  hoverPos: { x: number; y: number };
  setHoverInfo: (data: BarMeasurementData | null, x?: number, y?: number) => void;
  soloBar: BarMeasurementData | null;
  clearSoloBar: () => void;
  activeModal: ActiveModalId;
  toastMessage: string | null;

  panelPresets: SolarPanelPreset[];
  activePanelPreset: SolarPanelPreset;
  selectPanelPreset: (id: string) => void;
  addPanelPreset: (preset: Omit<SolarPanelPreset, 'id' | 'isDefault'>) => void;
  updatePanelPreset: (id: string, updates: Partial<SolarPanelPreset>) => void;
  removePanelPreset: (id: string) => void;
  resetPanelPresets: () => void;

  cargoBoxPresets: CargoBoxPreset[];
  activeCargoBoxPreset: CargoBoxPreset;
  selectCargoBoxPreset: (id: string) => void;
  addCargoBoxPreset: (preset: Omit<CargoBoxPreset, 'id' | 'isDefault'>) => void;
  updateCargoBoxPreset: (id: string, updates: Partial<CargoBoxPreset>) => void;
  removeCargoBoxPreset: (id: string) => void;

  energyStats: EnergyStats;
  batteryPerformance: BatteryPerformance;
  loadsSummary: LoadsSummary;
  appliances: ApplianceItem[];

  // Armazenadores e Caixas Internas (Grid Camper)
  internalGrid: InternalGridConfig;
  setInternalGrid: (grid: InternalGridConfig | ((prev: InternalGridConfig) => InternalGridConfig)) => void;
  setCeiling: (updates: Partial<CeilingConfig> | ((prev: CeilingConfig) => Partial<CeilingConfig>)) => void;
  toggleCeiling3D: () => void;
  toggleFloor3D: () => void;
  toggleFloorEnabled: () => void;
  internalBoxes: InternalBoxItem[];
  setInternalBoxes: (boxes: InternalBoxItem[] | ((prev: InternalBoxItem[]) => InternalBoxItem[])) => void;
  selectedBoxId: string | null;
  setSelectedBoxId: (id: string | null) => void;
  isolatedBoxId: string | null;
  setIsolatedBoxId: (id: string | null) => void;
  isOpenPreview: boolean;
  setIsOpenPreview: React.Dispatch<React.SetStateAction<boolean>>;
  isCabinetsOpenPreview: boolean;
  setIsCabinetsOpenPreview: React.Dispatch<React.SetStateAction<boolean>>;
  toggleCabinetsOpenPreview: (forceState?: boolean) => void;
  isBedOpenPreview: boolean;
  setIsBedOpenPreview: React.Dispatch<React.SetStateAction<boolean>>;
  showMattress: boolean;
  setShowMattress: React.Dispatch<React.SetStateAction<boolean>>;
  applyInternalBoxesPreset: (presetId: string) => void;
  addInternalBox: (box: Omit<InternalBoxItem, 'id'>) => string;
  updateInternalBox: (id: string, updates: Partial<InternalBoxItem>) => void;
  removeInternalBox: (id: string) => void;
  clearInternalBoxes: () => void;

  // Régua 3D estilo SketchUp (Caixas Internas)
  rulerState: RulerLiveState;
  toggleRuler: () => void;
  setRulerActive: (active: boolean) => void;
  setRulerAxisLock: (axis: RulerAxisLock) => void;
  clearRulerMeasurements: () => void;
  removeRulerMeasurement: (id: string) => void;

  setStackLevels: (levels: StackLevels) => void;
  setLevel1Panels: (count: number) => void;
  setLevel1Direction: (direction: SlideDirection) => void;
  setLevel1Orientation: (orientation: PanelOrientation) => void;
  setLevel1SubLevels: (enabled: boolean) => void;
  setLevel2Panels: (count: number) => void;
  setLevel2Direction: (direction: SlideDirection) => void;
  setLevel2Orientation: (orientation: PanelOrientation) => void;
  setLevel2SubLevels: (enabled: boolean) => void;
  setLevel3Panels: (count: number) => void;
  setLevel3Direction: (direction: SlideDirection) => void;
  setLevel3Orientation: (orientation: PanelOrientation) => void;
  setStructureMaterial: (mat: StructureMaterial) => void;
  setSlideRailType: (type: SlideRailType) => void;
  setRackJointType: (type: RackJointType) => void;
  showWeldBeads: boolean;
  setShowWeldBeads: (visible: boolean) => void;
  toggleWeldBeads: () => void;
  setSteelProfileUnit: (unit: SteelProfileUnit) => void;
  setAluminumColor: (color: AluminumColor) => void;
  setMetalonColor: (color: string) => void;
  metalonWallThickness: number;
  metalonThickness40: number;
  metalonThickness30: number;
  panelSpacingMm: number;
  panelFrameGapMm: number;
  setPanelSpacing: (spacingMm: number) => void;
  setPanelFrameGap: (gapMm: number) => void;
  setMetalonWallThickness: (thickness: number) => void;
  setMetalonThickness40: (thickness: number) => void;
  setMetalonThickness30: (thickness: number) => void;
  setOffsetZ: (z: number) => void;
  setOffsetY: (y: number) => void;
  setExpansion: (val: number) => void;

  // Ações do Baú de Teto & Basculamento
  setCargoBox: (updates: Partial<CargoBoxConfig>) => void;
  setCargoBoxEnabled: (enabled: boolean) => void;
  setCargoBoxDimensions: (length: number, width: number, height: number) => void;
  setCargoBoxVerticalLift: (liftMm: number) => void;
  setCargoBoxTelescopic: (isTelescopic: boolean) => void;
  setCargoBoxHingeSide: (side: 'driver' | 'passenger') => void;
  addCargoBoxItem: (item: Omit<CargoBoxItem, 'id'>) => void;
  updateCargoBoxItem: (id: string, updates: Partial<CargoBoxItem>) => void;
  removeCargoBoxItem: (id: string) => void;
  clearCargoBoxItems: () => void;
  addCabinCargoItem: (item: Omit<CabinCargoItem, 'id'>) => void;
  updateCabinCargoItem: (id: string, updates: Partial<CabinCargoItem>) => void;
  removeCabinCargoItem: (id: string) => void;
  clearCabinCargoItems: () => void;
  setTiltAngle: (angle: number) => void;
  setBoxLidAngle: (angle: number) => void;
  tiltSolarRack: () => void;
  closeSolarRack: () => void;
  openBoxLid: () => void;
  closeBoxLid: () => void;
  retractAndTilt: () => void;

  // Ações da Caixa d'Água Lateral (2× Canos PVC)
  setWaterTank: (updates: Partial<WaterTankConfig>) => void;
  setWaterTankEnabled: (enabled: boolean) => void;
  setWaterTankLength: (lengthMm: number) => void;
  setWaterTankRadius: (radiusMm: number) => void;
  setWaterTankConnectionPosition: (position: 'front' | 'rear') => void;
  setWaterTankPipePlacement: (placement: 'inside' | 'outside') => void;
  setWaterTankInletLocation: (location: 'transverse' | 'lateral') => void;
  setWaterTankInletPipe: (pipe: 'left' | 'transverse' | 'right') => void;
  setWaterTankConnectionSide: (side: 'left' | 'center' | 'right') => void;
  setWaterTankTeeOffset: (offsetMm: number) => void;
  setWaterTankLateralTeePosition: (position: 'front' | 'middle' | 'rear') => void;
  setWaterTankLateralTeeOffset: (offsetMm: number) => void;
  setWaterTankOutletFaucetSide: (side: 'left' | 'right' | 'both' | 'none') => void;

  // Ações da Caixa d'Água do Step (Sob o Assoalho)
  setUnderbodyWaterTank: (updates: Partial<UnderbodyWaterTankConfig>) => void;
  setUnderbodyWaterTankEnabled: (enabled: boolean) => void;
  focusOnUnderbodyWaterTank: () => void;

  // Ações do Carregador Inteligente DC-DC B2B1230
  setB2BEnabled: (enabled: boolean) => void;
  toggleB2BEngine: () => void;
  setB2BEngineHours: (hours: number) => void;

  // Ações da Fonte Usina Smart Connect (Shore Power / Camping)
  toggleUsinaAC: () => void;
  setUsinaAmps: (amps: number) => void;
  setUsinaVoltage: (volts: number) => void;
  setUsinaModel: (model: UsinaModelRating) => void;

  // Verificação Estrutural de Colisões
  collisionSummary: CollisionSummary | null;
  checkCollisions: () => void;
  clearCollisions: () => void;

  // Verificação de Peças Flutuantes (Sustentação na Base)
  floatingSummary: FloatingSummary | null;
  checkFloating: () => void;
  clearFloating: () => void;

  toggleVehicle: () => void;
  toggleLeftSlidingDoor: () => void;
  toggleRightSlidingDoor: () => void;
  toggleSlidingDoorsVisible: () => void;
  toggleLeftFrontDoor: () => void;
  toggleRightFrontDoor: () => void;
  togglePanels: () => void;
  setPanelsVisible: (visible: boolean) => void;
  toggleCargoBoxVisibility: () => void;
  setCargoBoxVisible: (visible: boolean) => void;
  toggleWaterTankVisibility: () => void;
  setWaterTankVisible: (visible: boolean) => void;
  toggleUnderbodyWaterTankVisibility: () => void;
  setUnderbodyWaterTankVisible: (visible: boolean) => void;
  toggleBaseRackVisibility: () => void;
  setBaseRackVisible: (visible: boolean) => void;
  toggleTraysVisibility: () => void;
  setTraysVisible: (visible: boolean) => void;
  toggleRailsVisibility: () => void;
  setRailsVisible: (visible: boolean) => void;
  toggleAwningVisibility: () => void;
  setAwningVisible: (visible: boolean) => void;
  toggleAirConditionerVisibility: () => void;
  setAirConditionerVisible: (visible: boolean) => void;
  toggleAirConditionerStructureVisibility: () => void;
  setAirConditionerStructureVisible: (visible: boolean) => void;
  toggleCorkVisibility: () => void;
  setCorkVisible: (visible: boolean) => void;
  toggleDimensions: () => void;
  setDimensionsVisible: (visible: boolean) => void;
  toggleChain: () => void;
  toggleTransparency: () => void;
  toggleSound: () => void;
  toggleAutoAnim: () => void;
  setViewMode: (mode: ViewMode) => void;
  setPartsFilter: (filter: PartsGroupFilter) => void;
  toggleViewMode: () => void;

  expand: () => void;
  retract: () => void;
  rewind: () => void;
  setCameraPreset: (preset: CameraPreset) => void;
  isQuadView: boolean;
  setQuadView: (enabled: boolean) => void;
  isTechnicalDrawing: boolean;
  toggleTechnicalDrawing: () => void;
  setTechnicalDrawing: (enabled: boolean) => void;
  isWireframe: boolean;
  toggleWireframe: () => void;
  setWireframe: (enabled: boolean) => void;
  rackLayerMask: RackLayerMask;
  setRackLayerMask: (mask: RackLayerMask) => void;
  setSunHour: (hour: number) => void;
  takeScreenshot: () => void;

  openModal: (modal: ActiveModalId) => void;
  closeModal: () => void;
  flashToast: (msg: string) => void;

  // Presets de Geladeiras 12V / 24V
  fridgePresets: FridgePreset[];
  activeFridgePresetId: string;
  activeFridgePreset: FridgePreset;
  selectFridgePreset: (id: string) => void;
  addFridgePreset: (presetData: Omit<FridgePreset, 'id' | 'isDefault'>) => void;
  updateFridgePreset: (id: string, updates: Partial<FridgePreset>) => void;
  removeFridgePreset: (id: string) => void;
  resetFridgePresets: () => void;

  // Presets de Porta Potti (Vaso Sanitário Químico Portátil)
  portaPottiPresets: PortaPottiPreset[];
  activePortaPottiPresetId: string;
  activePortaPottiPreset: PortaPottiPreset;
  selectPortaPottiPreset: (id: string) => void;
  addPortaPottiPreset: (presetData: Omit<PortaPottiPreset, 'id' | 'isDefault'>) => void;
  updatePortaPottiPreset: (id: string, updates: Partial<PortaPottiPreset>) => void;
  removePortaPottiPreset: (id: string) => void;
  resetPortaPottiPresets: () => void;

  // Presets de Fogareiros Portáteis (NTK Duo Ceramik, etc.)
  stovePresets: StovePreset[];
  activeStovePresetId: string;
  activeStovePreset: StovePreset;
  selectStovePreset: (id: string) => void;
  addStovePreset: (presetData: Omit<StovePreset, 'id' | 'isDefault'>) => void;
  updateStovePreset: (id: string, updates: Partial<StovePreset>) => void;
  removeStovePreset: (id: string) => void;
  resetStovePresets: () => void;

  // Presets de Cubas / Pias de Bancada
  sinkPresets: SinkPreset[];
  activeSinkPresetId: string;
  activeSinkPreset: SinkPreset;
  selectSinkPreset: (id: string) => void;
  addSinkPreset: (presetData: Omit<SinkPreset, 'id' | 'isDefault'>) => void;
  updateSinkPreset: (id: string, updates: Partial<SinkPreset>) => void;
  removeSinkPreset: (id: string) => void;
  resetSinkPresets: () => void;

  // Presets de Bateria LiFePO4
  batteryPresets: BatteryPreset[];
  activeBatteryPresetId: string;
  activeBatteryPreset: BatteryPreset;
  selectBatteryPreset: (id: string) => void;
  addBatteryPreset: (presetData: Omit<BatteryPreset, 'id' | 'isDefault'>) => void;
  updateBatteryPreset: (id: string, updates: Partial<BatteryPreset>) => void;
  removeBatteryPreset: (id: string) => void;
  resetBatteryPresets: () => void;

  // Presets de Controlador MPPT
  mpptPresets: MpptPreset[];
  activeMpptPresetId: string;
  activeMpptPreset: MpptPreset;
  selectMpptPreset: (id: string) => void;
  addMpptPreset: (presetData: Omit<MpptPreset, 'id' | 'isDefault'>) => void;
  updateMpptPreset: (id: string, updates: Partial<MpptPreset>) => void;
  removeMpptPreset: (id: string) => void;
  resetMpptPresets: () => void;

  // Presets de Carregador DC-DC B2B
  b2bPresets: B2bPreset[];
  activeB2bPresetId: string;
  activeB2bPreset: B2bPreset;
  selectB2bPreset: (id: string) => void;
  addB2bPreset: (presetData: Omit<B2bPreset, 'id' | 'isDefault'>) => void;
  updateB2bPreset: (id: string, updates: Partial<B2bPreset>) => void;
  removeB2bPreset: (id: string) => void;
  resetB2bPresets: () => void;

  // Presets de Bomba de Pressurização (Seaflo / 12V)
  waterPumpPresets: WaterPumpPreset[];
  activeWaterPumpPresetId: string;
  activeWaterPumpPreset: WaterPumpPreset;
  selectWaterPumpPreset: (id: string) => void;
  addWaterPumpPreset: (presetData: Omit<WaterPumpPreset, 'id' | 'isDefault'>) => void;
  updateWaterPumpPreset: (id: string, updates: Partial<WaterPumpPreset>) => void;
  removeWaterPumpPreset: (id: string) => void;
  resetWaterPumpPresets: () => void;

  // Presets de Inversor de Tensão (DC -> AC)
  inverterPresets: InverterPreset[];
  activeInverterPresetId: string;
  activeInverterPreset: InverterPreset;
  selectInverterPreset: (id: string) => void;
  addInverterPreset: (presetData: Omit<InverterPreset, 'id' | 'isDefault'>) => void;
  updateInverterPreset: (id: string, updates: Partial<InverterPreset>) => void;
  removeInverterPreset: (id: string) => void;
  resetInverterPresets: () => void;

  addAppliance: (name: string, watts: number, hours: number, qty?: number) => void;
  updateAppliance: (id: string, updates: Partial<ApplianceItem>) => void;
  removeAppliance: (id: string) => void;
  moveAppliance: (id: string, direction: 'up' | 'down') => void;
  reorderAppliances: (fromIndex: number, toIndex: number) => void;
  resetAppliances: () => void;
}
