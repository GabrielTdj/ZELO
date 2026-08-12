/**
 * Zelo.AI - Supabase Database TypeScript Type Definitions
 * Strictly aligned with schema.sql
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ClientTier = 'basic' | 'intermediate' | 'premium';
export type InstagramPostStatus = 'draft' | 'manual_review' | 'approved' | 'scheduled' | 'posted';
export type InstagramPostType = 'carousel' | 'video_script';
export type CalendarEventStatus = 'scheduled' | 'cancelled';
export type ScoreLabel = 'frio' | 'morno' | 'quente';
export type UserRole = 'user' | 'admin';

export interface Client {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  brand_identity: Json | null;
  active_tier: ClientTier;
  has_lp_addon: boolean;
  has_traffic_addon: boolean;
  feedback_rules: string[] | null;
  financial_params: Json | null;
  locale: string;
  timezone: string;
  currency_symbol: string;
  last_pacing_adjustment_at?: string | null;
  created_at: string;
}

export interface CalendarEvent {
  id: string;
  client_id: string;
  lead_name: string;
  lead_phone: string;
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
  type: InstagramPostType;
  content_draft: Json;
  review_score: number | null;
  status: InstagramPostStatus;
  scheduled_for: string | null;
  created_at: string;
}

export interface LandingPage {
  id: string;
  client_id: string;
  slug: string;
  headline: string;
  subheadline: string | null;
  sections: Json;
  cta_destination: string;
  is_published: boolean;
  created_at: string;
}

export type LostCategory = 'preco' | 'horario' | 'localizacao' | 'concorrente' | 'outro';

export interface ChatSessionState {
  status: 'qualifying' | 'scheduling' | 'confirming' | 'completed' | 'escalated' | 'opted_out' | 'winback_sent';
  leadName?: string;
  leadPhone?: string;
  reason?: string;
  selectedSlot?: string;
  attendeeEmail?: string;
  lost_reason?: string;
  lost_category?: LostCategory;
  objection_extracted_at?: string;
  [key: string]: Json | undefined;
}

export type ChatChannel = 'whatsapp' | 'instagram';

export interface ChatSession {
  id: string;
  client_id: string;
  lead_phone: string;
  channel: ChatChannel;
  history: Json;
  state: Json;
  score_label?: ScoreLabel | null;
  lead_profile_summary?: Json | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  fbclid: string | null;
  gclid: string | null;
  opted_out: boolean;
  created_at: string;
}

export interface FAQBase {
  id: string;
  client_id: string;
  question: string;
  answer: string;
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

export type PacingChannel = 'meta_ads' | 'google_ads' | 'whatsapp' | 'instagram';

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

export interface Database {
  public: {
    Tables: {
      clients: {
        Row: Client;
        Insert: Omit<Client, 'created_at'> & { created_at?: string };
        Update: Partial<Omit<Client, 'id'>>;
      };
      calendar_events: {
        Row: CalendarEvent;
        Insert: Omit<CalendarEvent, 'created_at'> & { created_at?: string };
        Update: Partial<Omit<CalendarEvent, 'id'>>;
      };
      instagram_posts: {
        Row: InstagramPost;
        Insert: Omit<InstagramPost, 'created_at'> & { created_at?: string };
        Update: Partial<Omit<InstagramPost, 'id'>>;
      };
      landing_pages: {
        Row: LandingPage;
        Insert: Omit<LandingPage, 'created_at'> & { created_at?: string };
        Update: Partial<Omit<LandingPage, 'id'>>;
      };
      chat_sessions: {
        Row: ChatSession;
        Insert: Omit<ChatSession, 'created_at'> & { created_at?: string };
        Update: Partial<Omit<ChatSession, 'id'>>;
      };
      faq_base: {
        Row: FAQBase;
        Insert: Omit<FAQBase, 'created_at'> & { created_at?: string };
        Update: Partial<Omit<FAQBase, 'id'>>;
      };
      user_profiles: {
        Row: UserProfile;
        Insert: Omit<UserProfile, 'created_at'> & { created_at?: string };
        Update: Partial<Omit<UserProfile, 'id'>>;
      };
      ad_budget_pacing_history: {
        Row: AdBudgetPacingHistory;
        Insert: Omit<AdBudgetPacingHistory, 'created_at'> & { created_at?: string };
        Update: Partial<Omit<AdBudgetPacingHistory, 'id'>>;
      };
    };
  };
}
