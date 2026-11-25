// Mock browser globals
const dummyCtx = new Proxy({}, {
  get: () => () => ({ width: 100, addColorStop: () => {} })
});

(global as any).document = {
  createElement: () => ({
    getContext: () => dummyCtx,
    width: 256,
    height: 256,
    style: {}
  }),
  createElementNS: () => ({
    getContext: () => dummyCtx,
    width: 256,
    height: 256,
    style: {}
  })
};

(global as any).window = {
  innerWidth: 1024,
  innerHeight: 768,
  devicePixelRatio: 1,
  addEventListener: () => {},
  removeEventListener: () => {}
};

import * as THREE from 'three';
import { SolarSystem } from '../../src/three/SolarSystem';
import { InternalBoxesBuilder } from '../../src/three/InternalBoxesBuilder';
import { FloatingChecker } from '../../src/three/FloatingChecker';
import { INTERNAL_BOXES_PRESETS, DEFAULT_INTERNAL_GRID } from '../../src/data/internalBoxesPresets';

const scene = new THREE.Scene();
const solarSystem = new SolarSystem(scene);
const internalBoxesBuilder = new InternalBoxesBuilder();
scene.add(internalBoxesBuilder.group);

// Build default internal boxes including Gavetão Armario
internalBoxesBuilder.update(DEFAULT_INTERNAL_GRID, INTERNAL_BOXES_PRESETS[0].boxes);

const rep = FloatingChecker.checkAll(scene);

console.log('=== FLOATING CHECKER RESULT ===');
console.log('Total bars:', rep.totalBars);
console.log('Base bars:', rep.baseBars);
console.log('Checked bars:', rep.checkedBars);
console.log('Floating bars:', rep.floatingBars);
console.log('Passed bars:', rep.passedBars);

if (rep.floatingBars > 0) {
  console.log('\n--- FLOATING ITEMS ---');
  rep.floatingList.forEach((item, i) => {
    console.log(`${i+1}. ${item.label} [Y: ${item.box.min.y.toFixed(3)} - ${item.box.max.y.toFixed(3)}]`);
  });
} else {
  console.log('\n🎉 SUCESSO: ZERO peças flutuando!');
}
