import * as THREE from 'three';
import { getBusbarPreset } from '../../data/busbarPresets';

export class BusbarBuilder {
  /**
   * Cria forma stadium (retângulo com pontas semicirculares) extrudida em Z (espessura = depth)
   */
  private static createStadiumMesh(
    width: number,
    height: number,
    depth: number,
    mat: THREE.Material
  ): THREE.Group {
    const g = new THREE.Group();
    const r = height / 2;
    const straightW = Math.max(0.001, width - height);

    const center = new THREE.Mesh(
      new THREE.BoxGeometry(straightW, height, depth),
      mat
    );
    center.castShadow = true;
    center.receiveShadow = true;
    g.add(center);

    const endGeo = new THREE.CylinderGeometry(r, r, depth, 20);
    endGeo.rotateX(Math.PI / 2);
    [-straightW / 2, straightW / 2].forEach((ex) => {
      const cap = new THREE.Mesh(endGeo, mat);
      cap.position.x = ex;
      cap.castShadow = true;
      cap.receiveShadow = true;
      g.add(cap);
    });

    return g;
  }

  /**
   * Cria furo escareado de fixação com parafuso inox opcional (userData.isScrew = true)
   */
  private static createMountingHole(
    holeRadius: number,
    depth: number,
    recessMat: THREE.Material,
    screwMat: THREE.Material,
    withScrew = true
  ): THREE.Group {
    const g = new THREE.Group();

    const hole = new THREE.Mesh(
      new THREE.CylinderGeometry(holeRadius, holeRadius, depth, 16),
      recessMat
    );
    hole.rotation.x = Math.PI / 2;
    g.add(hole);

    if (withScrew) {
      const head = new THREE.Mesh(
        new THREE.CylinderGeometry(holeRadius * 0.72, holeRadius * 0.72, 0.0022, 14),
        screwMat
      );
      head.rotation.x = Math.PI / 2;
      head.position.z = depth / 2 + 0.0005;
      head.userData.isScrew = true;
      g.add(head);

      const slot = new THREE.Mesh(
        new THREE.BoxGeometry(holeRadius * 0.9, 0.0008, 0.0006),
        recessMat
      );
      slot.position.z = depth / 2 + 0.0017;
      slot.userData.isScrew = true;
      g.add(slot);
    }

    return g;
  }

