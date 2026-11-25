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
import { FloatingChecker } from '../../src/three/FloatingChecker';
import { SolarSystem } from '../../src/three/SolarSystem';
import { BaseRackBuilder } from '../../src/three/BaseRackBuilder';
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../../src/data/solarPanelPresets';

const scene = new THREE.Scene();

// Cria SolarSystem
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

scene.add(sys.group);

const summary = FloatingChecker.checkAll(scene);
console.log('=== FLOATING SUMMARY ===');
console.log('Total bars:', summary.totalBars);
console.log('Base bars:', summary.baseBars);
console.log('Checked bars:', summary.checkedBars);
console.log('Floating bars:', summary.floatingBars);
console.log('Passed bars:', summary.passedBars);

if (summary.floatingBars > 0) {
  console.log('\n--- FLOATING LIST ---');
  summary.floatingList.forEach((f, i) => {
    console.log(`${i+1}. ${f.label} [Y: ${f.box.min.y.toFixed(3)} - ${f.box.max.y.toFixed(3)}] [X: ${f.box.min.x.toFixed(3)} - ${f.box.max.x.toFixed(3)}] [Z: ${f.box.min.z.toFixed(3)} - ${f.box.max.z.toFixed(3)}]`);
  });
}
