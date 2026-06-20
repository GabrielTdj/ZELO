import React from 'react';
import { supabaseAdmin } from '@/lib/supabase';
import LandingPageTemplate from '@/components/LandingPageTemplate';
import Link from 'next/link';
import { Compass, AlertTriangle } from 'lucide-react';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function TenantLandingPage({ params }: PageProps) {
  const { slug } = await params;

  try {
    // 1. Fetch Client info
    const { data: client, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('*')
      .eq('slug', slug)
      .single();

    if (clientErr || !client) {
      console.warn(`Client slug not found: ${slug}`);
      return renderNotFound(slug);
    }

    // 2. Fetch Landing Page configuration
    const { data: landingPage, error: lpErr } = await supabaseAdmin
      .from('landing_pages')
      .select('*')
      .eq('client_id', client.id)
      .single();

    if (lpErr || !landingPage) {
      console.warn(`Landing Page configuration not found for client: ${client.name}`);
      return renderNotFound(slug);
    }

    // 3. Render template with tenant context
    return <LandingPageTemplate client={client} landingPage={landingPage} />;

  } catch (error) {
    console.error('Landing page routing error:', error);
    return renderNotFound(slug);
  }
}

function renderNotFound(slug: string) {
  return (
    <div className="min-h-screen bg-[#070b13] flex flex-col items-center justify-center text-slate-400 p-6">
      <div className="glass-card p-10 max-w-md text-center flex flex-col items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 mb-2">
          <AlertTriangle size={32} />
        </div>
        <h1 className="text-2xl font-bold text-slate-100">Landing Page Não Encontrada</h1>
        <p className="text-sm text-slate-400">
          Não conseguimos encontrar uma landing page ativa para o subdomínio ou slug <span className="font-mono text-indigo-400">/{slug}</span>.
        </p>
        <div className="w-full border-t border-white/5 pt-5 mt-2 flex flex-col gap-2">
          <Link href="/" className="btn btn-primary rounded-full w-full py-2.5 text-xs">
            Ir para Home Page
          </Link>
          <Link href="/admin" className="btn btn-secondary rounded-full w-full py-2.5 text-xs">
            Criar Cliente no Admin
          </Link>
        </div>
      </div>
    </div>
  );
}
