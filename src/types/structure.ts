export type StackLevels = 1 | 2 | 3;

export type SlideDirection = 'longitudinal' | 'lateral' | 'fixed' | 'rear_only' | 'front_only';

export type SlideRailType = 'window_profile' | 'three_bolts' | 'heavy_duty';

export type PanelOrientation = 'longitudinal' | 'transverse';

export type StructureMaterial = 'aluminum' | 'aluminum_tube' | 'steel';

export type RackJointType = 'welded' | 'aluminum_corner_bracket';

export type SteelProfileUnit = 'mm' | 'inch';

/**
 * Dimensão física real da seção transversal do perfil em metros conforme a unidade:
 * - 'mm': 40mm, 30mm, 80mm, 20mm
 * - 'inch': 1 ½" (38,1mm), 1 ¼" (31,75mm), 3" (76,2mm), ¾" (19,05mm)
 */
export function getProfileDimM(nominalMm: 20 | 30 | 40 | 80, unit: SteelProfileUnit = 'mm'): number {
  if (unit === 'inch') {
    if (nominalMm === 40) return 0.0381;
    if (nominalMm === 30) return 0.03175;
    if (nominalMm === 80) return 0.0762;
    if (nominalMm === 20) return 0.01905;
  }
  return nominalMm / 1000;
}

export function getMetalonGauge(thicknessMm: number): string {
  if (thicknessMm <= 1.05) return '#20 (0.9mm)';
  if (thicknessMm <= 1.35) return '#18 (1.2mm)';
  if (thicknessMm <= 1.75) return '#16 (1.5mm)';
  if (thicknessMm <= 2.10) return '#14 (2.0mm)';
  if (thicknessMm <= 2.45) return '#13 (2.25mm)';
  if (thicknessMm <= 2.85) return '#12 (2.65mm)';
  return '#1/8" (3.0mm)';
}

export function getSteelProfileSpec(size: 30 | 40, unit: SteelProfileUnit = 'mm', thicknessMm?: number): string {
  const tStr = thicknessMm ? ` × ${thicknessMm.toFixed(1)}mm` : '';
  if (unit === 'inch') {
    const gauge = thicknessMm ? ` (${getMetalonGauge(thicknessMm)})` : '';
    return size === 40 ? `Metalon 1 ½" × 1 ½"${tStr}${gauge}` : `Metalon 1 ¼" × 1 ¼"${tStr}${gauge}`;
  }
  return size === 40 ? `Metalon 40×40${tStr}` : `Metalon 30×30${tStr}`;
}

export type AluminumProfileKind = '30x30' | '40x40' | '40x80' | '40x20' | 'u40x40' | 'tele30x30';

export function getAluminumProfileSpec(
  kind: AluminumProfileKind,
  unit: SteelProfileUnit = 'mm',
  thicknessMm: number = 2.0
): string {
  const t = thicknessMm.toFixed(1);
  if (unit === 'inch') {
    switch (kind) {
      case '40x40':
        return `Tubo Retangular Alumínio 1 ½" × 1 ½" × ${t}mm`;
      case '30x30':
        return `Tubo Retangular Alumínio 1 ¼" × 1 ¼" × ${t}mm`;
      case '40x80':
        return `Tubo Retangular Alumínio 1 ½" × 3" × ${t}mm`;
      case '40x20':
        return `Tubo Retangular Alumínio 1 ½" × ¾" × ${t}mm`;
      case 'u40x40':
        return `Perfil U Alumínio 1 ½" × 1 ½" × ${t}mm (Encaixe Longarina)`;
      case 'tele30x30':
        return `Tubo Telescópico Alumínio 1 ¼" × 1 ¼" × ${t}mm`;
    }
  }
  switch (kind) {
    case '40x40':
      return `Tubo Retangular Alumínio 40×40×${t}mm`;
    case '30x30':
      return `Tubo Retangular Alumínio 30×30×${t}mm`;
    case '40x80':
      return `Tubo Retangular Alumínio 40×80×${t}mm`;
    case '40x20':
      return `Tubo Retangular Alumínio 40×20×${t}mm`;
    case 'u40x40':
      return `Perfil U Alumínio 40×40×${t}mm (Encaixe Longarina)`;
    case 'tele30x30':
      return `Tubo Telescópico Alumínio 30×30×${t}mm`;
  }
}

export type AluminumColor = 'silver' | 'black';

export type MetalonColor = string;

export interface MetalonColorPreset {
  label: string;
  name: string;
  color: string;
}

export const METALON_COLOR_PRESETS: MetalonColorPreset[] = [
  { label: 'Preto', name: 'Preto Epóxi Fosco', color: '#1a1d20' },
  { label: 'Grafite', name: 'Grafite / Aço Natural', color: '#333b47' },
  { label: 'Cinza', name: 'Cinza Platina', color: '#64748b' },
  { label: 'Branco', name: 'Branco Epóxi', color: '#f8fafc' }
];

export function getMetalonColorLabel(color?: string): string {
  if (!color) return 'Grafite / Aço Natural';
  const found = METALON_COLOR_PRESETS.find(p => p.color.toLowerCase() === color.toLowerCase());
  return found ? found.name : color.toUpperCase();
}

export type ViewMode = 'project_config' | 'internal_boxes' | 'assembled' | 'bars_lineup' | 'cutting_plan' | 'technical_drawing' | 'electrical_planar' | 'module_wiring' | 'consumption' | 'hydraulic_planar' | 'weights' | 'purchases' | 'execution_plan' | 'tools' | 'guide_3d';
export type PartsGroupFilter = 'all' | 'metal' | 'wood' | 'upholstery' | 'pvc' | 'awning' | 'shower_tent' | 'cork' | 'air_conditioner' | 'trailer' | 'cutting';

export interface BarMeasurementData {
  name: string;
  category?: string;
  barLength?: number;
  barWidth?: number;
  barProfile?: string;
  cutAngle?: string;
  material?: string;
  quantity?: number;
  purpose?: string;
  level?: string;
  isCover?: boolean;
  isFabric?: boolean;
  isAwningPart?: boolean;
  isMetalonCap?: boolean;
  capProfileSize?: 30 | 40;
  isElectrical?: boolean;
  electricalType?: 'battery' | 'mppt' | 'b2b' | 'usina' | 'water' | 'panel';
  isAppliance?: boolean;
  applianceType?: 'stove' | 'fridge' | 'portapotti' | 'water_jug';
  isWeldBead?: boolean;
  weldType?: string;
  isCargoBox?: boolean;
  isCorkGasket?: boolean;
  barThickness?: number;
  thicknessMm?: number;
  weightText?: string;
  voltage?: string;
  capacity?: string;
  current?: string;
  power?: string;
  efficiency?: string;
  statusText?: string;
  features?: string[];
  connections?: string[];
}
