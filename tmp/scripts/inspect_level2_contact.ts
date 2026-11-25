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
import { SolarSystem } from '../../src/three/SolarSystem';
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../../src/data/solarPanelPresets';

const scene = new THREE.Scene();
const sys = new SolarSystem(scene);
const p200 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'inohouse-200w')!;
sys.setPanelSpecs(p200 as any);
sys.setStackLevels(2);
sys.setLevel1Panels(2);
sys.setLevel1Direction('longitudinal');
sys.setLevel1Orientation('longitudinal');
sys.setLevel2Panels(2);
sys.setLevel2Direction('fixed');
sys.setLevel2Orientation('longitudinal');

console.log('=== INSPECTION OF LEVEL 2 & SPACER PILLARS / RAILS ===');

const bars: any[] = [];
sys.group.traverse((obj: any) => {
  if (!obj.userData?.isBar) return;
  const p = new THREE.Vector3();
  obj.getWorldPosition(p);
  const box = new THREE.Box3().setFromObject(obj);
  bars.push({
    name: obj.userData.barLabel || obj.name,
    spec: obj.userData.profileSpec,
    pos: p,
    box,
    obj
  });
});

const l2Bars = bars.filter(b => b.name.includes('Nível 2'));
const pillarBars = bars.filter(b => b.name.includes('Pilar'));
const longarinaSup = bars.filter(b => b.name.includes('Longarina Superior'));
const travessaSup = bars.filter(b => b.name.includes('Travessa Superior'));

console.log('--- PILLARS ---');
pillarBars.forEach(b => {
  console.log(`${b.name}: X=[${b.box.min.x.toFixed(3)}, ${b.box.max.x.toFixed(3)}] Y=[${b.box.min.y.toFixed(3)}, ${b.box.max.y.toFixed(3)}] Z=[${b.box.min.z.toFixed(3)}, ${b.box.max.z.toFixed(3)}]`);
});

console.log('\n--- UPPER LONGARINAS ---');
longarinaSup.forEach(b => {
  console.log(`${b.name}: X=[${b.box.min.x.toFixed(3)}, ${b.box.max.x.toFixed(3)}] Y=[${b.box.min.y.toFixed(3)}, ${b.box.max.y.toFixed(3)}] Z=[${b.box.min.z.toFixed(3)}, ${b.box.max.z.toFixed(3)}]`);
});

console.log('\n--- UPPER CROSSBARS ---');
console.log('Count:', travessaSup.length);
travessaSup.forEach(b => {
  console.log(`${b.name}: X=[${b.box.min.x.toFixed(3)}, ${b.box.max.x.toFixed(3)}] Y=[${b.box.min.y.toFixed(3)}, ${b.box.max.y.toFixed(3)}] Z=[${b.box.min.z.toFixed(3)}, ${b.box.max.z.toFixed(3)}]`);
});

console.log('\n--- LEVEL 2 BARS ---');
l2Bars.forEach(b => {
  console.log(`${b.name}: X=[${b.box.min.x.toFixed(3)}, ${b.box.max.x.toFixed(3)}] Y=[${b.box.min.y.toFixed(3)}, ${b.box.max.y.toFixed(3)}] Z=[${b.box.min.z.toFixed(3)}, ${b.box.max.z.toFixed(3)}]`);
});

// Check contact between L2 bars and any supporting bar below
console.log('\n--- CONTACT ANALYSIS FOR EACH L2 BAR ---');
l2Bars.forEach(l2 => {
  const supports = bars.filter(other => {
    if (other === l2) return false;
    // Check if other is below l2 and intersects in X and Z
    const isBelow = other.box.max.y >= l2.box.min.y - 0.02 && other.box.min.y < l2.box.min.y + 0.01;
    const xOverlap = Math.min(l2.box.max.x, other.box.max.x) - Math.max(l2.box.min.x, other.box.min.x);
    const zOverlap = Math.min(l2.box.max.z, other.box.max.z) - Math.max(l2.box.min.z, other.box.min.z);
    return isBelow && xOverlap > 0.005 && zOverlap > 0.005;
  });

  if (supports.length > 0) {
    console.log(`L2 bar [${l2.name}] is supported from below by:`, supports.map(s => s.name).join(', '));
  } else {
    console.log(`⚠️ L2 bar [${l2.name}] HAS NO DIRECT PHYSICAL SUPPORT FROM BELOW!`);
  }
});
