'use client';

import React, { useState, useEffect, useRef } from 'react';
import { SupportedLocale } from '@/lib/i18n';

export interface FlagProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
}

/** Inline SVG Flag for Brazil (Português) - Strict Windows Rule Compliant */
export function FlagBR({ className = 'w-4 h-3 rounded-[2px] shrink-0', ...props }: FlagProps) {
  return (
    <svg className={className} viewBox="0 0 640 480" fill="none" aria-hidden="true" {...props}>
      <rect width="640" height="480" fill="#009b3a" />
      <polygon points="320,40 600,240 320,440 40,240" fill="#fedf00" />
      <circle cx="320" cy="240" r="110" fill="#002776" />
      <path d="M 210,240 A 110,110 0 0,0 430,240" stroke="#ffffff" strokeWidth="12" fill="none" />
    </svg>
  );
}

/** Inline SVG Flag for Mexico (Español México) - Strict Windows Rule Compliant */
export function FlagMX({ className = 'w-4 h-3 rounded-[2px] shrink-0', ...props }: FlagProps) {
  return (
    <svg className={className} viewBox="0 0 640 480" fill="none" aria-hidden="true" {...props}>
      <rect width="213.3" height="480" fill="#006847" />
      <rect x="213.3" width="213.4" height="480" fill="#ffffff" />
      <rect x="426.7" width="213.3" height="480" fill="#ce1126" />
      <circle cx="320" cy="240" r="28" fill="#b8860b" />
    </svg>
  );
}

/** Inline SVG Flag for Colombia (Español Colombia) - Strict Windows Rule Compliant */
export function FlagCO({ className = 'w-4 h-3 rounded-[2px] shrink-0', ...props }: FlagProps) {
  return (
    <svg className={className} viewBox="0 0 640 480" fill="none" aria-hidden="true" {...props}>
      <rect width="640" height="240" fill="#fcd116" />
      <rect y="240" width="640" height="120" fill="#003893" />
      <rect y="360" width="640" height="120" fill="#ce1126" />
    </svg>
  );
}

/** Inline SVG Flag for Argentina (Español Argentina) - Strict Windows Rule Compliant */
export function FlagAR({ className = 'w-4 h-3 rounded-[2px] shrink-0', ...props }: FlagProps) {
  return (
    <svg className={className} viewBox="0 0 640 480" fill="none" aria-hidden="true" {...props}>
      <rect width="640" height="160" fill="#74acdf" />
      <rect y="160" width="640" height="160" fill="#ffffff" />
      <rect y="320" width="640" height="160" fill="#74acdf" />
      <circle cx="320" cy="240" r="30" fill="#f6b40e" />
    </svg>
  );
}

/** Inline SVG Flag for Spain (Español España) - Strict Windows Rule Compliant */
export function FlagES({ className = 'w-4 h-3 rounded-[2px] shrink-0', ...props }: FlagProps) {
  return (
    <svg className={className} viewBox="0 0 640 480" fill="none" aria-hidden="true" {...props}>
      <rect width="640" height="480" fill="#c60b1e" />
      <rect y="120" width="640" height="240" fill="#ffc400" />
    </svg>
  );
}

/** Inline SVG Flag for USA (English) - Strict Windows Rule Compliant */
export function FlagUS({ className = 'w-4 h-3 rounded-[2px] shrink-0', ...props }: FlagProps) {
  return (
    <svg className={className} viewBox="0 0 640 480" fill="none" aria-hidden="true" {...props}>
      <rect width="640" height="480" fill="#bb133e" />
      <path d="M0,73.8h640M0,147.6h640M0,221.5h640M0,295.3h640M0,369.2h640M0,443h640" stroke="#ffffff" strokeWidth="36.9" />
      <rect width="256" height="258.4" fill="#002147" />
      <circle cx="64" cy="64" r="8" fill="#ffffff" />
      <circle cx="192" cy="64" r="8" fill="#ffffff" />
      <circle cx="128" cy="128" r="8" fill="#ffffff" />
      <circle cx="64" cy="192" r="8" fill="#ffffff" />
      <circle cx="192" cy="192" r="8" fill="#ffffff" />
    </svg>
  );
}

