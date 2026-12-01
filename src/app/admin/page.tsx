'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { authenticatedFetch, checkAuthSession } from '@/lib/auth';
import { isMockMode } from '@/lib/supabase-browser';
import { COMPANY_PRIVACY_VERSION, COMPANY_TERMS_VERSION } from '@/lib/company-provisioning-policy';
import { isPricingAddonId, isPricingPlanId } from '@/lib/pricing-catalog';

const AdminOpsConsole = dynamic(() => import('@/components/AdminOpsConsole'), { ssr: false });

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [clientId, setClientId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLDivElement>(null);
  const submission = useRef<{ signature: string; key: string } | null>(null);

  useEffect(() => {
    let active = true;
    void checkAuthSession(router).then(auth => {
      if (!auth || !active) return;
      if (auth.profile.role !== 'admin') { router.replace('/dashboard'); return; }
      setClientId(auth.profile.client_id);
      setAuthorized(true);
      setLoading(false);
    });
    return () => { active = false; };
  }, [router]);

  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);

  async function createCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    const fields = { name: name.trim(), slug: slug.trim(), acceptTerms: accepted, termsVersion: COMPANY_TERMS_VERSION, privacyVersion: COMPANY_PRIVACY_VERSION };
    const signature = JSON.stringify(fields);
    if (submission.current?.signature !== signature) submission.current = { signature, key: crypto.randomUUID() };
    try {
      const response = await authenticatedFetch('/api/admin/companies', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, requestId: submission.current.key }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Não foi possível confirmar o cadastro. Tente novamente.');
      if (typeof result.clientId !== 'string' || !/^[0-9a-f-]{36}$/i.test(result.clientId) || !['persisted', 'simulated'].includes(result.mode)) throw new Error('Resposta inesperada. Tente novamente com os mesmos dados.');
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const planParam = params.get('plan');
        const addonParam = params.get('addon');
        if (isPricingPlanId(planParam)) {
          const checkoutParams = new URLSearchParams({ plan: planParam });
          if (isPricingAddonId(addonParam)) checkoutParams.set('addon', addonParam);
          router.replace(`/checkout?${checkoutParams.toString()}`);
          return;
        }
      }
      // Entering the dashboard from /admin mounts its authenticated tenant context.
      router.replace('/dashboard/onboarding?clientId=' + encodeURIComponent(result.clientId));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Conexão interrompida. Tente novamente com os mesmos dados.');
      setSubmitting(false);
    }
  }

  if (loading) return <main className="min-h-screen flex items-center justify-center gap-3 text-zinc-600 dark:text-zinc-300" aria-busy="true"><RefreshCw aria-hidden className="w-4 h-4 animate-spin" /> Validando acesso administrativo...</main>;
  if (!authorized) return null;

  const fieldClass = 'w-full rounded-lg border border-zinc-400 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-3 py-3 text-base text-zinc-900 dark:text-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:opacity-60';
  return (
    <main className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-5 py-8 md:py-12">
      <div className={clientId ? 'max-w-4xl mx-auto' : 'max-w-xl mx-auto'}>
        <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-2 text-sm text-emerald-800 dark:text-emerald-300 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2">
          <ArrowLeft aria-hidden className="w-4 h-4" /> Voltar ao painel
        </Link>
        <h1 className="mt-7 text-3xl font-display font-bold tracking-tight">{clientId ? 'Sua empresa já está vinculada' : 'Cadastre sua primeira empresa'}</h1>
        {clientId ? (
          <div className="space-y-8">
            <div>
              <p className="mt-4 text-zinc-700 dark:text-zinc-300">Esta conta já tem uma empresa. Continue a configuração pelo painel. A gestão de outras empresas não está disponível aqui.</p>
              <Link href={'/dashboard/onboarding?clientId=' + encodeURIComponent(clientId)} className="btn btn-primary mt-6 min-h-11 inline-flex items-center px-5 py-3 rounded-lg">Continuar configuração</Link>
            </div>
            <AdminOpsConsole clientId={clientId} />
          </div>
        ) : (
          <>
            <p className="mt-4 text-zinc-700 dark:text-zinc-300 leading-relaxed">Crie o espaço da sua empresa e vincule-o a esta conta. Isso não contrata um plano, ativa canais ou publica conteúdo.</p>
            {isMockMode && <p className="mt-3 text-sm text-amber-900 dark:text-amber-200" role="status">Ambiente de teste local: cadastro simulado, sem persistência em um banco real.</p>}
            <form onSubmit={createCompany} className="mt-8 space-y-6" aria-busy={submitting}>
              {error && <div ref={errorRef} role="alert" tabIndex={-1} className="rounded-lg border border-red-600 bg-red-50 dark:bg-red-950 p-4 text-red-900 dark:text-red-100 focus-visible:outline-2 focus-visible:outline-offset-2">{error}</div>}
              <div className="space-y-2">
                <label htmlFor="company-name" className="block text-sm font-semibold">Nome da empresa</label>
                <input id="company-name" name="organization" autoComplete="organization" required minLength={2} maxLength={120} value={name} onChange={event => setName(event.target.value)} disabled={submitting} className={fieldClass} />
              </div>
              <div className="space-y-2">
                <label htmlFor="company-slug" className="block text-sm font-semibold">Identificador da empresa</label>
                <input id="company-slug" name="slug" autoCapitalize="none" autoCorrect="off" spellCheck={false} required minLength={3} maxLength={63} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={event => setSlug(event.target.value)} disabled={submitting} aria-describedby="slug-help" className={fieldClass} />
                <p id="slug-help" className="text-sm text-zinc-700 dark:text-zinc-300">Use letras minúsculas sem acentos, números e hífens. Exemplo: minha-empresa. Não publica uma página automaticamente.</p>
              </div>
              <div className="flex items-start gap-3">
                <input id="company-consent" type="checkbox" required checked={accepted} onChange={event => setAccepted(event.target.checked)} disabled={submitting} className="mt-1 h-5 w-5 shrink-0 accent-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2" />
                <label htmlFor="company-consent" className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">Aceito os <Link href="/termos" target="_blank" rel="noopener noreferrer" className="text-emerald-800 dark:text-emerald-300 underline underline-offset-4">Termos de Uso</Link> e declaro ciência da <Link href="/privacidade" target="_blank" rel="noopener noreferrer" className="text-emerald-800 dark:text-emerald-300 underline underline-offset-4">Política de Privacidade</Link>, atualizados em 26/07/2026. Os documentos abrem em outra aba. O aceite será registrado com esta conta e a data do cadastro.</label>
              </div>
              <button type="submit" disabled={submitting} className="btn btn-primary w-full min-h-12 rounded-lg px-5 py-3 font-semibold disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700">{submitting ? 'Criando empresa…' : 'Criar empresa e continuar'}</button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
