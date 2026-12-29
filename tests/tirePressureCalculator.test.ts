import { describe, it, expect } from 'vitest';
import { calculateTirePressureByWeight } from '../src/utils/tirePressureCalculator';

describe('tirePressureCalculator', () => {
  it('retorna pressão base para Doblò vazia (750 kg diant / 500 kg tras)', () => {
    const res = calculateTirePressureByWeight({
      frontAxleKg: 750,
      rearAxleKg: 500,
      tireType: 'passenger',
    });
    expect(res.front.recommendedPsi).toBe(30);
    expect(res.rear.recommendedPsi).toBe(30);
    expect(res.warning).toBeUndefined();
  });

  it('aumenta calibragem proporcionalmente quando carregada e alerta pneu Passeio acima de 880 kg', () => {
    const res = calculateTirePressureByWeight({
      frontAxleKg: 920,
      rearAxleKg: 950,
      tireType: 'passenger',
    });
    expect(res.front.recommendedPsi).toBeGreaterThan(33);
    expect(res.rear.recommendedPsi).toBeGreaterThanOrEqual(37);
    expect(res.warning).toContain('Reforçado (XL)');
  });

  it('aceita carga traseira de 950 kg sem alerta em pneu XL ou Carga C', () => {
    const xl = calculateTirePressureByWeight({
      frontAxleKg: 920,
      rearAxleKg: 950,
      tireType: 'xl',
    });
    const cargo = calculateTirePressureByWeight({
      frontAxleKg: 920,
      rearAxleKg: 950,
      tireType: 'cargo_c',
    });
    expect(xl.warning).toBeUndefined();
    expect(cargo.warning).toBeUndefined();
    expect(cargo.rear.recommendedPsi).toBeGreaterThan(xl.rear.recommendedPsi);
  });
});
