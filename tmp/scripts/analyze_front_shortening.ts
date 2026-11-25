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

const { width: subW, length: subL } = cargoBox.calculateSubchassisDimensions(1.0, 1.6);
const { effectiveL, effectiveW, boxCenterZ } = cargoBox.getEffectiveBoxDimensions(1.6, 1.0);

console.log('Current:');
console.log('subW:', subW, 'subL:', subL);
console.log('boxCenterZ:', boxCenterZ);
const zFrontFrame = 0.40 + subL / 2;
const zRearFrame = 0.40 - subL / 2;
console.log('zRearFrame:', zRearFrame, 'zFrontFrame:', zFrontFrame);
console.log('box Z range:', [boxCenterZ - 1.64 / 2, boxCenterZ + 1.64 / 2]);
console.log('Front sapata Z:', 0.40 + 0.85);

// Check tower positions
let frontTowerZ = 0;
let rearTowerZ = 0;
cargoBox.subchassisGroup.traverse((c: any) => {
  if (c.isMesh && c.userData?.barLabel?.includes('Torre Base Fixa')) {
    if (c.position.z > 0.4) frontTowerZ = c.position.z;
    else rearTowerZ = c.position.z;
  }
});
console.log('frontTowerZ:', frontTowerZ, 'rearTowerZ:', rearTowerZ);

// Check clearance
const clearance = cargoBox.getWaterTankClearance();
console.log('clearance:', clearance);
