'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X, Sparkles, ArrowRight } from 'lucide-react';
import ZeloLogo from '@/components/ZeloLogo';
import ThemeToggle from '@/components/ThemeToggle';
import { LanguageSelector } from '@/components/LanguageSelector';
import { getDictionary, SupportedLocale } from '@/lib/i18n';

export interface NavbarProps {
  currentLocale: SupportedLocale;
  onChangeLocale: (locale: SupportedLocale) => void;
  className?: string;
}

export function Navbar({ currentLocale, onChangeLocale, className = '' }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dict = getDictionary(currentLocale);

  return (
    <header className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[96%] max-w-7xl flex flex-col items-center transition-all duration-300 ${className}`}>
      {/* Floating Pill Navigation Dock - Luxury Minimalist Standard */}
      <div className="floating-dock-pill w-full py-1.5 sm:py-2 px-3 sm:px-6 md:px-7 flex items-center justify-between gap-1.5 sm:gap-4 border border-zinc-200/80 dark:border-zinc-800/80 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-2xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.4)] rounded-full relative">
        
        {/* Left: Brand Island */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link href="/" className="shrink-0 whitespace-nowrap flex items-center gap-2 transition-opacity hover:opacity-90">
            <ZeloLogo size="md" showText={true} />
          </Link>
        </div>

        {/* Center: Curated Navigation Links (Spacious & Clean Typography) */}
        <nav aria-label="Navegação Principal" className="hidden lg:flex items-center gap-1 xl:gap-1.5 text-[13px] font-medium text-zinc-600 dark:text-zinc-300 whitespace-nowrap">
          <Link
            href="#como-funciona"
            className="px-3 py-1.5 rounded-full hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-zinc-800/60 transition-all"
          >
            {dict.nav.solutions}
          </Link>
          <Link
            href="#como-resolve"
            className="px-3 py-1.5 rounded-full hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-zinc-800/60 transition-all"
          >
            {dict.nav.features}
          </Link>
          <Link
            href="#comparativo"
            className="px-3 py-1.5 rounded-full hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-zinc-800/60 transition-all"
          >
            {dict.nav.comparison}
          </Link>
          <Link
            href="#precos"
            className="px-3 py-1.5 rounded-full hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-zinc-800/60 transition-all"
          >
            {dict.nav.plans}
          </Link>
          <Link
            href="/experiencia"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-500/10 transition-all font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>{dict.nav.experience}</span>
          </Link>
        </nav>

        {/* Right: Actions & Utilities Island */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap">
          {/* SVG Country Flag Selector & Theme Toggle (Hidden on <sm to keep dock compact) */}
          <div className="hidden sm:flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageSelector
              currentLocale={currentLocale}
              onChangeLocale={onChangeLocale}
            />
            <ThemeToggle />
          </div>

          {/* Login Link */}
          <Link
            href="/login"
            className="hidden sm:inline-flex items-center justify-center text-xs font-semibold px-3.5 py-1.5 rounded-full text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-all"
          >
            {dict.nav.login}
          </Link>

          {/* Primary High-Contrast Emerald CTA */}
          <Link
            href="/login?signup=true"
            className="btn btn-primary text-[11px] sm:text-xs font-extrabold uppercase tracking-wider py-1.5 sm:py-2 px-3 sm:px-5 rounded-full shadow-sm flex items-center gap-1 sm:gap-1.5 shrink-0"
          >
            <span>{dict.nav.signup}</span>
            <ArrowRight className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-white" />
          </Link>

          {/* Mobile Menu Trigger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden h-9 w-9 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900/80 text-zinc-700 dark:text-zinc-300 flex items-center justify-center hover:border-zinc-300 shrink-0 cursor-pointer"
            aria-label="Alternar Menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4 text-rose-500" />
            ) : (
              <Menu className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div id="mobile-navigation-drawer" className="lg:hidden w-full mt-3 bg-white/98 dark:bg-zinc-950/98 border border-zinc-200 dark:border-zinc-800 p-6 rounded-3xl shadow-2xl backdrop-blur-2xl flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-200 z-50">
          <div className="flex items-center justify-between pb-3.5 border-b border-zinc-100 dark:border-zinc-900">
            <span className="text-xs font-mono font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
              {dict.dashboard?.settings || 'Preferências'}
            </span>
            <div className="flex items-center gap-2">
              <LanguageSelector
                currentLocale={currentLocale}
                onChangeLocale={(loc) => {
                  onChangeLocale(loc);
                  setMobileMenuOpen(false);
                }}
              />
              <ThemeToggle />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <Link
              href="#como-funciona"
              onClick={() => setMobileMenuOpen(false)}
              className="text-[14px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-emerald-500 py-2.5 border-b border-zinc-100 dark:border-zinc-900 transition-colors"
            >
              {dict.nav.solutions}
            </Link>
            <Link
              href="#como-resolve"
              onClick={() => setMobileMenuOpen(false)}
              className="text-[14px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-emerald-500 py-2.5 border-b border-zinc-100 dark:border-zinc-900 transition-colors"
            >
              {dict.nav.features}
            </Link>
            <Link
              href="#comparativo"
              onClick={() => setMobileMenuOpen(false)}
              className="text-[14px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-emerald-500 py-2.5 border-b border-zinc-100 dark:border-zinc-900 transition-colors"
            >
              {dict.nav.comparison}
            </Link>
            <Link
              href="#calculadora"
              onClick={() => setMobileMenuOpen(false)}
              className="text-[14px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-emerald-500 py-2.5 border-b border-zinc-100 dark:border-zinc-900 transition-colors"
            >
              {dict.nav.calculator}
            </Link>
            <Link
              href="#depoimentos"
              onClick={() => setMobileMenuOpen(false)}
              className="text-[14px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-emerald-500 py-2.5 border-b border-zinc-100 dark:border-zinc-900 transition-colors"
            >
              {dict.nav.testimonials || 'Depoimentos'}
            </Link>
            <Link
              href="#precos"
              onClick={() => setMobileMenuOpen(false)}
              className="text-[14px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-emerald-500 py-2.5 border-b border-zinc-100 dark:border-zinc-900 transition-colors"
            >
              {dict.nav.plans}
            </Link>
            <Link
              href="#duvidas"
              onClick={() => setMobileMenuOpen(false)}
              className="text-[14px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-emerald-500 py-2.5 border-b border-zinc-100 dark:border-zinc-900 transition-colors"
            >
              {dict.nav.faq || 'Dúvidas'}
            </Link>
            <Link
              href="/experiencia"
              onClick={() => setMobileMenuOpen(false)}
              className="text-[14px] font-semibold text-emerald-600 dark:text-emerald-400 py-2.5 border-b border-zinc-100 dark:border-zinc-900 flex items-center gap-2 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-emerald-500" /> {dict.nav.experience}
            </Link>
          </div>

          <div className="pt-3 flex items-center justify-between gap-3">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 px-4 py-2.5 rounded-full w-1/2 text-center hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              {dict.nav.login}
            </Link>
            <Link
              href="/login?signup=true"
              onClick={() => setMobileMenuOpen(false)}
              className="text-[13px] font-semibold bg-emerald-500 text-white hover:bg-emerald-600 px-4 py-2.5 rounded-full w-1/2 text-center shadow-sm transition-colors"
            >
              {dict.nav.signup}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
