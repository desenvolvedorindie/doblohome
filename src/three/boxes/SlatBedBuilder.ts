import * as THREE from 'three';
import { InternalBoxItem, InternalGridConfig, SlatBedDirection } from '../../types';
import {
  PLYWOOD_THICKNESS,
  FLOOR_Y,
  getBoxThickness,
  getWoodMaterialName,
  createBoxMaterial,
  addPanel,
  addPerforatedPanel,
  applyPanelEdgeTrim,
  buildHollowBox
} from './BoxGeometryHelpers';
import { SlatBedMattressBuilder } from './SlatBedMattressBuilder';

export class SlatBedBuilder {
  private addSlatInterlockingHook(
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    rotY: number,
    boxId: string,
    container: THREE.Group,
    boxName: string,
    slatIndex: number
  ) {
    const hookGroup = new THREE.Group();
    hookGroup.name = `SlatInterlockingHook_${slatIndex}`;
    hookGroup.position.set(x, y, z);
    hookGroup.rotation.y = rotY;

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.85,
      roughness: 0.22
    });

    // Peça MACHO parafusada na testa/topo da ponta da ripa (44mm larg × 16mm alt × 2mm esp)
    const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.015, 0.044), steelMat);
    backPlate.position.set(0.001, 0, 0);
    backPlate.castShadow = true;
    hookGroup.add(backPlate);

    // Aba de apoio superior dobrada sob/sobre a ripa
    const topReturn = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.002, 0.044), steelMat);
    topReturn.position.set(-0.005, -0.0075, 0);
    hookGroup.add(topReturn);

    // Língua central de encaixe apontando para BAIXO (entra no bolso da peça fêmea na madeira oposta)
    const offsetBridge = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.018, 0.016), steelMat);
    offsetBridge.position.set(0.0035, -0.005, 0);
    hookGroup.add(offsetBridge);

    hookGroup.userData = {
      isInternalBox: true,
      isHardware: true,
      isSlatHook: true,
      boxId,
      boxRoot: container,
      moduleName: boxName,
      partLabel: `${boxName} • Gancho de Encaixe Inox Ripa #${slatIndex} (Macho na Ripa)`,
      category: '🔩 Ferragens de Sustentação & Articulação'
    };
    parent.add(hookGroup);
  }

  private addSlatReceptorHook(
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    rotY: number,
    boxId: string,
    container: THREE.Group,
    boxName: string,
    slatIndex: number
  ) {
    const receptorGroup = new THREE.Group();
    receptorGroup.name = `SlatReceptorHook_${slatIndex}`;
    receptorGroup.position.set(x, y, z);
    receptorGroup.rotation.y = rotY;

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.85,
      roughness: 0.22
    });

    // Peça FÊMEA parafusada na parede de madeira do módulo oposto (44mm larg × 20mm alt)
    const wallPlate = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.020, 0.044), steelMat);
    wallPlate.position.set(-0.001, 0, 0);
    receptorGroup.add(wallPlate);

    // Ponte central em U elevada (recebe a língua da ripa de cima para baixo)
    const pocketWall = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.015, 0.020), steelMat);
    pocketWall.position.set(-0.0055, -0.001, 0);
    receptorGroup.add(pocketWall);

    const pocketFloor = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.002, 0.020), steelMat);
    pocketFloor.position.set(-0.0032, -0.0085, 0);
    receptorGroup.add(pocketFloor);

    receptorGroup.userData = {
      isInternalBox: true,
      isHardware: true,
      isSlatHook: true,
      boxId,
      boxRoot: container,
      moduleName: boxName,
      partLabel: `${boxName} • Receptor de Encaixe Inox Ripa #${slatIndex} (Fêmea na Madeira Oposta)`,
      category: '🔩 Ferragens de Sustentação & Articulação'
    };
    parent.add(receptorGroup);
  }

  /**
   * Calcula o vão livre físico disponível (em metros) na direção de abertura da cama
   * até o módulo vizinho mais próximo ou a borda do assoalho da van, impedindo que
   * as ripas ou o painel móvel invadam outros módulos ou ultrapassem a largura útil.
   */
  private computeAvailableExtensionSpan(
    box: InternalBoxItem,
    w: number,
    l: number,
    direction: SlatBedDirection,
    allBoxes?: InternalBoxItem[],
    grid?: InternalGridConfig
  ): number {
    if (!grid) return Infinity;

    const cols = Math.max(1, grid.colsX || 3);
    const rows = Math.max(1, grid.rowsZ || 4);
    const widthM = (grid.widthMm || 1200) / 1000;
    const lengthM = (grid.lengthMm || 1700) / 1000;
    const cellWM = widthM / cols;
    const cellLM = lengthM / rows;

    const bedColStart = Math.min(cols - 1, Math.max(0, box.colStart));
    const bedColSpan = Math.min(cols - bedColStart, Math.max(1, box.colSpan));
    const bedRowStart = Math.min(rows - 1, Math.max(0, box.rowStart));
    const bedRowSpan = Math.min(rows - bedRowStart, Math.max(1, box.rowSpan));

    const bedPosX = widthM / 2 - (bedColStart + bedColSpan / 2) * cellWM + (box.offsetXMm || 0) / 1000;
    const bedPosZ = -(bedRowStart + bedRowSpan / 2) * cellLM + (box.offsetZMm || 0) / 1000;
    const bedMinX = bedPosX - w / 2;
    const bedMaxX = bedPosX + w / 2;
    const bedMinZ = bedPosZ - l / 2;
    const bedMaxZ = bedPosZ + l / 2;

    // 1. Limite inicial pelo contorno do assoalho da van
    let freeSpan: number;
    if (direction === 'left') {
      freeSpan = Math.max(0, widthM / 2 - bedMaxX);
    } else if (direction === 'right') {
      freeSpan = Math.max(0, bedMinX - (-widthM / 2));
    } else if (direction === 'front') {
      freeSpan = Math.max(0, 0 - bedMaxZ);
    } else {
      freeSpan = Math.max(0, bedMinZ - (-lengthM));
    }

    // 2. Limite pelos módulos vizinhos que ficam diretamente no trajeto de abertura
    if (allBoxes && allBoxes.length > 0) {
      const overlapTol = 0.015; // mínimo 15mm de sobreposição perpendicular para bloquear
      const edgeTol = 0.02;

      for (const other of allBoxes) {
        if (other.id === box.id) continue;

        const oColStart = Math.min(cols - 1, Math.max(0, other.colStart));
        const oColSpan = Math.min(cols - oColStart, Math.max(1, other.colSpan));
        const oRowStart = Math.min(rows - 1, Math.max(0, other.rowStart));
        const oRowSpan = Math.min(rows - oRowStart, Math.max(1, other.rowSpan));

        const oW = Math.max(0.05, oColSpan * cellWM + (other.extraWidthMm || 0) / 1000);
        const oL = Math.max(0.05, oRowSpan * cellLM + (other.extraLengthMm || 0) / 1000);
        const oPosX = widthM / 2 - (oColStart + oColSpan / 2) * cellWM + (other.offsetXMm || 0) / 1000;
        const oPosZ = -(oRowStart + oRowSpan / 2) * cellLM + (other.offsetZMm || 0) / 1000;

        const oMinX = oPosX - oW / 2;
        const oMaxX = oPosX + oW / 2;
        const oMinZ = oPosZ - oL / 2;
        const oMaxZ = oPosZ + oL / 2;

        if (direction === 'left' || direction === 'right') {
          const overlapZ = Math.min(bedMaxZ, oMaxZ) - Math.max(bedMinZ, oMinZ);
          if (overlapZ <= overlapTol) continue;

          if (direction === 'left' && oMinX >= bedMaxX - edgeTol) {
            freeSpan = Math.min(freeSpan, Math.max(0, oMinX - bedMaxX));
          } else if (direction === 'right' && oMaxX <= bedMinX + edgeTol) {
            freeSpan = Math.min(freeSpan, Math.max(0, bedMinX - oMaxX));
          }
        } else {
          const overlapX = Math.min(bedMaxX, oMaxX) - Math.max(bedMinX, oMinX);
          if (overlapX <= overlapTol) continue;

          if (direction === 'front' && oMinZ >= bedMaxZ - edgeTol) {
            freeSpan = Math.min(freeSpan, Math.max(0, oMinZ - bedMaxZ));
          } else if (direction === 'rear' && oMaxZ <= bedMinZ + edgeTol) {
            freeSpan = Math.min(freeSpan, Math.max(0, bedMinZ - oMaxZ));
          }
        }
      }
    }

    return freeSpan;
  }

  private buildHingedBedPanels(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    slatT: number,
    slatTMm: number,
    t: number,
    direction: SlatBedDirection,
    isExtended: boolean,
    mat: THREE.Material,
    edgeMat: THREE.LineBasicMaterial,
    mobileEdgeMat: THREE.LineBasicMaterial,
    box: InternalBoxItem,
    woodMat: string,
    skipBaseBox: boolean = false
  ) {
    const ySlat = h / 2 - slatT / 2;
    const legH = skipBaseBox ? h : Math.max(0.05, h - slatT);
    // Madeira independente para ripas (ou folha/tampo) e para os pés da cama
    const slatMatKey = box.slatMaterial ?? box.material;
    const legMatKey = box.bedLegMaterial ?? box.material;
    const slatMat = createBoxMaterial({ ...box, material: slatMatKey }, false);
    const legMat = createBoxMaterial({ ...box, material: legMatKey }, false);
    const slatWoodMat = getWoodMaterialName(slatMatKey);
    const legWoodMat = getWoodMaterialName(legMatKey);
    const isLateral = direction === 'left' || direction === 'right';
    const isSlattedHinged = box.hingedBedSurface === 'slatted';

    // 1. Tampo Fixo Base (Tampo Inteiriço vs Estrado Ripado)
    // Se a cama está acoplada sobre um módulo que já possui tampo superior (skipBaseBox && panels.top !== false), evita duplicar a madeira
    const baseModuleAlreadyHasTop = skipBaseBox && (box.panels?.top ?? (box.type !== 'open'));
    if (!isSlattedHinged) {
      if (!baseModuleAlreadyHasTop) {
        const topTr = applyPanelEdgeTrim('top', w, slatT, l, 0, ySlat, 0, box.panelTrims);
        const addBaseTop = box.topPerforated ? addPerforatedPanel : addPanel;
        addBaseTop(
          container,
          topTr.w,
          topTr.h,
          topTr.l,
          topTr.posX,
          topTr.posY,
          topTr.posZ,
          slatMat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Cama Dobradiça - Tampo Fixo Base (${Math.round(topTr.w * 1000)}×${Math.round(topTr.l * 1000)}×${slatTMm}mm)`,
          ...(box.topPerforated ? [box] : []),
          { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'top', material: `${slatWoodMat} ${slatTMm}mm Impermeabilizado` }
        );
      }
    } else {
      const targetSlatW = Math.max(0.04, Math.min(0.18, (box.slatWidthMm ?? 70) / 1000));
      let numSlats = Math.max(6, Math.floor((isLateral ? l : w) / targetSlatW));
      if (numSlats % 2 !== 0) numSlats += 1;
      const totalSpan = isLateral ? l : w;
      const pitch = totalSpan / numSlats;
      const gap = 0.008;
      const slatDim = Math.max(0.025, pitch - gap);

      for (let i = 0; i < numSlats; i++) {
        const posAlong = -totalSpan / 2 + (i + 0.5) * pitch;
        if (isLateral) {
          addPanel(
            container,
            w,
            slatT,
            slatDim,
            0,
            ySlat,
            posAlong,
            slatMat,
            edgeMat,
            box.id,
            container,
            `${box.name} • Ripa Fixa da Cama (${Math.round(w * 1000)}×${Math.round(slatDim * 1000)}×${slatTMm}mm)`,
            { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'slat', material: `${slatWoodMat} ${slatTMm}mm` }
          );
        } else {
          addPanel(
            container,
            slatDim,
            slatT,
            l,
            posAlong,
            ySlat,
            0,
            slatMat,
            edgeMat,
            box.id,
            container,
            `${box.name} • Ripa Fixa da Cama (${Math.round(slatDim * 1000)}×${Math.round(l * 1000)}×${slatTMm}mm)`,
            { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'slat', material: `${slatWoodMat} ${slatTMm}mm` }
          );
        }
      }
    }

    // Material metálico para as dobradiças
    const hingeMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.9,
      roughness: 0.25
    });

    // Espaçamento funcional entre as madeiras para compensar e acomodar o corpo da dobradiça (6mm)
    const hingeGap = 0.006;
    const hingeVerticalGap = 0.003;

    if (isLateral) {
      // Folha dobrável limitada logicamente ao tamanho w do módulo
      const leafW = Math.min(w, Math.max(Math.min(0.10, w), (box.hingedBedLeafSizeMm !== undefined ? box.hingedBedLeafSizeMm / 1000 : w)));

      // No sistema da Doblò: +X = Esquerda (Motorista), -X = Direita (Passageiro)
      // O eixo da dobradiça fica centralizado na folga entre o tampo fixo e a folha móvel
      const hingeX = direction === 'left' ? (w / 2 + hingeGap / 2) : (-w / 2 - hingeGap / 2);
      const hingePivot = new THREE.Group();
      hingePivot.name = 'HingedBedPivot';
      hingePivot.position.set(hingeX, h / 2, 0);

      // Quando aberto, desdobra 180° (PI radianos) para o lado correto (+X para left, -X para right)
      hingePivot.rotation.z = isExtended ? (direction === 'left' ? -Math.PI : Math.PI) : 0;

      // Folha articulada dobrável: quando fechada, descansa sobre o tampo fixo com folga vertical de 3mm para a dobradiça
      const localLeafCenterX = direction === 'left' ? (-hingeGap / 2 - leafW / 2) : (hingeGap / 2 + leafW / 2);
      const localLeafCenterY = slatT / 2 + (isExtended ? 0 : hingeVerticalGap);

      if (!isSlattedHinged) {
        const addLeafTop = box.topPerforated ? addPerforatedPanel : addPanel;
        addLeafTop(
          hingePivot,
          leafW,
          slatT,
          l,
          localLeafCenterX,
          localLeafCenterY,
          0,
          slatMat,
          mobileEdgeMat,
          box.id,
          container,
          `${box.name} • Cama Dobradiça - Folha Articulada (${Math.round(leafW * 1000)}×${Math.round(l * 1000)}×${slatTMm}mm)`,
          ...(box.topPerforated ? [box] : []),
          { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'door', material: `${slatWoodMat} ${slatTMm}mm Impermeabilizado` }
        );
      } else {
        const targetSlatW = Math.max(0.04, Math.min(0.18, (box.slatWidthMm ?? 70) / 1000));
        let numSlats = Math.max(6, Math.floor(l / targetSlatW));
        if (numSlats % 2 !== 0) numSlats += 1;
        const pitch = l / numSlats;
        const gap = 0.008;
        const slatDimZ = Math.max(0.025, pitch - gap);

        for (let i = 0; i < numSlats; i++) {
          const zPos = -l / 2 + (i + 0.5) * pitch;
          addPanel(
            hingePivot,
            leafW,
            slatT,
            slatDimZ,
            localLeafCenterX,
            localLeafCenterY,
            zPos,
            slatMat,
            mobileEdgeMat,
            box.id,
            container,
            `${box.name} • Ripa Móvel da Folha (${Math.round(leafW * 1000)}×${Math.round(slatDimZ * 1000)}×${slatTMm}mm)`,
            { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'slat', material: `${slatWoodMat} ${slatTMm}mm` }
          );
        }
      }

      // Pés de apoio articulados nas quinas da folha dobrável
      const legSize = 0.035;
      const cornerGap = 0; // pés encostados na quina, sem espaçamento
      const centerOffset = cornerGap + legSize / 2;
      const localLegX = direction === 'left' ? (-hingeGap / 2 - leafW + centerOffset) : (hingeGap / 2 + leafW - centerOffset);
      const legZ1 = -l / 2 + centerOffset;
      const legZ2 = l / 2 - centerOffset;

      if (isExtended) {
        const localLegY = slatT + legH / 2;

        addPanel(
          hingePivot,
          0.035,
          legH,
          0.035,
          localLegX,
          localLegY,
          legZ1,
          legMat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Cama Dobradiça - Pé Articulado Traseiro (${Math.round(legH * 1000)}×35×35mm)`,
          { thicknessMm: 35, woodMaterial: legWoodMat, moduleName: box.name, partType: 'leg', isHingedBed: true, material: `${legWoodMat} 35mm` }
        );
        addPanel(
          hingePivot,
          0.035,
          legH,
          0.035,
          localLegX,
          localLegY,
          legZ2,
          legMat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Cama Dobradiça - Pé Articulado Dianteiro (${Math.round(legH * 1000)}×35×35mm)`,
          { thicknessMm: 35, woodMaterial: legWoodMat, moduleName: box.name, partType: 'leg', isHingedBed: true, material: `${legWoodMat} 35mm` }
        );
      } else {
        // Modo fechado: pés articulados rebatidos planos ao longo da quina da folha
        // Garante que SEMPRE existam na lista de marcenaria e plano de corte
        const foldedLegGroup = new THREE.Group();
        foldedLegGroup.name = 'HingedBedFoldedLegs';
        foldedLegGroup.visible = false;
        const foldedLegY = slatT + legSize / 2;

        addPanel(
          foldedLegGroup,
          0.035,
          0.035,
          legH,
          localLegX,
          foldedLegY,
          legZ1 + legH / 2,
          legMat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Cama Dobradiça - Pé Articulado Traseiro (${Math.round(legH * 1000)}×35×35mm)`,
          { thicknessMm: 35, woodMaterial: legWoodMat, moduleName: box.name, partType: 'leg', isHingedBed: true, material: `${legWoodMat} 35mm` }
        );
        addPanel(
          foldedLegGroup,
          0.035,
          0.035,
          legH,
          localLegX,
          foldedLegY,
          legZ2 - legH / 2,
          legMat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Cama Dobradiça - Pé Articulado Dianteiro (${Math.round(legH * 1000)}×35×35mm)`,
          { thicknessMm: 35, woodMaterial: legWoodMat, moduleName: box.name, partType: 'leg', isHingedBed: true, material: `${legWoodMat} 35mm` }
        );
        hingePivot.add(foldedLegGroup);
      }

      // 3 Dobradiças de metal visíveis ao longo da costura, alojadas no espaçamento entre as madeiras
      [-l * 0.35, 0, l * 0.35].forEach((zPos) => {
        const hCyl = new THREE.CylinderGeometry(0.004, 0.004, 0.045, 12);
        hCyl.rotateX(Math.PI / 2);
        const hMesh = new THREE.Mesh(hCyl, hingeMat);
        hMesh.position.set(hingeX, h / 2, zPos);
        container.add(hMesh);
      });

      // Hitbox para interação
      const hitGeo = new THREE.BoxGeometry(w, h, l);
      const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.name = '__box_hitbox';
      hitMesh.userData = { isInternalBoxHitbox: true, isInternalBox: true, boxId: box.id, boxRoot: container };
      hingePivot.add(hitMesh);

      container.add(hingePivot);
    } else {
      // Longitudinal (rear ou front): folha dobrável limitada logicamente ao tamanho l do módulo
      const leafL = Math.min(l, Math.max(Math.min(0.10, l), (box.hingedBedLeafSizeMm !== undefined ? box.hingedBedLeafSizeMm / 1000 : l)));

      const hingeZ = direction === 'rear' ? (-l / 2 - hingeGap / 2) : (l / 2 + hingeGap / 2);
      const hingePivot = new THREE.Group();
      hingePivot.name = 'HingedBedPivot';
      hingePivot.position.set(0, h / 2, hingeZ);

      hingePivot.rotation.x = isExtended ? (direction === 'rear' ? -Math.PI : Math.PI) : 0;

      const localLeafCenterZ = direction === 'rear' ? (hingeGap / 2 + leafL / 2) : (-hingeGap / 2 - leafL / 2);
      const localLeafCenterY = slatT / 2 + (isExtended ? 0 : hingeVerticalGap);

      if (!isSlattedHinged) {
        const addLeafTop = box.topPerforated ? addPerforatedPanel : addPanel;
        addLeafTop(
          hingePivot,
          w,
          slatT,
          leafL,
          0,
          localLeafCenterY,
          localLeafCenterZ,
          slatMat,
          mobileEdgeMat,
          box.id,
          container,
          `${box.name} • Cama Dobradiça - Folha Articulada (${Math.round(w * 1000)}×${Math.round(leafL * 1000)}×${slatTMm}mm)`,
          ...(box.topPerforated ? [box] : []),
          { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'door', material: `${slatWoodMat} ${slatTMm}mm Impermeabilizado` }
        );
      } else {
        const targetSlatW = Math.max(0.04, Math.min(0.18, (box.slatWidthMm ?? 70) / 1000));
        let numSlats = Math.max(6, Math.floor(w / targetSlatW));
        if (numSlats % 2 !== 0) numSlats += 1;
        const pitch = w / numSlats;
        const gap = 0.008;
        const slatDimX = Math.max(0.025, pitch - gap);

        for (let i = 0; i < numSlats; i++) {
          const xPos = -w / 2 + (i + 0.5) * pitch;
          addPanel(
            hingePivot,
            slatDimX,
            slatT,
            leafL,
            xPos,
            localLeafCenterY,
            localLeafCenterZ,
            slatMat,
            mobileEdgeMat,
            box.id,
            container,
            `${box.name} • Ripa Móvel da Folha (${Math.round(slatDimX * 1000)}×${Math.round(leafL * 1000)}×${slatTMm}mm)`,
            { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'slat', material: `${slatWoodMat} ${slatTMm}mm` }
          );
        }
      }

      const legSize = 0.035;
      const cornerGap = 0; // pés encostados na quina, sem espaçamento
      const centerOffset = cornerGap + legSize / 2;
      const localLegZ = direction === 'rear' ? (hingeGap / 2 + leafL - centerOffset) : (-hingeGap / 2 - leafL + centerOffset);
      const legX1 = -w / 2 + centerOffset;
      const legX2 = w / 2 - centerOffset;

      if (isExtended) {
        const localLegY = slatT + legH / 2;

        addPanel(
          hingePivot,
          0.035,
          legH,
          0.035,
          legX1,
          localLegY,
          localLegZ,
          legMat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Cama Dobradiça - Pé Articulado Esq. (${Math.round(legH * 1000)}×35×35mm)`,
          { thicknessMm: 35, woodMaterial: legWoodMat, moduleName: box.name, partType: 'leg', isHingedBed: true, material: `${legWoodMat} 35mm` }
        );
        addPanel(
          hingePivot,
          0.035,
          legH,
          0.035,
          legX2,
          localLegY,
          localLegZ,
          legMat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Cama Dobradiça - Pé Articulado Dir. (${Math.round(legH * 1000)}×35×35mm)`,
          { thicknessMm: 35, woodMaterial: legWoodMat, moduleName: box.name, partType: 'leg', isHingedBed: true, material: `${legWoodMat} 35mm` }
        );
      } else {
        const foldedLegGroup = new THREE.Group();
        foldedLegGroup.name = 'HingedBedFoldedLegs';
        foldedLegGroup.visible = false;
        const foldedLegY = slatT + legSize / 2;

        addPanel(
          foldedLegGroup,
          legH,
          0.035,
          0.035,
          legX1 + legH / 2,
          foldedLegY,
          localLegZ,
          legMat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Cama Dobradiça - Pé Articulado Esq. (${Math.round(legH * 1000)}×35×35mm)`,
          { thicknessMm: 35, woodMaterial: legWoodMat, moduleName: box.name, partType: 'leg', isHingedBed: true, material: `${legWoodMat} 35mm` }
        );
        addPanel(
          foldedLegGroup,
          legH,
          0.035,
          0.035,
          legX2 - legH / 2,
          foldedLegY,
          localLegZ,
          legMat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Cama Dobradiça - Pé Articulado Dir. (${Math.round(legH * 1000)}×35×35mm)`,
          { thicknessMm: 35, woodMaterial: legWoodMat, moduleName: box.name, partType: 'leg', isHingedBed: true, material: `${legWoodMat} 35mm` }
        );
        hingePivot.add(foldedLegGroup);
      }

      [-w * 0.35, 0, w * 0.35].forEach((xPos) => {
        const hCyl = new THREE.CylinderGeometry(0.004, 0.004, 0.045, 12);
        hCyl.rotateZ(Math.PI / 2);
        const hMesh = new THREE.Mesh(hCyl, hingeMat);
        hMesh.position.set(xPos, h / 2, hingeZ);
        container.add(hMesh);
      });

      const hitGeo = new THREE.BoxGeometry(w, h, l);
      const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.name = '__box_hitbox';
      hitMesh.userData = { isInternalBoxHitbox: true, isInternalBox: true, boxId: box.id, boxRoot: container };
      hingePivot.add(hitMesh);

      container.add(hingePivot);
    }
  }

  private mattressBuilder = new SlatBedMattressBuilder();

  buildSlatBedModule(
    container: THREE.Group,
    w: number,
    l: number,
    h: number,
    mat: THREE.Material,
    box: InternalBoxItem,
    isSelected: boolean,
    isOpen: boolean,
    cellWM?: number,
    cellLM?: number,
    showMattress: boolean = true,
    allBoxes?: InternalBoxItem[],
    grid?: InternalGridConfig,
    skipBaseBox: boolean = false
  ) {
    const tConfig = getBoxThickness(box);
    const t = tConfig.default;
    const slatT = tConfig.slat; // espessura das ripas de compensado naval
    const slatTMm = Math.round(slatT * 1000);
    const woodMat = getWoodMaterialName(box.material);
    const edgeMat = new THREE.LineBasicMaterial({
      color: isSelected ? 0x38bdf8 : 0x78350f,
      linewidth: 1,
      transparent: true,
      opacity: 0.65
    });
    const mobileEdgeMat = new THREE.LineBasicMaterial({
      color: isSelected ? 0x38bdf8 : 0xd97706,
      linewidth: 1,
      transparent: true,
      opacity: 0.8
    });

    const direction: SlatBedDirection = box.slatBedDirection || 'left';
    const extPercent = Math.min(100, Math.max(40, box.slatExtensionPercent ?? 100));
    const extRatio = extPercent / 100;
    const isExtended = isOpen;
    // Madeira independente para ripas (ou folha/tampo) e para os pés da cama
    const slatMatKey = box.slatMaterial ?? box.material;
    const legMatKey = box.bedLegMaterial ?? box.material;
    const slatMat = createBoxMaterial({ ...box, material: slatMatKey }, false);
    const legMat = createBoxMaterial({ ...box, material: legMatKey }, false);
    const slatWoodMat = getWoodMaterialName(slatMatKey);
    const legWoodMat = getWoodMaterialName(legMatKey);

    // 1. Caixa base inferior de apoio / baú de arrumação sob a cama
    const isHinged = box.bedMode === 'hinged';
    const isSlattedHinged = box.hingedBedSurface === 'slatted';
    const baseModuleAlreadyHasTop = skipBaseBox && isHinged && !isSlattedHinged && (box.panels?.top ?? (box.type !== 'open'));
    let bedTarget: THREE.Group = container;
    if (skipBaseBox) {
      // Cama adicionada como componente sobre outro módulo (ex: bandeja corrediça, gavetão, baú, nicho):
      // Se o módulo base já possui tampo superior usado como base da cama dobradiça, assenta em y = 0 (sem folga de 15mm).
      bedTarget = new THREE.Group();
      bedTarget.name = 'BedComponentGroup';
      bedTarget.position.set(0, baseModuleAlreadyHasTop ? 0 : slatT, 0);
      container.add(bedTarget);
    } else {
      const baseH = Math.max(0.05, h - slatT);
      const baseGroup = new THREE.Group();
      baseGroup.position.set(0, -slatT / 2, 0);
      const useHooksSupport = !isHinged && (box.slatBedSupportMode ?? 'hooks') === 'hooks';
      const bedPanels =
        isHinged || useHooksSupport
          ? { ...box.panels, top: false }
          : {
            ...box.panels,
            top: false,
            left: direction === 'left' ? false : (box.panels?.left ?? true),
            right: direction === 'right' ? false : (box.panels?.right ?? true),
            front: direction === 'front' ? false : (box.panels?.front ?? true),
            rear: direction === 'rear' ? false : (box.panels?.rear ?? true)
          };
      buildHollowBox(
        baseGroup,
        w,
        baseH,
        l,
        t,
        mat,
        edgeMat,
        box.panels?.bottom ?? false,
        box.id,
        container,
        bedPanels,
        box.name,
        box
      );
      container.add(baseGroup);
    }

    // 2. Mecanismo da Cama: Dobradiça (Hinged) vs Ripas Retráteis (Slat)
    const ySlat = h / 2 - slatT / 2;
    const parts = (box.mattressParts ?? (box.colSpan === 1 ? 2 : 3)) as 1 | 2 | 3 | 4 | 5;

    if (isHinged) {
      // --- MODO 2: CAMA ARTICULADA COM DOBRADIÇA (TAMPO DOBRÁVEL 180°) ---
      this.buildHingedBedPanels(
        bedTarget,
        w,
        l,
        h,
        slatT,
        slatTMm,
        t,
        direction,
        isExtended,
        mat,
        edgeMat,
        mobileEdgeMat,
        box,
        woodMat,
        skipBaseBox
      );
    } else if (direction === 'left' || direction === 'right') {
      // --- ABERTURA LATERAL (Eixo X) ---
      // O quadro móvel forma um "L de cabeça para baixo" (Г):
      // - Parte horizontal superior: ripas móveis de largura w intercaladas com as ripas fixas.
      // - Parte vertical (perna do L): painel frontal/lateral na extremidade que desce até o assoalho.
      // Ao puxar a cama (100%), o quadro móvel desliza até o menor limite entre:
      // - (w - t) (dobro da base, mantendo apoio no sarrafo da caixa base)
      // - (freeSpanX - t) (para encostar rente no módulo vizinho ou borda da van sem invadir!)
      const useHooksSupport = (box.slatBedSupportMode ?? 'hooks') === 'hooks';
      const hookBlockLen = slatT; // Mesma espessura das ripas para cortar da mesma chapa
      const hookBlockH = 0.025;
      const hookOverhang = hookBlockLen + 0.005;
      const freeSpanX = this.computeAvailableExtensionSpan(box, w, l, direction, allBoxes, grid);
      const strokeMax = useHooksSupport
        ? Math.max(0, Math.min(w - 2 * t, freeSpanX - hookOverhang))
        : Math.max(0, Math.min(w - t, freeSpanX - t));
      const targetExtM = useHooksSupport
        ? strokeMax
        : box.hingedBedLeafSizeMm !== undefined
          ? Math.min(strokeMax, Math.max(Math.min(0.10, strokeMax), box.hingedBedLeafSizeMm / 1000))
          : strokeMax * extRatio;
      const slideStroke = isExtended ? targetExtM : 0;
      const slideOffsetX = direction === 'left' ? slideStroke : -slideStroke;

      // As ripas correm na largura (X, comprimento fixo = w) e intercalam-se ao longo do comprimento (Z, de -l/2 a +l/2).
      const targetSlatW = Math.max(0.04, Math.min(0.18, (box.slatWidthMm ?? 70) / 1000)); // ~70mm de largura nominal por ripa
      let numSlats = Math.max(5, Math.floor(l / targetSlatW));
      if (numSlats % 2 === 0) numSlats += 1; // número ÍMPAR para começar e terminar com Ripa Fixa nas extremidades!
      const pitch = l / numSlats;
      const gap = 0.006; // folga funcional de 6mm entre ripas
      const slatDimZ = Math.max(0.025, pitch - gap);

      const fixedSlatW = w;
      const mobileSlatW = useHooksSupport ? (w + hookOverhang) : w;
      const fixedSlatX = 0;

      // Pivô basculante das ripas com dobradiças POR BAIXO da madeira na lateral da parede (±w/2)
      const hingeGapY = 0.003; // Folga de 3mm para acomodar a aba da dobradiça sem penetrar a madeira
      const hingeX = direction === 'left' ? -w / 2 : w / 2;
      const hingeY = ySlat - slatT / 2;
      const slatLiftPivot = new THREE.Group();
      slatLiftPivot.name = 'SlatBedLiftPivot';
      slatLiftPivot.position.set(hingeX, hingeY, 0);
      if (box.isSlatLiftOpen) {
        const liftRad = (65 * Math.PI) / 180;
        slatLiftPivot.rotation.z = direction === 'left' ? liftRad : -liftRad;
      }
      bedTarget.add(slatLiftPivot);

      const hingeMetalMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.85,
        roughness: 0.25
      });

      // (A) Estrado Fixo (Ripas nos índices pares: 0, 2, 4...)
      // A primeira (i=0) e a última (i=numSlats-1) ficam 100% fixas na estrutura (sem dobradiça e sem bascular);
      // apenas as ripas centrais recebem dobradiças e basculam para cima.
      for (let i = 0; i < numSlats; i += 2) {
        const zPos = -l / 2 + (i + 0.5) * pitch;
        const isEndFixedSlat = i === 0 || i === numSlats - 1;
        if (isEndFixedSlat) {
          addPanel(
            bedTarget,
            fixedSlatW,
            slatT,
            slatDimZ,
            fixedSlatX,
            ySlat,
            zPos,
            slatMat,
            edgeMat,
            box.id,
            container,
            `${box.name} • Ripa Fixa #${i / 2 + 1} (${Math.round(fixedSlatW * 1000)}×${Math.round(slatDimZ * 1000)}×${slatTMm}mm)`,
            { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'slat', material: `${slatWoodMat} ${slatTMm}mm` }
          );
          continue;
        }

        addPanel(
          slatLiftPivot,
          fixedSlatW,
          slatT,
          slatDimZ,
          fixedSlatX - hingeX,
          slatT / 2 + hingeGapY,
          zPos,
          slatMat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Ripa Fixa #${i / 2 + 1} (${Math.round(fixedSlatW * 1000)}×${Math.round(slatDimZ * 1000)}×${slatTMm}mm)`,
          { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'slat', material: `${slatWoodMat} ${slatTMm}mm` }
        );

        // Dobradiça metálica fixada por baixo da ripa na extremidade da parede (ocupando a folga hingeGapY)
        const hingeGroup = new THREE.Group();
        const barrelGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.036, 12);
        barrelGeo.rotateX(Math.PI / 2);
        const barrel = new THREE.Mesh(barrelGeo, hingeMetalMat);
        barrel.position.set(hingeX, hingeY + hingeGapY / 2, zPos);
        hingeGroup.add(barrel);

        const baseLeafGeo = new THREE.BoxGeometry(0.003, 0.022, 0.032);
        const baseLeaf = new THREE.Mesh(baseLeafGeo, hingeMetalMat);
        baseLeaf.position.set(hingeX - (direction === 'left' ? 0.0015 : -0.0015), hingeY - 0.011, zPos);
        hingeGroup.add(baseLeaf);

        const movingLeafGeo = new THREE.BoxGeometry(0.026, hingeGapY, 0.032);
        const movingLeaf = new THREE.Mesh(movingLeafGeo, hingeMetalMat);
        movingLeaf.position.set(direction === 'left' ? 0.013 : -0.013, hingeGapY / 2, zPos);
        slatLiftPivot.add(movingLeaf);

        hingeGroup.userData = {
          isInternalBox: true,
          isHardware: true,
          boxId: box.id,
          boxRoot: container,
          moduleName: box.name,
          partLabel: `${box.name} • Dobradiça da Ripa #${i / 2 + 1}`,
          category: '🔩 Ferragens de Sustentação & Articulação'
        };
        bedTarget.add(hingeGroup);
      }

      // Sarrafo interno de apoio recuado atrás do Painel Frontal Móvel (sem colisão quando fechado)
      const cleatX = direction === 'left' ? (w / 2 - t - t / 2) : (-w / 2 + t + t / 2);
      addPanel(
        bedTarget,
        t,
        0.035,
        l - 2 * t,
        cleatX,
        h / 2 - slatT - 0.035 / 2,
        0,
        slatMat,
        edgeMat,
        box.id,
        container,
        `${box.name} • Sarrafo Guia de Apoio do Pente (${Math.round((l - 2 * t) * 1000)}×35×${Math.round(t * 1000)}mm)`,
        { thicknessMm: Math.round(t * 1000), woodMaterial: slatWoodMat, moduleName: box.name, partType: 'slat', material: `${slatWoodMat} ${Math.round(t * 1000)}mm` }
      );

      // (B) Estrado Móvel Retrátil em L Invertido (Ripas nos índices ímpares: 1, 3, 5... + Painel Vertical Frontal)
      // Permanece na base (bedTarget): ao abrir as dobradiças, apenas as ripas fixas basculam
      const mobileGroup = new THREE.Group();
      mobileGroup.name = 'SlatBedSlidingFrame';
      mobileGroup.position.set(slideOffsetX, 0, 0);

      // No modo ganchos, a ripa alonga +30mm para fora da caixa para alojar o taco de madeira abaixo sem bater na parede
      const mobileSlatX = useHooksSupport ? (direction === 'left' ? hookOverhang / 2 : -hookOverhang / 2) : 0;

      // Ripas móveis deslizantes (braço horizontal superior do L invertido)
      for (let i = 1; i < numSlats; i += 2) {
        const zPos = -l / 2 + (i + 0.5) * pitch;
        const slatNum = Math.floor(i / 2) + 1;
        addPanel(
          mobileGroup,
          mobileSlatW,
          slatT,
          slatDimZ,
          mobileSlatX,
          ySlat,
          zPos,
          slatMat,
          mobileEdgeMat,
          box.id,
          container,
          `${box.name} • Ripa Móvel #${slatNum} (${Math.round(mobileSlatW * 1000)}×${Math.round(slatDimZ * 1000)}×${slatTMm}mm)`,
          { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'slat', material: `${slatWoodMat} ${slatTMm}mm` }
        );
      }

      if (useHooksSupport) {
        const tipX = direction === 'left'
          ? (mobileSlatX + mobileSlatW / 2)
          : (mobileSlatX - mobileSlatW / 2);
        const blockCenterX = direction === 'left'
          ? (tipX - hookBlockLen / 2)
          : (tipX + hookBlockLen / 2);
        const blockCenterY = ySlat - slatT / 2 - hookBlockH / 2;

        // Ripa inteiriça embaixo das pontas de todas as ripas móveis (une o pente e aloja os ganchos)
        addPanel(
          mobileGroup,
          hookBlockLen,
          hookBlockH,
          l,
          blockCenterX,
          blockCenterY,
          0,
          slatMat,
          mobileEdgeMat,
          box.id,
          container,
          `${box.name} • Ripa de Apoio dos Ganchos (${Math.round(l * 1000)}×${Math.round(hookBlockH * 1000)}×${slatTMm}mm)`,
          { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'slat', material: `${slatWoodMat} ${slatTMm}mm` }
        );

        const blockInnerX = direction === 'left'
          ? (tipX - hookBlockLen)
          : (tipX + hookBlockLen);
        const hookZPositions = [
          -l / 2 + 1.5 * pitch,
          -l / 2 + (numSlats - 1.5) * pitch
        ];

        hookZPositions.forEach((zPos, hIdx) => {
          const hookNum = hIdx + 1;
          this.addSlatInterlockingHook(
            mobileGroup,
            tipX,
            blockCenterY,
            zPos,
            direction === 'left' ? 0 : Math.PI,
            box.id,
            container,
            box.name,
            hookNum
          );
          // Gancho também na face interna da ripa inteiriça (voltada para o corredor)
          this.addSlatInterlockingHook(
            mobileGroup,
            blockInnerX,
            blockCenterY,
            zPos,
            direction === 'left' ? Math.PI : 0,
            box.id,
            container,
            box.name,
            hookNum
          );
          if (Number.isFinite(freeSpanX) && freeSpanX > 0.02) {
            const receptorX = direction === 'left'
              ? (w / 2 + freeSpanX)
              : (-w / 2 - freeSpanX);
            this.addSlatReceptorHook(
              bedTarget,
              receptorX,
              blockCenterY - 0.003,
              zPos,
              direction === 'left' ? 0 : Math.PI,
              box.id,
              container,
              box.name,
              hookNum
            );
          }
          // Receptor na própria parede do módulo (para enganchar o gancho interno quando a cama está fechada)
          this.addSlatReceptorHook(
            bedTarget,
            direction === 'left' ? (w / 2) : (-w / 2),
            blockCenterY - 0.003,
            zPos,
            direction === 'left' ? Math.PI : 0,
            box.id,
            container,
            box.name,
            hookNum
          );
        });
      }

      // Perna vertical do L de cabeça para baixo + pés de apoio (somente se não usar ganchinhos nas ripas)
      const outerX = direction === 'left' ? (w / 2 - t / 2) : (-w / 2 + t / 2);
      if (!useHooksSupport) {
        const legH = skipBaseBox ? h : Math.max(0.05, h - slatT);
        const legY = skipBaseBox ? -slatT : -slatT / 2;
        const frontPanelL = Math.max(0.05, l - 2 * t);
        addPanel(
          mobileGroup,
          t,
          legH,
          frontPanelL,
          outerX,
          legY,
          0,
          mat,
          mobileEdgeMat,
          box.id,
          container,
          `${box.name} • Painel Frontal Móvel (L Invertido) (${Math.round(frontPanelL * 1000)}×${Math.round(legH * 1000)}×${Math.round(t * 1000)}mm)`,
          { thicknessMm: Math.round(t * 1000), woodMaterial: woodMat, moduleName: box.name, partType: direction === 'left' ? 'left' : 'right', material: `${woodMat} ${Math.round(t * 1000)}mm` }
        );

        // Pés de apoio articulados (aparecem apenas quando a cama está aberta/estendida)
        if (isExtended) {
          const legZ1 = -frontPanelL / 2 + 0.035 / 2; // encostado na quina interna
          const legZ2 = frontPanelL / 2 - 0.035 / 2;
          const legCornerX = direction === 'left' ? (w / 2 - t - 0.035 / 2) : (-w / 2 + t + 0.035 / 2);
          const supportLegH = Math.max(0.05, legH - 0.035);
          const supportLegY = legY - 0.035 / 2;
          addPanel(
            mobileGroup,
            0.035,
            supportLegH,
            0.035,
            legCornerX,
            supportLegY,
            legZ1,
            legMat,
            edgeMat,
            box.id,
            container,
            `${box.name} • Pé de Apoio Traseiro (35×35mm)`,
            { thicknessMm: 35, woodMaterial: legWoodMat, moduleName: box.name, partType: 'leg', material: `${legWoodMat} 35mm` }
          );
          addPanel(
            mobileGroup,
            0.035,
            supportLegH,
            0.035,
            legCornerX,
            supportLegY,
            legZ2,
            legMat,
            edgeMat,
            box.id,
            container,
            `${box.name} • Pé de Apoio Dianteiro (35×35mm)`,
            { thicknessMm: 35, woodMaterial: legWoodMat, moduleName: box.name, partType: 'leg', material: `${legWoodMat} 35mm` }
          );
        }
      }

      // Puxador metálico na longarina externa (opcional, somente quando há painel frontal)
      const hasBedHandle = !useHooksSupport && (box.bedHandle !== undefined ? box.bedHandle : (box.drawerHandle ?? true));
      if (hasBedHandle) {
        const handleGeo = new THREE.BoxGeometry(0.015, 0.024, Math.min(0.24, l * 0.4));
        const handleMat = new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          metalness: 0.9,
          roughness: 0.2
        });
        const handleMesh = new THREE.Mesh(handleGeo, handleMat);
        handleMesh.position.set(outerX + (direction === 'left' ? 0.012 : -0.012), 0, 0);
        handleMesh.userData = {
          isInternalBox: true,
          isHardware: true,
          boxId: box.id,
          boxRoot: container,
          moduleName: box.name,
          partLabel: `${box.name} • Puxador Metálico da Longarina Móvel`,
          category: '🔩 Ferragens de Sustentação & Articulação'
        };
        mobileGroup.add(handleMesh);
      }

      // Hitbox do conjunto móvel
      const mobileHitGeo = new THREE.BoxGeometry(w, h, l);
      const mobileHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
      const mobileHitMesh = new THREE.Mesh(mobileHitGeo, mobileHitMat);
      mobileHitMesh.name = '__box_hitbox';
      mobileHitMesh.userData = { isInternalBoxHitbox: true, isInternalBox: true, boxId: box.id, boxRoot: container };
      mobileGroup.add(mobileHitMesh);

      bedTarget.add(mobileGroup);

      if (parts === 5) {
        // Abas de apoio estrutural em compensado 15mm sobre as caixas de roda esquerda e direita
        const archW = 0.145; // ~145mm sobre o vão da caixa de roda
        const baseArchX = direction === 'left' ? (-w / 2 - archW / 2) : (w / 2 + archW / 2);
        addPanel(
          bedTarget,
          archW,
          slatT,
          l,
          baseArchX,
          ySlat,
          0,
          slatMat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Aba Fixa de Apoio Caixa de Roda (${Math.round(archW * 1000)}×${Math.round(l * 1000)}mm)`,
          { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'slat', material: `${slatWoodMat} ${slatTMm}mm` }
        );

        if (isExtended) {
          const gridWidthM = grid ? grid.widthMm / 1000 : (cellWM ? cellWM * 3 : w + slideStroke);
          const openSpanX = Math.max(w + slideStroke, gridWidthM);
          const farArchX = direction === 'left' ? (-w / 2 + openSpanX + archW / 2) : (w / 2 - openSpanX - archW / 2);
          addPanel(
            container,
            archW,
            slatT,
            l,
            farArchX,
            ySlat,
            0,
            slatMat,
            edgeMat,
            box.id,
            container,
            `${box.name} • Aba Oposta de Apoio Caixa de Roda (${Math.round(archW * 1000)}×${Math.round(l * 1000)}mm)`,
            { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'slat', material: `${slatWoodMat} ${slatTMm}mm` }
          );
        }
      }
    } else {
      // --- ABERTURA LONGITUDINAL (Eixo Z: Frente ou Trás) ---
      // Curso máximo limitado ao dobro do próprio módulo (l - t) e ao vão livre até módulos vizinhos/borda da van
      const useHooksSupport = (box.slatBedSupportMode ?? 'hooks') === 'hooks';
      const hookBlockLen = slatT; // Mesma espessura das ripas para cortar da mesma chapa
      const hookBlockH = 0.025;
      const hookOverhang = hookBlockLen + 0.005;
      const freeSpanZ = this.computeAvailableExtensionSpan(box, w, l, direction, allBoxes, grid);
      const strokeMaxZ = useHooksSupport
        ? Math.max(0, Math.min(l - 2 * t, freeSpanZ - hookOverhang))
        : Math.max(0, Math.min(l - t, freeSpanZ - t));
      const targetExtZ = useHooksSupport
        ? strokeMaxZ
        : box.hingedBedLeafSizeMm !== undefined
          ? Math.min(strokeMaxZ, Math.max(Math.min(0.10, strokeMaxZ), box.hingedBedLeafSizeMm / 1000))
          : strokeMaxZ * extRatio;
      const slideStrokeZ = isExtended ? targetExtZ : 0;
      const slideOffsetZ = direction === 'front' ? slideStrokeZ : -slideStrokeZ;

      // As ripas correm no comprimento (Z, comprimento fixo = l) e intercalam-se na largura (X, de -w/2 a +w/2).
      const targetSlatW = Math.max(0.04, Math.min(0.18, (box.slatWidthMm ?? 70) / 1000));
      let numSlats = Math.max(5, Math.floor(w / targetSlatW));
      if (numSlats % 2 === 0) numSlats += 1; // número ÍMPAR para começar e terminar com Ripa Fixa nas extremidades!
      const pitch = w / numSlats;
      const gap = 0.006;
      const slatDimX = Math.max(0.025, pitch - gap);

      const fixedSlatL = l;
      const mobileSlatL = useHooksSupport ? (l + hookOverhang) : l;
      const fixedSlatZ = 0;

      // (A) Estrado Fixo (Ripas nos índices pares: 0, 2, 4...)
      for (let i = 0; i < numSlats; i += 2) {
        const xPos = w / 2 - (i + 0.5) * pitch;
        addPanel(
          bedTarget,
          slatDimX,
          slatT,
          fixedSlatL,
          xPos,
          ySlat,
          fixedSlatZ,
          slatMat,
          edgeMat,
          box.id,
          container,
          `${box.name} • Ripa Fixa #${i / 2 + 1} (${Math.round(slatDimX * 1000)}×${Math.round(fixedSlatL * 1000)}mm)`,
          { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'slat', material: `${slatWoodMat} ${slatTMm}mm` }
        );
      }

      // (B) Estrado Móvel Retrátil em L Invertido (Ripas nos índices ímpares: 1, 3, 5... + Painel Vertical)
      const mobileGroup = new THREE.Group();
      mobileGroup.name = 'SlatBedSlidingFrame';
      mobileGroup.position.set(0, 0, slideOffsetZ);

      // Desloca o conjunto de ripas móveis para avançar para fora da caixa
      const mobileSlatZ = useHooksSupport
        ? (direction === 'front' ? hookOverhang / 2 : -hookOverhang / 2)
        : (direction === 'front' ? t : -t);

      // Ripas móveis deslizantes
      for (let i = 1; i < numSlats; i += 2) {
        const xPos = w / 2 - (i + 0.5) * pitch;
        const slatNum = Math.floor(i / 2) + 1;
        addPanel(
          mobileGroup,
          slatDimX,
          slatT,
          mobileSlatL,
          xPos,
          ySlat,
          mobileSlatZ,
          slatMat,
          mobileEdgeMat,
          box.id,
          container,
          `${box.name} • Ripa Móvel #${slatNum} (${Math.round(slatDimX * 1000)}×${Math.round(mobileSlatL * 1000)}mm)`,
          { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'slat', material: `${slatWoodMat} ${slatTMm}mm` }
        );
      }

      if (useHooksSupport) {
        const tipZ = direction === 'front'
          ? (mobileSlatZ + mobileSlatL / 2)
          : (mobileSlatZ - mobileSlatL / 2);
        const blockCenterZ = direction === 'front'
          ? (tipZ - hookBlockLen / 2)
          : (tipZ + hookBlockLen / 2);
        const blockCenterY = ySlat - slatT / 2 - hookBlockH / 2;

        // Ripa inteiriça embaixo das pontas de todas as ripas móveis (une o pente e aloja os ganchos)
        addPanel(
          mobileGroup,
          w,
          hookBlockH,
          hookBlockLen,
          0,
          blockCenterY,
          blockCenterZ,
          slatMat,
          mobileEdgeMat,
          box.id,
          container,
          `${box.name} • Ripa de Apoio dos Ganchos (${Math.round(w * 1000)}×${Math.round(hookBlockH * 1000)}×${slatTMm}mm)`,
          { thicknessMm: slatTMm, woodMaterial: slatWoodMat, moduleName: box.name, partType: 'slat', material: `${slatWoodMat} ${slatTMm}mm` }
        );

        const blockInnerZ = direction === 'front'
          ? (tipZ - hookBlockLen)
          : (tipZ + hookBlockLen);
        const hookXPositions = [
          w / 2 - 1.5 * pitch,
          w / 2 - (numSlats - 1.5) * pitch
        ];

        hookXPositions.forEach((xPos, hIdx) => {
          const hookNum = hIdx + 1;
          this.addSlatInterlockingHook(
            mobileGroup,
            xPos,
            blockCenterY,
            tipZ,
            direction === 'front' ? -Math.PI / 2 : Math.PI / 2,
            box.id,
            container,
            box.name,
            hookNum
          );
          // Gancho também na face interna da ripa inteiriça (voltada para o corredor)
          this.addSlatInterlockingHook(
            mobileGroup,
            xPos,
            blockCenterY,
            blockInnerZ,
            direction === 'front' ? Math.PI / 2 : -Math.PI / 2,
            box.id,
            container,
            box.name,
            hookNum
          );
          if (Number.isFinite(freeSpanZ) && freeSpanZ > 0.02) {
            const receptorZ = direction === 'front'
              ? (l / 2 + freeSpanZ)
              : (-l / 2 - freeSpanZ);
            this.addSlatReceptorHook(
              bedTarget,
              xPos,
              blockCenterY - 0.003,
              receptorZ,
              direction === 'front' ? -Math.PI / 2 : Math.PI / 2,
              box.id,
              container,
              box.name,
              hookNum
            );
          }
          // Receptor na própria parede do módulo (para enganchar o gancho interno quando a cama está fechada)
          this.addSlatReceptorHook(
            bedTarget,
            xPos,
            blockCenterY - 0.003,
            direction === 'front' ? (l / 2) : (-l / 2),
            direction === 'front' ? Math.PI / 2 : -Math.PI / 2,
            box.id,
            container,
            box.name,
            hookNum
          );
        });
      }

      // Perna vertical frontal/traseira do L invertido + pés (somente se não usar ganchinhos nas ripas)
      const outerZ = direction === 'front' ? (l / 2 + t / 2) : (-l / 2 - t / 2);
      if (!useHooksSupport) {
        const legH = skipBaseBox ? h : Math.max(0.05, h - slatT);
        const legY = skipBaseBox ? -slatT : -slatT / 2;
        addPanel(
          mobileGroup,
          w,
          legH,
          t,
          0,
          legY,
          outerZ,
          mat,
          mobileEdgeMat,
          box.id,
          container,
          `${box.name} • Painel Frontal Móvel (L Invertido) (${Math.round(w * 1000)}×${Math.round(legH * 1000)}mm)`,
          { thicknessMm: Math.round(t * 1000), woodMaterial: woodMat, moduleName: box.name, partType: direction === 'front' ? 'front' : 'rear', material: `${woodMat} ${Math.round(t * 1000)}mm` }
        );

        // Pés de apoio articulados (aparecem apenas quando a cama está aberta/estendida)
        if (isExtended) {
          const legX1 = -w / 2 + 0.035 / 2; // encostado na quina
          const legX2 = w / 2 - 0.035 / 2;
          const legCornerZ = direction === 'front' ? (l / 2 + t - 0.035 / 2) : (-l / 2 - t + 0.035 / 2);
          addPanel(
            mobileGroup,
            0.035,
            legH,
            0.035,
            legX1,
            legY,
            legCornerZ,
            legMat,
            edgeMat,
            box.id,
            container,
            `${box.name} • Pé de Apoio Esq. (35×35mm)`,
            { thicknessMm: 35, woodMaterial: legWoodMat, moduleName: box.name, partType: 'leg', material: `${legWoodMat} 35mm` }
          );
          addPanel(
            mobileGroup,
            0.035,
            legH,
            0.035,
            legX2,
            legY,
            legCornerZ,
            legMat,
            edgeMat,
            box.id,
            container,
            `${box.name} • Pé de Apoio Dir. (35×35mm)`,
            { thicknessMm: 35, woodMaterial: legWoodMat, moduleName: box.name, partType: 'leg', material: `${legWoodMat} 35mm` }
          );
        }
      }

      // Puxador metálico (opcional, somente quando há painel frontal)
      const hasBedHandle = !useHooksSupport && (box.bedHandle !== undefined ? box.bedHandle : (box.drawerHandle ?? true));
      if (hasBedHandle) {
        const handleGeo = new THREE.BoxGeometry(Math.min(0.24, w * 0.4), 0.024, 0.015);
        const handleMat = new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          metalness: 0.9,
          roughness: 0.2
        });
        const handleMesh = new THREE.Mesh(handleGeo, handleMat);
        handleMesh.position.set(0, 0, outerZ + (direction === 'front' ? 0.012 : -0.012));
        handleMesh.userData = {
          isInternalBox: true,
          isHardware: true,
          boxId: box.id,
          boxRoot: container,
          moduleName: box.name,
          partLabel: `${box.name} • Puxador Metálico da Longarina Móvel`,
          category: '🔩 Ferragens de Sustentação & Articulação'
        };
        mobileGroup.add(handleMesh);
      }

      // Hitbox do conjunto móvel
      const mobileHitGeo = new THREE.BoxGeometry(w, h, l);
      const mobileHitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
      const mobileHitMesh = new THREE.Mesh(mobileHitGeo, mobileHitMat);
      mobileHitMesh.name = '__box_hitbox';
      mobileHitMesh.userData = { isInternalBoxHitbox: true, isInternalBox: true, boxId: box.id, boxRoot: container };
      mobileGroup.add(mobileHitMesh);

      bedTarget.add(mobileGroup);
    }


    if (showMattress) {
      if (!isExtended) {
        // Modo fechado (Sofá):
        // 1. Grupo visual do sofá dobrado/empilhado (visível na cena 3D do veículo)
        const visualGroup = new THREE.Group();
        visualGroup.name = 'mattress_visual_sofa';
        this.mattressBuilder.buildMattress({
          container: visualGroup,
          w,
          l,
          h,
          box,
          slatT,
          direction,
          isExtended: false,
          extRatio,
          cellWM,
          cellLM,
          isSelected,
          showMattress,
          allBoxes,
          grid
        });
        visualGroup.traverse((obj: any) => {
          if (obj.isMesh && obj.userData) {
            obj.userData.isFoldedSofaVisual = true;
          }
        });
        bedTarget.add(visualGroup);

        // 2. Grupo nominal aberto/fabricação (invisível na cena do veículo, usado para Ver Peças / Plano de Corte)
        const nominalGroup = new THREE.Group();
        nominalGroup.name = 'mattress_nominal_parts';
        nominalGroup.visible = false;
        this.mattressBuilder.buildMattress({
          container: nominalGroup,
          w,
          l,
          h,
          box,
          slatT,
          direction,
          isExtended: true,
          extRatio: 1,
          cellWM,
          cellLM,
          isSelected,
          showMattress,
          allBoxes,
          grid
        });
        nominalGroup.traverse((obj: any) => {
          if (obj.isMesh && obj.userData) {
            obj.userData.isNominalUpholstery = true;
          }
        });
        bedTarget.add(nominalGroup);
      } else {
        this.mattressBuilder.buildMattress({
          container: bedTarget,
          w,
          l,
          h,
          box,
          slatT,
          direction,
          isExtended: true,
          extRatio,
          cellWM,
          cellLM,
          isSelected,
          showMattress,
          allBoxes,
          grid
        });
      }
    }
  }
}
