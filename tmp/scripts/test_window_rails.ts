import * as THREE from 'three';
import { TelescopicRailsBuilder } from '../../src/three/TelescopicRails';
import { MaterialLibrary } from '../../src/three/Materials';

console.log('Testing TelescopicRailsBuilder with window rails...');
const fixedGroup = new THREE.Group();
const interGroup = new THREE.Group();
const movingGroup = new THREE.Group();

TelescopicRailsBuilder.addLongitudinalRails(
  fixedGroup,
  interGroup,
  movingGroup,
  0.90, // width
  1.20, // length
  0,    // xCenter
  0.45, // yLevel
  0.50, // zCenter
  1,    // directionSign
  0.40  // baseTopY
);

console.log('Fixed group children:', fixedGroup.children.length);
console.log('Moving group children:', movingGroup.children.length);

let railCount = 0;
let rollerCount = 0;
fixedGroup.traverse((o: any) => {
  if (o.userData?.isRailGuide) {
    railCount++;
    console.log('Fixed Rail Guide:', o.userData.barLabel, '| Spec:', o.userData.profileSpec, '| Length:', o.userData.barLength);
  }
});

movingGroup.traverse((o: any) => {
  if (o.userData?.isBoltGuide || o.userData?.isWindowRoller) {
    rollerCount++;
    console.log('Roller/Guide:', o.userData.barLabel, '| Spec:', o.userData.profileSpec, '| Pos:', o.position);
  }
});

console.log(`Summary: ${railCount} fixed rails, ${rollerCount} rollers/guides.`);
