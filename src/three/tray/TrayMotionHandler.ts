import * as THREE from 'three';
import { TelescopicRailsBuilder } from '../TelescopicRails';
import { StructureMaterial, AluminumColor, SteelProfileUnit, PanelOrientation, SlideRailType, RackJointType } from '../../types';
import { TrayDimensions, MotionPlan } from './TrayTypes';
import { TrayLevelBuilder } from './TrayLevelBuilder';
import { MIN_RACK_WIDTH_M } from '../solar/SolarDefaults';

export interface LevelConfigParam {
  panels: number;
  slideDirection: any;
  orientation: PanelOrientation;
}

export class TrayMotionHandler {
  static buildLongitudinal(
    calcDims: (count: number, orient: PanelOrientation, specs: any) => TrayDimensions,
    panels: number,
    orient: PanelOrientation,
    panelSpecs: any,
    zCenter: number,
    yLower: number,
    yUpper: number,
    hasSubLevels: boolean = false,
    levelNumber: number = 1,
    targetGroupA: THREE.Group,
    targetGroupB: THREE.Group,
    fixedFrameGroup: THREE.Group,
    interGroup1: THREE.Group,
    interGroup2: THREE.Group,
    baseTopY: number,
    structureMaterial: StructureMaterial,
    aluminumColor: AluminumColor,
    steelProfileUnit: SteelProfileUnit,
    metalonThickness: number,
    refL2Dims?: any,
    slideRailType: SlideRailType = 'window_profile',
    rackJointType: RackJointType = 'welded'
  ): MotionPlan {
    let frontCount = 0;
    let rearCount = 0;
    if (panels === 1) { frontCount = 0; rearCount = 1; }
    else if (panels === 2) { frontCount = 1; rearCount = 1; }
    else if (panels === 3) { frontCount = 2; rearCount = 1; }
    else if (panels === 4) { frontCount = 2; rearCount = 2; }

    const yFront = hasSubLevels ? yUpper : yLower;
    const yRear = yLower;
    let travelFront = 0;
    let travelRear = 0;
    const skipFrame = false;

    if (frontCount > 0 && rearCount > 0) {
      const frontDims = calcDims(frontCount, orient, panelSpecs);
      const rearDims = calcDims(rearCount, orient, panelSpecs);
      const centerGap = 0.02; // 20mm entre gavetas no centro

      // Margem precisa (35mm) para garantir que a placa saia totalmente da projeção da bandeja superior sem avanço excessivo
      const l2Length = (refL2Dims && refL2Dims.trayLength) ? refL2Dims.trayLength : (frontDims.trayLength * 2);
      const rackLength = (refL2Dims && refL2Dims.rackLength) ? refL2Dims.rackLength : Math.max(1.80, l2Length);
      const clearMargin = 0.05;

      const borderFrontZ = zCenter + (l2Length / 2);
      const borderRearZ = zCenter - (l2Length / 2);

      // Na posição recolhida (fechada), a gaveta recua até a borda externa da estrutura superior (e não até o meio)
      const zStartFront = +(borderFrontZ - (frontDims.trayLength / 2)).toFixed(4);
      const zStartRear = +(borderRearZ + (rearDims.trayLength / 2)).toFixed(4);

      const targetTravelFront = frontDims.trayLength + clearMargin;
      travelFront = Math.max(0.20, +targetTravelFront.toFixed(4));

      const targetTravelRear = rearDims.trayLength + clearMargin;
      travelRear = Math.max(0.20, +targetTravelRear.toFixed(4));

      TrayLevelBuilder.buildTrayLevel(
        targetGroupA,
        frontDims,
        0,
        yFront,
        zStartFront,
        levelNumber,
        `Nível ${levelNumber} (Gaveta Dianteira${hasSubLevels ? ' - Sub-Nível Superior' : ''})`,
        structureMaterial,
        aluminumColor,
        panelSpecs.thickness,
        panelSpecs,
        steelProfileUnit,
        metalonThickness,
        skipFrame,
        rackJointType,
        slideRailType,
        'longitudinal',
        +1
      );
      TelescopicRailsBuilder.addLongitudinalRails(
        fixedFrameGroup,
        interGroup1,
        targetGroupA,
        frontDims.trayWidth,
        frontDims.trayLength,
        0,
        yFront,
        zStartFront,
        +1,
        hasSubLevels ? (yFront - 0.020) : baseTopY,
        travelFront,
        hasSubLevels,
        rackLength,
        baseTopY,
        slideRailType,
        zCenter,
        l2Length,
        false,
        steelProfileUnit
      );

      TrayLevelBuilder.buildTrayLevel(
        targetGroupB,
        rearDims,
        0,
        yRear,
        zStartRear,
        levelNumber,
        `Nível ${levelNumber} (Gaveta Traseira${hasSubLevels ? ' - Sub-Nível Inferior' : ''})`,
        structureMaterial,
        aluminumColor,
        panelSpecs.thickness,
        panelSpecs,
        steelProfileUnit,
        metalonThickness,
        skipFrame,
        rackJointType,
        slideRailType,
        'longitudinal',
        -1
      );
      TelescopicRailsBuilder.addLongitudinalRails(
        fixedFrameGroup,
        interGroup2,
        targetGroupB,
        rearDims.trayWidth,
        rearDims.trayLength,
        0,
        yRear,
        zStartRear,
        -1,
        baseTopY,
        travelRear,
        hasSubLevels,
        rackLength,
        baseTopY,
        slideRailType,
        zCenter,
        l2Length,
        !hasSubLevels,
        steelProfileUnit
      );

      return { dir: 'longitudinal', travelA: travelFront, travelB: travelRear };
    }

    if (frontCount > 0) {
      const frontDims = calcDims(frontCount, orient, panelSpecs);
      const l2Length = (refL2Dims && refL2Dims.trayLength) ? refL2Dims.trayLength : frontDims.trayLength;
      const rackLength = (refL2Dims && refL2Dims.rackLength) ? refL2Dims.rackLength : Math.max(1.80, l2Length);
      const clearMargin = 0.05;
      const borderFrontZ = zCenter + (l2Length / 2);
      const zStartFront = +(borderFrontZ - (frontDims.trayLength / 2)).toFixed(4);
      const targetTravelFront = frontDims.trayLength + clearMargin;
      travelFront = Math.max(0.20, +targetTravelFront.toFixed(4));

      TrayLevelBuilder.buildTrayLevel(
        targetGroupA,
        frontDims,
        0,
        yFront,
        zStartFront,
        levelNumber,
        `Nível ${levelNumber} (Gaveta Dianteira)`,
        structureMaterial,
        aluminumColor,
        panelSpecs.thickness,
        panelSpecs,
        steelProfileUnit,
        metalonThickness,
        skipFrame,
        rackJointType,
        slideRailType,
        'longitudinal',
        +1
      );
      TelescopicRailsBuilder.addLongitudinalRails(
        fixedFrameGroup,
        interGroup1,
        targetGroupA,
        frontDims.trayWidth,
        frontDims.trayLength,
        0,
        yFront,
        zStartFront,
        +1,
        baseTopY,
        travelFront,
        hasSubLevels,
        rackLength,
        baseTopY,
        slideRailType,
        zCenter,
        l2Length,
        false,
        steelProfileUnit
      );
    }

    if (rearCount > 0) {
      const rearDims = calcDims(rearCount, orient, panelSpecs);
      const l2Length = (refL2Dims && refL2Dims.trayLength) ? refL2Dims.trayLength : rearDims.trayLength;
      const rackLength = (refL2Dims && refL2Dims.rackLength) ? refL2Dims.rackLength : Math.max(1.80, l2Length);
      const clearMargin = 0.05;
      const borderRearZ = zCenter - (l2Length / 2);
      const zStartRear = +(borderRearZ + (rearDims.trayLength / 2)).toFixed(4);
      const targetTravelRear = rearDims.trayLength + clearMargin;
      travelRear = Math.max(0.20, +targetTravelRear.toFixed(4));

      TrayLevelBuilder.buildTrayLevel(
        targetGroupB,
        rearDims,
        0,
        yRear,
        zStartRear,
        levelNumber,
        `Nível ${levelNumber} (Gaveta Traseira)`,
        structureMaterial,
        aluminumColor,
        panelSpecs.thickness,
        panelSpecs,
        steelProfileUnit,
        metalonThickness,
        skipFrame,
        rackJointType,
        slideRailType,
        'longitudinal',
        -1
      );
      TelescopicRailsBuilder.addLongitudinalRails(
        fixedFrameGroup,
        interGroup2,
        targetGroupB,
        rearDims.trayWidth,
        rearDims.trayLength,
        0,
        yRear,
        zStartRear,
        -1,
        baseTopY,
        travelRear,
        hasSubLevels,
        rackLength,
        baseTopY,
        slideRailType,
        zCenter,
        l2Length,
        false,
        steelProfileUnit
      );
    }

    return { dir: 'longitudinal', travelA: travelFront, travelB: travelRear };
  }

