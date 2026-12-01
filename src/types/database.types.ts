/**
 * Zelo.AI - Supabase Database TypeScript Type Definitions
 * Strictly aligned with schema.sql
 */

import { BrandIdentity, FinancialParams } from './brand';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ClientTier = 'pending' | 'basic' | 'intermediate' | 'premium' | 'growth_media_ads';
export type InstagramPostStatus = 'draft' | 'manual_review' | 'approved' | 'scheduled' | 'posted';
export type InstagramPostType = 'carousel' | 'video_script';
export type CalendarEventStatus = 'pending_provider' | 'simulated' | 'scheduled' | 'cancelled' | 'no_show';
export type ScoreLabel = 'frio' | 'morno' | 'quente';
export type UserRole = 'user' | 'admin';
export type PacingChannel = 'meta_ads' | 'google_ads' | 'whatsapp' | 'instagram';
export type DLQChannel = 'whatsapp' | 'instagram' | 'meta_lead_ads' | 'google_lead_ads' | 'mercadopago' | 'cron_growth_ads_pacing' | 'system' | string;
export type DLQSeverity = 'P0' | 'P1' | 'P2';
export type DLQStatus = 'pending' | 'retried' | 'abandoned' | 'failed_permanent';
export type IncidentSeverity = 'P0' | 'P1' | 'P2';
export type IncidentStatus = 'open' | 'investigating' | 'resolved' | 'auto_healed';
export type PixPaymentStatus = 'pending' | 'paid' | 'expired' | 'cancelled';
export type BroadcastCampaignStatus = 'draft' | 'scheduled' | 'processing' | 'simulated' | 'completed' | 'failed' | 'paused';
export type BroadcastItemStatus = 'pending' | 'simulated' | 'sent' | 'failed';
export type ChatChannel = 'whatsapp' | 'instagram';
export type LostCategory = 'preco' | 'horario' | 'localizacao' | 'concorrente' | 'outro';

export interface Client {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  brand_identity: BrandIdentity | Json | null;
  brand_description?: string | null;
  active_tier: ClientTier;
  has_lp_addon: boolean;
  has_traffic_addon: boolean;
  external_lp_url?: string | null;
  has_whatsapp_bot?: boolean;
  google_calendar_id?: string | null;
  feedback_rules: string[] | null;
  financial_params: FinancialParams | Json | null;
  locale: string;
  timezone: string;
  currency_symbol: string;
  currency_code?: string;
  weekly_report_enabled?: boolean;
  payment_gateway?: string;
  gateway_api_key?: string | null;
  pix_expiration_minutes?: number;
  last_pacing_adjustment_at?: string | null;
  created_at: string;
}

export interface CalendarEvent {
  id: string;
  client_id: string;
  lead_name: string;
  lead_phone: string | null;
  start_time: string;
  end_time: string;
  google_event_id: string | null;
  status: CalendarEventStatus;
  is_recovered?: boolean;
  reminder_sent_24h?: boolean;
  reminder_sent_2h?: boolean;
  created_at: string;
}

export interface InstagramPost {
  id: string;
  client_id: string;
  type?: InstagramPostType;
  post_type?: InstagramPostType;
  content_draft: Json;
  review_score: number | null;
  review_feedback?: string | null;
  status: InstagramPostStatus;
  scheduled_for?: string | null;
  scheduled_at?: string | null;
  created_at: string;
}

