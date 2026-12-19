import {
  ElectricalCatalogTemplate,
  ElectricalPort,
  ElectricalPortPolarity
} from './coreTypes';
import {
  buildBreakerPorts,
  buildBusbarPorts,
  buildFuseBoxPorts
} from './portBuilders';

export function buildMc4SplitterPorts(
  ways: number = 4,
  polarity: ElectricalPortPolarity = 'pos'
): ElectricalPort[] {
  const ports: ElectricalPort[] = [];
  for (let i = 1; i <= ways; i++) {
    ports.push({
      id: `in_${i}`,
      label: `Entrada ${i}`,
      polarity,
      side: 'bottom',
      direction: 'in',
      connectorType: 'mc4',
      maxAmps: 15,
      wayIndex: i
    });
  }
  ports.push({
    id: 'out_main',
    label: 'Saída MC4',
    polarity,
    side: 'top',
    direction: 'out',
    connectorType: 'mc4',
    maxAmps: ways >= 8 ? 60 : 35
  });
  return ports;
}

export const INFRASTRUCTURE_CATALOG: ElectricalCatalogTemplate[] = [
  {
    catalogId: 'breaker_box_dc',
    label: 'Caixa de Disjuntor DC',
    subtitle: 'Proteção Unipolar / Bipolar DC',
    category: 'distribution_protection',
    kind: 'breaker',
    icon: '🛡️',
    voltage: 12.8,
    watts: 0,
    amps: 0,
    breakerAmps: undefined,
    breakerPoles: 2,
    isManualBreaker: false,
    ports: buildBreakerPorts(undefined, 2, false)
  },
  {
    catalogId: 'breaker_ac',
    label: 'Caixa de Disjuntor AC',
    subtitle: 'Proteção Rede 110V/220V DIN',
    category: 'distribution_protection',
    kind: 'breaker',
    icon: '⚡',
    voltage: 220,
    watts: 0,
    amps: 0,
    breakerAmps: undefined,
    breakerPoles: 2,
    isManualBreaker: false,
    ports: buildBreakerPorts(undefined, 2, true)
  },
  {
    catalogId: 'fuse_box_12',
    label: 'Caixa de Fusíveis 12 Vias',
    subtitle: 'Modelo 12WAY (84×163mm) · Barra Negativa + 100A',
    category: 'distribution_protection',
    kind: 'fuse_box',
    icon: '🧰',
    voltage: 12.8,
    watts: 0,
    amps: 0,
    fuseWayCount: 12,
    fuseBoxPresetId: 'fuse_box_12way',
    ports: buildFuseBoxPorts(12)
  },
  {
    catalogId: 'fuse_box_6',
    label: 'Caixa de Fusíveis 6 Vias',
    subtitle: 'Modelo 6WAY (54×131mm) · Compacta 30A/via',
    category: 'distribution_protection',
    kind: 'fuse_box',
    icon: '📦',
    voltage: 12.8,
    watts: 0,
    amps: 0,
    fuseWayCount: 6,
    fuseBoxPresetId: 'fuse_box_6way',
    ports: buildFuseBoxPorts(6)
  },
  {
    catalogId: 'inline_fuse_dc',
    label: 'Fusível Avulso DC',
    subtitle: 'MIDI / ANL / Lâmina · Auto',
    category: 'distribution_protection',
    kind: 'inline_fuse',
    icon: '🧨',
    voltage: 12.8,
    watts: 0,
    amps: 0,
    inlineFuseType: 'midi',
    breakerAmps: undefined,
    isManualBreaker: false,
    ports: [
      { id: 'in_pos', label: '+ IN', polarity: 'pos', side: 'left', direction: 'in', maxAmps: 150 },
      { id: 'out_pos', label: '+ OUT', polarity: 'pos', side: 'right', direction: 'out', maxAmps: 150 }
    ]
  },
  {
    catalogId: 'busbar_pos',
    label: 'Barramento (+)',
    subtitle: 'Heavy Duty 6× M8 (170×32mm) · 250A',
    category: 'distribution_protection',
    kind: 'busbar',
    icon: '🟥',
    voltage: 12.8,
    watts: 0,
    amps: 0,
    busbarPolarity: 'pos',
    busbarTermCount: 8,
    busbarStudSize: 'M8',
    busbarPresetId: 'busbar_hd_6m8',
    ports: buildBusbarPorts('pos', 8)
  },
  {
    catalogId: 'busbar_neg',
    label: 'Barramento (-)',
    subtitle: 'Heavy Duty 6× M8 (170×32mm) · 250A',
    category: 'distribution_protection',
    kind: 'busbar',
    icon: '⬛',
    voltage: 12.8,
    watts: 0,
    amps: 0,
    busbarPolarity: 'neg',
    busbarTermCount: 10,
    busbarStudSize: 'M8',
    busbarPresetId: 'busbar_hd_6m8',
    ports: buildBusbarPorts('neg', 10)
  },
  {
    catalogId: 'busbar_ac',
    label: 'Barramento AC (F/N/T)',
    subtitle: 'Distribuição 110V/220V',
    category: 'distribution_protection',
    kind: 'busbar',
    icon: '🟦',
    voltage: 220,
    watts: 0,
    amps: 0,
    busbarPolarity: 'ac_phase',
    busbarTermCount: 8,
    ports: [
      { id: 'term_p1', label: 'F T1', polarity: 'ac_phase', side: 'left', direction: 'bidirectional', wayIndex: 1 },
      { id: 'term_p2', label: 'F T2', polarity: 'ac_phase', side: 'left', direction: 'bidirectional', wayIndex: 2 },
      { id: 'term_p3', label: 'F T3', polarity: 'ac_phase', side: 'left', direction: 'bidirectional', wayIndex: 3 },
      { id: 'term_n1', label: 'N T1', polarity: 'ac_neutral', side: 'left', direction: 'bidirectional', wayIndex: 4 },
      { id: 'term_n2', label: 'N T2', polarity: 'ac_neutral', side: 'left', direction: 'bidirectional', wayIndex: 5 },
      { id: 'term_n3', label: 'N T3', polarity: 'ac_neutral', side: 'left', direction: 'bidirectional', wayIndex: 6 },
      { id: 'term_g1', label: 'T T1', polarity: 'ac_ground', side: 'left', direction: 'bidirectional', wayIndex: 7 },
      { id: 'term_g2', label: 'T T2', polarity: 'ac_ground', side: 'left', direction: 'bidirectional', wayIndex: 8 }
    ]
  },
  {
    catalogId: 'inverter_2500',
    label: 'Inversor 12V ➔ 220V',
    subtitle: 'Onda Senoidal Pura 2500W',
    category: 'distribution_protection',
    kind: 'generic',
    icon: '🔌',
    voltage: 12.8,
    watts: 2500,
    amps: 195,
    isSource: true,
    ports: [
      { id: 'dc_pos', label: '+ 12V IN', polarity: 'pos', side: 'left', direction: 'in', maxAmps: 250 },
      { id: 'dc_neg', label: '- 12V IN', polarity: 'neg', side: 'left', direction: 'in', maxAmps: 250 },
      { id: 'ac_phase', label: 'Fase 220V', polarity: 'ac_phase', side: 'right', direction: 'out', maxAmps: 16 },
      { id: 'ac_neutral', label: 'Neutro 220V', polarity: 'ac_neutral', side: 'right', direction: 'out', maxAmps: 16 },
      { id: 'ac_ground', label: 'Terra (PE)', polarity: 'ac_ground', side: 'bottom', direction: 'bidirectional' }
    ]
  },
  {
    catalogId: 'transfer_switch_ac',
    label: 'Chave Comutadora AC',
    subtitle: 'Seletora Rede Externa / Inversor',
    category: 'distribution_protection',
    kind: 'transfer_switch',
    icon: '🎛️',
    voltage: 220,
    watts: 0,
    amps: 0,
    switchAmps: undefined,
    isManualSwitchAmps: false,
    ports: [
      { id: 'ext_f', label: 'Rede Ext F', polarity: 'ac_phase', side: 'left', direction: 'in' },
      { id: 'ext_n', label: 'Rede Ext N', polarity: 'ac_neutral', side: 'left', direction: 'in' },
      { id: 'inv_f', label: 'Inversor F', polarity: 'ac_phase', side: 'left', direction: 'in' },
      { id: 'inv_n', label: 'Inversor N', polarity: 'ac_neutral', side: 'left', direction: 'in' },
      { id: 'out_f', label: 'Saída Carga F', polarity: 'ac_phase', side: 'right', direction: 'out' },
      { id: 'out_n', label: 'Saída Carga N', polarity: 'ac_neutral', side: 'right', direction: 'out' }
    ]
  },
  {
    catalogId: 'dcdc_step_12_19',
    label: 'Conversor DC-DC 12V ➔ 19V',
    subtitle: 'Step-Up 30A / 540W (Notebooks/Monitor)',
    category: 'distribution_protection',
    kind: 'generic',
    icon: '🔋',
    voltage: 19,
    watts: 540,
    amps: 28.4,
    isSource: true,
    ports: [
      { id: 'in_pos', label: '+ 12V IN', polarity: 'pos', side: 'left', direction: 'in', maxAmps: 45 },
      { id: 'in_neg', label: '- 12V IN', polarity: 'neg', side: 'left', direction: 'in', maxAmps: 45 },
      { id: 'out_pos_1', label: '+ 19V OUT', polarity: 'pos', side: 'right', direction: 'out', maxAmps: 30 },
      { id: 'out_neg_1', label: '- 19V OUT', polarity: 'neg', side: 'right', direction: 'out', maxAmps: 30 }
    ]
  },
  {
    catalogId: 'switch_12v',
    label: 'Interruptor / Botão 12V',
    subtitle: 'Chave Gangorra c/ LED · Auto',
    category: 'distribution_protection',
    kind: 'switch',
    icon: '🔘',
    voltage: 12.8,
    watts: 0,
    amps: 0,
    switchAmps: undefined,
    isManualSwitchAmps: false,
    ports: [
      { id: 'in_pos', label: '+ IN', polarity: 'pos', side: 'left', direction: 'in' },
      { id: 'out_pos', label: '+ OUT', polarity: 'pos', side: 'right', direction: 'out' },
      { id: 'led_neg', label: '- LED (opc)', polarity: 'neg', side: 'bottom', direction: 'in' }
    ]
  },
  {
    catalogId: 'battery_switch_dc',
    label: 'Chave Geral / Seccionadora DC',
    subtitle: 'Corte Geral Bateria / Alta Corrente',
    category: 'distribution_protection',
    kind: 'switch',
    icon: '🔑',
    voltage: 12.8,
    watts: 0,
    amps: 0,
    switchAmps: undefined,
    isManualSwitchAmps: false,
    ports: [
      { id: 'in_pos', label: '+ IN (Bateria)', polarity: 'pos', side: 'left', direction: 'in' },
      { id: 'out_pos', label: '+ OUT (Sistema)', polarity: 'pos', side: 'right', direction: 'out' }
    ]
  },
  {
    catalogId: 'mc4_splitter',
    label: 'Conector MC4 Ramo Y (4 Vias)',
    subtitle: 'Positivo / Paralelo Painéis Solares (4T)',
    category: 'distribution_protection',
    kind: 'generic',
    icon: '🔀',
    voltage: 0,
    watts: 0,
    amps: 35,
    ports: buildMc4SplitterPorts(4, 'pos')
  },
  {
    catalogId: 'mc4_splitter_8',
    label: 'Conector MC4 Ramo Y (8 Vias)',
    subtitle: 'Positivo / Paralelo 8 Painéis Solares (8T)',
    category: 'distribution_protection',
    kind: 'generic',
    icon: '🔀',
    voltage: 0,
    watts: 0,
    amps: 60,
    ports: buildMc4SplitterPorts(8, 'pos')
  },
  {
    catalogId: 'outlet_ac_ext',
    label: 'Tomada Externa',
    subtitle: 'Shore Power 2P+T 20A',
    category: 'distribution_protection',
    kind: 'generic',
    icon: '🔌',
    voltage: 220,
    watts: 2200,
    amps: 10,
    ports: [
      { id: 'ac_phase', label: 'Fase', polarity: 'ac_phase', side: 'right', direction: 'bidirectional' },
      { id: 'ac_neutral', label: 'Neutro', polarity: 'ac_neutral', side: 'right', direction: 'bidirectional' },
      { id: 'ac_ground', label: 'Terra', polarity: 'ac_ground', side: 'right', direction: 'bidirectional' }
    ]
  },
  {
    catalogId: 'outlet_12v_usb',
    label: 'Painel Tomada 12V',
    subtitle: 'Tomada Veicular 12V (Isqueiro) + Voltímetro',
    category: 'distribution_protection',
    kind: 'generic',
    icon: '🔌',
    voltage: 12.8,
    watts: 120,
    amps: 10,
    ports: [
      { id: 'in_pos', label: '+ 12V IN', polarity: 'pos', side: 'left', direction: 'in', maxAmps: 20 },
      { id: 'in_neg', label: '- 12V IN', polarity: 'neg', side: 'left', direction: 'in', maxAmps: 20 },
      { id: 'out_pos', label: '+ Saída 12V', polarity: 'pos', side: 'right', direction: 'out', maxAmps: 20 },
      { id: 'out_neg', label: '- Saída 12V', polarity: 'neg', side: 'right', direction: 'out', maxAmps: 20 }
    ]
  },
  {
    catalogId: 'outlet_usb',
    label: 'Painel Tomadas USB',
    subtitle: '2x USB QC3.0 + USB-C PD',
    category: 'distribution_protection',
    kind: 'generic',
    icon: '📲',
    voltage: 12.8,
    watts: 36,
    amps: 2.8,
    ports: [
      { id: 'in_pos', label: '+ 12V IN', polarity: 'pos', side: 'left', direction: 'in', maxAmps: 10 },
      { id: 'in_neg', label: '- 12V IN', polarity: 'neg', side: 'left', direction: 'in', maxAmps: 10 },
      { id: 'out_pos', label: '+ Saída USB', polarity: 'pos', side: 'right', direction: 'out', maxAmps: 6 },
      { id: 'out_neg', label: '- Saída USB', polarity: 'neg', side: 'right', direction: 'out', maxAmps: 6 }
    ]
  },
  {
    catalogId: 'shunt_monitor',
    label: 'Shunt Monitor de Bateria',
    subtitle: 'Medidor 300A/500A no Negativo (-)',
    category: 'distribution_protection',
    kind: 'generic',
    icon: '📊',
    voltage: 12.8,
    watts: 0,
    amps: 0,
    ports: [
      { id: 'bat_neg', label: 'B- (Bateria)', polarity: 'neg', side: 'left', direction: 'in', maxAmps: 500 },
      { id: 'load_neg', label: 'P- (Cargas)', polarity: 'neg', side: 'right', direction: 'out', maxAmps: 500 },
      { id: 'sig_pos', label: '+ Sensor V', polarity: 'signal', side: 'top', direction: 'in' }
    ]
  },
  {
    catalogId: 'connector_dc_quick',
    label: 'Conector Engate Rápido DC',
    subtitle: 'Anderson SB50 / XT60 · + e -',
    category: 'distribution_protection',
    kind: 'connector',
    icon: '🔗',
    voltage: 12.8,
    watts: 0,
    amps: 0,
    connectorType: 'anderson',
    ports: [
      { id: 'in_pos', label: '+ IN', polarity: 'pos', side: 'left', direction: 'in', connectorType: 'anderson', maxAmps: 120 },
      { id: 'in_neg', label: '- IN', polarity: 'neg', side: 'left', direction: 'in', connectorType: 'anderson', maxAmps: 120 },
      { id: 'out_pos', label: '+ OUT', polarity: 'pos', side: 'right', direction: 'out', connectorType: 'anderson', maxAmps: 120 },
      { id: 'out_neg', label: '- OUT', polarity: 'neg', side: 'right', direction: 'out', connectorType: 'anderson', maxAmps: 120 }
    ]
  },
  {
    catalogId: 'connector_wago',
    label: 'Conector de Emenda (Wago)',
    subtitle: 'Alavanca 221 · 32A',
    category: 'distribution_protection',
    kind: 'connector',
    icon: '📎',
    voltage: 12.8,
    watts: 0,
    amps: 0,
    connectorType: 'wago',
    ports: [
      { id: 'in_pos', label: '+ IN', polarity: 'pos', side: 'left', direction: 'in', connectorType: 'wago', maxAmps: 32 },
      { id: 'in_neg', label: '- IN', polarity: 'neg', side: 'left', direction: 'in', connectorType: 'wago', maxAmps: 32 },
      { id: 'out_pos', label: '+ OUT', polarity: 'pos', side: 'right', direction: 'out', connectorType: 'wago', maxAmps: 32 },
      { id: 'out_neg', label: '- OUT', polarity: 'neg', side: 'right', direction: 'out', connectorType: 'wago', maxAmps: 32 }
    ]
  },
  {
    catalogId: 'temp_sensor_b2b',
    label: 'Sensor de Temperatura (B2B)',
    subtitle: 'Sonda NTC 2 Fios (Terminais T / T)',
    category: 'distribution_protection',
    kind: 'generic',
    icon: '🌡️',
    voltage: 12.8,
    watts: 0,
    amps: 0,
    ports: [
      { id: 't_1', label: 'T (Fio 1)', polarity: 'signal', side: 'left', direction: 'out' },
      { id: 't_2', label: 'T (Fio 2)', polarity: 'signal', side: 'left', direction: 'out' }
    ]
  },
  {
    catalogId: 'relay_12v',
    label: 'Relé Auxiliar 12V (TR)',
    subtitle: 'Acionamento via Saída TR / OK do B2B',
    category: 'distribution_protection',
    kind: 'switch',
    icon: '🧲',
    voltage: 12.8,
    watts: 0,
    amps: 40,
    ports: [
      { id: 'coil_tr', label: 'TR (Bobina)', polarity: 'signal', side: 'bottom', direction: 'in' },
      { id: 'coil_gnd', label: '- GND Bobina', polarity: 'neg', side: 'bottom', direction: 'in' },
      { id: 'in_pos', label: '30 (+ Comum)', polarity: 'pos', side: 'left', direction: 'in', maxAmps: 40 },
      { id: 'out_pos', label: '87 (+ Saída)', polarity: 'pos', side: 'right', direction: 'out', maxAmps: 40 }
    ]
  },
  {
    catalogId: 'starter_battery_12v',
    label: 'Bateria 12V (Partida / Auxiliar)',
    subtitle: 'Chumbo-Ácido / AGM / LiFePO4 12V',
    category: 'distribution_protection',
    kind: 'generic',
    icon: '🔋',
    voltage: 12.8,
    watts: 768,
    amps: 60,
    isSource: true,
    ports: [
      { id: 'bat_pos', label: '+ Borne Positivo', polarity: 'pos', side: 'right', direction: 'bidirectional', connectorType: 'ring_m8', maxAmps: 150 },
      { id: 'bat_neg', label: '- Borne Negativo', polarity: 'neg', side: 'right', direction: 'bidirectional', connectorType: 'ring_m8', maxAmps: 150 }
    ]
  }
];
