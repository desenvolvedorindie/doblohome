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
import { BaseRackBuilder } from '../../src/three/BaseRackBuilder';
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../../src/data/solarPanelPresets';
import { SolarTrayBuilder } from '../../src/three/SolarTrayBuilder';

const p200 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'inohouse-200w')!;
const l1Dims = SolarTrayBuilder.calculateTrayDimensions(1, 'longitudinal', p200);
const length = l1Dims.trayLength; // 1.205m
const zCenter = -0.1875; // Gaveta dianteira
const directionSign = +1;
const travel = 0.6275;

console.log('=== GAVETA DIANTEIRA ===');
console.log('zCenter:', zCenter);
console.log('length:', length);
console.log('travel:', travel);

// Parafusos fechados:
const s1_closed = zCenter - directionSign * (length / 2 - 0.05);
const s2_closed = zCenter - directionSign * (length / 2 - 0.18);
const s3_closed = zCenter + directionSign * (length / 2 - 0.05);

console.log('Parafusos fechados:');
console.log('S1 (Traseiro 1):', s1_closed.toFixed(3));
console.log('S2 (Traseiro 2):', s2_closed.toFixed(3));
console.log('S3 (Dianteiro):', s3_closed.toFixed(3));

// Parafusos abertos:
const s1_open = s1_closed + directionSign * travel;
const s2_open = s2_closed + directionSign * travel;
const s3_open = s3_closed + directionSign * travel;

console.log('\nParafusos abertos:');
console.log('S1 (Traseiro 1):', s1_open.toFixed(3));
console.log('S2 (Traseiro 2):', s2_open.toFixed(3));
console.log('S3 (Dianteiro):', s3_open.toFixed(3));

// Se o trilho fixo for baseTrackLength = length (sem extensão):
console.log('\nTrilho fixo atual (sem extensão):');
console.log('Z min:', (zCenter - length / 2).toFixed(3), 'Z max:', (zCenter + length / 2).toFixed(3));

// Se o trilho fixo se estende com extraTrack = 0.35 * length (~0.42m):
const extraTrack1 = length * 0.35;
console.log(`\nTrilho fixo com extraTrack = length * 0.35 (${extraTrack1.toFixed(3)}m):`);
console.log('Z min:', (zCenter - length / 2).toFixed(3), 'Z max:', (zCenter + length / 2 + extraTrack1).toFixed(3));
console.log('Cobre S2 aberto (0.205)?', (zCenter + length / 2 + extraTrack1) >= s2_open);

// Se o trilho fixo se estende com extraTrack = travel (~0.628m):
const extraTrack2 = travel;
console.log(`\nTrilho fixo com extraTrack = travel (${extraTrack2.toFixed(3)}m):`);
console.log('Z min:', (zCenter - length / 2).toFixed(3), 'Z max:', (zCenter + length / 2 + extraTrack2).toFixed(3));
console.log('Cobre S3 aberto (1.180)?', (zCenter + length / 2 + extraTrack2) >= s3_open);
