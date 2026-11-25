// Mock browser globals
const dummyCtx = new Proxy({}, {
  get: () => () => ({ width: 100, addColorStop: () => {} })
});

(global as any).document = {
  createElement: () => ({
    getContext: () => dummyCtx,
    width: 256,
    height: 256,
  }),
};

import * as THREE from 'three';
import { BaseRackBuilder } from '../../src/three/BaseRackBuilder';
import { SpacerPostsBuilder } from '../../src/three/SpacerPosts';
import { SolarSystem } from '../../src/three/SolarSystem';
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../../src/data/solarPanelPresets';

const baseRackGroup = new THREE.Group();
const meshes: any[] = [];
BaseRackBuilder.buildBaseRack(baseRackGroup, meshes);
const baseBox = new THREE.Box3().setFromObject(baseRackGroup);

console.log('=== BASE RACK BOUNDS ===');
console.log(`Z: [${baseBox.min.z.toFixed(3)}, ${baseBox.max.z.toFixed(3)}] | Length: ${(baseBox.max.z - baseBox.min.z).toFixed(3)}m`);

const spacerGroup = new THREE.Group();
SpacerPostsBuilder.buildSpacerPosts(spacerGroup, false, 0.04);
const spacerBox = new THREE.Box3().setFromObject(spacerGroup);
console.log('=== SPACER POSTS BOUNDS ===');
console.log(`Z: [${spacerBox.min.z.toFixed(3)}, ${spacerBox.max.z.toFixed(3)}] | Length: ${(spacerBox.max.z - spacerBox.min.z).toFixed(3)}m`);

const scene = new THREE.Scene();
const sys = new SolarSystem(scene);
const p200 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'inohouse-200w')!;
sys.setPanelSpecs(p200 as any);
sys.setStackLevels(2);
sys.setLevel1Panels(2);
sys.setLevel1Direction('longitudinal');
sys.setLevel1Orientation('longitudinal');

console.log('=== SOLAR SYSTEM OBJECTS (RAILS & BOLTS) ===');
sys.group.traverse((obj: any) => {
  if (!obj.userData) return;
  const p = new THREE.Vector3();
  obj.getWorldPosition(p);
  const box = new THREE.Box3().setFromObject(obj);

  if (obj.userData.isRailGuide) {
    console.log(`[TRILHO FIXO] name=${obj.userData.barLabel} | pos=(${p.x.toFixed(3)}, ${p.y.toFixed(3)}, ${p.z.toFixed(3)}) | len=${obj.userData.barLength.toFixed(3)} | Z=[${box.min.z.toFixed(3)} a ${box.max.z.toFixed(3)}]`);
  }
  if (obj.userData.isRailRunner) {
    console.log(`[TRILHO MÓVEL] name=${obj.userData.barLabel} | pos=(${p.x.toFixed(3)}, ${p.y.toFixed(3)}, ${p.z.toFixed(3)}) | len=${obj.userData.barLength.toFixed(3)} | Z=[${box.min.z.toFixed(3)} a ${box.max.z.toFixed(3)}]`);
  }
  if (obj.userData.isBoltGuide) {
    console.log(`[PARAFUSO GUIA] pos=(${p.x.toFixed(3)}, ${p.y.toFixed(3)}, ${p.z.toFixed(3)})`);
  }
});
