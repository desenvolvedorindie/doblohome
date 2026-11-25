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
const p150 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id.includes('solarborn') || p.id.includes('150') || p.name.includes('SolarBorn'));
console.log('p150 preset:', p150);
if (p150) sys.setPanelSpecs(p150 as any);
sys.buildSystem();

console.log('currentTrayDims:', sys.currentTrayDims);
let rails: any[] = [];
let pillars: any[] = [];
let topBars: any[] = [];
sys.group.traverse((o: any) => {
  if (o.userData?.isWindowRail) {
    const box = new THREE.Box3().setFromObject(o);
    rails.push({ label: o.userData.barLabel, pos: o.position, box });
  }
  if (o.userData?.barLabel?.includes('Pilar')) {
    const box = new THREE.Box3().setFromObject(o);
    pillars.push({ label: o.userData.barLabel, pos: o.position, box });
  }
  if (o.userData?.barLabel?.includes('Superior')) {
    const box = new THREE.Box3().setFromObject(o);
    topBars.push({ label: o.userData.barLabel, pos: o.position, box });
  }
});

console.log('=== RAILS ===');
rails.forEach(r => console.log(r.label, 'pos:', r.pos, 'box Y:', [r.box.min.y, r.box.max.y], 'box X:', [r.box.min.x, r.box.max.x], 'box Z:', [r.box.min.z, r.box.max.z]));
console.log('=== PILLARS ===');
pillars.forEach(p => console.log(p.label, 'pos:', p.pos, 'box Y:', [p.box.min.y, p.box.max.y], 'box X:', [p.box.min.x, p.box.max.x], 'box Z:', [p.box.min.z, p.box.max.z]));
console.log('=== TOP BARS ===');
topBars.forEach(t => console.log(t.label, 'pos:', t.pos, 'box Y:', [t.box.min.y, t.box.max.y], 'box X:', [t.box.min.x, t.box.max.x], 'box Z:', [t.box.min.z, t.box.max.z]));
