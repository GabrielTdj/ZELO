'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { checkAuthSession } from '@/lib/auth';
import Link from 'next/link';
import { 
  Building2,
  Sparkles,
  Shield,
  LogOut,
  ArrowRight,
  ArrowLeft,
  CheckCircle2
} from 'lucide-react';

import { Client, getPlanPermissions } from '@/lib/plan-gates';
import { DashboardNav } from '@/components/dashboard-nav';
import { SupportedLocale } from '@/lib/i18n';
import { ZeloCopilotWidget } from '@/components/zelo-copilot-widget';

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<Client | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<{ client_id: string | null; role: string } | null>(null);
  const [locale, setLocale] = useState<SupportedLocale>('pt-BR');

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? (localStorage.getItem('zelo_locale') as SupportedLocale) : null;
    if (stored) {
      Promise.resolve().then(() => {
        setLocale(stored);
      });
    }
  }, []);

  const loadClientsAndSelectActive = useCallback(async (profile: { client_id: string | null; role: string }) => {
    try {
      let query = supabase.from('clients').select('*');
      
      if (profile.role === 'user' && profile.client_id) {
        query = query.eq('id', profile.client_id);
      } else {
        query = query.order('name');
      }

      const { data: allClients, error: clientsErr } = await query;
      
      if (clientsErr) throw clientsErr;
      const clientsList = (allClients || []) as Client[];
      setClients(clientsList);

      if (clientsList.length > 0) {
        let active = clientsList[0];
        if (clientId) {
          const found = clientsList.find(c => c.id === clientId);
          if (found) active = found;
        }
        setClient(active);
      }
    } catch (err) {
      console.error('Error loading dashboard clients in layout:', err);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    const initLayout = async () => {
      setLoading(true);
      const auth = await checkAuthSession(router);
      if (!auth) return;

      setUserProfile(auth.profile);

      if (auth.profile.role === 'user' && auth.profile.client_id) {
        if (clientId !== auth.profile.client_id) {
          router.replace(`${pathname}?clientId=${auth.profile.client_id}`);
          return;
        }
      }

      await loadClientsAndSelectActive(auth.profile);
    };

    initLayout();
  }, [clientId, pathname, router, loadClientsAndSelectActive]);

  const handleClientChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    router.push(`${pathname}?clientId=${id}`);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex flex-col items-center justify-center text-[var(--fg-secondary)] gap-4 transition-colors">
        <div className="w-10 h-10 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
        <span className="text-xs uppercase tracking-wider font-mono font-bold">Iniciando Zelo Spatial HUD...</span>
      </div>
    );
  }

  if (clients.length === 0) {
    const isUserAdmin = userProfile?.role === 'admin';
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--fg-primary)] flex flex-col transition-colors duration-300">
        {/* Top bar minimalista com marca */}
        <header className="border-b border-zinc-200 dark:border-zinc-800/80 px-6 py-4 flex items-center justify-between bg-white/50 dark:bg-zinc-950/50 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center font-display font-extrabold text-white text-sm shadow-sm">
              Z
            </div>
            <span className="font-display font-bold text-base text-[var(--fg-primary)] tracking-tight">
              Zelo.AI
            </span>
          </div>
          <button 
            onClick={handleSignOut} 
            className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors px-3 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </header>

        {/* Central Card Hub */}
        <main className="flex-grow flex items-center justify-center p-6">
          <div className="w-full max-w-md p-8 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 shadow-xl backdrop-blur-xl space-y-6 text-center">
            
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center mx-auto shadow-sm">
              {isUserAdmin ? <Shield className="w-7 h-7" /> : <Sparkles className="w-7 h-7" />}
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold font-display text-[var(--fg-primary)] tracking-tight">
                {isUserAdmin ? 'Nenhuma Empresa Cadastrada' : 'Bem-vindo ao Zelo.AI!'}
              </h2>
              <p className="text-xs text-[var(--fg-secondary)] font-sans leading-relaxed">
                {isUserAdmin 
                  ? 'Você está autenticado como Administrador, mas ainda não há empresas registradas no ecossistema.' 
                  : 'Sua conta foi criada com sucesso! Agora só falta cadastrar sua empresa para ativar seu robô comercial de qualificação por IA.'}
              </p>
            </div>

            {!isUserAdmin && (
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/60 dark:border-zinc-800/60 text-left space-y-2 text-xs">
                <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Qualificação de leads 24/7 no WhatsApp</span>
                </div>
                <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Agendamento e sincronização automática</span>
                </div>
                <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Dashboard executivo em tempo real</span>
                </div>
              </div>
            )}

            <div className="space-y-3 pt-2">
              {isUserAdmin ? (
                <>
                  <Link 
                    href="/dashboard/onboarding" 
                    className="w-full btn btn-primary flex items-center justify-center gap-2 py-3 px-5 rounded-xl font-bold text-xs font-display shadow-md transition-all hover:scale-[1.01]"
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Cadastrar Nova Empresa</span>
                    <ArrowRight className="w-4 h-4 ml-auto" />
                  </Link>
                  <Link 
                    href="/admin" 
                    className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl font-bold text-xs font-display bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all"
                  >
                    <Shield className="w-4 h-4 text-emerald-500" />
                    <span>Ir para o Portal de Governança Admin</span>
                  </Link>
                </>
              ) : (
                <Link 
                  href="/dashboard/onboarding" 
                  className="w-full btn btn-primary flex items-center justify-center gap-2 py-3 px-5 rounded-xl font-bold text-xs font-display shadow-md transition-all hover:scale-[1.01]"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Iniciar Configuração da Empresa</span>
                  <ArrowRight className="w-4 h-4 ml-auto" />
                </Link>
              )}
            </div>

            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/50">
              <button 
                onClick={handleSignOut} 
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Entrou na conta errada? Sair ou alternar de conta</span>
              </button>
            </div>

          </div>
        </main>
      </div>
    );
  }

  const activeClient = client!;
  const permissions = getPlanPermissions(activeClient);

  if (pathname === '/dashboard/chat' && !permissions.canUseWhatsAppBot) {
    router.replace(`/dashboard?clientId=${activeClient.id}`);
    return null;
  }

  const isAdmin = userProfile?.role === 'admin';
  const userInitial = isAdmin ? 'A' : 'U';

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--fg-primary)] flex flex-col md:flex-row font-sans transition-colors duration-300">
      <DashboardNav
        activeClient={activeClient}
        clients={clients}
        isAdmin={isAdmin}
        pathname={pathname}
        userInitial={userInitial}
        onClientChange={handleClientChange}
        onSignOut={handleSignOut}
        currentLocale={locale}
        onChangeLocale={setLocale}
      />

      {/* Main Content Pane */}
      <main id="main-content" className="flex-grow flex flex-col min-w-0 bg-[var(--bg-primary)] transition-colors">
        {pathname !== '/dashboard' && (
          <div className="px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs font-mono border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md sticky top-0 z-10">
            <div className="flex items-center gap-2 flex-wrap">
              <Link 
                href={`/dashboard${clientId ? `?clientId=${clientId}` : ''}`} 
                className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer min-h-[32px]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar ao Dashboard</span>
              </Link>
              <span className="text-zinc-400 dark:text-zinc-600">/</span>
              <span className="text-zinc-700 dark:text-zinc-200 font-bold">
                {pathname === '/dashboard/leads' && 'CRM & Funil'}
                {pathname === '/dashboard/analytics' && 'Análise de ROI'}
                {pathname === '/dashboard/posts' && 'Post Studio'}
                {pathname === '/dashboard/landing-page' && 'Landing Page'}
                {pathname === '/dashboard/ads' && 'Tráfego & Ads'}
                {pathname === '/dashboard/campaigns' && 'Disparos em Massa'}
                {pathname === '/dashboard/faq' && 'Base de FAQ'}
                {pathname === '/dashboard/chat' && 'Histórico & Chat'}
                {pathname === '/dashboard/settings' && 'Configurações'}
              </span>
            </div>
          </div>
        )}
        {children}
        <ZeloCopilotWidget currentLocale={locale} />
      </main>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[var(--bg-primary)] flex flex-col items-center justify-center text-[var(--fg-secondary)] gap-4 transition-colors">
        <div className="w-10 h-10 rounded-full border-2 border-emerald-500/20 border-t-emerald-500 animate-spin" />
        <span className="text-xs font-mono uppercase tracking-wider font-bold">Carregando...</span>
      </div>
    }>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </Suspense>
  );
}
