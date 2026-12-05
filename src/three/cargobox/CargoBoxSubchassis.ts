import * as THREE from 'three';
import { MaterialLibrary } from '../Materials';
import { AluminumExtrusionFactory } from '../AluminumExtrusion';
import { MetalonTubeFactory } from '../MetalonTube';
import { StructureMaterial, AluminumColor, SteelProfileUnit, WaterTankPipePlacement, getSteelProfileSpec, getMetalonGauge } from '../../types';
import { CargoBoxHardware } from './CargoBoxHardware';
import { UClampBracketBuilder } from '../UClampBracket';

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
  waterTankPipePlacement?: WaterTankPipePlacement;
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
    const isWaterTankInside = isWaterTank && params.waterTankPipePlacement !== 'outside';
    const diameterMm = Math.max(80, Math.min(350, Math.round(params.waterTankDiameterMm || 200)));
    const pipeRadiusM = (diameterMm / 2) / 1000;
    const isRear = params.waterTankConnectionPosition === 'rear';

    const zInnerFront = (zCenter + length / 2) - pSize;
    const zInnerRear = (zCenter - length / 2) + pSize;

    // Vão livre seguro fora da área ocupada pelos canos de PVC transversais
    const zPipeClearFront = isWaterTankInside
      ? (isRear ? zInnerFront - 0.020 : (zInnerFront - 2 * pipeRadiusM - 0.025))
      : zInnerFront - 0.020;
    const zPipeClearRear = isWaterTankInside
      ? (isRear ? (zInnerRear + 2 * pipeRadiusM + 0.025) : zInnerRear + 0.020)
      : zInnerRear + 0.020;

    const boxSupportHalf = Math.min(boxL / 2 - 0.10, 0.65);
    const safeSupportHalfFront = Math.max(0.12, Math.min(boxSupportHalf, zPipeClearFront - boxCenterZ - pSize / 2));
    const safeSupportHalfRear = Math.max(0.12, Math.min(boxSupportHalf, boxCenterZ - zPipeClearRear - pSize / 2));

    const crossH = 0.030; // 30mm de altura vertical (perfil 30x60)
    const crossW = 0.060; // 60mm de largura longitudinal (perfil 30x60)
    const yCross = yBase + pSize / 2 - crossH / 2; // face superior nivelada com o topo das longarinas 40x40
    const profileSpecCross30x60 = (isTSlot || isAluTube)
      ? `Tubo Retangular Alumínio 30×60×${metalonThickness30.toFixed(1)}mm`
      : (steelProfileUnit === 'inch'
        ? `Metalon 30×60 × ${metalonThickness30.toFixed(1)}mm (${getMetalonGauge(metalonThickness30)})`
        : `Metalon 30×60 × ${metalonThickness30.toFixed(1)}mm`);

    const fullCrossLength = width - pSize * 2;

    const zFrontCross = zCenter + length / 2 - crossW / 2;
    const zRearCross = zCenter - length / 2 + crossW / 2;

    const crossbarsConfig: { z: number; length: number; label: string }[] = [];

    // Travessa dianteira de extremidade do subchassi (inteiriça)
    crossbarsConfig.push({
      z: zFrontCross,
      length: fullCrossLength,
      label: 'Travessa do Subchassi (Dianteira)'
    });

    // 2 travessas dedicadas de apoio ao baú e fixação nas presilhas do teto da van
    // Alinhadas exatamente com as presilhas em U (1,00m entre eixos: zCenter ± sapataOffsetZ)
    const sapataOffsetZ = 0.50; // Presilhas aproximadas do centro (distância longitudinal de 1,00m entre eixos)
    const zBoxFront = zCenter + sapataOffsetZ;
    const zBoxRear = zCenter - sapataOffsetZ;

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
      const cross = MetalonTubeFactory.createTubeMesh(cfg.length, frameMat, {
        axis: 'x',
        width: crossW,
        height: crossH,
        thickness: thickness30M,
        showCutFace: true,
        addCaps: true
      });
      cross.position.set(0, yCross, cfg.z);
      cross.castShadow = true;
      cross.userData = { isBar: true, barLength: cfg.length, barLabel: cfg.label, profileSpec: profileSpecCross30x60 };
      targetGroup.add(cross);
    });

    // 3. Presilhas em U com 2 Parafusos de fixação nas longarinas do teto da Doblò (110cm entre centros: ±0.55m)
    // Alinhadas exatamente sob as travessas 30x60 do subchassi em zBoxFront e zBoxRear
    const riserH = 0.06;
    const riserY = (yCross - crossH / 2) - riserH / 2;
    const longarinaX = 0.55;
    const risersPos = [
      [-longarinaX, riserY, zBoxFront],
      [longarinaX, riserY, zBoxFront],
      [-longarinaX, riserY, zBoxRear],
      [longarinaX, riserY, zBoxRear]
    ];
    risersPos.forEach((p, idx) => {
      const clamp = UClampBracketBuilder.create({
        label: `Presilha em U / Sapata com 2 Parafusos (Subchassi Base #${idx + 1})`,
        profileSpec: 'Presilha em U c/ 2 Parafusos M8 e Porcas Travantes',
        isSubchassis: true
      });
      clamp.position.set(p[0], p[1], p[2]);
      targetGroup.add(clamp);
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

    // As torres fixas de sustentação ficam nas longarinas externas (fora da área central dos canos de PVC).
    // A torre dianteira posiciona-se no canto mais frontal possível (alinhada à travessa dianteira de extremidade zFrontCross).
    const frontTowerZ = zCenter + length / 2 - pSize / 2;
    const rearTowerZ = Math.max(zInnerRear + pSize / 2, isRear ? (zPipeClearRear + pSize / 2) : (boxCenterZ - (boxL / 2 + 0.12)));
    const towerZCoords = [rearTowerZ, frontTowerZ];

    const buildTower = (xPos: number, zPos: number, roleLabel: string, outwardSign: number, destGroup: THREE.Group = targetGroup) => {
      const isTiltingFoot = roleLabel.includes('Apoio') || roleLabel.includes('Basculante');
      const rubberThick = isTiltingFoot ? 0.008 : 0; // 8mm de borracha vulcanizada amortecedora

      if (isTiltingFoot) {
        // Sapata de Borracha Vulcanizada Anti-Vibração no pé do basculante
        const rubberSize = pSize + 0.004; // 44mm (aba protetora 2mm em cada lado do perfil 40x40)
        const rubberMat = mats.tireRubber || mats.blackPlastic || new THREE.MeshStandardMaterial({
          color: 0x18181b,
          roughness: 0.90,
          metalness: 0.10
        });

        // Bloco amortecedor de borracha
        const rubberFoot = new THREE.Mesh(
          new THREE.BoxGeometry(rubberSize, rubberThick, rubberSize),
          rubberMat
        );
        rubberFoot.position.set(xPos, towerBottomY + rubberThick / 2, zPos);
        rubberFoot.castShadow = true;
        rubberFoot.userData = {
          isHardware: true,
          isRubberFoot: true,
          barLabel: `Sapata de Borracha do Pé do Basculante (${roleLabel})`,
          profileSpec: 'Sapata de Borracha EPDM 44×44×8mm Anti-Vibração e Amortecimento'
        };
        destGroup.add(rubberFoot);

        // Inserto / parafuso central de fixação inox
        const screwMat = mats.allenScrew || mats.stainlessHinge || mats.aluminumProfileSilver;
        const rubberCore = new THREE.Mesh(
          new THREE.CylinderGeometry(0.006, 0.006, rubberThick + 0.001, 16),
          screwMat
        );
        rubberCore.position.set(xPos, towerBottomY + rubberThick / 2, zPos);
        destGroup.add(rubberCore);
      }

      const effectiveBottomY = towerBottomY + rubberThick;

      if (!isTelescopic) {
        const fixedTowerH = Math.max(0.05, towerTopY - effectiveBottomY);
        const fixedTowerCenterY = (effectiveBottomY + towerTopY) / 2;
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

        // Cap plástico de acabamento no topo da torre fixa
        const cap40 = MetalonTubeFactory.createMetalonCapMesh(0.040, 0.040, thickness40M, mats.metalonCap || mats.blackPlastic, { centered: false });
        cap40.rotation.x = -Math.PI / 2;
        cap40.position.set(xPos, towerTopY, zPos);
        destGroup.add(cap40);
        return;
      }

      // Camisa Inferior
      const sleeveH = Math.max(0.05, baseSleeveH - rubberThick);
      const sleeveCenterY = effectiveBottomY + sleeveH / 2;
      const lowerTower = isTSlot
        ? AluminumExtrusionFactory.createProfileMesh(sleeveH, frameMat, { axis: 'y', size: 0.040 })
        : MetalonTubeFactory.createTubeMesh(sleeveH, frameMat, { axis: 'y', size: pSize, thickness: thickness40M });
      lowerTower.position.set(xPos, sleeveCenterY, zPos);
      lowerTower.castShadow = true;
      lowerTower.userData = {
        isBar: true,
        isTelescopicRail: true,
        barLength: sleeveH,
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

      // Cap plástico de proteção e acabamento no topo da coluna da torre de sustentação
      const cap30 = MetalonTubeFactory.createMetalonCapMesh(0.030, 0.030, thickness30M, mats.metalonCap || mats.blackPlastic, { centered: false });
      cap30.rotation.x = -Math.PI / 2;
      cap30.position.set(xPos, towerTopY, zPos);
      destGroup.add(cap30);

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
