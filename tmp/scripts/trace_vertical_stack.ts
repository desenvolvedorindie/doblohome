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

const scene = new THREE.Scene();
const sys = new SolarSystem(scene);
sys.buildSystem();

console.log('=== DETAILED VERTICAL TRACE ===');
console.log('curBaseY:', sys.currentBaseY);
console.log('baseTopY:', sys.currentBaseY + sys.BASE_PROFILE_H / 2);
console.log('Y_LEVEL1_LOWER:', sys.Y_LEVEL1_LOWER);
console.log('Y_LEVEL2:', sys.Y_LEVEL2);
console.log('UPPER_TRAY_Y:', sys.UPPER_TRAY_Y);

const items: { label: string; minY: number; maxY: number; minX: number; maxX: number; minZ: number; maxZ: number }[] = [];

sys.group.traverse((obj: any) => {
  if (!obj.userData?.isBar && !obj.userData?.isWindowRail && !obj.userData?.isBracket && !obj.userData?.isBoltGuide) return;
  const label = obj.userData.barLabel || obj.name;
  if (!label) return;
  const box = new THREE.Box3().setFromObject(obj);
  items.push({
    label,
    minY: box.min.y,
    maxY: box.max.y,
    minX: box.min.x,
    maxX: box.max.x,
    minZ: box.min.z,
    maxZ: box.max.z
  });
});

items.sort((a, b) => a.minY - b.minY);

for (const it of items) {
  console.log(`${it.label.padEnd(50)} | Y: [${it.minY.toFixed(4)}, ${it.maxY.toFixed(4)}] | X: [${it.minX.toFixed(4)}, ${it.maxX.toFixed(4)}]`);
}
