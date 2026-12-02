import * as THREE from 'three';
import { FloatingChecker } from '../../src/three/FloatingChecker';
import { CollisionChecker } from '../../src/three/CollisionChecker';
import { CargoBoxSystem } from '../../src/three/CargoBox';
import { BaseRackBuilder } from '../../src/three/BaseRackBuilder';
import { MaterialLibrary } from '../../src/three/Materials';

console.log('Testing Scene checks with CargoBox...');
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

const scene = new THREE.Scene();
scene.add(cargoBox.subchassisGroup);

const floatResult = FloatingChecker.checkScene(scene);
console.log('FloatingChecker with current CargoBox:');
console.log('All OK:', floatResult.allSupported);
console.log('Floating bars:', floatResult.floatingBars.map(b => b.label));

const colResult = CollisionChecker.checkCollisions(scene);
console.log('CollisionChecker with current CargoBox:');
console.log('Has collision:', colResult.hasCollision);
console.log('Collisions count:', colResult.collisions.length);
