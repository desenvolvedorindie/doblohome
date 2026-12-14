import * as THREE from 'three';
import { MaterialLibrary } from './Materials';
import { AluminumExtrusionFactory } from './AluminumExtrusion';
import { MetalonTubeFactory } from './MetalonTube';
import { StructureMaterial, AluminumColor, SteelProfileUnit, RackJointType, getSteelProfileSpec, getAluminumProfileSpec, getProfileDimM } from '../types';
import { UClampBracketBuilder } from './UClampBracket';
import { WeldBeadBuilder } from './WeldBead';
import { MIN_RACK_WIDTH_M } from './solar/SolarDefaults';

/**
 * Construtor do Quadro Base (220 x 140 cm) em Perfil 40x40 (T-Slot ou Metalon)
 * Inclui longarinas principais de 2,20m, travessas transversais de 1,32m, leito central
 * de apoio dos perfis guia c/ parafusos deslizantes, sapatas nas calhas da van e cantoneiras de fixação.
 */
export class BaseRackBuilder {
  static buildBaseRack(
    targetGroup: THREE.Group,
    rackMeshes: THREE.Mesh[],
    aluminumBracketsGroup: THREE.Group,
    weldGussetsGroup: THREE.Group,
    trayDims: any,
    zCenter: number,
    curBaseY: number,
    structureMaterial: StructureMaterial,
    aluminumColor: AluminumColor,
    cargoBoxEnabled: boolean,
    vanBaseY: number = 1.995,
    steelProfileUnit: SteelProfileUnit = 'mm',
    metalonThickness: number = 2.0,
    rackWidthInput?: number,
    rackLengthInput?: number,
    includeOverhangRibs: boolean = false,
    includeBedRibs: boolean = false,
    rackJointType: RackJointType = 'welded',
    singleFixedSupportConfig?: {
      cols: number;
      panelW: number;
      trayWidth: number;
      colGap?: number;
      hasOwnStructure: boolean;
    },
    groupOffsetZ: number = -1.20
  ) {
    const mats = MaterialLibrary.materials;
    const rack = new THREE.Group();

    const minPillarSpan = (trayDims && trayDims.trayLength) ? trayDims.trayLength : 0;
    const length = Math.max(rackLengthInput ?? 1.80, minPillarSpan);
    const width = rackWidthInput ?? MIN_RACK_WIDTH_M;
    const profileSize = getProfileDimM(40, steelProfileUnit);
    const thicknessM = Math.max(0.0005, (metalonThickness || 2.0) / 1000);
    const isTSlot = (structureMaterial === 'aluminum');
    const isAluTube = (structureMaterial === 'aluminum_tube');
    const isAluminum = isTSlot || isAluTube;
    const steelSpec40 = getSteelProfileSpec(40, steelProfileUnit, metalonThickness);

    const frameMat = isTSlot
      ? (aluminumColor === 'black' ? mats.aluminumProfileBlack : mats.aluminumProfileSilver)
      : isAluTube
        ? (aluminumColor === 'black' ? mats.aluminumTubeBlack : mats.aluminumTubeSilver)
        : mats.weldedSteelMetalon;

    const profileSpec40 = isTSlot
      ? 'Perfil T-Slot 40x40'
      : isAluTube
        ? getAluminumProfileSpec('40x40', steelProfileUnit, metalonThickness)
        : steelSpec40;

    // 1. Longarinas Principais (2.20m ao longo do teto)
    let barLeft, barRight;
    if (isTSlot) {
      barLeft = AluminumExtrusionFactory.createProfileMesh(length, frameMat, { axis: 'z', showCutFace: true, addCaps: true });
      barRight = AluminumExtrusionFactory.createProfileMesh(length, frameMat, { axis: 'z', showCutFace: true, addCaps: true });
    } else {
      barLeft = MetalonTubeFactory.createTubeMesh(length, frameMat, { axis: 'z', size: profileSize, thickness: thicknessM, showCutFace: true, addCaps: true });
      barRight = MetalonTubeFactory.createTubeMesh(length, frameMat, { axis: 'z', size: profileSize, thickness: thicknessM, showCutFace: true, addCaps: true });
    }

    barLeft.position.set(-width / 2 + profileSize / 2, curBaseY, zCenter);
    barLeft.castShadow = true;
    barLeft.userData = { isBar: true, barLength: length, barLabel: 'Longarina Lateral do Rack Base', profileSpec: profileSpec40 };
    rack.add(barLeft);
    rackMeshes.push(barLeft);

    barRight.position.set(width / 2 - profileSize / 2, curBaseY, zCenter);
    barRight.castShadow = true;
    barRight.userData = { isBar: true, barLength: length, barLabel: 'Longarina Lateral do Rack Base', profileSpec: profileSpec40 };
    rack.add(barRight);
    rackMeshes.push(barRight);

    // 2. Travessas Transversais Contínuas (Apenas Dianteira e Traseira de ponta a ponta)
    const crossBarLength = width - profileSize * 2;
    const zFront = zCenter + length / 2 - profileSize / 2;
    const zRear = zCenter - length / 2 + profileSize / 2;
    const tL = (trayDims && trayDims.trayLength) ? trayDims.trayLength : 1.08;
    const maxMidHalf = (length / 2) - profileSize * 3;
    const midHalf = Math.min(maxMidHalf, Math.max(0.20, (tL / 2) - 0.015));
    const zMidFront = zCenter + midHalf;
    const zMidRear = zCenter - midHalf;
    const crossZConfigs = [
      { z: zFront, label: 'Travessa Transversal do Rack Base (Dianteira)' },
      { z: zRear, label: 'Travessa Transversal do Rack Base (Traseira)' }
    ];

    // Limites úteis das longarinas originais da Fiat Doblò em Z local (tubo de z=-1.95 a -0.20, pedestais em -1.87 e -0.28)
    const railMinLocalZ = -1.81 - groupOffsetZ;
    const railMaxLocalZ = -0.34 - groupOffsetZ;
    const zClampFront = !cargoBoxEnabled
      ? +Math.max(zRear, Math.min(zFront, railMaxLocalZ)).toFixed(4)
      : zFront;
    const zClampRear = !cargoBoxEnabled
      ? +Math.min(zFront, Math.max(zRear, railMinLocalZ)).toFixed(4)
      : zRear;

    if (!cargoBoxEnabled) {
      if (Math.abs(zClampFront - zFront) > 0.03) {
        crossZConfigs.push({ z: zClampFront, label: 'Travessa Transversal de Fixação nas Longarinas (Dianteira)' });
      }
      if (Math.abs(zClampRear - zRear) > 0.03 && Math.abs(zClampRear - zClampFront) > 0.05) {
        crossZConfigs.push({ z: zClampRear, label: 'Travessa Transversal de Fixação nas Longarinas (Traseira)' });
      }
    }
    const crossZPositions = crossZConfigs.map(c => c.z);

    crossZConfigs.forEach(cfg => {
      let crossBar;
      if (isTSlot) {
        crossBar = AluminumExtrusionFactory.createProfileMesh(crossBarLength, frameMat, { axis: 'x' });
      } else {
        crossBar = MetalonTubeFactory.createTubeMesh(crossBarLength, frameMat, { axis: 'x', size: profileSize, thickness: thicknessM });
      }
      crossBar.position.set(0, curBaseY, cfg.z);
      crossBar.castShadow = true;
      crossBar.userData = { isBar: true, barLength: crossBarLength, barLabel: cfg.label, profileSpec: profileSpec40 };
      rack.add(crossBar);
      rackMeshes.push(crossBar);
    });

    // 2.1 Segmentos Longitudinais Centrais de Apoio e Leito das Gavetas
    // Otimizado: remove ferragens ociosas nos balanços dianteiro e traseiro, mantendo apenas o leito sob a bandeja
    const midX = Math.max(0.34, +((width - profileSize * 2) * 0.25).toFixed(3));
    const midXPositions = [-midX, midX];
    const longitudinalSpans: { len: number; z: number }[] = [
      {
        len: (zMidFront - profileSize / 2) - (zMidRear + profileSize / 2),
        z: ((zMidFront - profileSize / 2) + (zMidRear + profileSize / 2)) / 2
      }
    ];

    if (includeOverhangRibs) {
      longitudinalSpans.push(
        {
          len: (zFront - profileSize / 2) - (zMidFront + profileSize / 2),
          z: ((zFront - profileSize / 2) + (zMidFront + profileSize / 2)) / 2
        },
        {
          len: (zMidRear - profileSize / 2) - (zRear + profileSize / 2),
          z: ((zMidRear - profileSize / 2) + (zRear + profileSize / 2)) / 2
        }
      );
    }

    if (includeBedRibs) {
      midXPositions.forEach(mx => {
        longitudinalSpans.forEach(span => {
          if (span.len <= 0.02) return;
          let midBar;
          if (isTSlot) {
            midBar = AluminumExtrusionFactory.createProfileMesh(span.len, frameMat, { axis: 'z' });
          } else {
            midBar = MetalonTubeFactory.createTubeMesh(span.len, frameMat, { axis: 'z', size: profileSize, thickness: thicknessM });
          }
          midBar.position.set(mx, curBaseY, span.z);
          midBar.castShadow = true;
          midBar.userData = { isBar: true, barLength: span.len, barLabel: 'Longarina Central de Apoio do Leito', profileSpec: profileSpec40 };
          rack.add(midBar);
          rackMeshes.push(midBar);
        });
      });
    }

    // 2.2 Longarinas Contínuas 40x40 Niveladas com a Estrutura para Encaixe das Placas (1 nível fixo)
    if (singleFixedSupportConfig) {
      const innerSpanLen = Math.max(0.2, +(length - profileSize * 2).toFixed(4));
      const outerLongX = width / 2 - profileSize / 2;
      const colGap = singleFixedSupportConfig.colGap ?? 0.042;
      const panelsNetW =
        singleFixedSupportConfig.cols * singleFixedSupportConfig.panelW +
        Math.max(0, singleFixedSupportConfig.cols - 1) * colGap;
      // Posição ideal da longarina que abraça a borda externa da placa sem cruzar através dela
      const edgeFrameX = +(panelsNetW / 2 + 0.001 + profileSize / 2).toFixed(3);
      const gapToOuterBar = outerLongX - edgeFrameX;
      const longarinaPositions: Array<{ x: number; label: string }> = [];

      if (singleFixedSupportConfig.cols <= 1) {
        if (gapToOuterBar >= profileSize + 0.005) {
          longarinaPositions.push(
            { x: -edgeFrameX, label: 'Longarina Interna de Apoio das Placas (Esquerda)' },
            { x: edgeFrameX, label: 'Longarina Interna de Apoio das Placas (Direita)' }
          );
        }
      } else {
        longarinaPositions.push({ x: 0, label: 'Longarina Central de Apoio das Placas' });
        if (gapToOuterBar >= profileSize + 0.005) {
          longarinaPositions.push(
            { x: -edgeFrameX, label: 'Longarina Longitudinal de Apoio das Placas (Esquerda)' },
            { x: edgeFrameX, label: 'Longarina Longitudinal de Apoio das Placas (Direita)' }
          );
        }
      }

      longarinaPositions.forEach((lp) => {
        let supportBar;
        if (isTSlot) {
          supportBar = AluminumExtrusionFactory.createProfileMesh(innerSpanLen, frameMat, { axis: 'z', showCutFace: true });
        } else {
          supportBar = MetalonTubeFactory.createTubeMesh(innerSpanLen, frameMat, { axis: 'z', size: profileSize, thickness: thicknessM, showCutFace: true });
        }
        supportBar.position.set(lp.x, curBaseY, zCenter);
        supportBar.castShadow = true;
        supportBar.userData = { isBar: true, barLength: innerSpanLen, barLabel: lp.label, profileSpec: profileSpec40 };
        rack.add(supportBar);
        rackMeshes.push(supportBar);
      });
    }

    // 3. Cantoneiras de alumínio vs Cordões de solda contínuos
    if (isTSlot || rackJointType === 'aluminum_corner_bracket') {
      AluminumExtrusionFactory.addRackBrackets(aluminumBracketsGroup, width, length, zCenter, curBaseY, profileSize, []);
      aluminumBracketsGroup.visible = true;
      weldGussetsGroup.visible = false;
    } else {
      aluminumBracketsGroup.visible = false;
      WeldBeadBuilder.addBaseRackWelds(weldGussetsGroup, width, length, zCenter, curBaseY, profileSize, crossZPositions);
      weldGussetsGroup.visible = true;
    }

    // 4. Presilhas em U com 2 Parafusos de fixação nas longarinas do teto da Doblò (apenas quando sem baú)
    // Alinhadas perfeitamente sob as travessas dianteira e traseira zFront e zRear
    if (!cargoBoxEnabled) {
      const riserH = 0.06;
      const riserY = vanBaseY - profileSize / 2 - riserH / 2;
      // As longarinas do teto da Fiat Doblò têm exatamente 110cm de distância entre seus centros (±0.55m).
      const longarinaX = 0.55;
      const risersPos = [
        [-longarinaX, riserY, zClampFront],
        [longarinaX, riserY, zClampFront],
        [-longarinaX, riserY, zClampRear],
        [longarinaX, riserY, zClampRear]
      ];
      risersPos.forEach((p, idx) => {
        const clamp = UClampBracketBuilder.create({
          label: `Presilha em U / Sapata com 2 Parafusos (Rack Base #${idx + 1})`,
          profileSpec: 'Presilha em U c/ 2 Parafusos M8 e Porcas Travantes',
          isSubchassis: true
        });
        clamp.position.set(p[0], p[1], p[2]);
        rack.add(clamp);
        rackMeshes.push(clamp);
      });
    }

    targetGroup.add(rack);
  }
}

