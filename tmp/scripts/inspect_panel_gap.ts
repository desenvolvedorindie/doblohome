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

// Preset inohouse-200w from image:
// "Placa Solar Flexivel Inohouse 200W Monocristalino (88 cm x 1.15 m, 3mm)"
const p200 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id.includes('200') || p.powerWatts === 200) || {
  width: 0.880,
  length: 1.150,
  thickness: 0.003
};
console.log('Usando preset:', p200);

sys.setPanelSpecs(p200 as any);
sys.setStackLevels(2);
sys.setLevel1Panels(2);
sys.setLevel1Direction('longitudinal');
sys.setLevel1Orientation('longitudinal');
sys.setLevel2Panels(2);
sys.setLevel2Direction('fixed');
sys.setLevel2Orientation('longitudinal');

console.log('--- ALTURAS CALCULADAS ---');
console.log('BASE_Y:', sys.BASE_Y);
console.log('currentBaseY:', sys.currentBaseY);
console.log('Y_LEVEL1_LOWER:', sys.Y_LEVEL1_LOWER);
console.log('Y_LEVEL1_UPPER:', sys.Y_LEVEL1_UPPER);
console.log('Y_LEVEL2:', sys.Y_LEVEL2);
console.log('Delta Y (L2 - L1):', +(sys.Y_LEVEL2 - sys.Y_LEVEL1_LOWER).toFixed(4));

// Vamos inspecionar as caixas delimitadoras e posições em Z e Y com expansão 0 e 1
[0.0, 1.0].forEach(exp => {
  sys.updateExpansion(exp);
  console.log(`\n=== EXPANSÃO ${(exp * 100).toFixed(0)}% ===`);

  const boxL1Front = new THREE.Box3().setFromObject(sys.slidingLayerGroup1);
  const boxL1Rear = new THREE.Box3().setFromObject(sys.slidingLayerGroup2);
  const boxL2 = new THREE.Box3().setFromObject(sys.upperLayerGroup);
  const boxFixed = new THREE.Box3().setFromObject(sys.fixedFrameGroup);

  console.log('Bandeja L1 Frontal:', {
    minY: +boxL1Front.min.y.toFixed(3),
    maxY: +boxL1Front.max.y.toFixed(3),
    minZ: +boxL1Front.min.z.toFixed(3),
    maxZ: +boxL1Front.max.z.toFixed(3),
  });
  console.log('Bandeja L1 Traseira:', {
    minY: +boxL1Rear.min.y.toFixed(3),
    maxY: +boxL1Rear.max.y.toFixed(3),
    minZ: +boxL1Rear.min.z.toFixed(3),
    maxZ: +boxL1Rear.max.z.toFixed(3),
  });
  console.log('Bandeja L2 (Topo Fixo):', {
    minY: +boxL2.min.y.toFixed(3),
    maxY: +boxL2.max.y.toFixed(3),
    minZ: +boxL2.min.z.toFixed(3),
    maxZ: +boxL2.max.z.toFixed(3),
  });
  console.log('Rack Base Fixo:', {
    minY: +boxFixed.min.y.toFixed(3),
    maxY: +boxFixed.max.y.toFixed(3),
    minZ: +boxFixed.min.z.toFixed(3),
    maxZ: +boxFixed.max.z.toFixed(3),
  });

  const gapL1toL2 = boxL2.min.y - boxL1Front.max.y;
  const gapRackToL1 = boxL1Front.min.y - boxFixed.max.y;
  console.log(`Folga L1 Frontal -> L2 (Topo): ${(gapL1toL2 * 1000).toFixed(1)} mm`);
  console.log(`Folga Rack Base -> L1 Frontal: ${(gapRackToL1 * 1000).toFixed(1)} mm`);
});
