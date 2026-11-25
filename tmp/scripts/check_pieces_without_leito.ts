// @vitest-environment jsdom
import { it, expect } from 'vitest';
import * as THREE from 'three';
import { SolarSystem } from '../../src/three/SolarSystem';
import { MaterialLibrary } from '../../src/three/Materials';
import { extractBarStats } from '../../src/utils/woodUtils';
import { BarsLineupCollector } from '../../src/three/scene/BarsLineupCollector';

it('checks pieces count', () => {
  const dummyCtx: any = new Proxy({}, { get: () => () => ({ width: 100 }) });
  HTMLCanvasElement.prototype.getContext = (() => dummyCtx) as any;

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

  const stats = extractBarStats({ solarSystem });
  console.log('Current stats.totalPieces:', stats.totalPieces);
  console.log('Current stats.totalMeters:', stats.totalMeters);

  const lineup = BarsLineupCollector.collect(solarSystem, { group: new THREE.Group() });
  console.log('Current lineup.metalItems.length:', lineup.metalItems.length);
});
