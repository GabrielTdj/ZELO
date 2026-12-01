'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import ZeloLogo from '@/components/ZeloLogo';
import ZeloThemeBackground from '@/components/ZeloThemeBackground';
import { authenticatedFetch } from '@/lib/auth';
import { supabaseBrowser as supabase, isMockMode } from '@/lib/supabase-browser';
import {
  isPricingAddonId,
  isPricingPlanId,
  PRICING_CATALOG,
  PRICING_CATALOG_VERSION,
  PricingAddonId,
  PricingPlanId,
  resolveCatalogPrice,
} from '@/lib/pricing-catalog';

const PLAN_ORDER: PricingPlanId[] = ['basic', 'intermediate', 'premium', 'growth_media_ads'];
const ADDON_ORDER: PricingAddonId[] = ['extra_user', 'extra_whatsapp', 'lp_addon', 'traffic_addon'];

const PLAN_SUMMARIES: Record<PricingPlanId, string> = {
  basic: 'Atendente WhatsApp + Instagram DM, Google Calendar FreeBusy, CRM Memory e até 300 msgs/mês.',
  intermediate: 'Tudo do Básico + Meta/Google Lead Ads, criador de posts/anúncios e até 1.500 msgs/mês.',
  premium: 'Tudo do Intermediário + Landing Page exclusiva, Brand Engine, sinal Mercado Pago e até 10.000 msgs/mês.',
  growth_media_ads: 'Gerador de anúncios Meta/Google, pacing e atribuição por UTM sem bot de WhatsApp.',
};

interface CheckoutResponsePayload {
  success?: boolean;
  init_point?: string;
  preferenceId?: string;
  planTier?: string;
  amount?: number;
  currency?: string;
  currencySymbol?: string;
  provider?: string;
  status?: string;
  checkoutIntentId?: string;
  error?: string;
}

