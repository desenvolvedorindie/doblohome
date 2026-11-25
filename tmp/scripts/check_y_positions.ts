import * as THREE from 'three';
import { CargoBoxSystem } from '../../src/three/CargoBox';
import { WaterTankPipesBuilder } from '../../src/three/power/WaterTankPipesBuilder';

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

const scene = new THREE.Scene();
scene.add(cargoBox.group);

const waterGroup = new THREE.Group();
WaterTankPipesBuilder.buildWaterTankPipes(
  waterGroup,
  true,
  2200,
  2.06,
  0.40,
  undefined,
  200,
  true,
  1.60,
  'front',
  'center',
  0,
  'transverse',
  'middle',
  0,
  cargoBox.subchassisWidth,
  cargoBox.subchassisLength,
  1.00
);
scene.add(waterGroup);

scene.updateMatrixWorld(true);

const boxBB = new THREE.Box3().setFromObject(cargoBox.boxGroup);
const pipeBB = new THREE.Box3().setFromObject(waterGroup);

console.log('Baú Bounding Box:');
console.log('  Y:', [boxBB.min.y, boxBB.max.y]);
console.log('  Z:', [boxBB.min.z, boxBB.max.z]);
console.log('  X:', [boxBB.min.x, boxBB.max.x]);

console.log('Water Pipe Bounding Box:');
console.log('  Y:', [pipeBB.min.y, pipeBB.max.y]);
console.log('  Z:', [pipeBB.min.z, pipeBB.max.z]);
console.log('  X:', [pipeBB.min.x, pipeBB.max.x]);

console.log('Subchassis Length:', cargoBox.subchassisLength);
console.log('Front frame Z:', 0.40 + cargoBox.subchassisLength / 2);
