import * as THREE from 'three';
import { TelescopicRailsBuilder } from '../../src/three/TelescopicRails';
import { SpacerPostsBuilder } from '../../src/three/SpacerPosts';
import { MaterialLibrary } from '../../src/three/Materials';

MaterialLibrary.materials.telescopicRail = new THREE.MeshStandardMaterial({ color: 0xe2e8f0 });
MaterialLibrary.materials.aluminumProfileSilver = new THREE.MeshStandardMaterial({ color: 0xcccccc });

const fixedGroup = new THREE.Group();
const interGroup = new THREE.Group();
const movingGroup = new THREE.Group();
const postsGroup = new THREE.Group();

// Parameters from a realistic Doblo solar setup:
// Rack length: 2.00, zCenter: 0.40, baseY: 2.06
// Tray width: 1.10, length: 1.20, yLevel: 2.15, zCenter: 0.40
const rackLength = 2.00;
const rackCenterZ = 0.40;
const l2Width = 1.10;
const l2Length = 1.20;
const yFrom = 2.06;
const yTo = 2.22;
const zCenter = 0.40;

SpacerPostsBuilder.addSpacerPosts(
  postsGroup,
  l2Width,
  l2Length,
  yFrom,
  yTo,
  zCenter,
  'aluminum',
  'silver',
  'mm',
  1.5,
  1.40,
  true,
  undefined,
  1.10,
  rackLength
);

TelescopicRailsBuilder.addLongitudinalRails(
  fixedGroup,
  interGroup,
  movingGroup,
  l2Width,
  l2Length,
  0,
  2.15,
  zCenter,
  1,
  yFrom,
  0.90,
  false,
  rackLength,
  yFrom,
  'three_bolts',
  rackCenterZ
);

console.log('=== PILLARS ===');
postsGroup.children.forEach((c: any) => {
  if (c.userData?.barLabel?.includes('Pilar')) {
    const box = new THREE.Box3().setFromObject(c);
    console.log(c.userData.barLabel, 'x:', c.position.x.toFixed(3), 'z:', c.position.z.toFixed(3), 'boxZ:', box.min.z.toFixed(3), 'to', box.max.z.toFixed(3), 'boxX:', box.min.x.toFixed(3), 'to', box.max.x.toFixed(3));
  }
});

console.log('=== THIN GUIDE BARS (Trilhos de correr parafuso) ===');
fixedGroup.children.forEach((c: any) => {
  if (c.userData?.isThinGuideBar) {
    const box = new THREE.Box3().setFromObject(c);
    console.log(c.userData.barLabel, 'x:', c.position.x.toFixed(3), 'z:', c.position.z.toFixed(3), 'len:', c.userData.barLength, 'boxZ:', box.min.z.toFixed(3), 'to', box.max.z.toFixed(3), 'boxX:', box.min.x.toFixed(3), 'to', box.max.x.toFixed(3));
  }
});
