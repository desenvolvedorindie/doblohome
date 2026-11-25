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

console.log('=== OBJETOS DO NÍVEL 2 (BANDEJA SUPERIOR) ===');
sys.group.traverse((obj: any) => {
  if (!obj.userData) return;
  const p = new THREE.Vector3();
  obj.getWorldPosition(p);
  const box = new THREE.Box3().setFromObject(obj);

  const label = obj.userData.barLabel || obj.name;
  if (label && (label.includes('Nível 2') || label.includes('Superior') || label.includes('Pilar'))) {
    console.log(`[${label}] pos=(${p.x.toFixed(3)}, ${p.y.toFixed(3)}, ${p.z.toFixed(3)}) | X=[${box.min.x.toFixed(3)} a ${box.max.x.toFixed(3)}] | Y=[${box.min.y.toFixed(3)} a ${box.max.y.toFixed(3)}] | Z=[${box.min.z.toFixed(3)} a ${box.max.z.toFixed(3)}]`);
  }
});
