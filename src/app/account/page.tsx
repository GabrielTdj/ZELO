'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { authenticatedFetch, checkAuthSession } from '@/lib/auth';
import { supabaseBrowser, isMockMode } from '@/lib/supabase-browser';
import { ACCOUNT_DELETION_CONFIRMATION, parseAccountDeletionStatus, type AccountDeletionStatus } from '@/lib/account-deletion-contract';

const messages: Record<AccountDeletionStatus, { title: string; detail: string }> = {
  deleted: { title: 'Conta excluída', detail: 'A exclusão do acesso, do perfil e do recibo de cadastro foi confirmada. Os dados da empresa, de provedores e o histórico de auditoria não foram apagados por esta ação.' },
  simulated: { title: 'Exclusão simulada', detail: 'Somente os registros de teste desta conta foram removidos. Nenhuma conta real foi excluída.' },
  failed: { title: 'Exclusão não concluída', detail: 'A conta não teve a exclusão confirmada. Verifique sua sessão antes de tentar novamente. Não houve limpeza antecipada do perfil por esta operação.' },
  indeterminate: { title: 'Resultado não confirmado', detail: 'A conexão ou a verificação falhou. A conta pode já ter sido excluída. Não repetimos a operação automaticamente; recarregue para verificar seu acesso ou solicite uma revisão pelo canal da Política de Privacidade.' },
  partial: { title: 'Limpeza pendente de revisão', detail: 'A remoção do acesso foi confirmada, mas a limpeza do perfil ou do recibo de cadastro não foi totalmente verificada. Solicite uma revisão pelo canal da Política de Privacidade; não tente excluir novamente.' },
};

export default function AccountPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [acceptedScope, setAcceptedScope] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<AccountDeletionStatus | null>(null);
  const [sessionWarning, setSessionWarning] = useState(false);
  const inFlight = useRef(false);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    void checkAuthSession(router).then(auth => { if (active && auth) setReady(true); });
    return () => { active = false; };
  }, [router]);
  useEffect(() => { if (outcome) resultRef.current?.focus(); }, [outcome]);

  async function deleteOwnAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || confirmation !== 'EXCLUIR' || !acceptedScope || (outcome && outcome !== 'failed')) return;
    inFlight.current = true;
    setBusy(true);
    setOutcome(null);
    setSessionWarning(false);
    let status: AccountDeletionStatus = 'indeterminate';
    try {
      const response = await authenticatedFetch('/api/user/delete', {
        method: 'DELETE', headers: { 'x-zelo-account-deletion-confirmation': ACCOUNT_DELETION_CONFIRMATION },
        signal: AbortSignal.timeout(90_000),
      });
      status = parseAccountDeletionStatus(await response.json(), response.ok, isMockMode) ?? 'indeterminate';
    } catch { /* Lost acknowledgement is not proof of failure or success. */ }
    setOutcome(status);
    setConfirmation('');
    setAcceptedScope(false);
    if (status === 'deleted' || status === 'simulated' || status === 'partial') {
      try {
        const { error } = await supabaseBrowser.auth.signOut({ scope: 'local' });
        if (error) setSessionWarning(true);
      } catch { setSessionWarning(true); }
    }
    setBusy(false);
    inFlight.current = false;
  }

  if (!ready) return <main id="main-content" tabIndex={-1} className="min-h-screen flex items-center justify-center gap-3 text-zinc-700 dark:text-zinc-300" aria-busy="true"><RefreshCw aria-hidden className="h-4 w-4 animate-spin" /> Validando sua sessão...</main>;
  const locked = busy || Boolean(outcome && outcome !== 'failed');
  const linkClass = 'inline-flex min-h-11 items-center gap-2 text-sm text-emerald-800 dark:text-emerald-300 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2';
  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-5 py-8 md:py-12">
      <div className="max-w-xl mx-auto">
        <Link href="/dashboard" className={linkClass}><ArrowLeft aria-hidden className="h-4 w-4" /> Voltar ao painel</Link>
        <h1 className="mt-7 text-3xl font-display font-bold tracking-tight">Minha conta</h1>
        <p className="mt-3 text-zinc-700 dark:text-zinc-300">Gerencie seu acesso pessoal, mesmo sem vínculo com uma empresa.</p>
        <section aria-labelledby="delete-account-title" className="mt-8 border-t border-zinc-300 dark:border-zinc-700 pt-6">
          <h2 id="delete-account-title" className="text-xl font-semibold">Excluir meu acesso</h2>
          <p id="deletion-scope" className="mt-3 leading-relaxed text-zinc-700 dark:text-zinc-300">Esta ação é irreversível: remove sua conta de acesso, seu perfil e o recibo de cadastro. Ela não exclui a empresa, não cancela assinaturas, não desativa integrações e não apaga dados de clientes ou registros de auditoria.</p>
          <p className="mt-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">Se você administra a empresa, organize a continuidade do acesso antes de excluir sua conta. Para outras solicitações sobre dados pessoais, consulte a <Link href="/privacidade" className="underline underline-offset-4">Política de Privacidade</Link>.</p>
          {isMockMode && <p className="mt-4 text-sm text-amber-900 dark:text-amber-200" role="status">Ambiente de teste local: esta ação será apenas uma simulação.</p>}
          {outcome && <div ref={resultRef} role="alert" aria-labelledby="account-result-title" tabIndex={-1} className="mt-6 rounded-lg border border-zinc-400 dark:border-zinc-600 p-4 focus-visible:outline-2 focus-visible:outline-offset-2">
            <h3 id="account-result-title" className="font-semibold">{messages[outcome].title}</h3>
            <p className="mt-2 text-sm leading-relaxed">{messages[outcome].detail}</p>
            {sessionWarning && <p className="mt-2 text-sm">Não foi possível limpar a sessão deste navegador. Feche esta sessão antes de usar outra conta.</p>}
            <div className="mt-2 flex flex-wrap gap-x-5">
              <Link href="/login" className={linkClass}>Ir para o login</Link>
              {(outcome === 'partial' || outcome === 'indeterminate') && <Link href="/privacidade" className={linkClass}>Canal de privacidade</Link>}
            </div>
          </div>}
          <form onSubmit={deleteOwnAccount} aria-busy={busy} aria-describedby="deletion-scope" className="mt-6 space-y-5">
            <div className="flex items-start gap-3">
              <input id="deletion-scope-accepted" type="checkbox" checked={acceptedScope} onChange={event => setAcceptedScope(event.target.checked)} disabled={locked} required className="mt-1 h-5 w-5 shrink-0 accent-red-700 focus-visible:outline-2 focus-visible:outline-offset-2" />
              <label htmlFor="deletion-scope-accepted" className="text-sm leading-relaxed">Entendo que esta ação exclui apenas meu acesso e que os dados e serviços da empresa permanecem.</label>
            </div>
            <div>
              <label htmlFor="deletion-confirmation" className="block text-sm font-semibold">Digite EXCLUIR para confirmar</label>
              <input id="deletion-confirmation" autoComplete="off" spellCheck={false} value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={locked} required pattern="EXCLUIR" className="mt-2 w-full rounded-lg border border-zinc-400 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-3 py-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-60" />
            </div>
            <button type="submit" disabled={locked || confirmation !== 'EXCLUIR' || !acceptedScope} className="min-h-11 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-red-700 hover:bg-red-800 text-white px-5 py-3 font-semibold disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700">
              {busy && <RefreshCw aria-hidden className="h-4 w-4 animate-spin" />}{busy ? 'Verificando exclusão...' : 'Excluir minha conta'}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
