'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase, isMockMode } from '@/lib/supabase';
import { 
  Lock, 
  Mail, 
  AlertCircle, 
  Sparkles, 
  ArrowLeft, 
  ShieldCheck, 
  Rocket, 
  Zap, 
  Calendar, 
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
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

  const toggleSignUp = (targetState: boolean) => {
    setIsSignUp(targetState);
    setErrorMsg('');
    if (typeof window !== 'undefined') {
      const url = targetState ? '/login?signup=true' : '/login';
      window.history.pushState({}, '', url);
    }
  };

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
          toggleSignUp(false);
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

      {/* Layout Diferenciado */}
      <div className={`w-full relative z-10 pt-16 transition-all duration-300 ${isSignUp ? 'max-w-4xl' : 'max-w-md'}`}>
        {!isSignUp ? (
          /* =================================================== */
          /* 🔑 DESIGN EXCLUSIVO DA TELA DE LOGIN (ACESSO RÁPIDO) */
          /* =================================================== */
          <div className="bento-card space-y-6 shadow-2xl">
            <div className="text-center space-y-3">
              <Link href="/" className="inline-flex items-center gap-2 mb-1">
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shadow-sm">
                  <ShieldCheck className="w-6 h-6 text-emerald-500" />
                </div>
              </Link>
              
              <h1 className="text-3xl font-extrabold font-display text-[var(--fg-primary)] tracking-[-0.035em]">
                Bem-vindo de volta
              </h1>
              <p className="text-xs text-[var(--fg-secondary)] font-sans">
                Acesse seu Cockpit Comercial e Gestão de Qualificação IA
              </p>
            </div>

            <div className="inline-flex items-center justify-center gap-2 w-full px-3 py-1.5 rounded-full bg-emerald-500/5 border border-emerald-500/15 text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Ambiente Criptografado &amp; Sessão Segura</span>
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
                <label className="text-[11px] font-mono text-[var(--fg-secondary)] uppercase block mb-1.5 font-bold">Senha de Acesso</label>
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

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary w-full py-4 rounded-full text-xs font-extrabold uppercase tracking-wider text-center cursor-pointer shadow-md"
              >
                {loading ? 'Autenticando...' : 'Entrar no Sistema'}
              </button>
            </form>

            <div className="text-center pt-2 border-t border-[var(--border-color)]">
              <button
                type="button"
                onClick={() => toggleSignUp(true)}
                className="text-xs font-mono text-[var(--fg-secondary)] hover:text-emerald-500 cursor-pointer font-bold transition-colors py-3 px-4 min-h-[44px] inline-flex items-center justify-center gap-1.5 w-full"
              >
                <span>Não tem conta? Cadastrar nova empresa</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          /* ========================================================= */
          /* 🚀 DESIGN EXCLUSIVO DA TELA DE CRIAR CONTA (BOAS-VINDAS)  */
          /* ========================================================= */
          <div className="bento-card p-6 md:p-8 shadow-2xl overflow-hidden relative">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              
              {/* Coluna Esquerda: Benefícios e Prova Social */}
              <div className="md:col-span-6 space-y-6 text-left border-b md:border-b-0 md:border-r border-[var(--border-color)] pb-6 md:pb-0 md:pr-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-mono font-bold">
                  <Rocket className="w-3.5 h-3.5" />
                  <span>Cadastre sua Empresa em 2 Minutos</span>
                </div>

                <div className="space-y-2">
                  <h1 className="text-3xl font-extrabold font-display text-[var(--fg-primary)] tracking-tight">
                    Comece a usar o <span className="text-emerald-500">Zelo.AI</span>
                  </h1>
                  <p className="text-xs text-[var(--fg-secondary)] font-sans leading-relaxed">
                    Ative seu robô comercial de qualificação por Inteligência Artificial no WhatsApp e agende clientes em piloto automático.
                  </p>
                </div>

                <div className="space-y-3.5 pt-2">
                  <div className="flex items-start gap-3 text-xs">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shrink-0 mt-0.5">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-[var(--fg-primary)] font-display text-sm">Qualificação Automática 24/7</strong>
                      <span className="text-[var(--fg-secondary)] text-[11px]">Responde e qualifica leads instantaneamente no WhatsApp e Instagram.</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 text-xs">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shrink-0 mt-0.5">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-[var(--fg-primary)] font-display text-sm">Agendamento &amp; iCal</strong>
                      <span className="text-[var(--fg-secondary)] text-[11px]">Sincronização em tempo real com Google Calendar sem conflito de horários.</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 text-xs">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shrink-0 mt-0.5">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-[var(--fg-primary)] font-display text-sm">Dashboard de Métricas &amp; ROI</strong>
                      <span className="text-[var(--fg-secondary)] text-[11px]">Acompanhe funil de conversão e atribuição de tráfego pago.</span>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-zinc-500/5 border border-[var(--border-color)] flex items-center gap-2 text-[11px] font-mono text-[var(--fg-secondary)]">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Sem necessidade de cartão de crédito para testar.</span>
                </div>
              </div>

              {/* Coluna Direita: Formulário de Cadastro */}
              <div className="md:col-span-6 space-y-5">
                <div className="text-left space-y-1">
                  <h2 className="text-xl font-bold font-display text-[var(--fg-primary)]">
                    Criar Conta Comercial
                  </h2>
                  <p className="text-xs text-[var(--fg-secondary)]">
                    Preencha os dados abaixo para iniciar o seu ambiente isolado:
                  </p>
                </div>

                {isMockMode && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-600 dark:text-emerald-400 font-mono font-bold text-left">
                    ⚡ Demo Mode ativo.
                  </div>
                )}

                {errorMsg && (
                  <div id="signup-error-alert" className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2 font-mono text-left">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4 text-left">
                  <div>
                    <label className="text-[11px] font-mono text-[var(--fg-secondary)] uppercase block mb-1.5 font-bold">E-mail Corporativo</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        placeholder="seu.nome@suaempresa.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--fg-primary)] text-xs focus:outline-none focus:border-emerald-500 transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-mono text-[var(--fg-secondary)] uppercase block mb-1.5 font-bold">Criar Senha Forte</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        placeholder="Mínimo 8 caracteres"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--fg-primary)] text-xs focus:outline-none focus:border-emerald-500 transition-colors"
                      />
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 pt-1">
                    <input
                      type="checkbox"
                      id="acceptedTerms"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 rounded bg-[var(--bg-tertiary)] border-[var(--border-color)] text-emerald-500 focus:ring-emerald-500 shrink-0 cursor-pointer w-4 h-4"
                    />
                    <label htmlFor="acceptedTerms" className="text-xs text-[var(--fg-secondary)] leading-tight cursor-pointer font-sans">
                      Li e concordo com os <Link href="/termos" target="_blank" className="text-emerald-600 dark:text-emerald-400 font-semibold underline hover:text-emerald-500">Termos de Uso</Link> e a <Link href="/privacidade" target="_blank" className="text-emerald-600 dark:text-emerald-400 font-semibold underline hover:text-emerald-500">Política de Privacidade</Link> (LGPD).
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-primary w-full py-4 rounded-full text-xs font-extrabold uppercase tracking-wider text-center cursor-pointer shadow-md flex items-center justify-center gap-2"
                  >
                    {loading ? 'Criando Conta...' : '🚀 Criar Conta Exclusiva'}
                  </button>
                </form>

                <div className="text-center pt-3 border-t border-[var(--border-color)]">
                  <button
                    type="button"
                    onClick={() => toggleSignUp(false)}
                    className="text-xs font-mono text-[var(--fg-secondary)] hover:text-emerald-500 cursor-pointer font-bold transition-colors py-2 px-4 min-h-[44px] inline-flex items-center justify-center gap-1.5 w-full"
                  >
                    <span>Já possui conta? Fazer login</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}
      </div>
    </div>
  );
}
