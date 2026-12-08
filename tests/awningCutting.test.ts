import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { AwningSystem } from '../src/three/AwningSystem';
import {
  extractAwningHardwareStats,
  computeAwningLinearBarPlan
} from '../src/utils/awningHardwareUtils';

describe('Plano de Corte da Ferragem do Toldo e Cálculo Separado (awningHardwareUtils)', () => {
  it('1. Deve calcular separadamente as ferragens e cortes do Toldo Asa de Morcego 270°', () => {
    const stats = extractAwningHardwareStats({
      enabled: true,
      type: 'batwing_270',
      side: 'passenger',
      lengthMm: 2000,
      extensionMm: 2200
    });

    expect(stats.enabled).toBe(true);
    expect(stats.type).toBe('batwing_270');
    expect(stats.typeLabel).toContain('Asa de Morcego 270°');
    expect(stats.sideLabel).toContain('Passageiro');

    // 1 haste fixa 30x30 (backbone) + 4 braços radiais móveis + 1 poste superior + 1 poste inferior = 7 peças de perfil
    expect(stats.totalProfilePieces).toBe(7);

    // 1ª haste fixa (backbone) de 2000mm
    const backbone = stats.profileItems.find((p) => p.key === 'awning_backbone');
    expect(backbone).toBeDefined();
    expect(backbone!.lengthMm).toBe(2000);
    expect(backbone!.qty).toBe(1);

    // 4 braços radiais móveis de 2200mm
    const arms = stats.profileItems.find((p) => p.key === 'awning_radial_arms');
    expect(arms).toBeDefined();
    expect(arms!.lengthMm).toBe(2200);
    expect(arms!.qty).toBe(4);
    expect(arms!.totalLengthM).toBeCloseTo(8.8, 1);

    // 1 poste central superior de 1150mm
    const upperPoles = stats.profileItems.find((p) => p.key === 'awning_poles_upper');
    expect(upperPoles).toBeDefined();
    expect(upperPoles!.lengthMm).toBe(1150);
    expect(upperPoles!.qty).toBe(1);

    // 1 poste central inferior de 1100mm
    const lowerPoles = stats.profileItems.find((p) => p.key === 'awning_poles_lower');
    expect(lowerPoles).toBeDefined();
    expect(lowerPoles!.lengthMm).toBe(1100);
    expect(lowerPoles!.qty).toBe(1);

    // Metragem linear total de perfis: 2.0 + 8.8 + 1.15 + 1.10 = 13.05m
    expect(stats.totalLinearMeters).toBeCloseTo(13.05, 2);

    // Ferragens separadas: mancal do pivô, terminais, suportes L, parafusos, travas, sapatas, kit ancoragem
    expect(stats.fittings.length).toBeGreaterThanOrEqual(8);
    const pivot = stats.fittings.find((f) => f.key === 'awning_batwing_pivot_hub');
    expect(pivot).toBeDefined();
    expect(pivot!.material).toContain('Inox');

    // Suportes L para o rack
    const brackets = stats.fittings.find((f) => f.key === 'awning_mount_brackets_l');
    expect(brackets).toBeDefined();
    expect(brackets!.qty).toBe(3);

    // Verificação dos planos de corte lineares comerciais (6m e 3m)
    expect(stats.plan6m.length).toBeGreaterThan(0);
    expect(stats.plan3m.length).toBeGreaterThan(0);

    // Nenhuma barra pode ultrapassar seu tamanho máximo comercial
    stats.plan6m.forEach((bar) => {
      const cutsSum = bar.segments.filter(s => !s.isWaste).reduce((acc, s) => acc + s.lengthMm, 0);
      expect(cutsSum).toBeLessThanOrEqual(6000);
      expect(bar.efficiencyPct).toBeGreaterThan(0);
      expect(bar.efficiencyPct).toBeLessThanOrEqual(100);
    });

    stats.plan3m.forEach((bar) => {
      const cutsSum = bar.segments.filter(s => !s.isWaste).reduce((acc, s) => acc + s.lengthMm, 0);
      expect(cutsSum).toBeLessThanOrEqual(3000);
    });
  });

  it('2. Deve calcular separadamente as ferragens e cortes do Toldo Traseiro Reto', () => {
    const stats = extractAwningHardwareStats({
      enabled: true,
      type: 'rear',
      lengthMm: 1400,
      extensionMm: 2000
    });

    expect(stats.type).toBe('rear');
    expect(stats.typeLabel).toContain('Traseiro Reto');

    // 1 estojo cilíndrico + 1 barra frontal + 2 hastes horizontais + 2 postes superiores + 2 postes inferiores = 8 peças
    expect(stats.totalProfilePieces).toBe(8);

    const leadBar = stats.profileItems.find((p) => p.key === 'awning_lead_bar');
    expect(leadBar).toBeDefined();
    expect(leadBar!.lengthMm).toBe(1372); // 1400 * 0.98

    const tensionArms = stats.profileItems.find((p) => p.key === 'awning_tension_arms');
    expect(tensionArms).toBeDefined();
    expect(tensionArms!.qty).toBe(2);
    expect(tensionArms!.lengthMm).toBeCloseTo(2004, 0);

    // Suportes traseiros em L
    const brackets = stats.fittings.find((f) => f.key === 'awning_rear_brackets_l');
    expect(brackets).toBeDefined();
    expect(brackets!.qty).toBe(2);
    expect(brackets!.material).toContain('Inox');

    // Metragem linear e peso
    expect(stats.totalLinearMeters).toBeGreaterThan(10);
    expect(stats.profilesWeightKg).toBeGreaterThan(0);
    expect(stats.totalAwningWeightKg).toBeGreaterThan(0);
  });

  it('3. computeAwningLinearBarPlan deve otimizar cortes respeitando kerf de corte e limites de barra', () => {
    const pieces = [
      { label: 'Braço 1', lengthMm: 2200, color: '#f59e0b' },
      { label: 'Braço 2', lengthMm: 2200, color: '#f59e0b' },
      { label: 'Braço 3', lengthMm: 2200, color: '#f59e0b' },
      { label: 'Calha Base', lengthMm: 2000, color: '#38bdf8' },
      { label: 'Poste 1', lengthMm: 1150, color: '#10b981' }
    ];

    const plan6m = computeAwningLinearBarPlan(6000, pieces, 3);
    expect(plan6m.length).toBeGreaterThan(0);

    // Total de peças cortadas em todas as barras deve ser igual ao número de peças de entrada
    let totalCuts = 0;
    plan6m.forEach((bar) => {
      const validCuts = bar.segments.filter(s => !s.isWaste);
      totalCuts += validCuts.length;
      expect(bar.usedMm + bar.wasteMm + bar.kerfMm).toBeLessThanOrEqual(6000 + 10);
    });
    expect(totalCuts).toBe(5);
  });

  it('4. Deve manter o cálculo do toldo totalmente desacoplado mesmo quando chamado sem parâmetros', () => {
    const statsDefault = extractAwningHardwareStats();
    expect(statsDefault).toBeDefined();
    expect(statsDefault.totalProfilePieces).toBeGreaterThan(0);
    expect(statsDefault.profileItems.length).toBeGreaterThan(0);
    expect(statsDefault.fittings.length).toBeGreaterThan(0);
  });

  it('5. Barras do Toldo Asa de Morcego devem respeitar folga para a bag do toldo e estrutura (estojo 1750mm, barras 1700mm)', () => {
    const stats = extractAwningHardwareStats({
      enabled: true,
      type: 'batwing_270',
      side: 'passenger',
      lengthMm: 1750,
      extensionMm: 1700
    });

    const backbone = stats.profileItems.find((p) => p.key === 'awning_backbone');
    expect(backbone?.lengthMm).toBe(1750);

    const arms = stats.profileItems.find((p) => p.key === 'awning_radial_arms');
    expect(arms?.lengthMm).toBe(1700);
    expect(arms?.qty).toBe(4);
  });

  it('6. Braço traseiro do Toldo Asa de Morcego deve ser perfeitamente horizontal e rente à travessa traseira sem ângulo', () => {
    const awning = new AwningSystem(
      {
        enabled: true,
        type: 'batwing_270',
        side: 'passenger',
        lengthMm: 1750,
        extensionMm: 1700,
        isOpen: true,
        openProgress: 1.0,
        fabricColor: '#c2b280'
      },
      2.06,
      0.40,
      1.40,
      1.80
    );

    const rackRearZ = 0.40 - 1.80 / 2; // -0.50m (face traseira da travessa do rack)

    // Localiza o braço traseiro (mesh com isRearArm)
    const meshes = awning.group.children[0].children;
    const rearArm = meshes.find((m: any) => m.userData?.isRearArm);

    expect(rearArm).toBeDefined();
    // Rigorosamente horizontal (sem caimento na ponta) e empilhado acima da base (this.baseY = 2.06)
    expect(rearArm!.position.y).toBeGreaterThan(2.06);
    expect(rearArm!.position.y).toBeCloseTo(2.20, 2);

    // Rente à travessa traseira com folga precisa de 3mm
    const armRadius = (rearArm as any).geometry?.parameters?.radiusTop ?? 0.012;
    const armFrontZ = rearArm!.position.z + armRadius;
    expect(Math.abs(armFrontZ - rackRearZ)).toBeCloseTo(0.003, 3);
  });

  it('7. Abertura progressiva do toldo via slider: postes só aparecem no final (>= 95%)', () => {
    // A 50% de abertura: braços desdobrando, postes guardados
    const awningHalf = new AwningSystem(
      {
        enabled: true,
        type: 'batwing_270',
        side: 'passenger',
        lengthMm: 1750,
        extensionMm: 1700,
        isOpen: true,
        openProgress: 0.50,
        fabricColor: '#c2b280'
      },
      2.06,
      0.40,
      1.40,
      1.80
    );

    const meshesHalf = awningHalf.group.children[0].children;
    // Postes têm CylinderGeometry com radius ~0.014
    const polesHalf = meshesHalf.filter((m: any) => {
      return m.geometry?.type === 'CylinderGeometry' && m.geometry.parameters?.radiusTop === 0.014;
    });
    expect(polesHalf.length).toBe(0); // Sem postes no solo a 50%

    // A 100% de abertura: postes colocados no solo
    const awningFull = new AwningSystem(
      {
        enabled: true,
        type: 'batwing_270',
        side: 'passenger',
        lengthMm: 1750,
        extensionMm: 1700,
        isOpen: true,
        openProgress: 1.0,
        fabricColor: '#c2b280'
      },
      2.06,
      0.40,
      1.40,
      1.80
    );

    const meshesFull = awningFull.group.children[0].children;
    const polesFull = meshesFull.filter((m: any) => {
      return m.geometry?.type === 'CylinderGeometry' && m.geometry.parameters?.radiusTop === 0.014;
    });
    expect(polesFull.length).toBe(1); // 1 poste central colocado no solo a 100%
  });

  it('8. Toldo Reto deve suportar montagem atrás, passageiro e motorista com largura da bolsa e profundidade', () => {
    // 8.1 Montagem Atrás (Traseira)
    const awningRear = new AwningSystem(
      {
        enabled: true,
        type: 'rear',
        side: 'rear',
        lengthMm: 1400,
        extensionMm: 1400,
        isOpen: true,
        openProgress: 1.0,
        fabricColor: '#c2b280'
      },
      2.06,
      0.40,
      1.40,
      1.80
    );
    const meshesRear = awningRear.group.children[0].children;
    const caseRear = meshesRear.find((m: any) => m.userData?.isAwning);
    expect(caseRear).toBeDefined();
    // Estojo atrás centrado em X=0 e em Z = rackRearZ - 0.045 (-0.545)
    expect(caseRear!.position.x).toBeCloseTo(0, 2);
    expect(caseRear!.position.z).toBeCloseTo(-0.545, 2);

    // 8.2 Montagem Lado Passageiro (Direita, -X)
    const awningPass = new AwningSystem(
      {
        enabled: true,
        type: 'rear',
        side: 'passenger',
        lengthMm: 1800,
        extensionMm: 1800,
        isOpen: true,
        openProgress: 1.0,
        fabricColor: '#c2b280'
      },
      2.06,
      0.40,
      1.40,
      1.80
    );
    const meshesPass = awningPass.group.children[0].children;
    const casePass = meshesPass.find((m: any) => m.userData?.isAwning);
    expect(casePass).toBeDefined();
    // Estojo no lado passageiro em X = -halfRackW - 0.045 (-0.745)
    expect(casePass!.position.x).toBeCloseTo(-0.745, 2);
    expect(casePass!.position.z).toBeCloseTo(0.40, 2);

    // 8.3 Montagem Lado Motorista (Esquerda, +X)
    const awningDriver = new AwningSystem(
      {
        enabled: true,
        type: 'rear',
        side: 'driver',
        lengthMm: 1800,
        extensionMm: 1800,
        isOpen: true,
        openProgress: 1.0,
        fabricColor: '#c2b280'
      },
      2.06,
      0.40,
      1.40,
      1.80
    );
    const meshesDriver = awningDriver.group.children[0].children;
    const caseDriver = meshesDriver.find((m: any) => m.userData?.isAwning);
    expect(caseDriver).toBeDefined();
    // Estojo no lado motorista em X = +halfRackW + 0.045 (+0.745)
    expect(caseDriver!.position.x).toBeCloseTo(0.745, 2);
    expect(caseDriver!.position.z).toBeCloseTo(0.40, 2);
  });

  it('9. Deve calcular com precisão o plano de corte de tecido 2D da lona com margens de bainha (+80mm)', () => {
    // 9.1 Toldo Retangular Traseiro (largura 1400mm, profundidade travada em 1400mm)
    const statsRear = extractAwningHardwareStats({
      enabled: true,
      type: 'rear',
      side: 'rear',
      lengthMm: 1400,
      extensionMm: 1400
    });

    expect(statsRear.fabricCut).toBeDefined();
    expect(statsRear.fabricCut.patternType).toBe('single_rectangular');
    expect(statsRear.fabricCut.finishedWidthMm).toBe(1400);
    expect(statsRear.fabricCut.finishedLengthMm).toBe(1400); // Profundidade igual à largura
    expect(statsRear.fabricCut.cutWidthMm).toBe(1480); // 1400 + 80mm de bainha dupla
    expect(statsRear.fabricCut.cutLengthMm).toBe(1480); // 1400 + 80mm de bainha dupla
    expect(statsRear.fabricCut.hemmingMarginMm).toBe(40);
    expect(statsRear.fabricCut.eyeletsQty).toBe(4);
    expect(statsRear.fabricCut.reinforcementPatchesQty).toBe(4);
    expect(statsRear.fabricCut.netAreaM2).toBeCloseTo(1.96, 2);
    expect(statsRear.fabricCut.grossAreaM2).toBeCloseTo(2.19, 2);

    // O painel cortado da lona deve constar também na lista de ferragens/acessórios
    const fabricFittingRear = statsRear.fittings.find(f => f.key === 'awning_cut_fabric_panel');
    expect(fabricFittingRear).toBeDefined();
    expect(fabricFittingRear!.spec).toContain('1480×1480mm');

    // 9.2 Toldo Asa de Morcego 270° (4 gomos radiais trapezoidais borda-a-borda entre as 5 hastes)
    const statsBatwing = extractAwningHardwareStats({
      enabled: true,
      type: 'batwing_270',
      side: 'passenger',
      lengthMm: 1750,
      extensionMm: 1700
    });

    expect(statsBatwing.fabricCut).toBeDefined();
    expect(statsBatwing.fabricCut.patternType).toBe('batwing_sectors');
    expect(statsBatwing.fabricCut.sectorCount).toBe(4);
    expect(statsBatwing.fabricCut.sectorAngleDeg).toBeCloseTo(67.0, 0);
    expect(statsBatwing.fabricCut.finishedWidthMm).toBe(1869);
    expect(statsBatwing.fabricCut.innerChordMm).toBe(9);
    expect(statsBatwing.fabricCut.radialEdgeMm).toBe(1686);
    expect(statsBatwing.fabricCut.cutLengthMm).toBe(1780); // 1700 + 80mm
    expect(statsBatwing.fabricCut.finishedLengthMm).toBe(1700);
    expect(statsBatwing.fabricCut.netAreaM2).toBeCloseTo(5.23, 1);
    expect(statsBatwing.fabricCut.eyeletsQty).toBe(0);
    expect(statsBatwing.fabricCut.reinforcementPatchesQty).toBe(6);

    expect(statsBatwing.fittings.find(f => f.key === 'awning_fabric_eyelets')).toBeUndefined();
    expect(statsBatwing.fittings.find(f => f.key === 'awning_fabric_hooks')).toBeUndefined();

    const wrapStripsFitting = statsBatwing.fittings.find(f => f.key === 'awning_fabric_wrap_strips');
    expect(wrapStripsFitting).toBeDefined();
    expect(wrapStripsFitting!.qty).toBe(10);

    const ws = statsBatwing.fabricCut.armWrapStrips!;
    expect(ws).toBeDefined();
    expect(ws.stripsPerArm).toBe(2);
    expect(ws.roundStripWidthMm).toBe(80); // 40mm arco Ø24mm + 2×20mm abas
    expect(ws.roundStripsQty).toBe(8);
    expect(ws.fixedStripWidthMm).toBe(100); // 60mm ½ perím. 30×30mm + 2×20mm abas
    expect(ws.fixedStripsQty).toBe(2);
    expect(ws.totalStripsQty).toBe(10);
    expect(ws.cutLengthMm).toBe(1726); // 1686mm + 40mm bainhas

    const cc = statsBatwing.fabricCut.coverCut!;
    expect(cc).toBeDefined();
    expect(cc.bodyCutWidthMm).toBe(690);   // 2*(120+180) + 50 + 40
    expect(cc.bodyCutLengthMm).toBe(1790); // 1750 + 40
    expect(cc.endCapCutWidthMm).toBe(160); // 120 + 40
    expect(cc.endCapCutHeightMm).toBe(220); // 180 + 40
    expect(cc.endCapsQty).toBe(2);
    expect(cc.totalAreaM2).toBeCloseTo(1.31, 2);

    const coverFitting = statsBatwing.fittings.find(f => f.key === 'awning_cover_bag_fabric');
    expect(coverFitting).toBeDefined();

    const fabricFittingBatwing = statsBatwing.fittings.find(f => f.key === 'awning_cut_fabric_panel');
    expect(fabricFittingBatwing).toBeDefined();
    expect(fabricFittingBatwing!.label).toContain('4 Gomos Radiais');
    // 9.3 Toldo Asa de Morcego 270° com corte inteiro contínuo (peça única monobloco)
    const statsContinuous = extractAwningHardwareStats({
      enabled: true,
      type: 'batwing_270',
      side: 'passenger',
      lengthMm: 1750,
      extensionMm: 1700,
      fabricPattern: 'continuous'
    });

    expect(statsContinuous.fabricCut).toBeDefined();
    expect(statsContinuous.fabricCut.patternType).toBe('batwing_sectors');
    expect(statsContinuous.fabricCut.sectorCount).toBe(4);
    expect(statsContinuous.fabricCut.cutLengthMm).toBe(1780); // 1700 + 80mm
    expect(statsContinuous.fabricCut.finishedLengthMm).toBe(1700);
    expect(statsContinuous.fabricCut.eyeletsQty).toBe(0);
    expect(statsContinuous.fabricCut.reinforcementPatchesQty).toBe(6);

    const fabricFittingContinuous = statsContinuous.fittings.find(f => f.key === 'awning_cut_fabric_panel');
    expect(fabricFittingContinuous).toBeDefined();
    expect(fabricFittingContinuous!.label).toContain('Gomos Radiais');

    expect(statsContinuous.fabricCut.hemmingInstructions).toContain('gomos trapezoidais');
    expect(statsContinuous.fabricCut.cuttingNotes).toContain('tiras envolventes');
  });

  it('11. AwningSystem 3D aberto deve renderizar 10 tiras envolventes (2 por haste) e zero ilhós ou ganchos', () => {
    const awning = new AwningSystem(
      {
        enabled: true,
        type: 'batwing_270',
        side: 'passenger',
        lengthMm: 1750,
        extensionMm: 1700,
        isOpen: true,
        openProgress: 1.0,
        fabricColor: '#c2b280'
      },
      2.06,
      0.40,
      1.40,
      1.80
    );

    const meshes = awning.group.children[0].children;
    const eyelets = meshes.filter((m: any) => m.userData?.isAwningEyelet);
    const hooks = meshes.filter((m: any) => m.userData?.isAwningHook);
    const wrapStrips = meshes.filter((m: any) => m.userData?.isAwningWrapStrip);

    expect(eyelets.length).toBe(0);
    expect(hooks.length).toBe(0);
    expect(wrapStrips.length).toBe(10);
  });

  it('10. BarsLineupCollector e BarsLineupBuilder devem renderizar os gomos radiais de tecido para o Toldo 270°', async () => {
    const { BarsLineupCollector } = await import('../src/three/scene/BarsLineupCollector');
    const { BarsLineupBuilder } = await import('../src/three/scene/BarsLineupBuilder');

    const mockSolarSystem = {
      group: new THREE.Group(),
      awningConfig: {
        enabled: true,
        type: 'batwing_270',
        side: 'passenger',
        lengthMm: 1750,
        extensionMm: 1700,
        fabricPattern: 'continuous'
      },
      awningSystem: { group: new THREE.Group() },
      stackLevels: 1
    };
    const mockInternalBoxesBuilder = {
      group: new THREE.Group()
    };

    const collected = BarsLineupCollector.collect(mockSolarSystem, mockInternalBoxesBuilder);
    const fabricRow = collected.sortedAwningRows.find((r) => r.key === 'awning_fabric_row');
    expect(fabricRow).toBeDefined();
    expect(fabricRow!.title).toContain('GOMOS RADIAIS');
    expect(fabricRow!.items.length).toBeGreaterThanOrEqual(4);

    // Constrói na cena 3D do BarsLineupBuilder
    const lineupGroup = new THREE.Group();
    const total = BarsLineupBuilder.build(lineupGroup, mockSolarSystem, mockInternalBoxesBuilder, 'awning');
    expect(total).toBeGreaterThan(0);

    // Deve conter os objetos dos gomos radiais com userData.isFabric preenchido
    const fabricObjs = lineupGroup.children.filter((c: any) => c.userData?.isFabric === true);
    expect(fabricObjs.length).toBeGreaterThanOrEqual(4);
  });
});
