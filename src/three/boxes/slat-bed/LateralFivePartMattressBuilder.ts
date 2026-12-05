import * as THREE from 'three';
import { SlatBedDirection } from '../../../types';
import { buildMattressPartitions, getPartitionLabel } from '../../../utils/mattressGrouping';
import {
  addGroupJunctionDetailsToCushion,
  buildCushionMesh,
  CushionMeshResult,
  CushionRect
} from './MattressCushionGeometry';

function getUncutSeamIntervalsZ(
  seamX: number,
  minZ: number,
  maxZ: number,
  cutoutZones: CushionRect[]
): Array<{ minZ: number; maxZ: number }> {
  let intervals: Array<{ minZ: number; maxZ: number }> = [{ minZ, maxZ }];
  for (const z of cutoutZones) {
    if (seamX >= z.minX - 0.006 && seamX <= z.maxX + 0.006) {
      const next: Array<{ minZ: number; maxZ: number }> = [];
      for (const seg of intervals) {
        if (z.maxZ <= seg.minZ || z.minZ >= seg.maxZ) {
          next.push(seg);
        } else {
          if (z.minZ > seg.minZ + 0.015) {
            next.push({ minZ: seg.minZ, maxZ: z.minZ });
          }
          if (z.maxZ < seg.maxZ - 0.015) {
            next.push({ minZ: z.maxZ, maxZ: seg.maxZ });
          }
        }
      }
      intervals = next;
    }
  }
  return intervals.filter((s) => s.maxZ - s.minZ > 0.015);
}

