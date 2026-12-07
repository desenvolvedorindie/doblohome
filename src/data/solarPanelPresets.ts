import { SolarPanelPreset } from '../types';
import { dbGet, dbSet } from './db';

export const DEFAULT_SOLAR_PANEL_PRESETS: SolarPanelPreset[] = [
  {
    id: 'inohouse-100w',
    name: 'Placa Solar Flexível Inohouse 100W (JTN-100W)',
    brand: 'Inohouse',
    model: 'JTN-100W',
    powerWatts: 100,
    vmp: 15.0,
    imp: 6.67,
    voc: 18.0,
    isc: 7.32,
    maxSystemVoltage: 1500,
    efficiencyPercent: 22.3,
    cellType: 'Silício Monocristalino',
    cellCount: 32,
    cols: 4,
    rows: 8,
    material: 'ETFE',
    width: 0.590,     // 590 mm
    length: 0.875,    // 875 mm
    thickness: 0.003, // 3 mm
    weightKg: 1.8,
    connector: 'MC4 ou compatível com MC4',
    features: [
      'Potência máxima: 100W | Eficiência: 22,3%',
      'Vmp: 15V | Imp: 6,67A | Voc: 18V | Isc: 7,32A',
      'Tensão máxima do sistema: 1500VDC',
      'Tecnologia: Silício monocristalino com revestimento ETFE',
      'Dimensões: 875 × 590 × 3 mm | Vida útil estimada: +10 anos',
      'Formas de fixação: cola, amarração ou parafusos'
    ],
    description:
      'A Placa Solar Flexível Inohouse 100W é uma solução leve, fina e versátil para aplicações onde painéis rígidos tradicionais não são a melhor opção. Fabricada com células de silício monocristalino e revestimento ETFE, oferece boa eficiência, resistência e flexibilidade para instalação em superfícies curvas ou com limitação de peso. É indicada para motorhomes, trailers, embarcações, vans, telhados leves e sistemas off-grid, permitindo instalação por cola, amarração ou parafusos, conforme a aplicação. Compacta e fácil de instalar, é uma excelente opção para quem busca geração solar com baixo peso e maior liberdade de aplicação.',
    isDefault: true,
    hasAluminumFrame: false,
    frameProfileMm: 30,
    frameWidthMm: 30,
    frameColor: 'silver'
  },
  {
    id: 'inohouse-200w',
    name: 'Placa Solar Flexível Inohouse 200W Monocristalino',
    brand: 'Inohouse',
    model: 'JTN-200W',
    powerWatts: 200,
    vmp: 30.0,
    imp: 6.79,
    voc: 36.2,
    isc: 7.35,
    maxSystemVoltage: 1500,
    efficiencyPercent: 22.3,
    cellType: 'Monocristalino',
    cellCount: 27,
    cols: 3,
    rows: 9,
    material: 'ETFE',
    width: 0.880,     // 880 mm
    length: 1.145,    // 1145 mm
    thickness: 0.003, // 3 mm
    weightKg: 4.0,
    connector: 'MC4 ou compatível com MC4 (Cabo 4mm² 30cm | Caixa IP67)',
    features: [
      'Potência Nominal (P.max): 200W | Maior eficiência do mercado: 22,3%',
      'Tensão Voc: 36,2V | Vmp: 30V | Corrente Imp: 6,79A',
      'Tensão máxima do sistema: 1500VDC | Temperatura de operação: -40~+85°C',
      'Composição: ETFE (maior durabilidade) | Número de células: 27 (Monocristalino)',
      'Dimensões do módulo: 1145 × 880 mm | Peso: 4 kg',
      'Caixa de Conexão: IP67 | Cabo: 4mm² cabo 30cm | Conector: MC4'
    ],
    description:
      'Placa solar FLEXÍVEL 200W MONOCRISTALINO com maior eficiência do mercado (22,3%). Feita de ETFE, melhor material do mercado e maior durabilidade. Características mecânicas: 27 células monocristalinas, dimensões 1145 × 880 mm, peso de 4 kg, caixa de conexão IP67, cabo 4mm² de 30cm e conector MC4 ou compatível.',
    isDefault: true,
    hasAluminumFrame: false,
    frameProfileMm: 30,
    frameWidthMm: 30,
    frameColor: 'silver'
  },
  {
    id: 'ztroon-150w-ztp150mi',
    name: 'Placa Solar 150W Monocristalina ZTROON (ZTP-150MI)',
    brand: 'Ztroon',
    model: 'ZTP-150MI',
    powerWatts: 150,
    vmp: 17.40,
    imp: 8.63,
    voc: 20.40,
    isc: 9.12,
    maxSystemVoltage: 1000,
    efficiencyPercent: 20.10,
    cellType: 'Silício Monocristalino',
    cellCount: 30,
    cols: 5,
    rows: 6,
    material: 'Vidro Temperado Antirreflexo e Alumínio',
    width: 0.668,     // 668 mm
    length: 1.115,    // 1115 mm
    thickness: 0.030, // 30 mm
    weightKg: 7.3,    // 7,3 kg por painel
    connector: 'Cabos e conectores MC4 (Caixa de junção à prova d\'água)',
    features: [
      'Potência Máxima (Pmax): 150W (tolerância 0% a 5%, acima de 155Wp) | Eficiência: 20,10%',
      'Tensão Voc: 20,40V | Vmp: 17,40V | Corrente Imp: 8,63A | Isc: 9,12A',
      'Certificação INMETRO | Compatibilidade com sistemas On Grid e Off Grid',
      'Tecnologia: 30 células de Silício Monocristalino de alta performance',
      'Estrutura em alumínio resistente à corrosão, ventos fortes, chuva, granizo, poeira e maresia',
      'Vidro solar temperado com revestimento antirreflexo de alta transmitância',
      'Caixa de junção à prova d\'água com cabos e conectores MC4 inclusos',
      'Dimensões: 1115 × 668 × 30 mm | Peso ultraleve: 7,3 kg por painel | Garantia total: 15 anos'
    ],
    description:
      'O Painel Solar Fotovoltaico ZTROON ZTP-150MI de 150W reúne potência, alta eficiência (20,10%) e dimensões ideais (1115 x 668 x 30 mm com apenas 7,3 kg) que facilitam o transporte e manuseio na montagem em motorhomes, vans, campers e barcos. Equipado com 30 células de silício monocristalino, estrutura robusta de alumínio anodizado de 30mm resistente a intempéries, ventos e maresia, vidro com revestimento antirreflexo, caixa de junção à prova d\'água e certificação INMETRO.',
    isDefault: true,
    hasAluminumFrame: true,
    frameProfileMm: 30,
    frameWidthMm: 30,
    frameColor: 'silver'
  },
  {
    id: 'inohouse-160w-frame',
    name: 'Placa Solar 160w Monocristalino Nacional Inmetro Inohouse',
    brand: 'Inohouse',
    model: 'INOHOUSE-160W',
    powerWatts: 160,
    vmp: 18.0,
    imp: 8.89,
    voc: 21.06,
    isc: 9.51,
    maxSystemVoltage: 1500,
    efficiencyPercent: 19.3,
    cellType: 'Silício Monocristalino',
    cellCount: 32,
    cols: 4,
    rows: 8,
    material: 'Vidro Temperado e Alumínio',
    width: 0.760,     // 760 mm
    length: 0.990,    // 990 mm
    thickness: 0.030, // 30 mm
    weightKg: 7.5,
    hasAluminumFrame: true,
    frameProfileMm: 30,
    frameWidthMm: 30,
    frameColor: 'silver',
    connector: 'MC4 ou compatível MC4 (Cabo 4mm² 85cm | Caixa IP67)',
    features: [
      'Potência Máxima (Pmax): 160W | Eficiência do módulo: 19,3%',
      'Tensão Voc: 21,06V | Vmp: 18,0V | Corrente Imp: 8,89A | Isc: 9,51A',
      'Certificação INMETRO | Tensão máxima do sistema: 1500VDC',
      'Estrutura reforçada em liga de alumínio anodizado 30mm',
      'Vidro frontal temperado de 3,2 mm de alta resistência',
      'Caixa de junção IP67 com 3 diodos de bypass e cabo 4mm² de 85cm',
      'Dimensões: 990 × 760 × 30 mm | Peso: 7,5 kg | Geração até 24 kWh/mês'
    ],
    description:
      'Painel Solar Monocristalino 160W INOHOUSE de alta eficiência com certificação INMETRO. Compacto, robusto e de alta performance, ideal para motorhomes, campers, embarcações e sistemas off-grid. Fabricado com células monocristalinas de alta eficiência (19,3%), estrutura reforçada em alumínio anodizado de 30mm e vidro temperado de alta resistência.',
    isDefault: true
  },
  {
    id: 'solarborn-150w-slb72m9',
    name: 'Placa Painel Energia Solar Monocristalina 150W PERC C/ Inmetro (SolarBorn SLB72M9-150)',
    brand: 'SolarBorn',
    model: 'SLB72M9-150',
    powerWatts: 150,
    vmp: 20.10,
    imp: 7.48,
    voc: 23.90,
    isc: 7.91,
    maxSystemVoltage: 1000,
    efficiencyPercent: 18.12,
    cellType: 'Silício Monocristalino PERC',
    cellCount: 72,
    cols: 4,
    rows: 18,
    material: 'Vidro Temperado e Alumínio',
    width: 0.770,     // 770 mm (77 cm)
    length: 1.075,    // 1075 mm (107,5 cm)
    thickness: 0.030, // 30 mm (3 cm)
    weightKg: 9.11,   // 9,11 kg
    hasAluminumFrame: true,
    frameProfileMm: 30,
    frameWidthMm: 30,
    frameColor: 'silver',
    connector: 'MC4 ou compatível MC4 (Cabo 4mm² 30cm | Caixa IP67)',
    features: [
      'Potência Máxima (Pmax): 150W (tolerância 0~+5W) | Eficiência energética: 18,12% (Classe A INMETRO)',
      'Tensão Voc: 23,90V | Vmp: 20,10V | Corrente Imp: 7,48A | Isc: 7,91A',
      'Certificação INMETRO: 008273/2021 | Tensão máxima do sistema: 1000VCD',
      'Tecnologia: 72 células (4x18) Silício Monocristalino PERC de alta eficiência',
      'Estrutura em liga de alumínio anodizado 30mm suportando até 5400Pa de carga mecânica',
      'Vidro temperado 3,2mm de aluminossilicato com revestimento antirreflexo de nitreto de silício',
      'Caixa de junção selada IP67 com diodos de alta qualidade e cabo 4mm² de 30cm com conector MC4',
      'Dimensões: 1075 × 770 × 30 mm | Peso: 9,11 kg | Geração até 18,75 kWh/mês'
    ],
    description:
      'Painel Solar Fotovoltaico 150W Monocristalino PERC SolarBorn SLB72M9-150 com registro INMETRO 008273/2021 (Classificação A). Equipado com 72 células (4x18) de alta eficiência (18,12%), gerando até 18,75 kWh/mês com garantia linear de até 25 anos. Construído com moldura perimetral em alumínio anodizado de 30mm resistente a cargas de até 5400Pa, vidro temperado de aluminossilicato antirreflexo de 3,2mm com revestimento de nitreto de silício e caixa de junção IP67. Compacto (107,5cm x 77cm) e leve (9,11kg), ideal para sistemas off-grid com baterias em motorhomes, campers e bombeamento solar.',
    isDefault: true
  },
  {
    id: 'resun-200w-rsm200m',
    name: 'Painel Placa Solar 200W 12V Monocristalino Resun Solar (RSM200M)',
    brand: 'Resun Solar',
    model: 'RSM200M',
    powerWatts: 200,
    vmp: 18.2,
    imp: 11.0,
    voc: 22.0,
    isc: 11.8,
    maxSystemVoltage: 1000,
    efficiencyPercent: 20.1,
    cellType: 'Silício Monocristalino',
    cellCount: 32,
    cols: 4,
    rows: 8,
    material: 'Vidro Temperado e Alumínio',
    width: 0.880,     // 880 mm (88 cm)
    length: 1.130,    // 1130 mm (1.13 m)
    thickness: 0.030, // 30 mm (3 cm)
    weightKg: 10.0,   // 10 kg
    hasAluminumFrame: true,
    frameProfileMm: 30,
    frameWidthMm: 30,
    frameColor: 'silver',
    connector: 'MC4 ou compatível MC4',
    features: [
      'Potência Máxima (Pmax): 200W | Eficiência energética: 20,1% (Classe A)',
      'Tensão Voc: 22,0V | Vmp: 18,2V | Corrente Imp: 11,0A | Isc: 11,8A',
      'Certificação INMETRO: 007316/2026 | Tensão máxima do sistema: 1000VDC',
      'Tecnologia: Células monocristalinas de alta pureza (32 células)',
      'Vidro frontal temperado resistente e moldura reforçada em alumínio anodizado 30mm',
      'Dimensões: 1130 × 880 × 30 mm | Peso: 10 kg',
      'Aplicação: Motorhomes, campers, embarcações e sistemas off-grid 12V'
    ],
    description:
      'O Painel Solar Resun RSM200M de 200W é indicado para geração de energia em sistemas fotovoltaicos, oferecendo eficiência (20,1%), resistência mecânica e fácil instalação. Possui células monocristalinas, moldura reforçada de alumínio anodizado de 30mm e vidro frontal temperado resistente, proporcionando proteção ideal para uso externo em motorhomes, barcos e sistemas off-grid. Certificado pelo INMETRO com registro 007316/2026.',
    isDefault: true
  },
  {
    id: 'resun-210w-rs7e210m',
    name: 'Painel Solar 210W Monocristalino Resun (RS7E210M)',
    brand: 'Resun Solar',
    model: 'RS7E210M',
    powerWatts: 210,
    vmp: 48.97,
    imp: 4.29,
    voc: 58.80,
    isc: 4.59,
    maxSystemVoltage: 1000,
    efficiencyPercent: 21.28,
    cellType: 'Silício Monocristalino Half-Cell 18BB',
    cellCount: 84,
    cols: 3,
    rows: 28,
    material: 'Vidro Temperado e Alumínio',
    width: 0.663,     // 663 mm
    length: 1.487,    // 1487 mm
    thickness: 0.030, // 30 mm
    weightKg: 10.1,   // 10,1 kg
    hasAluminumFrame: true,
    frameProfileMm: 30,
    frameWidthMm: 30,
    frameColor: 'silver',
    connector: 'MC4 ou compatível MC4 (Cabo 4mm² 1000mm | Caixa IP67/IP68)',
    features: [
      'Potência Máxima (Pmax): 210W (+5W tolerância) | Eficiência: 21,28% (STC)',
      'Alta Tensão Vmp: 48,97V | Baixa Corrente Imp: 4,29A | Voc: 58,80V | Isc: 4,59A',
      'Certificação INMETRO: 001412/2024 | Tensão máxima do sistema: 1000Vdc',
      'Tecnologia: 84 células (3×28) Half-Cell, SMBB (18 BB) e proteção Anti-PID',
      'Estrutura em liga de alumínio anodizado 30mm e vidro temperado de 3,2mm',
      'Caixa de junção selada IP67/IP68 com 3 diodos e cabo 4mm² de 1000mm com conectores MC4',
      'Dimensões: 1487 × 663 × 30 mm | Peso: 10,1 kg | Geração até 25,2 kWh/mês'
    ],
    description:
      'O Painel Solar RESUN 210W (RS7E210M) Monocristalino destaca-se por sua alta tensão de operação (Vmp de 48,97V e quase 60V Voc) e baixa corrente (4,29A), ideal para controladores MPPT, inversores carregadores (sistemas 12V, 24V ou 48V) e bombeamento solar com drivers que exigem tensão elevada com menos módulos. Equipado com tecnologias Half-Cell, SMBB (18 Busbars) e Anti-PID, alcança eficiência de até 21,28% com maior tolerância a sombreamento. Possui moldura em alumínio de 30mm, vidro temperado de 3,2mm, certificação INMETRO nº 001412/2024 e 12 anos de garantia contra defeitos de fabricação.',
    isDefault: true
  },
  {
    id: 'resun-155w-rs6e155m',
    name: 'Painel Solar 155W Monocristalino Resun (RS6E-155M)',
    brand: 'Resun Solar',
    model: 'RS6E-155M',
    powerWatts: 155,
    vmp: 18.50,
    imp: 8.38,
    voc: 22.80,
    isc: 8.95,
    maxSystemVoltage: 1000,
    efficiencyPercent: 18.05,
    cellType: 'Silício Monocristalino',
    cellCount: 36,
    cols: 4,
    rows: 9,
    material: 'Vidro Temperado e Alumínio',
    width: 0.676,     // 676 mm
    length: 1.270,    // 1270 mm
    thickness: 0.030, // 30 mm
    weightKg: 11.0,   // 11 kg
    hasAluminumFrame: true,
    frameProfileMm: 30,
    frameWidthMm: 30,
    frameColor: 'silver',
    connector: 'Par de conectores MC4 (Cabo com conectores MC4 incluso | Caixa IP67)',
    features: [
      'Potência Nominal (Pmax): 155W (tolerância positiva até +5W, até 160W) | Eficiência: 18,05%',
      'Tensão Voc: 22,80V | Vmp: 18,50V | Corrente Imp: 8,38A | Isc: 8,95A',
      'Faixa de potência mais vendida do Brasil para carregar baterias em 12V ou 24V',
      'Compatível com controladores PWM econômicos e controladores MPPT de alta eficiência',
      'Tecnologia: 36 células monocristalinas de alta durabilidade e resistência a intempéries',
      'Estrutura reforçada em liga de alumínio anodizado de 30mm e vidro temperado de 3,2mm',
      'Dimensões: 1270 × 676 × 30 mm | Peso: 11 kg | 12 anos de garantia contra defeitos',
      'Conector MC4 incluso: conexão segura com menor perda de transmissão em série ou paralelo'
    ],
    description:
      'O Painel Solar 155W Monocristalino Resun RS6E-155M com conector MC4 é ideal para upgrade ou montagem de novos sistemas fotovoltaicos off-grid. Excelente alternativa para carregar bancos de baterias conectados em 12V ou 24V, funcionando perfeitamente com controladores PWM econômicos ou MPPT de alto rendimento. Apresenta tolerância positiva de até +5W (podendo gerar até 160W) com 18,05% de eficiência. Dimensões compactas de 1270 × 676 × 30 mm em 11 kg com moldura reforçada de alumínio anodizado de 30mm e 12 anos de garantia.',
    isDefault: true
  }
];