function formatBrl(value: number): string {
  return `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialPlanParam = searchParams.get('plan');
  const initialAddonParam = searchParams.get('addon');

  const [selectedPlan, setSelectedPlan] = useState<PricingPlanId>(
    isPricingPlanId(initialPlanParam) ? initialPlanParam : 'intermediate',
  );
  const [selectedAddons, setSelectedAddons] = useState<PricingAddonId[]>(
    isPricingAddonId(initialAddonParam) ? [initialAddonParam] : [],
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [missingCompanyPlan, setMissingCompanyPlan] = useState<PricingPlanId | null>(null);
  const [simulatedResult, setSimulatedResult] = useState<CheckoutResponsePayload | null>(null);

  const toggleAddon = (addonId: PricingAddonId) => {
    setSelectedAddons((prev) =>
      prev.includes(addonId) ? prev.filter((item) => item !== addonId) : [...prev, addonId],
    );
  };

  const totalAmount = useMemo(() => {
    const planPrice = resolveCatalogPrice(PRICING_CATALOG.plans[selectedPlan], 'BRL');
    const addonsPrice = selectedAddons.reduce(
      (sum, addonId) => sum + resolveCatalogPrice(PRICING_CATALOG.addons[addonId], 'BRL'),
      0,
    );
    return planPrice + addonsPrice;
  }, [selectedPlan, selectedAddons]);

  const handleCheckout = async () => {
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg('');
    setMissingCompanyPlan(null);
    setSimulatedResult(null);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const hasSession = Boolean(sessionData.session?.access_token);
      if (!hasSession && !isMockMode) {
        const loginParams = new URLSearchParams({ signup: 'true', plan: selectedPlan });
        if (selectedAddons[0]) loginParams.set('addon', selectedAddons[0]);
        router.push(`/login?${loginParams.toString()}`);
        return;
      }

      const response = await authenticatedFetch('/api/checkout/mercadopago', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planTier: selectedPlan,
          addons: selectedAddons,
        }),
      });

      const payload = (await response.json()) as CheckoutResponsePayload;
      if (response.status === 401) {
        const loginParams = new URLSearchParams({ plan: selectedPlan });
        if (selectedAddons[0]) loginParams.set('addon', selectedAddons[0]);
        router.push(`/login?${loginParams.toString()}`);
        return;
      }

      if (response.status === 403) {
        setMissingCompanyPlan(selectedPlan);
        setErrorMsg(payload.error || 'Cadastre sua empresa antes de iniciar o checkout.');
        return;
      }

      if (!response.ok || !payload.success) {
        setErrorMsg(payload.error || 'Não foi possível iniciar o pagamento no Mercado Pago.');
        return;
      }

      if (payload.status === 'simulated' || payload.provider === 'mock') {
        setSimulatedResult(payload);
        return;
      }

      if (typeof payload.init_point === 'string' && payload.init_point.startsWith('https://')) {
        window.location.assign(payload.init_point);
        return;
      }

      setErrorMsg('Link de pagamento do Mercado Pago indisponível.');
    } catch {
      setErrorMsg('Erro de comunicação ao gerar preferência no Mercado Pago.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-x-hidden bg-[var(--bg-primary)] text-[var(--fg-primary)] flex flex-col">
      <ZeloThemeBackground />

      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 min-h-[44px]" aria-label="Voltar ao início">
          <ArrowLeft className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
          <ZeloLogo size="sm" showText />
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href={`/login?plan=${encodeURIComponent(selectedPlan)}`}
            className="min-h-[44px] inline-flex items-center px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-bold hover:border-emerald-500 transition-colors"
          >
            Entrar
          </Link>
        </div>
      </header>

      <main id="main-content" className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
        <div className="space-y-2 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-[11px] font-mono font-bold">
            <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Checkout Mercado Pago (BRL) • Catálogo {PRICING_CATALOG_VERSION}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-[-0.035em] text-balance">
            Escolha seu plano no Zelo.AI
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
            Assinatura mensal em Reais (BRL) processada via Mercado Pago. Sem fidelidade e com garantia legal de arrependimento de 7 dias (CDC Art. 49).
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            <section aria-labelledby="plans-heading" className="space-y-3">
              <h2 id="plans-heading" className="text-sm font-mono uppercase tracking-wider font-bold text-zinc-600 dark:text-zinc-400">
                1. Plano principal
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {PLAN_ORDER.map((planId) => {
                  const plan = PRICING_CATALOG.plans[planId];
                  const priceBrl = resolveCatalogPrice(plan, 'BRL');
                  const isSelected = selectedPlan === planId;
                  return (
                    <button
                      key={planId}
                      type="button"
                      data-testid={`plan-option-${planId}`}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedPlan(planId)}
                      className={`text-left p-5 rounded-2xl border transition-all min-h-[44px] cursor-pointer flex flex-col justify-between gap-3 ${
                        isSelected
                          ? 'bg-emerald-500/10 border-emerald-500 shadow-md'
                          : 'bg-white dark:bg-[#1C1C20] border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-base font-extrabold block">{plan.name}</span>
                          <span className="text-xs font-mono text-emerald-700 dark:text-emerald-300 font-bold">
                            {formatBrl(priceBrl)}/mês
                          </span>
                        </div>
                        {isSelected && <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />}
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                        {PLAN_SUMMARIES[planId]}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            <section aria-labelledby="addons-heading" className="space-y-3">
              <h2 id="addons-heading" className="text-sm font-mono uppercase tracking-wider font-bold text-zinc-600 dark:text-zinc-400">
                2. Módulos adicionais (opcional)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ADDON_ORDER.map((addonId) => {
                  const addon = PRICING_CATALOG.addons[addonId];
                  const addonPrice = resolveCatalogPrice(addon, 'BRL');
                  const checked = selectedAddons.includes(addonId);
                  return (
                    <button
                      key={addonId}
                      type="button"
                      data-testid={`addon-option-${addonId}`}
                      aria-pressed={checked}
                      onClick={() => toggleAddon(addonId)}
                      className={`p-4 rounded-2xl border text-left transition-all min-h-[44px] flex items-center justify-between gap-3 cursor-pointer ${
                        checked
                          ? 'bg-emerald-500/10 border-emerald-500'
                          : 'bg-white dark:bg-[#1C1C20] border-zinc-200 dark:border-zinc-800 hover:border-emerald-500/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-sm font-bold block truncate">{addon.name}</span>
                        <span className="text-xs font-mono text-zinc-600 dark:text-zinc-400">
                          +{formatBrl(addonPrice)}/mês
                        </span>
                      </div>
                      <span
                        className={`text-xs font-mono font-bold px-2.5 py-1 rounded-full border shrink-0 ${
                          checked
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                        }`}
                      >
                        {checked ? 'Incluído' : 'Adicionar'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4 rounded-3xl bg-white dark:bg-[#1C1C20] border border-zinc-200 dark:border-zinc-800 p-6 shadow-[0_18px_50px_-24px_rgba(24,24,27,0.35)] space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
              <h2 className="text-lg font-extrabold">Resumo do pedido</h2>
              <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold">
                BRL
              </span>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-zinc-600 dark:text-zinc-300">{PRICING_CATALOG.plans[selectedPlan].name}</span>
                <span className="font-mono font-bold">{formatBrl(resolveCatalogPrice(PRICING_CATALOG.plans[selectedPlan], 'BRL'))}</span>
              </div>

              {selectedAddons.map((addonId) => (
                <div key={addonId} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-zinc-600 dark:text-zinc-400">+ {PRICING_CATALOG.addons[addonId].name}</span>
                  <span className="font-mono font-semibold">
                    {formatBrl(resolveCatalogPrice(PRICING_CATALOG.addons[addonId], 'BRL'))}
                  </span>
                </div>
              ))}

              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-baseline justify-between gap-2">
                <span className="font-bold">Total mensal</span>
                <span data-testid="checkout-total-brl" className="text-2xl font-black font-mono text-emerald-700 dark:text-emerald-400">
                  {formatBrl(totalAmount)}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div
                data-testid="checkout-error"
                role="alert"
                className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 space-y-2"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
                {missingCompanyPlan && (
                  <Link
                    href={`/admin?plan=${encodeURIComponent(missingCompanyPlan)}`}
                    className="inline-flex min-h-[44px] items-center font-bold underline"
                  >
                    Cadastrar minha empresa agora
                  </Link>
                )}
              </div>
            )}

            {simulatedResult && (
              <div
                data-testid="checkout-simulated-result"
                role="status"
                className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-900 dark:text-amber-200 space-y-2"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Preferência simulada (modo de teste local)
                </div>
                <p>Nenhuma cobrança real foi efetuada e o plano não foi promovido.</p>
                <div className="font-mono text-[11px] space-y-1">
                  <div>Intent: {simulatedResult.checkoutIntentId}</div>
                  <div>Preferência: {simulatedResult.preferenceId}</div>
                  <div>Valor: {formatBrl(Number(simulatedResult.amount || totalAmount))}</div>
                </div>
              </div>
            )}

            <button
              type="button"
              data-testid="checkout-submit-btn"
              disabled={submitting}
              onClick={handleCheckout}
              className="btn btn-primary w-full min-h-[48px] py-3.5 px-6 rounded-full text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Lock className="w-4 h-4" aria-hidden="true" />}
              {submitting ? 'Gerando checkout...' : 'Assinar com Mercado Pago'}
            </button>

            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-600 dark:text-zinc-400 space-y-1.5 leading-relaxed">
              <div className="flex items-center gap-1.5 font-bold text-zinc-800 dark:text-zinc-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                Garantia legal &amp; cancelamento transparente
              </div>
              <p>
                Sem fidelidade. Cancelamento em 1 clique no painel: reembolso integral em até 7 dias (CDC Art. 49) ou cancelamento sem multa mantendo acesso até o fim do ciclo, com retenção de 30 dias para dados e registros fiscais.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-zinc-500">
          Carregando checkout...
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
