// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { AirConditionerSystem } from '../src/three/AirConditionerSystem';
import { DEFAULT_AIR_CONDITIONER_CONFIG } from '../src/types';
import { buildSystemFixedTemplates } from '../src/utils/electricalCatalog';
import { calculateWeightBalance } from '../src/utils/weightCalculator';
import { extractAirConditionerCutStats } from '../src/utils/airConditionerCuttingUtils';
import { BarsLineupBuilder } from '../src/three/scene/BarsLineupBuilder';
import { DEFAULT_INTERNAL_GRID } from '../src/data/internalBoxesPresets';

describe('Ar Condicionado Split 12V 12000 BTU (Porta Direita Traseira)', () => {
  it('monta unidade externa e interna na porta direita traseira (-X / -Z) com dimensões corretas', () => {
    const ac = new AirConditionerSystem(DEFAULT_AIR_CONDITIONER_CONFIG);
    expect(ac.group.visible).toBe(true);

    const ext = ac.group.getObjectByName('AC_ExternalUnit');
    const int = ac.group.getObjectByName('AC_InternalUnit');
    const frame = ac.group.getObjectByName('AC_ReinforcementFrame');
    const acm = ac.group.getObjectByName('AC_AcmPanel');
    const hoses = ac.group.getObjectByName('AC_HosesAndDrain');

    expect(ext).toBeTruthy();
    expect(int).toBeTruthy();
    expect(frame).toBeTruthy();
    expect(acm).toBeTruthy();
    expect(hoses).toBeTruthy();

    // Lado direito / passageiro na cena 3D = -X; traseira = -Z (em coordenadas globais)
    ac.group.updateMatrixWorld(true);
    const extWorld = ext!.getWorldPosition(new THREE.Vector3());
    const intWorld = int!.getWorldPosition(new THREE.Vector3());
    expect(extWorld.x).toBeLessThan(0);
    expect(intWorld.x).toBeLessThan(0);
    // Condensadora externa fica mais para fora (-Z) que a evaporadora interna
    expect(extWorld.z).toBeLessThan(intWorld.z);
    expect(ext!.userData.barProfile).toContain('600 × 490 × 210');
    expect(int!.userData.barProfile).toContain('495 × 355 × 165');

    // Caixa estrutural 3D em metalon alumínio 10×10mm com profundidade (padrão 80mm) e chicote 12V interno
    expect(frame!.userData.barProfile).toContain('Alumínio 6063-T5 10×10');
    expect(frame!.userData.barProfile).toContain('80 mm');
    expect(ac.group.getObjectByName('AC_InternalBoxWiring')).toBeTruthy();
    expect(ac.group.getObjectByName('AC_WiringJunction')).toBeTruthy();

    // Mangueira pingadeira (dreno) deve ficar na parte de trás/externa (-Z), fora do interior do carro
    const drainExt = ac.group.getObjectByName('AC_DrainHoseExterior') as THREE.Mesh;
    expect(drainExt).toBeTruthy();
    const drainBox = new THREE.Box3().setFromObject(drainExt);
    expect(drainBox.max.z).toBeLessThan(AirConditionerSystem.DOOR_OUTER_Z);

    // Aumentar profundidade da caixa para 120mm desloca a condensadora mais para fora (-Z) em 40mm
    const deeperAc = new AirConditionerSystem({ ...DEFAULT_AIR_CONDITIONER_CONFIG, frameBoxDepthMm: 120 });
    deeperAc.group.updateMatrixWorld(true);
    const deeperExtWorld = deeperAc.group.getObjectByName('AC_ExternalUnit')!.getWorldPosition(new THREE.Vector3());
    expect(extWorld.z - deeperExtWorld.z).toBeCloseTo(0.04, 3);
  });

  it('gira o ar condicionado de lado (90°) em torno da dobradiça direita traseira ao abrir a porta', () => {
    const acClosed = new AirConditionerSystem({ ...DEFAULT_AIR_CONDITIONER_CONFIG, doorOpenAngleDeg: 0 });
    const acOpen = new AirConditionerSystem({ ...DEFAULT_AIR_CONDITIONER_CONFIG, doorOpenAngleDeg: 90 });

    acClosed.group.updateMatrixWorld(true);
    acOpen.group.updateMatrixWorld(true);

    const pivotOpen = acOpen.group.getObjectByName('AC_RightRearDoorPivot');
    expect(pivotOpen).toBeTruthy();
    expect(pivotOpen!.rotation.y).toBeCloseTo(Math.PI / 2, 4);

    const extClosed = acClosed.group.getObjectByName('AC_ExternalUnit')!.getWorldPosition(new THREE.Vector3());
    const extOpen = acOpen.group.getObjectByName('AC_ExternalUnit')!.getWorldPosition(new THREE.Vector3());
    const intOpen = acOpen.group.getObjectByName('AC_InternalUnit')!.getWorldPosition(new THREE.Vector3());

    // Ao abrir 90°, a condensadora desloca-se para fora (-X) e para trás (-Z), ficando de lado
    expect(extOpen.x).toBeLessThan(extClosed.x);
    expect(extOpen.z).toBeLessThan(extClosed.z);
    // Evaporadora fica voltada para o lado interno (+X) em relação à condensadora
    expect(intOpen.x).toBeGreaterThan(extOpen.x);
  });

  it('oculta o conjunto 3D quando porta direita (AC) e porta esquerda estão desativadas', () => {
    const ac = new AirConditionerSystem({
      ...DEFAULT_AIR_CONDITIONER_CONFIG,
      enabled: false,
      leftDoorEnabled: false,
    });
    expect(ac.group.visible).toBe(false);
  });

  it('monta a porta esquerda traseira com o estepe externo e gira no sentido oposto (-90°) ao abrir', () => {
    const closedSys = new AirConditionerSystem({
      ...DEFAULT_AIR_CONDITIONER_CONFIG,
      leftDoorEnabled: true,
      spareTireEnabled: true,
      leftDoorOpenAngleDeg: 0,
    });
    const openSys = new AirConditionerSystem({
      ...DEFAULT_AIR_CONDITIONER_CONFIG,
      leftDoorEnabled: true,
      spareTireEnabled: true,
      leftDoorOpenAngleDeg: 90,
    });

    closedSys.group.updateMatrixWorld(true);
    openSys.group.updateMatrixWorld(true);

    const leftPivotOpen = openSys.group.getObjectByName('AC_LeftRearDoorPivot');
    expect(leftPivotOpen).toBeTruthy();
    expect(leftPivotOpen!.rotation.y).toBeCloseTo(-Math.PI / 2, 4);

    const tireClosed = closedSys.group.getObjectByName('AC_SpareTireUnit')!.getWorldPosition(new THREE.Vector3());
    const tireOpen = openSys.group.getObjectByName('AC_SpareTireUnit')!.getWorldPosition(new THREE.Vector3());

    // Fechado: lado esquerdo/motorista (+X) e traseira (-Z)
    expect(tireClosed.x).toBeGreaterThan(0);
    expect(tireClosed.z).toBeLessThan(-2.0);
    // Aberto 90°: desloca para fora à esquerda (+X) e para trás (-Z)
    expect(tireOpen.x).toBeGreaterThan(tireClosed.x);
    expect(tireOpen.z).toBeLessThan(tireClosed.z);

    // Garante limite estrito de 90° para ambas as portas (mesmo se tentar passar ângulo maior)
    const clampedSys = new AirConditionerSystem({
      ...DEFAULT_AIR_CONDITIONER_CONFIG,
      doorOpenAngleDeg: 135,
      leftDoorOpenAngleDeg: 150,
    });
    expect(clampedSys.group.getObjectByName('AC_RightRearDoorPivot')!.rotation.y).toBeCloseTo(Math.PI / 2, 4);
    expect(clampedSys.group.getObjectByName('AC_LeftRearDoorPivot')!.rotation.y).toBeCloseTo(-Math.PI / 2, 4);
  });

  it('inclui o Ar Condicionado 12V 12000 BTU no catálogo da Elétrica 2D', () => {
    const templates = buildSystemFixedTemplates(
      {
        nominalPowerW: 400,
        effectiveWatts: 400,
        dailyKWh: 2.0,
        panelCount: 4,
        efficiencyPercent: 100,
        systemVoltage: 12.8,
        mpptCurrentAmps: 30,
        level1Panels: 2,
        level2Panels: 2,
        stackLevels: 2,
      },
      {
        enabled: true,
        isEngineRunning: false,
        engineHoursPerDay: 1.5,
        chargingAmps: 30,
        voltageIn: 14.1,
        voltageOut: 14.4,
        watts: 390,
        bluetoothConnected: true,
      },
      {
        enabled: true,
        isConnectedAC: false,
        modelRating: 150,
        chargingAmps: 150,
        voltageOut: 14.4,
        watts: 2160,
        acVoltage: 220,
        smartConnectActive: true,
      },
      undefined,
      undefined,
      undefined,
      undefined,
      DEFAULT_AIR_CONDITIONER_CONFIG
    );

    const acTpl = templates.find((t) => t.catalogId === 'sys_air_conditioner');
    expect(acTpl).toBeTruthy();
    expect(acTpl!.watts).toBe(800);
    expect(acTpl!.voltage).toBe(12.8);
    expect(acTpl!.amps).toBeCloseTo(62.5, 1);
    expect(acTpl!.ports).toHaveLength(2);
    expect(acTpl!.ports[0].maxAmps).toBe(80);
  });

  it('contabiliza peso da condensadora e evaporadora no balanço de pesos e CG na porta direita traseira', () => {
    const baseParams = {
      structureMaterial: 'aluminum' as const,
      cargoBox: { enabled: false, length: 1600, width: 1000, height: 330, hingeSide: 'driver' as const, tiltAngle: 0, lidAngle: 0 },
      waterTank: { enabled: false, lengthMm: 2200, diameterMm: 200 },
      awning: { enabled: false, type: 'rear' as const, side: 'passenger' as const, lengthMm: 1400, extensionMm: 2000, isOpen: false, fabricColor: '#374151' },
      internalGrid: DEFAULT_INTERNAL_GRID,
      internalBoxes: [],
    };

    const withAc = calculateWeightBalance({
      ...baseParams,
      airConditioner: DEFAULT_AIR_CONDITIONER_CONFIG,
    });
    const withoutAc = calculateWeightBalance({
      ...baseParams,
      airConditioner: {
        ...DEFAULT_AIR_CONDITIONER_CONFIG,
        enabled: false,
        leftDoorEnabled: false,
        spareTireEnabled: false,
      },
    });

    const extItem = withAc.items.find((i) => i.id === 'ac_external_unit');
    const frameItem = withAc.items.find((i) => i.id === 'ac_reinforcement_frame');
    const acmItem = withAc.items.find((i) => i.id === 'ac_acm_panel');
    const intItem = withAc.items.find((i) => i.id === 'ac_internal_unit');
    const spareItem = withAc.items.find((i) => i.id === 'rear_left_spare_tire');
    expect(extItem).toBeTruthy();
    expect(frameItem).toBeTruthy();
    expect(acmItem).toBeTruthy();
    expect(intItem).toBeTruthy();
    expect(spareItem).toBeTruthy();
    const expectedCut = extractAirConditionerCutStats(DEFAULT_AIR_CONDITIONER_CONFIG);
    expect(extItem!.totalWeightKg).toBe(16.5);
    expect(frameItem!.totalWeightKg).toBe(+(expectedCut.metalonWeightKg + expectedCut.hardwareWeightKg).toFixed(2));
    expect(frameItem!.name).toContain('Alumínio 10×10');
    expect(acmItem!.totalWeightKg).toBe(expectedCut.acmWeightKg);
    expect(intItem!.totalWeightKg).toBe(6.5);
    expect(spareItem!.totalWeightKg).toBe(18.5);
    // Na convenção de weightCalculator, +X = lado direito (passageiro), -X = lado esquerdo (motorista), -Z = traseira
    expect(extItem!.coords!.x).toBeGreaterThan(0);
    expect(extItem!.coords!.z).toBeLessThan(-2.0);
    expect(spareItem!.coords!.x).toBeLessThan(0);
    expect(spareItem!.coords!.z).toBeLessThan(-2.0);
    expect(withAc.activeTotalKg - withoutAc.activeTotalKg).toBeCloseTo(
      16.5 + 6.5 + expectedCut.totalStructureWeightKg + 18.5,
      1
    );
  });

  it('gera plano de corte completo (Alumínio 10×10 + ACM 6mm) e renderiza na bancada 3D de Peças', () => {
    const stats80 = extractAirConditionerCutStats({
      ...DEFAULT_AIR_CONDITIONER_CONFIG,
      frameBoxDepthMm: 80,
      frameBoxSidePanels: false,
    });
    expect(stats80.totalMetalonPieces).toBe(14);
    expect(stats80.totalAcmPieces).toBe(1);
    expect(stats80.acmItems[0].thicknessMm).toBe(6);
    expect(stats80.totalAllCutPieces).toBe(15);
    // 4×680 + 4×521 + 2×521 + 4×60 = 2720 + 2084 + 1042 + 240 = 6086 mm ≈ 6.09 m
    expect(stats80.totalMetalonLinearM).toBeCloseTo(6.09, 2);
    expect(stats80.metalonWeightKg).toBeGreaterThan(0.6);
    expect(stats80.plan6m.length).toBe(2);
    expect(stats80.plan3m.length).toBeGreaterThanOrEqual(3);

    // Ativar fechamento lateral em ACM adiciona 4 tiras (2 laterais + 2 topo/base) e aumenta o peso do ACM
    const statsWithSides = extractAirConditionerCutStats({
      ...DEFAULT_AIR_CONDITIONER_CONFIG,
      frameBoxDepthMm: 100,
      frameBoxSidePanels: true,
    });
    expect(statsWithSides.totalAcmPieces).toBe(5);
    expect(statsWithSides.acmWeightKg).toBeGreaterThan(stats80.acmWeightKg);
    expect(statsWithSides.totalStructureWeightKg).toBeGreaterThan(stats80.totalStructureWeightKg);

    // Bancada 3D com filtro 'air_conditioner' renderiza exatamente as 15 peças (14 barras alumínio + 1 chapa ACM)
    const lineupGroup = new THREE.Group();
    const dummySolar = { group: new THREE.Group(), cargoBoxConfig: { enabled: false }, waterTankConfig: { enabled: false }, awningConfig: { enabled: false } };
    const dummyBoxes = { group: new THREE.Group() };
    const count = BarsLineupBuilder.build(lineupGroup, dummySolar, dummyBoxes, 'air_conditioner', {
      airConditionerSystem: { config: { ...DEFAULT_AIR_CONDITIONER_CONFIG, frameBoxDepthMm: 80, frameBoxSidePanels: false } },
      showDimensions: false,
    });
    expect(count).toBe(15);
    expect(lineupGroup.userData.acCount).toBe(15);
  });

  it('alterna corretamente entre perfis Metalon 10×10 e 20×20 na estrutura, 3D e peso', () => {
    const stats10 = extractAirConditionerCutStats({
      ...DEFAULT_AIR_CONDITIONER_CONFIG,
      frameProfileSizeMm: 10,
      frameBoxDepthMm: 80,
    });
    const stats20 = extractAirConditionerCutStats({
      ...DEFAULT_AIR_CONDITIONER_CONFIG,
      frameProfileSizeMm: 20,
      frameBoxDepthMm: 80,
    });

    expect(stats10.profileSizeMm).toBe(10);
    expect(stats10.wallThicknessMm).toBe(1.2);
    expect(stats20.profileSizeMm).toBe(20);
    expect(stats20.wallThicknessMm).toBe(1.5);
    // Travessa interna reduz de 521 mm (541 - 2×10) para 501 mm (541 - 2×20)
    expect(stats20.metalonItems.find((i) => i.id === 'ac_m_horizontal')!.lengthMm).toBe(501);
    // Peso linear e total da estrutura 20×20 são maiores que 10×10
    expect(stats20.metalonKgPerMeter).toBeGreaterThan(stats10.metalonKgPerMeter);
    expect(stats20.metalonWeightKg).toBeGreaterThan(stats10.metalonWeightKg);

    // 3D atualiza a geometria da caixa de alumínio ao alternar para 20×20
    const ac = new AirConditionerSystem({
      ...DEFAULT_AIR_CONDITIONER_CONFIG,
      frameProfileSizeMm: 20,
      frameBoxDepthMm: 80,
    });
    const frameGroup = ac.group.getObjectByName('AC_ReinforcementFrame')!;
    expect(frameGroup.userData.name).toContain('20×20');
  });
});
