// Cria geometria prismática em cunha/setor cônico para os gomos radiais de alfaiataria do toldo 270°
function createAwningWedgeGeometry(wNarrow: number, wWide: number, lengthL: number, heightH: number): THREE.BufferGeometry {
  const hw1 = wNarrow / 2;
  const hw2 = wWide / 2;
  const hh = heightH / 2;
  const L = lengthL;

  // 8 vértices no prisma trapezoidal:
  const positions: number[] = [
    // Face Superior (+Y)
    -hw1, hh, 0,    hw2, hh, L,    hw1, hh, 0,
    -hw1, hh, 0,   -hw2, hh, L,    hw2, hh, L,
    // Face Inferior (-Y)
    -hw1, -hh, 0,   hw1, -hh, 0,    hw2, -hh, L,
    -hw1, -hh, 0,   hw2, -hh, L,   -hw2, -hh, L,
    // Borda Frontal Externa (z = L)
    -hw2,  hh, L,   hw2, -hh, L,    hw2,  hh, L,
    -hw2,  hh, L,  -hw2, -hh, L,    hw2, -hh, L,
    // Borda Traseira Pivô (z = 0)
    -hw1,  hh, 0,   hw1,  hh, 0,    hw1, -hh, 0,
    -hw1,  hh, 0,   hw1, -hh, 0,   -hw1, -hh, 0,
    // Borda Lateral Esquerda
    -hw1,  hh, 0,  -hw1, -hh, 0,   -hw2, -hh, L,
    -hw1,  hh, 0,  -hw2, -hh, L,   -hw2,  hh, L,
    // Borda Lateral Direita
     hw1,  hh, 0,   hw2, -hh, L,    hw1, -hh, 0,
     hw1,  hh, 0,   hw2,  hh, L,    hw2, -hh, L
  ];

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.translate(0, 0, -L / 2);
  geo.computeVertexNormals();
  return geo;
}

