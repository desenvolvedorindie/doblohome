import * as THREE from 'three';
import { createSlottedTubeGeometry } from './test_slotted_tube_geo';

const geoTransRear = createSlottedTubeGeometry(0.020, 0.030, 1.40, 0.010, 0.002, 'rear', 'x');
// Find vertices at y=0 (slot level)
const pos = geoTransRear.attributes.position;
let minZ = Infinity, maxZ = -Infinity;
for (let i = 0; i < pos.count; i++) {
  const y = pos.getY(i);
  const z = pos.getZ(i);
  if (Math.abs(y) < 0.001) {
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
}
console.log('At y=0: minZ =', minZ, 'maxZ =', maxZ);
// At y=0, inside the slot, the outer front wall should NOT be there (only the inner/back wall).
// The back wall is at +Z (+0.010). If the slot is at -Z (-0.010), then at y=0 we should NOT find z = -0.010!
let hasOuterSlotWall = false;
for (let i = 0; i < pos.count; i++) {
  const y = pos.getY(i);
  const z = pos.getZ(i);
  if (Math.abs(y) < 0.004 && z < -0.009) {
    hasOuterSlotWall = true;
  }
}
console.log('Has outer wall at slot on -Z (rear)?', hasOuterSlotWall, '(should be false)');

const geoTransFront = createSlottedTubeGeometry(0.020, 0.030, 1.40, 0.010, 0.002, 'front', 'x');
let hasOuterSlotWallFront = false;
const posF = geoTransFront.attributes.position;
for (let i = 0; i < posF.count; i++) {
  const y = posF.getY(i);
  const z = posF.getZ(i);
  if (Math.abs(y) < 0.004 && z > 0.009) {
    hasOuterSlotWallFront = true;
  }
}
console.log('Has outer wall at slot on +Z (front)?', hasOuterSlotWallFront, '(should be false)');
