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
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../../src/data/solarPanelPresets';
import { SolarTrayBuilder } from '../../src/three/SolarTrayBuilder';

const p200 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'inohouse-200w')!;
const l1Dims = SolarTrayBuilder.calculateTrayDimensions(1, 'longitudinal', p200);
const l2Dims = SolarTrayBuilder.calculateTrayDimensions(2, 'longitudinal', p200);

const length = l1Dims.trayLength; // 1.205m
const zCenter = 0.4125; // centro nominal fechado para gaveta dianteira
const directionSign = 1; // +1 frente
const centerGap = 0.02;

// Fechado:
// Trailing end (traseira da gaveta fechada):
const zTrailingClosed = zCenter - directionSign * (length / 2); // 0.4125 - 0.6025 = -0.19m (ou seja, centerGap/2 = 0.01m)
// Leading end (frente da gaveta fechada):
const zLeadingClosed = zCenter + directionSign * (length / 2); // 0.4125 + 0.6025 = 1.015m

// Margem livre e curso de abertura:
const clearMargin = 0.035;
const l2Length = l2Dims.trayLength;
const travel = (l2Length / 2) - (centerGap / 2) + clearMargin; // ~0.6275m

console.log('--- GEOMETRIA DA GAVETA ---');
console.log('Comprimento da gaveta:', length, 'm');
console.log('Curso de abertura (travel):', travel, 'm');
console.log('Gaveta Fechada: Z = [', zTrailingClosed.toFixed(3), 'a', zLeadingClosed.toFixed(3), ']');
console.log('Gaveta Aberta 100%: Z = [', (zTrailingClosed + travel).toFixed(3), 'a', (zLeadingClosed + travel).toFixed(3), ']');

// 1. Configuração dos 3 Parafusos Guia (2 no final traseiro e 1 no final dianteiro):
// - 2 no final de engaste (traseiro) para não tombar:
//   Parafuso T1: 0.05m do final traseiro
//   Parafuso T2: 0.18m do final traseiro (espaçamento de 13cm entre eles)
// - 1 no final dianteiro:
//   Parafuso F1: 0.05m do final dianteiro
const boltOffsets = [
  -directionSign * (length / 2 - 0.05), // T1: final traseiro
  -directionSign * (length / 2 - 0.18), // T2: reforço de momento para não tombar
  +directionSign * (length / 2 - 0.05)  // F1: final dianteiro
];

console.log('\n--- POSIÇÃO DOS PARAFUSOS ---');
boltOffsets.forEach((off, i) => {
  const zClosed = zCenter + off;
  const zOpen = zClosed + travel;
  const name = i < 2 ? `Parafuso Traseiro #${i+1} (Anti-tombamento)` : `Parafuso Dianteiro #${i+1} (Fim de curso)`;
  console.log(`${name}: Fechado = ${zClosed.toFixed(3)}m | Aberto 100% = ${zOpen.toFixed(3)}m`);
});

// 2. Trilho Fixo do Rack:
// Deve se estender para apoiar os parafusos!
// Quando a gaveta avança até 100%, o parafuso dianteiro alcança zLeadingClosed + travel - 0.05 = (zCenter + length/2 - 0.05) + travel
// E o parafuso traseiro mais recuado começa em zTrailingClosed + 0.05.
// Portanto, o trilho fixo deve cobrir de zTrailingClosed até (zLeadingClosed + travel):
const zFixedMin = zTrailingClosed;
const zFixedMax = zLeadingClosed + travel;
const fixedLength = zFixedMax - zFixedMin;
const fixedCenterZ = (zFixedMin + zFixedMax) / 2;

console.log('\n--- TRILHO GUIA FIXO DO RACK ESTENDIDO ---');
console.log('Início Z:', zFixedMin.toFixed(3), 'm');
console.log('Fim Z (até o final dos parafusos):', zFixedMax.toFixed(3), 'm');
console.log('Comprimento total do trilho fixo:', fixedLength.toFixed(3), 'm');
console.log('Centro Z do trilho fixo:', fixedCenterZ.toFixed(3), 'm');