// Cria a malha do leque hexagonal monobloco 270° do toldo com os gomos encaixados e passadeiras dos 5 braços
function createAwningHexagonalFanMesh(radius: number, thickness: number, fabricMat: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const R = radius;
  const H = thickness;
  const hh = H / 2;

  // 5 Braços radiais cobrindo o leque de 270°:
  // 0°, 67.5°, 135°, 202.5°, 270°
  const angles = [
    0,
    (Math.PI * 3) / 8,   // 67.5°
    (Math.PI * 3) / 4,   // 135°
    (Math.PI * 9) / 8,   // 202.5°
    (Math.PI * 3) / 2    // 270°
  ];

  const tips = angles.map((a) => ({
    x: R * Math.cos(a),
    z: R * Math.sin(a),
  }));
  const pivot = { x: 0, z: 0 };

  // Centralização geométrica na caixa delimitadora
  const allX = [pivot.x, ...tips.map((t) => t.x)];
  const allZ = [pivot.z, ...tips.map((t) => t.z)];
  const minX = Math.min(...allX);
  const maxX = Math.max(...allX);
  const minZ = Math.min(...allZ);
  const maxZ = Math.max(...allZ);
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;

  const cPivot = { x: pivot.x - cx, z: pivot.z - cz };
  const cTips = tips.map((t) => ({ x: t.x - cx, z: t.z - cz }));

  // 1. Malha Principal do Leque Hexagonal
  const positions: number[] = [];

  for (let i = 0; i < cTips.length - 1; i++) {
    const p1 = cTips[i];
    const p2 = cTips[i + 1];

    // Face Superior (+Y)
    positions.push(cPivot.x, hh, cPivot.z,  p1.x, hh, p1.z,  p2.x, hh, p2.z);
    // Face Inferior (-Y)
    positions.push(cPivot.x, -hh, cPivot.z,  p2.x, -hh, p2.z,  p1.x, -hh, p1.z);

    // Borda Externa do Gomo (entre ponta 1 e ponta 2)
    positions.push(p1.x,  hh, p1.z,   p1.x, -hh, p1.z,   p2.x,  hh, p2.z);
    positions.push(p1.x, -hh, p1.z,   p2.x, -hh, p2.z,   p2.x,  hh, p2.z);
  }

  // Borda do Braço 0 (Pivô -> Ponta 0)
  const tip0 = cTips[0];
  positions.push(cPivot.x,  hh, cPivot.z,   tip0.x,  hh, tip0.z,   cPivot.x, -hh, cPivot.z);
  positions.push(tip0.x,   hh, tip0.z,    tip0.x, -hh, tip0.z,   cPivot.x, -hh, cPivot.z);

  // Borda do Braço 4 (Pivô -> Ponta 4)
  const tip4 = cTips[cTips.length - 1];
  positions.push(tip4.x,   hh, tip4.z,    cPivot.x,  hh, cPivot.z,  tip4.x, -hh, tip4.z);
  positions.push(cPivot.x,  hh, cPivot.z,   cPivot.x, -hh, cPivot.z,  tip4.x, -hh, tip4.z);

  const fanGeo = new THREE.BufferGeometry();
  fanGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  fanGeo.computeVertexNormals();

  const mainMesh = new THREE.Mesh(fanGeo, fabricMat);
  mainMesh.castShadow = true;
  mainMesh.receiveShadow = true;
  group.add(mainMesh);

  // 2. Bordas Externas em Azul Ciano com contorno preciso
  const edgeGeo = new THREE.EdgesGeometry(fanGeo);
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 });
  mainMesh.add(new THREE.LineSegments(edgeGeo, edgeMat));

  // 3. Linhas das Uniões / Passadeiras dos 5 Braços Radiais (Unindo as Peças Encaixadas)
  const seamMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.9 });
  cTips.forEach((tip) => {
    const seamPoints = [
      new THREE.Vector3(cPivot.x, hh + 0.001, cPivot.z),
      new THREE.Vector3(tip.x, hh + 0.001, tip.z)
    ];
    const seamGeo = new THREE.BufferGeometry().setFromPoints(seamPoints);
    group.add(new THREE.Line(seamGeo, seamMat));
  });

  // 4. Reforço de Vértice no Pivô Central (Cunha Vermelha em PVC Náutico)
  const patchRadius = Math.min(0.18, R * 0.12);
  const patchTips = angles.map((a) => ({
    x: cPivot.x + patchRadius * Math.cos(a),
    z: cPivot.z + patchRadius * Math.sin(a)
  }));
  const patchPositions: number[] = [];
  for (let i = 0; i < patchTips.length - 1; i++) {
    patchPositions.push(
      cPivot.x, hh + 0.0015, cPivot.z,
      patchTips[i].x, hh + 0.0015, patchTips[i].z,
      patchTips[i + 1].x, hh + 0.0015, patchTips[i + 1].z
    );
  }
  const patchGeo = new THREE.BufferGeometry();
  patchGeo.setAttribute('position', new THREE.Float32BufferAttribute(patchPositions, 3));
  patchGeo.computeVertexNormals();
  const patchMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.7, side: THREE.DoubleSide });
  const patchMesh = new THREE.Mesh(patchGeo, patchMat);
  group.add(patchMesh);

  // 5. Ilhoses Metálicos nos 5 Vértices das Pontas dos Braços
  const eyeletGeo = new THREE.TorusGeometry(0.016, 0.005, 8, 16);
  eyeletGeo.rotateX(Math.PI / 2);
  const eyeletMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 });
  cTips.forEach((tip) => {
    const eyeletMesh = new THREE.Mesh(eyeletGeo, eyeletMat);
    eyeletMesh.position.set(tip.x, hh + 0.002, tip.z);
    group.add(eyeletMesh);
  });

  return group;
}

import * as THREE from 'three';
import { PartsGroupFilter } from '../../types';
import { LineupItem, LineupRowGroup } from './LineupTypes';
import { BarsLineupCollector } from './BarsLineupCollector';
import { MetalonTubeFactory } from '../MetalonTube';
import { AluminumExtrusionFactory } from '../AluminumExtrusion';
import { MaterialLibrary } from '../Materials';
import { InternalBoxesBuilder } from '../InternalBoxesBuilder';
import { buildGroupJunctionLinesGroup, GroupJunctionSegment3D } from '../boxes/slat-bed/MattressCushionGeometry';

