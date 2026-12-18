import { SinkPreset } from '../types';
import { dbGet, dbSet } from './db';

export const DEFAULT_SINK_PRESETS: SinkPreset[] = [
  {
    id: 'sink-round-300',
    name: 'Cuba Redonda Ø300 mm Inox (Padrão Campervan)',
    brand: 'Tramontina / Dometic Style',
    model: 'Redonda Ø300 Inox 304',
    shape: 'round',
    width: 300,
    length: 300,
    depth: 130,
    flangeWidthMm: 18,
    drainDiameterMm: 90,
    weightKg: 1.1,
    material: 'Aço Inox AISI 304 Escovado (Espessura 0.8 mm)',
    finish: 'inox',
    hasFaucetHole: false,
    cutoutWidthMm: 270,
    cutoutLengthMm: 270,
    features: [
      'Diâmetro externo Ø300 mm com aba de apoio de 18 mm',
      'Profundidade útil de 130 mm (capacidade ~6.5 litros)',
      'Válvula padrão 3 1/2" (Ø90 mm) com cesto coletor em inox',
      'Aço Inox AISI 304 estampado monobloco sem soldas aparentes',
      'Gabarito de corte no tampo da bancada: Ø270 mm',
      'Ideal para cozinhas compactas de campervans e motorhomes'
    ],
    description: 'Cuba redonda estampada em aço inox 304 escovado com aba perimetral de sobrepor. Desenho clássico de campervan com excelente escoamento e fácil limpeza.',
    isDefault: true
  },
  {
    id: 'sink-round-260',
    name: 'Cuba Redonda Compacta Ø260 mm Inox (Mini)',
    brand: 'Nautic / Camper Line',
    model: 'Redonda Mini Ø260 Inox',
    shape: 'round',
    width: 260,
    length: 260,
    depth: 120,
    flangeWidthMm: 15,
    drainDiameterMm: 70,
    weightKg: 0.85,
    material: 'Aço Inox AISI 304 Escovado (Espessura 0.7 mm)',
    finish: 'inox',
    hasFaucetHole: false,
    cutoutWidthMm: 235,
    cutoutLengthMm: 235,
    features: [
      'Diâmetro externo ultra compacto Ø260 mm',
      'Profundidade útil de 120 mm para bancadas estreitas',
      'Válvula compacta padrão 2" (Ø70 mm)',
      'Gabarito de corte no tampo: Ø235 mm',
      'Perfeita para vans compactas (Doblò, Kangoo, Partner e Fiorino)'
    ],
    description: 'Cuba redonda ultra compacta em inox 304 para bancadas com espaço restrito.',
    isDefault: false
  },
  {
    id: 'sink-round-360',
    name: 'Cuba Redonda Grande Ø360 mm Inox',
    brand: 'Tramontina Gourmet',
    model: 'Redonda Ø360 Inox 304',
    shape: 'round',
    width: 360,
    length: 360,
    depth: 150,
    flangeWidthMm: 20,
    drainDiameterMm: 90,
    weightKg: 1.45,
    material: 'Aço Inox AISI 304 Acetinado (Espessura 0.8 mm)',
    finish: 'inox',
    hasFaucetHole: false,
    cutoutWidthMm: 325,
    cutoutLengthMm: 325,
    features: [
      'Diâmetro externo Ø360 mm com flange robusta de 20 mm',
      'Profundidade generosa de 150 mm (capacidade ~10 litros)',
      'Válvula de escoamento 3 1/2" com cesto inox',
      'Gabarito de corte no tampo: Ø325 mm',
      'Espaço confortável para lavar panelas e pratos grandes'
    ],
    description: 'Cuba redonda ampla em inox 304 com fundo cônico para rápido escoamento.',
    isDefault: false
  },
  {
    id: 'sink-round-300-black',
    name: 'Cuba Redonda Ø300 mm Black Matte PVD',
    brand: 'Modern Camper Black Line',
    model: 'Redonda Ø300 Black Matte',
    shape: 'round',
    width: 300,
    length: 300,
    depth: 130,
    flangeWidthMm: 18,
    drainDiameterMm: 90,
    weightKg: 1.15,
    material: 'Aço Inox 304 com Revestimento Nano PVD Preto Fosco',
    finish: 'black',
    hasFaucetHole: false,
    cutoutWidthMm: 270,
    cutoutLengthMm: 270,
    features: [
      'Acabamento premium Black Matte (Preto Fosco acetinado anti-manchas)',
      'Camada PVD de alta dureza resistente a riscos e corrosão',
      'Válvula de escoamento 3 1/2" preta fosca inclusa',
      'Gabarito de corte: Ø270 mm'
    ],
    description: 'Cuba redonda moderna com acabamento nano PVD preto acetinado de alta tecnologia.',
    isDefault: false
  },
  {
    id: 'sink-rect-340x300',
    name: 'Cuba Retangular Gourmet 340 × 300 mm Inox (Padrão)',
    brand: 'Tramontina / Tecnocuba',
    model: 'Retangular Gourmet 34x30 Inox 304',
    shape: 'rectangular',
    width: 340,
    length: 300,
    depth: 140,
    flangeWidthMm: 18,
    drainDiameterMm: 90,
    cornerRadMm: 25,
    weightKg: 1.35,
    material: 'Aço Inox AISI 304 Escovado (Espessura 0.8 mm)',
    finish: 'inox',
    hasFaucetHole: false,
    cutoutWidthMm: 310,
    cutoutLengthMm: 270,
    features: [
      'Dimensões externas: 340 mm (largura) × 300 mm (comprimento)',
      'Profundidade de 140 mm com cantos arredondados R25 suaves',
      'Aba de sobrepor plana de 18 mm com chanfro anti-corte',
      'Válvula 3 1/2" com caimento em X no fundo estampado',
      'Gabarito de corte no tampo da bancada: 310 × 270 mm (R15)',
      'Excelente proporção de área útil aproveitando a profundidade da bancada'
    ],
    description: 'Cuba retangular clássica em inox 304 com cantos suaves R25 e escoamento centralizado. O formato retangular mais versátil para bancadas de campervan.',
    isDefault: false
  },
  {
    id: 'sink-rect-300x240',
    name: 'Cuba Retangular Compacta 300 × 240 mm Inox',
    brand: 'Nautic Compact',
    model: 'Retangular Slim 30x24 Inox',
    shape: 'rectangular',
    width: 300,
    length: 240,
    depth: 130,
    flangeWidthMm: 15,
    drainDiameterMm: 70,
    cornerRadMm: 20,
    weightKg: 1.05,
    material: 'Aço Inox AISI 304 Escovado (Espessura 0.8 mm)',
    finish: 'inox',
    hasFaucetHole: false,
    cutoutWidthMm: 275,
    cutoutLengthMm: 215,
    features: [
      'Dimensões externas: 300 mm × 240 mm (perfeita para bancadas rasas)',
      'Profundidade útil de 130 mm',
      'Cantos arredondados R20 e válvula compacta de 2" (Ø70 mm)',
      'Gabarito de corte: 275 × 215 mm'
    ],
    description: 'Cuba retangular estreita para gavetões corrediços e bancadas laterais compactas.',
    isDefault: false
  },
  {
    id: 'sink-rect-380x340',
    name: 'Cuba Retangular Master 380 × 340 mm Inox',
    brand: 'Tramontina Prime',
    model: 'Retangular Master 38x34 Inox 304',
    shape: 'rectangular',
    width: 380,
    length: 340,
    depth: 150,
    flangeWidthMm: 20,
    drainDiameterMm: 90,
    cornerRadMm: 25,
    weightKg: 1.6,
    material: 'Aço Inox AISI 304 Acetinado (Espessura 0.9 mm)',
    finish: 'inox',
    hasFaucetHole: false,
    cutoutWidthMm: 345,
    cutoutLengthMm: 305,
    features: [
      'Dimensões externas amplas: 380 mm × 340 mm',
      'Profundidade master de 150 mm (capacidade ~12 litros)',
      'Válvula de escoamento 3 1/2" com cesto inox e copo sifão',
      'Gabarito de corte no tampo: 345 × 305 mm'
    ],
    description: 'Cuba retangular espaçosa para bancadas principais de campervans de médio e grande porte.',
    isDefault: false
  },
  {
    id: 'sink-rect-340x300-black',
    name: 'Cuba Retangular Gourmet 340 × 300 mm Black Matte PVD',
    brand: 'Modern Camper Black Line',
    model: 'Retangular 34x30 Black Matte',
    shape: 'rectangular',
    width: 340,
    length: 300,
    depth: 140,
    flangeWidthMm: 18,
    drainDiameterMm: 90,
    cornerRadMm: 25,
    weightKg: 1.4,
    material: 'Aço Inox 304 com Nano Revestimento PVD Preto Fosco',
    finish: 'black',
    hasFaucetHole: false,
    cutoutWidthMm: 310,
    cutoutLengthMm: 270,
    features: [
      'Acabamento Black Matte PVD acetinado anti-manchas',
      'Alta resistência mecânica e proteção contra gordura',
      'Válvula e cesto 3 1/2" em acabamento preto fosco combinando',
      'Gabarito de corte: 310 × 270 mm'
    ],
    description: 'Cuba retangular de design contemporâneo em inox com acabamento PVD preto acetinado.',
    isDefault: false
  },
  {
    id: 'sink-rect-340x300-gold',
    name: 'Cuba Retangular 340 × 300 mm Gold Dourado PVD',
    brand: 'Lux Camper Gold Line',
    model: 'Retangular 34x30 Gold PVD',
    shape: 'rectangular',
    width: 340,
    length: 300,
    depth: 140,
    flangeWidthMm: 18,
    drainDiameterMm: 90,
    cornerRadMm: 25,
    weightKg: 1.4,
    material: 'Aço Inox 304 com Revestimento PVD Dourado Acetinado',
    finish: 'gold',
    hasFaucetHole: false,
    cutoutWidthMm: 310,
    cutoutLengthMm: 270,
    features: [
      'Acabamento Dourado Champanhe PVD requintado',
      'Resistente a maresia, riscos e variações de temperatura',
      'Válvula 3 1/2" dourada inclusa'
    ],
    description: 'Cuba retangular de luxo em acabamento PVD dourado para projetos campervan sofisticados.',
    isDefault: false
  },
  {
    id: 'sink-rect-tramontina-lavinia-40bl',
    name: 'Cuba de Embutir Tramontina Lavínia 40 BL 40 × 34 cm Inox',
    brand: 'Tramontina',
    model: 'Lavínia 40 BL (40x34 cm) Inox 304 Escovado',
    shape: 'rectangular',
    width: 430,
    length: 370,
    depth: 170,
    flangeWidthMm: 15,
    drainDiameterMm: 114,
    cornerRadMm: 25,
    weightKg: 1.39,
    material: 'Aço Inox AISI 304 Escovado (Espessura 0.6 mm) c/ Manta Antirruído',
    finish: 'inox',
    hasFaucetHole: false,
    cutoutWidthMm: 400,
    cutoutLengthMm: 340,
    features: [
      'Bojo interno: 400 × 340 mm (dimensões externas c/ aba: 430 × 370 mm)',
      'Profundidade generosa de 170 mm (capacidade 20,5 litros)',
      'Aço Inox AISI 304 escovado (0,6 mm) com manta adesiva antirruído',
      'Furação para válvula de 4 1/2" (Ø114 mm)',
      'Gabarito de corte no tampo: 400 × 340 mm (instalação de embutir)',
      'Peso real do fabricante: 1,39 kg'
    ],
    description: 'Cuba de embutir Tramontina Lavínia 40 BL em aço inox AISI 304 escovado (40×34 cm úteis, 17 cm de profundidade), com manta antirruído e peso leve de 1,39 kg.',
    isDefault: false
  },
  {
    id: 'sink-custom',
    name: 'Cuba Personalizada sob Medida (Custom)',
    brand: 'Configuração sob Medida',
    model: 'Custom Fabricada sob Desenho Técnico',
    shape: 'rectangular',
    width: 320,
    length: 280,
    depth: 135,
    flangeWidthMm: 18,
    drainDiameterMm: 90,
    cornerRadMm: 20,
    weightKg: 1.2,
    material: 'Aço Inox AISI 304 Escovado',
    finish: 'inox',
    hasFaucetHole: false,
    cutoutWidthMm: 290,
    cutoutLengthMm: 250,
    features: [
      'Dimensões 100% customizáveis pelo usuário (redonda ou retangular)',
      'Ajuste dinâmico de largura, comprimento e profundidade do bojo',
      'Cálculo automático do gabarito de corte do tampo'
    ],
    description: 'Cuba parametrizada pelo usuário para atender qualquer medida específica de marcenaria.',
    isDefault: false
  }
];

