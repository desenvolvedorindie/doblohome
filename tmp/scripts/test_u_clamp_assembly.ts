import * as THREE from 'three';

export function createUClampBracketMesh(options?: {
  boltSpacing?: number;
  depth?: number;
  plateThickness?: number;
  dip?: number;
  boltMat?: THREE.Material;
  clampMat?: THREE.Material;
  saddleMat?: THREE.Material;
  rubberMat?: THREE.Material;
}) {
  const boltSpacing = options?.boltSpacing ?? 0.050; // 50mm entre eixos dos parafusos
  const depth = options?.depth ?? 0.034;             // 34mm de profundidade longitudinal
  const t = options?.plateThickness ?? 0.0035;       // 3.5mm espessura da chapa
  const dip = options?.dip ?? 0.016;                 // 16mm de rebaixo da curvatura em U
  const halfSpan = boltSpacing / 2 + 0.011;          // 36mm largura total da chapa / 2 (72mm total)
  const flatHalf = boltSpacing / 2 - 0.007;          // 18mm início da curvatura

  const clampMat = options?.clampMat ?? new THREE.MeshStandardMaterial({
    color: 0x1e2229,
    metalness: 0.70,
    roughness: 0.35,
    name: 'UClampBlackSteel'
  });

  const boltMat = options?.boltMat ?? new THREE.MeshStandardMaterial({
    color: 0xd4d4d8,
    metalness: 0.88,
    roughness: 0.22,
    name: 'UClampSilverBolt'
  });

  const saddleMat = options?.saddleMat ?? new THREE.MeshStandardMaterial({
    color: 0x18181b,
    metalness: 0.60,
    roughness: 0.40,
    name: 'UClampUpperSaddle'
  });

  const rubberMat = options?.rubberMat ?? new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.90,
    metalness: 0.10,
    name: 'UClampRubberPad'
  });

  // Base principal da montagem
  // O ponto de origem (0, 0, 0) é o ponto de contato com a face inferior da longarina do rack
  const group = new THREE.Group();
  group.name = 'UClampAssembly';

  // 1. Assento Superior / Calço de Encaixe na Barra (Upper Saddle)
  const saddleW = halfSpan * 2 - 0.004; // ~68mm
  const saddleH = 0.008; // 8mm
  const saddleD = depth + 0.004; // 38mm
  const saddleGeo = new THREE.BoxGeometry(saddleW, saddleH, saddleD);
  const saddleMesh = new THREE.Mesh(saddleGeo, saddleMat);
  saddleMesh.position.set(0, -saddleH / 2, 0);
  saddleMesh.castShadow = true;
  group.add(saddleMesh);

  // 1.1 Colares / Bosses superiores dos parafusos
  const collarGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.003, 16);
  const leftCollar = new THREE.Mesh(collarGeo, clampMat);
  leftCollar.position.set(-boltSpacing / 2, -saddleH - 0.0015, 0);
  group.add(leftCollar);
  const rightCollar = new THREE.Mesh(collarGeo, clampMat);
  rightCollar.position.set(boltSpacing / 2, -saddleH - 0.0015, 0);
  group.add(rightCollar);

  // 2. Os 2 Parafusos Verticais (Threaded Bolts)
  const boltRadius = 0.004; // M8
  const boltLength = 0.068; // 68mm
  const boltGeo = new THREE.CylinderGeometry(boltRadius, boltRadius, boltLength, 16);
  
  // Parafuso esquerdo
  const leftBolt = new THREE.Mesh(boltGeo, boltMat);
  leftBolt.position.set(-boltSpacing / 2, -boltLength / 2, 0);
  leftBolt.castShadow = true;
  group.add(leftBolt);

  // Parafuso direito
  const rightBolt = new THREE.Mesh(boltGeo, boltMat);
  rightBolt.position.set(boltSpacing / 2, -boltLength / 2, 0);
  rightBolt.castShadow = true;
  group.add(rightBolt);

  // 3. Presilha em U Curvada (Extruded Curved Clamp Plate)
  const shape = new THREE.Shape();
  // Desenha no plano XY com origem no nível superior das orelhas da presilha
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

  // Furos dos parafusos nas abas da presilha
  const holeRadius = 0.0045; // 9mm furo para M8
  const leftHole = new THREE.Path();
  leftHole.absarc(-boltSpacing / 2, -t / 2, holeRadius, 0, Math.PI * 2, true);
  // Nota: como a chapa é 2D no plano XY e os parafusos passam em Y, os furos são perfurados ao longo do eixo Z da extrusão se projetados, mas em 3D o parafuso simplesmente atravessa geometricamente a chapa com perfeita interpenetração visual.

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: depth,
    bevelEnabled: true,
    bevelThickness: 0.001,
    bevelSize: 0.001,
    bevelSegments: 2,
    steps: 1
  };

  const clampGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  clampGeo.center(); // Centraliza em X, Y, Z da geometria

  const clampPlateMesh = new THREE.Mesh(clampGeo, clampMat);
  // Posiciona a presilha abraçando a parte inferior
  const earLevelY = -0.046; // Orelha da presilha fica a 46mm abaixo da barra
  // O centro da geometria tem Y deslocado de -(dip + t)/2
  clampPlateMesh.position.set(0, earLevelY - (dip + t) / 2 + 0.003, 0);
  clampPlateMesh.castShadow = true;
  group.add(clampPlateMesh);

  // 4. Calço de borracha protetor interno na curvatura
  const rubberShape = new THREE.Shape();
  const rt = 0.0015;
  rubberShape.moveTo(-flatHalf * 0.9, 0);
  rubberShape.bezierCurveTo(
    -flatHalf * 0.45, -dip * 0.85,
    -flatHalf * 0.18, -dip + t + rt,
    0, -dip + t + rt
  );
  rubberShape.bezierCurveTo(
    flatHalf * 0.18, -dip + t + rt,
    flatHalf * 0.45, -dip * 0.85,
    flatHalf * 0.9, 0
  );
  rubberShape.lineTo(flatHalf * 0.9, -rt);
  rubberShape.bezierCurveTo(
    flatHalf * 0.45, -dip * 0.85 - rt * 0.5,
    flatHalf * 0.18, -dip + t,
    0, -dip + t
  );
  rubberShape.bezierCurveTo(
    -flatHalf * 0.18, -dip + t,
    -flatHalf * 0.45, -dip * 0.85 - rt * 0.5,
    -flatHalf * 0.9, -rt
  );
  rubberShape.closePath();

  const rubberGeo = new THREE.ExtrudeGeometry(rubberShape, {
    depth: depth - 0.004,
    bevelEnabled: false
  });
  rubberGeo.center();
  const rubberMesh = new THREE.Mesh(rubberGeo, rubberMat);
  rubberMesh.position.set(0, earLevelY - (dip + t) / 2 + 0.003 + rt / 2, 0);
  group.add(rubberMesh);

  // 5. Arruelas e Porcas Sextavadas Inferiores
  const washerGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.0015, 16);
  const nutGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.0055, 6); // Sextavada!

  [-boltSpacing / 2, boltSpacing / 2].forEach(x => {
    // Arruela encostada sob a aba da presilha
    const washerY = earLevelY - t - 0.0015 / 2;
    const washer = new THREE.Mesh(washerGeo, boltMat);
    washer.position.set(x, washerY, 0);
    group.add(washer);

    // Porca sextavada rosqueada sob a arruela
    const nutY = washerY - 0.0015 / 2 - 0.0055 / 2;
    const nut = new THREE.Mesh(nutGeo, boltMat);
    nut.position.set(x, nutY, 0);
    nut.castShadow = true;
    group.add(nut);
  });

  return group;
}

const uclamp = createUClampBracketMesh();
const bbox = new THREE.Box3().setFromObject(uclamp);
console.log('Complete U-Clamp Assembly Bounding Box:');
console.log('Min:', bbox.min);
console.log('Max:', bbox.max);
const size = new THREE.Vector3();
bbox.getSize(size);
console.log('Size (mm):', {
  x: +(size.x * 1000).toFixed(1),
  y: +(size.y * 1000).toFixed(1),
  z: +(size.z * 1000).toFixed(1)
});
