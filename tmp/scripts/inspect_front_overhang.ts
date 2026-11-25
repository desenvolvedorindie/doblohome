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

console.log('=== INSPECTION OF FRONT PARTS AND TOWERS ===');
console.log('RACK_OFFSET_Z:', sys.RACK_OFFSET_Z);
console.log('subchassisLength:', sys.cargoBoxSystem.subchassisLength);
console.log('subchassisWidth:', sys.cargoBoxSystem.subchassisWidth);

const cb = sys.cargoBoxSystem;
const boxDims = cb.getEffectiveBoxDimensions((sys.cargoBoxConfig.length || 1600) / 1000, (sys.cargoBoxConfig.width || 1000) / 1000);
console.log('boxCenterZ:', boxDims.boxCenterZ);
const halfL = (boxDims.effectiveL * 1.025) / 2;
console.log('box front edge Z:', boxDims.boxCenterZ + halfL);
console.log('box rear edge Z:', boxDims.boxCenterZ - halfL);

sys.group.traverse((obj: any) => {
  if (!obj.userData?.isBar) return;
  const label = obj.userData.barLabel || obj.name;
  if (!label) return;
  if (label.includes('Torre') || label.includes('Travessa') || label.includes('Sapata') || label.includes('Longarina')) {
    const box = new THREE.Box3().setFromObject(obj);
    const center = new THREE.Vector3();
    box.getCenter(center);
    console.log(`[${label}] center Z=${center.z.toFixed(4)} | Z: [${box.min.z.toFixed(4)}, ${box.max.z.toFixed(4)}]`);
  }
});
