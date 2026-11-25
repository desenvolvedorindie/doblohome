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
import { SolarSystem } from '../../src/three/SolarSystem';
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../../src/data/solarPanelPresets';

const scene = new THREE.Scene();
const sys = new SolarSystem(scene);
const p200 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'inohouse-200w')!;
sys.setPanelSpecs(p200 as any);
sys.setStackLevels(2);
sys.setLevel1Panels(2);
sys.setLevel1Direction('longitudinal');
sys.setLevel1Orientation('longitudinal');
sys.setLevel2Panels(2);
sys.setLevel2Direction('fixed');
sys.setLevel2Orientation('longitudinal');

console.log('=== SOLAR SYSTEM ELEVATION HIERARCHY ===');
console.log('BASE_Y:', sys.BASE_Y);
console.log('RACK_OFFSET_Z:', sys.RACK_OFFSET_Z);

const getBox = (group: THREE.Group, name: string) => {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  console.log(`[${name}] Y: [${box.min.y.toFixed(4)} a ${box.max.y.toFixed(4)}] (H=${(box.max.y - box.min.y).toFixed(4)}m) | Z: [${box.min.z.toFixed(4)} a ${box.max.z.toFixed(4)}] | X: [${box.min.x.toFixed(4)} a ${box.max.x.toFixed(4)}]`);
};

getBox(sys.fixedFrameGroup, 'BaseRack (fixedFrameGroup)');
getBox(sys.spacerGroup, 'SpacerPosts (spacerGroup)');
getBox(sys.trayGroup1, 'Tray Level 1 (trayGroup1)');
getBox(sys.trayGroup2, 'Tray Level 2 (trayGroup2)');
getBox(sys.panelsGroup, 'Panels (panelsGroup)');

console.log('\n=== DETAILED BARS IN SPACER GROUP ===');
sys.spacerGroup.traverse((c: any) => {
  if (c.userData?.isBar) {
    const box = new THREE.Box3().setFromObject(c);
    console.log(`- Spacer: ${c.userData.barLabel} Y: [${box.min.y.toFixed(4)} a ${box.max.y.toFixed(4)}] X: [${box.min.x.toFixed(4)} a ${box.max.x.toFixed(4)}] Z: [${box.min.z.toFixed(4)} a ${box.max.z.toFixed(4)}]`);
  }
});

console.log('\n=== DETAILED BARS IN TRAY LEVEL 2 ===');
sys.trayGroup2.traverse((c: any) => {
  if (c.userData?.isBar) {
    const box = new THREE.Box3().setFromObject(c);
    console.log(`- Tray L2: ${c.userData.barLabel} Y: [${box.min.y.toFixed(4)} a ${box.max.y.toFixed(4)}] X: [${box.min.x.toFixed(4)} a ${box.max.x.toFixed(4)}] Z: [${box.min.z.toFixed(4)} a ${box.max.z.toFixed(4)}]`);
  }
});

console.log('\n=== DETAILED BARS IN TRAY LEVEL 1 ===');
sys.trayGroup1.traverse((c: any) => {
  if (c.userData?.isBar) {
    const box = new THREE.Box3().setFromObject(c);
    console.log(`- Tray L1: ${c.userData.barLabel} Y: [${box.min.y.toFixed(4)} a ${box.max.y.toFixed(4)}] X: [${box.min.x.toFixed(4)} a ${box.max.x.toFixed(4)}] Z: [${box.min.z.toFixed(4)} a ${box.max.z.toFixed(4)}]`);
  }
});
