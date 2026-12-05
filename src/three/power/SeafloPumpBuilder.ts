import * as THREE from 'three';

/**
 * Constrói a malha 3D fiel da Bomba de Pressurização Seaflo 3.0 GPM (SFDP1-030-055-42)
 * Dimensões reais: 202.5 mm (comprimento) × 125 mm (largura c/ conexões) × 111 mm (altura)
 */
export class SeafloPumpBuilder {
  static createSeafloPumpMesh(): THREE.Group {
    const group = new THREE.Group();
    group.name = 'SeafloPump_SFDP1_030_055_42';

    const whiteBodyMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.35,
      metalness: 0.15
    });
    const orangeHeadMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.42,
      metalness: 0.08
    });
    const blackRubberMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.78,
      metalness: 0.08
    });
    const darkPlasticMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.55,
      metalness: 0.12
    });
    const silverScrewMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.22,
      metalness: 0.88
    });
    const redWireMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.55,
      metalness: 0.05
    });

    // 1. Corpo cilíndrico branco do motor (eixo X, lado +X)
    const motorRadius = 0.039;
    const motorLen = 0.098;
    const motorGeo = new THREE.CylinderGeometry(motorRadius, motorRadius, motorLen, 24);
    motorGeo.rotateZ(Math.PI / 2);
    const motorMesh = new THREE.Mesh(motorGeo, whiteBodyMat);
    motorMesh.position.set(0.036, 0.052, 0);
    motorMesh.castShadow = true;
    motorMesh.receiveShadow = true;
    group.add(motorMesh);

    // Tampa traseira arredondada do motor (+X)
    const capGeo = new THREE.SphereGeometry(motorRadius * 0.96, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    capGeo.rotateZ(-Math.PI / 2);
    const capMesh = new THREE.Mesh(capGeo, darkPlasticMat);
    capMesh.position.set(0.036 + motorLen / 2 - 0.002, 0.052, 0);
    group.add(capMesh);

    // Faixa laranja da etiqueta SEAFLO no cilindro do motor
    const labelGeo = new THREE.CylinderGeometry(motorRadius + 0.0008, motorRadius + 0.0008, 0.058, 24, 1, true, -0.8, 3.2);
    labelGeo.rotateZ(Math.PI / 2);
    const labelMesh = new THREE.Mesh(labelGeo, orangeHeadMat);
    labelMesh.position.set(0.036, 0.052, 0);
    group.add(labelMesh);

    // 2. Colar adaptador preto entre motor e cabeçote
    const collarGeo = new THREE.BoxGeometry(0.022, 0.088, 0.088);
    const collarMesh = new THREE.Mesh(collarGeo, darkPlasticMat);
    collarMesh.position.set(-0.024, 0.052, 0);
    collarMesh.castShadow = true;
    group.add(collarMesh);

    // 3. Base de borracha antivibração com 4 pés de fixação
    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.012, 0.098), blackRubberMat);
    basePlate.position.set(0.032, 0.006, 0);
    basePlate.castShadow = true;
    basePlate.receiveShadow = true;
    group.add(basePlate);

    const footGeo = new THREE.CylinderGeometry(0.010, 0.012, 0.014, 14);
    [
      [-0.008, 0.044],
      [-0.008, -0.044],
      [0.068, 0.044],
      [0.068, -0.044]
    ].forEach(([fx, fz]) => {
      const foot = new THREE.Mesh(footGeo, blackRubberMat);
      foot.position.set(fx, 0.007, fz);
      group.add(foot);
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.004, 10), silverScrewMat);
      bolt.position.set(fx, 0.015, fz);
      group.add(bolt);
    });

    // 4. Cabeçote laranja de diafragma (4 câmaras) — lado -X
    const headBody = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.092, 0.092), orangeHeadMat);
    headBody.position.set(-0.054, 0.054, 0);
    headBody.castShadow = true;
    headBody.receiveShadow = true;
    group.add(headBody);

    // 4 lóbulos das câmaras de diafragma na frente (-X)
    const lobeGeo = new THREE.SphereGeometry(0.021, 14, 12);
    [
      [0.072, 0.022],
      [0.072, -0.022],
      [0.036, 0.022],
      [0.036, -0.022]
    ].forEach(([ly, lz]) => {
      const lobe = new THREE.Mesh(lobeGeo, orangeHeadMat);
      lobe.scale.set(0.55, 1, 1);
      lobe.position.set(-0.072, ly, lz);
      group.add(lobe);
    });

    // 6 parafusos inox perimetrais no cabeçote laranja
    const headScrewGeo = new THREE.CylinderGeometry(0.0032, 0.0032, 0.004, 10);
    headScrewGeo.rotateZ(Math.PI / 2);
    [
      [0.092, 0.038],
      [0.092, 0],
      [0.092, -0.038],
      [0.016, 0.038],
      [0.016, 0],
      [0.016, -0.038]
    ].forEach(([sy, sz]) => {
      const sc = new THREE.Mesh(headScrewGeo, silverScrewMat);
      sc.position.set(-0.074, sy, sz);
      group.add(sc);
    });

    // 5. Conexões roscadas 1/2" NPT (Entrada e Saída horizontais no eixo Z: largura total 125mm)
    const portGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.034, 16);
    portGeo.rotateX(Math.PI / 2);
    [-1, 1].forEach((dirZ) => {
      const port = new THREE.Mesh(portGeo, orangeHeadMat);
      port.position.set(-0.054, 0.068, dirZ * 0.048);
      port.castShadow = true;
      group.add(port);
    });

    // 6. Pressostato preto frontal (55 PSI) + 2 fios vermelhos
    const switchBox = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.030, 0.036), darkPlasticMat);
    switchBox.position.set(-0.084, 0.062, 0);
    switchBox.castShadow = true;
    group.add(switchBox);

    [-0.006, 0.006].forEach((dz) => {
      const wireCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.084, 0.046, dz),
        new THREE.Vector3(-0.078, 0.014, dz * 1.4),
        new THREE.Vector3(-0.015, 0.012, dz * 1.6),
        new THREE.Vector3(0.065, 0.018, dz * 1.2)
      ]);
      const wireMesh = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 14, 0.0022, 6, false), redWireMat);
      group.add(wireMesh);
    });

    group.userData = {
      isElectrical: true,
      electricalType: 'seaflo_pump',
      electricalRoot: group,
      name: 'Bomba Seaflo 3.0 GPM (SFDP1-030-055-42)',
      category: 'Hidráulica & Pressurização 12V',
      voltage: '12V DC',
      capacity: '11.3 L/min (3.0 GPM) · 55 PSI / 3.8 Bar',
      current: '3.5A nominal (Máx 7.5A)',
      power: '45W nominal (90W pico)',
      material: 'Diafragma Santoprene 4 Câmaras + Motor 12V Térmico',
      purpose: 'Pressurização automática da rede hidráulica (pia/chuveiro) ao abrir torneiras',
      features: [
        'Vazão 11.3 LPM (3.0 GPM) · 55 PSI',
        'Consumo 3.5A nominal (7.5A máx)',
        'Dimensões 202.5 × 125 × 111 mm',
        'Conexões 1/2" NPT + filtro de entrada'
      ]
    };

    return group;
  }
}
