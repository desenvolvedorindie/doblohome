// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from 'vitest';
import { MaterialLibrary } from '../src/three/Materials';
import {
  calculateWeldedJoints,
  parseProfileThickness,
  groupProfilesByThickness
} from '../src/utils/weldedJointsUtils';
import { extractBarStats, ProfileSummary, BarCutGroup } from '../src/utils/woodUtils';
import { calculateWeightBalance } from '../src/utils/weightCalculator';

describe('Precificação por Junta/Nó (A métrica das "Quinas") & Agrupamento por Espessura', () => {
  beforeAll(() => {
    MaterialLibrary.init();
  });
  it('1. Deve calcular quinas, juntas em T e nós de fixação com estimativa completa de custos e consumíveis', () => {
    const report = calculateWeldedJoints(null, 35.0);

    expect(report.totalJoints).toBeGreaterThan(0);
    expect(report.miterCorners45).toBeGreaterThanOrEqual(4); // Pelo menos 4 quinas 45° do quadro base
    expect(report.teeJoints).toBeGreaterThanOrEqual(4); // Travessas intermediárias
    expect(report.mountBracketsJoints).toBeGreaterThanOrEqual(4); // 4 sapatas de apoio

    expect(report.unitPricePerJoint).toBe(35.0);
    expect(report.totalWeldingLaborCost).toBe(report.totalJoints * 35.0);

    // Deve conter as 5 etapas obrigatórias do ciclo da quina
    expect(report.stepsDescription.step1).toContain('esquadria');
    expect(report.stepsDescription.step2).toContain('magnético');
    expect(report.stepsDescription.step3).toContain('Ponteamento');
    expect(report.stepsDescription.step4).toContain('Solda definitiva');
    expect(report.stepsDescription.step5).toContain('disco flap');

    // Consumíveis estimados
    expect(report.consumables.cuttingDiscs4Half).toBeGreaterThanOrEqual(1);
    expect(report.consumables.flapDiscsGrinding).toBeGreaterThanOrEqual(1);
    expect(report.consumables.flapDiscsFinishing).toBeGreaterThanOrEqual(1);
    expect(report.consumables.migWireKg).toBeGreaterThan(0);
    expect(report.consumables.magneticSquaresRecommended).toBe(4);
  });

  it('2. Deve permitir precificação customizada por quina/nó', () => {
    const reportCustom = calculateWeldedJoints(null, 45.0);
    expect(reportCustom.unitPricePerJoint).toBe(45.0);
    expect(reportCustom.totalWeldingLaborCost).toBe(reportCustom.totalJoints * 45.0);
  });

  it('3. parseProfileThickness deve identificar tubos 40x40, 30x30 e acessórios com bitolas corretas', () => {
    const p40 = parseProfileThickness('Metalon 40×40 × 2.0mm', 'Longarina Lateral do Rack Base');
    expect(p40.thicknessMm).toBe(2.0);
    expect(p40.gaugeLabel).toContain('#14');
    expect(p40.sectionCategory).toBe('40x40');
    expect(p40.groupTitle).toContain('40×40');

    const p30 = parseProfileThickness('Metalon 30×30 × 1.5mm', 'Longarina da Bandeja');
    expect(p30.thicknessMm).toBe(1.5);
    expect(p30.gaugeLabel).toContain('#16');
    expect(p30.sectionCategory).toBe('30x30');
    expect(p30.groupTitle).toContain('30×30');

    const pAcc = parseProfileThickness('Sapata de Ancoragem 50x60x80mm', 'Sapata do Rack Base (#1)');
    expect(pAcc.thicknessMm).toBe(0);
    expect(pAcc.sectionCategory).toBe('accessories');
    expect(pAcc.groupTitle).toContain('FERRAGENS');
  });

  it('4. groupProfilesByThickness deve agrupar resumos e cortes por espessura com subtotais corretos', () => {
    const mockProfiles: ProfileSummary[] = [
      {
        profileSpec: 'Metalon 40×40 × 2.0mm',
        pieces: 6,
        totalMeters: 10.4,
        bars6m: 2,
        bars3m: 4
      },
      {
        profileSpec: 'Metalon 30×30 × 1.5mm',
        pieces: 12,
        totalMeters: 14.8,
        bars6m: 3,
        bars3m: 5
      },
      {
        profileSpec: 'Sapata de Ancoragem 50x60x80mm',
        pieces: 4,
        totalMeters: 0.32,
        bars6m: 1,
        bars3m: 1
      }
    ];

    const mockCuts: BarCutGroup[] = [
      {
        key: 'long_40',
        label: 'Longarina Lateral do Rack Base',
        profileSpec: 'Metalon 40×40 × 2.0mm',
        lengthMm: 2200,
        lengthM: 2.2,
        qty: 2,
        totalLengthM: 4.4
      },
      {
        key: 'tray_30',
        label: 'Longarina da Bandeja Solar',
        profileSpec: 'Metalon 30×30 × 1.5mm',
        lengthMm: 1100,
        lengthM: 1.1,
        qty: 4,
        totalLengthM: 4.4
      }
    ];

    const { thicknessGroups, cutThicknessGroups } = groupProfilesByThickness(mockProfiles, mockCuts);

    expect(thicknessGroups.length).toBe(3);
    // 40x40 (2.0mm) deve vir em primeiro lugar
    expect(thicknessGroups[0].sectionCategory).toBe('40x40');
    expect(thicknessGroups[0].thicknessMm).toBe(2.0);
    expect(thicknessGroups[0].totalPieces).toBe(6);
    expect(thicknessGroups[0].totalBars6m).toBe(2);

    // 30x30 (1.5mm) em segundo
    expect(thicknessGroups[1].sectionCategory).toBe('30x30');
    expect(thicknessGroups[1].thicknessMm).toBe(1.5);
    expect(thicknessGroups[1].totalPieces).toBe(12);

    // Cortes agrupados
    expect(cutThicknessGroups.length).toBe(2);
    expect(cutThicknessGroups[0].sectionCategory).toBe('40x40');
    expect(cutThicknessGroups[0].items[0].label).toContain('Longarina');
    expect(cutThicknessGroups[1].sectionCategory).toBe('30x30');
  });

  it('5. extractBarStats deve retornar thicknessGroups e cutThicknessGroups', () => {
    const stats = extractBarStats(null);
    expect(stats).toHaveProperty('thicknessGroups');
    expect(stats).toHaveProperty('cutThicknessGroups');
    expect(Array.isArray(stats.thicknessGroups)).toBe(true);
    expect(Array.isArray(stats.cutThicknessGroups)).toBe(true);
  });

  it('6. Deve calcular quantitativo de cantoneiras 40x40 e 30x30 e parafusos para montagem sem solda', () => {
    const reportWelded = calculateWeldedJoints(null, 35.0, 'welded');
    expect(reportWelded.rackJointType).toBe('welded');

    const reportBracket = calculateWeldedJoints(null, 35.0, 'aluminum_corner_bracket');
    expect(reportBracket.rackJointType).toBe('aluminum_corner_bracket');

    // Cantoneiras 40x40 (Rack Base: 4 quinas 90° + travessas intermediárias em T c/ travamento bilateral)
    expect(reportBracket.cornerBrackets.brackets40x40.rackBaseCorners).toBe(4);
    expect(reportBracket.cornerBrackets.brackets40x40.total).toBeGreaterThanOrEqual(12);

    // Cantoneiras 30x30 (Bandejas Solares: 4 quinas 90° + divisórias internas em T)
    expect(reportBracket.cornerBrackets.brackets30x30.solarTraysCorners).toBe(4);
    expect(reportBracket.cornerBrackets.brackets30x30.total).toBeGreaterThanOrEqual(8);

    // Total de cantoneiras e parafusos autobrocantes inox (4 por cantoneira)
    expect(reportBracket.cornerBrackets.totalBrackets).toBe(
      reportBracket.cornerBrackets.brackets40x40.total + reportBracket.cornerBrackets.brackets30x30.total
    );
    expect(reportBracket.cornerBrackets.totalScrews).toBe(
      reportBracket.cornerBrackets.totalBrackets * 4
    );
    expect(reportBracket.cornerBrackets.totalHardwareCost).toBeGreaterThan(0);
    expect(reportBracket.cornerBrackets.advantages.some((adv) => adv.includes('retos a 90°'))).toBe(true);
  });

  it('7. Deve calcular o peso das cantoneiras de alumínio e parafusos no balanceamento de cargas', () => {
    const result = calculateWeightBalance({
      structureMaterial: 'aluminum_tube',
      rackJointType: 'aluminum_corner_bracket',
      panelCount: 4,
      stackLevels: 2,
      activePanelPreset: {
        id: 'p100',
        name: 'Painel 100W',
        powerWatts: 100,
        lengthMm: 1050,
        widthMm: 540,
        thicknessMm: 2.5,
        weightKg: 1.8,
        voc: 21.6,
        isc: 5.8,
        vmp: 18.0,
        imp: 5.5,
        priceBrl: 450,
        efficiencyPct: 19.5,
      },
      b2bPreset: {
        id: 'b2b_30',
        name: 'B2B 30A',
        ratedCurrentA: 30,
        priceBrl: 1200,
        maxEfficiencyPct: 92,
        weightKg: 1.8,
        chargePhases: 3,
        compatibleBatteries: ['lifepo4'],
        hasSmartAlternatorSupport: true,
      },
      activeBatteryPreset: {
        id: 'bat_100',
        name: 'LiFePO4 100Ah',
        type: 'lifepo4',
        capacityAh: 100,
        voltageNominal: 12.8,
        priceBrl: 2200,
        weightKg: 10.5,
        bmsAmps: 100,
        dimensions: { lengthMm: 330, widthMm: 172, heightMm: 215 },
        maxContinuousCurrentAmps: 100,
        efficiencyPct: 95,
        peakPowerWatts: 1280,
      },
      internalBoxes: [],
      installedAccessories: [],
      cargoBox: { enabled: false, isTelescopic: false, length: 1600 },
      awning: { enabled: false },
      waterTank: { enabled: false },
      internalGrid: { widthMm: 1200, lengthMm: 1500, colsX: 3, rowsZ: 4, hasFloor: true },
    });

    const bracketItem = result.items.find((it: any) => it.id === 'rack_corner_brackets');
    expect(bracketItem).toBeDefined();
    expect(bracketItem!.name).toContain('Cantoneiras de Alumínio');
    expect(bracketItem!.icon).toBe('📐');
    expect(bracketItem!.totalWeightKg).toBeGreaterThan(0);
  });

  it('8. WeldBeadBuilder deve gerar cordões de solda 3D para quinas 45° e juntas em T', async () => {
    const { WeldBeadBuilder } = await import('../src/three/WeldBead');
    const THREE = await import('three');

    const miterBead = WeldBeadBuilder.createMiter45WeldBead(0.040, Math.PI / 4);
    expect(miterBead).toBeDefined();
    expect(miterBead.userData.isWeldBead).toBe(true);
    expect(miterBead.children.length).toBe(2); // Top bead + vertical bead

    const teeBead = WeldBeadBuilder.createTeeWeldBead(0.040, 'z');
    expect(teeBead).toBeDefined();
    expect(teeBead.userData.isWeldBead).toBe(true);
    expect(teeBead.children.length).toBe(3); // Top bead + 2 lateral vertical beads

    const testGroup = new THREE.Group();
    WeldBeadBuilder.addBaseRackWelds(testGroup, 1.40, 2.00, -0.15, 1.85, 0.040, [-0.6, 0, 0.6]);
    expect(testGroup.children.length).toBeGreaterThanOrEqual(4); // 4 quinas 45° + juntas T
  });

  it('9. Bandeja solar deve manter quadro perimetral mesmo em three_bolts para fixação dos parafusos', async () => {
    const { SolarTrayBuilder } = await import('../src/three/SolarTrayBuilder');
    const THREE = await import('three');

    const rigidSpecs = {
      width: 0.60,
      length: 1.00,
      thickness: 0.030,
      hasAluminumFrame: true,
      frameProfileMm: 30
    };

    const rigidDims = SolarTrayBuilder.calculateTrayDimensions(2, 'longitudinal', rigidSpecs);
    const group = new THREE.Group();
    SolarTrayBuilder.buildTrayLevel(
      group,
      rigidDims,
      0,
      1.90,
      0,
      1,
      'Nível 1',
      'steel_metalon',
      'silver',
      0.030,
      rigidSpecs,
      'mm',
      1.5,
      false, // skipPerimeterFrame = false
      'welded'
    );

    const bars: any[] = [];
    const weldBeads: any[] = [];
    group.traverse((c: any) => {
      if (c.userData?.isBar) bars.push(c);
      if (c.userData?.isWeldBead) weldBeads.push(c);
    });

    const longarinas = bars.filter((b: any) => b.userData?.barLabel?.includes('Longarina da Bandeja'));
    expect(longarinas.length).toBe(2);
    expect(weldBeads.length).toBe(0); // Quinas dispensam solda 45° (perfis retos de topo com ponteiras)
  });

  it('10. Cantoneira de alumínio deve ter furos nas abas e sem barra de reforço (gusset)', async () => {
    const { AluminumExtrusionFactory } = await import('../src/three/AluminumExtrusion');

    const bracket40 = AluminumExtrusionFactory.createCornerBracket(0.040);
    expect(bracket40).toBeDefined();
    expect(bracket40.userData.hasHoles).toBe(true);
    expect(bracket40.userData.hasNoReinforcementRib).toBe(true);

    // Deve possuir as duas abas a 90° e parafusos Allen com arruelas
    expect(bracket40.children.length).toBeGreaterThanOrEqual(4); // f1, f2, washers, bolts

    const bracket30 = AluminumExtrusionFactory.createCornerBracket(0.030);
    expect(bracket30.name).toBe('CornerBracket3030');
    expect(bracket30.userData.hasHoles).toBe(true);
  });

  it('11. Cordões de solda devem possuir metadados para hover e gerar payload completo no tooltip', async () => {
    const { WeldBeadBuilder } = await import('../src/three/WeldBead');
    const { buildTargetHoverPayload } = await import('../src/three/scene/raycaster/RaycasterHoverPayloads');

    const miterBead = WeldBeadBuilder.createMiter45WeldBead(0.040, Math.PI / 4);
    expect(miterBead.userData.isWeldBead).toBe(true);
    expect(miterBead.userData.weldType).toBe('miter45');
    expect(miterBead.userData.barLabel).toContain('Quina 45°');
    expect(miterBead.userData.weldRoot).toBe(miterBead);

    // Payload de hover do cordão 45°
    const payloadMiter = buildTargetHoverPayload(miterBead);
    expect(payloadMiter.isWeldBead).toBe(true);
    expect(payloadMiter.category).toContain('Solda');
    expect(payloadMiter.material).toContain('ER70S-6');
    expect(payloadMiter.statusText).toContain('MIG');

    // Cordão de junta em T
    const teeBead = WeldBeadBuilder.createTeeWeldBead(0.040, 'z');
    expect(teeBead.userData.isWeldBead).toBe(true);
    expect(teeBead.userData.weldType).toBe('tee');
    expect(teeBead.userData.barLabel).toContain('Junta em T');

    const payloadTee = buildTargetHoverPayload(teeBead);
    expect(payloadTee.isWeldBead).toBe(true);
    expect(payloadTee.purpose).toContain('travamento estrutural');
  });

  it('12. Cordões 45° devem assentar com precisão geométrica nas quinas externas e suportar extensão three_bolts', async () => {
    const { WeldBeadBuilder } = await import('../src/three/WeldBead');
    const THREE = await import('three');

    // Verifica os 4 quadrantes de quina 45°
    const profile = 0.040;
    const corners: ('FL' | 'FR' | 'RL' | 'RR')[] = ['FL', 'FR', 'RL', 'RR'];
    corners.forEach((c) => {
      const bead = WeldBeadBuilder.createMiter45WeldBead(profile, 0, c);
      expect(bead).toBeDefined();
      expect(bead.userData.isWeldBead).toBe(true);
      expect(bead.children.length).toBe(2);

      // Atualiza matrizes para avaliar a posição do cordão vertical no espaço da quina
      bead.updateMatrixWorld(true);
      const vertMesh = bead.children[1] as THREE.Mesh;
      const worldPos = new THREE.Vector3();
      vertMesh.getWorldPosition(worldPos);

      // Deve estar situado exatamente na aresta externa (apótema de quina: |x| ~20mm, |z| ~20mm)
      expect(Math.abs(worldPos.x)).toBeCloseTo(profile / 2, 2);
      expect(Math.abs(worldPos.z)).toBeCloseTo(profile / 2, 2);
      const distFromCenter = Math.hypot(worldPos.x, worldPos.z);
      expect(distFromCenter).toBeCloseTo((profile * Math.SQRT2) / 2, 2);

      // Sinais dos quadrantes
      if (c === 'FL') {
        expect(worldPos.x).toBeLessThan(0);
        expect(worldPos.z).toBeGreaterThan(0);
      } else if (c === 'FR') {
        expect(worldPos.x).toBeGreaterThan(0);
        expect(worldPos.z).toBeGreaterThan(0);
      } else if (c === 'RL') {
        expect(worldPos.x).toBeLessThan(0);
        expect(worldPos.z).toBeLessThan(0);
      } else if (c === 'RR') {
        expect(worldPos.x).toBeGreaterThan(0);
        expect(worldPos.z).toBeLessThan(0);
      }
    });

    // Teste de bandeja com extensão three_bolts: perfis retos com ponteiras não devem ter cordões em esquadria 45°
    const trayGroup = new THREE.Group();
    WeldBeadBuilder.addTrayCornersWelds(
      trayGroup,
      1.20,
      1.10,
      0,
      1.90,
      0,
      0.030,
      0.22, // tailExtension = 22cm
      1     // directionSign = +1 (dianteira)
    );

    const miterWelds = trayGroup.children.filter((ch: any) => ch.userData?.weldType === 'miter45');
    const teeWelds = trayGroup.children.filter((ch: any) => ch.userData?.weldType === 'tee');
    expect(miterWelds.length).toBe(0); // Quinas dispensam solda 45°
    expect(teeWelds.length).toBe(0);
  });
});
