import * as THREE from 'three';
import { CargoBoxSystem } from '../../src/three/CargoBox';
import { PowerStorageBuilder } from '../../src/three/PowerStorage';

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
  'steel',
  'silver',
  'mm',
  true,
  200,
  2.0,
  1.5,
  'front'
);

const waterGroup = new THREE.Group();
PowerStorageBuilder.buildWaterTankPipes(
  waterGroup,
  true,
  2200,
  2.06,
  0.40,
  undefined,
  200,
  true,
  cargoBox.config.length / 1000,
  'front',
  'center',
  0,
  'transverse',
  'middle',
  0,
  cargoBox.subchassisWidth,
  cargoBox.subchassisLength,
  (cargoBox.config.width || 1000) / 1000
);

const pipeMeshes: { name: string; box: THREE.Box3 }[] = [];
waterGroup.traverse((obj) => {
  if ((obj as THREE.Mesh).isMesh) {
    pipeMeshes.push({ name: (obj.parent?.name || '') + ' / ' + obj.name, box: new THREE.Box3().setFromObject(obj) });
  }
});

cargoBox.subchassisGroup.children.forEach((c) => {
  if (c.userData?.isBar && c.userData?.barLabel?.includes('Travessa')) {
    const cBox = new THREE.Box3().setFromObject(c);
    console.log(`\nTravessa: ${c.userData.barLabel}`);
    console.log(`  Bar Box: Y[${cBox.min.y.toFixed(4)}, ${cBox.max.y.toFixed(4)}], Z[${cBox.min.z.toFixed(4)}, ${cBox.max.z.toFixed(4)}], X[${cBox.min.x.toFixed(4)}, ${cBox.max.x.toFixed(4)}]`);
    pipeMeshes.forEach((pm) => {
      if (cBox.intersectsBox(pm.box)) {
        console.log(`  -> INTERSECTS WITH ${pm.name}:`);
        console.log(`     Pipe Box: Y[${pm.box.min.y.toFixed(4)}, ${pm.box.max.y.toFixed(4)}], Z[${pm.box.min.z.toFixed(4)}, ${pm.box.max.z.toFixed(4)}], X[${pm.box.min.x.toFixed(4)}, ${pm.box.max.x.toFixed(4)}]`);
        const overlapY = Math.min(cBox.max.y, pm.box.max.y) - Math.max(cBox.min.y, pm.box.min.y);
        console.log(`     overlapY = ${overlapY.toFixed(6)}`);
      }
    });
  }
});
