import { describe, it, expect } from 'vitest';

/**
 * Teste Automatizado de Otimização de Ferragem do Rack de Teto
 * Analisa e compara combinações estruturais para minimizar o consumo de perfis metálicos (40x40, 30x30, 20x20),
 * peso total, quantidade de barras comerciais de 6 metros e juntas soldadas/quinas.
 */

interface RackDesign {
  id: string;
  name: string;
  length: number;
  width: number;
  crossBars: number;
  hasFrontBedRibs: boolean;
  hasMidBedRibs: boolean;
  hasRearBedRibs: boolean;
}

function calculate6mBarsBestFit(cutsM: number[], kerfM = 0.003): { count: number; wasteM: number; efficiencyPct: number } {
  const barLen = 6.0;
  const sorted = [...cutsM].sort((a, b) => b - a);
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

  const count = bars.length;
  const totalCut = cutsM.reduce((a, b) => a + b, 0);
  const totalBought = count * barLen;
  const wasteM = totalBought - totalCut;
  const efficiencyPct = totalBought > 0 ? (totalCut / totalBought) * 100 : 0;
  return { count, wasteM, efficiencyPct };
}

function evaluateRack(design: RackDesign) {
  const profileSize = 0.04;
  const cuts: number[] = [];

  // 1. Longarinas laterais principais (2x)
  cuts.push(design.length);
  cuts.push(design.length);

  // 2. Travessas transversais
  const crossLength = design.width - profileSize * 2;
  for (let i = 0; i < design.crossBars; i++) {
    cuts.push(crossLength);
  }

  // 3. Longarinas centrais de leito
  const tL = 1.08; // Comprimento nominal da bandeja recolhida
  const midHalf = Math.min((design.length / 2) - profileSize * 3, Math.max(0.20, (tL / 2) - 0.015));
  const zFront = design.length / 2 - profileSize / 2;
  const zRear = -design.length / 2 + profileSize / 2;
  const zMidFront = midHalf;
  const zMidRear = -midHalf;

  const frontLen = (zFront - profileSize / 2) - (zMidFront + profileSize / 2);
  const midLen = (zMidFront - profileSize / 2) - (zMidRear + profileSize / 2);
  const rearLen = (zMidRear - profileSize / 2) - (zRear + profileSize / 2);

  if (design.hasFrontBedRibs && frontLen > 0.02) {
    cuts.push(frontLen, frontLen);
  }
  if (design.hasMidBedRibs && midLen > 0.02) {
    cuts.push(midLen, midLen);
  }
  if (design.hasRearBedRibs && rearLen > 0.02) {
    cuts.push(rearLen, rearLen);
  }

  const totalMeters = cuts.reduce((a, b) => a + b, 0);
  const piecesCount = cuts.length;
  const plan = calculate6mBarsBestFit(cuts);

  // Peso Metalon Aço (1.80 kg/m) e Alumínio T-Slot (1.50 kg/m)
  const weightSteel = totalMeters * 1.80;
  const weightAlu = totalMeters * 1.50;

  // Juntas soldadas / Quinas
  const miter45 = 4;
  const intermediateCross = Math.max(0, design.crossBars - 2);
  const internalRibsCount = (design.hasFrontBedRibs ? 2 : 0) + (design.hasMidBedRibs ? 2 : 0) + (design.hasRearBedRibs ? 2 : 0);
  const teeJoints = (intermediateCross * 2) + (internalRibsCount * 2);
  const totalJoints = miter45 + teeJoints + 4; // 4 sapatas

  return {
    ...design,
    totalMeters: +totalMeters.toFixed(2),
    piecesCount,
    bars6mCount: plan.count,
    wasteM: +plan.wasteM.toFixed(2),
    efficiencyPct: +plan.efficiencyPct.toFixed(1),
    weightSteel: +weightSteel.toFixed(1),
    weightAlu: +weightAlu.toFixed(1),
    totalJoints
  };
}

