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
  hingeSide: 'driver'
}, 2.06, 0.40, 'aluminum', 'silver', 'mm', true, 200, 2.0, 1.5, 'front');

console.log('--- Subchassis Crossbars and Clamps Z positions ---');
cargoBox.subchassisGroup.traverse((c: any) => {
  if (c.isMesh && c.userData?.isBar) {
    console.log(c.userData.barLabel, 'at pos:', c.position);
  }
});
