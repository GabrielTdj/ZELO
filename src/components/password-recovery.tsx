'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { createBrowserRecoveryClient } from '@/lib/password-recovery-browser';
import { createPasswordRecoveryFlow, requestPasswordRecovery, validRecoveryPassword, type RecoveryOpenResult, type RecoveryUpdateResult } from '@/lib/password-recovery';
import { isMockMode } from '@/lib/supabase-browser';

const fieldClass = 'mt-2 w-full rounded-lg border border-zinc-400 dark:border-zinc-600 bg-white dark:bg-zinc-900 px-3 py-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60';
const buttonClass = 'min-h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white px-5 py-3 font-semibold disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700';
const linkClass = 'inline-flex min-h-11 items-center gap-2 text-sm text-emerald-800 dark:text-emerald-300 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2';
const subscribeHydration = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

function RecoveryFrame({ title, children }: { title: string; children: ReactNode }) {
  return <main id="main-content" tabIndex={-1} className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-5 py-8 md:py-12">
    <div className="max-w-lg mx-auto">
      <Link href="/login" className={linkClass}><ArrowLeft aria-hidden className="h-4 w-4" /> Voltar ao login</Link>
      <h1 className="mt-7 text-3xl font-display font-bold tracking-tight">{title}</h1>
      {isMockMode && <p className="mt-4 text-sm text-amber-900 dark:text-amber-200">Ambiente de teste local. Nenhum e-mail real será enviado e nenhuma senha real será alterada.</p>}
      {children}
    </div>
  </main>;
}

export function PasswordRecoveryRequest() {
  // The server-rendered form cannot submit before React owns its state/events.
  const hydrated = useSyncExternalStore(subscribeHydration, clientReady, serverReady);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Awaited<ReturnType<typeof requestPasswordRecovery>> | null>(null);
  const inFlight = useRef(false);
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => { if (result) feedback.current?.focus(); }, [result]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hydrated || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setResult(null);
    try { setResult(await requestPasswordRecovery(await createBrowserRecoveryClient(), email, window.location.origin)); }
    catch { setResult({ status: 'unavailable' }); }
    finally { inFlight.current = false; setBusy(false); }
  }
  const accepted = result?.status === 'accepted' || result?.status === 'simulated';
  let simulatedLink: string | null = null;
  if (isMockMode && result?.status === 'simulated' && result.simulatedLink) {
    try {
      const url = new URL(result.simulatedLink);
      if (url.origin === window.location.origin && url.pathname === '/auth/reset-password') simulatedLink = url.pathname + url.search;
    } catch { /* An invalid test link is never navigated. */ }
  }
  const messages = {
    accepted: 'Solicitação recebida. Se houver uma conta para este e-mail, verifique a caixa de entrada e o spam. Isso não confirma a entrega do e-mail.',
    simulated: 'Solicitação simulada. Nenhum e-mail foi enviado. O link de teste, quando disponível para a conta sintética, aparece abaixo.',
    invalid_email: 'Confira o formato do e-mail antes de continuar.',
    rate_limited: 'O serviço limitou novas solicitações. Aguarde antes de tentar novamente.',
    unavailable: 'Não foi possível confirmar a solicitação. Aguarde e tente novamente; não enviamos outra solicitação automaticamente.',
  };
  return <RecoveryFrame title="Recuperar senha">
    <p className="mt-4 leading-relaxed text-zinc-700 dark:text-zinc-300">Informe seu e-mail. Abra o link mais recente neste mesmo navegador e dispositivo. Solicitar outro link pode invalidar o anterior.</p>
    {!hydrated && <p role="status" className="mt-4 text-sm">Preparando formulário...</p>}
    <noscript>Ative o JavaScript para solicitar a recuperação de senha com segurança.</noscript>
    <form onSubmit={submit} aria-busy={busy || !hydrated} className="mt-7 space-y-5">
      <div><label htmlFor="recovery-email" className="block text-sm font-semibold">E-mail da conta</label>
        <input id="recovery-email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} disabled={!hydrated || busy || accepted} className={fieldClass} /></div>
      <button type="submit" disabled={!hydrated || busy || accepted} className={buttonClass}>{busy && <RefreshCw aria-hidden className="h-4 w-4 animate-spin" />}{busy ? 'Solicitando link...' : 'Solicitar link de recuperação'}</button>
    </form>
    {result && <div ref={feedback} tabIndex={-1} role="alert" aria-label="Resultado da solicitação" className="mt-6 rounded-lg border border-zinc-400 dark:border-zinc-600 p-4 focus-visible:outline-2 focus-visible:outline-offset-2">
      <p className="text-sm leading-relaxed">{messages[result.status]}</p>
      {simulatedLink && <Link href={simulatedLink} className={linkClass}>Abrir link de teste local</Link>}
      {accepted && <button type="button" onClick={() => { setResult(null); }} className={linkClass}>Solicitar outro link</button>}
    </div>}
  </RecoveryFrame>;
}

