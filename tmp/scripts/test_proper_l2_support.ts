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
import { MaterialLibrary } from '../../src/three/Materials';
import { AluminumExtrusionFactory } from '../../src/three/AluminumExtrusion';
import { SolarTrayBuilder } from '../../src/three/SolarTrayBuilder';
import { TrayLevelBuilder } from '../../src/three/tray/TrayLevelBuilder';
import { DEFAULT_SOLAR_PANEL_PRESETS } from '../../src/data/solarPanelPresets';

const p200 = DEFAULT_SOLAR_PANEL_PRESETS.find(p => p.id === 'inohouse-200w')!;
const dimsL2 = SolarTrayBuilder.calculateTrayDimensions(2, 'longitudinal', p200);

const l2Width = dimsL2.trayWidth;   // 1.85m
const l2Length = dimsL2.trayLength; // 1.205m
const postSize = 0.030;
const rackWidth = 1.40;
const pillarX = rackWidth / 2 - 0.04 / 2; // 0.68m
const zCenter = 0.40;
const yFrom = 2.473;
const yLevel2 = 2.563;

// 1. Posições ideais em Z dos pilares (exatamente sob as travessas dianteira e traseira da bandeja L2):
const zFront = zCenter + (l2Length / 2 - postSize / 2);
const zRear = zCenter - (l2Length / 2 - postSize / 2);

// 2. Travessas superiores de apoio (berço) que cobrem a largura total da bandeja L2:
const transLen = Math.max(rackWidth, l2Width); // 1.85m
const yTopCrossbar = yLevel2 - postSize; // centro da travessa superior de berço
const yTopPillar = yTopCrossbar - postSize / 2; // topo do pilar = face inferior da travessa superior
const postH = yTopPillar - yFrom;
const yCenterPillar = yFrom + postH / 2;

console.log('=== NOVO ARRANJO ESTRUTURAL DE SUSTENTAÇÃO DO NÍVEL 2 ===');
console.log('l2Width:', l2Width, 'm | l2Length:', l2Length, 'm');
console.log('Z Dianteiro (Pilar & Travessa):', zFront.toFixed(4), 'm');
console.log('Z Traseiro (Pilar & Travessa):', zRear.toFixed(4), 'm');
console.log('Altura do Pilar (postH):', (postH * 100).toFixed(1), 'cm');
console.log('Topo do Pilar (yTopPillar):', yTopPillar.toFixed(4), 'm');
console.log('Centro da Travessa Superior (yTopCrossbar):', yTopCrossbar.toFixed(4), 'm');
console.log('Comprimento da Travessa Superior (transLen):', transLen.toFixed(4), 'm');
console.log('Face Superior da Travessa Superior:', (yTopCrossbar + postSize / 2).toFixed(4), 'm');
console.log('Face Inferior da Bandeja L2:', (yLevel2 - postSize / 2).toFixed(4), 'm');

const gap = (yLevel2 - postSize / 2) - (yTopCrossbar + postSize / 2);
console.log('Folga vertical entre Travessa Superior e Bandeja L2:', gap.toFixed(6), 'm (ZERO = CONTATO PERFEITO)');
