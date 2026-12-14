import * as THREE from 'three';
import { MaterialLibrary } from '../Materials';
import { AluminumExtrusionFactory } from '../AluminumExtrusion';
import { MetalonTubeFactory } from '../MetalonTube';
import { SolarPanelBuilder } from '../SolarPanelBuilder';
import { StructureMaterial, AluminumColor, SteelProfileUnit, RackJointType, SlideRailType, getSteelProfileSpec, getAluminumProfileSpec, getProfileDimM } from '../../types';
import { TrayDimensions } from './TrayTypes';
import { WeldBeadBuilder } from '../WeldBead';

export class TrayLevelBuilder {
  /**
   * Constrói uma bandeja individual com quadro de perfil 30x30,
   * travessas de reforço contra vento e os painéis solares flexíveis instalados.
   */
  static buildTrayLevel(
    targetGroup: THREE.Group,
    trayDims: TrayDimensions,
    xCenter: number,
    yLevel: number,
    zCenter: number,
    levelIndex: number,
    labelText: string,
    structureMaterial: StructureMaterial = 'aluminum',
    aluminumColor: AluminumColor = 'silver',
    panelThickness: number = 0.003,
    panelSpecs?: any,
    steelProfileUnit: SteelProfileUnit = 'mm',
    metalonThickness: number = 1.5,
    skipPerimeterFrame: boolean = false,
    rackJointType: RackJointType = 'welded',
    slideRailType: SlideRailType = 'window_profile',
    motionDirection: 'longitudinal' | 'lateral' = 'longitudinal',
    directionSign: number = 0,
    skipCenterLongBar: boolean = false
  ) {
    const mats = MaterialLibrary.materials;
    const tray = new THREE.Group();
    tray.name = labelText;

    const isTSlot = (structureMaterial === 'aluminum');
    const isAluTube = (structureMaterial === 'aluminum_tube');
    const thicknessM = Math.max(0.0005, (metalonThickness || 1.5) / 1000);
    const steelSpec30 = getSteelProfileSpec(30, steelProfileUnit, metalonThickness);
    const frameMat = isTSlot
      ? (aluminumColor === 'black' ? mats.aluminumProfileBlack : mats.aluminumProfileSilver)
      : isAluTube
        ? (aluminumColor === 'black' ? mats.aluminumTubeBlack : mats.aluminumTubeSilver)
        : mats.weldedSteelMetalon;

    const profileSpec30 = isTSlot
      ? 'Perfil T-Slot 30x30'
      : isAluTube
        ? getAluminumProfileSpec('30x30', steelProfileUnit, metalonThickness)
        : steelSpec30;

    const tW = trayDims.trayWidth;
    const tL = trayDims.trayLength;
    const profileH = getProfileDimM(30, steelProfileUnit); // 30mm (mm) ou 1 ¼" = 31,75mm (inch)
    const innerTrayW = Math.max(0.10, tW - (profileH * 2));

    // Na fixação por 3 parafusos, a longarina da bandeja se estende para dentro da estrutura
    // para que os parafusos anti-tombamento fiquem sempre engastados dentro da guia do rack (antes do final)
    const isBoltSlide = (slideRailType === 'three_bolts');
    const tailExtension = (isBoltSlide && directionSign !== 0) ? 0.22 : 0;
    const longarinaLength = +(tL + tailExtension).toFixed(4);
    const longarinaZ = +(zCenter - directionSign * (tailExtension / 2)).toFixed(4);

    const includeFrontBar = !skipPerimeterFrame && (directionSign !== -1);
    const includeRearBar = !skipPerimeterFrame && (directionSign !== 1);

    // Quadro Perimetral da Bandeja (se não estiver usando a estrutura superior existente)
    if (!skipPerimeterFrame) {
      let sideL, sideR;

      if (isTSlot) {
        sideL = AluminumExtrusionFactory.createProfileMesh(longarinaLength, frameMat, { axis: 'z', size: profileH, showCutFace: true, addCaps: true });
        sideR = AluminumExtrusionFactory.createProfileMesh(longarinaLength, frameMat, { axis: 'z', size: profileH, showCutFace: true, addCaps: true });
      } else {
        sideL = MetalonTubeFactory.createTubeMesh(longarinaLength, frameMat, { axis: 'z', size: profileH, thickness: thicknessM, showCutFace: true, addCaps: true });
        sideR = MetalonTubeFactory.createTubeMesh(longarinaLength, frameMat, { axis: 'z', size: profileH, thickness: thicknessM, showCutFace: true, addCaps: true });
      }

      sideL.position.set(xCenter - tW / 2 + profileH / 2, yLevel, longarinaZ);
      sideR.position.set(xCenter + tW / 2 - profileH / 2, yLevel, longarinaZ);

      sideL.userData = { isBar: true, barLength: longarinaLength, barLabel: `Longarina da Bandeja${tailExtension > 0 ? ' c/ Extensão Guia' : ''} (${labelText})`, profileSpec: profileSpec30 };
      sideR.userData = { isBar: true, barLength: longarinaLength, barLabel: `Longarina da Bandeja${tailExtension > 0 ? ' c/ Extensão Guia' : ''} (${labelText})`, profileSpec: profileSpec30 };

      tray.add(sideL);
      tray.add(sideR);

      if (includeFrontBar) {
        const frontBar = isTSlot
          ? AluminumExtrusionFactory.createProfileMesh(innerTrayW, frameMat, { axis: 'x', size: profileH })
          : MetalonTubeFactory.createTubeMesh(innerTrayW, frameMat, { axis: 'x', size: profileH, thickness: thicknessM });
        frontBar.position.set(xCenter, yLevel, zCenter + tL / 2 - profileH / 2);
        frontBar.userData = { isBar: true, barLength: innerTrayW, barLabel: `Travessa Frontal da Bandeja (${labelText})`, profileSpec: profileSpec30 };
        tray.add(frontBar);
      }

      if (includeRearBar) {
        const rearBar = isTSlot
          ? AluminumExtrusionFactory.createProfileMesh(innerTrayW, frameMat, { axis: 'x', size: profileH })
          : MetalonTubeFactory.createTubeMesh(innerTrayW, frameMat, { axis: 'x', size: profileH, thickness: thicknessM });
        rearBar.position.set(xCenter, yLevel, zCenter - tL / 2 + profileH / 2);
        rearBar.userData = { isBar: true, barLength: innerTrayW, barLabel: `Travessa Traseira da Bandeja (${labelText})`, profileSpec: profileSpec30 };
        tray.add(rearBar);
      }

      // Travessa de fechamento da ponta da extensão da longarina
      if (tailExtension > 0 && directionSign !== 0) {
        let tailBar;
        if (isTSlot) {
          tailBar = AluminumExtrusionFactory.createProfileMesh(innerTrayW, frameMat, { axis: 'x', size: profileH });
        } else {
          tailBar = MetalonTubeFactory.createTubeMesh(innerTrayW, frameMat, { axis: 'x', size: profileH, thickness: thicknessM });
        }
        const tailZ = +(zCenter - directionSign * (tL / 2 + tailExtension - profileH / 2)).toFixed(4);
        tailBar.position.set(xCenter, yLevel, tailZ);
        tailBar.userData = { isBar: true, barLength: innerTrayW, barLabel: `Travessa de Fechamento da Extensão Guia (${labelText})`, profileSpec: profileSpec30 };
        tray.add(tailBar);
      }

      // As quinas da bandeja móvel utilizam perfis retos com ponteiras/caps nas pontas (sem corte em esquadria 45°)
      // portanto cordões de solda 45° nas quinas da bandeja foram removidos conforme solicitado.
    }

    // Barras estruturais centrais (divisórias entre os painéis)
    const pW = trayDims.panelW;
    const pL = trayDims.panelL;
    const cols = trayDims.cols;
    const rows = trayDims.rows;

    const hasOwnStructure = Boolean(panelSpecs?.hasAluminumFrame);
    const panelSpacing = (trayDims.panelSpacing !== undefined) ? trayDims.panelSpacing : 0.001;
    const panelFrameGap = (trayDims.panelFrameGap !== undefined) ? trayDims.panelFrameGap : 0.001;

    const gapCol = (cols > 1)
      ? (trayDims.colGapOverride !== undefined
          ? trayDims.colGapOverride
          : (hasOwnStructure ? panelSpacing : (panelSpacing > 0 ? panelSpacing : 0.030)))
      : 0.0;
    const gapRow = (rows > 1) ? (hasOwnStructure ? panelSpacing : (panelSpacing > 0 ? panelSpacing : 0.030)) : 0.0;
    const stepX = pW + gapCol;
    const stepZ = pL + gapRow;

    const startX = xCenter - ((cols - 1) * stepX) / 2;
    const startZ = zCenter - ((rows - 1) * stepZ) / 2;

    // Quando o painel possui moldura/estrutura própria em alumínio (hasAluminumFrame),
    // dispensam-se as barras intermediárias (divisórias), mantendo apenas o quadro perimetral da bandeja.
    if (!hasOwnStructure) {
      const midLongBarPositions: number[] = [];
      if (cols > 1) {
        const divLength = tL - (profileH * 2);
        for (let c = 0; c < cols - 1; c++) {
          const xDiv = startX + c * stepX + (pW / 2) + (gapCol / 2);
          midLongBarPositions.push(xDiv);
          if (skipCenterLongBar && Math.abs(xDiv - xCenter) < 0.02) {
            continue;
          }
          let midLongBar;
          if (isTSlot) {
            midLongBar = AluminumExtrusionFactory.createProfileMesh(divLength, frameMat, { axis: 'z', size: profileH });
          } else {
            midLongBar = MetalonTubeFactory.createTubeMesh(divLength, frameMat, { axis: 'z', size: profileH, thickness: thicknessM });
          }
          midLongBar.position.set(xDiv, yLevel, zCenter);
          midLongBar.castShadow = true;
          midLongBar.userData = { isBar: true, barLength: divLength, barLabel: 'Longarina Central da Bandeja', profileSpec: profileSpec30 };
          tray.add(midLongBar);
        }
      }

      if (rows > 1) {
        for (let r = 0; r < rows - 1; r++) {
          const zDiv = startZ + r * stepZ + (pL / 2) + (gapRow / 2);

          if (cols === 1) {
            const divWidth = tW - (profileH * 2);
            let midCrossBar;
            if (isTSlot) {
              midCrossBar = AluminumExtrusionFactory.createProfileMesh(divWidth, frameMat, { axis: 'x', size: profileH });
            } else {
              midCrossBar = MetalonTubeFactory.createTubeMesh(divWidth, frameMat, { axis: 'x', size: profileH, thickness: thicknessM });
            }
            midCrossBar.position.set(xCenter, yLevel, zDiv);
            midCrossBar.castShadow = true;
            midCrossBar.userData = { isBar: true, barLength: divWidth, barLabel: 'Travessa Divisória da Bandeja', profileSpec: profileSpec30 };
            tray.add(midCrossBar);
          } else {
            const xBounds = [
              xCenter - tW / 2 + profileH,
              ...midLongBarPositions,
              xCenter + tW / 2 - profileH
            ];

            for (let b = 0; b < xBounds.length - 1; b++) {
              const xLeft = (b === 0) ? xBounds[b] : (xBounds[b] + profileH / 2);
              const xRight = (b === xBounds.length - 2) ? xBounds[b + 1] : (xBounds[b + 1] - profileH / 2);
              const segW = xRight - xLeft;
              if (segW <= 0.01) continue;

              const segCenterX = (xLeft + xRight) / 2;
              let segMesh;
              if (isTSlot) {
                segMesh = AluminumExtrusionFactory.createProfileMesh(segW, frameMat, { axis: 'x', size: profileH });
              } else {
                segMesh = MetalonTubeFactory.createTubeMesh(segW, frameMat, { axis: 'x', size: profileH, thickness: thicknessM });
              }
              segMesh.position.set(segCenterX, yLevel, zDiv);
              segMesh.castShadow = true;
              segMesh.userData = { isBar: true, barLength: segW, barLabel: 'Travessa Divisória da Bandeja', profileSpec: profileSpec30 };
              tray.add(segMesh);
            }
          }
        }
      }
    }

    // Instalação dos painéis solares flexíveis
    const maxPanels = (trayDims.panelCount !== undefined) ? trayDims.panelCount : (cols * rows);
    let countPlaced = 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (countPlaced >= maxPanels) break;

        const posX = startX + c * stepX;
        const posZ = startZ + r * stepZ;

        const effectiveThickness = (panelSpecs?.hasAluminumFrame)
          ? ((panelSpecs.frameProfileMm || 30) / 1000)
          : panelThickness;

        const hasOwnStructure = Boolean(panelSpecs?.hasAluminumFrame);
        const panelCorkSides = {
          left: (c === 0),
          right: (c === cols - 1),
          front: (r === rows - 1) ? includeFrontBar : (!hasOwnStructure),
          rear: (r === 0) ? includeRearBar : (!hasOwnStructure)
        };

        const panelMesh = SolarPanelBuilder.createFlexiblePanelMesh(
          pW,
          pL,
          effectiveThickness,
          panelSpecs?.hasAluminumFrame ? `PainelRigido_${levelIndex}_${r}_${c}` : `PainelFlexivel_${levelIndex}_${r}_${c}`,
          panelSpecs,
          panelCorkSides
        );

        // Painel solar encaixado na estrutura da bandeja no mesmo nível (mesma altura da borda superior)
        panelMesh.position.set(posX, yLevel + (profileH / 2) - (effectiveThickness / 2), posZ);
        tray.add(panelMesh);
        countPlaced++;
      }
    }

    // Filetes de cortiça entre placas solares adjacentes e entre placas e estrutura (junta de dilatação e isolamento acústico)
    const corkMat = mats.corkGasket || mats.weldedSteelMetalon;
    const effectiveThickness = (panelSpecs?.hasAluminumFrame)
      ? ((panelSpecs.frameProfileMm || 30) / 1000)
      : panelThickness;
    const panelY = yLevel + (profileH / 2) - (effectiveThickness / 2);

    // 1. Filetes de cortiça entre placas solares adjacentes (espaçamento ajustável)
    const spacingMmVal = +(panelSpacing * 1000).toFixed(1);
    const spacingLabel = Number.isInteger(spacingMmVal) ? `${Math.round(spacingMmVal)}mm` : `${spacingMmVal}mm`;
    const frameGapMmVal = +(panelFrameGap * 1000).toFixed(1);
    const frameGapLabel = Number.isInteger(frameGapMmVal) ? `${Math.round(frameGapMmVal)}mm` : `${frameGapMmVal}mm`;

    if (cols > 1 && panelSpacing > 0 && gapCol < 0.030) {
      for (let c = 0; c < cols - 1; c++) {
        for (let r = 0; r < rows; r++) {
          const xSeam = startX + c * stepX + pW / 2 + gapCol / 2;
          const posZ = startZ + r * stepZ;
          const corkColGeo = new THREE.BoxGeometry(panelSpacing, effectiveThickness * 0.96, pL * 0.98);
          const corkColMesh = new THREE.Mesh(corkColGeo, corkMat);
          corkColMesh.position.set(xSeam, panelY, posZ);
          corkColMesh.castShadow = false;
          corkColMesh.userData = {
            isCorkGasket: true,
            barLabel: `Filete de Cortiça ${spacingLabel} Entre Placas Solares`,
            profileSpec: `Fita de Cortiça ${spacingLabel} × ${Math.round(effectiveThickness * 1000)}mm`,
            material: 'Cortiça Emborrachada',
            purpose: 'Junta de vedação acústica e anti-atrito entre as placas solares adjacentes, prevenindo atrito e ruídos com a vibração veicular'
          };
          tray.add(corkColMesh);
        }
      }
    }

    if (rows > 1 && panelSpacing > 0) {
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols; c++) {
          const zSeam = startZ + r * stepZ + pL / 2 + gapRow / 2;
          const posX = startX + c * stepX;
          const corkRowGeo = new THREE.BoxGeometry(pW * 0.98, effectiveThickness * 0.96, panelSpacing);
          const corkRowMesh = new THREE.Mesh(corkRowGeo, corkMat);
          corkRowMesh.position.set(posX, panelY, zSeam);
          corkRowMesh.castShadow = false;
          corkRowMesh.userData = {
            isCorkGasket: true,
            barLabel: `Filete de Cortiça ${spacingLabel} Entre Placas Solares`,
            profileSpec: `Fita de Cortiça ${spacingLabel} × ${Math.round(effectiveThickness * 1000)}mm`,
            material: 'Cortiça Emborrachada',
            purpose: 'Junta de vedação acústica e anti-atrito entre as placas solares adjacentes, prevenindo atrito e ruídos com a vibração veicular'
          };
          tray.add(corkRowMesh);
        }
      }
    }

    // 2. Filetes de cortiça entre as placas e a estrutura perimetral (espaçamento ajustável placa-estrutura)
    if (panelFrameGap > 0) {
      const totalPanelsW = cols * pW + (cols - 1) * gapCol;
      const totalPanelsL = rows * pL + (rows - 1) * gapRow;

      // Filete lateral esquerdo (-X) entre a placa e a longarina esquerda
      const corkPerimLeftGeo = new THREE.BoxGeometry(panelFrameGap, effectiveThickness * 0.96, totalPanelsL * 0.98);
      const corkPerimLeft = new THREE.Mesh(corkPerimLeftGeo, corkMat);
      const xLeftPerim = startX - pW / 2 - panelFrameGap / 2;
      corkPerimLeft.position.set(xLeftPerim, panelY, zCenter);
      corkPerimLeft.castShadow = false;
      corkPerimLeft.userData = {
        isCorkGasket: true,
        barLabel: `Filete de Cortiça ${frameGapLabel} (Placa-Estrutura Lateral Esquerda)`,
        profileSpec: `Fita de Cortiça ${frameGapLabel} × ${Math.round(effectiveThickness * 1000)}mm`,
        material: 'Cortiça Emborrachada',
        purpose: 'Amortecimento de vibrações veiculares e isolamento acústico entre as placas e a estrutura de metalon'
      };
      tray.add(corkPerimLeft);

      // Filete lateral direito (+X) entre a placa e a longarina direita
      const corkPerimRight = new THREE.Mesh(corkPerimLeftGeo, corkMat);
      const xRightPerim = startX + (cols - 1) * stepX + pW / 2 + panelFrameGap / 2;
      corkPerimRight.position.set(xRightPerim, panelY, zCenter);
      corkPerimRight.castShadow = false;
      corkPerimRight.userData = {
        isCorkGasket: true,
        barLabel: `Filete de Cortiça ${frameGapLabel} (Placa-Estrutura Lateral Direita)`,
        profileSpec: `Fita de Cortiça ${frameGapLabel} × ${Math.round(effectiveThickness * 1000)}mm`,
        material: 'Cortiça Emborrachada',
        purpose: 'Amortecimento de vibrações veiculares e isolamento acústico entre as placas e a estrutura de metalon'
      };
      tray.add(corkPerimRight);

      const corkPerimCrossGeo = new THREE.BoxGeometry(totalPanelsW * 0.98, effectiveThickness * 0.96, panelFrameGap);

      // Filete frontal (+Z) entre a placa e a travessa frontal
      if (includeFrontBar) {
        const corkPerimFront = new THREE.Mesh(corkPerimCrossGeo, corkMat);
        const zFrontPerim = startZ + (rows - 1) * stepZ + pL / 2 + panelFrameGap / 2;
        corkPerimFront.position.set(xCenter, panelY, zFrontPerim);
        corkPerimFront.castShadow = false;
        corkPerimFront.userData = {
          isCorkGasket: true,
          barLabel: `Filete de Cortiça ${frameGapLabel} (Placa-Estrutura Dianteira)`,
          profileSpec: `Fita de Cortiça ${frameGapLabel} × ${Math.round(effectiveThickness * 1000)}mm`,
          material: 'Cortiça Emborrachada',
          purpose: 'Amortecimento de vibrações veiculares e isolamento acústico entre as placas e a estrutura de metalon'
        };
        tray.add(corkPerimFront);
      }

      // Filete traseiro (-Z) entre a placa e a travessa traseira
      if (includeRearBar) {
        const corkPerimRear = new THREE.Mesh(corkPerimCrossGeo, corkMat);
        const zRearPerim = startZ - pL / 2 - panelFrameGap / 2;
        corkPerimRear.position.set(xCenter, panelY, zRearPerim);
        corkPerimRear.castShadow = false;
        corkPerimRear.userData = {
          isCorkGasket: true,
          barLabel: `Filete de Cortiça ${frameGapLabel} (Placa-Estrutura Traseira)`,
          profileSpec: `Fita de Cortiça ${frameGapLabel} × ${Math.round(effectiveThickness * 1000)}mm`,
          material: 'Cortiça Emborrachada',
          purpose: 'Amortecimento de vibrações veiculares e isolamento acústico entre as placas e a estrutura de metalon'
        };
        tray.add(corkPerimRear);
      }
    }

    targetGroup.add(tray);
  }
}
