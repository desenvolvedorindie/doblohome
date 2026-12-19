import * as THREE from 'three';
import { getFuseBoxPreset } from '../../data/fuseBoxPresets';

const ROW_FUSE_COLORS = [
  0xf97316, // 5A Laranja
  0xdc2626, // 10A Vermelho
  0xdc2626, // 10A Vermelho
  0x2563eb, // 15A Azul
  0x2563eb, // 15A Azul
  0xeab308, // 20A Amarelo
] as const;

export class FuseBoxBuilder {
  /**
   * Cria parafuso #8-32 inox com arruela estrela cativa (plano XY, cabeça em +Z)
   */
  private static createTerminalScrew(
    steelMat: THREE.Material,
    darkMat: THREE.Material
  ): THREE.Group {
    const g = new THREE.Group();

    const washer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0038, 0.0038, 0.0012, 12),
      steelMat
    );
    washer.rotation.x = Math.PI / 2;
    washer.position.z = 0.0006;
    g.add(washer);

    const head = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0031, 0.0031, 0.0024, 14),
      steelMat
    );
    head.rotation.x = Math.PI / 2;
    head.position.z = 0.0024;
    g.add(head);

    // Fenda Phillips escura
    const slotH = new THREE.Mesh(new THREE.BoxGeometry(0.0038, 0.0008, 0.0006), darkMat);
    slotH.position.z = 0.0036;
    g.add(slotH);
    const slotV = new THREE.Mesh(new THREE.BoxGeometry(0.0008, 0.0038, 0.0006), darkMat);
    slotV.position.z = 0.0036;
    g.add(slotV);

    return g;
  }

  /**
   * Cria prisioneiro principal #10-32 (M5) inox com arruela e porca sextavada
   */
  private static createMainStud(
    name: string,
    steelMat: THREE.Material
  ): THREE.Group {
    const g = new THREE.Group();
    g.name = name;

    const washer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0068, 0.0068, 0.0015, 16),
      steelMat
    );
    washer.rotation.x = Math.PI / 2;
    washer.position.z = 0.00075;
    g.add(washer);

    const nut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0054, 0.0054, 0.0046, 6),
      steelMat
    );
    nut.rotation.x = Math.PI / 2;
    nut.position.z = 0.0038;
    g.add(nut);

    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0025, 0.0025, 0.011, 14),
      steelMat
    );
    post.rotation.x = Math.PI / 2;
    post.position.z = 0.0062;
    g.add(post);

    return g;
  }

  /**
   * Cria fusível lâmina automotivo ATO/ATC horizontal
   */
  private static createBladeFuse(
    colorHex: number,
    metalMat: THREE.Material
  ): THREE.Group {
    const g = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.28,
      metalness: 0.05,
      transparent: true,
      opacity: 0.9,
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.0052, 0.0125), bodyMat);
    body.position.z = 0.00625;
    g.add(body);

    // Topo levemente ressaltado característico ATO/ATC
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.0194, 0.0040, 0.0020), bodyMat);
    lip.position.z = 0.0128;
    g.add(lip);

    // Pontas metálicas de contato / janela de inspeção
    const contactGeo = new THREE.BoxGeometry(0.0024, 0.0014, 0.006);
    [-0.0062, 0.0062].forEach((cx) => {
      const prong = new THREE.Mesh(contactGeo, metalMat);
      prong.position.set(cx, 0, 0.002);
      g.add(prong);
    });

    return g;
  }

  /**
   * Constrói o grupo 3D realista de uma Caixa de Fusíveis predefinida:
   * - `fuse_box_6way` (6 vias): 54 × 131 × 38.5 mm, 2 furos diagonais M4 (35 × 107 mm)
   * - `fuse_box_12way` (12 vias): 84 × 163 × 38.5 mm, 4 furos cantos M4 (63.5 × 139 mm) + barra negativa + bornes #10-32
   *
   * Convenção local:
   * - X: largura (centrada em 0)
   * - Y: altura (centrada em 0, +Y = topo com trava amarela)
   * - Z: profundidade exata 38.5 mm (-0.01925 = base traseira na parede, +0.01925 = frente da tampa)
   */
  static createFuseBoxMesh(presetIdOrWays?: string | number): THREE.Group {
    const preset = getFuseBoxPreset(presetIdOrWays);
    const is12Way = preset.id === 'fuse_box_12way';

    const w = preset.dimensionsMm.width / 1000;
    const h = preset.dimensionsMm.height / 1000;
    const d = preset.dimensionsMm.depth / 1000; // 0.0385 m exato
    const zBack = -d / 2;   // -0.01925
    const zFront = d / 2;   // +0.01925
    const housingD = 0.022;
    const zHousingFront = zBack + housingD; // +0.00275

    const g = new THREE.Group();
    g.name = is12Way ? 'FuseBox_12Way' : 'FuseBox_6Way';
    g.userData = {
      fuseBoxPresetId: preset.id,
      wayCount: preset.wayCount,
    };

    // Materiais PBR puros (sem dependência de document/canvas)
    const housingMat = new THREE.MeshStandardMaterial({
      color: 0x16181c,
      roughness: 0.55,
      metalness: 0.12,
    });
    const recessMat = new THREE.MeshStandardMaterial({
      color: 0x090b0e,
      roughness: 0.78,
      metalness: 0.05,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.9,
      roughness: 0.2,
    });
    const studMat = new THREE.MeshStandardMaterial({
      color: 0xdbe2ea,
      metalness: 0.92,
      roughness: 0.18,
    });
    const latchMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.35,
      metalness: 0.05,
    });
    const labelStripMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.45,
      metalness: 0.05,
    });
    const coverMat = new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      transparent: true,
      opacity: 0.34,
      roughness: 0.22,
      metalness: 0.02,
      depthWrite: false,
    });

    // 1. Carcaça principal preta fosca (PBT antichama)
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, housingD),
      housingMat
    );
    housing.name = 'FuseBoxHousing';
    housing.position.set(0, 0, zBack + housingD / 2);
    housing.castShadow = true;
    housing.receiveShadow = true;
    g.add(housing);

    // Ponte central moldada (suporte de encaixe da trava)
    const bridgeW = is12Way ? 0.020 : 0.022;
    const bridgeH = is12Way ? 0.026 : 0.016;
    const bridgeY = is12Way ? 0.043 : 0.052;
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(bridgeW, bridgeH, 0.005),
      housingMat
    );
    bridge.position.set(0, bridgeY, zHousingFront + 0.0025);
    g.add(bridge);

    const latchSlot = new THREE.Mesh(
      new THREE.BoxGeometry(0.009, 0.008, 0.002),
      recessMat
    );
    latchSlot.position.set(0, bridgeY + 0.002, zHousingFront + 0.0046);
    g.add(latchSlot);

    // 2. Furos de fixação M4 reais com cabeça inox rebaixada
    const holesGroup = new THREE.Group();
    holesGroup.name = 'MountingHoles';
    const holePositions: [number, number][] = is12Way
      ? [
          [-0.03175, 0.0695],
          [0.03175, 0.0695],
          [-0.03175, -0.0695],
          [0.03175, -0.0695],
        ]
      : [
          [-0.0175, 0.0535],
          [0.0175, -0.0535],
        ];
    const holeRimGeo = new THREE.CylinderGeometry(0.0044, 0.0044, 0.002, 16);
    holeRimGeo.rotateX(Math.PI / 2);
    const m4ScrewGeo = new THREE.CylinderGeometry(0.0026, 0.0026, 0.0022, 12);
    m4ScrewGeo.rotateX(Math.PI / 2);

    holePositions.forEach(([hx, hy]) => {
      const hole = new THREE.Mesh(holeRimGeo, recessMat);
      hole.position.set(hx, hy, zHousingFront + 0.0006);
      holesGroup.add(hole);

      const screw = new THREE.Mesh(m4ScrewGeo, steelMat);
      screw.userData.isScrew = true;
      screw.position.set(hx, hy, zHousingFront + 0.0009);
      holesGroup.add(screw);
    });
    g.add(holesGroup);

    // 3. Fusíveis lâmina ATO/ATC e parafusos terminais #8-32
    const fusesGroup = new THREE.Group();
    fusesGroup.name = 'BladeFuses';
    const screwsGroup = new THREE.Group();
    screwsGroup.name = 'TerminalScrews';

    const dividerFinGeo = new THREE.BoxGeometry(is12Way ? 0.013 : 0.012, 0.0022, 0.007);

    if (!is12Way) {
      // ── MODELO 6 VIAS (54 × 131 × 38.5 mm) ──
      const rowPitch = 0.015;
      const topRowY = 0.033;

      for (let row = 0; row < 6; row++) {
        const ry = topRowY - row * rowPitch;
        const fuse = this.createBladeFuse(ROW_FUSE_COLORS[row], steelMat);
        fuse.position.set(0, ry, zHousingFront);
        fusesGroup.add(fuse);

        // 6 parafusos #8-32 à esquerda + 6 à direita
        [-0.0195, 0.0195].forEach((sx) => {
          const ts = this.createTerminalScrew(steelMat, recessMat);
          ts.position.set(sx, ry, zHousingFront);
          screwsGroup.add(ts);
        });
      }

      // 7 divisórias isolantes por lado separando os bornes #8-32
      for (let i = 0; i <= 6; i++) {
        const fy = topRowY + rowPitch / 2 - i * rowPitch;
        [-0.0195, 0.0195].forEach((fx) => {
          const fin = new THREE.Mesh(dividerFinGeo, housingMat);
          fin.position.set(fx, fy, zHousingFront + 0.0035);
          g.add(fin);
        });
      }
    } else {
      // ── MODELO 12 VIAS c/ Barra Negativa (84 × 163 × 38.5 mm) ──
      const rowPitch = 0.013;
      const topRowY = 0.012;

      for (let row = 0; row < 6; row++) {
        const ry = topRowY - row * rowPitch;
        // 2 colunas × 6 linhas = 12 fusíveis
        [-0.0125, 0.0125].forEach((fx) => {
          const fuse = this.createBladeFuse(ROW_FUSE_COLORS[row], steelMat);
          fuse.position.set(fx, ry, zHousingFront);
          fusesGroup.add(fuse);
        });

        // 6 parafusos de saída externos à esquerda + 6 à direita
        [-0.0335, 0.0335].forEach((sx) => {
          const ts = this.createTerminalScrew(steelMat, recessMat);
          ts.position.set(sx, ry, zHousingFront);
          screwsGroup.add(ts);
        });
      }

      // 7 divisórias isolantes por lado separando as saídas #8-32
      for (let i = 0; i <= 6; i++) {
        const fy = topRowY + rowPitch / 2 - i * rowPitch;
        [-0.0335, 0.0335].forEach((fx) => {
          const fin = new THREE.Mesh(dividerFinGeo, housingMat);
          fin.position.set(fx, fy, zHousingFront + 0.0035);
          g.add(fin);
        });
      }

      // Banco superior de barramento negativo comum (2 bancos × 2 cols × 3 rows = 12 parafusos)
      const negBusGroup = new THREE.Group();
      negBusGroup.name = 'NegativeBusBank';

      [-0.0245, 0.0245].forEach((px) => {
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(0.021, 0.029, 0.0018),
          steelMat
        );
        plate.position.set(px, 0.043, zHousingFront + 0.0009);
        negBusGroup.add(plate);
      });

      const negCols = [-0.031, -0.018, 0.018, 0.031];
      const negRows = [0.053, 0.043, 0.033];
      negCols.forEach((nx) => {
        negRows.forEach((ny) => {
          const ts = this.createTerminalScrew(steelMat, recessMat);
          ts.position.set(nx, ny, zHousingFront + 0.0018);
          negBusGroup.add(ts);
        });
      });
      screwsGroup.add(negBusGroup);

      // 4. Prisioneiros principais #10-32 (Negativo superior / Positivo inferior)
      const studsGroup = new THREE.Group();
      studsGroup.name = 'MainStuds';

      const negStud = this.createMainStud('NegativeMainStud', studMat);
      negStud.position.set(0, 0.070, zHousingFront + 0.0022);
      studsGroup.add(negStud);

      const posStud = this.createMainStud('PositiveMainStud', studMat);
      posStud.position.set(0, -0.070, zHousingFront + 0.0022);
      studsGroup.add(posStud);

      // Marcações rebaixadas (−) no topo e (+) na base flanqueando os prisioneiros
      [-0.017, 0.017].forEach((mx) => {
        const negSquare = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.009, 0.0012), recessMat);
        negSquare.position.set(mx, 0.070, zHousingFront + 0.0006);
        studsGroup.add(negSquare);
        const minusBar = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.0014, 0.0016), steelMat);
        minusBar.position.set(mx, 0.070, zHousingFront + 0.0008);
        studsGroup.add(minusBar);

        const posSquare = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.009, 0.0012), recessMat);
        posSquare.position.set(mx, -0.070, zHousingFront + 0.0006);
        studsGroup.add(posSquare);
        const plusH = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.0014, 0.0016), steelMat);
        plusH.position.set(mx, -0.070, zHousingFront + 0.0008);
        studsGroup.add(plusH);
        const plusV = new THREE.Mesh(new THREE.BoxGeometry(0.0014, 0.0055, 0.0016), steelMat);
        plusV.position.set(mx, -0.070, zHousingFront + 0.0008);
        studsGroup.add(plusV);
      });

      g.add(studsGroup);
    }

    g.add(fusesGroup);
    g.add(screwsGroup);

    // 5. Tampa protetora em policarbonato translúcido fosco + trava amarela de pressão
    const coverGroup = new THREE.Group();
    coverGroup.name = 'TranslucentCover';

    const coverD = d - housingD; // 0.0165 m -> frente exata em zFront (+0.01925)
    const coverW = w - 0.002;
    const coverH = h - 0.002;

    const coverShell = new THREE.Mesh(
      new THREE.BoxGeometry(coverW, coverH, coverD),
      coverMat
    );
    coverShell.position.set(0, 0, zHousingFront + coverD / 2);
    coverGroup.add(coverShell);

    // Trava amarela de pressão no topo da tampa
    const latch = new THREE.Mesh(
      new THREE.BoxGeometry(is12Way ? 0.016 : 0.013, is12Way ? 0.018 : 0.016, 0.005),
      latchMat
    );
    latch.name = 'YellowPushLatch';
    latch.position.set(0, h / 2 - 0.011, zFront - 0.0025);
    coverGroup.add(latch);

    // Faixas escuras sutis de etiqueta ("DC SUB PANEL" / "FUSE BOX") na face frontal da tampa
    if (is12Way) {
      const topLabel = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, 0.007, 0.0008),
        labelStripMat
      );
      topLabel.position.set(0, 0.043, zFront - 0.0004);
      coverGroup.add(topLabel);

      const botLabel = new THREE.Mesh(
        new THREE.BoxGeometry(0.030, 0.006, 0.0008),
        labelStripMat
      );
      botLabel.position.set(0, -0.064, zFront - 0.0004);
      coverGroup.add(botLabel);
    } else {
      const sideLabel = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.006, 0.0008),
        labelStripMat
      );
      sideLabel.position.set(0, -0.056, zFront - 0.0004);
      coverGroup.add(sideLabel);
    }

    g.add(coverGroup);

    return g;
  }
}
