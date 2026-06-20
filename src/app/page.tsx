import React from 'react';
import Link from 'next/link';
import { Sparkles, MessageSquare, Image, Compass, ArrowRight, Activity, Calendar, ShieldCheck, Zap } from 'lucide-react';

export default function AgencyHomePage() {
  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col bg-[#070b13]">
      
      {/* Decorative Blur Blobs */}
      <div className="glow-blob w-[500px] h-[500px] bg-indigo-600 top-[-100px] left-[-100px] opacity-10" />
      <div className="glow-blob w-[400px] h-[400px] bg-sky-500 bottom-[100px] right-[-100px] opacity-10" />

      {/* Navigation */}
      <header className="relative z-10 py-6 border-b border-white/5 bg-slate-950/40 backdrop-blur-md">
        <div className="container flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
              <Zap size={20} fill="currentColor" />
            </div>
            <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-white via-gray-200 to-indigo-400 bg-clip-text text-transparent">
              AGENCY<span className="text-indigo-500">.AI</span>
            </span>
          </div>
          <nav className="hidden md:flex gap-8 text-sm font-medium text-gray-400">
            <Link href="#solucoes" className="hover:text-white transition-colors">Soluções</Link>
            <Link href="#arquitetura" className="hover:text-white transition-colors">Arquitetura</Link>
            <Link href="/admin" className="hover:text-white transition-colors flex items-center gap-1">
              Admin Portal <span className="badge badge-info py-0.5 px-2 text-[10px]">Agência</span>
            </Link>
            <Link href="/dashboard" className="hover:text-white transition-colors flex items-center gap-1">
              Dashboard <span className="badge badge-success py-0.5 px-2 text-[10px]">Cliente</span>
            </Link>
          </nav>
          <div>
            <Link href="/dashboard" className="btn btn-primary rounded-full px-6 py-2.5 text-sm">
              Acessar Painel
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 pt-20 pb-28 text-center">
        <div className="container max-w-4xl">
          <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 px-4 py-1.5 rounded-full text-xs font-semibold text-indigo-400 mb-8 animate-fade-in">
            <Sparkles size={14} /> MVP Fase 1 — Agência de Automação de IA
          </div>
          
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-none mb-8">
            Escalonamento de PMEs com{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400 bg-clip-text text-transparent">
              Agentes Inteligentes
            </span>
          </h1>

          <p className="text-base sm:text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Criamos pipelines autônomos de conteúdo visual para Instagram com loops de aprendizado, landing pages multi-inquilino dinâmicas e assistentes de agendamento via WhatsApp integrados com Google Calendar.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link href="/dashboard" className="btn btn-primary px-8 py-4 text-base rounded-full flex items-center gap-2">
              Ver Demonstração <ArrowRight size={18} />
            </Link>
            <Link href="#solucoes" className="btn btn-secondary px-8 py-4 text-base rounded-full">
              Conhecer Recursos
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Counter Row */}
      <section className="relative z-10 py-10 border-y border-white/5 bg-slate-950/20">
        <div className="container grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div>
            <h3 className="text-3xl font-extrabold text-indigo-400">24/7</h3>
            <p className="text-xs text-gray-500 uppercase tracking-widest mt-1">Disponibilidade</p>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-sky-400">80+</h3>
            <p className="text-xs text-gray-500 uppercase tracking-widest mt-1">Corte Harness</p>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-emerald-400">&lt; 1s</h3>
            <p className="text-xs text-gray-500 uppercase tracking-widest mt-1">Tempo Resposta</p>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-white">100%</h3>
            <p className="text-xs text-gray-500 uppercase tracking-widest mt-1">Autônomo</p>
          </div>
        </div>
      </section>

      {/* Solutions / Features Grid */}
      <section id="solucoes" className="relative z-10 py-24">
        <div className="container">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <span className="text-xs uppercase tracking-widest font-extrabold text-indigo-500">Módulos do Sistema</span>
            <h2 className="text-3xl sm:text-5xl font-bold mt-3">Três pilares fundamentais de automação</h2>
            <p className="text-gray-400 mt-4">Nossos robôs cuidam de toda a jornada: desde a atração na LP até a conversão e o marketing contínuo.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Box 1 */}
            <div className="glass-card p-8 flex flex-col gap-5">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <MessageSquare size={24} />
              </div>
              <h3 className="text-xl font-bold">WhatsApp Conversacional</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Integração via Evolution API para conversação autônoma, qualificação de leads, verificação de horários disponíveis e agendamento automático no Google Calendar.
              </p>
            </div>

            {/* Box 2 */}
            <div className="glass-card p-8 flex flex-col gap-5">
              <div className="w-12 h-12 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
                <Image size={24} />
              </div>
              <h3 className="text-xl font-bold">Pipeline de Conteúdo</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Geração de carrosséis via IA com revisão automática por um Harness de Qualidade (corte nota 80) e renderização visual para PNG usando Puppeteer.
              </p>
            </div>

            {/* Box 3 */}
            <div className="glass-card p-8 flex flex-col gap-5">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Compass size={24} />
              </div>
              <h3 className="text-xl font-bold">LPs Dinâmicas Multi-Tenant</h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Landing Pages dinâmicas customizadas de acordo com o banco de dados do inquilino (slug de URL), permitindo a captação direta integrada ao calendário de cada PME.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* AI Review Harness Showcase */}
      <section id="arquitetura" className="relative z-10 py-20 border-t border-white/5 bg-slate-950/30">
        <div className="container max-w-4xl">
          <div className="glass-panel p-8 md:p-12 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-64 h-64 bg-indigo-500 filter blur-[120px] opacity-10 pointer-events-none" />
            
            <div className="flex items-center gap-2 mb-6 text-indigo-400">
              <ShieldCheck size={26} />
              <h3 className="text-2xl font-bold">Harness de Revisão com Feedback Loop</h3>
            </div>
            
            <p className="text-gray-300 mb-8 leading-relaxed">
              Nosso sistema utiliza duas chamadas de LLM encadeadas: a primeira gera a copy do carrossel baseado nas regras históricas da marca, e a segunda atua como diretor de arte e conformidade. Qualquer post que pontue abaixo da nota 80 é reprovado, gerando feedback construtivo que alimenta as regras de marca para futuras gerações.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl">
                <h4 className="font-bold text-emerald-400 mb-1">Nota &ge; 80 (Aprovado)</h4>
                <p className="text-xs text-gray-400">Post enviado diretamente para aprovação e agendamento de postagem no painel do cliente.</p>
              </div>
              <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl">
                <h4 className="font-bold text-red-400 mb-1">Nota &lt; 80 (Ajuste)</h4>
                <p className="text-xs text-gray-400">Salvo como rascunho com feedback detalhado para retroalimentação de estilo e tom da PME.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 py-10 mt-auto bg-slate-950">
        <div className="container flex flex-col md:flex-row justify-between items-center gap-6 text-xs text-gray-500">
          <div>
            <p>© {new Date().getFullYear()} AGENCY.AI. Todos os direitos reservados.</p>
          </div>
          <div className="flex gap-6">
            <Link href="/admin" className="hover:text-white">Admin</Link>
            <Link href="/dashboard" className="hover:text-white">Dashboard</Link>
            <a href="#" className="hover:text-white">Termos</a>
            <a href="#" className="hover:text-white">Privacidade</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
