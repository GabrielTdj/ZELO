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
    <header className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-6xl transition-all duration-300 ${className}`}>
      {/* Floating Pill Navigation Dock (Epic.new Inspired) */}
      <div className="floating-dock-pill py-2.5 px-4 sm:px-6 flex items-center justify-between gap-4 border border-zinc-200/80 dark:border-zinc-800/80 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-xl shadow-2xl rounded-full">
        
        {/* Left: Brand Logo + Status Badge */}
        <Link href="/" className="shrink-0 whitespace-nowrap flex items-center gap-3">
          <ZeloLogo size="md" showText={true} />
          <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 -ml-3" />
            LIVE BOT AI
          </span>
        </Link>

        {/* Center: Desktop Links (Pill Style) */}
        <nav className="hidden lg:flex items-center gap-1 text-xs font-bold font-display tracking-tight text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
          <Link
            href="#como-funciona"
            className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            {dict.nav.solutions}
          </Link>
          <Link
            href="#como-resolve"
            className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            {dict.nav.features}
          </Link>
          <Link
            href="#comparativo"
            className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            {dict.nav.comparison}
          </Link>
          <Link
            href="#calculadora"
            className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            {dict.nav.calculator}
          </Link>
          <Link
            href="#depoimentos"
            className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            {dict.nav.testimonials || 'Depoimentos'}
          </Link>
          <Link
            href="#precos"
            className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            {dict.nav.plans}
          </Link>
          <Link
            href="#duvidas"
            className="hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900"
          >
            {dict.nav.faq || 'Dúvidas'}
          </Link>
          <Link
            href="/experiencia"
            className="text-emerald-500 font-bold flex items-center gap-1 whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>{dict.nav.experience}</span>
          </Link>
        </nav>

        {/* Right: Controls & Action CTAs */}
        <div className="flex items-center gap-2.5 shrink-0 whitespace-nowrap">
          <ThemeToggle />

          <LanguageSelector
            currentLocale={currentLocale}
            onChangeLocale={onChangeLocale}
          />

          <Link
            href="/login"
            className="hidden sm:inline-flex text-xs font-bold font-display px-3 py-1.5 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-100 rounded-full transition-colors whitespace-nowrap shrink-0"
          >
            {dict.nav.login}
          </Link>

          <Link
            href="/login?signup=true"
            className="px-4 py-2 text-xs font-extrabold font-display bg-emerald-500 hover:bg-emerald-600 text-zinc-950 rounded-full transition-all whitespace-nowrap cursor-pointer shrink-0 shadow-md flex items-center gap-1.5 hover:scale-105"
          >
            <span>{dict.nav.signup}</span>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-950" />
          </Link>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 shrink-0"
            aria-label="Alternar Menu"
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
        <div className="lg:hidden mt-3 bg-white/95 dark:bg-zinc-950/95 border border-zinc-200 dark:border-zinc-800 p-6 rounded-3xl shadow-2xl backdrop-blur-2xl flex flex-col gap-3 animate-fade-in">
          <Link
            href="#como-funciona"
            onClick={() => setMobileMenuOpen(false)}
            className="text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:text-emerald-500 py-2 border-b border-zinc-100 dark:border-zinc-900"
          >
            {dict.nav.solutions}
          </Link>
          <Link
            href="#como-resolve"
            onClick={() => setMobileMenuOpen(false)}
            className="text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:text-emerald-500 py-2 border-b border-zinc-100 dark:border-zinc-900"
          >
            {dict.nav.features}
          </Link>
          <Link
            href="#comparativo"
            onClick={() => setMobileMenuOpen(false)}
            className="text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:text-emerald-500 py-2 border-b border-zinc-100 dark:border-zinc-900"
          >
            {dict.nav.comparison}
          </Link>
          <Link
            href="#calculadora"
            onClick={() => setMobileMenuOpen(false)}
            className="text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:text-emerald-500 py-2 border-b border-zinc-100 dark:border-zinc-900"
          >
            {dict.nav.calculator}
          </Link>
          <Link
            href="#depoimentos"
            onClick={() => setMobileMenuOpen(false)}
            className="text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:text-emerald-500 py-2 border-b border-zinc-100 dark:border-zinc-900"
          >
            {dict.nav.testimonials || 'Depoimentos'}
          </Link>
          <Link
            href="#precos"
            onClick={() => setMobileMenuOpen(false)}
            className="text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:text-emerald-500 py-2 border-b border-zinc-100 dark:border-zinc-900"
          >
            {dict.nav.plans}
          </Link>
          <Link
            href="#duvidas"
            onClick={() => setMobileMenuOpen(false)}
            className="text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:text-emerald-500 py-2 border-b border-zinc-100 dark:border-zinc-900"
          >
            {dict.nav.faq || 'Dúvidas'}
          </Link>
          <Link
            href="/experiencia"
            onClick={() => setMobileMenuOpen(false)}
            className="text-xs font-bold text-emerald-500 py-2 border-b border-zinc-100 dark:border-zinc-900 flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-emerald-500" /> {dict.nav.experience}
          </Link>
          <div className="pt-2 flex items-center justify-between gap-3">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="text-xs font-bold text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 px-4 py-2.5 rounded-full w-1/2 text-center"
            >
              {dict.nav.login}
            </Link>
            <Link
              href="/login?signup=true"
              onClick={() => setMobileMenuOpen(false)}
              className="text-xs font-extrabold bg-emerald-500 text-zinc-950 hover:bg-emerald-600 px-4 py-2.5 rounded-full w-1/2 text-center shadow-sm"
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
