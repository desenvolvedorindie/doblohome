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

console.log('=== VERIFICANDO CONTATO FÍSICO REAL DO NÍVEL 2 ===');

const allMeshes: { mesh: THREE.Mesh; name: string; box: THREE.Box3 }[] = [];
sys.group.traverse((obj: any) => {
  if (obj.isMesh && obj.userData?.isBar) {
    const box = new THREE.Box3().setFromObject(obj);
    allMeshes.push({
      mesh: obj,
      name: obj.userData.barLabel || obj.name,
      box
    });
  }
});

const l2Meshes = allMeshes.filter(m => m.name.includes('Nível 2'));
const otherMeshes = allMeshes.filter(m => !m.name.includes('Nível 2'));

console.log(`Barras do Nível 2 (${l2Meshes.length}):`);
l2Meshes.forEach(l2 => {
  // Encontra meshes que tocam fisicamente na barra l2
  const touching = otherMeshes.filter(o => {
    // Tolerância de 2mm para contato
    const xOverlap = Math.min(l2.box.max.x, o.box.max.x) - Math.max(l2.box.min.x, o.box.min.x);
    const yOverlap = Math.min(l2.box.max.y, o.box.max.y) - Math.max(l2.box.min.y, o.box.min.y);
    const zOverlap = Math.min(l2.box.max.z, o.box.max.z) - Math.max(l2.box.min.z, o.box.min.z);
    return xOverlap >= -0.002 && yOverlap >= -0.002 && zOverlap >= -0.002;
  });

  const below = otherMeshes.filter(o => {
    const isUnder = Math.abs(l2.box.min.y - o.box.max.y) <= 0.005;
    const xOverlap = Math.min(l2.box.max.x, o.box.max.x) - Math.max(l2.box.min.x, o.box.min.x);
    const zOverlap = Math.min(l2.box.max.z, o.box.max.z) - Math.max(l2.box.min.z, o.box.min.z);
    return isUnder && xOverlap > 0.005 && zOverlap > 0.005;
  });

  console.log(`\nBarra: [${l2.name}]`);
  console.log(`  Box X: [${l2.box.min.x.toFixed(3)}, ${l2.box.max.x.toFixed(3)}]`);
  console.log(`  Box Y: [${l2.box.min.y.toFixed(3)}, ${l2.box.max.y.toFixed(3)}]`);
  console.log(`  Box Z: [${l2.box.min.z.toFixed(3)}, ${l2.box.max.z.toFixed(3)}]`);
  console.log(`  Apoio físico abaixo: ${below.length > 0 ? below.map(b => b.name).join(', ') : '❌ NENHUM (FLUTUANDO!)'}`);
  console.log(`  Contato físico geral: ${touching.length > 0 ? touching.map(t => t.name).join(', ') : '❌ NENHUM'}`);
});
