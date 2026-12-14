import * as THREE from 'three';
import { TextureGenerator } from './Textures';
import { CargoBoxConfig, StructureMaterial, AluminumColor, SteelProfileUnit, WaterTankPipePlacement, getProfileDimM } from '../types';
import { GasStrutRuntime, CargoBoxHardware } from './cargobox/CargoBoxHardware';
import { CargoBoxSubchassis } from './cargobox/CargoBoxSubchassis';
import { CargoBoxBody } from './cargobox/CargoBoxBody';
import { MIN_RACK_WIDTH_M } from './solar/SolarDefaults';

export type { GasStrutRuntime };

/**
 * Módulo 3D do Baú de Teto Motobul Off Road e Mecanismo Basculante
 * Integra o baú aerodinâmico comercial, subchassi base 40x40, dobradiças industriais inox,
 * travas de pressão (toggle clamps) e amortecedores / pistões a gás dinâmicos.
 */
export class CargoBoxSystem {
  group: THREE.Group;
  subchassisGroup: THREE.Group;
  boxGroup: THREE.Group;
  boxLidGroup: THREE.Group;
  tiltingPivotGroup: THREE.Group;
  tiltingMountGroup: THREE.Group;
  hingeUpperLeavesGroup: THREE.Group;
  gasStrutsGroup: THREE.Group;

  config: CargoBoxConfig;
  baseY: number;
  rackOffsetZ: number;
  structureMaterial: StructureMaterial;
  steelProfileUnit: SteelProfileUnit;
  aluminumColor: AluminumColor;
  metalonThickness40: number = 2.0;
  metalonThickness30: number = 1.5;
  waterTankEnabled: boolean;
  waterTankDiameterMm: number;
  waterTankConnectionPosition: 'front' | 'rear' = 'front';
  waterTankPipePlacement: WaterTankPipePlacement = 'inside';

  readonly DEFAULT_SUBCHASSIS_WIDTH = MIN_RACK_WIDTH_M;
  readonly DEFAULT_SUBCHASSIS_LENGTH = 1.80;
  minSubchassisWidth: number = MIN_RACK_WIDTH_M;
  subchassisWidth: number = MIN_RACK_WIDTH_M;
  subchassisLength: number = 1.80;
  get PROFILE_SIZE(): number {
    return getProfileDimM(40, this.steelProfileUnit);
  }

  get SUBCHASSIS_WIDTH(): number {
    return this.subchassisWidth;
  }

  get SUBCHASSIS_LENGTH(): number {
    return this.subchassisLength;
  }

  private struts: GasStrutRuntime[] = [];
  private emblemTexture: THREE.CanvasTexture | null = null;

  constructor(
    config: CargoBoxConfig,
    baseY: number = 2.06,
    rackOffsetZ: number = 0.40,
    structureMaterial: StructureMaterial = 'aluminum',
    aluminumColor: AluminumColor = 'silver',
    steelProfileUnit: SteelProfileUnit = 'mm',
    waterTankEnabled: boolean = true,
    waterTankDiameterMm: number = 200,
    metalonThickness40: number = 2.0,
    metalonThickness30: number = 1.5,
    waterTankConnectionPosition: 'front' | 'rear' = 'front',
    waterTankPipePlacement: WaterTankPipePlacement = 'inside'
  ) {
    this.config = { ...config };
    this.baseY = baseY;
    this.rackOffsetZ = rackOffsetZ;
    this.structureMaterial = structureMaterial;
    this.aluminumColor = aluminumColor;
    this.steelProfileUnit = steelProfileUnit;
    this.metalonThickness40 = metalonThickness40;
    this.metalonThickness30 = metalonThickness30;
    this.waterTankEnabled = waterTankEnabled;
    this.waterTankDiameterMm = waterTankDiameterMm;
    this.waterTankConnectionPosition = waterTankConnectionPosition;
    this.waterTankPipePlacement = waterTankPipePlacement;

    this.group = new THREE.Group();
    this.group.name = "CargoBoxSystem";

    this.subchassisGroup = new THREE.Group();
    this.subchassisGroup.name = "SubchassisBase";

    this.boxGroup = new THREE.Group();
    this.boxGroup.name = "MotobulBox";

    this.boxLidGroup = new THREE.Group();
    this.boxLidGroup.name = "MotobulLid";

    this.tiltingPivotGroup = new THREE.Group();
    this.tiltingPivotGroup.name = "SolarTiltPivot";

    this.tiltingMountGroup = new THREE.Group();
    this.tiltingMountGroup.name = "SolarSuperstructureMount";

    this.hingeUpperLeavesGroup = new THREE.Group();
    this.hingeUpperLeavesGroup.name = "HingeUpperLeaves";

    this.gasStrutsGroup = new THREE.Group();
    this.gasStrutsGroup.name = "GasStruts";

    this.group.add(this.subchassisGroup);
    this.group.add(this.boxGroup);
    this.group.add(this.gasStrutsGroup);
    this.group.add(this.tiltingPivotGroup);
    this.tiltingPivotGroup.add(this.tiltingMountGroup);
    this.tiltingMountGroup.add(this.hingeUpperLeavesGroup);

    this.build();
  }

