import { CargoBoxConfig, WaterTankConfig, UnderbodyWaterTankConfig, AwningConfig, PanelOrientation, SlideDirection } from '../../types';
import { ShowerTentConfig } from '../../types/showerTent';

/** Largura mínima estrutural do rack no teto da Fiat Doblò: 110cm entre centros das longarinas (±0.55m) + 40mm de perfil. */
export const MIN_RACK_WIDTH_M = 1.14;
export const MIN_RACK_WIDTH_MM = 1140;

export const DEFAULT_PANEL_SPECS = {
  width: 0.760,
  length: 0.990,
  thickness: 0.030,
  weightKg: 7.5,
  powerWatts: 160,
  voc: 21.06,
  vmp: 18.0,
  isc: 9.51,
  imp: 8.89,
  name: 'Placa Solar 160w Monocristalino Nacional Inmetro Inohouse',
  cellCount: 32,
  cols: 4,
  rows: 8,
  hasAluminumFrame: true,
  frameProfileMm: 30,
  frameWidthMm: 30,
  frameColor: 'silver' as 'silver' | 'black'
};

export const DEFAULT_CARGO_BOX_CONFIG: CargoBoxConfig = {
  enabled: true,
  length: 1600,
  width: 1000,
  height: 330,
  verticalLiftMm: 0,
  hingeSide: 'driver',
  tiltAngle: 0,
  lidAngle: 0
};

export const DEFAULT_WATER_TANK_CONFIG: WaterTankConfig = {
  enabled: true,
  lengthMm: 2200,
  diameterMm: 200,
  pipePlacement: 'inside',
  connectionPosition: 'front',
  inletLocation: 'transverse',
  connectionSide: 'center',
  teeOffsetMm: 0,
  lateralTeePosition: 'middle',
  lateralTeeOffsetMm: 0,
  outletFaucetSide: 'right'
};

export const DEFAULT_UNDERBODY_WATER_TANK_CONFIG: UnderbodyWaterTankConfig = {
  enabled: false,
  capacityLiters: 60,
  widthMm: 600,
  lengthMm: 550,
  heightMm: 200,
  offsetZMm: 0,
  material: 'polyethylene',
  fillSide: 'passenger'
};

export const DEFAULT_AWNING_CONFIG: AwningConfig = {
  enabled: true,
  type: 'rear',
  side: 'passenger',
  lengthMm: 1500,
  extensionMm: 2000,
  isOpen: false,
  openProgress: 0.0,
  fabricColor: '#374151',
  fabricPattern: 'continuous'
};

export const DEFAULT_SHOWER_TENT_CONFIG: ShowerTentConfig = {
  enabled: true,
  widthMm: 1000,
  extensionMm: 1000,
  isOpen: false,
  openProgress: 0.0,
  fabricColor: '#374151',
  hideCover: false
};

export const DEFAULT_LEVEL1_CONFIG = {
  panels: 2,
  slideDirection: 'longitudinal' as SlideDirection,
  orientation: 'longitudinal' as PanelOrientation,
  subLevels: false
};

export const DEFAULT_LEVEL2_CONFIG = {
  panels: 2,
  slideDirection: 'fixed' as SlideDirection,
  orientation: 'longitudinal' as PanelOrientation,
  subLevels: false
};

export const DEFAULT_LEVEL3_CONFIG = {
  panels: 2,
  slideDirection: 'fixed' as SlideDirection,
  orientation: 'longitudinal' as PanelOrientation
};
