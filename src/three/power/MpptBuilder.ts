import * as THREE from 'three';
import { MaterialLibrary } from '../Materials';
import { TextureGenerator } from '../Textures';
import { getMpptPresetById, loadActiveMpptPresetId } from '../../data/mpptPresets';
import type { MpptVisualStyle } from '../../types/mpptPreset';

export class MpptBuilder {
  /**
   * Adiciona um trilho lateral preto de fixação em toda a altura com 2 furos keyhole + parafusos M4
   */
  private static createFullHeightRail(
    railW: number,
    railH: number,
    railMat: THREE.Material,
    recessMat: THREE.Material,
    screwMat: THREE.Material
  ): THREE.Group {
    const g = new THREE.Group();
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(railW, railH, 0.0032),
      railMat
    );
    plate.castShadow = true;
    plate.receiveShadow = true;
    g.add(plate);

    // 2 furos keyhole (topo e base) + parafuso M4
    const yOff = railH * 0.34;
    [-yOff, yOff].forEach((hy) => {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.014, 0.0036), recessMat);
      slot.position.set(0, hy, 0);
      g.add(slot);

      const round = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0036, 0.0036, 12), recessMat);
      round.rotation.x = Math.PI / 2;
      round.position.set(0, hy + 0.003, 0);
      g.add(round);

      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.0022, 10), screwMat);
      screw.rotation.x = Math.PI / 2;
      screw.position.set(0, hy - 0.002, -0.0014);
      screw.userData.isScrew = true;
      g.add(screw);
    });

    return g;
  }

  /**
   * Adiciona uma grade de ventilação circular (cooler)
   */
  private static createCircularFanGrille(
    radius: number,
    recessMat: THREE.Material,
    grilleMat: THREE.Material
  ): THREE.Group {
    const g = new THREE.Group();
    const cavity = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, 0.003, 24),
      recessMat
    );
    g.add(cavity);

    [radius * 0.48, radius * 0.75, radius * 0.96].forEach((r) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.0012, 8, 24),
        grilleMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.0015;
      g.add(ring);
    });

    [0, Math.PI / 2].forEach((ang) => {
      const strut = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 1.9, 0.002, 0.0022),
        grilleMat
      );
      strut.rotation.y = ang;
      strut.position.y = 0.0015;
      g.add(strut);
    });

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 0.0032, 16),
      grilleMat
    );
    hub.position.y = 0.0012;
    g.add(hub);
    return g;
  }

  /**
   * Constrói o grupo 3D fiel do Controlador de Carga Solar MPPT nos 3 estilos:
   * - `kingbo_mpk8`: Kingbo MPK8-6048 60A 250V (202 × 215 × 100 mm)
   * - `compact_white_150v`: MPPT-60A 150V Compacto Branco (165 × 210 × 90 mm)
   * - `fglmvz_silver_180v`: FGLMVZ MPPT 60A 180V Prata (230 × 240 × 100 mm)
   *
   * Convenção local mantida (compatível com BoxElectronicsBuilder rotation.y = Math.PI):
   * - Frente (LCD e serigrafia) voltada para `-Z`
   * - Costas (dissipador e abas de fixação) voltadas para `+Z`, faceadas em `+D/2`
   * - Bornes inferiores em `-Y`
   */
  static createMPPTMesh(options?: { includeCables?: boolean; presetId?: string }): THREE.Group {
    const m = MaterialLibrary.materials || {};
    const preset = getMpptPresetById(options?.presetId || loadActiveMpptPresetId());
    const style: MpptVisualStyle =
      preset.visualStyle ||
      (preset.id === 'mppt-60a-150v-white'
        ? 'compact_white_150v'
        : preset.id === 'fglmvz-mppt-60a-180v'
          ? 'fglmvz_silver_180v'
          : 'kingbo_mpk8');

    const W = preset.dimensionsMm.width / 1000;
    const H = preset.dimensionsMm.height / 1000;
    const D = preset.dimensionsMm.depth / 1000;

    const shellSilverMat = m.mpptShellSilver || new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.45, roughness: 0.36 });
    const shellWhiteMat = m.mpptShellWhite || new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.12, roughness: 0.42 });
    const skirtBlackMat = m.mpptSkirtBlack || new THREE.MeshStandardMaterial({ color: 0x111317, metalness: 0.22, roughness: 0.55 });
    const railBlackMat = m.mpptRailBlack || new THREE.MeshStandardMaterial({ color: 0x14161a, metalness: 0.65, roughness: 0.40 });
    const heatsinkMat = m.mpptHeatsink || new THREE.MeshStandardMaterial({ color: 0x2d3748, metalness: 0.85, roughness: 0.32 });
    const buttonBlueMat = m.mpptButton || new THREE.MeshStandardMaterial({ color: 0x3b82f6, metalness: 0.25, roughness: 0.4 });
    const tempGreenMat = m.mpptTempGreen || new THREE.MeshStandardMaterial({ color: 0x22c55e, metalness: 0.10, roughness: 0.45 });
    const recessMat = new THREE.MeshStandardMaterial({ color: 0x06080c, roughness: 0.85, metalness: 0.05 });
    const screwMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.9, roughness: 0.2 });

    const mppt = new THREE.Group();
    mppt.name =
      style === 'compact_white_150v'
        ? 'Mppt60A_150V_White'
        : style === 'fglmvz_silver_180v'
          ? 'Mppt60A_FGLMVZ_180V'
          : 'KingboMPPT60A';

    // ────────────────────────────────────────────────────────────
    // ESTILO 1: KINGBO MPK8-6048 60A 250V (202 × 215 × 100 mm)
    // ────────────────────────────────────────────────────────────
    if (style === 'kingbo_mpk8') {
      const bodyW = W - 0.024; // 178 mm (rails = 12 mm cada lado)
      const bodyD = D - 0.002; // 98 mm (-0.049 .. +0.049 -> +1 mm painel/trilho = 100 mm exato)
      const skirtH = 0.035;
      const upperH = H - skirtH;

      // Carcaça superior prata escovada
      const upperCase = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW, upperH, bodyD),
        shellSilverMat
      );
      upperCase.position.set(0, skirtH / 2, 0);
      upperCase.castShadow = true;
      upperCase.receiveShadow = true;
      mppt.add(upperCase);

      // Saia preta inferior
      const skirt = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW, skirtH, bodyD),
        skirtBlackMat
      );
      skirt.position.set(0, -H / 2 + skirtH / 2, 0);
      skirt.castShadow = true;
      mppt.add(skirt);

      // Ranhuras verticais de ventilação nas duas laterais (±X)
      for (let i = 0; i < 6; i++) {
        const vz = -0.026 + i * 0.010;
        [-1, 1].forEach((side) => {
          const vent = new THREE.Mesh(new THREE.BoxGeometry(0.0018, 0.042, 0.0032), recessMat);
          vent.position.set(side * (bodyW / 2 + 0.0002), -0.025, vz);
          mppt.add(vent);
        });
      }

      // Trilhos laterais pretos keyhole em toda a altura (largura total = 202 mm)
      [-1, 1].forEach((side) => {
        const rail = this.createFullHeightRail(0.013, H - 0.012, railBlackMat, recessMat, screwMat);
        rail.position.set(side * (W / 2 - 0.0065), 0, D / 2 - 0.0016);
        mppt.add(rail);
      });

      // Dissipador traseiro flush em +Z = +D/2
      const backPlate = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW - 0.006, H - 0.008, 0.002),
        heatsinkMat
      );
      backPlate.position.set(0, 0, D / 2 - 0.001);
      mppt.add(backPlate);

      // Painel frontal texturizado (-Z) + moldura LCD em relevo
      const frontMat = m.mpptFrontKingbo || shellSilverMat;
      const frontGeo = new THREE.PlaneGeometry(bodyW - 0.002, H - 0.002);
      const frontPanel = new THREE.Mesh(frontGeo, frontMat);
      frontPanel.name = 'MpptFrontPanel';
      frontPanel.position.set(0, 0, -bodyD / 2 - 0.001);
      frontPanel.rotation.y = Math.PI;
      mppt.add(frontPanel);

      const bezelFrame = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW * 0.72, H * 0.56, 0.0016),
        skirtBlackMat
      );
      bezelFrame.position.set(0, H * 0.14, -bodyD / 2 - 0.0005);
      mppt.add(bezelFrame);

      // Bornes inferiores (-Y) fiéis à Foto 5
      const bottomGroup = new THREE.Group();
      bottomGroup.name = 'MpptBottomTerminals';
      bottomGroup.position.set(0, -H / 2 + 0.002, 0);

      // Conector verde 2 pinos (Sensor de Temperatura) à esquerda
      const tempPort = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.004, 0.014), tempGreenMat);
      tempPort.name = 'MpptTempSensorPort';
      tempPort.position.set(-bodyW * 0.37, 0, D * 0.24);
      bottomGroup.add(tempPort);

      // Bloco de 6 bornes de parafuso (PV+/−, BAT+/−, LOAD+/−)
      const termBank = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.54, 0.0038, 0.022), recessMat);
      termBank.position.set(0, 0, D * 0.24);
      bottomGroup.add(termBank);
      for (let i = 0; i < 6; i++) {
        const tx = -bodyW * 0.22 + i * (bodyW * 0.44 / 5);
        const lug = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.0028, 0.014), screwMat);
        lug.position.set(tx, -0.0006, D * 0.24);
        bottomGroup.add(lug);
      }

      // Porta RJ45 RS485 à direita
      const rs485 = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.004, 0.018), recessMat);
      rs485.name = 'MpptRs485Port';
      rs485.position.set(bodyW * 0.37, 0, D * 0.24);
      bottomGroup.add(rs485);

      mppt.add(bottomGroup);
    }
    // ────────────────────────────────────────────────────────────
    // ESTILO 2: MPPT-60A 150V COMPACTO BRANCO (165 × 210 × 90 mm)
    // ────────────────────────────────────────────────────────────
    else if (style === 'compact_white_150v') {
      const bodyW = W - 0.022; // 143 mm
      const bodyD = D - 0.004; // 86 mm
      const skirtH = 0.028;
      const upperH = H - skirtH;

      const upperCase = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW, upperH, bodyD),
        shellWhiteMat
      );
      upperCase.position.set(0, skirtH / 2, 0);
      upperCase.castShadow = true;
      upperCase.receiveShadow = true;
      mppt.add(upperCase);

      const skirt = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW, skirtH, bodyD),
        skirtBlackMat
      );
      skirt.position.set(0, -H / 2 + skirtH / 2, 0);
      skirt.castShadow = true;
      mppt.add(skirt);

      [-1, 1].forEach((side) => {
        const rail = this.createFullHeightRail(0.012, H - 0.010, railBlackMat, recessMat, screwMat);
        rail.position.set(side * (W / 2 - 0.006), 0, D / 2 - 0.0016);
        mppt.add(rail);
      });

      // Painel frontal texturizado (-Z) + botão azul redondo Set em relevo
      const frontMat = m.mpptFrontWhite150 || shellWhiteMat;
      const frontPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(bodyW - 0.002, H - 0.002),
        frontMat
      );
      frontPanel.name = 'MpptFrontPanel';
      frontPanel.position.set(0, 0, -bodyD / 2 - 0.001);
      frontPanel.rotation.y = Math.PI;
      mppt.add(frontPanel);

      const setBtn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, 0.0024, 16),
        buttonBlueMat
      );
      setBtn.rotation.x = Math.PI / 2;
      setBtn.position.set(-bodyW * 0.25, H * 0.145, -bodyD / 2 - 0.0006);
      mppt.add(setBtn);

      // Cooler circular superior (+Y, igual à Foto 2 inferior esquerda) — faceado em H/2
      const topFan = this.createCircularFanGrille(0.025, recessMat, skirtBlackMat);
      topFan.name = 'MpptTopFan';
      topFan.position.set(0.008, H / 2 - 0.0028, 0.004);
      mppt.add(topFan);

      // Bornes inferiores (-Y, igual à Foto 2 inferior direita)
      const bottomGroup = new THREE.Group();
      bottomGroup.name = 'MpptBottomTerminals';
      bottomGroup.position.set(0, -H / 2 + 0.002, 0);

      const termBank = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.56, 0.0036, 0.020), recessMat);
      termBank.position.set(0, 0, D * 0.18);
      bottomGroup.add(termBank);
      for (let i = 0; i < 4; i++) {
        const tx = -bodyW * 0.19 + i * (bodyW * 0.38 / 3);
        const lug = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.0026, 0.013), screwMat);
        lug.position.set(tx, -0.0005, D * 0.18);
        bottomGroup.add(lug);
      }
      mppt.add(bottomGroup);
    }
    // ────────────────────────────────────────────────────────────
    // ESTILO 3: FGLMVZ MPPT 60A 180V PRATA (230 × 240 × 100 mm)
    // ────────────────────────────────────────────────────────────
    else {
      const bodyW = W - 0.010; // 220 mm
      const bodyD = D - 0.002; // 98 mm (+1 mm painel frontal + 1 mm placa traseira = 100 mm exato)

      const mainCase = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW, H, bodyD),
        shellSilverMat
      );
      mainCase.position.set(0, 0, 0);
      mainCase.castShadow = true;
      mainCase.receiveShadow = true;
      mppt.add(mainCase);

      // 4 orelhas laterais pretas (2 superiores + 2 inferiores, largura total = 230 mm)
      [-1, 1].forEach((side) => {
        [-H * 0.32, H * 0.32].forEach((ey) => {
          const ear = new THREE.Mesh(
            new THREE.BoxGeometry(0.008, 0.036, 0.0032),
            railBlackMat
          );
          ear.position.set(side * (W / 2 - 0.004), ey, D / 2 - 0.0016);
          mppt.add(ear);

          const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.0022, 10), screwMat);
          screw.rotation.x = Math.PI / 2;
          screw.position.set(side * (W / 2 - 0.004), ey, D / 2 - 0.003);
          screw.userData.isScrew = true;
          mppt.add(screw);
        });
      });

      const backPlate = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW - 0.008, H - 0.008, 0.002),
        heatsinkMat
      );
      backPlate.position.set(0, 0, D / 2 - 0.001);
      mppt.add(backPlate);

      const frontMat = m.mpptFrontFglmvz || shellSilverMat;
      const frontPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(bodyW - 0.002, H - 0.002),
        frontMat
      );
      frontPanel.name = 'MpptFrontPanel';
      frontPanel.position.set(0, 0, -bodyD / 2 - 0.001);
      frontPanel.rotation.y = Math.PI;
      mppt.add(frontPanel);

      const bottomGroup = new THREE.Group();
      bottomGroup.name = 'MpptBottomTerminals';
      bottomGroup.position.set(0, -H / 2 + 0.002, 0);

      const termBank = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.48, 0.0038, 0.020), recessMat);
      termBank.position.set(0, 0, D * 0.20);
      bottomGroup.add(termBank);
      for (let i = 0; i < 4; i++) {
        const tx = -bodyW * 0.16 + i * (bodyW * 0.32 / 3);
        const lug = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.0028, 0.013), screwMat);
        lug.position.set(tx, -0.0005, D * 0.20);
        bottomGroup.add(lug);
      }
      mppt.add(bottomGroup);
    }

    // Cabos opcionais
    if (options?.includeCables) {
      const redMat = m.cableRed || new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
      const blackMat = m.cableBlack || new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 });

      const pvCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-W * 0.18, -H / 2, D * 0.20),
        new THREE.Vector3(-W * 0.18, -H / 2 - 0.08, D * 0.20),
        new THREE.Vector3(-W * 0.18, H / 2 + 0.65, 0.0)
      ]);
      mppt.add(new THREE.Mesh(new THREE.TubeGeometry(pvCurve, 10, 0.0048, 6, false), redMat));

      const batCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(W * 0.18, -H / 2, D * 0.20),
        new THREE.Vector3(W * 0.18, -H / 2 - 0.08, D * 0.20),
        new THREE.Vector3(-0.50, -H / 2 - 0.08, D * 0.20)
      ]);
      mppt.add(new THREE.Mesh(new THREE.TubeGeometry(batCurve, 10, 0.0048, 6, false), blackMat));
    }

    // Metadados Elétricos dinâmicos do preset selecionado
    const mpptUserData = {
      isElectrical: true,
      isElectricalRoot: true,
      electricalType: 'mppt' as const,
      mpptPresetId: preset.id,
      name: preset.name,
      category: 'Gerenciamento Solar Fotovoltaico',
      voltage: `Entrada FV até ${preset.maxPvVoltage} Vdc • Bateria 12V/24V/48V`,
      capacity: `Até ${Math.round(preset.maxAmps * 12.8)}W em 12V`,
      current: `${preset.maxAmps} A contínuos de carga`,
      power: 'Rastreamento MPPT Ultra-Rápido (99.5%)',
      dimensions: `${preset.dimensionsMm.width} × ${preset.dimensionsMm.height} × ${preset.dimensionsMm.depth} mm`,
      weightKg: preset.weightKg,
      material: 'Carcaça Metálica + Display LCD Colorido',
      purpose: 'Converte a alta tensão dos painéis solares na curva LiFePO4 ideal',
      efficiency: 'Eficiência de conversão η ≥ 97%',
      features: preset.features || []
    };
    mppt.userData = mpptUserData;
    mppt.traverse((c) => {
      if ((c as any).isMesh) {
        c.userData = { ...mpptUserData, isElectricalRoot: false, electricalRoot: mppt };
      }
    });

    return mppt;
  }

  /**
   * Constrói o Controlador de Carga Solar MPPT ativo (Posicionado no Veículo)
   */
  static buildKingboMPPT(targetGroup: THREE.Group, zCenter: number, labelsGroup?: THREE.Group) {
    const preset = getMpptPresetById(loadActiveMpptPresetId());
    const mppt = this.createMPPTMesh({ includeCables: true, presetId: preset.id });
    const H = preset.dimensionsMm.height / 1000;

    const mpptLabel = TextureGenerator.createDimensionSprite(
      preset.name.toUpperCase(),
      `12–48V · ${preset.maxPvVoltage}Vdc PV · ${preset.maxAmps}A`,
      'rgba(14, 30, 24, 0.94)',
      '#10b981'
    );
    mpptLabel.position.set(0.25, 0.85 + H / 2 + 0.22, zCenter);
    if (labelsGroup) {
      labelsGroup.add(mpptLabel);
    } else {
      mppt.add(mpptLabel);
    }

    mppt.position.set(0.25, 0.85, zCenter);
    mppt.rotation.y = 0;

    targetGroup.add(mppt);
  }
}
