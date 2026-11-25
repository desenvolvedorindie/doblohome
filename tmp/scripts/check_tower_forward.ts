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

function testTowerZ(frontTowerZ: number) {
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

  // Check distances between tower at frontTowerZ and water pipes
  const towerBox = new THREE.Box3(
    new THREE.Vector3(-0.755, 2.08, frontTowerZ - 0.02),
    new THREE.Vector3(-0.715, 2.45, frontTowerZ + 0.02)
  );

  const latchTowerBox = new THREE.Box3(
    new THREE.Vector3(0.715, 2.08, frontTowerZ - 0.02),
    new THREE.Vector3(0.755, 2.45, frontTowerZ + 0.02)
  );

  let hasPipeCollision = false;
  waterGroup.traverse((obj: any) => {
    if (obj.isMesh) {
      const b = new THREE.Box3().setFromObject(obj);
      if (b.intersectsBox(towerBox) || b.intersectsBox(latchTowerBox)) {
        hasPipeCollision = true;
        console.log(`Collision at frontTowerZ=${frontTowerZ} with:`, obj);
      }
    }
  });

  console.log(`frontTowerZ: ${frontTowerZ}m -> hasPipeCollision: ${hasPipeCollision}`);
}

testTowerZ(1.105);
testTowerZ(1.18);
testTowerZ(1.20);
testTowerZ(1.22);
testTowerZ(1.25);
