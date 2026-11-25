import * as THREE from 'three';

// Mock DOM
if (typeof globalThis.document === 'undefined') {
  const dummyCtx: any = new Proxy({}, {
    get: () => () => ({ width: 100 })
  });
  (globalThis as any).document = {
    createElement: () => ({
      getContext: () => dummyCtx,
      width: 512,
      height: 512,
    }),
  };
}

import { SolarSystem } from '../../src/three/SolarSystem';
import { MaterialLibrary } from '../../src/three/Materials';
import { extractBarStats } from '../../src/utils/woodUtils';
import { BarsLineupCollector } from '../../src/three/scene/BarsLineupCollector';

MaterialLibrary.materials.telescopicRail = new THREE.MeshStandardMaterial({ color: 0xe2e8f0 });
MaterialLibrary.materials.flexiblePanelSubstrate = new THREE.MeshStandardMaterial({ color: 0xffffff });
MaterialLibrary.materials.weldedSteelMetalon = new THREE.MeshStandardMaterial({ color: 0x333b47 });
MaterialLibrary.materials.aluminumProfile = new THREE.MeshStandardMaterial({ color: 0xd4d4d8 });
MaterialLibrary.materials.solarPanel = new THREE.MeshStandardMaterial({ color: 0x1e293b });

const scene = new THREE.Scene();
const solarSystem = new SolarSystem(scene);
solarSystem.stackLevels = 2;
solarSystem.level1 = { panels: 2, slideDirection: 'longitudinal', orientation: 'longitudinal' };
solarSystem.level2 = { panels: 2, slideDirection: 'fixed', orientation: 'longitudinal' };
solarSystem.buildSystem();

console.log('\n--- EXTRACT BAR STATS ---');
const barStats = extractBarStats({ solarSystem });
console.log('Total Pieces from extractBarStats:', barStats.totalPieces, '| Total Meters:', barStats.totalMeters.toFixed(2));
console.log('Cut Groups (' + barStats.cutGroups.length + '):');
barStats.cutGroups.forEach(g => {
  console.log(`  - [${g.qty}x] ${g.label} (${g.profileSpec}) - ${g.lengthMm}mm`);
});

console.log('\n--- BARS LINEUP COLLECTOR ---');
const lineup = BarsLineupCollector.collect(solarSystem, { group: new THREE.Group() });
console.log('Metal Items in Lineup:', lineup.metalItems.length);
console.log('Sorted Metal Rows:');
lineup.sortedMetalRows.forEach(r => {
  console.log(`  Row: ${r.title} -> ${r.items.length} items`);
  r.items.slice(0, 5).forEach(it => console.log(`     * ${it.name} (${it.profileSpec}) L=${(it.length * 1000).toFixed(0)}mm`));
});
