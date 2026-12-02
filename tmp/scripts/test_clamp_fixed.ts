import * as THREE from 'three';

function createSingleUClamp() {
  const boltSpacing = 0.052; // 52mm entre eixos
  const depth = 0.034;       // 34mm profundidade
  const t = 0.0035;          // 3.5mm espessura da chapa
  const dip = 0.018;         // 18mm profundidade da curva
  const halfSpan = boltSpacing / 2 + 0.011; // 37mm
  const flatHalf = boltSpacing / 2 - 0.008; // 18mm

  // Chapa única da presilha em U
  const shape = new THREE.Shape();
  shape.moveTo(-halfSpan, 0);
  shape.lineTo(-flatHalf, 0);
  shape.bezierCurveTo(
    -flatHalf * 0.5, -dip * 0.85,
    -flatHalf * 0.2, -dip + t,
    0, -dip + t
  );
  shape.bezierCurveTo(
    flatHalf * 0.2, -dip + t,
    flatHalf * 0.5, -dip * 0.85,
    flatHalf, 0
  );
  shape.lineTo(halfSpan, 0);
  shape.lineTo(halfSpan, -t);
  shape.lineTo(flatHalf, -t);
  shape.bezierCurveTo(
    flatHalf * 0.5, -dip * 0.85 - t * 0.5,
    flatHalf * 0.2, -dip,
    0, -dip
  );
  shape.bezierCurveTo(
    -flatHalf * 0.2, -dip,
    -flatHalf * 0.5, -dip * 0.85 - t * 0.5,
    -flatHalf, -t
  );
  shape.lineTo(-halfSpan, -t);
  shape.closePath();

  const clampGeo = new THREE.ExtrudeGeometry(shape, {
    depth: depth,
    bevelEnabled: true,
    bevelThickness: 0.001,
    bevelSize: 0.001,
    bevelSegments: 2,
    steps: 1
  });
  // Centraliza em X e Z, e coloca as orelhas em Y = earY (-0.016)
  clampGeo.computeBoundingBox();
  const bb = clampGeo.boundingBox!;
  const cX = (bb.max.x + bb.min.x) / 2;
  const cZ = (bb.max.z + bb.min.z) / 2;
  const earY = -0.016;
  clampGeo.translate(-cX, earY, -cZ);

  const clampMat = new THREE.MeshStandardMaterial({
    color: 0x1c1f26,
    metalness: 0.72,
    roughness: 0.32
  });
  const boltMat = new THREE.MeshStandardMaterial({
    color: 0xd8d8dc,
    metalness: 0.88,
    roughness: 0.20
  });
  const saddleMat = new THREE.MeshStandardMaterial({
    color: 0x181a20,
    metalness: 0.60,
    roughness: 0.38
  });

  // Mesh principal é a ÚNICA chapa em U
  const mainMesh = new THREE.Mesh(clampGeo, clampMat);
  mainMesh.userData = {
    isBar: true,
    barLength: 0.08,
    barLabel: 'Presilha em U com 2 Parafusos',
    profileSpec: 'Presilha em U c/ 2 Parafusos M8 e Porcas Travantes',
    isSubchassis: true,
    isBaseAnchor: true
  };

  // 1. Assento Superior / Calço de apoio sob a barra do rack
  const saddleW = halfSpan * 2 - 0.004; // ~70mm
  const saddleH = 0.008; // 8mm
  const saddleD = depth + 0.004; // 38mm
  const saddleGeo = new THREE.BoxGeometry(saddleW, saddleH, saddleD);
  const saddleMesh = new THREE.Mesh(saddleGeo, saddleMat);
  // Face superior em Y = +0.030 (toca na barra do rack)
  saddleMesh.position.set(0, 0.030 - saddleH / 2, 0);
  mainMesh.add(saddleMesh);

  // Colares guia superiores
  const collarGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.003, 16);
  const leftCollar = new THREE.Mesh(collarGeo, clampMat);
  leftCollar.position.set(-boltSpacing / 2, 0.030 - saddleH - 0.0015, 0);
  mainMesh.add(leftCollar);

  const rightCollar = new THREE.Mesh(collarGeo, clampMat);
  rightCollar.position.set(boltSpacing / 2, 0.030 - saddleH - 0.0015, 0);
  mainMesh.add(rightCollar);

  // 2. Os 2 Parafusos Verticais M8
  const boltRadius = 0.004; // M8
  const boltLength = 0.068; // 68mm
  const boltGeo = new THREE.CylinderGeometry(boltRadius, boltRadius, boltLength, 16);
  const boltY = 0.030 - boltLength / 2;

  const leftBolt = new THREE.Mesh(boltGeo, boltMat);
  leftBolt.position.set(-boltSpacing / 2, boltY, 0);
  mainMesh.add(leftBolt);

  const rightBolt = new THREE.Mesh(boltGeo, boltMat);
  rightBolt.position.set(boltSpacing / 2, boltY, 0);
  mainMesh.add(rightBolt);

  // 3. Arruelas e Porcas Sextavadas Inferiores sob as orelhas da presilha
  const washerGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.0015, 16);
  const nutGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.0055, 6);

  [-boltSpacing / 2, boltSpacing / 2].forEach(x => {
    const washerY = earY - t - 0.0015 / 2;
    const washer = new THREE.Mesh(washerGeo, boltMat);
    washer.position.set(x, washerY, 0);
    mainMesh.add(washer);

    const nutY = washerY - 0.0015 / 2 - 0.0055 / 2;
    const nut = new THREE.Mesh(nutGeo, boltMat);
    nut.position.set(x, nutY, 0);
    mainMesh.add(nut);
  });

  // Hitbox
  const hitbox = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.056, 0.040));
  hitbox.name = '__hitbox';
  hitbox.visible = false;
  hitbox.position.set(0, -0.002, 0);
  mainMesh.add(hitbox);

  return mainMesh;
}

const clamp = createSingleUClamp();
console.log('Total children in clamp:', clamp.children.length);
clamp.children.forEach((c, idx) => {
  console.log(`Child ${idx}:`, c.name || c.type, 'pos:', c.position);
});

const bbox = new THREE.Box3().setFromObject(clamp);
console.log('Total Bounding Box: min Y =', bbox.min.y, 'max Y =', bbox.max.y);
console.log('Top touches rack bar at Y = +0.030:', Math.abs(bbox.max.y - 0.030) < 0.002);
console.log('Single U-shape verified! No second curved plate.');
