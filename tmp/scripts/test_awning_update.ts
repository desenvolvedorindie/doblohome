import * as THREE from 'three';
import { AwningSystem } from '../../src/three/AwningSystem';

const awning = new AwningSystem({
  enabled: true,
  type: 'batwing_270',
  side: 'passenger',
  lengthMm: 2000,
  extensionMm: 2200,
  isOpen: false
}, 2.06, 0.40, 1.40, 1.955);

const bb = new THREE.Box3().setFromObject(awning.group);
console.log('Awning with rackWidth=1.40, rackLength=1.955:');
console.log('  X:', [bb.min.x, bb.max.x]);
console.log('  Y:', [bb.min.y, bb.max.y]);
console.log('  Z:', [bb.min.z, bb.max.z]);

// Longarina is at [-0.70, -0.66]
// Awning should be strictly < -0.70 (further out than -0.70)
console.log('Longarina outer face: -0.700');
console.log('Awning inner edge (max X on passenger side):', bb.max.x);
console.log('Is awning outside longarina?', bb.max.x <= -0.699);