export interface LanguageOption {
  code: SupportedLocale;
  label: string;
  sigla: string;
  FlagComponent: React.ComponentType<FlagProps>;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'pt-BR', label: 'Português', sigla: 'BR', FlagComponent: FlagBR },
  { code: 'es-MX', label: 'Español (MX)', sigla: 'MX', FlagComponent: FlagMX },
  { code: 'es-CO', label: 'Español (CO)', sigla: 'CO', FlagComponent: FlagCO },
  { code: 'es-AR', label: 'Español (AR)', sigla: 'AR', FlagComponent: FlagAR },
  { code: 'es-ES', label: 'Español (ES)', sigla: 'ES', FlagComponent: FlagES },
  { code: 'en-US', label: 'English', sigla: 'US', FlagComponent: FlagUS },
];

export interface LanguageSelectorProps {
  currentLocale?: SupportedLocale;
  onChangeLocale?: (locale: SupportedLocale) => void;
  onLocaleChange?: (locale: SupportedLocale) => void;
  className?: string;
}

export function LanguageSelector({
  currentLocale = 'pt-BR',
  onChangeLocale,
  onLocaleChange,
  className = '',
}: LanguageSelectorProps) {
  const [selected, setSelected] = useState<SupportedLocale>(currentLocale);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const notifyChange = (locale: SupportedLocale) => {
    if (onChangeLocale) onChangeLocale(locale);
    if (onLocaleChange) onLocaleChange(locale);
  };

  // Microtask-delayed mount sync for React 19 safety
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = localStorage.getItem('zelo_locale') as SupportedLocale | null;
    if (stored && LANGUAGE_OPTIONS.some((l) => l.code === stored)) {
      Promise.resolve().then(() => {
        setSelected(stored);
        if (stored !== currentLocale) {
          notifyChange(stored);
        }
      });
    }
  }, []);

  useEffect(() => {
    if (currentLocale && currentLocale !== selected) {
      Promise.resolve().then(() => {
        setSelected(currentLocale);
      });
    }
  }, [currentLocale, selected]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (code: SupportedLocale) => {
    setSelected(code);
    setIsOpen(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('zelo_locale', code);
    }
    notifyChange(code);
  };

  const activeLang =
    LANGUAGE_OPTIONS.find((l) => l.code === selected) || LANGUAGE_OPTIONS[0];
  const ActiveFlag = activeLang.FlagComponent;

  return (
    <div
      className={`relative inline-block text-left shrink-0 whitespace-nowrap ${className}`}
      ref={dropdownRef}
    >
      <button
        type="button"
        data-testid="language-selector-btn"
        onClick={() => setIsOpen(!isOpen)}
        className="h-9 inline-flex items-center gap-1.5 px-3 rounded-full text-xs font-semibold tracking-wide text-zinc-800 dark:text-zinc-200 bg-white/90 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 shadow-sm hover:border-emerald-500/50 hover:bg-zinc-100 dark:hover:bg-zinc-850 transition-all shrink-0 whitespace-nowrap cursor-pointer hover:scale-105"
        style={{ whiteSpace: 'nowrap' }}
        aria-expanded={isOpen}
        aria-label="Selecionar Idioma"
      >
        <ActiveFlag className="w-4 h-3 rounded-[2px] shrink-0 shadow-[0_0_1px_rgba(0,0,0,0.4)]" />

        <span className="font-mono text-zinc-900 dark:text-white font-extrabold text-[11px] shrink-0">
          {activeLang.sigla}
        </span>

        <svg
          className={`w-3 h-3 text-zinc-400 transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div
          className="absolute right-0 top-full mt-2 w-52 rounded-2xl shadow-2xl bg-white/98 dark:bg-zinc-900/98 border border-zinc-200 dark:border-zinc-800 z-50 overflow-hidden py-1.5 backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150"
          style={{ whiteSpace: 'nowrap' }}
        >
          {LANGUAGE_OPTIONS.map((lang) => {
            const isCurrent = lang.code === selected;
            const FlagComp = lang.FlagComponent;
            return (
              <button
                key={lang.code}
                type="button"
                data-testid={`lang-option-${lang.code}`}
                onClick={() => handleSelect(lang.code)}
                className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isCurrent
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-bold'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/80'
                }`}
              >
                <span className="flex items-center gap-2.5 shrink-0">
                  <FlagComp className="w-4 h-3 rounded-[2px] shrink-0 shadow-[0_0_1px_rgba(0,0,0,0.4)]" />
                  <span className="font-mono text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                    {lang.sigla}
                  </span>
                  <span className="font-sans font-medium">{lang.label}</span>
                </span>
                {isCurrent && (
                  <span className="text-emerald-500 font-extrabold shrink-0">✓</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default LanguageSelector;
