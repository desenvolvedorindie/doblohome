import { describe, it, expect } from 'vitest';
import {
  computeWoodGroupExposedPaintAreaM2,
  computeDobloExposedPaintAreaM2,
} from '../src/utils/paintAreaUtils';
import { isSolidWoodMaterial } from '../src/utils/woodUtils';
import type { WoodCutGroupInput } from '../src/components/cutting/types';

const makeGroup = (overrides: Partial<WoodCutGroupInput> = {}): WoodCutGroupInput => ({
  key: 'panel-1',
  label: 'Lateral Móvel',
  lengthMm: 1000,
  widthMm: 500,
  thicknessMm: 15,
  qty: 1,
  material: 'Compensado Naval 15mm',
  woodMaterial: 'Compensado Naval',
  ...overrides,
});

describe('isSolidWoodMaterial', () => {
  it('identifica madeiras maciças e rejeita chapas', () => {
    expect(isSolidWoodMaterial('Madeira Nobre Maciça')).toBe(true);
    expect(isSolidWoodMaterial('Barrote Teca Nobre Maciça')).toBe(true);
    expect(isSolidWoodMaterial('Compensado Naval')).toBe(false);
    expect(isSolidWoodMaterial('MDF Branco Ultra')).toBe(false);
  });
});

describe('paintAreaUtils - área exposta de pintura', () => {
  it('calcula 2 faces + 4 bordas para chapa padrão de móvel', () => {
    const area = computeWoodGroupExposedPaintAreaM2(makeGroup());
    // 2*(1.0*0.5) + 2*(1.0*0.015) + 2*(0.5*0.015) = 1.0 + 0.03 + 0.015 = 1.045
    expect(area).toBeCloseTo(1.045, 5);
  });

  it('desconta face colada para assoalho/forro/parede', () => {
    const area = computeWoodGroupExposedPaintAreaM2(
      makeGroup({ key: 'floor-1', label: 'Assoalho Contrapiso' }),
    );
    // 1*(1.0*0.5) + 2*(1.0*0.015) + 2*(0.5*0.015) = 0.5 + 0.03 + 0.015 = 0.545
    expect(area).toBeCloseTo(0.545, 5);
  });

  it('ignora espuma, tecido e estofamento', () => {
    expect(
      computeWoodGroupExposedPaintAreaM2(
        makeGroup({ material: 'Espuma D33', woodMaterial: 'Espuma D33', isUpholstery: true }),
      ),
    ).toBe(0);
    expect(
      computeWoodGroupExposedPaintAreaM2(makeGroup({ partType: 'awning_fabric' })),
    ).toBe(0);
  });

  it('agrega sheetM2 e lumberM2 no resumo do projeto', () => {
    const summary = computeDobloExposedPaintAreaM2([
      makeGroup({ qty: 2 }),
      makeGroup({
        key: 'barrote-1',
        label: 'Barrote Apoio',
        lengthMm: 1000,
        widthMm: 35,
        thicknessMm: 35,
        material: 'Madeira Nobre Maciça 35mm',
        woodMaterial: 'Madeira Nobre Maciça',
      }),
    ]);

    expect(summary.sheetM2).toBeCloseTo(2.09, 4);
    expect(summary.lumberM2).toBeGreaterThan(0);
    expect(summary.totalM2).toBeCloseTo(summary.sheetM2 + summary.lumberM2, 5);
  });
});