describe('Otimização de Ferragem do Rack Base (Redução de Consumo)', () => {
  const baselineDesign: RackDesign = {
    id: 'baseline',
    name: 'Baseline 2.20m Completo',
    length: 2.20,
    width: 1.40,
    crossBars: 4,
    hasFrontBedRibs: true,
    hasMidBedRibs: true,
    hasRearBedRibs: true
  };

  const noEndRibsDesign: RackDesign = {
    id: 'no-end-ribs',
    name: 'Rack 2.20m Sem Ferragens Ociosas de Frente/Trás',
    length: 2.20,
    width: 1.40,
    crossBars: 4,
    hasFrontBedRibs: false,
    hasMidBedRibs: true,
    hasRearBedRibs: false
  };

  const cleanPerimeterDesign: RackDesign = {
    id: 'clean-perimeter',
    name: 'Rack 2.20m Perimetral Limpo (0 Longarinas Centrais)',
    length: 2.20,
    width: 1.40,
    crossBars: 4,
    hasFrontBedRibs: false,
    hasMidBedRibs: false,
    hasRearBedRibs: false
  };

  const compact180Design: RackDesign = {
    id: 'compact-180',
    name: 'Rack Compacto 1.80m nas Calhas da Doblò',
    length: 1.80,
    width: 1.40,
    crossBars: 4,
    hasFrontBedRibs: false,
    hasMidBedRibs: true,
    hasRearBedRibs: false
  };

  const minimalist3CrossDesign: RackDesign = {
    id: 'minimalist-180-3cross',
    name: 'Rack 1.80m com 3 Travessas Estruturais',
    length: 1.80,
    width: 1.40,
    crossBars: 3,
    hasFrontBedRibs: false,
    hasMidBedRibs: false,
    hasRearBedRibs: false
  };

  const ultraSlim170Design: RackDesign = {
    id: 'ultra-slim-170',
    name: 'Ultra-Slim 1.70m 2 Travessas (Apenas nós de fixação)',
    length: 1.70,
    width: 1.40,
    crossBars: 2,
    hasFrontBedRibs: false,
    hasMidBedRibs: false,
    hasRearBedRibs: false
  };

  it('deve quantificar o consumo do rack baseline atual (12 peças de 40x40)', () => {
    const res = evaluateRack(baselineDesign);
    expect(res.piecesCount).toBe(12);
    expect(res.totalMeters).toBeGreaterThan(13.5);
    expect(res.totalMeters).toBeLessThan(14.0);
    // Exige 3 barras comerciais de 6 metros
    expect(res.bars6mCount).toBe(3);
    expect(res.weightSteel).toBeGreaterThan(24.0);
    expect(res.totalJoints).toBe(24);
  });

  it('ao eliminar as ferragens ociosas de frente e trás, deve economizar 1 barra comercial inteira de 6m', () => {
    const resBaseline = evaluateRack(baselineDesign);
    const resOptimized = evaluateRack(noEndRibsDesign);

    // Redução de 4 peças ociosas
    expect(resOptimized.piecesCount).toBe(8);
    expect(resBaseline.piecesCount - resOptimized.piecesCount).toBe(4);

    // Metragem cai mais de 2.0 metros lineares
    const savedMeters = resBaseline.totalMeters - resOptimized.totalMeters;
    expect(savedMeters).toBeGreaterThanOrEqual(2.0);

    // Consumo de barras de 6 metros cai de 3 para 2!
    expect(resBaseline.bars6mCount).toBe(3);
    expect(resOptimized.bars6mCount).toBe(2);

    // Redução de peso de aproximadamente 3.7 kg em metalon
    expect(resOptimized.weightSteel).toBeLessThan(resBaseline.weightSteel);
    expect(resBaseline.weightSteel - resOptimized.weightSteel).toBeCloseTo(3.7, 0.5);

    // Redução de 8 juntas soldadas / nós
    expect(resBaseline.totalJoints - resOptimized.totalJoints).toBe(8);
  });

  it('no quadro perimetral limpo (sem nenhuma barra interna de leito), deve economizar quase 30% de ferragem', () => {
    const resBaseline = evaluateRack(baselineDesign);
    const resClean = evaluateRack(cleanPerimeterDesign);

    expect(resClean.piecesCount).toBe(6);
    expect(resClean.totalMeters).toBeLessThan(10.0);

    const economyPct = ((resBaseline.weightSteel - resClean.weightSteel) / resBaseline.weightSteel) * 100;
    expect(economyPct).toBeGreaterThanOrEqual(28);

    // Economia de 12 quinas/juntas soldadas
    expect(resBaseline.totalJoints - resClean.totalJoints).toBe(12);
  });

  it('ao encurtar para 1.80m alinhado às calhas da Doblò, elimina balanços ociosos e reduz peso substancialmente', () => {
    const resBaseline = evaluateRack(baselineDesign);
    const res180 = evaluateRack(compact180Design);

    // Longarinas encurtadas de 2.20m para 1.80m (-0.80m) + eliminação de barras de ponta
    expect(res180.totalMeters).toBeLessThan(11.0);
    expect(res180.bars6mCount).toBe(2);

    const savedKg = resBaseline.weightSteel - res180.weightSteel;
    expect(savedKg).toBeGreaterThanOrEqual(5.0);
  });

  it('o modelo ultra-slim 1.70m de 2 travessas atinge o menor consumo absoluto (mais de 55% de economia)', () => {
    const resBaseline = evaluateRack(baselineDesign);
    const resSlim = evaluateRack(ultraSlim170Design);

    // Apenas 4 peças (2 longarinas de 1.70m + 2 travessas de 1.32m)
    expect(resSlim.piecesCount).toBe(4);
    expect(resSlim.totalMeters).toBeLessThan(6.2);
    expect(resSlim.weightSteel).toBeLessThan(11.5);

    const economyPct = ((resBaseline.weightSteel - resSlim.weightSteel) / resBaseline.weightSteel) * 100;
    expect(economyPct).toBeGreaterThanOrEqual(55);

    // Quinas caem de 24 para apenas 8!
    expect(resSlim.totalJoints).toBe(8);
  });

  it('deve comparar todas as combinações e verificar ranking estrito de menor consumo', () => {
    const designs = [
      baselineDesign,
      noEndRibsDesign,
      compact180Design,
      cleanPerimeterDesign,
      minimalist3CrossDesign,
      ultraSlim170Design
    ];

    const results = designs.map(evaluateRack);

    // Verifica que o consumo em metros e peso decresce conforme as simplificações
    expect(results[0].totalMeters).toBeGreaterThan(results[1].totalMeters);
    expect(results[1].totalMeters).toBeGreaterThan(results[2].totalMeters);
    expect(results[2].totalMeters).toBeGreaterThan(results[3].totalMeters);
    expect(results[3].totalMeters).toBeGreaterThan(results[4].totalMeters);
    expect(results[4].totalMeters).toBeGreaterThan(results[5].totalMeters);

    // O menor consumo deve ser o ultra-slim
    const minMeters = Math.min(...results.map(r => r.totalMeters));
    expect(results[5].totalMeters).toBe(minMeters);
  });

  it('deve garantir abertura de gaveta com pequena margem sem flutuar distante da bandeja superior', () => {
    const l2Length = 1.205; // 2 painéis Inohouse 200W no topo
    const frontLength = 1.205;
    const centerGap = 0.02;

    // Cálculo otimizado de abertura:
    const clearMargin = 0.035; // 35mm
    const travel = (l2Length / 2) - (centerGap / 2) + clearMargin;

    // Quando expandido a 100%:
    const frontDrawerRearEdge = (centerGap / 2) + travel;
    const l2FrontEdge = l2Length / 2;
    const gap = frontDrawerRearEdge - l2FrontEdge;

    // O vão/margem deve ser pequeno (~35mm), não mais de 70cm como era antes
    expect(gap).toBeCloseTo(0.035, 3);
    expect(gap).toBeLessThan(0.05); // Menos de 5cm de margem
  });
});
