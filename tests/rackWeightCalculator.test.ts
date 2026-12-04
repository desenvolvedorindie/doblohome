import { describe, it, expect } from 'vitest';
import { calculateWeightBalance } from '../src/utils/weightCalculator';
import { extractAwningHardwareStats } from '../src/utils/awningHardwareUtils';
import { SolarPanelPreset } from '../src/types';

const flexPanel100: SolarPanelPreset = {
  id: 'flex_100',
  name: 'Flexível 100W',
  powerWatts: 100,
  vmp: 18,
  imp: 5.5,
  voc: 21.6,
  isc: 5.8,
  efficiencyPercent: 20,
  cellType: 'Mono',
  material: 'ETFE',
  width: 0.54,
  length: 1.05,
  thickness: 0.003,
  weightKg: 1.8,
  hasAluminumFrame: false,
};

const rigidPanel155: SolarPanelPreset = {
  ...flexPanel100,
  id: 'rigid_155',
  name: 'Rígido 155W Moldura Alumínio',
  powerWatts: 155,
  width: 0.67,
  length: 1.12,
  thickness: 0.03,
  weightKg: 7.3,
  hasAluminumFrame: true,
};

function calcRack(overrides: Record<string, any> = {}) {
  return calculateWeightBalance({
    structureMaterial: 'steel',
    metalonThickness40: 2.0,
    metalonThickness30: 1.5,
    slideRailType: 'window_profile',
    rackJointType: 'welded',
    stackLevels: 2,
    panelCount: 4,
    level1: { panels: 2, direction: 'longitudinal', orientation: 'longitudinal', subLevels: false },
    level2: { panels: 2, direction: 'fixed', orientation: 'longitudinal' },
    activePanelPreset: flexPanel100,
    cargoBox: { enabled: false, length: 1600, width: 1000, height: 330, isTelescopic: true, hingeSide: 'driver', tiltAngle: 0, lidAngle: 0 },
    waterTank: { enabled: false, lengthMm: 1800, diameterMm: 150 },
    awning: { enabled: false, type: 'batwing_270', side: 'passenger', lengthMm: 2000, extensionMm: 2200, isOpen: false },
    internalGrid: { widthMm: 1200, lengthMm: 1700, heightMm: 400, colsX: 3, rowsZ: 4, hasFloor: false },
    internalBoxes: [],
    ...overrides,
  });
}

