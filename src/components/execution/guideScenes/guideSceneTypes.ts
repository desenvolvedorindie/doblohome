import * as THREE from 'three';
import type { ExecutionPlanProjectSnapshot } from '../../../data/executionPlanData';

export interface GuideSceneContext {
  snapshot: ExecutionPlanProjectSnapshot;
  // Dimensões aproximadas da Fiat Doblò em metros (escala 1:1)
  vanL: number;
  vanW: number;
  vanH: number;
  bodyMat: THREE.MeshStandardMaterial;
  glassBodyMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  darkWoodMat: THREE.MeshStandardMaterial;
  steelMat: THREE.MeshStandardMaterial;
  aluMat: THREE.MeshStandardMaterial;
  solarMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  amberMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
  redMat: THREE.MeshStandardMaterial;
  rubberMat: THREE.MeshStandardMaterial;
  waterMat: THREE.MeshStandardMaterial;
  insulationMat: THREE.MeshStandardMaterial;
}

export function createGuideSceneContext(snapshot: ExecutionPlanProjectSnapshot): GuideSceneContext {
  const isAlu = snapshot.structureMaterialLabel.toLowerCase().includes('alum');
  return {
    snapshot,
    vanL: 4.35,
    vanW: 1.72,
    vanH: 1.82,
    bodyMat: new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.42,
      metalness: 0.35,
    }),
    glassBodyMat: new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.5,
      metalness: 0.25,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    }),
    woodMat: new THREE.MeshStandardMaterial({ color: '#d4a373', roughness: 0.72, metalness: 0.04 }),
    darkWoodMat: new THREE.MeshStandardMaterial({ color: '#a97142', roughness: 0.76, metalness: 0.05 }),
    steelMat: new THREE.MeshStandardMaterial({
      color: isAlu ? '#e2e8f0' : '#64748b',
      roughness: isAlu ? 0.25 : 0.45,
      metalness: isAlu ? 0.88 : 0.72,
    }),
    aluMat: new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.24, metalness: 0.9 }),
    solarMat: new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2, metalness: 0.65 }),
    accentMat: new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.35,
    }),
    amberMat: new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#b45309',
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.3,
    }),
    greenMat: new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#047857',
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.25,
    }),
    redMat: new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#991b1b',
      emissiveIntensity: 0.3,
      roughness: 0.35,
      metalness: 0.25,
    }),
    rubberMat: new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.88, metalness: 0.08 }),
    waterMat: new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      transparent: true,
      opacity: 0.72,
      roughness: 0.15,
      metalness: 0.1,
    }),
    insulationMat: new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.6, metalness: 0.2 }),
  };
}

/** Adiciona borda brilhante em volta de um mesh para destacar a peça ativa na etapa */
export function addStepOutline(mesh: THREE.Mesh, color = '#38bdf8', opacity = 0.85): void {
  const edges = new THREE.EdgesGeometry(mesh.geometry);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
  mesh.add(line);
}

/** Constrói silhueta simplificada da Fiat Doblò (casca sólida ou translúcida) */
export function buildDobloShell(ctx: GuideSceneContext, transparent = true): THREE.Group {
  const g = new THREE.Group();
  const mat = transparent ? ctx.glassBodyMat : ctx.bodyMat;
  const edgeMat = new THREE.LineBasicMaterial({
    color: transparent ? '#64748b' : '#94a3b8',
    transparent: true,
    opacity: transparent ? 0.38 : 0.25,
  });

  // Cabine traseira principal
  const rearBox = new THREE.Mesh(new THREE.BoxGeometry(ctx.vanW, 1.38, 2.75), mat);
  rearBox.position.set(0, 0.25, -0.55);
  rearBox.add(new THREE.LineSegments(new THREE.EdgesGeometry(rearBox.geometry), edgeMat));
  g.add(rearBox);

  // Capô/frente
  const hood = new THREE.Mesh(new THREE.BoxGeometry(ctx.vanW * 0.96, 0.92, 1.25), mat);
  hood.position.set(0, 0.02, 1.42);
  hood.add(new THREE.LineSegments(new THREE.EdgesGeometry(hood.geometry), edgeMat));
  g.add(hood);

  // Para-brisa inclinado
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(ctx.vanW * 0.92, 0.56, 0.68), mat);
  windshield.position.set(0, 0.62, 1.04);
  windshield.rotation.x = 0.55;
  windshield.add(new THREE.LineSegments(new THREE.EdgesGeometry(windshield.geometry), edgeMat));
  g.add(windshield);

  // 4 rodas
  const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 20);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelOffsets: Array<[number, number]> = [
    [-ctx.vanW / 2 + 0.05, 1.35],
    [ctx.vanW / 2 - 0.05, 1.35],
    [-ctx.vanW / 2 + 0.05, -1.25],
    [ctx.vanW / 2 - 0.05, -1.25],
  ];
  for (const [wx, wz] of wheelOffsets) {
    const w = new THREE.Mesh(wheelGeo, ctx.rubberMat);
    w.position.set(wx, -0.48, wz);
    w.userData.animType = 'spinWheel';
    g.add(w);
  }

  return g;
}

/** Constrói estrutura simplificada do rack solar no teto */
export function buildRoofRackGroup(ctx: GuideSceneContext): THREE.Group {
  const g = new THREE.Group();
  const rackL = 2.55;
  const rackW = 1.42;
  const railGeo = new THREE.BoxGeometry(0.04, 0.04, rackL);

  for (const xs of [-1, 1]) {
    const rail = new THREE.Mesh(railGeo, ctx.steelMat);
    rail.position.set((xs * rackW) / 2, 0, 0);
    g.add(rail);
  }
  const crossGeo = new THREE.BoxGeometry(rackW, 0.035, 0.035);
  for (const z of [-1.2, -0.4, 0.4, 1.2]) {
    const cross = new THREE.Mesh(crossGeo, ctx.steelMat);
    cross.position.set(0, 0, z);
    g.add(cross);
  }
  return g;
}

/** Constrói painéis solares proporcionalmente ao panelCount */
export function buildSolarPanelsGroup(ctx: GuideSceneContext): THREE.Group {
  const g = new THREE.Group();
  const count = Math.max(1, Math.min(6, ctx.snapshot.panelCount || 2));
  const cols = count <= 2 ? count : 2;
  const rows = Math.ceil(count / cols);
  const pw = 1.32 / cols;
  const pl = 2.2 / rows;

  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const panel = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.04, 0.035, pl - 0.05), ctx.aluMat);
    const cell = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.08, 0.038, pl - 0.09), ctx.solarMat);
    panel.add(frame, cell);
    panel.position.set(
      (c - (cols - 1) / 2) * pw,
      0,
      (r - (rows - 1) / 2) * pl
    );
    g.add(panel);
  }
  return g;
}
