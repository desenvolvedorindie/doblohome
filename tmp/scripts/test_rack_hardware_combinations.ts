// Mock browser globals for node execution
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
import { MaterialLibrary } from '../../src/three/Materials';

/**
 * Simulador de Variações do Rack Base para Minimização de Ferragem
 */

// Helper 1D cutting stock calculator (6m bar)
function calculate6mBars(cutLengthsM: number[], kerfM = 0.003): { barsCount: number; wasteM: number; efficiencyPct: number } {
  const barLen = 6.0;
  const sorted = [...cutLengthsM].sort((a, b) => b - a);
  const bars: number[] = [];

  for (const piece of sorted) {
    let placed = false;
    for (let i = 0; i < bars.length; i++) {
      if (bars[i] + piece + kerfM <= barLen) {
        bars[i] += piece + kerfM;
        placed = true;
        break;
      }
    }
    if (!placed) {
      bars.push(piece);
    }
  }

  const barsCount = bars.length;
  const totalCutM = cutLengthsM.reduce((a, b) => a + b, 0);
  const totalBoughtM = barsCount * barLen;
  const wasteM = totalBoughtM - totalCutM;
  const efficiencyPct = totalBoughtM > 0 ? (totalCutM / totalBoughtM) * 100 : 0;

  return { barsCount, wasteM, efficiencyPct };
}

interface RackConfigVariation {
  id: string;
  name: string;
  description: string;
  rackLength: number;
  rackWidth: number;
  crossBarCount: number; // 4, 3, 2
  includeFrontLongitudinalSpan: boolean;
  includeMidLongitudinalSpan: boolean;
  includeRearLongitudinalSpan: boolean;
}

const variations: RackConfigVariation[] = [
  {
    id: 'V1_BASELINE',
    name: '1. Baseline Atual (Full 2.20m)',
    description: 'Rack 2.20m com 4 travessas + 6 longarinas centrais (2 frente, 2 meio, 2 trás)',
    rackLength: 2.20,
    rackWidth: 1.40,
    crossBarCount: 4,
    includeFrontLongitudinalSpan: true,
    includeMidLongitudinalSpan: true,
    includeRearLongitudinalSpan: true,
  },
  {
    id: 'V2_NO_END_SPANS',
    name: '2. Sem Longarinas de Ponta (2.20m)',
    description: 'Rack 2.20m com 4 travessas + apenas 2 longarinas centrais de apoio no meio (remove 4 barras ociosas de frente/trás)',
    rackLength: 2.20,
    rackWidth: 1.40,
    crossBarCount: 4,
    includeFrontLongitudinalSpan: false,
    includeMidLongitudinalSpan: true,
    includeRearLongitudinalSpan: false,
  },
  {
    id: 'V3_CLEAN_PERIMETER',
    name: '3. Quadro Perimetral Limpo (2.20m)',
    description: 'Rack 2.20m com 4 travessas e ZERO longarinas centrais (trilhos fixados direto nas travessas transversais)',
    rackLength: 2.20,
    rackWidth: 1.40,
    crossBarCount: 4,
    includeFrontLongitudinalSpan: false,
    includeMidLongitudinalSpan: false,
    includeRearLongitudinalSpan: false,
  },
  {
    id: 'V4_COMPACT_180',
    name: '4. Rack Compacto 1.80m (Calha Doblò)',
    description: 'Encurta o rack para 1.80m (ancoragem calhas ±0.85m), 4 travessas, apenas apoio central do leito',
    rackLength: 1.80,
    rackWidth: 1.40,
    crossBarCount: 4,
    includeFrontLongitudinalSpan: false,
    includeMidLongitudinalSpan: true,
    includeRearLongitudinalSpan: false,
  },
  {
    id: 'V5_COMPACT_3CROSS_180',
    name: '5. Rack 1.80m com 3 Travessas',
    description: 'Rack 1.80m, 3 travessas (Frente, Trás, Centro), sem nenhuma barra interna de leito',
    rackLength: 1.80,
    rackWidth: 1.40,
    crossBarCount: 3,
    includeFrontLongitudinalSpan: false,
    includeMidLongitudinalSpan: false,
    includeRearLongitudinalSpan: false,
  },
  {
    id: 'V6_ULTRA_SLIM_170',
    name: '6. Ultra-Slim 1.70m "H" (2 Travessas)',
    description: 'Comprimento exato do vão das calhas (1.70m), apenas 2 travessas coincidentes com as sapatas',
    rackLength: 1.70,
    rackWidth: 1.40,
    crossBarCount: 2,
    includeFrontLongitudinalSpan: false,
    includeMidLongitudinalSpan: false,
    includeRearLongitudinalSpan: false,
  }
];

