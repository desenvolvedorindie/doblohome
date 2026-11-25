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
const sys = new SolarSystem(scene);

console.log('=== ANALISANDO BARRAS DO NÍVEL SUPERIOR (SPACER POSTS & BANDEJA L2) ===');

const bars: { label: string; spec: string; length: number; x: number; y: number; z: number }[] = [];

sys.group.traverse((obj: any) => {
  if (!obj.isMesh || !obj.userData || !obj.userData.isBar) return;
  const pos = new THREE.Vector3();
  obj.getWorldPosition(pos);
  const label = obj.userData.barLabel || '';
  if (
    label.includes('Superior') ||
    label.includes('Pilar') ||
    label.includes('Nível 2')
  ) {
    bars.push({
      label,
      spec: obj.userData.profileSpec || '',
      length: Number(obj.userData.barLength) || 0,
      x: +pos.x.toFixed(3),
      y: +pos.y.toFixed(3),
      z: +pos.z.toFixed(3)
    });
  }
});

bars.forEach((b, i) => {
  console.log(`#${i+1}: ${b.label.padEnd(42)} | len=${b.length.toFixed(3)}m | pos=(${b.x}, ${b.y}, ${b.z}) | spec=${b.spec}`);
});

const transBars = bars.filter(b => b.label.includes('Travessa Superior'));
const totalTransLen = transBars.reduce((acc, b) => acc + b.length, 0);
console.log(`\nTravessas Superiores (Dianteira + Traseira): ${transBars.length} barras, total = ${totalTransLen.toFixed(3)}m`);
console.log(`Peso economizado em Metalon Aço 30x30: ${(totalTransLen * 1.35).toFixed(2)} kg`);
console.log(`Peso economizado em Alumínio 30x30: ${(totalTransLen * 0.85).toFixed(2)} kg`);
