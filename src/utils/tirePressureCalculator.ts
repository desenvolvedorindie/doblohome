export type TireTypeId = 'passenger' | 'xl' | 'cargo_c';

export interface TireTypeSpec {
  id: TireTypeId;
  label: string;
  spec: string;
  frontBasePsi: number;
  frontMaxPsi: number;
  rearBasePsi: number;
  rearMaxPsi: number;
  maxAxleLoadKg: number;
}

export const TIRE_TYPE_SPECS: Record<TireTypeId, TireTypeSpec> = {
  passenger: {
    id: 'passenger',
    label: 'Passeio Padrão',
    spec: '185/65 R15 · 195/65 R15 (Índice 88–91)',
    frontBasePsi: 30,
    frontMaxPsi: 36,
    rearBasePsi: 30,
    rearMaxPsi: 38,
    maxAxleLoadKg: 880,
  },
  xl: {
    id: 'xl',
    label: 'Reforçado (XL)',
    spec: '195/65 R15 95XL · 205/65 R15 99XL',
    frontBasePsi: 31,
    frontMaxPsi: 38,
    rearBasePsi: 31,
    rearMaxPsi: 42,
    maxAxleLoadKg: 1020,
  },
  cargo_c: {
    id: 'cargo_c',
    label: 'Carga / Utilitário (C)',
    spec: '175/70 R14C · 195/65 R15C (8 lonas)',
    frontBasePsi: 32,
    frontMaxPsi: 40,
    rearBasePsi: 32,
    rearMaxPsi: 46,
    maxAxleLoadKg: 1180,
  },
};

export interface TirePressureInput {
  frontAxleKg: number;
  rearAxleKg: number;
  tireType?: TireTypeId;
}

export interface AxleTirePressureResult {
  axleKg: number;
  perTireKg: number;
  recommendedPsi: number;
  recommendedBar: number;
  loadRatioPct: number;
  emptyRefKg: number;
  fullRefKg: number;
  basePsi: number;
  maxPsi: number;
  interpolationFactor: number;
}

export interface TirePressureResult {
  tireSpec: TireTypeSpec;
  front: AxleTirePressureResult;
  rear: AxleTirePressureResult;
  warning?: string;
}

function computeAxlePressure(
  axleKg: number,
  emptyKg: number,
  fullKg: number,
  minPsi: number,
  maxPsi: number,
  maxAxleLoadKg: number
): AxleTirePressureResult {
  const factor =
    axleKg <= emptyKg
      ? 0
      : Math.min(1.15, (axleKg - emptyKg) / Math.max(1, fullKg - emptyKg));
  const raw = minPsi + factor * (maxPsi - minPsi);
  const recommendedPsi = Math.max(minPsi, Math.min(maxPsi + 2, Math.round(raw)));
  return {
    axleKg,
    perTireKg: Math.round(axleKg / 2),
    recommendedPsi,
    recommendedBar: +(recommendedPsi * 0.0689476).toFixed(2),
    loadRatioPct: Math.round((axleKg / maxAxleLoadKg) * 100),
    emptyRefKg: emptyKg,
    fullRefKg: fullKg,
    basePsi: minPsi,
    maxPsi,
    interpolationFactor: +factor.toFixed(3),
  };
}

/**
 * Calcula a calibragem recomendada a frio (PSI / bar) para os pneus dianteiros e traseiros
 * da Fiat Doblò com base no peso real calculado em cada eixo.
 */
export function calculateTirePressureByWeight(input: TirePressureInput): TirePressureResult {
  const tireSpec = TIRE_TYPE_SPECS[input.tireType || 'xl'] || TIRE_TYPE_SPECS.xl;
  const frontKg = Math.max(0, Math.round(input.frontAxleKg || 0));
  const rearKg = Math.max(0, Math.round(input.rearAxleKg || 0));

  // Eixo dianteiro Doblò: ~750 kg vazio até ~960 kg carregado
  const front = computeAxlePressure(
    frontKg,
    750,
    960,
    tireSpec.frontBasePsi,
    tireSpec.frontMaxPsi,
    tireSpec.maxAxleLoadKg
  );
  // Eixo traseiro Doblò: ~500 kg vazio até ~1000 kg carregado
  const rear = computeAxlePressure(
    rearKg,
    500,
    1000,
    tireSpec.rearBasePsi,
    tireSpec.rearMaxPsi,
    tireSpec.maxAxleLoadKg
  );

  let warning: string | undefined;
  if (rearKg > tireSpec.maxAxleLoadKg) {
    warning =
      tireSpec.id === 'passenger'
        ? `Peso no eixo traseiro (${rearKg} kg) elevado para pneu Passeio comum: prefira pneu Reforçado (XL) ou Carga (C).`
        : `Peso no eixo traseiro (${rearKg} kg) acima do ideal para ${tireSpec.label} (${tireSpec.maxAxleLoadKg} kg/eixo).`;
  }

  return {
    tireSpec,
    front,
    rear,
    warning,
  };
}
