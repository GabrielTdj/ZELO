'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LockKeyhole, RefreshCw, ShieldCheck } from 'lucide-react';
import { checkAuthSession } from '@/lib/auth';

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const load = async () => {
      const auth = await checkAuthSession(router);
      if (!auth) return;
      if (auth.profile.role !== 'admin') {
        router.replace('/dashboard');
        return;
      }
      setAuthorized(true);
      setLoading(false);
    };
    void load();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-3 text-zinc-500 font-mono text-xs">
        <RefreshCw className="w-4 h-4 animate-spin" /> Validando acesso administrativo...
      </div>
    );
  }

  if (!authorized) return null;

  return (
    <main className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 p-5 md:p-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/" className="inline-flex min-h-8 items-center gap-1.5 text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao início
        </Link>

        <section className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/20 p-6 md:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
              <LockKeyhole className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold">CRUD administrativo bloqueado no navegador</h1>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                Listar todos os tenants, criar clientes ou publicar conteúdo exige um control plane server-side, autorização administrativa por objeto e trilha de auditoria. O fluxo anterior usava o cliente de browser e podia criar uma landing page fictícia já publicada.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 text-xs text-zinc-600 dark:text-zinc-300 space-y-2">
            <p className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-600" /> Autenticação de papel admin: verificada localmente.</p>
            <p>Gestão cross-tenant: indisponível até a API administrativa e o banco isolado serem validados.</p>
            <p>Publicação automática de conteúdo de demonstração: removida.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
