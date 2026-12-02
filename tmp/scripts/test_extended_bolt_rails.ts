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

// Pillar Z positions:
const pillars: any[] = [];
postsGroup.children.forEach((c: any) => {
  if (c.userData?.barLabel?.includes('Pilar')) {
    const box = new THREE.Box3().setFromObject(c);
    pillars.push({
      label: c.userData.barLabel,
      pos: c.position.clone(),
      minZ: box.min.z,
      maxZ: box.max.z
    });
  }
});

console.log('Pillars:', pillars);

const zPillarRear = Math.min(...pillars.map(p => p.minZ));
const zPillarFront = Math.max(...pillars.map(p => p.maxZ));

console.log('Pillars span in Z:', zPillarRear, 'to', zPillarFront);
