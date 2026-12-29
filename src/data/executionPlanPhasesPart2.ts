import type { ExecutionPhaseDefinition, ExecutionPlanProjectSnapshot } from './executionPlanData';
import { buildModuleAssemblyStep } from './executionPlanModuleSteps';

export function buildExecutionPlanPhasesPart2(
  snap: ExecutionPlanProjectSnapshot,
  modulesPreview: string
): ExecutionPhaseDefinition[] {
  return [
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
        ...(snap.internalBoxes && snap.internalBoxes.length > 0
          ? snap.internalBoxes.map((box) => buildModuleAssemblyStep(box))
          : [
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
            ]),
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
      title: snap.hasMotoTrailer
        ? 'Reboque Moto, Pesagem Final & Shakedown'
        : 'Pesagem Final & Shakedown',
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
}
