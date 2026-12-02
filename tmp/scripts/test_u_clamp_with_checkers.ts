import * as THREE from 'three';
import { FloatingChecker } from '../../src/three/FloatingChecker';
import { CollisionChecker } from '../../src/three/CollisionChecker';

// Test geometry & hierarchy
function createTestClamp(label = 'Presilha em U com 2 Parafusos (Subchassi Base #1)') {
  const boltSpacing = 0.050;
  const depth = 0.034;
  const t = 0.0035;
  const dip = 0.016;
  const halfSpan = boltSpacing / 2 + 0.011;
  const flatHalf = boltSpacing / 2 - 0.007;

  const shape = new THREE.Shape();
  shape.moveTo(-halfSpan, 0);
  shape.lineTo(-flatHalf, 0);
  shape.bezierCurveTo(-flatHalf * 0.5, -dip * 0.85, -flatHalf * 0.2, -dip + t, 0, -dip + t);
  shape.bezierCurveTo(flatHalf * 0.2, -dip + t, flatHalf * 0.5, -dip * 0.85, flatHalf, 0);
  shape.lineTo(halfSpan, 0);
  shape.lineTo(halfSpan, -t);
  shape.lineTo(flatHalf, -t);
  shape.bezierCurveTo(flatHalf * 0.5, -dip * 0.85 - t * 0.5, flatHalf * 0.2, -dip, 0, -dip);
  shape.bezierCurveTo(-flatHalf * 0.2, -dip, -flatHalf * 0.5, -dip * 0.85 - t * 0.5, -flatHalf, -t);
  shape.lineTo(-halfSpan, -t);
  shape.closePath();

  const clampGeo = new THREE.ExtrudeGeometry(shape, {
    depth: depth,
    bevelEnabled: true,
    bevelThickness: 0.001,
    bevelSize: 0.001,
    bevelSegments: 2,
    steps: 1
  });
  clampGeo.center();

  const mat = new THREE.MeshStandardMaterial({ color: 0x1e2229 });
  const mainMesh = new THREE.Mesh(clampGeo, mat);
  mainMesh.userData = {
    isBar: true,
    barLength: 0.08,
    barLabel: label,
    profileSpec: 'Presilha em U c/ 2 Parafusos M8 e Porcas Travantes',
    isSubchassis: true,
    isBaseAnchor: true
  };

  // Children
  const saddleGeo = new THREE.BoxGeometry(0.068, 0.008, 0.038);
  const saddle = new THREE.Mesh(saddleGeo, mat);
  saddle.position.set(0, 0.030, 0);
  mainMesh.add(saddle);

  const boltGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.068, 16);
  const boltMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8 });
  const leftBolt = new THREE.Mesh(boltGeo, boltMat);
  leftBolt.position.set(-boltSpacing / 2, 0, 0);
  const rightBolt = new THREE.Mesh(boltGeo, boltMat);
  rightBolt.position.set(boltSpacing / 2, 0, 0);
  mainMesh.add(leftBolt);
  mainMesh.add(rightBolt);

  // Hitbox for collision checker
  const hitbox = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.055, 0.040));
  hitbox.name = '__hitbox';
  hitbox.visible = false;
  hitbox.position.set(0, 0, 0);
  mainMesh.add(hitbox);

  return mainMesh;
}

const scene = new THREE.Scene();

// Add a rack bar above clamp
const barGeo = new THREE.BoxGeometry(0.04, 0.04, 1.80);
const barMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
const bar = new THREE.Mesh(barGeo, barMat);
bar.position.set(-0.68, 2.06, 0.40);
bar.userData = {
  isBar: true,
  barLength: 1.80,
  barLabel: 'Longarina do Subchassi Base (Esquerda)',
  profileSpec: 'Tubo 40x40x2.0mm',
  isSubchassis: true
};
scene.add(bar);

// Add clamp below bar
const clamp = createTestClamp();
// Bar bottom is at 2.06 - 0.02 = 2.04
// Saddle top is at clamp.position.y + 0.034
// So clamp.position.y = 2.04 - 0.034 = 2.006
clamp.position.set(-0.68, 2.006, 0.90);
scene.add(clamp);

scene.updateMatrixWorld(true);

const floatResult = FloatingChecker.checkAll(scene);
console.log('FloatingSummary:');
console.log('totalBars:', floatResult.totalBars, 'baseBars:', floatResult.baseBars, 'floatingBars:', floatResult.floatingBars);
console.log('errorCount:', floatResult.errorCount);

const colResult = CollisionChecker.checkAll(scene);
console.log('CollisionSummary:');
console.log('hasCollision:', colResult.hasCollision, 'collisions:', colResult.collisions);