  calculateSubchassisDimensions(boxW: number, boxL: number): { width: number; length: number } {
    const minRackW = Math.max(this.DEFAULT_SUBCHASSIS_WIDTH, this.minSubchassisWidth || this.DEFAULT_SUBCHASSIS_WIDTH);
    const isWaterTank = this.waterTankEnabled ?? true;
    const isOutside = this.waterTankPipePlacement === 'outside';
    if (!isWaterTank || isOutside) {
      const minW = Math.max(minRackW, +(boxW + 2 * this.PROFILE_SIZE + 0.06).toFixed(3));
      const minL = Math.max(this.DEFAULT_SUBCHASSIS_LENGTH, +(boxL * 1.025 + 2 * this.PROFILE_SIZE + 0.035).toFixed(3));
      return { width: minW, length: minL };
    }

    const diameterMm = Math.max(80, Math.min(350, Math.round(this.waterTankDiameterMm || 200)));
    const pipeRadiusM = (diameterMm / 2) / 1000;

    // A estrutura se expande para acomodar o baú em seu tamanho nominal integral (SEM diminuir o baú!)
    // + 2 canos de PVC laterais alinhados sobre as longarinas + folga reduzida (10mm de cada lado):
    const requiredWidth = boxW + 4 * pipeRadiusM + 0.020;
    const width = Math.max(minRackW, +requiredWidth.toFixed(3));

    // Comprimento da estrutura: se expande caso o baú + cano transversal e joelhos excedam o comprimento padrão
    const requiredLength = boxL * 1.025 + 2 * pipeRadiusM + 2 * this.PROFILE_SIZE + 0.035;
    const length = Math.max(this.DEFAULT_SUBCHASSIS_LENGTH, +requiredLength.toFixed(3));

    return { width, length };
  }