  /**
   * Cria parafuso M4 Phillips cabeça panela com arruela estrela cativa
   */
  private static createM4TerminalScrew(
    steelMat: THREE.Material,
    recessMat: THREE.Material
  ): THREE.Group {
    const g = new THREE.Group();

    const washer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0044, 0.0044, 0.0012, 14),
      steelMat
    );
    washer.rotation.x = Math.PI / 2;
    washer.position.z = 0.0006;
    g.add(washer);

    const head = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0035, 0.0037, 0.0030, 14),
      steelMat
    );
    head.rotation.x = Math.PI / 2;
    head.position.z = 0.0027;
    g.add(head);

    const slotH = new THREE.Mesh(new THREE.BoxGeometry(0.0042, 0.0009, 0.0006), recessMat);
    slotH.position.z = 0.0042;
    g.add(slotH);
    const slotV = new THREE.Mesh(new THREE.BoxGeometry(0.0009, 0.0042, 0.0006), recessMat);
    slotV.position.z = 0.0042;
    g.add(slotV);

    return g;
  }

  /**
   * Constrói o grupo 3D realista de um Barramento predefinido:
   * - `busbar_hd_6m8`: Heavy Duty 6× M8 (170 × 32 × 43 mm, 250A)
   * - `busbar_hd_4m8`: Heavy Duty 4× M8 (138 × 32 × 43 mm, 250A)
   * - `busbar_combo_2m6_6m4`: Híbrido 2× M6 + 6× M4 (148 × 28 × 38 mm, 150A)
   * - `busbar_single_m8`: Borne de Junção 1× M8 (45 × 43 × 45 mm, 250A)
   *
   * Convenção local:
   * - X: largura (centrada em 0)
   * - Y: altura (centrada em 0)
   * - Z: profundidade exata (-d/2 = face traseira na parede, +d/2 = topo das porcas/bornes)
   */
  static createBusbarMesh(
    isPositive: boolean,
    presetOrOpts?: string | { presetId?: string; termCount?: number; studSize?: string }
  ): THREE.Group {
    const preset = getBusbarPreset(presetOrOpts);
    const w = preset.dimensionsMm.width / 1000;
    const h = preset.dimensionsMm.height / 1000;
    const d = preset.dimensionsMm.depth / 1000;
    const zBack = -d / 2;
    const zFront = d / 2;

    const g = new THREE.Group();
    const polPrefix = isPositive ? 'BusbarPos' : 'BusbarNeg';
    const suffix =
      preset.id === 'busbar_hd_6m8'
        ? 'HD_6M8'
        : preset.id === 'busbar_hd_4m8'
          ? 'HD_4M8'
          : preset.id === 'busbar_combo_2m6_6m4'
            ? 'Combo_2M6_6M4'
            : 'Single_M8';
    g.name = `${polPrefix}_${suffix}`;
    g.userData = {
      busbarPresetId: preset.id,
      isPositive,
    };

    // Materiais PBR puros (compatíveis com Node/Vitest sem canvas)
    const baseMat = new THREE.MeshStandardMaterial({
      color: isPositive ? 0xdc2626 : 0x181a1e,
      roughness: isPositive ? 0.45 : 0.50,
      metalness: 0.08,
    });
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0, // cobre estanhado / niquelado brilhante
      metalness: 0.92,
      roughness: 0.16,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xdbe2ea, // aço inox escovado
      metalness: 0.92,
      roughness: 0.18,
    });
    const recessMat = new THREE.MeshStandardMaterial({
      color: 0x090b0e,
      roughness: 0.78,
      metalness: 0.05,
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x111317,
      roughness: 0.82,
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

    // ────────────────────────────────────────────────────────────
    // 1. HEAVY DUTY STUDS (6× M8 ou 4× M8 — Fotos 1, 2 e 3)
    // ────────────────────────────────────────────────────────────
    if (preset.style === 'heavy_duty_studs') {
      const baseH = 0.010;
      const plinthH = 0.004;
      const plateH = 0.004;
      const plateW = w - 0.044;
      const plateY = 0.020;

      const baseGroup = new THREE.Group();
      baseGroup.name = 'BusbarBase';

      const stadiumBase = this.createStadiumMesh(w, h, baseH, baseMat);
      stadiumBase.position.z = zBack + baseH / 2; // -0.0215 .. -0.0115
      baseGroup.add(stadiumBase);

      // 2 furos escareados nas pontas arredondadas com parafusos inox
      const holeOffset = preset.mountingHoleSpacingMm / 2000;
      [-holeOffset, holeOffset].forEach((hx) => {
        const hole = this.createMountingHole(0.0052, baseH + 0.0006, recessMat, steelMat, true);
        hole.position.set(hx, 0, zBack + baseH / 2);
        baseGroup.add(hole);
      });

      // Plinto interno elevado sob a barra condutora
      const plinth = this.createStadiumMesh(plateW + 0.006, plateY + 0.004, plinthH, baseMat);
      plinth.position.z = zBack + baseH + plinthH / 2; // -0.0115 .. -0.0075
      baseGroup.add(plinth);
      g.add(baseGroup);

      // Placa condutora em cobre estanhado
      const plateGroup = this.createStadiumMesh(plateW, plateY, plateH, copperMat);
      plateGroup.name = 'CopperBusPlate';
      plateGroup.position.z = zBack + baseH + plinthH + plateH / 2; // -0.0075 .. -0.0035
      g.add(plateGroup);

      // Prisioneiros M8 em aço inox com porca flangeada e arruela integrada
      const zPlateTop = zBack + baseH + plinthH + plateH; // -0.0035
      const studCount = preset.studCount;
      const studSpan = plateW - 0.022;
      const studPitch = studCount > 1 ? studSpan / (studCount - 1) : 0;
      const startX = -studSpan / 2;
      const studsGroup = new THREE.Group();
      studsGroup.name = 'BusbarStuds';

      for (let i = 0; i < studCount; i++) {
        const sx = startX + i * studPitch;
        const stud = new THREE.Group();
        stud.position.set(sx, 0, zPlateTop);

        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.004, 0.004, 0.020, 14),
          steelMat
        );
        post.rotation.x = Math.PI / 2;
        post.position.z = 0.010; // -0.0035 .. +0.0165
        stud.add(post);

        const flangeWasher = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0092, 0.0092, 0.0018, 16),
          steelMat
        );
        flangeWasher.rotation.x = Math.PI / 2;
        flangeWasher.position.z = 0.0009;
        stud.add(flangeWasher);

        const hexNut = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0072, 0.0072, 0.0068, 6),
          steelMat
        );
        hexNut.rotation.x = Math.PI / 2;
        hexNut.position.z = 0.0052;
        stud.add(hexNut);

        studsGroup.add(stud);
      }
      g.add(studsGroup);

      // Tampa translúcida em policarbonato (deixa vãos laterais p/ cabos) + 2 porcas pretas de borracha
      const coverGroup = new THREE.Group();
      coverGroup.name = 'PolycarbonateCover';
      const coverZBottom = 0.001;
      const coverZTop = zFront - 0.002; // +0.0195
      const coverH = coverZTop - coverZBottom;
      const coverShell = this.createStadiumMesh(plateW + 0.004, plateY + 0.004, coverH, coverMat);
      coverShell.position.z = coverZBottom + coverH / 2;
      coverGroup.add(coverShell);

      // 2 porcas cilíndricas de borracha preta sobre os prisioneiros das pontas (topo exato = zFront)
      const nutsGroup = new THREE.Group();
      nutsGroup.name = 'InsulatedRubberNuts';
      const outerX = studSpan / 2;
      [-outerX, outerX].forEach((nx) => {
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0072, 0.0072, 0.006, 16),
          rubberMat
        );
        cap.rotation.x = Math.PI / 2;
        cap.position.set(nx, 0, zFront - 0.003); // topo exato em +0.0215
        nutsGroup.add(cap);
      });
      coverGroup.add(nutsGroup);
      g.add(coverGroup);

      return g;
    }

    // ────────────────────────────────────────────────────────────
    // 2. HYBRID STUD + SCREW (2× M6 + 6× M4 — Foto 4)
    // ────────────────────────────────────────────────────────────
    if (preset.style === 'hybrid_stud_screw') {
      const baseH = 0.009;
      const cradleH = 0.005;
      const plateH = 0.0032;

      const baseGroup = new THREE.Group();
      baseGroup.name = 'BusbarBase';

      const rectBase = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, baseH),
        baseMat
      );
      rectBase.position.z = zBack + baseH / 2; // -0.019 .. -0.010
      rectBase.castShadow = true;
      rectBase.receiveShadow = true;
      baseGroup.add(rectBase);

      // 2 furos de fixação nas extremidades com parafusos pretos
      const holeOffset = preset.mountingHoleSpacingMm / 2000;
      [-holeOffset, holeOffset].forEach((hx) => {
        const hole = this.createMountingHole(0.0044, baseH + 0.0006, recessMat, rubberMat, true);
        hole.position.set(hx, 0, zBack + baseH / 2);
        baseGroup.add(hole);
      });

      // Berço interno elevado em nylon
      const cradle = new THREE.Mesh(
        new THREE.BoxGeometry(0.114, 0.022, cradleH),
        baseMat
      );
      cradle.position.z = zBack + baseH + cradleH / 2; // -0.010 .. -0.005
      cradle.castShadow = true;
      baseGroup.add(cradle);
      g.add(baseGroup);

      // Tira condutora de cobre estanhado
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.114, 0.015, plateH),
        copperMat
      );
      plate.name = 'CopperBusPlate';
      plate.position.z = zBack + baseH + cradleH + plateH / 2; // -0.005 .. -0.0018
      g.add(plate);

      const zPlateTop = zBack + baseH + cradleH + plateH; // -0.0018

      // 2 prisioneiros M6 externos
      const studsGroup = new THREE.Group();
      studsGroup.name = 'BusbarStuds';
      [-0.049, 0.049].forEach((sx) => {
        const stud = new THREE.Group();
        stud.position.set(sx, 0, zPlateTop);

        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.003, 0.003, 0.0173, 14),
          steelMat
        );
        post.rotation.x = Math.PI / 2;
        post.position.z = 0.00865; // -0.0018 .. +0.0155
        stud.add(post);

        const washer = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0068, 0.0068, 0.0014, 14),
          steelMat
        );
        washer.rotation.x = Math.PI / 2;
        washer.position.z = 0.0007;
        stud.add(washer);

        const nut = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0058, 0.0058, 0.005, 6),
          steelMat
        );
        nut.rotation.x = Math.PI / 2;
        nut.position.z = 0.0039;
        stud.add(nut);

        studsGroup.add(stud);
      });
      g.add(studsGroup);

      // 6 parafusos M4 internos cabeça panela Phillips
      const screwsGroup = new THREE.Group();
      screwsGroup.name = 'BusbarScrews';
      for (let i = 0; i < 6; i++) {
        const sx = -0.0325 + i * 0.013;
        const sc = this.createM4TerminalScrew(steelMat, recessMat);
        sc.position.set(sx, 0, zPlateTop);
        screwsGroup.add(sc);
      }
      g.add(screwsGroup);

      // Tampa acrílica transparente + 2 porcas cegas (acorn) pretas nos prisioneiros M6
      const coverGroup = new THREE.Group();
      coverGroup.name = 'PolycarbonateCover';
      const coverShell = new THREE.Mesh(
        new THREE.BoxGeometry(0.118, 0.024, 0.0145),
        coverMat
      );
      coverShell.position.z = 0.001 + 0.0145 / 2; // +0.001 .. +0.0155
      coverGroup.add(coverShell);

      const acornGroup = new THREE.Group();
      acornGroup.name = 'AcornCapNuts';
      [-0.049, 0.049].forEach((ax) => {
        const collar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0062, 0.0062, 0.0035, 6),
          rubberMat
        );
        collar.rotation.x = Math.PI / 2;
        collar.position.set(ax, 0, 0.0145);
        acornGroup.add(collar);

        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.0046, 12, 10),
          rubberMat
        );
        dome.scale.set(1, 1, 0.9);
        dome.position.set(ax, 0, zFront - 0.00414); // topo ~+0.019 exact
        acornGroup.add(dome);
      });
      coverGroup.add(acornGroup);
      g.add(coverGroup);

      return g;
    }

    // ────────────────────────────────────────────────────────────
    // 3. SINGLE POST (Borne 1× M8 — Foto 5)
    // ────────────────────────────────────────────────────────────
    const mainBlockH = 0.017;
    const earH = 0.010;
    const baseGroup = new THREE.Group();
    baseGroup.name = 'BusbarBase';

    // Corpo principal stadium (45 × 24 × 17 mm)
    const mainStadium = this.createStadiumMesh(w, 0.024, mainBlockH, baseMat);
    mainStadium.position.z = zBack + mainBlockH / 2; // -0.0225 .. -0.0055
    baseGroup.add(mainStadium);

    // 2 furos passantes de alívio nas pontas (±15.5 mm em X)
    [-0.0155, 0.0155].forEach((hx) => {
      const relief = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0038, 0.0038, mainBlockH + 0.0008, 16),
        recessMat
      );
      relief.rotation.x = Math.PI / 2;
      relief.position.set(hx, 0, zBack + mainBlockH / 2);
      baseGroup.add(relief);
    });

    // Abas perpendiculares de fixação (18 × 43 × 10 mm) com 2 parafusos inox
    const earBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, h - 0.018, earH),
      baseMat
    );
    earBody.position.z = zBack + earH / 2;
    earBody.castShadow = true;
    earBody.receiveShadow = true;
    baseGroup.add(earBody);

    const earCapGeo = new THREE.CylinderGeometry(0.009, 0.009, earH, 18);
    earCapGeo.rotateX(Math.PI / 2);
    const holeOffsetY = preset.mountingHoleSpacingMm / 2000; // ±0.0155
    [-1, 1].forEach((dir) => {
      const earCap = new THREE.Mesh(earCapGeo, baseMat);
      earCap.position.set(0, dir * (h / 2 - 0.009), zBack + earH / 2);
      earCap.castShadow = true;
      baseGroup.add(earCap);

      const earHole = this.createMountingHole(0.0036, earH + 0.0006, recessMat, steelMat, true);
      earHole.position.set(0, dir * holeOffsetY, zBack + earH / 2);
      baseGroup.add(earHole);
    });
    g.add(baseGroup);

    // 1 prisioneiro central pesado M8/M10 com dupla porca + arruela de pressão (z: -0.0055 .. +0.0225)
    const studsGroup = new THREE.Group();
    studsGroup.name = 'BusbarStuds';
    const zBlockTop = zBack + mainBlockH; // -0.0055
    const postH = zFront - zBlockTop;     // 0.028

    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0045, 0.0045, postH, 16),
      steelMat
    );
    post.rotation.x = Math.PI / 2;
    post.position.z = zBlockTop + postH / 2; // topo exato em +0.0225
    studsGroup.add(post);

    const lowerNut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0085, 0.0085, 0.0068, 6),
      steelMat
    );
    lowerNut.rotation.x = Math.PI / 2;
    lowerNut.position.z = zBlockTop + 0.0034;
    studsGroup.add(lowerNut);

    const lockWasher = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0088, 0.0088, 0.0020, 16),
      steelMat
    );
    lockWasher.rotation.x = Math.PI / 2;
    lockWasher.position.z = zBlockTop + 0.0080;
    studsGroup.add(lockWasher);

    const upperNut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0085, 0.0085, 0.0068, 6),
      steelMat
    );
    upperNut.rotation.x = Math.PI / 2;
    upperNut.position.z = zBlockTop + 0.0126;
    studsGroup.add(upperNut);

    g.add(studsGroup);

    return g;
  }
}
