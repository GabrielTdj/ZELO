/**
 * Zelo.AI i18n & Internationalization Module
 * Supports:
 * - pt-BR (Português Brasil)
 * - en-US (English United States)
 * - es-ES (Español España)
 * - es-MX (Español México)
 * - es-CO (Español Colombia)
 * - es-AR (Español Argentina)
 */

export type SupportedLocale = 'pt-BR' | 'en-US' | 'es-ES' | 'es-MX' | 'es-CO' | 'es-AR';

export interface PlanFeatureList {
  f1: string;
  f2: string;
  f3: string;
  f4: string;
  f5: string;
  f6?: string;
  audienceBadge: string;
}

export interface TranslationDictionary {
  nav: {
    solutions: string;
    features: string;
    lgpd: string;
    plans: string;
    comparison: string;
    calculator: string;
    testimonials?: string;
    faq?: string;
    harness: string;
    experience: string;
    login: string;
    signup: string;
  };
  hero: {
    badge: string;
    titleLine1: string;
    titleGradient: string;
    titleLine2: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    bullet1: string;
    bullet2: string;
    bullet3: string;
    bullet4: string;
    rating: string;
    metricsLeads: string;
    metricsHours: string;
    metricsSatisfaction: string;
  };
  problem?: {
    badge: string;
    title: string;
    subtitle: string;
    pain1Title: string;
    pain1Desc: string;
    pain2Title: string;
    pain2Desc: string;
    pain3Title: string;
    pain3Desc: string;
  };
  howItWorks: {
    badge: string;
    title: string;
    subtitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
  };
  bento: {
    badge: string;
    title: string;
    subtitle: string;
    card1Badge: string;
    card1Title: string;
    card1Desc: string;
    card1SampleLead?: string;
    card1SampleBadge?: string;
    card1SampleText?: string;
    card2Badge?: string;
    card2Title?: string;
    card2Desc?: string;
    card2FlowAd?: string;
    card2FlowBot?: string;
    card2FlowCal?: string;
    card3Badge?: string;
    card3Title?: string;
    card3Desc?: string;
    card3Metric?: string;
    card3MetricLabel?: string;
    card4Badge?: string;
    card4Title?: string;
    card4Desc?: string;
    card4ReportTitle?: string;
    card4ReportStatus?: string;
    card4ReportText?: string;
  };
  solutions: {
    badge: string;
    title: string;
    subtitle: string;
    card1Title: string;
    card1Desc: string;
    card2Title: string;
    card2Desc: string;
    card3Title: string;
    card3Desc: string;
  };
  comparison: {
    badge: string;
    title: string;
    subtitle: string;
    zeloWay: string;
    traditionalWay: string;
    traditionalLabel?: string;
    traditionalBadge?: string;
    trad1Title?: string;
    trad1Desc?: string;
    trad2Title?: string;
    trad2Desc?: string;
    trad3Title?: string;
    trad3Desc?: string;
    trad4Title?: string;
    trad4Desc?: string;
    tradResult?: string;
    zeloLabel?: string;
    zeloBadge?: string;
    zelo1Title?: string;
    zelo1Desc?: string;
    zelo2Title?: string;
    zelo2Desc?: string;
    zelo3Title?: string;
    zelo3Desc?: string;
    zelo4Title?: string;
    zelo4Desc?: string;
    zeloResult?: string;
  };
  calculator: {
    badge: string;
    title: string;
    subtitle: string;
    leadsLabel: string;
    timeSaved: string;
    moneySaved: string;
    meetingsLabel?: string;
    meetingsUnit?: string;
    cardTitle: string;
    cardSubtitle: string;
    conversionRate: string;
  };
  testimonials?: {
    badge: string;
    title: string;
    subtitle: string;
    t1Name: string;
    t1Role: string;
    t1Quote: string;
    t1Metric: string;
    t2Name: string;
    t2Role: string;
    t2Quote: string;
    t2Metric: string;
    t3Name: string;
    t3Role: string;
    t3Quote: string;
    t3Metric: string;
  };
  plans: {
    badge: string;
    title: string;
    subtitle: string;
    basicTitle: string;
    basicDesc: string;
    basicPrice: string;
    intermediateTitle: string;
    intermediateDesc: string;
    intermediatePrice: string;
    premiumTitle: string;
    premiumDesc: string;
    premiumPrice: string;
    growthTitle: string;
    growthDesc: string;
    growthPrice: string;
    recommended: string;
    perMonth: string;
    selectBasic: string;
    selectIntermediate: string;
    selectPremium: string;
    selectGrowth: string;
    lgpdBadge?: string;
    lgpdTitle?: string;
    lgpdDesc?: string;
  };
  addons?: {
    badge: string;
    title: string;
    subtitle: string;
    extraUserTitle: string;
    extraUserDesc: string;
    extraUserPrice: string;
    extraWhatsappTitle: string;
    extraWhatsappDesc: string;
    extraWhatsappPrice: string;
    lpAddonTitle: string;
    lpAddonDesc: string;
    lpAddonPrice: string;
    trafficAddonTitle: string;
    trafficAddonDesc: string;
    trafficAddonPrice: string;
    addCta: string;
  };
  planFeatures: {
    basic: PlanFeatureList;
    intermediate: PlanFeatureList;
    premium: PlanFeatureList;
    growth: PlanFeatureList;
  };
  visualizer: {
    headerTitle: string;
    headerBadge: string;
    headerSubtitle: string;
    slaLabel: string;
    slaValue: string;
    accuracyLabel: string;
    sampleInputLabel: string;
    sampleInputValue: string;
    step1Title: string;
    step1Detail: string;
    step1Tag: string;
    step2Title: string;
    step2Detail: string;
    step2Tag: string;
    step3Title: string;
    step3Detail: string;
    step3Tag: string;
    step4Title: string;
    step4Detail: string;
    step4Tag: string;
  };
  funnel: {
    title: string;
    subtitle: string;
    roasBadge: string;
    stage1Label: string;
    stage1Count: string;
    stage1Badge: string;
    stage2Label: string;
    stage2Count: string;
    stage2Badge: string;
    stage3Label: string;
    stage3Count: string;
    stage3Badge: string;
    stage4Label: string;
    stage4Count: string;
    stage4Badge: string;
  };
  studio: {
    title: string;
    subtitle: string;
    themeLabel: string;
    generateBtn: string;
    generating: string;
    sequenceTitle: string;
    slidePrefix: string;
    brandLabel: string;
    s1Title: string;
    s1Subtitle: string;
    s1Tag: string;
    s2Title: string;
    s2Subtitle: string;
    s2Tag: string;
    s3Title: string;
    s3Subtitle: string;
    s3Tag: string;
    s4Title: string;
    s4Subtitle: string;
    s4Tag: string;
  };
  faq?: {
    badge: string;
    title: string;
    subtitle: string;
    q1: string;
    a1: string;
    q2: string;
    a2: string;
    q3: string;
    a3: string;
    q4: string;
    a4: string;
    q5: string;
    a5: string;
    q6: string;
    a6: string;
  };
  finalCta?: {
    title: string;
    subtitle: string;
    cta: string;
    trust: string;
  };
  copilot: {
    welcome: string;
    title: string;
    subtitle: string;
    placeholder: string;
    sending: string;
    errorConnection: string;
    closeSupport: string;
  };
  moat: {
    title: string;
    desc: string;
    badge: string;
  };
  footer: {
    rights: string;
    privacy?: string;
    terms?: string;
    experience?: string;
  };
  dashboard: {
    welcome: string;
    overview: string;
    crm?: string;
    analytics?: string;
    financial?: string;
    posts: string;
    landingPage?: string;
    ads: string;
    campaigns?: string;
    faq?: string;
    chat: string;
    settings: string;
    totalLeads: string;
    qualifiedLeads?: string;
    conversionRate: string;
    hoursSaved: string;
    revenueEstimated: string;
    recoveredRevenue?: string;
    completedAppointments?: string;
    botStatus?: string;
    connected?: string;
    slaResponse?: string;
    newAppointment?: string;
    recentAttendances?: string;
    lead?: string;
    channel?: string;
    qualificationStage?: string;
    dateTime?: string;
    action?: string;
    viewChat?: string;
    knowledgeLockin?: string;
    learnedFaqs?: string;
    objectionMining?: string;
    totalAnalyzed?: string;
    manageFaqs?: string;
    [key: string]: string | undefined;
  };
  chat: {
    activeSessions: string;
    leadDetails: string;
    statusQualifying: string;
    statusScheduling: string;
    statusConfirming: string;
    statusCompleted: string;
    statusEscalated: string;
    typeMessage: string;
    send: string;
    humanAgent?: string;
    [key: string]: string | undefined;
  };
  ads: {
    campaignTitle: string;
    generateButton: string;
    variations: string;
    metaCopy: string;
    googleCopy: string;
  };
  posts: {
    createPost: string;
    schedulePost: string;
    drafts: string;
    published: string;
  };
  [key: string]: unknown;
}

