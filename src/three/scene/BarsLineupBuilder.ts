// Frações radiais padrão dos 6 ilhós/ganchos ao longo de cada borda das hastes do toldo 270°
const AWNING_HOOK_FRACTIONS = [0.08, 0.26, 0.44, 0.62, 0.80, 0.96];

// Cria geometria prismática em cunha/setor cônico para os gomos radiais de alfaiataria do toldo 270°
// Quando withEyeletHoles = true, recorta os 12 furos circulares reais dos ilhós (6 em cada borda inclinada)
function createAwningWedgeGeometry(
  wNarrow: number,
  wWide: number,
  lengthL: number,
  heightH: number,
  withEyeletHoles: boolean = false
): { geometry: THREE.BufferGeometry; eyeletPositions: Array<{ x: number; z: number }> } {
  const hw1 = wNarrow / 2;
  const hw2 = wWide / 2;
  const L = lengthL;
  const eyeletPositions: Array<{ x: number; z: number }> = [];

  // Shape 2D no plano XY (x = largura, y = comprimento de 0 até L); após rotateX(Math.PI/2) -> z vai de 0 até L
  const shape = new THREE.Shape();
  shape.moveTo(-hw1, 0);
  shape.lineTo(hw1, 0);
  shape.lineTo(hw2, L);
  shape.lineTo(-hw2, L);
  shape.closePath();

  if (withEyeletHoles && L > 0.3) {
    const holeRadius = 0.0048; // Ø 9.6mm (furo real do ilhós)
    const acrossInset = 0.012; // 12mm para dentro da borda inclinada (~10mm perpendicular)

    AWNING_HOOK_FRACTIONS.forEach((frac) => {
      const y = frac * L;
      const halfW = hw1 + (hw2 - hw1) * frac;
      if (halfW > acrossInset + holeRadius + 0.004) {
        const xL = -halfW + acrossInset;
        const xR = halfW - acrossInset;

        const holeLeft = new THREE.Path();
        holeLeft.absarc(xL, y, holeRadius, 0, Math.PI * 2, true);
        shape.holes.push(holeLeft);

        const holeRight = new THREE.Path();
        holeRight.absarc(xR, y, holeRadius, 0, Math.PI * 2, true);
        shape.holes.push(holeRight);

        eyeletPositions.push({ x: xL, z: y - L / 2 }, { x: xR, z: y - L / 2 });
      }
    });
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: heightH,
    bevelEnabled: false,
    curveSegments: 10
  });
  // Extrusão está em Z [0, heightH] e Shape em XY (y ∈ [0, L]).
  // Rotacionando +90° em X: (x, y, z) -> (x, -z, y), ficando plano no XZ com espessura em Y.
  geo.rotateX(Math.PI / 2);
  geo.translate(0, heightH / 2, -L / 2);
  geo.computeVertexNormals();
  return { geometry: geo, eyeletPositions };
}