export interface LandingPage {
  id: string;
  client_id: string;
  slug?: string;
  headline: string;
  subheadline: string | null;
  sections: Json;
  cta_destination: string;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ChatSessionState {
  status: 'qualifying' | 'scheduling' | 'confirming' | 'completed' | 'escalated' | 'opted_out' | 'winback_sent';
  leadName?: string;
  leadPhone?: string;
  channel?: ChatChannel;
  reason?: string;
  selectedSlot?: string;
  attendeeEmail?: string;
  lost_reason?: string;
  lost_category?: LostCategory;
  objection_extracted_at?: string;
  [key: string]: Json | undefined;
}

export interface ChatSession {
  id: string;
  client_id: string;
  lead_phone: string;
  channel: ChatChannel;
  history: Json;
  state: Json | ChatSessionState;
  last_interaction_by?: string;
  last_message_at?: string;
  followup_count?: number;
  followup_status?: string;
  score_label?: ScoreLabel | null;
  lead_profile_summary?: Json | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  fbclid: string | null;
  gclid: string | null;
  opted_out: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface FAQBase {
  id: string;
  client_id: string;
  question: string;
  answer: string;
  source_candidate_id?: string | null;
  created_at: string;
}

export interface UserProfile {
  id: string;
  client_id: string | null;
  role: UserRole;
  accepted_terms_at: string | null;
  accepted_terms_version: string | null;
  accepted_ip: string | null;
  created_at: string;
}

export interface AdBudgetPacingHistory {
  id: string;
  client_id: string;
  channel: PacingChannel;
  previous_share: number;
  new_share: number;
  efficiency_score: number;
  bayesian_factor: number;
  pacing_applied: boolean;
  created_at: string;
}

export interface FailedWebhookDLQ {
  id: string;
  client_id: string | null;
  channel: DLQChannel;
  payload: Json;
  attempts: number;
  last_error: string | null;
  diagnostic_tag: string | null;
  stack_trace: string | null;
  error_signature: string | null;
  severity: DLQSeverity | null;
  status: DLQStatus;
  created_at: string;
  updated_at: string;
}

export interface SystemIncident {
  id: string;
  client_id: string | null;
  severity: IncidentSeverity;
  component: string;
  error_signature: string;
  stack_trace: string | null;
  root_cause: string;
  suggested_fix: string;
  auto_healed: boolean;
  status: IncidentStatus;
  created_at: string;
  resolved_at: string | null;
}

export interface AdPerformanceLearning {
  id: string;
  client_id: string | null;
  utm_source: string;
  hook_type: string;
  headline_used: string;
  description_used: string | null;
  keywords: string[];
  hooks: string[];
  ctr_percent: number;
  cpl_amount: number;
  conversion_to_booking_rate: number;
  is_winning_variation: boolean;
  created_at: string;
}

export interface PixTransaction {
  id: string;
  client_id: string;
  lead_phone: string;
  payment_id: string;
  gateway: string;
  amount: number;
  description: string | null;
  status: PixPaymentStatus;
  pix_copia_e_cola: string;
  qr_code_base64: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface FinancialAudit {
  id: string;
  client_id: string;
  event_type: string;
  amount: number;
  currency: string;
  invoice_number: string | null;
  tax_status: 'pending' | 'issued' | 'exempt' | 'failed';
  dunning_stage: number;
  created_at: string;
}

export interface PaymentCheckoutIntent {
  id: string;
  client_id: string;
  plan_tier: 'basic' | 'intermediate' | 'premium' | 'growth_media_ads';
  expected_amount: number;
  currency: string;
  selected_addons: string[];
  status: 'initiated' | 'simulated' | 'preference_created' | 'processed' | 'failed' | 'expired';
  provider_preference_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentWebhookEvent {
  id: string;
  provider: 'mercadopago';
  event_key: string;
  resource_id: string;
  client_id: string;
  request_id: string;
  status: 'processing' | 'completed' | 'failed' | 'manual_review';
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface MemoryReviewQueueItem {
  id: string;
  client_id: string;
  candidate_type: 'faq' | 'tone_rule' | 'brand_identity';
  source: string;
  content: Json;
  candidate_hash: string;
  status: 'pending' | 'blocked' | 'approved' | 'rejected' | 'rolled_back';
  provenance: Json;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface AgentActionEffect {
  id: string;
  client_id: string;
  action_key: string;
  action_type: 'create_booking' | 'reschedule_booking';
  status: 'processing' | 'simulated' | 'completed' | 'failed' | 'manual_review';
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface OutboundDeliveryEffect {
  id: string;
  client_id: string;
  effect_key: string;
  effect_type: string;
  object_id: string;
  channel: 'whatsapp' | 'instagram' | 'admin' | 'fiscal';
  status: 'processing' | 'simulated' | 'delivered' | 'failed' | 'manual_review';
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface InboundWebhookEvent {
  id: string;
  provider: 'evolution' | 'instagram';
  client_id: string;
  event_key: string;
  status: 'processing' | 'completed' | 'ignored' | 'failed' | 'manual_review';
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface PrivacyRequest {
  id: string;
  client_id: string;
  request_key: string;
  request_type: 'anonymize_lead';
  status: 'processing' | 'completed' | 'partial';
  results: Json;
  requested_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface BroadcastCampaign {
  id: string;
  client_id: string;
  name: string;
  status: BroadcastCampaignStatus;
  template_text: string;
  scheduled_at: string | null;
  total_contacts: number;
  sent_count: number;
  failed_count: number;
  delay_seconds: number;
  created_at: string;
}

export interface BroadcastItem {
  id: string;
  campaign_id: string;
  phone_number: string;
  variables_json: Json;
  status: BroadcastItemStatus;
  error_message: string | null;
  sent_at: string | null;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      clients: {
        Row: Client;
        Insert: Omit<Client, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<Client, 'id'>>;
      };
      calendar_events: {
        Row: CalendarEvent;
        Insert: Omit<CalendarEvent, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<CalendarEvent, 'id'>>;
      };
      instagram_posts: {
        Row: InstagramPost;
        Insert: Omit<InstagramPost, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<InstagramPost, 'id'>>;
      };
      landing_pages: {
        Row: LandingPage;
        Insert: Omit<LandingPage, 'id'> & { id?: string };
        Update: Partial<Omit<LandingPage, 'id'>>;
      };
      chat_sessions: {
        Row: ChatSession;
        Insert: Omit<ChatSession, 'id'> & { id?: string };
        Update: Partial<Omit<ChatSession, 'id'>>;
      };
      faq_base: {
        Row: FAQBase;
        Insert: Omit<FAQBase, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<FAQBase, 'id'>>;
      };
      user_profiles: {
        Row: UserProfile;
        Insert: Omit<UserProfile, 'created_at'> & { created_at?: string };
        Update: Partial<Omit<UserProfile, 'id'>>;
      };
      company_provisioning_requests: {
        Row: {
          request_id: string; actor_id: string; client_id: string;
          company_name: string; company_slug: string; terms_version: string;
          privacy_version: string; accepted_at: string;
        };
        Insert: {
          request_id: string; actor_id: string; client_id: string;
          company_name: string; company_slug: string; terms_version: string;
          privacy_version: string; accepted_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      ad_budget_pacing_history: {
        Row: AdBudgetPacingHistory;
        Insert: Omit<AdBudgetPacingHistory, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<AdBudgetPacingHistory, 'id'>>;
      };
      webhook_dlq: {
        Row: FailedWebhookDLQ;
        Insert: Omit<FailedWebhookDLQ, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<Omit<FailedWebhookDLQ, 'id'>>;
      };
      failed_webhooks_dlq: {
        Row: FailedWebhookDLQ;
        Insert: Omit<FailedWebhookDLQ, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<Omit<FailedWebhookDLQ, 'id'>>;
      };
      sre_incidents: {
        Row: SystemIncident;
        Insert: Omit<SystemIncident, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<SystemIncident, 'id'>>;
      };
      system_incidents: {
        Row: SystemIncident;
        Insert: Omit<SystemIncident, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<SystemIncident, 'id'>>;
      };
      financial_audits: {
        Row: FinancialAudit;
        Insert: Omit<FinancialAudit, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<FinancialAudit, 'id'>>;
      };
      payment_checkout_intents: {
        Row: PaymentCheckoutIntent;
        Insert: Omit<PaymentCheckoutIntent, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<Omit<PaymentCheckoutIntent, 'id'>>;
      };
      payment_webhook_events: {
        Row: PaymentWebhookEvent;
        Insert: Omit<PaymentWebhookEvent, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<Omit<PaymentWebhookEvent, 'id'>>;
      };
      memory_review_queue: {
        Row: MemoryReviewQueueItem;
        Insert: Omit<MemoryReviewQueueItem, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<MemoryReviewQueueItem, 'id'>>;
      };
      agent_action_effects: {
        Row: AgentActionEffect;
        Insert: Omit<AgentActionEffect, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<Omit<AgentActionEffect, 'id'>>;
      };
      outbound_delivery_effects: {
        Row: OutboundDeliveryEffect;
        Insert: Omit<OutboundDeliveryEffect, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<Omit<OutboundDeliveryEffect, 'id'>>;
      };
      inbound_webhook_events: {
        Row: InboundWebhookEvent;
        Insert: Omit<InboundWebhookEvent, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<Omit<InboundWebhookEvent, 'id'>>;
      };
      privacy_requests: {
        Row: PrivacyRequest;
        Insert: Omit<PrivacyRequest, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<Omit<PrivacyRequest, 'id'>>;
      };
      ad_performance_learnings: {
        Row: AdPerformanceLearning;
        Insert: Omit<AdPerformanceLearning, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<AdPerformanceLearning, 'id'>>;
      };
      pix_transactions: {
        Row: PixTransaction;
        Insert: Omit<PixTransaction, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<Omit<PixTransaction, 'id'>>;
      };
      broadcast_campaigns: {
        Row: BroadcastCampaign;
        Insert: Omit<BroadcastCampaign, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<BroadcastCampaign, 'id'>>;
      };
      broadcast_items: {
        Row: BroadcastItem;
        Insert: Omit<BroadcastItem, 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Omit<BroadcastItem, 'id'>>;
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      provision_first_company: {
        Args: {
          p_request_id: string;
          p_name: string;
          p_slug: string;
          p_accept_terms: boolean;
          p_terms_version: string;
          p_privacy_version: string;
        };
        Returns: { client_id: string; replayed: boolean }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
