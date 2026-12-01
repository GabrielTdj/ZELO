'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, Eye, Check, Copy, Crown } from 'lucide-react';

interface Slide {
  slideNumber: number;
  title: string;
  body: string;
}

interface PostDraft {
  postType?: string;
  themeColor?: string;
  textColor?: string;
  accentColor?: string;
  slides: Slide[];
  caption: string;
}

interface PreviewCarouselProps {
  post: {
    id: string;
    content_draft: PostDraft;
    review_score?: number;
    review_feedback?: string;
  };
  clientActiveTier?: string;
}

export default function PreviewCarousel({ post, clientActiveTier = 'basic' }: PreviewCarouselProps) {
  const { id: postId, content_draft: draft } = post;
  const slides = draft.slides || [];
  const themeColor = draft.themeColor || '#0f172a';
  const textColor = draft.textColor || '#f8fafc';
  const accentColor = draft.accentColor || '#d97706';

  const [currentIndex, setCurrentIndex] = useState(0);
  const [renderMode, setRenderMode] = useState<'html' | 'image'>('html');
  const [imageLoaded, setImageLoaded] = useState(true);
  const [copied, setCopied] = useState(false);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(draft.caption || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Helper to adjust brightness for gradient secondary color
  const adjustColorBrightness = (hex: string, percent: number): string => {
    let cleaned = hex.replace('#', '');
    if (cleaned.length === 3) {
      cleaned = cleaned.split('').map(c => c + c).join('');
    }
    if (cleaned.length !== 6) {
      return hex;
    }
    const num = parseInt(cleaned, 16);
    const amt = Math.round(2.55 * percent);
    let R = (num >> 16) + amt;
    let G = (num >> 8 & 0x00FF) + amt;
    let B = (num & 0x0000FF) + amt;

    R = Math.max(0, Math.min(255, R));
    G = Math.max(0, Math.min(255, G));
    B = Math.max(0, Math.min(255, B));

    return '#' + ((1 << 24) + (R << 16) + (G << 8) + B).toString(16).slice(1);
  };

  const highlightWords = (text: string) => {
    if (!text) return '';
    const words = text.split(' ');
    if (words.length <= 2) return text;
    const lastIndex = words.length - 2;
    return (
      <>
        {words.slice(0, lastIndex).join(' ')}{' '}
        <span style={{ color: accentColor }}>
          {words.slice(lastIndex).join(' ')}
        </span>
      </>
    );
  };

  const currentSlide = slides[currentIndex];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start animate-fade-in" style={{ contentVisibility: 'auto' }}>
      
      {/* Visual Slide Display Frame (3 cols) */}
      <div className="lg:col-span-3 flex flex-col items-center">
        {/* Toggle Mode Tab Switch */}
        <div className="flex flex-wrap justify-center gap-1.5 mb-6 bg-[#f4f4f0] p-1 rounded-2xl border border-slate-200 max-w-full">
          <button
            type="button"
            onClick={() => setRenderMode('html')}
            className={`min-h-[36px] px-4 py-2 text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 rounded-full transition-all duration-200 cursor-pointer ${renderMode === 'html' ? 'bg-[#0f172a] text-white' : 'text-[#475569] hover:text-[#0f172a]'}`}
            style={{ border: 'none' }}
          >
            <Eye size={12} className={renderMode === 'html' ? 'text-[#d97706]' : ''} /> Visualização HTML
          </button>
          <button
            type="button"
            onClick={() => setRenderMode('image')}
            className={`min-h-[36px] px-4 py-2 text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 rounded-full transition-all duration-200 cursor-pointer ${renderMode === 'image' ? 'bg-[#0f172a] text-white' : 'text-[#475569] hover:text-[#0f172a]'}`}
            style={{ border: 'none' }}
          >
            <ImageIcon size={12} className={renderMode === 'image' ? 'text-[#d97706]' : ''} /> Renderização Real (PNG) {clientActiveTier !== 'premium' && '🔒'}
          </button>
        </div>

        {/* Slide Frame (Square 1:1 Aspect Ratio) */}
        <div
          className="relative w-full max-w-[400px] aspect-square rounded-3xl overflow-hidden shadow-2xl border border-slate-900/10 flex flex-col justify-between p-8"
          style={{
            background: `radial-gradient(circle at 10% 20%, ${themeColor} 0%, ${adjustColorBrightness(themeColor, -20)} 90%)`,
          }}
        >
          {renderMode === 'html' ? (
            <>
              {/* Glowing Background Blob */}
              <div
                className="absolute w-[200px] h-[200px] rounded-full filter blur-[70px] opacity-20 pointer-events-none"
                style={{
                  top: '-40px',
                  right: '-40px',
                  backgroundColor: accentColor,
                }}
              />

              {/* Slide Header */}
              <div className="flex justify-between items-center border-b pb-4" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
                <span className="text-[10px] uppercase tracking-widest font-black" style={{ color: accentColor }}>
                  {draft.postType || 'Carrossel IA'}
                </span>
                <span className="text-[9px] uppercase opacity-50 font-bold" style={{ color: textColor }}>
                  Zelo Automação
                </span>
              </div>

              {/* Slide Body */}
              <div className="flex-grow flex flex-col justify-center my-4">
                {currentSlide ? (
                  <>
                    <h3 className="text-2xl sm:text-3xl font-extrabold leading-tight mb-4" style={{ color: textColor, fontFamily: "'Outfit', sans-serif" }}>
                      {highlightWords(currentSlide.title)}
                    </h3>
                    <p className="text-xs sm:text-sm opacity-85 leading-relaxed" style={{ color: textColor }}>
                      {currentSlide.body}
                    </p>
                  </>
                ) : (
                  <p className="text-center opacity-40 text-xs">Sem slides disponíveis.</p>
                )}
              </div>

              {/* Slide Footer */}
              <div className="flex justify-between items-center text-[10px] uppercase tracking-wider font-extrabold" style={{ color: textColor }}>
                <span className="opacity-60">
                  {currentIndex === slides.length - 1 ? '👉 Link na bio' : '👉 Passe para o lado'}
                </span>
                <span className="bg-white/10 px-3 py-1 rounded-full border border-white/10">
                  {currentIndex + 1}/{slides.length}
                </span>
              </div>
            </>
          ) : clientActiveTier === 'premium' ? (
            /* Image Render Mode (Queries Puppeteer API) */
            <div className="absolute inset-0 bg-[#0a0d14] flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/content/render?postId=${postId}&slideIndex=${currentIndex}`}
                alt={`Slide ${currentIndex + 1}`}
                className="w-full h-full object-cover"
                onLoad={() => setImageLoaded(true)}
                onError={() => setImageLoaded(false)}
              />
              {!imageLoaded && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 p-4 text-center">
                  <p className="text-xs text-rose-400 font-bold">Falha ao renderizar imagem. Verifique a API local.</p>
                </div>
              )}
            </div>
          ) : (
            /* Premium Paywall for Intermediate/Basic plans */
            <div className="absolute inset-0 bg-[#0a0d14]/95 flex flex-col items-center justify-center p-6 text-center text-white">
              <div className="w-10 h-10 rounded-xl bg-[#d97706]/10 border border-[#d97706]/30 flex items-center justify-center text-[#d97706] mb-3 animate-bounce">
                <Crown size={18} />
              </div>
              <h4 className="text-xs font-extrabold text-white mb-1.5 uppercase tracking-wider" style={{ fontFamily: "'Outfit', sans-serif" }}>Design Automático Premium</h4>
              <p className="text-[9px] text-slate-300 leading-relaxed max-w-[200px] mb-3">
                A geração visual de carrosséis e scripts diagramados com a identidade da sua marca está disponível apenas no plano <strong>Premium (Full Scale)</strong>.
              </p>
              <button
                onClick={() => alert('Para fazer o upgrade para o plano Premium e desbloquear a criação visual de posts, fale com nossa equipe.')}
                className="px-3.5 py-1.5 text-[8px] uppercase tracking-wider font-bold bg-[#d97706] hover:bg-[#b45309] text-white rounded-full transition-all duration-200 border-none cursor-pointer shadow-md"
              >
                Fazer Upgrade
              </button>
            </div>
          )}

          {/* Side Nav Arrows inside slide */}
          <button
            type="button"
            aria-label="Slide anterior"
            onClick={handlePrev}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/70 border border-white/10 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            aria-label="Próximo slide"
            onClick={handleNext}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 hover:bg-black/70 border border-white/10 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Slide Indicators / Dots */}
        <div className="flex flex-wrap justify-center gap-1 mt-4">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Ir para slide ${i + 1}`}
              onClick={() => setCurrentIndex(i)}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full cursor-pointer"
            >
              <span
                className={`w-2.5 h-2.5 rounded-full transition-all ${currentIndex === i ? 'bg-[#d97706] scale-125' : 'bg-slate-300 hover:bg-slate-400'}`}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Copywriting Details and Caption (2 cols) */}
      <div className="lg:col-span-2 flex flex-col gap-6 w-full">
        {/* Copywriting Caption container */}
        <div className="glass-card p-6 rounded-2xl border border-slate-200 bg-white">
          <h4 className="text-xs font-extrabold uppercase tracking-wider mb-4 text-[#0f172a]">Legenda Sugerida</h4>
          
          <div className="form-input-premium">
            <textarea
              readOnly
              value={draft.caption || 'Sem legenda gerada.'}
              className="w-full h-[180px] text-xs leading-relaxed outline-none resize-none font-mono custom-scrollbar p-3 border border-slate-200 rounded-xl bg-[#fbfbf9] text-[#0f172a]"
            />
          </div>

          <button
            onClick={copyToClipboard}
            className="btn btn-secondary w-full text-xs mt-4 py-3 rounded-xl flex items-center justify-center gap-1.5 font-bold transition-all border border-slate-200"
            style={{ background: copied ? 'rgba(16,185,129,0.1)' : '#ffffff', color: copied ? '#059669' : '#0f172a' }}
          >
            {copied ? (
              <><Check size={14} /> Copiado!</>
            ) : (
              <><Copy size={13} /> Copiar Legenda</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
