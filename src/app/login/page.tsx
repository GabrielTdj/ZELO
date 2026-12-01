'use client';

import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabaseBrowser as supabase, isMockMode } from '@/lib/supabase-browser';
import { authFailureMessage, safeAuthFailureMeta } from '@/lib/auth-error';
import { buildAuthRedirectUrl, configuredSocialProviders, oauthAuthorizationUrl } from '@/lib/oauth-policy';
import { isPricingAddonId, isPricingPlanId, PRICING_CATALOG, PricingAddonId, PricingPlanId } from '@/lib/pricing-catalog';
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
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Loader2
} from 'lucide-react';
import ZeloThemeBackground from '@/components/ZeloThemeBackground';
import ThemeToggle from '@/components/ThemeToggle';
import LanguageSelector from '@/components/LanguageSelector';
import { getDictionary, SupportedLocale } from '@/lib/i18n';

function GoogleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
    </svg>
  );
}

function MicrosoftIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 23 23" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path fill="#f35325" d="M1 1h10v10H1z" />
      <path fill="#81bc06" d="M12 1h10v10H12z" />
      <path fill="#05a6f0" d="M1 12h10v10H1z" />
      <path fill="#ffba08" d="M12 12h10v10H12z" />
    </svg>
  );
}

function AppleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.38c.62-.75 1.04-1.8 0.93-2.85-.9.04-1.99.6-2.64 1.35-.58.67-1.08 1.74-.95 2.77 1.01.08 2.04-.52 2.66-1.27z" />
    </svg>
  );
}

