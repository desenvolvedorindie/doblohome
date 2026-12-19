import * as THREE from 'three';
import { MaterialLibrary } from '../Materials';
import { TextureGenerator } from '../Textures';

export class UsinaChargerBuilder {
  /** Dimensões externas oficiais da Fonte Spark Usina Smart Connect 150A - 12V (C × A × L em mm) */
  static readonly BASE_DIMENSIONS_MM = {
    width: 360,  // X: comprimento total com laterais moldadas
    height: 80,  // Y: altura total
    depth: 200,  // Z: largura total incluindo abas/cantoneiras
  } as const;

  /**
   * Constrói o grupo 3D fiel da Fonte Spark Usina Smart Connect 150A - 12V (360 × 200 × 80 mm)
   * Convenção local (compatível com piso e parede via rotation.x = +PI/2):
   * - X (360 mm): -X = lateral esquerda (chave AC), +X = lateral direita (bloco alumínio 35mm² em +Z + cooler em -Z)
   * - Y (80 mm): -Y = base plana com 4 abas M5 nos cantos, +Y = painel superior preto/amarelo SMART CONNECT
   * - Z (200 mm): -Z = topo do gráfico ("USINA"), +Z = base do gráfico ("Spark" / "150A 12 VOLTS")
   */
  static createUsinaMesh(options?: { includeCables?: boolean }): THREE.Group {
    const m = MaterialLibrary.materials || {};
    const caseMat = m.usinaCase || new THREE.MeshStandardMaterial({ color: 0x16181c, metalness: 0.42, roughness: 0.52 });
    const endCapMat = m.usinaEndCap || new THREE.MeshStandardMaterial({ color: 0x101216, metalness: 0.10, roughness: 0.62 });
    const topPanelMat = m.usinaTopPanel || m.usinaFace || new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.34 });
    const aluBlockMat = m.usinaAluminumBlock || new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.90, roughness: 0.22 });
    const coolerMat = m.usinaCooler || new THREE.MeshStandardMaterial({ color: 0x14171c, metalness: 0.35, roughness: 0.55 });
    const switchWhiteMat = m.usinaSwitchWhite || new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.40 });
    const recessMat = new THREE.MeshStandardMaterial({ color: 0x07090b, roughness: 0.85, metalness: 0.05 });
    const screwMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.9, roughness: 0.2 });

    const usina = new THREE.Group();
    usina.name = 'UsinaSmartConnect150A';

    const totalW = 0.360; // X
    const totalH = 0.080; // Y (-0.040 .. +0.040)
    const totalD = 0.200; // Z (-0.100 .. +0.100)
    const yBottom = -totalH / 2; // -0.040
    const yTop = totalH / 2;     // +0.040

    // 1. Chassi Principal em Aço/Alumínio Preto Fosco (entre as 2 laterais moldadas)
    const chassisW = 0.276;
    const chassisH = 0.074;
    const chassisD = 0.192;
    const chassisCenterY = -0.002; // -0.039 .. +0.035
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(chassisW, chassisH, chassisD),
      caseMat
    );
    chassis.name = 'UsinaMainChassis';
    chassis.position.set(0, chassisCenterY, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    usina.add(chassis);

    // 2. Lateral Esquerda Moldada em ABS Preto com Aletas + Chave AC (-X)
    const capW = 0.046; // X: -0.180 .. -0.134
    const leftCap = new THREE.Group();
    leftCap.name = 'UsinaEndCap_Left';
    leftCap.position.set(-0.157, 0, 0);

    const leftBody = new THREE.Mesh(
      new THREE.BoxGeometry(capW, totalH, totalD),
      endCapMat
    );
    leftBody.castShadow = true;
    leftBody.receiveShadow = true;
    leftCap.add(leftBody);

    // Aletas horizontais de reforço/resfriamento na face externa (-X)
    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.003, 0.005, totalD * 0.86),
        caseMat
      );
      rib.position.set(-capW / 2 + 0.0015, i * 0.013, 0);
      leftCap.add(rib);
    }

    // Abas de fixação inferiores nos cantos (-X, ±Z) com parafusos M5
    [-0.082, 0.082].forEach((ez) => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.008, 0.026), endCapMat);
      ear.position.set(-0.012, yBottom + 0.004, ez);
      leftCap.add(ear);

      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.003, 12), screwMat);
      screw.userData.isScrew = true;
      screw.position.set(-0.015, yBottom + 0.0085, ez);
      leftCap.add(screw);
    });

    // Chave gangorra AC branca/cinza clara no canto inferior esquerdo (+Z) — embutida em yTop
    const acSwitch = new THREE.Group();
    acSwitch.name = 'UsinaAcSwitch';
    acSwitch.position.set(0, yTop - 0.022, 0.068);

    const swPocket = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.026), recessMat);
    swPocket.position.set(0, 0.008, 0);
    acSwitch.add(swPocket);

    const swRocker = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.010, 0.018), switchWhiteMat);
    swRocker.position.set(0, 0.016, 0);
    swRocker.rotation.z = 0.14;
    acSwitch.add(swRocker);
    leftCap.add(acSwitch);

    usina.add(leftCap);

    // 3. Lateral Direita Moldada em ABS Preto (+X) com Baia Aberta p/ Bornes 35mm² (+Z) e Smart Cooler (-Z)
    const rightCap = new THREE.Group();
    rightCap.name = 'UsinaEndCap_Right';
    rightCap.position.set(0.157, 0, 0);

    // Parte traseira/central sólida da lateral direita (z: -0.100 .. +0.032 -> len 0.132, center z = -0.034)
    const rightMain = new THREE.Mesh(
      new THREE.BoxGeometry(capW, totalH, 0.132),
      endCapMat
    );
    rightMain.position.set(0, 0, -0.034);
    rightMain.castShadow = true;
    rightMain.receiveShadow = true;
    rightCap.add(rightMain);

    // Cantoneira inferior frontal estreita (z: +0.084 .. +0.100 -> len 0.016, center z = +0.092)
    const rightFrontLip = new THREE.Mesh(
      new THREE.BoxGeometry(capW, totalH, 0.016),
      endCapMat
    );
    rightFrontLip.position.set(0, 0, 0.092);
    rightFrontLip.castShadow = true;
    rightFrontLip.receiveShadow = true;
    rightCap.add(rightFrontLip);

    // Base sob a baia aberta dos bornes DC (z: +0.032 .. +0.084 -> len 0.052, center z = +0.058)
    const bayFloor = new THREE.Mesh(
      new THREE.BoxGeometry(capW, 0.014, 0.052),
      endCapMat
    );
    bayFloor.position.set(0, yBottom + 0.007, 0.058);
    rightCap.add(bayFloor);

    // Aletas horizontais nas bordas externas (+X)
    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.003, 0.005, 0.022),
        caseMat
      );
      rib.position.set(capW / 2 - 0.0015, i * 0.013, -0.086);
      rightCap.add(rib);

      const ribF = new THREE.Mesh(
        new THREE.BoxGeometry(0.003, 0.005, 0.012),
        caseMat
      );
      ribF.position.set(capW / 2 - 0.0015, i * 0.013, 0.092);
      rightCap.add(ribF);
    }

    // Abas de fixação inferiores nos cantos (+X, ±Z) com parafusos M5
    [-0.082, 0.082].forEach((ez) => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.008, 0.026), endCapMat);
      ear.position.set(0.012, yBottom + 0.004, ez);
      rightCap.add(ear);

      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.003, 12), screwMat);
      screw.userData.isScrew = true;
      screw.position.set(0.015, yBottom + 0.0085, ez);
      rightCap.add(screw);
    });

    // Bloco Duplo de Saída DC em Alumínio Usinado p/ Cabos 35mm² (baia frontal direita)
    const dcBlock = new THREE.Group();
    dcBlock.name = 'UsinaDcTerminalBlock';
    dcBlock.position.set(-0.001, -0.010, 0.058);

    const aluBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.030, 0.032, 0.044),
      aluBlockMat
    );
    aluBody.castShadow = true;
    dcBlock.add(aluBody);

    // 2 canais circulares Ø11mm voltados para +X (+ e −) + parafusos allen superiores
    const boreGeo = new THREE.CylinderGeometry(0.0058, 0.0058, 0.004, 16);
    boreGeo.rotateZ(Math.PI / 2);
    const hexClampGeo = new THREE.CylinderGeometry(0.0046, 0.0046, 0.003, 6);

    [-0.011, 0.011].forEach((bz) => {
      const bore = new THREE.Mesh(boreGeo, recessMat);
      bore.position.set(0.014, -0.002, bz);
      dcBlock.add(bore);

      const clamp = new THREE.Mesh(hexClampGeo, recessMat);
      clamp.position.set(0.002, 0.0165, bz);
      dcBlock.add(clamp);
    });
    rightCap.add(dcBlock);

    // Smart Cooler circular na lateral direita traseira (+X, -Z) — faceado dentro de ±0.180 m
    const cooler = new THREE.Group();
    cooler.name = 'UsinaSmartCooler';
    cooler.position.set(capW / 2 - 0.0024, 0, -0.040);

    const cavity = new THREE.Mesh(
      new THREE.CylinderGeometry(0.030, 0.030, 0.004, 24),
      recessMat
    );
    cavity.rotation.z = Math.PI / 2;
    cooler.add(cavity);

    // Anéis concêntricos da grade protetora
    [0.014, 0.022, 0.029].forEach((r) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.0012, 8, 24),
        coolerMat
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.x = 0.0012;
      cooler.add(ring);
    });

    // 4 hastes radiais e cubo central
    [0, Math.PI / 2].forEach((ang) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.058, 0.0025), coolerMat);
      strut.rotation.x = ang;
      strut.position.x = 0.0012;
      cooler.add(strut);
    });
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.0024, 16),
      coolerMat
    );
    hub.rotation.z = Math.PI / 2;
    hub.position.x = 0.0012;
    cooler.add(hub);
    rightCap.add(cooler);

    usina.add(rightCap);

    // 4. Painel Superior Serigrafado (+Y): Logo USINA, SMART CONNECT, 14.4, Spark, 150A 12V
    const topGeo = new THREE.PlaneGeometry(0.272, 0.186);
    topGeo.rotateX(-Math.PI / 2);
    const topPanel = new THREE.Mesh(topGeo, topPanelMat);
    topPanel.name = 'UsinaTopPanel';
    topPanel.position.set(0, 0.0355, 0);
    usina.add(topPanel);

    // Anel prateado sutil em relevo ao redor do emblema central + 3 LEDs micro em relevo
    const emblemRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.048, 0.0012, 8, 32),
      aluBlockMat
    );
    emblemRing.rotation.x = Math.PI / 2;
    emblemRing.position.set(0, 0.036, 0.012);
    usina.add(emblemRing);

    // 5. Cabos opcionais (35mm² saída DC à direita / 3×1,5mm² AC à esquerda)
    if (options?.includeCables) {
      const redMat = m.cableRed || new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
      const blackMat = m.cableBlack || new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 });

      const posCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.170, -0.012, 0.047),
        new THREE.Vector3(0.235, -0.012, 0.047),
        new THREE.Vector3(0.28, 0.04, 0.08),
      ]);
      usina.add(new THREE.Mesh(new THREE.TubeGeometry(posCurve, 10, 0.0068, 8, false), redMat));

      const negCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.170, -0.012, 0.069),
        new THREE.Vector3(0.235, -0.012, 0.069),
        new THREE.Vector3(0.28, 0.04, 0.11),
      ]);
      usina.add(new THREE.Mesh(new THREE.TubeGeometry(negCurve, 10, 0.0068, 8, false), blackMat));

      const acCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.180, -0.012, -0.040),
        new THREE.Vector3(-0.260, -0.012, -0.060),
        new THREE.Vector3(-0.340, -0.025, -0.100),
      ]);
      usina.add(new THREE.Mesh(new THREE.TubeGeometry(acCurve, 10, 0.0046, 6, false), blackMat));
    }

    // 6. Metadados Elétricos Oficiais (Smart Connect 150A - 12V)
    const usinaUserData = {
      isElectrical: true,
      isElectricalRoot: true,
      electricalType: 'usina' as const,
      name: 'Fonte Usina Smart Connect 150A - 12V',
      category: 'Shore Power / Recarga Rápida AC (Camping)',
      voltage: 'Bivolt Automático (100–140V / 170–250V AC) • Saída 12V–16Vcc (±1%)',
      capacity: 'Até 150 Ah/h @ 12,5Vcc (±5%)',
      current: 'Saída 150A · Entrada 33A (127V) / 17A (220V)',
      power: '1875W Saída Máx. · 2400W Entrada Máx.',
      dimensions: '360 × 200 × 80 mm',
      weightKg: 2.9,
      material: 'Chassi Preto Fosco + Laterais ABS + Bloco Borne Alumínio 35mm²',
      purpose: 'Alimentar sistema/bateria sem descarga em campings ou tomada externa',
      efficiency: 'Rendimento de 85%',
      features: [
        'Bivolt Automático (100–140Vca / 170–250Vca)',
        'Saída 150A @ 12,5Vcc (1875W máx.) · Rendimento 85%',
        'Cabo Entrada 3×1,5mm² (2P+T) · Disjuntor 32A',
        'Cabo Saída 35mm² · Extensão rec. 4mm² (máx 30 m)',
        'Dimensões 360 × 200 × 80 mm · Peso 2,90 kg',
      ],
    };
    usina.userData = usinaUserData;
    usina.traverse((c) => {
      if ((c as any).isMesh) {
        c.userData = { ...usinaUserData, isElectricalRoot: false, electricalRoot: usina };
      }
    });

    return usina;
  }

  /**
   * Constrói a Fonte e Carregador Automotivo Smart Connect Usina 150A 12V Bivolt (Posicionado no Veículo)
   */
  static buildUsinaCharger(targetGroup: THREE.Group, zCenter: number, labelsGroup?: THREE.Group) {
    const usina = this.createUsinaMesh({ includeCables: true });
    const H = this.BASE_DIMENSIONS_MM.height / 1000;

    const usinaLabel = TextureGenerator.createDimensionSprite(
      'FONTE USINA 150A SMART CONNECT',
      'Bivolt 127/220V · 150A (1.875W) · 360×200×80mm · 2,9kg',
      'rgba(24, 24, 10, 0.94)',
      '#facc15'
    );
    usinaLabel.position.set(-0.28, 0.52 + H / 2 + 0.18, zCenter - 0.28);
    if (labelsGroup) {
      labelsGroup.add(usinaLabel);
    } else {
      usina.add(usinaLabel);
    }

    usina.position.set(-0.28, 0.52, zCenter - 0.28);
    usina.rotation.y = 0;

    targetGroup.add(usina);
  }
}