const SINK_PRESETS_STORAGE_KEY = 'doblo_sink_presets_v1';
const ACTIVE_SINK_PRESET_KEY = 'doblo_active_sink_preset_id_v1';

let memorySinkPresets = [...DEFAULT_SINK_PRESETS];
let memoryActivePresetId = DEFAULT_SINK_PRESETS[0].id;

function mergeWithDefaultSinkPresets(saved: SinkPreset[]): SinkPreset[] {
  const existingIds = new Set(saved.map((p) => p.id));
  const missing = DEFAULT_SINK_PRESETS.filter((p) => !existingIds.has(p.id));
  if (missing.length === 0) return saved;
  const customIdx = saved.findIndex((p) => p.id === 'sink-custom');
  if (customIdx === -1) return [...saved, ...missing];
  return [...saved.slice(0, customIdx), ...missing, ...saved.slice(customIdx)];
}

export function loadSinkPresets(): SinkPreset[] {
  try {
    const raw = localStorage.getItem(SINK_PRESETS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const merged = mergeWithDefaultSinkPresets(parsed);
        memorySinkPresets = merged;
        return merged;
      }
    }
  } catch { }

  dbGet<SinkPreset[]>(SINK_PRESETS_STORAGE_KEY).then((fromDb) => {
    if (fromDb && Array.isArray(fromDb) && fromDb.length > 0) {
      memorySinkPresets = mergeWithDefaultSinkPresets(fromDb);
    }
  }).catch(() => { });

  return memorySinkPresets;
}

