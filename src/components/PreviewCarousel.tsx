'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, Image as ImageIcon, Eye } from 'lucide-react';

interface Slide {
  slideNumber: number;
  title: string;
  body: string;
}

interface PostDraft {
  postType: string;
  themeColor: string;
  textColor: string;
  accentColor: string;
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
}

export default function PreviewCarousel({ post }: PreviewCarouselProps) {
  const { id: postId, content_draft: draft } = post;
  const slides = draft.slides || [];
  const themeColor = draft.themeColor || '#0f172a';
  const textColor = draft.textColor || '#f8fafc';
  const accentColor = draft.accentColor || '#38bdf8';

  const [currentIndex, setCurrentIndex] = useState(0);
  const [renderMode, setRenderMode] = useState<'html' | 'image'>('html');
  const [imageLoaded, setImageLoaded] = useState(true);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
  };

  // Helper to adjust brightness
  const adjustColorBrightness = (hex: string, percent: number): string => {
    let cleaned = hex.replace('#', '');
    if (cleaned.length === 3) {
      cleaned = cleaned.split('').map(c => c + c).join('');
    }
    if (cleaned.length !== 6) {
      return hex;
    }
    let num = parseInt(cleaned, 16);
    let amt = Math.round(2.55 * percent);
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
      {/* Visual Slide Display */}
      <div className="lg:col-span-3 flex flex-col items-center">
        {/* Toggle Mode */}
        <div className="flex gap-2 mb-4 bg-black/35 p-1 rounded-full border border-white/5">
          <button
            onClick={() => setRenderMode('html')}
            className={`btn btn-glass px-4 py-2 text-xs flex items-center gap-1.5 rounded-full ${renderMode === 'html' ? '!bg-indigo-600 text-white border-transparent' : ''}`}
            style={{ backgroundColor: renderMode === 'html' ? 'var(--primary)' : 'transparent' }}
          >
            <Eye size={14} /> Pré-visualização HTML
          </button>
          <button
            onClick={() => setRenderMode('image')}
            className={`btn btn-glass px-4 py-2 text-xs flex items-center gap-1.5 rounded-full ${renderMode === 'image' ? '!bg-indigo-600 text-white border-transparent' : ''}`}
            style={{ backgroundColor: renderMode === 'image' ? 'var(--primary)' : 'transparent' }}
          >
            <ImageIcon size={14} /> Renderização Real (PNG)
          </button>
        </div>

        {/* Slide Frame (Square 1:1 Aspect Ratio) */}
        <div
          className="relative w-full max-w-[450px] aspect-square rounded-2xl overflow-hidden shadow-2xl border border-white/10 flex flex-col justify-between p-8"
          style={{
            background: `radial-gradient(circle at 10% 20%, ${themeColor} 0%, ${adjustColorBrightness(themeColor, -20)} 90%)`,
          }}
        >
          {renderMode === 'html' ? (
            <>
              {/* Glowing Background Blob */}
              <div
                className="absolute w-[250px] h-[250px] rounded-full filter blur-[80px] opacity-15 pointer-events-none"
                style={{
                  top: '-50px',
                  right: '-50px',
                  backgroundColor: accentColor,
                }}
              />

              {/* Slide Header */}
              <div className="flex justify-between items-center border-b pb-4" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
                <span className="text-xs uppercase tracking-widest font-extrabold" style={{ color: accentColor }}>
                  Design Auto
                </span>
                <span className="text-[10px] uppercase opacity-50 font-bold" style={{ color: textColor }}>
                  PME Marketing
                </span>
              </div>

              {/* Slide Body */}
              <div className="flex-grow flex flex-col justify-center my-4">
                {currentSlide ? (
                  <>
                    <h3 className="text-2xl sm:text-3xl font-extrabold leading-tight mb-4" style={{ color: textColor }}>
                      {highlightWords(currentSlide.title)}
                    </h3>
                    <p className="text-sm sm:text-base opacity-80 leading-relaxed" style={{ color: textColor }}>
                      {currentSlide.body}
                    </p>
                  </>
                ) : (
                  <p className="text-center opacity-50">Sem slides disponíveis.</p>
                )}
              </div>

              {/* Slide Footer */}
              <div className="flex justify-between items-center text-xs opacity-60" style={{ color: textColor }}>
                <span>
                  {currentIndex === slides.length - 1 ? '👉 Link na bio' : '👉 Arraste para o lado'}
                </span>
                <span className="bg-white/10 px-3 py-1 rounded-full border border-white/5 font-bold">
                  {currentIndex + 1}/{slides.length}
                </span>
              </div>
            </>
          ) : (
            /* Image Render Mode (Queries Puppeteer API) */
            <div className="absolute inset-0 bg-gray-900 flex items-center justify-center">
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
                  <p className="text-xs text-red-400">Falha ao renderizar imagem. Certifique-se de que o Puppeteer está instalado e configurado.</p>
                </div>
              )}
            </div>
          )}

          {/* Side Nav Arrows inside slide */}
          <button
            onClick={handlePrev}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 border border-white/10 flex items-center justify-center text-white transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={handleNext}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 border border-white/10 flex items-center justify-center text-white transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Slide Indicators / Dots */}
        <div className="flex gap-1.5 mt-4">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentIndex(i)}
              className={`w-2.5 h-2.5 rounded-full transition-all ${currentIndex === i ? 'bg-indigo-500 scale-125' : 'bg-white/20 hover:bg-white/40'}`}
              style={{ backgroundColor: currentIndex === i ? 'var(--primary)' : 'rgba(255,255,255,0.2)' }}
            />
          ))}
        </div>
      </div>

      {/* Copywriting Details, Review Score and Caption */}
      <div className="lg:col-span-2 flex flex-col gap-6">
        {/* Harness Review Box */}
        {post.review_score !== undefined && (
          <div className="glass-panel p-5 border-l-4" style={{ borderLeftColor: post.review_score >= 80 ? 'var(--success)' : 'var(--error)' }}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className={post.review_score >= 80 ? 'text-green-400' : 'text-amber-400'} size={18} />
                <h4 className="text-base font-bold">Nota de Qualidade</h4>
              </div>
              <span className={`badge ${post.review_score >= 80 ? 'badge-success' : 'badge-danger'} text-sm font-extrabold px-3 py-1`}>
                {post.review_score}/100
              </span>
            </div>
            <p className="text-sm text-gray-300 italic leading-relaxed">
              &ldquo;{post.review_feedback || 'Sem comentários adicionais.'}&rdquo;
            </p>
          </div>
        )}

        {/* Copywriting Caption */}
        <div className="glass-card">
          <h4 className="text-base font-bold mb-3 text-indigo-400" style={{ color: 'var(--primary)' }}>Legenda Sugerida</h4>
          <textarea
            readOnly
            value={draft.caption || 'Sem legenda gerada.'}
            className="w-full h-[180px] bg-black/20 border border-white/5 rounded-xl p-3.5 text-sm text-gray-200 outline-none resize-none font-mono"
          />
          <button
            onClick={() => navigator.clipboard.writeText(draft.caption || '')}
            className="btn btn-secondary w-full text-xs mt-3 py-2.5"
          >
            Copiar Legenda
          </button>
        </div>
      </div>
    </div>
  );
}
