import * as THREE from 'three';
import { TextureGenerator } from '../Textures';
import { B2bTextures } from '../textures/B2bTextures';
import { getB2bPresetById } from '../../data/b2bPresets';

/**
 * Carregador OLYS DC-DC Battery Charger B2B 12V-12V (30A / 60A).
 *
 * Convenção local (unidades em metros):
 *  - X = largura entre flanges (190 mm)
 *  - Y = comprimento ao longo das aletas; bornes na extremidade -Y (+30 mm além do corpo)
 *  - Z = profundidade (70 mm); chapa de fixação (flanges) em -Z, topo aletado em +Z
 * O Box3 total é exatamente 190 × (194|215 + 30) × 70 mm.
 */
export class B2BChargerBuilder {
  static readonly TERMINAL_PROTRUSION_MM = 30;
  static readonly WIDTH_MM = 190;
  static readonly DEPTH_MM = 70;

  static createB2BMesh(options?: { includeCables?: boolean; presetId?: string }): THREE.Group {
    const preset = getB2bPresetById(options?.presetId);
    const is60 = preset.chargingAmps >= 60;
    const amps: 30 | 60 = is60 ? 60 : 30;

    const mm = 0.001;
    const W = this.WIDTH_MM * mm;
    const D = this.DEPTH_MM * mm;
    const H = preset.dimensionsMm.height * mm;
    const hood = this.TERMINAL_PROTRUSION_MM * mm;
    const bodyLen = H - hood;
    const yBody = hood / 2; // centro Y do corpo (corpo ocupa [-H/2+hood, +H/2])
    const yFront = -H / 2 + hood; // plano da face frontal do corpo
    const zBack = -D / 2;
    const zTop = D / 2;
    const zAt = (zMm: number) => zBack + zMm * mm;

    const b2b = new THREE.Group();
    b2b.name = is60 ? 'OlysB2B60A' : 'OlysB2B30A';

    // Materiais locais (sem MaterialLibrary.init para manter compatibilidade com testes headless)
    const matBlack = new THREE.MeshStandardMaterial({ color: 0x14161a, metalness: 0.7, roughness: 0.42 });
    const matFin = new THREE.MeshStandardMaterial({ color: 0x0f1115, metalness: 0.75, roughness: 0.38 });
    const matFlange = new THREE.MeshStandardMaterial({ color: 0x1a1c20, metalness: 0.6, roughness: 0.5 });
    const matSlot = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.9, metalness: 0.1 });
    const matRed = new THREE.MeshStandardMaterial({ color: 0x9f232c, roughness: 0.5, metalness: 0.15 });
    const matHoodBlack = new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.5, metalness: 0.15 });
    const matSilver = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.95 });
    const matGreen = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5, metalness: 0.1 });
    const matDip = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.5, metalness: 0.1 });
    const matWhite = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6, metalness: 0.05 });
    const matPort = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.7, metalness: 0.2 });
    const ledMat = (c: number) => new THREE.MeshStandardMaterial({ color: c, emissive: new THREE.Color(c), emissiveIntensity: 0.9, roughness: 0.2 });

    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, name: string, shadow = true) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.name = name;
      m.castShadow = shadow;
      m.receiveShadow = true;
      b2b.add(m);
      return m;
    };

    // 1. Chassi extrudado (170 mm) — base até 8 mm abaixo do topo das aletas
    const chassisW = 0.170;
    const finH = 0.008;
    const baseTop = zTop - finH;
    add(new THREE.BoxGeometry(chassisW, bodyLen, baseTop - zAt(3)), matBlack, 0, yBody, (baseTop + zAt(3)) / 2, 'OlysChassis');

    // 2. Flanges de fixação (190 mm total) com furos rasgados (keyhole)
    const flangeT = 0.003;
    add(new THREE.BoxGeometry(W, bodyLen, flangeT), matFlange, 0, yBody, zBack + flangeT / 2, 'OlysMountingFlange');
    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sy) => {
        const slot = add(new THREE.PlaneGeometry(0.0045, 0.012), matSlot, sx * 0.090, yBody + sy * (bodyLen / 2 - 0.028), zBack + flangeT + 0.0001, 'OlysFlangeSlot', false);
        slot.castShadow = false;
      });
    });

    // 3. Aletas de dissipação (esquerda e direita da faixa lisa central)
    const stripX0 = -0.003;
    const stripX1 = 0.036;
    const finW = 0.0016;
    const finLen = bodyLen - 0.004;
    const finBase = baseTop;
    const finGeo = new THREE.BoxGeometry(finW, finLen, zTop - finBase);
    const finZ = (zTop + finBase) / 2;
    const placeFins = (xFrom: number, xTo: number, pitch: number, tag: string) => {
      const n = Math.max(1, Math.floor((xTo - xFrom) / pitch));
      for (let i = 0; i <= n; i++) {
        const x = xFrom + (i * (xTo - xFrom)) / n;
        add(finGeo, matFin, x, yBody, finZ, tag, false);
      }
    };
    placeFins(-0.083, stripX0 - 0.003, 0.0045, 'OlysFinLeft');
    placeFins(stripX1 + 0.003, 0.083, 0.0045, 'OlysFinRight');

    // 4. Faixa lisa central + textura "OLYS / DC-DC BATTERY CHARGER / B2B: 12V-12V,xxA"
    const stripW = stripX1 - stripX0;
    const stripTop = zTop - 0.0004;
    add(new THREE.BoxGeometry(stripW, bodyLen - 0.002, stripTop - baseTop), matBlack, (stripX0 + stripX1) / 2, yBody, (stripTop + baseTop) / 2, 'OlysTopStrip');
    const topMat = new THREE.MeshStandardMaterial({ map: B2bTextures.createOlysB2bTopTexture(amps), roughness: 0.45, metalness: 0.5 });
    const topPlane = add(new THREE.PlaneGeometry(stripW, bodyLen - 0.002), topMat, (stripX0 + stripX1) / 2, yBody, stripTop + 0.0001, 'OlysTopLabel', false);
    topPlane.castShadow = false;

    // 5. Tampa frontal (face de bornes) com serigrafia
    const panelMat = new THREE.MeshStandardMaterial({
      map: B2bTextures.createOlysB2bFrontPanelTexture(),
      transparent: true,
      roughness: 0.6,
      metalness: 0.1,
      depthWrite: false
    });
    const panelGeo = new THREE.PlaneGeometry(chassisW, D - flangeT);
    panelGeo.rotateX(Math.PI / 2); // normal → -Y
    add(panelGeo, panelMat, 0, yFront - 0.0002, zBack + flangeT + (D - flangeT) / 2, 'OlysFrontPanelLabel', false);

    // 6. Três bornes com capa: Start II (+), Com. (−), Bord I (+)
    const hoodW = 0.019;
    const hoodZ = 0.034;
    const hoodCenterZ = zAt(31);
    const hoodLen = is60 ? 0.022 : hood; // 60A: terminal tubular se projeta além da capa
    const terminals: Array<{ x: number; mat: THREE.Material; label: string }> = [
      { x: -0.030, mat: matRed, label: 'StartII' },
      { x: -0.010, mat: matHoodBlack, label: 'Com' },
      { x: 0.010, mat: matRed, label: 'BordI' }
    ];
    terminals.forEach((t) => {
      add(new THREE.BoxGeometry(hoodW, hoodLen, hoodZ), t.mat, t.x, yFront - hoodLen / 2, hoodCenterZ, `OlysHood_${t.label}`);
      // parafuso de aperto no topo da capa
      const screwGeo = new THREE.CylinderGeometry(0.0035, 0.0035, 0.0015, 14);
      screwGeo.rotateX(Math.PI / 2);
      add(screwGeo, matSilver, t.x, yFront - hoodLen * 0.7, hoodCenterZ + hoodZ / 2 - 0.0008, `OlysHoodScrew_${t.label}`, false);
      if (is60) {
        const lugLen = hood - hoodLen;
        const lugGeo = new THREE.CylinderGeometry(0.0055, 0.0055, lugLen, 18);
        add(lugGeo, matSilver, t.x, yFront - hoodLen - lugLen / 2, hoodCenterZ - 0.004, `OlysLug_${t.label}`);
      } else {
        add(new THREE.BoxGeometry(hoodW * 0.7, 0.0015, hoodZ * 0.55), matSilver, t.x, -H / 2 + 0.002, hoodCenterZ - 0.005, `OlysClamp_${t.label}`, false);
      }
    });

    // 7. LEDs de status (Start II, Charge, Battery full, Bord I)
    const ledColors = [0x22c55e, 0xfacc15, 0x22c55e, 0xef4444];
    ledColors.forEach((c, i) => {
      const g = new THREE.CylinderGeometry(0.0016, 0.0016, 0.001, 10);
      add(g, ledMat(c), (28 + i * 8) * mm, yFront - 0.0004, zAt(45), `OlysLed_${i}`, false);
    });

    // 8. Chave DIP vermelha de 4 posições (tipo de bateria)
    add(new THREE.BoxGeometry(0.020, 0.003, 0.007), matDip, 0.046, yFront - 0.0015, zAt(34), 'OlysDipSwitch', false);
    for (let i = 0; i < 4; i++) {
      add(new THREE.BoxGeometry(0.0025, 0.0012, 0.0035), matWhite, 0.039 + i * 0.0045, yFront - 0.0036, zAt(34), `OlysDipKnob_${i}`, false);
    }

    // 9. Conector Bluetooth (branco) e porta Display RJ11 (preta)
    add(new THREE.BoxGeometry(0.010, 0.005, 0.0065), matWhite, 0.070, yFront - 0.0025, zAt(36), 'OlysBluetoothConnector', false);
    add(new THREE.BoxGeometry(0.012, 0.006, 0.010), matPort, 0.070, yFront - 0.003, zAt(15), 'OlysDisplayPort', false);

    // 10. Régua de bornes verde de 6 pinos (T, T, Ss-, Ss+, OK/TR, D+)
    add(new THREE.BoxGeometry(0.026, 0.009, 0.011), matGreen, 0.045, yFront - 0.0045, zAt(15), 'OlysGreenTerminalBlock');
    for (let i = 0; i < 6; i++) {
      add(new THREE.BoxGeometry(0.0028, 0.0012, 0.0035), matPort, 0.034 + i * 0.0042, yFront - 0.0095, zAt(15), `OlysGreenPin_${i}`, false);
    }

    // 11. Cabos opcionais
    if (options?.includeCables) {
      const yEnd = -H / 2;
      const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
      const cable = (pts: THREE.Vector3[]) => {
        const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.0055, 6, false);
        b2b.add(new THREE.Mesh(geo, redMat));
      };
      cable([
        new THREE.Vector3(-0.030, yEnd, hoodCenterZ),
        new THREE.Vector3(-0.030, yEnd - 0.10, hoodCenterZ),
        new THREE.Vector3(-0.35, yEnd - 0.10, 0.50),
        new THREE.Vector3(-0.35, yEnd - 0.05, 1.30)
      ]);
      cable([
        new THREE.Vector3(0.010, yEnd, hoodCenterZ),
        new THREE.Vector3(0.010, yEnd - 0.08, hoodCenterZ),
        new THREE.Vector3(-0.25, yEnd - 0.08, -0.15)
      ]);
    }

    // 12. Metadados elétricos
    const b2bUserData = {
      isElectrical: true,
      isElectricalRoot: true,
      electricalType: 'b2b' as const,
      name: `OLYS DC-DC B2B ${amps}A`,
      category: 'Recarga Veicular Alternador → Bateria de Serviço',
      voltage: 'Entrada: 12V (Start II / Alternador) • Saída: 14.4V (Bord I)',
      capacity: `Injeta +${amps} Ah por hora de motor ligado`,
      current: `${amps} A contínuos de recarga`,
      power: `${Math.round(amps * 14.4)} W injetados continuamente`,
      material: 'Alumínio anodizado preto com aletas de refrigeração',
      purpose: 'Recarrega a bateria de serviço enquanto você dirige a Fiat Doblò',
      efficiency: 'Eficiência de conversão ≥ 92%',
      features: [
        'Detecção automática de motor ligado (sinal D+)',
        'Chave DIP de tipo de bateria (GEL, Selada, Aberta, LiFePO4, Li-ion)',
        'Bluetooth e porta Display',
        'Proteção contra descarga da bateria de partida'
      ]
    };
    b2b.userData = b2bUserData;
    b2b.traverse((c) => {
      if ((c as any).isMesh) {
        c.userData = { ...b2bUserData, isElectricalRoot: false, electricalRoot: b2b };
      }
    });

    return b2b;
  }

  /**
   * Constrói o carregador B2B posicionado no veículo.
   */
  static buildB2BCharger(targetGroup: THREE.Group, zCenter: number, labelsGroup?: THREE.Group) {
    const b2b = this.createB2BMesh({ includeCables: true });
    const H = 0.224;

    const b2bLabel = TextureGenerator.createDimensionSprite(
      'CARREGADOR DC-DC B2B OLYS',
      '12V · 30A · Alternador Doblò → Bateria de serviço',
      'rgba(15, 23, 42, 0.94)',
      '#38bdf8'
    );
    b2bLabel.position.set(0.0, 0.62 + H / 2 + 0.18, zCenter - 0.25);
    if (labelsGroup) {
      labelsGroup.add(b2bLabel);
    } else {
      b2b.add(b2bLabel);
    }

    b2b.position.set(0.0, 0.62, zCenter - 0.25);
    b2b.rotation.y = 0;

    targetGroup.add(b2b);
  }
}
