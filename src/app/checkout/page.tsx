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
import LanguageSelector from '@/components/LanguageSelector';
import { getDictionary, SupportedLocale, formatCurrency } from '@/lib/i18n';

interface TierDefinition {
  id: string;
  priceBrl: number;
  priceMxn: number;
  priceUsd: number;
  popular?: boolean;
}

const TIER_DEFS: Record<string, TierDefinition> = {
  basic: {
    id: 'basic',
    priceBrl: 199,
    priceMxn: 699,
    priceUsd: 39,
  },
  intermediate: {
    id: 'intermediate',
    priceBrl: 399,
    priceMxn: 1399,
    priceUsd: 79,
    popular: true,
  },
  premium: {
    id: 'premium',
    priceBrl: 799,
    priceMxn: 2799,
    priceUsd: 159,
  },
  growth_media_ads: {
    id: 'growth_media_ads',
    priceBrl: 299,
    priceMxn: 1049,
    priceUsd: 59,
  },
};

function CheckoutContent() {
  const searchParams = useSearchParams();
  const [locale, setLocale] = useState<SupportedLocale>('pt-BR');

  useEffect(() => {
    const saved = localStorage.getItem('zelo_locale') as SupportedLocale;
    if (saved && ['pt-BR', 'en-US', 'es-ES', 'es-MX', 'es-CO', 'es-AR'].includes(saved)) {
      Promise.resolve().then(() => {
        setLocale(saved);
      });
    }
  }, []);

  const dict = getDictionary(locale);

  const planParam = searchParams.get('plan') || 'intermediate';
  const addonParam = searchParams.get('addon');
  const initialTier = TIER_DEFS[planParam] ? planParam : 'intermediate';

  const [selectedPlan, setSelectedPlan] = useState<string>(initialTier);
  const [selectedAddons, setSelectedAddons] = useState<string[]>(addonParam ? [addonParam] : []);
  const [currency, setCurrency] = useState<'BRL' | 'MXN' | 'USD'>('BRL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLocaleChange = (newLocale: SupportedLocale) => {
    setLocale(newLocale);
    if (newLocale === 'en-US') setCurrency('USD');
    else if (newLocale === 'es-MX') setCurrency('MXN');
    else if (newLocale === 'pt-BR') setCurrency('BRL');
    else if (newLocale.startsWith('es')) setCurrency('USD');
  };

  useEffect(() => {
    const p = searchParams.get('plan');
    if (p && TIER_DEFS[p]) {
      Promise.resolve().then(() => {
        setSelectedPlan(p);
      });
    }
  }, [searchParams]);

  const tiersData: Record<string, { name: string; desc: string; features: string[] }> = {
    basic: {
      name: dict.plans.basicTitle,
      desc: dict.plans.basicDesc,
      features: [
        dict.planFeatures.basic.f1,
        dict.planFeatures.basic.f2,
        dict.planFeatures.basic.f3,
        dict.planFeatures.basic.f4,
        dict.planFeatures.basic.f5,
      ],
    },
    intermediate: {
      name: dict.plans.intermediateTitle,
      desc: dict.plans.intermediateDesc,
      features: [
        dict.planFeatures.intermediate.f1,
        dict.planFeatures.intermediate.f2,
        dict.planFeatures.intermediate.f3,
        dict.planFeatures.intermediate.f4,
        dict.planFeatures.intermediate.f5,
        ...(dict.planFeatures.intermediate.f6 ? [dict.planFeatures.intermediate.f6] : []),
      ],
    },
    premium: {
      name: dict.plans.premiumTitle,
      desc: dict.plans.premiumDesc,
      features: [
        dict.planFeatures.premium.f1,
        dict.planFeatures.premium.f2,
        dict.planFeatures.premium.f3,
        dict.planFeatures.premium.f4,
        dict.planFeatures.premium.f5,
      ],
    },
    growth_media_ads: {
      name: dict.plans.growthTitle,
      desc: dict.plans.growthDesc,
      features: [
        dict.planFeatures.growth.f1,
        dict.planFeatures.growth.f2,
        dict.planFeatures.growth.f3,
        dict.planFeatures.growth.f4,
        dict.planFeatures.growth.f5,
      ],
    },
  };

  const addonsData = [
    {
      id: 'extra_user',
      name: locale.startsWith('es') ? 'Usuario / Vendedor Extra' : locale.startsWith('en') ? 'Additional Team Seat / Operator' : 'Usuário / Vendedor Extra na Equipe',
      priceBrl: 49,
      priceMxn: 179,
      priceUsd: 10,
      description: locale.startsWith('es') ? 'Para equipos con más de 1 operador en el sistema.' : locale.startsWith('en') ? 'For sales teams with multiple simultaneous operators.' : 'Para equipes com mais de 1 vendedor ou operador no sistema.',
    },
    {
      id: 'extra_whatsapp',
      name: locale.startsWith('es') ? 'Número de WhatsApp Adicional' : locale.startsWith('en') ? 'Additional WhatsApp Line' : 'Número de WhatsApp Adicional',
      priceBrl: 99,
      priceMxn: 349,
      priceUsd: 20,
      description: locale.startsWith('es') ? 'Para empresas con más de una sucursal o número comercial.' : locale.startsWith('en') ? 'For businesses managing multiple physical branches or numbers.' : 'Para empresas com mais de uma unidade, filial ou 2º chip.',
    },
    {
      id: 'lp_addon',
      name: locale.startsWith('es') ? 'Página de Ventas Adicional' : locale.startsWith('en') ? 'Dedicated Sales Landing Page' : 'Página de Vendas Extra',
      priceBrl: 99,
      priceMxn: 349,
      priceUsd: 20,
      description: locale.startsWith('es') ? 'Crea páginas de ventas dedicadas para nuevos lanzamientos.' : locale.startsWith('en') ? 'Deploy high-converting landing pages for new service offers.' : 'Crie novas páginas de vendas para lançamentos ou novos serviços.',
    },
    {
      id: 'traffic_addon',
      name: locale.startsWith('es') ? 'Atribución Pro de Pauta' : locale.startsWith('en') ? 'Pro 1:1 Ad ROI Attribution' : 'Rastreamento de Vendas Pro',
      priceBrl: 99,
      priceMxn: 349,
      priceUsd: 20,
      description: locale.startsWith('es') ? 'Conoce exactamente el retorno generado por cada anuncio.' : locale.startsWith('en') ? 'Track exact revenue and bookings generated per ad creative.' : 'Saiba exatamente qual anúncio trouxe cada cliente para entender seu lucro real.',
    },
  ];

  const activeTierDef = TIER_DEFS[selectedPlan] || TIER_DEFS.intermediate;
  const activeTierInfo = tiersData[selectedPlan] || tiersData.intermediate;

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
    let totalBrl = activeTierDef.priceBrl;
    let totalMxn = activeTierDef.priceMxn;
    let totalUsd = activeTierDef.priceUsd;

    selectedAddons.forEach(id => {
      const found = addonsData.find(a => a.id === id);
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
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Erro inesperado.');
    } finally {
      setLoading(false);
    }
  };

  const backLabel = locale.startsWith('es') ? 'Volver al Inicio' : locale.startsWith('en') ? 'Back to Home' : 'Voltar para o Início';

  return (
    <div className="min-h-screen relative overflow-hidden bg-[var(--bg-primary)] text-[var(--fg-primary)] font-sans flex flex-col transition-colors duration-300">
      <ZeloThemeBackground />

      {/* Floating Pill Dock Header */}
      <header className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-6xl">
        <div className="floating-dock-pill py-2.5 px-6 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 text-xs font-extrabold font-display hover:text-emerald-500 transition-colors cursor-pointer min-h-[44px]">
            <ArrowLeft className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{backLabel}</span>
          </Link>
          <Link href="/">
            <ZeloLogo size="md" showText={true} />
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSelector currentLocale={locale} onLocaleChange={handleLocaleChange} />
            <div className="hidden md:flex items-center gap-1.5 text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-500" /> SSL 256-bit
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Checkout Main Body */}
      <main id="main-content" className="relative z-10 flex-1 pt-32 pb-20">
        <div className="container max-w-6xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold">
              <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
              <span>{dict.plans.badge}</span>
            </div>

            <h1 className="text-3xl md:text-5xl font-black font-display text-[var(--fg-primary)] tracking-[-0.035em]">
              {locale.startsWith('es') ? 'Finaliza tu Suscripción en Zelo.AI' : locale.startsWith('en') ? 'Complete Your Zelo.AI Plan' : 'Finalize Sua Assinatura Zelo.AI'}
            </h1>
            <p className="text-sm text-[var(--fg-secondary)] font-sans">
              {dict.plans.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Plan & Addon Selector */}
            <div className="lg:col-span-7 space-y-6">
              {/* Currency Selector */}
              <div className="bento-card p-6 flex items-center justify-between shadow-md">
                <div>
                  <h2 className="text-base font-bold font-display text-[var(--fg-primary)] tracking-tight">
                    {locale.startsWith('es') ? 'Moneda de Cobro' : locale.startsWith('en') ? 'Billing Currency' : 'Moeda de Cobrança'}
                  </h2>
                  <p className="text-xs text-[var(--fg-secondary)] font-sans">
                    {locale.startsWith('es') ? 'Soporte LatAm con Mercado Pago' : locale.startsWith('en') ? 'LatAm & Global processing' : 'Suporte LatAm via Mercado Pago'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 bg-[var(--bg-tertiary)] p-1.5 rounded-full border border-[var(--border-color)] text-xs font-mono" role="group" aria-label="Seletor de Moeda">
                  {(['BRL', 'MXN', 'USD'] as const).map((curr) => (
                    <button
                      key={curr}
                      onClick={() => setCurrency(curr)}
                      aria-pressed={currency === curr}
                      aria-label={`Selecionar moeda ${curr}`}
                      className={`px-3.5 py-2 min-h-[36px] rounded-full transition-all cursor-pointer font-bold ${
                        currency === curr 
                          ? 'bg-emerald-500 text-white shadow-sm' 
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
                  {locale.startsWith('es') ? '1. Selecciona tu Plan' : locale.startsWith('en') ? '1. Select Your Base Plan' : '1. Selecione Seu Plano Base'}
                </h3>

                <div className="grid grid-cols-1 gap-4" role="radiogroup" aria-label="Escolha de Plano">
                  {Object.values(TIER_DEFS).map((t) => {
                    const isSelected = selectedPlan === t.id;
                    const info = tiersData[t.id] || tiersData.intermediate;
                    return (
                      <div
                        key={t.id}
                        data-testid={`plan-card-${t.id}`}
                        role="radio"
                        aria-checked={isSelected}
                        tabIndex={0}
                        onClick={() => setSelectedPlan(t.id)}
                        onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') setSelectedPlan(t.id); }}
                        className={`bento-card p-6 cursor-pointer transition-all border ${
                          isSelected
                            ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
                            : 'hover:border-[var(--border-hover)]'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h4 className="text-lg font-bold font-display text-[var(--fg-primary)] tracking-tight">{info.name}</h4>
                              {t.popular && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500 text-white uppercase tracking-wider">
                                  {dict.plans.recommended}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[var(--fg-secondary)] font-sans">{info.desc}</p>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                              {getPrice(t.priceBrl, t.priceMxn, t.priceUsd)}
                            </span>
                            <span className="text-[11px] text-[var(--fg-secondary)] block font-mono">{dict.plans.perMonth}</span>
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
                  {locale.startsWith('es') ? '2. Módulos Adicionales (Opcional)' : locale.startsWith('en') ? '2. Optional Add-ons' : '2. Módulos Adicionais (Opcional)'}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addonsData.map((addon) => {
                    const isChecked = selectedAddons.includes(addon.id);
                    return (
                      <div
                        key={addon.id}
                        data-testid={`addon-card-${addon.id}`}
                        role="checkbox"
                        aria-checked={isChecked}
                        tabIndex={0}
                        onClick={() => toggleAddon(addon.id)}
                        onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') toggleAddon(addon.id); }}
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
                  <h3 className="text-xl font-bold font-display text-[var(--fg-primary)] tracking-tight">
                    {locale.startsWith('es') ? 'Resumen del Pedido' : locale.startsWith('en') ? 'Order Summary' : 'Resumo do Pedido'}
                  </h3>
                  <p className="text-xs text-[var(--fg-secondary)] font-sans">
                    {locale.startsWith('es') ? 'Ambiente cifrado por Mercado Pago' : locale.startsWith('en') ? 'Encrypted and secure checkout' : 'Ambiente 100% criptografado pelo Mercado Pago'}
                  </p>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between items-center text-[var(--fg-primary)]">
                    <span className="font-bold font-display">{activeTierInfo.name}</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {getPrice(activeTierDef.priceBrl, activeTierDef.priceMxn, activeTierDef.priceUsd)}
                    </span>
                  </div>

                  {selectedAddons.map(id => {
                    const addon = addonsData.find(a => a.id === id);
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
                    {locale.startsWith('es') ? 'Recursos incluidos en el plan:' : locale.startsWith('en') ? 'Included in your plan:' : 'Recursos Inclusos no Pacote:'}
                  </span>
                  {activeTierInfo.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-[var(--fg-primary)] font-sans">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>

                {/* Total & Checkout Trigger */}
                <div className="pt-4 border-t border-[var(--border-color)] space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-[var(--fg-secondary)] font-bold">
                      {locale.startsWith('es') ? 'Total suscripción:' : locale.startsWith('en') ? 'Total subscription:' : 'Valor Total Assinatura:'}
                    </span>
                    <span data-testid="checkout-total-price" className="text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                      {calculateTotalFormatted()}
                    </span>
                  </div>

                  {error && (
                    <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-mono">
                      {error}
                    </div>
                  )}

                  <button
                    data-testid="checkout-submit-btn"
                    onClick={handleCheckout}
                    disabled={loading}
                    className="btn btn-primary w-full py-4 text-xs font-extrabold uppercase font-display tracking-wider rounded-full shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading ? (
                      <span>{locale.startsWith('es') ? 'Procesando...' : locale.startsWith('en') ? 'Processing...' : 'Processando no Mercado Pago...'}</span>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4 text-white" /> {locale.startsWith('es') ? 'Continuar al Pago Seguro' : locale.startsWith('en') ? 'Proceed to Secure Checkout' : 'Ir para Pagamento Seguro'} <ArrowRight className="w-4 h-4 text-white" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-center gap-4 text-[10px] font-mono text-[var(--fg-secondary)] pt-2">
                    <span className="flex items-center gap-1"><Lock className="w-3 h-3 text-emerald-500" /> SSL 256-bit</span>
                    <span>•</span>
                    <span>Pix, Cartão & Mercado Pago</span>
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
        Carregando...
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  );
}
