export type ElectronicComponentId =
  | 'battery'
  | 'mppt'
  | 'b2b'
  | 'usina'
  | 'seaflo_pump'
  | 'inverter'
  | 'busbar_pos'
  | 'busbar_neg'
  | 'fuse_box'
  | 'breaker'
  | 'inline_fuse'
  | 'battery_switch'
  | 'shunt_monitor'
  | 'wire_exit'
  | 'fridge'
  | 'dcdc_converter'
  | 'switch_12v'
  | 'outlet_usb'
  | 'outlet_12v';

export type ElectronicMountFace = 'bottom' | 'rear_wall' | 'front_wall' | 'left_wall' | 'right_wall';

export type ElectronicGridPosition =
  | 'center'
  | 'top_left'
  | 'top_center'
  | 'top_right'
  | 'mid_left'
  | 'mid_center'
  | 'mid_right'
  | 'bottom_left'
  | 'bottom_center'
  | 'bottom_right'
  | 'front_left'
  | 'front_center'
  | 'front_right'
  | 'rear_left'
  | 'rear_center'
  | 'rear_right'
  | 'left_center'
  | 'right_center';

export interface InstalledElectronicItem {
  id: ElectronicComponentId;
  /** Identificador único para permitir múltiplos barramentos, disjuntores, fusíveis e saídas de fio no mesmo módulo */
  instanceId?: string;
  /** Rótulo customizado opcional (ex.: "Barramento + Principal", "Saída Placas Solares") */
  label?: string;
  mountFace: ElectronicMountFace;
  position: ElectronicGridPosition;
  rotationDeg?: number; // 0, 90, 180 ou 270 graus
  /** Coordenadas 2D exatas na face/parede selecionada (em mm a partir do canto superior esquerdo interno da face) */
  wallUMm?: number;
  wallVMm?: number;
  /** Lado da chapa onde o componente é parafusado ('inner' = face interna do módulo, 'outer' = face externa) */
  mountSide?: 'inner' | 'outer';
  customOffsetXmm?: number;
  customOffsetYmm?: number;
  customOffsetZmm?: number;
  presetId?: string;
  /** Quantidade de pinos/terminais para barramentos (2 a 20) */
  busbarTermCount?: number;
  /** Tamanho do parafuso/prisioneiro do barramento (M4, M5, M6, M8, M10) */
  busbarStudSize?: 'M4' | 'M5' | 'M6' | 'M8' | 'M10';
  /** Quantidade de saídas/vias para caixa de fusíveis (ex.: 6 ou 12) */
  fuseWayCount?: number;
  /** Chave de configuração de origem em 5. Elétrica (para diferenciar caixas/barramentos distintos) */
  configKey?: string;
}

export interface InstalledWireRoute {
  id: string;
  /** Chave do componente de origem (`instanceId || id`) */
  fromKey: string;
  /** Chave do componente de destino (`instanceId || id`) */
  toKey: string;
  polarity: 'pos' | 'neg' | 'signal' | 'ac';
  gaugeMm2?: number;
  label?: string;
}

export interface ElectronicComponentMeta {
  id: ElectronicComponentId;
  name: string;
  shortName: string;
  category: string;
  icon: string;
  brand: string;
  model: string;
  voltage: string;
  capacity?: string;
  power?: string;
  current?: string;
  dimensionsMm: { width: number; height: number; depth: number }; // X, Y, Z
  weightKg: number;
  allowedFaces: ElectronicMountFace[];
  mountType: 'floor_only' | 'wall_screwable';
  description: string;
  features: string[];
}