export class BarsLineupBuilder {
  static build(
    barsLineupGroup: THREE.Group,
    solarSystem: any,
    internalBoxesBuilder: any,
    filter: PartsGroupFilter = 'all',
    caller?: any
  ): number {
    while (barsLineupGroup.children.length > 0) {
      const child = barsLineupGroup.children[0];
      barsLineupGroup.remove(child);
    }

    const woodGroupMode: 'module' | 'category' = caller?.woodLineupGroupMode
      ?? (typeof localStorage !== 'undefined' && localStorage.getItem('doblo_wood_view_mode') === 'category' ? 'category' : 'module');

    const {
      sortedWoodRows,
      sortedUpholsteryRows,
      sortedMetalRows,
      sortedPvcRows,
      sortedAwningRows,
      sortedCorkRows,
      sortedAcRows,
      metalItems,
      woodItems,
      upholsteryItems,
      awningItems,
      corkItems,
      acItems,
      totalPvc
    } = BarsLineupCollector.collect(solarSystem, internalBoxesBuilder, caller?.airConditionerSystem?.config, woodGroupMode);

    let activeRows: LineupRowGroup[] = [];
    if (filter === 'wood') {
      activeRows = sortedWoodRows;
    } else if (filter === 'upholstery') {
      activeRows = sortedUpholsteryRows;
    } else if (filter === 'metal') {
      activeRows = sortedMetalRows;
    } else if (filter === 'pvc') {
      activeRows = sortedPvcRows;
    } else if (filter === 'awning') {
      activeRows = sortedAwningRows;
    } else if (filter === 'cork') {
      activeRows = sortedCorkRows;
    } else if (filter === 'air_conditioner') {
      activeRows = sortedAcRows;
    } else {
      activeRows = [
        ...sortedWoodRows,
        ...sortedUpholsteryRows,
        ...sortedMetalRows,
        ...sortedPvcRows,
        ...sortedAwningRows,
        ...sortedCorkRows,
        ...sortedAcRows
      ];
    }

    const gapX = 0.05;
    const rowGapZ = 0.55;
    let currentZ = 0;
    let maxRowSpanX = 0;

    activeRows.forEach((row, rowIdx) => {
      const items = row.items;
      if (items.length === 0) return;

      const rowSpanX = items.reduce((sum, it) => sum + it.width, 0) + Math.max(0, items.length - 1) * gapX;
      const rowMaxLen = items.reduce((max, it) => Math.max(max, it.length), 0.1);
      if (rowSpanX > maxRowSpanX) maxRowSpanX = rowSpanX;

      const startX = -rowSpanX / 2;
      const rowBaselineZ = currentZ;

      // Linha guia visual no solo delimitando a bancada desta linha
      const linePts = [
        new THREE.Vector3(startX - 0.25, 0.004, rowBaselineZ),
        new THREE.Vector3(startX + rowSpanX + 0.25, 0.004, rowBaselineZ)
      ];
      const lineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
      const lineMat = new THREE.LineBasicMaterial({
        color: row.colorHex,
        transparent: true,
        opacity: 0.85
      });
      barsLineupGroup.add(new THREE.Line(lineGeo, lineMat));

      // Header 3D da Linha
      const headerColor = row.type === 'upholstery' || row.type === 'air_conditioner'
        ? '#38bdf8'
        : row.type === 'cork'
          ? '#f59e0b'
          : row.type === 'awning'
            ? (row.key === 'awning_fabric_row' ? '#38bdf8' : '#f59e0b')
            : row.type === 'metal'
              ? '#38bdf8'
              : (row.woodMaterial?.includes('MDF') ? '#38bdf8' : '#f59e0b');
      const headerSprite = (typeof caller?.createGroupHeaderSprite === 'function')
        ? caller.createGroupHeaderSprite(row.title, row.subtitle, headerColor)
        : BarsLineupBuilder.createGroupHeaderSprite(row.title, row.subtitle, headerColor);
      headerSprite.position.set(0, 0.45, rowBaselineZ - 0.28);
      headerSprite.userData = { isLineupLabel: true, isHeaderSprite: true };
      const showLabels = caller?.showDimensions ?? caller?.solarSystem?.showDimensions ?? true;
      headerSprite.visible = showLabels;
      barsLineupGroup.add(headerSprite);

      // Renderização das peças lado a lado nesta linha
      let curX = startX;
      items.forEach((item, idx) => {
        const xPos = curX + item.width / 2;
        curX += item.width + gapX;

        const yPos = item.thickness / 2;
        const zPos = rowBaselineZ + item.length / 2;

        let partObj: THREE.Object3D;
        const isFitting = item.type === 'pvc' && (item.pvcFittingType === 'elbow_90' || item.pvcFittingType === 'tee_90' || item.pvcFittingType === 'cap');

        if (item.isMetalonCap) {
          const wallThickM = (item.capProfileSize || 40) >= 35
            ? ((solarSystem?.metalonThickness40 || 2.0) / 1000)
            : ((solarSystem?.metalonThickness30 || 1.5) / 1000);
          const capObj = MetalonTubeFactory.createMetalonCapMesh(
            item.width,
            item.thickness,
            wallThickM,
            MaterialLibrary.materials?.metalonCap,
            { centered: true }
          );
          capObj.userData = {
            isCover: true,
            isMetalonCap: true,
            isLineupPart: true,
            profileSpec: item.profileSpec,
            category: '🛡️ Cover / Acabamento',
            purpose: 'Cover / Ponteira plástica de proteção contra cortes e vedação de perfis',
            name: item.name ? (item.name.toLowerCase().includes('cover') ? item.name : `Cover / ${item.name}`) : `Cover / Ponteira Plástica (${item.profileSpec || ''})`
          };
          partObj = capObj;
        } else if (item.type === 'pvc') {
          const pvcMat = new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            roughness: 0.35,
            metalness: 0.20,
            side: THREE.DoubleSide
          });

          if (item.pvcFittingType === 'elbow_90') {
            partObj = MetalonTubeFactory.createPvcElbowMesh(item.thicknessMm / 1000, pvcMat);
            partObj.rotation.y = Math.PI;
          } else if (item.pvcFittingType === 'tee_90') {
            partObj = MetalonTubeFactory.createPvcTeeMesh(item.thicknessMm / 1000, pvcMat);
          } else if (item.pvcFittingType === 'cap') {
            partObj = MetalonTubeFactory.createPvcCapMesh(item.thicknessMm / 1000, pvcMat);
            // Cap Esq voltado para frente mostrando a bolsa de encaixe; Cap Dir voltado para trás mostrando o domo e bujão de latão
            if (item.name?.includes('Dir')) {
              partObj.rotation.y = Math.PI;
            }
          } else {
            const wallThickM = Math.max(0.0032, Math.min(0.0055, item.width * 0.022));
            const geo = MetalonTubeFactory.getPvcPipeGeometry(item.length, item.width, wallThickM, 'z', 36);
            const mesh = new THREE.Mesh(geo, pvcMat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;

            const hitGeo = new THREE.CylinderGeometry(item.width / 2, item.width / 2, item.length, 16);
            hitGeo.rotateX(Math.PI / 2);
            const hitMesh = new THREE.Mesh(hitGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
            hitMesh.name = '__pvc_hitbox';
            mesh.add(hitMesh);

            const edgeGeo = new THREE.EdgesGeometry(geo, 25);
            const edgeMat = new THREE.LineBasicMaterial({
              color: row.colorHex,
              transparent: true,
              opacity: 0.9
            });
            mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));

            partObj = mesh;
          }
        } else if (item.type === 'awning') {
          if (item.isFabric) {
            const fabricMat = new THREE.MeshStandardMaterial({
              color: item.colorHex || 0x0284c7,
              roughness: 0.85,
              metalness: 0.05,
              side: THREE.DoubleSide
            });

            if (item.isHexFan) {
              // Leque Hexagonal 270° do Toldo Monobloco com peças encaixadas e passadeiras
              const fanRadius = (item.length + item.width) / 3.25;
              partObj = createAwningHexagonalFanMesh(fanRadius || 1.70, item.thickness, fabricMat);
            } else if (item.isWedge) {
              // Setor cônico / gomo em leque real com vértice estreito no pivô e base larga externa
              const geo = createAwningWedgeGeometry(0.10, item.width, item.length, item.thickness);
              const mesh = new THREE.Mesh(geo, fabricMat);
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              const edgeGeo = new THREE.EdgesGeometry(geo);
              const edgeMat = new THREE.LineBasicMaterial({
                color: item.colorHex === 0xef4444 ? 0xf87171 : 0x38bdf8,
                transparent: true,
                opacity: 0.9
              });
              mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));
              partObj = mesh;
            } else if (item.isCornerPatch) {
              const geo = createAwningWedgeGeometry(0.02, item.width, item.length, item.thickness);
              const mesh = new THREE.Mesh(geo, fabricMat);
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              const edgeGeo = new THREE.EdgesGeometry(geo);
              const edgeMat = new THREE.LineBasicMaterial({
                color: 0xf87171,
                transparent: true,
                opacity: 0.9
              });
              mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));
              partObj = mesh;
            } else {
              const geo = new THREE.BoxGeometry(item.width, item.thickness, item.length);
              const mesh = new THREE.Mesh(geo, fabricMat);
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              const edgeGeo = new THREE.EdgesGeometry(geo);
              const edgeMat = new THREE.LineBasicMaterial({
                color: item.colorHex === 0xef4444 ? 0xf87171 : 0x38bdf8,
                transparent: true,
                opacity: 0.9
              });
              mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));
              partObj = mesh;
            }
          } else {
            const isRound = item.profileSpec?.includes('Ø');
            const aluMat = new THREE.MeshStandardMaterial({
              color: 0x475569,
              metalness: 0.85,
              roughness: 0.25
            });
            let geo: THREE.BufferGeometry;
            if (isRound) {
              geo = new THREE.CylinderGeometry(item.width / 2, item.width / 2, item.length, 16);
              geo.rotateX(Math.PI / 2);
            } else {
              geo = new THREE.BoxGeometry(item.width, item.thickness, item.length);
            }
            const mesh = new THREE.Mesh(geo, aluMat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;

            const edgeGeo = new THREE.EdgesGeometry(geo, isRound ? 25 : undefined);
            const edgeMat = new THREE.LineBasicMaterial({
              color: 0xf59e0b,
              transparent: true,
              opacity: 0.85
            });
            mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));

            partObj = mesh;
          }
        } else if (item.type === 'air_conditioner') {
          const isAcm = Boolean(item.isAcmSheet);
          const acPartMat = isAcm
            ? new THREE.MeshStandardMaterial({
                color: 0x1e242d,
                roughness: 0.34,
                metalness: 0.55
              })
            : new THREE.MeshStandardMaterial({
                color: 0xdbe4ee,
                roughness: 0.24,
                metalness: 0.86
              });
          const geo = new THREE.BoxGeometry(item.width, item.thickness, item.length);
          const mesh = new THREE.Mesh(geo, acPartMat);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          const edgeGeo = new THREE.EdgesGeometry(geo);
          const edgeMat = new THREE.LineBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.9
          });
          mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));
          partObj = mesh;
        } else if (item.type === 'cork') {
          const corkMat = new THREE.MeshStandardMaterial({
            color: 0x9b6b43,
            roughness: 0.9,
            metalness: 0.05
          });
          const geo = new THREE.BoxGeometry(item.width, item.thickness, item.length);
          const mesh = new THREE.Mesh(geo, corkMat);
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          const edgeGeo = new THREE.EdgesGeometry(geo);
          const edgeMat = new THREE.LineBasicMaterial({
            color: 0xd97706,
            transparent: true,
            opacity: 0.85
          });
          mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));

          partObj = mesh;
        } else {
          let geo: THREE.BufferGeometry;
          let geoCenterOffset = new THREE.Vector3();
          const isTSlotProfile = item.type === 'metal' && item.profileSpec?.includes('T-Slot');
          const isSlottedGuideTube = Boolean(
            item.sourceMesh?.userData?.isSlottedGuideTube ||
            item.sourceMesh?.userData?.isThinGuideBar ||
            item.profileSpec?.includes('Fenda') ||
            item.name?.includes('Fenda M8')
          );
          const isUClamp = Boolean(
            item.sourceMesh?.userData?.isUClamp ||
            item.name?.includes('Presilha em U')
          );
          const isWindowRail = Boolean(
            item.sourceMesh?.userData?.isWindowRail ||
            item.profileSpec?.includes('Janela')
          );
          const isOpenOrSlotted = isSlottedGuideTube || isUClamp || isWindowRail;
          const isMetalonOrTube = item.type === 'metal' && !isOpenOrSlotted && (item.profileSpec?.includes('Metalon') || item.profileSpec?.includes('Tubo'));

          if (item.isPerforated) {
            geo = InternalBoxesBuilder.createPerforatedGeometry(item.width, item.thickness, item.length, {
              holeDiameterMm: item.sourceMesh?.userData?.holeDiameterMm,
              spacingMm: item.sourceMesh?.userData?.spacingMm,
              exclusionZones: item.sourceMesh?.userData?.exclusionZones
            });
          } else if (isSlottedGuideTube && item.sourceMesh?.geometry) {
            // Geometria aberta do tubo retangular com a fenda usinada contínua de ponta a ponta
            // Posiciona a fenda aberta voltada para cima (+Y) na bancada para visualização direta do canal
            geo = item.sourceMesh.geometry.clone();
            if (item.name?.includes('Direita')) {
              geo.rotateZ(-Math.PI / 2);
            } else {
              geo.rotateZ(Math.PI / 2);
            }
            geo.computeVertexNormals();
            geo.center();
          } else if (isUClamp && item.sourceMesh) {
            // Preserva a presilha em U real completa com berço curvado, parafusos e porcas
            const clampClone = item.sourceMesh.clone(true);
            const clampBox = new THREE.Box3().setFromObject(clampClone);
            clampBox.getCenter(geoCenterOffset);
            clampClone.position.set(xPos - geoCenterOffset.x, yPos - geoCenterOffset.y, zPos - geoCenterOffset.z);
            clampClone.userData = {
              ...item.sourceMesh.userData,
              isLineupPart: true,
              isBar: true,
              groupKey: row.key,
              rowIndex: rowIdx + 1,
              rank: idx + 1,
              name: `${row.title} #${idx + 1} • ${item.name}`,
              barLength: item.length,
              barWidth: item.width,
              barThickness: item.thickness,
              area: item.area,
              profileSpec: item.profileSpec,
              material: item.material,
              category: row.title
            };
            barsLineupGroup.add(clampClone);
            return;
          } else if (isWindowRail && item.sourceMesh?.geometry) {
            geo = item.sourceMesh.geometry.clone();
            geo.computeVertexNormals();
            geo.center();
          } else if (isTSlotProfile) {
            const pSize = item.profileSpec?.includes('40') ? 0.040 : 0.030;
            geo = AluminumExtrusionFactory.getProfileGeometry(item.length, pSize, 'z');
          } else if (isMetalonOrTube) {
            const tMm = item.profileSpec?.includes('40') ? (solarSystem.metalonThickness40 || 2.0) : (solarSystem.metalonThickness30 || 1.5);
            geo = MetalonTubeFactory.getTubeGeometry(item.length, item.width, item.thickness, tMm / 1000, 'z');
          } else if (item.sourceMesh?.geometry && (item.hasCabinetCutout || item.type === 'upholstery')) {
            // Preserva recortes de armário aéreo, cantos em L e geometrias personalizadas de almofadas e madeiras
            geo = item.sourceMesh.geometry.clone();
            geo.computeBoundingBox();
            if (geo.boundingBox) {
              geo.boundingBox.getCenter(geoCenterOffset);
              geo.translate(-geoCenterOffset.x, -geoCenterOffset.y, -geoCenterOffset.z);
            }
          } else {
            geo = new THREE.BoxGeometry(item.width, item.thickness, item.length);
          }

          const baseMat = item.sourceMesh
            ? (Array.isArray(item.sourceMesh.material) ? item.sourceMesh.material[0] : item.sourceMesh.material)
            : null;
          const mat = baseMat ? (baseMat.clone ? baseMat.clone() : baseMat) : new THREE.MeshStandardMaterial({ color: row.colorHex });
          if ('transparent' in mat) (mat as any).transparent = false;
          if ('opacity' in mat) (mat as any).opacity = 1.0;
          if ('side' in mat) (mat as any).side = THREE.DoubleSide;

          const mesh = new THREE.Mesh(geo, mat);
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          // Se for almofada conectada em grupo, replica as linhas 3D de junção/emenda na vista de peças
          const rawJunctionSegs = item.sourceMesh?.userData?.groupJunctionSegments as GroupJunctionSegment3D[] | undefined;
          if (item.type === 'upholstery' && Array.isArray(rawJunctionSegs) && rawJunctionSegs.length > 0) {
            const shiftedSegs = rawJunctionSegs.map((s) => ({
              x1: s.x1 - geoCenterOffset.x,
              z1: s.z1 - geoCenterOffset.z,
              x2: s.x2 - geoCenterOffset.x,
              z2: s.z2 - geoCenterOffset.z
            }));
            mesh.add(buildGroupJunctionLinesGroup(shiftedSegs, item.thickness));
          }

          const edgeGeo = new THREE.EdgesGeometry(geo, item.isPerforated ? 25 : undefined);
          const edgeMat = new THREE.LineBasicMaterial({
            color: row.colorHex,
            transparent: true,
            opacity: 0.75
          });
          mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));

          partObj = mesh;
        }

        partObj.position.set(xPos, yPos, zPos);

        partObj.userData = {
          isLineupPart: true,
          isBar: item.type === 'metal' || (item.type === 'awning' && !item.isFabric),
          isFabric: Boolean(item.isFabric),
          isAwningPart: item.type === 'awning',
          isMetalonCap: item.isMetalonCap,
          isCover: Boolean(item.isMetalonCap || item.pvcFittingType === 'cap'),
          isWoodPart: item.type === 'wood',
          isUpholstery: item.type === 'upholstery',
          isPvcPart: item.type === 'pvc',
          isCorkPart: item.type === 'cork',
          isCorkGasket: item.type === 'cork',
          isPvcFitting: isFitting,
          pvcFittingType: item.pvcFittingType,
          isPerforated: item.isPerforated,
          hasCabinetExclusion: item.hasCabinetExclusion,
          hasCabinetCutout: item.hasCabinetCutout,
          woodMaterial: item.woodMaterial,
          thicknessMm: item.thicknessMm,
          groupKey: row.key,
          rowIndex: rowIdx + 1,
          rank: idx + 1,
          name: `${row.title} #${idx + 1} • ${item.name}${item.hasCabinetCutout ? ' ✂️ [Recorte Armário Aéreo]' : item.isPerforated ? (item.hasCabinetExclusion ? ' 🕳️ [Vazado CNC + Base Maciça Aéreo]' : ' 🕳️ [Vazado CNC]') : ''}`,
          barLength: item.length,
          barWidth: item.width,
          barThickness: item.thickness,
          area: item.area,
          profileSpec: item.profileSpec,
          material: item.material,
          category: item.isFabric ? '🎪 Corte de Tecido & Alfaiataria do Toldo' : row.title,
          purpose: item.isFabric
            ? (item.isHexFan || item.name.includes('Hexagonal')
                ? 'Lona impermeável monobloco em formato hexagonal de 270° com 5 passadeiras dos braços e 4 gomos radiais integrados'
                : item.name.includes('Gomo')
                ? 'Molde de alfaiataria do Gomo Radial 270° em Tecido Acrílico Náutico c/ costura francesa e bainha dupla'
                : item.name.includes('Passadeira')
                ? 'Fita passadeira tubular de poliéster reforçada para encaixe e deslizamento do braço radial do toldo'
                : item.name.includes('Reforço')
                  ? 'Reforço de ancoragem em PVC Náutico 650g/m² p/ ilhoses latão Ø12mm e articulação do mancal'
                  : 'Painel da lona impermeável do toldo em tecido Tecido Acrílico Náutico resinado PU 3000mm')
            : item.type === 'awning'
            ? 'Perfil de Alumínio Estrutural do Toldo Retrátil Overland'
            : item.isMetalonCap
            ? 'Cover / Ponteira plástica de proteção contra cortes e vedação de perfis tubulares'
            : isFitting
            ? (item.pvcFittingType === 'elbow_90'
              ? 'Conexão 90° de alta resistência com bolsas para fusão soldável a frio na tubulação de água limpa'
              : item.pvcFittingType === 'tee_90'
                ? 'Conexão Tê 90° central com 3 bolsas reforçadas para unir as metades transversais e elevar o bocal de abastecimento'
                : 'Cover / Vedação estanque final com ponto rosqueado para inspeção, dreno ou bocal de abastecimento')
            : item.type === 'air_conditioner'
              ? (item.isAcmSheet
                  ? 'Chapa ACM 6 mm para fechamento da janela traseira direita / laterais da caixa do ar condicionado'
                  : 'Perfil tubular de Metalon Alumínio 10×10 × 1,2 mm da caixa de suporte e alojamento de fios do Ar Condicionado')
            : item.type === 'cork'
              ? 'Filete de cortiça emborrachada 1mm para isolamento galvânico alumínio-metalon, amortecimento veicular e vedação anti-atrito'
            : item.type === 'upholstery'
              ? `${item.woodMaterial || 'Espuma D33 (Colchão)'}${item.hasCabinetCutout ? ' (com Recorte Especial para Armário Aéreo)' : ''} | Área: ${item.area.toFixed(2)} m² (${Math.round(item.width * 1000)} × ${Math.round(item.length * 1000)} × ${item.thicknessMm} mm)`
              : `${item.isPerforated ? (item.hasCabinetExclusion ? '🍃 Vazado CNC c/ Apoio Maciço p/ Armário Aéreo | ' : '🍃 Vazado CNC (-35% peso / Aeração) | ') : ''}Área: ${item.area >= 0.1 ? item.area.toFixed(2) + ' m²' : Math.round(item.area * 10000) + ' cm²'} (${Math.round(item.width * 1000)} × ${Math.round(item.length * 1000)} mm)`
        };

        if (partObj instanceof THREE.Group) {
          partObj.children.forEach((child) => {
            child.userData = { ...partObj.userData };
          });
        }

        barsLineupGroup.add(partObj);

        const customLabel = item.isHexFan
          ? 'Leque Hexagonal 270°'
          : item.pvcFittingType === 'elbow_90'
          ? 'Joelho 90°'
          : item.pvcFittingType === 'tee_90'
            ? 'Tê 90°'
            : item.pvcFittingType === 'cap'
              ? 'Cover / CAP'
              : item.isMetalonCap
                ? `Cover ${item.capProfileSize || 40}×${item.capProfileSize || 40}`
                : undefined;
        const labelSprite = (typeof caller?.createBarLengthSprite === 'function')
          ? caller.createBarLengthSprite(idx + 1, item.length, item.width, item.area, item.type, customLabel, item.isFabric)
          : BarsLineupBuilder.createBarLengthSprite(idx + 1, item.length, item.width, item.area, item.type, customLabel, item.isFabric);
        labelSprite.position.set(xPos, yPos + 0.05, rowBaselineZ + item.length + 0.05);
        labelSprite.userData = { isLineupLabel: true, isLengthSprite: true };
        const showLabels = caller?.showDimensions ?? caller?.solarSystem?.showDimensions ?? true;
        labelSprite.visible = showLabels;
        barsLineupGroup.add(labelSprite);
      });

      currentZ += rowMaxLen + rowGapZ;
    });

    const totalRendered = activeRows.reduce((sum, r) => sum + r.items.length, 0);

    barsLineupGroup.userData.totalBars = totalRendered;
    barsLineupGroup.userData.totalSpanX = Math.max(maxRowSpanX, 3.5);
    barsLineupGroup.userData.totalDepthZ = Math.max(currentZ, 2.0);
    barsLineupGroup.userData.maxLen = Math.max(currentZ, 2.0);
    barsLineupGroup.userData.centerX = 0;
    barsLineupGroup.userData.centerZ = currentZ / 2;
    barsLineupGroup.userData.metalCount = metalItems.length;
    barsLineupGroup.userData.woodCount = woodItems.length;
    barsLineupGroup.userData.upholsteryCount = upholsteryItems.length;
    barsLineupGroup.userData.pvcCount = totalPvc;
    barsLineupGroup.userData.acCount = acItems.length;

    return totalRendered;
  }

  static createGroupHeaderSprite(
    title: string,
    subtitle: string,
    colorHex: string
  ): THREE.Sprite {
    if (typeof document === 'undefined') {
      const s = new THREE.Sprite();
      s.name = `HeaderSprite_${title}`;
      return s;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 140;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      const s = new THREE.Sprite();
      s.name = `HeaderSprite_${title}`;
      return s;
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.beginPath();
    ctx.roundRect(8, 8, canvas.width - 16, canvas.height - 16, 16);
    ctx.fill();

    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 4;
    ctx.stroke();

    const maxWidth = canvas.width - 64;
    const centerX = canvas.width / 2;

    let titleFontSize = 28;
    ctx.font = `bold ${titleFontSize}px "Segoe UI", Inter, Arial, sans-serif`;
    let titleMetrics = ctx.measureText(title);
    if (titleMetrics.width > maxWidth) {
      titleFontSize = Math.max(18, Math.floor((maxWidth / titleMetrics.width) * titleFontSize));
      ctx.font = `bold ${titleFontSize}px "Segoe UI", Inter, Arial, sans-serif`;
    }
    ctx.fillStyle = colorHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, centerX, 50);

    let subFontSize = 19;
    ctx.font = `600 ${subFontSize}px "Segoe UI", Inter, Arial, sans-serif`;
    let subMetrics = ctx.measureText(subtitle);
    if (subMetrics.width > maxWidth) {
      subFontSize = Math.max(14, Math.floor((maxWidth / subMetrics.width) * subFontSize));
      ctx.font = `600 ${subFontSize}px "Segoe UI", Inter, Arial, sans-serif`;
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(subtitle, centerX, 94);

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(2.40, 0.35, 1);
    return sprite;
  }

  static createBarLengthSprite(
    rank: number,
    lengthM: number,
    widthM: number,
    areaM2: number,
    type: 'metal' | 'wood' | 'upholstery' | 'pvc' | 'awning' | 'cork' | 'air_conditioner',
    customLabel?: string,
    isFabric?: boolean
  ): THREE.Sprite {
    if (typeof document === 'undefined') {
      const s = new THREE.Sprite();
      s.name = `LengthSprite_${rank}`;
      return s;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 220;
    canvas.height = 76;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      const s = new THREE.Sprite();
      s.name = `LengthSprite_${rank}`;
      return s;
    }

    const isWood = type === 'wood';
    const isUpholstery = type === 'upholstery';
    const isPvc = type === 'pvc';
    const isAwning = type === 'awning';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = isWood
      ? 'rgba(245, 158, 11, 0.85)'
      : isUpholstery
        ? 'rgba(56, 189, 248, 0.95)'
        : isPvc
          ? 'rgba(14, 165, 233, 0.85)'
          : isAwning
            ? 'rgba(245, 158, 11, 0.95)'
            : 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(4, 4, canvas.width - 8, canvas.height - 8, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isWood ? '#f59e0b' : isUpholstery ? '#38bdf8' : isPvc ? '#38bdf8' : isAwning ? '#fbbf24' : '#38bdf8';
    ctx.font = 'bold 13.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${isWood ? '🪵' : isUpholstery ? '🛏️' : isPvc ? '💧' : isAwning ? (isFabric ? '🎪' : '⛺') : type === 'air_conditioner' ? '❄️' : '🔩'} #${rank}`, 12, 26);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 12.5px monospace';
    ctx.textAlign = 'right';
    const areaStr = isPvc
      ? `Ø${Math.round(widthM * 1000)}mm`
      : isAwning && widthM === 0.028
        ? `Ø${Math.round(widthM * 1000)}mm`
        : (areaM2 >= 0.1 ? `${areaM2.toFixed(2)}m²` : `${Math.round(areaM2 * 10000)}cm²`);
    ctx.fillText(areaStr, canvas.width - 12, 26);

    ctx.fillStyle = isWood ? '#fed7aa' : isPvc ? '#7dd3fc' : isAwning ? '#fde68a' : '#bae6fd';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    const centerX = canvas.width / 2;
    if (customLabel) {
      ctx.fillText(customLabel, centerX, 53);
    } else {
      const lMm = Math.round(lengthM * 1000);
      const wMm = Math.round(widthM * 1000);
      ctx.fillText(isPvc ? `${lMm} mm` : `${lMm} × ${wMm} mm`, centerX, 53);
    }

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(0.095, 0.033, 1);
    return sprite;
  }
}