export function saveSinkPresets(presets: SinkPreset[]): void {
  memorySinkPresets = presets;
  try {
    localStorage.setItem(SINK_PRESETS_STORAGE_KEY, JSON.stringify(presets));
  } catch { }
  dbSet(SINK_PRESETS_STORAGE_KEY, presets).catch(() => { });
}

export function loadActiveSinkPresetId(): string {
  try {
    const raw = localStorage.getItem(ACTIVE_SINK_PRESET_KEY);
    if (raw) {
      memoryActivePresetId = raw;
      return raw;
    }
  } catch { }

  dbGet<string>(ACTIVE_SINK_PRESET_KEY).then((fromDb) => {
    if (fromDb) memoryActivePresetId = fromDb;
  }).catch(() => { });

  return memoryActivePresetId;
}

export function saveActiveSinkPresetId(id: string): void {
  memoryActivePresetId = id;
  try {
    localStorage.setItem(ACTIVE_SINK_PRESET_KEY, id);
  } catch { }
  dbSet(ACTIVE_SINK_PRESET_KEY, id).catch(() => { });
}

export function resetSinkPresets(): SinkPreset[] {
  const defaults = [...DEFAULT_SINK_PRESETS];
  saveSinkPresets(defaults);
  saveActiveSinkPresetId(defaults[0].id);
  return defaults;
}