  getEffectiveBoxDimensions(nominalL: number, nominalW: number): { effectiveL: number; effectiveW: number; boxCenterZ: number } {
    // O baú NUNCA é diminuído; ele mantém seu tamanho nominal 100% integral
    const effectiveL = nominalL;
    const effectiveW = nominalW;

    const { width: subW, length: subL } = this.calculateSubchassisDimensions(effectiveW, effectiveL);
    this.subchassisWidth = subW;
    this.subchassisLength = subL;

    const halfL = (effectiveL * 1.025) / 2;
    const zFrontFrame = this.rackOffsetZ + this.subchassisLength / 2;
    const zRearFrame = this.rackOffsetZ - this.subchassisLength / 2;
    const zInnerFront = zFrontFrame - this.PROFILE_SIZE;
    const zInnerRear = zRearFrame + this.PROFILE_SIZE;

    const isWaterTank = this.waterTankEnabled ?? true;
    const isOutside = this.waterTankPipePlacement === 'outside';
    if (!isWaterTank || isOutside) {
      const desiredCenterZ = (zInnerFront - 0.020) - halfL;
      const minCenterZ = zInnerRear + halfL + 0.015;
      const boxCenterZ = Math.max(desiredCenterZ, minCenterZ);
      return { effectiveL, effectiveW, boxCenterZ };
    }

    const diameterMm = Math.max(80, Math.min(350, Math.round(this.waterTankDiameterMm || 200)));
    const pipeRadiusM = (diameterMm / 2) / 1000;
    const isRear = this.waterTankConnectionPosition === 'rear';

    const zTransversePipe = isRear ? (zInnerRear + pipeRadiusM) : (zInnerFront - pipeRadiusM);
    const zPipeObstacleFront = isRear ? (zInnerFront - 0.018) : (zTransversePipe - pipeRadiusM - 0.018);
    const zPipeObstacleRear = isRear ? (zTransversePipe + pipeRadiusM + 0.018) : (zInnerRear + 0.018);

    let boxCenterZ: number;
    if (isRear) {
      const minCenterZ = zPipeObstacleRear + halfL;
      const maxCenterZ = zPipeObstacleFront - halfL;
      boxCenterZ = Math.min(Math.max(this.rackOffsetZ, minCenterZ), maxCenterZ);
    } else {
      const desiredCenterZ = zPipeObstacleFront - halfL;
      const minCenterZ = zPipeObstacleRear + halfL;
      boxCenterZ = Math.max(desiredCenterZ, minCenterZ);
    }

    return { effectiveL, effectiveW, boxCenterZ };
  }

  getBoxCenterZ(boxL: number): number {
    const nominalW = (this.config.width || 1000) / 1000;
    return this.getEffectiveBoxDimensions(boxL, nominalW).boxCenterZ;
  }

  getWaterTankClearance(): {
    lateralClearanceMm: number;
    longitudinalClearanceMm: number;
    subchassisWidthMm: number;
    subchassisLengthMm: number;
    boxWidthMm: number;
    boxLengthMm: number;
    hasCollision: boolean;
  } {
    const boxL = (this.config.length || 1600) / 1000;
    const boxW = (this.config.width || 1000) / 1000;
    const { width: subW, length: subL } = this.calculateSubchassisDimensions(boxW, boxL);
    this.subchassisWidth = subW;
    this.subchassisLength = subL;
    const { boxCenterZ } = this.getEffectiveBoxDimensions(boxL, boxW);

    if (!(this.waterTankEnabled ?? true)) {
      return {
        lateralClearanceMm: 999,
        longitudinalClearanceMm: 999,
        subchassisWidthMm: Math.round(subW * 1000),
        subchassisLengthMm: Math.round(subL * 1000),
        boxWidthMm: Math.round(boxW * 1000),
        boxLengthMm: Math.round(boxL * 1000),
        hasCollision: false
      };
    }

    const diameterMm = Math.max(80, Math.min(350, Math.round(this.waterTankDiameterMm || 200)));
    const pipeRadiusM = (diameterMm / 2) / 1000;
    const isOutside = this.waterTankPipePlacement === 'outside';
    const OUTSIDE_PIPE_GAP = 0.008;

    // Distância lateral entre a face externa do baú (boxW / 2) e a face interna do cano de PVC
    const pipeInnerX = isOutside
      ? (subW / 2 + OUTSIDE_PIPE_GAP)
      : (subW / 2 - 2 * pipeRadiusM);
    const boxOuterX = boxW / 2;
    const lateralClearanceM = pipeInnerX - boxOuterX;

    // Distância longitudinal entre a extremidade do baú e o cano transversal
    const zFrontFrame = this.rackOffsetZ + subL / 2;
    const zRearFrame = this.rackOffsetZ - subL / 2;
    const zInnerFront = zFrontFrame - this.PROFILE_SIZE;
    const zInnerRear = zRearFrame + this.PROFILE_SIZE;
    const isRear = this.waterTankConnectionPosition === 'rear';

    let longitudinalClearanceM: number;
    const boxHalfL = (boxL * 1.025) / 2;
    if (isRear) {
      const zPipeFace = isOutside ? (zRearFrame - OUTSIDE_PIPE_GAP) : (zInnerRear + 2 * pipeRadiusM);
      const boxRearFace = boxCenterZ - boxHalfL;
      longitudinalClearanceM = boxRearFace - zPipeFace;
    } else {
      const zPipeFace = isOutside ? (zFrontFrame + OUTSIDE_PIPE_GAP) : (zInnerFront - 2 * pipeRadiusM);
      const boxFrontFace = boxCenterZ + boxHalfL;
      longitudinalClearanceM = zPipeFace - boxFrontFace;
    }

    const lateralClearanceMm = Math.round(lateralClearanceM * 1000);
    const longitudinalClearanceMm = Math.round(longitudinalClearanceM * 1000);

    return {
      lateralClearanceMm,
      longitudinalClearanceMm,
      subchassisWidthMm: Math.round(subW * 1000),
      subchassisLengthMm: Math.round(subL * 1000),
      boxWidthMm: Math.round(boxW * 1000),
      boxLengthMm: Math.round(boxL * 1000),
      hasCollision: lateralClearanceMm < 0 || longitudinalClearanceMm < 0
    };
  }