// Cria a malha do leque hexagonal monobloco 270° do toldo com furos reais de ilhós e passadeiras dos 5 braços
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

  // 1. Malha Principal do Leque Hexagonal em 2D com furos reais de ilhós ao longo das bordas dos 4 gomos
  const fanShape = new THREE.Shape();
  fanShape.moveTo(cPivot.x, cPivot.z);
  cTips.forEach((tip) => fanShape.lineTo(tip.x, tip.z));
  fanShape.closePath();

  const holeRadius = 0.0048;
  const perpInset = 0.012;
  const fanEyeletPositions: Array<{ x: number; z: number }> = [];

  for (let s = 0; s < angles.length - 1; s++) {
    const a0 = angles[s];
    const a1 = angles[s + 1];
    // Vetores unitários ao longo dos 2 braços do setor e perpendiculares apontando para DENTRO do setor
    const u0x = Math.cos(a0), u0z = Math.sin(a0);
    const n0x = -Math.sin(a0), n0z = Math.cos(a0); // +90° (para dentro do setor s)
    const u1x = Math.cos(a1), u1z = Math.sin(a1);
    const n1x = Math.sin(a1), n1z = -Math.cos(a1); // -90° (para dentro do setor s)

    AWNING_HOOK_FRACTIONS.forEach((frac) => {
      const r = frac * R;
      if (r < 0.06) return;
      const hx0 = cPivot.x + u0x * r + n0x * perpInset;
      const hz0 = cPivot.z + u0z * r + n0z * perpInset;
      const hx1 = cPivot.x + u1x * r + n1x * perpInset;
      const hz1 = cPivot.z + u1z * r + n1z * perpInset;

      const h0 = new THREE.Path();
      h0.absarc(hx0, hz0, holeRadius, 0, Math.PI * 2, true);
      fanShape.holes.push(h0);
      fanEyeletPositions.push({ x: hx0, z: hz0 });

      const h1 = new THREE.Path();
      h1.absarc(hx1, hz1, holeRadius, 0, Math.PI * 2, true);
      fanShape.holes.push(h1);
      fanEyeletPositions.push({ x: hx1, z: hz1 });
    });
  }

  const fanGeo = new THREE.ExtrudeGeometry(fanShape, {
    depth: H,
    bevelEnabled: false,
    curveSegments: 8
  });
  fanGeo.rotateX(Math.PI / 2);
  fanGeo.translate(0, hh, 0);
  fanGeo.computeVertexNormals();

  const mainMesh = new THREE.Mesh(fanGeo, fabricMat);
  mainMesh.castShadow = true;
  mainMesh.receiveShadow = true;
  group.add(mainMesh);

  // Anéis de latão dos ilhós emoldurando cada furo real no leque
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.25 });
  const eyeletRingGeo = new THREE.TorusGeometry(0.006, 0.0016, 8, 12);
  eyeletRingGeo.rotateX(Math.PI / 2);
  fanEyeletPositions.forEach(({ x, z }) => {
    const ring = new THREE.Mesh(eyeletRingGeo, brassMat);
    ring.position.set(x, 0, z);
    group.add(ring);
  });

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
import { buildTrapezoidalFenderGroup } from '../MotoTrailerBuilder';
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

    const hasTrailer = Boolean(caller?.cabinCargoVisualizer?.hasActiveTrailer?.()) || filter === 'trailer';

    const {
      sortedWoodRows,
      sortedUpholsteryRows,
      sortedMetalRows,
      sortedPvcRows,
      sortedAwningRows,
      sortedShowerTentRows = [],
      sortedCorkRows,
      sortedAcRows,
      sortedTrailerRows,
      metalItems,
      woodItems,
      upholsteryItems,
      awningItems,
      corkItems,
      acItems,
      trailerItems,
      totalPvc
    } = BarsLineupCollector.collect(
      solarSystem,
      internalBoxesBuilder,
      caller?.airConditionerSystem?.config,
      woodGroupMode,
      hasTrailer
    );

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
    } else if (filter === 'shower_tent') {
      activeRows = sortedShowerTentRows;
    } else if (filter === 'cork') {
      activeRows = sortedCorkRows;
    } else if (filter === 'air_conditioner') {
      activeRows = sortedAcRows;
    } else if (filter === 'trailer') {
      activeRows = sortedTrailerRows;
    } else {
      activeRows = [
        ...sortedWoodRows,
        ...sortedUpholsteryRows,
        ...sortedMetalRows,
        ...sortedPvcRows,
        ...sortedAwningRows,
        ...sortedShowerTentRows,
        ...sortedCorkRows,
        ...sortedAcRows,
        ...sortedTrailerRows
      ];
    }

    const availableRows: Array<{ key: string; title: string; count: number }> = [];
    if (woodGroupMode === 'module') {
      const groupedByType = new Map<string, { title: string; count: number }>();
      activeRows.forEach((r) => {
        if (r.type === 'metal' || r.type === 'cork') {
          const prev = groupedByType.get('rack_full');
          groupedByType.set('rack_full', {
            title: '🔩 Rack Solar (Perfis, Ferragens & Cortiça)',
            count: (prev?.count || 0) + r.items.length
          });
        } else {
          availableRows.push({ key: r.key, title: r.title, count: r.items.length });
        }
      });
      const rackSummary = groupedByType.get('rack_full');
      if (rackSummary) {
        availableRows.push({
          key: '__group_type__rack_full',
          title: rackSummary.title,
          count: rackSummary.count
        });
      }
    } else {
      activeRows.forEach((r) => {
        availableRows.push({ key: r.key, title: r.title, count: r.items.length });
      });
    }
    barsLineupGroup.userData.availableRows = availableRows;

    const moduleFilterKey: string | null = caller?.barsModuleFilter ?? null;
    if (moduleFilterKey) {
      const filtered =
        moduleFilterKey === '__group_type__rack_full'
          ? activeRows.filter((r) => r.type === 'metal' || r.type === 'cork')
          : moduleFilterKey.startsWith('__group_type__')
            ? activeRows.filter((r) => r.type === moduleFilterKey.replace('__group_type__', ''))
            : activeRows.filter((r) => r.key === moduleFilterKey);
      if (filtered.length > 0) {
        activeRows = filtered;
      }
    }

    const gapX = 0.05;
    const rowGapZ = 0.55;
    let currentZ = 0;
    let maxRowSpanX = 0;

    activeRows.forEach((row, rowIdx) => {
      const items = row.items;
      if (items.length === 0) return;

      const rowGapX = row.key === 'awning_eyelets_row' ? 0.045 : gapX;
      const rowSpanX = items.reduce((sum, it) => sum + it.width, 0) + Math.max(0, items.length - 1) * rowGapX;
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
        : row.type === 'trailer'
          ? '#10b981'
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
        curX += item.width + rowGapX;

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
              // Leque Hexagonal 270° do Toldo Monobloco com raio real borda-a-borda
              const fanRadius = item.fanRadius || (item.length + item.width) / 3.25;
              partObj = createAwningHexagonalFanMesh(fanRadius || 1.686, item.thickness, fabricMat);
            } else if (item.isWedge) {
              // Setor cônico / gomo trapezoidal exato sem furos de ilhós (fixação estanque por tiras envolventes costuradas)
              const { geometry: geo } = createAwningWedgeGeometry(
                item.narrowWidth ?? 0.009,
                item.width,
                item.length,
                item.thickness,
                false
              );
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
              const { geometry: geo } = createAwningWedgeGeometry(0.02, item.width, item.length, item.thickness, false);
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
          } else if (item.isAwningEyelet) {
            // Ilhós de latão náutico 3D (Ø15,6mm externo, furo central vazado Ø9,6mm + arruela de cravação)
            const eyeletGroup = new THREE.Group();
            const brassMat = new THREE.MeshStandardMaterial({
              color: 0xd4af37,
              metalness: 0.92,
              roughness: 0.22
            });
            const ringGeo = new THREE.TorusGeometry(0.006, 0.0018, 12, 20);
            ringGeo.rotateX(Math.PI / 2);
            const topFlange = new THREE.Mesh(ringGeo, brassMat);
            topFlange.position.y = 0.0008;
            topFlange.castShadow = true;
            eyeletGroup.add(topFlange);

            const backWasherGeo = new THREE.TorusGeometry(0.0062, 0.0012, 10, 20);
            backWasherGeo.rotateX(Math.PI / 2);
            const backWasher = new THREE.Mesh(backWasherGeo, brassMat);
            backWasher.position.y = -0.0012;
            eyeletGroup.add(backWasher);

            partObj = eyeletGroup;
          } else {
            const isBatwingArm = item.awningArmIndex !== undefined;
            const isFixedSquareBar = isBatwingArm && item.awningArmIndex === 0;
            const isRound = !isFixedSquareBar && Boolean(item.profileSpec?.includes('Ø'));
            const aluMat = new THREE.MeshStandardMaterial({
              color: 0x475569,
              metalness: 0.85,
              roughness: 0.25
            });
            let geo: THREE.BufferGeometry;
            if (isFixedSquareBar) {
              // 1ª haste fixa 30×30mm com FURO PASSANTE REAL do parafuso do pivô (Ø11mm a 15mm da ponta)
              const hw = item.width / 2;
              const hl = item.length / 2;
              const barShape = new THREE.Shape();
              barShape.moveTo(-hw, -hl);
              barShape.lineTo(hw, -hl);
              barShape.lineTo(hw, hl);
              barShape.lineTo(-hw, hl);
              barShape.closePath();

              const pivotHole = new THREE.Path();
              pivotHole.absarc(0, -hl + 0.015, 0.0055, 0, Math.PI * 2, true);
              barShape.holes.push(pivotHole);

              geo = new THREE.ExtrudeGeometry(barShape, {
                depth: item.thickness,
                bevelEnabled: false,
                curveSegments: 14
              });
              geo.rotateX(Math.PI / 2);
              geo.translate(0, item.thickness / 2, 0);
              geo.computeVertexNormals();
            } else if (isRound) {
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

            // Furos de usinagem nas 5 hastes do toldo 270° (furo vertical do pivô Ø11mm + furos laterais Ø4.5mm dos ganchos)
            if (isBatwingArm) {
              const holeMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.95, metalness: 0.1 });
              const rimMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 });
              const armIdx = item.awningArmIndex!;
              const halfLen = item.length / 2;
              const pivotZLocal = -halfLen + (armIdx === 0 ? 0.015 : 0.018);

              // Furo vertical passante do parafuso do pivô (Ø11mm) nos tubos redondos (#2 a #5)
              if (isRound) {
                const boreGeo = new THREE.CylinderGeometry(0.0055, 0.0055, item.thickness + 0.001, 14);
                const bore = new THREE.Mesh(boreGeo, holeMat);
                bore.position.set(0, 0, pivotZLocal);
                mesh.add(bore);

                const pivotRimGeo = new THREE.TorusGeometry(0.0058, 0.0009, 8, 16);
                pivotRimGeo.rotateX(Math.PI / 2);
                [-item.thickness / 2 - 0.0003, item.thickness / 2 + 0.0003].forEach((ry) => {
                  const rim = new THREE.Mesh(pivotRimGeo, rimMat);
                  rim.position.set(0, ry, pivotZLocal);
                  mesh.add(rim);
                });
              }

              // Fixação da lona feita por 2 tiras envolventes costuradas (sem furos de ganchos nas hastes)
            }

            partObj = mesh;
          }
        } else if (item.type === 'trailer') {
          const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.36 });
          const galvMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.28 });
          const kind = item.trailerPartKind || 'steel_bar';

          if (kind === 'wheel') {
            const grp = new THREE.Group();
            const r = 0.25;
            const tireW = 0.145;
            const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f1115, roughness: 0.92, metalness: 0.04 });
            const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.88, roughness: 0.24 });

            const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, tireW, 24), tireMat);
            tire.rotation.z = Math.PI / 2;
            grp.add(tire);
            const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.58, r * 0.58, tireW + 0.006, 16), rimMat);
            rim.rotation.z = Math.PI / 2;
            grp.add(rim);
            const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, tireW + 0.02, 12), steelMat);
            hub.rotation.z = Math.PI / 2;
            grp.add(hub);
            grp.traverse((c: any) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
            partObj = grp;
          } else if (kind === 'fender') {
            const fenderMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.72 });
            const mudflapMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.92, metalness: 0.05 });
            const fenderGrp = buildTrapezoidalFenderGroup(1, fenderMat, mudflapMat);
            const fBox = new THREE.Box3().setFromObject(fenderGrp);
            const fCenter = fBox.getCenter(new THREE.Vector3());
            fenderGrp.children.forEach((c: any) => {
              c.position.sub(fCenter);
              if (c.isMesh) {
                c.castShadow = true;
                c.receiveShadow = true;
                c.add(new THREE.LineSegments(
                  new THREE.EdgesGeometry(c.geometry, 25),
                  new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8 })
                ));
              }
            });
            partObj = fenderGrp;
          } else if (kind === 'leaf_spring') {
            const grp = new THREE.Group();
            const springMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.35 });
            const leafLens = [0.68, 0.56, 0.42];
            leafLens.forEach((len, idx) => {
              const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.008, len), springMat);
              leaf.position.set(0, -idx * 0.009, 0);
              leaf.castShadow = true;
              leaf.receiveShadow = true;
              grp.add(leaf);
            });
            const uBolt = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.038, 0.04), galvMat);
            uBolt.position.set(0, -0.01, 0);
            grp.add(uBolt);
            partObj = grp;
          } else if (kind === 'hitch') {
            const grp = new THREE.Group();
            const coupler = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.056, 0.14), galvMat);
            grp.add(coupler);
            const ball = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 12), galvMat);
            ball.position.set(0, -0.015, 0.045);
            grp.add(ball);
            grp.traverse((c: any) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
            partObj = grp;
          } else if (kind === 'ring') {
            const geo = new THREE.TorusGeometry(0.018, 0.004, 8, 16);
            geo.rotateX(Math.PI / 2);
            const mesh = new THREE.Mesh(geo, galvMat);
            mesh.castShadow = true;
            partObj = mesh;
          } else if (kind === 'light') {
            const grp = new THREE.Group();
            const housing = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.034, 0.11), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 }));
            grp.add(housing);
            const red = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.01, 0.06), new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.45 }));
            red.position.set(0, 0.016, -0.015);
            grp.add(red);
            const amber = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.01, 0.032), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.4 }));
            amber.position.set(0, 0.016, 0.032);
            grp.add(amber);
            partObj = grp;
          } else if (kind === 'round_steel') {
            const geo = new THREE.CylinderGeometry(item.width / 2, item.width / 2, item.length, 16);
            geo.rotateX(Math.PI / 2);
            const mesh = new THREE.Mesh(geo, steelMat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.add(new THREE.LineSegments(
              new THREE.EdgesGeometry(geo, 25),
              new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.85 })
            ));
            partObj = mesh;
          } else {
            const isPlate = kind === 'galv_plate';
            const geo = new THREE.BoxGeometry(item.width, item.thickness, item.length);
            const mesh = new THREE.Mesh(geo, isPlate ? galvMat : steelMat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.add(new THREE.LineSegments(
              new THREE.EdgesGeometry(geo),
              new THREE.LineBasicMaterial({ color: isPlate ? 0x38bdf8 : 0x10b981, transparent: true, opacity: 0.85 })
            ));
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

          // Furos de fixação nas paredes/chapas dos módulos (Ø4 mm p/ parafusos de parede e piso/cantoneiras)
          const isWoodWallOrPanel =
            item.type === 'wood' &&
            item.width >= 0.08 &&
            item.length >= 0.12 &&
            !item.name.toLowerCase().includes('ripa') &&
            !item.name.toLowerCase().includes('pé');
          if (isWoodWallOrPanel) {
            const screwHoleMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9, metalness: 0.1 });
            const screwHoleGeo = new THREE.CylinderGeometry(0.0022, 0.0022, item.thickness + 0.0008, 10);
            const insetW = Math.min(0.018, item.width * 0.12);
            const insetL1 = Math.min(0.045, item.length * 0.14);
            const insetL2 = Math.min(0.080, item.length * 0.22);
            const hw = item.width / 2 - insetW;
            const hl = item.length / 2;
            const holeCoords: Array<[number, number]> = [
              [-hw, -hl + insetL1],
              [hw, -hl + insetL1],
              [-hw, hl - insetL1],
              [hw, hl - insetL1],
              [-hw, -hl + insetL2],
              [hw, -hl + insetL2],
              [-hw, hl - insetL2],
              [hw, hl - insetL2]
            ];
            holeCoords.forEach(([hx, hz]) => {
              const hMesh = new THREE.Mesh(screwHoleGeo, screwHoleMat);
              hMesh.position.set(hx, 0, hz);
              mesh.add(hMesh);
            });
          }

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
                : item.name.includes('Capa')
                ? 'Tecido da capa/bolsa protetora do toldo em Lona PVC 1000D impermeável com aba cobre-zíper e fechamento com zíper pesado nº 10'
                : item.name.includes('Tira')
                ? 'Tira envolvente em tecido acrílico náutico (superior + inferior) costurada nas abas laterais de 20mm ao redor do tubo para vedação estanque sem ilhoses'
                : item.name.includes('Passadeira')
                ? 'Fita passadeira tubular de poliéster reforçada para encaixe e deslizamento do braço radial do toldo'
                : item.name.includes('Reforço')
                  ? 'Reforço de proteção em PVC Náutico 650g/m² no vértice do pivô central contra atrito e rasgo na articulação do mancal'
                  : 'Painel da lona impermeável do toldo em tecido Tecido Acrílico Náutico resinado PU 3000mm')
            : item.isAwningEyelet
            ? 'Ilhós de latão náutico Ø15,6mm (furo Ø9,6mm) cravado na borda da lona para engate nos ganchos a 90°'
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
            : item.type === 'trailer'
              ? `Estrutura do Reboque Simples 1 Moto • ${item.profileSpec}`
            : item.type === 'air_conditioner'
              ? (item.isAcmSheet
                  ? 'Chapa ACM 6 mm para fechamento da janela traseira direita / laterais da caixa do ar condicionado'
                  : 'Perfil tubular de Metalon Alumínio 10×10 × 1,2 mm da caixa de suporte e alojamento de fios do Ar Condicionado')
            : item.type === 'cork'
              ? `Filete de cortiça emborrachada ${item.thicknessMm} mm (${Math.round(item.width * 1000)} mm largura) para isolamento galvânico alumínio-metalon, amortecimento veicular e vedação anti-atrito`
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
          : item.isAwningEyelet
            ? `Ø15.6mm`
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
    barsLineupGroup.userData.trailerCount = trailerItems.length;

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
    type: 'metal' | 'wood' | 'upholstery' | 'pvc' | 'awning' | 'cork' | 'air_conditioner' | 'trailer',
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
    const isTrailer = type === 'trailer';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = isWood
      ? 'rgba(245, 158, 11, 0.85)'
      : isUpholstery
        ? 'rgba(56, 189, 248, 0.95)'
        : isPvc
          ? 'rgba(14, 165, 233, 0.85)'
          : isAwning
            ? 'rgba(245, 158, 11, 0.95)'
            : isTrailer
              ? 'rgba(16, 185, 129, 0.9)'
              : 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(4, 4, canvas.width - 8, canvas.height - 8, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isWood ? '#f59e0b' : isUpholstery ? '#38bdf8' : isPvc ? '#38bdf8' : isAwning ? '#fbbf24' : isTrailer ? '#34d399' : '#38bdf8';
    ctx.font = 'bold 13.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${isWood ? '🪵' : isUpholstery ? '🛏️' : isPvc ? '💧' : isAwning ? (isFabric ? '🎪' : '⛺') : type === 'air_conditioner' ? '❄️' : isTrailer ? '🏍️' : '🔩'} #${rank}`, 12, 26);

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
