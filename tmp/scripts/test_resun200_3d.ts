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

const resun200 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'resun-200w-rsm200m')!;
console.log('Preset encontrado:', resun200.name);
console.log('Dimensões:', resun200.width, 'x', resun200.length, 'x', resun200.thickness, 'Peso:', resun200.weightKg, 'kg');

sys.setPanelSpecs(resun200 as any);
sys.setStackLevels(2);
sys.setLevel1Panels(2);
sys.setLevel1Direction('longitudinal');
sys.setLevel1Orientation('longitudinal');
sys.setLevel2Panels(2);
sys.setLevel2Direction('fixed');
sys.setLevel2Orientation('longitudinal');

console.log('=== TESTE DE MONTAGEM 3D COM RESUN 200W ===');
const boxes: { name: string; box: THREE.Box3 }[] = [];
sys.group.traverse((obj: any) => {
  if (obj.isMesh && obj.userData?.isBar) {
    boxes.push({ name: obj.userData.barLabel || obj.name, box: new THREE.Box3().setFromObject(obj) });
  }
});
console.log(`Barras estruturais geradas no sistema: ${boxes.length}`);
console.log('Sucesso!');
