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
import { CargoBoxSystem } from '../../src/three/CargoBox';

const zCenter = 0.40;
const boxL = 1.60;
const halfL = (boxL * 1.025) / 2; // 0.82m

console.log('=== TESTE DE ENCURTAMENTO FRONTAL E POSIÇÃO DAS TORRES ===');

// Se as torres dianteiras forem mais para a frente:
// Ex: frontTowerZ pode ir para zCenter + 0.80 = 1.20m (ou alinhada com a sapata dianteira em 1.25m)
const frontTowerZ = 1.20; // 1.20m (era 1.105m, avançou quase 10cm para a frente!)
const rearTowerZ = -0.45; // alinhada com a sapata traseira (-0.45m)
console.log('Distância entre torres dianteira e traseira:', frontTowerZ - rearTowerZ); // 1.65m

// E o subchassi na frente:
// Sapata dianteira: Z = 1.25m (vai de 1.21 a 1.29)
// Travessa dianteira: centro em Z = 1.30m (vai de 1.28 a 1.32)
// Extremidade frontal da longarina: Z = 1.32m
// Extremidade traseira da longarina: Z = -0.58m
const zFrontEnd = 1.32;
const zRearEnd = -0.58;
const newLength = zFrontEnd - zRearEnd; // 1.90m
const newZCenter = (zFrontEnd + zRearEnd) / 2; // 0.37m
console.log('Novo comprimento do subchassi:', newLength);
console.log('Novo centro Z:', newZCenter);
console.log('Balanço frontal além da sapata:', zFrontEnd - 1.29); // apenas 3cm além da sapata!