const PRESETS_STORAGE_KEY = 'doblo_solar_panel_presets';
const ACTIVE_PRESET_KEY = 'doblo_solar_active_preset_id';
const LEGACY_DEFAULT_IDS = new Set(['flex-100w-padrao', 'resun-100w-flex', 'flex-200w-inmetro', 'resun-150w-frame']);

export function reconcilePanelPresets(savedPresets: SolarPanelPreset[] | null | undefined): SolarPanelPreset[] {
  if (!savedPresets || !Array.isArray(savedPresets) || savedPresets.length === 0) {
    return [...DEFAULT_SOLAR_PANEL_PRESETS];
  }

  const defaultMap = new Map(DEFAULT_SOLAR_PANEL_PRESETS.map(d => [d.id, d]));
  const seenIds = new Set<string>();
  const merged: SolarPanelPreset[] = [];

  // 1. Sempre inclui e atualiza todos os presets padrão oficiais canônicos
  DEFAULT_SOLAR_PANEL_PRESETS.forEach(def => {
    merged.push({ ...def });
    seenIds.add(def.id);
  });

  // 2. Preserva presets customizados criados pelo usuário (não legados e não sobrescritos por padrão)
  savedPresets.forEach(p => {
    if (!p || !p.id) return;
    if (LEGACY_DEFAULT_IDS.has(p.id)) return;
    if (defaultMap.has(p.id)) return;

    if (!seenIds.has(p.id)) {
      merged.push({ ...p, isDefault: false });
      seenIds.add(p.id);
    }
  });

  return merged;
}

