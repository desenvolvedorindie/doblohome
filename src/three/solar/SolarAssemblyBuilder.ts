import * as THREE from 'three';
import { BaseRackBuilder } from '../BaseRackBuilder';
import { SolarTrayBuilder, TrayDimensions } from '../SolarTrayBuilder';
import { SpacerPostsBuilder } from '../SpacerPosts';
import { PowerStorageBuilder } from '../PowerStorage';
import { DimensionOverlayBuilder } from '../DimensionOverlay';
import { RackTechnical2DBuilder, RackTechnicalDims } from './RackTechnical2DBuilder';
import { MIN_RACK_WIDTH_M } from './SolarDefaults';

export class SolarAssemblyBuilder {
  static build(sys: any) {
    sys.clearGroup(sys.fixedFrameGroup);
    sys.clearGroup(sys.upperLayerGroup);
    sys.clearGroup(sys.slidingLayerGroup1);
    sys.clearGroup(sys.slidingLayerGroup2);
    sys.clearGroup(sys.slidingLayerGroup3);
    sys.clearGroup(sys.intermediateRailsGroup1);
    sys.clearGroup(sys.intermediateRailsGroup2);
    sys.clearGroup(sys.intermediateRailsGroup3);
    sys.clearGroup(sys.intermediateRailsGroup4);
    sys.clearGroup(sys.dimensionsGroup);
    sys.clearGroup(sys.cableChainGroup);
    sys.clearGroup(sys.batteryGroup);
    sys.clearGroup(sys.weldGussetsGroup);
    sys.clearGroup(sys.aluminumBracketsGroup);
    sys.clearGroup(sys.mpptGroup);
    sys.clearGroup(sys.b2bGroup);
    sys.clearGroup(sys.usinaGroup);
    sys.clearGroup(sys.waterTankGroup);
    sys.rackMeshes = [];

    // Reset de posições relativas dos grupos
    sys.fixedFrameGroup.position.set(0, 0, 0);
    sys.upperLayerGroup.position.set(0, 0, 0);
    sys.slidingLayerGroup1.position.set(0, 0, 0);
    sys.slidingLayerGroup2.position.set(0, 0, 0);
    sys.slidingLayerGroup3.position.set(0, 0, 0);
    sys.intermediateRailsGroup1.position.set(0, 0, 0);
    sys.intermediateRailsGroup2.position.set(0, 0, 0);
    sys.intermediateRailsGroup3.position.set(0, 0, 0);
    sys.intermediateRailsGroup4.position.set(0, 0, 0);

    const curBaseY = sys.currentBaseY;
    const isL1Fixed = !sys.level1?.slideDirection || sys.level1.slideDirection === 'fixed';
    const isSingleFixedLevel = (sys.stackLevels === 1 && isL1Fixed);
    // Quando há apenas 1 nível fixo, o topo das placas fica nivelado com o topo da estrutura 40x40 (curBaseY + 0.020)
    const yLevel1 = isSingleFixedLevel ? (curBaseY + 0.005) : (curBaseY + 0.040);
    const hasSubLevels = !isSingleFixedLevel && Boolean(sys.level1?.subLevels);
    // Altura de um sub-nível de bandeja (perfil 40x20 encostado = 40mm)
    const subLevelDeltaY = hasSubLevels ? 0.040 : 0.0;
    sys.Y_LEVEL1_LOWER = yLevel1;
    sys.Y_LEVEL1_UPPER = yLevel1 + subLevelDeltaY;

    // Folga vertical entre bandejas:
    // O nível superior (Nível 2) precisa ficar acima do andar mais alto do Nível 1 (Y_LEVEL1_UPPER)
    // com vão exato de 40mm entre baseTopY e yTopPillar para o perfil 40x20 encostar em cima e embaixo
    const minSlidingGap = 0.005; // 5mm de folga livre de deslizamento
    const requiredTrayDeltaY = 0.015 + minSlidingGap + 0.015 + 0.030;
    sys.Y_LEVEL2 = sys.Y_LEVEL1_UPPER + requiredTrayDeltaY;

    // 1. Dimensões geométricas das bandejas
    const spacingM = (sys.panelSpacingMm ?? 1.0) / 1000;
    const frameGapM = (sys.panelFrameGapMm ?? 1.0) / 1000;
    const trayDimsL1 = SolarTrayBuilder.calculateTrayDimensions(
      sys.level1.panels,
      sys.level1.orientation,
      sys.PANEL_SPECS,
      spacingM,
      frameGapM,
      isSingleFixedLevel ? 0.040 : 0.030,
      isSingleFixedLevel ? (0.040 + 2 * frameGapM) : undefined
    );
    const trayDimsL2 = (sys.stackLevels === 2)
      ? SolarTrayBuilder.calculateTrayDimensions(sys.level2.panels, sys.level2.orientation, sys.PANEL_SPECS, spacingM, frameGapM)
      : trayDimsL1;
    sys.currentTrayDims = trayDimsL2;

    const maxTrayW = (sys.stackLevels === 2)
      ? Math.max(trayDimsL1.trayWidth, trayDimsL2.trayWidth)
      : trayDimsL1.trayWidth;
    const maxTrayL = (sys.stackLevels === 2)
      ? Math.max(trayDimsL1.trayLength, trayDimsL2.trayLength)
      : trayDimsL1.trayLength;

    // Folga lateral para gavetas e trilhos de correr (24mm de cada lado + folga livre dentro das longarinas)
    const neededRackW = isSingleFixedLevel
      ? +(Math.max(MIN_RACK_WIDTH_M, maxTrayW)).toFixed(3)
      : +(Math.max(MIN_RACK_WIDTH_M, maxTrayW + 0.06)).toFixed(3);

    // Hierarquia com ou sem baú
    if (sys.cargoBoxConfig && sys.cargoBoxConfig.enabled) {
      if (sys.cargoBoxSystem) {
        sys.cargoBoxSystem.structureMaterial = sys.structureMaterial;
        sys.cargoBoxSystem.steelProfileUnit = sys.steelProfileUnit;
        sys.cargoBoxSystem.aluminumColor = sys.aluminumColor;
        sys.cargoBoxSystem.metalonThickness40 = sys.metalonThickness40;
        sys.cargoBoxSystem.metalonThickness30 = sys.metalonThickness30;
        sys.cargoBoxSystem.updateConfig(
          sys.cargoBoxConfig,
          sys.BASE_Y,
          sys.RACK_OFFSET_Z,
          sys.waterTankConfig.enabled,
          sys.waterTankConfig.diameterMm,
          sys.waterTankConfig.connectionPosition || 'front',
          neededRackW,
          sys.waterTankConfig.pipePlacement || 'inside'
        );
        sys.cargoBoxSystem.group.visible = true;
        if (sys.solarSuperstructureGroup.parent !== sys.cargoBoxSystem.tiltingMountGroup) {
          sys.cargoBoxSystem.tiltingMountGroup.add(sys.solarSuperstructureGroup);
        }
      }
    } else {
      if (sys.cargoBoxSystem) {
        sys.cargoBoxSystem.group.visible = false;
      }
      if (sys.solarSuperstructureGroup.parent !== sys.group) {
        sys.group.add(sys.solarSuperstructureGroup);
      }
    }

    // 2. Rack Base
    const rackW = (sys.cargoBoxConfig && sys.cargoBoxConfig.enabled && sys.cargoBoxSystem)
      ? Math.max(sys.cargoBoxSystem.subchassisWidth, neededRackW)
      : neededRackW;
    const minRackL = Math.max(1.80, maxTrayL, trayDimsL2?.trayLength ?? 0);
    const rackL = (sys.cargoBoxConfig && sys.cargoBoxConfig.enabled && sys.cargoBoxSystem)
      ? Math.max(sys.cargoBoxSystem.subchassisLength, minRackL)
      : minRackL;

    BaseRackBuilder.buildBaseRack(
      sys.fixedFrameGroup,
      sys.rackMeshes,
      sys.aluminumBracketsGroup,
      sys.weldGussetsGroup,
      trayDimsL2,
      sys.RACK_OFFSET_Z,
      curBaseY,
      sys.structureMaterial,
      sys.aluminumColor,
      sys.cargoBoxConfig.enabled,
      sys.BASE_Y,
      sys.steelProfileUnit,
      sys.metalonThickness40,
      rackW,
      rackL,
      false,
      false,
      sys.rackJointType,
      isSingleFixedLevel
        ? {
            cols: trayDimsL1.cols,
            panelW: trayDimsL1.panelW,
            trayWidth: trayDimsL1.trayWidth,
            colGap: trayDimsL1.colGapOverride ?? 0.042,
            hasOwnStructure: Boolean(sys.PANEL_SPECS?.hasAluminumFrame)
          }
        : undefined
    );

    // Atualiza o Toldo Retrátil com as dimensões sincronizadas da longarina lateral do subchassi/rack base
    if (sys.awningSystem) {
      const awningBaseL = (sys.cargoBoxConfig && sys.cargoBoxConfig.enabled && sys.cargoBoxSystem)
        ? sys.cargoBoxSystem.subchassisLength
        : rackL;
      sys.awningSystem.baseY = sys.BASE_Y;
      sys.awningSystem.rackOffsetZ = sys.RACK_OFFSET_Z;
      sys.awningSystem.rackWidth = rackW;
      sys.awningSystem.rackLength = awningBaseL;
      sys.awningSystem.build();
    }

    // 3. Empilhamento em andares
    SolarAssemblyBuilder.buildStackStructure(sys, trayDimsL2, trayDimsL1);

    // 4. Componentes elétricos
    if (!sys.assignedElectronics.has('battery')) {
      PowerStorageBuilder.buildKingboBattery(sys.batteryGroup, sys.RACK_OFFSET_Z, sys.dimensionsGroup);
    }
    if (!sys.assignedElectronics.has('mppt')) {
      PowerStorageBuilder.buildKingboMPPT(sys.mpptGroup, sys.RACK_OFFSET_Z, sys.dimensionsGroup);
    }
    if (!sys.assignedElectronics.has('b2b')) {
      PowerStorageBuilder.buildB2BCharger(sys.b2bGroup, sys.RACK_OFFSET_Z, sys.dimensionsGroup);
    }
    if (!sys.assignedElectronics.has('usina')) {
      PowerStorageBuilder.buildUsinaCharger(sys.usinaGroup, sys.RACK_OFFSET_Z, sys.dimensionsGroup);
    }
    PowerStorageBuilder.buildWaterTankPipes(
      sys.waterTankGroup,
      sys.waterTankConfig.enabled,
      sys.waterTankConfig.lengthMm,
      sys.BASE_Y,
      sys.RACK_OFFSET_Z,
      sys.dimensionsGroup,
      sys.waterTankConfig.diameterMm,
      sys.cargoBoxConfig.enabled,
      sys.cargoBoxConfig.length / 1000,
      sys.waterTankConfig.connectionPosition || 'front',
      sys.waterTankConfig.connectionSide || 'center',
      sys.waterTankConfig.teeOffsetMm || 0,
      sys.waterTankConfig.inletLocation || 'transverse',
      sys.waterTankConfig.lateralTeePosition || 'middle',
      sys.waterTankConfig.lateralTeeOffsetMm || 0,
      sys.cargoBoxSystem?.subchassisWidth,
      sys.cargoBoxSystem?.subchassisLength,
      (sys.cargoBoxConfig.width || 1000) / 1000,
      sys.waterTankConfig.outletFaucetSide || 'right',
      sys.waterTankConfig.pipePlacement || 'inside'
    );

    // 5. Cotas Técnicas Tridimensionais Gerais
    DimensionOverlayBuilder.buildDimensionLines(
      sys.dimensionsGroup,
      trayDimsL2,
      sys.RACK_OFFSET_Z,
      curBaseY,
      sys.BASE_PROFILE_H,
      sys.UPPER_TRAY_Y,
      sys.stackLevels,
      sys.panelsPerLevel
    );

    // 6. Desenhos Técnicos 2D Ortogonais do Rack (Planta, Elevação e Perfil com Cotas de Engenharia)
    if (sys.technicalTopGroup && sys.technicalFrontGroup && sys.technicalSideGroup) {
      const isL2Fixed = !sys.level2?.slideDirection || sys.level2.slideDirection === 'fixed' || (sys.level2 as any).direction === 'fixed';
      const techDims: RackTechnicalDims = {
        rackWidth: rackW,
        rackLength: rackL,
        rackCenterZ: sys.RACK_OFFSET_Z,
        baseY: curBaseY,
        upperTrayY: sys.UPPER_TRAY_Y,
        trayWidthL1: trayDimsL1.trayWidth,
        trayLengthL1: trayDimsL1.trayLength,
        trayWidthL2: trayDimsL2.trayWidth,
        trayLengthL2: trayDimsL2.trayLength,
        stackLevels: sys.stackLevels,
        isL2Fixed
      };

      sys.clearGroup(sys.technicalTopGroup);
      sys.clearGroup(sys.technicalFrontGroup);
      sys.clearGroup(sys.technicalSideGroup);

      sys.technicalTopGroup.add(RackTechnical2DBuilder.buildTopViewDrawing(techDims));
      sys.technicalFrontGroup.add(RackTechnical2DBuilder.buildFrontViewDrawing(techDims));
      sys.technicalSideGroup.add(RackTechnical2DBuilder.buildSideViewDrawing(techDims));

      sys.technicalTopGroup.visible = false;
      sys.technicalFrontGroup.visible = false;
      sys.technicalSideGroup.visible = false;
    }

    sys.dimensionsGroup.visible = sys.showDimensions;
    sys.cableChainGroup.visible = false;

    sys.updateExpansion(sys.expansionProgress);
    sys.updateExploded(sys.explodedProgress);
    if (typeof sys.applyRackLayerMask === 'function') {
      sys.applyRackLayerMask();
    }
  }

