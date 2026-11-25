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

// SolarBorn 150W preset
const p150 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'solarborn-150w-slb72m9')!;
sys.setPanelSpecs(p150 as any);
sys.stackLevels = 2;
sys.level1 = { panels: 2, slideDirection: 'longitudinal', orientation: 'longitudinal' };
sys.level2 = { panels: 2, slideDirection: 'fixed', orientation: 'longitudinal' };
sys.buildSystem();

console.log('=== SOLAR BORN 150W INSPECTION ===');
console.log('trayDims:', sys.currentTrayDims);
console.log('baseTopY:', sys.currentBaseY + sys.BASE_PROFILE_H / 2);
console.log('Y_LEVEL1:', sys.Y_LEVEL1_LOWER);
console.log('Y_LEVEL2:', sys.Y_LEVEL2);
console.log('UPPER_TRAY_Y:', sys.UPPER_TRAY_Y);

sys.group.traverse((obj: any) => {
  if (!obj.userData?.isBar && !obj.userData?.isWindowRail && !obj.userData?.isBracket) return;
  const label = obj.userData.barLabel || obj.name;
  if (!label) return;
  if (label.includes('Pilar') || label.includes('Superior') || label.includes('Trilho') || label.includes('Braquete') || label.includes('Longarina')) {
    const box = new THREE.Box3().setFromObject(obj);
    console.log(`${label}:`);
    console.log(`   X: [${box.min.x.toFixed(4)}, ${box.max.x.toFixed(4)}]`);
    console.log(`   Y: [${box.min.y.toFixed(4)}, ${box.max.y.toFixed(4)}]`);
    console.log(`   Z: [${box.min.z.toFixed(4)}, ${box.max.z.toFixed(4)}]`);
  }
});
