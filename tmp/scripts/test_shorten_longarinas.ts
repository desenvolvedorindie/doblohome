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
import { CargoBoxSystem } from '../../src/three/CargoBox';
import { DEFAULT_CARGO_BOX_CONFIG } from '../../src/three/solar/SolarDefaults';

console.log('=== TESTE DE DIMENSÕES DO SUBCHASSI ENCURTADO ===');

const cb = new CargoBoxSystem(
  DEFAULT_CARGO_BOX_CONFIG,
  2.06,
  0.40,
  'aluminum',
  'silver',
  'mm',
  true,
  200, // 200mm tank
  2.0,
  1.5,
  'front'
);

const dimsWithTank = cb.calculateSubchassisDimensions(1.00, 1.60);
console.log('Com Baú 1.60m + Tanque 200mm:', dimsWithTank);

const cbNoTank = new CargoBoxSystem(
  DEFAULT_CARGO_BOX_CONFIG,
  2.06,
  0.40,
  'aluminum',
  'silver',
  'mm',
  false, // sem tanque
  200,
  2.0,
  1.5,
  'front'
);
const dimsNoTank = cbNoTank.calculateSubchassisDimensions(1.00, 1.60);
console.log('Com Baú 1.60m SEM Tanque:', dimsNoTank);
