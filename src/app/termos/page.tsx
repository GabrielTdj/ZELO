'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import ZeloThemeBackground from '@/components/ZeloThemeBackground';
import ThemeToggle from '@/components/ThemeToggle';

export default function TermsOfServicePage() {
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
              <ShieldCheck className="w-4 h-4 text-emerald-500" /> Versão 1.0 (Atualizada)
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="main-content" className="relative z-10 pt-32 pb-20 px-4">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="space-y-3 text-center sm:text-left">
            <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 uppercase tracking-widest font-bold">
              Documento Legal
            </span>
            <h1 className="text-3xl md:text-5xl font-black font-display text-[var(--fg-primary)] tracking-[-0.035em]">
              Termos de Uso e Serviço
            </h1>
            <p className="text-xs text-[var(--fg-secondary)] font-sans font-medium">Última atualização: 26 de Julho de 2026</p>
          </div>

          <div className="bento-card p-8 sm:p-10 space-y-6 text-xs sm:text-sm leading-relaxed shadow-xl">
            <section className="space-y-2">
              <h2 className="text-lg font-bold font-display text-[var(--fg-primary)] tracking-tight">1. Objeto e Licenciamento do Software</h2>
              <p className="text-[var(--fg-secondary)] font-sans">
                O Zelo.AI é uma plataforma tecnológica oferecida na modalidade Software como Serviço (SaaS) para automação de atendimento por Inteligência Artificial, qualificação de leads e gestão de agendamentos. Ao assinar a plataforma, o cliente recebe uma licença não-exclusiva, intransferível e temporária para uso do sistema.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold font-display text-[var(--fg-primary)] tracking-tight">2. Isenção de Responsabilidade sobre Vendas</h2>
              <p className="text-[var(--fg-secondary)] font-sans">
                O Zelo.AI fornece ferramentas avançadas de automação e auxílio no agendamento de consultas e atendimento a clientes. No entanto, o Zelo.AI <strong>não garante taxas de conversão de vendas, faturamento mínimo ou comparência presencial</strong> de clientes finais aos agendamentos realizados.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold font-display text-[var(--fg-primary)] tracking-tight">3. Política Anti-SPAM e Uso Aceitável</h2>
              <p className="text-[var(--fg-secondary)] font-sans">
                É estritamente proibido utilizar o Zelo.AI para envio de mensagens em massa não solicitadas (SPAM), esquemas ilícitos, condutas abusivas ou violação dos Termos de Serviço da Meta/WhatsApp. A violação desta regra resultará no cancelamento imediato da conta sem direito a reembolso.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold font-display text-[var(--fg-primary)] tracking-tight">4. Cancelamento e Direito de Arrependimento</h2>
              <p className="text-[var(--fg-secondary)] font-sans">
                Conforme o artigo 49 do Código de Defesa do Consumidor brasileiro, o cliente tem o direito de solicitar o reembolso integral em até 7 (sete) dias corridos após a assinatura inicial. As assinaturas mensais renovam-se automaticamente e podem ser canceladas a qualquer momento no painel de configurações.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold font-display text-[var(--fg-primary)] tracking-tight">5. Foro e Legislação Aplicável</h2>
              <p className="text-[var(--fg-secondary)] font-sans">
                Estes Termos são regidos pelas leis da República Federativa do Brasil. Fica eleito o foro da comarca da sede da empresa contratada para dirimir quaisquer dúvidas ou litígios.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
