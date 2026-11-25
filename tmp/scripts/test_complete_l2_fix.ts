// Mock browser globals
const dummyCtx = new Proxy({}, {
  get: () => () => ({ width: 100, addColorStop: () => {} })
});

(global as any).document = {
  createElement: () => ({
    getContext: () => dummyCtx,
    width: 256,
    height: 256,
  }),
};

import * as THREE from 'three';
import { MaterialLibrary } from '../../src/three/Materials';
import { AluminumExtrusionFactory } from '../../src/three/AluminumExtrusion';
import { SolarTrayBuilder } from '../../src/three/SolarTrayBuilder';
import { TrayLevelBuilder } from '../../src/three/tray/TrayLevelBuilder';
import { FloatingChecker } from '../../src/three/FloatingChecker';
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../../src/data/solarPanelPresets';

const scene = new THREE.Scene();
const p200 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'inohouse-200w')!;
const dimsL2 = SolarTrayBuilder.calculateTrayDimensions(2, 'longitudinal', p200);

const l2Width = dimsL2.trayWidth;   // 1.85m
const l2Length = dimsL2.trayLength; // 1.205m
const postSize = 0.030;
const rackWidth = 1.40;
const pillarX = rackWidth / 2 - 0.04 / 2; // 0.68m
const zCenter = 0.40;
const yFrom = 2.473;
const yLevel2 = 2.563;

// Simula Base Rack (subchassi)
const baseRack = new THREE.Mesh(
  new THREE.BoxGeometry(rackWidth, 0.04, 2.20),
  new THREE.MeshBasicMaterial()
);
baseRack.position.set(0, yFrom - 0.02, zCenter);
baseRack.userData = { isBar: true, isSubchassis: true, barLabel: 'Longarina Base Rack' };
scene.add(baseRack);

// 1. Pilares alinhados com a bandeja L2
const zPillarFront = zCenter + (l2Length / 2 - postSize / 2);
const zPillarRear = zCenter - (l2Length / 2 - postSize / 2);

const yTopRail = yLevel2 - postSize;
const yTopPillar = yTopRail - postSize / 2;
const postH = Math.max(0.04, yTopPillar - yFrom);
const yCenterPillar = yFrom + postH / 2;

const pillars = [
  { x: -pillarX, z: zPillarFront, name: 'Pilar Diant Esq' },
  { x: pillarX, z: zPillarFront, name: 'Pilar Diant Dir' },
  { x: -pillarX, z: zPillarRear, name: 'Pilar Tras Esq' },
  { x: pillarX, z: zPillarRear, name: 'Pilar Tras Dir' }
];

pillars.forEach(p => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(postSize, postH, postSize));
  mesh.position.set(p.x, yCenterPillar, p.z);
  mesh.userData = { isBar: true, barLabel: p.name };
  scene.add(mesh);
});

// 2. Travessas superiores de berço cobrindo a largura da bandeja L2
const transLen = Math.max(rackWidth, l2Width);
const trans = [
  { z: zPillarFront, name: 'Travessa Superior Dianteira' },
  { z: zPillarRear, name: 'Travessa Superior Traseira' }
];

trans.forEach(t => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(transLen, postSize, postSize));
  mesh.position.set(0, yTopRail, t.z);
  mesh.userData = { isBar: true, barLabel: t.name };
  scene.add(mesh);
});

// 3. Longarinas longitudinais superiores
const zLongStart = zPillarRear + postSize / 2;
const zLongEnd = zPillarFront - postSize / 2;
const longLen = zLongEnd - zLongStart;
const longCenterZ = (zLongStart + zLongEnd) / 2;

[-pillarX, pillarX].forEach((px, i) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(postSize, postSize, longLen));
  mesh.position.set(px, yTopRail, longCenterZ);
  mesh.userData = { isBar: true, barLabel: `Longarina Superior #${i+1}` };
  scene.add(mesh);
});

// 4. Bandeja L2
const trayGroup = new THREE.Group();
TrayLevelBuilder.buildTrayLevel(
  trayGroup,
  dimsL2,
  0,
  yLevel2,
  zCenter,
  2,
  'Nível 2 (Fixo)',
  'aluminum',
  'silver',
  0.003,
  p200
);
scene.add(trayGroup);

// Análise de contato
const allBars: { name: string; box: THREE.Box3 }[] = [];
scene.traverse((obj: any) => {
  if (obj.isMesh && obj.userData?.isBar) {
    allBars.push({ name: obj.userData.barLabel || obj.name, box: new THREE.Box3().setFromObject(obj) });
  }
});

const l2Bars = allBars.filter(b => b.name.includes('Nível 2'));
const supportBars = allBars.filter(b => !b.name.includes('Nível 2'));

console.log('=== VERIFICAÇÃO DE APOIO DIRETO ABAIXO DE CADA PEÇA DO NÍVEL 2 ===');
let allSupported = true;
l2Bars.forEach(l2 => {
  const below = supportBars.filter(s => {
    const isUnder = Math.abs(l2.box.min.y - s.box.max.y) <= 0.002;
    const xOverlap = Math.min(l2.box.max.x, s.box.max.x) - Math.max(l2.box.min.x, s.box.min.x);
    const zOverlap = Math.min(l2.box.max.z, s.box.max.z) - Math.max(l2.box.min.z, s.box.min.z);
    return isUnder && xOverlap > 0.005 && zOverlap > 0.005;
  });

  if (below.length > 0) {
    console.log(`✅ [${l2.name}] apoiada abaixo por: ${below.map(b => b.name).join(', ')}`);
  } else {
    console.log(`⚠️ [${l2.name}] NÃO tem apoio direto abaixo (apenas lateral no quadro)`);
  }
});

const summary = FloatingChecker.checkAll(scene);
console.log('\n=== FLOATING CHECKER ===');
console.log('Total bars:', summary.totalBars);
console.log('Floating bars:', summary.floatingBars);
console.log('Passed bars:', summary.passedBars);
