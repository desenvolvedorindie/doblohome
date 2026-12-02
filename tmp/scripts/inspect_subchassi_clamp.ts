import * as THREE from 'three';
import { CargoBoxSystem } from '../../src/three/CargoBox';
import { DobloVehicle } from '../../src/three/DobloModel';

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
  hingeSide: 'driver'
}, 2.06, 0.40, 'aluminum', 'silver', 'mm', true, 200, 2.0, 1.5, 'front');

console.log('--- CargoBox subchassis bounds ---');
const subBox = new THREE.Box3().setFromObject(cargoBox.subchassisGroup);
console.log('Min:', subBox.min);
console.log('Max:', subBox.max);

cargoBox.subchassisGroup.traverse((c: any) => {
  if (c.isMesh && c.userData?.barLabel?.includes('Sapata')) {
    console.log('Sapata:', c.userData.barLabel, 'Pos:', c.position, 'Geometry params:', c.geometry.parameters);
  }
});
