import * as THREE from 'three';
import {
  buildDobloShell,
  buildRoofRackGroup,
  buildSolarPanelsGroup,
  GuideSceneContext,
} from './guideSceneTypes';

export function buildGuidePhase6to9(ctx: GuideSceneContext, stepId: string): THREE.Group | null {
  const { vanW, woodMat, darkWoodMat, steelMat, accentMat, amberMat, greenMat, redMat, rubberMat, waterMat } = ctx;

  // FASE 6: Marcenaria & Módulos Internos
  if (stepId.startsWith('p6-mod-')) {
    const modId = stepId.slice('p6-mod-'.length);
    const boxes = ctx.snapshot.internalBoxes ?? [];
    const targetIdx = Math.max(0, boxes.findIndex((b) => b.id === modId));
    const targetBox = boxes[targetIdx];
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));

    const cols = 3;
    const rows = 2;
    const cargoW = 1.26;
    const cargoL = 1.76;
    const cellW = cargoW / cols;
    const cellL = cargoL / rows;

    boxes.forEach((b, idx) => {
      const isTarget = b.id === modId || (!targetBox && idx === 0);
      const col = typeof b.colStart === 'number' ? b.colStart : idx % cols;
      const row = typeof b.rowStart === 'number' ? b.rowStart : Math.floor(idx / cols) % rows;
      const colSpan = Math.max(1, b.colSpan ?? 1);
      const rowSpan = Math.max(1, b.rowSpan ?? 1);

      const boxW = Math.min(cargoW, colSpan * cellW);
      const boxL = Math.min(cargoL, rowSpan * cellL);
      const boxH = Math.max(0.24, Math.min(0.75, (b.heightMm ?? 420) / 1000));

      const x = cargoW / 2 - (col + colSpan / 2) * cellW + (b.offsetXMm ?? 0) / 1000;
      const z = 0.52 - (row + rowSpan / 2) * cellL + (b.offsetZMm ?? 0) / 1000;
      const y = -0.38 + boxH / 2;

      const mat = isTarget ? accentMat : ctx.glassBodyMat;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(boxW, boxH, boxL), mat);
      mesh.position.set(x, y, z);
      if (isTarget) {
        mesh.userData.animType = 'float';
        mesh.userData.baseY = y;
        mesh.userData.floatIdx = 0;
      }
      g.add(mesh);
    });
    return g;
  }

  if (stepId === 'phase-6-carpentry-intro' || stepId === 'p6-assemble-boxes') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    const modules: Array<{ pos: [number, number, number]; size: [number, number, number] }> = [
      { pos: [-0.46, 0.02, -0.85], size: [0.55, 0.65, 1.45] },
      { pos: [0.46, 0.02, -0.95], size: [0.55, 0.62, 1.25] },
      { pos: [-0.52, 0.62, -0.85], size: [0.34, 0.32, 1.35] },
    ];
    modules.forEach((m, idx) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(...m.size), idx % 2 === 0 ? woodMat : darkWoodMat);
      box.position.set(...m.pos);
      box.userData.animType = 'float';
      box.userData.baseY = m.pos[1];
      box.userData.floatIdx = idx;
      g.add(box);
    });
    return g;
  }

  if (stepId === 'p6-cut-wood') {
    const g = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.72), i % 2 === 0 ? woodMat : darkWoodMat);
      sheet.position.set(0, -0.25 + i * 0.22, 0);
      sheet.userData.animType = 'float';
      sheet.userData.baseY = -0.25 + i * 0.22;
      sheet.userData.floatIdx = i;
      g.add(sheet);
    }
    return g;
  }

  if (stepId === 'p6-bed-slats') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    const fixedBed = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 1.75), woodMat);
    fixedBed.position.set(-0.42, 0.08, -0.85);
    g.add(fixedBed);
    const slideSlat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 1.72), darkWoodMat);
    slideSlat.position.set(0.18, 0.08, -0.85);
    slideSlat.userData.animType = 'slideShelf';
    slideSlat.userData.baseZ = -0.85;
    g.add(slideSlat);
    return g;
  }

  if (stepId === 'p6-anchor-furniture') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 1.55), woodMat);
    cabinet.position.set(-0.46, 0.15, -0.85);
    cabinet.userData.animType = 'pressTop';
    cabinet.userData.baseY = 0.02;
    g.add(cabinet);
    for (const z of [-1.45, -0.85, -0.25]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), accentMat);
      bracket.position.set(-0.18, -0.25, z);
      bracket.userData.animType = 'pulse';
      g.add(bracket);
    }
    return g;
  }

  // FASE 7: Central Elétrica (Solar, Bateria, B2B & Inversor)
  if (stepId === 'phase-7-electrical-intro' || stepId === 'p7-board') {
    const g = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.04), darkWoodMat);
    g.add(board);
    const posBus = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.04), redMat);
    posBus.position.set(-0.25, 0.25, 0.04);
    const negBus = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.04), rubberMat);
    negBus.position.set(0.25, 0.25, 0.04);
    const fuseBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.05), accentMat);
    fuseBox.position.set(0, -0.08, 0.04);
    fuseBox.userData.animType = 'pulse';
    g.add(posBus, negBus, fuseBox);
    return g;
  }

  if (stepId === 'p7-battery-mppt') {
    const g = new THREE.Group();
    const battery = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.28), rubberMat);
    battery.position.set(-0.32, -0.08, 0);
    const battCap = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.28), greenMat);
    battCap.position.set(-0.32, 0.11, 0);
    const mppt = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.12), accentMat);
    mppt.position.set(0.32, 0.08, 0);
    mppt.userData.animType = 'pulse';
    g.add(battery, battCap, mppt);
    return g;
  }

  if (stepId === 'p7-b2b-usina' || stepId === 'p7-elec-test') {
    const g = new THREE.Group();
    const b2b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.14), amberMat);
    b2b.position.set(-0.38, 0.06, 0);
    b2b.userData.animType = 'float';
    b2b.userData.baseY = 0.06;
    b2b.userData.floatIdx = 0;

    const usina = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.14), accentMat);
    usina.position.set(0, 0.06, 0);
    usina.userData.animType = 'float';
    usina.userData.baseY = 0.06;
    usina.userData.floatIdx = 1;

    const inv = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.16), greenMat);
    inv.position.set(0.38, 0.06, 0);
    inv.userData.animType = 'pulse';
    g.add(b2b, usina, inv);
    return g;
  }

  // FASE 8: Hidráulica, Cozinha & Sanitário
  if (stepId === 'phase-8-hydraulic-intro' || stepId === 'p8-pump-tanks') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));

    const boxes = ctx.snapshot.internalBoxes ?? [];
    const cols = 3;
    const rows = 2;
    const cargoW = 1.26;
    const cargoL = 1.76;
    const cellW = cargoW / cols;
    const cellL = cargoL / rows;

    const getBoxCenter = (b: (typeof boxes)[number], idx: number) => {
      const col = typeof b.colStart === 'number' ? b.colStart : idx % cols;
      const row = typeof b.rowStart === 'number' ? b.rowStart : Math.floor(idx / cols) % rows;
      const colSpan = Math.max(1, b.colSpan ?? 1);
      const rowSpan = Math.max(1, b.rowSpan ?? 1);
      const boxW = Math.min(cargoW, colSpan * cellW);
      const boxL = Math.min(cargoL, rowSpan * cellL);
      const boxH = Math.max(0.24, Math.min(0.75, (b.heightMm ?? 420) / 1000));
      const x = cargoW / 2 - (col + colSpan / 2) * cellW + (b.offsetXMm ?? 0) / 1000;
      const z = 0.52 - (row + rowSpan / 2) * cellL + (b.offsetZMm ?? 0) / 1000;
      const y = -0.38 + boxH / 2;
      return { x, y, z, boxW, boxH, boxL };
    };

    let placedPump = false;
    let placedWaterTank = false;

    boxes.forEach((b, idx) => {
      const pos = getBoxCenter(b, idx);
      const hasPump = (b.electronics ?? []).some((e) => e.id === 'seaflo_pump');
      const hasJug = Boolean(b.hasWaterJug);

      const boxGhost = new THREE.Mesh(
        new THREE.BoxGeometry(pos.boxW, pos.boxH, pos.boxL),
        ctx.glassBodyMat
      );
      boxGhost.position.set(pos.x, pos.y, pos.z);
      g.add(boxGhost);

      if (hasPump) {
        placedPump = true;
        const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 16), accentMat);
        pump.rotation.z = Math.PI / 2;
        pump.position.set(pos.x, pos.y - pos.boxH * 0.15, pos.z);
        pump.userData.animType = 'pulse';
        g.add(pump);
      }

      if (hasJug) {
        placedWaterTank = true;
        const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.36, 16), waterMat);
        jug.position.set(pos.x, pos.y, pos.z);
        g.add(jug);
      }
    });

    if (ctx.snapshot.underbodyWaterEnabled) {
      placedWaterTank = true;
      const underTank = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.72), waterMat);
      underTank.position.set(0, -0.52, -0.55);
      g.add(underTank);
    }

    if (ctx.snapshot.waterTankEnabled) {
      placedWaterTank = true;
      const roofTank = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.35, 14), waterMat);
      roofTank.rotation.x = Math.PI / 2;
      roofTank.position.set(-0.45, 0.98, -0.55);
      g.add(roofTank);
    }

    if (!placedWaterTank) {
      const tank = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.55), waterMat);
      tank.position.set(-0.35, -0.18, -0.95);
      g.add(tank);
    }

    if (!placedPump) {
      const sinkIdx = boxes.findIndex((b) => b.hasSink);
      const fallbackPos = sinkIdx >= 0 ? getBoxCenter(boxes[sinkIdx], sinkIdx) : { x: 0.35, y: -0.22, z: -0.65, boxH: 0.4 };
      const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 16), accentMat);
      pump.rotation.z = Math.PI / 2;
      pump.position.set(fallbackPos.x, fallbackPos.y, fallbackPos.z);
      pump.userData.animType = 'pulse';
      g.add(pump);
    }

    return g;
  }

  if (stepId === 'p8-sink-drain') {
    const g = new THREE.Group();
    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.04, 0.52), woodMat);
    const basin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.32), steelMat);
    basin.position.set(0, -0.07, 0);
    const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 12), steelMat);
    faucet.position.set(0, 0.15, -0.18);
    faucet.userData.animType = 'float';
    faucet.userData.baseY = 0.15;
    g.add(counter, basin, faucet);
    return g;
  }

  if (stepId === 'p8-appliances') {
    const g = new THREE.Group();
    const fridge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, 0.42), steelMat);
    fridge.position.set(-0.42, 0.05, 0);
    fridge.userData.animType = 'float';
    fridge.userData.baseY = 0.05;
    fridge.userData.floatIdx = 0;

    const stove = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.36), rubberMat);
    stove.position.set(0.12, -0.12, 0);
    stove.userData.animType = 'float';
    stove.userData.baseY = -0.12;
    stove.userData.floatIdx = 1;

    const potti = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.38), accentMat);
    potti.position.set(0.55, -0.04, 0);
    potti.userData.animType = 'float';
    potti.userData.baseY = -0.04;
    potti.userData.floatIdx = 2;
    g.add(fridge, stove, potti);
    return g;
  }

  if (stepId === 'p8-leak-test') {
    const g = new THREE.Group();
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.4, 16), waterMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.userData.animType = 'pulse';
    const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 20), greenMat);
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(0, 0.22, 0);
    gauge.userData.animType = 'pulse';
    g.add(pipe, gauge);
    return g;
  }

  // FASE 9: Reboque Moto, Pesagem Final & Shakedown
  if (stepId === 'phase-9-final-intro' || stepId === 'p9-shakedown') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, false));
    const rack = buildRoofRackGroup(ctx);
    rack.position.set(0, 1.0, -0.55);
    const panels = buildSolarPanelsGroup(ctx);
    panels.position.set(0, 1.05, -0.55);
    g.add(rack, panels);
    return g;
  }

  if (stepId === 'p9-trailer') {
    const g = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 1.9), steelMat);
    chassis.position.set(0, -0.22, -0.2);
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.9), steelMat);
    tongue.position.set(0, -0.22, 1.15);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 1.75), amberMat);
    rail.position.set(0, -0.15, -0.2);
    g.add(chassis, tongue, rail);
    for (const xs of [-1, 1]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 20), rubberMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(xs * 0.68, -0.28, -0.2);
      wheel.userData.animType = 'spinWheel';
      g.add(wheel);
    }
    return g;
  }

  if (stepId === 'p9-weigh') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, true));
    const scale = new THREE.Mesh(new THREE.BoxGeometry(vanW + 0.4, 0.06, 4.4), accentMat);
    scale.position.set(0, -0.82, 0.05);
    const cgDot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), greenMat);
    cgDot.position.set(0, 0.05, -0.15);
    cgDot.userData.animType = 'pulse';
    g.add(scale, cgDot);
    return g;
  }

  if (stepId === 'p9-rain-test') {
    const g = new THREE.Group();
    g.add(buildDobloShell(ctx, false));
    for (let i = 0; i < 10; i++) {
      const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8), waterMat);
      drop.position.set(((i % 5) - 2) * 0.36, 1.45, -1.2 + Math.floor(i / 5) * 1.1);
      drop.userData.animType = 'rainDrop';
      drop.userData.floatIdx = i;
      g.add(drop);
    }
    return g;
  }

  return null;
}
