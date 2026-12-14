import * as THREE from 'three';
import {
  SlideDirection,
  SlideRailType,
  RackJointType,
  PanelOrientation,
  StructureMaterial,
  AluminumColor,
  SteelProfileUnit,
  getProfileDimM,
  StackLevels,
  CargoBoxConfig,
  WaterTankConfig,
  AwningConfig,
  ShowerTentConfig,
  StarlinkMiniConfig,
  DEFAULT_STARLINK_MINI_CONFIG,
  RackLayerMask
} from '../types';
import { CargoBoxSystem } from './CargoBox';
import { MotionPlan, TrayDimensions } from './SolarTrayBuilder';
import { AwningSystem } from './AwningSystem';
import { ShowerTentSystem } from './ShowerTentSystem';
import { StarlinkMiniSystem } from './StarlinkMiniSystem';
import { MaterialLibrary } from './Materials';
import { WeldBeadBuilder } from './WeldBead';
import {
  DEFAULT_PANEL_SPECS,
  DEFAULT_CARGO_BOX_CONFIG,
  DEFAULT_WATER_TANK_CONFIG,
  DEFAULT_AWNING_CONFIG,
  DEFAULT_SHOWER_TENT_CONFIG,
  DEFAULT_LEVEL1_CONFIG,
  DEFAULT_LEVEL2_CONFIG,
  DEFAULT_LEVEL3_CONFIG,
  MIN_RACK_WIDTH_M
} from './solar/SolarDefaults';
import { SolarKinematics } from './solar/SolarKinematics';
import { SolarEnergyCalculator } from './solar/SolarEnergyCalculator';
import { SolarAssemblyBuilder } from './solar/SolarAssemblyBuilder';
import { SolarGroupManager } from './solar/SolarGroupManager';

/**
 * Sistema Mecânico do Rack Solar Retrátil para Fiat Doblò
 * Orquestrador principal da cena 3D dos painéis solares, subchassi, baú e cinemática.
 */
export class SolarSystem {
  scene: THREE.Scene;
  group: THREE.Group;
  RACK_OFFSET_Z: number;
  BASE_Y: number;
  BASE_PROFILE_H: number;
  TRAY_PROFILE_H: number;
  DRAWER_STAGE_H: number;
  GAP_THERMAL: number;
  Y_LEVEL1_LOWER: number;
  Y_LEVEL1_UPPER: number;
  Y_LEVEL2: number;
  Y_LEVEL2_LOWER: number = 0;
  Y_LEVEL2_UPPER: number = 0;
  Y_LEVEL3: number = 0;
  UPPER_TRAY_Y: number = 0;
  PANEL_SPECS: typeof DEFAULT_PANEL_SPECS;

  stackLevels: StackLevels;
  level1: { panels: number; slideDirection: SlideDirection; orientation: PanelOrientation; subLevels?: boolean };
  level2: { panels: number; slideDirection: SlideDirection; orientation: PanelOrientation; subLevels?: boolean };
  level3: { panels: number; slideDirection: SlideDirection; orientation: PanelOrientation };
  expansionProgress: number;
  explodedProgress: number;
  structureMaterial: StructureMaterial;
  steelProfileUnit: SteelProfileUnit;
  aluminumColor: AluminumColor;
  metalonColor: string;
  metalonWallThickness: number;
  metalonThickness40: number;
  metalonThickness30: number;
  panelSpacingMm: number = 1.0;
  panelFrameGapMm: number = 1.0;
  panelsVisible: boolean = true;
  cargoBoxVisible: boolean = true;
  waterTankVisible: boolean = true;
  baseRackVisible: boolean = true;
  traysVisible: boolean = true;
  railsVisible: boolean = true;
  awningVisible: boolean = true;
  corkVisible: boolean = true;
  slideRailType: SlideRailType = 'window_profile';
  rackJointType: RackJointType = 'welded';
  showDimensions: boolean;
  showCableChain: boolean;
  upperTransparent: boolean;

  cargoBoxConfig: CargoBoxConfig;
  cargoBoxSystem: CargoBoxSystem;
  solarSuperstructureGroup: THREE.Group;
  waterTankConfig: WaterTankConfig;
  waterTankGroup: THREE.Group;
  awningConfig: AwningConfig;
  awningSystem: AwningSystem;
  showerTentConfig: ShowerTentConfig;
  showerTentSystem: ShowerTentSystem;
  starlinkMiniConfig: StarlinkMiniConfig;
  starlinkMiniSystem: StarlinkMiniSystem;

