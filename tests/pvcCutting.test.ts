import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { extractPvcCutStats } from '../src/utils/pvcUtils';
import { WaterTankPipesBuilder } from '../src/three/power/WaterTankPipesBuilder';

describe('extractPvcCutStats - PVC Pipe Cutting Plan for Water Tank', () => {
  it('calculates the 5 pipe cuts and 1D nesting for standard 2.20m structure with Ø200mm pipe and central Tee', () => {
    const stats = extractPvcCutStats({
      enabled: true,
      lengthMm: 2200,
      diameterMm: 200,
      connectionPosition: 'front'
    });

    expect(stats.enabled).toBe(true);
    expect(stats.diameterMm).toBe(200);
    expect(stats.radiusMm).toBe(100);
    expect(stats.connectionPosition).toBe('front');

    // 5 peças: 2 laterais + 2 transversais (divididas pelo Tê) + 1 niple vertical (Tê ao Cap)
    expect(stats.totalPieces).toBe(5);
    expect(stats.cutItems.length).toBe(5);

    const lateralLeft = stats.cutItems.find((c) => c.key === 'pvc_lateral_left')!;
    const lateralRight = stats.cutItems.find((c) => c.key === 'pvc_lateral_right')!;
    const transLeft = stats.cutItems.find((c) => c.key === 'pvc_transverse_left')!;
    const transRight = stats.cutItems.find((c) => c.key === 'pvc_transverse_right')!;
    const vertNipple = stats.cutItems.find((c) => c.key === 'pvc_vertical_nipple')!;

    expect(lateralLeft.lengthMm).toBe(1885);
    expect(lateralRight.lengthMm).toBe(1885);
    expect(transLeft.lengthMm).toBe(390);
    expect(transRight.lengthMm).toBe(390);
    expect(vertNipple.lengthMm).toBe(100);

    // Metros lineares totais (1885 + 1885 + 390 + 390 + 100 = 4650 mm = 4.65 m)
    expect(stats.totalLinearMeters).toBe(4.65);

    // Capacidade útil montada
    expect(stats.totalCapacityL).toBeGreaterThan(120);

    // Plano de corte comercial de 6 metros
    // Como a soma é ~4.57m + cortes, cabe com folga em apenas 1 barra de 6m
    expect(stats.plan6m.length).toBe(1);
    expect(stats.plan6m[0].barLengthMm).toBe(6000);
    expect(stats.plan6m[0].efficiencyPct).toBeGreaterThan(70);
    expect(stats.plan6m[0].wasteMm).toBeGreaterThan(1000);

    // Plano de corte comercial de 3 metros (exige 2 barras de 3m)
    expect(stats.plan3m.length).toBe(2);
    stats.plan3m.forEach((bar) => {
      expect(bar.barLengthMm).toBe(3000);
      expect(bar.usedMm).toBeLessThanOrEqual(3000);
    });

    // Conexões hidráulicas necessárias (Joelhos, Tê 90°, CAPs, Bocal/Tampinha, etc.)
    expect(stats.fittings.length).toBeGreaterThanOrEqual(7);
    expect(stats.fittings.some((f) => f.key === 'fit_elbow_90' && f.qty === 2)).toBe(true);
    expect(stats.fittings.some((f) => f.key === 'fit_tee_90' && f.qty === 1)).toBe(true);
    expect(stats.fittings.some((f) => f.key === 'fit_cap' && f.qty === 3)).toBe(true);
    expect(stats.fittings.some((f) => f.key === 'fit_filler' && f.qty === 1)).toBe(true);
  });

  it('allows configuring connection position to rear (traseira do rack)', () => {
    const statsRear = extractPvcCutStats({
      enabled: true,
      lengthMm: 2200,
      diameterMm: 200,
      connectionPosition: 'rear'
    });

    expect(statsRear.connectionPosition).toBe('rear');
    expect(statsRear.totalPieces).toBe(5);

    const transLeft = statsRear.cutItems.find((c) => c.key === 'pvc_transverse_left')!;
    expect(transLeft.label).toContain('Traseiro');
    expect(transLeft.notes).toContain('traseira da van');

    const capFitting = statsRear.fittings.find((f) => f.key === 'fit_cap')!;
    expect(capFitting.notes).toContain('dianteiras');
  });

  it('handles custom diameter (e.g. Ø150mm and length 1800mm)', () => {
    const stats = extractPvcCutStats({
      enabled: true,
      lengthMm: 1800,
      diameterMm: 150
    });

    expect(stats.diameterMm).toBe(150);
    expect(stats.radiusMm).toBe(75);
    expect(stats.totalPieces).toBe(5);
    expect(stats.totalLinearMeters).toBeLessThan(4.5);
    expect(stats.plan6m.length).toBe(1);
  });

  it('respects enabled flag and defaults', () => {
    const disabledStats = extractPvcCutStats({ enabled: false });
    expect(disabledStats.enabled).toBe(false);

    const defaultStats = extractPvcCutStats(undefined);
    expect(defaultStats.enabled).toBe(true);
    expect(defaultStats.diameterMm).toBe(200);
    expect(defaultStats.connectionPosition).toBe('front');
    expect(defaultStats.connectionSide).toBe('center');
  });

  it('allows choosing water inlet (T pipe) on the left side (motorista) or right side (passageiro)', () => {
    const statsLeft = extractPvcCutStats({
      enabled: true,
      lengthMm: 2200,
      diameterMm: 200,
      connectionPosition: 'front',
      connectionSide: 'left'
    });

    expect(statsLeft.connectionSide).toBe('left');
    const transLeft = statsLeft.cutItems.find((c) => c.key === 'pvc_transverse_left')!;
    const transRight = statsLeft.cutItems.find((c) => c.key === 'pvc_transverse_right')!;

    // No lado esquerdo, o cano esquerdo fica curto e o direito longo
    expect(transLeft.lengthMm).toBeLessThan(transRight.lengthMm);
    // A soma dos dois canos transversais continua sendo 780mm (390 + 390)
    expect(transLeft.lengthMm + transRight.lengthMm).toBe(780);

    const statsRight = extractPvcCutStats({
      enabled: true,
      lengthMm: 2200,
      diameterMm: 200,
      connectionPosition: 'front',
      connectionSide: 'right'
    });

    expect(statsRight.connectionSide).toBe('right');
    const transLeftR = statsRight.cutItems.find((c) => c.key === 'pvc_transverse_left')!;
    const transRightR = statsRight.cutItems.find((c) => c.key === 'pvc_transverse_right')!;

    // No lado direito, o cano direito fica curto e o esquerdo longo
    expect(transRightR.lengthMm).toBeLessThan(transLeftR.lengthMm);
    expect(transLeftR.lengthMm + transRightR.lengthMm).toBe(780);

    // Com teeOffsetMm customizado
    const statsOffset = extractPvcCutStats({
      enabled: true,
      lengthMm: 2200,
      diameterMm: 200,
      connectionPosition: 'rear',
      teeOffsetMm: 150
    });
    expect(statsOffset.connectionPosition).toBe('rear');
    const transLeftOff = statsOffset.cutItems.find((c) => c.key === 'pvc_transverse_left')!;
    const transRightOff = statsOffset.cutItems.find((c) => c.key === 'pvc_transverse_right')!;
    expect(transLeftOff.lengthMm).toBe(390 + 150);
    expect(transRightOff.lengthMm).toBe(390 - 150);
  });

  it('supports water inlet on lateral pipes (motorista/passageiro) with front/middle/rear longitudinal positions', () => {
    const statsLateralLeft = extractPvcCutStats({
      enabled: true,
      lengthMm: 2200,
      diameterMm: 200,
      connectionPosition: 'front',
      inletLocation: 'lateral',
      connectionSide: 'left',
      lateralTeePosition: 'middle'
    });

    expect(statsLateralLeft.inletLocation).toBe('lateral');
    expect(statsLateralLeft.connectionSide).toBe('left');
    expect(statsLateralLeft.lateralTeePosition).toBe('middle');
    expect(statsLateralLeft.totalPieces).toBe(5);

    // Na lateral, a travessa é inteiriça (vão livre entre joelhos = 850mm)
    const transPiece = statsLateralLeft.cutItems.find((c) => c.key === 'pvc_transverse');
    expect(transPiece).toBeDefined();
    expect(transPiece!.lengthMm).toBe(930);

    // O lado oposto (direito) é um cano inteiriço
    const oppositePiece = statsLateralLeft.cutItems.find((c) => c.key === 'pvc_lateral_opposite');
    expect(oppositePiece).toBeDefined();
    expect(oppositePiece!.lengthMm).toBe(1885);
    expect(oppositePiece!.label).toContain('Direito');

    // O lado escolhido (esquerdo) é dividido em 2 segmentos pelo Tê
    const segFront = statsLateralLeft.cutItems.find((c) => c.key === 'pvc_lateral_seg_front');
    const segRear = statsLateralLeft.cutItems.find((c) => c.key === 'pvc_lateral_seg_rear');
    expect(segFront).toBeDefined();
    expect(segRear).toBeDefined();
    expect(segFront!.label).toContain('Esquerdo');
    expect(segRear!.label).toContain('Esquerdo');

    // A soma dos segmentos desconta o comprimento efetivo do Tê com encaixe das bolsas
    expect(segFront!.lengthMm + segRear!.lengthMm).toBe(1736);

    // Quando posicionado na dianteira ('front'), o segmento frontal fica mais curto
    const statsLateralFront = extractPvcCutStats({
      enabled: true,
      lengthMm: 2200,
      diameterMm: 200,
      connectionPosition: 'front',
      inletLocation: 'lateral',
      connectionSide: 'right',
      lateralTeePosition: 'front'
    });
    const segFrontF = statsLateralFront.cutItems.find((c) => c.key === 'pvc_lateral_seg_front')!;
    const segRearF = statsLateralFront.cutItems.find((c) => c.key === 'pvc_lateral_seg_rear')!;
    expect(segFrontF.lengthMm).toBeLessThan(segRearF.lengthMm);
  });

  it('mounts the 3D water outlet faucet on the selected end CAP side (left, right, both, none) and syncs PVC BOM', () => {
    const buildFaucets = (side: 'left' | 'right' | 'both' | 'none', connPos: 'front' | 'rear' = 'front') => {
      const g = new THREE.Group();
      WaterTankPipesBuilder.buildWaterTankPipes(
        g,
        true,
        2000,
        2.06,
        0.4,
        undefined,
        150,
        true,
        1.6,
        connPos,
        'center',
        0,
        'transverse',
        'middle',
        0,
        undefined,
        undefined,
        1.0,
        side
      );
      const faucets: THREE.Object3D[] = [];
      g.traverse((obj) => {
        if (obj.name.startsWith('WaterTankCapFaucet_')) faucets.push(obj);
      });
      return faucets;
    };

    const rightOnly = buildFaucets('right');
    expect(rightOnly.map((f) => f.name)).toEqual(['WaterTankCapFaucet_Right']);
    expect(rightOnly[0].position.x).toBeGreaterThan(0);

    const leftOnly = buildFaucets('left');
    expect(leftOnly.map((f) => f.name)).toEqual(['WaterTankCapFaucet_Left']);
    expect(leftOnly[0].position.x).toBeLessThan(0);

    const both = buildFaucets('both');
    expect(both.map((f) => f.name).sort()).toEqual(['WaterTankCapFaucet_Left', 'WaterTankCapFaucet_Right']);

    const none = buildFaucets('none');
    expect(none.length).toBe(0);

    // Sincronização na lista de conexões (BOM PVC)
    const bomLeft = extractPvcCutStats({ enabled: true, lengthMm: 2000, diameterMm: 150, outletFaucetSide: 'left' });
    const valveLeft = bomLeft.fittings.find((f) => f.key === 'fit_valve')!;
    expect(valveLeft.qty).toBe(1);
    expect(valveLeft.label).toContain('Esquerdo');

    const bomBoth = extractPvcCutStats({ enabled: true, lengthMm: 2000, diameterMm: 150, outletFaucetSide: 'both' });
    expect(bomBoth.fittings.find((f) => f.key === 'fit_valve')!.qty).toBe(2);

    const bomNone = extractPvcCutStats({ enabled: true, lengthMm: 2000, diameterMm: 150, outletFaucetSide: 'none' });
    expect(bomNone.fittings.find((f) => f.key === 'fit_valve')).toBeUndefined();

    // Todos os encaixes usam junta elástica com anéis de borracha (10 anéis, sem cola)
    const rubberRings = bomLeft.fittings.find((f) => f.key === 'fit_rubber_rings');
    expect(rubberRings).toBeDefined();
    expect(rubberRings!.qty).toBe(10);
    expect(bomLeft.fittings.find((f) => f.key === 'fit_glue')).toBeUndefined();
    expect(bomLeft.fittings.find((f) => f.key === 'fit_lubricant')).toBeDefined();
  });
});
