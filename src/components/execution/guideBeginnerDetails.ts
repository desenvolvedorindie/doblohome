/**
 * Guia didático passo a passo pensado para quem nunca teve experiência prévia
 * com marcenaria, serralheria, elétrica ou hidráulica automotiva.
 * É combinado automaticamente com cada etapa no Guia 3D e na narração TTS.
 */
export const BEGINNER_STEP_DETAILS: Record<string, string> = {
  // FASE 1 — Preparação
  'p1-docs':
    'Na prática: pegue o CRLV do veículo e consulte a tara e o PBT (Peso Bruto Total). A diferença entre os dois é quanto peso você pode carregar (móveis + água + pessoas + bagagem). Se optar por móveis presos apenas com borboletas/cintas (carga removível), não precisa alterar o documento; se for fixo com cama e cozinha permanentes, consulte um despachante para vistoria CSV/Inmetro.',
  'p1-strip':
    'Como fazer: comece fotografando cada parafuso e conector antes de soltar. Use chave catraca com soquete do tamanho exato (nunca chave folgada para não espanar a cabeça do parafuso). Guarde os parafusos em saquinhos com etiqueta ("Banco esquerdo", "Cinto traseiro") e tampe provisoriamente os furos abertos no assoalho com fita crepe para não cair sujeira.',
  'p1-rust':
    'Passo a passo: aspire toda a poeira, passe pano com desengraxante e procure pontos alaranjados (ferrugem) nos cantos e caixas de roda. Lixe até aparecer metal brilhante, limpe e pinte com 2 demãos de primer/zarcão. Antes de isolar, feche todas as portas e jogue água com mangueira por fora por 5 minutos para confirmar que nenhuma borracha está pingando por dentro.',
  'p1-measure':
    'Dica para iniciante: na Fiat Doblò as paredes não são 100% retas como um quarto — elas afunilam em direção ao teto. Meça sempre a largura em 3 alturas diferentes (piso, meio e teto) e use a MENOR medida como referência. Cole fita crepe no chão desenhando o contorno dos móveis para testar se você consegue caminhar e abrir portas sem bater.',

  // FASE 2 — Isolamento & Assoalho
  'p2-sound':
    'Como aplicar sem erro: limpe a lata com álcool isopropílico e seque bem. Corte pedaços da manta butílica (não precisa cobrir 100% da lata, 30% a 40% no centro dos painéis planos já elimina o som de "lata oca"). Retire o plástico protetor aos poucos e passe o rolete rígido pressionando com força até os quadriculados da manta achatarem, sem bolhas de ar.',
  'p2-thermal':
    'Cuidado essencial: o isolante térmico (3TC, EVA ou cortiça) funciona melhor quando não é esmagado. Passe cola spray nos dois lados (na lata e na manta), aguarde 2 minutos até ficar "pegajoso ao toque" (sem molhar o dedo) e só então encoste. Cubra todas as emendas com fita aluminizada para impedir condensação (suor dentro da lataria).',
  'p2-subfloor':
    'Passo a passo do piso: o assoalho metálico tem canaletas fundas. Cole sarrafos de madeira nos baixos usando cola PU 40 para deixar tudo nivelado. Ao cortar o compensado naval (12–15 mm), faça primeiro um molde de papelão nas caixas de roda para não errar o recorte. Antes de parafusar, passe 2 demãos de seladora ou verniz marítimo nas duas faces e principalmente nas bordas cortadas.',
  'p2-vinyl':
    'Acabamento limpo: deixe o piso vinílico desenrolado dentro da garagem por algumas horas para ele assentar plano. Espalhe a cola acrílica com espátula dentada, assente o vinílico do centro para as bordas pressionando com um pano para expulsar bolhas, e faça um cordão fino de silicone neutro ou PU em toda a volta para a água nunca entrar por baixo.',

  // FASE 3 — Pré-Cabeamento
  'p3-conduits':
    'Regra de ouro: NUNCA passe fio solto direto em contato com a chapa metálica, pois a vibração do carro corta a capa e causa curto-circuito. Use conduíte corrugado antichama e passe sempre 1 ou 2 fios sobressalentes (reserva) caso queira instalar um acessório no futuro. Coloque etiqueta com fita em ambas as pontas de cada fio (ex.: "Geladeira +12V").',
  'p3-b2b-cable':
    'Segurança elétrica: o cabo que vem do alternador (cofre do motor) carrega muita corrente. Passe por uma borracha passa-muro original da parede corta-fogo (nunca encostado em metal vivo) e instale um porta-fusível Mega/ANL a no máximo 30 cm da bateria do carro para proteger todo o trajeto contra curto.',
  'p3-solar-entry':
    'Vedação à prova de chuva: marque o ponto do furo no teto longe de travessas estruturais. Fure com serra-copo na medida exata do prensa-cabo, lixe a rebarba do furo, passe primer anticorrosivo na borda do metal exposto e aplique bastante cola PU 40 / Sikaflex sob a base do prensa-cabo antes de parafusar.',
  'p3-plumbing-rough':
    'Dica hidráulica: use mangueiras flexíveis atóxicas (azul para água fria, vermelha para quente e mangueira espiralada/rígida com caimento para água cinza). Nunca dobre a mangueira em curva muito fechada (ela estrangula e bloqueia a água); use joelhos/cotovelos quando precisar fazer curva de 90°.',

  // FASE 4 — Teto Externo
  'p4-rack-fab':
    'Para quem nunca soldou ou cortou metal: meça duas vezes antes de cortar uma. Use óculos de proteção, protetor auricular e luvas. Na montagem do quadro do rack, prenda os cantos com grampos magnéticos 90° e meça as duas diagonais de ponta a ponta — se as medidas forem idênticas, o rack está perfeitamente no esquadro.',
  'p4-rack-mount':
    'Instalação segura: limpe os pontos de rosca originais do teto da Doblò. Coloque arruela de borracha EPDM + cordão de PU automotivo ao redor de cada parafuso de fixação para impedir infiltração. Aperte todos os parafusos por igual até encostar firme, sem espanar a rosca do teto.',
  'p4-panels':
    'Cuidado com os painéis: nunca apoie o joelho ou ferramentas sobre o vidro do painel solar. Fixe as abas de alumínio com parafusos de aço inox e porca travante (parlock) para não soltarem com a trepidação da estrada. Deixe uma folga mínima de 2 a 3 cm entre o painel e o teto para circular ar e resfriar a placa.',
  'p4-water-roof':
    'Distribuição de peso: água pesa 1 kg por litro. Aperte as cintas ou suportes metálicos com borracha entre o metal e o reservatório para o atrito não furar o plástico com o tempo. Confira se a tampa de abastecimento fica acessível sem precisar subir no teto.',
  'p4-cargobox':
    'Fixação do baú: centralize o peso do baú sobre as travessas principais do rack. Use contrachapas metálicas por dentro do fundo do baú para que a cabeça dos parafusos não rasgue o plástico quando o carro passar em lombadas.',
  'p4-awning':
    'Montagem do toldo 270°: peça ajuda de uma segunda pessoa para segurar o toldo enquanto você aperta os suportes em L no rack — ele é comprido e pesado. Abra o toldo completamente ainda na garagem para ajustar a altura dos pés telescópicos e esticar os esticadores.',
  'p4-ac':
    'Corte no teto sem medo: proteja o interior com plástico antes de cortar para a limalha de ferro não enferrujar o piso. Cole fita crepe larga ao redor da linha de corte para a base da serra tico-tico não riscar a pintura. Aplique primer anticorrosivo na borda cortada e sele toda a moldura com PU automotivo.',

  // FASE 5 — Forração & Iluminação
  'p5-ceiling':
    'Montagem do forro: antes de parafusar a chapa do teto, passe todos os fios dos spots LED pelos furos já cortados e deixe uma sobra de 15 cm de fio em cada ponto. Use parafusos autobrocantes ou porca-rebite nos arcos do teto, nunca parafusos longos que possam atravessar a lataria externa!',
  'p5-walls':
    'Fechamento lateral: use papelão para tirar o molde exato das curvas das janelas e colunas antes de cortar o compensado fino (4–6 mm). Prenda usando porcas-rebite M5/M6 nas chapas internas da carroceria para facilitar desmontagem futura se precisar acessar algum fio.',
  'p5-lights':
    'Ligação dos LEDs: em 12V existe polaridade (+ positivo vermelho e - negativo preto). Se o LED não acender no teste, apenas inverta os fios (ele não queima por inversão simples). Conecte com terminais isolados ou conector Wago para evitar mau contato com o carro andando.',

  // FASE 6 — Marcenaria & Módulos
  'p6-cut-wood':
    'Corte perfeito: use uma régua guia ou trilho preso com dois sargentos na chapa para o corte sair reto. Ao usar serra circular, ajuste a profundidade da lâmina para passar apenas 3 a 5 mm abaixo da chapa — isso dá corte mais limpo e muito mais segurança contra trancos.',
  'p6-assemble-boxes':
    'Montagem no esquadro: antes de colocar os parafusos, passe cola PVA nas emendas, alinhe as duas peças a 90° com grampo angular e faça sempre pré-furo com broca fina (2,5–3 mm) na borda da madeira para não rachar o compensado.',
  'p6-bed-slats':
    'Cama retrátil/ripada: deixe folga lateral de 2 a 3 mm entre as ripas móveis e a caixa fixa para que a cama deslize fácil mesmo em dias úmidos (quando a madeira incha um pouco). Arredonde todas as quinas das ripas com lixa 150 para não rasgar o colchão.',
  'p6-anchor-furniture':
    'Segurança em frenagens: um móvel solto vira um projétil em uma freada brusca. Ancore cada gabinete em pelo menos 2 pontos no assoalho e 2 pontos nas colunas metálicas usando cantoneiras de aço reforçadas, parafusos M6/M8 e arruelas largas.',

  // FASE 7 — Central Elétrica
  'p7-board':
    'Montagem limpa: monte todo o painel elétrico em uma tábua fora do carro primeiro — é muito mais fácil parafusar barramentos, disjuntores e porta-fusíveis sobre uma mesa iluminada. Deixe folga nas curvas dos cabos grossos e use terminais olhal crimpados com alicate adequado (nunca só torcido na mão).',
  'p7-battery-mppt':
    'Ordem obrigatória de ligação: ao ligar o controlador MPPT, conecte PRIMEIRO a bateria no MPPT (para ele reconhecer se o sistema é 12V ou 24V) e SÓ DEPOIS conecte os cabos que vêm dos painéis solares. Na hora de desligar, faça o inverso (primeiro painel, depois bateria).',
  'p7-b2b-usina':
    'Proteções corretas: cada equipamento (B2B, Fonte Usina e Inversor AC) deve ter seu próprio disjuntor ou fusível dimensionado próximo ao barramento positivo. Nunca ligue o inversor 12V→220V sem aterramento/proteção DR na saída AC se for usar tomadas convencionais.',
  'p7-elec-test':
    'Checklist de teste com multímetro: meça a tensão da bateria em repouso (~12,8V chumbo / ~13,3V LiFePO4), ligue o solar no sol e confira a tensão subir; ligue o motor do carro e confira o B2B injetando corrente; ligue a geladeira e luzes por 15 minutos e toque nos bornes para garantir que nenhum terminal está esquentando.',

  // FASE 8 — Hidráulica & Cozinha
  'p8-pump-tanks':
    'Ordem de montagem da bomba: tanque → registro de esfera (para manutenção) → pré-filtro transparente (protege a bomba contra sujeira) → bomba 12V apoiada sobre coxins de borracha (para não fazer barulho na madeira). Use abraçadeiras de inox em todas as conexões de mangueira.',
  'p8-sink-drain':
    'Pia sem vazamentos: passe fita veda-rosca (8 a 10 voltas no sentido horário da rosca) nas conexões rosqueadas. Coloque a válvula da cuba com anel de borracha e silicone neutro. Garanta que a mangueira de esgoto desça continuamente até o tanque de água cinza ou saída externa, sem fazer "barriga" onde a água fique parada.',
  'p8-appliances':
    'Fixação dos equipamentos: a geladeira 12V precisa de espaço livre nas grades de ventilação traseira/lateral (pelo menos 5 cm) para não superaquecer e gastar bateria à toa. Prenda geladeira, fogão e Porta Potti com travas rápidas ou cintas para não se moverem na estrada.',
  'p8-leak-test':
    'Teste de estanqueidade: encha o tanque, ligue a bomba 12V, abra a torneira até sair todo o ar das mangueiras, feche a torneira e espere a bomba desligar sozinha. Observe por 24 horas (coloque papel toalha seco embaixo de cada conexão): se a bomba der "soco" ligando sozinha ou o papel molhar, há microvazamento para reapertar.',

  // FASE 9 — Reboque, Pesagem & Shakedown
  'p9-trailer':
    'Segurança do reboque: confira o aperto dos parafusos da roda, pressão dos pneus, engate munheca travado com pino de segurança + corrente de aço cruzada no carro, e teste todas as luzes (seta esquerda, seta direita, freio e lanterna) antes de sair à rua.',
  'p9-weigh':
    'Pesagem real: passe em uma balança rodoviária com o motorhome carregado (tanques cheios). Pese eixo dianteiro, eixo traseiro e total, comparando com os limites do manual da Fiat Doblò. Se a traseira estiver muito pesada, mova itens pesados (bateria, ferramentas, água) mais para frente.',
  'p9-rain-test':
    'Teste de chuva e ruídos: jogue água com pressão nas emendas do teto, janelas e rack; depois dirija em rua de paralelepípedo devagar com alguém atrás ouvindo onde bate madeira ou ferragem — cole feltro adesivo ou borracha EVA nos pontos de contato para rodar silencioso.',
  'p9-shakedown':
    'Primeira viagem teste (Shakedown): acampe perto de casa por 1 ou 2 noites usando tudo de verdade (cozinhar, dormir, abrir toldo, monitorar bateria à noite). Anote em um bloco tudo que ficou desconfortável ou faltando — esses pequenos ajustes fazem toda a diferença antes de viagens longas!',
};