  fixedFrameGroup: THREE.Group;
  upperLayerGroup: THREE.Group;
  slidingLayerGroup1: THREE.Group;
  slidingLayerGroup2: THREE.Group;
  slidingLayerGroup3: THREE.Group;
  intermediateRailsGroup1: THREE.Group;
  intermediateRailsGroup2: THREE.Group;
  intermediateRailsGroup3: THREE.Group;
  intermediateRailsGroup4: THREE.Group;
  upperLayerGroup2: THREE.Group;
  slidingLayerGroup4: THREE.Group;
  intermediateRailsGroup5: THREE.Group;
  intermediateRailsGroup6: THREE.Group;
  dimensionsGroup: THREE.Group;
  technicalTopGroup!: THREE.Group;
  technicalFrontGroup!: THREE.Group;
  technicalSideGroup!: THREE.Group;
  cableChainGroup: THREE.Group;
  batteryGroup: THREE.Group;
  weldGussetsGroup: THREE.Group;
  aluminumBracketsGroup: THREE.Group;
  mpptGroup: THREE.Group;
  b2bGroup: THREE.Group;
  usinaGroup: THREE.Group;
  assignedElectronics: Set<string> = new Set();
  slidingLayers: THREE.Group[];
  rackMeshes: THREE.Mesh[];
  rackLayerMask: RackLayerMask = 'all';
  currentTrayDims?: TrayDimensions;
  groupOffsetZ: number = -1.20;
  groupOffsetY: number = -0.14;

  level1Motion?: MotionPlan;
  level2Motion?: MotionPlan;
  level3Motion?: MotionPlan;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = "SolarSystem";
    this.group.position.z = -1.20;
    this.group.position.y = -0.14;
    this.scene.add(this.group);

    this.RACK_OFFSET_Z = +0.40;
    this.BASE_Y = 1.995; // Alinhado com a longarina Ø32mm da Doblò (1.855m no mundo c/ offsetY = -0.14m) para encaixe do Perfil U
    this.BASE_PROFILE_H = 0.040;
    this.TRAY_PROFILE_H = 0.030;
    this.DRAWER_STAGE_H = 0.060;
    this.GAP_THERMAL = 0.035;

    this.cargoBoxConfig = { ...DEFAULT_CARGO_BOX_CONFIG };
    this.waterTankConfig = { ...DEFAULT_WATER_TANK_CONFIG };
    this.awningConfig = { ...DEFAULT_AWNING_CONFIG };
    this.showerTentConfig = { ...DEFAULT_SHOWER_TENT_CONFIG };
    this.starlinkMiniConfig = { ...DEFAULT_STARLINK_MINI_CONFIG };
    this.PANEL_SPECS = { ...DEFAULT_PANEL_SPECS };

    const curBaseY = this.currentBaseY;
    const yLevel1 = curBaseY + 0.040;
    this.Y_LEVEL1_LOWER = yLevel1;
    this.Y_LEVEL1_UPPER = yLevel1;
    this.Y_LEVEL2 = yLevel1 + 0.065;
    this.Y_LEVEL2_LOWER = this.Y_LEVEL2;
    this.Y_LEVEL2_UPPER = this.Y_LEVEL2;

    this.stackLevels = 2;
    this.level1 = { ...DEFAULT_LEVEL1_CONFIG };
    this.level2 = { ...DEFAULT_LEVEL2_CONFIG };
    this.level3 = { ...DEFAULT_LEVEL3_CONFIG };

    this.expansionProgress = 0.0;
    this.explodedProgress = 0.0;
    this.structureMaterial = 'aluminum';
    this.steelProfileUnit = 'mm';
    this.aluminumColor = 'silver';
    this.metalonColor = '#333b47';
    this.metalonWallThickness = 1.5;
    this.metalonThickness40 = 2.0;
    this.metalonThickness30 = 1.5;
    this.showDimensions = true;
    this.showCableChain = false;
    this.upperTransparent = false;

    SolarGroupManager.createGroups(this);

    this.cargoBoxSystem = new CargoBoxSystem(
      this.cargoBoxConfig,
      this.BASE_Y,
      this.RACK_OFFSET_Z,
      this.structureMaterial,
      this.aluminumColor,
      this.steelProfileUnit,
      this.waterTankConfig.enabled,
      this.waterTankConfig.diameterMm,
      this.metalonThickness40,
      this.metalonThickness30,
      this.waterTankConfig.connectionPosition || 'front',
      this.waterTankConfig.pipePlacement || 'inside'
    );
    this.group.add(this.cargoBoxSystem.group);