export const dictionaries: Record<SupportedLocale, TranslationDictionary> = {
  'pt-BR': {
    nav: {
      solutions: 'Como Funciona',
      features: 'Recursos',
      comparison: 'Comparativo',
      calculator: 'Calculadora ROI',
      testimonials: 'Depoimentos',
      plans: 'Planos & Preços',
      faq: 'Dúvidas',
      lgpd: 'Proteção LGPD',
      harness: 'Tecnologia',
      experience: 'Demonstração',
      login: 'Entrar',
      signup: 'Começar Agora',
    },
    hero: {
      badge: 'PLATAFORMA COMERCIAL #1 PARA QUEM VENDE COM ANÚNCIOS',
      titleLine1: 'Nunca mais perca um cliente por',
      titleGradient: 'demora no WhatsApp',
      titleLine2: '.',
      subtitle: 'O Zelo.AI atende seus leads de anúncios Meta em <10 segundos no WhatsApp e Instagram DM, qualifica o interesse real e faz agendamentos automáticos na sua agenda do Google Calendar.',
      ctaPrimary: 'Ativar Operação Comercial',
      ctaSecondary: 'Demonstração Interativa',
      bullet1: 'Resposta Comercial em <10s 24/7',
      bullet2: 'Qualificação Automática (Meta Lead Ads)',
      bullet3: 'Agendamento no Google Calendar',
      bullet4: 'Atribuição de ROI Real por Anúncio',
      rating: '4.9/5.0 por mais de 500 PMEs de serviços',
      metricsLeads: 'Leads Atendidos',
      metricsHours: 'Horas Economizadas',
      metricsSatisfaction: 'Satisfação dos Clientes',
    },
    problem: {
      badge: 'VOCÊ SE IDENTIFICA?',
      title: 'Toda empresa que anuncia online enfrenta isso',
      subtitle: 'O problema não é o anúncio. É o que acontece depois que o cliente manda mensagem.',
      pain1Title: 'Cliente mandou mensagem e ninguém respondeu',
      pain1Desc: 'Enquanto você está atendendo, operando ou dormindo, dezenas de pessoas mandam mensagem e não recebem resposta. Quando você vê, já foram para o concorrente.',
      pain2Title: 'Final de semana = dinheiro jogado fora',
      pain2Desc: 'Seus anúncios rodam sábado e domingo, mas não tem ninguém para responder. Mais de 70% das mensagens ficam sem retorno.',
      pain3Title: 'Horas perdidas negociando horário',
      pain3Desc: 'Vai e volta infinito para combinar dia e hora de uma consulta. Quando finalmente marca, 40% não aparecem.',
    },
    howItWorks: {
      badge: 'IMPLEMENTAÇÃO SEM COMPLEXIDADE',
      title: 'Como Funciona em 3 Passos Simples',
      subtitle: 'Em menos de 5 minutos sua empresa ativa um atendente comercial inteligente pronto para responder clientes e agendar reuniões 24h por dia.',
      step1Title: '1. Conecte o QR Code',
      step1Desc: 'Escaneie o QR Code do seu WhatsApp e conecte sua conta do Instagram em menos de 1 minuto sem precisar trocar seu número atual.',
      step2Title: '2. Ensine sobre seu Negócio',
      step2Desc: 'Cadastre seus produtos, serviços, tabela de preços e dúvidas frequentes. A IA aprende instantaneamente o tom de voz da sua marca.',
      step3Title: '3. Receba Agendamentos 24/7',
      step3Desc: 'O atendente responde em segundos, qualifica os compradores reais e faz agendamentos automáticos na sua agenda do Google Calendar.',
    },
    bento: {
      badge: 'RECURSOS INTELIGENTES',
      title: 'Estrutura Comercial Completa',
      subtitle: 'Esqueça robôs genéricos de árvore de opções. O Zelo combina memória contínua, agendamento de reuniões e reconexão ativa de vendas.',
      card1Badge: 'MEMÓRIA INTELIGENTE',
      card1Title: 'Memória Contínua do Cliente',
      card1Desc: 'O atendente inteligente guarda preferências passadas, orçamento consultado e dúvidas de cada contato para um atendimento personalizado — sem pedir as mesmas informações duas vezes.',
      card1SampleLead: 'Lead: Dra. Camila S. (Harmonização)',
      card1SampleBadge: 'Cliente Frequente',
      card1SampleText: 'Cliente prefere consultas presenciais às quintas após 18h. Já consultou harmonização facial em março.',
      card2Badge: 'CAPTURA INSTANTÂNEA',
      card2Title: 'Do anúncio à conversa em 5 segundos',
      card2Desc: 'Quando alguém preenche seu formulário no Instagram ou Facebook, a IA inicia a conversa no WhatsApp em menos de 5 segundos e já agenda a reunião na sua agenda.',
      card2FlowAd: 'Anúncio Meta',
      card2FlowBot: 'WhatsApp Bot',
      card2FlowCal: 'Google Calendar',
      card3Badge: 'RECONEXÃO ATIVA',
      card3Title: 'Recupera contatos que pararam de responder',
      card3Desc: 'Identifica leads que sumiram após pedir orçamento e envia abordagem personalizada de reativação sem parecer spam.',
      card3Metric: '+28% vendas recuperadas',
      card3MetricLabel: 'Recuperação Média:',
      card4Badge: 'RELATÓRIO SEMANAL',
      card4Title: 'Resumo de resultados direto no seu WhatsApp',
      card4Desc: 'Toda segunda-feira às 08:00 você recebe uma mensagem no WhatsApp com o total de leads atendidos, reuniões agendadas e faturamento estimado.',
      card4ReportTitle: '📊 Relatório Zelo.AI • Segunda 08:00',
      card4ReportStatus: 'STATUS: EXCELENTE',
      card4ReportText: 'Bom dia! Na semana passada foram atendidos 142 leads. Foram agendadas 34 reuniões presenciais e a receita estimada foi de +R$ 38.400,00.',
    },
    solutions: {
      badge: 'FUNCIONALIDADES',
      title: 'Soluções Integradas',
      subtitle: 'Tudo o que sua PME precisa para escalar atendimento e vendas.',
      card1Title: 'Agente WhatsApp 24/7',
      card1Desc: 'Qualifica leads, responde dúvidas com base de conhecimento e agenda consultas automaticamente.',
      card2Title: 'Geração de Anúncios',
      card2Desc: 'Crie copies de alta conversão para Meta Ads e Google Ads com um clique.',
      card3Title: 'Carrosséis Instagram',
      card3Desc: 'Postagens estratégicas geradas por IA respeitando a identidade visual da sua marca.',
    },
    comparison: {
      badge: 'COMPARAÇÃO',
      title: 'Jeito Zelo vs Tradicional',
      subtitle: 'Compare os custos e eficiência da IA autônoma em relação a atendimentos manuais e agências.',
      traditionalLabel: 'Atendimento Manual / Agência',
      traditionalBadge: 'Caro & Lento',
      trad1Title: 'Demora para responder',
      trad1Desc: 'Tempo médio de 45 minutos a 4 horas para a primeira resposta. O lead esfria e compra do concorrente.',
      trad2Title: 'Sem atendimento nos fins de semana',
      trad2Desc: 'Anúncios rodando sábado e domingo sem ninguém no WhatsApp. Mais de 70% dos leads são perdidos.',
      trad3Title: 'Custo alto com equipe',
      trad3Desc: 'Contratação de recepcionistas/SDRs, encargos trabalhistas e treinamento contínuo a cada troca de equipe.',
      trad4Title: 'Agendamento manual e lento',
      trad4Desc: 'Troca infinita de mensagens para achar horário. Mais de 40% de faltas sem lembretes automáticos.',
      tradResult: 'Resultado: 2% a 4% de conversão dos anúncios',
      zeloLabel: 'Atendimento com Zelo.AI',
      zeloBadge: '★ Recomendado',
      zelo1Title: 'Resposta em menos de 10 segundos',
      zelo1Desc: 'Atendimento instantâneo no WhatsApp e Instagram DM no momento de maior interesse do cliente.',
      zelo2Title: 'Operação 24h, 7 dias por semana',
      zelo2Desc: '94% de resolutividade autônoma sem intervenção humana. Madrugadas, feriados e fins de semana.',
      zelo3Title: 'Zero custo de contratação',
      zelo3Desc: 'IA treinada no tom de voz da sua marca que atende centenas de clientes simultaneamente sem encargos.',
      zelo4Title: 'Agendamento direto na sua agenda',
      zelo4Desc: 'Verifica horários livres em tempo real no Google Calendar e envia convite .ics com lembrete anti-falta.',
      zeloResult: 'Resultado: resposta em <10s e até 24% de conversão',
      zeloWay: 'Jeito Zelo.AI',
      traditionalWay: 'Atendimento Tradicional',
    },
    calculator: {
      badge: 'SIMULADOR DE IMPACTO COMERCIAL',
      title: 'Calcule o Faturamento Recuperado',
      subtitle: 'Mova o seletor com base no seu volume mensal de leads e descubra quantas reuniões extras o Zelo.AI agenda para o seu negócio.',
      leadsLabel: 'Leads recebidos por mês:',
      timeSaved: 'Horas salvas/mês:',
      moneySaved: 'Economia estimada:',
      meetingsLabel: 'Reuniões agendadas:',
      meetingsUnit: 'reuniões',
      cardTitle: 'Calculadora de ROI & Novas Vendas',
      cardSubtitle: 'Projeção auditada com base em atendimentos em <10s no WhatsApp',
      conversionRate: 'Taxa de Conversão: 24.2%',
    },
    testimonials: {
      badge: 'O QUE DIZEM NOSSOS CLIENTES',
      title: 'Resultados reais de empresas como a sua',
      subtitle: 'Veja como empresas de serviço estão economizando tempo e fechando mais clientes com o Zelo.',
      t1Name: 'Dra. Camila Souza',
      t1Role: 'Clínica de Estética • São Paulo',
      t1Quote: 'Antes eu perdia pelo menos 3 clientes por semana porque não conseguia responder rápido. Com o Zelo, minha agenda está sempre cheia e eu nem preciso ficar no celular.',
      t1Metric: '+34 agendamentos/mês',
      t2Name: 'Rafael Mendes',
      t2Role: 'Corretor de Imóveis • Belo Horizonte',
      t2Quote: 'Eu gastava 2 horas por dia respondendo as mesmas perguntas no WhatsApp. Agora a IA faz isso e eu foco em fechar negócio. Meu faturamento subiu 40% em 2 meses.',
      t2Metric: '+40% faturamento',
      t3Name: 'Ana Carolina Lima',
      t3Role: 'Salão de Beleza • Curitiba',
      t3Quote: 'Meus clientes adoram a rapidez. Eles mandam mensagem e em segundos já recebem os horários disponíveis. A taxa de falta caiu pela metade desde que comecei a usar.',
      t3Metric: '-50% faltas',
    },
    plans: {
      badge: 'PLANOS DE INVESTIMENTO SEM FIDELIDADE',
      title: 'Escolha a Solução Ideal para o Seu Negócio',
      subtitle: 'Aumente seu faturamento com atendimento imediato, automação de reuniões e criação de anúncios que trazem clientes reais.',
      basicTitle: 'Plano Basic',
      basicDesc: 'Atendimento Comercial 24/7 para não perder vendas por demora.',
      basicPrice: 'R$ 199',
      intermediateTitle: 'Intermediate',
      intermediateDesc: 'Máquina de Vendas & Anúncios para quem investe em tráfego.',
      intermediatePrice: 'R$ 399',
      premiumTitle: 'Premium Scale',
      premiumDesc: 'Infraestrutura & Brand Engine com tom de voz exclusivo.',
      premiumPrice: 'R$ 799',
      growthTitle: 'Growth Ads',
      growthDesc: 'Tráfego & Agências focados em anúncios sem robô de atendimento.',
      growthPrice: 'R$ 299',
      recommended: '★ RECOMENDADO',
      perMonth: '/mês',
      selectBasic: 'Começar no Basic (R$ 199)',
      selectIntermediate: 'Quero o Intermediate (R$ 399)',
      selectPremium: 'Escolher Premium (R$ 799)',
      selectGrowth: 'Assinar Growth Ads (R$ 299)',
      lgpdBadge: '100% SEGURO & CONFORME LGPD',
      lgpdTitle: 'Seus dados e contatos 100% protegidos',
      lgpdDesc: 'Ambiente 100% exclusivo e protegido para sua empresa, com total privacidade de dados e salvaguardas de IA.',
    },
    addons: {
      badge: 'RECURSOS EXTRAS OPCIONAIS',
      title: 'Turbine seu plano conforme sua equipe cresce',
      subtitle: 'Adicione operadores, linhas de WhatsApp ou páginas extras a qualquer momento com total flexibilidade.',
      extraUserTitle: 'Usuário / Vendedor Extra',
      extraUserDesc: 'Para equipes comerciais com múltiplos operadores simultâneos no painel.',
      extraUserPrice: '+R$ 49/mês',
      extraWhatsappTitle: '2º Chip WhatsApp Adicional',
      extraWhatsappDesc: 'Para empresas com mais de uma filial, unidade ou linha comercial.',
      extraWhatsappPrice: '+R$ 99/mês',
      lpAddonTitle: 'Página de Vendas Extra',
      lpAddonDesc: 'Crie novas landing pages dedicadas para lançamentos e novos serviços.',
      lpAddonPrice: '+R$ 99/mês',
      trafficAddonTitle: 'Rastreamento de Vendas Pro',
      trafficAddonDesc: 'Saiba o retorno exato gerado por cada anúncio para calcular seu lucro real.',
      trafficAddonPrice: '+R$ 99/mês',
      addCta: 'Adicionar no Checkout',
    },
    planFeatures: {
      basic: {
        audienceBadge: 'Negócios Locais & Autônomos',
        f1: 'Atendente no WhatsApp + Instagram (resposta em <10s)',
        f2: 'Responde dúvidas sobre serviços e preços 24/7',
        f3: 'Agendamento automático no Google Calendar',
        f4: 'Filtra compradores reais de curiosos',
        f5: '300 atendimentos de clientes/mês',
      },
      intermediate: {
        audienceBadge: 'Empresas em Expansão',
        f1: 'Tudo do Plano Basic incluso',
        f2: 'Captura instantânea de leads Meta Ads em <5s',
        f3: 'Criador de Posts & Carrosséis em 1 clique',
        f4: 'Gerador de textos para anúncios com IA',
        f5: 'Painel de ROI real por anúncio',
        f6: '1.500 atendimentos/mês (5x mais capacidade)',
      },
      premium: {
        audienceBadge: 'Empresas Alto Ticket & Clínicas',
        f1: 'Tudo do Plano Intermediate incluso',
        f2: 'Página de Vendas Exclusiva (/lp/sua-empresa)',
        f3: 'IA treinada com o tom de voz exato da empresa',
        f4: 'Gerente dedicado + Suporte prioritário em até 1h',
        f5: 'Atendimentos ilimitados (até 10.000 msgs/mês)',
      },
      growth: {
        audienceBadge: 'Agências & Gestores de Tráfego',
        f1: 'Gerador de anúncios e textos persuasivos (Meta/Google)',
        f2: 'Relatório de vendas e ROI por anúncio',
        f3: 'Estúdio de carrosséis para redes sociais',
        f4: 'Conecta com seu site ou landing page atual',
        f5: 'Rastreamento de vendas por anúncio para múltiplos clientes',
      },
    },
    visualizer: {
      headerTitle: 'Robô Zelo.AI em Ação',
      headerBadge: 'AO VIVO',
      headerSubtitle: 'Simulação de conversão imediata de visitante',
      slaLabel: 'Tempo de Resposta',
      slaValue: '<10s 24/7',
      accuracyLabel: 'Assertividade',
      sampleInputLabel: 'Entrada:',
      sampleInputValue: 'Olá! Preciso de um orçamento para a minha empresa e gostaria de agendar uma apresentação.',
      step1Title: 'Recepção Instantânea & Qualificação',
      step1Detail: 'Lead qualificado de Meta Lead Ads. Intenção de contratação comercial identificada.',
      step1Tag: '5 segundos',
      step2Title: 'Tiragem de Dúvidas & Apresentação',
      step2Detail: 'Valores, escopo e garantias explicados em tom humano e alinhado com a marca.',
      step2Tag: 'Instantâneo',
      step3Title: 'Agendamento no Google Calendar',
      step3Detail: 'Reserva automática confirmada no Google Calendar com convite .ics iCal.',
      step3Tag: 'Confirmado',
      step4Title: 'Lembrete Ativo & Confirmação',
      step4Detail: 'Lembrete enviado 2h antes no WhatsApp para evitar faltas e desmarcações.',
      step4Tag: 'Garantido',
    },
    funnel: {
      title: 'Funil Comercial de Alta Conversão ao Vivo',
      subtitle: 'Rastreamento do primeiro clique no anúncio até o dinheiro no seu caixa',
      roasBadge: 'ROAS Comercial: +840%',
      stage1Label: 'Visitantes / Anúncios',
      stage1Count: '1.420 Cliques',
      stage1Badge: 'Meta & Google Ads',
      stage2Label: 'Atendidos no WhatsApp',
      stage2Count: '1.180 Atendidos',
      stage2Badge: 'Resposta em 5s',
      stage3Label: 'Reuniões Agendadas',
      stage3Count: '412 Agendamentos',
      stage3Badge: 'Google Calendar Sync',
      stage4Label: 'Vendas Realizadas',
      stage4Count: 'R$ 384.000',
      stage4Badge: 'Retorno 12.4x ROI',
    },
    studio: {
      title: 'Estúdio Zelo.AI: Geração Automatizada de Anúncios e Conteúdo',
      subtitle: 'Crie peças de alto impacto visual para Instagram e anúncios com 1 clique',
      themeLabel: 'Tema:',
      generateBtn: 'Gerar com IA',
      generating: 'Gerando...',
      sequenceTitle: 'Sequência do Conteúdo Comercial',
      slidePrefix: 'Slide',
      brandLabel: 'Sua Marca',
      s1Title: 'Como Vender Mais Sem Aumentar a Equipe',
      s1Subtitle: 'Estratégias de automação comercial para empresas de alto ticket',
      s1Tag: 'Crescimento Comercial',
      s2Title: '01. Resposta Instantânea no WhatsApp',
      s2Subtitle: 'Atenda seus potenciais clientes nos primeiros 5 segundos e retenha a atenção',
      s2Tag: 'Retenção de Leads',
      s3Title: '02. Agendamento Automático 24/7',
      s3Subtitle: 'Sua agenda do Google Calendar preenchida com reuniões qualificadas',
      s3Tag: 'Mais Vendas',
      s4Title: '03. Anúncios & Conteúdo Visual',
      s4Subtitle: 'Carrosséis de alta conversão gerados em segundos pela IA',
      s4Tag: 'Alta Performance',
    },
    faq: {
      badge: 'PERGUNTAS FREQUENTES',
      title: 'Tire suas dúvidas antes de começar',
      subtitle: 'Respostas diretas para as perguntas mais comuns sobre o Zelo.AI.',
      q1: 'É difícil de configurar?',
      a1: 'Não. Você escaneia o QR Code do WhatsApp, cadastra seus serviços e preços, e em menos de 5 minutos já está funcionando. Não precisa de conhecimento técnico.',
      q2: 'Meus clientes vão perceber que é um robô?',
      a2: 'A IA do Zelo conversa de forma natural, no tom de voz da sua marca. Ela entende contexto, gírias, áudios e agenda consultas como uma recepcionista altamente treinada.',
      q3: 'Funciona para o meu tipo de negócio?',
      a3: 'Sim. O Zelo funciona para qualquer negócio de serviço que receba clientes pelo WhatsApp: clínicas, consultórios, salões, imobiliárias, escritórios, academias, pet shops e muito mais.',
      q4: 'Posso continuar atendendo manualmente quando quiser?',
      a4: 'Sim. O Zelo opera em modo híbrido. Você pode assumir qualquer conversa a qualquer momento, e a IA pausa automaticamente naquela conversa por 15 minutos ou até você digitar /fim.',
      q5: 'E se eu quiser cancelar?',
      a5: 'Sem fidelidade e sem multa. Você cancela quando quiser direto no painel, sem burocracia. Seus dados ficam disponíveis por 30 dias após o cancelamento.',
      q6: 'A IA vai substituir minha equipe?',
      a6: 'Não. O Zelo cuida do trabalho repetitivo — responder perguntas frequentes, confirmar horários, filtrar curiosos. Isso libera sua equipe para focar no atendimento presencial de alto valor que realmente fecha vendas.',
    },
    finalCta: {
      title: 'Seu próximo cliente está mandando mensagem agora. Quem vai responder?',
      subtitle: 'Configure em 5 minutos e nunca mais perca uma venda por demora no WhatsApp.',
      cta: 'Começar Agora — Sem Fidelidade',
      trust: 'Sem fidelidade · Configuração em 5 min · Suporte humano em português',
    },
    moat: {
      title: 'Total Segurança e Privacidade para seus Clientes (LGPD)',
      desc: 'Seus dados comerciais e contatos de clientes ficam 100% protegidos em ambiente criptografado exclusivo da sua empresa com limites e salvaguardas de IA.',
      badge: '100% SEGURO & PRIVACIDADE GARANTIDA',
    },
    footer: {
      rights: 'Plataforma de Automação Comercial Inteligente.',
      privacy: 'Política de Privacidade',
      terms: 'Termos de Uso',
      experience: 'Demonstração Interativa',
    },
    dashboard: {
      welcome: 'Bem-vindo ao Zelo.AI',
      overview: 'Visão Geral',
      crm: 'CRM & Funil',
      analytics: 'Análise de ROI',
      financial: 'Fiscal & Assinaturas',
      posts: 'Posts & Conteúdo',
      landingPage: 'Landing Page',
      ads: 'Tráfego & Ads',
      campaigns: 'Disparos em Massa',
      faq: 'Base de Conhecimento',
      chat: 'Histórico & Chat',
      settings: 'Configurações',
      totalLeads: 'Total de Leads',
      qualifiedLeads: 'Leads Qualificados',
      conversionRate: 'Taxa de Conversão',
      hoursSaved: 'Horas Economizadas',
      revenueEstimated: 'Receita Estimada',
      recoveredRevenue: 'Receita Recuperada',
      completedAppointments: 'Reuniões Agendadas',
      botStatus: 'Status do Robô',
      connected: 'WhatsApp Conectado',
      slaResponse: 'Tempo de Resposta: <10s 24/7',
      newAppointment: 'Novo Agendamento',
      recentAttendances: 'Atendimentos Recentes',
      lead: 'Lead',
      channel: 'Canal',
      qualificationStage: 'Etapa de Qualificação',
      dateTime: 'Data e Hora',
      action: 'Ação',
      viewChat: 'Ver Chat',
      knowledgeLockin: 'Base de Conhecimento',
      learnedFaqs: 'perguntas aprendidas',
      objectionMining: 'Dúvidas & Objeções Mais Frequentes',
      totalAnalyzed: 'Total analisado',
      manageFaqs: 'Gerenciar Base de Conhecimento →',
    },
    chat: {
      activeSessions: 'Sessões Ativas',
      leadDetails: 'Detalhes do Lead',
      statusQualifying: 'Qualificando',
      statusScheduling: 'Agendando',
      statusConfirming: 'Confirmando',
      statusCompleted: 'Agendado',
      statusEscalated: 'Atendente Humano',
      typeMessage: 'Digite uma mensagem...',
      send: 'Enviar',
      humanAgent: 'Atendente Humano',
    },
    ads: {
      campaignTitle: 'Gerador de Anúncios de Alta Conversão',
      generateButton: 'Gerar Anúncios com IA',
      variations: 'Variações Recomendadas',
      metaCopy: 'Copy Meta Ads (Instagram/Facebook)',
      googleCopy: 'Copy Google Search',
    },
    posts: {
      createPost: 'Criar Novo Post',
      schedulePost: 'Agendar Publicação',
      drafts: 'Rascunhos',
      published: 'Publicados',
    },
    copilot: {
      welcome: 'Olá! Sou o Zelo Copilot, assistente de suporte especializado do Zelo.AI. Como posso te ajudar hoje a configurar ou utilizar nossa plataforma?',
      title: 'Zelo Copilot',
      subtitle: 'Suporte Zelo.AI',
      placeholder: 'Digite suas dúvidas sobre o Zelo.AI...',
      sending: 'Consultando base de conhecimento do Zelo.AI...',
      errorConnection: 'Erro de conexão com o suporte. Por favor, tente novamente em alguns instantes.',
      closeSupport: 'Fechar Suporte',
    },
  },

  'en-US': {
    nav: {
      solutions: 'How it Works',
      features: 'Features',
      comparison: 'Why Zelo?',
      calculator: 'ROI Calculator',
      testimonials: 'Testimonials',
      plans: 'Pricing',
      faq: 'FAQ',
      lgpd: 'GDPR & Privacy',
      harness: 'Technology',
      experience: 'Live Demo',
      login: 'Sign In',
      signup: 'Get Started',
    },
    hero: {
      badge: '#1 COMMERCIAL PLATFORM FOR PAID ADVERTISERS',
      titleLine1: 'Never lose another customer to',
      titleGradient: 'slow WhatsApp replies',
      titleLine2: '.',
      subtitle: 'Zelo.AI engages your Meta & Google ad leads in <10 seconds on WhatsApp and Instagram DM, qualifies real buying intent, and books confirmed appointments directly in your Google Calendar.',
      ctaPrimary: 'Activate Commercial Ops',
      ctaSecondary: 'Interactive Demo',
      bullet1: '24/7 Commercial Reply in <10s',
      bullet2: 'Instant Meta Lead Ads Sync',
      bullet3: 'Automated Google Calendar Booking',
      bullet4: '1:1 Ad ROI Attribution',
      rating: '4.9/5.0 rated by over 500 service SMEs',
      metricsLeads: 'Leads Processed',
      metricsHours: 'Hours Saved',
      metricsSatisfaction: 'Customer Rating',
    },
    problem: {
      badge: 'DO YOU IDENTIFY WITH THIS?',
      title: 'Every business advertising online faces this reality',
      subtitle: 'The problem is not your ad campaign. It is what happens after the lead sends a message.',
      pain1Title: 'Prospect messaged and no one was there to reply',
      pain1Desc: 'While you are busy delivering, operating, or sleeping, dozens of inquiries go unanswered. By the time you notice, they have already booked with your competitor.',
      pain2Title: 'Weekends & nights = ad spend down the drain',
      pain2Desc: 'Your ads run Saturday and Sunday, but your sales desk is closed. Over 70% of off-hours inquiries turn completely cold.',
      pain3Title: 'Endless scheduling ping-pong & no-shows',
      pain3Desc: 'Exchanging 10+ messages just to agree on a day and time. Even after booking, over 40% fail to show up without automated reminder flows.',
    },
    howItWorks: {
      badge: 'FRICTIONLESS IMPLEMENTATION',
      title: 'How It Works in 3 Simple Steps',
      subtitle: 'In under 5 minutes, your company deploys a 24/7 autonomous commercial agent ready to qualify prospects and book meetings.',
      step1Title: '1. Connect via QR Code',
      step1Desc: 'Scan your WhatsApp QR code and link your Instagram account in under 1 minute without changing your current business number.',
      step2Title: '2. Teach Your Business Model',
      step2Desc: 'Upload your services, pricing catalog, and common questions. The AI instantly adopts your exact brand tone of voice.',
      step3Title: '3. Receive Bookings 24/7',
      step3Desc: 'The AI replies in seconds, filters out window shoppers, and books qualified meetings directly into your Google Calendar.',
    },
    bento: {
      badge: 'SMART CAPABILITIES',
      title: 'Engineered for Commercial Growth',
      subtitle: 'Ditch rigid option-tree chatbots. Zelo combines continuous memory, automated scheduling, and active win-back loops.',
      card1Badge: 'SMART MEMORY',
      card1Title: 'Continuous Customer Memory',
      card1Desc: 'The smart assistant remembers past preferences, requested quotes, and customer questions for tailored conversations — never asking the same info twice.',
      card1SampleLead: 'Lead: Dr. Rachel Stevens (Cosmetics)',
      card1SampleBadge: 'High Value Profile',
      card1SampleText: 'Prefers in-person consultations on Thursdays after 6pm. Inquired about full facial contouring in March.',
      card2Badge: 'INSTANT CAPTURE',
      card2Title: 'From ad click to conversation in 5s',
      card2Desc: 'The moment a prospect completes your Instagram or Facebook lead form, the AI starts the WhatsApp conversation in under 5 seconds and schedules the meeting.',
      card2FlowAd: 'Meta Ad Form',
      card2FlowBot: 'WhatsApp AI',
      card2FlowCal: 'Google Calendar',
      card3Badge: 'ACTIVE RE-ENGAGEMENT',
      card3Title: 'Autonomous Win-Back Campaign',
      card3Desc: 'Identifies stalled leads that stopped replying and dispatches personalized, non-spam follow-ups to reopen the conversation.',
      card3Metric: '+28% recovered revenue',
      card3MetricLabel: 'Average Recovery:',
      card4Badge: 'EXECUTIVE REPORT',
      card4Title: 'Weekly ROI digest directly on WhatsApp',
      card4Desc: 'Every Monday at 08:00 AM, receive a clear executive recap on WhatsApp detailing total leads served, confirmed meetings, and projected pipeline revenue.',
      card4ReportTitle: '📊 Zelo.AI Digest • Monday 08:00',
      card4ReportStatus: 'STATUS: EXCELLENT',
      card4ReportText: 'Good morning! Last week, 142 leads were qualified. 34 in-person appointments were booked with estimated pipeline value of +$38,400.00.',
    },
    solutions: {
      badge: 'CAPABILITIES',
      title: 'Integrated Growth Engine',
      subtitle: 'Everything your business needs to scale customer operations and booking volume.',
      card1Title: '24/7 WhatsApp & IG Agent',
      card1Desc: 'Qualifies leads, answers complex FAQs, and books appointments autonomously.',
      card2Title: 'AI Ad Copy Studio',
      card2Desc: 'Generate high-converting Meta and Google Ads copy in one click tailored to your brand.',
      card3Title: 'Instagram Carousels',
      card3Desc: 'Strategic visual slide decks crafted by AI matching your exact brand design identity.',
    },
    comparison: {
      badge: 'COMPARISON',
      title: 'The Zelo Way vs. Traditional Way',
      subtitle: 'Compare speed, overhead, and conversion rates between autonomous AI and manual setups.',
      traditionalLabel: 'Manual Staff / Agency',
      traditionalBadge: 'Slow & Expensive',
      trad1Title: 'Slow response times',
      trad1Desc: 'Average response time of 45 mins to 4 hours. Prospects go cold and book with competitors.',
      trad2Title: 'Zero weekend coverage',
      trad2Desc: 'Ads running Saturday and Sunday with no one answering. Over 70% of weekend leads are wasted.',
      trad3Title: 'Heavy payroll & turnover',
      trad3Desc: 'Hiring shift SDRs, employment taxes, and continuous retraining with every team change.',
      trad4Title: 'Messy manual booking',
      trad4Desc: 'Endless back-and-forth messages. Over 40% no-show rate without automated calendar sync.',
      tradResult: 'Result: 2% to 4% ad conversion',
      zeloLabel: 'Autonomous Zelo.AI',
      zeloBadge: '★ Recommended',
      zelo1Title: 'Response in under 10 seconds',
      zelo1Desc: 'Instant commercial response on WhatsApp and Instagram at peak buyer intent.',
      zelo2Title: '24/7/365 uninterrupted operations',
      zelo2Desc: '94% autonomous resolution rate without human intervention. Nights, holidays, and weekends.',
      zelo3Title: 'Zero hiring overhead',
      zelo3Desc: 'AI trained on your exact brand voice serving hundreds of inquiries concurrently without payroll.',
      zelo4Title: 'Direct Google Calendar booking',
      zelo4Desc: 'Live calendar availability checks with automatic .ics invites and SMS/WhatsApp reminder flows.',
      zeloResult: 'Result: <10s response and up to 24% conversion',
      zeloWay: 'The Zelo.AI Way',
      traditionalWay: 'Traditional Agency',
    },
    calculator: {
      badge: 'COMMERCIAL IMPACT SIMULATOR',
      title: 'Calculate Your Recovered Revenue',
      subtitle: 'Adjust the slider according to your monthly lead volume and see how many extra meetings Zelo.AI books for your business.',
      leadsLabel: 'Monthly leads received:',
      timeSaved: 'Hours saved/mo:',
      moneySaved: 'Estimated profit impact:',
      meetingsLabel: 'Meetings booked:',
      meetingsUnit: 'meetings',
      cardTitle: 'ROI & Revenue Growth Simulator',
      cardSubtitle: 'Audited model based on <10s instant WhatsApp engagement',
      conversionRate: 'Conversion Rate: 24.2%',
    },
    testimonials: {
      badge: 'WHAT OUR CLIENTS SAY',
      title: 'Real results from growing businesses like yours',
      subtitle: 'Discover how service businesses save time and close more high-ticket clients with Zelo.',
      t1Name: 'Dr. Camila Souza',
      t1Role: 'Aesthetic Clinic Owner • São Paulo',
      t1Quote: 'I used to lose at least 3 high-ticket clients every week because I could not reply while in surgery. With Zelo, my calendar is consistently full and I never have to check my phone during procedures.',
      t1Metric: '+34 bookings/mo',
      t2Name: 'Rafael Mendes',
      t2Role: 'Commercial Real Estate Broker • Belo Horizonte',
      t2Quote: 'I spent 2 hours every day replying to the exact same pricing questions on WhatsApp. Now Zelo qualifies the buyer and I only step in to close the deal. Revenue jumped 40% in 60 days.',
      t2Metric: '+40% revenue',
      t3Name: 'Ana Carolina Lima',
      t3Role: 'Beauty & Wellness Studio • Curitiba',
      t3Quote: 'Our clients love the instant reply. They message after hours and receive open calendar slots within 5 seconds. Our no-show rate dropped by half.',
      t3Metric: '-50% no-shows',
    },
    plans: {
      badge: 'TRANSPARENT PRICING • NO LOCK-IN',
      title: 'Choose the Right Engine for Your Growth',
      subtitle: 'Accelerate revenue with instant lead engagement, automated bookings, and high-converting ad copy.',
      basicTitle: 'Basic Plan',
      basicDesc: '24/7 Commercial Support to eliminate lead leakage and delay.',
      basicPrice: '$ 39',
      intermediateTitle: 'Intermediate',
      intermediateDesc: 'Sales & Ads Engine for businesses actively investing in paid traffic.',
      intermediatePrice: '$ 79',
      premiumTitle: 'Premium Scale',
      premiumDesc: 'Full Enterprise Infrastructure & Custom Brand Voice Engine.',
      premiumPrice: '$ 159',
      growthTitle: 'Growth Ads',
      growthDesc: 'For performance agencies focused on ad generation without chatbot.',
      growthPrice: '$ 59',
      recommended: '★ RECOMMENDED',
      perMonth: '/mo',
      selectBasic: 'Start Basic ($ 39)',
      selectIntermediate: 'Get Intermediate ($ 79)',
      selectPremium: 'Choose Premium ($ 159)',
      selectGrowth: 'Subscribe Growth Ads ($ 59)',
      lgpdBadge: '100% GDPR & PRIVACY COMPLIANT',
      lgpdTitle: 'Your company data and contacts 100% protected',
      lgpdDesc: '100% private and protected environment for your business, ensuring total data privacy and ethical AI safeguards.',
    },
    addons: {
      badge: 'OPTIONAL EXTRA MODULES',
      title: 'Power up your setup as your business scales',
      subtitle: 'Add extra team seats, WhatsApp business numbers, or landing pages at any time.',
      extraUserTitle: 'Additional Team Seat / Operator',
      extraUserDesc: 'For sales teams with multiple simultaneous operators managing leads.',
      extraUserPrice: '+$10/mo',
      extraWhatsappTitle: 'Additional WhatsApp Line',
      extraWhatsappDesc: 'For companies managing multiple physical branches or commercial numbers.',
      extraWhatsappPrice: '+$20/mo',
      lpAddonTitle: 'Dedicated Sales Landing Page',
      lpAddonDesc: 'Deploy high-converting landing pages for new service offers and campaigns.',
      lpAddonPrice: '+$20/mo',
      trafficAddonTitle: 'Sales Tracking per Ad Creative',
      trafficAddonDesc: 'Track exact revenue and bookings generated per ad creative in real-time.',
      trafficAddonPrice: '+$20/mo',
      addCta: 'Add in Checkout',
    },
    planFeatures: {
      basic: {
        audienceBadge: 'Local Businesses & Solopreneurs',
        f1: 'WhatsApp + Instagram AI Attendant (<10s reply)',
        f2: '24/7 FAQ resolution on services and pricing',
        f3: 'Automated Google Calendar appointment booking',
        f4: 'Filters real buyers from window shoppers',
        f5: '300 customer sessions/month',
      },
      intermediate: {
        audienceBadge: 'Scaling Service Companies',
        f1: 'Everything in Basic Plan included',
        f2: 'Instant Meta Lead Ads capture in <5s',
        f3: '1-click Carousel & Social Post Creator',
        f4: 'AI Copywriting engine for Meta & Google Ads',
        f5: '1:1 Ad ROI Attribution Dashboard',
        f6: '1,500 customer sessions/mo (5x capacity)',
      },
      premium: {
        audienceBadge: 'High-Ticket Brands & Clinics',
        f1: 'Everything in Intermediate Plan included',
        f2: 'Dedicated Landing Page (/lp/your-brand)',
        f3: 'AI trained on your exact brand voice (Brand Engine)',
        f4: 'Dedicated Account Manager + 1-hour priority support',
        f5: 'Unlimited sessions (fair use up to 10,000 msgs/mo)',
      },
      growth: {
        audienceBadge: 'Agencies & Media Buyers',
        f1: 'High-converting ad copy generator (Meta/Google)',
        f2: 'Ad ROI and revenue attribution reports',
        f3: 'Social media carousel & banner studio',
        f4: 'Connects to your existing site or landing page',
        f5: 'Sales tracking per ad for multiple client accounts',
      },
    },
    visualizer: {
      headerTitle: 'Zelo.AI Engine in Action',
      headerBadge: 'LIVE',
      headerSubtitle: 'Real-time prospective buyer conversion simulation',
      slaLabel: 'Response Time',
      slaValue: '<10s 24/7',
      accuracyLabel: 'Intent Accuracy',
      sampleInputLabel: 'Inquiry:',
      sampleInputValue: 'Hi! I need a quote for our commercial office and would like to book a presentation call.',
      step1Title: 'Instant Reception & Qualification',
      step1Detail: 'Meta Lead Ads prospect qualified. Commercial intent and buying power identified.',
      step1Tag: '5 seconds',
      step2Title: 'Consultative FAQ & Presentation',
      step2Detail: 'Pricing, scope, and guarantees explained in humanized brand tone.',
      step2Tag: 'Instant',
      step3Title: 'Google Calendar Scheduling',
      step3Detail: 'Confirmed booking in Google Calendar with native .ics iCal invitation.',
      step3Tag: 'Confirmed',
      step4Title: 'Active Reminder & Confirmation',
      step4Detail: 'Automated 2-hour WhatsApp reminder dispatched to prevent missed appointments.',
      step4Tag: 'Guaranteed',
    },
    funnel: {
      title: 'Live High-Conversion Attribution Funnel',
      subtitle: 'Tracking from the first ad click to money in your bank account',
      roasBadge: 'Commercial ROAS: +840%',
      stage1Label: 'Ad Visitors / Clicks',
      stage1Count: '1,420 Clicks',
      stage1Badge: 'Meta & Google Ads',
      stage2Label: 'Engaged on WhatsApp',
      stage2Count: '1,180 Engaged',
      stage2Badge: '5s Instant Reply',
      stage3Label: 'Confirmed Appointments',
      stage3Count: '412 Booked',
      stage3Badge: 'Google Calendar Sync',
      stage4Label: 'Closed Revenue',
      stage4Count: '$ 76,800',
      stage4Badge: '12.4x ROI Return',
    },
    studio: {
      title: 'Zelo.AI Studio: Automated Visuals & Copywriting',
      subtitle: 'Generate high-converting social carousels and ad creatives in 1 click',
      themeLabel: 'Theme:',
      generateBtn: 'Generate with AI',
      generating: 'Generating...',
      sequenceTitle: 'Commercial Content Flow',
      slidePrefix: 'Slide',
      brandLabel: 'Your Brand',
      s1Title: 'How to Scale Sales Without Expanding Headcount',
      s1Subtitle: 'Commercial automation playbooks for high-ticket service firms',
      s1Tag: 'Commercial Growth',
      s2Title: '01. Instant WhatsApp Engagement',
      s2Subtitle: 'Engage incoming prospects within 5 seconds to lock in buyer attention',
      s2Tag: 'Lead Retention',
      s3Title: '02. 24/7 Automated Scheduling',
      s3Subtitle: 'Keep your Google Calendar filled with pre-qualified decision makers',
      s3Tag: 'More Sales',
      s4Title: '03. Visual Ads & Social Assets',
      s4Subtitle: 'High-converting slide decks generated in seconds by AI',
      s4Tag: 'High Performance',
    },
    faq: {
      badge: 'FREQUENTLY ASKED QUESTIONS',
      title: 'Everything you need to know before starting',
      subtitle: 'Direct answers to the most common questions about Zelo.AI.',
      q1: 'Is it difficult to configure?',
      a1: 'Not at all. You scan the WhatsApp QR Code, input your services and pricing, and you are live in under 5 minutes. No technical background required.',
      q2: 'Will my clients realize it is a robot?',
      a2: 'Zelo conversations feel completely natural and match your brand voice. It understands audio voice notes, colloquial language, and answers specific questions like a trained senior receptionist.',
      q3: 'Does it work for my specific industry?',
      a3: 'Yes. Zelo is tailored for service businesses that rely on WhatsApp and booked consultations: clinics, medical practices, law firms, real estate, salons, gyms, agencies, and consultancies.',
      q4: 'Can my human team take over a conversation?',
      a4: 'Yes. Zelo features seamless hybrid handover. The moment you or your staff type in WhatsApp, the AI pauses for 15 minutes or until you type /fim.',
      q5: 'What happens if I want to cancel?',
      a5: 'Zero contracts and zero cancellation penalties. You can cancel at any time directly in your dashboard with one click. Your data remains exportable for 30 days.',
      q6: 'Will AI replace my existing team?',
      a6: 'No. Zelo takes over repetitive busywork — answering FAQs, confirming time slots, and filtering tire-kickers. This empowers your staff to focus on high-touch closing and service delivery.',
    },
    finalCta: {
      title: 'Your next client is sending a message right now. Who is going to answer?',
      subtitle: 'Set up in 5 minutes and never lose another high-ticket sale to a delayed reply.',
      cta: 'Get Started Now — No Lock-in',
      trust: 'No lock-in · 5 min setup · Human support in English',
    },
    moat: {
      title: 'Enterprise Security & GDPR Privacy Protection',
      desc: 'Your business intelligence and customer records remain 100% encrypted in an isolated environment with AI guardrails.',
      badge: '100% GDPR COMPLIANT',
    },
    footer: {
      rights: 'Intelligent Commercial Growth & Automation Platform.',
      privacy: 'Privacy Policy',
      terms: 'Terms of Service',
      experience: 'Interactive Demo',
    },
    dashboard: {
      welcome: 'Welcome to Zelo.AI',
      overview: 'Overview',
      crm: 'CRM & Funnel',
      analytics: 'ROI Analytics',
      financial: 'Billing & Subscriptions',
      posts: 'Posts & Studio',
      landingPage: 'Landing Page',
      ads: 'Traffic & Ads',
      campaigns: 'Broadcast Campaigns',
      faq: 'Knowledge Base',
      chat: 'Chat & History',
      settings: 'Settings',
      totalLeads: 'Total Leads',
      qualifiedLeads: 'Qualified Leads',
      conversionRate: 'Conversion Rate',
      hoursSaved: 'Hours Saved',
      revenueEstimated: 'Estimated Revenue',
      recoveredRevenue: 'Recovered Revenue',
      completedAppointments: 'Booked Meetings',
      botStatus: 'Bot Status',
      connected: 'WhatsApp Connected',
      slaResponse: 'Response Time: <10s 24/7',
      newAppointment: 'New Appointment',
      recentAttendances: 'Recent Interactions',
      lead: 'Lead',
      channel: 'Channel',
      qualificationStage: 'Qualification Stage',
      dateTime: 'Date & Time',
      action: 'Action',
      viewChat: 'View Chat',
      knowledgeLockin: 'Knowledge Base',
      learnedFaqs: 'learned questions',
      objectionMining: 'Common Questions & Objections',
      totalAnalyzed: 'Total analyzed',
      manageFaqs: 'Manage Knowledge Base →',
    },
    chat: {
      activeSessions: 'Active Sessions',
      leadDetails: 'Lead Details',
      statusQualifying: 'Qualifying',
      statusScheduling: 'Scheduling',
      statusConfirming: 'Confirming',
      statusCompleted: 'Booked',
      statusEscalated: 'Human Agent',
      typeMessage: 'Type a message...',
      send: 'Send',
      humanAgent: 'Human Attendant',
    },
    ads: {
      campaignTitle: 'High-Converting Ad Copy Generator',
      generateButton: 'Generate AI Copy',
      variations: 'Recommended Angles',
      metaCopy: 'Meta Ads Copy (Instagram/Facebook)',
      googleCopy: 'Google Search Copy',
    },
    posts: {
      createPost: 'Create New Post',
      schedulePost: 'Schedule Post',
      drafts: 'Drafts',
      published: 'Published',
    },
    copilot: {
      welcome: 'Hello! I am Zelo Copilot, your specialized Zelo.AI support assistant. How can I assist you with platform setup or automations today?',
      title: 'Zelo Copilot',
      subtitle: 'Zelo.AI Support',
      placeholder: 'Ask anything about Zelo.AI...',
      sending: 'Consulting Zelo.AI knowledge base...',
      errorConnection: 'Connection error with support assistant. Please try again shortly.',
      closeSupport: 'Close Support',
    },
  },

  'es-ES': {
    nav: {
      solutions: 'Cómo Funciona',
      features: 'Recursos',
      comparison: 'Comparativa',
      calculator: 'Calculadora ROI',
      testimonials: 'Testimonios',
      plans: 'Planes y Precios',
      faq: 'Preguntas',
      lgpd: 'Protección RGPD',
      harness: 'Tecnología',
      experience: 'Demostración',
      login: 'Iniciar Sesión',
      signup: 'Empezar Ahora',
    },
    hero: {
      badge: 'PLATAFORMA COMERCIAL #1 PARA NEGOCIOS QUE ANUNCIAN',
      titleLine1: 'Deja de perder ventas por',
      titleGradient: 'demora en WhatsApp',
      titleLine2: '.',
      subtitle: 'Zelo.AI atiende a los prospectos de tus anuncios de Meta en <10 segundos por WhatsApp e Instagram DM, cualifica el interés real y agenda citas automáticamente en tu calendario.',
      ctaPrimary: 'Activar Operación Comercial',
      ctaSecondary: 'Demostración Interactiva',
      bullet1: 'Respuesta Comercial en <10s 24/7',
      bullet2: 'Cualificación Automática (Meta Ads)',
      bullet3: 'Agendamiento en Google Calendar',
      bullet4: 'Atribución de ROI Real por Anuncio',
      rating: '4,9/5,0 valorado por más de 500 pymes de servicios',
      metricsLeads: 'Prospectos Atendidos',
      metricsHours: 'Horas Ahorradas',
      metricsSatisfaction: 'Satisfacción de Clientes',
    },
    problem: {
      badge: '¿TE IDENTIFICAS?',
      title: 'Toda empresa que anuncia online se enfrenta a esto',
      subtitle: 'El problema no es el anuncio. Es lo que ocurre después de que el cliente envía un mensaje.',
      pain1Title: 'El cliente envió un mensaje y nadie respondió',
      pain1Desc: 'Mientras estás atendiendo, operando o descansando, decenas de personas envían mensajes y no reciben respuesta. Para cuando lo ves, ya se han ido con la competencia.',
      pain2Title: 'Fines de semana = presupuesto tirado a la basura',
      pain2Desc: 'Tus anuncios se muestran sábado y domingo, pero no hay nadie para responder. Más del 70% de los mensajes se quedan sin atender.',
      pain3Title: 'Horas perdidas negociando horarios',
      pain3Desc: 'Un ir y venir infinito de mensajes para cuadrar día y hora de una consulta. Cuando por fin se reserva, el 40% no se presenta sin recordatorios.',
    },
    howItWorks: {
      badge: 'SIN COMPLICACIONES TÉCNICAS',
      title: 'Cómo Funciona en 3 Pasos Rápidos',
      subtitle: 'En menos de 5 minutos tu negocio activa un agente comercial inteligente listo para atender clientes y agendar citas 24 horas al día.',
      step1Title: '1. Conecta el Código QR',
      step1Desc: 'Escanea el código QR de WhatsApp y vincula tu cuenta de Instagram en menos de 1 minuto sin cambiar tu número de teléfono actual.',
      step2Title: '2. Enseña sobre tu Negocio',
      step2Desc: 'Registra tus servicios, tarifas y dudas frecuentes. La IA aprende al instante el tono de voz exacto de tu marca.',
      step3Title: '3. Recibe Citas 24/7',
      step3Desc: 'El agente responde en segundos, filtra compradores cualificados y agenda citas directamente en tu Google Calendar.',
    },
    bento: {
      badge: 'RECURSOS INTELIGENTES',
      title: 'Estructura Comercial Completa',
      subtitle: 'Olvídate de los bots rígidos de opciones numéricas. Zelo combina memoria continua, agendamiento de reuniones y reactivación de ventas.',
      card1Badge: 'MEMORIA INTELIGENTE',
      card1Title: 'Memoria Continua del Cliente',
      card1Desc: 'El asistente inteligente recuerda preferencias pasadas, presupuestos solicitados y dudas de cada contacto para una atención personalizada — sin repetir las mismas preguntas.',
      card1SampleLead: 'Lead: Dra. Camila S. (Estética)',
      card1SampleBadge: 'Cliente de Alto Valor',
      card1SampleText: 'Prefiere consultas presenciales los jueves después de las 18:00. Consultó armonización facial en marzo.',
      card2Badge: 'CAPTURA INMEDIATA',
      card2Title: 'Del anuncio a la conversación en 5 segundos',
      card2Desc: 'En cuanto un prospecto completa tu formulario en Instagram o Facebook, la IA inicia la conversación en WhatsApp y agenda la cita en tu calendario.',
      card2FlowAd: 'Anuncio Meta',
      card2FlowBot: 'Bot WhatsApp',
      card2FlowCal: 'Google Calendar',
      card3Badge: 'REACTIVACIÓN ACTIVA',
      card3Title: 'Recupera contactos que dejaron de responder',
      card3Desc: 'Identifica a los clientes que desaparecieron tras pedir información y envía mensajes persuasivos para retomar la venta sin resultar invasivo.',
      card3Metric: '+28% ventas recuperadas',
      card3MetricLabel: 'Recuperación Media:',
      card4Badge: 'INFORME SEMANAL',
      card4Title: 'Resumen ejecutivo directo en tu WhatsApp',
      card4Desc: 'Cada lunes a las 08:00 recibes un informe en WhatsApp con el total de prospectos atendidos, citas confirmadas e ingresos proyectados.',
      card4ReportTitle: '📊 Informe Zelo.AI • Lunes 08:00',
      card4ReportStatus: 'ESTADO: EXCELENTE',
      card4ReportText: '¡Buenos días! La semana pasada se atendieron 142 prospectos. Se agendaron 34 citas presenciales con un valor estimado de +38.400 €.',
    },
    solutions: {
      badge: 'SOLUCIONES',
      title: 'Plataforma Comercial Integrada',
      subtitle: 'Todo lo que tu pyme necesita para escalar atención, citas y facturación.',
      card1Title: 'Agente WhatsApp 24/7',
      card1Desc: 'Cualifica prospectos, responde dudas complejas y agenda citas automáticamente.',
      card2Title: 'Generador de Anuncios',
      card2Desc: 'Crea textos de alta conversión para Meta Ads e Google Ads con un solo clic.',
      card3Title: 'Carruseles para Instagram',
      card3Desc: 'Publicaciones visuales de alto impacto diseñadas con IA siguiendo tu identidad de marca.',
    },
    comparison: {
      badge: 'COMPARATIVA',
      title: 'Método Zelo vs. Método Tradicional',
      subtitle: 'Compara costes, rapidez y eficacia entre la IA autónoma y la gestión manual.',
      traditionalLabel: 'Atención Manual / Agencia',
      traditionalBadge: 'Caro y Lento',
      trad1Title: 'Demora en la respuesta',
      trad1Desc: 'Tiempo medio de 45 minutos a 4 horas para responder. El cliente pierde el interés y acude a otro negocio.',
      trad2Title: 'Sin cobertura en fines de semana',
      trad2Desc: 'Anuncios activos sábado y domingo sin nadie al teléfono. Más del 70% de los contactos se pierden.',
      trad3Title: 'Costes fijos de personal',
      trad3Desc: 'Salarios, cargas sociales y formación continua ante la rotación constante de recepcionistas.',
      trad4Title: 'Agendamiento lento y ausencias',
      trad4Desc: 'Interminables mensajes para acordar una hora. Más de un 40% de ausencias sin recordatorios automáticos.',
      tradResult: 'Resultado: 2% a 4% de conversión de anuncios',
      zeloLabel: 'Atención con Zelo.AI',
      zeloBadge: '★ Recomendado',
      zelo1Title: 'Respuesta en menos de 10 segundos',
      zelo1Desc: 'Atención inmediata en WhatsApp e Instagram DM en el momento álgido del interés del cliente.',
      zelo2Title: 'Operación 24/7 los 365 días',
      zelo2Desc: '94% de resolución autónoma sin intervención humana. Noches, festivos y fines de semana.',
      zelo3Title: 'Cero costes de contratación',
      zelo3Desc: 'IA entrenada en tu tono de marca que atiende a cientos de clientes a la vez sin nóminas.',
      zelo4Title: 'Citas directas en tu calendario',
      zelo4Desc: 'Comprueba huecos libres en tiempo real y envía invitaciones .ics con recordatorios automáticos.',
      zeloResult: 'Resultado: respuesta en <10s y hasta 24% de conversión',
      zeloWay: 'El Método Zelo.AI',
      traditionalWay: 'Atención Tradicional',
    },
    calculator: {
      badge: 'SIMULADOR DE IMPACTO COMERCIAL',
      title: 'Calcula tu Facturación Recuperada',
      subtitle: 'Ajusta el volumen mensual de prospectos de tu negocio y descubre cuántas citas extra agenda Zelo.AI para ti.',
      leadsLabel: 'Prospectos recibidos al mes:',
      timeSaved: 'Horas ahorradas/mes:',
      moneySaved: 'Ahorro e impacto estimado:',
      meetingsLabel: 'Citas agendadas:',
      meetingsUnit: 'citas',
      cardTitle: 'Calculadora de ROI y Nuevas Ventas',
      cardSubtitle: 'Proyección auditada basada en respuestas en <10s en WhatsApp',
      conversionRate: 'Tasa de Conversión: 24,2%',
    },
    testimonials: {
      badge: 'TESTIMONIOS REALES',
      title: 'Resultados demostrados en empresas como la tuya',
      subtitle: 'Comprueba cómo clínicas y empresas de servicios ahorran tiempo y captan más clientes con Zelo.',
      t1Name: 'Dra. Camila Souza',
      t1Role: 'Clínica de Medicina Estética • Madrid',
      t1Quote: 'Antes perdía al menos 3 clientes por semana porque no podía responder al instante mientras estaba en consulta. Con Zelo mi agenda está completa y no tengo que estar pendiente del móvil.',
      t1Metric: '+34 citas/mes',
      t2Name: 'Rafael Mendes',
      t2Role: 'Agente Inmobiliario • Barcelona',
      t2Quote: 'Pasaba 2 horas al día respondiendo a las mismas dudas en WhatsApp. Ahora la IA cualifica al comprador y yo me centro en cerrar ventas. La facturación subió un 40% en 60 días.',
      t2Metric: '+40% facturación',
      t3Name: 'Ana Carolina Lima',
      t3Role: 'Centro de Belleza • Valencia',
      t3Quote: 'A los clientes les encanta la rapidez. Escriben a cualquier hora y en 5 segundos tienen los huecos libres disponibles. La tasa de no asistencia se redujo a la mitad.',
      t3Metric: '-50% ausencias',
    },
    plans: {
      badge: 'PLANES TRANSPARENTES SIN PERMANENCIA',
      title: 'Elige la Solución Ideal para tu Negocio',
      subtitle: 'Multiplica tus ventas con respuestas inmediatas, reservas automáticas y textos para anuncios de alta eficacia.',
      basicTitle: 'Plan Basic',
      basicDesc: 'Atención Comercial 24/7 para no perder ventas por demoras.',
      basicPrice: '39 €',
      intermediateTitle: 'Intermediate',
      intermediateDesc: 'Motor de Ventas y Anuncios para pymes que invierten en publicidad.',
      intermediatePrice: '79 €',
      premiumTitle: 'Premium Scale',
      premiumDesc: 'Infraestructura completa y Brand Engine con tu tono de marca.',
      premiumPrice: '159 €',
      growthTitle: 'Growth Ads',
      growthDesc: 'Para agencias de marketing enfocadas en anuncios sin asistente de chat.',
      growthPrice: '59 €',
      recommended: '★ RECOMENDADO',
      perMonth: '/mes',
      selectBasic: 'Empezar en Basic (39 €)',
      selectIntermediate: 'Elegir Intermediate (79 €)',
      selectPremium: 'Seleccionar Premium (159 €)',
      selectGrowth: 'Contratar Growth Ads (59 €)',
      lgpdBadge: '100% CONFORME RGPD',
      lgpdTitle: 'Tus datos y contactos 100% protegidos',
      lgpdDesc: 'Entorno 100% exclusivo y protegido para tu empresa, garantizando total privacidad de datos y salvaguardas de IA.',
    },
    addons: {
      badge: 'MÓDULOS EXTRAS OPCIONALES',
      title: 'Potencia tu plan a medida que crece tu equipo',
      subtitle: 'Añade operadores adicionales, líneas de WhatsApp o páginas de venta en cualquier momento.',
      extraUserTitle: 'Usuario / Vendedor Extra',
      extraUserDesc: 'Para equipos de venta con múltiples operadores simultáneos.',
      extraUserPrice: '+10 €/mes',
      extraWhatsappTitle: 'Línea de WhatsApp Adicional',
      extraWhatsappDesc: 'Para empresas con más de una sede, filial o número comercial.',
      extraWhatsappPrice: '+20 €/mes',
      lpAddonTitle: 'Página de Ventas Adicional',
      lpAddonDesc: 'Crea páginas de aterrizaje dedicadas para nuevos lanzamientos o servicios.',
      lpAddonPrice: '+20 €/mes',
      trafficAddonTitle: 'Rastreo de Ventas por Anuncio Pro',
      trafficAddonDesc: 'Conoce exactamente el retorno generado por cada anuncio publicitario.',
      trafficAddonPrice: '+20 €/mes',
      addCta: 'Añadir en Checkout',
    },
    planFeatures: {
      basic: {
        audienceBadge: 'Autónomos y Negocios Locales',
        f1: 'Asistente en WhatsApp e Instagram (respuesta en <10s)',
        f2: 'Responde dudas de servicios y tarifas 24/7',
        f3: 'Agendamiento automático en Google Calendar',
        f4: 'Filtra compradores cualificados frente a curiosos',
        f5: '300 atenciones de clientes/mes',
      },
      intermediate: {
        audienceBadge: 'Empresas en Crecimiento',
        f1: 'Todo lo del Plan Basic incluido',
        f2: 'Captación inmediata de Meta Lead Ads en <5s',
        f3: 'Creador de Carruseles y Posts en 1 clic',
        f4: 'Generador de textos persuasivos para anuncios con IA',
        f5: 'Panel de atribución de ROI real por anuncio',
        f6: '1.500 atenciones/mes (5x más capacidad)',
      },
      premium: {
        audienceBadge: 'Clínicas y Marcas de Alto Valor',
        f1: 'Todo lo del Plan Intermediate incluido',
        f2: 'Página de ventas exclusiva (/lp/tu-empresa)',
        f3: 'IA entrenada con el tono exacto de tu marca',
        f4: 'Gestor de cuenta dedicado + Soporte prioritario en 1h',
        f5: 'Atenciones ilimitadas (hasta 10.000 msgs/mes)',
      },
      growth: {
        audienceBadge: 'Agencias y Gestores de Tráfico',
        f1: 'Generador de textos para Meta y Google Ads',
        f2: 'Informes de ventas y rentabilidad por anuncio',
        f3: 'Estudio de carruseles visuales para redes',
        f4: 'Conecta con tu web o landing page actual',
        f5: 'Rastreo de ventas por anuncio para múltiples clientes',
      },
    },
    visualizer: {
      headerTitle: 'Robot Zelo.AI en Acción',
      headerBadge: 'EN VIVO',
      headerSubtitle: 'Simulación de conversión inmediata de prospecto',
      slaLabel: 'Tiempo de Respuesta',
      slaValue: '<10s 24/7',
      accuracyLabel: 'Acierto',
      sampleInputLabel: 'Mensaje:',
      sampleInputValue: '¡Hola! Necesito presupuesto para mi empresa y me gustaría agendar una reunión informativa.',
      step1Title: 'Recepción Instantánea y Cualificación',
      step1Detail: 'Prospecto cualificado de Meta Ads. Intención comercial confirmada.',
      step1Tag: '5 segundos',
      step2Title: 'Resolución de Dudas y Presentación',
      step2Detail: 'Tarifas, alcance y garantías explicados en tono humano y profesional.',
      step2Tag: 'Instantáneo',
      step3Title: 'Agendamiento en Google Calendar',
      step3Detail: 'Reserva confirmada en Google Calendar con invitación .ics iCal.',
      step3Tag: 'Confirmado',
      step4Title: 'Recordatorio Activo y Confirmación',
      step4Detail: 'Recordatorio enviado 2h antes por WhatsApp para evitar ausencias y cancelaciones.',
      step4Tag: 'Garantizado',
    },
    funnel: {
      title: 'Embudo de Atribución Comercial en Directo',
      subtitle: 'Seguimiento desde el primer clic en el anuncio hasta la facturación real',
      roasBadge: 'ROAS Comercial: +840%',
      stage1Label: 'Visitas / Anuncios',
      stage1Count: '1.420 Clics',
      stage1Badge: 'Meta y Google Ads',
      stage2Label: 'Atendidos en WhatsApp',
      stage2Count: '1.180 Atendidos',
      stage2Badge: 'Respuesta en 5s',
      stage3Label: 'Citas Agendadas',
      stage3Count: '412 Reservas',
      stage3Badge: 'Google Calendar Sync',
      stage4Label: 'Ventas Cerradas',
      stage4Count: '38.400 €',
      stage4Badge: 'Retorno 12.4x ROI',
    },
    studio: {
      title: 'Estudio Zelo.AI: Creación de Anuncios y Contenido',
      subtitle: 'Diseña piezas visuales de alto impacto para Instagram e anuncios en 1 clic',
      themeLabel: 'Tema:',
      generateBtn: 'Generar con IA',
      generating: 'Generando...',
      sequenceTitle: 'Secuencia del Contenido Comercial',
      slidePrefix: 'Diapositiva',
      brandLabel: 'Tu Marca',
      s1Title: 'Cómo Vender Más Sin Aumentar el Equipo',
      s1Subtitle: 'Estrategias de automatización comercial para servicios de alto valor',
      s1Tag: 'Crecimiento Comercial',
      s2Title: '01. Respuesta Inmediata en WhatsApp',
      s2Subtitle: 'Atiende a tus prospectos en menos de 5 segundos y asegura su interés',
      s2Tag: 'Retención de Leads',
      s3Title: '02. Citas Automáticas 24/7',
      s3Subtitle: 'Tu Google Calendar lleno de reuniones con compradores cualificados',
      s3Tag: 'Más Ventas',
      s4Title: '03. Anuncios y Contenido Visual',
      s4Subtitle: 'Carruseles de alta conversión generados al instante por la IA',
      s4Tag: 'Alto Rendimiento',
    },
    faq: {
      badge: 'PREGUNTAS FRECUENTES',
      title: 'Resuelve tus dudas antes de empezar',
      subtitle: 'Respuestas directas a las preguntas más habituales sobre Zelo.AI.',
      q1: '¿Es difícil de configurar?',
      a1: 'No. Escaneas el código QR de WhatsApp, registras tus servicios y precios, y en menos de 5 minutos ya está operativo. No requiere conocimientos técnicos.',
      q2: '¿Mis clientes notarán que es un robot?',
      a2: 'La IA de Zelo conversa de manera fluida y con el tono exacto de tu marca. Comprende audios, expresiones cotidianas y agenda citas como una recepcionista experimentada.',
      q3: '¿Sirve para mi sector de actividad?',
      a3: 'Sí. Zelo está optimizado para cualquier negocio de servicios que capte clientes por WhatsApp: clínicas médicas, estética, despachos de abogados, inmobiliarias, academias y consultorías.',
      q4: '¿Puedo intervenir en una conversación manualmente?',
      a4: 'Sí. Zelo trabaja en modo híbrido. En cuanto tú o tu equipo escribís en el chat, la IA se pausa durante 15 minutos o hasta que introduzcas /fim.',
      q5: '¿Qué ocurre si decido cancelar?',
      a5: 'Sin permanencia ni penalizaciones. Puedes darte de baja en cualquier momento directamente desde tu panel de control con total libertad.',
      q6: '¿La IA sustituirá a mi equipo de trabajo?',
      a6: 'No. Zelo asume la carga repetitiva de responder preguntas frecuentes, cuadrar horarios y filtrar contactos. Esto permite a tu equipo centrarse en el trato presencial y en cerrar ventas.',
    },
    finalCta: {
      title: 'Tu próximo cliente está escribiendo ahora mismo. ¿Quién le va a responder?',
      subtitle: 'Configúralo en 5 minutos y no vuelvas a perder una venta por tardar en responder.',
      cta: 'Empezar Ahora — Sin Permanencia',
      trust: 'Sin permanencia · Configuración en 5 min · Soporte humano en español',
    },
    moat: {
      title: 'Seguridad y Privacidad Integral de Datos (RGPD)',
      desc: 'Toda tu información comercial y contactos se conservan en un entorno encriptado exclusivo con salvaguardas de IA.',
      badge: '100% CONFORME RGPD',
    },
    footer: {
      rights: 'Plataforma de Automatización y Crecimiento Comercial con IA.',
      privacy: 'Política de Privacidad',
      terms: 'Términos de Servicio',
      experience: 'Demostración Interactiva',
    },
    dashboard: {
      welcome: 'Bienvenido a Zelo.AI',
      overview: 'Visión General',
      crm: 'CRM y Embudo',
      analytics: 'Análisis de ROI',
      financial: 'Facturación y Planes',
      posts: 'Estudio de Contenido',
      landingPage: 'Página de Destino',
      ads: 'Tráfico y Anuncios',
      campaigns: 'Envíos Masivos',
      faq: 'Base de Conocimiento',
      chat: 'Historial y Chat',
      settings: 'Configuración',
      totalLeads: 'Total de Leads',
      qualifiedLeads: 'Leads Cualificados',
      conversionRate: 'Tasa de Conversión',
      hoursSaved: 'Horas Ahorradas',
      revenueEstimated: 'Ingresos Estimados',
      recoveredRevenue: 'Facturación Recuperada',
      completedAppointments: 'Citas Agendadas',
      botStatus: 'Estado del Asistente',
      connected: 'WhatsApp Conectado',
      slaResponse: 'Tiempo de Respuesta: <10s 24/7',
      newAppointment: 'Nueva Cita',
      recentAttendances: 'Atenciones Recientes',
      lead: 'Lead',
      channel: 'Canal',
      qualificationStage: 'Fase de Cualificación',
      dateTime: 'Fecha y Hora',
      action: 'Acción',
      viewChat: 'Ver Chat',
      knowledgeLockin: 'Base de Conocimiento',
      learnedFaqs: 'preguntas aprendidas',
      objectionMining: 'Dudas y Objeciones Más Frecuentes',
      totalAnalyzed: 'Total analizado',
      manageFaqs: 'Gestionar Base de Conocimiento →',
    },
    chat: {
      activeSessions: 'Sesiones Activas',
      leadDetails: 'Detalles del Lead',
      statusQualifying: 'Cualificando',
      statusScheduling: 'Agendando Cita',
      statusConfirming: 'Confirmando',
      statusCompleted: 'Cita Agendada',
      statusEscalated: 'Atención Humana',
      typeMessage: 'Escribe un mensaje...',
      send: 'Enviar',
      humanAgent: 'Atención Humana',
    },
    ads: {
      campaignTitle: 'Generador de Textos Publicitarios de Alta Conversión',
      generateButton: 'Generar Textos con IA',
      variations: 'Ángulos Recomendados',
      metaCopy: 'Copy para Meta Ads (Instagram/Facebook)',
      googleCopy: 'Copy para Google Search',
    },
    posts: {
      createPost: 'Crear Nuevo Post',
      schedulePost: 'Programar Publicación',
      drafts: 'Borradores',
      published: 'Publicados',
    },
    copilot: {
      welcome: '¡Hola! Soy Zelo Copilot, tu asistente de soporte especializado en Zelo.AI. ¿En qué puedo ayudarte hoy a configurar o utilizar la plataforma?',
      title: 'Zelo Copilot',
      subtitle: 'Soporte Zelo.AI',
      placeholder: 'Escribe tus dudas sobre Zelo.AI...',
      sending: 'Consultando base de conocimiento...',
      errorConnection: 'Error de conexión con soporte. Por favor, inténtalo de nuevo en unos segundos.',
      closeSupport: 'Cerrar Soporte',
    },
  },

  'es-MX': {
    nav: {
      solutions: 'Cómo Funciona',
      features: 'Funcionalidades',
      comparison: 'Comparativa',
      calculator: 'Calculadora ROI',
      testimonials: 'Testimonios',
      plans: 'Planes y Precios',
      faq: 'Preguntas Frecuentes',
      lgpd: 'Privacidad y Seguridad',
      harness: 'Tecnología',
      experience: 'Demostración',
      login: 'Iniciar Sesión',
      signup: 'Empezar Ahora',
    },
    hero: {
      badge: 'PLATAFORMA COMERCIAL #1 PARA NEGOCIOS QUE ANUNCIAN',
      titleLine1: 'Deja de perder clientes por',
      titleGradient: 'tardar en responder en WhatsApp',
      titleLine2: '.',
      subtitle: 'Zelo.AI atiende a los prospectos de tus anuncios de Meta en <10 segundos por WhatsApp e Instagram DM, califica el interés real y agenda citas automáticamente en tu Google Calendar.',
      ctaPrimary: 'Activar Operación Comercial',
      ctaSecondary: 'Demostración Interactiva',
      bullet1: 'Respuesta Comercial en <10s 24/7',
      bullet2: 'Calificación Instantánea (Meta Lead Ads)',
      bullet3: 'Agendamiento en Google Calendar',
      bullet4: 'Atribución de ROI Real por Anuncio',
      rating: '4.9/5.0 calificado por más de 500 PyMEs de servicios',
      metricsLeads: 'Prospectos Atendidos',
      metricsHours: 'Horas Ahorradas',
      metricsSatisfaction: 'Satisfacción del Cliente',
    },
    problem: {
      badge: '¿TE IDENTIFICAS CON ESTO?',
      title: 'Toda empresa que anuncia en internet enfrenta esto',
      subtitle: 'El problema no es tu campaña de anuncios. Es lo que pasa después de que el prospecto manda mensaje.',
      pain1Title: 'El prospecto mandó mensaje y nadie le contestó',
      pain1Desc: 'Mientras estás ocupado atendiendo, operando o durmiendo, decenas de personas escriben y no reciben respuesta. Cuando te das cuenta, ya compraron con la competencia.',
      pain2Title: 'Fin de semana = presupuesto tirado a la basura',
      pain2Desc: 'Tus anuncios corren sábado y domingo, pero no hay nadie atendiendo WhatsApp. Más del 70% de los prospectos se van sin respuesta.',
      pain3Title: 'Horas perdidas buscando un horario',
      pain3Desc: 'Un ir y venir interminable de mensajes para coordinar día y hora. Y cuando por fin agendan, el 40% no se presenta sin recordatorios.',
    },
    howItWorks: {
      badge: 'LISTO EN 5 MINUTOS SIN COMPLICACIONES',
      title: 'Cómo Funciona en 3 Pasos Rápidos',
      subtitle: 'En menos de 5 minutos tu negocio activa un asesor comercial inteligente listo para atender prospectos y agendar citas 24/7.',
      step1Title: '1. Conecta tu Código QR',
      step1Desc: 'Escanea el código QR de WhatsApp y conecta tu cuenta de Instagram en menos de 1 minuto sin cambiar tu número telefónico actual.',
      step2Title: '2. Enseña sobre tu Negocio',
      step2Desc: 'Ingresa tus servicios, precios y dudas frecuentes. La IA aprende al instante el tono de voz exacto de tu marca.',
      step3Title: '3. Recibe Citas en Piloto Automático',
      step3Desc: 'El asesor responde en segundos, filtra a quienes realmente quieren comprar y agenda citas directo en tu Google Calendar.',
    },
    bento: {
      badge: 'RECURSOS INTELIGENTES',
      title: 'Estructura Comercial Completa',
      subtitle: 'Olvídate de los bots rígidos de opciones numéricas. Zelo combina memoria continua, agendamiento de citas y rescate activo de ventas.',
      card1Badge: 'MEMORIA INTELIGENTE',
      card1Title: 'Memoria Continua del Cliente',
      card1Desc: 'La IA recuerda las preferencias, presupuestos solicitados y dudas de cada contacto para una atención personalizada sin repetir preguntas.',
      card1SampleLead: 'Prospecto: Dra. Camila S. (Armonización)',
      card1SampleBadge: 'Cliente Frecuente',
      card1SampleText: 'Prefiere citas presenciales los jueves después de las 6:00 pm. Ya cotizó armonización facial en marzo.',
      card2Badge: 'CAPTURA INMEDIATA',
      card2Title: 'Del anuncio a la conversación en 5 segundos',
      card2Desc: 'En cuanto un prospecto llena tu formulario en Instagram o Facebook, la IA inicia la plática en WhatsApp y agenda la cita en tu calendario.',
      card2FlowAd: 'Anuncio Meta',
      card2FlowBot: 'Bot WhatsApp',
      card2FlowCal: 'Google Calendar',
      card3Badge: 'RESCATE ACTIVO',
      card3Title: 'Recupera prospectos que dejaron de contestar',
      card3Desc: 'Detecta a los prospectos que se quedaron en silencio tras pedir informes y les manda un mensaje persuasivo para retomar la plática sin parecer spam.',
      card3Metric: '+28% ventas recuperadas',
      card3MetricLabel: 'Recuperación Promedio:',
      card4Badge: 'REPORTE SEMANAL',
      card4Title: 'Resumen ejecutivo directo en tu WhatsApp',
      card4Desc: 'Cada lunes a las 08:00 am recibes un mensaje en WhatsApp con el total de prospectos atendidos, citas agendadas y ventas estimadas de la semana.',
      card4ReportTitle: '📊 Reporte Zelo.AI • Lunes 08:00 am',
      card4ReportStatus: 'ESTADO: EXCELENTE',
      card4ReportText: '¡Buenos días! La semana pasada se atendieron 142 prospectos. Se agendaron 34 citas presenciales con un valor estimado de +$38,400 MXN.',
    },
    solutions: {
      badge: 'FUNCIONALIDADES',
      title: 'Plataforma Comercial Integrada',
      subtitle: 'Todo lo que tu PyME necesita para escalar ventas, citas y publicidad.',
      card1Title: 'Asesor WhatsApp 24/7',
      card1Desc: 'Califica prospectos, responde dudas complejas y agenda citas automáticamente a cualquier hora.',
      card2Title: 'Generador de Anuncios con IA',
      card2Desc: 'Crea textos persuasivos para Meta Ads y Google Ads en un solo clic conociendo tu oferta.',
      card3Title: 'Carruseles para Instagram',
      card3Desc: 'Publicaciones estratégicas y carruseles visuales creados con IA respetando tu línea gráfica.',
    },
    comparison: {
      badge: 'COMPARATIVA',
      title: 'Método Zelo vs. Método Tradicional',
      subtitle: 'Compara costos, rapidez y efectividad entre la IA autónoma y la atención manual.',
      traditionalLabel: 'Atención Manual / Agencia',
      traditionalBadge: 'Costoso y Lento',
      trad1Title: 'Demora en responder',
      trad1Desc: 'Tiempo promedio de 45 minutos a 4 horas para responder. El prospecto se enfría y le compra al competidor.',
      trad2Title: 'Sin atención en fines de semana',
      trad2Desc: 'Anuncios corriendo sábado y domingo sin nadie en WhatsApp. Se pierde más del 70% de los prospectos.',
      trad3Title: 'Alto costo de personal y nómina',
      trad3Desc: 'Sueldos, cargas laborales y capacitación constante ante la alta rotación de recepcionistas.',
      trad4Title: 'Agendamiento manual y faltas',
      trad4Desc: 'Interminables mensajes para acordar una hora. Más del 40% de inasistencias sin recordatorios automáticos.',
      tradResult: 'Resultado: 2% a 4% de conversión de anuncios',
      zeloLabel: 'Atención con Zelo.AI',
      zeloBadge: '★ Recomendado',
      zelo1Title: 'Respuesta en menos de 10 segundos',
      zelo1Desc: 'Atención instantánea en WhatsApp e Instagram DM en el momento exacto del interés del cliente.',
      zelo2Title: 'Operación 24/7 los 365 días',
      zelo2Desc: '94% de resolución autónoma sin intervención humana. Madrugadas, festivos y fines de semana.',
      zelo3Title: 'Cero costos de contratación',
      zelo3Desc: 'IA entrenada en el tono de tu marca que atiende a cientos de prospectos a la vez sin nómina.',
      zelo4Title: 'Citas directas en tu calendario',
      zelo4Desc: 'Verifica horarios disponibles en tiempo real y manda invitaciones .ics con recordatorios anti-falta.',
      zeloResult: 'Resultado: respuesta en <10s y hasta 24% de conversión',
      zeloWay: 'El Método Zelo.AI',
      traditionalWay: 'Atención Tradicional',
    },
    calculator: {
      badge: 'SIMULADOR DE IMPACTO COMERCIAL',
      title: 'Calcula tu Facturación Recuperada',
      subtitle: 'Ajusta el número de prospectos que recibe tu empresa al mes y descubre cuántas citas extra agenda Zelo para ti.',
      leadsLabel: 'Prospectos recibidos al mes:',
      timeSaved: 'Horas ahorradas/mes:',
      moneySaved: 'Impacto económico estimado:',
      meetingsLabel: 'Citas agendadas:',
      meetingsUnit: 'citas',
      cardTitle: 'Simulador de Facturación y ROI',
      cardSubtitle: 'Proyección basada en atención en <10s por WhatsApp',
      conversionRate: 'Tasa de Conversión: 24.2%',
    },
    testimonials: {
      badge: 'LO QUE DICEN NUESTROS CLIENTES',
      title: 'Resultados reales de empresas como la tuya',
      subtitle: 'Mira cómo clínicas y empresas de servicios ahorran tiempo y cierran más clientes con Zelo.',
      t1Name: 'Dra. Camila Souza',
      t1Role: 'Clínica de Medicina Estética • CDMX',
      t1Quote: 'Antes perdía al menos 3 clientes por semana porque no podía contestar rápido durante mis procedimientos. Con Zelo, mi agenda siempre está llena y no tengo que estar pegada al celular.',
      t1Metric: '+34 citas/mes',
      t2Name: 'Rafael Mendes',
      t2Role: 'Asesor Inmobiliario • Guadalajara',
      t2Quote: 'Perdía 2 horas al día contestando las mismas preguntas en WhatsApp. Ahora la IA califica al prospecto y yo me enfoco en cerrar la venta. Mi facturación subió 40% en 2 meses.',
      t2Metric: '+40% facturación',
      t3Name: 'Ana Carolina Lima',
      t3Role: 'Salón de Belleza y Spa • Monterrey',
      t3Quote: 'A mis clientes les encanta la rapidez. Mandan mensaje a deshoras y en 5 segundos ya tienen los horarios disponibles. La tasa de faltas bajó a la mitad.',
      t3Metric: '-50% inasistencias',
    },
    plans: {
      badge: 'SIN PLAZO FORZOSO \u00b7 CANCELA CUANDO QUIERAS',
      title: 'Elige el Plan Ideal para Escalar tu Negocio',
      subtitle: 'Aumenta tus ingresos con atención inmediata, agendamiento de citas y creación de anuncios que atraen clientes reales.',
      basicTitle: 'Plan Esencial',
      basicDesc: 'Atención Comercial 24/7 para no perder ventas por demora.',
      basicPrice: '$ 39 USD',
      intermediateTitle: 'Plan Crecimiento',
      intermediateDesc: 'Máquina de Ventas y Anuncios para negocios que invierten en pauta.',
      intermediatePrice: '$ 79 USD',
      premiumTitle: 'Plan Profesional',
      premiumDesc: 'Infraestructura completa y Brand Engine con tu tono de marca exclusivo.',
      premiumPrice: '$ 159 USD',
      growthTitle: 'Plan Tráfico',
      growthDesc: 'Para agencias y media buyers enfocados en anuncios sin chatbot.',
      growthPrice: '$ 59 USD',
      recommended: '★ RECOMENDADO',
      perMonth: '/mes',
      selectBasic: 'Comenzar con Esencial ($ 39)',
      selectIntermediate: 'Elegir Crecimiento ($ 79)',
      selectPremium: 'Seleccionar Profesional ($ 159)',
      selectGrowth: 'Contratar Tráfico ($ 59)',
      lgpdBadge: '100% PRIVACIDAD Y SEGURIDAD',
      lgpdTitle: 'Tus datos y prospectos 100% protegidos',
      lgpdDesc: 'Ambiente 100% exclusivo y protegido para tu empresa, con total privacidad de datos y salvaguardas de IA.',
    },
    addons: {
      badge: 'MÓDULOS EXTRAS OPCIONALES',
      title: 'Potencia tu plan conforme crezca tu negocio',
      subtitle: 'Agrega asesores adicionales, líneas de WhatsApp o páginas de venta cuando lo necesites.',
      extraUserTitle: 'Asesor / Vendedor Extra',
      extraUserDesc: 'Para equipos comerciales con varios ejecutivos atendiendo en el sistema.',
      extraUserPrice: '+$10 USD/mes',
      extraWhatsappTitle: 'Número de WhatsApp Adicional',
      extraWhatsappDesc: 'Para empresas con más de una sucursal o línea comercial.',
      extraWhatsappPrice: '+$20 USD/mes',
      lpAddonTitle: 'Página de Ventas Adicional',
      lpAddonDesc: 'Crea páginas de ventas dedicadas para nuevos servicios o promociones.',
      lpAddonPrice: '+$20 USD/mes',
      trafficAddonTitle: 'Rastreo de Ventas por Anuncio Pro',
      trafficAddonDesc: 'Conoce el retorno exacto de cada anuncio para medir tu ganancia real.',
      trafficAddonPrice: '+$20 USD/mes',
      addCta: 'Agregar en Checkout',
    },
    planFeatures: {
      basic: {
        audienceBadge: 'Negocios Locales y Profesionales',
        f1: 'Asesor en WhatsApp e Instagram (respuesta en <10s)',
        f2: 'Resuelve dudas de servicios y precios 24/7',
        f3: 'Agendamiento automático en Google Calendar',
        f4: 'Filtra compradores reales de curiosos',
        f5: '300 atenciones de prospectos/mes',
      },
      intermediate: {
        audienceBadge: 'Empresas en Crecimiento',
        f1: 'Todo lo del Plan Esencial incluido',
        f2: 'Captura instantánea de Meta Lead Ads en <5s',
        f3: 'Creador de Carruseles y Posts en 1 clic',
        f4: 'Generador de textos para anuncios con IA',
        f5: 'Panel de atribución de ROI real por anuncio',
        f6: '1,500 atenciones/mes (5x más capacidad)',
      },
      premium: {
        audienceBadge: 'Clínicas y Marcas de Alto Ticket',
        f1: 'Todo lo del Plan Crecimiento incluido',
        f2: 'Página de ventas exclusiva (/lp/tu-empresa)',
        f3: 'IA entrenada con el tono de voz exacto de tu marca',
        f4: 'Gerente de cuenta dedicado + Soporte VIP en 1h',
        f5: 'Atenciones ilimitadas (hasta 10,000 msgs/mes)',
      },
      growth: {
        audienceBadge: 'Agencias y Gestores de Pauta',
        f1: 'Generador de anuncios y copies persuasivos (Meta/Google)',
        f2: 'Reportes de ventas y rentabilidad por anuncio',
        f3: 'Estudio de carruseles para redes sociales',
        f4: 'Conecta con tu página web o landing page actual',
        f5: 'Rastreo de ventas por anuncio para múltiples cuentas',
      },
    },
    visualizer: {
      headerTitle: 'Robot Zelo.AI en Acción',
      headerBadge: 'EN VIVO',
      headerSubtitle: 'Simulación de conversión inmediata de prospecto',
      slaLabel: 'Tiempo de Respuesta',
      slaValue: '<10s 24/7',
      accuracyLabel: 'Efectividad',
      sampleInputLabel: 'Mensaje:',
      sampleInputValue: '¡Hola! Me interesa una cotización para mi empresa y me gustaría agendar una llamada demostrativa.',
      step1Title: 'Recepción Instantánea y Calificación',
      step1Detail: 'Prospecto calificado de Meta Ads. Intención comercial identificada.',
      step1Tag: '5 segundos',
      step2Title: 'Aclaración de Dudas y Presentación',
      step2Detail: 'Precios, alcance y garantías explicados en tono humano y profesional.',
      step2Tag: 'Instantáneo',
      step3Title: 'Agendamiento en Google Calendar',
      step3Detail: 'Cita confirmada en Google Calendar con invitación .ics iCal.',
      step3Tag: 'Confirmado',
      step4Title: 'Recordatorio Activo y Confirmación',
      step4Detail: 'Recordatorio enviado 2h antes por WhatsApp para evitar faltas.',
      step4Tag: 'Garantizado',
    },
    funnel: {
      title: 'Embudo de Atribución Comercial en Vivo',
      subtitle: 'Rastreo desde el primer clic en el anuncio hasta el dinero en tu cuenta bancaria',
      roasBadge: 'ROAS Comercial: +840%',
      stage1Label: 'Visitas / Anuncios',
      stage1Count: '1,420 Clics',
      stage1Badge: 'Meta y Google Ads',
      stage2Label: 'Atendidos en WhatsApp',
      stage2Count: '1,180 Atendidos',
      stage2Badge: 'Respuesta en 5s',
      stage3Label: 'Citas Confirmadas',
      stage3Count: '412 Citas',
      stage3Badge: 'Google Calendar Sync',
      stage4Label: 'Ventas Cerradas',
      stage4Count: '$ 384,000 MXN',
      stage4Badge: 'Retorno 12.4x ROI',
    },
    studio: {
      title: 'Estudio Zelo.AI: Generación de Anuncios y Contenido',
      subtitle: 'Crea piezas visuales de alto impacto para Instagram y anuncios en 1 solo clic',
      themeLabel: 'Tema:',
      generateBtn: 'Generar con IA',
      generating: 'Generando...',
      sequenceTitle: 'Secuencia del Contenido Comercial',
      slidePrefix: 'Slide',
      brandLabel: 'Tu Marca',
      s1Title: 'Cómo Vender Más Sin Crecer el Equipo',
      s1Subtitle: 'Estrategias de automatización comercial para servicios de alto ticket',
      s1Tag: 'Crecimiento Comercial',
      s2Title: '01. Respuesta Inmediata en WhatsApp',
      s2Subtitle: 'Atiende a tus prospectos en los primeros 5 segundos y asegura su interés',
      s2Tag: 'Retención de Leads',
      s3Title: '02. Citas Automáticas 24/7',
      s3Subtitle: 'Tu Google Calendar lleno de reuniones con compradores calificados',
      s3Tag: 'Más Ventas',
      s4Title: '03. Anuncios y Contenido Visual',
      s4Subtitle: 'Carruseles de alta conversión generados al instante con IA',
      s4Tag: 'Alto Rendimiento',
    },
    faq: {
      badge: 'PREGUNTAS FRECUENTES',
      title: 'Resuelve tus dudas antes de empezar',
      subtitle: 'Respuestas directas a las dudas más comunes sobre Zelo.AI.',
      q1: '¿Es difícil de configurar?',
      a1: 'Para nada. Escaneas el código QR de WhatsApp, ingresas tus servicios y precios, y en menos de 5 minutos ya está operando. Cero conocimientos técnicos.',
      q2: '¿Mis clientes se van a dar cuenta de que es un robot?',
      a2: 'La IA de Zelo conversa de manera muy natural y con el tono exacto de tu marca. Entiende mensajes de voz, modismos mexicanos y agenda citas como una recepcionista experimentada.',
      q3: '¿Funciona para mi tipo de negocio?',
      a3: 'Sí. Zelo está diseñado para cualquier negocio de servicios que capte prospectos por WhatsApp: clínicas médicas, dentales, estéticas, despachos, inmobiliarias, gimnasios y consultorías.',
      q4: '¿Puedo contestar yo manualmente cuando quiera?',
      a4: 'Por supuesto. Zelo opera en modo híbrido. En cuanto tú o tu equipo escriben en la conversación, la IA se pausa durante 15 minutos o hasta que ingreses /fim.',
      q5: '¿Y si decido cancelar?',
      a5: 'Sin contratos forzosos ni penalizaciones. Puedes cancelar en cualquier momento directo desde tu panel de control sin ningún trámite burocrático.',
      q6: '¿La IA va a sustituir a mi personal?',
      a6: 'No. Zelo se encarga del trabajo repetitivo — contestar preguntas frecuentes, coordinar horarios y filtrar curiosos. Esto libera a tu equipo para enfocarse en atender y cerrar ventas.',
    },
    finalCta: {
      title: 'Tu próximo cliente te está mandando mensaje ahora mismo. ¿Quién le va a contestar?',
      subtitle: 'Configura en 5 minutos y no vuelvas a perder una venta por tardar en responder.',
      cta: 'Comenzar Ahora — Sin Plazo Forzoso',
      trust: 'Sin plazo forzoso · Configuración en 5 min · Soporte humano en español',
    },
    moat: {
      title: 'Seguridad y Privacidad Total de tus Datos',
      desc: 'Toda tu información comercial y cartera de prospectos se mantiene 100% cifrada y protegida.',
      badge: '100% PRIVADO Y SEGURO',
    },
    footer: {
      rights: 'Plataforma de Automatización y Crecimiento Comercial con IA.',
      privacy: 'Aviso de Privacidad',
      terms: 'Términos de Servicio',
      experience: 'Demostración Interactiva',
    },
    dashboard: {
      welcome: 'Bienvenido a Zelo.AI',
      overview: 'Visión General',
      crm: 'CRM y Embudo',
      analytics: 'Análisis de ROI',
      financial: 'Facturación y Suscripciones',
      posts: 'Estudio de Contenido',
      landingPage: 'Página de Destino',
      ads: 'Tráfico y Anuncios',
      campaigns: 'Envíos Masivos',
      faq: 'Base de Conocimiento',
      chat: 'Historial y Chat',
      settings: 'Configuraciones',
      totalLeads: 'Total de Leads',
      qualifiedLeads: 'Leads Calificados',
      conversionRate: 'Tasa de Conversión',
      hoursSaved: 'Horas Ahorradas',
      revenueEstimated: 'Ingresos Estimados',
      recoveredRevenue: 'Facturación Recuperada',
      completedAppointments: 'Citas Agendadas',
      botStatus: 'Estado del Asistente',
      connected: 'WhatsApp Conectado',
      slaResponse: 'Tiempo de Respuesta: <10s 24/7',
      newAppointment: 'Nueva Cita',
      recentAttendances: 'Atenciones Recientes',
      lead: 'Prospecto',
      channel: 'Canal',
      qualificationStage: 'Etapa de Calificación',
      dateTime: 'Fecha y Hora',
      action: 'Acción',
      viewChat: 'Ver Chat',
      knowledgeLockin: 'Base de Conocimiento',
      learnedFaqs: 'preguntas aprendidas',
      objectionMining: 'Dudas y Objeciones Más Frecuentes',
      totalAnalyzed: 'Total analizado',
      manageFaqs: 'Gestionar Base de Conocimiento →',
    },
    chat: {
      activeSessions: 'Sesiones Activas',
      leadDetails: 'Detalles del Prospecto',
      statusQualifying: 'Calificando',
      statusScheduling: 'Agendando Cita',
      statusConfirming: 'Confirmando',
      statusCompleted: 'Cita Confirmada',
      statusEscalated: 'Atención Humana',
      typeMessage: 'Escribe un mensaje...',
      send: 'Enviar',
      humanAgent: 'Atención Humana',
    },
    ads: {
      campaignTitle: 'Generador de Anuncios de Alta Conversión',
      generateButton: 'Generar Anuncios con IA',
      variations: 'Ángulos Recomendados',
      metaCopy: 'Copy para Meta Ads (Instagram/Facebook)',
      googleCopy: 'Copy para Google Search',
    },
    posts: {
      createPost: 'Crear Nuevo Post',
      schedulePost: 'Programar Publicación',
      drafts: 'Borradores',
      published: 'Publicados',
    },
    copilot: {
      welcome: '¡Hola! Soy Zelo Copilot, tu asistente de soporte especializado en México. ¿En qué te puedo ayudar hoy a configurar o utilizar tu plataforma?',
      title: 'Zelo Copilot',
      subtitle: 'Soporte Zelo.AI',
      placeholder: 'Escribe tus dudas sobre Zelo.AI...',
      sending: 'Consultando base de conocimientos...',
      errorConnection: 'Error de conexión con el soporte. Por favor, reintenta en unos instantes.',
      closeSupport: 'Cerrar Soporte',
    },
  },

  'es-CO': {
    nav: {
      solutions: 'Cómo Funciona',
      features: 'Módulos',
      comparison: 'Comparativa',
      calculator: 'Calculadora ROI',
      testimonials: 'Testimonios',
      plans: 'Planes y Precios',
      faq: 'Preguntas Frecuentes',
      lgpd: 'Seguridad y Datos',
      harness: 'Tecnología',
      experience: 'Demostración',
      login: 'Iniciar Sesión',
      signup: 'Comenzar Ahora',
    },
    hero: {
      badge: 'PLATAFORMA COMERCIAL #1 PARA EMPRESAS CON PAUTA DIGITAL',
      titleLine1: 'Deja de perder clientes por',
      titleGradient: 'demoras en WhatsApp',
      titleLine2: '.',
      subtitle: 'Zelo.AI atiende a los prospectos de tu pauta en Meta en <10 segundos por WhatsApp e Instagram DM, califica el interés real y agenda citas automáticamente en tu Google Calendar.',
      ctaPrimary: 'Activar Operación Comercial',
      ctaSecondary: 'Demostración Interactiva',
      bullet1: 'Respuesta Comercial en <10s 24/7',
      bullet2: 'Calificación Inmediata de Pauta',
      bullet3: 'Agendamiento en Google Calendar',
      bullet4: 'Atribución de ROI Real por Anuncio',
      rating: '4,9/5,0 calificado por más de 500 pymes de servicios',
      metricsLeads: 'Prospectos Atendidos',
      metricsHours: 'Horas Ahorradas',
      metricsSatisfaction: 'Satisfacción',
    },
    problem: {
      badge: '¿TE IDENTIFICAS?',
      title: 'Toda empresa que hace pauta en línea enfrenta esto',
      subtitle: 'El problema no es el anuncio. Es lo que pasa después de que el cliente manda un mensaje.',
      pain1Title: 'El cliente envió un mensaje y nadie respondió',
      pain1Desc: 'Mientras estás atendiendo, operando o durmiendo, decenas de personas envían mensajes y no reciben respuesta. Cuando lo ves, ya se fueron con la competencia.',
      pain2Title: 'Fin de semana = dinero a la basura',
      pain2Desc: 'Tus anuncios corren sábado y domingo, pero no hay nadie para responder. Más del 70% de los mensajes se quedan sin respuesta.',
      pain3Title: 'Horas perdidas negociando un horario',
      pain3Desc: 'Idas y vueltas infinitas para acordar día y hora de una consulta. Cuando por fin se agenda, el 40% no aparece sin recordatorios.',
    },
    howItWorks: {
      badge: 'LISTO EN 5 MINUTOS',
      title: 'Configuración simple, resultado inmediato',
      subtitle: 'No necesitas conocimientos técnicos. En 3 pasos rápidos, tu WhatsApp empieza a responder solo y a agendar citas.',
      step1Title: '1. Conecta tu WhatsApp',
      step1Desc: 'Escanea el código QR con tu celular. Toma menos de 1 minuto y sigues usando tu línea actual normalmente.',
      step2Title: '2. Registra tus servicios',
      step2Desc: 'Ingresa tus servicios, precios y preguntas frecuentes. La IA aprende al instante cómo habla y atiende tu empresa.',
      step3Title: '3. Recibe citas en piloto automático',
      step3Desc: 'Listo. La IA responde a tus prospectos en segundos, filtra a quienes quieren comprar y agenda citas directo en tu Google Calendar.',
    },
    bento: {
      badge: 'RECURSOS INTELIGENTES',
      title: 'Estructura Comercial Completa',
      subtitle: 'Olvídate de los bots rígidos de opciones numéricas. Zelo combina memoria continua, agendamiento de citas y reconexión activa de ventas.',
      card1Badge: 'HISTORIAL DEL CLIENTE',
      card1Title: 'Memoria Continua del Cliente',
      card1Desc: 'La IA guarda lo que cada prospecto preguntó, qué servicio le interesó y sus dudas. La próxima vez, la conversación sigue donde se quedó sin pedir datos dos veces.',
      card1SampleLead: 'Prospecto: Dra. Camila S. (Estética)',
      card1SampleBadge: 'Cliente Frecuente',
      card1SampleText: 'Prefiere citas presenciales los jueves después de las 6:00 pm. Ya cotizó tratamiento en marzo.',
      card2Badge: 'CAPTACIÓN INSTANTÁNEA',
      card2Title: 'De la pauta a la conversación en 5 segundos',
      card2Desc: 'Cuando alguien llena tu formulario en Instagram o Facebook, la IA inicia la conversación en WhatsApp en menos de 5 segundos y agenda la cita en tu calendario.',
      card2FlowAd: 'Pauta Meta',
      card2FlowBot: 'Bot WhatsApp',
      card2FlowCal: 'Google Calendar',
      card3Badge: 'RESCATE AUTOMÁTICO',
      card3Title: 'Retoma contactos que dejaron de responder',
      card3Desc: 'Identifica prospectos que dejaron de responder y envía un mensaje personalizado para retomar la conversación sin parecer spam.',
      card3Metric: '+28% ventas recuperadas',
      card3MetricLabel: 'Recuperación Promedio:',
      card4Badge: 'REPORTE SEMANAL',
      card4Title: 'Resumen de resultados directo en tu WhatsApp',
      card4Desc: 'Cada lunes por la mañana recibes un resumen en WhatsApp mostrando cuántos prospectos fueron atendidos, citas agendadas e ingresos estimados de la semana.',
      card4ReportTitle: '📊 Reporte Zelo.AI • Lunes 08:00',
      card4ReportStatus: 'ESTADO: EXCELENTE',
      card4ReportText: '¡Buenos días! La semana pasada se atendieron 142 prospectos. Se agendaron 34 citas presenciales con un valor estimado de +$38,400 USD.',
    },
    solutions: {
      badge: 'FUNCIONALIDADES',
      title: 'Todo lo que tu empresa necesita para vender más',
      subtitle: 'Atención, agendamiento, anuncios y contenido — integrados en una sola plataforma.',
      card1Title: 'Asesor WhatsApp 24/7',
      card1Desc: 'Responde dudas, califica prospectos y agenda citas automáticamente a cualquier hora.',
      card2Title: 'Generador de Anuncios con IA',
      card2Desc: 'Crea textos persuasivos para Meta Ads y Google Ads en un clic. La IA conoce tu negocio.',
      card3Title: 'Contenido para Instagram',
      card3Desc: 'Carruseles y publicaciones estratégicas creadas con IA respetando tu imagen de marca.',
    },
    comparison: {
      badge: 'COMPARA Y DECIDE',
      title: 'Atención manual vs. Atención con Zelo',
      subtitle: '¿Cuánto cuesta seguir perdiendo clientes por demora?',
      traditionalLabel: 'Atención Manual',
      traditionalBadge: 'Costoso y Lento',
      trad1Title: 'Demora en responder',
      trad1Desc: 'Tiempo promedio de 45 minutos a 4 horas para dar la primera respuesta. Los prospectos pierden el interés rápidamente.',
      trad2Title: 'Sin atención el fin de semana',
      trad2Desc: 'Anuncios corriendo sábado y domingo sin nadie que responda. Más del 70% de los mensajes sin respuesta.',
      trad3Title: 'Alto costo de personal',
      trad3Desc: 'Contratación de empleados por turnos, cargas laborales y capacitación constante para cada nuevo miembro.',
      trad4Title: 'Agendamiento manual y lento',
      trad4Desc: 'Intercambio infinito de mensajes para acordar hora. Tasa de ausencias superior al 40% sin recordatorios automáticos.',
      tradResult: 'Resultado: conversión del 2% al 4% de los anuncios',
      zeloLabel: 'Atención con Zelo.AI',
      zeloBadge: '★ Recomendado',
      zelo1Title: 'Respuesta en menos de 10 segundos',
      zelo1Desc: 'Atención instantánea en WhatsApp e Instagram DM en el momento de mayor interés del cliente.',
      zelo2Title: 'Funciona 24 horas, 7 días a la semana',
      zelo2Desc: '94% de resolución autónoma sin intervención humana. Madrugadas, festivos y fines de semana.',
      zelo3Title: 'Cero costo de contratación',
      zelo3Desc: 'IA entrenada en el tono de tu marca que atiende a cientos de prospectos al mismo tiempo sin nómina.',
      zelo4Title: 'Agendamiento directo en tu calendario',
      zelo4Desc: 'Verifica horarios libres en tiempo real y envía invitación automática con recordatorio para reducir faltas.',
      zeloResult: 'Resultado: respuesta en <10s y hasta 24% de conversión',
      zeloWay: 'Con Zelo.AI',
      traditionalWay: 'Atención Manual',
    },
    calculator: {
      badge: 'SIMULADOR DE IMPACTO',
      title: '¿Cuánta facturación estás perdiendo?',
      subtitle: 'Desliza el control según tu volumen mensual de prospectos y calcula cuántas citas extra agenda Zelo para ti.',
      leadsLabel: 'Prospectos mensuales:',
      timeSaved: 'Horas ahorradas/mes:',
      moneySaved: 'Ahorro estimado:',
      meetingsLabel: 'Citas agendadas:',
      meetingsUnit: 'citas',
      cardTitle: 'Simulador de Facturación',
      cardSubtitle: 'Proyección basada en respuesta en menos de 10s en WhatsApp',
      conversionRate: 'Tasa de Conversión: 24.2%',
    },
    testimonials: {
      badge: 'LO QUE DICEN NUESTROS CLIENTES',
      title: 'Resultados reales de empresas como la tuya',
      subtitle: 'Mira cómo empresas de servicios están ahorrando tiempo y cerrando más clientes con Zelo.',
      t1Name: 'Dra. Camila Souza',
      t1Role: 'Clínica de Estética • Bogotá',
      t1Quote: 'Antes perdía al menos 3 clientes por semana porque no lograba responder rápido. Con Zelo, mi agenda está siempre llena y ni siquiera tengo que mirar el celular.',
      t1Metric: '+34 citas/mes',
      t2Name: 'Rafael Mendes',
      t2Role: 'Corredor Inmobiliario • Medellín',
      t2Quote: 'Gastaba 2 horas al día respondiendo las mismas preguntas en WhatsApp. Ahora la IA lo hace y me enfoco en cerrar negocios. Mis ingresos subieron un 40% en 2 meses.',
      t2Metric: '+40% facturación',
      t3Name: 'Ana Carolina Lima',
      t3Role: 'Salón de Belleza • Cali',
      t3Quote: 'A mis clientes les encanta la rapidez. Envían un mensaje y en segundos ya reciben los horarios disponibles. La tasa de ausencias bajó a la mitad desde que empecé a usarlo.',
      t3Metric: '-50% ausencias',
    },
    plans: {
      badge: 'SIN CLÁUSULA DE PERMANENCIA \u00b7 CANCELA CUANDO QUIERAS',
      title: '¿Cuánto cuesta tener un asesor que nunca duerme?',
      subtitle: 'Menos que un asistente. Y funciona 24 horas al día, 7 días a la semana, sin descansos ni complicaciones.',
      basicTitle: 'Plan Esencial',
      basicDesc: 'Para negocios que no quieren perder clientes por demora.',
      basicPrice: '$ 39 USD',
      intermediateTitle: 'Plan Crecimiento',
      intermediateDesc: 'Para quienes invierten en pauta y quieren convertir cada peso en venta.',
      intermediatePrice: '$ 79 USD',
      premiumTitle: 'Plan Profesional',
      premiumDesc: 'Para empresas que exigen atención premium y personalización total.',
      premiumPrice: '$ 159 USD',
      growthTitle: 'Plan Tráfico',
      growthDesc: 'Para agencias y gestores de pauta enfocados en anuncios y contenido.',
      growthPrice: '$ 59 USD',
      recommended: '★ MÁS POPULAR',
      perMonth: '/mes',
      selectBasic: 'Empezar con Esencial',
      selectIntermediate: 'Elegir Crecimiento',
      selectPremium: 'Quiero Profesional',
      selectGrowth: 'Contratar Tráfico',
      lgpdBadge: '100% SEGURO Y PROTEGIDO',
      lgpdTitle: 'Tus datos y contactos 100% protegidos',
      lgpdDesc: 'Entorno 100% exclusivo y protegido para tu empresa, con total privacidad de datos y salvaguardas de IA.',
    },
    addons: {
      badge: 'MÓDULOS EXTRAS OPCIONALES',
      title: 'Potencia tu plan a medida que crece tu negocio',
      subtitle: 'Añade asesores extra, líneas de WhatsApp o páginas de venta en cualquier momento.',
      extraUserTitle: 'Asesor / Vendedor Extra',
      extraUserDesc: 'Para equipos comerciales con varios asesores gestionando prospectos.',
      extraUserPrice: '+$10 USD/mes',
      extraWhatsappTitle: 'Línea de WhatsApp Adicional',
      extraWhatsappDesc: 'Para empresas con más de una sede o número comercial.',
      extraWhatsappPrice: '+$20 USD/mes',
      lpAddonTitle: 'Página de Ventas Adicional',
      lpAddonDesc: 'Despliega páginas de aterrizaje exclusivas para nuevas ofertas.',
      lpAddonPrice: '+$20 USD/mes',
      trafficAddonTitle: 'Rastreo de Ventas por Anuncio Pro',
      trafficAddonDesc: 'Identifica los ingresos exactos generados por cada campaña publicitaria.',
      trafficAddonPrice: '+$20 USD/mes',
      addCta: 'Añadir en Checkout',
    },
    planFeatures: {
      basic: {
        audienceBadge: 'Negocios Locales y Profesionales',
        f1: 'Asesor en WhatsApp e Instagram (respuesta en <10s)',
        f2: 'Responde dudas sobre servicios y precios 24/7',
        f3: 'Agendamiento automático en Google Calendar',
        f4: 'Filtra compradores reales de curiosos',
        f5: '300 atenciones de prospectos/mes',
      },
      intermediate: {
        audienceBadge: 'Empresas en Expansión',
        f1: 'Todo lo del Plan Esencial incluido',
        f2: 'Captura instantánea de prospectos en <5s',
        f3: 'Creador de Carruseles y Posts en 1 clic',
        f4: 'Generador de textos para anuncios con IA',
        f5: 'Panel de ROI real por anuncio de pauta',
        f6: '1.500 atenciones/mes (5x más capacidad)',
      },
      premium: {
        audienceBadge: 'Clínicas y Empresas de Alto Valor',
        f1: 'Todo lo del Plan Crecimiento incluido',
        f2: 'Página de ventas exclusiva (/lp/tu-empresa)',
        f3: 'IA entrenada con el tono de voz exacto de tu marca',
        f4: 'Gerente dedicado + Soporte prioritario en 1h',
        f5: 'Atenciones ilimitadas (hasta 10.000 msgs/mes)',
      },
      growth: {
        audienceBadge: 'Agencias y Gestores de Pauta',
        f1: 'Generador de textos persuasivos (Meta/Google)',
        f2: 'Reportes de ventas y rentabilidad por pauta',
        f3: 'Estudio de carruseles para redes sociales',
        f4: 'Conecta con tu web o landing page actual',
        f5: 'Rastreo de ventas por anuncio para múltiples clientes',
      },
    },
    visualizer: {
      headerTitle: 'Robot Zelo.AI en Acción',
      headerBadge: 'EN VIVO',
      headerSubtitle: 'Simulación de conversión inmediata de prospecto',
      slaLabel: 'Tiempo de Respuesta',
      slaValue: '<10s 24/7',
      accuracyLabel: 'Efectividad',
      sampleInputLabel: 'Mensaje:',
      sampleInputValue: '¡Hola! Requiero una cotización para mi empresa y me gustaría agendar una reunión demostrativa.',
      step1Title: 'Recepción Instantánea y Calificación',
      step1Detail: 'Prospecto calificado de pauta Meta. Interés comercial identificado.',
      step1Tag: '5 segundos',
      step2Title: 'Aclaración de Dudas y Presentación',
      step2Detail: 'Precios, alcance y garantías explicados en tono humano y cercano.',
      step2Tag: 'Instantáneo',
      step3Title: 'Agendamiento en Google Calendar',
      step3Detail: 'Cita confirmada en Google Calendar con invitación .ics iCal.',
      step3Tag: 'Confirmado',
      step4Title: 'Recordatorio Activo y Confirmación',
      step4Detail: 'Recordatorio enviado 2h antes por WhatsApp para evitar inasistencias.',
      step4Tag: 'Garantizado',
    },
    funnel: {
      title: 'Embudo de Atribución Comercial en Vivo',
      subtitle: 'Seguimiento desde el primer clic en la pauta hasta las ventas confirmadas',
      roasBadge: 'ROAS Comercial: +840%',
      stage1Label: 'Visitas / Pauta',
      stage1Count: '1.420 Clics',
      stage1Badge: 'Meta y Google Ads',
      stage2Label: 'Atendidos en WhatsApp',
      stage2Count: '1.180 Atendidos',
      stage2Badge: 'Respuesta en 5s',
      stage3Label: 'Citas Confirmadas',
      stage3Count: '412 Citas',
      stage3Badge: 'Google Calendar Sync',
      stage4Label: 'Ventas Cerradas',
      stage4Count: '$ 38.400 USD',
      stage4Badge: 'Retorno 12.4x ROI',
    },
    studio: {
      title: 'Estudio Zelo.AI: Generación de Anuncios y Contenido',
      subtitle: 'Crea piezas visuales de alto impacto para Instagram y pauta en 1 clic',
      themeLabel: 'Tema:',
      generateBtn: 'Generar con IA',
      generating: 'Generando...',
      sequenceTitle: 'Secuencia del Contenido Comercial',
      slidePrefix: 'Slide',
      brandLabel: 'Tu Marca',
      s1Title: 'Cómo Vender Más Sin Aumentar el Equipo',
      s1Subtitle: 'Estrategias de automatización comercial para servicios de alto valor',
      s1Tag: 'Crecimiento Comercial',
      s2Title: '01. Respuesta Inmediata en WhatsApp',
      s2Subtitle: 'Atiende a tus prospectos en los primeros 5 segundos y asegura su interés',
      s2Tag: 'Retención de Leads',
      s3Title: '02. Citas Automáticas 24/7',
      s3Subtitle: 'Tu Google Calendar lleno de reuniones con compradores calificados',
      s3Tag: 'Más Ventas',
      s4Title: '03. Anuncios y Contenido Visual',
      s4Subtitle: 'Carruseles de alta conversión generados al instante con IA',
      s4Tag: 'Alto Rendimiento',
    },
    faq: {
      badge: 'PREGUNTAS FRECUENTES',
      title: 'Resuelve tus dudas antes de empezar',
      subtitle: 'Respuestas directas a las preguntas más comunes sobre Zelo.AI.',
      q1: '¿Es difícil de configurar?',
      a1: 'No. Escaneas el código QR de WhatsApp, registras tus servicios y precios, y en menos de 5 minutos ya está funcionando. Sin conocimientos técnicos.',
      q2: '¿Se darán cuenta mis clientes de que es un robot?',
      a2: 'La IA de Zelo conversa de forma natural, en el tono de voz de tu marca. Entiende notas de voz, expresiones colombianas y agenda citas como una recepcionista capacitada.',
      q3: '¿Funciona para mi tipo de negocio?',
      a3: 'Sí. Zelo funciona para cualquier negocio de servicios que reciba prospectos por WhatsApp: clínicas, consultorios, salones, inmobiliarias, oficinas, gimnasios y más.',
      q4: '¿Puedo seguir atendiendo manualmente cuando quiera?',
      a4: 'Sí. Zelo opera en modo híbrido. Puedes tomar cualquier conversación en cualquier momento y la IA se pausa automáticamente en esa conversación.',
      q5: '¿Y si quiero cancelar?',
      a5: 'Sin cláusula de permanencia y sin penalización. Cancelas cuando quieras desde tu panel sin burocracia.',
      q6: '¿La IA reemplazará a mi equipo?',
      a6: 'No. Zelo se encarga del trabalho repetitivo — responder preguntas frecuentes, confirmar horarios, filtrar curiosos. Esto libera a tu equipo para enfocarse en la atención presencial y en cerrar ventas.',
    },
    finalCta: {
      title: 'Tu próximo cliente está enviando un mensaje ahora mismo. ¿Quién le va a responder?',
      subtitle: 'Configura en 5 minutos y no vuelvas a perder una venta por demora en WhatsApp.',
      cta: 'Comenzar Ahora — Sin Permanencia',
      trust: 'Sin permanencia · Configuración en 5 min · Soporte humano en español',
    },
    moat: {
      title: 'Protección y Privacidad Total de tus Datos',
      desc: 'Tus contactos y conversaciones permanecen 100% cifrados y aislados en tu propia empresa.',
      badge: '100% SEGURO Y CONFIABLE',
    },
    footer: {
      rights: 'Plataforma de Automatización y Crecimiento Comercial con IA.',
      privacy: 'Política de Privacidad',
      terms: 'Términos de Servicio',
      experience: 'Demostración Interactiva',
    },
    dashboard: {
      welcome: 'Bienvenido a Zelo.AI',
      overview: 'Resumen Ejecutivo',
      crm: 'CRM y Embudos',
      analytics: 'Análisis de ROI',
      financial: 'Facturación y Suscripciones',
      posts: 'Estudio de Contenido',
      landingPage: 'Páginas de Destino',
      ads: 'Tráfico y Anuncios',
      campaigns: 'Envíos Masivos',
      faq: 'Base de Conocimiento',
      chat: 'Historial y Chat',
      settings: 'Configuración',
      totalLeads: 'Total de Leads',
      qualifiedLeads: 'Leads Calificados',
      conversionRate: 'Tasa de Conversión',
      hoursSaved: 'Horas Ahorradas',
      revenueEstimated: 'Ingresos Estimados',
      recoveredRevenue: 'Facturación Recuperada',
      completedAppointments: 'Citas Agendadas',
      botStatus: 'Estado del Asistente',
      connected: 'WhatsApp Conectado',
      slaResponse: 'Tiempo de Respuesta: <10s 24/7',
      newAppointment: 'Nueva Cita',
      recentAttendances: 'Atenciones Recientes',
      lead: 'Prospecto',
      channel: 'Canal',
      qualificationStage: 'Etapa de Calificación',
      dateTime: 'Fecha y Hora',
      action: 'Acción',
      viewChat: 'Ver Chat',
      knowledgeLockin: 'Base de Conocimiento',
      learnedFaqs: 'preguntas aprendidas',
      objectionMining: 'Dudas y Objeciones Más Frecuentes',
      totalAnalyzed: 'Total analizado',
      manageFaqs: 'Gestionar Base de Conocimiento →',
    },
    chat: {
      activeSessions: 'Sesiones Activas',
      leadDetails: 'Detalles del Prospecto',
      statusQualifying: 'Calificando',
      statusScheduling: 'Agendando Cita',
      statusConfirming: 'Confirmando',
      statusCompleted: 'Cita Agendada',
      statusEscalated: 'Atención Humana',
      typeMessage: 'Escribe un mensaje...',
      send: 'Enviar',
      humanAgent: 'Atención Humana',
    },
    ads: {
      campaignTitle: 'Generador de Anuncios de Alta Conversión',
      generateButton: 'Generar Anuncios con IA',
      variations: 'Ángulos Recomendados',
      metaCopy: 'Copy para Meta Ads (Instagram/Facebook)',
      googleCopy: 'Copy para Google Search',
    },
    posts: {
      createPost: 'Crear Nuevo Post',
      schedulePost: 'Programar Publicación',
      drafts: 'Borradores',
      published: 'Publicados',
    },
    copilot: {
      welcome: '¡Hola! Soy Zelo Copilot, tu asistente de soporte especializado en Colombia. ¿En qué te puedo colaborar hoy a configurar o utilizar tu plataforma?',
      title: 'Zelo Copilot',
      subtitle: 'Soporte Zelo.AI',
      placeholder: 'Escribe tus dudas sobre Zelo.AI...',
      sending: 'Consultando base de conocimientos...',
      errorConnection: 'Error de conexión con el soporte. Por favor, reintenta en unos instantes.',
      closeSupport: 'Cerrar Soporte',
    },
  },

  'es-AR': {
    nav: {
      solutions: 'Cómo Funciona',
      features: 'Recursos',
      comparison: 'Comparativa',
      calculator: 'Calculadora ROI',
      testimonials: 'Testimonios',
      plans: 'Planes y Precios',
      faq: 'Preguntas Frecuentes',
      lgpd: 'Seguridad y Datos',
      harness: 'Tecnología',
      experience: 'Demostración',
      login: 'Iniciar Sesión',
      signup: 'Comenzar Ahora',
    },
    hero: {
      badge: 'PLATAFORMA COMERCIAL #1 PARA NEGOCIOS QUE HACEN PAUTA',
      titleLine1: 'Dejá de perder ventas por',
      titleGradient: 'demoras en WhatsApp',
      titleLine2: '.',
      subtitle: 'Zelo.AI atiende a los prospectos de tus anuncios de Meta en <10 segundos por WhatsApp e Instagram DM, califica el interés real y agenda turnos automáticamente en tu Google Calendar.',
      ctaPrimary: 'Activar Operación Comercial',
      ctaSecondary: 'Demostración Interactiva',
      bullet1: 'Respuesta Comercial en <10s 24/7',
      bullet2: 'Calificación Instantánea de Anuncios',
      bullet3: 'Agendamiento en Google Calendar',
      bullet4: 'Atribución de ROI Real por Anuncio',
      rating: '4,9/5,0 calificado por más de 500 pymes de servicios',
      metricsLeads: 'Clientes Atendidos',
      metricsHours: 'Horas Ahorradas',
      metricsSatisfaction: 'Satisfacción',
    },
    problem: {
      badge: '¿TE SENTÍS IDENTIFICADO?',
      title: 'Toda empresa que hace pauta online enfrenta esto',
      subtitle: 'El problema no es el anuncio. Es lo que pasa después de que el cliente manda un mensaje.',
      pain1Title: 'El cliente envió un mensaje y nadie respondió',
      pain1Desc: 'Mientras estás atendiendo, operando o durmiendo, decenas de personas envían mensajes y no reciben respuesta. Cuando lo ves, ya se fueron con la competencia.',
      pain2Title: 'Fin de semana = dinero a la basura',
      pain2Desc: 'Tus anuncios corren sábado y domingo, pero no hay nadie para responder. Más del 70% de los mensajes se quedan sin respuesta.',
      pain3Title: 'Horas perdidas negociando un horario',
      pain3Desc: 'Idas y vueltas infinitas para acordar día y hora de una consulta. Cuando por fin se agenda, el 40% no aparece sin recordatorios automáticos.',
    },
    howItWorks: {
      badge: 'LISTO EN 5 MINUTOS',
      title: 'Configuración simple, resultado inmediato',
      subtitle: 'No necesitás conocimientos técnicos. En 3 pasos rápidos, tu WhatsApp empieza a responder solo y a agendar turnos.',
      step1Title: '1. Conectá tu WhatsApp',
      step1Desc: 'Escaneá el código QR con tu celular. Lleva menos de 1 minuto y seguís usando tu número actual con normalidad.',
      step2Title: '2. Cargá tus servicios',
      step2Desc: 'Ingresá tus servicios, precios y preguntas frecuentes. La IA aprende al instante cómo habla y atiende tu empresa.',
      step3Title: '3. Recibí turnos en piloto automático',
      step3Desc: 'Listo. La IA responde a tus clientes en segundos, filtra a quienes quieren comprar y reserva turnos directo en tu Google Calendar.',
    },
    bento: {
      badge: 'RECURSOS INTELIGENTES',
      title: 'Estructura Comercial Completa',
      subtitle: 'Olvidate de los bots rígidos de opciones numéricas. Zelo combina memoria continua, agendamiento de turnos y recuperación activa de ventas.',
      card1Badge: 'MEMORIA INTELIGENTE',
      card1Title: 'Memoria Continua del Cliente',
      card1Desc: 'La IA guarda lo que cada cliente preguntó, qué servicio le interesó y sus dudas para una atención personalizada sin repetir las mismas preguntas.',
      card1SampleLead: 'Lead: Dra. Camila S. (Estética)',
      card1SampleBadge: 'Cliente Frecuente',
      card1SampleText: 'Prefiere turnos presenciales los jueves después de las 18:00 hs. Ya consultó tratamiento en marzo.',
      card2Badge: 'CAPTURA INSTANTÁNEA',
      card2Title: 'Del anuncio a la conversación en 5 segundos',
      card2Desc: 'Cuando alguien completa tu formulario en Instagram o Facebook, la IA inicia la conversación en WhatsApp en menos de 5 segundos y ya agenda el turno en tu calendario.',
      card2FlowAd: 'Anuncio Meta',
      card2FlowBot: 'Bot WhatsApp',
      card2FlowCal: 'Google Calendar',
      card3Badge: 'RECUPERACIÓN AUTOMÁTICA',
      card3Title: 'Retoma contactos que desaparecieron',
      card3Desc: 'Identifica clientes que dejaron de responder y envía un mensaje personalizado para retomar la conversación sin parecer spam.',
      card3Metric: '+28% ventas recuperadas',
      card3MetricLabel: 'Recuperación Promedio:',
      card4Badge: 'REPORTE SEMANAL',
      card4Title: 'Resumen de resultados directo en tu WhatsApp',
      card4Desc: 'Cada lunes por la mañana recibís un resumen en WhatsApp mostrando cuántos clientes fueron atendidos, turnos agendados e ingresos estimados de la semana.',
      card4ReportTitle: '📊 Reporte Zelo.AI • Lunes 08:00 hs',
      card4ReportStatus: 'ESTADO: EXCELENTE',
      card4ReportText: '¡Buen día! La semana pasada se atendieron 142 clientes. Se agendaron 34 turnos presenciales con un valor estimado de +$38.400 USD.',
    },
    solutions: {
      badge: 'CARACTERÍSTICAS',
      title: 'Todo lo que tu empresa necesita para vender más',
      subtitle: 'Atención, agendamiento, anuncios y contenido — integrados en una sola plataforma.',
      card1Title: 'Agente WhatsApp 24/7',
      card1Desc: 'Responde dudas, califica interesados y agenda turnos automáticamente a cualquier hora.',
      card2Title: 'Generador de Anuncios con IA',
      card2Desc: 'Creá textos persuasivos para Meta Ads y Google Ads en un clic. La IA conoce tu negocio.',
      card3Title: 'Contenido para Instagram',
      card3Desc: 'Carruseles y publicaciones estratégicas creadas con IA respetando tu identidad visual.',
    },
    comparison: {
      badge: 'COMPARA Y DECIDE',
      title: 'Atención manual vs. Atención con Zelo',
      subtitle: '¿Cuánto cuesta seguir perdiendo clientes por demora?',
      traditionalLabel: 'Atención Manual',
      traditionalBadge: 'Costoso y Lento',
      trad1Title: 'Demora en responder',
      trad1Desc: 'Tiempo promedio de 45 minutos a 4 horas para dar la primera respuesta. Los clientes pierden el interés rápidamente.',
      trad2Title: 'Sin atención el fin de semana',
      trad2Desc: 'Anuncios corriendo sábado y domingo sin nadie que responda. Más del 70% de los mensajes sin respuesta.',
      trad3Title: 'Alto costo de personal',
      trad3Desc: 'Contratación de empleados por turnos, cargas laborales y entrenamiento constante para cada nuevo miembro.',
      trad4Title: 'Agendamiento manual y lento',
      trad4Desc: 'Intercambio infinito de mensajes para acordar hora. Tasa de ausencias superior al 40% sin recordatorios automáticos.',
      tradResult: 'Resultado: conversión del 2% al 4% de los anuncios',
      zeloLabel: 'Atención con Zelo.AI',
      zeloBadge: '★ Recomendado',
      zelo1Title: 'Respuesta en menos de 10 segundos',
      zelo1Desc: 'Atención instantánea en WhatsApp e Instagram DM en el momento de mayor interés del cliente.',
      zelo2Title: 'Funciona 24 horas, 7 días a la semana',
      zelo2Desc: '94% de resolución autónoma sin intervención humana. Madrugadas, feriados y fines de semana.',
      zelo3Title: 'Cero costo de contratación',
      zelo3Desc: 'IA entrenada con el tono de tu marca que atiende a cientos de clientes al mismo tiempo sin nómina.',
      zelo4Title: 'Agendamiento directo en tu calendario',
      zelo4Desc: 'Comprueba horarios libres en tiempo real y envía invitación automática con recordatorio para reducir ausencias.',
      zeloResult: 'Resultado: respuesta en <10s y hasta 24% de conversión',
      zeloWay: 'Con Zelo.AI',
      traditionalWay: 'Atención Manual',
    },
    calculator: {
      badge: 'SIMULADOR DE IMPACTO',
      title: '¿Cuánta facturación estás perdiendo?',
      subtitle: 'Ajustá el número de clientes que recibe tu empresa al mes y descubrí cuántos turnos extra agenda Zelo para vos.',
      leadsLabel: 'Clientes mensuales:',
      timeSaved: 'Horas ahorradas/mes:',
      moneySaved: 'Ahorro estimado:',
      meetingsLabel: 'Turnos agendados:',
      meetingsUnit: 'turnos',
      cardTitle: 'Simulador de Facturación',
      cardSubtitle: 'Proyección basada en respuesta en menos de 10s en WhatsApp',
      conversionRate: 'Tasa de Conversión: 24,2%',
    },
    testimonials: {
      badge: 'LO QUE DICEN NUESTROS CLIENTES',
      title: 'Resultados reales de empresas como la tuya',
      subtitle: 'Mirá cómo empresas de servicios están ahorrando tiempo y cerrando más clientes con Zelo.',
      t1Name: 'Dra. Camila Souza',
      t1Role: 'Clínica de Estética • Buenos Aires',
      t1Quote: 'Antes perdía al menos 3 clientes por semana porque no podía responder rápido. Con Zelo, mi agenda está siempre llena y ni siquiera tengo que mirar el celular.',
      t1Metric: '+34 turnos/mes',
      t2Name: 'Rafael Mendes',
      t2Role: 'Agente Inmobiliario • Córdoba',
      t2Quote: 'Perdía 2 horas al día respondiendo a las mismas preguntas en WhatsApp. Ahora la IA lo hace y yo me concentro en cerrar ventas. Mi facturación subió un 40% en 2 meses.',
      t2Metric: '+40% facturación',
      t3Name: 'Ana Carolina Lima',
      t3Role: 'Salón de Belleza • Rosario',
      t3Quote: 'A mis clientes les encanta la rapidez. Envían un mensaje y en segundos reciben los horarios disponibles. La tasa de ausencias se redujo a la mitad.',
      t3Metric: '-50% ausencias',
    },
    plans: {
      badge: 'SIN PERMANENCIA \u00b7 CANCELÁ CUANDO QUIERAS',
      title: '¿Cuánto cuesta tener un asesor que nunca duerme?',
      subtitle: 'Menos que un asistente. Y funciona 24 horas al día, 7 días a la semana, sin descansos ni quejas.',
      basicTitle: 'Plan Esencial',
      basicDesc: 'Para negocios que no quieren perder clientes por demora.',
      basicPrice: '$ 39 USD',
      intermediateTitle: 'Plan Crecimiento',
      intermediateDesc: 'Para quienes invierten en anuncios y quieren convertir cada peso en venta.',
      intermediatePrice: '$ 79 USD',
      premiumTitle: 'Plan Profesional',
      premiumDesc: 'Para empresas que exigen atención premium y personalización total.',
      premiumPrice: '$ 159 USD',
      growthTitle: 'Plan Tráfico',
      growthDesc: 'Para agencias y gestores de tráfico enfocados en anuncios y contenido.',
      growthPrice: '$ 59 USD',
      recommended: '★ MÁS POPULAR',
      perMonth: '/mes',
      selectBasic: 'Empezar con Esencial',
      selectIntermediate: 'Elegir Crecimiento',
      selectPremium: 'Quiero Profesional',
      selectGrowth: 'Suscribir Tráfico',
      lgpdBadge: '100% SEGURO Y PROTEGIDO',
      lgpdTitle: 'Tus datos y clientes 100% protegidos',
      lgpdDesc: 'Entorno 100% exclusivo y protegido para tu empresa, con total privacidad de datos y salvaguardas de IA.',
    },
    addons: {
      badge: 'MÓDULOS EXTRAS OPCIONALES',
      title: 'Potenciá tu plan a medida que tu equipo crece',
      subtitle: 'Sumá operadores adicionales, líneas de WhatsApp o páginas de venta cuando quieras.',
      extraUserTitle: 'Usuario / Vendedor Extra',
      extraUserDesc: 'Para equipos de venta con varios operadores simultáneos.',
      extraUserPrice: '+$10 USD/mes',
      extraWhatsappTitle: 'Línea de WhatsApp Adicional',
      extraWhatsappDesc: 'Para empresas con más de una sucursal o línea comercial.',
      extraWhatsappPrice: '+$20 USD/mes',
      lpAddonTitle: 'Página de Ventas Adicional',
      lpAddonDesc: 'Creá páginas de ventas dedicadas para nuevos lanzamientos.',
      lpAddonPrice: '+$20 USD/mes',
      trafficAddonTitle: 'Rastreo de Ventas por Anuncio Pro',
      trafficAddonDesc: 'Conocé el retorno exacto generado por cada anuncio publicitario.',
      trafficAddonPrice: '+$20 USD/mes',
      addCta: 'Sumar en Checkout',
    },
    planFeatures: {
      basic: {
        audienceBadge: 'Profesionales y Negocios Locales',
        f1: 'Asistente en WhatsApp e Instagram (respuesta en <10s)',
        f2: 'Responde dudas sobre servicios y precios 24/7',
        f3: 'Agendamiento automático en Google Calendar',
        f4: 'Filtra compradores reales de curiosos',
        f5: '300 atenciones de clientes/mes',
      },
      intermediate: {
        audienceBadge: 'Empresas en Crecimiento',
        f1: 'Todo lo del Plan Esencial incluido',
        f2: 'Captura instantánea de anuncios en <5s',
        f3: 'Creador de Carruseles y Posts en 1 clic',
        f4: 'Generador de textos para anuncios con IA',
        f5: 'Panel de ROI real por anuncio',
        f6: '1.500 atenciones/mes (5x más capacidad)',
      },
      premium: {
        audienceBadge: 'Clínicas y Marcas de Alto Ticket',
        f1: 'Todo lo del Plan Crecimiento incluido',
        f2: 'Página de ventas exclusiva (/lp/tu-empresa)',
        f3: 'IA entrenada con el tono de voz exacto de tu marca',
        f4: 'Gerente de cuenta dedicado + Soporte VIP en 1h',
        f5: 'Atenciones ilimitadas (hasta 10.000 msgs/mes)',
      },
      growth: {
        audienceBadge: 'Agencias y Gestores de Tráfico',
        f1: 'Generador de textos persuasivos (Meta/Google)',
        f2: 'Reportes de ventas y rentabilidad por anuncio',
        f3: 'Estudio de carruseles para redes sociales',
        f4: 'Conecta con tu web o landing page actual',
        f5: 'Rastreo de ventas por anuncio para múltiples clientes',
      },
    },
    visualizer: {
      headerTitle: 'Robot Zelo.AI en Acción',
      headerBadge: 'EN VIVO',
      headerSubtitle: 'Simulación de conversión inmediata de prospecto',
      slaLabel: 'Tiempo de Respuesta',
      slaValue: '<10s 24/7',
      accuracyLabel: 'Efectividad',
      sampleInputLabel: 'Mensaje:',
      sampleInputValue: '¡Hola! Necesito un presupuesto para mi empresa y me gustaría agendar una llamada de demostración.',
      step1Title: 'Recepción Instantánea y Calificación',
      step1Detail: 'Prospecto calificado de anuncios Meta. Intención comercial confirmada.',
      step1Tag: '5 segundos',
      step2Title: 'Resolución de Dudas y Presentación',
      step2Detail: 'Precios, alcance y garantías explicados en tono humano y profesional.',
      step2Tag: 'Instantáneo',
      step3Title: 'Agendamiento en Google Calendar',
      step3Detail: 'Turno confirmado en Google Calendar con invitación .ics iCal.',
      step3Tag: 'Confirmado',
      step4Title: 'Recordatorio Activo y Confirmación',
      step4Detail: 'Recordatorio enviado 2h antes por WhatsApp para evitar ausencias y cancelaciones.',
      step4Tag: 'Garantizado',
    },
    funnel: {
      title: 'Embudo de Atribución Comercial en Vivo',
      subtitle: 'Seguimiento desde el primer clic en el anuncio hasta las ventas confirmadas',
      roasBadge: 'ROAS Comercial: +840%',
      stage1Label: 'Visitas / Anuncios',
      stage1Count: '1.420 Clics',
      stage1Badge: 'Meta y Google Ads',
      stage2Label: 'Atendidos en WhatsApp',
      stage2Count: '1.180 Atendidos',
      stage2Badge: 'Respuesta en 5s',
      stage3Label: 'Turnos Confirmados',
      stage3Count: '412 Turnos',
      stage3Badge: 'Google Calendar Sync',
      stage4Label: 'Ventas Cerradas',
      stage4Count: '$ 38.400 USD',
      stage4Badge: 'Retorno 12.4x ROI',
    },
    studio: {
      title: 'Estudio Zelo.AI: Generación de Anuncios y Contenido',
      subtitle: 'Creá piezas visuales de alto impacto para Instagram y anuncios en 1 clic',
      themeLabel: 'Tema:',
      generateBtn: 'Generar con IA',
      generating: 'Generando...',
      sequenceTitle: 'Secuencia del Contenido Comercial',
      slidePrefix: 'Slide',
      brandLabel: 'Tu Marca',
      s1Title: 'Cómo Vender Más Sin Agrandar el Equipo',
      s1Subtitle: 'Estrategias de automatización comercial para servicios de alto ticket',
      s1Tag: 'Crecimiento Comercial',
      s2Title: '01. Respuesta Inmediata en WhatsApp',
      s2Subtitle: 'Atendé a tus prospectos en los primeros 5 segundos y retené su atención',
      s2Tag: 'Retención de Leads',
      s3Title: '02. Turnos Automáticos 24/7',
      s3Subtitle: 'Tu Google Calendar lleno de reuniones con compradores calificados',
      s3Tag: 'Más Ventas',
      s4Title: '03. Anuncios y Contenido Visual',
      s4Subtitle: 'Carruseles de alta conversión generados al instante con IA',
      s4Tag: 'Alto Rendimiento',
    },
    faq: {
      badge: 'PREGUNTAS FRECUENTES',
      title: 'Resolvé tus dudas antes de empezar',
      subtitle: 'Respuestas directas a las preguntas más comunes sobre Zelo.AI.',
      q1: '¿Es difícil de configurar?',
      a1: 'No. Escaneás el código QR de WhatsApp, registrás tus servicios y precios, y en menos de 5 minutos ya está funcionando. No necesitás conocimientos técnicos.',
      q2: '¿Se darán cuenta mis clientes de que es un robot?',
      a2: 'La IA de Zelo conversa de forma natural, en el tono de voz de tu marca. Entiende audios, expresiones argentinas y agenda turnos como una recepcionista entrenada.',
      q3: '¿Funciona para mi tipo de negocio?',
      a3: 'Sí. Zelo funciona para cualquier negocio de servicios que reciba clientes por WhatsApp: clínicas, consultorios, salones, inmobiliarias, gimnasios y consultorías.',
      q4: '¿Puedo seguir atendiendo manualmente cuando quiera?',
      a4: 'Sí. Zelo opera en modo híbrido. Podés asumir cualquier conversación en cualquier momento, y la IA se pausa automáticamente en esa conversación.',
      q5: '¿Y si quiero cancelar?',
      a5: 'Sin permanencia y sin penalizaciones. Cancelás cuando quieras directamente en el panel, sin burocracia.',
      q6: '¿La IA reemplazará a mi equipo?',
      a6: 'No. Zelo se encarga del trabajo repetitivo — responder preguntas frecuentes, confirmar horarios, filtrar curiosos. Esto libera a tu equipo para enfocarse en la atención presencial de alto valor.',
    },
    finalCta: {
      title: 'Tu próximo cliente está enviando un mensaje ahora mismo. ¿Quién va a responder?',
      subtitle: 'Configurá en 5 minutos y no vuelvas a perder una venta por demoras en WhatsApp.',
      cta: 'Comenzar Ahora — Sin Permanencia',
      trust: 'Sin permanencia · Configuración en 5 min · Soporte humano en español',
    },
    moat: {
      title: 'Tus datos protegidos con seguridad total',
      desc: 'Tus datos comerciales y contactos están 100% protegidos en un entorno encriptado exclusivo para tu empresa con salvaguardas de IA.',
      badge: '100% SEGURO',
    },
    footer: {
      rights: 'Plataforma de atención y crecimiento comercial inteligente.',
      privacy: 'Política de Privacidad',
      terms: 'Términos de Servicio',
      experience: 'Demostración Interactiva',
    },
    dashboard: {
      welcome: 'Bienvenido a Zelo.AI',
      overview: 'Resumen General',
      crm: 'CRM y Embudos',
      analytics: 'Análisis de ROI',
      financial: 'Facturación y Suscripciones',
      posts: 'Estudio de Contenido',
      landingPage: 'Páginas de Destino',
      ads: 'Tráfico y Anuncios',
      campaigns: 'Envíos Masivos',
      faq: 'Base de Conocimiento',
      chat: 'Historial y Chat',
      settings: 'Configuración',
      totalLeads: 'Total de Leads',
      qualifiedLeads: 'Leads Calificados',
      conversionRate: 'Tasa de Conversión',
      hoursSaved: 'Horas Ahorradas',
      revenueEstimated: 'Ingresos Estimados',
      recoveredRevenue: 'Facturación Recuperada',
      completedAppointments: 'Turnos Agendados',
      botStatus: 'Estado del Bot',
      connected: 'WhatsApp Conectado',
      slaResponse: 'Tiempo de Respuesta: <10s 24/7',
      newAppointment: 'Nuevo Turno',
      recentAttendances: 'Atenciones Recientes',
      lead: 'Lead',
      channel: 'Canal',
      qualificationStage: 'Etapa de Calificación',
      dateTime: 'Fecha y Hora',
      action: 'Acción',
      viewChat: 'Ver Chat',
      knowledgeLockin: 'Base de Conocimiento',
      learnedFaqs: 'preguntas aprendidas',
      objectionMining: 'Dudas y Objeciones Más Frecuentes',
      totalAnalyzed: 'Total analizado',
      manageFaqs: 'Gestionar Base de Conocimiento →',
    },
    chat: {
      activeSessions: 'Sesiones Activas',
      leadDetails: 'Detalles del Lead',
      statusQualifying: 'Calificando',
      statusScheduling: 'Agendando Turno',
      statusConfirming: 'Confirmando',
      statusCompleted: 'Turno Confirmado',
      statusEscalated: 'Atención Humana',
      typeMessage: 'Escribí un mensaje...',
      send: 'Enviar',
      humanAgent: 'Atención Humana',
    },
    ads: {
      campaignTitle: 'Generador de Anuncios de Alta Conversión',
      generateButton: 'Generar Anuncios con IA',
      variations: 'Variaciones Recomendadas',
      metaCopy: 'Copy Meta Ads (Instagram/Facebook)',
      googleCopy: 'Copy Google Search',
    },
    posts: {
      createPost: 'Crear Nuevo Post',
      schedulePost: 'Programar Publicación',
      drafts: 'Borradores',
      published: 'Publicados',
    },
    copilot: {
      welcome: '¡Hola! Soy Zelo Copilot, tu asistente de soporte especializado en Argentina. ¿En qué te puedo ayudar hoy a configurar o usar la plataforma?',
      title: 'Zelo Copilot',
      subtitle: 'Soporte Zelo.AI',
      placeholder: 'Consultá tus dudas sobre Zelo.AI...',
      sending: 'Consultando base de conocimientos...',
      errorConnection: 'Falló la conexión con el soporte. Por favor, reintentá en unos segundos.',
      closeSupport: 'Cerrar Soporte',
    },
  },
};

