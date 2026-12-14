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
    sys.clearGroup(sys.upperLayerGroup2);
    sys.clearGroup(sys.slidingLayerGroup4);
    sys.clearGroup(sys.intermediateRailsGroup5);
    sys.clearGroup(sys.intermediateRailsGroup6);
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
    sys.upperLayerGroup2.position.set(0, 0, 0);
    sys.slidingLayerGroup4.position.set(0, 0, 0);
    sys.intermediateRailsGroup5.position.set(0, 0, 0);
    sys.intermediateRailsGroup6.position.set(0, 0, 0);

    const curBaseY = sys.currentBaseY;
    const baseP = sys.BASE_PROFILE_H; // 0.040m (mm) ou 0.0381m (1 ½")
    const trayP = sys.TRAY_PROFILE_H; // 0.030m (mm) ou 0.03175m (1 ¼")
    const guideH = baseP;             // 0.040m (mm) ou 0.0381m (1 ½")
    const isL1Fixed = !sys.level1?.slideDirection || sys.level1.slideDirection === 'fixed';
    const isSingleFixedLevel = (sys.stackLevels === 1 && isL1Fixed);
    // Quando há apenas 1 nível fixo, o topo das placas fica nivelado com o topo da estrutura base (curBaseY + baseP/2)
    const yLevel1 = isSingleFixedLevel ? (curBaseY + baseP / 2 - trayP / 2) : (curBaseY + baseP / 2 + guideH / 2);
    const hasSubLevels = !isSingleFixedLevel && Boolean(sys.level1?.subLevels);
    // Altura de um sub-nível de bandeja (perfil 40x20 / 1 ½"×¾" encostado)
    const subLevelDeltaY = hasSubLevels ? guideH : 0.0;
    sys.Y_LEVEL1_LOWER = yLevel1;
    sys.Y_LEVEL1_UPPER = yLevel1 + subLevelDeltaY;

    // Empilhamento vertical compacto (0mm de folga morta entre guias):
    // - Guia deslizante: encosta exatamente (0mm) no topo da guia/base abaixo -> +guideH centro a centro
    // - Berço fixo superior: encosta exatamente no topo da guia abaixo -> +(guideH/2 + 1.5*trayP)
    const isL2Fixed = !sys.level2?.slideDirection || sys.level2.slideDirection === 'fixed' || (sys.level2 as any).direction === 'fixed';
    const isL3Fixed = !sys.level3?.slideDirection || sys.level3.slideDirection === 'fixed' || (sys.level3 as any).direction === 'fixed';
    const hasL2SubLevels = sys.stackLevels >= 2 && !isL2Fixed && Boolean(sys.level2?.subLevels);
    const subLevelDeltaY_L2 = hasL2SubLevels ? guideH : 0.0;
    const deltaL1ToL2 = isL2Fixed ? (guideH / 2 + trayP * 1.5) : guideH;
    sys.Y_LEVEL2 = sys.Y_LEVEL1_UPPER + deltaL1ToL2;
    sys.Y_LEVEL2_LOWER = sys.Y_LEVEL2;
    sys.Y_LEVEL2_UPPER = sys.Y_LEVEL2 + subLevelDeltaY_L2;
    // Nível 3 encostado exatamente no topo do Nível 2 (0mm de vão entre guias/berço)
    const deltaL2ToL3 = isL3Fixed ? (isL2Fixed ? (trayP + 0.020) : (guideH / 2 + trayP * 1.5)) : guideH;
    sys.Y_LEVEL3 = sys.Y_LEVEL2_UPPER + deltaL2ToL3;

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
    const trayDimsL2 = (sys.stackLevels >= 2)
      ? SolarTrayBuilder.calculateTrayDimensions(sys.level2.panels, sys.level2.orientation, sys.PANEL_SPECS, spacingM, frameGapM)
      : trayDimsL1;
    const trayDimsL3 = (sys.stackLevels === 3)
      ? SolarTrayBuilder.calculateTrayDimensions(sys.level3.panels, sys.level3.orientation, sys.PANEL_SPECS, spacingM, frameGapM)
      : trayDimsL2;
    sys.currentTrayDims = trayDimsL3;

    const isL1Lateral = sys.level1.slideDirection === 'lateral';
    const isL2Lateral = sys.stackLevels >= 2 && sys.level2.slideDirection === 'lateral';
    const wingDimsL1 = isL1Lateral
      ? SolarTrayBuilder.calculateTrayDimensions(Math.ceil(sys.level1.panels / 2), sys.level1.orientation, sys.PANEL_SPECS, spacingM, frameGapM, 0.030, undefined, true)
      : trayDimsL1;
    const wingDimsL2 = isL2Lateral
      ? SolarTrayBuilder.calculateTrayDimensions(Math.ceil(sys.level2.panels / 2), sys.level2.orientation, sys.PANEL_SPECS, spacingM, frameGapM, 0.030, undefined, true)
      : trayDimsL2;

    const isL1LongSplit = sys.level1.slideDirection === 'longitudinal' && sys.level1.panels >= 2;
    const isL2LongSplit = sys.stackLevels >= 2 && sys.level2.slideDirection === 'longitudinal' && sys.level2.panels >= 2;
    const longSplitDimsL1 = isL1LongSplit
      ? SolarTrayBuilder.calculateTrayDimensions(Math.ceil(sys.level1.panels / 2), sys.level1.orientation, sys.PANEL_SPECS, spacingM, frameGapM)
      : trayDimsL1;
    const longSplitDimsL2 = isL2LongSplit
      ? SolarTrayBuilder.calculateTrayDimensions(Math.ceil(sys.level2.panels / 2), sys.level2.orientation, sys.PANEL_SPECS, spacingM, frameGapM)
      : trayDimsL2;
    const closedWidthL1 = isL1Lateral && sys.level1.panels >= 2
      ? (hasSubLevels ? wingDimsL1.trayWidth + 0.03 : wingDimsL1.trayWidth * 2 + 0.02)
      : isL1LongSplit
        ? longSplitDimsL1.trayWidth
        : trayDimsL1.trayWidth;
    const closedWidthL2 = isL2Lateral && sys.level2.panels >= 2
      ? (hasL2SubLevels ? wingDimsL2.trayWidth + 0.03 : wingDimsL2.trayWidth * 2 + 0.02)
      : isL2LongSplit
        ? longSplitDimsL2.trayWidth
        : trayDimsL2.trayWidth;
    const closedLengthL1 = isL1Lateral
      ? wingDimsL1.trayLength
      : (isL1LongSplit && hasSubLevels)
        ? longSplitDimsL1.trayLength
        : trayDimsL1.trayLength;
    const closedLengthL2 = isL2Lateral
      ? wingDimsL2.trayLength
      : (isL2LongSplit && hasL2SubLevels)
        ? longSplitDimsL2.trayLength
        : trayDimsL2.trayLength;

    const maxTrayW = (sys.stackLevels >= 2)
      ? Math.max(closedWidthL1, closedWidthL2, sys.stackLevels === 3 ? trayDimsL3.trayWidth : 0)
      : closedWidthL1;
    const maxTrayL = (sys.stackLevels >= 2)
      ? Math.max(closedLengthL1, closedLengthL2, sys.stackLevels === 3 ? trayDimsL3.trayLength : 0)
      : closedLengthL1;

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
    const minRackL = Math.max(1.80, maxTrayL);
    const rackL = (sys.cargoBoxConfig && sys.cargoBoxConfig.enabled && sys.cargoBoxSystem)
      ? Math.max(sys.cargoBoxSystem.subchassisLength, minRackL)
      : minRackL;

    const trayDimsTop = (sys.stackLevels === 3) ? trayDimsL3 : trayDimsL2;
    BaseRackBuilder.buildBaseRack(
      sys.fixedFrameGroup,
      sys.rackMeshes,
      sys.aluminumBracketsGroup,
      sys.weldGussetsGroup,
      trayDimsTop,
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
        : undefined,
      sys.groupOffsetZ ?? -1.20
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
    SolarAssemblyBuilder.buildStackStructure(sys, trayDimsL2, trayDimsL1, trayDimsL3);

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
      trayDimsL3,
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

  static buildStackStructure(sys: any, dimsL2: TrayDimensions, dimsL1?: TrayDimensions, dimsL3?: TrayDimensions) {
    const zCenter = sys.RACK_OFFSET_Z;
    const yLevel1_Lower = sys.Y_LEVEL1_LOWER;
    const yLevel1_Upper = sys.Y_LEVEL1_UPPER;
    const yLevel2_Lower = sys.Y_LEVEL2_LOWER ?? sys.Y_LEVEL2;
    const yLevel2_Upper = sys.Y_LEVEL2_UPPER ?? sys.Y_LEVEL2;
    const yLevel3 = sys.Y_LEVEL3;
    const hasL3 = sys.stackLevels === 3;
    const isL2Fixed = !sys.level2?.slideDirection || sys.level2.slideDirection === 'fixed' || (sys.level2 as any).direction === 'fixed';
    const isL3Fixed = !sys.level3?.slideDirection || sys.level3.slideDirection === 'fixed' || (sys.level3 as any).direction === 'fixed';
    const yTopRail = yLevel2_Lower - sys.TRAY_PROFILE_H;
    const effectiveL2Y = isL2Fixed ? yTopRail : yLevel2_Lower;
    const effectiveL3Y = isL3Fixed ? (yLevel3 - sys.TRAY_PROFILE_H) : yLevel3;
    sys.UPPER_TRAY_Y = hasL3 ? effectiveL3Y : (sys.stackLevels === 2) ? (isL2Fixed ? effectiveL2Y : yLevel2_Upper) : yLevel1_Upper;

    const baseTopY = sys.currentBaseY + sys.BASE_PROFILE_H / 2;

    const subchassisL = (sys.cargoBoxConfig?.enabled && sys.cargoBoxSystem) ? sys.cargoBoxSystem.subchassisLength : 1.80;
    const isL1Lateral = sys.level1.slideDirection === 'lateral';
    const isL2Lateral = sys.stackLevels >= 2 && sys.level2.slideDirection === 'lateral';
    const spacingM = (sys.panelSpacingMm ?? 1.0) / 1000;
    const frameGapM = (sys.panelFrameGapMm ?? 1.0) / 1000;
    const hasL1SubLevels = Boolean(sys.level1?.subLevels);
    const hasL2SubLevels = sys.stackLevels >= 2 && !isL2Fixed && Boolean(sys.level2?.subLevels);
    const wingDimsL1 = isL1Lateral
      ? SolarTrayBuilder.calculateTrayDimensions(Math.ceil(sys.level1.panels / 2), sys.level1.orientation, sys.PANEL_SPECS, spacingM, frameGapM, 0.030, undefined, true)
      : dimsL1;
    const wingDimsL2 = isL2Lateral
      ? SolarTrayBuilder.calculateTrayDimensions(Math.ceil(sys.level2.panels / 2), sys.level2.orientation, sys.PANEL_SPECS, spacingM, frameGapM, 0.030, undefined, true)
      : dimsL2;
    const isL1LongSplit = sys.level1.slideDirection === 'longitudinal' && sys.level1.panels >= 2;
    const isL2LongSplit = sys.stackLevels >= 2 && sys.level2.slideDirection === 'longitudinal' && sys.level2.panels >= 2;
    const longSplitDimsL1 = isL1LongSplit
      ? SolarTrayBuilder.calculateTrayDimensions(Math.ceil(sys.level1.panels / 2), sys.level1.orientation, sys.PANEL_SPECS, spacingM, frameGapM)
      : dimsL1;
    const longSplitDimsL2 = isL2LongSplit
      ? SolarTrayBuilder.calculateTrayDimensions(Math.ceil(sys.level2.panels / 2), sys.level2.orientation, sys.PANEL_SPECS, spacingM, frameGapM)
      : dimsL2;
    const closedWidthL1 = isL1Lateral && sys.level1.panels >= 2 && wingDimsL1
      ? (hasL1SubLevels ? wingDimsL1.trayWidth + 0.03 : wingDimsL1.trayWidth * 2 + 0.02)
      : isL1LongSplit && longSplitDimsL1
        ? longSplitDimsL1.trayWidth
        : (dimsL1?.trayWidth ?? 0);
    const closedWidthL2 = isL2Lateral && sys.level2.panels >= 2
      ? (hasL2SubLevels ? wingDimsL2.trayWidth + 0.03 : wingDimsL2.trayWidth * 2 + 0.02)
      : isL2LongSplit
        ? longSplitDimsL2.trayWidth
        : dimsL2.trayWidth;
    const closedLengthL1 = (isL1Lateral
      ? wingDimsL1?.trayLength
      : (isL1LongSplit && hasL1SubLevels)
        ? longSplitDimsL1?.trayLength
        : dimsL1?.trayLength) ?? 0;
    const closedLengthL2 = isL2Lateral
      ? wingDimsL2.trayLength
      : (isL2LongSplit && hasL2SubLevels)
        ? longSplitDimsL2.trayLength
        : dimsL2.trayLength;

    const maxTrayW = Math.max(closedWidthL2, closedWidthL1, hasL3 ? (dimsL3?.trayWidth ?? 0) : 0);
    const neededRackW = +(Math.max(MIN_RACK_WIDTH_M, maxTrayW + 0.06)).toFixed(3);
    const rackW = (sys.cargoBoxConfig && sys.cargoBoxConfig.enabled && sys.cargoBoxSystem)
      ? Math.max(sys.cargoBoxSystem.subchassisWidth, neededRackW)
      : (sys.awningSystem?.rackWidth || neededRackW);
    const maxTrayL = Math.max(closedLengthL2, closedLengthL1, hasL3 ? (dimsL3?.trayLength ?? 0) : 0);
    const minRackL = Math.max(1.80, maxTrayL);
    const rackL = (sys.cargoBoxConfig && sys.cargoBoxConfig.enabled && sys.cargoBoxSystem)
      ? Math.max(sys.cargoBoxSystem.subchassisLength, minRackL)
      : Math.max(subchassisL, minRackL);

    // Referência de cobertura superior: em 3 níveis o teto de cobertura é o Nível 3; em 2 níveis é o Nível 2
    const dimsTop = (hasL3 && dimsL3) ? dimsL3 : dimsL2;
    const dimsTopWithRack = dimsTop
      ? { ...dimsTop, rackLength: rackL, rackWidth: rackW }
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
      dimsTopWithRack,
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
    if (sys.stackLevels >= 2) {
      sys.level2Motion = SolarTrayBuilder.buildLevel(
        2,
        sys.level2,
        effectiveL2Y,
        yLevel2_Upper,
        sys.upperLayerGroup,
        sys.slidingLayerGroup3,
        sys.fixedFrameGroup,
        sys.intermediateRailsGroup3,
        sys.intermediateRailsGroup4,
        dimsTopWithRack,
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

      // Mapeia as guias deslizantes 40×20mm (sistema 3 parafusos) abaixo do berço superior
      // para omitir pilares 30×30 redundantes que atravessariam a corrediça
      const occupiedThreeBoltGuides: { longitudinalX: number[]; lateralZ: number[] } = {
        longitudinalX: [],
        lateralZ: []
      };
      if (sys.slideRailType === 'three_bolts') {
        const registerLevelGuides = (lvlCfg: any, lvlDims: TrayDimensions | undefined) => {
          if (!lvlCfg || !lvlDims) return;
          const dir = lvlCfg.slideDirection;
          if (!dir || dir === 'fixed') return;
          if (dir === 'lateral') {
            const wingL = SolarTrayBuilder.calculateTrayDimensions(
              Math.ceil((lvlCfg.panels || 2) / 2),
              lvlCfg.orientation || 'longitudinal',
              sys.PANEL_SPECS,
              spacingM,
              frameGapM,
              0.030,
              undefined,
              true
            ).trayLength;
            const offsetZ = wingL / 2 + 0.016;
            occupiedThreeBoltGuides.lateralZ.push(zCenter + offsetZ, zCenter - offsetZ);
          } else {
            const drawerCount = (dir === 'longitudinal' && (lvlCfg.panels || 2) >= 2)
              ? Math.ceil((lvlCfg.panels || 2) / 2)
              : (lvlCfg.panels || 2);
            const drawerW = SolarTrayBuilder.calculateTrayDimensions(
              drawerCount,
              lvlCfg.orientation || 'longitudinal',
              sys.PANEL_SPECS,
              spacingM,
              frameGapM
            ).trayWidth;
            occupiedThreeBoltGuides.longitudinalX.push(drawerW / 2 + 0.016);
          }
        };
        registerLevelGuides(sys.level1, dimsL1);
        if (hasL3) registerLevelGuides(sys.level2, dimsL2);
      }

      // Pilares de sustentação e berço superior único (no Nível 2 quando 2 níveis; no Nível 3 quando 3 níveis)
      if (hasL3 && dimsL3) {
        sys.level3Motion = SolarTrayBuilder.buildLevel(
          3,
          sys.level3,
          effectiveL3Y,
          yLevel3,
          sys.upperLayerGroup2,
          sys.slidingLayerGroup4,
          sys.fixedFrameGroup,
          sys.intermediateRailsGroup5,
          sys.intermediateRailsGroup6,
          dimsTopWithRack,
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

        SpacerPostsBuilder.addSpacerPosts(
          sys.fixedFrameGroup,
          dimsL3.trayWidth,
          dimsL3.trayLength,
          baseTopY,
          yLevel3,
          zCenter,
          sys.structureMaterial,
          sys.aluminumColor,
          sys.steelProfileUnit,
          sys.metalonThickness30,
          rackW,
          true,
          isL3Fixed ? sys.upperLayerGroup2 : sys.fixedFrameGroup,
          Math.max(dimsL1?.trayWidth ?? 0, dimsL2.trayWidth),
          undefined,
          occupiedThreeBoltGuides
        );
      } else {
        sys.level3Motion = { dir: 'fixed', travelA: 0, travelB: 0 };

        SpacerPostsBuilder.addSpacerPosts(
          sys.fixedFrameGroup,
          dimsL2.trayWidth,
          dimsL2.trayLength,
          baseTopY,
          yLevel2_Lower,
          zCenter,
          sys.structureMaterial,
          sys.aluminumColor,
          sys.steelProfileUnit,
          sys.metalonThickness30,
          rackW,
          true,
          isL2Fixed ? sys.upperLayerGroup : sys.fixedFrameGroup,
          dimsL1?.trayWidth,
          undefined,
          occupiedThreeBoltGuides
        );
      }
    } else {
      sys.level2Motion = { dir: 'fixed', travelA: 0, travelB: 0 };
      sys.level3Motion = { dir: 'fixed', travelA: 0, travelB: 0 };
    }
  }
}