  build() {
    this.clearGroup(this.subchassisGroup);
    this.clearGroup(this.boxGroup);
    this.clearGroup(this.boxLidGroup);
    this.clearGroup(this.hingeUpperLeavesGroup);
    this.clearGroup(this.gasStrutsGroup);
    this.struts = [];

    if (!this.config.enabled) {
      this.group.visible = false;
      this.tiltingPivotGroup.rotation.z = 0;
      this.tiltingPivotGroup.position.set(0, 0, 0);
      this.tiltingMountGroup.position.set(0, 0, 0);
      return;
    }

    this.group.visible = true;

    const nominalL = (this.config.length || 1600) / 1000;
    const nominalW = (this.config.width || 1000) / 1000;
    const boxH = (this.config.height || 330) / 1000;
    const isTelescopic = (this.config.isTelescopic !== false);
    const maxLiftM = isTelescopic ? Math.max(0.06, boxH - 0.10) : 0;
    const liftM = isTelescopic ? Math.min(maxLiftM, Math.max(0, (this.config.verticalLiftMm || 0) / 1000)) : 0;

    const { effectiveL, effectiveW, boxCenterZ } = this.getEffectiveBoxDimensions(nominalL, nominalW);

    const topOfBoxY = this.baseY + this.PROFILE_SIZE / 2 + boxH + 0.015;
    // Rebaixa o quadro superior (gapAboveBoxM = -0.040): quadro 40x40 abraça o topo do baú e a face inferior da bandeja/placa solar mantém ~5mm livres acima das nervuras
    const gapAboveBoxM = -0.040;
    const pivotElevationY = topOfBoxY + gapAboveBoxM + this.PROFILE_SIZE / 2 + liftM;
    const pivotX = (this.config.hingeSide === 'driver' ? -1 : 1) * (this.SUBCHASSIS_WIDTH / 2 - this.PROFILE_SIZE / 2);

    // 1. Subchassi
    CargoBoxSubchassis.build({
      boxL: effectiveL,
      boxW: effectiveW,
      boxH,
      pivotElevationY,
      pivotX,
      boxCenterZ,
      isTelescopic,
      structureMaterial: this.structureMaterial,
      steelProfileUnit: this.steelProfileUnit,
      aluminumColor: this.aluminumColor,
      metalonThickness40: this.metalonThickness40,
      metalonThickness30: this.metalonThickness30,
      baseY: this.baseY,
      rackOffsetZ: this.rackOffsetZ,
      hingeSide: this.config.hingeSide,
      subchassisWidth: this.SUBCHASSIS_WIDTH,
      subchassisLength: this.SUBCHASSIS_LENGTH,
      profileSize: this.PROFILE_SIZE,
      targetGroup: this.subchassisGroup,
      hingeUpperLeavesGroup: this.hingeUpperLeavesGroup,
      waterTankDiameterMm: this.waterTankDiameterMm,
      waterTankEnabled: this.waterTankEnabled,
      waterTankConnectionPosition: this.waterTankConnectionPosition,
      waterTankPipePlacement: this.waterTankPipePlacement
    });

    // 2. Baú Motobul
    CargoBoxBody.build({
      L: effectiveL,
      W: effectiveW,
      H: boxH,
      boxCenterZ,
      baseY: this.baseY,
      profileSize: this.PROFILE_SIZE,
      waterTankDiameterMm: this.waterTankDiameterMm,
      waterTankEnabled: this.waterTankEnabled,
      hingeSide: this.config.hingeSide,
      subchassisWidth: this.SUBCHASSIS_WIDTH,
      boxGroup: this.boxGroup,
      boxLidGroup: this.boxLidGroup,
      getEmblemTexture: () => {
        if (!this.emblemTexture) {
          this.emblemTexture = TextureGenerator.createMotobulEmblemTexture();
        }
        return this.emblemTexture;
      }
    });

    // 3. Posiciona o Grupo de Pivô exatamente no eixo externo do pino da dobradiça
    const outwardSign = this.config.hingeSide === 'driver' ? -1 : 1;
    const hingePinX = pivotX + outwardSign * (this.PROFILE_SIZE / 2 + 0.006);
    const hingePinY = pivotElevationY - this.PROFILE_SIZE / 2;
    this.tiltingPivotGroup.position.set(hingePinX, hingePinY, 0);
    this.tiltingMountGroup.position.set(-hingePinX, -hingePinY, 0);

    // 4. Aplica rotações (sem pistões a gás no baú)
    this.setTiltAngle(this.config.tiltAngle || 0);
    this.setLidAngle(this.config.lidAngle || 0);
  }

