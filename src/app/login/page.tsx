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
import LanguageSelector from '@/components/LanguageSelector';
import { getDictionary, SupportedLocale } from '@/lib/i18n';

export default function LoginPage() {
  const router = useRouter();
  const [locale, setLocale] = useState<SupportedLocale>('pt-BR');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('zelo_locale') as SupportedLocale;
    if (saved && ['pt-BR', 'en-US', 'es-ES', 'es-MX', 'es-CO', 'es-AR'].includes(saved)) {
      Promise.resolve().then(() => {
        setLocale(saved);
      });
    }
  }, []);

  const dict = getDictionary(locale);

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
      setErrorMsg(
        locale.startsWith('es')
          ? 'Debes aceptar los Términos de Uso y la Política de Privacidad para continuar.'
          : locale.startsWith('en')
          ? 'You must accept the Terms of Service and Privacy Policy to proceed.'
          : 'Você precisa aceitar os Termos de Uso e a Política de Privacidade (LGPD) para prosseguir.'
      );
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
            } as any);

          setSuccessMsg(
            locale.startsWith('es')
              ? '¡Registro completado! Revisa tu correo o inicia sesión con tu contraseña.'
              : locale.startsWith('en')
              ? 'Account created! Please check your email or sign in with your credentials.'
              : 'Cadastro realizado com sucesso! Verifique seu e-mail de confirmação ou acesse com sua senha.'
          );
          toggleSignUp(false);
          setErrorMsg('');
        }
      } else {
        const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (authErr || !authData.user) {
          throw new Error(authErr?.message || (locale.startsWith('en') ? 'Invalid credentials.' : locale.startsWith('es') ? 'Credenciales incorrectas.' : 'Erro de Login: Credenciais inválidas.'));
        }

        const { data: profile, error: profileErr } = (await supabase
          .from('user_profiles')
          .select('client_id, role')
          .eq('id', authData.user.id)
          .single()) as any;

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

  const backLabel = locale.startsWith('es') ? 'Volver al Inicio' : locale.startsWith('en') ? 'Back to Home' : 'Voltar para o Início';

  return (
    <div className="min-h-screen relative flex items-center justify-center bg-[var(--bg-primary)] text-[var(--fg-primary)] font-sans overflow-hidden px-4 py-12 transition-colors duration-300">
      {/* Background Soft Lux Grid with Blur */}
      <ZeloThemeBackground />

      {/* Floating Pill Top Header */}
      <header className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-5xl">
        <div className="floating-dock-pill py-2.5 px-6 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 text-xs font-extrabold font-display hover:text-emerald-500 transition-colors cursor-pointer min-h-[44px]">
            <ArrowLeft className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{backLabel}</span>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSelector currentLocale={locale} onLocaleChange={setLocale} />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Layout Diferenciado */}
      <main id="main-content" className={`w-full relative z-10 pt-16 transition-all duration-300 ${isSignUp ? 'max-w-4xl' : 'max-w-md'}`}>
        {!isSignUp ? (
          /* =================================================== */
          /* 🔑 DESIGN EXCLUSIVO DA TELA DE LOGIN (ACESSO RÁPIDO) */
          /* =================================================== */
          <div className="bento-card space-y-6 shadow-2xl">
            <div className="text-center space-y-3">
              <Link href="/" className="inline-flex items-center gap-2 mb-1" aria-label="Voltar para a Home">
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shadow-sm">
                  <ShieldCheck className="w-6 h-6 text-emerald-500" />
                </div>
              </Link>
              
              <h1 className="text-3xl font-extrabold font-display text-[var(--fg-primary)] tracking-[-0.035em]">
                {locale.startsWith('es') ? 'Bienvenido de nuevo' : locale.startsWith('en') ? 'Welcome Back' : 'Bem-vindo de volta'}
              </h1>
              <p className="text-xs text-[var(--fg-secondary)] font-sans">
                {locale.startsWith('es') 
                  ? 'Accede a tu Cockpit Comercial y Panel de IA' 
                  : locale.startsWith('en') 
                  ? 'Access your Commercial Growth Cockpit & AI Operations' 
                  : 'Acesse seu Cockpit Comercial e Gestão de Qualificação IA'}
              </p>
            </div>

            <div className="inline-flex items-center justify-center gap-2 w-full px-3 py-1.5 rounded-full bg-emerald-500/5 border border-emerald-500/15 text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{locale.startsWith('es') ? 'Sesión Cifrada y Segura' : locale.startsWith('en') ? 'End-to-End Encrypted Session' : 'Ambiente Criptografado & Sessão Segura'}</span>
            </div>

            {isMockMode && (
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                ⚡ Demo Mode: use <strong>admin@zelo.ai</strong>
              </div>
            )}

            {successMsg && (
              <div id="login-success-alert" role="status" className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-2 font-mono">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div id="login-error-alert" role="alert" aria-live="polite" className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2 font-mono">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleLogin} action="javascript:void(0);" className="space-y-4">
              <div>
                <label htmlFor="login-email-input" className="text-[11px] font-mono text-[var(--fg-secondary)] uppercase block mb-1.5 font-bold">
                  {locale.startsWith('es') ? 'Correo Corporativo' : locale.startsWith('en') ? 'Corporate Email' : 'E-mail Corporativo'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email-input"
                    type="email"
                    required
                    autoComplete="email"
                    data-testid="login-email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--fg-primary)] text-xs focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password-input" className="text-[11px] font-mono text-[var(--fg-secondary)] uppercase block mb-1.5 font-bold">
                  {locale.startsWith('es') ? 'Contraseña' : locale.startsWith('en') ? 'Password' : 'Senha de Acesso'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password-input"
                    type="password"
                    required
                    autoComplete="current-password"
                    data-testid="login-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--fg-primary)] text-xs focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                data-testid="login-submit"
                disabled={loading}
                className="btn btn-primary w-full py-4 rounded-full text-xs font-extrabold uppercase tracking-wider text-center cursor-pointer shadow-md"
              >
                {loading ? '...' : dict.nav.login}
              </button>
            </form>

            <div className="text-center pt-2 border-t border-[var(--border-color)]">
              <button
                type="button"
                data-testid="toggle-signup-btn"
                onClick={() => toggleSignUp(true)}
                className="text-xs font-mono text-[var(--fg-secondary)] hover:text-emerald-500 cursor-pointer font-bold transition-colors py-3 px-4 min-h-[44px] inline-flex items-center justify-center gap-1.5 w-full"
              >
                <span>{locale.startsWith('es') ? '¿No tienes cuenta? Crear una nueva' : locale.startsWith('en') ? 'No account yet? Get started' : 'Não tem conta? Cadastrar nova empresa'}</span>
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
                  <span>{locale.startsWith('es') ? 'Listo en menos de 5 minutos' : locale.startsWith('en') ? 'Ready in under 5 minutes' : 'Cadastre sua Empresa em 2 Minutos'}</span>
                </div>

                <div className="space-y-2">
                  <h1 className="text-3xl font-extrabold font-display text-[var(--fg-primary)] tracking-tight">
                    {dict.plans.title}
                  </h1>
                  <p className="text-xs text-[var(--fg-secondary)] font-sans leading-relaxed">
                    {dict.hero.subtitle}
                  </p>
                </div>

                <div className="space-y-3.5 pt-2">
                  <div className="flex items-start gap-3 text-xs">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shrink-0 mt-0.5">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-[var(--fg-primary)] font-display text-sm">{dict.hero.bullet1}</strong>
                      <span className="text-[var(--fg-secondary)] text-[11px]">{dict.solutions.card1Desc}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 text-xs">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shrink-0 mt-0.5">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-[var(--fg-primary)] font-display text-sm">{dict.hero.bullet3}</strong>
                      <span className="text-[var(--fg-secondary)] text-[11px]">{dict.comparison.zelo4Desc || 'Sincronização com Google Calendar'}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 text-xs">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shrink-0 mt-0.5">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-[var(--fg-primary)] font-display text-sm">{dict.hero.bullet4}</strong>
                      <span className="text-[var(--fg-secondary)] text-[11px]">{dict.bento.card4Title}</span>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-zinc-500/5 border border-[var(--border-color)] flex items-center gap-2 text-[11px] font-mono text-[var(--fg-secondary)]">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{dict.plans.badge}</span>
                </div>
              </div>

              {/* Coluna Direita: Formulário de Cadastro */}
              <div className="md:col-span-6 space-y-5">
                <div className="text-left space-y-1">
                  <h2 className="text-xl font-bold font-display text-[var(--fg-primary)]">
                    {dict.nav.signup}
                  </h2>
                  <p className="text-xs text-[var(--fg-secondary)]">
                    {locale.startsWith('es') ? 'Completa tus datos para crear tu cuenta:' : locale.startsWith('en') ? 'Fill in your details to get started:' : 'Preencha os dados abaixo para iniciar o seu ambiente isolado:'}
                  </p>
                </div>

                {isMockMode && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-600 dark:text-emerald-400 font-mono font-bold text-left">
                    ⚡ Demo Mode
                  </div>
                )}

                {errorMsg && (
                  <div id="signup-error-alert" role="alert" aria-live="polite" className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2 font-mono text-left">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleLogin} action="javascript:void(0);" className="space-y-4 text-left">
                  <div>
                    <label htmlFor="signup-email-input" className="text-[11px] font-mono text-[var(--fg-secondary)] uppercase block mb-1.5 font-bold">
                      {locale.startsWith('es') ? 'Correo Corporativo' : locale.startsWith('en') ? 'Corporate Email' : 'E-mail Corporativo'}
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        id="signup-email-input"
                        type="email"
                        required
                        autoComplete="email"
                        data-testid="signup-email"
                        placeholder="you@company.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--fg-primary)] text-xs focus:outline-none focus:border-emerald-500 transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="signup-password-input" className="text-[11px] font-mono text-[var(--fg-secondary)] uppercase block mb-1.5 font-bold">
                      {locale.startsWith('es') ? 'Contraseña' : locale.startsWith('en') ? 'Create Password' : 'Criar Senha Forte'}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        id="signup-password-input"
                        type="password"
                        required
                        autoComplete="new-password"
                        data-testid="signup-password"
                        placeholder="••••••••"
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
                      data-testid="signup-terms"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 rounded bg-[var(--bg-tertiary)] border-[var(--border-color)] text-emerald-500 focus:ring-emerald-500 shrink-0 cursor-pointer w-4 h-4"
                    />
                    <label htmlFor="acceptedTerms" className="text-xs text-[var(--fg-secondary)] leading-tight cursor-pointer font-sans">
                      {locale.startsWith('es') ? (
                        <span>Acepto los <Link href="/termos" target="_blank" className="text-emerald-600 dark:text-emerald-400 font-semibold underline hover:text-emerald-500">Términos de Servicio</Link> y la <Link href="/privacidade" target="_blank" className="text-emerald-600 dark:text-emerald-400 font-semibold underline hover:text-emerald-500">Política de Privacidad</Link>.</span>
                      ) : locale.startsWith('en') ? (
                        <span>I agree to the <Link href="/termos" target="_blank" className="text-emerald-600 dark:text-emerald-400 font-semibold underline hover:text-emerald-500">Terms of Service</Link> and <Link href="/privacidade" target="_blank" className="text-emerald-600 dark:text-emerald-400 font-semibold underline hover:text-emerald-500">Privacy Policy</Link>.</span>
                      ) : (
                        <span>Li e concordo com os <Link href="/termos" target="_blank" className="text-emerald-600 dark:text-emerald-400 font-semibold underline hover:text-emerald-500">Termos de Uso</Link> e a <Link href="/privacidade" target="_blank" className="text-emerald-600 dark:text-emerald-400 font-semibold underline hover:text-emerald-500">Política de Privacidade</Link> (LGPD).</span>
                      )}
                    </label>
                  </div>

                  <button
                    type="submit"
                    data-testid="signup-submit"
                    disabled={loading}
                    className="btn btn-primary w-full py-4 rounded-full text-xs font-extrabold uppercase tracking-wider text-center cursor-pointer shadow-md flex items-center justify-center gap-2"
                  >
                    {loading ? '...' : `🚀 ${dict.nav.signup}`}
                  </button>
                </form>

                <div className="text-center pt-3 border-t border-[var(--border-color)]">
                  <button
                    type="button"
                    data-testid="toggle-login-btn"
                    onClick={() => toggleSignUp(false)}
                    className="text-xs font-mono text-[var(--fg-secondary)] hover:text-emerald-500 cursor-pointer font-bold transition-colors py-2 px-4 min-h-[44px] inline-flex items-center justify-center gap-1.5 w-full"
                  >
                    <span>{locale.startsWith('es') ? '¿Ya tienes cuenta? Iniciar sesión' : locale.startsWith('en') ? 'Already have an account? Sign in' : 'Já possui conta? Fazer login'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}
      </main>
    </div>
  );
}