export function getDictionary(locale?: string): TranslationDictionary {
  if (!locale) return dictionaries['pt-BR'];
  if (locale === 'en-US' || locale.startsWith('en')) return dictionaries['en-US'];
  if (locale === 'es-MX') return dictionaries['es-MX'];
  if (locale === 'es-CO') return dictionaries['es-CO'];
  if (locale === 'es-AR') return dictionaries['es-AR'];
  if (locale === 'es-ES' || locale.startsWith('es')) return dictionaries['es-ES'];
  return dictionaries['pt-BR'];
}

export function getCurrencyDetails(locale?: string, customSymbol?: string) {
  const loc = locale || 'pt-BR';
  if (loc === 'en-US' || loc.startsWith('en')) {
    return { currency: 'USD', symbol: customSymbol || '$' };
  }
  if (loc === 'es-MX') {
    return { currency: 'MXN', symbol: customSymbol || '$' };
  }
  if (loc === 'es-CO') {
    return { currency: 'COP', symbol: customSymbol || '$' };
  }
  if (loc === 'es-AR') {
    return { currency: 'ARS', symbol: customSymbol || '$' };
  }
  if (loc === 'es-ES') {
    return { currency: 'EUR', symbol: customSymbol || '€' };
  }
  if (loc.startsWith('es')) {
    return { currency: 'USD', symbol: customSymbol || '$' };
  }
  return { currency: 'BRL', symbol: customSymbol || 'R$' };
}

export function formatDate(dateInput: string | Date, locale?: string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const loc = locale || 'pt-BR';
  return date.toLocaleDateString(loc, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatTime(dateInput: string | Date, locale?: string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const loc = locale || 'pt-BR';
  return date.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
}

export function formatCurrency(amount: number, locale?: string, customSymbol?: string): string {
  const loc = locale || 'pt-BR';
  const { currency, symbol } = getCurrencyDetails(loc, customSymbol);
  try {
    const formatted = amount.toLocaleString(loc, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return formatted;
  } catch {
    return `${symbol} ${amount.toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
}
