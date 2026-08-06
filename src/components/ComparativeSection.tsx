'use client';

import React from 'react';
import { XCircle, CheckCircle2, Clock, Zap, DollarSign, CalendarCheck, ShieldAlert, Bot } from 'lucide-react';

export default function ComparativeSection() {
  const traditionalPoints = [
    {
      title: 'Tempo de Resposta Demorado',
      desc: 'Tempo médio de 45 min a 4 horas para responder o primeiro contato no WhatsApp. Leads frios esfriam rápido.',
      icon: Clock,
    },
    {
      title: 'Perda Massiva de Leads no Final de Semana',
      desc: 'Anúncios rodando sábado e domingo sem equipe ativa. Mais de 70% das mensagens de potenciais clientes ficam sem resposta.',
      icon: ShieldAlert,
    },
    {
      title: 'Custo Elevado com Atendentes Humanos',
      desc: 'Necessidade de contratação de múltiplos operadores em turnos, encargos trabalhistas e treinamento constante.',
      icon: DollarSign,
    },
    {
      title: 'Agendamentos Manuais Frequentes',
      desc: 'Troca infinita de mensagens para negociar horários disponíveis. Taxa de no-show (faltas) acima de 40%.',
      icon: XCircle,
    },
  ];

  const zeloPoints = [
    {
      title: 'Resposta Instantânea em <10 Segundos',
      desc: 'Engajamento no primeiro segundo no WhatsApp & Instagram DM, aproveitando o pico de intenção de compra do lead.',
      icon: Zap,
    },
    {
      title: 'Atendimento Autônomo 24 Horas por Dia',
      desc: '94% de resolutividade autônoma sem intervenção humana. Operação 100% ativa em madrugadas e finais de semana.',
      icon: Bot,
    },
    {
      title: 'Custo $0 de Servidor & Escalabilidade Total',
      desc: 'IA treinada no tom da sua marca que responde centenas de potenciais clientes simultaneamente sem folha de pagamento.',
      icon: CheckCircle2,
    },
    {
      title: 'Agendamento Direto no Google Calendar',
      desc: 'Validação de horários livres em tempo real e envio de convites .ics nativos com lembretes automáticos pré-reunião.',
      icon: CalendarCheck,
    },
  ];

  return (
    <section id="comparacao" className="relative z-10 py-20 bg-white dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 transition-colors duration-300">
      <div className="container max-w-7xl px-4 sm:px-6 mx-auto space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="text-xs font-mono text-emerald-500 uppercase tracking-widest font-bold block">
            Comparativo de Eficiência Comercial
          </span>
          <h2 className="text-3xl sm:text-5xl font-bold font-display text-zinc-900 dark:text-zinc-100 tracking-tight">
            Jeito Tradicional vs. Jeito Zelo.AI
          </h2>
          <p className="text-base text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
            Veja a diferença entre depender de atendimento manual e utilizar uma infraestrutura autônoma de alta performance.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Card Modo Antigo */}
          <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-6 md:p-8 rounded-xl text-zinc-600 dark:text-zinc-400 space-y-6 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <div>
                  <span className="text-[11px] font-mono uppercase text-zinc-400 dark:text-zinc-500 font-bold block">
                    Modelo Antigo & Lento
                  </span>
                  <h3 className="text-xl font-bold font-display text-zinc-800 dark:text-zinc-300 pt-0.5">
                    Jeito Tradicional
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-500 dark:text-rose-400 text-xs font-mono font-bold">
                  Ineficiente
                </span>
              </div>

              <div className="space-y-4">
                {traditionalPoints.map((pt, idx) => {
                  const Icon = pt.icon;
                  return (
                    <div key={idx} className="flex items-start gap-3 p-3.5 rounded-lg bg-white dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/80">
                      <Icon className="w-5 h-5 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <h4 className="text-xs font-bold font-display text-zinc-800 dark:text-zinc-300">{pt.title}</h4>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">{pt.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-400 dark:text-zinc-500 text-center">
              Resultado: Taxa de conversão de anúncios limitada a 2% - 4%
            </div>
          </div>

          {/* Card Jeito Zelo.AI */}
          <div className="bg-zinc-100 dark:bg-zinc-900 border border-emerald-500/40 dark:border-zinc-700 p-6 md:p-8 rounded-xl text-zinc-900 dark:text-zinc-100 space-y-6 hover:border-emerald-500 dark:hover:border-zinc-600 transition-colors flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <div>
                  <span className="text-[11px] font-mono uppercase text-emerald-600 dark:text-emerald-500 font-bold block">
                    Alta Performance Autônoma
                  </span>
                  <h3 className="text-xl font-bold font-display text-zinc-900 dark:text-zinc-100 pt-0.5">
                    Jeito Zelo.AI
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-mono font-bold">
                  ★ Recomendado
                </span>
              </div>

              <div className="space-y-4">
                {zeloPoints.map((pt, idx) => {
                  const Icon = pt.icon;
                  return (
                    <div key={idx} className="flex items-start gap-3 p-3.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                      <Icon className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <h4 className="text-xs font-bold font-display text-zinc-900 dark:text-zinc-100">{pt.title}</h4>
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans">{pt.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 text-xs font-mono text-emerald-600 dark:text-emerald-400 text-center font-bold">
              Resultado: Resposta em &lt;10s e até 24.2% de conversão de reuniões
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
