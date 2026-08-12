'use client';

import React, { useState } from 'react';
import { Sparkles, Palette, RefreshCw, Layers } from 'lucide-react';
import { getDictionary, SupportedLocale } from '@/lib/i18n';

interface InteractiveStudioCanvasProps {
  locale?: SupportedLocale;
}

export default function InteractiveStudioCanvas({ locale = 'pt-BR' }: InteractiveStudioCanvasProps) {
  const dict = getDictionary(locale);
  const [activeSlide, setActiveSlide] = useState(0);
  const [theme, setTheme] = useState<'emerald' | 'zinc' | 'dark'>('emerald');
  const [isGenerating, setIsGenerating] = useState(false);

  const slides = [
    {
      title: 'Como Vender Mais Sem Aumentar a Equipe',
      subtitle: 'Estratégias de automação comercial para empresas de alto ticket',
      tag: 'Crescimento Comercial',
    },
    {
      title: '01. Resposta Instantânea no WhatsApp',
      subtitle: 'Atenda seus potenciais clientes nos primeiros 5 segundos e retenha a atenção',
      tag: 'Retenção de Leads',
    },
    {
      title: '02. Agendamento Automático 24/7',
      subtitle: 'Sua agenda do Google Calendar preenchida com reuniões qualificadas',
      tag: 'Mais Vendas',
    },
    {
      title: '03. Anúncios & Conteúdo Visual',
      subtitle: 'Carrosséis de alta conversão gerados em segundos pela IA',
      tag: 'Alta Performance',
    }
  ];

  const handleGenerate = () => {
    setIsGenerating(true);
    setTimeout(() => setIsGenerating(false), 1000);
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 md:p-8 rounded-xl text-zinc-900 dark:text-zinc-100 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors shadow-sm">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h3 className="text-xl font-bold font-display text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            {dict.dashboard?.posts || 'Estúdio Zelo.AI: Geração Automatizada de Anúncios e Conteúdo'}
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 font-sans">{dict.ads.campaignTitle || 'Crie peças de alto impacto visual para Instagram e anúncios com 1 clique'}</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setTheme(theme === 'emerald' ? 'zinc' : theme === 'zinc' ? 'dark' : 'emerald')}
            className="p-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-mono flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Palette className="w-4 h-4 text-emerald-500" />
            <span>Tema: {theme.toUpperCase()}</span>
          </button>
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="px-5 py-2.5 rounded-lg bg-emerald-500 text-zinc-950 hover:bg-emerald-600 text-xs font-bold font-display flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
          >
            {isGenerating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-zinc-950" />}
            {isGenerating ? '...' : dict.ads.generateButton}
          </button>
        </div>
      </div>

      {/* Main Canvas Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Slide Preview Frame */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="w-full max-w-[340px] aspect-[4/5] rounded-xl bg-zinc-900 border border-zinc-800 p-7 flex flex-col justify-between shadow-sm relative overflow-hidden group transition-all duration-300 text-zinc-100">
            <div className="flex items-center justify-between z-10">
              <span className="px-3 py-1 rounded-full bg-zinc-950 text-[11px] font-mono font-bold text-emerald-400 border border-zinc-800">
                {slides[activeSlide].tag}
              </span>
              <span className="text-xs font-mono text-zinc-500">Zelo.AI Studio</span>
            </div>

            <div className="my-auto z-10 space-y-3">
              <h4 className="text-xl font-bold font-display text-zinc-100 leading-tight">
                {slides[activeSlide].title}
              </h4>
              <p className="text-xs text-zinc-400 font-sans leading-relaxed">
                {slides[activeSlide].subtitle}
              </p>
            </div>

            <div className="flex items-center justify-between z-10 pt-4 border-t border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-zinc-950 border border-zinc-800 flex items-center justify-center text-[10px] font-bold text-emerald-400">
                  Z
                </div>
                <span className="text-xs font-mono text-zinc-300">Sua Marca</span>
              </div>
              <span className="text-xs font-mono text-zinc-500">{activeSlide + 1} / {slides.length}</span>
            </div>
          </div>
        </div>

        {/* Slide Selector Control */}
        <div className="lg:col-span-6 space-y-4">
          <h4 className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-500" /> Sequência do Conteúdo Comercial
          </h4>

          <div className="space-y-3">
            {slides.map((s, idx) => (
              <button
                key={idx}
                onClick={() => setActiveSlide(idx)}
                className={`w-full p-4 rounded-lg border text-left transition-colors flex items-center justify-between cursor-pointer ${
                  activeSlide === idx
                    ? 'bg-zinc-100 dark:bg-zinc-950 border-emerald-500/50 text-zinc-900 dark:text-zinc-100 font-bold'
                    : 'bg-zinc-50 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                <div>
                  <span className="text-[10px] font-mono uppercase text-emerald-600 dark:text-emerald-400 block mb-0.5">{s.tag}</span>
                  <p className="text-xs font-bold font-display text-zinc-900 dark:text-zinc-100">{s.title}</p>
                </div>
                <span className="text-xs font-mono px-2.5 py-1 rounded bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800">
                  Slide 0{idx + 1}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
