'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { 
  CheckCircle2, ShieldCheck, ArrowRight, ArrowLeft, Lock, CreditCard, Sparkles
} from 'lucide-react';
import ZeloLogo from '@/components/ZeloLogo';
import ZeloThemeBackground from '@/components/ZeloThemeBackground';
import ThemeToggle from '@/components/ThemeToggle';

interface TierOption {
  id: string;
  name: string;
  priceBrl: number;
  priceMxn: number;
  priceUsd: number;
  period: string;
  popular?: boolean;
  description: string;
  features: string[];
}

const TIERS: Record<string, TierOption> = {
  basic: {
    id: 'basic',
    name: 'Plano Basic',
    priceBrl: 199,
    priceMxn: 699,
    priceUsd: 39,
    period: '/mês',
    description: 'Atendimento Comercial 24/7 no WhatsApp + Instagram DM para não perder vendas por demora.',
    features: [
      'Atendente Virtual no WhatsApp + Instagram DM (Resposta em <10s)',
      'Resposta a dúvidas frequentes de serviços e preços 24/7',
      'Agendamento automático de reuniões no Google Calendar',
      'Filtro automático de compradores reais vs. curiosos',
      '300 atendimentos de clientes/mês'
    ]
  },
  intermediate: {
    id: 'intermediate',
    name: 'Plano Intermediate',
    priceBrl: 399,
    priceMxn: 1399,
    priceUsd: 79,
    period: '/mês',
    popular: true,
    description: 'Máquina de Vendas & Anúncios para empresas em expansão.',
    features: [
      'Tudo do Plano Basic incluso',
      'Captura instantânea de leads de anúncios Meta Lead Ads em <5s',
      'Criador de Posts & Carrosséis visuais em 1 clique',
      'Gerador de textos persuasivos e anúncios com IA (Gemini)',
      'Painel de Atribuição de ROI Real (Lucro exato por anúncio)',
      '1.500 atendimentos mensais (5x mais capacidade)'
    ]
  },
  premium: {
    id: 'premium',
    name: 'Plano Premium Scale',
    priceBrl: 799,
    priceMxn: 2799,
    priceUsd: 159,
    period: '/mês',
    description: 'Infraestrutura & Brand Engine para empresas de alto ticket e clínicas.',
    features: [
      'Tudo do Plano Intermediate incluso',
      'Site / Página de Vendas Exclusiva (/lp/[sua-empresa])',
      'IA treinada com o Tom de Voz Exato da Empresa (Brand Engine)',
      'Gerente de Conta Dedicado + Suporte VIP SLA 1h',
      'Atendimentos Ilimitados (Uso Justo até 10.000 msgs/mês)'
    ]
  },
  growth_media_ads: {
    id: 'growth_media_ads',
    name: 'Plano Growth Ads',
    priceBrl: 299,
    priceMxn: 1049,
    priceUsd: 59,
    period: '/mês',
    description: 'Tráfego & Agências focadas em anúncios sem robô de chat.',
    features: [
      'Gerador de Anúncios & Textos persuasivos (Meta/Google)',
      'Relatório de Vendas e ROI gerado por cada Anúncio',
      'Estúdio de Carrosséis Prontos para Redes Sociais',
      'Conecta com seu site ou Landing Page atual'
    ]
  }
};

interface AddonOption {
  id: string;
  name: string;
  priceBrl: number;
  priceMxn: number;
  priceUsd: number;
  description: string;
}

const ADDONS: AddonOption[] = [
  {
    id: 'extra_user',
    name: 'Usuário / Vendedor Extra na Equipe',
    priceBrl: 49,
    priceMxn: 179,
    priceUsd: 10,
    description: 'Para equipes com mais de 1 vendedor ou operador no sistema (+ R$ 49/mês).'
  },
  {
    id: 'extra_whatsapp',
    name: 'Número de WhatsApp Adicional',
    priceBrl: 99,
    priceMxn: 349,
    priceUsd: 20,
    description: 'Para empresas com mais de uma unidade, filial ou 2º chip (+ R$ 99/mês).'
  },
  {
    id: 'lp_addon',
    name: 'Página de Vendas Extra',
    priceBrl: 99,
    priceMxn: 349,
    priceUsd: 20,
    description: 'Crie novas páginas de vendas para lançamentos ou novos serviços (+ R$ 99/mês).'
  },
  {
    id: 'traffic_addon',
    name: 'Rastreamento de Vendas Pro',
    priceBrl: 99,
    priceMxn: 349,
    priceUsd: 20,
    description: 'Saiba exatamente qual anúncio trouxe cada cliente para entender seu lucro real (+ R$ 99/mês).'
  }
];