  setTiltAngle(angleDeg: number) {
    this.config.tiltAngle = Math.max(0, Math.min(70, angleDeg));
    const rad = THREE.MathUtils.degToRad(this.config.tiltAngle);
    const isDriver = (this.config.hingeSide === 'driver');
    this.tiltingPivotGroup.rotation.z = isDriver ? rad : -rad;

    const boxH = (this.config.height || 330) / 1000;
    const isTelescopic = (this.config.isTelescopic !== false);
    const maxLiftM = isTelescopic ? Math.max(0.06, boxH - 0.10) : 0;
    const liftM = isTelescopic ? Math.min(maxLiftM, Math.max(0, (this.config.verticalLiftMm || 0) / 1000)) : 0;
    const topOfBoxY = this.baseY + this.PROFILE_SIZE / 2 + boxH + 0.015;
    // Rebaixa o quadro superior (gapAboveBoxM = -0.040): quadro 40x40 abraça o topo do baú e a face inferior da bandeja/placa solar mantém ~5mm livres acima das nervuras
    const gapAboveBoxM = -0.040;
    const pivotElevationY = topOfBoxY + gapAboveBoxM + this.PROFILE_SIZE / 2 + liftM;
    const pivotX = (isDriver ? -1 : 1) * (this.SUBCHASSIS_WIDTH / 2 - this.PROFILE_SIZE / 2);
    const outwardSign = isDriver ? -1 : 1;
    const hingePinX = pivotX + outwardSign * (this.PROFILE_SIZE / 2 + 0.006);
    const hingePinY = pivotElevationY - this.PROFILE_SIZE / 2;

    CargoBoxHardware.updateGasStruts(this.struts, rad, this.config.hingeSide, hingePinX, hingePinY);
  }

  setLidAngle(angleDeg: number) {
    this.config.lidAngle = Math.max(0, Math.min(45, angleDeg));
    const rad = THREE.MathUtils.degToRad(this.config.lidAngle);
    const isDriver = (this.config.hingeSide === 'driver');
    this.boxLidGroup.rotation.z = isDriver ? rad : -rad;
  }

