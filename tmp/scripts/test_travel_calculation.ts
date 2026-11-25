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

console.log('L1 (1 painel por gaveta):', l1Dims);
console.log('L2 (2 painéis no topo):', l2Dims);

const l2Length = l2Dims.trayLength; // 1.205m
const frontLen = l1Dims.trayLength; // 1.205m
const centerGap = 0.02;

// Se usarmos a fórmula atual:
const oldTravel = Math.max(0.20, frontLen + 0.10);
// Se usarmos a nova fórmula com pequena margem (ex: 35mm):
const margin = 0.035; // 35mm de margem entre a ponta de L2 e a gaveta L1
const targetRearEdgeZ = (l2Length / 2) + margin;
const startRearEdgeZ = centerGap / 2;
const newTravel = +(targetRearEdgeZ - startRearEdgeZ).toFixed(4);

console.log('\n--- COMPARAÇÃO DE CURSO (TRAVEL) ---');
console.log('Curso Antigo (oldTravel):', oldTravel, 'm');
console.log('Curso Novo com margem de 35mm (newTravel):', newTravel, 'm');
console.log('Diferença de avanço excessivo eliminado:', (oldTravel - newTravel).toFixed(3), 'm (', ((oldTravel - newTravel) * 100).toFixed(1), 'cm )');

console.log('\n--- POSIÇÃO FINAL DA ARESTA TRASEIRA DA GAVETA L1 vs ARESTA FRONTAL DE L2 ---');
console.log('Aresta frontal de L2:', +(l2Length / 2).toFixed(3), 'm');
console.log('Com oldTravel -> Aresta traseira de L1 fica em:', +(startRearEdgeZ + oldTravel).toFixed(3), 'm -> VÃO LIVRE:', +((startRearEdgeZ + oldTravel) - (l2Length / 2)).toFixed(3), 'm (FLUTUANDO NO VAZIO)');
console.log('Com newTravel -> Aresta traseira de L1 fica em:', +(startRearEdgeZ + newTravel).toFixed(3), 'm -> VÃO LIVRE:', +((startRearEdgeZ + newTravel) - (l2Length / 2)).toFixed(3), 'm (PEQUENA MARGEM PERFEITA)');