function simulateRack(v: RackConfigVariation) {
  const profileSize = 0.04;
  const pieces40: { label: string; length: number }[] = [];

  // 1. Longarinas laterais principais (2x)
  pieces40.push({ label: 'Longarina Lateral Esquerda', length: v.rackLength });
  pieces40.push({ label: 'Longarina Lateral Direita', length: v.rackLength });

  // 2. Travessas transversais
  const crossLen = +(v.rackWidth - profileSize * 2).toFixed(3); // 1.32m
  for (let i = 0; i < v.crossBarCount; i++) {
    pieces40.push({ label: `Travessa Transversal #${i + 1}`, length: crossLen });
  }

  // 3. Segmentos longitudinais de apoio (se houver)
  // Largura bandeja padrão: tL = 1.08m
  const tL = 1.08;
  const midHalf = Math.min((v.rackLength / 2) - profileSize * 3, Math.max(0.20, (tL / 2) - 0.015));
  const zCenter = 0;
  const zFront = zCenter + v.rackLength / 2 - profileSize / 2;
  const zRear = zCenter - v.rackLength / 2 + profileSize / 2;
  const zMidFront = zCenter + midHalf;
  const zMidRear = zCenter - midHalf;

  const spans: { len: number; active: boolean; label: string }[] = [
    {
      len: +((zFront - profileSize / 2) - (zMidFront + profileSize / 2)).toFixed(3),
      active: v.includeFrontLongitudinalSpan,
      label: 'Longarina Dianteira do Leito'
    },
    {
      len: +((zMidFront - profileSize / 2) - (zMidRear + profileSize / 2)).toFixed(3),
      active: v.includeMidLongitudinalSpan,
      label: 'Longarina Central do Leito'
    },
    {
      len: +((zMidRear - profileSize / 2) - (zRear + profileSize / 2)).toFixed(3),
      active: v.includeRearLongitudinalSpan,
      label: 'Longarina Traseira do Leito'
    }
  ];

  spans.forEach(span => {
    if (span.active && span.len > 0.02) {
      // 2 lados (esquerda e direita do centro)
      pieces40.push({ label: `${span.label} (Esq)`, length: span.len });
      pieces40.push({ label: `${span.label} (Dir)`, length: span.len });
    }
  });

  const cuts40 = pieces40.map(p => p.length);
  const totalMeters40 = +cuts40.reduce((a, b) => a + b, 0).toFixed(2);
  const piecesCount = pieces40.length;

  // Juntas soldadas / Quinas
  const miter45 = 4; // 4 cantos em 45 do quadro perimetral
  const intermediateCross = Math.max(0, v.crossBarCount - 2);
  let teeJoints = intermediateCross * 2;
  const internalLongitudinalCount = pieces40.filter(p => p.label.includes('Leito')).length;
  teeJoints += internalLongitudinalCount * 2;
  const mounts = 4; // 4 sapatas
  const totalJoints = miter45 + teeJoints + mounts;

  // Peso: Steel 40x40 @ 1.80 kg/m | Alu T-Slot 40x40 @ 1.50 kg/m
  const weightSteel = +(totalMeters40 * 1.80).toFixed(1);
  const weightAlu = +(totalMeters40 * 1.50).toFixed(1);

  // Aproveitamento de corte em barras comerciais de 6 metros
  const plan6m = calculate6mBars(cuts40);

  return {
    ...v,
    piecesCount,
    pieces40,
    totalMeters40,
    totalJoints,
    teeJoints,
    weightSteel,
    weightAlu,
    bars6mCount: plan6m.barsCount,
    waste6mM: +plan6m.wasteM.toFixed(2),
    efficiencyPct: +plan6m.efficiencyPct.toFixed(1)
  };
}

