import { CutPieceInput, PlacedPiece, SheetPlan, CuttingResult } from '../../utils/cuttingOptimizer';

export type SheetStandard =
  | 'plywood_2440'
  | 'plywood_2200_1600'
  | 'plywood_2200_1100'
  | 'plywood_2500_1250'
  | 'plywood_1600_1100'
  | 'plywood_1220_1220'
  | 'mdf_2750'
  | 'foam_1900'
  | 'foam_2000'
  | 'fabric_roll'
  | 'barrote_6000'
  | 'barrote_3000'
  | 'barrote_2500'
  | 'barrote_2000'
  | 'custom';

export interface WoodCutGroupInput {
  key: string;
  label: string;
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  qty: number;
  material: string;
  woodMaterial?: string;
  isPerforated?: boolean;
  holeDiameterMm?: number;
  spacingMm?: number;
  exclusionZones?: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  moduleName?: string;
  partType?: string;
  isUpholstery?: boolean;
  hasCabinetCutout?: boolean;
  cutOutlineNorm?: Array<{ u: number; v: number }>;
}

export interface CuttingPlanPanelProps {
  woodCutGroups: WoodCutGroupInput[];
  selectedPieceKey?: string | null;
  onSelectPiece?: (pieceKey: string | null) => void;
  activeGroupKey?: string;
  onSelectGroupKey?: (key: string) => void;
}

export interface MaterialGroup {
  key: string;
  woodMaterial: string;
  thicknessMm: number;
  pieces: CutPieceInput[];
  totalPieces: number;
  isUpholstery?: boolean;
  isSolidWood?: boolean;
  isMetalBar?: boolean;
  barWidthMm?: number;
  totalLinearM?: number;
}
