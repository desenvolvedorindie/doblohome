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

const scene = new THREE.Scene();
scene.add(cargoBox.group);
scene.add(waterGroup);
scene.updateMatrixWorld(true);

cargoBox.subchassisGroup.traverse((t: any) => {
  if (t.isMesh && t.userData?.barLabel?.includes('Torre')) {
    const tb = new THREE.Box3().setFromObject(t);
    waterGroup.traverse((p: any) => {
      if (p.isMesh) {
        const pb = new THREE.Box3().setFromObject(p);
        if (tb.intersectsBox(pb)) {
          console.log('Intersection found!');
          console.log('  Tower:', t.userData.barLabel, 'at', t.position);
          console.log('  Tower BB X:', [tb.min.x, tb.max.x], 'Y:', [tb.min.y, tb.max.y], 'Z:', [tb.min.z, tb.max.z]);
          console.log('  Pipe mesh:', p.name, p.userData?.electricalType, 'at', p.position);
          console.log('  Pipe BB X:', [pb.min.x, pb.max.x], 'Y:', [pb.min.y, pb.max.y], 'Z:', [pb.min.z, pb.max.z]);
        }
      }
    });
  }
});
