'use client';

import React, { useState, useEffect } from 'react';
import { Bot, MessageSquare, CheckCircle2, Sparkles } from 'lucide-react';
import { getDictionary, SupportedLocale } from '@/lib/i18n';

interface SalesStep {
  id: string;
  title: string;
  status: 'active' | 'completed' | 'waiting';
  detail: string;
  tag: string;
}

export interface NeuralBrainVisualizerProps {
  locale?: SupportedLocale;
}

export default function NeuralBrainVisualizer({ locale = 'pt-BR' }: NeuralBrainVisualizerProps) {
  const dict = getDictionary(locale);
  const v = dict.visualizer;

  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [liveLeadMsg, setLiveLeadMsg] = useState(v.sampleInputValue);
  const [conversionRate] = useState(98.4);

  // Sync sample input if locale changes and user hasn't edited input
  useEffect(() => {
    Promise.resolve().then(() => {
      setLiveLeadMsg(v.sampleInputValue);
    });
  }, [v.sampleInputValue]);

  const steps: SalesStep[] = [
    {
      id: 'greeting',
      title: v.step1Title,
      status: activeStepIndex === 0 ? 'active' : activeStepIndex > 0 ? 'completed' : 'waiting',
      detail: v.step1Detail,
      tag: v.step1Tag,
    },
    {
      id: 'consulting',
      title: v.step2Title,
      status: activeStepIndex === 1 ? 'active' : activeStepIndex > 1 ? 'completed' : 'waiting',
      detail: v.step2Detail,
      tag: v.step2Tag,
    },
    {
      id: 'calendar',
      title: v.step3Title,
      status: activeStepIndex === 2 ? 'active' : activeStepIndex > 2 ? 'completed' : 'waiting',
      detail: v.step3Detail,
      tag: v.step3Tag,
    },
    {
      id: 'followup',
      title: v.step4Title,
      status: activeStepIndex === 3 ? 'active' : activeStepIndex > 3 ? 'completed' : 'waiting',
      detail: v.step4Detail,
      tag: v.step4Tag,
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStepIndex((prev) => (prev + 1) % steps.length);
    }, 2800);
    return () => clearInterval(timer);
  }, [steps.length]);

  return (
    <div className="bg-white dark:bg-[#1C1C20] border border-zinc-200 dark:border-zinc-800 p-6 md:p-7 rounded-3xl shadow-xl hover:border-zinc-300 dark:hover:border-zinc-700 transition-all duration-300">
      
      {/* Header Telemetry */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 mb-4 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
            <Bot className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold font-display text-zinc-900 dark:text-zinc-100">
                {v.headerTitle}
              </h3>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold tracking-wider uppercase bg-emerald-500 text-white shadow-sm shrink-0">
                <span className="relative flex h-1.5 w-1.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
                </span>
                {v.headerBadge}
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-sans truncate">{v.headerSubtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-zinc-100 dark:bg-zinc-900/80 px-3 py-1.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 font-mono text-xs text-zinc-700 dark:text-zinc-300 shrink-0 self-start lg:self-auto">
          <div>
            <span className="text-zinc-500 block text-[9px] uppercase tracking-wider">{v.slaLabel}</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-xs">{v.slaValue}</span>
          </div>
          <div className="h-5 w-px bg-zinc-200 dark:bg-zinc-800" />
          <div>
            <span className="text-zinc-500 block text-[9px] uppercase tracking-wider">{v.accuracyLabel}</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-xs">{conversionRate}%</span>
          </div>
        </div>
      </div>

      {/* Interactive prompt sample */}
      <div className="mb-5 p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 flex items-center gap-2.5 overflow-hidden">
        <MessageSquare className="w-4 h-4 text-emerald-500 shrink-0" />
        <span className="text-zinc-500 dark:text-zinc-400 shrink-0 font-bold font-mono text-[11px]">{v.sampleInputLabel}</span>
        <input
          type="text"
          value={liveLeadMsg}
          onChange={(e) => setLiveLeadMsg(e.target.value)}
          className="bg-transparent border-none text-zinc-900 dark:text-zinc-100 focus:outline-none w-full min-w-0 font-sans text-xs truncate placeholder:text-zinc-400 focus:ring-0"
        />
      </div>

      {/* Sales Pipeline Steps */}
      <div className="grid grid-cols-1 gap-2.5">
        {steps.map((step) => (
          <div
            key={step.id}
            className={`p-3.5 rounded-2xl border transition-all duration-300 ${
              step.status === 'active'
                ? 'bg-emerald-500/5 dark:bg-emerald-500/10 border-emerald-500/40 text-zinc-900 dark:text-zinc-100 shadow-sm'
                : step.status === 'completed'
                ? 'bg-zinc-50 dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
                : 'bg-zinc-50/40 dark:bg-zinc-900/30 border-zinc-200/40 dark:border-zinc-800/40 opacity-50'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                {step.status === 'completed' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : step.status === 'active' ? (
                  <Sparkles className="w-4 h-4 text-emerald-500 animate-spin shrink-0" />
                ) : (
                  <div className="w-4 h-4 rounded-full border border-zinc-300 dark:border-zinc-700 shrink-0" />
                )}
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 font-display">{step.title}</span>
              </div>
              <span className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400 px-2 py-0.5 bg-emerald-500/10 dark:bg-emerald-500/20 rounded-full border border-emerald-500/20 shrink-0">
                {step.tag}
              </span>
            </div>
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed font-sans pl-6">{step.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
