import * as THREE from 'three';
import { CargoBoxSystem } from '../../src/three/CargoBox';
import { CargoBoxSubchassis } from '../../src/three/cargobox/CargoBoxSubchassis';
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

console.log('Current subchassis length:', cargoBox.subchassisLength);
console.log('Current subchassis width:', cargoBox.subchassisWidth);

// Check tower positions currently
cargoBox.subchassisGroup.traverse((c: any) => {
  if (c.isMesh && c.userData?.barLabel?.includes('Torre Base Fixa')) {
    console.log(c.userData.barLabel, 'position:', c.position);
  }
});
