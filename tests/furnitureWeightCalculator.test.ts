import { describe, it, expect } from 'vitest';
import { calculateWeightBalance } from '../src/utils/weightCalculator';
import { InternalBoxItem, InternalGridConfig } from '../src/types';

function runWeightCalc(
  internalGrid: Partial<InternalGridConfig>,
  internalBoxes: InternalBoxItem[]
) {
  return calculateWeightBalance({
    structureMaterial: 'aluminum',
    stackLevels: 2,
    panelCount: 4,
    cargoBox: { enabled: false, length: 1600, width: 1000, height: 330, hingeSide: 'driver', tiltAngle: 0, lidAngle: 0 },
    waterTank: { enabled: false } as any,
    awning: { enabled: false } as any,
    internalGrid: {
      widthMm: 1200,
      lengthMm: 1700,
      heightMm: 400,
      colsX: 3,
      rowsZ: 4,
      hasFloor: true,
      floorThicknessMm: 15,
      ...internalGrid,
    },
    internalBoxes,
  });
}

describe('Cálculo Completo de Peso da Marcenaria (Pesos & Cargas)', () => {
  it('calcula o assoalho base em compensado naval e respeita hasFloor e floorThicknessMm', () => {
    const with15 = runWeightCalc({ hasFloor: true, floorThicknessMm: 15 }, []);
    const floor15 = with15.items.find((i) => i.id === 'floor_base_plywood');
    expect(floor15).toBeDefined();
    // 1.2 * 1.7 * 0.015 * 650 = 19.89 -> 19.9 kg
    expect(floor15!.totalWeightKg).toBeCloseTo(19.9, 1);
    expect(floor15!.coords!.y).toBeLessThan(0.5);

    const with18 = runWeightCalc({ hasFloor: true, floorThicknessMm: 18 }, []);
    const floor18 = with18.items.find((i) => i.id === 'floor_base_plywood');
    expect(floor18!.totalWeightKg).toBeGreaterThan(floor15!.totalWeightKg);

    const withoutFloor = runWeightCalc({ hasFloor: false }, []);
    expect(withoutFloor.items.find((i) => i.id === 'floor_base_plywood')).toBeUndefined();
  });

  it('respeita painéis ativos, espessura por face, dimensões extras, tampo perfurado e material', () => {
    const baseChest: InternalBoxItem = {
      id: 'c1',
      name: 'Baú Base',
      type: 'chest',
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 2,
      heightMm: 400,
      material: 'plywood',
      thicknessMm: 15,
    };

    const sBase = runWeightCalc({}, [baseChest]);
    const wBase = sBase.items.find((i) => i.id === 'box_c1')!.totalWeightKg;

    // Adiciona chapa de fundo própria (bottom: true) e aumenta espessura para 18mm
    const sThicker = runWeightCalc({}, [
      { ...baseChest, thicknessMm: 18, panels: { bottom: true } },
    ]);
    const wThicker = sThicker.items.find((i) => i.id === 'box_c1')!.totalWeightKg;
    expect(wThicker).toBeGreaterThan(wBase);

    // Desliga paredes laterais -> reduz peso
    const sFewerPanels = runWeightCalc({}, [
      { ...baseChest, panels: { left: false, right: false } },
    ]);
    const wFewer = sFewerPanels.items.find((i) => i.id === 'box_c1')!.totalWeightKg;
    expect(wFewer).toBeLessThan(wBase);

    // Acréscimo fino extraWidthMm / extraLengthMm aumenta peso
    const sExpanded = runWeightCalc({}, [
      { ...baseChest, extraWidthMm: 120, extraLengthMm: 150 },
    ]);
    const wExpanded = sExpanded.items.find((i) => i.id === 'box_c1')!.totalWeightKg;
    expect(wExpanded).toBeGreaterThan(wBase);

    // Tampo perfurado reduz peso do tampo
    const sPerf = runWeightCalc({}, [{ ...baseChest, topPerforated: true }]);
    const wPerf = sPerf.items.find((i) => i.id === 'box_c1')!.totalWeightKg;
    expect(wPerf).toBeLessThan(wBase);

    // MDF Branco é mais denso que Compensado Naval, que é mais denso que Alumínio Modular
    const wMdf = runWeightCalc({}, [{ ...baseChest, material: 'white_mdf' }])
      .items.find((i) => i.id === 'box_c1')!.totalWeightKg;
    const wAlu = runWeightCalc({}, [{ ...baseChest, material: 'aluminum_box' }])
      .items.find((i) => i.id === 'box_c1')!.totalWeightKg;
    expect(wMdf).toBeGreaterThan(wBase);
    expect(wAlu).toBeLessThan(wBase);
  });

  it('calcula caixa interna de gavetão, bandeja corrediça, prateleiras de nicho e atuador linear no módulo elevatório', () => {
    const drawer: InternalBoxItem = {
      id: 'd1',
      name: 'Gavetão Cozinha',
      type: 'drawer',
      colStart: 0,
      colSpan: 1,
      rowStart: 2,
      rowSpan: 2,
      heightMm: 400,
      material: 'plywood',
    };
    const tray: InternalBoxItem = {
      ...drawer,
      id: 't1',
      name: 'Bandeja Geladeira',
      type: 'slide_tray',
    };

    const wDrawer = runWeightCalc({}, [drawer]).items.find((i) => i.id === 'box_d1')!.totalWeightKg;
    const wTray = runWeightCalc({}, [tray]).items.find((i) => i.id === 'box_t1')!.totalWeightKg;
    // Gavetão fechado alto (paredes + frente) pesa mais que bandeja rasa (abas 45mm)
    expect(wDrawer).toBeGreaterThan(wTray);

    // Nicho aberto com 2 prateleiras pesa mais que sem prateleiras
    const open0: InternalBoxItem = {
      id: 'o1',
      name: 'Nicho',
      type: 'open',
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 1,
      heightMm: 400,
      material: 'plywood',
      panels: { front: false },
      openShelves: 0,
    };
    const wOpen0 = runWeightCalc({}, [open0]).items.find((i) => i.id === 'box_o1')!.totalWeightKg;
    const wOpen2 = runWeightCalc({}, [{ ...open0, openShelves: 2 }])
      .items.find((i) => i.id === 'box_o1')!.totalWeightKg;
    expect(wOpen2).toBeGreaterThan(wOpen0);

    // Módulo elevatório vertical: atuador linear 12V pesa mais que 1x pistão a gás
    const liftGas: InternalBoxItem = {
      id: 'l1',
      name: 'Mesa Elevatória',
      type: 'vertical_lift',
      colStart: 1,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 2,
      heightMm: 400,
      material: 'plywood',
      liftActuatorType: 'gas_strut',
    };
    const wLiftGas = runWeightCalc({}, [liftGas]).items.find((i) => i.id === 'box_l1')!.totalWeightKg;
    const wLiftLin = runWeightCalc({}, [{ ...liftGas, liftActuatorType: 'linear_actuator' }])
      .items.find((i) => i.id === 'box_l1')!.totalWeightKg;
    expect(wLiftLin).toBeGreaterThan(wLiftGas);
  });

  it('calcula armário aéreo com altura elevada no CG, impactando o CG combinado', () => {
    const boxWithoutCab: InternalBoxItem = {
      id: 'b_cab',
      name: 'Módulo Lateral',
      type: 'chest',
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 3,
      heightMm: 400,
      material: 'plywood',
      upperCabinet: false,
    };

    const boxWithCab: InternalBoxItem = {
      ...boxWithoutCab,
      upperCabinet: true,
      upperCabinetAlign: 'left',
      upperCabinetDepthMm: 280,
      upperCabinetShelves: 2,
      upperCabinetClosure: 'sliding_doors',
    };

    const sNoCab = runWeightCalc({}, [boxWithoutCab]);
    const sWithCab = runWeightCalc({}, [boxWithCab]);

    const cabItem = sWithCab.items.find((i) => i.id === 'upper_cabinet_b_cab');
    expect(cabItem).toBeDefined();
    expect(cabItem!.totalWeightKg).toBeGreaterThan(5);
    expect(cabItem!.coords!.y).toBeGreaterThan(1.1);
    expect(sWithCab.furnitureTotalKg).toBeGreaterThan(sNoCab.furnitureTotalKg);
    // Armário aéreo alto eleva o CG da carga adicionada
    expect(sWithCab.cg.payloadCg.yM).toBeGreaterThan(sNoCab.cg.payloadCg.yM);
  });

  it('calcula estrado ripado, cama dobradiça, prateleira rebatível traseira e tábua de corte embutida', () => {
    const fullBox: InternalBoxItem = {
      id: 'multi_1',
      name: 'Módulo Cozinha & Cama',
      type: 'drawer',
      colStart: 2,
      colSpan: 1,
      rowStart: 1,
      rowSpan: 3,
      heightMm: 420,
      material: 'plywood',
      hasBed: true,
      bedMode: 'hinged',
      hingedBedLeafSizeMm: 450,
      rearFoldShelf: true,
      rearShelfFinish: 'teak',
      rearShelfDepthMm: 300,
      hasSink: true,
      hasCuttingBoard: true,
    };

    const summary = runWeightCalc({}, [fullBox]);

    const bedItem = summary.items.find((i) => i.id === 'bed_multi_1');
    const shelfItem = summary.items.find((i) => i.id === 'rear_shelf_multi_1');
    const boardItem = summary.items.find((i) => i.id === 'cutting_board_multi_1');

    expect(bedItem).toBeDefined();
    expect(bedItem!.totalWeightKg).toBeGreaterThan(4);

    expect(shelfItem).toBeDefined();
    expect(shelfItem!.totalWeightKg).toBeGreaterThan(1.5);

    expect(boardItem).toBeDefined();
    expect(boardItem!.totalWeightKg).toBeGreaterThan(0.5);
  });

  it('calcula forro de teto de forma paramétrica (ripado vs chapa, dimensões, espessura e feltro)', () => {
    const thinSheet = runWeightCalc(
      {
        ceiling: {
          enabled: true,
          type: 'sheet',
          sheetMaterial: 'plywood',
          thicknessMm: 6,
          widthMm: 1200,
          lengthMm: 1700,
        },
      },
      []
    );
    const thickSheet = runWeightCalc(
      {
        ceiling: {
          enabled: true,
          type: 'sheet',
          sheetMaterial: 'white_mdf',
          thicknessMm: 15,
          widthMm: 1200,
          lengthMm: 1700,
        },
      },
      []
    );
    const slattedWithFelt = runWeightCalc(
      {
        ceiling: {
          enabled: true,
          type: 'slatted',
          slattedWood: 'freijo',
          slatWidthMm: 40,
          slatGapMm: 10,
          slatThicknessMm: 12,
          acousticFeltBacking: true,
          widthMm: 1200,
          lengthMm: 1700,
        },
      },
      []
    );
    const slattedNoFelt = runWeightCalc(
      {
        ceiling: {
          enabled: true,
          type: 'slatted',
          slattedWood: 'freijo',
          slatWidthMm: 40,
          slatGapMm: 10,
          slatThicknessMm: 12,
          acousticFeltBacking: false,
          widthMm: 1200,
          lengthMm: 1700,
        },
      },
      []
    );

    const wThin = thinSheet.items.find((i) => i.id === 'ceiling_lining')!.totalWeightKg;
    const wThick = thickSheet.items.find((i) => i.id === 'ceiling_lining')!.totalWeightKg;
    const wSlattedFelt = slattedWithFelt.items.find((i) => i.id === 'ceiling_lining')!.totalWeightKg;
    const wSlattedNoFelt = slattedNoFelt.items.find((i) => i.id === 'ceiling_lining')!.totalWeightKg;

    expect(wThick).toBeGreaterThan(wThin * 2);
    expect(wSlattedFelt).toBeGreaterThan(wSlattedNoFelt);
  });

  it('omite colchão quando não há módulos e escala peso com a espessura da espuma D33', () => {
    const empty = runWeightCalc({}, []);
    expect(empty.items.find((i) => i.id === 'mattress_upholstery')).toBeUndefined();

    const bed60: InternalBoxItem = {
      id: 'bed_1',
      name: 'Cama Ripada',
      type: 'slat_bed',
      colStart: 0,
      colSpan: 1,
      rowStart: 0,
      rowSpan: 4,
      heightMm: 400,
      material: 'plywood',
      mattressThicknessMm: 60,
    };
    const w60 = runWeightCalc({}, [bed60]).items.find((i) => i.id === 'mattress_upholstery')!.totalWeightKg;
    const w120 = runWeightCalc({}, [{ ...bed60, mattressThicknessMm: 120 }])
      .items.find((i) => i.id === 'mattress_upholstery')!.totalWeightKg;

    expect(w120).toBeGreaterThan(w60);
  });
});
