'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { checkAuthSession } from '@/lib/auth';
import Link from 'next/link';
import { 
  AlertTriangle,
  ArrowLeft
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
      <div className="min-h-screen bg-[var(--bg-primary)] flex flex-col items-center justify-center text-[var(--fg-primary)] p-6 transition-colors">
        <AlertTriangle className="w-12 h-12 text-amber-500 mb-4" />
        <h2 className="text-2xl font-bold mb-2 font-display text-[var(--fg-primary)]">
          {isUserAdmin ? 'Nenhum Inquilino Encontrado' : 'Bem-vindo ao Zelo.AI!'}
        </h2>
        <p className="mb-6 max-w-sm text-center text-xs text-[var(--fg-secondary)] font-sans">
          {isUserAdmin 
            ? 'Por favor, acesse o portal administrativo para registrar seu primeiro cliente ou inquilino.' 
            : 'Configure a sua empresa e ative o seu robô comercial de qualificação IA agora mesmo.'}
        </p>
        <Link 
          href={isUserAdmin ? '/admin' : '/dashboard/onboarding'} 
          className="btn btn-primary rounded-full px-6 py-3 text-xs font-bold font-display"
        >
          {isUserAdmin ? 'Ir para Admin Portal' : 'Iniciar Configuração da Empresa'}
        </Link>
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
      <div className="flex-grow flex flex-col min-w-0 bg-[var(--bg-primary)] transition-colors">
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
        <ZeloCopilotWidget />
      </div>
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
