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
import { FloatingChecker } from '../../src/three/FloatingChecker';
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../../src/data/solarPanelPresets';

const scene = new THREE.Scene();
const sys = new SolarSystem(scene);
const p200 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'inohouse-200w')!;
sys.setPanelSpecs(p200 as any);
sys.setStackLevels(2);
sys.setLevel1Panels(2);
sys.setLevel1Direction('longitudinal');
sys.setLevel1Orientation('longitudinal');

const result = FloatingChecker.checkFloatingPieces(sys.group);
console.log('Total bars:', result.totalBars);
console.log('Floating bars:', result.floatingBars.length);
result.floatingBars.forEach(b => {
  console.log(`- Floating: ${b.name} (${b.module}) Y=[${b.bottomY.toFixed(3)} a ${b.topY.toFixed(3)}]`);
});
