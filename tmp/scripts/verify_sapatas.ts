import * as THREE from 'three';
import { CargoBoxSystem } from '../../src/three/CargoBox';

const cargoBox = new CargoBoxSystem({
  enabled: true,
  length: 1600,
  width: 1000,
  height: 330,
  volumeLiters: 450,
  tiltAngleDeg: 45,
  lidAngleDeg: 60,
  isTilted: false,
  isLidOpen: false,
  verticalLiftMm: 0,
  isTelescopic: true,
  hingeSide: 'driver' as const
}, 2.06, 0.40, 'aluminum', 'silver', 'mm', true, 200, 2.0, 1.5, 'front');

let sapatas: any[] = [];
cargoBox.subchassisGroup.traverse((c: any) => {
  if (c.isMesh && c.userData?.barLabel?.includes('Sapata')) {
    sapatas.push({ label: c.userData.barLabel, pos: c.position });
  }
});

console.log('Sapatas count:', sapatas.length);
sapatas.forEach(s => {
  console.log(s.label, 'position:', s.pos);
});

const frontZ = sapatas[0].pos.z;
const rearZ = sapatas[2].pos.z;
console.log('Front sapata Z:', frontZ);
console.log('Rear sapata Z:', rearZ);
console.log('Distance between front and rear sapatas:', (frontZ - rearZ).toFixed(3), 'm');
