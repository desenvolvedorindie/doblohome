import { ViewMode } from '../types';

export type ExecutionStepStatus = 'todo' | 'in_progress' | 'done';

export interface ExecutionStepDefinition {
  id: string;
  phaseId: string;
  title: string;
  description: string;
  details?: string;
  tools: string[];
  estimatedHours: number;
  safetyTip?: string;
  relatedView?: ViewMode;
  relatedViewLabel?: string;
  /** Se false, o subsistema está desativado no projeto atual (aparece como opcional) */
  isApplicable: boolean;
  isCustom?: boolean;
}

export interface ExecutionPhaseDefinition {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  icon: string;
  accentColor: string;
  relatedView?: ViewMode;
  relatedViewLabel?: string;
  steps: ExecutionStepDefinition[];
}

export interface CustomExecutionStep {
  id: string;
  phaseId: string;
  title: string;
  description: string;
  estimatedHours: number;
}

export interface ExecutionPlanSavedState {
  statuses: Record<string, ExecutionStepStatus>;
  notes: Record<string, string>;
  customSteps: CustomExecutionStep[];
  updatedAt?: string;
}

export interface ExecutionPlanProjectSnapshot {
  structureMaterialLabel: string;
  stackLevels: number;
  panelCount: number;
  panelName: string;
  totalWatts: number;
  cargoBoxEnabled: boolean;
  waterTankEnabled: boolean;
  waterTankLiters: number;
  underbodyWaterEnabled: boolean;
  underbodyWaterLiters: number;
  awningEnabled: boolean;
  airConditionerEnabled: boolean;
  internalBoxCount: number;
  internalBoxNames: string[];
  batteryName: string;
  mpptName: string;
  b2bEnabled: boolean;
  b2bAmps: number;
  usinaEnabled: boolean;
  fridgeName: string;
  stoveName: string;
  portaPottiName: string;
  hasMotoTrailer: boolean;
}

const STORAGE_PREFIX = 'doblo_execution_plan_v1_';

