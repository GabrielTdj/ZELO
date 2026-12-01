import React from 'react';
import type { Metadata } from 'next';
import { supabaseAdmin } from '@/lib/supabase-admin';
import LandingPageTemplate, { Client, LandingPage } from '@/components/LandingPageTemplate';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const { data: clientData } = await supabaseAdmin
      .from('clients')
      .select('id, name, logo_url')
      .eq('slug', slug)
      .single();

    if (!clientData) {
      return {
        title: 'Landing Page Não Encontrada | Zelo.AI',
        description: 'Landing page indisponível ou inexistente no Zelo.AI.',
      };
    }

    const { data: lpData } = await supabaseAdmin
      .from('landing_pages')
      .select('headline, subheadline, is_published, claim_review_status')
      .eq('client_id', clientData.id)
      .maybeSingle();

    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://zeloai.vercel.app').replace(/\/+$/, '');
    const isApproved = lpData?.is_published === true && lpData?.claim_review_status === 'approved';
    const title = isApproved ? lpData.headline : `${clientData.name} | Conteúdo indisponível`;
    const description = isApproved ? lpData.subheadline : 'Esta página ainda não possui conteúdo público aprovado.';
    const imageUrl = clientData.logo_url || `${appUrl}/og-default.png`;

    return {
      title: `${title} | ${clientData.name}`,
      description,
      alternates: {
        canonical: `${appUrl}/lp/${slug}`,
      },
      openGraph: {
        title: `${title} | ${clientData.name}`,
        description,
        url: `${appUrl}/lp/${slug}`,
        siteName: clientData.name,
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: title,
          },
        ],
        locale: 'pt_BR',
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title: `${title} | ${clientData.name}`,
        description,
        images: [imageUrl],
      },
      robots: isApproved ? undefined : { index: false, follow: false },
    };
  } catch {
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://zeloai.vercel.app').replace(/\/+$/, '');
    return {
      title: 'Página indisponível | Zelo.AI',
      description: 'Não foi possível confirmar conteúdo público aprovado para esta página.',
      alternates: {
        canonical: `${appUrl}/lp/${slug}`,
      },
      robots: { index: false, follow: false },
    };
  }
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
          .eq('is_published', true)
          .eq('claim_review_status', 'approved')
          .maybeSingle();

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
