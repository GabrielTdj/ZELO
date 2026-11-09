'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Menu, X } from 'lucide-react';
import ZeloLogo from '@/components/ZeloLogo';
import ThemeToggle from '@/components/ThemeToggle';
import { LanguageSelector } from '@/components/LanguageSelector';
import { getDictionary, type SupportedLocale } from '@/lib/i18n';

export interface NavbarProps {
  currentLocale: SupportedLocale;
  onChangeLocale: (locale: SupportedLocale) => void;
  className?: string;
}

export function Navbar({ currentLocale, onChangeLocale, className = '' }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dict = getDictionary(currentLocale);
  const publicNav = currentLocale.startsWith('en')
    ? { flow: 'The cycle', resources: 'Resources', studio: 'Workspace', boundaries: 'Boundaries' }
    : currentLocale.startsWith('es')
      ? { flow: 'El ciclo', resources: 'Recursos', studio: 'Entorno', boundaries: 'Límites' }
      : { flow: 'O ciclo', resources: 'Recursos', studio: 'Experiência', boundaries: 'Limites' };

  const navItems = [
    { href: '#fluxo', label: publicNav.flow },
    { href: '#recursos', label: publicNav.resources },
    { href: '#estudio', label: publicNav.studio },
    { href: '#limites', label: publicNav.boundaries },
  ];

  return (
    <header className={`fixed left-1/2 top-4 z-50 flex w-[96%] max-w-7xl -translate-x-1/2 flex-col items-center transition-all duration-300 ${className}`}>
      <div className="floating-dock-pill relative flex w-full items-center justify-between gap-1.5 border border-zinc-200/80 bg-white/90 px-3 py-1.5 shadow-[0_8px_30px_rgb(0,0,0,0.08)] backdrop-blur-2xl dark:border-zinc-800/80 dark:bg-zinc-950/90 dark:shadow-[0_8px_30px_rgb(0,0,0,0.4)] sm:gap-4 sm:px-6 sm:py-2 md:px-7">
        <Link href="/" className="flex shrink-0 items-center gap-2 whitespace-nowrap transition-opacity hover:opacity-90">
          <ZeloLogo size="md" showText />
        </Link>

        <nav aria-label="Navegação principal" className="hidden items-center gap-1 whitespace-nowrap text-[13px] font-medium text-zinc-600 dark:text-zinc-300 lg:flex xl:gap-1.5">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-full px-3 py-1.5 transition-all hover:bg-zinc-100/80 hover:text-zinc-950 dark:hover:bg-zinc-800/60 dark:hover:text-white">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap sm:gap-2">
          <div className="hidden shrink-0 items-center gap-1.5 sm:flex sm:gap-2">
            <LanguageSelector currentLocale={currentLocale} onChangeLocale={onChangeLocale} />
            <ThemeToggle />
          </div>

          <Link href="/login" className="hidden items-center justify-center rounded-full border border-zinc-200 px-3.5 py-1.5 text-xs font-semibold text-zinc-700 transition-all hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 sm:inline-flex">
            {dict.nav.login}
          </Link>
          <Link href="/login?signup=true" className="btn btn-primary flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider sm:gap-1.5 sm:px-5 sm:py-2 sm:text-xs">
            <span>{dict.nav.signup}</span>
            <ArrowRight className="h-3 w-3 text-white sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100/80 text-zinc-700 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300 lg:hidden"
            aria-label="Alternar menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
          >
            {mobileMenuOpen ? <X className="h-4 w-4 text-rose-500" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div id="mobile-navigation-drawer" className="mt-3 flex w-full flex-col gap-4 rounded-3xl border border-zinc-200 bg-white/98 p-6 shadow-2xl backdrop-blur-2xl dark:border-zinc-800 dark:bg-zinc-950/98 lg:hidden">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3.5 dark:border-zinc-900">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">{currentLocale.startsWith('en') ? 'Navigate' : currentLocale.startsWith('es') ? 'Navegar' : 'Navegar'}</span>
            <div className="flex items-center gap-2">
              <LanguageSelector currentLocale={currentLocale} onChangeLocale={(locale) => { onChangeLocale(locale); setMobileMenuOpen(false); }} />
              <ThemeToggle />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)} className="border-b border-zinc-100 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:text-emerald-600 dark:border-zinc-900 dark:text-zinc-300 dark:hover:text-emerald-400">
                {item.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-3 pt-3">
            <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="w-1/2 rounded-full border border-zinc-200 px-4 py-2.5 text-center text-[13px] font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900">
              {dict.nav.login}
            </Link>
            <Link href="/login?signup=true" onClick={() => setMobileMenuOpen(false)} className="w-1/2 rounded-full bg-emerald-500 px-4 py-2.5 text-center text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-emerald-600">
              {dict.nav.signup}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
