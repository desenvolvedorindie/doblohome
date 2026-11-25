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
import { SolarTrayBuilder } from '../../src/three/SolarTrayBuilder';
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../../src/data/solarPanelPresets';

const p200 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'inohouse-200w')!;
const l1Dims = SolarTrayBuilder.calculateTrayDimensions(1, 'longitudinal', p200);
const l2Dims = SolarTrayBuilder.calculateTrayDimensions(2, 'longitudinal', p200);

const rackWidth = 1.40;
const pillarX = rackWidth / 2 - 0.04 / 2; // 0.68m
const postSize = 0.030;

console.log('--- L1 (GAVETA DESLIZANTE) DIMENSÕES ---');
console.log('Largura da Gaveta L1:', l1Dims.trayWidth, 'm');
console.log('Limites em X da Gaveta L1: [', (-l1Dims.trayWidth/2).toFixed(3), 'a', (l1Dims.trayWidth/2).toFixed(3), ']');

console.log('\n--- PILARES DE SUSTENTAÇÃO ---');
console.log('Posição X dos Pilares: ±', pillarX.toFixed(3), 'm');
console.log('Face interna dos Pilares: ±', (pillarX - postSize/2).toFixed(3), 'm');

const clearanceX = (pillarX - postSize/2) - (l1Dims.trayWidth / 2);
console.log('Folga lateral entre gaveta L1 e pilares:', (clearanceX * 100).toFixed(1), 'cm');

console.log('\n--- L2 (BANDEJA SUPERIOR) DIMENSÕES ---');
console.log('Largura L2:', l2Dims.trayWidth, 'm (X = [', (-l2Dims.trayWidth/2).toFixed(3), 'a', (l2Dims.trayWidth/2).toFixed(3), '])');
console.log('Comprimento L2:', l2Dims.trayLength, 'm');
