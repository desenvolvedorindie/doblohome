const dummyCtx = new Proxy({}, {
  get: () => () => dummyCtx
});
globalThis.document = {
  createElement: (tag: string) => ({
    width: 256,
    height: 256,
    getContext: () => dummyCtx,
    toDataURL: () => ''
  })
} as any;
globalThis.window = {} as any;

import * as THREE from 'three';
import { SolarSystem } from '../../src/three/SolarSystem';
import { MaterialLibrary } from '../../src/three/Materials';

MaterialLibrary.init();

const scene = new THREE.Scene();
const solarSystem = new SolarSystem(scene);
solarSystem.setSlideRailType('three_bolts');

console.log('=== OBJECTS IN SCENE ===');
const thinBars: any[] = [];
const pillars: any[] = [];

solarSystem.group.traverse((obj: any) => {
  if (obj.userData?.isThinGuideBar) {
    const box = new THREE.Box3().setFromObject(obj);
    thinBars.push({
      label: obj.userData.barLabel,
      pos: { x: obj.position.x, y: obj.position.y, z: obj.position.z },
      len: obj.userData.barLength,
      minZ: box.min.z,
      maxZ: box.max.z,
      minX: box.min.x,
      maxX: box.max.x
    });
  }
  if (obj.userData?.barLabel?.includes('Pilar')) {
    const box = new THREE.Box3().setFromObject(obj);
    pillars.push({
      label: obj.userData.barLabel,
      pos: { x: obj.position.x, y: obj.position.y, z: obj.position.z },
      len: obj.userData.barLength,
      minZ: box.min.z,
      maxZ: box.max.z,
      minX: box.min.x,
      maxX: box.max.x
    });
  }
});

console.log('Pillars count:', pillars.length);
pillars.forEach(p => console.log('PILLAR:', p.label, 'x:', p.pos.x.toFixed(3), 'z:', p.pos.z.toFixed(3), 'zRange:', p.minZ.toFixed(3), 'to', p.maxZ.toFixed(3), 'xRange:', p.minX.toFixed(3), 'to', p.maxX.toFixed(3)));

console.log('Thin bars count:', thinBars.length);
thinBars.forEach(b => console.log('BAR:', b.label, 'x:', b.pos.x.toFixed(3), 'z:', b.pos.z.toFixed(3), 'len:', b.len, 'zRange:', b.minZ.toFixed(3), 'to', b.maxZ.toFixed(3), 'xRange:', b.minX.toFixed(3), 'to', b.maxX.toFixed(3)));
