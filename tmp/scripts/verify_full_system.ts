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

// Test both front and rear water tank configurations
['front' as const, 'rear' as const].forEach(pos => {
  console.log(`\n================ Testing pos: ${pos} ================`);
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
    pos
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
    pos,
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

  console.log('Subchassis width:', cargoBox.subchassisWidth);
  console.log('Subchassis length:', cargoBox.subchassisLength);
  console.log('Front frame Z:', (0.40 + cargoBox.subchassisLength / 2).toFixed(3));
  console.log('Rear frame Z:', (0.40 - cargoBox.subchassisLength / 2).toFixed(3));

  const cl = cargoBox.getWaterTankClearance();
  console.log('Clearance:', cl);

  let frontTowerZ = 0, rearTowerZ = 0;
  cargoBox.subchassisGroup.traverse((c: any) => {
    if (c.isMesh && c.userData?.barLabel?.includes('Torre Base Fixa (Dobradiça)')) {
      if (c.position.z > 0.4) frontTowerZ = c.position.z;
      else rearTowerZ = c.position.z;
    }
  });
  console.log('frontTowerZ:', frontTowerZ.toFixed(3), 'rearTowerZ:', rearTowerZ.toFixed(3));
  console.log('Advance of front tower from old 1.105m:', ((frontTowerZ - 1.105) * 1000).toFixed(1), 'mm');

  // Check 3D collision between pipes and subchassis towers
  let collisions: string[] = [];
  cargoBox.subchassisGroup.traverse((towerObj: any) => {
    if (towerObj.isMesh && towerObj.userData?.barLabel?.includes('Torre')) {
      const tb = new THREE.Box3().setFromObject(towerObj);
      waterGroup.traverse((pipeObj: any) => {
        if (pipeObj.isMesh) {
          const pb = new THREE.Box3().setFromObject(pipeObj);
          if (tb.intersectsBox(pb)) {
            collisions.push(`Tower ${towerObj.userData.barLabel} at z=${towerObj.position.z} intersects pipe`);
          }
        }
      });
    }
  });
  console.log('Tower collisions:', collisions);
});
