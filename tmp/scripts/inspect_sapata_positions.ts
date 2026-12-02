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

console.log('Subchassis length:', cargoBox.subchassisLength);
console.log('zFrontFrame:', 0.40 + cargoBox.subchassisLength / 2);
console.log('zRearFrame:', 0.40 - cargoBox.subchassisLength / 2);

// Check crossbars
cargoBox.subchassisGroup.traverse((c: any) => {
  if (c.isMesh && c.userData?.barLabel?.includes('Travessa')) {
    console.log(c.userData.barLabel, 'at Z:', c.position.z.toFixed(3));
  }
});

// Check towers
cargoBox.subchassisGroup.traverse((c: any) => {
  if (c.isMesh && c.userData?.barLabel?.includes('Torre Base Fixa (Dobradiça)')) {
    console.log(c.userData.barLabel, 'at Z:', c.position.z.toFixed(3));
  }
});
