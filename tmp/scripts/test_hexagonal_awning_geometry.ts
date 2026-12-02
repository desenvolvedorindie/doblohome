import * as THREE from 'three';

export function createAwningHexagonalFanMesh(radius: number, thickness: number, fabricMat: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  const R = radius;
  const H = thickness;
  const hh = H / 2;

  const angles = [
    0,
    (Math.PI * 3) / 8,   // 67.5°
    (Math.PI * 3) / 4,   // 135°
    (Math.PI * 9) / 8,   // 202.5°
    (Math.PI * 3) / 2    // 270°
  ];

  const tips = angles.map(a => ({
    x: R * Math.cos(a),
    z: R * Math.sin(a)
  }));
  const pivot = { x: 0, z: 0 };

  const allX = [pivot.x, ...tips.map(t => t.x)];
  const allZ = [pivot.z, ...tips.map(t => t.z)];
  const minX = Math.min(...allX);
  const maxX = Math.max(...allX);
  const minZ = Math.min(...allZ);
  const maxZ = Math.max(...allZ);
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;

  const cPivot = { x: pivot.x - cx, z: pivot.z - cz };
  const cTips = tips.map(t => ({ x: t.x - cx, z: t.z - cz }));

  // 1. Malha Principal do Leque Hexagonal
  const positions: number[] = [];

  for (let i = 0; i < cTips.length - 1; i++) {
    const p1 = cTips[i];
    const p2 = cTips[i + 1];

    positions.push(cPivot.x, hh, cPivot.z,  p1.x, hh, p1.z,  p2.x, hh, p2.z);
    positions.push(cPivot.x, -hh, cPivot.z,  p2.x, -hh, p2.z,  p1.x, -hh, p1.z);

    positions.push(p1.x,  hh, p1.z,   p1.x, -hh, p1.z,   p2.x,  hh, p2.z);
    positions.push(p1.x, -hh, p1.z,   p2.x, -hh, p2.z,   p2.x,  hh, p2.z);
  }

  const tip0 = cTips[0];
  positions.push(cPivot.x,  hh, cPivot.z,   tip0.x,  hh, tip0.z,   cPivot.x, -hh, cPivot.z);
  positions.push(tip0.x,   hh, tip0.z,    tip0.x, -hh, tip0.z,   cPivot.x, -hh, cPivot.z);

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

  // 2. Bordas Externas em Azul Ciano
  const edgeGeo = new THREE.EdgesGeometry(fanGeo);
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 });
  mainMesh.add(new THREE.LineSegments(edgeGeo, edgeMat));

  // 3. Linhas das Uniões / Passadeiras dos 5 Braços Radiais (Unindo as Peças Encaixadas)
  const seamMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, linewidth: 2, transparent: true, opacity: 0.9 });
  cTips.forEach((tip) => {
    const seamPoints = [
      new THREE.Vector3(cPivot.x, hh + 0.001, cPivot.z),
      new THREE.Vector3(tip.x, hh + 0.001, tip.z)
    ];
    const seamGeo = new THREE.BufferGeometry().setFromPoints(seamPoints);
    group.add(new THREE.Line(seamGeo, seamMat));
  });

  // 4. Reforço de Vértice no Pivô (Cunha Vermelha / Âmbar Náutica)
  const patchRadius = 0.15;
  const patchTips = angles.map(a => ({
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

  // 5. Ilhoses Metálicos nos 5 Vértices das Pontas
  const eyeletGeo = new THREE.TorusGeometry(0.016, 0.005, 8, 16);
  eyeletGeo.rotateX(Math.PI / 2);
  const eyeletMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 });
  cTips.forEach(tip => {
    const eyeletMesh = new THREE.Mesh(eyeletGeo, eyeletMat);
    eyeletMesh.position.set(tip.x, hh + 0.002, tip.z);
    group.add(eyeletMesh);
  });

  return group;
}

const meshGroup = createAwningHexagonalFanMesh(1.7, 0.003, new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
console.log('Hexagonal Fan Mesh Group created successfully!');
console.log('Children count:', meshGroup.children.length);
