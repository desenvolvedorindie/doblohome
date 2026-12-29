export type ToolCategory =
  | 'Elétricas & Solda'
  | 'Marcenaria & Gabaritos'
  | 'Elétrica & Hidráulica'
  | 'Manuais & Medição'
  | 'EPIs';

export interface ToolItem {
  id: string;
  name: string;
  category: ToolCategory;
  spec: string;
  usedIn: string;
  required: boolean;
}

export interface DobloToolsContext {
  structureMaterialLabel: string;
  isAluminum: boolean;
  internalBoxCount: number;
  awningEnabled: boolean;
  airConditionerEnabled: boolean;
  waterSystemEnabled: boolean;
  b2bEnabled: boolean;
  hasMotoTrailer: boolean;
}

export const TOOL_CATEGORIES: Array<'Todas' | ToolCategory> = [
  'Todas',
  'Elétricas & Solda',
  'Marcenaria & Gabaritos',
  'Elétrica & Hidráulica',
  'Manuais & Medição',
  'EPIs',
];

export function buildToolsCatalog(ctx: DobloToolsContext): ToolItem[] {
  const items: ToolItem[] = [
    // Elétricas & Solda
    {
      id: 'tool_angle_grinder',
      name: 'Esmerilhadeira Angular 4.1/2" (115 mm)',
      category: 'Elétricas & Solda',
      spec: 'Discos de corte fino (inox/aço) e disco flap grão 80',
      usedIn: `Corte e acabamento das barras de ${ctx.structureMaterialLabel} do rack solar${ctx.awningEnabled ? ' e braços do toldo' : ''}`,
      required: true,
    },
    ...(ctx.isAluminum
      ? [
          {
            id: 'tool_miter_alu',
            name: 'Serra Esquadria c/ Disco para Alumínio',
            category: 'Elétricas & Solda' as const,
            spec: 'Disco 80–100 dentes trapezoidais (TCG) para não-ferrosos',
            usedIn: 'Cortes precisos a 90° e 45° nos perfis de alumínio estrutural do rack e suportes',
            required: true,
          },
        ]
      : [
          {
            id: 'tool_welder',
            name: 'Máquina de Solda Inversora (MIG/MAG ou Eletrodo)',
            category: 'Elétricas & Solda' as const,
            spec: 'Eletrodo 6013 2,5 mm ou arame 0,8 mm com gás',
            usedIn: `Soldagem do chassi do rack solar, travessas, suportes de painel${ctx.hasMotoTrailer ? ' e chassi do reboque' : ''}`,
            required: true,
          },
        ]),
    {
      id: 'tool_drill_driver',
      name: 'Parafusadeira / Furadeira a Bateria (12V–20V)',
      category: 'Elétricas & Solda',
      spec: 'Mandril 10–13 mm com controle de torque e função impacto',
      usedIn: 'Fixação do contrapiso, forração, montagem dos módulos internos, corrediças e suportes',
      required: true,
    },
    {
      id: 'tool_circular_saw',
      name: 'Serra Circular Manual (c/ Trilho ou Guia)',
      category: 'Elétricas & Solda',
      spec: 'Disco 40–60 dentes para compensado naval e MDF',
      usedIn: `Corte das chapas do contrapiso${ctx.internalBoxCount > 0 ? ` e dos ${ctx.internalBoxCount} módulos internos` : ''}`,
      required: true,
    },
    {
      id: 'tool_jigsaw',
      name: 'Serra Tico-Tico (com lâmina p/ Metal e Madeira)',
      category: 'Elétricas & Solda',
      spec: 'Lâminas T118A (chapa aço) e T101B (compensado)',
      usedIn: `Recortes de caixas de roda no piso${ctx.airConditionerEnabled ? ' e abertura de teto para ar-condicionado/climatizador' : ''}`,
      required: true,
    },
    {
      id: 'tool_orbital_sander',
      name: 'Lixadeira Roto-Orbital',
      category: 'Elétricas & Solda',
      spec: 'Discos grão 120, 180 e 220',
      usedIn: 'Acabamento das chapas de compensado naval e quebra de quinas antes do verniz/seladora',
      required: true,
    },

    // Marcenaria & Gabaritos
    {
      id: 'tool_pocket_jig',
      name: 'Gabarito Pocket Hole + Ponta Longa 150 mm',
      category: 'Marcenaria & Gabaritos',
      spec: 'Broca escalonada Ø 9,5 mm com limitador + ponteira PH2/SQ2',
      usedIn: 'Uniões ocultas dos armários aéreos, baús e estrutura da cozinha interna',
      required: true,
    },
    {
      id: 'tool_hole_saw',
      name: 'Jogo de Serra-Copo Bi-Metal (Ø 20 a 65 mm)',
      category: 'Marcenaria & Gabaritos',
      spec: 'Para madeira, PVC e chapa metálica fina',
      usedIn: 'Passagem de prensa-cabos no teto, furos de spots LED 12V, dutos e ralo da pia',
      required: true,
    },
    {
      id: 'tool_step_drill',
      name: 'Broca Escalonada HSS (4–32 mm)',
      category: 'Marcenaria & Gabaritos',
      spec: 'Aço rápido revestido de titânio',
      usedIn: 'Furos precisos em metalon, caixas de passagem, tomadas 12V/USB e suportes do rack',
      required: true,
    },
    {
      id: 'tool_clamps',
      name: 'Sargentos / Grampos Rápidos (4 a 6 unidades)',
      category: 'Marcenaria & Gabaritos',
      spec: 'Abertura 300–600 mm + 2 grampos magnéticos 90° (esquadro de solda)',
      usedIn: 'Alinhamento de soldagem do rack e colagem/parafusamento dos módulos de marcenaria',
      required: true,
    },

    // Elétrica & Hidráulica
    {
      id: 'tool_multimeter',
      name: 'Multímetro Digital True RMS + Alicate Amperímetro DC',
      category: 'Elétrica & Hidráulica',
      spec: 'Medição de tensão DC/AC, continuidade e corrente DC até 200 A',
      usedIn: `Testes de MPPT, bateria, ${ctx.b2bEnabled ? 'carregador B2B, ' : ''}inversor e detecção de fugas/quedas de tensão`,
      required: true,
    },
    {
      id: 'tool_crimper_heavy',
      name: 'Alicate Prensa-Terminal Hidráulico ou Catraca (6 a 50 mm²)',
      category: 'Elétrica & Hidráulica',
      spec: 'Matrizes hexagonais para terminais olhal de cobre estanhado',
      usedIn: 'Crimpagem dos cabos de bateria, barramentos, disjuntores e inversor',
      required: true,
    },
    {
      id: 'tool_mc4_crimper',
      name: 'Alicate Crimpador MC4 + Chave de Aperto MC4',
      category: 'Elétrica & Hidráulica',
      spec: 'Compatível com cabos solares 4 mm² e 6 mm²',
      usedIn: 'Conexão estanque dos painéis solares do rack até a entrada do MPPT',
      required: true,
    },
    {
      id: 'tool_wire_stripper',
      name: 'Alicate Desencapador Automático + Crimpador Ilhós/Faston',
      category: 'Elétrica & Hidráulica',
      spec: 'Bitolas 0,5 a 6 mm² com terminais tubulares e isolados',
      usedIn: 'Montagem do quadro de disjuntores, porta-fusíveis, iluminação LED e bomba 12V',
      required: true,
    },
    {
      id: 'tool_heat_gun',
      name: 'Soprador Térmico',
      category: 'Elétrica & Hidráulica',
      spec: '2 estágios de temperatura (300 °C / 500 °C)',
      usedIn: 'Encolhimento de termo-retrátil nos terminais elétricos e moldagem leve de acabamentos',
      required: true,
    },
    ...(ctx.waterSystemEnabled
      ? [
          {
            id: 'tool_plumbing_wrench',
            name: 'Chave Grifo / Bomba d’Água + Cortador de Tubo/Mangueira',
            category: 'Elétrica & Hidráulica' as const,
            spec: 'Corte reto para mangueiras PEX/PU/cristal e conexões roscadas',
            usedIn: 'Instalação da bomba pressurizadora 12V, pré-filtro, torneira e reservatórios',
            required: true,
          },
        ]
      : []),

    // Manuais & Medição
    {
      id: 'tool_tape_5m',
      name: 'Trena 5 m (Trava Dupla)',
      category: 'Manuais & Medição',
      spec: 'Fita de aço graduada em mm (5 metros) c/ ponta magnética',
      usedIn: 'Mapeamento interno da Fiat Doblò, conferência do plano de corte e barras do rack',
      required: true,
    },
    {
      id: 'tool_square_comb',
      name: 'Esquadro Combinado 300 mm',
      category: 'Manuais & Medição',
      spec: 'Esquadro metálico 90°/45° com régua milimetrada deslizante',
      usedIn: 'Esquadro dos módulos, marcação de cortes retos e alinhamento das travessas',
      required: true,
    },
    {
      id: 'tool_bubble_level',
      name: 'Nível Bolha Magnético',
      category: 'Manuais & Medição',
      spec: 'Nível compacto de alumínio com base magnética (horizontal/vertical)',
      usedIn: 'Nivelamento do piso, módulos internos, trilhos do rack e placas solares',
      required: true,
    },
    {
      id: 'tool_caliper',
      name: 'Paquímetro 150 mm (Digital ou Analógico)',
      category: 'Manuais & Medição',
      spec: 'Precisão 0,02–0,05 mm para conferência de espessuras, parafusos e bitolas',
      usedIn: 'Conferência de espessura de chapas, brocas, parafusos M4–M8 e tubos',
      required: true,
    },
    {
      id: 'tool_riveter',
      name: 'Rebitadeira Manual p/ Rebite Pop e Porca Rebite (M6/M8)',
      category: 'Manuais & Medição',
      spec: 'Mandris M5, M6 e M8 em aço',
      usedIn: 'Ancoragem dos móveis e forrações nas colunas originais da Doblò sem furar o lado externo',
      required: true,
    },
    {
      id: 'tool_caulk_gun',
      name: 'Aplicador de Silicone / PU (tipo pistola reforçada)',
      category: 'Manuais & Medição',
      spec: 'Para sachês/tubos de PU-40 e Sikaflex automotivo',
      usedIn: 'Vedação de passa-teto, bases do rack solar, bordas do piso vinílico e claraboia/AC',
      required: true,
    },
    {
      id: 'tool_wrench_set',
      name: 'Jogo de Chaves Combinadas e Soquetes (8 a 19 mm)',
      category: 'Manuais & Medição',
      spec: 'Catraca 3/8" ou 1/2" + chaves Allen para perfil/inox',
      usedIn: 'Aperto dos grampos U do rack no teto, fixação das placas solares e bateria',
      required: true,
    },

    // EPIs
    {
      id: 'tool_ppe_welding',
      name: 'Máscara de Solda Escurecimento Automático + Avental/Luvas de Raspa',
      category: 'EPIs',
      spec: 'CA válido, proteção UV/IR DIN 9–13',
      usedIn: 'Corte com esmerilhadeira e soldagem da estrutura metálica do rack e suportes',
      required: true,
    },
    {
      id: 'tool_ppe_basic',
      name: 'Óculos de Proteção, Protetor Auricular e Respirador PFF2',
      category: 'EPIs',
      spec: 'Vedação lateral + filtro para poeira de madeira/alumínio',
      usedIn: 'Obrigatório em cortes de compensado, lixamento, aplicação de cola/PU e furações',
      required: true,
    },
  ];

  return items;
}
