import * as THREE from 'three';
import { MaterialLibrary } from '../Materials';
import { AluminumExtrusionFactory } from '../AluminumExtrusion';
import { MetalonTubeFactory } from '../MetalonTube';
import { StructureMaterial, AluminumColor, SteelProfileUnit, getSteelProfileSpec, getMetalonGauge } from '../../types';
import { CargoBoxHardware } from './CargoBoxHardware';

export interface SubchassisBuildParams {
  boxL: number;
  boxW: number;
  boxH: number;
  pivotElevationY: number;
  pivotX: number;
  boxCenterZ: number;
  isTelescopic?: boolean;
  structureMaterial: StructureMaterial;
  steelProfileUnit: SteelProfileUnit;
  aluminumColor: AluminumColor;
  metalonThickness40: number;
  metalonThickness30: number;
  baseY: number;
  rackOffsetZ: number;
  hingeSide: 'driver' | 'passenger';
  subchassisWidth: number;
  subchassisLength: number;
  profileSize: number;
  targetGroup: THREE.Group;
  hingeUpperLeavesGroup?: THREE.Group;
  waterTankDiameterMm?: number;
  waterTankEnabled?: boolean;
  waterTankConnectionPosition?: 'front' | 'rear';
}

export class CargoBoxSubchassis {
  static build(params: SubchassisBuildParams) {
    const {
      boxL,
      boxW,
      boxH,
      pivotElevationY,
      pivotX,
      boxCenterZ,
      isTelescopic = true,
      structureMaterial,
      steelProfileUnit,
      aluminumColor,
      metalonThickness40,
      metalonThickness30,
      baseY,
      rackOffsetZ,
      hingeSide,
      subchassisWidth: width,
      subchassisLength: length,
      profileSize: pSize,
      targetGroup,
      hingeUpperLeavesGroup
    } = params;

    const mats = MaterialLibrary.materials;
    const isTSlot = (structureMaterial === 'aluminum');
    const isAluTube = (structureMaterial === 'aluminum_tube');
    const thickness40M = Math.max(0.0005, (metalonThickness40 || 2.0) / 1000);
    const thickness30M = Math.max(0.0005, (metalonThickness30 || 1.5) / 1000);
    const steelSpec40 = getSteelProfileSpec(40, steelProfileUnit, metalonThickness40);
    const steelSpec30 = getSteelProfileSpec(30, steelProfileUnit, metalonThickness30);
    const frameMat = isTSlot
      ? (aluminumColor === 'black' ? mats.aluminumProfileBlack : mats.aluminumProfileSilver)
      : isAluTube
        ? (aluminumColor === 'black' ? mats.aluminumTubeBlack : mats.aluminumTubeSilver)
        : mats.weldedSteelMetalon;

    const profileSpec40 = isTSlot
      ? 'Perfil T-Slot 40x40'
      : isAluTube
        ? `Tubo Retangular Alumínio 40x40x${metalonThickness40.toFixed(1)}mm`
        : steelSpec40;

    const profileSpec30 = isTSlot
      ? 'Perfil Telescópico 30x30 (Regulagem Vertical)'
      : isAluTube
        ? `Tubo Telescópico Alumínio 30x30x${metalonThickness30.toFixed(1)}mm`
        : (steelProfileUnit === 'inch'
          ? `Tubo Telescópico 1 ¼" × 1 ¼" × ${metalonThickness30.toFixed(1)}mm (${getMetalonGauge(metalonThickness30)})`
          : `Tubo Telescópico 30×30 × ${metalonThickness30.toFixed(1)}mm`);

    const zCenter = rackOffsetZ;
    const yBase = baseY;

    // 1. Longarinas do Subchassi (2.20m em Z)
    const longLeft = isTSlot
      ? AluminumExtrusionFactory.createProfileMesh(length, frameMat, { axis: 'z', showCutFace: true, addCaps: true })
      : MetalonTubeFactory.createTubeMesh(length, frameMat, { axis: 'z', size: pSize, thickness: thickness40M, showCutFace: true, addCaps: true });
    longLeft.position.set(-width / 2 + pSize / 2, yBase, zCenter);
    longLeft.castShadow = true;
    longLeft.userData = { isBar: true, barLength: length, barLabel: 'Longarina do Subchassi Base (Esquerda)', profileSpec: profileSpec40 };
    targetGroup.add(longLeft);

    const longRight = isTSlot
      ? AluminumExtrusionFactory.createProfileMesh(length, frameMat, { axis: 'z', showCutFace: true, addCaps: true })
      : MetalonTubeFactory.createTubeMesh(length, frameMat, { axis: 'z', size: pSize, thickness: thickness40M, showCutFace: true, addCaps: true });
    longRight.position.set(width / 2 - pSize / 2, yBase, zCenter);
    longRight.castShadow = true;
    longRight.userData = { isBar: true, barLength: length, barLabel: 'Longarina do Subchassi Base (Direita)', profileSpec: profileSpec40 };
    targetGroup.add(longRight);

    // 2. Travessas Transversais de Apoio ao Baú (em X)
    const isWaterTank = params.waterTankEnabled ?? true;
    const diameterMm = Math.max(80, Math.min(350, Math.round(params.waterTankDiameterMm || 200)));
    const pipeRadiusM = (diameterMm / 2) / 1000;
    const isRear = params.waterTankConnectionPosition === 'rear';

    const zInnerFront = (zCenter + length / 2) - pSize;
    const zInnerRear = (zCenter - length / 2) + pSize;

    // Vão livre seguro fora da área ocupada pelos canos de PVC transversais
    const zPipeClearFront = isWaterTank
      ? (isRear ? zInnerFront - 0.020 : (zInnerFront - 2 * pipeRadiusM - 0.025))
      : zInnerFront - 0.020;
    const zPipeClearRear = isWaterTank
      ? (isRear ? (zInnerRear + 2 * pipeRadiusM + 0.025) : zInnerRear + 0.020)
      : zInnerRear + 0.020;

    const boxSupportHalf = Math.min(boxL / 2 - 0.10, 0.65);
    const safeSupportHalfFront = Math.max(0.12, Math.min(boxSupportHalf, zPipeClearFront - boxCenterZ - pSize / 2));
    const safeSupportHalfRear = Math.max(0.12, Math.min(boxSupportHalf, boxCenterZ - zPipeClearRear - pSize / 2));

    const fullCrossLength = width - pSize * 2;

    const zFrontCross = zCenter + length / 2 - pSize / 2;
    const zRearCross = zCenter - length / 2 + pSize / 2;

    const crossbarsConfig: { z: number; length: number; label: string }[] = [];

    // Travessa dianteira de extremidade do subchassi (inteiriça)
    crossbarsConfig.push({
      z: zFrontCross,
      length: fullCrossLength,
      label: 'Travessa do Subchassi (Dianteira)'
    });

    // 2 travessas dedicadas de apoio ao baú (dianteira e traseira da cuba do baú, onde prendem os U-Bolts)
    // Inteiriças de ponta a ponta: o cano de água apoia-se acima delas sem cortar as barras
    const zBoxFront = Math.min(zPipeClearFront - pSize / 2, boxCenterZ + safeSupportHalfFront);
    const zBoxRear = Math.max(zPipeClearRear + pSize / 2, boxCenterZ - safeSupportHalfRear);

    crossbarsConfig.push({
      z: zBoxFront,
      length: fullCrossLength,
      label: 'Travessa do Subchassi de Apoio ao Baú (Dianteira)'
    });

    crossbarsConfig.push({
      z: zBoxRear,
      length: fullCrossLength,
      label: 'Travessa do Subchassi de Apoio ao Baú (Traseira)'
    });

    // Travessa traseira de extremidade do subchassi (inteiriça)
    crossbarsConfig.push({
      z: zRearCross,
      length: fullCrossLength,
      label: 'Travessa do Subchassi (Traseira)'
    });

    crossbarsConfig.forEach(cfg => {
      const cross = isTSlot
        ? AluminumExtrusionFactory.createProfileMesh(cfg.length, frameMat, { axis: 'x' })
        : MetalonTubeFactory.createTubeMesh(cfg.length, frameMat, { axis: 'x', size: pSize, thickness: thickness40M });
      cross.position.set(0, yBase, cfg.z);
      cross.castShadow = true;
      cross.userData = { isBar: true, barLength: cfg.length, barLabel: cfg.label, profileSpec: profileSpec40 };
      targetGroup.add(cross);
    });

    // 3. Sapatas de ancoragem
    const riserH = 0.06;
    const riserGeo = new THREE.BoxGeometry(0.05, riserH, 0.08);
    const riserY = yBase - pSize / 2 - riserH / 2;
    const risersPos = [
      [-width / 2 + pSize / 2, riserY, zCenter + 0.85],
      [width / 2 - pSize / 2, riserY, zCenter + 0.85],
      [-width / 2 + pSize / 2, riserY, zCenter - 0.85],
      [width / 2 - pSize / 2, riserY, zCenter - 0.85]
    ];
    risersPos.forEach((p, idx) => {
      const riser = new THREE.Mesh(riserGeo, frameMat);
      riser.position.set(p[0], p[1], p[2]);
      riser.userData = { isBar: true, barLength: 0.08, barLabel: `Sapata do Subchassi Base (#${idx + 1})`, profileSpec: 'Sapata de Ancoragem 50x60x80mm' };
      targetGroup.add(riser);
    });

    // 4. Torres Verticais de Sustentação
    const towerBottomY = yBase + pSize / 2;
    const towerTopY = pivotElevationY - pSize / 2;
    const isDriverHinge = (hingeSide === 'driver');
    const hingeX = pivotX;
    const latchX = isDriverHinge ? (width / 2 - pSize / 2) : (-width / 2 + pSize / 2);

    const baseSleeveH = Math.max(0.18, boxH);
    const innerBarLength = baseSleeveH + 0.02;
    const jointY = towerBottomY + baseSleeveH;
    const baseSleeveCenterY = towerBottomY + baseSleeveH / 2;
    const upperSlideCenterY = towerTopY - innerBarLength / 2;

    const telescopicMat = mats.telescopicMid || new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      metalness: 0.80,
      roughness: 0.20,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.22
    });
    const collarMat = mats.telescopicBracket || mats.weldedSteelMetalon;
    const pinHoleMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const maxTowerHalf = (length / 2) - pSize;
    const towerHalfZ = Math.min(maxTowerHalf, boxL / 2 + 0.14);
    // As torres fixas de sustentação ficam nas longarinas externas (fora da área central dos canos de PVC)
    // e avançam para a frente até a altura das sapatas dianteiras de ancoragem (zCenter + 0.85m),
    // garantindo apoio rígido, firme e direto sobre os pontos de fixação do teto do veículo.
    const frontTowerZ = Math.min(zInnerFront - pSize / 2, Math.min(boxCenterZ + towerHalfZ, zCenter + 0.85));
    const rearTowerZ = Math.max(zInnerRear + pSize / 2, isRear ? (zPipeClearRear + pSize / 2) : (boxCenterZ - (boxL / 2 + 0.12)));
    const towerZCoords = [rearTowerZ, frontTowerZ];

    const buildTower = (xPos: number, zPos: number, roleLabel: string, outwardSign: number, destGroup: THREE.Group = targetGroup) => {
      if (!isTelescopic) {
        const fixedTowerH = Math.max(0.05, towerTopY - towerBottomY);
        const fixedTowerCenterY = (towerBottomY + towerTopY) / 2;
        const fixedTower = isTSlot
          ? AluminumExtrusionFactory.createProfileMesh(fixedTowerH, frameMat, { axis: 'y', size: 0.040 })
          : MetalonTubeFactory.createTubeMesh(fixedTowerH, frameMat, { axis: 'y', size: pSize, thickness: thickness40M });
        fixedTower.position.set(xPos, fixedTowerCenterY, zPos);
        fixedTower.castShadow = true;
        fixedTower.userData = {
          isBar: true,
          barLength: fixedTowerH,
          barLabel: `Torre Fixa de Sustentação (${roleLabel})`,
          profileSpec: profileSpec40
        };
        destGroup.add(fixedTower);
        return;
      }

      // Camisa Inferior
      const lowerTower = isTSlot
        ? AluminumExtrusionFactory.createProfileMesh(baseSleeveH, frameMat, { axis: 'y', size: 0.040 })
        : MetalonTubeFactory.createTubeMesh(baseSleeveH, frameMat, { axis: 'y', size: pSize, thickness: thickness40M });
      lowerTower.position.set(xPos, baseSleeveCenterY, zPos);
      lowerTower.castShadow = true;
      lowerTower.userData = {
        isBar: true,
        isTelescopicRail: true,
        barLength: baseSleeveH,
        barLabel: `Torre Base Fixa (${roleLabel})`,
        profileSpec: profileSpec40
      };
      destGroup.add(lowerTower);

      // Coluna Telescópica Interna
      const upperSlide = isTSlot
        ? AluminumExtrusionFactory.createProfileMesh(innerBarLength, telescopicMat, { axis: 'y', size: 0.030 })
        : MetalonTubeFactory.createTubeMesh(innerBarLength, telescopicMat, { axis: 'y', size: 0.030, thickness: thickness30M });
      upperSlide.position.set(xPos, upperSlideCenterY, zPos);
      upperSlide.castShadow = true;
      upperSlide.userData = {
        isBar: true,
        isTelescopicRail: true,
        barLength: innerBarLength,
        barLabel: `Coluna Telescópica de Ajuste de Altura (${roleLabel})`,
        profileSpec: profileSpec30
      };
      destGroup.add(upperSlide);

      // Colar e Pino
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.022, 0.046), collarMat);
      collar.position.set(xPos, jointY, zPos);
      destGroup.add(collar);

      const lockPin = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.056, 12), mats.toggleClampGrip || collarMat);
      lockPin.rotation.z = Math.PI / 2;
      lockPin.position.set(xPos + outwardSign * 0.006, jointY, zPos);
      destGroup.add(lockPin);

      // Furos CNC
      const holeStep = 0.030;
      const totalHolesOnBar = Math.floor((innerBarLength - 0.06) / holeStep);
      for (let h = 1; h <= totalHolesOnBar; h++) {
        const hy = (towerTopY - innerBarLength) + 0.03 + h * holeStep;
        if (hy <= jointY + 0.014 || hy >= towerTopY - 0.015) continue;
        const holeDot = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.032, 10), pinHoleMat);
        holeDot.rotation.z = Math.PI / 2;
        holeDot.position.set(xPos, hy, zPos);
        destGroup.add(holeDot);
      }
    };

    towerZCoords.forEach(tz => {
      const hingeOutwardSign = isDriverHinge ? -1 : 1;
      buildTower(hingeX, tz, 'Dobradiça', hingeOutwardSign, targetGroup);
      CargoBoxHardware.buildStainlessHinge(hingeX, pivotElevationY, tz, targetGroup, {
        outwardSign: hingeOutwardSign,
        profileSize: pSize,
        isTelescopic,
        upperTargetGroup: hingeUpperLeavesGroup
      });

      // Torre de Sustentação de Apoio fica montada no grupo móvel superior (acompanha o rack) e prende no subchassi inferior
      const latchTarget = hingeUpperLeavesGroup || targetGroup;
      buildTower(latchX, tz, 'Apoio / Cadeado', -hingeOutwardSign, latchTarget);
      CargoBoxHardware.buildToggleClamp(latchX, towerBottomY + 0.01, tz, -hingeOutwardSign, targetGroup);
    });
  }
}
