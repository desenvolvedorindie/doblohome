import * as THREE from 'three';
import { CargoBoxSystem } from '../../src/three/CargoBox';

const defaultCargoBoxConfig = {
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
};

const cargoBox = new CargoBoxSystem(
  defaultCargoBoxConfig,
  2.06,
  0.40,
  'aluminum',
  'silver',
  'mm',
  true,
  200,
  2.0,
  1.5,
  'front'
);

console.log('Subchassis width:', cargoBox.subchassisWidth);
console.log('Subchassis length:', cargoBox.subchassisLength);

let towers: any[] = [];
cargoBox.subchassisGroup.traverse((c: any) => {
  if (c.isMesh && c.userData?.barLabel?.includes('Torre Base Fixa')) {
    towers.push({ label: c.userData.barLabel, pos: c.position });
  }
});
console.log('Towers:', towers);

let hinges: any[] = [];
cargoBox.group.traverse((c: any) => {
  if (c.isMesh && c.userData?.label?.includes('Dobradiça')) {
    hinges.push({ label: c.userData.label, pos: c.position });
  }
});
console.log('Hinges count:', hinges.length);