export function resetPanelPresets(): SolarPanelPreset[] {
  const defaults = [...DEFAULT_SOLAR_PANEL_PRESETS];
  savePanelPresets(defaults);
  return defaults;
}

export const DEFAULT_PANEL_PRESET_ID = 'inohouse-160w-frame';

let memoryPanelPresets: SolarPanelPreset[] = [...DEFAULT_SOLAR_PANEL_PRESETS];
let memoryActivePresetId: string = DEFAULT_PANEL_PRESET_ID;

// Inicialização síncrona a partir do localStorage para evitar atraso de renderização
if (typeof window !== 'undefined' && window.localStorage) {
  try {
    const rawPresets = window.localStorage.getItem(PRESETS_STORAGE_KEY);
    if (rawPresets) {
      const data = JSON.parse(rawPresets);
      memoryPanelPresets = reconcilePanelPresets(data);
    }
    const rawActive = window.localStorage.getItem(ACTIVE_PRESET_KEY);
    if (rawActive) {
      if (rawActive === 'flex-200w-inmetro') memoryActivePresetId = 'inohouse-200w';
      else if (rawActive === 'resun-150w-frame') memoryActivePresetId = 'ztroon-150w-ztp150mi';
      else if (rawActive && LEGACY_DEFAULT_IDS.has(rawActive)) memoryActivePresetId = DEFAULT_PANEL_PRESET_ID;
      else if (rawActive) memoryActivePresetId = rawActive;
    }
  } catch {}
}

