'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ImageIcon,
  Settings,
  Activity,
  Layout,
  BookOpen,
  Menu,
  X,
  LogOut,
  ChevronDown,
  MessageSquare,
  Megaphone,
  TrendingUp,
  Radio,
  Users,
  CreditCard,
} from 'lucide-react';
import ZeloLogo from '@/components/ZeloLogo';
import { Client, getPlanPermissions } from '@/lib/plan-gates';
import { LanguageSelector } from '@/components/LanguageSelector';
import { getDictionary, SupportedLocale } from '@/lib/i18n';

export interface DashboardNavProps {
  activeClient: Client;
  clients: Client[];
  isAdmin: boolean;
  pathname: string;
  userInitial: string;
  onClientChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onSignOut: () => Promise<void>;
  currentLocale: SupportedLocale;
  onChangeLocale: (locale: SupportedLocale) => void;
}

export function DashboardNav({
  activeClient,
  clients,
  isAdmin,
  pathname,
  userInitial,
  onClientChange,
  onSignOut,
  currentLocale,
  onChangeLocale,
}: DashboardNavProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const dict = getDictionary(currentLocale);
  const permissions = getPlanPermissions(activeClient);

  const navLinks = [
    {
      href: `/dashboard?clientId=${activeClient.id}`,
      icon: Activity,
      label: dict.dashboard.overview || 'Visão Geral',
      match: '/dashboard',
    },
    {
      href: `/dashboard/leads?clientId=${activeClient.id}`,
      icon: Users,
      label: dict.dashboard.crm || 'CRM & Funil',
      match: '/dashboard/leads',
    },
    {
      href: `/dashboard/analytics?clientId=${activeClient.id}`,
      icon: TrendingUp,
      label: dict.dashboard.analytics || 'Análise de ROI',
      match: '/dashboard/analytics',
    },
    {
      href: `/dashboard/financial?clientId=${activeClient.id}`,
      icon: CreditCard,
      label: dict.dashboard.financial || 'Fiscal & Assinaturas',
      match: '/dashboard/financial',
    },
    {
      href: `/dashboard/posts?clientId=${activeClient.id}`,
      icon: ImageIcon,
      label: dict.dashboard.posts || 'Post Studio',
      match: '/dashboard/posts',
    },
    {
      href: `/dashboard/landing-page?clientId=${activeClient.id}`,
      icon: Layout,
      label: dict.dashboard.landingPage || 'Landing Page',
      match: '/dashboard/landing-page',
    },
    {
      href: `/dashboard/ads?clientId=${activeClient.id}`,
      icon: Megaphone,
      label: dict.dashboard.ads || 'Tráfego & Ads',
      match: '/dashboard/ads',
    },
    {
      href: `/dashboard/campaigns?clientId=${activeClient.id}`,
      icon: Radio,
      label: dict.dashboard.campaigns || 'Disparos em Massa',
      match: '/dashboard/campaigns',
    },
    {
      href: `/dashboard/faq?clientId=${activeClient.id}`,
      icon: BookOpen,
      label: dict.dashboard.faq || 'Base de FAQ',
      match: '/dashboard/faq',
    },
    ...(permissions.canUseWhatsAppBot
      ? [
          {
            href: `/dashboard/chat?clientId=${activeClient.id}`,
            icon: MessageSquare,
            label: dict.dashboard.chat || 'Histórico & Chat',
            match: '/dashboard/chat',
          },
        ]
      : []),
    {
      href: '/account',
      icon: Users,
      label: 'Minha conta',
      match: '/account',
    },
    {
      href: `/dashboard/settings?clientId=${activeClient.id}`,
      icon: Settings,
      label: dict.dashboard.settings || 'Configurações',
      match: '/dashboard/settings',
    },
  ];

  return (
    <>
      {/* Mobile Top Navigation Bar */}
      <div className="md:hidden flex items-center justify-between p-4 sticky top-0 z-30 bg-white dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 backdrop-blur-md transition-colors">
        <Link href="/" title="Voltar para o Início">
          <ZeloLogo size="sm" showText={true} />
        </Link>

        <div className="flex items-center gap-2">
          <LanguageSelector
            currentLocale={currentLocale}
            onChangeLocale={onChangeLocale}
          />
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="min-h-[44px] min-w-[44px] p-2 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 shrink-0 cursor-pointer inline-flex items-center justify-center"
            aria-label={isMobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-dashboard-navigation"
          >
            {isMobileMenuOpen ? (
              <X className="w-5 h-5 text-rose-500" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Sidebar Navegável (Largura Fixa 260px) */}
      <aside
        id="mobile-dashboard-navigation"
        aria-label="Navegação principal do dashboard"
        className={`w-full md:w-[260px] shrink-0 z-20 sticky top-0 h-auto md:h-screen ${
          isMobileMenuOpen ? 'flex' : 'hidden md:flex'
        } flex-col justify-between p-4 bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 transition-colors`}
      >
        <div>
          {/* Topo: Logo Zelo.AI vetorial + Seletor de Idioma */}
          <div className="hidden md:flex items-center justify-between pb-4 mb-4 border-b border-zinc-200 dark:border-zinc-800">
            <Link href="/" title="Voltar para o Início">
              <ZeloLogo size="md" showText={true} />
            </Link>

            <LanguageSelector
              currentLocale={currentLocale}
              onChangeLocale={onChangeLocale}
            />
          </div>

          {/* Card de Empresa Ativa */}
          <div className="mb-4">
            {isAdmin ? (
              <div>
                <label className="text-[10px] font-mono font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <ChevronDown className="w-3 h-3 text-emerald-500" /> Selecionar Empresa
                </label>
                <select
                  id="active-client"
                  name="active_client"
                  aria-label="Empresa ativa"
                  value={activeClient.id}
                  onChange={onClientChange}
                  className="w-full px-3 py-2 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 text-xs font-semibold focus:outline-none focus:border-zinc-300 dark:focus:border-zinc-700 cursor-pointer"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id} className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="p-3 rounded-md bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-0.5">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block font-bold">
                  Empresa Ativa
                </span>
                <span className="text-xs font-semibold font-display text-zinc-900 dark:text-zinc-100 block truncate">
                  {activeClient.name}
                </span>
              </div>
            )}
          </div>

          {/* Lista de Links */}
          <nav className="space-y-1" aria-label="Seções do dashboard">
            {navLinks.map((link) => {
              const isActive = pathname === link.match;
              const Icon = link.icon;
              return (
                <Link
                  key={link.match}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 min-h-[44px] rounded-md text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-zinc-100 dark:bg-zinc-900 text-emerald-600 dark:text-emerald-400 font-bold border border-zinc-200 dark:border-zinc-800'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-900/60'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-emerald-500' : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  />
                  <span className="truncate">{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Rodapé Operacional com Usuário & Logout */}
        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3 mt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="w-7 h-7 rounded-md bg-emerald-500 text-white font-bold font-mono text-xs flex items-center justify-center shrink-0">
                {userInitial}
              </div>
              <span className="text-xs font-mono text-zinc-600 dark:text-zinc-400 truncate">
                Operador Zelo
              </span>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              data-testid="sidebar-logout-btn"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-400 hover:text-rose-500 transition-colors cursor-pointer"
              aria-label="Sair da conta"
              title="Sair"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
