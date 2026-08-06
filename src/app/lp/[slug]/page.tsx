import React from 'react';
import { supabaseAdmin } from '@/lib/supabase';
import LandingPageTemplate, { Client, LandingPage } from '@/components/LandingPageTemplate';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function TenantLandingPage({ params }: PageProps) {
  const { slug } = await params;

  let client: (Client & { id: string }) | null = null;
  let landingPage: (LandingPage & { id: string; client_id: string }) | null = null;
  let hasError = false;

  try {
    // 1. Fetch Client info
    const { data: clientData, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('*')
      .eq('slug', slug)
      .single();

    if (clientErr || !clientData) {
      console.warn(`Client slug not found: ${slug}`);
      hasError = true;
    } else {
      client = clientData;
      
      if (!clientData.has_lp_addon && clientData.active_tier !== 'premium') {
        console.warn(`Landing Page addon is not active for client: ${clientData.name}`);
        hasError = true;
      } else {
        // 2. Fetch Landing Page configuration
        const { data: lpData, error: lpErr } = await supabaseAdmin
          .from('landing_pages')
          .select('*')
          .eq('client_id', client!.id)
          .single();

        if (lpErr || !lpData) {
          console.warn(`Landing Page configuration not found for client: ${client!.name}`);
          hasError = true;
        } else {
          landingPage = lpData;
        }
      }
    }
  } catch (error) {
    console.error('Landing page routing error:', error);
    hasError = true;
  }

  if (hasError || !client || !landingPage) {
    return renderNotFound(slug);
  }

  // 3. Render template with tenant context (OUTSIDE try/catch)
  return <LandingPageTemplate client={client!} landingPage={landingPage!} />;
}

function renderNotFound(slug: string) {
  return (
    <div className="min-h-screen bg-[#fbfbf9] flex flex-col items-center justify-center text-[#475569] p-6">
      <div className="glass-card p-10 max-w-md text-center flex flex-col items-center gap-5 rounded-3xl border border-slate-200 bg-white shadow-xl">
        <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-[#d97706] mb-2">
          <AlertTriangle size={32} />
        </div>
        <h1 className="text-2xl font-bold text-[#0f172a]" style={{ fontFamily: "'Outfit', sans-serif" }}>Landing Page Não Encontrada</h1>
        <p className="text-xs text-[#64748b] leading-relaxed">
          Não conseguimos encontrar uma landing page ativa para o subdomínio ou slug <span className="font-mono text-[#0f172a] font-bold">/{slug}</span>.
        </p>
        <div className="w-full border-t border-slate-200 pt-5 mt-2 flex flex-col gap-2">
          <Link href="/" className="btn btn-primary rounded-full w-full py-3 text-xs font-bold uppercase tracking-wider shadow-md text-white" style={{ backgroundColor: '#0f172a' }}>
            Ir para Home Page
          </Link>
          <Link href="/admin" className="btn btn-secondary rounded-full w-full py-3 text-xs font-bold uppercase tracking-wider text-center block">
            Criar Cliente no Admin
          </Link>
        </div>
      </div>
    </div>
  );
}
