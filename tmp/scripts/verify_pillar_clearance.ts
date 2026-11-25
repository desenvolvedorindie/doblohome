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
import { CollisionChecker } from '../../src/three/CollisionChecker';

const scene = new THREE.Scene();
const sys = new SolarSystem(scene);

console.log('=== VERIFICANDO LARGURA E VÃO DAS GAVETAS vs PILARES ===');

const l1Group = sys.slidingLayerGroup1;
const l2Group = sys.upperLayerGroup;

// Dimensões da gaveta Level 1
let l1Box = new THREE.Box3().setFromObject(l1Group);
console.log('Gaveta Level 1 (retraída):', {
  minX: +l1Box.min.x.toFixed(3),
  maxX: +l1Box.max.x.toFixed(3),
  width: +(l1Box.max.x - l1Box.min.x).toFixed(3),
  minZ: +l1Box.min.z.toFixed(3),
  maxZ: +l1Box.max.z.toFixed(3),
});

// Bandeja Level 2
let l2Box = new THREE.Box3().setFromObject(l2Group);
console.log('Bandeja Level 2:', {
  minX: +l2Box.min.x.toFixed(3),
  maxX: +l2Box.max.x.toFixed(3),
  width: +(l2Box.max.x - l2Box.min.x).toFixed(3),
  minZ: +l2Box.min.z.toFixed(3),
  maxZ: +l2Box.max.z.toFixed(3),
});

// Teste expandido a 100%
sys.updateExpansion(1.0);
l1Box = new THREE.Box3().setFromObject(l1Group);
console.log('Gaveta Level 1 (expandida 100%):', {
  minX: +l1Box.min.x.toFixed(3),
  maxX: +l1Box.max.x.toFixed(3),
  minZ: +l1Box.min.z.toFixed(3),
  maxZ: +l1Box.max.z.toFixed(3),
});

const trayOuterX = (l2Box.max.x - l2Box.min.x) / 2;
console.log(`Bandeja L2 meia-largura: ${trayOuterX.toFixed(3)}m`);
console.log(`Gaveta L1 meia-largura: ${Math.max(Math.abs(l1Box.min.x), Math.abs(l1Box.max.x)).toFixed(3)}m`);
console.log(`Folga lateral livre para cada lado: ${(trayOuterX - Math.max(Math.abs(l1Box.min.x), Math.abs(l1Box.max.x))).toFixed(3)}m`);
