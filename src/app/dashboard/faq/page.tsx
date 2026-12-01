'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabaseBrowser as supabase } from '@/lib/supabase-browser';
import { checkAuthSession, authenticatedFetch } from '@/lib/auth';
import { SAFE_CLIENT_SELECT } from '@/lib/client-safe-fields';
import { 
  Search, Plus, Edit, Trash2, RotateCw, ChevronDown,
  BookOpen, Sparkles, ShieldAlert, Check, X, RotateCcw
} from 'lucide-react';

interface Client {
  id: string;
  name: string;
  slug: string;
}

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  created_at: string;
}

interface MemoryCandidate {
  id: string;
  candidate_type: 'faq' | 'tone_rule' | 'brand_identity';
  source: string;
  content: Record<string, unknown>;
  status: 'pending' | 'blocked' | 'approved' | 'rejected' | 'rolled_back';
  reviewed_at: string | null;
  created_at: string;
}

function FaqContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<Client | null>(null);
  const [userRole, setUserRole] = useState<string>('owner');
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [memoryCandidates, setMemoryCandidates] = useState<MemoryCandidate[]>([]);
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewLoadingId, setReviewLoadingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [isAdding, setIsAdding] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');

  const [editingFaq, setEditingFaq] = useState<FaqItem | null>(null);
  const [editQuestion, setEditQuestion] = useState('');
  const [editAnswer, setEditAnswer] = useState('');

  const [actionLoading, setActionLoading] = useState(false);

  const loadFaqs = useCallback(async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('faq_base')
        .select('*')
        .eq('client_id', id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFaqs((data || []) as FaqItem[]);
    } catch (err) {
      console.error('Error loading faq base:', err);
    }
  }, []);

  const loadMemoryQueue = useCallback(async (id: string) => {
    try {
      const res = await authenticatedFetch(`/api/memory/review?clientId=${encodeURIComponent(id)}`);
      if (!res.ok) return;
      const json = await res.json();
      setMemoryCandidates((json.candidates || []) as MemoryCandidate[]);
    } catch (err) {
      console.error('Error loading memory quarantine queue:', err);
    }
  }, []);

  const loadClientsAndSelectActive = useCallback(async (profile: { client_id: string | null; role: string }) => {
    try {
      if (!profile.client_id || (clientId && clientId !== profile.client_id)) return;
      setUserRole(profile.role);
      const { data: active, error: clientsErr } = await supabase.from('clients').select(SAFE_CLIENT_SELECT).eq('id', profile.client_id).single();
      if (clientsErr) throw clientsErr;
      if (!active) return;
      setClient(active as Client);
      await Promise.all([loadFaqs(profile.client_id), loadMemoryQueue(profile.client_id)]);
    } catch (err) {
      console.error('Error loading clients in FAQ:', err);
    } finally {
      setLoading(false);
    }
  }, [clientId, loadFaqs, loadMemoryQueue]);

  useEffect(() => {
    const initFaq = async () => {
      setLoading(true);
      const auth = await checkAuthSession(router);
      if (!auth) return;

      if (auth.profile.client_id && !clientId) {
          router.replace(`/dashboard/faq?clientId=${auth.profile.client_id}`);
          return;
      }

      await loadClientsAndSelectActive(auth.profile);
    };

    initFaq();
  }, [clientId, router, loadClientsAndSelectActive]);

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !newQuestion.trim() || !newAnswer.trim()) return;

    setActionLoading(true);
    let success = false;
    let errorMsg = '';

    try {
      const { error } = await supabase
        .from('faq_base')
        .insert({
          client_id: client.id,
          question: newQuestion.trim(),
          answer: newAnswer.trim()
        });

      if (error) throw error;
      success = true;
    } catch (err) {
      console.error(err);
      errorMsg = err instanceof Error ? err.message : 'Erro ao cadastrar dúvida.';
    } finally {
      setActionLoading(false);
    }

    if (success) {
      alert('Nova dúvida cadastrada na Base de Conhecimento!');
      setNewQuestion('');
      setNewAnswer('');
      setIsAdding(false);
      await loadFaqs(client.id);
    } else {
      alert(errorMsg);
    }
  };

  const handleEditFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !editingFaq || !editQuestion.trim() || !editAnswer.trim()) return;

    setActionLoading(true);
    let success = false;
    let errorMsg = '';

    try {
      const { error } = await supabase
        .from('faq_base')
        .update({
          question: editQuestion.trim(),
          answer: editAnswer.trim()
        })
        .eq('id', editingFaq.id)
        .eq('client_id', client.id);

      if (error) throw error;
      success = true;
    } catch (err) {
      console.error(err);
      errorMsg = err instanceof Error ? err.message : 'Erro ao atualizar dúvida.';
    } finally {
      setActionLoading(false);
    }

    if (success) {
      alert('Dúvida atualizada com sucesso!');
      setEditingFaq(null);
      await loadFaqs(client.id);
    } else {
      alert(errorMsg);
    }
  };

  const handleDeleteFaq = async (faqId: string) => {
    if (!client || !confirm('Tem certeza de que deseja excluir esta dúvida da base de conhecimento do bot?')) return;

    try {
      const { error } = await supabase
        .from('faq_base')
        .delete()
        .eq('id', faqId)
        .eq('client_id', client.id);

      if (error) throw error;
      alert('Dúvida excluída!');
      await loadFaqs(client.id);
    } catch (err) {
      console.error(err);
      alert('Erro ao excluir dúvida.');
    }
  };

  const filteredFaqs = faqs.filter(f => {
    const q = f.question.toLowerCase();
    const a = f.answer.toLowerCase();
    const search = searchQuery.toLowerCase();
    return q.includes(search) || a.includes(search);
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-400 gap-3">
        <RotateCw className="animate-spin text-emerald-400" size={24} />
        <span className="font-mono text-xs uppercase tracking-wider">Carregando Base RAG...</span>
      </div>
    );
  }

  if (!client) return null;

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto text-zinc-900 dark:text-zinc-100 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-3xl font-extrabold font-syne text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            Base de Conhecimento & FAQ (RAG Nativo)
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              {faqs.length} ITENS CADASTRADOS
            </span>
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Regras de negócio e repostas automáticas consultadas pelo Gemini 2.5 no WhatsApp</p>
        </div>

        <button
          onClick={() => {
            setIsAdding(!isAdding);
            setEditingFaq(null);
          }}
          className="btn-primary px-6 py-3 rounded-xl text-xs font-bold font-syne flex items-center gap-2 shadow-xl"
        >
          <Plus className="w-4 h-4" /> Cadastrar Dúvida
        </button>
      </div>

      {/* Add Form */}
      {isAdding && (
        <form onSubmit={handleAddFaq} className="p-6 border border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-900/90 shadow-sm space-y-4">
          <h3 className="text-base font-bold font-syne text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-500" /> Nova Pergunta Frequente
          </h3>
          <input
            type="text"
            required
            placeholder="Pergunta (ex: Quais os horários de funcionamento?)"
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 text-xs focus:outline-none focus:border-emerald-500"
          />
          <textarea
            required
            rows={3}
            placeholder="Resposta oficial (ex: Atendemos presencialmente de Segunda a Sexta das 8h às 18h...)"
            value={newAnswer}
            onChange={(e) => setNewAnswer(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 text-xs focus:outline-none focus:border-emerald-500"
          />
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-4 py-2 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="btn-primary px-6 py-2 rounded-xl text-xs font-bold font-syne"
            >
              {actionLoading ? 'Salvando...' : 'Salvar no RAG'}
            </button>
          </div>
        </form>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Buscar no banco de conhecimento..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 text-xs focus:outline-none focus:border-emerald-500 shadow-sm"
        />
      </div>

      {/* FAQ Cards List */}
      <div className="space-y-4">
        {filteredFaqs.length === 0 ? (
          <div className="p-12 text-center text-zinc-500 dark:text-zinc-400 text-xs font-mono border border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-900">
            Nenhuma dúvida cadastrada na base RAG.
          </div>
        ) : (
          filteredFaqs.map((faq) => {
            const isExpanded = expandedId === faq.id;
            return (
              <div key={faq.id} className="p-5 border border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-900/80 shadow-sm transition-all">
                <div className="flex items-center justify-between gap-4 cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : faq.id)}>
                  <div className="flex items-center gap-3">
                    <BookOpen className="w-5 h-5 text-emerald-500 shrink-0" />
                    <h4 className="text-sm font-bold font-syne text-zinc-900 dark:text-zinc-100">{faq.question}</h4>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingFaq(faq);
                        setEditQuestion(faq.question);
                        setEditAnswer(faq.answer);
                      }}
                      className="p-2 min-h-[32px] min-w-[32px] flex items-center justify-center text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteFaq(faq.id);
                      }}
                      className="p-2 min-h-[32px] min-w-[32px] flex items-center justify-center text-zinc-400 hover:text-rose-500 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <ChevronDown className={`w-4 h-4 text-zinc-400 transition-transform ${isExpanded ? 'rotate-180 text-emerald-500' : ''}`} />
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-300 font-sans leading-relaxed">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Quarantined AI / Lead Memory Review Queue */}
      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4" data-testid="memory-review-section">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-500" />
            <div>
              <h2 className="text-lg font-bold font-outfit text-zinc-900 dark:text-zinc-100">
                Quarentena de Memória &amp; Regras de Tom
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Candidatos derivados de leads, web ou modelo ficam em quarentena até aprovação de um administrador.
              </p>
            </div>
          </div>
          {userRole !== 'admin' && (
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
              Somente leitura (aprovação exige admin)
            </span>
          )}
        </div>

        {reviewError && (
          <p className="text-xs font-mono text-rose-500 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3">{reviewError}</p>
        )}
        {reviewMessage && (
          <p className="text-xs font-mono text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">{reviewMessage}</p>
        )}

        {memoryCandidates.length === 0 ? (
          <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 py-4">
            Nenhum candidato de memória na fila de quarentena deste tenant.
          </p>
        ) : (
          <div className="space-y-3">
            {memoryCandidates.map((cand) => {
              const handleDecision = async (decision: 'approve' | 'reject' | 'rollback') => {
                if (!client) return;
                setReviewLoadingId(cand.id);
                setReviewError(null);
                setReviewMessage(null);
                try {
                  const res = await authenticatedFetch('/api/memory/review', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ candidateId: cand.id, decision }),
                  });
                  const json = await res.json();
                  if (!res.ok) {
                    setReviewError(json.error || 'Falha ao revisar item em quarentena.');
                    return;
                  }
                  setReviewMessage(`Candidato atualizado (${decision}).`);
                  await Promise.all([loadMemoryQueue(client.id), loadFaqs(client.id)]);
                } catch {
                  setReviewError('Erro de rede ao revisar candidato.');
                } finally {
                  setReviewLoadingId(null);
                }
              };

              return (
                <div key={cand.id} className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
                        {cand.candidate_type}
                      </span>
                      <span className="text-zinc-500">origem: {cand.source}</span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                        {cand.status}
                      </span>
                    </div>
                    {userRole === 'admin' && (
                      <div className="flex flex-wrap items-center gap-2">
                        {(cand.status === 'pending' || cand.status === 'blocked') && (
                          <>
                            <button
                              type="button"
                              disabled={reviewLoadingId === cand.id}
                              onClick={() => handleDecision('approve')}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" /> Aprovar
                            </button>
                            <button
                              type="button"
                              disabled={reviewLoadingId === cand.id}
                              onClick={() => handleDecision('reject')}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-mono flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              <X className="w-3.5 h-3.5" /> Rejeitar
                            </button>
                          </>
                        )}
                        {cand.status === 'approved' && (
                          <button
                            type="button"
                            disabled={reviewLoadingId === cand.id}
                            onClick={() => handleDecision('rollback')}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-mono flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Reverter
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <pre className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300 whitespace-pre-wrap break-words bg-white dark:bg-zinc-900 p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800">
                    {JSON.stringify(cand.content, null, 2)}
                  </pre>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function FaqPage() {
  return (
    <Suspense fallback={
      <div className="p-10 text-center text-zinc-400 font-mono text-xs">Carregando FAQ...</div>
    }>
      <FaqContent />
    </Suspense>
  );
}
