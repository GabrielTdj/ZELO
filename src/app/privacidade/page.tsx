'use client';

import React from 'react';
import Link from 'next/link';
import { Lock, ArrowLeft, Mail } from 'lucide-react';
import ZeloThemeBackground from '@/components/ZeloThemeBackground';
import ThemeToggle from '@/components/ThemeToggle';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen relative overflow-hidden bg-[var(--bg-primary)] text-[var(--fg-primary)] font-sans transition-colors duration-300">
      <ZeloThemeBackground />

      {/* Floating Pill Dock Header */}
      <header className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-5xl">
        <div className="floating-dock-pill py-2.5 px-6 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 text-xs font-extrabold font-display hover:text-emerald-500 transition-colors cursor-pointer min-h-[44px]">
            <ArrowLeft className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Voltar para o Início</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold">
              <Lock className="w-4 h-4 text-emerald-500" /> 100% LGPD & GDPR Compliant
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="main-content" className="relative z-10 pt-32 pb-20 px-4">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="space-y-3 text-center sm:text-left">
            <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 uppercase tracking-widest font-bold">
              Proteção de Dados
            </span>
            <h1 className="text-3xl md:text-5xl font-black font-display text-[var(--fg-primary)] tracking-[-0.035em]">
              Política de Privacidade
            </h1>
            <p className="text-xs text-[var(--fg-secondary)] font-sans font-medium">Última atualização: 26 de Julho de 2026</p>
          </div>

          <div className="bento-card p-8 sm:p-10 space-y-6 text-xs sm:text-sm leading-relaxed shadow-xl">
            <section className="space-y-2">
              <h2 className="text-lg font-bold font-display text-[var(--fg-primary)] tracking-tight">1. Coleta e Finalidade dos Dados</h2>
              <p className="text-[var(--fg-secondary)] font-sans">
                O Zelo.AI coleta dados estritamente necessários para a prestação dos serviços de atendimento e agendamento, tais como: nome completo, número de telefone (WhatsApp) e endereço de e-mail dos leads e usuários. A finalidade exclusiva é a execução do contrato de agendamento e qualificação prévia.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold font-display text-[var(--fg-primary)] tracking-tight">2. Armazenamento e Criptografia</h2>
              <p className="text-[var(--fg-secondary)] font-sans">
                Todos os dados pessoais são armazenados de forma criptografada em banco de dados Supabase Postgres com políticas de isolamento Row-Level Security (RLS) ativas. O acesso é restrito apenas às pessoas e sistemas autorizados.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold font-display text-[var(--fg-primary)] tracking-tight">3. Direitos dos Titulares de Dados (LGPD)</h2>
              <p className="text-[var(--fg-secondary)] font-sans">
                Nos termos da Lei Geral de Proteção de Dados (Lei nº 13.709/2018), os titulares têm o direito de confirmar a existência de tratamento, acessar seus dados, solicitar a correção de dados incompletos ou requerer a <strong>eliminação total</strong> de suas informações da nossa base.
              </p>
            </section>

            <section className="space-y-2 border-t border-[var(--border-color)] pt-4 mt-4">
              <h2 className="text-lg font-bold font-display text-[var(--fg-primary)] flex items-center gap-2 tracking-tight">
                <Mail className="w-4 h-4 text-emerald-500" /> Contato do Encarregado de Dados (DPO)
              </h2>
              <p className="text-[var(--fg-secondary)] text-xs font-sans">
                Para exercer seus direitos de privacidade ou tirar dúvidas sobre o tratamento de dados pessoais, entre em contato com nosso Encarregado de Dados através do e-mail: <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">dpo@zelo.ai</span>.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
