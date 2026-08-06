/**
 * Zelo.AI i18n & Internationalization Module
 * Supports: pt-BR (Portuguese), en-US (English), es-ES (Spanish Spain)
 */

export type SupportedLocale = 'pt-BR' | 'en-US' | 'es-ES';

export interface TranslationDictionary {
  nav: {
    solutions: string;
    features: string;
    lgpd: string;
    plans: string;
    comparison: string;
    calculator: string;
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
  };
  calculator: {
    badge: string;
    title: string;
    subtitle: string;
    leadsLabel: string;
    timeSaved: string;
    moneySaved: string;
    cardTitle: string;
    cardSubtitle: string;
    conversionRate: string;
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
}

export const dictionaries: Record<SupportedLocale, TranslationDictionary> = {
  'pt-BR': {
    nav: {
      solutions: 'Soluções',
      features: 'Recursos em Bento Grid',
      lgpd: 'Proteção LGPD',
      plans: 'Planos',
      comparison: 'Jeito Zelo vs Tradicional',
      calculator: 'Calculadora de ROI',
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
  },
  'en-US': {
    nav: {
      solutions: 'Solutions',
      features: 'Bento Grid Features',
      lgpd: 'GDPR Protection',
      plans: 'Pricing',
      comparison: 'Zelo vs Traditional',
      calculator: 'ROI Calculator',
      harness: 'AI Harness',
      experience: 'Demo',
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
      cardTitle: 'ROI & Sales Growth Calculator',
      cardSubtitle: 'Audited projection based on <10s WhatsApp response times',
      conversionRate: 'Conversion Rate: 24.2%',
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
  },
  'es-ES': {
    nav: {
      solutions: 'Soluciones',
      features: 'Recursos en Bento Grid',
      lgpd: 'Protección LGPD',
      plans: 'Planes',
      comparison: 'Método Zelo vs Tradicional',
      calculator: 'Calculadora ROI',
      harness: 'Harness IA',
      experience: 'Demostración',
      login: 'Iniciar Sesión',
      signup: 'Empezar Ahora',
    },
    hero: {
      badge: 'PLATAFORMA COMERCIAL #1 PARA QUIENES VENDEN CON ANUNCIOS',
      titleLine1: 'Nunca más pierdas un cliente por',
      titleGradient: 'demora en WhatsApp',
      titleLine2: '.',
      subtitle: 'Zelo.AI atiende a tus prospectos de anuncios Meta en <10 segundos en WhatsApp e Instagram DM, califica el interés real y programa citas automáticamente en tu agenda.',
      ctaPrimary: 'Activar Operación Comercial',
      ctaSecondary: 'Demostración Interactiva',
      bullet1: 'Respuesta Comercial en <10s 24/7',
      bullet2: 'Calificación Automática (Meta Lead Ads)',
      bullet3: 'Agendamiento en Google Calendar',
      bullet4: 'Atribución de ROI Real por Anuncio',
      rating: '4.9/5.0 por más de 500 PyMEs de servicios',
      metricsLeads: 'Leads Atendidos',
      metricsHours: 'Horas Ahorradas',
      metricsSatisfaction: 'Satisfacción',
    },
    howItWorks: {
      badge: 'IMPLEMENTACIÓN SIN COMPLEJIDAD',
      title: 'Cómo Funciona en 3 Pasos Sencillos',
      subtitle: 'En menos de 5 minutos tu empresa activa un agente comercial inteligente listo para responder a clientes y agendar reuniones 24/7.',
      step1Title: '1. Conecta el Código QR',
      step1Desc: 'Escanea el código QR de tu WhatsApp y conecta tu cuenta de Instagram en menos de 1 minuto sin cambiar tu número actual.',
      step2Title: '2. Enseña sobre tu Negocio',
      step2Desc: 'Registra tus productos, servicios, precios y preguntas frecuentes. La IA aprende al instante el tono de voz de tu marca.',
      step3Title: '3. Recibe Citas 24/7',
      step3Desc: 'El agente responde en segundos, califica a compradores reales y programa citas automáticamente en tu Google Calendar.',
    },
    bento: {
      badge: 'CARACTERÍSTICAS DE ALTA FIDELIDAD',
      title: 'Arquitectura Comercial a Largo Plazo',
      subtitle: 'Olvida los bots genéricos de menú de opciones. Zelo combina memoria contextual continua, reserva de reuniones y reconexión activa de ventas.',
      card1Badge: 'MEMORIA CONTEXTUAL',
      card1Title: 'CRM Memory: Memoria Continua del Cliente',
      card1Desc: 'El agente inteligente guarda preferencias pasadas, presupuestos consultados y objeciones de cada lead para interacciones hiperpersonalizadas.',
    },
    solutions: {
      badge: 'CARACTERÍSTICAS',
      title: 'Soluciones Integradas',
      subtitle: 'Todo lo que tu empresa necesita para escalar atención y ventas.',
      card1Title: 'Agente WhatsApp 24/7',
      card1Desc: 'Califica leads, responde a preguntas frecuentes y reserva consultas automáticamente.',
      card2Title: 'Generador de Anuncios',
      card2Desc: 'Crea copies de alta conversión para Meta Ads y Google Ads en un clic.',
      card3Title: 'Carruseles de Instagram',
      card3Desc: 'Publicaciones estratégicas creadas por IA respetando la identidad de tu marca.',
    },
    comparison: {
      badge: 'COMPARACIÓN',
      title: 'Método Zelo vs Tradicional',
      subtitle: 'Compara costes y eficiencia de la IA autónoma frente a agencias tradicionales.',
      zeloWay: 'Método Zelo.AI',
      traditionalWay: 'Agencia Tradicional',
    },
    calculator: {
      badge: 'SIMULADOR DE IMPACTO COMERCIAL',
      title: 'Calcula los Ingresos Recuperados',
      subtitle: 'Mueve el selector según tu volumen mensual de leads y descubre cuántas reuniones extra agendamos para tu negocio.',
      leadsLabel: 'Leads mensuales:',
      timeSaved: 'Horas ahorradas/mes:',
      moneySaved: 'Ahorro estimado:',
      cardTitle: 'Calculadora de ROI y Nuevas Ventas',
      cardSubtitle: 'Proyección auditada basada en atenciones en <10s en WhatsApp',
      conversionRate: 'Tasa de Conversión: 24.2%',
    },
    plans: {
      badge: 'PLANES DE INVERSIÓN SIN PERMANENCIA',
      title: 'Elige la Solución Ideal para Tu Negocio',
      subtitle: 'Aumenta tus ingresos con atención inmediata, automatización de citas y anuncios que atraen clientes reales.',
      basicTitle: 'Plan Basic',
      basicDesc: 'Atención Comercial 24/7 para no perder ventas por demora.',
      basicPrice: '39 €',
      intermediateTitle: 'Intermediate',
      intermediateDesc: 'Máquina de Ventas y Anuncios para quien invierte en tráfico.',
      intermediatePrice: '79 €',
      premiumTitle: 'Premium Scale',
      premiumDesc: 'Infraestructura y Brand Engine con tono de voz exclusivo.',
      premiumPrice: '159 €',
      growthTitle: 'Growth Ads',
      growthDesc: 'Tráfico y Agencias enfocados en anuncios sin bot de atención.',
      growthPrice: '59 €',
      recommended: '★ RECOMENDADO',
      perMonth: '/mes',
      selectBasic: 'Empezar en Basic (39 €)',
      selectIntermediate: 'Quiero Intermediate (79 €)',
      selectPremium: 'Elegir Premium (159 €)',
      selectGrowth: 'Suscribir Growth Ads (59 €)',
    },
    moat: {
      title: 'Total Seguridad y Privacidad para tus Clientes (LGPD)',
      desc: 'Tus datos comerciales y contactos están 100% protegidos en un entorno encriptado exclusivo para tu empresa con salvaguardas de IA.',
      badge: '100% LGPD COMPLIANT',
    },
    footer: {
      rights: 'Plataforma de Automatización Comercial Inteligente.',
    },
    dashboard: {
      welcome: 'Bienvenido a Zelo.AI',
      overview: 'Resumen',
      posts: 'Posts y Contenido',
      ads: 'Anuncios y Tráfico',
      chat: 'Chat en Vivo',
      settings: 'Configuración',
      totalLeads: 'Total de Leads',
      conversionRate: 'Tasa de Conversión',
      hoursSaved: 'Horas Ahorradas',
      revenueEstimated: 'Ingresos Estimados',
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
