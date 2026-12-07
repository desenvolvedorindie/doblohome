import * as THREE from 'three';

export interface LineupItem {
  sourceMesh: THREE.Mesh | null;
  type: 'metal' | 'wood' | 'upholstery' | 'pvc' | 'awning' | 'cork' | 'air_conditioner' | 'trailer';
  length: number;
  width: number;
  thickness: number;
  thicknessMm: number;
  woodMaterial?: string;
  moduleName?: string;
  area: number;
  name: string;
  profileSpec: string;
  material: string;
  isPerforated?: boolean;
  hasCabinetExclusion?: boolean;
  hasCabinetCutout?: boolean;
  isUpholstery?: boolean;
  isFabric?: boolean;
  isWedge?: boolean;
  isCornerPatch?: boolean;
  isHexFan?: boolean;
  narrowWidth?: number;
  fanRadius?: number;
  awningArmIndex?: number;
  isAwningEyelet?: boolean;
  pvcFittingType?: 'elbow_90' | 'tee_90' | 'cap' | 'pipe';
  isMetalonCap?: boolean;
  capProfileSize?: 30 | 40;
  isAcmSheet?: boolean;
  trailerPartKind?: 'steel_bar' | 'round_steel' | 'galv_plate' | 'wheel' | 'fender' | 'leaf_spring' | 'hitch' | 'ring' | 'light';
  colorHex?: number;
}

export interface LineupRowGroup {
  key: string;
  type: 'metal' | 'wood' | 'upholstery' | 'pvc' | 'awning' | 'cork' | 'air_conditioner' | 'trailer';
  title: string;
  subtitle: string;
  woodMaterial?: string;
  moduleName?: string;
  thicknessMm?: number;
  profileSpec?: string;
  colorHex: number;
  items: LineupItem[];
}
