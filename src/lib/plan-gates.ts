import { BrandIdentity } from '@/types/brand';

export type ActiveTier = 'basic' | 'intermediate' | 'premium' | 'growth_media_ads';

export interface Client {
  id: string;
  name: string;
  slug: string;
  logo_url?: string | null;
  brand_identity?: BrandIdentity | Record<string, unknown>;
  brand_description?: string;
  feedback_rules?: string[];
  active_tier: ActiveTier | string;
  has_lp_addon?: boolean;
  has_traffic_addon?: boolean;
  extra_users_count?: number;
  extra_whatsapp_count?: number;
  external_lp_url?: string | null;
  has_whatsapp_bot?: boolean;
  google_calendar_id?: string | null;
  financial_params?: {
    ticket_medio?: number;
    conversao_agendamento?: number;
    custo_hora_humana?: number;
    custo_criacao_post?: number;
  };
  locale?: string;
  timezone?: string;
  currency_symbol?: string;
  currency_code?: string;
  weekly_report_enabled?: boolean;
  created_at?: string;
}

export interface PlanPermissions {
  canUseWhatsAppBot: boolean;
  canGenerateInstagramPosts: boolean;
  canGenerateAds: boolean;
  canGenerateHighResPNG: boolean;
  canAccessWinback: boolean;
  canAccessCrmMemory: boolean;
  canAccessWeeklyReport: boolean;
  canUseBrandEngine: boolean;
  canUseExclusiveLp: boolean;
  monthlyMessageQuota: number;
  defaultTrafficUrl: string;
}

const DENIED_PERMISSIONS: PlanPermissions = Object.freeze({
  canUseWhatsAppBot: false,
  canGenerateInstagramPosts: false,
  canGenerateAds: false,
  canGenerateHighResPNG: false,
  canAccessWinback: false,
  canAccessCrmMemory: false,
  canAccessWeeklyReport: false,
  canUseBrandEngine: false,
  canUseExclusiveLp: false,
  monthlyMessageQuota: 0,
  defaultTrafficUrl: '',
});

const ACTIVE_TIERS = new Set<ActiveTier>(['basic', 'intermediate', 'premium', 'growth_media_ads']);

/**
 * Retorna as permissões de recursos e rotas com base no plano (active_tier) e flags do cliente.
 */
export function getPlanPermissions(client: Partial<Client> | null | undefined): PlanPermissions {
  if (!client?.active_tier || !ACTIVE_TIERS.has(client.active_tier as ActiveTier)) {
    return { ...DENIED_PERMISSIONS };
  }

  const activeTier = client.active_tier as ActiveTier;
  const hasWhatsappBot = client.has_whatsapp_bot ?? true;

  // Bot do WhatsApp é desativado no plano growth_media_ads OU se a flag has_whatsapp_bot for false
  const canUseWhatsAppBot = activeTier !== 'growth_media_ads' && hasWhatsappBot !== false;

  // Post generation mantido ativo para planos com estúdio
  const canGenerateInstagramPosts = true;

  // Ads generation ativo para intermediate, growth_media_ads, premium ou com addon de tráfego
  const canGenerateAds = activeTier === 'intermediate' || activeTier === 'growth_media_ads' || activeTier === 'premium' || !!client.has_traffic_addon;

  // PNG em alta resolução mantido ativo
  const canGenerateHighResPNG = true;

  // Cota mensal de mensagens do bot
  let monthlyMessageQuota = 300;
  if (activeTier === 'intermediate') {
    monthlyMessageQuota = 1500;
  } else if (activeTier === 'premium') {
    monthlyMessageQuota = 10000; // Atendimento ilimitado com Política de Uso Justo de até 10.000
  } else if (activeTier === 'growth_media_ads') {
    monthlyMessageQuota = 0;
  }

  // Recursos de retenção (Lock-in)
  const canAccessCrmMemory = canUseWhatsAppBot;
  const canAccessWinback = canUseWhatsAppBot;
  const canAccessWeeklyReport = client.weekly_report_enabled ?? true;

  // Recursos avançados do Premium
  const canUseBrandEngine = activeTier === 'premium';
  const canUseExclusiveLp = activeTier === 'premium' || !!client.has_lp_addon;

  // URL padrão de tráfego/UTMs prioriza a LP externa cadastrada
  let defaultTrafficUrl = '';
  if (client.external_lp_url && client.external_lp_url.trim() !== '') {
    defaultTrafficUrl = client.external_lp_url.trim();
  } else if (client.slug) {
    defaultTrafficUrl = `/lp/${client.slug}`;
  }

  return {
    canUseWhatsAppBot,
    canGenerateInstagramPosts,
    canGenerateAds,
    canGenerateHighResPNG,
    canAccessWinback,
    canAccessCrmMemory,
    canAccessWeeklyReport,
    canUseBrandEngine,
    canUseExclusiveLp,
    monthlyMessageQuota,
    defaultTrafficUrl,
  };
}
