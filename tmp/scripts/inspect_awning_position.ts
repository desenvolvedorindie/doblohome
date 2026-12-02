import * as THREE from 'three';
import { AwningSystem } from '../../src/three/AwningSystem';
import { BaseRackBuilder } from '../../src/three/BaseRackBuilder';

const rackWidth = 1.40;
const rackLength = 1.955;
const profileSize = 0.04;
const zCenter = 0.40;
const baseY = 2.06;

// Longarina outer face:
const driverOuterX = rackWidth / 2;
const passengerOuterX = -rackWidth / 2;

console.log('Rack Width:', rackWidth);
console.log('Driver Longarina X range:', [driverOuterX - profileSize, driverOuterX]);
console.log('Passenger Longarina X range:', [passengerOuterX, passengerOuterX + profileSize]);

// Awning
const awning = new AwningSystem({
  enabled: true,
  type: 'batwing_270',
  side: 'passenger',
  lengthMm: 2000,
  extensionMm: 2200,
  isOpen: false
}, baseY, zCenter);

const awningBB = new THREE.Box3().setFromObject(awning.group);
console.log('Awning Bounding Box:');
console.log('  X:', [awningBB.min.x, awningBB.max.x]);
console.log('  Y:', [awningBB.min.y, awningBB.max.y]);
console.log('  Z:', [awningBB.min.z, awningBB.max.z]);
