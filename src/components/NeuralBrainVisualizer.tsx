'use client';

import React, { useState, useEffect } from 'react';
import { Bot, MessageSquare, CheckCircle2 } from 'lucide-react';
import { getDictionary, SupportedLocale } from '@/lib/i18n';

interface SalesStep {
  id: string;
  title: string;
  status: 'active' | 'completed' | 'waiting';
  detail: string;
  tag: string;
  quote?: string;
}

export interface NeuralBrainVisualizerProps {
  locale?: SupportedLocale;
}

/**
 * Custom clock icon with a static clock face and continuously rotating minute hand
 */
function RotatingClockIcon({ className = 'w-3.5 h-3.5 text-emerald-500 shrink-0' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-label="Processando"
    >
      {/* Outer clock ring */}
      <circle cx="12" cy="12" r="9.5" />
      {/* Static hour hand pointing up (12h) */}
      <line x1="12" y1="12" x2="12" y2="6.5" strokeWidth="2" strokeLinecap="round" />
      {/* Continuously rotating minute hand */}
      <line
        x1="12"
        y1="12"
        x2="17"
        y2="12"
        strokeWidth="2"
        strokeLinecap="round"
        style={{
          transformOrigin: '12px 12px',
          animation: 'spin 1.4s linear infinite',
        }}
      />
      {/* Center pivot pin */}
      <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function NeuralBrainVisualizer({ locale = 'pt-BR' }: NeuralBrainVisualizerProps) {
  const dict = getDictionary(locale);
  const v = dict.visualizer;

  const scenarios = [
    {
      id: 'clinic',
      btn: v.scenario1Btn,
      input: v.scenario1Input,
      step1Detail: v.scenario1Step1Detail,
      step1Quote: v.scenario1Step1Quote,
      step2Detail: v.scenario1Step2Detail,
      step2Quote: v.scenario1Step2Quote,
      step3Detail: v.scenario1Step3Detail,
      step3Quote: v.scenario1Step3Quote,
      step4Detail: v.scenario1Step4Detail,
      step4Quote: v.scenario1Step4Quote,
    },
    {
      id: 'realty',
      btn: v.scenario2Btn,
      input: v.scenario2Input,
      step1Detail: v.scenario2Step1Detail,
      step1Quote: v.scenario2Step1Quote,
      step2Detail: v.scenario2Step2Detail,
      step2Quote: v.scenario2Step2Quote,
      step3Detail: v.scenario2Step3Detail,
      step3Quote: v.scenario2Step3Quote,
      step4Detail: v.scenario2Step4Detail,
      step4Quote: v.scenario2Step4Quote,
    },
    {
      id: 'dental',
      btn: v.scenario3Btn,
      input: v.scenario3Input,
      step1Detail: v.scenario3Step1Detail,
      step1Quote: v.scenario3Step1Quote,
      step2Detail: v.scenario3Step2Detail,
      step2Quote: v.scenario3Step2Quote,
      step3Detail: v.scenario3Step3Detail,
      step3Quote: v.scenario3Step3Quote,
      step4Detail: v.scenario3Step4Detail,
      step4Quote: v.scenario3Step4Quote,
    },
  ];

  const [selectedScenarioIndex, setSelectedScenarioIndex] = useState(0);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [conversionRate] = useState(98.4);

  const currentScenario = scenarios[selectedScenarioIndex] || scenarios[0];

  const steps: SalesStep[] = [
    {
      id: 'greeting',
      title: v.step1Title,
      status: activeStepIndex === 0 ? 'active' : activeStepIndex > 0 ? 'completed' : 'waiting',
      detail: currentScenario.step1Detail,
      tag: v.step1Tag,
      quote: currentScenario.step1Quote,
    },
    {
      id: 'consulting',
      title: v.step2Title,
      status: activeStepIndex === 1 ? 'active' : activeStepIndex > 1 ? 'completed' : 'waiting',
      detail: currentScenario.step2Detail,
      tag: v.step2Tag,
      quote: currentScenario.step2Quote,
    },
    {
      id: 'calendar',
      title: v.step3Title,
      status: activeStepIndex === 2 ? 'active' : activeStepIndex > 2 ? 'completed' : 'waiting',
      detail: currentScenario.step3Detail,
      tag: v.step3Tag,
      quote: currentScenario.step3Quote,
    },
    {
      id: 'followup',
      title: v.step4Title,
      status: activeStepIndex === 3 ? 'active' : activeStepIndex > 3 ? 'completed' : 'waiting',
      detail: currentScenario.step4Detail,
      tag: v.step4Tag,
      quote: currentScenario.step4Quote,
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStepIndex((prev) => (prev + 1) % steps.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [steps.length]);

  return (
    <div className="bg-white dark:bg-[#1C1C20] border border-zinc-200 dark:border-zinc-800 p-3.5 sm:p-4 lg:p-4.5 rounded-2xl sm:rounded-3xl shadow-xl hover:border-zinc-300 dark:hover:border-zinc-700 transition-all duration-300">
      
      {/* Header Telemetry */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-zinc-200/80 dark:border-zinc-800/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
            <Bot className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <h3 className="text-xs sm:text-sm font-bold font-display text-zinc-900 dark:text-zinc-100">
              {v.headerTitle}
            </h3>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8.5px] font-mono font-extrabold tracking-wider uppercase bg-emerald-500 text-white shadow-xs shrink-0">
              <span className="relative flex h-1.5 w-1.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-white"></span>
              </span>
              {v.headerBadge}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 bg-zinc-100 dark:bg-zinc-900/80 px-2 py-1 rounded-xl border border-zinc-200 dark:border-zinc-800 font-mono text-[11px] text-zinc-700 dark:text-zinc-300 shrink-0 self-start sm:self-auto">
          <div>
            <span className="text-zinc-500 block text-[8px] uppercase tracking-wider">{v.slaLabel}</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-[11px]">{v.slaValue}</span>
          </div>
          <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800" />
          <div>
            <span className="text-zinc-500 block text-[8px] uppercase tracking-wider">{v.accuracyLabel}</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-[11px]">{conversionRate}%</span>
          </div>
        </div>
      </div>

      {/* Quick Scenario Chips */}
      <div className="flex items-center gap-1.5 mb-2 overflow-x-auto pb-0.5 scrollbar-none">
        {scenarios.map((sc, idx) => (
          <button
            key={sc.id}
            type="button"
            onClick={() => {
              setSelectedScenarioIndex(idx);
              setActiveStepIndex(0);
            }}
            className={`px-2.5 py-1 min-h-[32px] inline-flex items-center justify-center rounded-lg text-[10.5px] font-bold font-sans transition-all shrink-0 cursor-pointer border ${
              selectedScenarioIndex === idx
                ? 'bg-emerald-500 text-white border-emerald-600 shadow-xs'
                : 'bg-zinc-100 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-400 border-zinc-200/80 dark:border-zinc-700/60 hover:border-emerald-500/50'
            }`}
          >
            {sc.btn}
          </button>
        ))}
      </div>

      {/* Simulated Lead Message */}
      <div className="mb-2 p-2 rounded-xl bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 flex items-center gap-2 overflow-hidden">
        <MessageSquare className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
        <span className="text-zinc-500 dark:text-zinc-400 shrink-0 font-bold font-mono text-[10px]">{v.sampleInputLabel}</span>
        <span
          title={currentScenario.input}
          className="text-zinc-900 dark:text-zinc-100 font-sans text-[11.5px] truncate select-none"
        >
          {currentScenario.input}
        </span>
      </div>

      {/* Sales Pipeline Steps */}
      <div className="grid grid-cols-1 gap-1.5">
        {steps.map((step) => {
          const isActive = step.status === 'active';
          return (
            <div
              key={step.id}
              className={`p-2 sm:p-2.5 rounded-xl border transition-all duration-300 ${
                isActive
                  ? 'bg-emerald-500/5 dark:bg-emerald-500/10 border-emerald-500/50 text-zinc-900 dark:text-zinc-100 shadow-xs ring-1 ring-emerald-500/20'
                  : step.status === 'completed'
                  ? 'bg-zinc-50 dark:bg-zinc-900/60 border-zinc-200/80 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
                  : 'bg-zinc-50/40 dark:bg-zinc-900/30 border-zinc-200/40 dark:border-zinc-800/40 opacity-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  {step.status === 'completed' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : isActive ? (
                    <RotatingClockIcon className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : (
                    <div className="w-3.5 h-3.5 rounded-full border border-zinc-300 dark:border-zinc-700 shrink-0" />
                  )}
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 font-display truncate">
                    {step.title}
                  </span>
                </div>
                <span className="font-mono text-[9px] font-bold text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 bg-emerald-500/10 dark:bg-emerald-500/20 rounded-full border border-emerald-500/20 shrink-0">
                  {step.tag}
                </span>
              </div>
              <p className="text-[10.5px] text-zinc-600 dark:text-zinc-400 leading-snug font-sans pl-5.5">{step.detail}</p>
              
              {/* Dynamic Live Simulated Chat Snippet when Active */}
              {isActive && step.quote && (
                <div className="mt-1.5 ml-5.5 p-2 rounded-lg bg-emerald-500/10 dark:bg-emerald-950/40 border border-emerald-500/30 shadow-xs animate-in fade-in slide-in-from-top-1 duration-200">
                  <p className="text-[10.5px] font-medium text-emerald-950 dark:text-emerald-200 leading-snug">
                    {step.quote}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

