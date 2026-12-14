import * as THREE from 'three';
import { MaterialLibrary } from './Materials';
import { AluminumExtrusionFactory } from './AluminumExtrusion';
import { MetalonTubeFactory } from './MetalonTube';
import { StructureMaterial, AluminumColor, SteelProfileUnit, getSteelProfileSpec, getAluminumProfileSpec, getProfileDimM } from '../types';
import { MIN_RACK_WIDTH_M } from './solar/SolarDefaults';

/**
 * Construtor dos Pilares de Sustentação Vertical e Berço Estrutural do Nível 2
 * Eleva a bandeja superior apoiando-se diretamente sobre as longarinas do rack base,
 * com travessas superiores inteiriças que passam por cima dos pilares e servem de berço,
 * eliminando a necessidade de braços de topo intermediários.
 */
export class SpacerPostsBuilder {
  static addSpacerPosts(
    targetGroup: THREE.Group,
    l2Width: number,
    l2Length: number,
    yFrom: number,
    yTo: number,
    zCenter: number,
    structureMaterial: StructureMaterial = 'aluminum',
    aluminumColor: AluminumColor = 'silver',
    steelProfileUnit: SteelProfileUnit = 'mm',
    metalonThickness: number = 1.5,
    rackWidthInput?: number,
    includeUpperCrossbars: boolean = true,
    upperFrameGroup?: THREE.Group,
    lowerTrayWidth?: number,
    rackLengthInput?: number,
    occupiedThreeBoltGuides?: { longitudinalX?: number[]; lateralZ?: number[] }
  ) {
    const destUpperGroup = upperFrameGroup ?? targetGroup;
    const mats = MaterialLibrary.materials;
    const isTSlot = (structureMaterial === 'aluminum');
    const isAluTube = (structureMaterial === 'aluminum_tube');
    const isAluminum = isTSlot || isAluTube;
    const thicknessM = Math.max(0.0005, (metalonThickness || 1.5) / 1000);
    const steelSpec30 = getSteelProfileSpec(30, steelProfileUnit, metalonThickness);
    const postMat = isTSlot
      ? (aluminumColor === 'black' ? mats.aluminumProfileBlack : mats.aluminumProfileSilver)
      : isAluTube
        ? (aluminumColor === 'black' ? mats.aluminumTubeBlack : mats.aluminumTubeSilver)
        : mats.weldedSteelMetalon;

    const profileSpec30 = isTSlot
      ? 'Perfil T-Slot 30x30'
      : isAluTube
        ? getAluminumProfileSpec('30x30', steelProfileUnit, metalonThickness)
        : steelSpec30;
    const postSize = getProfileDimM(30, steelProfileUnit); // 30 mm (mm) ou 1 ¼" = 31,75 mm (inch)
    const baseProfileSize = getProfileDimM(40, steelProfileUnit); // 40 mm (mm) ou 1 ½" = 38,1 mm (inch)

    // Longarinas externas do rack base (centros em ±(rackWidth / 2 - baseProfileSize / 2))
    const rackWidth = rackWidthInput ?? MIN_RACK_WIDTH_M;
    const rackOuterX = rackWidth / 2 - baseProfileSize / 2;

    // Longarinas laterais de apoio sob a bandeja L2
    const trayOuterX = l2Width / 2 - postSize / 2;
    const topRailX = trayOuterX;
    const railW = 0.024;
    // Os pilares de sustentação alinham-se para encostar diretamente na face dos trilhos de esquadria/janela,
    // garantindo sustentação física sem peças flutuando no ar
    const railTouchX = (l2Width / 2) + railW + postSize / 2;
    // Espaço livre interno necessário para a passagem da gaveta inferior do Nível 1
    const minLowerClearanceX = lowerTrayWidth ? (lowerTrayWidth / 2 + railW + postSize / 2) : 0;
    const requiredPillarX = Math.max(topRailX, railTouchX, minLowerClearanceX);
    // Os pilares de sustentação verticais apoiam-se diretamente sobre as longarinas externas do rack base
    const pillarX = rackOuterX;

    // O berço estrutural de topo (travessas e longarinas superiores) fica
    // imediatamente abaixo da bandeja do Nível 2 (yTo - postSize).
    const yTopRail = yTo - postSize;

    // Os pilares de sustentação verticais são encurtados para que o topo do pilar
    // sirva de assento/apoio para a face inferior das travessas superiores inteiriças.
    const yTopPillar = yTopRail - postSize / 2;
    const postH = Math.max(0.04, yTopPillar - yFrom);
    const yCenterPillar = yFrom + postH / 2;

    // Alinhamento longitudinal perfeito com o comprimento das placas / bandeja L2
    const zPillarFront = +(zCenter + (l2Length / 2 - postSize / 2)).toFixed(4);
    const zPillarRear = +(zCenter - (l2Length / 2 - postSize / 2)).toFixed(4);

    // 1. Pilares Verticais nos 4 cantos de apoio (assentados sobre as travessas do rack base)
    const pillarsConfig = [
      { xSign: -1, z: zPillarFront, label: 'Dianteira Esquerda' },
      { xSign: 1, z: zPillarFront, label: 'Dianteira Direita' },
      { xSign: -1, z: zPillarRear, label: 'Traseira Esquerda' },
      { xSign: 1, z: zPillarRear, label: 'Traseira Direita' }
    ];

    pillarsConfig.forEach(cfg => {
      const xP = cfg.xSign * pillarX;

      // Quando há guia deslizante 40×20mm (sistema 3 parafusos) ocupando exatamente o mesmo alinhamento
      // do pilar, a própria guia contínua já apoia o berço superior — omitir o pilar evita atravessar a corrediça.
      const clearTol = (postSize + 0.020) / 2 + 0.004; // 29mm (meio pilar 15mm + meia guia 10mm + folga 4mm)
      const hitsLongGuide = Boolean(
        occupiedThreeBoltGuides?.longitudinalX?.some(rx => Math.abs(Math.abs(xP) - rx) < clearTol)
      );
      const hitsLatGuide = Boolean(
        occupiedThreeBoltGuides?.lateralZ?.some(rz => Math.abs(cfg.z - rz) < clearTol)
      );
      if (hitsLongGuide || hitsLatGuide) return;

      let post;
      if (isTSlot) {
        post = AluminumExtrusionFactory.createProfileMesh(postH, postMat, { axis: 'y', size: postSize, showCutFace: true });
      } else {
        post = MetalonTubeFactory.createTubeMesh(postH, postMat, { axis: 'y', size: postSize, thickness: thicknessM, showCutFace: true });
      }
      post.position.set(xP, yCenterPillar, cfg.z);
      post.castShadow = true;
      post.userData = {
        isBar: true,
        barLength: postH,
        barLabel: `Pilar de Sustentação (${cfg.label})`,
        profileSpec: profileSpec30
      };
      targetGroup.add(post);
    });

    // 2. Travessas Transversais Inteiriças no TOPO (Dianteira e Traseira)
    // Berço estrutural que recebe a bandeja L2 cobrindo toda a sua largura
    if (includeUpperCrossbars) {
      const transLen = Math.max(l2Width, (pillarX + postSize / 2) * 2);
      const transCenterX = 0;

      const transPositions: { z: number; label: string }[] = [
        { z: zPillarFront, label: 'Dianteira' },
        { z: zPillarRear, label: 'Traseira' }
      ];

      transPositions.forEach(tp => {
        let transMesh;
        if (isTSlot) {
          transMesh = AluminumExtrusionFactory.createProfileMesh(transLen, postMat, { axis: 'x', size: postSize, showCutFace: true, addCaps: true });
        } else {
          transMesh = MetalonTubeFactory.createTubeMesh(transLen, postMat, { axis: 'x', size: postSize, thickness: thicknessM, showCutFace: true, addCaps: true });
        }
        transMesh.position.set(transCenterX, yTopRail, tp.z);
        transMesh.castShadow = true;
        transMesh.userData = {
          isBar: true,
          barLength: transLen,
          barLabel: `Travessa Superior (${tp.label})`,
          profileSpec: profileSpec30
        };
        destUpperGroup.add(transMesh);
      });
    }

    // 3. Longarinas Longitudinais Superiores de Apoio (UMA em cada lateral, sem duplicidade)
    // Conectam perfeitamente entre a face interna da travessa traseira e da dianteira,
    // com comprimento fiel e restrito às dimensões das placas / bandeja L2.
    const zLongStart = +(zPillarRear + postSize / 2).toFixed(4);
    const zLongEnd = +(zPillarFront - postSize / 2).toFixed(4);
    const longLen = Math.max(0.05, +(zLongEnd - zLongStart).toFixed(4));
    const longCenterZ = +((zLongStart + zLongEnd) / 2).toFixed(4);

    const longSides = [
      { xSign: -1, label: 'Esquerda' },
      { xSign: 1, label: 'Direita' }
    ];

    longSides.forEach(side => {
      // Longarina única apoiada na lateral sob as placas / bandeja L2
      const xPos = side.xSign * topRailX;
      let longMesh;
      if (isTSlot) {
        longMesh = AluminumExtrusionFactory.createProfileMesh(longLen, postMat, { axis: 'z', size: postSize, showCutFace: true });
      } else {
        longMesh = MetalonTubeFactory.createTubeMesh(longLen, postMat, { axis: 'z', size: postSize, thickness: thicknessM, showCutFace: true });
      }
      longMesh.position.set(xPos, yTopRail, longCenterZ);
      longMesh.castShadow = true;
      longMesh.userData = {
        isBar: true,
        barLength: longLen,
        barLabel: `Longarina Superior de Apoio (${side.label})`,
        profileSpec: profileSpec30
      };
      destUpperGroup.add(longMesh);
    });
  }
}

