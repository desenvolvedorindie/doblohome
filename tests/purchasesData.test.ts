import { describe, it, expect } from 'vitest';
import {
  syncProjectItemsToPurchases,
  exportPurchasesToCsv,
  getEffectivePurchasedQty,
} from '../src/data/purchasesData';
import { InstalledWeightItem } from '../src/utils/weightCalculator';
import { ProjectMetadata } from '../src/types/project';

const mockProject: ProjectMetadata = {
  id: 'proj_1',
  name: 'Doblò Teste',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  modulesCount: 2,
  panelsCount: 4,
  vehicleModel: 'Doblò Adventure',
  vehicleYear: 2016,
  vehicleValue: 58000,
};

const mockWeightItems: InstalledWeightItem[] = [
  {
    id: 'battery_1',
    name: 'Bateria LiFePO4 560Ah',
    specification: '12V 560Ah',
    category: 'electrical',
    categoryLabel: 'Elétrica',
    location: 'Interno',
    quantity: 1,
    unitWeightKg: 57,
    totalWeightKg: 57,
  },
  {
    id: 'water_tank_1',
    name: 'Caixa d’água 120L',
    specification: '120L',
    category: 'water',
    categoryLabel: 'Água',
    location: 'Assoalho',
    quantity: 1,
    unitWeightKg: 120,
    totalWeightKg: 120,
  },
  {
    id: 'stove_1',
    name: 'Fogareiro Duo Ceramik',
    specification: 'Cozinha',
    category: 'appliances',
    categoryLabel: 'Equipamentos',
    location: 'Módulo Cozinha',
    quantity: 1,
    unitWeightKg: 2.2,
    totalWeightKg: 2.2,
  },
  {
    id: 'ac_external_unit',
    name: 'Ar Condicionado Hcalory 12000 BTU — Condensadora Externa',
    specification: '12V',
    category: 'appliances',
    categoryLabel: 'Eletrodomésticos & Climatização',
    location: 'Porta Direita',
    quantity: 1,
    unitWeightKg: 16.5,
    totalWeightKg: 16.5,
  },
  {
    id: 'ac_internal_unit',
    name: 'Ar Condicionado Hcalory 12000 BTU — Evaporadora Interna',
    specification: '12V',
    category: 'appliances',
    categoryLabel: 'Eletrodomésticos & Climatização',
    location: 'Porta Direita',
    quantity: 1,
    unitWeightKg: 6.5,
    totalWeightKg: 6.5,
  },
  {
    id: 'box_m1',
    name: 'Módulo: Cozinha',
    specification: 'Compensado Naval 15mm',
    category: 'furniture',
    categoryLabel: 'Marcenaria & Móveis',
    location: 'Interior',
    quantity: 1,
    unitWeightKg: 18,
    totalWeightKg: 18,
  },
  {
    id: 'water_liquid',
    name: 'Água Potável no Reservatório',
    specification: '120 Litros',
    category: 'water',
    categoryLabel: 'Água',
    location: 'Tanque',
    quantity: 1,
    unitWeightKg: 120,
    totalWeightKg: 120,
  },
  {
    id: 'underbody_water_liquid',
    name: 'Água Potável na Caixa do Step',
    specification: '60 Litros',
    category: 'water',
    categoryLabel: 'Água',
    location: 'Step',
    quantity: 1,
    unitWeightKg: 60,
    totalWeightKg: 60,
  },
  {
    id: 'rack_base_frame',
    name: 'Chassi do Rack, Subchassi & Torres',
    specification: '40x40',
    category: 'roof',
    categoryLabel: 'Teto & Estrutura',
    location: 'Teto',
    quantity: 1,
    unitWeightKg: 25,
    totalWeightKg: 25,
  },
  {
    id: 'rack_hardware',
    name: 'Presilhas em U, Dobradiças Inox, Pistões a Gás & Cortiça',
    specification: '4 presilhas em U, 2 dobradiças inox, 2 pistões a gás, cortiça',
    category: 'roof',
    categoryLabel: 'Teto & Estrutura',
    location: 'Rack',
    quantity: 1,
    unitWeightKg: 4.8,
    totalWeightKg: 4.8,
  },
  {
    id: 'fridge_12v',
    name: 'Geladeira Automotiva 12V / 24V',
    specification: 'Resfriar 31L',
    category: 'appliances',
    categoryLabel: 'Eletrodomésticos',
    location: 'Módulo',
    quantity: 1,
    unitWeightKg: 13.5,
    totalWeightKg: 13.5,
  },
  {
    id: 'water_jug',
    name: 'Garrafão 10L: Cozinha',
    specification: '10L',
    category: 'appliances',
    categoryLabel: 'Eletrodomésticos',
    location: 'Cozinha',
    quantity: 1,
    unitWeightKg: 10.5,
    totalWeightKg: 10.5,
  },
  {
    id: 'water_tank_tubes',
    name: 'Reservatório Tubular PVC (Estrutura Seca)',
    specification: 'Tubulação em U Ø200mm',
    category: 'water',
    categoryLabel: 'Água & Hidráulica',
    location: 'Teto',
    quantity: 1,
    unitWeightKg: 14,
    totalWeightKg: 14,
  },
  {
    id: 'ac_metalon_frame',
    name: 'Caixa Estrutural Metalon Alumínio',
    specification: '40x40',
    category: 'roof',
    categoryLabel: 'Teto & Estrutura',
    location: 'Porta Direita',
    quantity: 1,
    unitWeightKg: 4.5,
    totalWeightKg: 4.5,
  },
  {
    id: 'chest_item_m1_c1',
    name: 'Itens Geladeira',
    specification: '10 kg',
    category: 'furniture',
    categoryLabel: 'Marcenaria & Móveis',
    location: 'Geladeira',
    quantity: 1,
    unitWeightKg: 10,
    totalWeightKg: 10,
  },
  {
    id: 'electrical_cables_busbars',
    name: 'Cabeamento de Cobre 35mm² & Barramentos',
    specification: 'Chicotes + Barramentos',
    category: 'electrical',
    categoryLabel: 'Sistema Elétrico',
    location: 'Painel',
    quantity: 1,
    unitWeightKg: 4.2,
    totalWeightKg: 4.2,
  },
  {
    id: 'solar_panels',
    name: 'Painéis Fotovoltaicos com Moldura de Alumínio',
    specification: '4× 160W',
    category: 'roof',
    categoryLabel: 'Teto',
    location: 'Teto',
    quantity: 4,
    unitWeightKg: 7.5,
    totalWeightKg: 30,
  },
  {
    id: 'occupant_1',
    name: 'Ocupante 1',
    specification: '1.75m',
    category: 'occupants',
    categoryLabel: 'Ocupantes',
    location: 'Cabine',
    quantity: 1,
    unitWeightKg: 77,
    totalWeightKg: 77,
  },
];

