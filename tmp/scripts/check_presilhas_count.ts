import * as THREE from 'three';

(global as any).document = {
  createElement: () => ({
    getContext: () => new Proxy({}, {
      get: (target, prop) => {
        if (prop === 'measureText') return () => ({ width: 100 });
        return () => {};
      }
    }),
    width: 256,
    height: 256
  })
};

import { SolarSystem } from '../../src/three/SolarSystem';

const scene = new THREE.Scene();
const sys = new SolarSystem(scene as any, 1.0, 'aluminum', 'silver');
console.log('--- CargoBox Enabled: true ---');
let clamps: any[] = [];
sys.group.traverse((c: any) => {
  if (c.isMesh && (c.userData?.barLabel?.includes('Presilha') || c.userData?.barLabel?.includes('Sapata'))) {
    clamps.push({ label: c.userData.barLabel, pos: c.position, parent: c.parent?.name });
  }
});
console.log('Total clamps found with cargoBox enabled:', clamps.length);
clamps.forEach(c => console.log(c.label, 'Parent:', c.parent, 'Pos:', c.pos));

console.log('\n--- CargoBox Enabled: false ---');
sys.setCargoBox({ enabled: false });
clamps = [];
sys.group.traverse((c: any) => {
  if (c.isMesh && (c.userData?.barLabel?.includes('Presilha') || c.userData?.barLabel?.includes('Sapata'))) {
    clamps.push({ label: c.userData.barLabel, pos: c.position, parent: c.parent?.name });
  }
});
console.log('Total clamps found with cargoBox disabled:', clamps.length);
clamps.forEach(c => console.log(c.label, 'Parent:', c.parent, 'Pos:', c.pos));
