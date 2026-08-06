'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase, isMockMode } from '@/lib/supabase';
import { Lock, Mail, AlertCircle, Sparkles, ArrowLeft, ShieldCheck } from 'lucide-react';
import ZeloThemeBackground from '@/components/ZeloThemeBackground';
import ThemeToggle from '@/components/ThemeToggle';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);

  const [acceptedTerms, setAcceptedTerms] = useState(false);

  useEffect(() => {
    const handleUrlParams = async () => {
      await Promise.resolve();
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('signup') === 'true') {
          setIsSignUp(true);
        }
      }
    };
    handleUrlParams();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    if (isSignUp && !acceptedTerms) {
      setErrorMsg('Você precisa aceitar os Termos de Uso e a Política de Privacidade (LGPD) para prosseguir.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      if (isSignUp) {
        const { data: authData, error: authErr } = await supabase.auth.signUp({
          email,
          password,
        });

        if (authErr) {
          throw new Error(authErr.message);
        }

        if (authData.user) {
          await supabase
            .from('user_profiles')
            .upsert({
              id: authData.user.id,
              role: 'user',
              accepted_terms_at: new Date().toISOString(),
              accepted_terms_version: 'v1.0',
              accepted_ip: typeof window !== 'undefined' ? (window.location.hostname || 'client-ip') : 'client-ip',
            });

          alert('Cadastro realizado com sucesso! Verifique seu e-mail de confirmação ou acesse com sua senha.');
          setIsSignUp(false);
          setErrorMsg('');
        }
      } else {
        const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (authErr || !authData.user) {
          throw new Error(authErr?.message || 'Erro de Login: Credenciais inválidas.');
        }

        const { data: profile, error: profileErr } = await supabase
          .from('user_profiles')
          .select('client_id, role')
          .eq('id', authData.user.id)
          .single();

        if (profileErr || !profile) {
          router.replace('/dashboard');
          return;
        }

        if (profile.role === 'user' && profile.client_id) {
          router.replace(`/dashboard?clientId=${profile.client_id}`);
        } else {
          router.replace('/dashboard');
        }
      }

    } catch (err) {
      console.error(err);
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao realizar login. Verifique suas credenciais.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center bg-[var(--bg-primary)] text-[var(--fg-primary)] font-sans overflow-hidden px-4 py-12 transition-colors duration-300">
      {/* Background Soft Lux Grid with Blur */}
      <ZeloThemeBackground />

      {/* Floating Pill Top Header */}
      <header className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-5xl">
        <div className="floating-dock-pill py-2.5 px-6 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 text-xs font-extrabold font-display hover:text-emerald-500 transition-colors cursor-pointer min-h-[44px]">
            <ArrowLeft className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Voltar para o Início</span>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Card Principal de Autenticação */}
      <div className="w-full max-w-md relative z-10 pt-16">
        <div className="bento-card space-y-6 shadow-2xl">
          <div className="text-center space-y-3">
            <Link href="/" className="inline-flex items-center gap-2 mb-1">
              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                <Sparkles className="w-6 h-6 text-emerald-500" />
              </div>
            </Link>
            
            <h1 className="text-3xl font-extrabold font-display text-[var(--fg-primary)] tracking-[-0.035em]">
              ZELO<span className="text-emerald-500 font-normal">.AI</span>
            </h1>
            <p className="text-xs text-[var(--fg-secondary)] font-sans">
              {isSignUp ? 'Criar nova conta no ecossistema Zelo.AI' : 'Acesse seu Cockpit Comercial de Gestão IA'}
            </p>
          </div>

          {isMockMode && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-600 dark:text-emerald-400 font-mono font-bold">
              ⚡ Demo Mode: use <strong>admin@zelo.ai</strong> com qualquer senha.
            </div>
          )}

          {errorMsg && (
            <div id="login-error-alert" className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2 font-mono">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-[11px] font-mono text-[var(--fg-secondary)] uppercase block mb-1.5 font-bold">E-mail Corporativo</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="exemplo@empresa.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--fg-primary)] text-xs focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-mono text-[var(--fg-secondary)] uppercase block mb-1.5 font-bold">Senha</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--fg-primary)] text-xs focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
            </div>

            {isSignUp && (
              <div className="flex items-start gap-2 pt-1">
                <input
                  type="checkbox"
                  id="acceptedTerms"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 rounded bg-[var(--bg-tertiary)] border-[var(--border-color)] text-emerald-500 focus:ring-emerald-500 shrink-0 cursor-pointer"
                />
                <label htmlFor="acceptedTerms" className="text-xs text-[var(--fg-secondary)] leading-tight cursor-pointer font-sans">
                  Li e concordo com os <span className="text-emerald-600 dark:text-emerald-400 font-semibold underline">Termos de Uso</span> e a <span className="text-emerald-600 dark:text-emerald-400 font-semibold underline">Política de Privacidade</span> (LGPD).
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full py-4 rounded-full text-xs font-extrabold uppercase tracking-wider text-center cursor-pointer shadow-md"
            >
              {loading ? 'Autenticando...' : isSignUp ? 'Criar Conta Exclusiva' : 'Acessar Conta'}
            </button>
          </form>

          <div className="text-center pt-2 border-t border-[var(--border-color)]">
            <button
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-xs font-mono text-[var(--fg-secondary)] hover:text-emerald-500 cursor-pointer font-bold transition-colors py-3 px-4 min-h-[44px] inline-flex items-center justify-center w-full"
            >
              {isSignUp ? 'Já possui conta? Fazer login' : 'Não tem conta? Cadastrar nova empresa'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
