import { ElectricalPortPolarity } from '../../types/electricalPlanar';

export interface WireGaugeSpec {
  mm2: number;
  maxAmps: number;
}

/** Tabela de bitolas comerciais de cabo de cobre flexível 90°C (automotivo/motorhome/solar) */
export const COPPER_WIRE_TABLE: WireGaugeSpec[] = [
  { mm2: 1.0, maxAmps: 12 },
  { mm2: 1.5, maxAmps: 16 },
  { mm2: 2.5, maxAmps: 25 },
  { mm2: 4, maxAmps: 34 },
  { mm2: 6, maxAmps: 44 },
  { mm2: 10, maxAmps: 62 },
  { mm2: 16, maxAmps: 85 },
  { mm2: 25, maxAmps: 115 },
  { mm2: 35, maxAmps: 145 },
  { mm2: 50, maxAmps: 215 },
  { mm2: 70, maxAmps: 255 },
  { mm2: 95, maxAmps: 310 }
];

export const STANDARD_PROTECTION_RATINGS = [
  5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 70, 80, 100, 125, 150, 200, 250, 300
];

/** Amperagens comerciais de interruptores / chaves gangorra / chaves DC (A) */
export const STANDARD_DC_SWITCH_RATINGS = [
  5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100, 125, 150, 200, 250, 300
];

/** Amperagens comerciais de chaves gerais / seccionadoras de bateria DC (A) */
export const STANDARD_BATTERY_SWITCH_RATINGS = [
  50, 100, 150, 200, 250, 300
];

/** Amperagens comerciais de chaves comutadoras / seletoras AC (IEC/DIN) */
export const STANDARD_TRANSFER_SWITCH_RATINGS = [
  16, 20, 25, 32, 40, 63, 80, 100, 125
];

/** Amperagens comerciais de disjuntores DIN AC (A) */
export const STANDARD_AC_BREAKER_RATINGS = [
  6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125
];

/** Amperagens comerciais de disjuntores DIN DC (6A a 150A) */
export const STANDARD_DC_BREAKER_RATINGS = [
  6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 150
];

const COPPER_RESISTIVITY = 0.0172; // Ohm * mm² / m

export function getWireMaxAmps(gaugeMm2: number): number {
  const exact = COPPER_WIRE_TABLE.find((w) => w.mm2 === gaugeMm2);
  if (exact) return exact.maxAmps;
  const closest = COPPER_WIRE_TABLE.reduce((prev, curr) =>
    Math.abs(curr.mm2 - gaugeMm2) < Math.abs(prev.mm2 - gaugeMm2) ? curr : prev
  );
  return closest.maxAmps;
}

function pickCommercialRating(currentAmps: number, ratings: number[], safetyFactor = 1.25): number {
  if (currentAmps <= 0) return ratings[0];
  const target = currentAmps * safetyFactor;
  for (const rating of ratings) {
    if (rating >= target) return rating;
  }
  return ratings[ratings.length - 1];
}

export function suggestProtectionRating(currentAmps: number): number {
  return pickCommercialRating(currentAmps, STANDARD_PROTECTION_RATINGS, 1.25);
}

/**
 * Sugere a amperagem comercial de interruptor / chave DC com margem de segurança de 25%.
 */
export function suggestSwitchRating(
  currentAmps: number,
  isBatteryDisconnect = false
): number {
  const table = isBatteryDisconnect
    ? STANDARD_BATTERY_SWITCH_RATINGS
    : STANDARD_DC_SWITCH_RATINGS;
  return pickCommercialRating(currentAmps, table, 1.25);
}

/**
 * Sugere a amperagem comercial de chave comutadora / seletora AC (16A–125A) com folga de 25%.
 */
export function suggestTransferSwitchRating(currentAmps: number): number {
  return pickCommercialRating(currentAmps, STANDARD_TRANSFER_SWITCH_RATINGS, 1.25);
}

/**
 * Normaliza uma amperagem de disjuntor (ex.: valor manual salvo anteriormente)
 * para um valor comercial válido da tabela vigente (>= amps, ou o máximo da tabela).
 */
export function normalizeBreakerRating(amps: number, isAc: boolean): number {
  const table = isAc ? STANDARD_AC_BREAKER_RATINGS : STANDARD_DC_BREAKER_RATINGS;
  if (table.includes(amps)) return amps;
  for (const r of table) {
    if (r >= amps) return r;
  }
  return table[table.length - 1];
}

/**
 * Sugere a amperagem comercial de disjuntor (AC DIN ou DC) com folga de segurança de 25%,
 * respeitando a ampacidade máxima do cabo conectado (para que o disjuntor proteja o fio).
 */
export function suggestBreakerRating(
  currentAmps: number,
  isAc: boolean,
  maxWireAmpacity?: number
): number {
  const table = isAc ? STANDARD_AC_BREAKER_RATINGS : STANDARD_DC_BREAKER_RATINGS;
  const suggested = pickCommercialRating(currentAmps, table, 1.25);
  if (maxWireAmpacity && maxWireAmpacity > 0 && suggested > maxWireAmpacity) {
    const safeForWire = table.filter((r) => r >= currentAmps && r <= maxWireAmpacity);
    if (safeForWire.length > 0) {
      return safeForWire[safeForWire.length - 1];
    }
  }
  return suggested;
}

export interface WireCalculationInput {
  currentAmps: number;
  voltage: number;
  lengthMeters: number;
  polarity: ElectricalPortPolarity;
  manualGaugeMm2?: number;
  isManualGauge?: boolean;
  connectedMaxAmps?: number;
  connectedFuseAmps?: number;
  connectedProtectionAmps?: number;
  minGaugeMm2?: number;
  endpointLimitAmps?: number;
}

