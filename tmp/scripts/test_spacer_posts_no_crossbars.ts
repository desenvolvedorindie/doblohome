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
import { SpacerPostsBuilder } from '../../src/three/SpacerPosts';
import { MaterialLibrary } from '../../src/three/Materials';

const group = new THREE.Group();

// Run with includeUpperCrossbars = false
SpacerPostsBuilder.addSpacerPosts(
  group,
  1.28,
  1.08,
  2.10,
  2.30,
  0,
  'steel',
  'silver',
  'mm',
  1.8,
  1.40,
  false // includeUpperCrossbars = false
);

const bars: any[] = [];
group.traverse((c: any) => {
  if (c.userData?.isBar) {
    bars.push({
      label: c.userData.barLabel,
      len: c.userData.barLength,
      pos: c.position
    });
  }
});

console.log('Bars created without upper crossbars:', bars.length);
bars.forEach(b => console.log(`- ${b.label}: len=${b.len.toFixed(3)}m, pos=(${b.pos.x.toFixed(3)}, ${b.pos.y.toFixed(3)}, ${b.pos.z.toFixed(3)})`));
