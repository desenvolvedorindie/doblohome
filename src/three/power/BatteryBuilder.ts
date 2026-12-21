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

  /**
   * Constrói os 2 elementos de fixação da bateria no piso do módulo:
   * 1. Moldura/batente de madeira em volta da base (~15mm de altura) para sustentação lateral.
   * 2. Cinta catracada prendendo a bateria ao piso com olhais metálicos e catraca.
   */
  static createBatteryRetentionAssembly(params: {
    batCenterX: number;
    batCenterZ: number;
    floorY: number;
    compW: number;
    compH: number;
    compD: number;
    rotDeg: number;
    innerBounds: { xMin: number; xMax: number; zMin: number; zMax: number };
    woodMat: THREE.Material;
    woodEdgeMat?: THREE.LineBasicMaterial;
    woodMaterialName: string;
    boxId: string;
    boxName: string;
    boxRoot: THREE.Group;
    enableWoodFrame?: boolean;
    enableRatchetStrap?: boolean;
  }): THREE.Group {
    const group = new THREE.Group();
    group.name = `BatteryRetention_${params.boxId}`;

    const {
      batCenterX,
      batCenterZ,
      floorY,
      compW,
      compH,
      compD,
      rotDeg,
      innerBounds,
      woodMat,
      woodEdgeMat,
      woodMaterialName,
      boxId,
      boxName,
      boxRoot,
      enableWoodFrame = true,
      enableRatchetStrap = true,
    } = params;

    const normRot = ((rotDeg % 360) + 360) % 360;
    const isRotated90 = normRot === 90 || normRot === 270;
    const rotRad = (normRot * Math.PI) / 180;

    // A carcaça inferior da Kingbo é 248×372mm (recuada 12mm em X e 13mm em Z sob a aba da tampa 272×398mm)
    const localBaseW = compW * (0.248 / 0.272);
    const localBaseD = compD * (0.372 / 0.398);
    const effBaseW = isRotated90 ? localBaseD : localBaseW;
    const effBaseD = isRotated90 ? localBaseW : localBaseD;

    // ─── 1. MOLDURA DE MADEIRA (~15mm DE ALTURA) EM VOLTA DA BASE ───
    if (enableWoodFrame) {
      const woodGroup = new THREE.Group();
      woodGroup.name = `BatteryWoodFrame_${boxId}`;

      const frameH = 0.015; // 15 mm de altura
      const nomThick = 0.015; // 15 mm de espessura
      const minGap = 0.005;

      const gapLeft = innerBounds.xMax - (batCenterX + effBaseW / 2);
      const gapRight = (batCenterX - effBaseW / 2) - innerBounds.xMin;
      const gapFront = innerBounds.zMax - (batCenterZ + effBaseD / 2);
      const gapRear = (batCenterZ - effBaseD / 2) - innerBounds.zMin;

      const calcStripThick = (gap: number) =>
        gap < minGap ? 0 : gap >= nomThick ? nomThick : Math.floor(gap * 1000) / 1000;

      const tLeft = calcStripThick(gapLeft);
      const tRight = calcStripThick(gapRight);
      const tFront = calcStripThick(gapFront);
      const tRear = calcStripThick(gapRear);

      const addWoodStrip = (
        w: number,
        h: number,
        l: number,
        px: number,
        py: number,
        pz: number,
        sideLabel: string
      ) => {
        if (w <= 0.001 || l <= 0.001) return;
        const geo = new THREE.BoxGeometry(w, h, l);
        const mesh = new THREE.Mesh(geo, woodMat);
        mesh.position.set(px, py, pz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const lenMm = Math.round(Math.max(w, l) * 1000);
        const widMm = Math.round(Math.min(w, l) * 1000);
        mesh.userData = {
          isWoodPart: true,
          dimW: w,
          dimH: h,
          dimL: l,
          thicknessMm: 15,
          woodMaterial: woodMaterialName,
          material: `${woodMaterialName} 15mm (Moldura Bateria)`,
          partLabel: `Moldura Base Bateria - ${sideLabel} (${lenMm}×${widMm}×15mm)`,
          moduleName: boxName,
          partType: 'battery_retention',
          isInternalBox: true,
          boxId,
          boxRoot,
        };
        woodGroup.add(mesh);

        if (woodEdgeMat) {
          const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 25), woodEdgeMat);
          edges.position.set(px, py, pz);
          woodGroup.add(edges);
        }
      };

      const yCenter = floorY + frameH / 2;

      // Laterais esquerda (+X) e direita (-X)
      if (tLeft > 0) {
        addWoodStrip(tLeft, frameH, effBaseD, batCenterX + effBaseW / 2 + tLeft / 2, yCenter, batCenterZ, 'Lateral Esq.');
      }
      if (tRight > 0) {
        addWoodStrip(tRight, frameH, effBaseD, batCenterX - effBaseW / 2 - tRight / 2, yCenter, batCenterZ, 'Lateral Dir.');
      }

      // Frente (+Z) e Traseira (-Z) cobrindo os cantos
      const capW = effBaseW + tLeft + tRight;
      const capOffsetX = (tLeft - tRight) / 2;
      if (tFront > 0) {
        addWoodStrip(capW, frameH, tFront, batCenterX + capOffsetX, yCenter, batCenterZ + effBaseD / 2 + tFront / 2, 'Frontal');
      }
      if (tRear > 0) {
        addWoodStrip(capW, frameH, tRear, batCenterX + capOffsetX, yCenter, batCenterZ - effBaseD / 2 - tRear / 2, 'Traseira');
      }

      group.add(woodGroup);
    }

    // ─── 2. CINTA CATRACADA PRENDENDO A BATERIA NO PISO ───
    if (enableRatchetStrap) {
      const strapGroup = new THREE.Group();
      strapGroup.name = `BatteryRatchetStrap_${boxId}`;
      strapGroup.position.set(batCenterX, floorY, batCenterZ);
      strapGroup.rotation.y = rotRad;

      const strapMat = new THREE.MeshStandardMaterial({
        color: 0xf97316, // Laranja alta visibilidade (poliéster)
        roughness: 0.72,
        metalness: 0.04,
      });
      const steelMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.88,
        roughness: 0.24,
      });
      const darkGripMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.85,
        metalness: 0.1,
      });

      const strapW = 0.030; // 30 mm de largura
      const strapT = 0.003; // 3 mm de espessura
      // Passa sobre a metade -X da tampa (desviando dos bornes, display JK BMS e botão power em +X)
      const localStrapX = -0.032 * (compW / 0.272);
      const lidTopH = compH * (0.282 / 0.335); // altura da tampa superior acima do piso

      // Verifica folga nas direções ±Z locais da bateria para posicionar os olhais de piso sem atravessar paredes
      const cosR = Math.cos(rotRad);
      const sinR = Math.sin(rotRad);
      const worldDirPosZ = { x: sinR, z: cosR };
      const worldDirNegZ = { x: -sinR, z: -cosR };

      const calcClearanceAlongDir = (dir: { x: number; z: number }) => {
        let minClear = 0.10;
        if (dir.x > 0.5) minClear = innerBounds.xMax - (batCenterX + localBaseD / 2);
        else if (dir.x < -0.5) minClear = (batCenterX - localBaseD / 2) - innerBounds.xMin;
        else if (dir.z > 0.5) minClear = innerBounds.zMax - (batCenterZ + localBaseD / 2);
        else if (dir.z < -0.5) minClear = (batCenterZ - localBaseD / 2) - innerBounds.zMin;
        return Math.max(0, minClear);
      };

      const clearPosZ = calcClearanceAlongDir(worldDirPosZ);
      const clearNegZ = calcClearanceAlongDir(worldDirNegZ);

      const strapSideZ = compD / 2 + 0.003;
      const anchorPosZ = clearPosZ >= 0.028
        ? localBaseD / 2 + 0.024
        : localBaseD / 2 + Math.max(0.006, clearPosZ * 0.5);
      const anchorNegZ = clearNegZ >= 0.028
        ? -(localBaseD / 2 + 0.024)
        : -(localBaseD / 2 + Math.max(0.006, clearNegZ * 0.5));

      const strapMeta = {
        isElectrical: true,
        isBatteryRetention: true,
        name: 'Cinta Catracada 30mm de Fixação da Bateria',
        category: '🔩 Fixação Estrutural no Piso',
        description: 'Cinta catracada em poliéster com olhais metálicos parafusados no piso do módulo.',
        boxId,
        boxName,
      };

      // Trecho horizontal superior sobre a tampa
      const topLen = strapSideZ * 2 + strapT;
      const topStrap = new THREE.Mesh(
        new THREE.BoxGeometry(strapW, strapT, topLen),
        strapMat
      );
      topStrap.position.set(localStrapX, lidTopH + strapT / 2, 0);
      topStrap.castShadow = true;
      topStrap.userData = strapMeta;
      strapGroup.add(topStrap);

      // Trechos verticais (+Z e -Z) da tampa até próximo ao piso/olhal
      const anchorH = 0.016;
      const vertH = Math.max(0.05, lidTopH - anchorH);
      [strapSideZ, -strapSideZ].forEach((sz) => {
        const vertStrap = new THREE.Mesh(
          new THREE.BoxGeometry(strapW, vertH, strapT),
          strapMat
        );
        vertStrap.position.set(localStrapX, anchorH + vertH / 2, sz);
        vertStrap.castShadow = true;
        vertStrap.userData = strapMeta;
        strapGroup.add(vertStrap);
      });

      // Ligações inclinadas da base vertical até os olhais no piso + Olhais metálicos parafusados
      [
        { sideZ: strapSideZ, anchZ: anchorPosZ },
        { sideZ: -strapSideZ, anchZ: anchorNegZ },
      ].forEach(({ sideZ, anchZ }) => {
        const dz = anchZ - sideZ;
        const dy = -anchorH + 0.006;
        const segLen = Math.hypot(dz, dy);
        const tail = new THREE.Mesh(
          new THREE.BoxGeometry(strapW, segLen, strapT),
          strapMat
        );
        tail.position.set(localStrapX, (anchorH + 0.006) / 2, (sideZ + anchZ) / 2);
        tail.rotation.x = Math.atan2(dz, -dy);
        tail.userData = strapMeta;
        strapGroup.add(tail);

        // Chapa olhal metálica parafusada no piso
        const bracket = new THREE.Mesh(
          new THREE.BoxGeometry(0.038, 0.003, 0.022),
          steelMat
        );
        bracket.position.set(localStrapX, 0.0015, anchZ);
        bracket.castShadow = true;
        bracket.userData = strapMeta;
        strapGroup.add(bracket);

        // Argola D-ring metálica
        const dRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.008, 0.002, 8, 16),
          steelMat
        );
        dRing.rotation.y = Math.PI / 2;
        dRing.position.set(localStrapX, 0.007, anchZ);
        dRing.userData = strapMeta;
        strapGroup.add(dRing);

        // 2 parafusos inox no piso
        const screwGeo = new THREE.CylinderGeometry(0.0028, 0.0028, 0.0025, 8);
        [-0.013, 0.013].forEach((sx) => {
          const sc = new THREE.Mesh(screwGeo, steelMat);
          sc.position.set(localStrapX + sx, 0.004, anchZ);
          sc.userData.isScrew = true;
          strapGroup.add(sc);
        });
      });

      // Mecanismo da Catraca Metálica no lado mais acessível (+Z ou -Z)
      const ratchetSideSign = clearPosZ >= clearNegZ ? 1 : -1;
      const ratchetZ = ratchetSideSign * (strapSideZ + 0.008);
      const ratchetY = lidTopH * 0.48;
      const ratchetGroup = new THREE.Group();
      ratchetGroup.name = 'RatchetMechanism';
      ratchetGroup.position.set(localStrapX, ratchetY, ratchetZ);
      if (ratchetSideSign < 0) ratchetGroup.rotation.y = Math.PI;

      // Placas laterais da catraca
      [-0.017, 0.017].forEach((rx) => {
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(0.003, 0.056, 0.022),
          steelMat
        );
        plate.position.set(rx, 0, 0);
        plate.castShadow = true;
        plate.userData = strapMeta;
        ratchetGroup.add(plate);
      });

      // Carretel central com cinta enrolada
      const spool = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.009, 0.036, 16),
        steelMat
      );
      spool.rotation.z = Math.PI / 2;
      spool.userData = strapMeta;
      ratchetGroup.add(spool);

      const wrappedStrap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, 0.029, 16),
        strapMat
      );
      wrappedStrap.rotation.z = Math.PI / 2;
      wrappedStrap.userData = strapMeta;
      ratchetGroup.add(wrappedStrap);

      // Alavanca da catraca + punho emborrachado
      const leverArm = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, 0.044, 0.005),
        steelMat
      );
      leverArm.position.set(0, 0.026, 0.012);
      leverArm.rotation.x = 0.28;
      leverArm.userData = strapMeta;
      ratchetGroup.add(leverArm);

      const leverGrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.038, 0.024, 0.012),
        darkGripMat
      );
      leverGrip.position.set(0, 0.046, 0.018);
      leverGrip.rotation.x = 0.28;
      leverGrip.castShadow = true;
      leverGrip.userData = strapMeta;
      ratchetGroup.add(leverGrip);

      strapGroup.add(ratchetGroup);
      group.add(strapGroup);
    }

    return group;
  }
}