export interface WireCalculationResult {
  suggestedGaugeMm2: number;
  gaugeMm2: number;
  suggestedProtectionAmps: number;
  voltageDropVolts: number;
  voltageDropPercent: number;
  isOverloaded: boolean;
  overloadWarning?: string;
}

/**
 * Calcula a bitola ideal, queda de tensão (ida + volta) e alertas de sobrecarga.
 */
export function calculateWireSpecs(input: WireCalculationInput): WireCalculationResult {
  const amps = Math.max(0, input.currentAmps || 0);
  const voltage = Math.max(1, input.voltage || 12.8);
  const length = Math.max(0.1, input.lengthMeters || 1);

  // Sinal D+ não carrega potência relevante; sempre 1.0 mm² ou 1.5 mm²
  if (input.polarity === 'signal') {
    const gauge = input.isManualGauge && input.manualGaugeMm2 ? input.manualGaugeMm2 : 1.0;
    return {
      suggestedGaugeMm2: 1.0,
      gaugeMm2: gauge,
      suggestedProtectionAmps: 5,
      voltageDropVolts: 0,
      voltageDropPercent: 0,
      isOverloaded: false
    };
  }

  // Queda de tensão considerando circuito ida e volta (2 * L) para dimensionamento seguro
  const maxAllowedDropPct = voltage >= 100 ? 4.0 : 3.0;
  // O cabo deve suportar a corrente nominal E a corrente do dispositivo de proteção (disjuntor/fusível),
  // limitado pela capacidade máxima do borne da caixa de distribuição quando aplicável (ex: Caixa de Fusíveis 100A)
  const rawRequiredAmpacity =
    input.connectedProtectionAmps && input.connectedProtectionAmps > amps
      ? input.connectedProtectionAmps
      : amps;
  const requiredAmpacity =
    input.endpointLimitAmps && input.endpointLimitAmps > 0
      ? Math.min(rawRequiredAmpacity, input.endpointLimitAmps)
      : rawRequiredAmpacity;
  const minGaugeMm2 = input.minGaugeMm2 && input.minGaugeMm2 > 0 ? input.minGaugeMm2 : 0;

  let suggestedGaugeMm2 = COPPER_WIRE_TABLE[0].mm2;
  for (const spec of COPPER_WIRE_TABLE) {
    if (amps <= 0.01) {
      suggestedGaugeMm2 = Math.max(2.5, minGaugeMm2);
      break;
    }
    const dropVolts = (2 * COPPER_RESISTIVITY * length * amps) / spec.mm2;
    const dropPct = (dropVolts / voltage) * 100;
    if (spec.mm2 >= minGaugeMm2 && spec.maxAmps >= requiredAmpacity && dropPct <= maxAllowedDropPct) {
      suggestedGaugeMm2 = spec.mm2;
      break;
    }
    suggestedGaugeMm2 = spec.mm2;
  }

  const gaugeMm2 =
    input.isManualGauge && input.manualGaugeMm2 && input.manualGaugeMm2 > 0
      ? input.manualGaugeMm2
      : suggestedGaugeMm2;

  const voltageDropVolts = +((2 * COPPER_RESISTIVITY * length * amps) / gaugeMm2).toFixed(2);
  const voltageDropPercent = +((voltageDropVolts / voltage) * 100).toFixed(2);
  const suggestedProtectionAmps = suggestProtectionRating(amps);

  const wireMaxAmps = getWireMaxAmps(gaugeMm2);
  const effectiveAmps =
    input.endpointLimitAmps && input.endpointLimitAmps > 0
      ? Math.min(amps, input.endpointLimitAmps)
      : amps;
  const warnings: string[] = [];

  if (effectiveAmps > wireMaxAmps) {
    warnings.push(`Corrente (${effectiveAmps.toFixed(1)}A) excede limite do cabo ${gaugeMm2}mm² (${wireMaxAmps}A)`);
  }
  if (voltageDropPercent > 5.0 && amps > 0.5) {
    warnings.push(`Queda de tensão alta (${voltageDropPercent}% > 5%)`);
  }
  if (input.connectedFuseAmps !== undefined && effectiveAmps > input.connectedFuseAmps) {
    warnings.push(`Carga (${effectiveAmps.toFixed(1)}A) excede fusível de ${input.connectedFuseAmps}A`);
  }
  if (
    input.connectedProtectionAmps !== undefined &&
    input.connectedProtectionAmps > wireMaxAmps &&
    !(input.endpointLimitAmps && wireMaxAmps >= input.endpointLimitAmps)
  ) {
    warnings.push(
      `Disjuntor/fusível (${input.connectedProtectionAmps}A) excede ampacidade do cabo ${gaugeMm2}mm² (${wireMaxAmps}A)`
    );
  }
  if (minGaugeMm2 > 0 && gaugeMm2 < minGaugeMm2) {
    warnings.push(
      `Bitola (${gaugeMm2}mm²) abaixo do mínimo solar recomendado (${minGaugeMm2}mm² para MC4/UV)`
    );
  }
  if (input.connectedMaxAmps !== undefined && effectiveAmps > input.connectedMaxAmps) {
    warnings.push(`Corrente (${effectiveAmps.toFixed(1)}A) excede capacidade da porta/chave/disjuntor (${input.connectedMaxAmps}A)`);
  }

  return {
    suggestedGaugeMm2,
    gaugeMm2,
    suggestedProtectionAmps,
    voltageDropVolts,
    voltageDropPercent,
    isOverloaded: warnings.length > 0,
    overloadWarning: warnings.length > 0 ? warnings.join(' • ') : undefined
  };
}
