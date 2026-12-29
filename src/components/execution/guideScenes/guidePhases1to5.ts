import * as THREE from 'three';
import {
  addStepOutline,
  buildDobloShell,
  buildRoofRackGroup,
  buildSolarPanelsGroup,
  GuideSceneContext,
} from './guideSceneTypes';

export function buildGuidePhase1to5(ctx: GuideSceneContext, stepId: string): THREE.Group | null {
  const { vanW, woodMat, darkWoodMat, steelMat, accentMat, amberMat, greenMat, redMat, rubberMat, waterMat, insulationMat } = ctx;

  // FASE 1: Preparação, Desmontagem & Documentação
  if (stepId === 'phase-1-prep-intro' || stepId === 'p1-docs') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    const wire = new THREE.Mesh(
      new THREE.BoxGeometry(vanW + 0.14, 1.85, 4.35),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true, transparent: true, opacity: 0.42 })
    );
    wire.position.set(0, 0.15, 0.05);
    g.add(wire);
    return g;
  }

  if (stepId === 'p1-strip') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    // Bancos traseiros e cintos destacados em âmbar/vermelho saindo para cima
    for (let i = 0; i < 2; i++) {
      const seat = new THREE.Group();
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.52), amberMat);
      addStepOutline(cushion, '#fde68a', 0.95);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.62, 0.12), amberMat);
      back.position.set(0, 0.34, -0.22);
      addStepOutline(back, '#fde68a', 0.95);
      // Cinto / faixa de remoção em vermelho
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.64, 0.14), redMat);
      belt.position.set(i === 0 ? -0.2 : 0.2, 0.34, -0.22);
      // Seta indicativa de remoção para cima
      const arrowStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 10), redMat);
      arrowStem.position.set(0, 0.85, 0);
      const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 12), redMat);
      arrowHead.position.set(0, 1.02, 0);
      seat.add(cushion, back, belt, arrowStem, arrowHead);
      seat.position.set((i - 0.5) * 0.72, 0.1, -0.5);
      seat.userData.animType = 'pressTop';
      seat.userData.baseY = 0.02;
      seat.userData.floatIdx = i;
      g.add(seat);
    }
    return g;
  }

  if (stepId === 'p1-rust') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    const floor = new THREE.Mesh(new THREE.BoxGeometry(vanW - 0.15, 0.04, 2.55), steelMat);
    floor.position.set(0, -0.32, -0.55);
    g.add(floor);
    const spots: Array<[number, number]> = [
      [-0.55, -1.2],
      [0.55, -1.2],
      [-0.45, 0.1],
      [0.45, 0.1],
    ];
    for (const [sx, sz] of spots) {
      const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 16), amberMat);
      spot.position.set(sx, -0.28, sz);
      spot.userData.animType = 'pulse';
      g.add(spot);
    }
    return g;
  }

  if (stepId === 'p1-measure') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    const barL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 2.65), accentMat);
    barL.position.set(vanW / 2 + 0.12, -0.25, -0.55);
    const barW = new THREE.Mesh(new THREE.BoxGeometry(vanW - 0.1, 0.03, 0.03), accentMat);
    barW.position.set(0, -0.25, -1.95);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.32, 0.03), accentMat);
    barH.position.set(-vanW / 2 - 0.12, 0.25, -0.55);
    barL.userData.animType = 'pulse';
    barW.userData.animType = 'pulse';
    barH.userData.animType = 'pulse';
    g.add(barL, barW, barH);
    return g;
  }

  // FASE 2: Isolamento Térmico, Acústico & Assoalho
  if (stepId === 'phase-2-insulation-intro' || stepId === 'p2-sound' || stepId === 'p2-sound-deadening') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    const panels: Array<{ pos: [number, number, number]; size: [number, number, number] }> = [
      { pos: [-vanW / 2 + 0.06, 0.25, -0.55], size: [0.025, 0.85, 2.2] },
      { pos: [vanW / 2 - 0.06, 0.25, -0.55], size: [0.025, 0.85, 2.2] },
      { pos: [0, 0.88, -0.55], size: [vanW - 0.2, 0.025, 2.2] },
    ];
    panels.forEach((p, idx) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...p.size), accentMat);
      addStepOutline(m, '#bae6fd', 0.9);
      m.position.set(...p.pos);
      m.userData.animType = 'float';
      m.userData.baseY = p.pos[1];
      m.userData.floatIdx = idx;
      g.add(m);
    });
    return g;
  }

  if (stepId === 'p2-thermal') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    for (let i = 0; i < 3; i++) {
      const foam = new THREE.Mesh(new THREE.BoxGeometry(vanW - 0.24, 0.035, 0.72), insulationMat);
      addStepOutline(foam, '#fef08a', 0.9);
      foam.position.set(0, 0.85, -1.35 + i * 0.8);
      foam.userData.animType = 'float';
      foam.userData.baseY = 0.85;
      foam.userData.floatIdx = i;
      g.add(foam);
    }
    return g;
  }

  if (stepId === 'p2-subfloor') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    for (let i = 0; i < 4; i++) {
      const batten = new THREE.Mesh(new THREE.BoxGeometry(vanW - 0.18, 0.03, 0.05), darkWoodMat);
      batten.position.set(0, -0.34, -1.55 + i * 0.65);
      g.add(batten);
    }
    const ply = new THREE.Mesh(new THREE.BoxGeometry(vanW - 0.16, 0.025, 2.5), woodMat);
    ply.position.set(0, -0.1, -0.55);
    ply.userData.animType = 'pressTop';
    ply.userData.baseY = -0.3;
    g.add(ply);
    return g;
  }

  if (stepId === 'p2-vinyl') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    const ply = new THREE.Mesh(new THREE.BoxGeometry(vanW - 0.16, 0.025, 2.5), woodMat);
    ply.position.set(0, -0.3, -0.55);
    g.add(ply);
    const vinyl = new THREE.Mesh(new THREE.BoxGeometry(vanW - 0.18, 0.012, 2.48), darkWoodMat);
    vinyl.position.set(0, -0.05, -0.55);
    vinyl.userData.animType = 'pressTop';
    vinyl.userData.baseY = -0.27;
    g.add(vinyl);
    return g;
  }

  // FASE 3: Pré-Cabeamento & Infraestrutura Embutida
  if (stepId === 'phase-3-roughin-intro' || stepId === 'p3-conduits') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    for (const xs of [-1, 1]) {
      const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.45, 12), amberMat);
      conduit.rotation.x = Math.PI / 2;
      conduit.position.set(xs * (vanW / 2 - 0.14), 0.78, -0.55);
      conduit.userData.animType = 'pulse';
      g.add(conduit);
    }
    return g;
  }

  if (stepId === 'p3-b2b-cable') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 3.25, 12), redMat);
    cable.rotation.x = Math.PI / 2;
    cable.position.set(-0.42, -0.24, 0.1);
    cable.userData.animType = 'pulse';
    g.add(cable);
    return g;
  }

  if (stepId === 'p3-solar-entry') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    const gland = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.18), accentMat);
    gland.position.set(0.35, 1.05, -0.8);
    gland.userData.animType = 'float';
    gland.userData.baseY = 0.98;
    g.add(gland);
    return g;
  }

  if (stepId === 'p3-plumbing-rough') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    const hoses: Array<{ x: number; mat: THREE.Material }> = [
      { x: -0.55, mat: waterMat },
      { x: -0.46, mat: redMat },
      { x: -0.37, mat: steelMat },
    ];
    hoses.forEach((h, idx) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.1, 12), h.mat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(h.x, -0.22, -0.65);
      pipe.userData.animType = 'float';
      pipe.userData.baseY = -0.22;
      pipe.userData.floatIdx = idx;
      g.add(pipe);
    });
    return g;
  }

  // FASE 4: Teto Externo: Rack Solar, Baú, Toldo & Clima
  if (stepId === 'phase-4-roof-intro') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, false));
    const rack = buildRoofRackGroup(ctx);
    rack.position.set(0, 1.0, -0.55);
    const panels = buildSolarPanelsGroup(ctx);
    panels.position.set(0, 1.05, -0.55);
    g.add(rack, panels);
    return g;
  }

  if (stepId === 'p4-rack-fab') {
    const g = new THREE.Group();
    const rack = buildRoofRackGroup(ctx);
    rack.position.set(0, 0.15, 0);
    rack.userData.animType = 'float';
    rack.userData.baseY = 0.15;
    g.add(rack);
    return g;
  }

  if (stepId === 'p4-rack-mount') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, false));
    const rack = buildRoofRackGroup(ctx);
    rack.position.set(0, 1.32, -0.55);
    rack.userData.animType = 'pressTop';
    rack.userData.baseY = 1.0;
    g.add(rack);
    return g;
  }

  if (stepId === 'p4-panels') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, false));
    const rack = buildRoofRackGroup(ctx);
    rack.position.set(0, 1.0, -0.55);
    g.add(rack);
    const panels = buildSolarPanelsGroup(ctx);
    panels.position.set(0, 1.35, -0.55);
    panels.userData.animType = 'pressTop';
    panels.userData.baseY = 1.05;
    g.add(panels);
    return g;
  }

  if (stepId === 'p4-water-roof') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, false));
    const rack = buildRoofRackGroup(ctx);
    rack.position.set(0, 1.0, -0.55);
    g.add(rack);
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 1.1), waterMat);
    tank.position.set(-0.4, 1.35, -0.8);
    tank.userData.animType = 'pressTop';
    tank.userData.baseY = 1.13;
    g.add(tank);
    return g;
  }

  if (stepId === 'p4-cargobox') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, false));
    const rack = buildRoofRackGroup(ctx);
    rack.position.set(0, 1.0, -0.55);
    g.add(rack);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.36, 1.35), rubberMat);
    box.position.set(0, 1.48, -0.55);
    box.userData.animType = 'pressTop';
    box.userData.baseY = 1.22;
    g.add(box);
    return g;
  }

  if (stepId === 'p4-awning') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, false));
    const rack = buildRoofRackGroup(ctx);
    rack.position.set(0, 1.0, -0.55);
    g.add(rack);
    const awningBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.2), amberMat);
    awningBody.position.set(-vanW / 2 - 0.05, 1.02, -0.55);
    g.add(awningBody);
    const canvasPivot = new THREE.Group();
    canvasPivot.position.set(-vanW / 2 - 0.05, 1.02, -0.55);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.02, 2.1), amberMat);
    canopy.position.set(-0.7, 0, 0);
    canvasPivot.add(canopy);
    canvasPivot.userData.animType = 'foldLeg';
    canvasPivot.userData.xSign = 1;
    g.add(canvasPivot);
    return g;
  }

  if (stepId === 'p4-ac') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, false));
    const ac = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.72), accentMat);
    ac.position.set(0, 1.35, -0.2);
    ac.userData.animType = 'pressTop';
    ac.userData.baseY = 1.05;
    g.add(ac);
    return g;
  }

  // FASE 5: Forração de Teto, Paredes & Iluminação
  if (stepId === 'phase-5-cladding-intro' || stepId === 'p5-ceiling') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(vanW - 0.22, 0.02, 2.35), woodMat);
    ceiling.position.set(0, 0.72, -0.55);
    ceiling.userData.animType = 'pressTop';
    ceiling.userData.baseY = 0.88;
    g.add(ceiling);
    return g;
  }

  if (stepId === 'p5-walls') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    for (const [idx, xs] of [[-1], [1]].entries()) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.15, 2.35), woodMat);
      wall.position.set(xs[0] * (vanW / 2 - 0.09), 0.25, -0.55);
      wall.userData.animType = 'float';
      wall.userData.baseY = 0.25;
      wall.userData.floatIdx = idx;
      g.add(wall);
    }
    return g;
  }

  if (stepId === 'p5-lights') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(vanW - 0.22, 0.02, 2.35), woodMat);
    ceiling.position.set(0, 0.88, -0.55);
    g.add(ceiling);
    for (const z of [-1.25, -0.55, 0.15]) {
      for (const x of [-0.35, 0.35]) {
        const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 16), greenMat);
        spot.position.set(x, 0.86, z);
        spot.userData.animType = 'pulse';
        g.add(spot);
      }
    }
    return g;
  }

  return null;
}
