import * as THREE from 'three';
import { MaterialLibrary } from '../Materials';
import { TextureGenerator } from '../Textures';

export class BatteryBuilder {
  /** Dimensões externas físicas reais da Kingbo MB-12560 (L × A × P em mm) */
  static readonly BASE_DIMENSIONS_MM = {
    width: 272,   // X: face estreita / largura total com aba da tampa
    height: 335,  // Y: altura total incluindo base, tampa e capas dos bornes
    depth: 398,   // Z: comprimento total com aba da tampa
  } as const;

  private static createTerminalAssembly(
    isPositive: boolean,
    mats: Record<string, any>
  ): THREE.Group {
    const group = new THREE.Group();
    group.name = isPositive ? 'PositiveTerminal' : 'NegativeTerminal';

    const coverMat = isPositive ? mats.kingboTerminalPos : mats.kingboTerminalNeg;
    const brassMat = mats.kingboBrass;
    const boltMat = mats.kingboStainlessBolt;

    // 1. Base flangeada parafusada na tampa (altura 6 mm, local y: 0..0.006)
    const basePlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.006, 0.054),
      coverMat
    );
    basePlate.position.set(0, 0.003, 0);
    basePlate.castShadow = true;
    basePlate.receiveShadow = true;
    group.add(basePlate);

    // 2 pequenos parafusos inox nas abas (±Z)
    const flangeScrewGeo = new THREE.CylinderGeometry(0.0026, 0.0026, 0.003, 10);
    [-0.023, 0.023].forEach((sz) => {
      const s = new THREE.Mesh(flangeScrewGeo, boltMat);
      s.position.set(0, 0.007, sz);
      group.add(s);
    });

    // 2. Paredes laterais (±Z) formando túnel aberto em +X e -X (passagem do cabo)
    const wallGeo = new THREE.BoxGeometry(0.048, 0.043, 0.007);
    [-0.0175, 0.0175].forEach((wz) => {
      const wall = new THREE.Mesh(wallGeo, coverMat);
      wall.position.set(0, 0.0245, wz);
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);
    });

    // 3. Teto da capa protetora (topo exato em local y = +0.053)
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.010, 0.042),
      coverMat
    );
    roof.position.set(0, 0.048, 0);
    roof.castShadow = true;
    roof.receiveShadow = true;
    group.add(roof);

    // Chanfros internos superiores para sugerir o arco arredondado real
    const archBevelGeo = new THREE.BoxGeometry(0.048, 0.006, 0.006);
    [-0.012, 0.012].forEach((bz) => {
      const bevel = new THREE.Mesh(archBevelGeo, coverMat);
      bevel.position.set(0, 0.0415, bz);
      bevel.rotation.x = Math.PI / 4;
      group.add(bevel);
    });

    // 4. Bloco condutor interno de cobre/latão + arruela + parafuso sextavado M8 inox
    const lugBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.016, 0.022),
      brassMat
    );
    lugBlock.position.set(0, 0.014, 0);
    group.add(lugBlock);

    const washer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0085, 0.0085, 0.0025, 16),
      boltMat
    );
    washer.position.set(0, 0.02325, 0);
    group.add(washer);

    const m8HexBolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, 0.007, 6),
      boltMat
    );
    m8HexBolt.position.set(0, 0.028, 0);
    group.add(m8HexBolt);

    return group;
  }

  private static createCarryHandle(
    name: string,
    mats: Record<string, any>
  ): THREE.Group {
    const handleGroup = new THREE.Group();
    handleGroup.name = name;

    const steelMat = mats.kingboHandle;
    const rivetMat = mats.kingboStainlessBolt;
    const rubberMat = mats.kingboRubber;

    // 1. Espelho estampado de aço inox
    const backPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.106, 0.044, 0.0035),
      steelMat
    );
    backPlate.position.set(0, 0, 0.00175);
    backPlate.castShadow = true;
    backPlate.receiveShadow = true;
    handleGroup.add(backPlate);

    // 2. 8 rebites inox (2 fileiras x 4 colunas)
    const rivetGeo = new THREE.SphereGeometry(0.0026, 8, 8);
    [-0.042, -0.015, 0.015, 0.042].forEach((rx) => {
      [-0.0135, 0.0135].forEach((ry) => {
        const rivet = new THREE.Mesh(rivetGeo, rivetMat);
        rivet.position.set(rx, ry, 0.0038);
        handleGroup.add(rivet);
      });
    });

    // 3. Cilindro dobradiça com mola horizontal
    const hingeBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, 0.096, 16),
      steelMat
    );
    hingeBarrel.rotation.z = Math.PI / 2;
    hingeBarrel.position.set(0, 0, 0.0055);
    handleGroup.add(hingeBarrel);

    // 4. Alça em U dobrada para baixo (compacta em Z para alinhar com aba da tampa)
    const rodGeo = new THREE.CylinderGeometry(0.0033, 0.0033, 0.050, 12);
    [-0.045, 0.045].forEach((ux) => {
      const sideRod = new THREE.Mesh(rodGeo, steelMat);
      sideRod.position.set(ux, -0.025, 0.0075);
      handleGroup.add(sideRod);

      const corner = new THREE.Mesh(new THREE.SphereGeometry(0.0033, 10, 10), steelMat);
      corner.position.set(ux, -0.050, 0.0075);
      handleGroup.add(corner);
    });

    const bottomBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0033, 0.0033, 0.090, 12),
      steelMat
    );
    bottomBar.rotation.z = Math.PI / 2;
    bottomBar.position.set(0, -0.050, 0.0075);
    handleGroup.add(bottomBar);

    // 5. Punho emborrachado preto fosco central (projeção máx. Z = 0.0075 + 0.0062 = 0.0137 m)
    const rubberGrip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0062, 0.0062, 0.064, 16),
      rubberMat
    );
    rubberGrip.rotation.z = Math.PI / 2;
    rubberGrip.position.set(0, -0.050, 0.0075);
    rubberGrip.castShadow = true;
    handleGroup.add(rubberGrip);

    return handleGroup;
  }

  /**
   * Constrói o grupo 3D da Bateria Kingbo MB-12560 LiFePO4 560Ah (398 x 272 x 335 mm)
   * Convenção de eixos mantida para compatibilidade com módulos e simulações:
   * - X (272 mm): +X = frente (adesivo KINGBO + raio amarelo), -X = verso (manual + specs PT-BR)
   * - Z (398 mm): olhando de frente (+X -> -X): +Z = esquerda (bornes + disjuntor), -Z = direita (botão power)
   * - Y (335 mm): centrado de -0.1675 a +0.1675
   */
  static createBatteryMesh(): THREE.Group {
    const m = MaterialLibrary.materials;
    const mats = {
      kingboCase: m.kingboCase || new THREE.MeshStandardMaterial({ color: 0x1b1d20, metalness: 0.35, roughness: 0.62 }),
      kingboFrontLabel: m.kingboFrontLabel || new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.22 }),
      kingboBackLabel: m.kingboBackLabel || new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.30 }),
      kingboTop: m.kingboTop || new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.58 }),
      kingboScreen: m.kingboScreen || new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x2563eb, emissiveIntensity: 0.72 }),
      kingboTerminalPos: m.kingboTerminalPos || new THREE.MeshStandardMaterial({ color: 0xf95716, roughness: 0.36 }),
      kingboTerminalNeg: m.kingboTerminalNeg || new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.44 }),
      kingboBrass: m.kingboBrass || new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.95, roughness: 0.15 }),
      kingboHandle: m.kingboHandle || new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.92, roughness: 0.16 }),
      kingboRubber: m.kingboRubber || new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.88 }),
      kingboStainlessBolt: m.kingboStainlessBolt || new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.90, roughness: 0.20 }),
      kingboBlackScrew: m.kingboBlackScrew || new THREE.MeshStandardMaterial({ color: 0x121417, metalness: 0.72, roughness: 0.32 }),
      kingboBreakerBody: m.kingboBreakerBody || new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.55 }),
      kingboBreakerRed: m.kingboBreakerRed || new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 }),
      kingboButtonRing: m.kingboButtonRing || new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.9 }),
    };

    const batGroup = new THREE.Group();
    batGroup.name = 'KingboBattery560Ah';

    // Dimensões físicas em metros
    const bodyW = 0.248;  // X (248 mm)
    const bodyH = 0.268;  // Y (268 mm)
    const bodyL = 0.372;  // Z (372 mm)
    const bodyCenterY = -0.0335; // bottom = -0.1675, top = +0.1005

    const lidW = 0.272;   // X (272 mm, aba 12 mm ±X)
    const lidH = 0.014;   // Y (14 mm)
    const lidL = 0.398;   // Z (398 mm, aba 13 mm ±Z)
    const lidCenterY = 0.1075;
    const yLidTop = 0.1145; // +0.1145 + 0.053 (bornes) = +0.1675 -> altura total 0.335 m

    // 1. Carcaça Principal em Aço Carbono Preto Fosco
    const caseMesh = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW, bodyH, bodyL),
      mats.kingboCase
    );
    caseMesh.name = 'BatteryCaseBody';
    caseMesh.position.set(0, bodyCenterY, 0);
    caseMesh.castShadow = true;
    caseMesh.receiveShadow = true;
    batGroup.add(caseMesh);

    // 2. Tampa Superior com Aba de Sobrepor
    const lidMesh = new THREE.Mesh(
      new THREE.BoxGeometry(lidW, lidH, lidL),
      mats.kingboCase
    );
    lidMesh.name = 'BatteryTopLid';
    lidMesh.position.set(0, lidCenterY, 0);
    lidMesh.castShadow = true;
    lidMesh.receiveShadow = true;
    batGroup.add(lidMesh);

    // 3. 14 Parafusos Perimetrais Pretos da Tampa
    const screwsGroup = new THREE.Group();
    screwsGroup.name = 'LidPerimeterScrews';
    const screwGeo = new THREE.CylinderGeometry(0.0032, 0.0032, 0.0026, 10);
    const screwY = yLidTop + 0.0013;
    const sxEdge = 0.128; // inset 8 mm de ±0.136
    const szEdge = 0.191; // inset 8 mm de ±0.199
    const zStops = [szEdge, szEdge / 2, 0, -szEdge / 2, -szEdge];
    const xMids = [sxEdge / 3, -sxEdge / 3];

    // 5 na borda frontal (+X) e 5 na traseira (-X)
    [sxEdge, -sxEdge].forEach((px) => {
      zStops.forEach((pz) => {
        const sc = new THREE.Mesh(screwGeo, mats.kingboBlackScrew);
        sc.position.set(px, screwY, pz);
        screwsGroup.add(sc);
      });
    });
    // 2 intermediários na borda esquerda (+Z) e 2 na direita (-Z)
    [szEdge, -szEdge].forEach((pz) => {
      xMids.forEach((px) => {
        const sc = new THREE.Mesh(screwGeo, mats.kingboBlackScrew);
        sc.position.set(px, screwY, pz);
        screwsGroup.add(sc);
      });
    });
    batGroup.add(screwsGroup);

    // 4. Adesivo Frontal Brilhante (+X): KINGBO + Raio Amarelo
    const frontGeo = new THREE.PlaneGeometry(0.292, 0.166);
    frontGeo.rotateY(Math.PI / 2);
    const frontSticker = new THREE.Mesh(frontGeo, mats.kingboFrontLabel);
    frontSticker.name = 'FrontLogoSticker';
    frontSticker.position.set(bodyW / 2 + 0.0008, -0.036, 0);
    batGroup.add(frontSticker);

    // 5. Adesivo Traseiro (-X): Parâmetros Técnicos + Bluetooth + QR + Manual PT-BR
    const backGeo = new THREE.PlaneGeometry(0.294, 0.172);
    backGeo.rotateY(-Math.PI / 2);
    const backSticker = new THREE.Mesh(backGeo, mats.kingboBackLabel);
    backSticker.name = 'BackSpecSticker';
    backSticker.position.set(-bodyW / 2 - 0.0008, -0.034, 0);
    batGroup.add(backSticker);

    // 6. Borne Terminal Positivo (+) Laranja — frente-esquerda (+X, +Z)
    const posTerminal = this.createTerminalAssembly(true, mats);
    posTerminal.position.set(0.062, yLidTop, 0.140);
    batGroup.add(posTerminal);

    // 7. Borne Terminal Negativo (-) Preto — ao lado do positivo (+X, +Z)
    const negTerminal = this.createTerminalAssembly(false, mats);
    negTerminal.position.set(0.062, yLidTop, 0.068);
    batGroup.add(negTerminal);

    // 8. Tela Touch Digital JK Smart BMS 4.3" — centro-direita da borda frontal (+X, -Z)
    const displayGroup = new THREE.Group();
    displayGroup.name = 'JkBmsDisplay';
    displayGroup.position.set(0.064, yLidTop, -0.048);

    const outerBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.007, 0.138),
      mats.kingboTerminalNeg
    );
    outerBezel.position.set(0, 0.0035, 0);
    outerBezel.castShadow = true;
    displayGroup.add(outerBezel);

    const upperFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.078, 0.005, 0.128),
      mats.kingboTerminalNeg
    );
    upperFrame.position.set(0, 0.0095, 0);
    upperFrame.castShadow = true;
    displayGroup.add(upperFrame);

    const innerRecess = new THREE.Mesh(
      new THREE.BoxGeometry(0.060, 0.001, 0.100),
      mats.kingboCase
    );
    innerRecess.position.set(0, 0.0121, 0);
    displayGroup.add(innerRecess);

    // Orientação do plano: rotateX(-PI/2) + rotateY(PI/2) deixa o texto legível em pé olhando de +X
    const screenGeo = new THREE.PlaneGeometry(0.096, 0.056);
    screenGeo.rotateX(-Math.PI / 2);
    screenGeo.rotateY(Math.PI / 2);
    const screenMesh = new THREE.Mesh(screenGeo, mats.kingboScreen);
    screenMesh.name = 'JkBmsScreenLcd';
    screenMesh.position.set(0, 0.0128, 0);
    displayGroup.add(screenMesh);
    batGroup.add(displayGroup);

    // 9. Botão Power Metálico Redondo c/ Anel LED — canto frontal direito (+X, -Z)
    const buttonGroup = new THREE.Group();
    buttonGroup.name = 'PowerPushButton';
    buttonGroup.position.set(0.096, yLidTop, -0.150);

    const outerCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.0125, 0.0045, 24),
      mats.kingboStainlessBolt
    );
    outerCollar.position.set(0, 0.00225, 0);
    buttonGroup.add(outerCollar);

    const ledRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.0082, 0.0009, 8, 24),
      mats.kingboButtonRing
    );
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.set(0, 0.0046, 0);
    buttonGroup.add(ledRing);

    const centerCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0074, 0.0074, 0.0052, 24),
      mats.kingboHandle
    );
    centerCap.position.set(0, 0.0026, 0);
    buttonGroup.add(centerCap);
    batGroup.add(buttonGroup);

    // 10. Interruptor de Segurança Embutido (Disjuntor DC) — parte superior da lateral +Z (lado dos bornes)
    const breakerGroup = new THREE.Group();
    breakerGroup.name = 'SafetyCircuitBreaker';
    breakerGroup.position.set(0, 0.070, bodyL / 2);

    const breakerBezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.076, 0.034, 0.005),
      mats.kingboTerminalNeg
    );
    breakerBezel.position.set(0, 0, 0.0025);
    breakerBezel.castShadow = true;
    breakerGroup.add(breakerBezel);

    // 2 parafusos allen pretos salientes laterais (iguais às fotos 3 e 4)
    const breakerBoltGeo = new THREE.CylinderGeometry(0.0042, 0.0042, 0.007, 12);
    breakerBoltGeo.rotateX(Math.PI / 2);
    [-0.030, 0.030].forEach((bx) => {
      const bb = new THREE.Mesh(breakerBoltGeo, mats.kingboBlackScrew);
      bb.position.set(bx, 0, 0.006);
      breakerGroup.add(bb);
    });

    const recessPocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.056, 0.024, 0.002),
      mats.kingboCase
    );
    recessPocket.position.set(0, 0, 0.0044);
    breakerGroup.add(recessPocket);

    const breakerFace = new THREE.Mesh(
      new THREE.BoxGeometry(0.050, 0.020, 0.003),
      mats.kingboBreakerBody
    );
    breakerFace.position.set(0, 0, 0.0048);
    breakerGroup.add(breakerFace);

    const toggleSlot = new THREE.Mesh(
      new THREE.BoxGeometry(0.030, 0.012, 0.002),
      mats.kingboTerminalNeg
    );
    toggleSlot.position.set(0, 0, 0.0058);
    breakerGroup.add(toggleSlot);

    const redRocker = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.012, 0.006),
      mats.kingboBreakerRed
    );
    redRocker.position.set(-0.005, 0, 0.0075);
    redRocker.rotation.y = -0.2;
    breakerGroup.add(redRocker);
    batGroup.add(breakerGroup);

    // 11. Alças Laterais Retráteis em Aço Inox com Mola e Punho Emborrachado (±Z)
    const leftHandle = this.createCarryHandle('CarryHandle_Left', mats);
    leftHandle.position.set(0, -0.042, bodyL / 2);
    batGroup.add(leftHandle);

    const rightHandle = this.createCarryHandle('CarryHandle_Right', mats);
    rightHandle.position.set(0, -0.042, -bodyL / 2);
    rightHandle.rotation.y = Math.PI;
    batGroup.add(rightHandle);

    // 12. Metadados Elétricos
    const batUserData = {
      isElectrical: true,
      isElectricalRoot: true,
      electricalType: 'battery' as const,
      name: 'Bateria Kingbo LiFePO4 560Ah MB-12560 (7.168 kWh)',
      category: 'Armazenamento de Energia LiFePO4',
      voltage: '12.8 Vdc (Bulk 14.4V / Float 13.8V)',
      capacity: '560 Ah • 7.168 Wh (7.168 kWh)',
      current: '200A Descarga Contínua (Inversor 2500W)',
      power: '7.168 Wh Armazenados (5.734 Wh Úteis @ 80% DOD)',
      dimensions: '398 × 272 × 335 mm',
      material: 'Aço Carbono Preto Fosco + Células Grau A Prismáticas',
      purpose: 'Alimentação off-grid de todas as cargas da van e geladeira 12V',
      efficiency: '≥ 9.000 Ciclos de Vida Útil (20+ anos)',
      features: [
        'JK Smart BMS Integrado 200A',
        'Display Touch 4.3" Colorido Ativo',
        'Interruptor de Segurança Embutido (Disjuntor DC)',
        'Bornes M8 em Inox c/ Capas Protetoras Laranja/Preta',
        'Alças Retráteis em Aço Inox c/ Mola',
        'Monitoramento Bluetooth no Smartphone'
      ]
    };
    batGroup.userData = batUserData;
    batGroup.traverse((c) => {
      if ((c as any).isMesh) {
        c.userData = { ...batUserData, isElectricalRoot: false, electricalRoot: batGroup };
      }
    });

    return batGroup;
  }

  /**
   * Constrói a Bateria Kingbo MB-12560 LiFePO4 de 560Ah (Posicionada no Veículo)
   */
  static buildKingboBattery(targetGroup: THREE.Group, zCenter: number, labelsGroup?: THREE.Group) {
    const batGroup = this.createBatteryMesh();
    const height = this.BASE_DIMENSIONS_MM.height / 1000;

    const batLabel = TextureGenerator.createDimensionSprite(
      'KINGBO LiFePO4 560Ah',
      '12.8V • 7.168 kWh • JK BMS 4.3"',
      'rgba(10, 24, 18, 0.94)',
      '#10b981'
    );
    batLabel.position.set(-0.25, 0.75 + height / 2 + 0.22, zCenter);
    if (labelsGroup) {
      labelsGroup.add(batLabel);
    } else {
      batGroup.add(batLabel);
    }

    batGroup.position.set(-0.25, 0.75, zCenter);
    targetGroup.add(batGroup);
  }
}