  static buildLateral(
    calcDims: (count: number, orient: PanelOrientation, specs: any) => TrayDimensions,
    panels: number,
    orient: PanelOrientation,
    panelSpecs: any,
    zCenter: number,
    yLower: number,
    yUpper: number,
    hasSubLevels: boolean = false,
    levelNumber: number = 1,
    targetGroupA: THREE.Group,
    targetGroupB: THREE.Group,
    fixedFrameGroup: THREE.Group,
    interGroup1: THREE.Group,
    interGroup2: THREE.Group,
    baseTopY: number,
    structureMaterial: StructureMaterial,
    aluminumColor: AluminumColor,
    steelProfileUnit: SteelProfileUnit,
    metalonThickness: number,
    refL2Dims?: any,
    slideRailType: SlideRailType = 'window_profile',
    rackJointType: RackJointType = 'welded'
  ): MotionPlan {
    let leftCount = 0;
    let rightCount = 0;
    if (panels === 1) { leftCount = 0; rightCount = 1; }
    else if (panels === 2) { leftCount = 1; rightCount = 1; }
    else if (panels === 3) { leftCount = 2; rightCount = 1; }
    else if (panels === 4) { leftCount = 2; rightCount = 2; }

    const yLeft = hasSubLevels ? yUpper : yLower;
    const yRight = yLower;
    let travelLeft = 0;
    let travelRight = 0;
    const skipFrame = false;

    if (leftCount > 0 && rightCount > 0) {
      const leftDims = calcDims(leftCount, orient, panelSpecs);
      const rightDims = calcDims(rightCount, orient, panelSpecs);
      const centerGapX = 0.02; // 20mm entre gavetas laterais

      // Quando em 2 sub-níveis (hasSubLevels === true):
      // As gavetas estão escalonadas em alturas diferentes (yUpper e yLower), permitindo
      // sobreposição central em repouso sem empurrar as corrediças para fora das barras do rack!
      const xStartLeft = hasSubLevels ? -0.015 : - (centerGapX / 2) - (leftDims.trayWidth / 2);
      const xStartRight = hasSubLevels ? +0.015 : + (centerGapX / 2) + (rightDims.trayWidth / 2);

      // Deslocamento lateral com margem pequena precisa (evita que a placa voe ou fique flutuando fora do rack)
      const clearanceMargin = 0.035; // 35mm de folga livre além da cobertura central
      const coverHalfWidth = (refL2Dims && refL2Dims.trayWidth)
        ? (refL2Dims.trayWidth / 2)
        : (leftDims.trayWidth / 2);
      const rackWidth = (refL2Dims && refL2Dims.rackWidth) ? refL2Dims.rackWidth : Math.max(MIN_RACK_WIDTH_M, coverHalfWidth * 2);

      if (hasSubLevels) {
        // Ao abrir a partir da posição recolhida sobreposta central, a gaveta percorre sua própria largura até expor totalmente
        const targetTravelSub = coverHalfWidth + (leftDims.trayWidth / 2) - Math.abs(xStartLeft) + clearanceMargin;
        travelLeft = Math.max(0.25, +targetTravelSub.toFixed(4));
        travelRight = Math.max(0.25, +targetTravelSub.toFixed(4));
      } else {
        // A borda interna parte de centerGapX / 2 e precisa chegar em coverHalfWidth + clearanceMargin
        const targetTravel = Math.max(0.18, (coverHalfWidth + clearanceMargin) - (centerGapX / 2));
        travelLeft = Math.max(0.20, +targetTravel.toFixed(4));
        travelRight = Math.max(0.20, +targetTravel.toFixed(4));
      }

      TrayLevelBuilder.buildTrayLevel(
        targetGroupA,
        leftDims,
        xStartLeft,
        yLeft,
        zCenter,
        levelNumber,
        `Nível ${levelNumber} (Gaveta Esquerda${hasSubLevels ? ' - Sub-Nível Superior' : ''})`,
        structureMaterial,
        aluminumColor,
        panelSpecs.thickness,
        panelSpecs,
        steelProfileUnit,
        metalonThickness,
        skipFrame,
        rackJointType
      );
      TelescopicRailsBuilder.addLateralRails(
        fixedFrameGroup,
        interGroup1,
        targetGroupA,
        leftDims.trayWidth,
        leftDims.trayLength,
        xStartLeft,
        yLeft,
        zCenter,
        -1,
        hasSubLevels ? (yLeft - 0.020) : baseTopY,
        travelLeft,
        hasSubLevels,
        rackWidth,
        baseTopY,
        slideRailType,
        false,
        steelProfileUnit
      );

      TrayLevelBuilder.buildTrayLevel(
        targetGroupB,
        rightDims,
        xStartRight,
        yRight,
        zCenter,
        levelNumber,
        `Nível ${levelNumber} (Gaveta Direita${hasSubLevels ? ' - Sub-Nível Inferior' : ''})`,
        structureMaterial,
        aluminumColor,
        panelSpecs.thickness,
        panelSpecs,
        steelProfileUnit,
        metalonThickness,
        skipFrame,
        rackJointType
      );
      TelescopicRailsBuilder.addLateralRails(
        fixedFrameGroup,
        interGroup2,
        targetGroupB,
        rightDims.trayWidth,
        rightDims.trayLength,
        xStartRight,
        yRight,
        zCenter,
        +1,
        baseTopY,
        travelRight,
        hasSubLevels,
        rackWidth,
        baseTopY,
        slideRailType,
        !hasSubLevels,
        steelProfileUnit
      );

      return { dir: 'lateral', travelA: travelLeft, travelB: travelRight };
    }

    if (leftCount > 0) {
      const leftDims = calcDims(leftCount, orient, panelSpecs);
      const xStartLeft = 0;
      const clearanceMargin = 0.05;
      const coverHalfWidth = (refL2Dims && refL2Dims.trayWidth)
        ? (refL2Dims.trayWidth / 2)
        : (leftDims.trayWidth / 2);
      const rackWidth = (refL2Dims && refL2Dims.rackWidth) ? refL2Dims.rackWidth : Math.max(MIN_RACK_WIDTH_M, coverHalfWidth * 2);
      travelLeft = Math.max(0.20, +(coverHalfWidth + clearanceMargin).toFixed(4));

      TrayLevelBuilder.buildTrayLevel(
        targetGroupA,
        leftDims,
        xStartLeft,
        yLeft,
        zCenter,
        levelNumber,
        `Nível ${levelNumber} (Gaveta Esquerda)`,
        structureMaterial,
        aluminumColor,
        panelSpecs.thickness,
        panelSpecs,
        steelProfileUnit,
        metalonThickness,
        skipFrame,
        rackJointType
      );
      TelescopicRailsBuilder.addLateralRails(
        fixedFrameGroup,
        interGroup1,
        targetGroupA,
        leftDims.trayWidth,
        leftDims.trayLength,
        xStartLeft,
        yLeft,
        zCenter,
        -1,
        baseTopY,
        travelLeft,
        hasSubLevels,
        rackWidth,
        baseTopY,
        slideRailType,
        false,
        steelProfileUnit
      );
    }

    if (rightCount > 0) {
      const rightDims = calcDims(rightCount, orient, panelSpecs);
      const xStartRight = 0;
      const clearanceMargin = 0.05;
      const coverHalfWidth = (refL2Dims && refL2Dims.trayWidth)
        ? (refL2Dims.trayWidth / 2)
        : (rightDims.trayWidth / 2);
      const rackWidth = (refL2Dims && refL2Dims.rackWidth) ? refL2Dims.rackWidth : Math.max(MIN_RACK_WIDTH_M, coverHalfWidth * 2);
      travelRight = Math.max(0.20, +(coverHalfWidth + clearanceMargin).toFixed(4));

      TrayLevelBuilder.buildTrayLevel(
        targetGroupB,
        rightDims,
        xStartRight,
        yRight,
        zCenter,
        levelNumber,
        `Nível ${levelNumber} (Gaveta Direita)`,
        structureMaterial,
        aluminumColor,
        panelSpecs.thickness,
        panelSpecs,
        steelProfileUnit,
        metalonThickness,
        skipFrame,
        rackJointType
      );
      TelescopicRailsBuilder.addLateralRails(
        fixedFrameGroup,
        interGroup2,
        targetGroupB,
        rightDims.trayWidth,
        rightDims.trayLength,
        xStartRight,
        yRight,
        zCenter,
        +1,
        baseTopY,
        travelRight,
        hasSubLevels,
        rackWidth,
        baseTopY,
        slideRailType,
        false,
        steelProfileUnit
      );
    }

    return { dir: 'lateral', travelA: travelLeft, travelB: travelRight };
  }

