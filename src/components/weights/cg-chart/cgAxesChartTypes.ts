import { InstalledWeightItem, WeightBalanceSummary, WeightCategory } from '../../../utils/weightCalculator';
import { getInternalLayoutPlanMm, InternalBoxPlanRectMm } from '../../../utils/furnitureWeightCalculator';

export const CATEGORY_STYLE: Record<WeightCategory, { label: string; color: string; icon: string }> = {
  roof: { label: 'Teto & Rack', color: '#f59e0b', icon: '🏗️' },
  furniture: { label: 'Móveis', color: '#38bdf8', icon: '🗄️' },
  electrical: { label: 'Elétrica', color: '#10b981', icon: '⚡' },
  appliances: { label: 'Eletros', color: '#a78bfa', icon: '❄️' },
  water: { label: 'Água', color: '#06b6d4', icon: '💧' },
  occupants: { label: 'Ocupantes', color: '#ec4899', icon: '👥' },
  cabin_cargo: { label: 'Interior', color: '#f97316', icon: '🚐' },
  hitch: { label: 'Engate & Reboque', color: '#f59e0b', icon: '🪝' },
};

export const ALL_CATEGORIES: WeightCategory[] = [
  'roof',
  'furniture',
  'electrical',
  'appliances',
  'water',
  'occupants',
  'cabin_cargo',
  'hitch',
];

export const VEHICLE_BASE_CG = { x: 0.0, y: 0.62, z: 0.12, massKg: 1250 };

export function getItemDotRadius(weightKg: number): number {
  return Math.max(4.2, Math.min(12.5, 3.6 + Math.sqrt(Math.max(0.1, weightKg)) * 0.9));
}

export function computeItemDeltaYMm(
  item: InstalledWeightItem,
  activeTotalKg: number,
  combinedYM: number
): number {
  if (!item.coords || item.totalWeightKg <= 0) return 0;
  const totalMass = VEHICLE_BASE_CG.massKg + activeTotalKg;
  const massWithout = Math.max(1, totalMass - item.totalWeightKg);
  const yWithout = (totalMass * combinedYM - item.totalWeightKg * item.coords.y) / massWithout;
  return Math.round((combinedYM - yWithout) * 1000);
}

export type ActiveCgView = 'side' | 'top' | 'front' | 'summary';

export interface CgCoordsPoint {
  xMm: number;
  yMm: number;
  zMm: number;
  xM: number;
  yM: number;
  zM: number;
}

export interface CgChartViewProps {
  combined: CgCoordsPoint;
  payload: CgCoordsPoint;
  cg: WeightBalanceSummary['cg'];
  roofSharePct?: number;
  plotItems?: InstalledWeightItem[];
  furnitureBoxes?: InternalBoxPlanRectMm[];
  furniturePlan?: ReturnType<typeof getInternalLayoutPlanMm> | null;
  showVehicleBaseCg?: boolean;
  selectedCabinItemId?: string | null;
  activeInspectedId?: string | null;
  onHoverItem?: (id: string | null) => void;
  onSelectItem?: (id: string) => void;
  onClickPlace?: (zMm: number, secondMm: number) => void;
}
