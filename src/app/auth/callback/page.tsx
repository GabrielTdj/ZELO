'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabaseBrowser as supabase } from '@/lib/supabase-browser';
import { completeOAuthCallback, type OAuthCallbackResult, type OAuthFailure } from '@/lib/oauth-callback';

const failureCopy: Record<OAuthFailure, string> = {
  provider_denied: 'O provedor não concluiu o acesso. Volte ao login e tente novamente ou use seu e-mail e senha.',
  invalid_callback: 'Este retorno de login está incompleto ou não é mais válido. Inicie o acesso novamente no mesmo navegador.',
  exchange_failed: 'Não foi possível confirmar este acesso. O código pode ter expirado ou já ter sido usado. Inicie o login novamente.',
  session_invalid: 'Não foi possível validar sua sessão. Entre novamente antes de acessar o painel.',
  profile_unavailable: 'Não foi possível carregar seu perfil de acesso. Entre com uma conta já cadastrada ou solicite ao administrador a configuração do seu acesso.',
  cleanup_failed: 'O acesso não foi concluído e não foi possível encerrar a sessão neste navegador. Feche esta aba e entre novamente antes de continuar.',
};

export default function OAuthCallbackPage() {
  const router = useRouter();
  const completion = useRef<Promise<OAuthCallbackResult> | null>(null);
  const [failure, setFailure] = useState<OAuthFailure | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let active = true;
    if (!completion.current) {
      const callbackUrl = window.location.href;
      // Remove credentials/error details from navigation history before another navigation.
      window.history.replaceState(window.history.state, '', '/auth/callback');
      completion.current = completeOAuthCallback(callbackUrl, {
        exchange: code => supabase.auth.exchangeCodeForSession(code),
        getUser: () => supabase.auth.getUser(),
        profile: id => supabase.from('user_profiles').select('id, client_id, role').eq('id', id).maybeSingle(),
        clearSession: () => supabase.auth.signOut({ scope: 'local' }),
      });
    }
    void completion.current.then(result => {
      if (!active) return;
      if (result.status === 'authenticated') router.replace(result.destination);
      else setFailure(result.reason);
    }).catch(() => {
      if (active) setFailure('session_invalid');
    });
    return () => { active = false; };
  }, [router]);

  useEffect(() => { if (failure) heading.current?.focus(); }, [failure]);

  return (
    <main id="main-content" className="min-h-screen bg-[var(--bg-primary)] text-[var(--fg-primary)] flex items-center justify-center px-6 py-12">
      <section className="w-full max-w-lg space-y-6" aria-labelledby="callback-title">
        <h1 id="callback-title" ref={heading} tabIndex={-1} className="font-display text-3xl font-bold tracking-tight text-balance focus:outline-none">
          {failure ? 'Não foi possível concluir o acesso' : 'Confirmando seu acesso…'}
        </h1>
        <p role={failure ? 'alert' : 'status'} className="text-base leading-relaxed text-[var(--fg-secondary)]">
          {failure ? failureCopy[failure] : 'Aguarde enquanto verificamos sua sessão e seu perfil de acesso.'}
        </p>
        {failure && <Link href="/login" className="btn btn-primary min-h-[44px] px-6 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--fg-primary)]">Voltar ao login</Link>}
        <noscript>Ative o JavaScript para concluir o login neste navegador.</noscript>
      </section>
    </main>
  );
}