describe('purchasesData - syncProjectItemsToPurchases', () => {
  it('syncs vehicle, project items by category, and appliances while skipping occupants', () => {
    const items = syncProjectItemsToPurchases({
      savedState: { items: [], hiddenSourceIds: [], updatedAt: '' },
      currentProject: mockProject,
      weightItems: mockWeightItems,
      appliances: [
        { id: 'app_1', name: 'Ventilador 12v', qty: 2, watts: 15 },
        { id: 'app_fridge', name: 'Geladeira 35 litros', qty: 1, watts: 45 },
      ],
      electricalBom: {
        cables: [
          {
            polarity: 'dc_pos',
            polarityLabel: 'Positivo (+)',
            color: '#ef4444',
            gaugeMm2: 10,
            totalMeters: 12.4,
            wireCount: 3,
          },
          {
            polarity: 'dc_neg',
            polarityLabel: 'Negativo (-)',
            color: '#1e293b',
            gaugeMm2: 10,
            totalMeters: 12.4,
            wireCount: 3,
          },
        ],
        totalCableMeters: 24.8,
        connectors: [
          {
            key: 'ring_10',
            connectorType: 'ring_terminal',
            label: 'Terminal Olhal',
            shortLabel: 'Olhal',
            gaugeMm2: 10,
            qty: 6,
          },
        ],
        totalConnectors: 6,
        fuses: [{ amps: 30, colorName: 'Verde', hex: '#22c55e', qty: 2 }],
        totalFuses: 2,
        switchesAndBreakers: [],
        totalSwitchesAndBreakers: 0,
        equipment: [
          { key: 'fuse_box', label: 'Caixa de Fusíveis 12 Vias', icon: '🧰', detail: '12 vias', qty: 1 },
          { key: 'sys_battery_560', label: 'Bateria Kingbo 560Ah', icon: '🔋', detail: '560Ah', qty: 1 },
          { key: 'sys_alternator_1', label: 'Alternador + Bateria Cofre', icon: '🚐', detail: '12V', qty: 1 },
        ],
        overloadedEdgesCount: 0,
      },
      hydraulicBom: {
        pipes: [
          {
            fluidType: 'cold',
            fluidLabel: 'Água Fria',
            color: '#3b82f6',
            material: 'pu_hose',
            materialLabel: 'Mangueira PU',
            diameterMm: 12,
            diameterLabel: '12mm',
            totalMeters: 6.2,
            segmentCount: 3,
          },
        ],
        totalPipeMeters: 6.2,
        estimatedPushConnectors: 6,
        components: [
          { key: 'check_valve', label: 'Válvula de Retenção', icon: '🔁', detail: 'Ø12mm', qty: 2 },
          { key: 'water_jug_10l', label: 'Garrafão de Água 10L', icon: '🧴', detail: '10 L', qty: 1 },
        ],
        overloadedPipesCount: 0,
      },
      woodGroups: [
        {
          key: 'Compensado Naval__15',
          woodMaterial: 'Compensado Naval',
          thicknessMm: 15,
          totalPieces: 12,
          totalAreaM2: 4.2,
          estimatedSheets: 2,
          pieces: [],
        },
        {
          key: 'Compensado Naval__6',
          woodMaterial: 'Compensado Naval',
          thicknessMm: 6,
          totalPieces: 4,
          totalAreaM2: 1.5,
          estimatedSheets: 1,
          pieces: [],
        },
      ],
      barProfiles: [
        {
          profileSpec: 'Metalon Alumínio 40×40×2.0mm',
          pieces: 10,
          totalMeters: 11.4,
          bars6m: 2,
          bars3m: 4,
        },
      ],
      activePanelPresetName: 'Placa Solar 160w Monocristalino Nacional Inmetro Inohouse',
      pvcTankPlan: {
        enabled: true,
        diameterMm: 200,
        radiusMm: 100,
        pipePlacement: 'inside',
        connectionPosition: 'front',
        inletLocation: 'transverse',
        connectionSide: 'center',
        totalLinearMeters: 4.8,
        cutItems: [],
        fittings: [
          {
            key: 'fit_elbow_90',
            label: 'Joelhos (Curvas) 90° PVC c/ Bolsa para Junta Elástica',
            spec: '90° Junta Elástica Ø200 mm',
            qty: 2,
            unit: 'un',
            group: 'Joelhos',
          },
          {
            key: 'fit_cap',
            label: 'CAPs (Tampões) de Vedação PVC c/ Junta Elástica',
            spec: 'CAP Ø200 mm',
            qty: 3,
            unit: 'un',
            group: 'CAPs',
          },
        ],
        plan6m: [
          {
            barIndex: 1,
            barLengthMm: 6000,
            usedMm: 4800,
            wasteMm: 1200,
            kerfMm: 10,
            efficiencyPct: 80,
            segments: [],
          },
        ],
        plan3m: [],
        recommendedBarOption: '6m',
      } as any,
    });

    const vehicle = items.find((i) => i.sourceId === 'project_vehicle');
    expect(vehicle?.category).toBe('veiculo');
    expect(vehicle?.unitPrice).toBe(58000);
    expect(vehicle?.purchased).toBe(true);
    expect(vehicle?.name).toBe('Doblò Adventure 2016');

    const battery = items.find((i) => i.sourceId === 'weight_battery_1');
    expect(battery?.category).toBe('eletrica');
    expect(battery?.weightKg).toBe(57);

    const water = items.find((i) => i.sourceId === 'weight_water_tank_1');
    expect(water?.category).toBe('hidraulica');

    const stove = items.find((i) => i.sourceId === 'weight_stove_1');
    expect(stove?.category).toBe('cozinha');

    const fan = items.find((i) => i.sourceId === 'appliance_app_1');
    expect(fan?.category).toBe('eletrodomestico');
    expect(fan?.quantity).toBe(2);

    const sockets = syncProjectItemsToPurchases({
      savedState: { items: [], hiddenSourceIds: [], updatedAt: '' },
      currentProject: null,
      appliances: [{ id: 'app_tomadas', name: 'Tomadas 12V', watts: 60, hoursPerDay: 2, qty: 5 }],
      weightItems: [],
    });
    const socketsItem = sockets.find((i) => i.sourceId === 'appliance_app_tomadas');
    expect(socketsItem?.category).toBe('eletrica');
    expect(socketsItem?.quantity).toBe(5);

    const acItems = items.filter((i) => i.name.toLowerCase().includes('ar condicionado'));
    expect(acItems).toHaveLength(1);
    expect(acItems[0].sourceId).toBe('weight_ac_unit');
    expect(acItems[0].weightKg).toBe(23);
    expect(acItems[0].category).toBe('eletrodomestico');

    const posWire = items.find((i) => i.sourceId === 'elec_cable_dc_pos_10');
    const negWire = items.find((i) => i.sourceId === 'elec_cable_dc_neg_10');
    expect(posWire?.name).toBe('Cabo 10mm² (Positivo (+))');
    expect(posWire?.quantity).toBe(12.4);
    expect(posWire?.unit).toBe('m');
    expect(posWire?.category).toBe('eletrica');
    expect(negWire?.name).toBe('Cabo 10mm² (Negativo (-))');
    expect(negWire?.quantity).toBe(12.4);
    expect(negWire?.unit).toBe('m');

    const fuse = items.find((i) => i.sourceId === 'elec_fuse_30');
    expect(fuse?.quantity).toBe(2);
    expect(fuse?.category).toBe('eletrica');

    const fuseBox = items.find((i) => i.sourceId === 'elec_eq_fuse_box');
    expect(fuseBox?.category).toBe('eletrica');

    const batteryItems = items.filter((i) => i.name.toLowerCase().includes('bateria'));
    expect(batteryItems).toHaveLength(1);
    const fridgeItems = items.filter(
      (i) => i.name.toLowerCase().includes('geladeira') && i.sourceId !== 'weight_chest_item_m1_c1'
    );
    expect(fridgeItems).toHaveLength(1);
    expect(fridgeItems[0].category).toBe('eletrodomestico');
    const jugItems = items.filter((i) => i.name.toLowerCase().includes('garrafão'));
    expect(jugItems).toHaveLength(1);
    expect(items.find((i) => i.sourceId === 'elec_eq_sys_alternator_1')).toBeUndefined();

    const pipe = items.find((i) => i.sourceId === 'hyd_pipe_cold_pu_hose_12');
    expect(pipe?.quantity).toBe(6.2);
    expect(pipe?.unit).toBe('m');
    expect(pipe?.category).toBe('hidraulica');

    const hydValve = items.find((i) => i.sourceId === 'hyd_comp_check_valve');
    expect(hydValve?.quantity).toBe(2);
    expect(hydValve?.category).toBe('hidraulica');

    expect(items.find((i) => i.sourceId === 'weight_box_m1')).toBeUndefined();
    const wood15 = items.find((i) => i.sourceId === 'wood_sheet_Compensado Naval__15');
    const wood6 = items.find((i) => i.sourceId === 'wood_sheet_Compensado Naval__6');
    expect(wood15?.name).toBe('Chapa Compensado Naval 15mm');
    expect(wood15?.quantity).toBe(2);
    expect(wood15?.category).toBe('marcenaria');
    expect(wood6?.name).toBe('Chapa Compensado Naval 6mm');
    expect(wood6?.quantity).toBe(1);

    expect(items.find((i) => i.sourceId === 'weight_rack_base_frame')).toBeUndefined();
    const bar40 = items.find((i) => i.sourceId === 'metal_bar_Metalon Alumínio 40×40×2.0mm');
    expect(bar40?.name).toBe('Barra 6m — Metalon Alumínio 40×40×2.0mm');
    expect(bar40?.quantity).toBe(2);
    expect(bar40?.category).toBe('estrutura_rack');

    expect(items.find((i) => i.sourceId === 'weight_ac_metalon_frame')?.category).toBe('estrutura_ac');

    expect(items.find((i) => i.sourceId === 'weight_rack_hardware')).toBeUndefined();
    expect(items.find((i) => i.sourceId === 'rack_hw_u_clamps')?.quantity).toBe(4);
    expect(items.find((i) => i.sourceId === 'rack_hw_cork')?.weightKg).toBe(0.4);
    expect(items.find((i) => i.sourceId === 'rack_hw_hinges')?.quantity).toBe(2);
    expect(items.find((i) => i.sourceId === 'rack_hw_gas_struts')?.quantity).toBe(2);

    expect(items.find((i) => i.sourceId === 'weight_water_tank_tubes')).toBeUndefined();
    const pvcPipe = items.find((i) => i.sourceId === 'pvc_tank_pipe_200');
    expect(pvcPipe?.quantity).toBe(4.8);
    expect(pvcPipe?.unit).toBe('m');
    expect(items.find((i) => i.sourceId === 'pvc_tank_fit_fit_elbow_90')?.quantity).toBe(2);
    expect(items.find((i) => i.sourceId === 'pvc_tank_fit_fit_cap')?.quantity).toBe(3);

    expect(items.find((i) => i.sourceId === 'weight_electrical_cables_busbars')).toBeUndefined();
    expect(items.find((i) => i.sourceId === 'elec_copper_cables_35mm')?.category).toBe('eletrica');
    expect(items.find((i) => i.sourceId === 'elec_busbars')).toBeUndefined();
    expect(items.find((i) => i.sourceId === 'elec_mega_midi_holders')?.category).toBe('eletrica');

    const solarItem = items.find((i) => i.sourceId === 'weight_solar_panels');
    expect(solarItem?.name).toBe('Placa Solar 160w Monocristalino Nacional Inmetro Inohouse');
    expect(solarItem?.category).toBe('eletrica');
    expect(solarItem?.quantity).toBe(4);

    expect(items.find((i) => i.sourceId === 'weight_occupant_1')).toBeUndefined();
    expect(items.find((i) => i.sourceId === 'weight_water_liquid')).toBeUndefined();
    expect(items.find((i) => i.sourceId === 'weight_underbody_water_liquid')).toBeUndefined();
    expect(items.find((i) => i.sourceId === 'weight_chest_item_m1_c1')?.category).toBe('diversos');
  });

  it('preserves user price/purchased edits and respects hiddenSourceIds', () => {
    const items = syncProjectItemsToPurchases({
      savedState: {
        items: [
          {
            id: 'pur_weight_battery_1',
            sourceId: 'weight_battery_1',
            isAutoSynced: true,
            name: 'Bateria LiFePO4 560Ah',
            category: 'eletrica',
            essential: true,
            purchased: true,
            quantity: 1,
            unitPrice: 9208.01,
            notes: 'https://pt.aliexpress.com/item/123',
          },
          {
            id: 'pur_manual_1',
            isAutoSynced: false,
            name: 'Cadeira Dobrável',
            category: 'diversos',
            essential: false,
            purchased: false,
            quantity: 2,
            unitPrice: 149.99,
          },
        ],
        hiddenSourceIds: ['weight_water_tank_1', 'project_vehicle'],
        updatedAt: '',
      },
      currentProject: mockProject,
      weightItems: mockWeightItems,
      woodGroups: [
        {
          key: 'Compensado Naval__15',
          woodMaterial: 'Compensado Naval',
          thicknessMm: 15,
          totalPieces: 12,
          totalAreaM2: 4.2,
          estimatedSheets: 2,
          pieces: [],
        },
        {
          key: 'Compensado Naval__6',
          woodMaterial: 'Compensado Naval',
          thicknessMm: 6,
          totalPieces: 4,
          totalAreaM2: 1.5,
          estimatedSheets: 1,
          pieces: [],
        },
      ],
      barProfiles: [
        {
          profileSpec: 'Metalon Alumínio 40×40×2.0mm',
          pieces: 10,
          totalMeters: 11.4,
          bars6m: 2,
          bars3m: 4,
        },
      ],
      activePanelPresetName: 'Placa Solar 160w Monocristalino Nacional Inmetro Inohouse',
      pvcTankPlan: {
        enabled: true,
        diameterMm: 200,
        radiusMm: 100,
        pipePlacement: 'inside',
        connectionPosition: 'front',
        inletLocation: 'transverse',
        connectionSide: 'center',
        totalLinearMeters: 4.8,
        cutItems: [],
        fittings: [
          {
            key: 'fit_elbow_90',
            label: 'Joelhos (Curvas) 90° PVC c/ Bolsa para Junta Elástica',
            spec: '90° Junta Elástica Ø200 mm',
            qty: 2,
            unit: 'un',
            group: 'Joelhos',
          },
          {
            key: 'fit_cap',
            label: 'CAPs (Tampões) de Vedação PVC c/ Junta Elástica',
            spec: 'CAP Ø200 mm',
            qty: 3,
            unit: 'un',
            group: 'CAPs',
          },
        ],
        plan6m: [
          {
            barIndex: 1,
            barLengthMm: 6000,
            usedMm: 4800,
            wasteMm: 1200,
            kerfMm: 10,
            efficiencyPct: 80,
            segments: [],
          },
        ],
        plan3m: [],
        recommendedBarOption: '6m',
      } as any,
    });

    const vehicle = items.find((i) => i.sourceId === 'project_vehicle');
    expect(vehicle).toBeDefined();
    expect(vehicle?.unitPrice).toBe(58000);

    const battery = items.find((i) => i.sourceId === 'weight_battery_1');
    expect(battery?.purchased).toBe(true);
    expect(battery?.unitPrice).toBe(9208.01);
    expect(battery?.notes).toBe('https://pt.aliexpress.com/item/123');

    expect(items.find((i) => i.sourceId === 'weight_water_tank_1')).toBeDefined();
    expect(items.find((i) => i.id === 'pur_manual_1')?.name).toBe('Cadeira Dobrável');

    const csv = exportPurchasesToCsv(items);
    expect(csv).toContain('Cadeira Dobrável');
    expect(csv).toContain('9208,01');

    // Compra parcial: 2 de 5 marcados
    expect(
      getEffectivePurchasedQty({ quantity: 5, purchased: false, purchasedQty: 2 })
    ).toBe(2);
    expect(getEffectivePurchasedQty({ quantity: 5, purchased: true })).toBe(5);
    expect(getEffectivePurchasedQty({ quantity: 5, purchased: false })).toBe(0);
  });
});