    const initialRackW = (this.cargoBoxConfig && this.cargoBoxConfig.enabled && this.cargoBoxSystem)
      ? this.cargoBoxSystem.subchassisWidth
      : MIN_RACK_WIDTH_M;
    const initialRackL = (this.cargoBoxConfig && this.cargoBoxConfig.enabled && this.cargoBoxSystem)
      ? this.cargoBoxSystem.subchassisLength
      : 1.955;
    this.awningSystem = new AwningSystem(
      this.awningConfig,
      this.BASE_Y,
      this.RACK_OFFSET_Z,
      initialRackW,
      initialRackL
    );
    this.group.add(this.awningSystem.group);

    this.showerTentSystem = new ShowerTentSystem(
      this.showerTentConfig,
      this.awningConfig.side,
      this.BASE_Y,
      this.RACK_OFFSET_Z,
      initialRackW,
      initialRackL
    );
    this.group.add(this.showerTentSystem.group);

    this.starlinkMiniSystem = new StarlinkMiniSystem(
      this.starlinkMiniConfig,
      this.BASE_Y,
      this.RACK_OFFSET_Z,
      initialRackW,
      initialRackL
    );
    this.starlinkMiniSystem.groupOffsetY = this.group.position.y;
    this.starlinkMiniSystem.groupOffsetZ = this.group.position.z;
    this.starlinkMiniSystem.build();
    this.group.add(this.starlinkMiniSystem.group);