  updateConfig(
    newConfig: Partial<CargoBoxConfig>,
    baseY?: number,
    rackOffsetZ?: number,
    waterTankEnabled?: boolean,
    waterTankDiameterMm?: number,
    waterTankConnectionPosition?: 'front' | 'rear',
    minSubchassisWidth?: number,
    waterTankPipePlacement?: WaterTankPipePlacement
  ) {
    if (baseY !== undefined) this.baseY = baseY;
    if (rackOffsetZ !== undefined) this.rackOffsetZ = rackOffsetZ;
    if (waterTankEnabled !== undefined) this.waterTankEnabled = waterTankEnabled;
    if (waterTankDiameterMm !== undefined) this.waterTankDiameterMm = waterTankDiameterMm;
    if (waterTankConnectionPosition !== undefined) this.waterTankConnectionPosition = waterTankConnectionPosition;
    if (minSubchassisWidth !== undefined) this.minSubchassisWidth = minSubchassisWidth;
    if (waterTankPipePlacement !== undefined) this.waterTankPipePlacement = waterTankPipePlacement;
    this.config = { ...this.config, ...newConfig };
    this.build();
  }

  calculateEngineeringSpecs(solarRackWeightKg: number) {
    const W_rack = (this.SUBCHASSIS_WIDTH || MIN_RACK_WIDTH_M);
    const boxH = (this.config.height || 330) / 1000;
    const boxL = (this.config.length || 1600) / 1000;
    const boxW = (this.config.width || 1000) / 1000;

    const d_cm = W_rack / 2;
    const totalMass = Math.max(25, solarRackWeightKg);
    const gravity = 9.81;
    const weightForceN = totalMass * gravity;
    const maxTorqueNm = weightForceN * d_cm;

    const d_strut = 0.38;
    const sinTheta = Math.sin(THREE.MathUtils.degToRad(25));
    const rawForce = maxTorqueNm / (2 * d_strut * sinTheta);
    const designForce = rawForce * 1.15;
    const commercialForceN = Math.round(designForce / 50) * 50;
    const commercialForceKgf = Math.round(commercialForceN / 9.81);

    const volumeLiters = Math.round(boxL * boxW * boxH * 1000 * 0.88);

    const isTelescopic = (this.config.isTelescopic !== false);
    const subchassisWeightKg = (this.structureMaterial === 'steel')
      ? (isTelescopic ? 22.0 : 18.5)
      : (this.structureMaterial === 'aluminum_tube' ? (isTelescopic ? 8.2 : 6.8) : (isTelescopic ? 14.5 : 12.0));

    return {
      rackWeightKg: totalMass,
      maxTorqueNm: Math.round(maxTorqueNm),
      strutForceN: Math.max(300, Math.min(800, commercialForceN)),
      strutForceKgf: Math.max(30, Math.min(82, commercialForceKgf)),
      strutStrokeMm: 300,
      strutTotalLengthMm: 620,
      volumeLiters,
      cargoBoxWeightKg: 18,
      subchassisWeightKg,
      totalAddedRoofWeightKg: Math.round(18 + subchassisWeightKg + totalMass)
    };
  }

  private clearGroup(grp: THREE.Group) {
    if (!grp) return;
    while (grp.children.length > 0) {
      const obj = grp.children[0];
      grp.remove(obj);
      if ((obj as any).geometry) (obj as any).geometry.dispose();
      if ((obj as any).material) {
        if (Array.isArray((obj as any).material)) {
          (obj as any).material.forEach((m: any) => m.dispose());
        } else {
          (obj as any).material.dispose();
        }
      }
    }
  }

  dispose() {
    this.clearGroup(this.subchassisGroup);
    this.clearGroup(this.boxGroup);
    this.clearGroup(this.boxLidGroup);
    this.clearGroup(this.hingeUpperLeavesGroup);
    this.clearGroup(this.gasStrutsGroup);
    this.clearGroup(this.tiltingPivotGroup);
    this.clearGroup(this.tiltingMountGroup);
    this.clearGroup(this.group);
  }
}