function CheckoutContent() {
  const searchParams = useSearchParams();

  const planParam = searchParams.get('plan') || 'intermediate';
  const addonParam = searchParams.get('addon');
  const initialTier = TIERS[planParam] ? planParam : 'intermediate';

  const [selectedPlan, setSelectedPlan] = useState<string>(initialTier);
  const [selectedAddons, setSelectedAddons] = useState<string[]>(addonParam ? [addonParam] : []);
  const [currency, setCurrency] = useState<'BRL' | 'MXN' | 'USD'>('BRL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (planParam && TIERS[planParam]) {
      Promise.resolve().then(() => {
        setSelectedPlan(planParam);
      });
    }
  }, [planParam]);

  const activeTier = TIERS[selectedPlan] || TIERS.intermediate;

  const toggleAddon = (addonId: string) => {
    setSelectedAddons(prev => 
      prev.includes(addonId) ? prev.filter(id => id !== addonId) : [...prev, addonId]
    );
  };

  const getPrice = (priceBrl: number, priceMxn: number, priceUsd: number) => {
    if (currency === 'MXN') return `$ ${priceMxn} MXN`;
    if (currency === 'USD') return `$ ${priceUsd} USD`;
    return `R$ ${priceBrl}`;
  };

  const calculateTotalFormatted = () => {
    let totalBrl = activeTier.priceBrl;
    let totalMxn = activeTier.priceMxn;
    let totalUsd = activeTier.priceUsd;

    selectedAddons.forEach(id => {
      const found = ADDONS.find(a => a.id === id);
      if (found) {
        totalBrl += found.priceBrl;
        totalMxn += found.priceMxn;
        totalUsd += found.priceUsd;
      }
    });

    if (currency === 'MXN') return `$ ${totalMxn} MXN`;
    if (currency === 'USD') return `$ ${totalUsd} USD`;
    return `R$ ${totalBrl.toLocaleString('pt-BR')}`;
  };

  const handleCheckout = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/checkout/mercadopago', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tier: selectedPlan,
          addons: selectedAddons,
          currency: currency
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Erro ao inicializar o checkout no Mercado Pago.');
      }

      if (data.init_point) {
        window.location.href = data.init_point;
      } else {
        throw new Error('Link de pagamento não retornado.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Erro inesperado.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[var(--bg-primary)] text-[var(--fg-primary)] font-sans flex flex-col transition-colors duration-300">
      <ZeloThemeBackground />

      {/* Floating Pill Dock Header */}
      <header className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-6xl">
        <div className="floating-dock-pill py-2.5 px-6 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 text-xs font-extrabold font-display hover:text-emerald-500 transition-colors cursor-pointer min-h-[44px]">
            <ArrowLeft className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Voltar para o Início</span>
          </Link>
          <Link href="/">
            <ZeloLogo size="md" showText={true} />
          </Link>
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1.5 text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-500" /> Checkout Seguro SSL
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Checkout Main Body */}
      <main className="relative z-10 flex-1 pt-32 pb-20">
        <div className="container max-w-6xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold">
              <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
              <span>ATIVAÇÃO INSTANTÂNEA • SEM FIDELIDADE</span>
            </div>

            <h1 className="text-3xl md:text-5xl font-black font-display text-[var(--fg-primary)] tracking-[-0.035em]">
              Finalize Sua Assinatura Zelo.AI
            </h1>
            <p className="text-sm text-[var(--fg-secondary)] font-sans">
              Escolha seu plano e módulos adicionais. Faça upgrade ou cancele a qualquer momento com total transparência.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Plan & Addon Selector */}
            <div className="lg:col-span-7 space-y-6">
              {/* Currency Selector */}
              <div className="bento-card p-6 flex items-center justify-between shadow-md">
                <div>
                  <h3 className="text-base font-bold font-display text-[var(--fg-primary)] tracking-tight">Moeda de Cobrança</h3>
                  <p className="text-xs text-[var(--fg-secondary)] font-sans">Suporte LatAm via Mercado Pago</p>
                </div>
                <div className="flex items-center gap-1.5 bg-[var(--bg-tertiary)] p-1.5 rounded-full border border-[var(--border-color)] text-xs font-mono">
                  {(['BRL', 'MXN', 'USD'] as const).map((curr) => (
                    <button
                      key={curr}
                      onClick={() => setCurrency(curr)}
                      className={`px-3.5 py-2 min-h-[36px] rounded-full transition-all cursor-pointer font-bold ${
                        currency === curr 
                          ? 'bg-emerald-500 text-zinc-950 shadow-sm' 
                          : 'text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
                      }`}
                    >
                      {curr}
                    </button>
                  ))}
                </div>
              </div>

              {/* Plan Cards Selector */}
              <div className="space-y-3">
                <h3 className="text-xs font-mono text-[var(--fg-secondary)] uppercase tracking-widest font-bold pl-1">
                  1. Selecione Seu Plano Base
                </h3>

                <div className="grid grid-cols-1 gap-4">
                  {Object.values(TIERS).map((t) => {
                    const isSelected = selectedPlan === t.id;
                    return (
                      <div
                        key={t.id}
                        onClick={() => setSelectedPlan(t.id)}
                        className={`bento-card p-6 cursor-pointer transition-all border ${
                          isSelected
                            ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
                            : 'hover:border-[var(--border-hover)]'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h4 className="text-lg font-bold font-display text-[var(--fg-primary)] tracking-tight">{t.name}</h4>
                              {t.popular && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500 text-zinc-950 uppercase tracking-wider">
                                  Mais Vendido
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[var(--fg-secondary)] font-sans">{t.description}</p>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                              {getPrice(t.priceBrl, t.priceMxn, t.priceUsd)}
                            </span>
                            <span className="text-[11px] text-[var(--fg-secondary)] block font-mono">{t.period}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Addons Section */}
              <div className="space-y-3 pt-4">
                <h3 className="text-xs font-mono text-[var(--fg-secondary)] uppercase tracking-widest font-bold pl-1">
                  2. Módulos Adicionais (Opcional)
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {ADDONS.map((addon) => {
                    const isChecked = selectedAddons.includes(addon.id);
                    return (
                      <div
                        key={addon.id}
                        onClick={() => toggleAddon(addon.id)}
                        className={`bento-card p-5 cursor-pointer transition-all border ${
                          isChecked
                            ? 'border-emerald-500 ring-1 ring-emerald-500/30'
                            : 'hover:border-[var(--border-hover)]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-xs font-bold font-display text-[var(--fg-primary)] tracking-tight">{addon.name}</h4>
                          <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            +{getPrice(addon.priceBrl, addon.priceMxn, addon.priceUsd)}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--fg-secondary)] leading-relaxed font-sans">{addon.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Order Summary & Checkout Button */}
            <div className="lg:col-span-5">
              <div className="bento-card p-8 sticky top-28 space-y-6 shadow-xl bg-[var(--bg-secondary)] border-[var(--border-color)]">
                <div className="border-b border-[var(--border-color)] pb-4">
                  <h3 className="text-xl font-bold font-display text-[var(--fg-primary)] tracking-tight">Resumo do Pedido</h3>
                  <p className="text-xs text-[var(--fg-secondary)] font-sans">Ambiente 100% criptografado pelo Mercado Pago</p>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between items-center text-[var(--fg-primary)]">
                    <span className="font-bold font-display">{activeTier.name}</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {getPrice(activeTier.priceBrl, activeTier.priceMxn, activeTier.priceUsd)}
                    </span>
                  </div>

                  {selectedAddons.map(id => {
                    const addon = ADDONS.find(a => a.id === id);
                    if (!addon) return null;
                    return (
                      <div key={id} className="flex justify-between items-center text-[var(--fg-secondary)]">
                        <span>+ {addon.name}</span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          +{getPrice(addon.priceBrl, addon.priceMxn, addon.priceUsd)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Features Included List */}
                <div className="pt-4 border-t border-[var(--border-color)] space-y-2.5">
                  <span className="text-[11px] font-mono text-[var(--fg-secondary)] uppercase tracking-wider font-bold block">
                    Recursos Inclusos no Pacote:
                  </span>
                  {activeTier.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-[var(--fg-primary)] font-sans">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>

                {/* Total & Checkout Trigger */}
                <div className="pt-4 border-t border-[var(--border-color)] space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-[var(--fg-secondary)] font-bold">Valor Total Assinatura:</span>
                    <span className="text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                      {calculateTotalFormatted()}
                    </span>
                  </div>

                  {error && (
                    <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-mono">
                      {error}
                    </div>
                  )}

                  <button
                    onClick={handleCheckout}
                    disabled={loading}
                    className="btn btn-primary w-full py-4 text-xs font-extrabold uppercase font-display tracking-wider rounded-full shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <span>Processando no Mercado Pago...</span>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4 text-zinc-950" /> Ir para Pagamento Seguro <ArrowRight className="w-4 h-4 text-zinc-950" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-center gap-4 text-[10px] font-mono text-[var(--fg-secondary)] pt-2">
                    <span className="flex items-center gap-1"><Lock className="w-3 h-3 text-emerald-500" /> SSL 256-bit</span>
                    <span>•</span>
                    <span>Pix, Cartão & Boleto</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center text-[var(--fg-secondary)] font-mono text-xs">
        Carregando ambiente de checkout seguro...
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  );
}