    this.buildSystem();
  }

  get currentBaseY(): number {
    if (this.cargoBoxConfig && this.cargoBoxConfig.enabled) {
      const boxH = (this.cargoBoxConfig.height || 330) / 1000;
      const isTelescopic = (this.cargoBoxConfig.isTelescopic !== false);
      const maxLiftM = isTelescopic ? Math.max(0.06, boxH - 0.10) : 0;
      const liftM = isTelescopic ? Math.min(maxLiftM, Math.max(0, (this.cargoBoxConfig.verticalLiftMm || 0) / 1000)) : 0;
      return this.BASE_Y + this.BASE_PROFILE_H / 2 + boxH + 0.015 - 0.040 + this.BASE_PROFILE_H / 2 + liftM;
    }
    return this.BASE_Y;
  }

  get panelsPerLevel(): number {
    return this.level1 ? this.level1.panels : 2;
  }

  setStackLevels(levels: any) {
    const l = parseInt(levels, 10);
    if (l === 1 || l === 2 || l === 3) {
      this.stackLevels = l as StackLevels;
      this.buildSystem();
    }
  }

  setLevel1Panels(count: any) {
    const c = parseInt(count, 10);
    if ([1, 2, 3, 4].includes(c)) {
      this.level1.panels = c;
      this.buildSystem();
    }
  }

  setLevel1Direction(direction: any) {
    if (['longitudinal', 'lateral', 'fixed', 'rear_only', 'front_only'].includes(direction)) {
      this.level1.slideDirection = direction;
      this.buildSystem();
    }
  }

  setLevel1Orientation(orientation: any) {
    if (['longitudinal', 'transverse'].includes(orientation)) {
      this.level1.orientation = orientation;
      this.buildSystem();
    }
  }

  setLevel1SubLevels(subLevels: boolean) {
    this.level1.subLevels = Boolean(subLevels);
    this.buildSystem();
  }

  getLevel1SubLevels(): boolean {
    return Boolean(this.level1?.subLevels);
  }

  setLevel2Panels(count: any) {
    const c = parseInt(count, 10);
    if ([1, 2, 3, 4].includes(c)) {
      this.level2.panels = c;
      this.buildSystem();
    }
  }

  setLevel2Direction(direction: any) {
    if (['longitudinal', 'lateral', 'fixed', 'rear_only', 'front_only'].includes(direction)) {
      this.level2.slideDirection = direction;
      this.buildSystem();
    }
  }

  setLevel2Orientation(orientation: any) {
    if (['longitudinal', 'transverse'].includes(orientation)) {
      this.level2.orientation = orientation;
      this.buildSystem();
    }
  }

  setLevel2SubLevels(subLevels: boolean) {
    this.level2.subLevels = Boolean(subLevels);
    this.buildSystem();
  }

  getLevel2SubLevels(): boolean {
    return Boolean(this.level2?.subLevels);
  }

  setLevel3Panels(count: any) {
    const c = parseInt(count, 10);
    if ([1, 2, 3, 4].includes(c)) {
      this.level3.panels = c;
      this.buildSystem();
    }
  }

  setLevel3Direction(direction: any) {
    if (['longitudinal', 'lateral', 'fixed', 'rear_only', 'front_only'].includes(direction)) {
      this.level3.slideDirection = direction;
      this.buildSystem();
    }
  }

  setLevel3Orientation(orientation: any) {
    if (['longitudinal', 'transverse'].includes(orientation)) {
      this.level3.orientation = orientation;
      this.buildSystem();
    }
  }

  setStructureMaterial(type: any) {
    if (['aluminum', 'aluminum_tube', 'steel'].includes(type)) {
      this.structureMaterial = type;
      this.buildSystem();
    }
  }

  setSlideRailType(type: SlideRailType) {
    if (type === 'window_profile' || type === 'three_bolts' || type === 'heavy_duty') {
      this.slideRailType = type;
      this.buildSystem();
    }
  }

  setRackJointType(type: RackJointType) {
    if (type === 'welded' || type === 'aluminum_corner_bracket') {
      this.rackJointType = type;
      this.buildSystem();
    }
  }

  setSteelProfileUnit(unit: SteelProfileUnit) {
    if (['mm', 'inch'].includes(unit)) {
      this.steelProfileUnit = unit;
      this.BASE_PROFILE_H = getProfileDimM(40, unit);
      this.TRAY_PROFILE_H = getProfileDimM(30, unit);
      this.buildSystem();
    }
  }

  setAluminumColor(color: any) {
    if (['silver', 'black'].includes(color)) {
      this.aluminumColor = color;
      if (this.structureMaterial === 'aluminum' || this.structureMaterial === 'aluminum_tube') {
        this.buildSystem();
      }
    }
  }

  setMetalonColor(color: string) {
    this.metalonColor = color;
    if (MaterialLibrary.materials.weldedSteelMetalon) {
      MaterialLibrary.materials.weldedSteelMetalon.color = new THREE.Color(color);
      MaterialLibrary.materials.weldedSteelMetalon.needsUpdate = true;
    }
  }

  setMetalonThickness(thickness40: number, thickness30?: number) {
    this.metalonThickness40 = thickness40;
    if (thickness30 !== undefined) {
      this.metalonThickness30 = thickness30;
    }
    if (this.cargoBoxSystem) {
      this.cargoBoxSystem.metalonThickness40 = this.metalonThickness40;
      this.cargoBoxSystem.metalonThickness30 = this.metalonThickness30;
    }
    this.buildSystem();
  }

  setPanelSpecs(specs: Partial<typeof this.PANEL_SPECS>) {
    this.PANEL_SPECS = { ...this.PANEL_SPECS, ...specs };
    this.buildSystem();
  }

  /** Ajusta o espaçamento entre placas e a folga entre placas e estrutura (em mm) */
  setPanelSpacing(spacingMm: number, frameGapMm?: number) {
    if (typeof spacingMm === 'number') this.panelSpacingMm = Math.max(0, spacingMm);
    if (typeof frameGapMm === 'number') this.panelFrameGapMm = Math.max(0, frameGapMm);
    this.buildSystem();
  }

  /** Mostra / oculta todos os painéis solares instalados nas bandejas */
  setPanelsVisible(visible: boolean) {
    this.panelsVisible = visible;
    this.group.traverse((obj: any) => {
      if (obj.userData?.isPanel || obj.userData?.isSolarPanel) {
        obj.visible = visible;
      }
    });
  }

  getPanelsVisible(): boolean {
    return this.panelsVisible;
  }

  /** Mostra / oculta a carcaça do baú de teto aerodinâmico */
  setCargoBoxVisible(visible: boolean) {
    this.cargoBoxVisible = visible;
    if (this.cargoBoxSystem) {
      if (this.cargoBoxSystem.boxGroup) this.cargoBoxSystem.boxGroup.visible = visible;
      if (this.cargoBoxSystem.boxLidGroup) this.cargoBoxSystem.boxLidGroup.visible = visible;
    }
  }

  getCargoBoxVisible(): boolean {
    return this.cargoBoxVisible;
  }

  /** Mostra / oculta a tubulação e reservatório de água em PVC */
  setWaterTankVisible(visible: boolean) {
    this.waterTankVisible = visible;
    if (this.waterTankGroup) {
      this.waterTankGroup.visible = visible;
    }
  }

  getWaterTankVisible(): boolean {
    return this.waterTankVisible;
  }

  /** Mostra / oculta a estrutura fixa do rack base, travessas e subchassi */
  setBaseRackVisible(visible: boolean) {
    this.baseRackVisible = visible;
    if (this.fixedFrameGroup) {
      this.fixedFrameGroup.visible = visible;
    }
    if (this.aluminumBracketsGroup) {
      this.aluminumBracketsGroup.visible = visible;
    }
    if (this.cargoBoxSystem?.subchassisGroup) {
      this.cargoBoxSystem.subchassisGroup.visible = visible;
    }
  }

  getBaseRackVisible(): boolean {
    return this.baseRackVisible;
  }

  /** Mostra / oculta as bandejas solares móveis e berço de topo (Níveis 1 e 2) */
  setTraysVisible(visible: boolean) {
    this.traysVisible = visible;
    const groups = [
      this.upperLayerGroup,
      this.slidingLayerGroup1,
      this.slidingLayerGroup2,
      this.slidingLayerGroup3,
      this.intermediateRailsGroup1,
      this.intermediateRailsGroup2,
      this.intermediateRailsGroup3,
      this.intermediateRailsGroup4,
      this.upperLayerGroup2,
      this.slidingLayerGroup4,
      this.intermediateRailsGroup5,
      this.intermediateRailsGroup6
    ];
    groups.forEach(g => {
      if (g) g.visible = visible;
    });
  }

  getTraysVisible(): boolean {
    return this.traysVisible;
  }

  /** Mostra / oculta a estrutura e tecido do toldo retrátil */
  setAwningVisible(visible: boolean) {
    this.awningVisible = visible;
    if (this.awningSystem?.group) {
      this.awningSystem.group.visible = visible;
    }
  }

  getAwningVisible(): boolean {
    return this.awningVisible;
  }

  /** Mostra / oculta os filetes de vedação e amortecimento em cortiça emborrachada */
  setCorkVisible(visible: boolean) {
    this.corkVisible = visible;
    this.group.traverse((obj: any) => {
      if (obj.userData?.isCorkGasket) {
        obj.visible = visible;
      }
    });
  }

  getCorkVisible(): boolean {
    return this.corkVisible;
  }

  /** Mostra / oculta todos os trilhos, guias telescópicas, calhas e corrediças da estrutura */
  setRailsVisible(visible: boolean) {
    this.railsVisible = visible;
    this.group.traverse((obj: any) => {
      // Os parafusos guia pertencem à bandeja móvel (fixados nas longarinas da gaveta),
      // portanto não devem ser ocultados ao desativar trilhos/guias da estrutura base.
      if (
        obj.userData?.isBoltGuide ||
        obj.userData?.isThreeBoltsSlide ||
        obj.userData?.isGuideBolt
      ) {
        return;
      }

      if (
        obj.userData?.isTelescopicRail ||
        obj.userData?.isRailGuide ||
        obj.userData?.isRailIntermediate ||
        obj.userData?.isRailRunner ||
        obj.userData?.isRailStopper ||
        obj.userData?.isWindowRail ||
        obj.userData?.isHeavyDutySlide ||
        obj.userData?.isThinGuideBar ||
        obj.userData?.isWindowRunner ||
        obj.userData?.isRoller ||
        obj.userData?.isBallBearingStrip
      ) {
        obj.visible = visible;
      }
    });
    if (this.intermediateRailsGroup1) {
      if (!visible) this.intermediateRailsGroup1.visible = false;
      else if (this.traysVisible) this.intermediateRailsGroup1.visible = true;
    }
    if (this.intermediateRailsGroup2) {
      if (!visible) this.intermediateRailsGroup2.visible = false;
      else if (this.traysVisible) this.intermediateRailsGroup2.visible = true;
    }
    if (this.intermediateRailsGroup3) {
      if (!visible) this.intermediateRailsGroup3.visible = false;
      else if (this.traysVisible) this.intermediateRailsGroup3.visible = true;
    }
    if (this.intermediateRailsGroup4) {
      if (!visible) this.intermediateRailsGroup4.visible = false;
      else if (this.traysVisible) this.intermediateRailsGroup4.visible = true;
    }
    [this.intermediateRailsGroup5, this.intermediateRailsGroup6].forEach((g) => {
      if (!g) return;
      if (!visible) g.visible = false;
      else if (this.traysVisible) g.visible = true;
    });
  }

  getRailsVisible(): boolean {
    return this.railsVisible;
  }

  setCableChainVisible(visible: boolean) {
    this.showCableChain = visible;
    this.cableChainGroup.visible = visible;
  }

  setDimensionsVisible(visible: boolean) {
    this.showDimensions = visible;
    this.dimensionsGroup.visible = visible;
  }

  /** Mostra / oculta todos os cordões de solda (rack base, bandejas e baú) */
  setWeldBeadsVisible(visible: boolean) {
    WeldBeadBuilder.beadsVisible = visible;
    WeldBeadBuilder.applyVisibility(this.group, visible);
  }

  getWeldBeadsVisible(): boolean {
    return WeldBeadBuilder.beadsVisible;
  }

  setUpperTransparency(transparent: boolean) {
    this.upperTransparent = transparent;
    this.upperLayerGroup.traverse((child: any) => {
      if (child.isMesh && child.material) {
        if (transparent) {
          if (!child.userData.origMaterial) {
            child.userData.origMaterial = child.material;
          }
          child.material = MaterialLibrary.materials.transparentGhost;
        } else if (child.userData.origMaterial) {
          child.material = child.userData.origMaterial;
        }
      }
    });
  }

  setGroupOffsetZ(z: number) {
    this.groupOffsetZ = z;
    this.group.position.z = z;
    if (!this.cargoBoxConfig?.enabled) {
      this.buildSystem();
    }
    if (this.starlinkMiniSystem) {
      this.starlinkMiniSystem.groupOffsetZ = z;
      this.starlinkMiniSystem.build();
    }
  }

  setGroupOffsetY(y: number) {
    this.groupOffsetY = y;
    this.group.position.y = y;
    if (this.starlinkMiniSystem) {
      this.starlinkMiniSystem.groupOffsetY = y;
      this.starlinkMiniSystem.build();
    }
  }

  setCargoBox(config: Partial<CargoBoxConfig>) {
    this.cargoBoxConfig = { ...this.cargoBoxConfig, ...config };
    const isTelescopic = (this.cargoBoxConfig.isTelescopic !== false);
    if (!isTelescopic) {
      this.cargoBoxConfig.verticalLiftMm = 0;
    } else {
      const maxLiftMm = Math.max(60, Math.floor(((this.cargoBoxConfig.height || 330) - 100) / 10) * 10);
      if ((this.cargoBoxConfig.verticalLiftMm || 0) > maxLiftMm) {
        this.cargoBoxConfig.verticalLiftMm = maxLiftMm;
      }
    }
    this.buildSystem();
  }

  setCargoBoxTelescopic(isTelescopic: boolean) {
    this.cargoBoxConfig.isTelescopic = isTelescopic;
    if (!isTelescopic) {
      this.cargoBoxConfig.verticalLiftMm = 0;
    }
    this.buildSystem();
  }

  setCargoBoxVerticalLift(liftMm: number) {
    const isTelescopic = (this.cargoBoxConfig.isTelescopic !== false);
    if (!isTelescopic) {
      this.cargoBoxConfig.verticalLiftMm = 0;
    } else {
      const maxLiftMm = Math.max(60, Math.floor(((this.cargoBoxConfig.height || 330) - 100) / 10) * 10);
      this.cargoBoxConfig.verticalLiftMm = Math.max(0, Math.min(maxLiftMm, liftMm));
    }
    this.buildSystem();
  }

  setCargoBoxEnabled(enabled: boolean) {
    this.cargoBoxConfig.enabled = enabled;
    this.buildSystem();
  }

  setCargoBoxDimensions(length: number, width: number, height: number) {
    this.cargoBoxConfig.length = length;
    this.cargoBoxConfig.width = width;
    this.cargoBoxConfig.height = height;
    this.buildSystem();
  }

  setCargoBoxHingeSide(side: 'driver' | 'passenger') {
    this.cargoBoxConfig.hingeSide = side;
    this.buildSystem();
  }

  setTiltAngle(angleDeg: number) {
    this.cargoBoxConfig.tiltAngle = angleDeg;
    if (this.cargoBoxSystem) {
      this.cargoBoxSystem.setTiltAngle(angleDeg);
    }
  }

  setBoxLidAngle(angleDeg: number) {
    this.cargoBoxConfig.lidAngle = angleDeg;
    if (this.cargoBoxSystem) {
      this.cargoBoxSystem.setLidAngle(angleDeg);
    }
  }

  setWaterTank(config: Partial<WaterTankConfig>) {
    this.waterTankConfig = { ...this.waterTankConfig, ...config };
    this.buildSystem();
  }

  setAwningConfig(config: Partial<AwningConfig>) {
    this.awningConfig = { ...this.awningConfig, ...config };
    if (this.awningSystem) {
      const rackW = (this.cargoBoxConfig && this.cargoBoxConfig.enabled && this.cargoBoxSystem)
        ? this.cargoBoxSystem.subchassisWidth
        : MIN_RACK_WIDTH_M;
      const rackL = (this.cargoBoxConfig && this.cargoBoxConfig.enabled && this.cargoBoxSystem)
        ? this.cargoBoxSystem.subchassisLength
        : 1.80;
      this.awningSystem.baseY = this.BASE_Y;
      this.awningSystem.rackOffsetZ = this.RACK_OFFSET_Z;
      this.awningSystem.rackWidth = rackW;
      this.awningSystem.rackLength = rackL;
      this.awningSystem.setConfig(this.awningConfig);
    }
    if (this.showerTentSystem) {
      this.showerTentSystem.setConfig(this.showerTentConfig, this.awningConfig.side);
    }
  }

  setShowerTentConfig(config: Partial<ShowerTentConfig>) {
    this.showerTentConfig = { ...this.showerTentConfig, ...config };
    if (this.showerTentSystem) {
      const rackW = (this.cargoBoxConfig && this.cargoBoxConfig.enabled && this.cargoBoxSystem)
        ? this.cargoBoxSystem.subchassisWidth
        : MIN_RACK_WIDTH_M;
      const rackL = (this.cargoBoxConfig && this.cargoBoxConfig.enabled && this.cargoBoxSystem)
        ? this.cargoBoxSystem.subchassisLength
        : 1.80;
      this.showerTentSystem.baseY = this.BASE_Y;
      this.showerTentSystem.rackOffsetZ = this.RACK_OFFSET_Z;
      this.showerTentSystem.rackWidth = rackW;
      this.showerTentSystem.rackLength = rackL;
      this.showerTentSystem.setConfig(this.showerTentConfig, this.awningConfig.side);
    }
  }

  setStarlinkMiniConfig(config: Partial<StarlinkMiniConfig>) {
    this.starlinkMiniConfig = { ...this.starlinkMiniConfig, ...config };
    if (this.starlinkMiniSystem) {
      const rackW = (this.cargoBoxConfig && this.cargoBoxConfig.enabled && this.cargoBoxSystem)
        ? this.cargoBoxSystem.subchassisWidth
        : MIN_RACK_WIDTH_M;
      const rackL = (this.cargoBoxConfig && this.cargoBoxConfig.enabled && this.cargoBoxSystem)
        ? this.cargoBoxSystem.subchassisLength
        : 1.955;
      this.starlinkMiniSystem.baseY = this.BASE_Y;
      this.starlinkMiniSystem.rackOffsetZ = this.RACK_OFFSET_Z;
      this.starlinkMiniSystem.rackWidth = rackW;
      this.starlinkMiniSystem.rackLength = rackL;
      this.starlinkMiniSystem.groupOffsetY = this.group.position.y;
      this.starlinkMiniSystem.groupOffsetZ = this.group.position.z;
      this.starlinkMiniSystem.setConfig(this.starlinkMiniConfig);
    }
  }

  setAssignedElectronics(assigned: Set<string>) {
    let changed = false;
    if (this.assignedElectronics.size !== assigned.size) {
      changed = true;
    } else {
      for (const id of assigned) {
        if (!this.assignedElectronics.has(id)) {
          changed = true;
          break;
        }
      }
    }
    if (changed) {
      this.assignedElectronics = new Set(assigned);
      this.buildSystem();
    }
  }

  buildSystem() {
    SolarAssemblyBuilder.build(this);
    if (!this.panelsVisible) {
      this.setPanelsVisible(false);
    }
    if (!this.cargoBoxVisible) {
      this.setCargoBoxVisible(false);
    }
    if (!this.waterTankVisible) {
      this.setWaterTankVisible(false);
    }
    if (!this.baseRackVisible) {
      this.setBaseRackVisible(false);
    }
    if (!this.traysVisible) {
      this.setTraysVisible(false);
    }
    if (!this.awningVisible) {
      this.setAwningVisible(false);
    }
    if (!this.corkVisible) {
      this.setCorkVisible(false);
    }
    if (!this.railsVisible) {
      this.setRailsVisible(false);
    }
  }

  updateExpansion(progress: number) {
    this.expansionProgress = Math.max(0.0, Math.min(1.0, progress));

    SolarKinematics.applyLevelMotion(
      this.level1,
      this.level1Motion,
      this.slidingLayerGroup1,
      this.slidingLayerGroup2,
      this.intermediateRailsGroup1,
      this.intermediateRailsGroup2,
      this.expansionProgress
    );

    if (this.stackLevels >= 3) {
      SolarKinematics.applyLevelMotion(
        this.level3,
        this.level3Motion,
        this.upperLayerGroup2,
        this.slidingLayerGroup4,
        this.intermediateRailsGroup5,
        this.intermediateRailsGroup6,
        this.expansionProgress
      );
    } else {
      if (this.upperLayerGroup2) this.upperLayerGroup2.position.set(0, 0, 0);
      if (this.slidingLayerGroup4) this.slidingLayerGroup4.position.set(0, 0, 0);
      if (this.intermediateRailsGroup5) this.intermediateRailsGroup5.position.set(0, 0, 0);
      if (this.intermediateRailsGroup6) this.intermediateRailsGroup6.position.set(0, 0, 0);
    }

    if (this.stackLevels >= 2) {
      SolarKinematics.applyLevelMotion(
        this.level2,
        this.level2Motion,
        this.upperLayerGroup,
        this.slidingLayerGroup3,
        this.intermediateRailsGroup3,
        this.intermediateRailsGroup4,
        this.expansionProgress
      );
    } else {
      if (this.upperLayerGroup) this.upperLayerGroup.position.set(0, 0, 0);
      if (this.slidingLayerGroup3) this.slidingLayerGroup3.position.set(0, 0, 0);
      if (this.intermediateRailsGroup3) this.intermediateRailsGroup3.position.set(0, 0, 0);
      if (this.intermediateRailsGroup4) this.intermediateRailsGroup4.position.set(0, 0, 0);
    }
  }

  updateExploded(progress: number) {
    this.explodedProgress = Math.max(0.0, Math.min(1.0, progress));
    SolarKinematics.updateExploded(this.explodedProgress, {
      upperLayerGroup: this.upperLayerGroup,
      slidingLayerGroup3: this.slidingLayerGroup3,
      intermediateRailsGroup3: this.intermediateRailsGroup3,
      intermediateRailsGroup4: this.intermediateRailsGroup4,
      slidingLayerGroup1: this.slidingLayerGroup1,
      intermediateRailsGroup1: this.intermediateRailsGroup1,
      slidingLayerGroup2: this.slidingLayerGroup2,
      intermediateRailsGroup2: this.intermediateRailsGroup2,
      upperLayerGroup2: this.upperLayerGroup2,
      slidingLayerGroup4: this.slidingLayerGroup4,
      intermediateRailsGroup5: this.intermediateRailsGroup5,
      intermediateRailsGroup6: this.intermediateRailsGroup6
    });
  }

  getEnergyStats() {
    return SolarEnergyCalculator.calculate({
      level1: this.level1,
      level2: this.level2,
      level3: this.level3,
      stackLevels: this.stackLevels,
      expansionProgress: this.expansionProgress,
      structureMaterial: this.structureMaterial,
      steelProfileUnit: this.steelProfileUnit,
      panelSpecs: this.PANEL_SPECS
    });
  }

  getCargoBoxEngineeringSpecs() {
    if (!this.cargoBoxSystem) return null;
    const stats = this.getEnergyStats();
    return this.cargoBoxSystem.calculateEngineeringSpecs(parseFloat(stats.weightTotal));
  }

  clearGroup(grp: THREE.Group) {
    SolarGroupManager.clearGroup(grp);
  }

  setRackLayerMask(mask: RackLayerMask) {
    this.rackLayerMask = mask;
    this.applyRackLayerMask();
  }

  applyRackLayerMask() {
    const showLower = this.rackLayerMask === 'all' || this.rackLayerMask === 'lower';
    const showUpper = this.rackLayerMask === 'all' || this.rackLayerMask === 'upper';

    if (this.fixedFrameGroup) this.fixedFrameGroup.visible = showLower;
    if (this.weldGussetsGroup) this.weldGussetsGroup.visible = showLower;
    if (this.aluminumBracketsGroup) this.aluminumBracketsGroup.visible = showLower;

    if (this.upperLayerGroup) this.upperLayerGroup.visible = showUpper;
    if (this.slidingLayerGroup1) this.slidingLayerGroup1.visible = showUpper;
    if (this.slidingLayerGroup2) this.slidingLayerGroup2.visible = showUpper;
    if (this.slidingLayerGroup3) this.slidingLayerGroup3.visible = showUpper;
    if (this.intermediateRailsGroup1) this.intermediateRailsGroup1.visible = showUpper;
    if (this.intermediateRailsGroup2) this.intermediateRailsGroup2.visible = showUpper;
    if (this.intermediateRailsGroup3) this.intermediateRailsGroup3.visible = showUpper;
    if (this.intermediateRailsGroup4) this.intermediateRailsGroup4.visible = showUpper;
    if (this.upperLayerGroup2) this.upperLayerGroup2.visible = showUpper;
    if (this.slidingLayerGroup4) this.slidingLayerGroup4.visible = showUpper;
    if (this.intermediateRailsGroup5) this.intermediateRailsGroup5.visible = showUpper;
    if (this.intermediateRailsGroup6) this.intermediateRailsGroup6.visible = showUpper;

    if (this.cargoBoxSystem && this.cargoBoxConfig && this.cargoBoxConfig.enabled) {
      if (this.cargoBoxSystem.subchassisGroup) {
        this.cargoBoxSystem.subchassisGroup.visible = showLower;
      }
      if (this.cargoBoxSystem.boxGroup) {
        this.cargoBoxSystem.boxGroup.visible = showUpper;
      }
      if (this.cargoBoxSystem.boxLidGroup) {
        this.cargoBoxSystem.boxLidGroup.visible = showUpper;
      }
    }
  }
}
