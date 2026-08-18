/**
 * Zelo.AI - Brand & Identity Type Definitions
 */

export interface BrandColors {
  primary?: string;
  secondary?: string;
  accent?: string;
  background?: string;
  text?: string;
  [key: string]: string | undefined;
}

export interface BrandAngles {
  pain?: string;
  uvp?: string;
  risk_free?: string;
  [key: string]: string | undefined;
}

export interface BrandIdentity {
  colors?: BrandColors;
  fonts?: {
    heading?: string;
    body?: string;
    [key: string]: string | undefined;
  };
  tone_of_voice?: string;
  tone_attributes?: string[];
  owner_phone?: string;
  admin_webhook_url?: string;
  meta_page_id?: string;
  instagram_account_id?: string;
  primary_pain_points?: string[];
  common_objections?: string[];
  unique_value_proposition?: string;
  brand_angles?: BrandAngles;
  niche?: string;
  business_name?: string;
  flagship_offer?: string;
  faqs?: Array<{ question: string; answer: string }>;
  [key: string]: unknown;
}

export interface FinancialParams {
  ticket_medio?: number;
  conversao_agendamento?: number;
  custo_hora_humana?: number;
  custo_criacao_post?: number;
  [key: string]: number | undefined;
}