if (typeof window !== 'undefined') {
  dbGet<SolarPanelPreset[]>(PRESETS_STORAGE_KEY).then((data) => {
    if (data && Array.isArray(data) && data.length > 0) {
      memoryPanelPresets = reconcilePanelPresets(data);
      savePanelPresets(memoryPanelPresets);
    }
  }).catch(() => {});

  dbGet<string>(ACTIVE_PRESET_KEY).then((id) => {
    if (id === 'flex-200w-inmetro') memoryActivePresetId = 'inohouse-200w';
    else if (id && LEGACY_DEFAULT_IDS.has(id)) memoryActivePresetId = DEFAULT_PANEL_PRESET_ID;
    else if (id) memoryActivePresetId = id;
  }).catch(() => {});
}

/**
 * Carrega a lista de presets salvos no banco de dados
 */
export function loadPanelPresets(): SolarPanelPreset[] {
  return reconcilePanelPresets(memoryPanelPresets);
}

/**
 * Salva a lista de presets no banco de dados (IndexedDB)
 */
export function savePanelPresets(presets: SolarPanelPreset[]): void {
  const reconciled = reconcilePanelPresets(presets);
  memoryPanelPresets = reconciled;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(reconciled));
    }
  } catch {}
  dbSet(PRESETS_STORAGE_KEY, reconciled).catch(() => {});
}

/**
 * Carrega o ID do preset ativo salvo
 */
export function loadActivePresetId(): string {
  return memoryActivePresetId;
}

/**
 * Salva o ID do preset ativo no banco de dados (IndexedDB)
 */
export function saveActivePresetId(id: string): void {
  memoryActivePresetId = id;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ACTIVE_PRESET_KEY, id);
    }
  } catch {}
  dbSet(ACTIVE_PRESET_KEY, id).catch(() => {});
}