const subscribeHydration = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export default function LoginPage() {
  // SSR is a preview; input must wait until React owns state and handlers.
  const hydrated = useSyncExternalStore(subscribeHydration, clientReady, serverReady);
  const router = useRouter();
  const socialProviders = configuredSocialProviders(process.env.NEXT_PUBLIC_AUTH_SOCIAL_PROVIDERS);
  const [locale, setLocale] = useState<SupportedLocale>('pt-BR');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<string | null>(null);
  const [showOtherProviders, setShowOtherProviders] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PricingPlanId | null>(null);
  const [selectedAddon, setSelectedAddon] = useState<PricingAddonId | null>(null);
  const modeHeading = useRef<HTMLHeadingElement>(null);
  const modeChanged = useRef(false);

  useEffect(() => {
    if (!modeChanged.current) return;
    modeChanged.current = false;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    modeHeading.current?.focus({ preventScroll: true });
  }, [isSignUp]);

  useEffect(() => {
    const saved = localStorage.getItem('zelo_locale') as SupportedLocale;
    if (saved && ['pt-BR', 'en-US', 'es-ES', 'es-MX', 'es-CO', 'es-AR'].includes(saved)) {
      Promise.resolve().then(() => {
        setLocale(saved);
      });
    }
  }, []);

  const dict = getDictionary(locale);
  const signupCopy = locale.startsWith('en') ? {
    badge: 'Guided workspace setup',
    title: 'Request an account',
    subtitle: 'Email registration does not create a workspace. Dashboard access requires an administrator to configure your profile and company.',
    item1Title: 'Controlled conversations',
    item1Body: 'Model output is a proposal and does not authorize an external action.',
    item2Title: 'Booking under policy',
    item2Body: 'Tenant, time, conflict, confirmation, and idempotency are checked before a provider request.',
    item3Title: 'Evidence-aware records',
    item3Body: 'Simulated, delivered, and failed states remain distinct.',
    footer: 'Plans, prices, SLA, and commercial outcomes remain pending approved evidence.',
  } : locale.startsWith('es') ? {
    badge: 'Configuración guiada del entorno',
    title: 'Solicita una cuenta',
    subtitle: 'El registro por correo no crea una empresa. El acceso al panel requiere que un administrador configure tu perfil y empresa.',
    item1Title: 'Conversaciones controladas',
    item1Body: 'La salida del modelo es una propuesta y no autoriza una acción externa.',
    item2Title: 'Agenda bajo políticas',
    item2Body: 'Se validan tenant, fecha, conflicto, confirmación e idempotencia antes de solicitar un efecto.',
    item3Title: 'Registros con evidencia',
    item3Body: 'Los estados simulado, entregado y fallido permanecen separados.',
    footer: 'Planes, precios, SLA y resultados comerciales esperan evidencia aprobada.',
  } : {
    badge: 'Configuração guiada do ambiente',
    title: 'Solicite uma conta',
    subtitle: 'O cadastro por e-mail não cria uma empresa. O acesso ao painel depende da configuração do seu perfil e empresa por um administrador.',
    item1Title: 'Conversas controladas',
    item1Body: 'A saída do modelo é uma proposta e não autoriza uma ação externa.',
    item2Title: 'Agenda sob política',
    item2Body: 'Tenant, data, conflito, confirmação e idempotência são validados antes de solicitar um efeito.',
    item3Title: 'Registros com evidência',
    item3Body: 'Estados simulado, entregue e falho permanecem separados.',
    footer: 'Planos, preços, SLA e resultados comerciais aguardam evidência aprovada.',
  };

  useEffect(() => {
    const handleUrlParams = async () => {
      await Promise.resolve();
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('signup') === 'true') {
          setIsSignUp(true);
        }
        const planParam = params.get('plan');
        if (isPricingPlanId(planParam)) {
          setSelectedPlan(planParam);
        }
        const addonParam = params.get('addon');
        if (isPricingAddonId(addonParam)) {
          setSelectedAddon(addonParam);
        }
        const errorParam = params.get('error');
        if (errorParam) {
          // URLSearchParams already decodes once. Malformed percent input must not crash login.
          setErrorMsg(errorParam.slice(0, 500));
        }
      }
    };
    handleUrlParams();
  }, []);

  const toggleSignUp = (targetState: boolean) => {
    if (!hydrated) return;
    modeChanged.current = true;
    setIsSignUp(targetState);
    setErrorMsg('');
    if (typeof window !== 'undefined') {
      const nextParams = new URLSearchParams();
      if (targetState) nextParams.set('signup', 'true');
      if (selectedPlan) nextParams.set('plan', selectedPlan);
      if (selectedAddon) nextParams.set('addon', selectedAddon);
      const qs = nextParams.toString();
      const url = qs ? `/login?${qs}` : '/login';
      window.history.pushState({}, '', url);
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'azure' | 'apple') => {
    if (!hydrated || !socialProviders.includes(provider) || socialLoading) return;
    setSocialLoading(provider);
    setErrorMsg('');
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const redirectTo = buildAuthRedirectUrl(origin, '/auth/callback');
      if (!redirectTo) throw new Error('OAuth redirect is not allowlisted.');
      const { data, error: authErr } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
          skipBrowserRedirect: true,
          scopes: provider === 'azure' ? 'email' : undefined,
        },
      });

      if (authErr) {
        throw new Error(authErr.message);
      }

      const authorizationUrl = oauthAuthorizationUrl(data?.url, process.env.NEXT_PUBLIC_SUPABASE_URL);
      const testUrl = isMockMode && data?.url ? new URL(data.url, origin) : null;
      if (testUrl?.origin === origin && testUrl.pathname === '/auth/callback') {
        window.location.assign(testUrl.href);
      } else if (authorizationUrl) {
        window.location.assign(authorizationUrl);
      } else throw new Error('OAuth authorization URL unavailable.');
    } catch {
      setErrorMsg(locale.startsWith('en')
        ? 'Social sign-in is unavailable. Try again or use email and password.'
        : locale.startsWith('es')
          ? 'El acceso social no está disponible. Inténtalo de nuevo o usa correo y contraseña.'
          : 'O acesso social está indisponível. Tente novamente ou use e-mail e senha.');
      setSocialLoading(null);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hydrated || !email || !password) return;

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
        const emailRedirectTo = buildAuthRedirectUrl(window.location.origin, '/auth/callback');
        if (!emailRedirectTo) throw new Error('Signup redirect is not allowlisted.');
        const { data: authData, error: authErr } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo },
        });

        if (authErr) {
          throw new Error(authErr.message);
        }

        if (authData.user) {
          // Auth enrollment is not profile provisioning or auditable consent storage.
          // Do not write role, tenant, acceptance timestamps or a fabricated client IP.
          setSuccessMsg(
            locale.startsWith('es')
              ? 'Solicitud procesada. Si recibes un correo de confirmación, ábrelo en este navegador. El acceso al panel depende de la configuración de tu perfil por un administrador.'
              : locale.startsWith('en')
              ? 'Request processed. If you receive a confirmation email, open it in this browser. Dashboard access requires an administrator to configure your profile.'
              : 'Solicitação processada. Se receber um e-mail de confirmação, abra-o neste navegador. O acesso ao painel depende da configuração do seu perfil por um administrador.'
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
          const failure = safeAuthFailureMeta(authErr || new Error('Auth user missing'));
          console.warn('[Auth] password sign-in rejected', failure);
          setErrorMsg(authFailureMessage(failure.kind, locale));
          return;
        }

        const { data: profile, error: profileErr } = await supabase
          .from('user_profiles')
          .select('client_id, role')
          .eq('id', authData.user.id)
          .maybeSingle();

        if (profileErr || !profile || !['user', 'admin'].includes(profile.role)) {
          const cleared = await supabase.auth.signOut({ scope: 'local' });
          setErrorMsg(cleared.error
            ? (locale.startsWith('en') ? 'Unable to clear this session. Close this tab before trying again.' : locale.startsWith('es') ? 'No se pudo cerrar la sesión. Cierra esta pestaña antes de intentarlo de nuevo.' : 'Não foi possível encerrar esta sessão. Feche esta aba antes de tentar novamente.')
            : (locale.startsWith('en') ? 'Access profile unavailable. Ask an administrator to configure your access.' : locale.startsWith('es') ? 'Perfil de acceso no disponible. Solicita la configuración a un administrador.' : 'Perfil de acesso indisponível. Solicite a configuração do seu acesso a um administrador.'));
          return;
        }

        if (selectedPlan) {
          const checkoutParams = new URLSearchParams({ plan: selectedPlan });
          if (selectedAddon) checkoutParams.set('addon', selectedAddon);
          if (profile.role === 'admin' && !profile.client_id) {
            router.replace(`/admin?${checkoutParams.toString()}`);
          } else if (profile.client_id) {
            router.replace(`/checkout?${checkoutParams.toString()}`);
          } else {
            router.replace('/dashboard');
          }
        } else if (profile.role === 'user' && profile.client_id) {
          router.replace(`/dashboard?clientId=${profile.client_id}`);
        } else {
          router.replace('/dashboard');
        }
      }

    } catch (error) {
      const failure = safeAuthFailureMeta(error);
      console.warn('[Auth] password sign-in failed', failure);
      setErrorMsg(authFailureMessage(failure.kind, locale));
    } finally {
      setLoading(false);
    }
  };

  const backLabel = locale.startsWith('es') ? 'Volver al Inicio' : locale.startsWith('en') ? 'Back to Home' : 'Voltar para o Início';

  const renderSocialButtons = () => socialProviders.length === 0 ? null : (
    <div className="space-y-3.5 pt-1">
      {/* Primary Google Auth Button */}
      {socialProviders.includes('google') && <button
        type="button"
        data-testid="social-login-google"
        disabled={!hydrated || loading || !!socialLoading}
        onClick={() => handleSocialLogin('google')}
        className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-[var(--bg-tertiary)] hover:bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-emerald-500/50 text-[var(--fg-primary)] text-xs font-bold font-sans flex items-center justify-center gap-3 transition-all duration-200 shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group"
      >
        {socialLoading === 'google' ? (
          <Loader2 className="w-4 h-4 animate-spin text-emerald-500" />
        ) : (
          <GoogleIcon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
        )}
        <span>{dict.auth?.googleContinue || 'Continuar com o Google'}</span>
      </button>}

      {/* Expandable Dropdown for Secondary Providers */}
      {socialProviders.some(provider => provider !== 'google') && <div className="space-y-2">
        <button
          type="button"
          data-testid="toggle-other-providers-btn"
          disabled={!hydrated || loading || !!socialLoading}
          onClick={() => setShowOtherProviders(!showOtherProviders)}
          className="w-full min-h-[36px] py-2 px-3 text-[11px] font-mono text-[var(--fg-secondary)] hover:text-emerald-500 transition-colors flex items-center justify-center gap-1.5 cursor-pointer rounded-lg"
          aria-expanded={showOtherProviders}
        >
          <span>
            {showOtherProviders 
              ? (dict.auth?.hideOptions || 'Ocultar opções') 
              : (dict.auth?.otherOptions || 'Outras opções de acesso')}
          </span>
          {showOtherProviders ? (
            <ChevronUp className="w-3.5 h-3.5 text-[var(--fg-secondary)]" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[var(--fg-secondary)]" />
          )}
        </button>

        {showOtherProviders && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {socialProviders.includes('azure') && <button
              type="button"
              data-testid="social-login-microsoft"
              disabled={!hydrated || loading || !!socialLoading}
              onClick={() => handleSocialLogin('azure')}
              className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[var(--bg-tertiary)] hover:bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-emerald-500/40 text-[var(--fg-primary)] text-xs font-semibold font-sans flex items-center justify-center gap-2 transition-all duration-200 shadow-sm cursor-pointer disabled:opacity-50 group"
            >
              {socialLoading === 'azure' ? (
                <Loader2 className="w-4 h-4 animate-spin text-emerald-500" />
              ) : (
                <MicrosoftIcon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-105" />
              )}
              <span className="truncate">{dict.auth?.microsoftContinue || 'Microsoft'}</span>
            </button>}

            {socialProviders.includes('apple') && <button
              type="button"
              data-testid="social-login-apple"
              disabled={!hydrated || loading || !!socialLoading}
              onClick={() => handleSocialLogin('apple')}
              className="w-full min-h-[44px] py-2.5 px-3 rounded-xl bg-[var(--bg-tertiary)] hover:bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-emerald-500/40 text-[var(--fg-primary)] text-xs font-semibold font-sans flex items-center justify-center gap-2 transition-all duration-200 shadow-sm cursor-pointer disabled:opacity-50 group"
            >
              {socialLoading === 'apple' ? (
                <Loader2 className="w-4 h-4 animate-spin text-emerald-500" />
              ) : (
                <AppleIcon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-105" />
              )}
              <span className="truncate">{dict.auth?.appleContinue || 'Apple'}</span>
            </button>}
          </div>
        )}
      </div>}

      {/* Legal Compliance Notice */}
      <div className="text-[10px] text-center text-[var(--fg-secondary)] font-sans px-1 leading-relaxed flex flex-wrap items-center justify-center gap-x-1">
        <span>{locale.startsWith('en') ? 'Read our' : locale.startsWith('es') ? 'Consulta nuestros' : 'Consulte nossos'}</span>
        <Link href="/termos" target="_blank" className="underline hover:text-emerald-500 text-[var(--fg-primary)] font-medium inline-block">
          {dict.auth?.termsLink || 'Termos de Uso'}
        </Link>
        <span>&amp;</span>
        <Link href="/privacidade" target="_blank" className="underline hover:text-emerald-500 text-[var(--fg-primary)] font-medium inline-block">
          {dict.auth?.privacyLink || 'Política de Privacidade (LGPD)'}
        </Link>
      </div>

      {/* Divider */}
      <div className="relative flex items-center justify-center py-2">
        <div className="border-t border-[var(--border-color)] w-full" />
        <span className="bg-[var(--bg-secondary)] px-3 text-[10px] font-mono uppercase text-[var(--fg-secondary)] tracking-wider absolute">
          {dict.auth?.orDivider || 'ou continue com e-mail'}
        </span>
      </div>
    </div>
  );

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
      <main id="main-content" aria-busy={!hydrated} className={`w-full relative z-10 pt-16 transition-all duration-300 ${isSignUp ? 'max-w-4xl' : 'max-w-md'}`}>
        {!hydrated && <p role="status" className="mb-3 text-center text-sm text-[var(--fg-secondary)]">
          {locale.startsWith('en') ? 'Preparing sign-in...' : locale.startsWith('es') ? 'Preparando el acceso...' : 'Preparando acesso...'}
        </p>}
        <noscript><p className="mb-3 text-center text-sm">Ative o JavaScript e recarregue a página para acessar sua conta.</p></noscript>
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
              
              <h1 ref={modeHeading} tabIndex={-1} className="text-3xl font-extrabold font-display text-[var(--fg-primary)] tracking-[-0.035em] focus:outline-none">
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
              <span>{locale.startsWith('es') ? 'Acceso protegido por autenticación' : locale.startsWith('en') ? 'Access protected by authentication' : 'Acesso protegido por autenticação'}</span>
            </div>

            {selectedPlan && (
              <div data-testid="login-selected-plan-badge" className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-mono text-emerald-700 dark:text-emerald-300 text-center">
                Plano selecionado: <strong>{PRICING_CATALOG.plans[selectedPlan].name}</strong>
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

            {/* Social Authentication Multi-Provider */}
            {renderSocialButtons()}

            <form onSubmit={handleLogin} className="space-y-4">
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
                    disabled={!hydrated}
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
                    disabled={!hydrated}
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
                disabled={!hydrated || loading || !!socialLoading}
                className="btn btn-primary w-full py-4 rounded-full text-xs font-extrabold uppercase tracking-wider text-center cursor-pointer shadow-md"
              >
                {loading ? '...' : dict.nav.login}
              </button>
              <Link href="/auth/forgot-password" className="min-h-[44px] inline-flex items-center text-sm text-emerald-800 dark:text-emerald-300 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2">
                {locale.startsWith('en') ? 'Forgot password?' : locale.startsWith('es') ? '¿Olvidaste tu contraseña?' : 'Esqueci minha senha'}
              </Link>
            </form>

            <div className="text-center pt-2 border-t border-[var(--border-color)]">
              <button
                type="button"
                data-testid="toggle-signup-btn"
                disabled={!hydrated || loading || !!socialLoading}
                onClick={() => toggleSignUp(true)}
                className="text-xs font-mono text-[var(--fg-secondary)] hover:text-emerald-500 cursor-pointer font-bold transition-colors py-3 px-4 min-h-[44px] inline-flex items-center justify-center gap-1.5 w-full"
              >
                <span>{locale.startsWith('es') ? '¿No tienes cuenta? Solicitar acceso' : locale.startsWith('en') ? 'No account yet? Request access' : 'Não tem conta? Solicitar acesso'}</span>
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
                  <span>{signupCopy.badge}</span>
                </div>

                <div className="space-y-2">
                  <h1 ref={modeHeading} tabIndex={-1} className="text-3xl font-extrabold font-display text-[var(--fg-primary)] tracking-tight focus:outline-none">
                    {signupCopy.title}
                  </h1>
                  <p className="text-xs text-[var(--fg-secondary)] font-sans leading-relaxed">
                    {signupCopy.subtitle}
                  </p>
                </div>

                <div className="space-y-3.5 pt-2">
                  <div className="flex items-start gap-3 text-xs">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shrink-0 mt-0.5">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-[var(--fg-primary)] font-display text-sm">{signupCopy.item1Title}</strong>
                      <span className="text-[var(--fg-secondary)] text-[11px]">{signupCopy.item1Body}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 text-xs">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shrink-0 mt-0.5">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-[var(--fg-primary)] font-display text-sm">{signupCopy.item2Title}</strong>
                      <span className="text-[var(--fg-secondary)] text-[11px]">{signupCopy.item2Body}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 text-xs">
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shrink-0 mt-0.5">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-[var(--fg-primary)] font-display text-sm">{signupCopy.item3Title}</strong>
                      <span className="text-[var(--fg-secondary)] text-[11px]">{signupCopy.item3Body}</span>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-zinc-500/5 border border-[var(--border-color)] flex items-center gap-2 text-[11px] font-mono text-[var(--fg-secondary)]">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{signupCopy.footer}</span>
                </div>
              </div>

              {/* Coluna Direita: Formulário de Cadastro */}
              <div className="md:col-span-6 space-y-5">
                <div className="text-left space-y-1">
                  <h2 className="text-xl font-bold font-display text-[var(--fg-primary)]">
                    {dict.nav.signup}
                  </h2>
                  <p className="text-xs text-[var(--fg-secondary)]">
                    {locale.startsWith('es') ? 'Completa tus datos para solicitar acceso:' : locale.startsWith('en') ? 'Fill in your details to request access:' : 'Preencha os dados abaixo para solicitar acesso:'}
                  </p>
                </div>

                {errorMsg && (
                  <div id="signup-error-alert" role="alert" aria-live="polite" className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2 font-mono text-left">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Social Authentication Multi-Provider */}
                {renderSocialButtons()}

                <form onSubmit={handleLogin} className="space-y-4 text-left">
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
                        disabled={!hydrated}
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
                        disabled={!hydrated}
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
                      disabled={!hydrated}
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
                    disabled={!hydrated || loading || !!socialLoading}
                    className="btn btn-primary w-full py-4 rounded-full text-xs font-extrabold uppercase tracking-wider text-center cursor-pointer shadow-md flex items-center justify-center gap-2"
                  >
                    {loading ? '...' : `🚀 ${dict.nav.signup}`}
                  </button>
                </form>

                <div className="text-center pt-3 border-t border-[var(--border-color)]">
                  <button
                    type="button"
                    data-testid="toggle-login-btn"
                    disabled={!hydrated || loading || !!socialLoading}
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
