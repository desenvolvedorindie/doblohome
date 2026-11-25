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

const scene = new THREE.Scene();
const solarSystem = new SolarSystem(scene);

console.log('=== DETAILED BREAKDOWN OF BARS IN SCENE ===');

interface BarInfo {
  label: string;
  spec: string;
  length: number;
  x: number;
  y: number;
  z: number;
  parent: string;
}

const bars: BarInfo[] = [];

solarSystem.group.traverse((obj: any) => {
  if (!obj.isMesh || !obj.userData || !obj.userData.isBar) return;
  const worldPos = new THREE.Vector3();
  obj.getWorldPosition(worldPos);

  bars.push({
    label: obj.userData.barLabel || 'Sem label',
    spec: obj.userData.profileSpec || 'Sem spec',
    length: Number(obj.userData.barLength) || 0,
    x: +worldPos.x.toFixed(3),
    y: +worldPos.y.toFixed(3),
    z: +worldPos.z.toFixed(3),
    parent: obj.parent?.name || obj.parent?.constructor?.name || 'group'
  });
});

console.log(`Total bars found: ${bars.length}`);

// Group by label
const byLabel: Record<string, { count: number; totalLen: number; items: BarInfo[] }> = {};
for (const b of bars) {
  if (!byLabel[b.label]) byLabel[b.label] = { count: 0, totalLen: 0, items: [] };
  byLabel[b.label].count++;
  byLabel[b.label].totalLen += b.length;
  byLabel[b.label].items.push(b);
}

for (const [label, data] of Object.entries(byLabel)) {
  console.log(`\n--- [${label}] x${data.count} (Total: ${data.totalLen.toFixed(2)}m) ---`);
  data.items.forEach((it, i) => {
    console.log(`  #${i+1}: len=${it.length.toFixed(3)}m, pos=(${it.x}, ${it.y}, ${it.z}), spec=${it.spec}`);
  });
}
