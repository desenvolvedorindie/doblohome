import { describe, it, expect } from 'vitest';
import { calculateWeightBalance } from '../src/utils/weightCalculator';
import { InternalBoxItem, HumanFigureItem, estimateHumanFigureWeightKg } from '../src/types';

function runCalc(overrides: Record<string, any> = {}) {
  return calculateWeightBalance({
    structureMaterial: 'aluminum',
    stackLevels: 2,
    panelCount: 4,
    cargoBox: { enabled: false, length: 1600, width: 1000, height: 330, hingeSide: 'driver', tiltAngle: 0, lidAngle: 0 },
    waterTank: { enabled: false, lengthMm: 1600, diameterMm: 150 },
    awning: { enabled: false, type: 'batwing_270', side: 'passenger', lengthMm: 2000, extensionMm: 2200, isOpen: false },
    internalGrid: { widthMm: 1200, lengthMm: 1700, heightMm: 400, colsX: 3, rowsZ: 4, hasFloor: false },
    internalBoxes: [],
    ...overrides,
  });
}

describe('Itens Instalados nos Módulos e Peso dos Ocupantes (Bonecos)', () => {
  it('calcula cuba/pia, torneira e perfis LED apenas quando instalados nos módulos (sem incluir bomba 12V)', () => {
    const empty = runCalc();
    expect(empty.items.find((i) => i.id === 'sink_basin')).toBeUndefined();
    expect(empty.items.find((i) => i.id === 'sink_faucet')).toBeUndefined();
    expect(empty.items.find((i) => i.id === 'water_pump_fixtures')).toBeUndefined();
    expect(empty.items.find((i) => i.id === 'led_profiles_modules')).toBeUndefined();

    const kitchenBox: InternalBoxItem = {
      id: 'kitchen_1',
      name: 'Cozinha Traseira',
      type: 'drawer',
      colStart: 2,
      colSpan: 1,
      rowStart: 2,
      rowSpan: 2,
      heightMm: 400,
      color: '#059669',
      material: 'plywood',
      hasSink: true,
      hasFaucet: true,
      faucetType: 'fixed_gooseneck',
      hasStove: true,
      stovePlacement: 'top',
      hasLedCorner: true,
      ledCorner: { enabled: true, edges: ['rear', 'left'] },
    };

    const withKitchen = runCalc({ internalBoxes: [kitchenBox] });
    const sink = withKitchen.items.find((i) => i.id === 'sink_basin');
    const faucet = withKitchen.items.find((i) => i.id === 'sink_faucet');
    const stove = withKitchen.items.find((i) => i.id === 'gas_stove');
    const pump = withKitchen.items.find((i) => i.id === 'water_pump_fixtures');
    const led = withKitchen.items.find((i) => i.id === 'led_profiles_modules');

    expect(sink).toBeDefined();
    expect(sink!.totalWeightKg).toBeGreaterThan(1.0);
    expect(faucet).toBeDefined();
    expect(faucet!.totalWeightKg).toBe(0.75);
    expect(stove).toBeDefined();
    expect(stove!.location).toContain('Bancada');
    expect(pump).toBeUndefined();
    expect(led).toBeDefined();
    expect(led!.totalWeightKg).toBeGreaterThan(0);

    // Coordenadas laterais acompanham o módulo na coluna direita (colStart = 2 -> X > 0)
    expect(sink!.coords!.x).toBeGreaterThan(0.2);
    expect(stove!.coords!.x).toBeGreaterThan(0.2);
  });

  it('posiciona a bateria e geladeira no CG real do módulo onde estão instaladas (esquerda vs direita)', () => {
    const leftBox: InternalBoxItem = {
      id: 'left_box',
      name: 'Baú Esquerdo',
      type: 'chest',
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 2,
      heightMm: 400,
      color: '#2563eb',
      material: 'plywood',
      hasFridge: true,
      electronics: [{ id: 'battery', mountFace: 'bottom', position: 'center' }],
    };

    const rightBox: InternalBoxItem = {
      ...leftBox,
      id: 'right_box',
      name: 'Baú Direito',
      colStart: 2,
    };

    const sLeft = runCalc({ internalBoxes: [leftBox] });
    const sRight = runCalc({ internalBoxes: [rightBox] });

    const batLeft = sLeft.items.find((i) => i.id === 'battery_lifepo4')!;
    const batRight = sRight.items.find((i) => i.id === 'battery_lifepo4')!;
    expect(batLeft.coords!.x).toBeLessThan(-0.2);
    expect(batRight.coords!.x).toBeGreaterThan(0.2);

    // O CG lateral combinado desloca para a direita quando bateria+geladeira vão para a direita
    expect(sRight.cg.combinedCg.xMm).toBeGreaterThan(sLeft.cg.combinedCg.xMm);
  });

  it('usa densidade real da espuma do colchão (D28 vs D45 vs AG80)', () => {
    const makeBed = (mattressFoam: 'D28' | 'D45' | 'AG80'): InternalBoxItem => ({
      id: 'bed_1',
      name: 'Cama',
      type: 'slat_bed',
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 4,
      heightMm: 400,
      color: '#d97706',
      material: 'plywood',
      mattressFoam,
      mattressThicknessMm: 80,
    });

    const wD28 = runCalc({ internalBoxes: [makeBed('D28')] }).items.find((i) => i.id === 'mattress_upholstery')!.totalWeightKg;
    const wD45 = runCalc({ internalBoxes: [makeBed('D45')] }).items.find((i) => i.id === 'mattress_upholstery')!.totalWeightKg;
    const wAG80 = runCalc({ internalBoxes: [makeBed('AG80')] }).items.find((i) => i.id === 'mattress_upholstery')!.totalWeightKg;

    expect(wD45).toBeGreaterThan(wD28);
    expect(wAG80).toBeGreaterThan(wD45);
  });

  it('inclui o peso dos bonecos / ocupantes no total, na categoria occupants e no CG dianteiro', () => {
    const figures: HumanFigureItem[] = [
      { id: 'f1', type: 'man', heightM: 1.80, weightKg: 85, label: 'Motorista' },
      { id: 'f2', type: 'woman', heightM: 1.65, weightKg: 62, label: 'Passageira' },
      { id: 'f3', type: 'child', heightM: 1.15, label: 'Filho' }, // estimado automaticamente por IMC
    ];
    const expectedChildKg = estimateHumanFigureWeightKg(figures[2]);
    const expectedTotalOcc = 85 + 62 + expectedChildKg;

    const withoutOcc = runCalc({ humanFigures: figures, includeOccupants: false });
    const withOcc = runCalc({ humanFigures: figures, includeOccupants: true });

    expect(withoutOcc.occupantsTotalKg).toBe(0);
    expect(withOcc.occupantsTotalKg).toBeCloseTo(expectedTotalOcc, 1);
    expect(withOcc.activeTotalKg).toBeCloseTo(withoutOcc.activeTotalKg + expectedTotalOcc, 1);

    const driver = withOcc.items.find((i) => i.id === 'occupant_f1')!;
    const passenger = withOcc.items.find((i) => i.id === 'occupant_f2')!;
    expect(driver.category).toBe('occupants');
    expect(driver.totalWeightKg).toBe(85);
    expect(driver.coords!.x).toBeLessThan(0); // banco motorista (esquerda)
    expect(driver.coords!.z).toBeGreaterThan(0); // bancos dianteiros
    expect(passenger.coords!.x).toBeGreaterThan(0); // banco passageiro (direita)

    // Ocupantes nos bancos dianteiros aumentam a porcentagem de carga no eixo dianteiro
    expect(withOcc.cg.frontAxleKg).toBeGreaterThan(withoutOcc.cg.frontAxleKg);
  });

  it('inclui itens cadastrados no interior da Doblò (ex: Honda Pop 100 no corredor central) no peso total e CG', () => {
    const base = runCalc({ cabinCargoItems: [] });
    const withCabinCargo = runCalc({
      cabinCargoItems: [
        {
          id: 'pop100',
          name: 'Moto Honda Pop 100 / 110i',
          weightKg: 87,
          quantity: 1,
          category: 'Moto / Bike',
          zone: 'center_aisle',
        },
        {
          id: 'rampa',
          name: 'Rampa Dobrável de Alumínio p/ Moto',
          weightKg: 6.5,
          quantity: 1,
          category: 'Ferramentas',
          zone: 'rear_floor',
        },
      ],
    });

    expect(base.cabinCargoTotalKg).toBe(0);
    expect(withCabinCargo.cabinCargoTotalKg).toBeCloseTo(93.5, 1);
    expect(withCabinCargo.activeTotalKg).toBeCloseTo(base.activeTotalKg + 93.5, 1);

    const moto = withCabinCargo.items.find((i) => i.id === 'cabin_item_pop100')!;
    expect(moto).toBeDefined();
    expect(moto.category).toBe('cabin_cargo');
    expect(moto.icon).toBe('🛵');
    expect(moto.totalWeightKg).toBe(87);
    expect(moto.coords!.x).toBe(0); // centralizado entre os armários
    expect(moto.coords!.y).toBeLessThan(1.0); // carga baixa no assoalho

    // A carga interna pesada no assoalho reduz a participação percentual do teto
    expect(withCabinCargo.roofSharePct).toBeLessThan(base.roofSharePct);
  });

  it('posiciona item do interior exatamente nos eixos X, Z e Y e reflete no SSF efetivo e na distribuição de eixos', () => {
    const centeredForward = runCalc({
      cabinCargoItems: [
        {
          id: 'pop100',
          name: 'Moto Honda Pop 100 / 110i',
          weightKg: 87,
          quantity: 1,
          category: 'Moto / Bike',
          zone: 'center_aisle',
          posXMm: 0,
          posZMm: 200,
          posYMm: 720,
        },
      ],
    });

    const rearLeftHigh = runCalc({
      cabinCargoItems: [
        {
          id: 'pop100',
          name: 'Moto Honda Pop 100 / 110i',
          weightKg: 87,
          quantity: 1,
          category: 'Moto / Bike',
          zone: 'center_aisle',
          posXMm: -550,
          posZMm: -1300,
          posYMm: 1200,
        },
      ],
    });

    // Mover para trás (-Z) aumenta peso no eixo traseiro
    expect(rearLeftHigh.cg.rearAxleKg).toBeGreaterThan(centeredForward.cg.rearAxleKg);
    // Mover para a esquerda (-X) aumenta peso do lado esquerdo e reduz SSF efetivo lateral
    expect(rearLeftHigh.cg.leftSideKg).toBeGreaterThan(centeredForward.cg.leftSideKg);
    expect(rearLeftHigh.cg.effectiveLateralSsf).toBeLessThan(centeredForward.cg.effectiveLateralSsf);
    // Subir o Y do item eleva o CG combinado e reduz o SSF nominal
    expect(rearLeftHigh.cg.combinedCg.yMm).toBeGreaterThan(centeredForward.cg.combinedCg.yMm);
    expect(rearLeftHigh.cg.staticStabilityFactor).toBeLessThan(centeredForward.cg.staticStabilityFactor);

    // Breakdown de impacto no CG inclui todas as categorias presentes (incluindo cabin_cargo)
    const cabinImpact = centeredForward.cg.categoryImpact.find((c) => c.category === 'cabin_cargo');
    expect(cabinImpact).toBeDefined();
    expect(cabinImpact!.totalKg).toBe(87);
    expect(cabinImpact!.avgYMm).toBe(720);
  });

  it('ignora itens desativados (enabled: false) no interior, no baú de teto e nos baús internos dos módulos', () => {
    const withDisabled = runCalc({
      cargoBox: {
        enabled: true,
        length: 1600,
        width: 1000,
        height: 330,
        hingeSide: 'driver',
        tiltAngle: 0,
        lidAngle: 0,
        items: [
          { id: 'tent_on', name: 'Barraca', weightKg: 4, quantity: 1, enabled: true },
          { id: 'tools_off', name: 'Ferramentas Pesadas', weightKg: 25, quantity: 1, enabled: false },
        ],
      },
      cabinCargoItems: [
        { id: 'pop_off', name: 'Moto Honda Pop 100', weightKg: 87, quantity: 1, zone: 'center_aisle', enabled: false },
        { id: 'mala_on', name: 'Mala', weightKg: 10, quantity: 1, zone: 'rear_floor', enabled: true },
      ],
      internalBoxes: [
        {
          id: 'b1',
          name: 'Baú',
          type: 'chest',
          colStart: 0,
          colSpan: 1,
          rowStart: 0,
          rowSpan: 2,
          heightMm: 400,
          color: '#38bdf8',
          material: 'plywood',
          chestItems: [
            { id: 'c_on', name: 'Cobertor', weightKg: 3, quantity: 1, enabled: true },
            { id: 'c_off', name: 'Chumbo Extra', weightKg: 20, quantity: 1, enabled: false },
          ],
        },
      ],
    });

    expect(withDisabled.cargoBoxItemsWeightKg).toBe(4);
    expect(withDisabled.items.find((i) => i.id === 'cargo_box_item_tools_off')).toBeUndefined();
    expect(withDisabled.cabinCargoTotalKg).toBe(10);
    expect(withDisabled.items.find((i) => i.id === 'cabin_item_pop_off')).toBeUndefined();
    expect(withDisabled.items.find((i) => i.id === 'chest_item_b1_c_on')).toBeDefined();
    expect(withDisabled.items.find((i) => i.id === 'chest_item_b1_c_off')).toBeUndefined();
  });

  it('calcula velocidade máxima teórica, aclive e cruzeiro seguro com penalidade de teto e carga', () => {
    const cleanLight = runCalc({
      stackLevels: 0,
      panelCount: 0,
      cargoBox: { enabled: false, length: 1600, width: 1000, height: 330, hingeSide: 'driver', tiltAngle: 0, lidAngle: 0 },
      waterTank: { enabled: false, lengthMm: 2200, diameterMm: 200, connectionPosition: 'front' },
      awning: { enabled: false, width: 2000, extension: 2000, heightOffset: 0, side: 'passenger' },
      includeOccupants: false,
      cabinCargoItems: [],
      internalBoxes: [],
    });

    const heavyRoofLoaded = runCalc({
      stackLevels: 1,
      panelCount: 2,
      cargoBox: {
        enabled: true,
        length: 1600,
        width: 1000,
        height: 330,
        hingeSide: 'driver',
        tiltAngle: 0,
        lidAngle: 0,
        items: [{ id: 'heavy_roof', name: 'Baterias no Teto', weightKg: 95, quantity: 1, enabled: true }],
      },
      waterTank: { enabled: true, lengthMm: 2200, diameterMm: 200, connectionPosition: 'front' },
      awning: { enabled: true, width: 2000, extension: 2000, heightOffset: 0, side: 'passenger' },
      cabinCargoItems: [
        { id: 'heavy_floor', name: 'Carga Pesada', weightKg: 420, quantity: 1, zone: 'center_aisle', enabled: true },
      ],
    });

    expect(cleanLight.speedLimits.theoreticalTopSpeedKmh).toBeGreaterThanOrEqual(165);
    expect(cleanLight.speedLimits.recommendedCruiseMaxKmh).toBe(110);
    expect(cleanLight.speedLimits.aeroDragPenaltyPct).toBe(0);

    expect(heavyRoofLoaded.speedLimits.aeroDragPenaltyPct).toBeGreaterThan(25);
    expect(heavyRoofLoaded.speedLimits.brakingDistanceIncreasePct).toBeGreaterThan(30);
    expect(heavyRoofLoaded.speedLimits.theoreticalTopSpeedKmh).toBeLessThan(
      cleanLight.speedLimits.theoreticalTopSpeedKmh
    );
    expect(heavyRoofLoaded.speedLimits.hillClimbSpeedKmh).toBeLessThan(
      cleanLight.speedLimits.hillClimbSpeedKmh
    );
    expect(heavyRoofLoaded.speedLimits.recommendedCruiseMaxKmh).toBeLessThan(
      cleanLight.speedLimits.recommendedCruiseMaxKmh
    );
    expect(heavyRoofLoaded.speedLimits.curveSafetySpeedR100Kmh).toBeLessThan(
      cleanLight.speedLimits.curveSafetySpeedR100Kmh
    );
  });
});