console.log('='.repeat(95));
console.log('       ESTUDO DE OTIMIZAÇÃO DE FERRAGEM DO RACK BASE (PERFIL 40x40)');
console.log('='.repeat(95));

const results = variations.map(simulateRack);
const baseline = results[0];

console.log(
  '| ' +
  'Variação'.padEnd(35) + '| ' +
  'Peças'.padEnd(7) + '| ' +
  'Metros'.padEnd(8) + '| ' +
  'Barras 6m'.padEnd(10) + '| ' +
  'Aço (kg)'.padEnd(10) + '| ' +
  'Alu (kg)'.padEnd(10) + '| ' +
  'Quinas'.padEnd(8) + '| ' +
  'Econ. Aço'.padEnd(10) + '|'
);
console.log('-'.repeat(108));

results.forEach(r => {
  const savedM = baseline.totalMeters40 - r.totalMeters40;
  const savedKg = +(baseline.weightSteel - r.weightSteel).toFixed(1);
  const savedPct = +((savedKg / baseline.weightSteel) * 100).toFixed(1);
  const econStr = savedKg > 0 ? `-${savedKg}kg (-${savedPct}%)` : 'Baseline';

  console.log(
    '| ' +
    r.name.padEnd(35) + '| ' +
    String(r.piecesCount).padEnd(7) + '| ' +
    `${r.totalMeters40.toFixed(2)}m`.padEnd(8) + '| ' +
    `${r.bars6mCount} un`.padEnd(10) + '| ' +
    `${r.weightSteel.toFixed(1)} kg`.padEnd(10) + '| ' +
    `${r.weightAlu.toFixed(1)} kg`.padEnd(10) + '| ' +
    String(r.totalJoints).padEnd(8) + '| ' +
    econStr.padEnd(10) + '|'
  );
});

console.log('='.repeat(95));
console.log('\n--- DETALHAMENTO DAS ECONOMIAS ---');
results.slice(1).forEach(r => {
  const savedM = +(baseline.totalMeters40 - r.totalMeters40).toFixed(2);
  const savedKgSteel = +(baseline.weightSteel - r.weightSteel).toFixed(1);
  const savedKgAlu = +(baseline.weightAlu - r.weightAlu).toFixed(1);
  const savedPct = +((savedKgSteel / baseline.weightSteel) * 100).toFixed(1);
  const savedBars = baseline.bars6mCount - r.bars6mCount;
  const savedJoints = baseline.totalJoints - r.totalJoints;

  console.log(`\n▶ ${r.name}`);
  console.log(`  Descrição: ${r.description}`);
  console.log(`  - Metragem economizada: ${savedM} m lineares de perfil 40x40 (-${savedPct}%)`);
  console.log(`  - Redução de peso: -${savedKgSteel} kg (Metalon Aço) / -${savedKgAlu} kg (Alumínio T-Slot)`);
  console.log(`  - Barras de 6m economizadas: ${savedBars > 0 ? `Economiza ${savedBars} barra inteira!` : 'Mesma quantidade de barras'}`);
  console.log(`  - Menos soldas / juntas (quinas): -${savedJoints} juntas a menos para cortar, gabaritar, soldar e desbastar`);
});