export const ELECTRONIC_COMPONENTS_CATALOG: Record<ElectronicComponentId, ElectronicComponentMeta> = {
  battery: {
    id: 'battery',
    name: 'Bateria Kingbo LiFePO4 560Ah',
    shortName: 'Bateria 560Ah',
    category: 'Armazenamento LiFePO4',
    icon: '🔋',
    brand: 'Kingbo Power',
    model: 'LiFePO4 12V 560Ah c/ Smart BMS 4.3"',
    voltage: '12.8 Vdc (Bulk 14.4V / Float 13.8V)',
    capacity: '560 Ah (7.168 Wh)',
    power: '7.168 Wh (5.734 Wh úteis @ 80% DOD)',
    current: '200A Descarga Contínua (Inversor 2500W)',
    dimensionsMm: { width: 270, height: 240, depth: 520 },
    weightKg: 46.5,
    allowedFaces: ['bottom', 'rear_wall', 'front_wall', 'left_wall', 'right_wall'],
    mountType: 'floor_only',
    description: 'Bateria prismática pesada de alta capacidade. Por segurança física e centro de gravidade, deve sempre ser instalada na base do móvel.',
    features: [
      'JK Smart BMS 200A c/ Balanceamento Ativo 2A',
      'Display Digital Touchscreen 4.3" Integrado',
      'Células Prismáticas Grau A (≥9.000 ciclos)',
      'Conexão Bluetooth em tempo real'
    ]
  },
  mppt: {
    id: 'mppt',
    name: 'Controlador Solar Kingbo MPPT 60A',
    shortName: 'MPPT 60A',
    category: 'Gerenciamento Solar',
    icon: '⚡',
    brand: 'Kingbo Power',
    model: 'MPPT 60A 230Vdc FV',
    voltage: '12V/24V Auto (Tensão FV máx: 230Vdc)',
    current: '60A de Carga Contínua',
    power: 'Até 800W em 12V / 1600W em 24V',
    dimensionsMm: { width: 202, height: 215, depth: 100 },
    weightKg: 3.2,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Controlador MPPT com dissipador de calor e aletas em alumínio fundido. Fixação por parafusos na parede do móvel para excelente ventilação ou no piso.',
    features: [
      'Rastreamento MPPT com eficiência 99.5%',
      'Display LCD com parâmetros solares em tempo real',
      'Dissipador aletado de alta performance',
      'Abas de fixação para parafusamento em compensado'
    ]
  },
  b2b: {
    id: 'b2b',
    name: 'Carregador DC-DC B2B 12V 30A',
    shortName: 'DC-DC B2B 30A',
    category: 'Carga via Alternador',
    icon: '🔄',
    brand: 'Renogy / Victron Type',
    model: 'B2B 12V-12V 30A com Bluetooth',
    voltage: '12V Entrada (Alternador Doblò) ➔ 14.4V Saída LiFePO4',
    current: '30A Corrente Contínua',
    power: '~420W Injetados com motor ligado',
    dimensionsMm: { width: 190, height: 130, depth: 58 },
    weightKg: 1.8,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Carregador inteligente que recupera a bateria LiFePO4 através do alternador do carro em viagens e deslocamentos. Parafusado nas paredes do baú.',
    features: [
      'Isolamento galvânico e proteção do alternador',
      'Sensor de ignição D+ automático',
      'LEDs e telemetria Bluetooth integrada',
      'Flanges metálicas de parafusamento'
    ]
  },
  usina: {
    id: 'usina',
    name: 'Fonte Carregadora Usina Smart Connect 120A',
    shortName: 'Usina 120A',
    category: 'Rede Elétrica Externa',
    icon: '🔌',
    brand: 'Spark Usina',
    model: 'Smart Connect 120A Bivolt',
    voltage: '110V/220V AC ➔ 12.5V-14.4V DC',
    current: '120A Ajustável',
    power: '1700W Potência em Rede Externa',
    dimensionsMm: { width: 320, height: 88, depth: 180 },
    weightKg: 2.6,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Fonte chaveada de alta potência para conexão em campings ou tomadas residenciais (Shore Power). Parafusável no compensado naval.',
    features: [
      'Microcontrolador Smart Connect ativo',
      'Ventilação forçada inteligente termo-controlada',
      'Display voltímetro e amperímetro digital integrado',
      'Abas de fixação reforçadas'
    ]
  },
  seaflo_pump: {
    id: 'seaflo_pump',
    name: 'Bomba Seaflo 3.0 GPM SFDP1-030-055-42',
    shortName: 'Bomba Seaflo 3.0 GPM',
    category: 'Hidráulica & Pressurização 12V',
    icon: '⚙️',
    brand: 'SEAFLO',
    model: 'SFDP1-030-055-42 (42-Series)',
    voltage: '12V DC',
    capacity: '11.3 L/min (3.0 GPM) · 55 PSI (3.8 Bar)',
    power: '45W nominal (90W pico)',
    current: '3.5A nominal (Máx 7.5A)',
    dimensionsMm: { width: 203, height: 111, depth: 125 },
    weightKg: 2.2,
    allowedFaces: ['bottom', 'rear_wall', 'front_wall', 'left_wall', 'right_wall'],
    mountType: 'wall_screwable',
    description: 'Bomba de pressurização de diafragma 4 câmaras auto-escorvante para motorhome, com pressostato automático 55 PSI, proteção térmica e base antivibração.',
    features: [
      'Vazão 11.3 L/min (3.0 GPM) · Pressão 55 PSI / 3.8 Bar',
      'Consumo 3.5A nominal (7.5A máx @ 12V)',
      'Conexões rosca 1/2" NPT + filtro de entrada transparente',
      'Auto-escorvante e pode operar a seco sem danos'
    ]
  },
  inverter: {
    id: 'inverter',
    name: 'Inversor Usina Connect 2000W 12V/220V',
    shortName: 'Inversor 2000W',
    category: 'Conversão DC → AC (220V)',
    icon: '⚡',
    brand: 'Spark Usina',
    model: 'Usina Connect 2000W 12V/220V Senoidal Pura',
    voltage: '10.5-16V DC ➔ 220V AC (60Hz)',
    current: '237A Máx Entrada DC · 9.1A Saída AC',
    power: '2000W Contínuos (Pico 4000W)',
    dimensionsMm: { width: 275, height: 78, depth: 320 },
    weightKg: 3.8,
    allowedFaces: ['bottom', 'rear_wall', 'front_wall', 'left_wall', 'right_wall'],
    mountType: 'wall_screwable',
    description: 'Inversor de onda senoidal pura Spark Usina Connect 2000W 12V para 220V, com eficiência de 92%, saída em borne AC + tomada 20A e dupla ventilação.',
    features: [
      'Onda Senoidal Pura 220Vca (±3%) · 60Hz',
      '2000W contínuos · Pico 4000W (1s)',
      'Cabo entrada recomendado: 70mm² · Fusível: 250A',
      'Abas metálicas laterais para fixação em compensado'
    ]
  },
  busbar_pos: {
    id: 'busbar_pos',
    name: 'Barramento Positivo (+) 250A',
    shortName: 'Barramento (+)',
    category: 'Distribuição & Barramentos',
    icon: '🟥',
    brand: 'M8 / M6 Cobre Estanhado',
    model: 'Barramento 6 Terminais + Tampa Isoladora',
    voltage: '12V / 24V / 48V DC',
    current: '250A Contínuos',
    dimensionsMm: { width: 150, height: 38, depth: 32 },
    weightKg: 0.35,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Barramento distribuidor positivo (+) em cobre estanhado com base isolante vermelha e parafusos M8/M6 para interligação na parede do módulo.',
    features: [
      'Barra condutora em cobre estanhado 250A',
      'Base isolante em nylon/policarbonato antichama',
      'Furação lateral nas abas para fixação na madeira'
    ]
  },
  busbar_neg: {
    id: 'busbar_neg',
    name: 'Barramento Negativo (-) 250A',
    shortName: 'Barramento (-)',
    category: 'Distribuição & Barramentos',
    icon: '⬛',
    brand: 'M8 / M6 Cobre Estanhado',
    model: 'Barramento 6 Terminais + Tampa Isoladora',
    voltage: '12V / 24V / 48V DC',
    current: '250A Contínuos',
    dimensionsMm: { width: 150, height: 38, depth: 32 },
    weightKg: 0.35,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Barramento distribuidor negativo (-) comum em cobre estanhado com base preta para retorno de cargas, MPPT, B2B, inversor e shunt.',
    features: [
      'Barra condutora em cobre estanhado 250A',
      'Base isolante preta com tampa protetora',
      'Furação lateral nas abas para fixação na madeira'
    ]
  },
  fuse_box: {
    id: 'fuse_box',
    name: 'Caixa de Fusíveis 12 Vias c/ LED',
    shortName: 'Caixa Fusíveis',
    category: 'Distribuição & Proteção',
    icon: '🧰',
    brand: 'Automotivo / Náutico 12V',
    model: '12 Vias Lâmina ATO/ATC + Barra Negativa',
    voltage: '12V / 24V DC',
    current: '100A Entrada · 30A por Via',
    dimensionsMm: { width: 140, height: 85, depth: 36 },
    weightKg: 0.28,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Quadro distribuidor de circuitos 12V (geladeira, bomba, tomadas, iluminação LED, Starlink) com barramento negativo integrado.',
    features: [
      '12 vias independentes com LED indicador de queima',
      'Bornes positivos e negativos integrados',
      '4 furos nos cantos para parafusamento na parede'
    ]
  },
  breaker: {
    id: 'breaker',
    name: 'Disjuntor DC Bipolar (Trilho DIN)',
    shortName: 'Disjuntor DC',
    category: 'Distribuição & Proteção',
    icon: '🛡️',
    brand: 'Suntree / Tomzn DC',
    model: 'Minidisjuntor DC 2P 6A–150A',
    voltage: '12V–500V DC',
    current: '6A a 150A',
    dimensionsMm: { width: 40, height: 82, depth: 68 },
    weightKg: 0.25,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Disjuntor bipolar DC montado em trilho DIN na parede do módulo para seccionamento seguro de placas solares, ar-condicionado ou cargas.',
    features: [
      'Proteção térmica e magnética bipolar DC',
      'Trilho DIN para fixação rápida no compensado',
      'Entrada superior e saída inferior para organização dos cabos'
    ]
  },
  inline_fuse: {
    id: 'inline_fuse',
    name: 'Porta-Fusível ANL / MIDI Parafusado',
    shortName: 'Fusível ANL/MIDI',
    category: 'Distribuição & Proteção',
    icon: '🧨',
    brand: 'Alta Corrente M8/M5',
    model: 'Porta-Fusível de Parede c/ Tampa',
    voltage: '12V / 24V DC',
    current: '30A a 500A',
    dimensionsMm: { width: 88, height: 38, depth: 34 },
    weightKg: 0.14,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Porta-fusível de alta corrente para proteção próxima ao borne da bateria, MPPT, B2B ou inversor.',
    features: [
      'Bornes em inox M8 (ANL) ou M5 (MIDI)',
      'Base isolante parafusável na parede do baú',
      'Tampa transparente de proteção contra curto'
    ]
  },
  battery_switch: {
    id: 'battery_switch',
    name: 'Chave Geral Seccionadora DC',
    shortName: 'Chave Geral',
    category: 'Distribuição & Proteção',
    icon: '🔘',
    brand: 'Náutica 300A',
    model: 'Seccionadora Rotativa ON/OFF',
    voltage: '12V–48V DC',
    current: '300A Contínuos',
    dimensionsMm: { width: 70, height: 70, depth: 74 },
    weightKg: 0.26,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Chave geral rotativa para corte completo do banco de baterias na parede do módulo.',
    features: [
      'Pinos traseiros M10 em cobre estanhado',
      '4 furos frontais para fixação na madeira',
      'Acesso rápido de emergência'
    ]
  },
  shunt_monitor: {
    id: 'shunt_monitor',
    name: 'Shunt Monitor de Bateria 500A',
    shortName: 'Shunt Monitor',
    category: 'Monitoramento',
    icon: '📊',
    brand: 'Smart Shunt / Coulômetro',
    model: 'Shunt 500A 75mV',
    voltage: '8V–80V DC',
    current: '500A Máx',
    dimensionsMm: { width: 105, height: 46, depth: 32 },
    weightKg: 0.22,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Sensor shunt instalado no cabo negativo principal entre bateria e barramento negativo para leitura de corrente e carga real.',
    features: [
      'Bloco de manganina/latão com bornes M10',
      'Base isolante parafusada na parede',
      'Terminais B- e P- claramente separados'
    ]
  },
  wire_exit: {
    id: 'wire_exit',
    name: 'Saída de Fio / Passa-Fio (Prensa-Cabo)',
    shortName: 'Saída de Fio',
    category: 'Passagem & Conduíte',
    icon: '🕳️',
    brand: 'Prensa-Cabo / Grommet EPDM',
    model: 'Passa-Muro Ø32mm para Chicote',
    voltage: 'Passagem Mecânica',
    dimensionsMm: { width: 48, height: 48, depth: 24 },
    weightKg: 0.05,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Ponto de passagem protegido (prensa-cabo / passa-fio emborrachado) na parede do módulo para saída de cabos rumo ao teto, bateria do cofre, inversor ou outros módulos.',
    features: [
      'Protege o isolamento dos cabos contra atrito no compensado',
      'Marca o ponto exato da serra-copo na parede',
      'Permite ligar os fios internos até a saída do módulo'
    ]
  },
  fridge: {
    id: 'fridge',
    name: 'Geladeira Portátil 12V (Resfri Ar 35L)',
    shortName: 'Geladeira 12V',
    category: 'Eletrodoméstico 12V',
    icon: '🧊',
    brand: 'Resfri Ar',
    model: 'Geladeira Portátil 35L 12/24V',
    voltage: '12V / 24V DC',
    current: '4.0A Nominal (5.0A Máx)',
    power: '48W ECO (60W Máx)',
    dimensionsMm: { width: 378, height: 386, depth: 652 },
    weightKg: 13.5,
    allowedFaces: ['bottom', 'rear_wall', 'front_wall', 'left_wall', 'right_wall'],
    mountType: 'floor_only',
    description: 'Geladeira portátil 12V/24V instalada na base ou gavetão do módulo, com alimentação DC conectada à caixa de fusíveis ou saída de fio.',
    features: [
      'Compressor 12V/24V com proteção de bateria integrada',
      'Baixo consumo (~48W em modo ECO)',
      'Ligação direta no barramento / caixa de fusíveis 12V'
    ]
  },
  dcdc_converter: {
    id: 'dcdc_converter',
    name: 'Conversor DC-DC (Step-Up / Step-Down)',
    shortName: 'Conversor DC-DC',
    category: 'Conversão DC-DC',
    icon: '🔁',
    brand: 'Step-Up 12V → 19V / Buck',
    model: 'Carcaça Alumínio Selada IP67',
    voltage: '12V DC ➔ 19V / 5V / 24V DC',
    current: '5A a 10A',
    dimensionsMm: { width: 74, height: 74, depth: 32 },
    weightKg: 0.25,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Conversor DC-DC aletado para alimentar notebook, monitor ou equipamentos 19V/24V direto da bateria 12V.',
    features: ['Carcaça de alumínio dissipadora', 'Abas laterais com furos de fixação']
  },
  switch_12v: {
    id: 'switch_12v',
    name: 'Interruptor 12V (Gangorra c/ LED)',
    shortName: 'Interruptor 12V',
    category: 'Comando & Tomadas',
    icon: '🎚️',
    brand: 'Náutico / Automotivo 12V',
    model: 'Chave Gangorra 20A c/ LED',
    voltage: '12V / 24V DC',
    current: '20A Máx',
    dimensionsMm: { width: 32, height: 48, depth: 30 },
    weightKg: 0.04,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Interruptor 12V de embutir com LED indicador para acionar iluminação, bomba ou cargas auxiliares.',
    features: ['Moldura preta de embutir', 'Botão basculante iluminado']
  },
  outlet_usb: {
    id: 'outlet_usb',
    name: 'Tomada / Painel USB-A + USB-C',
    shortName: 'Tomada USB',
    category: 'Comando & Tomadas',
    icon: '🔋',
    brand: 'PD 3.0 + QC 3.0',
    model: 'Painel USB Duplo c/ Voltímetro',
    voltage: '12V / 24V DC ➔ 5V–20V USB',
    dimensionsMm: { width: 45, height: 45, depth: 28 },
    weightKg: 0.05,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Tomada USB-A / USB-C de embutir na parede do móvel ou armário aéreo.',
    features: ['Portas USB-A e USB-C de carga rápida', 'Anel LED azul indicador']
  },
  outlet_12v: {
    id: 'outlet_12v',
    name: 'Tomada 12V (Acendedor / Marine)',
    shortName: 'Tomada 12V',
    category: 'Comando & Tomadas',
    icon: '🔌',
    brand: 'Automotivo / Náutico 12V',
    model: 'Soquete 12V 15A c/ Tampa',
    voltage: '12V / 24V DC',
    current: '15A Máx',
    dimensionsMm: { width: 48, height: 48, depth: 38 },
    weightKg: 0.06,
    allowedFaces: ['rear_wall', 'front_wall', 'left_wall', 'right_wall', 'bottom'],
    mountType: 'wall_screwable',
    description: 'Tomada 12V de embutir com tampa de borracha para geladeira, Starlink ou acessórios automotivos.',
    features: ['Contato interno em latão', 'Tampa protetora contra poeira']
  }
};
