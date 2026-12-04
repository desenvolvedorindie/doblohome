export type AirConditionerMountSide = 'rear_right_door';
export type AirConditionerProfileSizeMm = 10 | 20;

export interface AirConditionerConfig {
  enabled: boolean;
  brand: string;
  model: string;
  btu: number;
  voltage: number;              // 12V DC (sistema nominal 12.8V LiFePO4)
  powerWatts: number;           // Consumo elétrico nominal: 800W
  coolingPowerMinW: number;     // Capacidade frigorífica mín: 2000W
  coolingPowerMaxW: number;     // Capacidade frigorífica máx: 3000W
  currentMinA: number;          // Corrente nominal mín: 60A
  currentMaxA: number;          // Corrente nominal máx: 80A
  wireGaugeMm2: number;         // Fio cobre puro: 12 mm²
  refrigerant: string;          // 500-550 g R134a (não incluído)
  hasLowVoltageProtection: boolean;
  hasRemoteControl: boolean;
  dailyHours: number;           // Horas médias de uso diário (para cálculo de autonomia)
  // Unidade Externa (Condensadora) — mm (600 A × 490 L × 210 P)
  externalWidthMm: number;
  externalHeightMm: number;
  externalDepthMm: number;
  // Unidade Interna (Evaporadora) — mm (495 L × 355 A × 165 P)
  internalWidthMm: number;
  internalHeightMm: number;
  internalDepthMm: number;
  // Pesos estimados (kg)
  externalWeightKg: number;
  internalWeightKg: number;
  // Montagem na porta direita traseira da Fiat Doblò
  mountSide: AirConditionerMountSide;
  offsetXMm: number;            // Ajuste fino lateral (mm)
  offsetYMm: number;            // Ajuste fino vertical (mm)
  doorOpenAngleDeg: number;     // Abertura da porta direita traseira (0° fechada até 90° de lado)
  // Caixa estrutural em metalon (10×10mm ou 20×20mm) entre a porta/ACM e a condensadora (com profundidade para fios e mangueiras)
  frameProfileSizeMm?: AirConditionerProfileSizeMm; // Bitola quadrada do metalon de alumínio: 10 (10×10mm) ou 20 (20×20mm)
  frameBoxDepthMm?: number;     // Profundidade da caixa em metalon (padrão: 80mm, faixa 40–150mm)
  frameBoxSidePanels?: boolean; // Se true, fecha as 4 laterais da caixa de fios com tiras de ACM 6mm
  // Porta esquerda traseira (folha maior 60%) + Estepe externo estilo Doblò Adventure
  leftDoorEnabled?: boolean;
  leftDoorOpenAngleDeg?: number; // Abertura da porta esquerda traseira (0° fechada até 90° de lado)
  spareTireEnabled?: boolean;
  spareTireHasCover?: boolean;   // Capa protetora de estepe (estilo Adventure) vs pneu/roda exposta
  spareTireWeightKg?: number;    // Peso estimado pneu + roda + suporte (18.5 kg)
  isRunning: boolean;           // Estado visual (ventoinha girando + display LED + fluxo de ar)
  targetTempC: number;          // Temperatura exibida no painel LED (ex: 18°C)
}

export const DEFAULT_AIR_CONDITIONER_CONFIG: AirConditionerConfig = {
  enabled: true,
  brand: 'Aspligo',
  model: 'Split 12V 12000 BTU Estacionamento CC',
  btu: 12000,
  voltage: 12.8,
  powerWatts: 800,
  coolingPowerMinW: 2000,
  coolingPowerMaxW: 3000,
  currentMinA: 60,
  currentMaxA: 80,
  wireGaugeMm2: 12,
  refrigerant: 'R134a (500-550g)',
  hasLowVoltageProtection: true,
  hasRemoteControl: true,
  dailyHours: 4.0,
  externalWidthMm: 490,
  externalHeightMm: 600,
  externalDepthMm: 210,
  internalWidthMm: 495,
  internalHeightMm: 355,
  internalDepthMm: 165,
  externalWeightKg: 16.5,
  internalWeightKg: 6.5,
  mountSide: 'rear_right_door',
  offsetXMm: 0,
  offsetYMm: 0,
  doorOpenAngleDeg: 0,
  frameProfileSizeMm: 10,
  frameBoxDepthMm: 80,
  frameBoxSidePanels: false,
  leftDoorEnabled: true,
  leftDoorOpenAngleDeg: 0,
  spareTireEnabled: true,
  spareTireHasCover: false,
  spareTireWeightKg: 18.5,
  isRunning: true,
  targetTempC: 18
};

export const AC_LOAD_APPLIANCE_ID = 'app_ac_12v_12000btu';
