import * as THREE from 'three';
import { AwningSystem } from '../../src/three/AwningSystem';

const awning = new AwningSystem({
  enabled: true,
  type: 'batwing_270',
  side: 'driver',
  lengthMm: 2000,
  extensionMm: 2200,
  isOpen: false
}, 2.06, 0.40, 1.40, 1.955);

let caseBB: THREE.Box3 | null = null;
awning.group.traverse((c: any) => {
  if (c.isMesh && c.userData?.isAwning) {
    caseBB = new THREE.Box3().setFromObject(c);
  }
});

console.log('Driver side (rackWidth 1.40m):');
console.log('Case BB X:', [caseBB!.min.x, caseBB!.max.x]);
console.log('Longarina outer face:', +1.40 / 2);
console.log('Distance from longarina outer face to case inner face:', (Math.abs(caseBB!.min.x - (1.40 / 2)) * 1000).toFixed(1), 'mm');