export function PasswordRecoveryReset() {
  const flow = useRef<ReturnType<typeof createPasswordRecoveryFlow> | null>(null);
  const opening = useRef<Promise<RecoveryOpenResult> | null>(null);
  const inFlight = useRef(false);
  const feedback = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState<RecoveryOpenResult | null>(null);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RecoveryUpdateResult | null>(null);
  useEffect(() => {
    let active = true;
    if (!opening.current) {
      const callback = window.location.href;
      window.history.replaceState(window.history.state, '', '/auth/reset-password');
      opening.current = createBrowserRecoveryClient().then(client => {
        flow.current = createPasswordRecoveryFlow(client);
        return flow.current.open(callback);
      }).catch(() => ({ status: 'failed', reason: 'session_invalid' }));
    }
    void opening.current.then(value => { if (active) setOpened(value); });
    return () => { active = false; };
  }, []);
  useEffect(() => { if (result || opened?.status === 'failed') feedback.current?.focus(); }, [result, opened]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || !flow.current) return;
    inFlight.current = true;
    setBusy(true);
    const outcome = await flow.current.update(password, confirmation);
    setResult(outcome);
    if (!['invalid_password', 'password_rejected', 'busy'].includes(outcome.status)) { setPassword(''); setConfirmation(''); }
    setBusy(false);
    inFlight.current = false;
  }
  const finished = result?.status === 'updated' || result?.status === 'simulated';
  const locked = busy || Boolean(result && !['invalid_password', 'password_rejected', 'busy'].includes(result.status));
  const resultCopy = {
    updated: 'Senha atualizada. Entre novamente com a nova senha.',
    simulated: 'Senha alterada apenas na simulação local. Nenhuma credencial real foi modificada.',
    invalid_password: 'Use de 12 a 128 caracteres e repita a mesma senha nos dois campos.',
    password_rejected: 'O serviço não aceitou essa senha. Escolha uma senha diferente e mais forte, com pelo menos 12 caracteres.',
    session_invalid: 'A sessão de recuperação não é mais válida. Solicite um novo link.',
    busy: 'Já há uma alteração em andamento. Aguarde o resultado.',
    indeterminate: 'Não foi possível confirmar a alteração. A senha pode ter sido alterada. Tente entrar com a nova senha ou solicite outro link; não repetimos a alteração automaticamente.',
  };
  return <RecoveryFrame title="Definir nova senha">
    {!opened && <p role="status" className="mt-6" aria-busy="true">Verificando o link de recuperação...</p>}
    {opened?.status === 'failed' && <div ref={feedback} tabIndex={-1} role="alert" aria-label="Link de recuperação inválido" className="mt-6 space-y-3 focus-visible:outline-2 focus-visible:outline-offset-2">
      <p className="leading-relaxed">Este link está inválido, expirado, já foi utilizado ou foi aberto fora do navegador que solicitou a recuperação. Nenhuma alteração de senha foi autorizada nesta tela.</p>
      {opened.reason === 'cleanup_failed' && <p className="text-sm">Não foi possível confirmar o encerramento da sessão de recuperação. Feche esta aba antes de recomeçar.</p>}
      <Link href="/auth/forgot-password" className={linkClass}>Solicitar novo link</Link>
    </div>}
    {opened?.status === 'ready' && <>
      <p id="password-rules" className="mt-4 leading-relaxed text-zinc-700 dark:text-zinc-300">Escolha uma senha exclusiva, de 12 a 128 caracteres. O serviço pode exigir critérios adicionais. Esta tela não altera sua empresa, perfil ou permissões.</p>
      <form onSubmit={submit} aria-busy={busy} aria-describedby="password-rules" className="mt-7 space-y-5">
        <div><label htmlFor="new-password" className="block text-sm font-semibold">Nova senha</label><input id="new-password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={password} onChange={event => setPassword(event.target.value)} disabled={locked} className={fieldClass} /></div>
        <div><label htmlFor="confirm-password" className="block text-sm font-semibold">Repita a nova senha</label><input id="confirm-password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={locked} aria-invalid={Boolean(confirmation && confirmation !== password)} aria-describedby={confirmation && confirmation !== password ? 'password-mismatch' : undefined} className={fieldClass} />
          {confirmation && confirmation !== password && <p id="password-mismatch" className="mt-2 text-sm text-red-800 dark:text-red-300">As senhas não coincidem. Repita a mesma senha nos dois campos.</p>}</div>
        <button type="submit" disabled={locked || !validRecoveryPassword(password, confirmation)} className={buttonClass}>{busy && <RefreshCw aria-hidden className="h-4 w-4 animate-spin" />}{busy ? 'Alterando senha...' : 'Salvar nova senha'}</button>
      </form>
      {result && <div ref={feedback} tabIndex={-1} role="alert" aria-label="Resultado da alteração de senha" className="mt-6 rounded-lg border border-zinc-400 dark:border-zinc-600 p-4 focus-visible:outline-2 focus-visible:outline-offset-2">
        <p className="text-sm leading-relaxed">{resultCopy[result.status]}</p>
        {finished && result.cleanupFailed && <p className="mt-2 text-sm">A alteração foi confirmada, mas o encerramento da sessão de recuperação não. Feche esta aba antes de entrar novamente.</p>}
        <Link href="/login" className={linkClass}>Entrar com minha senha</Link>
        {!finished && locked && <Link href="/auth/forgot-password" className={linkClass}>Solicitar novo link</Link>}
      </div>}
    </>}
  </RecoveryFrame>;
}
