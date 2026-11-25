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

console.log('=== TODAS AS LONGARINAS NA CENA ===');
sys.group.traverse((obj: any) => {
  if (!obj.userData?.isBar) return;
  const label = obj.userData.barLabel || obj.name;
  if (!label) return;
  if (label.toLowerCase().includes('longarina') || label.toLowerCase().includes('trilho')) {
    const box = new THREE.Box3().setFromObject(obj);
    const size = new THREE.Vector3();
    box.getSize(size);
    console.log(`[${label}] len=${obj.userData.barLength ?? size.z} | Z: [${box.min.z.toFixed(4)}, ${box.max.z.toFixed(4)}] | sizeZ=${size.z.toFixed(4)}`);
  }
});