describe('Cálculo Completo e Realista de Peso do Rack de Teto', () => {
  it('calcula chassi base pela metragem real (com baú tem 2 quadros + torres e pesa bem mais que sem baú)', () => {
    const noBox = calcRack({ cargoBox: { enabled: false, length: 1600, width: 1000, height: 330, hingeSide: 'driver', tiltAngle: 0, lidAngle: 0 } });
    const withBoxFixed = calcRack({ cargoBox: { enabled: true, length: 1600, width: 1000, height: 330, isTelescopic: false, hingeSide: 'driver', tiltAngle: 0, lidAngle: 0 } });
    const withBoxTele = calcRack({ cargoBox: { enabled: true, length: 1600, width: 1000, height: 330, isTelescopic: true, hingeSide: 'driver', tiltAngle: 0, lidAngle: 0 } });

    const frameNoBox = noBox.items.find((i) => i.id === 'rack_base_frame')!;
    const frameFixed = withBoxFixed.items.find((i) => i.id === 'rack_base_frame')!;
    const frameTele = withBoxTele.items.find((i) => i.id === 'rack_base_frame')!;

    // Com baú há subchassi inferior + 4 travessas + 4 torres -> bem mais pesado que 1 quadro só
    expect(frameFixed.totalWeightKg).toBeGreaterThan(frameNoBox.totalWeightKg + 12);
    // Torres telescópicas somam as 4 colunas internas 30x30
    expect(frameTele.totalWeightKg).toBeGreaterThan(frameFixed.totalWeightKg);

    // Sem baú NÃO inclui pistões a gás no rack_hardware
    const hwNoBox = noBox.items.find((i) => i.id === 'rack_hardware')!;
    const hwWithBox = withBoxTele.items.find((i) => i.id === 'rack_hardware')!;
    expect(hwNoBox.name).not.toContain('Pistões a Gás');
    expect(hwWithBox.totalWeightKg).toBeGreaterThan(hwNoBox.totalWeightKg);
  });

  it('zera o quadro 30x30 das bandejas quando painéis têm moldura própria em modo three_bolts e conta trilhos com stackLevels = 1', () => {
    // 1 nível deslizante deve contabilizar trilhos mesmo com stackLevels = 1
    const oneLevelHeavy = calcRack({
      stackLevels: 1,
      panelCount: 2,
      slideRailType: 'heavy_duty',
      level1: { panels: 2, direction: 'longitudinal', orientation: 'longitudinal' },
    });
    const oneLevelFixed = calcRack({
      stackLevels: 1,
      panelCount: 2,
      slideRailType: 'heavy_duty',
      level1: { panels: 2, direction: 'fixed', orientation: 'longitudinal' },
    });

    const slideHeavy = oneLevelHeavy.items.find((i) => i.id === 'sliding_trays_slides')!.totalWeightKg;
    const slideFixed = oneLevelFixed.items.find((i) => i.id === 'sliding_trays_slides')!.totalWeightKg;
    expect(slideHeavy).toBeGreaterThan(slideFixed + 6);

    // Painel rígido com moldura própria + three_bolts remove o quadro 30x30 das bandejas
    const withFrame = calcRack({
      slideRailType: 'three_bolts',
      activePanelPreset: flexPanel100,
    });
    const selfFramed = calcRack({
      slideRailType: 'three_bolts',
      activePanelPreset: rigidPanel155,
    });

    const wWithFrame = withFrame.items.find((i) => i.id === 'sliding_trays_slides')!.totalWeightKg;
    const wSelfFramed = selfFramed.items.find((i) => i.id === 'sliding_trays_slides')!.totalWeightKg;
    expect(wSelfFramed).toBeLessThan(wWithFrame);
    expect(selfFramed.items.find((i) => i.id === 'sliding_trays_slides')!.specification).toContain('sem quadro 30×30');
  });

  it('usa peso real do toldo via extractAwningHardwareStats', () => {
    const awningCfg = {
      enabled: true,
      type: 'batwing_270' as const,
      side: 'passenger' as const,
      lengthMm: 2200,
      extensionMm: 2400,
      isOpen: false,
    };
    const expected = extractAwningHardwareStats(awningCfg).totalAwningWeightKg;
    const res = calcRack({ awning: awningCfg });
    const awningItem = res.items.find((i) => i.id === 'awning');
    expect(awningItem).toBeDefined();
    expect(awningItem!.totalWeightKg).toBe(expected);
  });

  it('calcula tubo PVC seco proporcional ao comprimento e diâmetro, com CG lateral simétrico (x = 0)', () => {
    const shortTank = calcRack({
      waterTank: { enabled: true, lengthMm: 900, diameterMm: 150, connectionPosition: 'front' },
    });
    const longTank = calcRack({
      waterTank: { enabled: true, lengthMm: 2100, diameterMm: 150, connectionPosition: 'front' },
    });

    const shortPipe = shortTank.items.find((i) => i.id === 'water_tank_tubes')!;
    const longPipe = longTank.items.find((i) => i.id === 'water_tank_tubes')!;
    const longWater = longTank.items.find((i) => i.id === 'water_liquid')!;

    expect(longPipe.totalWeightKg).toBeGreaterThan(shortPipe.totalWeightKg);
    expect(longWater.totalWeightKg).toBeGreaterThan(shortTank.items.find((i) => i.id === 'water_liquid')!.totalWeightKg);
    // Reservatório em U é simétrico (1 cano de cada lado) -> X = 0
    expect(longPipe.coords!.x).toBe(0);
    expect(longWater.coords!.x).toBe(0);
  });

  it('eleva a altura Y real dos painéis solares no CG quando o baú de teto está ativo', () => {
    const noBox = calcRack({ cargoBox: { enabled: false, length: 1600, width: 1000, height: 330, hingeSide: 'driver', tiltAngle: 0, lidAngle: 0 } });
    const withBox = calcRack({ cargoBox: { enabled: true, length: 1600, width: 1000, height: 360, isTelescopic: true, hingeSide: 'driver', tiltAngle: 0, lidAngle: 0 } });

    const panelsNoBox = noBox.items.find((i) => i.id === 'solar_panels')!;
    const panelsWithBox = withBox.items.find((i) => i.id === 'solar_panels')!;
    const cargoBoxItem = withBox.items.find((i) => i.id === 'cargo_box')!;

    // Com baú, os painéis solares ficam ACIMA do baú (~2.4m+)
    expect(panelsWithBox.coords!.y).toBeGreaterThan(panelsNoBox.coords!.y + 0.30);
    expect(panelsWithBox.coords!.y).toBeGreaterThan(cargoBoxItem.coords!.y);
  });

  it('inclui cantoneiras automaticamente em Perfil T-Slot (aluminum) mesmo sem rackJointType explícito', () => {
    const tSlot = calcRack({ structureMaterial: 'aluminum', rackJointType: 'welded' });
    expect(tSlot.items.find((i) => i.id === 'rack_corner_brackets')).toBeDefined();

    const weldedSteel = calcRack({ structureMaterial: 'steel', rackJointType: 'welded' });
    expect(weldedSteel.items.find((i) => i.id === 'rack_corner_brackets')).toBeUndefined();
  });

  it('quando há apenas 1 nível fixo, reutiliza o rack base 40x40 com longarinas e elimina bandeja 30x30 sobreposta', () => {
    const singleFixed = calcRack({
      stackLevels: 1,
      panelCount: 4,
      activePanelPreset: rigidPanel155,
      level1: { panels: 4, direction: 'fixed', orientation: 'longitudinal' },
    });

    const trayItem = singleFixed.items.find((i) => i.id === 'sliding_trays_slides')!;
    const frameItem = singleFixed.items.find((i) => i.id === 'rack_base_frame')!;

    expect(trayItem.totalWeightKg).toBe(0);
    expect(trayItem.specification).toContain('sem quadro 30×30 sobreposto');
    expect(frameItem.specification).toContain('longarinas de apoio');
  });
});
