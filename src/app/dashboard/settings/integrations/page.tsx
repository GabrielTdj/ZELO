'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CreditCard, LockKeyhole, RefreshCw } from 'lucide-react';
import { checkAuthSession } from '@/lib/auth';
import { supabaseBrowser as supabase } from '@/lib/supabase-browser';

interface ClientSettings {
  id: string;
  name: string;
  payment_gateway?: string | null;
  pix_expiration_minutes?: number | null;
}

function IntegrationsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const clientId = searchParams.get('clientId');
  const [client, setClient] = useState<ClientSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const auth = await checkAuthSession(router);
      if (!auth) return;
      const ownedClientId = auth.profile.client_id;
      if (!ownedClientId) {
        setLoading(false);
        return;
      }
      if (!clientId) {
        router.replace(`/dashboard/settings/integrations?clientId=${ownedClientId}`);
        return;
      }
      if (clientId !== ownedClientId) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('clients')
        .select('id, name, payment_gateway, pix_expiration_minutes')
        .eq('id', ownedClientId)
        .single();
      if (!error && data) setClient(data as ClientSettings);
      setLoading(false);
    };
    void load();
  }, [clientId, router]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center gap-3 text-zinc-500 font-mono text-xs">
        <RefreshCw className="w-4 h-4 animate-spin" /> Carregando configuração...
      </div>
    );
  }

  if (!client) {
    return <div className="p-8 text-center text-zinc-500 font-mono text-xs">Cliente não encontrado.</div>;
  }

  return (
    <div className="w-full max-w-3xl mx-auto p-4 md:p-8 space-y-6 text-zinc-900 dark:text-zinc-100">
      <Link
        href={`/dashboard/settings?clientId=${client.id}`}
        className="inline-flex min-h-8 items-center gap-1.5 text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Voltar para configurações
      </Link>

      <section className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/20 p-6 md:p-8 space-y-5">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
            <LockKeyhole className="w-5 h-5" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl md:text-2xl font-bold">Credenciais de pagamento bloqueadas no navegador</h1>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
              Tokens do Mercado Pago não podem ser lidos, testados ou gravados por esta tela. A configuração do gateway único exige variáveis server-side, autorização administrativa, sandbox do provedor e reconciliação antes de qualquer cobrança.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
            <span className="block text-zinc-500 mb-1">Gateway registrado</span>
            <strong>{client.payment_gateway && client.payment_gateway !== 'none' ? client.payment_gateway : 'Nenhum'}</strong>
            <p className="mt-2 text-zinc-500">Estado cadastral; não comprova conexão.</p>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
            <span className="block text-zinc-500 mb-1">Validade nominal do PIX</span>
            <strong>{client.pix_expiration_minutes ? `${client.pix_expiration_minutes} minutos` : 'Não configurada'}</strong>
            <p className="mt-2 text-zinc-500">Parâmetro local; não cria cobrança.</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
          <CreditCard className="w-4 h-4" /> Nenhuma chamada de provedor é executada nesta página.
        </div>
      </section>
    </div>
  );
}

export default function IntegrationsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-zinc-500 font-mono text-xs">Carregando...</div>}>
      <IntegrationsContent />
    </Suspense>
  );
}
