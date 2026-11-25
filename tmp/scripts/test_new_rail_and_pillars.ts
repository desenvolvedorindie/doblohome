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

// Test default (flexible 100W)
sys.buildSystem();
console.log('=== TEST DEFAULT PRESET ===');
console.log('baseTopY:', sys.currentBaseY + sys.BASE_PROFILE_H / 2);
console.log('Y_LEVEL1:', sys.Y_LEVEL1_LOWER);
console.log('Y_LEVEL2:', sys.Y_LEVEL2);
console.log('UPPER_TRAY_Y:', sys.UPPER_TRAY_Y);

// Test SolarBorn 150W
const p150 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'solarborn-150w-slb72m9')!;
sys.setPanelSpecs(p150 as any);
sys.buildSystem();
console.log('=== TEST SOLARBORN 150W ===');
console.log('baseTopY:', sys.currentBaseY + sys.BASE_PROFILE_H / 2);
console.log('Y_LEVEL1:', sys.Y_LEVEL1_LOWER);
console.log('Y_LEVEL2:', sys.Y_LEVEL2);
console.log('UPPER_TRAY_Y:', sys.UPPER_TRAY_Y);