export function buildLateralFivePartMattress(params: {
  container: THREE.Group;
  w: number;
  l: number;
  direction: SlatBedDirection;
  isExtended: boolean;
  cellW: number;
  cushionW: number;
  cushionL: number;
  topOfSlatsY: number;
  mattressThickness: number;
  mattressY: number;
  mattressMat: THREE.Material;
  seamMat: THREE.Material;
  cutoutZones: CushionRect[];
  foamName?: string;
  mergedGroups?: number[][];
  skipSubpartIndices?: Set<number>;
}) {
  const {
    container,
    w,
    l,
    direction,
    isExtended,
    cellW,
    cushionW,
    cushionL,
    topOfSlatsY,
    mattressThickness,
    mattressY,
    mattressMat,
    seamMat,
    cutoutZones,
    foamName,
    mergedGroups,
    skipSubpartIndices
  } = params;

  const foamLabel = foamName || 'Espuma D33';
  const upholsteryMat = `${foamLabel} Revestida em Tecido Impermeável`;
  const upholsteryWoodMat = `${foamLabel} (Colchão)`;

  // --- 5 PARTES: 3 COLUNAS CENTRAIS + 2 ABAS DE CAIXA DE RODA ESQ/DIR ---
  const archW = 0.142; // ~142mm para cada caixa de roda

  if (isExtended) {
    // 5 intervalos X base: [0] Aba Base, [1..3] Centrais 1..3, [4] Aba Oposta
    const baseArchX = direction === 'left' ? (-w / 2 - archW / 2) : (w / 2 + archW / 2);
    const farArchX = direction === 'left' ? (-w / 2 + 3 * cellW + archW / 2) : (w / 2 - 3 * cellW - archW / 2);
    const baseIntervals: Array<{ minX: number; maxX: number }> = [
      { minX: baseArchX - archW / 2, maxX: baseArchX + archW / 2 }
    ];
    for (let i = 0; i < 3; i++) {
      const pieceCenterX = direction === 'left'
        ? (-w / 2 + (i + 0.5) * cellW)
        : (w / 2 - (i + 0.5) * cellW);
      baseIntervals.push({ minX: pieceCenterX - cushionW / 2, maxX: pieceCenterX + cushionW / 2 });
    }
    baseIntervals.push({ minX: farArchX - archW / 2, maxX: farArchX + archW / 2 });

    const partitions = buildMattressPartitions(5, mergedGroups);
    const partitionResults: Array<CushionMeshResult | null> = [];
    const partitionBounds: Array<{ minX: number; maxX: number }> = [];

    partitions.forEach((partition) => {
      if (skipSubpartIndices && partition.indices.every((idx) => skipSubpartIndices.has(idx))) {
        partitionBounds.push({ minX: 0, maxX: 0 });
        partitionResults.push(null);
        return;
      }
      const minX = Math.min(...partition.indices.map((idx) => baseIntervals[idx].minX));
      const maxX = Math.max(...partition.indices.map((idx) => baseIntervals[idx].maxX));
      partitionBounds.push({ minX, maxX });

      const cRes = buildCushionMesh(
        { minX, maxX, minZ: -cushionL / 2, maxZ: cushionL / 2 },
        cutoutZones,
        mattressThickness,
        mattressY,
        mattressMat
      );
      partitionResults.push(cRes);

      if (cRes) {
        cRes.mesh.castShadow = true;
        cRes.mesh.receiveShadow = true;
        const curW = cRes.actualMaxX - cRes.actualMinX;
        const curL = cRes.actualMaxZ - cRes.actualMinZ;
        const baseLabel = getPartitionLabel(partition, 5, direction, '5 Partes (Total c/ Caixas de Roda)');
        cRes.mesh.userData = {
          isWoodPart: false,
          isUpholstery: true,
          dimW: curW,
          dimH: mattressThickness,
          dimL: curL,
          thicknessMm: Math.round(mattressThickness * 1000),
          partLabel: `${baseLabel}${cRes.labelSuffix}`,
          material: upholsteryMat,
          woodMaterial: upholsteryWoodMat,
          category: '🛏️ Estofaria Campervan',
          hasCabinetCutout: cRes.isCutout,
          moduleName: '🛏️ Cama Retrátil / Sofá-Cama',
          partType: 'upholstery',
          mattressSubpartIndices: partition.indices,
          isMergedMattressGroup: partition.isMerged
        };
        if (partition.isMerged) {
          const memberRects = partition.indices.map((idx) => ({
            minX: baseIntervals[idx].minX,
            maxX: baseIntervals[idx].maxX,
            minZ: -cushionL / 2,
            maxZ: cushionL / 2
          }));
          addGroupJunctionDetailsToCushion(cRes, memberRects, cutoutZones, mattressThickness);
        }
        container.add(cRes.mesh);
      }
    });

    // Costuras apenas entre partições separadas (sem costura interna dentro de grupos conectados)
    for (let p = 0; p < partitions.length - 1; p++) {
      const cA = partitionResults[p];
      const cB = partitionResults[p + 1];
      if (cA && cB) {
        const seamX = direction === 'left' ? partitionBounds[p].maxX : partitionBounds[p].minX;
        const seamMinZ = Math.max(cA.actualMinZ, cB.actualMinZ);
        const seamMaxZ = Math.min(cA.actualMaxZ, cB.actualMaxZ);
        for (const seg of getUncutSeamIntervalsZ(seamX, seamMinZ, seamMaxZ, cutoutZones)) {
          const seamL = seg.maxZ - seg.minZ;
          if (seamL > 0.01) {
            const seamGeo = new THREE.BoxGeometry(0.004, mattressThickness + 0.002, seamL);
            const seamMesh = new THREE.Mesh(seamGeo, seamMat);
            seamMesh.position.set(seamX, mattressY, (seg.minZ + seg.maxZ) / 2);
            container.add(seamMesh);
          }
        }
      }
    }
  } else {
    // 5 PARTES FECHADAS: 2 abas dobradas no assento e 3 espumas centrais atrás em pé na caixa de roda (encosto do banco)
    const closedW = w;
    const closedL = l;
    const layerH = 0.045;

    // 2 Abas de caixa de roda dobradas lado a lado sobre o estrado formando o assento
    const flapThickness = 0.040;
    const flapY = topOfSlatsY + flapThickness / 2;
    for (let p = 0; p < 2; p++) {
      const fx = p === 0 ? -closedW * 0.25 : closedW * 0.25;
      const fw = closedW * 0.5;
      const fl = closedL;
      const flapRes = buildCushionMesh(
        { minX: fx - fw / 2, maxX: fx + fw / 2, minZ: -fl / 2, maxZ: fl / 2 },
        cutoutZones,
        flapThickness,
        flapY,
        mattressMat
      );
      if (flapRes) {
        flapRes.mesh.castShadow = true;
        flapRes.mesh.receiveShadow = true;
        const curW = flapRes.actualMaxX - flapRes.actualMinX;
        const curL = flapRes.actualMaxZ - flapRes.actualMinZ;
        flapRes.mesh.userData = {
          isWoodPart: false,
          isUpholstery: true,
          dimW: curW,
          dimH: flapThickness,
          dimL: curL,
          thicknessMm: Math.round(flapThickness * 1000),
          partLabel: `Aba Caixa de Roda Dobrada ${p + 1}/2 Assento (5 Partes Modo Sofá)${flapRes.labelSuffix}`,
          material: `${foamLabel} Revestida em Tecido Impermeável 5 Partes`,
          woodMaterial: upholsteryWoodMat,
          category: '🛏️ Estofaria Campervan',
          hasCabinetCutout: flapRes.isCutout,
          moduleName: '🛏️ Cama Retrátil / Sofá-Cama',
          partType: 'upholstery'
        };
        container.add(flapRes.mesh);
      }
    }

    // 3 espumas atrás em pé na parte da caixa de roda (aba externa), formando o encosto do banco
    const backrestCount = 3;
    const wallSign = direction === 'left' ? -1 : 1;
    const backrestH = closedW;
    const backrestCenterY = topOfSlatsY + backrestH / 2;

    for (let b = 0; b < backrestCount; b++) {
      const centerX = wallSign * (closedW / 2 + layerH / 2 + 0.002 + b * (layerH + 0.002));
      const backGeo = new THREE.BoxGeometry(layerH, backrestH, closedL);
      const backMesh = new THREE.Mesh(backGeo, mattressMat);
      backMesh.position.set(centerX, backrestCenterY, 0);
      backMesh.castShadow = true;
      backMesh.receiveShadow = true;
      backMesh.userData = {
        isWoodPart: false,
        isUpholstery: true,
        dimW: backrestH,
        dimH: layerH,
        dimL: closedL,
        thicknessMm: Math.round(layerH * 1000),
        partLabel: `Encosto do Banco (Caixa de Roda) ${b + 1}/${backrestCount} (5 Partes Modo Sofá)`,
        material: `${foamLabel} Revestida em Tecido Impermeável 5 Partes`,
        woodMaterial: upholsteryWoodMat,
        category: '🛏️ Estofaria Campervan',
        hasCabinetCutout: false,
        moduleName: '🛏️ Cama Retrátil / Sofá-Cama',
        partType: 'upholstery'
      };
      container.add(backMesh);
    }

    for (let b = 0; b < backrestCount - 1; b++) {
      const seamX = wallSign * (closedW / 2 + (b + 1) * (layerH + 0.002) + 0.001);
      const backSeamGeo = new THREE.BoxGeometry(0.002, backrestH + 0.002, closedL + 0.002);
      const backSeamMesh = new THREE.Mesh(backSeamGeo, seamMat);
      backSeamMesh.position.set(seamX, backrestCenterY, 0);
      container.add(backSeamMesh);
    }
  }
}