export function loadExecutionPlanState(projectId: string): ExecutionPlanSavedState {
  const empty: ExecutionPlanSavedState = { statuses: {}, notes: {}, customSteps: [] };
  if (typeof localStorage === 'undefined') return empty;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${projectId || 'default'}`);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      statuses: parsed?.statuses && typeof parsed.statuses === 'object' ? parsed.statuses : {},
      notes: parsed?.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
      customSteps: Array.isArray(parsed?.customSteps) ? parsed.customSteps : [],
      updatedAt: parsed?.updatedAt,
    };
  } catch {
    return empty;
  }
}

export function saveExecutionPlanState(projectId: string, state: ExecutionPlanSavedState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(
      `${STORAGE_PREFIX}${projectId || 'default'}`,
      JSON.stringify({ ...state, updatedAt: new Date().toISOString() })
    );
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Gera o plano de execução completo e ordenado de construção do Motorhome Fiat Doblò,
 * sincronizado com os subsistemas habilitados no projeto atual.
 */
export function buildExecutionPlanPhases(
  snap: ExecutionPlanProjectSnapshot,
  customSteps: CustomExecutionStep[] = []
): ExecutionPhaseDefinition[] {
  const modulesPreview =
    snap.internalBoxNames.length > 0
      ? snap.internalBoxNames.slice(0, 6).join(', ') + (snap.internalBoxNames.length > 6 ? '…' : '')
      : 'nenhum módulo cadastrado ainda';

  const phases: ExecutionPhaseDefinition[] = [
    {
      id: 'phase-1-prep',
      order: 1,
      title: 'Preparação, Desmontagem & Documentação',
      subtitle: 'Limpeza da carroceria, medição real e validação legal antes do primeiro corte',
      icon: '📋',
      accentColor: '#38bdf8',
      relatedView: 'technical_drawing',
      relatedViewLabel: 'Abrir Prancha Técnica',
      steps: [
        {
          id: 'p1-docs',
          phaseId: 'phase-1-prep',
          title: 'Validar documentação e enquadramento legal (DETRAN / Inmetro)',
          description:
            'Definir se a montagem será removível (carga) ou homologada como motor-casa (CSV/CAT) e checar limites de peso bruto total (PBT) da Fiat Doblò.',
          tools: ['Checklist DETRAN', 'CRLV do veículo'],
          estimatedHours: 2,
          safetyTip: 'Se os móveis forem removíveis sem alterar a estrutura original, verifique as regras locais de transporte de carga.',
          relatedView: 'weights',
          relatedViewLabel: 'Ver Pesos & Cargas',
          isApplicable: true,
        },
        {
          id: 'p1-strip',
          phaseId: 'phase-1-prep',
          title: 'Desmontar bancos traseiros, forrações e cintos excedentes',
          description:
            'Retirar bancos traseiros, acabamentos plásticos e carpete original. Guardar todos os parafusos em saquinhos identificados para reutilizar os pontos de ancoragem originais.',
          tools: ['Jogo de chaves catraca/Torx', 'Espátula plástica de acabamento', 'Sacos etiquetados'],
          estimatedHours: 3,
          isApplicable: true,
        },
        {
          id: 'p1-rust',
          phaseId: 'phase-1-prep',
          title: 'Limpeza pesada, inspeção de vazamentos e tratamento anticorrosivo',
          description:
            'Lavar o assoalho metálico, lixar qualquer ponto de ferrugem, aplicar primer/zarcão e vedar furos abertos com PU automotivo antes de cobrir a lata.',
          tools: ['Desengraxante', 'Escova de aço / lixa', 'Primer anticorrosivo', 'Selante PU 40'],
          estimatedHours: 4,
          safetyTip: 'Jogue água com mangueira por fora (teto, borrachas das portas e janelas) para garantir zero infiltração antes do isolamento.',
          isApplicable: true,
        },
        {
          id: 'p1-measure',
          phaseId: 'phase-1-prep',
          title: 'Conferir medidas reais da cabine com o projeto 3D e gerar lista de compras',
          description: `Validar vãos internos reais, caixas de roda e altura do teto contra os ${snap.internalBoxCount} módulos cadastrados (${modulesPreview}) e exportar o plano de corte.`,
          tools: ['Trena a laser / trena 5m', 'Esquadro', 'Fita crepe (marcar layout no piso)'],
          estimatedHours: 3,
          relatedView: 'bars_lineup',
          relatedViewLabel: 'Abrir Peças & Corte',
          isApplicable: true,
        },
      ],
    },
    {
      id: 'phase-2-insulation',
      order: 2,
      title: 'Isolamento Térmico, Acústico & Assoalho',
      subtitle: 'Conforto térmico/acústico e base estrutural nivelada para os móveis',
      icon: '🧱',
      accentColor: '#f59e0b',
      relatedView: 'internal_boxes',
      relatedViewLabel: 'Abrir Módulos',
      steps: [
        {
          id: 'p2-sound',
          phaseId: 'phase-2-insulation',
          title: 'Aplicar manta acústica butílica nos painéis planos e caixas de roda',
          description:
            'Colar placas de manta asfáltica/butílica (25% a 40% da área de cada chapa) nas laterais, portas deslizantes, caixas de roda e teto para eliminar vibração metálica.',
          tools: ['Rolete rígido de pressão', 'Estilete', 'Álcool isopropílico'],
          estimatedHours: 4,
          isApplicable: true,
        },
        {
          id: 'p2-thermal',
          phaseId: 'phase-2-insulation',
          title: 'Instalar isolamento térmico (3TC / EVA / lã de rocha / cortiça)',
          description:
            'Preencher colunas e painéis laterais e teto com isolante térmico sem comprimir demais e sem deixar pontes térmicas abertas. Selar emendas com fita aluminizada.',
          tools: ['Fita aluminizada', 'Cola de contato spray', 'Tesoura'],
          estimatedHours: 6,
          safetyTip: 'Evite materiais que absorvam umidade (como espuma comum) em contato direto com a lataria.',
          isApplicable: true,
        },
        {
          id: 'p2-subfloor',
          phaseId: 'phase-2-insulation',
          title: 'Cortar e instalar o contrapiso em compensado naval + sarrafos',
          description:
            'Nivelar os frisos do assoalho com sarrafos colados em PU 40, preencher vãos com isolamento rígido (XPS/EVA) e fixar a chapa de compensado naval (12–15 mm) usando os furos originais dos bancos.',
          tools: ['Serra tico-tico / circular', 'Cola PU 40', 'Compensado naval 12–15 mm', 'Selador / verniz marítimo'],
          estimatedHours: 6,
          safetyTip: 'Impermeabilize as duas faces e todas as bordas cortadas do compensado antes de fixá-lo na Doblò.',
          isApplicable: true,
        },
        {
          id: 'p2-vinyl',
          phaseId: 'phase-2-insulation',
          title: 'Aplicar piso vinílico em manta e vedar perímetro com silicone/PU',
          description:
            'Colar a manta vinílica sobre o compensado naval já lixado e vedar toda a borda junto à lataria para impedir que água respingada escorra sob o piso.',
          tools: ['Cola acrílica p/ vinílico', 'Espátula dentada', 'Estilete', 'Silicone neutro'],
          estimatedHours: 3,
          isApplicable: true,
        },
      ],
    },
    {
      id: 'phase-3-roughin',
      order: 3,
      title: 'Pré-Cabeamento & Infraestrutura Embutida',
      subtitle: 'Passar todos os conduítes, cabos e mangueiras ANTES de fechar paredes e teto',
      icon: '🔌',
      accentColor: '#a855f7',
      relatedView: 'electrical_planar',
      relatedViewLabel: 'Abrir Elétrica 2D',
      steps: [
        {
          id: 'p3-conduits',
          phaseId: 'phase-3-roughin',
          title: 'Passar conduítes corrugados antichama e etiquetar circuitos DC/AC',
          description:
            'Distribuir conduítes separados para 12V DC (iluminação, tomadas USB, geladeira, bomba, ventilação) e 127V/220V AC (inversor), deixando sobra de 30 cm em cada ponta.',
          tools: ['Conduíte corrugado antichama', 'Passa-fio', 'Etiquetas / fita crepe', 'Abraçadeiras'],
          estimatedHours: 4,
          safetyTip: 'Use passa-muros de borracha (grommets) em qualquer passagem por chapa metálica para não cortar o isolamento do cabo.',
          relatedView: 'electrical_planar',
          relatedViewLabel: 'Conferir Elétrica 2D',
          isApplicable: true,
        },
        {
          id: 'p3-b2b-cable',
          phaseId: 'phase-3-roughin',
          title: 'Passar cabo de potência do cofre do motor (alternador) até a central elétrica',
          description: `Passar cabo flexível automotivo bitolado para o carregador B2B (${snap.b2bAmps}A) pela borracha corta-fogo do painel, com porta-fusível próximo à bateria de partida.`,
          tools: ['Cabo flexível 16–25 mm²', 'Terminal olhal + crimpador', 'Porta-fusível ANL/MIDI'],
          estimatedHours: 3,
          safetyTip: 'Instale o fusível principal a no máximo 30 cm do polo positivo da bateria de partida.',
          isApplicable: snap.b2bEnabled,
        },
        {
          id: 'p3-solar-entry',
          phaseId: 'phase-3-roughin',
          title: 'Definir passa-teto estanque (prensa-cabo) para os cabos dos painéis solares',
          description: `Furar e vedar o passa-teto duplo com PU automotivo para descer os cabos solares 4–6 mm² dos ${snap.panelCount} painéis (${snap.totalWatts}W) até o controlador ${snap.mpptName}.`,
          tools: ['Serra copo', 'Prensa-cabo duplo IP68', 'Primer + PU 40', 'Cabo solar UV 6 mm²'],
          estimatedHours: 2,
          isApplicable: snap.panelCount > 0,
        },
        {
          id: 'p3-plumbing-rough',
          phaseId: 'phase-3-roughin',
          title: 'Passar mangueiras hidráulicas de água limpa, quente e esgoto (água cinza)',
          description:
            'Traçar mangueiras atóxicas trançadas entre reservatório(s), bomba 12V, pia e dreno de água cinza antes de fechar os móveis, garantindo acesso futuro às conexões.',
          tools: ['Mangueira atóxica trançada', 'Abraçadeiras inox', 'Conexões engate rápido'],
          estimatedHours: 3,
          relatedView: 'hydraulic_planar',
          relatedViewLabel: 'Conferir Hidráulica 2D',
          isApplicable: true,
        },
      ],
    },
    {
      id: 'phase-4-roof',
      order: 4,
      title: 'Teto Externo: Rack Solar, Baú, Toldo & Clima',
      subtitle: `Estrutura em ${snap.structureMaterialLabel} (${snap.stackLevels} nível/níveis) + equipamentos externos`,
      icon: '☀️',
      accentColor: '#eab308',
      relatedView: 'assembled',
      relatedViewLabel: 'Ver Doblò 3D',
      steps: [
        {
          id: 'p4-rack-fab',
          phaseId: 'phase-4-roof',
          title: `Cortar, furar e montar o Rack Solar Retrátil (${snap.structureMaterialLabel})`,
          description: `Executar os cortes dos perfis conforme o plano de corte da aba Peças (${snap.stackLevels === 2 ? 'rack base + 2 bandejas telescópicas' : 'rack base + 1 bandeja telescópica'}), instalar corrediças, cantoneiras/soldas, ponteiras PEAD e pintura anticorrosiva.`,
          tools: ['Serra policorte / esquadria', 'Furadeira de bancada', 'Parafusos inox M8/M10', 'Trava-rosca'],
          estimatedHours: 14,
          relatedView: 'bars_lineup',
          relatedViewLabel: 'Plano de Corte Metal',
          isApplicable: true,
        },
        {
          id: 'p4-rack-mount',
          phaseId: 'phase-4-roof',
          title: 'Fixar o rack nos pontos originais do teto da Fiat Doblò',
          description:
            'Instalar os pés/suportes nos pontos roscados originais da longarina do teto com arruelas de borracha EPDM e selante PU, conferindo esquadro e torque.',
          tools: ['Chave torque / catraca', 'Borracha EPDM 3 mm', 'Selante PU automotivo'],
          estimatedHours: 3,
          safetyTip: 'Verifique a trava mecânica das bandejas retráteis para impedir abertura acidental em frenagens.',
          isApplicable: true,
        },
        {
          id: 'p4-panels',
          phaseId: 'phase-4-roof',
          title: `Fixar e interligar os ${snap.panelCount} painéis solares (${snap.panelName})`,
          description: `Parafusar os painéis nas bandejas com parafusos inox + porca parlock, testar tensão em circuito aberto (Voc) e deixar folga em espiral/esteira porta-cabos para o deslizamento.`,
          tools: ['Multímetro', 'Conectores MC4 + alicate', 'Parafusos inox + porca parlock'],
          estimatedHours: 4,
          isApplicable: snap.panelCount > 0,
        },
        {
          id: 'p4-water-roof',
          phaseId: 'phase-4-roof',
          title: `Montar e fixar o reservatório tubular PVC de teto (${snap.waterTankLiters}L)`,
          description:
            'Colar tubos, joelhos, tês, registro de bocal de enchimento e suspiro conforme o plano de corte PVC, fazer teste de pressão/vazamento no chão e fixar com cintas inox no rack.',
          tools: ['Adesivo plástico PVC', 'Lixa fina', 'Abraçadeiras/cintas inox', 'Fita veda-rosca'],
          estimatedHours: 4,
          relatedView: 'bars_lineup',
          relatedViewLabel: 'Ver Cortes PVC',
          isApplicable: snap.waterTankEnabled,
        },
        {
          id: 'p4-cargobox',
          phaseId: 'phase-4-roof',
          title: 'Instalar o Baú de Teto e torres de sustentação',
          description:
            'Fixar o subchassi e as torres de sustentação sob o baú de teto, garantindo folga acima dos painéis solares e travamento seguro com cadeado/trava.',
          tools: ['Chave fixa / catraca', 'Parafusos inox', 'Travas/pinos de segurança'],
          estimatedHours: 3,
          isApplicable: snap.cargoBoxEnabled,
        },
        {
          id: 'p4-awning',
          phaseId: 'phase-4-roof',
          title: 'Fabricar/instalar o Toldo Batwing 270° (braços, lona e capa)',
          description:
            'Montar o conjunto pivô na barra 30×60 mm com os 5 braços, cortar os 4 gomos da lona e costurar as 10 tiras envolventes (superior + inferior) ao redor de cada tubo para vedação estanque sem ilhoses.',
          tools: ['Chave fixa', 'Máquina de costura industrial', 'Suportes em L reforçados'],
          estimatedHours: 8,
          relatedView: 'bars_lineup',
          relatedViewLabel: 'Ver Peças do Toldo',
          isApplicable: snap.awningEnabled,
        },
        {
          id: 'p4-ac',
          phaseId: 'phase-4-roof',
          title: 'Recortar teto e instalar Ar-Condicionado / Climatizador 12V',
          description:
            'Marcar o recorte exato no teto, proteger a borda cortada com primer anticorrosivo, aplicar vedação dupla (borracha + PU) e apertar a moldura interna.',
          tools: ['Serra tico-tico lâmina metal', 'Lima + primer', 'Selante PU 40', 'Fita crepe'],
          estimatedHours: 5,
          safetyTip: 'Cubra todo o interior com lona antes de cortar a chapa do teto para evitar limalha de ferro enferrujando no assoalho.',
          isApplicable: snap.airConditionerEnabled,
        },
      ],
    },
    {
      id: 'phase-5-cladding',
      order: 5,
      title: 'Forração de Teto, Paredes & Iluminação',
      subtitle: 'Acabamento interno limpo com spots 12V e pontos de tomada',
      icon: '🪵',
      accentColor: '#10b981',
      relatedView: 'internal_boxes',
      relatedViewLabel: 'Ver Módulos',
      steps: [
        {
          id: 'p5-ceiling',
          phaseId: 'phase-5-cladding',
          title: 'Instalar o forro de teto (compensado fino / cortiça) com furação dos LEDs',
          description:
            'Fixar ripas estruturais nas travessas do teto com rebites roscados (rebite porca M5/M6), recortar aberturas dos spots LED e parafusar o forro.',
          tools: ['Alicate de rebite roscado', 'Serra copo para spots LED', 'Parafusadeira'],
          estimatedHours: 6,
          isApplicable: true,
        },
        {
          id: 'p5-walls',
          phaseId: 'phase-5-cladding',
          title: 'Fechar painéis laterais e acabamentos das portas traseiras/deslizantes',
          description:
            'Revestir as laterais com compensado 4–6 mm ou curvim/cortiça, mantendo acesso aos pontos de ancoragem dos armários e à manutenção elétrica.',
          tools: ['Parafusadeira', 'Cola de contato', 'Grampeador pneumático/manual'],
          estimatedHours: 6,
          isApplicable: true,
        },
        {
          id: 'p5-lights',
          phaseId: 'phase-5-cladding',
          title: 'Instalar luminárias LED 12V, fitas LED e interruptores/dimmers',
          description:
            'Conectar os spots do teto, iluminação sob armários e tomadas USB/12V nas pontas já deixadas na Fase 3, testando cada circuito com fonte de bancada ou bateria.',
          tools: ['Descascador de fios', 'Conectores Wago / termo-retrátil', 'Multímetro'],
          estimatedHours: 3,
          isApplicable: true,
        },
      ],
    },
    {
      id: 'phase-6-carpentry',
      order: 6,
      title: 'Marcenaria & Módulos Internos',
      subtitle: `${snap.internalBoxCount} módulos cadastrados (${modulesPreview})`,
      icon: '🪚',
      accentColor: '#f97316',
      relatedView: 'bars_lineup',
      relatedViewLabel: 'Plano de Corte Madeira',
      steps: [
        {
          id: 'p6-cut-wood',
          phaseId: 'phase-6-carpentry',
          title: 'Cortar todas as chapas de compensado naval conforme Plano de Corte 2D',
          description: `Separar e etiquetar cada peça dos ${snap.internalBoxCount} módulos seguindo a otimização de chapas da aba 3 (Peças & Corte), lixar bordas e aplicar seladora/verniz.`,
          tools: ['Serra circular de trilho / marcenaria', 'Lixadeira orbital', 'Seladora / verniz PU'],
          estimatedHours: 10,
          relatedView: 'bars_lineup',
          relatedViewLabel: 'Abrir Peças & Corte',
          isApplicable: true,
        },
        {
          id: 'p6-assemble-boxes',
          phaseId: 'phase-6-carpentry',
          title: 'Montar os gabinetes (cozinha, armários, tulhas e aéreos)',
          description:
            'Montar cada módulo fora do carro (no esquadro) com cola PVA D3 + parafusos/pocket-holes, instalar dobradiças com trava push-lock e corrediças telescópicas.',
          tools: ['Parafusadeira', 'Sargentos / grampos', 'Cola madeira D3', 'Fechos push-lock'],
          estimatedHours: 14,
          safetyTip: 'Todas as portas e gavetas de motorhome DEVEM ter fecho mecânico (push-lock ou trinco) para não abrirem em curvas.',
          isApplicable: true,
        },
        {
          id: 'p6-bed-slats',
          phaseId: 'phase-6-carpentry',
          title: 'Montar estrutura da cama extensível / ripada e estofamento',
          description:
            'Instalar o estrado ripado deslizante (garantindo ventilação sob o colchão contra mofo), testar a transição dia/noite e confeccionar as espumas D33 com capa removível.',
          tools: ['Serra / tico-tico', 'Parafusos', 'Espuma D33 + tecido impermeável'],
          estimatedHours: 8,
          isApplicable: true,
        },
        {
          id: 'p6-anchor-furniture',
          phaseId: 'phase-6-carpentry',
          title: 'Fixar rigidamente todos os módulos no assoalho e colunas da Doblò',
          description:
            'Ancorar os móveis com cantoneiras metálicas reforçadas no contrapiso e nos rebites roscados das colunas laterais, eliminando rangidos e folgas.',
          tools: ['Cantoneiras L reforçadas', 'Parafusos M6/M8', 'Borracha EVA anti-ruído'],
          estimatedHours: 5,
          safetyTip: 'Um móvel solto em frenagem brusca é risco grave. Fixe tanto na base quanto nas travessas laterais da carroceria.',
          isApplicable: true,
        },
      ],
    },
    {
      id: 'phase-7-electrical',
      order: 7,
      title: 'Central Elétrica (Solar, Bateria, B2B & Inversor)',
      subtitle: `${snap.batteryName} · ${snap.mpptName}${snap.b2bEnabled ? ` · B2B ${snap.b2bAmps}A` : ''}`,
      icon: '⚡',
      accentColor: '#06b6d4',
      relatedView: 'electrical_planar',
      relatedViewLabel: 'Abrir Elétrica 2D',
      steps: [
        {
          id: 'p7-board',
          phaseId: 'phase-7-electrical',
          title: 'Montar painel elétrico em bancada (barramentos, disjuntores e fusíveis)',
          description:
            'Fixar barramentos positivo/negativo, chave geral de bateria, disjuntores DC, fusíveis ANL/MIDI, shunt de monitoramento e caixa de disjuntores AC/DR em uma placa ventilada.',
          tools: ['Alicate crimpador hidráulico', 'Termo-retrátil', 'Multímetro', 'Parafusadeira'],
          estimatedHours: 6,
          safetyTip: 'Mantenha a chave geral DESLIGADA e cubra os terminais da bateria durante toda a montagem.',
          relatedView: 'electrical_planar',
          relatedViewLabel: 'Conferir Esquemático',
          isApplicable: true,
        },
        {
          id: 'p7-battery-mppt',
          phaseId: 'phase-7-electrical',
          title: `Instalar banco de baterias (${snap.batteryName}) e controlador ${snap.mpptName}`,
          description:
            'Fixar a bateria com cinta/suporte metálico robusto, conectar primeiro a bateria ao controlador MPPT (para detectar 12V) e só depois conectar os painéis solares.',
          tools: ['Chave isolada', 'Cinta catraca / suporte metálico', 'Multímetro'],
          estimatedHours: 4,
          safetyTip: 'SEMPRE conecte a bateria no MPPT antes de ligar o disjuntor dos painéis solares.',
          isApplicable: true,
        },
        {
          id: 'p7-b2b-usina',
          phaseId: 'phase-7-electrical',
          title: 'Integrar carregador B2B (alternador), Fonte Usina e Inversor AC',
          description: `Ligar o carregador B2B (${snap.b2bAmps}A) ao cabo vindo do alternador${snap.usinaEnabled ? ', instalar a Fonte Usina para carregamento em tomada externa' : ''} e conectar o inversor de onda senoidal pura com aterramento/DR.`,
          tools: ['Crimpador de terminais', 'Chave de fenda isolada', 'Testador de tomada'],
          estimatedHours: 4,
          isApplicable: true,
        },
        {
          id: 'p7-elec-test',
          phaseId: 'phase-7-electrical',
          title: 'Testar todos os circuitos sob carga (solar, alternador, inversor e proteções)',
          description:
            'Conferir polaridade, queda de tensão, aquecimento de conexões com carga ligada (geladeira, ar/ventilador, tomadas) e confirmar carregamento solar + motor ligado.',
          tools: ['Multímetro / alicate amperímetro', 'Termômetro infravermelho (opcional)'],
          estimatedHours: 2,
          isApplicable: true,
        },
      ],
    },
    {
      id: 'phase-8-hydraulic',
      order: 8,
      title: 'Hidráulica, Cozinha & Sanitário',
      subtitle: `${snap.fridgeName} · ${snap.stoveName} · ${snap.portaPottiName}`,
      icon: '💧',
      accentColor: '#3b82f6',
      relatedView: 'hydraulic_planar',
      relatedViewLabel: 'Abrir Hidráulica 2D',
      steps: [
        {
          id: 'p8-pump-tanks',
          phaseId: 'phase-8-hydraulic',
          title: 'Instalar bomba pressurizadora 12V, pré-filtro e reservatório(s) de água',
          description: `Conectar a bomba 12V sobre coxins de borracha (reduz ruído), instalar pré-filtro lavável na entrada e ligar ${snap.waterTankEnabled ? `o tanque de teto (${snap.waterTankLiters}L)` : ''}${snap.underbodyWaterEnabled ? ` e tanque subchassi (${snap.underbodyWaterLiters}L)` : 'as bombonas internas'}.`,
          tools: ['Chave de fenda / abraçadeiras inox', 'Veda-rosca', 'Coxins de borracha'],
          estimatedHours: 4,
          relatedView: 'hydraulic_planar',
          relatedViewLabel: 'Conferir Hidráulica 2D',
          isApplicable: true,
        },
        {
          id: 'p8-sink-drain',
          phaseId: 'phase-8-hydraulic',
          title: 'Instalar cuba da pia, torneira e escoamento de água cinza',
          description:
            'Recortar a bancada, vedar a cuba com silicone neutro, instalar torneira e sifão flexível direcionado ao galão/tanque de água cinza com registro de descarte.',
          tools: ['Serra tico-tico', 'Silicone neutro', 'Chave inglesa'],
          estimatedHours: 3,
          isApplicable: true,
        },
        {
          id: 'p8-appliances',
          phaseId: 'phase-8-hydraulic',
          title: `Instalar e travar Geladeira (${snap.fridgeName}), Fogão (${snap.stoveName}) e ${snap.portaPottiName}`,
          description:
            'Garantir ventilação adequada no compressor da geladeira (grades de respiro no móvel), fixar fogão/gás com ventilação inferior e criar trava segura para o sanitário portátil.',
          tools: ['Grades de ventilação', 'Cintas/travas de fixação', 'Detector de vazamento/espuma (se gás)'],
          estimatedHours: 4,
          safetyTip: 'Se utilizar gás GLP, mantenha o botijão em compartimento vedado da cabine com respiro para o exterior no ponto mais baixo.',
          isApplicable: true,
        },
        {
          id: 'p8-leak-test',
          phaseId: 'phase-8-hydraulic',
          title: 'Teste de estanqueidade hidráulica pressurizada (24h)',
          description:
            'Encher o sistema de água limpa, ligar a bomba para pressurizar toda a linha, deixar 24h com papel toalha sob cada emenda e verificar se a bomba não dispara sozinha.',
          tools: ['Papel toalha seco', 'Mangueira de enchimento'],
          estimatedHours: 2,
          isApplicable: true,
        },
      ],
    },
    {
      id: 'phase-9-final',
      order: 9,
      title: 'Reboque Moto, Pesagem Final & Shakedown',
      subtitle: 'Validação de peso/CG, testes de rodagem e ajustes finais pré-viagem',
      icon: '🚐',
      accentColor: '#22c55e',
      relatedView: 'weights',
      relatedViewLabel: 'Abrir Pesos & Cargas',
      steps: [
        {
          id: 'p9-trailer',
          phaseId: 'phase-9-final',
          title: 'Fabricar/revisar Reboque 1 Moto (chassi em A, para-lamas trapezoidais e elétrica)',
          description:
            'Executar ou conferir o reboque 1 moto (calha 2150 mm para Pop 110i / Elite 125 / CG 160, para-lamas fixos nas longarinas, feixes de molas, munheca, corrente de segurança, tomada 7 vias e emplacamento).',
          tools: ['Chave de roda', 'Tomada 7 vias', 'Cintas catraca p/ moto'],
          estimatedHours: 12,
          relatedView: 'bars_lineup',
          relatedViewLabel: 'Ver Peças do Reboque',
          isApplicable: snap.hasMotoTrailer,
        },
        {
          id: 'p9-weigh',
          phaseId: 'phase-9-final',
          title: 'Conferir balanço de peso total e distribuição nos eixos (balança rodoviária)',
          description:
            'Pesar a Doblò montada (eixo dianteiro, traseiro e total) e comparar com o cálculo da aba 7 (Pesos & Cargas), calibrando a pressão dos pneus e revisando a suspensão traseira se necessário.',
          tools: ['Balança rodoviária', 'Calibrador de pneus'],
          estimatedHours: 2,
          relatedView: 'weights',
          relatedViewLabel: 'Ver Pesos & Cargas',
          isApplicable: true,
        },
        {
          id: 'p9-rain-test',
          phaseId: 'phase-9-final',
          title: 'Teste de chuva intensa (vedação do teto) e eliminação de ruídos',
          description:
            'Submeter o teto (passa-cabos, rack, climatizador) a jato contínuo de água e rodar em piso irregular (paralelepípedo/estrada de terra) para identificar e calçar qualquer rangido.',
          tools: ['Mangueira de água', 'Feltro adesivo / EVA anti-ruído'],
          estimatedHours: 2,
          isApplicable: true,
        },
        {
          id: 'p9-shakedown',
          phaseId: 'phase-9-final',
          title: 'Viagem teste (Shakedown) de 1 a 2 noites e ajustes finais',
          description:
            'Dormir no motorhome próximo de casa usando cama, cozinha, água, geladeira e autonomia solar/bateria por 24–48h. Anotar melhorias de ergonomia antes da primeira viagem longa!',
          tools: ['Bloco de notas / checklist final', 'Kit básico de ferramentas'],
          estimatedHours: 8,
          isApplicable: true,
        },
      ],
    },
  ];

  // Anexa tarefas personalizadas criadas pelo usuário na respectiva fase
  if (customSteps.length > 0) {
    for (const cs of customSteps) {
      const targetPhase = phases.find((p) => p.id === cs.phaseId);
      if (targetPhase) {
        targetPhase.steps.push({
          id: cs.id,
          phaseId: cs.phaseId,
          title: cs.title,
          description: cs.description || 'Tarefa personalizada adicionada ao plano de execução.',
          tools: [],
          estimatedHours: cs.estimatedHours || 2,
          isApplicable: true,
          isCustom: true,
        });
      }
    }
  }

  return phases;
}

/**
 * Gera um documento Markdown limpo com o progresso atual do plano de execução
 * para copiar ou salvar como checklist de oficina.
 */
export function exportExecutionPlanToMarkdown(
  projectName: string,
  phases: ExecutionPhaseDefinition[],
  state: ExecutionPlanSavedState,
  onlyApplicable: boolean
): string {
  const lines: string[] = [
    `# Plano de Execução — ${projectName}`,
    `_Gerado pelo DoblóHome Studio em ${new Date().toLocaleDateString('pt-BR')}_`,
    '',
  ];

  for (const phase of phases) {
    const steps = onlyApplicable ? phase.steps.filter((s) => s.isApplicable) : phase.steps;
    if (steps.length === 0) continue;
    lines.push(`## ${phase.order}. ${phase.title}`);
    lines.push(`_${phase.subtitle}_`);
    lines.push('');
    for (const step of steps) {
      const st = state.statuses[step.id] || 'todo';
      const box = st === 'done' ? '[x]' : st === 'in_progress' ? '[-]' : '[ ]';
      const opt = !step.isApplicable ? ' _(opcional / desativado no projeto)_' : '';
      lines.push(`- ${box} **${step.title}** (~${step.estimatedHours}h)${opt}`);
      lines.push(`  - ${step.description}`);
      if (step.tools.length > 0) {
        lines.push(`  - Ferramentas: ${step.tools.join(', ')}`);
      }
      if (step.safetyTip) {
        lines.push(`  - ⚠️ Atenção: ${step.safetyTip}`);
      }
      const userNote = state.notes[step.id]?.trim();
      if (userNote) {
        lines.push(`  - 📝 Nota: ${userNote}`);
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}
