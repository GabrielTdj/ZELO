/**
 * Zelo.AI i18n & Internationalization Module
 * Supports: pt-BR (Portuguese), en-US (English), es-ES (Spanish Spain)
 */

export type SupportedLocale = 'pt-BR' | 'en-US' | 'es-ES' | 'es-MX' | 'es-CO' | 'es-AR';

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
    card2Badge?: string;
    card2Title?: string;
    card2Desc?: string;
    card3Badge?: string;
    card3Title?: string;
    card3Desc?: string;
    card3Metric?: string;
    card4Badge?: string;
    card4Title?: string;
    card4Desc?: string;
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
  };
  dashboard: {
    welcome: string;
    overview: string;
    posts: string;
    ads: string;
    chat: string;
    settings: string;
    totalLeads: string;
    conversionRate: string;
    hoursSaved: string;
    revenueEstimated: string;
    [key: string]: any;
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
    [key: string]: any;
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
  [key: string]: any;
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
      harness: 'Harness IA',
      experience: 'Demonstração',
      login: 'Entrar',
      signup: 'Começar Agora',
    },
    hero: {
      badge: 'PLATAFORMA COMERCIAL #1 PARA QUEM VENDE COM ANÚNCIOS',
      titleLine1: 'Nunca mais perca um cliente por',
      titleGradient: 'demora no WhatsApp',
      titleLine2: '.',
      subtitle: 'O Zelo.AI atende seus leads de anúncios Meta em <10 segundos no WhatsApp e Instagram DM, qualifica o interesse real e faz agendamentos automáticos na sua agenda.',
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
    howItWorks: {
      badge: 'IMPLEMENTAÇÃO SEM COMPLEXIDADE',
      title: 'Como Funciona em 3 Passos Simples',
      subtitle: 'Em menos de 5 minutos sua empresa ativa um atendente comercial inteligente pronto para responder clientes e agendar reuniões 24h por dia.',
      step1Title: '1. Conecte o QR Code',
      step1Desc: 'Escaneie o QR Code do seu WhatsApp e conecte a sua conta do Instagram em menos de 1 minuto sem precisar trocar seu número atual.',
      step2Title: '2. Ensine sobre seu Negócio',
      step2Desc: 'Cadastre seus produtos, serviços, tabela de preços e dúvidas frequentes. A IA aprende instantaneamente o tom de voz da sua marca.',
      step3Title: '3. Receba Agendamentos 24/7',
      step3Desc: 'O atendente responde em segundos, qualifica os compradores reais e faz agendamentos automáticos na sua agenda do Google Calendar.',
    },
    bento: {
      badge: 'RECURSOS DE ALTA FIDELIDADE',
      title: 'Arquitetura Comercial de Longo Prazo',
      subtitle: 'Esqueça robôs genéricos de árvore de opções. O Zelo combina memória contextual contínua, agendamento de reuniões e reconexão ativa de vendas.',
      card1Badge: 'MEMÓRIA CONTEXTUAL',
      card1Title: 'CRM Memory: Memória Contínua do Cliente',
      card1Desc: 'O atendente inteligente guarda preferências passadas, orçamento consultado e objeções de cada lead para interações hyper-personalizadas — sem pedir as mesmas informações duas vezes.',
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
      subtitle: 'Compare os custos e eficiência da IA autônoma em relação a agências tradicionais.',
      zeloWay: 'Jeito Zelo.AI',
      traditionalWay: 'Agência Tradicional',
    },
    calculator: {
      badge: 'SIMULADOR DE IMPACTO COMERCIAL',
      title: 'Calcule o Faturamento Recuperado',
      subtitle: 'Mova o seletor com base no seu volume mensal de leads e descubra quantas reuniões extras o Zelo.AI agenda para o seu negócio.',
      leadsLabel: 'Leads recebidos por mês:',
      timeSaved: 'Horas salvas/mês:',
      moneySaved: 'Economia estimada:',
      cardTitle: 'Calculadora de ROI & Novas Vendas',
      cardSubtitle: 'Projeção auditada com base em atendimentos em <10s no WhatsApp',
      conversionRate: 'Taxa de Conversão: 24.2%',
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
    },
    moat: {
      title: 'Total Segurança e Privacidade para seus Clientes (LGPD)',
      desc: 'Seus dados comerciais e contatos de clientes ficam 100% protegidos em ambiente criptografado exclusivo da sua empresa com limites e salvaguardas de IA.',
      badge: '100% LGPD COMPLIANT',
    },
    footer: {
      rights: 'Plataforma de Automação Comercial Inteligente.',
    },
    dashboard: {
      welcome: 'Bem-vindo ao Zelo.AI',
      overview: 'Visão Geral',
      posts: 'Posts & Conteúdo',
      ads: 'Anúncios & Tráfego',
      chat: 'Chat ao Vivo',
      settings: 'Configurações',
      totalLeads: 'Total de Leads',
      conversionRate: 'Taxa de Conversão',
      hoursSaved: 'Horas Economizadas',
      revenueEstimated: 'Receita Estimada',
    },
    chat: {
      activeSessions: 'Sessões Ativas',
      leadDetails: 'Detalhes do Lead',
      statusQualifying: 'Qualificando',
      statusScheduling: 'Agendando',
      statusConfirming: 'Confirmando',
      statusCompleted: 'Agendado',
      statusEscalated: 'Humano',
      typeMessage: 'Digite uma mensagem...',
      send: 'Enviar',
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
      lgpd: 'GDPR Protection',
      harness: 'AI Harness',
      experience: 'Live Demo',
      login: 'Sign In',
      signup: 'Get Started',
    },
    hero: {
      badge: '#1 COMMERCIAL PLATFORM FOR ADVERTISERS',
      titleLine1: 'Never lose another lead due to',
      titleGradient: 'slow WhatsApp replies',
      titleLine2: '.',
      subtitle: 'Zelo.AI engages your Meta ad leads in <10 seconds on WhatsApp and Instagram DM, qualifies real interest, and books appointments automatically in your calendar.',
      ctaPrimary: 'Activate Commercial Ops',
      ctaSecondary: 'Interactive Demo',
      bullet1: '24/7 Commercial Reply in <10s',
      bullet2: 'Automatic Lead Qualification (Meta Lead Ads)',
      bullet3: 'Google Calendar Booking',
      bullet4: 'Real ROI Attribution per Ad',
      rating: '4.9/5.0 rated by over 500 service SMEs',
      metricsLeads: 'Leads Processed',
      metricsHours: 'Hours Saved',
      metricsSatisfaction: 'Customer Rating',
    },
    problem: {
      badge: 'DO YOU IDENTIFY WITH THIS?',
      title: 'Every company that advertises online faces this',
      subtitle: 'The problem is not the ad. It is what happens after the client sends a message.',
      pain1Title: 'Client sent a message and no one replied',
      pain1Desc: 'While you are attending to someone, working or sleeping, dozens of people send messages and get no response. When you finally check, they have already gone to a competitor.',
      pain2Title: 'Weekend = money down the drain',
      pain2Desc: 'Your ads run on Saturday and Sunday, but no one is there to answer. Over 70% of messages go unanswered.',
      pain3Title: 'Hours wasted negotiating a time',
      pain3Desc: 'Endless back and forth to agree on a day and time for a consultation. When finally booked, 40% do not show up.',
    },
    howItWorks: {
      badge: 'FRICTIONLESS IMPLEMENTATION',
      title: 'How It Works in 3 Simple Steps',
      subtitle: 'In under 5 minutes, your business activates an intelligent commercial agent ready to reply to clients and book meetings 24/7.',
      step1Title: '1. Connect via QR Code',
      step1Desc: 'Scan your WhatsApp QR code and link your Instagram account in under 1 minute without changing your current number.',
      step2Title: '2. Teach About Your Business',
      step2Desc: 'Add your products, services, pricing table, and FAQs. AI instantly learns your brand’s exact tone of voice.',
      step3Title: '3. Get 24/7 Bookings',
      step3Desc: 'The agent replies in seconds, qualifies real buyers, and books appointments automatically in your Google Calendar.',
    },
    bento: {
      badge: 'HIGH FIDELITY FEATURES',
      title: 'Long-Term Commercial Architecture',
      subtitle: 'Forget generic option-tree bots. Zelo combines continuous contextual memory, meeting booking, and active sales win-back.',
      card1Badge: 'CONTEXTUAL MEMORY',
      card1Title: 'CRM Memory: Continuous Lead Memory',
      card1Desc: 'The smart agent saves past preferences, requested budgets, and objections of every lead for hyper-personalized interactions — without asking the same info twice.',
      card2Badge: 'INSTANT CAPTURE',
      card2Title: 'From ad to conversation in 5 seconds',
      card2Desc: 'When someone fills out your form on Instagram or Facebook, the AI starts the conversation on WhatsApp in less than 5 seconds and already books the meeting in your calendar.',
      card3Badge: 'AUTOMATIC WIN-BACK',
      card3Title: 'Retargets lost contacts',
      card3Desc: 'Identifies clients who stopped responding and sends a personalized message to resume the conversation. Without sounding like spam.',
      card3Metric: '+28% recovered sales',
      card4Badge: 'WEEKLY REPORT',
      card4Title: 'Results summary right in your WhatsApp',
      card4Desc: 'Every Monday morning you receive a summary on WhatsApp showing how many clients were served, meetings booked, and estimated revenue for the week.',
    },
    solutions: {
      badge: 'FEATURES',
      title: 'Integrated Solutions',
      subtitle: 'Everything your business needs to scale customer operations and sales.',
      card1Title: '24/7 WhatsApp Agent',
      card1Desc: 'Qualifies leads, answers custom knowledge base FAQs, and books appointments automatically.',
      card2Title: 'Ad Copy Generation',
      card2Desc: 'Generate high-converting Meta and Google Ads copy in one click.',
      card3Title: 'Instagram Carousels',
      card3Desc: 'Strategic posts created by AI matching your exact brand visual identity.',
    },
    comparison: {
      badge: 'COMPARISON',
      title: 'Zelo Way vs Traditional',
      subtitle: 'Compare cost and efficiency of autonomous AI vs traditional agencies.',
      traditionalLabel: 'Manual Service',
      traditionalBadge: 'Expensive & Slow',
      trad1Title: 'Slow response times',
      trad1Desc: 'Average time of 45 minutes to 4 hours to give the first response. Clients quickly lose interest.',
      trad2Title: 'No service on weekends',
      trad2Desc: 'Ads running Saturday and Sunday with no one to answer. Over 70% of messages go unanswered.',
      trad3Title: 'High cost with attendants',
      trad3Desc: 'Hiring shift workers, labor taxes, and constant training for each new member.',
      trad4Title: 'Manual and slow booking',
      trad4Desc: 'Endless message exchanges to agree on a time. No-show rate over 40% without automatic reminders.',
      tradResult: 'Result: 2% to 4% ad conversion',
      zeloLabel: 'Service with Zelo.AI',
      zeloBadge: '★ Recommended',
      zelo1Title: 'Response in under 10 seconds',
      zelo1Desc: 'Instant service on WhatsApp and Instagram DM, at the peak of client interest.',
      zelo2Title: 'Works 24 hours, 7 days a week',
      zelo2Desc: '94% autonomous resolution without human intervention. Late night, holidays, weekends.',
      zelo3Title: 'Zero hiring costs',
      zelo3Desc: 'AI trained in your brand\'s tone that serves hundreds of clients at the same time, without payroll.',
      zelo4Title: 'Direct booking in your calendar',
      zelo4Desc: 'Checks free times in real-time and sends automatic invites with reminders to reduce no-shows.',
      zeloResult: 'Result: response in under 10s and up to 24% conversion',
      zeloWay: 'The Zelo.AI Way',
      traditionalWay: 'Traditional Agency',
    },
    calculator: {
      badge: 'COMMERCIAL IMPACT SIMULATOR',
      title: 'Calculate Recovered Revenue',
      subtitle: 'Move the slider based on your monthly lead volume and discover how many extra meetings Zelo.AI books for your business.',
      leadsLabel: 'Monthly leads received:',
      timeSaved: 'Hours saved/mo:',
      moneySaved: 'Estimated savings:',
      meetingsLabel: 'Meetings booked:',
      cardTitle: 'ROI & Sales Growth Calculator',
      cardSubtitle: 'Audited projection based on <10s WhatsApp response times',
      conversionRate: 'Conversion Rate: 24.2%',
    },
    testimonials: {
      badge: 'WHAT OUR CLIENTS SAY',
      title: 'Real results from companies like yours',
      subtitle: 'See how service companies are saving time and closing more clients with Zelo.',
      t1Name: 'Dra. Camila Souza',
      t1Role: 'Aesthetic Clinic • São Paulo',
      t1Quote: 'I used to lose at least 3 clients a week because I couldn\'t reply quickly. With Zelo, my schedule is always full and I don\'t even have to look at my phone.',
      t1Metric: '+34 bookings/mo',
      t2Name: 'Rafael Mendes',
      t2Role: 'Real Estate Broker • Belo Horizonte',
      t2Quote: 'I spent 2 hours a day answering the same questions on WhatsApp. Now the AI does it and I focus on closing deals. My revenue went up 40% in 2 months.',
      t2Metric: '+40% revenue',
      t3Name: 'Ana Carolina Lima',
      t3Role: 'Beauty Salon • Curitiba',
      t3Quote: 'My clients love the speed. They send a message and in seconds they get the available times. The no-show rate dropped by half since I started using it.',
      t3Metric: '-50% no-shows',
    },
    plans: {
      badge: 'NO LOCK-IN INVESTMENT PLANS',
      title: 'Choose the Ideal Solution for Your Business',
      subtitle: 'Grow your revenue with instant responses, meeting automation, and ad copy that delivers real clients.',
      basicTitle: 'Basic Plan',
      basicDesc: '24/7 Sales Support so you never lose leads to response delays.',
      basicPrice: '$ 39',
      intermediateTitle: 'Intermediate',
      intermediateDesc: 'Sales & Ads Machine for teams investing in paid traffic.',
      intermediatePrice: '$ 79',
      premiumTitle: 'Premium Scale',
      premiumDesc: 'Infrastructure & Brand Engine with custom brand tone.',
      premiumPrice: '$ 159',
      growthTitle: 'Growth Ads',
      growthDesc: 'Traffic managers & agencies focused on ads without chatbot.',
      growthPrice: '$ 59',
      recommended: '★ RECOMMENDED',
      perMonth: '/mo',
      selectBasic: 'Start Basic ($ 39)',
      selectIntermediate: 'Get Intermediate ($ 79)',
      selectPremium: 'Choose Premium ($ 159)',
      selectGrowth: 'Subscribe Growth Ads ($ 59)',
      lgpdBadge: '100% GDPR',
      lgpdTitle: 'Your data protected',
      lgpdDesc: 'Exclusive encrypted environment. 100% protected client data with AI safeguards.',
    },
    faq: {
      badge: 'FREQUENTLY ASKED QUESTIONS',
      title: 'Clear your doubts before starting',
      subtitle: 'Direct answers to the most common questions about Zelo.AI.',
      q1: 'Is it hard to set up?',
      a1: 'No. You scan the WhatsApp QR Code, register your services and prices, and in less than 5 minutes it\'s already running. No technical knowledge required.',
      q2: 'Will my clients realize it\'s a bot?',
      a2: 'Zelo\'s AI talks naturally, in your brand\'s tone of voice. It understands context, answers specific questions about your services, and books consultations like a trained receptionist.',
      q3: 'Does it work for my type of business?',
      a3: 'Yes. Zelo works for any service business that receives clients via WhatsApp: clinics, offices, salons, real estate, gyms, pet shops, and much more.',
      q4: 'Can I continue replying manually whenever I want?',
      a4: 'Yes. Zelo operates in hybrid mode. You can take over any conversation at any time, and the AI automatically pauses in that chat. When you finish, it resumes.',
      q5: 'What if I want to cancel?',
      a5: 'No lock-in and no fees. You cancel whenever you want directly in the dashboard, without bureaucracy. Your data remains available for 30 days after cancellation.',
      q6: 'Will the AI replace my team?',
      a6: 'No. Zelo handles the repetitive work — answering FAQs, confirming times, filtering out window shoppers. This frees your team to focus on the high-value in-person service that actually closes sales.',
    },
    finalCta: {
      title: 'Your next client is sending a message right now. Who is going to answer?',
      subtitle: 'Set up in 5 minutes and never lose a sale due to a delayed reply on WhatsApp.',
      cta: 'Get Started Now — No Lock-in',
      trust: 'No lock-in • 5 min setup • Human support in English',
    },
    moat: {
      title: 'Total Security and Privacy for Your Clients (GDPR)',
      desc: 'Your business data and client contacts stay 100% protected in an encrypted environment exclusive to your business with AI safeguards.',
      badge: '100% GDPR COMPLIANT',
    },
    footer: {
      rights: 'Intelligent Commercial Automation Platform.',
    },
    dashboard: {
      welcome: 'Welcome to Zelo.AI',
      overview: 'Overview',
      posts: 'Posts & Content',
      ads: 'Ads & Traffic',
      chat: 'Live Chat',
      settings: 'Settings',
      totalLeads: 'Total Leads',
      conversionRate: 'Conversion Rate',
      hoursSaved: 'Hours Saved',
      revenueEstimated: 'Estimated Revenue',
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
    },
    ads: {
      campaignTitle: 'High-Converting Ad Generator',
      generateButton: 'Generate AI Ads',
      variations: 'Recommended Variations',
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
      welcome: 'Hello! I am Zelo Copilot, your specialized Zelo.AI support assistant. How can I help you set up or use our platform today?',
      title: 'Zelo Copilot',
      subtitle: 'Zelo.AI Support',
      placeholder: 'Ask any questions about Zelo.AI...',
      sending: 'Consulting Zelo.AI knowledge base...',
      errorConnection: 'Support connection error. Please try again in a moment.',
      closeSupport: 'Close Support',
    },
  },
  'es-ES': {
    nav: {
      solutions: 'Cómo Funciona',
      features: 'Recursos',
      lgpd: 'Seguridad',
      plans: 'Planes',
      comparison: 'Comparativa',
      calculator: 'Calculadora',
      harness: 'Harness IA',
      experience: 'Demostración',
      login: 'Iniciar Sesión',
      signup: 'Empezar Ahora',
    },
    hero: {
      badge: 'ATENCIÓN COMERCIAL CON IA PARA PYMES',
      titleLine1: 'Deja de perder ventas por',
      titleGradient: 'demora en WhatsApp.',
      titleLine2: '',
      subtitle: 'Tu empresa responde a clientes en WhatsApp en menos de 10 segundos, 24 horas al día. La IA califica a quien realmente quiere comprar y agenda citas directo en tu agenda — sin necesidad de tocar el móvil.',
      ctaPrimary: 'Empezar Ahora — Sin Permanencia',
      ctaSecondary: 'Ver Cómo Funciona',
      bullet1: 'Responde a clientes en menos de 10 segundos',
      bullet2: 'Filtra a compradores reales de curiosos',
      bullet3: 'Agenda citas automáticamente en tu agenda',
      bullet4: 'Funciona 24/7 — incluidos fines de semana y festivos',
      rating: 'Evaluado 4,9/5 por más de 500 empresas de servicios',
      metricsLeads: 'Clientes Atendidos',
      metricsHours: 'Horas Ahorradas',
      metricsSatisfaction: 'Satisfacción',
    },
    problem: {
      badge: '¿TE IDENTIFICAS?',
      title: 'Toda empresa que anuncia online se enfrenta a esto',
      subtitle: 'El problema no es el anuncio. Es lo que ocurre después de que el cliente envía un mensaje.',
      pain1Title: 'El cliente envió un mensaje y nadie respondió',
      pain1Desc: 'Mientras atiendes, operas o duermes, decenas de personas envían mensajes y no reciben respuesta. Para cuando lo ves, ya se han ido con la competencia.',
      pain2Title: 'Fines de semana = dinero tirado a la basura',
      pain2Desc: 'Tus anuncios circulan sábado y domingo, pero no hay nadie para responder. Más del 70% de los mensajes se quedan sin respuesta.',
      pain3Title: 'Horas perdidas negociando horarios',
      pain3Desc: 'Un ir y venir infinito para acordar día y hora de una consulta. Cuando por fin se reserva, el 40% no se presenta.',
    },
    howItWorks: {
      badge: 'LISTO EN 5 MINUTOS',
      title: 'Configuración simple, resultado inmediato',
      subtitle: 'No necesitas conocimientos técnicos. En 3 pasos sencillos, tu WhatsApp empieza a responder solo.',
      step1Title: 'Conecta tu WhatsApp',
      step1Desc: 'Escanea el código QR con tu móvil. Lleva menos de 1 minuto y sigues usando tu número actual con normalidad.',
      step2Title: 'Registra tus servicios',
      step2Desc: 'Introduce tus servicios, precios y preguntas frecuentes. La IA aprende al instante cómo habla y atiende tu empresa.',
      step3Title: 'Recibe citas en piloto automático',
      step3Desc: 'Listo. La IA responde a tus clientes en segundos, filtra a quienes quieren comprar y reserva citas directo en tu Google Calendar.',
    },
    bento: {
      badge: 'CÓMO LO RESUELVE ZELO',
      title: 'Atención inteligente que realmente entiende tu negocio',
      subtitle: 'No es un bot rígido de &quot;pulse 1 para...&quot; — es una IA que aprende tus servicios, precios y forma de hablar, y atiende a cada cliente como si fueras tú.',
      card1Badge: 'MEMORIA DEL CLIENTE',
      card1Title: 'Recuerda a cada cliente automáticamente',
      card1Desc: 'La IA guarda lo que cada cliente preguntó, qué servicio le interesó y cuándo fue el último contacto. La próxima vez, la conversación sigue donde se quedó.',
      card2Badge: 'CAPTURA INSTANTÁNEA',
      card2Title: 'Del anuncio a la conversación en 5 segundos',
      card2Desc: 'Cuando alguien completa tu formulario en Instagram o Facebook, la IA inicia la conversación en WhatsApp en menos de 5 segundos y ya agenda la cita en tu calendario.',
      card3Badge: 'RECUPERACIÓN AUTOMÁTICA',
      card3Title: 'Retoma contactos que desaparecieron',
      card3Desc: 'Identifica clientes que dejaron de responder y envía un mensaje personalizado para retomar la conversación sin parecer spam.',
      card3Metric: '+28% ventas recuperadas',
      card4Badge: 'INFORME SEMANAL',
      card4Title: 'Resumen de resultados directo en tu WhatsApp',
      card4Desc: 'Cada lunes por la mañana recibes un resumen en WhatsApp con cuántos clientes fueron atendidos, citas agendadas y ventas estimadas de la semana.',
    },
    solutions: {
      badge: 'CARACTERÍSTICAS',
      title: 'Todo lo que tu empresa necesita para vender más',
      subtitle: 'Atención, agendamiento, anuncios y contenido — integrados en una sola plataforma.',
      card1Title: 'Agente WhatsApp 24/7',
      card1Desc: 'Responde dudas, califica interesados y agenda consultas automáticamente a cualquier hora.',
      card2Title: 'Generador de Anuncios con IA',
      card2Desc: 'Crea textos persuasivos para Meta Ads y Google Ads en un clic. La IA conoce tu negocio.',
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
      trad2Desc: 'Anuncios circulando sábado y domingo sin nadie que responda. Más del 70% de los mensajes sin respuesta.',
      trad3Title: 'Alto costo de personal',
      trad3Desc: 'Contratación de empleados por turnos, cargas laborales y formación constante para cada nuevo miembro.',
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
      zelo3Desc: 'IA entrenada en el tono de tu marca que atiende a cientos de clientes al mismo tiempo sin nómina.',
      zelo4Title: 'Agendamiento directo en tu agenda',
      zelo4Desc: 'Comprueba horarios libres en tiempo real y envía invitación automática con recordatorio para reducir ausencias.',
      zeloResult: 'Resultado: respuesta en <10s y hasta 24% de conversión',
      zeloWay: 'Con Zelo.AI',
      traditionalWay: 'Atención Manual',
    },
    calculator: {
      badge: 'SIMULADOR DE IMPACTO',
      title: '¿Cuánta facturación estás perdiendo?',
      subtitle: 'Ajusta el número de clientes que recibe tu empresa al mes y descubre cuántas citas extra agenda Zelo para ti.',
      leadsLabel: 'Clientes mensuales:',
      timeSaved: 'Horas ahorradas/mes:',
      moneySaved: 'Ahorro estimado:',
      meetingsLabel: 'Citas agendadas:',
      cardTitle: 'Simulador de Facturación',
      cardSubtitle: 'Proyección basada en respuesta en menos de 10s en WhatsApp',
      conversionRate: 'Tasa de Conversión: 24,2%',
    },
    testimonials: {
      badge: 'LO QUE DICEN NUESTROS CLIENTES',
      title: 'Resultados reales de empresas como la tuya',
      subtitle: 'Mira cómo empresas de servicios están ahorrando tiempo y cerrando más clientes con Zelo.',
      t1Name: 'Dra. Camila Souza',
      t1Role: 'Clínica de Estética • São Paulo',
      t1Quote: 'Antes perdía al menos 3 clientes por semana porque no podía responder rápido. Con Zelo, mi agenda siempre está llena y ni siquiera tengo que mirar el móvil.',
      t1Metric: '+34 reservas/mes',
      t2Name: 'Rafael Mendes',
      t2Role: 'Agente Inmobiliario • Belo Horizonte',
      t2Quote: 'Perdía 2 horas al día respondiendo a las mismas preguntas en WhatsApp. Ahora la IA lo hace y yo me concentro en cerrar ventas. Mi facturación subió un 40% en 2 meses.',
      t2Metric: '+40% facturación',
      t3Name: 'Ana Carolina Lima',
      t3Role: 'Salón de Belleza • Curitiba',
      t3Quote: 'A mis clientes les encanta la rapidez. Envían un mensaje y en segundos reciben los horarios disponibles. La tasa de ausencias se redujo a la mitad.',
      t3Metric: '-50% ausencias',
    },
    plans: {
      badge: 'SIN PERMANENCIA \u00b7 CANCELA CUANDO QUIERAS',
      title: '¿Cuánto cuesta tener un atendente que nunca duerme?',
      subtitle: 'Menos que un ayudante. Y funciona 24 horas al día, 7 días a la semana, sin descansos ni quejas.',
      basicTitle: 'Plan Esencial',
      basicDesc: 'Para negocios que no quieren perder clientes por demora.',
      basicPrice: '39 €',
      intermediateTitle: 'Plan Crecimiento',
      intermediateDesc: 'Para quienes invierten en anuncios y quieren convertir cada euro en venta.',
      intermediatePrice: '79 €',
      premiumTitle: 'Plan Profesional',
      premiumDesc: 'Para empresas que exigen atención premium y personalización total.',
      premiumPrice: '159 €',
      growthTitle: 'Plan Tráfico',
      growthDesc: 'Para agencias y gestores de tráfico enfocados en anuncios y contenido.',
      growthPrice: '59 €',
      recommended: '★ MÁS POPULAR',
      perMonth: '/mes',
      selectBasic: 'Empezar con Esencial',
      selectIntermediate: 'Elegir Crecimiento',
      selectPremium: 'Quiero Profesional',
      selectGrowth: 'Suscribir Tráfico',
      lgpdBadge: '100% LGPD',
      lgpdTitle: 'Tus datos protegidos',
      lgpdDesc: 'Entorno encriptado exclusivo. Datos de clientes 100% protegidos con salvaguardas de IA.',
    },
    faq: {
      badge: 'PREGUNTAS FRECUENTES',
      title: 'Aclara tus dudas antes de empezar',
      subtitle: 'Respuestas directas a las preguntas más comunes sobre Zelo.AI.',
      q1: '¿Es difícil de configurar?',
      a1: 'No. Escaneas el código QR de WhatsApp, registras tus servicios y precios, y en menos de 5 minutos ya está funcionando. No necesitas conocimientos técnicos.',
      q2: '¿Se darán cuenta mis clientes de que es un robot?',
      a2: 'La IA de Zelo conversa de forma natural, en el tono de voz de tu marca. Entiende el contexto, responde preguntas específicas sobre tus servicios y agenda consultas como una recepcionista entrenada.',
      q3: '¿Funciona para mi tipo de negocio?',
      a3: 'Sí. Zelo funciona para cualquier negocio de servicios que reciba clientes por WhatsApp: clínicas, consultorios, salones, inmobiliarias, gimnasios, tiendas de mascotas y más.',
      q4: '¿Puedo seguir atendiendo manualmente cuando quiera?',
      a4: 'Sí. Zelo opera en modo híbrido. Puedes asumir cualquier conversación en cualquier momento, y la IA se pausa automáticamente en esa conversación.',
      q5: '¿Y si quiero cancelar?',
      a5: 'Sin permanencia y sin penalizaciones. Cancelas cuando quieras directamente en el panel, sin burocracia.',
      q6: '¿Sustituirá la IA a mi equipo?',
      a6: 'No. Zelo se encarga del trabajo repetitivo — responder preguntas frecuentes, confirmar horarios, filtrar curiosos. Esto libera a tu equipo para centrarse en la atención presencial de alto valor.',
    },
    finalCta: {
      title: 'Tu próximo cliente está enviando un mensaje ahora mismo. ¿Quién va a responder?',
      subtitle: 'Configura en 5 minutos y no vuelvas a perder una venta por demoras en WhatsApp.',
      cta: 'Empezar Ahora — Sin Permanencia',
      trust: 'Sin permanencia \u00b7 Configuración en 5 min \u00b7 Soporte humano en español',
    },
    moat: {
      title: 'Tus datos protegidos con seguridad total (LGPD)',
      desc: 'Tus datos comerciales y contactos están 100% protegidos en un entorno encriptado exclusivo para tu empresa con salvaguardas de IA.',
      badge: '100% LGPD',
    },
    footer: {
      rights: 'Plataforma de atención comercial inteligente.',
    },
    dashboard: {
      welcome: 'Bienvenido a Zelo.AI',
      overview: 'Resumen General',
      crm: 'CRM y Embudo',
      analytics: 'Análisis de ROI',
      financial: 'Facturación y Suscripciones',
      posts: 'Estudio de Contenido',
      landingPage: 'Páginas de Destino',
      ads: 'Tráfico y Anuncios',
      campaigns: 'Envíos Masivos',
      faq: 'Base de Preguntas',
      chat: 'Historial y Chat',
      settings: 'Configuración',
      totalLeads: 'Total de Leads',
      qualifiedLeads: 'Leads Calificados',
      conversionRate: 'Tasa de Conversión',
      hoursSaved: 'Horas Ahorradas',
      revenueEstimated: 'Ingresos Estimados',
      recoveredRevenue: 'Ingresos Recuperados',
      completedAppointments: 'Citas Confirmadas',
      botStatus: 'Estado del Bot',
      connected: 'WhatsApp Conectado',
      slaResponse: 'SLA Respuesta: <10s 24/7',
      newAppointment: 'Nueva Cita',
      recentAttendances: 'Atenciones Recientes',
      lead: 'Lead',
      channel: 'Canal',
      qualificationStage: 'Etapa de Calificación',
      dateTime: 'Fecha/Hora',
      action: 'Acción',
      viewChat: 'Ver Chat',
      knowledgeLockin: 'Retención de Conocimiento',
      learnedFaqs: 'preguntas aprendidas',
      objectionMining: 'Minería Automática de Objeciones',
      totalAnalyzed: 'Total analizado',
      manageFaqs: 'Gestionar Base de Conocimiento →',
    },
    chat: {
      activeSessions: 'Sesiones Activas',
      leadDetails: 'Detalles del Lead',
      statusQualifying: 'Calificando',
      statusScheduling: 'Reservando Consulta',
      statusConfirming: 'Confirmando',
      statusCompleted: 'Consulta Reservada',
      statusEscalated: 'Agente Humano',
      typeMessage: 'Escribe un mensaje...',
      send: 'Enviar',
      humanAgent: 'Agente Humano',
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
      welcome: '¡Hola! Soy Zelo Copilot, asistente de soporte especializado de Zelo.AI. ¿Cómo puedo ayudarte hoy a configurar o utilizar nuestra plataforma?',
      title: 'Zelo Copilot',
      subtitle: 'Soporte Zelo.AI',
      placeholder: 'Escribe tus dudas sobre Zelo.AI...',
      sending: 'Consultando base de conocimiento de Zelo.AI...',
      errorConnection: 'Error de conexión con soporte. Por favor, inténtalo nuevamente en unos instantes.',
      closeSupport: 'Cerrar Soporte',
    },
  },
  'es-MX': {
    nav: {
      solutions: 'Cómo Funciona',
      features: 'Funcionalidades',
      lgpd: 'Seguridad',
      plans: 'Planes',
      comparison: 'Comparativa',
      calculator: 'Calculadora',
      harness: 'IA Harness',
      experience: 'Demostración',
      login: 'Iniciar Sesión',
      signup: 'Empezar Ahora',
    },
    hero: {
      badge: 'ATENCIÓN COMERCIAL CON IA PARA PYMES',
      titleLine1: 'Deja de perder ventas por',
      titleGradient: 'demora en WhatsApp.',
      titleLine2: '',
      subtitle: 'Tu empresa responde a prospectos en WhatsApp en menos de 10 segundos, 24 horas al día. La IA califica a quien realmente quiere comprar y agenda citas directo en tu calendario.',
      ctaPrimary: 'Comenzar Ahora — Sin Plazo Forzoso',
      ctaSecondary: 'Ver Cómo Funciona',
      bullet1: 'Responde a clientes en menos de 10 segundos',
      bullet2: 'Filtra a compradores reales de curiosos',
      bullet3: 'Agenda citas automáticamente en tu calendario',
      bullet4: 'Funciona 24/7 — incluyendo fines de semana y festivos',
      rating: 'Evaluado 4.9/5 por más de 500 empresas de servicios',
      metricsLeads: 'Prospectos Atendidos',
      metricsHours: 'Horas Ahorradas',
      metricsSatisfaction: 'Satisfacción',
    },
    problem: {
      badge: '¿TE IDENTIFICAS?',
      title: 'Toda empresa que anuncia en línea se enfrenta a esto',
      subtitle: 'El problema no es el anuncio. Es lo que pasa después de que el prospecto envía un mensaje.',
      pain1Title: 'El prospecto envió mensaje y nadie respondió',
      pain1Desc: 'Mientras estás atendiendo, operando o durmiendo, decenas de personas envían mensajes y no reciben respuesta. Cuando lo ves, ya se fueron con la competencia.',
      pain2Title: 'Fin de semana = dinero tirado a la basura',
      pain2Desc: 'Tus anuncios corren sábado y domingo, pero no hay nadie para responder. Más del 70% de los mensajes se quedan sin respuesta.',
      pain3Title: 'Horas perdidas negociando horarios',
      pain3Desc: 'Un ir y venir infinito para acordar día y hora de una cita. Cuando por fin se agenda, el 40% no se presenta.',
    },
    howItWorks: {
      badge: 'LISTO EN 5 MINUTOS',
      title: 'Configuración simple, resultado inmediato',
      subtitle: 'No necesitas conocimientos técnicos. En 3 pasos rápidos, tu WhatsApp empieza a responder solo.',
      step1Title: 'Conecta tu WhatsApp',
      step1Desc: 'Escanea el código QR con tu celular. Toma menos de 1 minuto y sigues usando tu número actual normalmente.',
      step2Title: 'Registra tus servicios',
      step2Desc: 'Ingresa tus servicios, precios y preguntas frecuentes. La IA aprende al instante cómo habla y atiende tu empresa.',
      step3Title: 'Recibe citas en piloto automático',
      step3Desc: 'Listo. La IA responde a tus prospectos en segundos, filtra a quienes quieren comprar y agenda citas directo en tu Google Calendar.',
    },
    bento: {
      badge: 'CÓMO LO RESUELVE ZELO',
      title: 'Atención inteligente que realmente entiende tu negocio',
      subtitle: 'No es un bot rígido de &quot;marca 1 para...&quot; — es una IA que aprende tus servicios, precios y forma de hablar, y atiende a cada cliente como si fueras tú.',
      card1Badge: 'HISTORIAL DEL CLIENTE',
      card1Title: 'Recuerda a cada prospecto automáticamente',
      card1Desc: 'La IA guarda lo que cada prospecto preguntó, qué servicio le interesó y cuándo fue el último contacto. La próxima vez, la conversación sigue donde se quedó.',
      card2Badge: 'CAPTACIÓN INSTANTÁNEA',
      card2Title: 'Del anuncio a la conversación en 5 segundos',
      card2Desc: 'Cuando alguien llena tu formulario en Instagram o Facebook, la IA inicia la conversación en WhatsApp en menos de 5 segundos y agenda la cita en tu calendario.',
      card3Badge: 'RESCATE AUTOMÁTICO',
      card3Title: 'Retoma contactos que dejaron de responder',
      card3Desc: 'Identifica prospectos que dejaron de responder y envía un mensaje personalizado para retomar la conversación sin parecer spam.',
      card3Metric: '+28% ventas recuperadas',
      card4Badge: 'REPORTE SEMANAL',
      card4Title: 'Resumen de resultados directo en tu WhatsApp',
      card4Desc: 'Cada lunes por la mañana recibes un resumen con cuántos prospectos fueron atendidos, citas agendadas y ventas estimadas de la semana.',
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
      card3Desc: 'Carruseles y publicaciones estratégicas creadas con IA respetando tu línea gráfica.',
    },
    comparison: {
      badge: 'COMPARA Y DECIDE',
      title: 'Atención manual vs. Atención con Zelo',
      subtitle: '¿Cuánto cuesta seguir perdiendo clientes por demora?',
      traditionalLabel: 'Atención Manual',
      traditionalBadge: 'Costoso y Lento',
      trad1Title: 'Demora en responder',
      trad1Desc: 'Tiempo promedio de 45 minutos a 4 horas para dar la primera respuesta. Los prospectos pierden el interés rápidamente.',
      trad2Title: 'Fin de semana sin atención',
      trad2Desc: 'Anuncios corriendo sábado y domingo sin nadie para responder. Más del 70% de los mensajes sin respuesta.',
      trad3Title: 'Alto costo de personal',
      trad3Desc: 'Contratación de empleados por turnos, cargas laborales y capacitación constante para cada nuevo miembro.',
      trad4Title: 'Agendamiento manual y lento',
      trad4Desc: 'Intercambio infinito de mensajes para acordar hora. Tasa de ausencias mayor al 40% sin recordatorios automáticos.',
      tradResult: 'Resultado: conversión de 2% a 4% de los anuncios',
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
      subtitle: 'Ajusta el número de prospectos que recibe tu empresa al mes y descubre cuántas citas extra agenda Zelo para ti.',
      leadsLabel: 'Prospectos mensuales:',
      timeSaved: 'Horas ahorradas/mes:',
      moneySaved: 'Ahorro estimado:',
      meetingsLabel: 'Citas agendadas:',
      cardTitle: 'Simulador de Facturación',
      cardSubtitle: 'Proyección basada en respuesta en menos de 10s en WhatsApp',
      conversionRate: 'Tasa de Conversión: 24.2%',
    },
    testimonials: {
      badge: 'LO QUE DICEN NUESTROS CLIENTES',
      title: 'Resultados reales de empresas como la tuya',
      subtitle: 'Mira cómo empresas de servicios están ahorrando tiempo y cerrando más clientes con Zelo.',
      t1Name: 'Dra. Camila Souza',
      t1Role: 'Clínica Estética • Ciudad de México',
      t1Quote: 'Antes perdía al menos 3 clientes por semana porque no podía responder rápido. Con Zelo, mi agenda siempre está llena y no tengo que estar pegada al celular.',
      t1Metric: '+34 citas/mes',
      t2Name: 'Rafael Mendes',
      t2Role: 'Agente Inmobiliario • Guadalajara',
      t2Quote: 'Perdía 2 horas al día respondiendo las mismas preguntas en WhatsApp. Ahora la IA lo hace y yo me enfoco en cerrar ventas. Mi facturación subió 40% en 2 meses.',
      t2Metric: '+40% facturación',
      t3Name: 'Ana Carolina Lima',
      t3Role: 'Salón de Belleza • Monterrey',
      t3Quote: 'A mis clientes les encanta la rapidez. Envían mensaje y en segundos reciben los horarios disponibles. La tasa de faltas se redujo a la mitad.',
      t3Metric: '-50% faltas',
    },
    plans: {
      badge: 'SIN PLAZO FORZOSO \u00b7 CANCELA CUANDO QUIERAS',
      title: '¿Cuánto cuesta tener un asesor que nunca duerme?',
      subtitle: 'Menos que un asistente. Y funciona 24 horas al día, 7 días a la semana, sin descansos ni complicaciones.',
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
      growthDesc: 'Para agencias y traffickers enfocados en anuncios y contenido.',
      growthPrice: '$ 59 USD',
      recommended: '★ MÁS POPULAR',
      perMonth: '/mes',
      selectBasic: 'Empezar con Esencial',
      selectIntermediate: 'Elegir Crecimiento',
      selectPremium: 'Quiero Profesional',
      selectGrowth: 'Contratar Tráfico',
      lgpdBadge: '100% SEGURO',
      lgpdTitle: 'Tus datos protegidos',
      lgpdDesc: 'Entorno cifrado exclusivo. Datos de prospectos 100% protegidos con salvaguardas de IA.',
    },
    faq: {
      badge: 'PREGUNTAS FRECUENTES',
      title: 'Resuelve tus dudas antes de empezar',
      subtitle: 'Respuestas directas a las preguntas más comunes sobre Zelo.AI.',
      q1: '¿Es difícil de configurar?',
      a1: 'No. Escaneas el código QR de WhatsApp, registras tus servicios y precios, y en menos de 5 minutos ya está funcionando. Sin conocimientos técnicos.',
      q2: '¿Se darán cuenta mis clientes de que es un robot?',
      a2: 'La IA de Zelo conversa de forma natural, en el tono de voz de tu marca. Entiende el contexto, responde preguntas específicas y agenda citas como una recepcionista capacitada.',
      q3: '¿Funciona para mi tipo de negocio?',
      a3: 'Sí. Zelo funciona para cualquier negocio de servicios que reciba prospectos por WhatsApp: clínicas, consultorios, salones, inmobiliarias, despachos, gimnasios y más.',
      q4: '¿Puedo seguir atendiendo manualmente cuando quiera?',
      a4: 'Sí. Zelo opera en modo híbrido. Puedes tomar cualquier conversación en cualquier momento y la IA se pausa automáticamente en esa conversación.',
      q5: '¿Y si quiero cancelar?',
      a5: 'Sin plazo forzoso y sin penalización. Cancelas cuando quieras desde tu panel sin burocracia.',
      q6: '¿La IA reemplazará a mi equipo?',
      a6: 'No. Zelo se encarga del trabajo repetitivo — responder preguntas frecuentes, confirmar horarios, filtrar curiosos. Esto libera a tu equipo para enfocar se en el cierre de ventas.',
    },
    finalCta: {
      title: 'Tu próximo cliente está enviando un mensaje ahora mismo. ¿Quién le va a responder?',
      subtitle: 'Configura en 5 minutos y no vuelvas a perder una venta por demora en WhatsApp.',
      cta: 'Comenzar Ahora — Sin Plazo Forzoso',
      trust: 'Sin plazo forzoso \u00b7 Configuración en 5 min \u00b7 Soporte humano en español',
    },
    moat: {
      title: 'Tus datos protegidos con seguridad total',
      desc: 'Tus datos comerciales y directorio de prospectos están 100% protegidos en un entorno cifrado exclusivo de tu empresa con salvaguardas de IA.',
      badge: '100% SEGURO',
    },
    footer: {
      rights: 'Plataforma de atención comercial inteligente.',
    },
    dashboard: {
      welcome: 'Bienvenido a Zelo.AI',
      overview: 'Vista General',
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
      totalLeads: 'Prospectos Totales',
      qualifiedLeads: 'Prospectos Calificados',
      conversionRate: 'Tasa de Conversión',
      hoursSaved: 'Horas Ahorradas',
      revenueEstimated: 'Ingresos Estimados',
      recoveredRevenue: 'Facturación Recuperada',
      completedAppointments: 'Citas Agendadas',
      botStatus: 'Estado del Bot',
      connected: 'WhatsApp Conectado',
      slaResponse: 'SLA Respuesta: <10s 24/7',
      newAppointment: 'Nueva Cita',
      recentAttendances: 'Atenciones Recientes',
      lead: 'Prospecto',
      channel: 'Canal',
      qualificationStage: 'Etapa de Calificación',
      dateTime: 'Fecha y Hora',
      action: 'Acción',
      viewChat: 'Ver Chat',
      knowledgeLockin: 'Retención de Conocimiento',
      learnedFaqs: 'preguntas aprendidas',
      objectionMining: 'Minería Automática de Objeciones',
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
      statusEscalated: 'Ejecutivo Humano',
      typeMessage: 'Escribe un mensaje...',
      send: 'Enviar',
      humanAgent: 'Ejecutivo Humano',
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
      welcome: '¡Hola! Soy Zelo Copilot, tu asistente de soporte especializado en México. ¿En qué te ayudo hoy a configurar o escalar tu plataforma?',
      title: 'Zelo Copilot',
      subtitle: 'Soporte Zelo.AI',
      placeholder: 'Haz una pregunta sobre Zelo.AI...',
      sending: 'Consultando base de conocimiento...',
      errorConnection: 'Error de conexión con soporte. Por favor reintenta en un momento.',
      closeSupport: 'Cerrar Soporte',
    },
  },
  'es-CO': {
    nav: {
      solutions: 'Cómo Funciona',
      features: 'Módulos',
      lgpd: 'Seguridad',
      plans: 'Planes',
      comparison: 'Comparativa',
      calculator: 'Calculadora',
      harness: 'Harness IA',
      experience: 'Demostración',
      login: 'Iniciar Sesión',
      signup: 'Comenzar Ahora',
    },
    hero: {
      badge: 'ATENCIÓN COMERCIAL CON IA PARA PYMES',
      titleLine1: 'Deja de perder ventas por',
      titleGradient: 'demoras en WhatsApp.',
      titleLine2: '',
      subtitle: 'Tu empresa responde a prospectos en WhatsApp en menos de 10 segundos, 24 horas al día. La IA califica a quien realmente quiere comprar y agenda citas directo en tu calendario.',
      ctaPrimary: 'Comenzar Ahora — Sin Permanencia',
      ctaSecondary: 'Ver Cómo Funciona',
      bullet1: 'Responde a clientes en menos de 10 segundos',
      bullet2: 'Filtra a compradores reales de curiosos',
      bullet3: 'Agenda citas automáticamente en tu calendario',
      bullet4: 'Funciona 24/7 — incluidos fines de semana y festivos',
      rating: 'Evaluado 4,9/5 por más de 500 empresas de servicios',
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
      pain3Desc: 'Idas y vueltas infinitas para acordar día y hora de una consulta. Cuando por fin se agenda, el 40% no aparece.',
    },
    howItWorks: {
      badge: 'LISTO EN 5 MINUTOS',
      title: 'Configuración simple, resultado inmediato',
      subtitle: 'No necesitas conocimientos técnicos. En 3 pasos rápidos, tu WhatsApp empieza a responder solo.',
      step1Title: 'Conecta tu WhatsApp',
      step1Desc: 'Escanea el código QR con tu celular. Toma menos de 1 minuto y sigues usando tu línea actual normalmente.',
      step2Title: 'Registra tus servicios',
      step2Desc: 'Ingresa tus servicios, precios y preguntas frecuentes. La IA aprende al instante cómo habla y atiende tu empresa.',
      step3Title: 'Recibe citas en piloto automático',
      step3Desc: 'Listo. La IA responde a tus prospectos en segundos, filtra a quienes quieren comprar y agenda citas directo en tu Google Calendar.',
    },
    bento: {
      badge: 'CÓMO LO RESUELVE ZELO',
      title: 'Atención inteligente que realmente entiende tu negocio',
      subtitle: 'No es un bot rígido de &quot;marque 1 para...&quot; — es una IA que aprende tus servicios, precios y forma de hablar, y atiende a cada cliente como si fueras tú.',
      card1Badge: 'HISTORIAL DEL CLIENTE',
      card1Title: 'Recuerda a cada prospecto automáticamente',
      card1Desc: 'La IA guarda lo que cada prospecto preguntó, qué servicio le interesó y cuándo fue el último contacto. La próxima vez, la conversación sigue donde se quedó.',
      card2Badge: 'CAPTACIÓN INSTANTÁNEA',
      card2Title: 'Del anuncio a la conversación en 5 segundos',
      card2Desc: 'Cuando alguien llena tu formulario en Instagram o Facebook, la IA inicia la conversación en WhatsApp en menos de 5 segundos y agenda la cita en tu calendario.',
      card3Badge: 'RESCATE AUTOMÁTICO',
      card3Title: 'Retoma contactos que dejaron de responder',
      card3Desc: 'Identifica prospectos que dejaron de responder y envía un mensaje personalizado para retomar la conversación sin parecer spam.',
      card3Metric: '+28% ventas recuperadas',
      card4Badge: 'REPORTE SEMANAL',
      card4Title: 'Resumen de resultados directo en tu WhatsApp',
      card4Desc: 'Cada lunes por la mañana recibes un resumen en WhatsApp mostrando cuántos prospectos fueron atendidos, citas agendadas e ingresos estimados de la semana.',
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
      cardTitle: 'Simulador de Facturación',
      cardSubtitle: 'Proyección basada en respuesta en menos de 10s en WhatsApp',
      conversionRate: 'Tasa de Conversión: 24.2%',
    },
    testimonials: {
      badge: 'LO QUE DICEN NUESTROS CLIENTES',
      title: 'Resultados reales de empresas como la tuya',
      subtitle: 'Mira cómo empresas de servicios están ahorrando tiempo y cerrando más clientes con Zelo.',
      t1Name: 'Dra. Camila Souza',
      t1Role: 'Clínica de Estética • São Paulo',
      t1Quote: 'Antes perdía al menos 3 clientes por semana porque no lograba responder rápido. Con Zelo, mi agenda está siempre llena y ni siquiera tengo que mirar el celular.',
      t1Metric: '+34 citas/mes',
      t2Name: 'Rafael Mendes',
      t2Role: 'Corredor de Inmuebles • Belo Horizonte',
      t2Quote: 'Gastaba 2 horas al día respondiendo las mismas preguntas en WhatsApp. Ahora la IA lo hace y me enfoco en cerrar negocios. Mis ingresos subieron un 40% en 2 meses.',
      t2Metric: '+40% facturación',
      t3Name: 'Ana Carolina Lima',
      t3Role: 'Salón de Belleza • Curitiba',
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
      lgpdBadge: '100% SEGURO',
      lgpdTitle: 'Tus datos protegidos',
      lgpdDesc: 'Entorno cifrado exclusivo. Datos de prospectos 100% protegidos con salvaguardas de IA.',
    },
    faq: {
      badge: 'PREGUNTAS FRECUENTES',
      title: 'Resuelve tus dudas antes de empezar',
      subtitle: 'Respuestas directas a las preguntas más comunes sobre Zelo.AI.',
      q1: '¿Es difícil de configurar?',
      a1: 'No. Escaneas el código QR de WhatsApp, registras tus servicios y precios, y en menos de 5 minutos ya está funcionando. Sin conocimientos técnicos.',
      q2: '¿Se darán cuenta mis clientes de que es un robot?',
      a2: 'La IA de Zelo conversa de forma natural, en el tono de voz de tu marca. Entiende el contexto, responde preguntas específicas y agenda citas como una recepcionista capacitada.',
      q3: '¿Funciona para mi tipo de negocio?',
      a3: 'Sí. Zelo funciona para cualquier negocio de servicios que reciba prospectos por WhatsApp: clínicas, consultorios, salones, inmobiliarias, oficinas, gimnasios y más.',
      q4: '¿Puedo seguir atendiendo manualmente cuando quiera?',
      a4: 'Sí. Zelo opera en modo híbrido. Puedes tomar cualquier conversación en cualquier momento y la IA se pausa automáticamente en esa conversación.',
      q5: '¿Y si quiero cancelar?',
      a5: 'Sin cláusula de permanencia y sin penalización. Cancelas cuando quieras desde tu panel sin burocracia.',
      q6: '¿La IA reemplazará a mi equipo?',
      a6: 'No. Zelo se encarga del trabajo repetitivo — responder preguntas frecuentes, confirmar horarios, filtrar curiosos. Esto libera a tu equipo para enfocarse en la atención presencial.',
    },
    finalCta: {
      title: 'Tu próximo cliente está enviando un mensaje ahora mismo. ¿Quién le va a responder?',
      subtitle: 'Configura en 5 minutos y no vuelvas a perder una venta por demora en WhatsApp.',
      cta: 'Comenzar Ahora — Sin Permanencia',
      trust: 'Sin permanencia \u00b7 Configuración en 5 min \u00b7 Soporte humano en español',
    },
    moat: {
      title: 'Protección y Privacidad Total de tus Datos',
      desc: 'Tus contactos y conversaciones permanecen 100% cifrados y aislados en tu propia empresa.',
      badge: '100% SEGURO',
    },
    footer: {
      rights: 'Plataforma de Automatización Comercial Inteligente.',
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
      recoveredRevenue: 'Ingresos Recuperados',
      completedAppointments: 'Citas Confirmadas',
      botStatus: 'Estado del Bot',
      connected: 'WhatsApp Conectado',
      slaResponse: 'SLA Respuesta: <10s 24/7',
      newAppointment: 'Nueva Cita',
      recentAttendances: 'Atenciones Recientes',
      lead: 'Lead',
      channel: 'Canal',
      qualificationStage: 'Etapa de Calificación',
      dateTime: 'Fecha y Hora',
      action: 'Acción',
      viewChat: 'Ver Chat',
      knowledgeLockin: 'Retención de Conocimiento',
      learnedFaqs: 'preguntas aprendidas',
      objectionMining: 'Minería Automática de Objeciones',
      totalAnalyzed: 'Total analizado',
      manageFaqs: 'Gestionar Base de Conocimiento →',
    },
    chat: {
      activeSessions: 'Sesiones Activas',
      leadDetails: 'Detalles del Lead',
      statusQualifying: 'Calificando',
      statusScheduling: 'Agendando Cita',
      statusConfirming: 'Confirmando',
      statusCompleted: 'Cita Confirmada',
      statusEscalated: 'Asesor Humano',
      typeMessage: 'Escribe un mensaje...',
      send: 'Enviar',
      humanAgent: 'Asesor Humano',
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
      welcome: '¡Hola! Soy Zelo Copilot, tu asistente de soporte en Colombia. ¿En qué te ayudo a resolver o configurar hoy?',
      title: 'Zelo Copilot',
      subtitle: 'Soporte Zelo.AI',
      placeholder: 'Escribe tu consulta sobre Zelo.AI...',
      sending: 'Buscando en la base de conocimiento...',
      errorConnection: 'Error de conexión. Inténtalo de nuevo en unos momentos.',
      closeSupport: 'Cerrar Soporte',
    },
  },
  'es-AR': {
    nav: {
      solutions: 'Cómo Funciona',
      features: 'Recursos',
      lgpd: 'Seguridad',
      plans: 'Planes',
      comparison: 'Comparativa',
      calculator: 'Calculadora',
      harness: 'Harness IA',
      experience: 'Demostración',
      login: 'Iniciar Sesión',
      signup: 'Comenzar Ahora',
    },
    hero: {
      badge: 'ATENCIÓN COMERCIAL CON IA PARA PYMES',
      titleLine1: 'Dejá de perder ventas por',
      titleGradient: 'demoras en WhatsApp.',
      titleLine2: '',
      subtitle: 'Tu empresa responde a clientes en WhatsApp en menos de 10 segundos, 24 horas al día. La IA califica a quien realmente quiere comprar y agenda turnos directo en tu calendario.',
      ctaPrimary: 'Comenzar Ahora — Sin Permanencia',
      ctaSecondary: 'Ver Cómo Funciona',
      bullet1: 'Responde a clientes en menos de 10 segundos',
      bullet2: 'Filtrá a compradores reales de curiosos',
      bullet3: 'Agendá turnos automáticamente en tu calendario',
      bullet4: 'Funciona 24/7 — incluidos fines de semana y feriados',
      rating: 'Evaluado 4,9/5 por más de 500 empresas de servicios',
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
      pain3Desc: 'Idas y vueltas infinitas para acordar día y hora de una consulta. Cuando por fin se agenda, el 40% no aparece.',
    },
    howItWorks: {
      badge: 'LISTO EN 5 MINUTOS',
      title: 'Configuración simple, resultado inmediato',
      subtitle: 'No necesitás conocimientos técnicos. En 3 pasos rápidos, tu WhatsApp empieza a responder solo.',
      step1Title: 'Conectá tu WhatsApp',
      step1Desc: 'Escaneá el código QR con tu celular. Lleva menos de 1 minuto y seguís usando tu número actual con normalidad.',
      step2Title: 'Cargá tus servicios',
      step2Desc: 'Ingresá tus servicios, precios y preguntas frecuentes. La IA aprende al instante cómo habla y atiende tu empresa.',
      step3Title: 'Recibí turnos en piloto automático',
      step3Desc: 'Listo. La IA responde a tus clientes en segundos, filtra a quienes quieren comprar y reserva turnos directo en tu Google Calendar.',
    },
    bento: {
      badge: 'CÓMO LO RESUELVE ZELO',
      title: 'Atención inteligente que realmente entiende tu negocio',
      subtitle: 'No es un bot rígido de &quot;marque 1 para...&quot; — es una IA que aprende tus servicios, precios y forma de hablar, y atiende a cada cliente como si fueras vos.',
      card1Badge: 'MEMORIA DEL CLIENTE',
      card1Title: 'Recuerda a cada cliente automáticamente',
      card1Desc: 'La IA guarda lo que cada cliente preguntó, qué servicio le interesó y cuándo fue el último contacto. La próxima vez, la conversación sigue donde se quedó.',
      card2Badge: 'CAPTURA INSTANTÁNEA',
      card2Title: 'Del anuncio a la conversación en 5 segundos',
      card2Desc: 'Cuando alguien completa tu formulario en Instagram o Facebook, la IA inicia la conversación en WhatsApp en menos de 5 segundos y ya agenda el turno en tu calendario.',
      card3Badge: 'RECUPERACIÓN AUTOMÁTICA',
      card3Title: 'Retoma contactos que desaparecieron',
      card3Desc: 'Identifica clientes que dejaron de responder y envía un mensaje personalizado para retomar la conversación sin parecer spam.',
      card3Metric: '+28% ventas recuperadas',
      card4Badge: 'REPORTE SEMANAL',
      card4Title: 'Resumen de resultados directo en tu WhatsApp',
      card4Desc: 'Cada lunes por la mañana recibís un resumen en WhatsApp mostrando cuántos clientes fueron atendidos, turnos agendados e ingresos estimados de la semana.',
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
      cardTitle: 'Simulador de Facturación',
      cardSubtitle: 'Proyección basada en respuesta en menos de 10s en WhatsApp',
      conversionRate: 'Tasa de Conversión: 24,2%',
    },
    testimonials: {
      badge: 'LO QUE DICEN NUESTROS CLIENTES',
      title: 'Resultados reales de empresas como la tuya',
      subtitle: 'Mirá cómo empresas de servicios están ahorrando tiempo y cerrando más clientes con Zelo.',
      t1Name: 'Dra. Camila Souza',
      t1Role: 'Clínica de Estética • São Paulo',
      t1Quote: 'Antes perdía al menos 3 clientes por semana porque no podía responder rápido. Con Zelo, mi agenda está siempre llena y ni siquiera tengo que mirar el celular.',
      t1Metric: '+34 turnos/mes',
      t2Name: 'Rafael Mendes',
      t2Role: 'Agente Inmobiliario • Belo Horizonte',
      t2Quote: 'Perdía 2 horas al día respondiendo a las mismas preguntas en WhatsApp. Ahora la IA lo hace y yo me concentro en cerrar ventas. Mi facturación subió un 40% en 2 meses.',
      t2Metric: '+40% facturación',
      t3Name: 'Ana Carolina Lima',
      t3Role: 'Salón de Belleza • Curitiba',
      t3Quote: 'A mis clientes les encanta la rapidez. Envían un mensaje y en segundos reciben los horarios disponibles. La tasa de ausencias se redujo a la mitad.',
      t3Metric: '-50% ausencias',
    },
    plans: {
      badge: 'SIN PERMANENCIA \u00b7 CANCELÁ CUANDO QUIERAS',
      title: '¿Cuánto cuesta tener un atendente que nunca duerme?',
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
      lgpdBadge: '100% SEGURO',
      lgpdTitle: 'Tus datos protegidos',
      lgpdDesc: 'Entorno encriptado exclusivo. Datos de clientes 100% protegidos con salvaguardas de IA.',
    },
    faq: {
      badge: 'PREGUNTAS FRECUENTES',
      title: 'Resolvé tus dudas antes de empezar',
      subtitle: 'Respuestas directas a las preguntas más comunes sobre Zelo.AI.',
      q1: '¿Es difícil de configurar?',
      a1: 'No. Escaneás el código QR de WhatsApp, registrás tus servicios y precios, y en menos de 5 minutos ya está funcionando. No necesitás conocimientos técnicos.',
      q2: '¿Se darán cuenta mis clientes de que es un robot?',
      a2: 'La IA de Zelo conversa de forma natural, en el tono de voz de tu marca. Entiende el contexto, responde preguntas específicas sobre tus servicios y agenda consultas como una recepcionista entrenada.',
      q3: '¿Funciona para mi tipo de negocio?',
      a3: 'Sí. Zelo funciona para cualquier negocio de servicios que reciba clientes por WhatsApp: clínicas, consultorios, salones, inmobiliarias, gimnasios, tiendas de mascotas y más.',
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
      trust: 'Sin permanencia \u00b7 Configuración en 5 min \u00b7 Soporte humano en español',
    },
    moat: {
      title: 'Tus datos protegidos con seguridad total (LGPD)',
      desc: 'Tus datos comerciales y contactos están 100% protegidos en un entorno encriptado exclusivo para tu empresa con salvaguardas de IA.',
      badge: '100% SEGURO',
    },
    footer: {
      rights: 'Plataforma de atención comercial inteligente.',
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
      slaResponse: 'SLA Respuesta: <10s 24/7',
      newAppointment: 'Nuevo Turno',
      recentAttendances: 'Atenciones Recientes',
      lead: 'Lead',
      channel: 'Canal',
      qualificationStage: 'Etapa de Calificación',
      dateTime: 'Fecha y Hora',
      action: 'Acción',
      viewChat: 'Ver Chat',
      knowledgeLockin: 'Retención de Conocimiento',
      learnedFaqs: 'preguntas aprendidas',
      objectionMining: 'Minería Automática de Objeciones',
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
      statusEscalated: 'Agente Humano',
      typeMessage: 'Escribí un mensaje...',
      send: 'Enviar',
      humanAgent: 'Agente Humano',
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
  if (locale === 'es-ES' || locale.startsWith('es')) return dictionaries['es-ES'];
  return dictionaries['pt-BR'];
}

export function getCurrencyDetails(locale?: string, customSymbol?: string) {
  const loc = locale || 'pt-BR';
  if (loc === 'en-US') {
    return { currency: 'USD', symbol: customSymbol || '$' };
  }
  if (loc === 'es-ES' || loc.startsWith('es')) {
    return { currency: 'EUR', symbol: customSymbol || '€' };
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
    const formatted = amount.toLocaleString(loc, { style: 'currency', currency });
    return formatted;
  } catch {
    return `${symbol} ${amount.toLocaleString(loc)}`;
  }
}
