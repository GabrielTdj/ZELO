'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import PreviewCarousel from '@/components/PreviewCarousel';
import Link from 'next/link';
import { 
  Image, Sparkles, AlertCircle, Activity, Settings, 
  ChevronRight, Calendar, User, Check, Send, RotateCw, ListFilter, Edit, Eye
} from 'lucide-react';

interface Client {
  id: string;
  name: string;
  slug: string;
  brand_description: string;
  brand_identity: any;
  feedback_rules: string[];
}

interface InstagramPost {
  id: string;
  post_type: string;
  content_draft: any;
  review_score: number;
  review_feedback: string;
  status: string;
  created_at: string;
}

function PostsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<Client | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [posts, setPosts] = useState<InstagramPost[]>([]);
  const [selectedPost, setSelectedPost] = useState<InstagramPost | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [filter, setFilter] = useState<string>('all');

  // Edit States for Active Feedback Loop
  const [editMode, setEditMode] = useState(false);
  const [editedCaption, setEditedCaption] = useState('');
  const [editedSlides, setEditedSlides] = useState<{ slideNumber: number; title: string; body: string }[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    if (selectedPost) {
      setEditedCaption(selectedPost.content_draft?.caption || '');
      setEditedSlides(selectedPost.content_draft?.slides || []);
      setEditMode(false);
    }
  }, [selectedPost]);

  const handleSaveAndApprove = async () => {
    if (!selectedPost || !client) return;
    setSavingEdit(true);
    try {
      const updatedDraft = {
        ...selectedPost.content_draft,
        slides: editedSlides,
        caption: editedCaption,
      };

      const response = await fetch('/api/content/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          postId: selectedPost.id,
          editedDraft: updatedDraft,
        }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Erro ao atualizar.');

      alert(result.newRuleExtracted
        ? `Post salvo e aprovado! O Zelo.AI aprendeu e extraiu uma nova regra de estilo: "${result.newRuleExtracted}"`
        : 'Post salvo e aprovado com sucesso!'
      );

      const updatedPost = {
        ...selectedPost,
        content_draft: updatedDraft,
        status: 'approved',
      };

      setPosts(posts.map(p => p.id === selectedPost.id ? updatedPost : p));
      setSelectedPost(updatedPost);
      setEditMode(false);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Erro ao salvar alterações do post.');
    } finally {
      setSavingEdit(false);
    }
  };

  useEffect(() => {
    loadClientsAndSelectActive();
  }, [clientId]);

  const loadClientsAndSelectActive = async () => {
    setLoading(true);
    try {
      const { data: allClients, error: clientsErr } = await supabase
        .from('clients')
        .select('*')
        .order('name');
      
      if (clientsErr) throw clientsErr;
      setClients(allClients || []);

      if (allClients && allClients.length > 0) {
        let active = allClients[0];
        if (clientId) {
          const found = allClients.find(c => c.id === clientId);
          if (found) active = found;
        }
        setClient(active);
        await loadPosts(active.id);
      }
    } catch (err) {
      console.error('Error loading posts data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadPosts = async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('instagram_posts')
        .select('*')
        .eq('client_id', id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPosts(data || []);
      if (data && data.length > 0) {
        setSelectedPost(data[0]);
      } else {
        setSelectedPost(null);
      }
    } catch (err) {
      console.error('Error loading instagram posts:', err);
    }
  };

  const triggerGeneration = async () => {
    if (!client) return;
    setGenerating(true);
    try {
      const response = await fetch('/api/content/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          clientId: client.id,
          postType: 'carousel',
        }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Erro na geração');

      alert(result.approved 
        ? `Post gerado e aprovado pelo Harness com nota ${result.review.score}!`
        : `Post gerado, porém salvo como Rascunho devido a nota ${result.review.score} do Harness. Veja o feedback para ajustar.`
      );

      // Refresh
      await loadPosts(client.id);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Falha ao rodar pipeline de geração.');
    } finally {
      setGenerating(false);
    }
  };

  const approvePost = async (postId: string) => {
    try {
      const { error } = await supabase
        .from('instagram_posts')
        .update({ status: 'approved' })
        .eq('id', postId);

      if (error) throw error;
      alert('Post aprovado para publicação!');
      
      // Update local state
      setPosts(posts.map(p => p.id === postId ? { ...p, status: 'approved' } : p));
      if (selectedPost && selectedPost.id === postId) {
        setSelectedPost({ ...selectedPost, status: 'approved' });
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Erro ao aprovar post');
    }
  };

  const schedulePost = async (postId: string) => {
    const timePrompt = prompt('Digite a data e hora para agendar (ex: 2026-06-21 18:00):');
    if (!timePrompt) return;

    try {
      const { error } = await supabase
        .from('instagram_posts')
        .update({ status: 'scheduled' })
        .eq('id', postId);

      if (error) throw error;
      alert(`Post agendado com sucesso para ${timePrompt}!`);
      
      // Update local state
      setPosts(posts.map(p => p.id === postId ? { ...p, status: 'scheduled' } : p));
      if (selectedPost && selectedPost.id === postId) {
        setSelectedPost({ ...selectedPost, status: 'scheduled' });
      }
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Erro ao agendar post');
    }
  };

  const handleClientChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    router.push(`/dashboard/posts?clientId=${id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070b13] flex items-center justify-center text-gray-500 gap-3">
        <Activity className="animate-spin text-indigo-500" size={24} />
        <span>Carregando postagens...</span>
      </div>
    );
  }

  const activeClient = client!;
  const filteredPosts = filter === 'all' 
    ? posts 
    : posts.filter(p => p.status === filter);

  return (
    <div className="min-h-screen bg-[#070b13] flex flex-col md:flex-row">
      
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-slate-950/80 border-r border-white/5 p-6 flex flex-col justify-between z-10">
        <div>
          {/* Logo & Brand Selector */}
          <div className="mb-8 pb-6 border-b border-white/5">
            <label className="form-label mb-2 block">Selecionar Cliente</label>
            <select
              value={activeClient.id}
              onChange={handleClientChange}
              className="form-select bg-slate-900 border-white/10 text-xs py-2"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Nav Links */}
          <nav className="flex flex-col gap-1.5">
            <Link 
              href={`/dashboard?clientId=${activeClient.id}`} 
              className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 text-gray-400 hover:text-white transition-all text-sm"
            >
              <Activity size={18} /> Visão Geral
            </Link>
            <Link 
              href={`/dashboard/posts?clientId=${activeClient.id}`} 
              className="flex items-center gap-3 px-4 py-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-sm font-semibold"
            >
              <Image size={18} /> Geração de Posts
            </Link>
            <Link 
              href={`/dashboard/settings?clientId=${activeClient.id}`} 
              className="flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/5 text-gray-400 hover:text-white transition-all text-sm"
            >
              <Settings size={18} /> Configurações
            </Link>
          </nav>
        </div>

        {/* User profile / Footer */}
        <div className="pt-6 border-t border-white/5 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <User size={14} />
            <span>PME Dashboard</span>
          </div>
          <Link href="/admin" className="hover:text-indigo-400 font-semibold">
            Admin
          </Link>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="flex-grow p-6 md:p-10 z-10 overflow-y-auto max-w-6xl">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Geração de Posts Instagram</h1>
            <p className="text-gray-400 text-sm">Crie carrosséis de marketing autônomos revisados pelo Harness de IA.</p>
          </div>
          <div>
            <button
              onClick={triggerGeneration}
              disabled={generating}
              className="btn btn-primary rounded-full px-6 py-3 flex items-center gap-2"
              style={{ backgroundColor: 'var(--primary)', boxShadow: '0 4px 14px 0 rgba(99, 102, 241, 0.4)' }}
            >
              {generating ? (
                <>
                  <RotateCw className="animate-spin" size={16} />
                  Redigindo & Analisando...
                </>
              ) : (
                <>
                  <Sparkles size={16} fill="currentColor" />
                  Gerar Novo Post via IA
                </>
              )}
            </button>
          </div>
        </div>

        {generating && (
          <div className="glass-panel p-6 mb-8 text-center text-gray-400 animate-pulse flex flex-col items-center gap-3">
            <Sparkles className="animate-bounce text-indigo-400" size={32} />
            <p className="font-bold text-sm text-gray-200">Processo do Pipeline Ativo</p>
            <p className="text-xs max-w-md">Gemini está criando os slides e legenda. O Harness de Revisão avaliará o conteúdo na sequência.</p>
          </div>
        )}

        {/* Dashboard split content */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* List of drafts */}
          <div className="lg:col-span-1 flex flex-col gap-4">
            <div className="glass-panel p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-xs text-gray-400 font-bold border-b border-white/5 pb-2">
                <ListFilter size={14} /> Filtros de Status
              </div>
              <div className="flex flex-wrap lg:flex-col gap-1.5">
                {['all', 'draft', 'manual_review', 'approved', 'scheduled'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setFilter(st)}
                    className={`text-left px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${filter === st ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-gray-200'}`}
                  >
                    {st === 'all' ? 'Todos' : st}
                  </button>
                ))}
              </div>
            </div>

            <div className="glass-panel max-h-[450px] overflow-y-auto">
              <div className="p-4 border-b border-white/5 text-xs text-gray-400 font-bold">
                Posts Gerados ({filteredPosts.length})
              </div>
              {filteredPosts.length === 0 ? (
                <p className="p-6 text-center text-xs text-gray-500">Nenhum post nesta categoria.</p>
              ) : (
                <div className="flex flex-col">
                  {filteredPosts.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedPost(p)}
                      className={`w-full text-left p-4 border-b border-white/5 last:border-b-0 hover:bg-white/5 flex flex-col gap-1 transition-colors ${selectedPost?.id === p.id ? 'bg-white/5 border-r-2 border-r-indigo-500' : ''}`}
                    >
                      <div className="flex justify-between items-center w-full">
                        <span className="font-bold text-xs truncate max-w-[120px] text-gray-200">
                          {p.content_draft?.slides?.[0]?.title || 'Sem título'}
                        </span>
                        <span className={`badge text-[9px] px-1.5 py-0.5 ${p.review_score >= 80 ? 'badge-success' : 'badge-danger'}`}>
                          {p.review_score}
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-500">
                        {new Date(p.created_at).toLocaleDateString('pt-BR')}
                      </span>
                      <span className={`badge self-start text-[8px] mt-1.5 ${p.status === 'approved' ? 'badge-success' : p.status === 'manual_review' ? 'badge-info' : 'badge-warning'}`}>
                        {p.status}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Active Post Preview carousel */}
          <div className="lg:col-span-3">
            {selectedPost ? (
              <div className="flex flex-col gap-6">
                
                {/* Actions row for selected post */}
                <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="text-xs text-gray-400">
                    ID: <span className="font-mono text-gray-300">{selectedPost.id}</span> | Status: 
                    <span className="text-indigo-400 font-bold ml-1 uppercase">{selectedPost.status}</span>
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditMode(!editMode)}
                      className={`btn btn-glass px-4 py-2 text-xs flex items-center gap-1.5 rounded-full`}
                    >
                      {editMode ? (
                        <><Eye size={14} /> Ver Carrossel</>
                      ) : (
                        <><Edit size={14} /> Editar Copy</>
                      )}
                    </button>
                    
                    {selectedPost.status !== 'approved' && selectedPost.status !== 'scheduled' && !editMode && (
                      <button
                        onClick={() => approvePost(selectedPost.id)}
                        className="btn btn-primary px-4 py-2 text-xs flex items-center gap-1.5 rounded-full"
                        style={{ backgroundColor: 'var(--success)' }}
                      >
                        <Check size={14} /> Aprovar Rascunho
                      </button>
                    )}
                    <button
                      onClick={() => schedulePost(selectedPost.id)}
                      className="btn btn-secondary px-4 py-2 text-xs flex items-center gap-1.5 rounded-full"
                    >
                      <Calendar size={14} /> Agendar
                    </button>
                  </div>
                </div>

                {/* Display Carousel or Edit Form */}
                {!editMode ? (
                  /* Preview Carousel Component */
                  <PreviewCarousel post={selectedPost} />
                ) : (
                  /* Live Editor Form representing feedback loops */
                  <div className="flex flex-col gap-6 animate-fade-in">
                    <div className="glass-panel p-5">
                      <h3 className="text-base font-bold mb-4 text-indigo-400">Editor de Slides do Carrossel</h3>
                      <div className="flex flex-col gap-4 max-h-[400px] overflow-y-auto pr-2">
                        {editedSlides.map((slide, sIdx) => (
                          <div key={sIdx} className="bg-black/20 p-4 rounded-xl border border-white/5">
                            <span className="text-[10px] uppercase font-bold tracking-widest text-gray-500 mb-2 block">Slide {slide.slideNumber}</span>
                            <div className="form-group">
                              <label className="form-label text-xs">Título do Slide</label>
                              <input
                                type="text"
                                value={slide.title}
                                onChange={(e) => {
                                  const updated = [...editedSlides];
                                  updated[sIdx] = { ...slide, title: e.target.value };
                                  setEditedSlides(updated);
                                }}
                                className="form-input text-sm py-2"
                              />
                            </div>
                            <div className="form-group mb-0">
                              <label className="form-label text-xs">Conteúdo do Slide</label>
                              <textarea
                                rows={2}
                                value={slide.body}
                                onChange={(e) => {
                                  const updated = [...editedSlides];
                                  updated[sIdx] = { ...slide, body: e.target.value };
                                  setEditedSlides(updated);
                                }}
                                className="form-textarea text-sm py-2"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="glass-panel p-5">
                      <h3 className="text-base font-bold mb-3 text-indigo-400">Legenda (Instagram Caption)</h3>
                      <textarea
                        rows={6}
                        value={editedCaption}
                        onChange={(e) => setEditedCaption(e.target.value)}
                        className="form-textarea text-sm"
                      />
                    </div>

                    <button
                      onClick={handleSaveAndApprove}
                      disabled={savingEdit}
                      className="btn btn-primary w-full py-4 rounded-xl text-sm flex items-center justify-center gap-2"
                      style={{ backgroundColor: 'var(--success)' }}
                    >
                      <Check size={16} /> {savingEdit ? 'Analisando Diff & Salvando...' : 'Salvar Alterações & Aprovar Post'}
                    </button>
                  </div>
                )}

              </div>
            ) : (
              <div className="glass-panel p-16 text-center text-gray-500 flex flex-col items-center gap-4">
                <Image size={40} className="opacity-40" />
                <p>Nenhum post selecionado ou gerado. Clique no botão superior para criar o primeiro post via IA.</p>
              </div>
            )}
          </div>

        </div>

      </main>
    </div>
  );
}

export default function PostsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#070b13] flex items-center justify-center text-gray-500">
        Carregando...
      </div>
    }>
      <PostsContent />
    </Suspense>
  );
}
