'use client';

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { checkAuthSession } from '@/lib/auth';
import PreviewCarousel from '@/components/PreviewCarousel';
import InteractiveStudioCanvas from '@/components/InteractiveStudioCanvas';
import { renderSlidesClientSide } from '@/lib/client-renderer';
import { 
  Image as ImageIcon, Sparkles, Calendar, Check, RotateCw, ListFilter, Edit, Award, AlertCircle, Lock, ArrowRight
} from 'lucide-react';
import { Client, getPlanPermissions } from '@/lib/plan-gates';

interface Slide {
  slideNumber: number;
  title: string;
  body: string;
}

interface PostContentDraft {
  caption: string;
  slides: Slide[];
  rendered_slides?: string[];
  postType?: string;
  themeColor?: string;
  textColor?: string;
  accentColor?: string;
}

interface InstagramPost {
  id: string;
  post_type: string;
  content_draft: PostContentDraft;
  review_score: number;
  review_feedback: string;
  status: string;
  created_at: string;
  scheduled_at?: string | null;
}

function PostsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const clientId = searchParams.get('clientId');

  const [client, setClient] = useState<Client | null>(null);
  const [, setClients] = useState<Client[]>([]);
  const [posts, setPosts] = useState<InstagramPost[]>([]);
  const [selectedPost, setSelectedPost] = useState<InstagramPost | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [filter, setFilter] = useState<string>('all');
  const [, setUserProfile] = useState<{ client_id: string | null; role: string } | null>(null);

  const [editMode, setEditMode] = useState(false);
  const [editedCaption, setEditedCaption] = useState('');
  const [editedSlides, setEditedSlides] = useState<Slide[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  const selectPost = useCallback((post: InstagramPost | null) => {
    setSelectedPost(post);
    setEditedCaption(post?.content_draft?.caption || '');
    setEditedSlides(post?.content_draft?.slides || []);
    setEditMode(false);
  }, []);

  const loadPosts = useCallback(async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('instagram_posts')
        .select('*')
        .eq('client_id', id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      const formattedPosts = (data || []) as InstagramPost[];
      setPosts(formattedPosts);
      if (formattedPosts.length > 0) {
        selectPost(formattedPosts[0]);
      } else {
        selectPost(null);
      }
    } catch (err) {
      console.error('Error loading instagram posts:', err);
    }
  }, [selectPost]);

  const loadClientsAndSelectActive = useCallback(async (profile: { client_id: string | null; role: string }) => {
    try {
      let query = supabase.from('clients').select('*');
      
      if (profile.role === 'user' && profile.client_id) {
        query = query.eq('id', profile.client_id);
      } else {
        query = query.order('name');
      }

      const { data: allClients, error: clientsErr } = await query;
      
      if (clientsErr) throw clientsErr;
      const clientsList = (allClients || []) as Client[];
      setClients(clientsList);

      if (clientsList.length > 0) {
        let active = clientsList[0];
        if (clientId) {
          const found = clientsList.find(c => c.id === clientId);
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
  }, [clientId, loadPosts]);

  useEffect(() => {
    const initPosts = async () => {
      setLoading(true);
      const auth = await checkAuthSession(router);
      if (!auth) return;

      setUserProfile(auth.profile);

      if (auth.profile.role === 'user' && auth.profile.client_id) {
        if (clientId !== auth.profile.client_id) {
          router.replace(`/dashboard/posts?clientId=${auth.profile.client_id}`);
          return;
        }
      }

      await loadClientsAndSelectActive(auth.profile);
    };

    initPosts();
  }, [clientId, router, loadClientsAndSelectActive]);

  const handleSaveAndApprove = async () => {
    if (!selectedPost || !client) return;
    setSavingEdit(true);
    try {
      const updatedDraft = {
        ...selectedPost.content_draft,
        slides: editedSlides,
        caption: editedCaption,
      };

      const renderedSlides = await renderSlidesClientSide(updatedDraft, client.name);

      const response = await fetch('/api/content/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId: selectedPost.id,
          editedDraft: updatedDraft,
          clientRenderedSlides: renderedSlides,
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
        content_draft: {
          ...updatedDraft,
          rendered_slides: renderedSlides,
        },
        status: 'approved',
      };

      setSelectedPost(updatedPost);
      setPosts(prev => prev.map(p => p.id === selectedPost.id ? updatedPost : p));
      setEditMode(false);
    } catch (err) {
      console.error('Error saving post edits:', err);
      alert(err instanceof Error ? err.message : 'Erro técnico ao salvar alterações.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleGeneratePost = async () => {
    if (!client) return;
    setGenerating(true);
    try {
      const response = await fetch('/api/content/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: client.id }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Erro ao gerar post.');

      await loadPosts(client.id);
      alert('Novo carrossel gerado com sucesso pelo Zelo AI!');
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Erro ao gerar post.');
    } finally {
      setGenerating(false);
    }
  };

  const filteredPosts = posts.filter(p => filter === 'all' || p.status === filter);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-zinc-400 gap-3">
        <RotateCw className="animate-spin text-amber-500" size={24} />
        <span className="font-mono text-xs uppercase tracking-wider">Carregando Estúdio de Posts...</span>
      </div>
    );
  }

  if (!client) return null;

  const permissions = getPlanPermissions(client as any);

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto text-zinc-900 dark:text-zinc-100 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-3xl font-extrabold font-outfit text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            Post Studio & Gerador de Carrosséis
            <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              HTML Canvas $0 Server Cost
            </span>
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">Criação automatizada de autoridade visual no Instagram para a {client.name}</p>
        </div>

        <button
          onClick={handleGeneratePost}
          disabled={generating}
          className="btn-gold px-6 py-3 rounded-xl text-xs font-bold font-outfit uppercase tracking-wider flex items-center gap-2 shadow-xl cursor-pointer hover:scale-[1.02] transition-all"
        >
          {generating ? <RotateCw className="w-4 h-4 animate-spin text-black" /> : <Sparkles className="w-4 h-4 text-black" />}
          {generating ? 'Gerando Conteúdo...' : 'Gerar Novo Post IA'}
        </button>
      </div>

      {/* Interactive Studio Canvas Live Playground */}
      <InteractiveStudioCanvas />

      {/* Post Gallery Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold font-outfit text-zinc-900 dark:text-zinc-100">Histórico de Publicações ({filteredPosts.length})</h2>
          <div className="flex items-center gap-2">
            <ListFilter className="w-4 h-4 text-zinc-400" />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white text-xs font-mono focus:outline-none"
            >
              <option value="all">Todos os Status</option>
              <option value="draft">Rascunhos</option>
              <option value="approved">Aprovados</option>
              <option value="scheduled">Agendados</option>
            </select>
          </div>
        </div>

        {filteredPosts.length === 0 ? (
          <div className="p-12 text-center text-zinc-500 dark:text-zinc-400 text-xs font-mono rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
            Nenhum post gerado ainda para esta empresa. Clique em &quot;Gerar Novo Post IA&quot; para iniciar.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPosts.map((post) => (
              <div
                key={post.id}
                onClick={() => selectPost(post)}
                className={`p-5 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 shadow-sm cursor-pointer transition-all hover:border-amber-500/50 ${
                  selectedPost?.id === post.id ? 'border-amber-500/50 shadow-lg shadow-amber-500/10' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300">
                    {post.post_type}
                  </span>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                    post.status === 'approved' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border border-amber-500/20'
                  }`}>
                    {post.status.toUpperCase()}
                  </span>
                </div>
                <h4 className="text-sm font-bold font-outfit text-zinc-900 dark:text-zinc-100 mb-2 line-clamp-1">
                  {post.content_draft?.slides?.[0]?.title || 'Carrossel sem título'}
                </h4>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">{post.content_draft?.caption}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function PostsPage() {
  return (
    <Suspense fallback={
      <div className="p-10 text-center text-zinc-400 font-mono text-xs">Carregando Posts...</div>
    }>
      <PostsContent />
    </Suspense>
  );
}