  static buildUniDirectional(
    dir: 'rear_only' | 'front_only',
    calcDims: (count: number, orient: PanelOrientation, specs: any) => TrayDimensions,
    panels: number,
    orient: PanelOrientation,
    panelSpecs: any,
    zCenter: number,
    yLevel: number,
    l2Length: number,
    levelNumber: number,
    targetGroup: THREE.Group,
    fixedFrameGroup: THREE.Group,
    interGroup: THREE.Group,
    baseTopY: number,
    structureMaterial: StructureMaterial,
    aluminumColor: AluminumColor,
    steelProfileUnit: SteelProfileUnit,
    metalonThickness: number,
    refL2Dims?: any,
    slideRailType: SlideRailType = 'window_profile',
    rackJointType: RackJointType = 'welded'
  ): MotionPlan {
    const dims = calcDims(panels, orient, panelSpecs);
    const rackLength = (refL2Dims && refL2Dims.rackLength) ? refL2Dims.rackLength : Math.max(1.80, l2Length);
    const travel = Math.max(0.20, dims.trayLength + 0.14);
    const skipFrame = false;

    if (dir === 'rear_only') {
      const upperRearEdgeZ = zCenter - (l2Length / 2);
      const zStartRear = upperRearEdgeZ + (dims.trayLength / 2);
      TrayLevelBuilder.buildTrayLevel(
        targetGroup,
        dims,
        0,
        yLevel,
        zStartRear,
        levelNumber,
        `Nível ${levelNumber} (Extensão Traseira)`,
        structureMaterial,
        aluminumColor,
        panelSpecs.thickness,
        panelSpecs,
        steelProfileUnit,
        metalonThickness,
        skipFrame,
        rackJointType,
        slideRailType,
        'longitudinal',
        -1
      );
      TelescopicRailsBuilder.addLongitudinalRails(
        fixedFrameGroup,
        interGroup,
        targetGroup,
        dims.trayWidth,
        dims.trayLength,
        0,
        yLevel,
        zStartRear,
        -1,
        baseTopY,
        travel,
        false,
        rackLength,
        baseTopY,
        slideRailType,
        zCenter,
        l2Length,
        false,
        steelProfileUnit
      );
      return { dir: 'rear_only', travelA: 0, travelB: travel };
    } else {
      const upperFrontEdgeZ = zCenter + (l2Length / 2);
      const zStartFront = upperFrontEdgeZ - (dims.trayLength / 2);
      TrayLevelBuilder.buildTrayLevel(
        targetGroup,
        dims,
        0,
        yLevel,
        zStartFront,
        levelNumber,
        `Nível ${levelNumber} (Extensão Dianteira)`,
        structureMaterial,
        aluminumColor,
        panelSpecs.thickness,
        panelSpecs,
        steelProfileUnit,
        metalonThickness,
        skipFrame,
        rackJointType,
        slideRailType,
        'longitudinal',
        +1
      );
      TelescopicRailsBuilder.addLongitudinalRails(
        fixedFrameGroup,
        interGroup,
        targetGroup,
        dims.trayWidth,
        dims.trayLength,
        0,
        yLevel,
        zStartFront,
        +1,
        baseTopY,
        travel,
        false,
        rackLength,
        baseTopY,
        slideRailType,
        zCenter,
        l2Length,
        false,
        steelProfileUnit
      );
      return { dir: 'front_only', travelA: travel, travelB: 0 };
    }
  }
}