  static buildStackStructure(sys: any, dimsL2: TrayDimensions, dimsL1?: TrayDimensions) {
    const zCenter = sys.RACK_OFFSET_Z;
    const yLevel1_Lower = sys.Y_LEVEL1_LOWER;
    const yLevel1_Upper = sys.Y_LEVEL1_UPPER;
    const yLevel2 = sys.Y_LEVEL2;
    const isL2Fixed = !sys.level2?.slideDirection || sys.level2.slideDirection === 'fixed' || (sys.level2 as any).direction === 'fixed';
    const yTopRail = yLevel2 - 0.030;
    const effectiveL2Y = isL2Fixed ? yTopRail : yLevel2;
    sys.UPPER_TRAY_Y = (sys.stackLevels === 2) ? effectiveL2Y : yLevel1_Upper;

    const baseTopY = sys.currentBaseY + sys.BASE_PROFILE_H / 2;

    const subchassisL = (sys.cargoBoxConfig?.enabled && sys.cargoBoxSystem) ? sys.cargoBoxSystem.subchassisLength : 1.80;
    const rackL = Math.max(1.80, subchassisL, dimsL2?.trayLength || 1.80);
    const rackW = sys.awningSystem?.rackWidth || Math.max(MIN_RACK_WIDTH_M, dimsL2?.trayWidth || MIN_RACK_WIDTH_M);

    const dimsL2WithRack = dimsL2
      ? { ...dimsL2, rackLength: rackL, rackWidth: rackW }
      : { trayLength: rackL, trayWidth: rackW, rackLength: rackL, rackWidth: rackW };

    const isL1Fixed = !sys.level1?.slideDirection || sys.level1.slideDirection === 'fixed';
    const isSingleFixedLevel = (sys.stackLevels === 1 && isL1Fixed);

    // Nível 1
    sys.level1Motion = SolarTrayBuilder.buildLevel(
      1,
      sys.level1,
      yLevel1_Lower,
      yLevel1_Upper,
      sys.slidingLayerGroup1,
      sys.slidingLayerGroup2,
      sys.fixedFrameGroup,
      sys.intermediateRailsGroup1,
      sys.intermediateRailsGroup2,
      dimsL2WithRack,
      zCenter,
      baseTopY,
      sys.structureMaterial,
      sys.aluminumColor,
      sys.PANEL_SPECS,
      sys.steelProfileUnit,
      sys.metalonThickness30,
      sys.slideRailType,
      sys.rackJointType,
      isSingleFixedLevel
    );

    // Nível 2
    if (sys.stackLevels === 2) {
      sys.level2Motion = SolarTrayBuilder.buildLevel(
        2,
        sys.level2,
        effectiveL2Y,
        yLevel2,
        sys.upperLayerGroup,
        sys.slidingLayerGroup3,
        sys.fixedFrameGroup,
        sys.intermediateRailsGroup3,
        sys.intermediateRailsGroup4,
        dimsL2WithRack,
        zCenter,
        baseTopY,
        sys.structureMaterial,
        sys.aluminumColor,
        sys.PANEL_SPECS,
        sys.steelProfileUnit,
        sys.metalonThickness30,
        sys.slideRailType,
        sys.rackJointType
      );

      const maxTrayW = Math.max(dimsL2.trayWidth, dimsL1?.trayWidth ?? 0);
      const neededRackW = +(Math.max(MIN_RACK_WIDTH_M, maxTrayW + 0.06)).toFixed(3);
      const rackW = (sys.cargoBoxConfig && sys.cargoBoxConfig.enabled && sys.cargoBoxSystem)
        ? Math.max(sys.cargoBoxSystem.subchassisWidth, neededRackW)
        : neededRackW;
      const maxTrayL = Math.max(dimsL2.trayLength, dimsL1?.trayLength ?? 0);
      const minRackL = Math.max(1.80, maxTrayL, dimsL2?.trayLength ?? 0);
      const rackL = (sys.cargoBoxConfig && sys.cargoBoxConfig.enabled && sys.cargoBoxSystem)
        ? Math.max(sys.cargoBoxSystem.subchassisLength, minRackL)
        : minRackL;

      SpacerPostsBuilder.addSpacerPosts(
        sys.fixedFrameGroup,
        dimsL2.trayWidth,
        dimsL2.trayLength,
        baseTopY,
        yLevel2,
        zCenter,
        sys.structureMaterial,
        sys.aluminumColor,
        sys.steelProfileUnit,
        sys.metalonThickness30,
        rackW,
        true,
        isL2Fixed ? sys.upperLayerGroup : sys.fixedFrameGroup,
        dimsL1?.trayWidth
      );
    } else {
      sys.level2Motion = { dir: 'fixed', travelA: 0, travelB: 0 };
    }
  }
}
