import { describe, it, expect } from 'vitest';
import { calculateWeightBalance } from '../src/utils/weightCalculator';
import { DEFAULT_CARGO_ITEM_CATEGORIES, reconcileCargoItemCategories } from '../src/data/cargoItemCategories';
import { CargoBoxConfig, CargoBoxPreset, InternalBoxItem } from '../src/types';

describe('Cadastro de Itens no Baú e Cálculo de Peso', () => {
  const dummyPreset = {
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
  };

  const dummyBattery = {
    id: 'bat_100',
    name: 'LiFePO4 100Ah',
    type: 'lifepo4' as const,
    capacityAh: 100,
    voltageNominal: 12.8,
    priceBrl: 2200,
    weightKg: 10.5,
    bmsAmps: 100,
    dimensions: { lengthMm: 330, widthMm: 172, heightMm: 215 },
    maxContinuousCurrentAmps: 100,
    efficiencyPct: 95,
    peakPowerWatts: 1280,
  };

  const activeCargoBoxPreset: CargoBoxPreset = {
    id: 'motobul_550',
    name: 'Motobul 550L Off-Road',
    volumeLiters: 550,
    length: 1600,
    width: 1000,
    height: 330,
    weightKg: 18.0,
    maxLoadKg: 50.0,
    material: 'ABS UV'
  };

  it('calcula o peso dos itens cadastrados no baú de teto e adiciona à carga do teto e total', () => {
    const cargoBoxEmpty: CargoBoxConfig = {
      enabled: true,
      length: 1600,
      width: 1000,
      height: 330,
      hingeSide: 'driver',
      tiltAngle: 0,
      lidAngle: 0,
      items: []
    };

    const emptySummary = calculateWeightBalance({
      structureMaterial: 'aluminum',
      panelCount: 4,
      activePanelPreset: dummyPreset,
      activeBatteryPreset: dummyBattery,
      cargoBox: cargoBoxEmpty,
      activeCargoBoxPreset,
      waterTank: { enabled: false } as any,
      awning: { enabled: false } as any,
      internalGrid: { widthMm: 1200, lengthMm: 1500, colsX: 3, rowsZ: 4, hasFloor: true } as any,
      internalBoxes: []
    });

    expect(emptySummary.cargoBoxItemsWeightKg).toBe(0);
    expect(emptySummary.isCargoBoxOverloaded).toBe(false);

    // Agora adiciona itens no baú
    const cargoBoxWithItems: CargoBoxConfig = {
      ...cargoBoxEmpty,
      items: [
        { id: 'item1', name: 'Barraca Iglu 3 Pessoas', weightKg: 4.2, quantity: 1, category: 'Camping' },
        { id: 'item2', name: 'Cadeiras Dobráveis', weightKg: 2.5, quantity: 2, category: 'Camping' }, // 5.0 kg
        { id: 'item3', name: 'Caixa de Ferramentas', weightKg: 6.8, quantity: 1, category: 'Ferramentas' }
      ]
    };
    // Total esperado dos itens: 4.2 + 5.0 + 6.8 = 16.0 kg

    const itemsSummary = calculateWeightBalance({
      structureMaterial: 'aluminum',
      panelCount: 4,
      activePanelPreset: dummyPreset,
      activeBatteryPreset: dummyBattery,
      cargoBox: cargoBoxWithItems,
      activeCargoBoxPreset,
      waterTank: { enabled: false } as any,
      awning: { enabled: false } as any,
      internalGrid: { widthMm: 1200, lengthMm: 1500, colsX: 3, rowsZ: 4, hasFloor: true } as any,
      internalBoxes: []
    });

    expect(itemsSummary.cargoBoxItemsWeightKg).toBe(16.0);
    expect(itemsSummary.cargoBoxMaxLoadKg).toBe(50.0);
    expect(itemsSummary.cargoBoxPayloadUsagePct).toBe(32); // 16 / 50 = 32%
    expect(itemsSummary.isCargoBoxOverloaded).toBe(false);

    // Verifica que o peso total e o peso do teto aumentaram exatamente 16 kg
    expect(itemsSummary.roofTotalKg).toBeCloseTo(emptySummary.roofTotalKg + 16.0, 1);
    expect(itemsSummary.activeTotalKg).toBeCloseTo(emptySummary.activeTotalKg + 16.0, 1);

    // Verifica que os itens individuais estão na lista com categoria roof e ícone 🎒
    const tentItem = itemsSummary.items.find(i => i.id === 'cargo_box_item_item1');
    expect(tentItem).toBeDefined();
    expect(tentItem!.name).toContain('Barraca Iglu 3 Pessoas');
    expect(tentItem!.location).toBe('Interior do Baú de Teto');
    expect(tentItem!.category).toBe('roof');
    expect(tentItem!.totalWeightKg).toBe(4.2);
    expect(tentItem!.icon).toBe('🎒');

    const chairsItem = itemsSummary.items.find(i => i.id === 'cargo_box_item_item2');
    expect(chairsItem).toBeDefined();
    expect(chairsItem!.totalWeightKg).toBe(5.0);
  });

  it('detecta sobrecarga no baú de teto quando a carga dos itens ultrapassa maxLoadKg', () => {
    const overloadedCargoBox: CargoBoxConfig = {
      enabled: true,
      length: 1600,
      width: 1000,
      height: 330,
      hingeSide: 'driver',
      tiltAngle: 0,
      lidAngle: 0,
      items: [
        { id: 'heavy1', name: 'Estepe Extra c/ Roda de Ferro', weightKg: 28.0, quantity: 1 },
        { id: 'heavy2', name: 'Equipamentos Pesados de Trilha', weightKg: 26.0, quantity: 1 }
      ] // Total = 54.0 kg > maxLoadKg 50.0 kg
    };

    const summary = calculateWeightBalance({
      structureMaterial: 'aluminum',
      panelCount: 4,
      activePanelPreset: dummyPreset,
      activeBatteryPreset: dummyBattery,
      cargoBox: overloadedCargoBox,
      activeCargoBoxPreset,
      waterTank: { enabled: false } as any,
      awning: { enabled: false } as any,
      internalGrid: { widthMm: 1200, lengthMm: 1500, colsX: 3, rowsZ: 4, hasFloor: true } as any,
      internalBoxes: []
    });

    expect(summary.cargoBoxItemsWeightKg).toBe(54.0);
    expect(summary.isCargoBoxOverloaded).toBe(true);
    expect(summary.cargoBoxPayloadUsagePct).toBe(108);
  });

  it('calcula o peso dos itens guardados no baú interno (chest)', () => {
    const internalBoxes: InternalBoxItem[] = [
      {
        id: 'chest_1',
        name: 'Baú Traseiro Esquerdo',
        type: 'chest',
        colStart: 0,
        colSpan: 1,
        rowStart: 0,
        rowSpan: 1,
        heightMm: 400,
        material: 'plywood',
        chestItems: [
          { id: 'blankets', name: 'Cobertores & Edredom', weightKg: 3.5, quantity: 1, category: 'Interior' },
          { id: 'dishes', name: 'Kit Pratos & Copos', weightKg: 2.2, quantity: 2, category: 'Interior' } // 4.4 kg
        ] // Total = 7.9 kg
      }
    ];

    const summary = calculateWeightBalance({
      structureMaterial: 'aluminum',
      panelCount: 4,
      activePanelPreset: dummyPreset,
      activeBatteryPreset: dummyBattery,
      cargoBox: { enabled: false } as any,
      activeCargoBoxPreset,
      waterTank: { enabled: false } as any,
      awning: { enabled: false } as any,
      internalGrid: { widthMm: 1200, lengthMm: 1500, colsX: 3, rowsZ: 4, hasFloor: true } as any,
      internalBoxes
    });

    const blanketItem = summary.items.find(i => i.id === 'chest_item_chest_1_blankets');
    expect(blanketItem).toBeDefined();
    expect(blanketItem!.totalWeightKg).toBe(3.5);
    expect(blanketItem!.category).toBe('furniture');
    expect(blanketItem!.location).toBe('Interior: Baú Traseiro Esquerdo');

    const dishesItem = summary.items.find(i => i.id === 'chest_item_chest_1_dishes');
    expect(dishesItem).toBeDefined();
    expect(dishesItem!.totalWeightKg).toBe(4.4);
  });

  it('calcula o SSF (Static Stability Factor) e classificação de risco com base na altura do CG', () => {
    const summary = calculateWeightBalance({
      structureMaterial: 'aluminum',
      panelCount: 4,
      activePanelPreset: dummyPreset,
      activeBatteryPreset: dummyBattery,
      cargoBox: { enabled: true, items: [] } as any,
      activeCargoBoxPreset,
      waterTank: { enabled: true } as any,
      awning: { enabled: true } as any,
      internalGrid: { widthMm: 1200, lengthMm: 1500, colsX: 3, rowsZ: 4, hasFloor: true } as any,
      internalBoxes: []
    });

    expect(summary.cg.staticStabilityFactor).toBeGreaterThan(0);
    expect(summary.cg.rolloverAngleDeg).toBeGreaterThan(0);
    expect(summary.cg.rolloverAngleDeg).toBeLessThan(90);
    expect(['excellent', 'good', 'warning', 'critical']).toContain(summary.cg.stabilityRating);
    expect(summary.cg.stabilityMessage.length).toBeGreaterThan(10);

    // Validação matemática do SSF: SSF = Bitola / (2 * H)
    const expectedSsf = +(1.514 / (2 * summary.cg.combinedCg.yM)).toFixed(2);
    expect(summary.cg.staticStabilityFactor).toBeCloseTo(expectedSsf, 2);
  });

  it('mantém todas as categorias padrão protegidas, remove "Outros" e preserva categorias personalizadas cadastradas', () => {
    expect(DEFAULT_CARGO_ITEM_CATEGORIES.every((c) => c.isDefault === true)).toBe(true);
    expect(DEFAULT_CARGO_ITEM_CATEGORIES.some((c) => c.name.toLowerCase() === 'outros')).toBe(false);

    const reconciled = reconcileCargoItemCategories([
      { id: 'legacy-outros', name: 'Outros', isDefault: false },
      { id: 'dup-camping', name: 'camping', isDefault: false },
      { id: 'custom-pesca', name: 'Pesca', icon: '🎣', isDefault: false },
    ]);

    // Todas as padrão presentes e protegidas
    DEFAULT_CARGO_ITEM_CATEGORIES.forEach((def) => {
      const found = reconciled.find((c) => c.name === def.name);
      expect(found).toBeDefined();
      expect(found!.isDefault).toBe(true);
    });
    // Sem "Outros" e sem duplicata de Camping
    expect(reconciled.some((c) => c.name.toLowerCase() === 'outros')).toBe(false);
    expect(reconciled.filter((c) => c.name.toLowerCase() === 'camping')).toHaveLength(1);
    // Personalizada preservada e excluível (isDefault: false)
    const pesca = reconciled.find((c) => c.name === 'Pesca');
    expect(pesca).toBeDefined();
    expect(pesca!.isDefault).toBe(false);
  });

  it('alterna corretamente entre baú vazio (apenas tara) e baú cheio (tara + itens internos)', () => {
    const baseParams = {
      structureMaterial: 'aluminum' as const,
      panelCount: 4,
      activePanelPreset: dummyPreset,
      activeBatteryPreset: dummyBattery,
      cargoBox: {
        enabled: true,
        items: [
          { id: 'tent', name: 'Barraca Teto', weightKg: 12, quantity: 1, enabled: true },
          { id: 'chairs', name: 'Cadeiras Camping', weightKg: 4, quantity: 2, enabled: true },
        ],
      } as any,
      activeCargoBoxPreset,
      waterTank: { enabled: false } as any,
      awning: { enabled: false } as any,
      internalGrid: { widthMm: 1200, lengthMm: 1500, colsX: 3, rowsZ: 4, hasFloor: true } as any,
      internalBoxes: [],
    };

    const fullBox = calculateWeightBalance({ ...baseParams, isCargoBoxFull: true });
    const emptyBox = calculateWeightBalance({ ...baseParams, isCargoBoxFull: false });

    expect(fullBox.cargoBoxItemsWeightKg).toBe(20);
    expect(emptyBox.cargoBoxItemsWeightKg).toBe(0);
    // Diferença exata de 20 kg entre baú cheio e vazio mantendo a tara de 18 kg
    expect(fullBox.roofTotalKg - emptyBox.roofTotalKg).toBeCloseTo(20, 1);
    expect(emptyBox.items.find((i) => i.id === 'cargo_box')?.totalWeightKg).toBe(18);
    expect(emptyBox.items.find((i) => i.id === 'cargo_box_item_tent')).toBeUndefined();
    expect(fullBox.items.find((i) => i.id === 'cargo_box_item_tent')).toBeDefined();
  });
});
