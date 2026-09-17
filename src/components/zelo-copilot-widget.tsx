'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Bot, Sparkles, X, Send, Loader2 } from 'lucide-react';
import { getDictionary, SupportedLocale } from '@/lib/i18n';
import { authenticatedFetch } from '@/lib/auth';

export interface CopilotMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export interface ZeloCopilotWidgetProps {
  currentLocale?: SupportedLocale;
  embedded?: boolean;
}

export function ZeloCopilotWidget({ currentLocale, embedded = false }: ZeloCopilotWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [locale, setLocale] = useState<SupportedLocale>(currentLocale || 'pt-BR');

  useEffect(() => {
    Promise.resolve().then(() => {
      if (currentLocale) {
        setLocale(currentLocale);
        return;
      }
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('zelo_locale') as SupportedLocale | null;
        if (stored) {
          setLocale(stored);
        }
      }
    });
  }, [currentLocale]);

  const dict = getDictionary(locale);

  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: 'welcome-1',
      role: 'model',
      text: dict.copilot.welcome,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  // Update initial welcome message if locale changes and user hasn't sent messages
  useEffect(() => {
    if (messages.length === 1 && messages[0].id === 'welcome-1' && messages[0].text !== dict.copilot.welcome) {
      Promise.resolve().then(() => {
        // Preserve reference when unchanged and recheck in case a user message
        // arrived before this microtask. Never feed an identical array into the effect.
        setMessages(current => current.length === 1 && current[0].id === 'welcome-1' && current[0].text !== dict.copilot.welcome
          ? [{ ...current[0], text: dict.copilot.welcome }]
          : current);
      });
    }
  }, [dict.copilot.welcome, messages]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmedInput = input.trim();
    if (!trimmedInput || loading) return;

    const userMsgId = `user-${Date.now()}`;
    const userMsg: CopilotMessage = {
      id: userMsgId,
      role: 'user',
      text: trimmedInput,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setInput('');
    setLoading(true);

    try {
      const response = await authenticatedFetch('/api/copilot/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: trimmedInput,
          locale,
          history: updatedHistory.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      if (!response.ok) {
        throw new Error('Falha ao obter resposta do assistente');
      }

      const data = await response.json();
      const modelReply = data.reply || 'Error';

      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: 'model',
          text: modelReply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      console.error('Error fetching copilot response:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: 'model',
          text: dict.copilot.errorConnection,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={embedded ? 'mx-6 mb-6 flex flex-col items-end' : 'fixed bottom-6 right-6 z-50 flex flex-col items-end'}>
      {/* Chat Window Drawer */}
      {isOpen && (
        <div className="mb-4 w-80 sm:w-96 max-w-full h-[480px] rounded-2xl bg-zinc-900/95 border border-white/10 shadow-2xl backdrop-blur-xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          {/* Header */}
          <div className="px-4 py-3 bg-zinc-950/80 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold font-syne text-white">{dict.copilot.title}</span>
                  <Sparkles className="w-3 h-3 text-emerald-400" />
                </div>
                <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> {dict.copilot.subtitle}
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              title={dict.copilot.closeSupport}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Body */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 font-sans">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed max-w-[85%] ${
                      isUser
                        ? 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-100 rounded-tr-xs'
                        : 'bg-zinc-800/80 border border-white/5 text-zinc-200 rounded-tl-xs whitespace-pre-wrap'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[9px] font-mono text-zinc-500 mt-1 px-1">
                    {msg.timestamp}
                  </span>
                </div>
              );
            })}

            {loading && (
              <div className="flex flex-col items-start">
                <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-xs bg-zinc-800/80 border border-white/5 text-zinc-400 text-xs flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                  <span>{dict.copilot.sending}</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <form
            onSubmit={handleSend}
            className="p-3 bg-zinc-950/90 border-t border-white/10 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={dict.copilot.placeholder}
              disabled={loading}
              className="flex-1 bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500/50 transition-colors disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2 rounded-xl bg-gradient-to-r from-emerald-500 to-violet-600 text-white disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity shadow-md shadow-emerald-500/10"
              title={dict.chat?.send || 'Enviar'}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="group relative w-12 h-12 rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-violet-600 p-[1px] shadow-lg shadow-emerald-500/20 hover:scale-105 active:scale-95 transition-all duration-200"
        title={dict.copilot.subtitle}
      >
        <div className="w-full h-full rounded-full bg-zinc-950 flex items-center justify-center text-white group-hover:bg-zinc-900 transition-colors">
          {isOpen ? (
            <X className="w-5 h-5 text-zinc-300" />
          ) : (
            <div className="relative">
              <Bot className="w-5 h-5 text-emerald-400" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-zinc-950 animate-pulse" />
            </div>
          )}
        </div>
      </button>
    </div>
  );
}

export default ZeloCopilotWidget;
