// Mock browser globals
const dummyCtx = new Proxy({}, {
  get: () => () => ({ width: 100, addColorStop: () => { } })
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
// Use default preset or inohouse
sys.buildSystem();

console.log('=== ALL BARS IN DEFAULT SCENE ===');
sys.group.traverse((obj: any) => {
  if (!obj.userData?.isBar) return;
  const label = obj.userData.barLabel || obj.name;
  if (!label) return;
  const box = new THREE.Box3().setFromObject(obj);
  console.log(`${label}:`);
  console.log(`   X: [${box.min.x.toFixed(4)}, ${box.max.x.toFixed(4)}]`);
  console.log(`   Y: [${box.min.y.toFixed(4)}, ${box.max.y.toFixed(4)}]`);
  console.log(`   Z: [${box.min.z.toFixed(4)}, ${box.max.z.toFixed(4)}]`);
});
