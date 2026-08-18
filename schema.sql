-- SQL Schema for Zelo.AI (Supabase / Postgres)

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. CLIENTS Table
CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    logo_url TEXT,
    brand_identity JSONB DEFAULT '{}'::jsonb NOT NULL, -- Cores, Fontes, Tom de Voz
    brand_description TEXT,
    feedback_rules TEXT[] DEFAULT '{}'::text[] NOT NULL, -- Regras acumuladas do feedback loop
    active_tier TEXT DEFAULT 'basic' NOT NULL, -- basic | intermediate | premium | growth_media_ads
    has_lp_addon BOOLEAN DEFAULT false NOT NULL, -- R$ 99/month landing page addon
    has_traffic_addon BOOLEAN DEFAULT false NOT NULL, -- R$ 99/month paid ads & attribution addon
    external_lp_url TEXT,
    has_whatsapp_bot BOOLEAN DEFAULT true NOT NULL,
    google_calendar_id TEXT,
    financial_params JSONB DEFAULT '{"ticket_medio": 200, "conversao_agendamento": 20, "custo_hora_humana": 15, "custo_criacao_post": 50}'::jsonb NOT NULL,
    locale TEXT DEFAULT 'pt-BR' NOT NULL,
    timezone TEXT DEFAULT 'America/Sao_Paulo' NOT NULL,
    currency_symbol TEXT DEFAULT 'R$' NOT NULL,
    currency_code TEXT DEFAULT 'BRL' NOT NULL,
    weekly_report_enabled BOOLEAN DEFAULT true NOT NULL,
    payment_gateway TEXT DEFAULT 'none' NOT NULL, -- mercadopago | asaas | none
    gateway_api_key TEXT,
    pix_expiration_minutes INTEGER DEFAULT 30 NOT NULL,
    last_pacing_adjustment_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. CALENDAR EVENTS Table
CREATE TABLE IF NOT EXISTS calendar_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    lead_name TEXT NOT NULL,
    lead_phone TEXT,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    google_event_id TEXT,
    status TEXT DEFAULT 'scheduled' NOT NULL, -- scheduled | cancelled
    is_recovered BOOLEAN DEFAULT false NOT NULL,
    reminder_sent_24h BOOLEAN DEFAULT false NOT NULL,
    reminder_sent_2h BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. INSTAGRAM POSTS Table
CREATE TABLE IF NOT EXISTS instagram_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    post_type TEXT DEFAULT 'carousel' NOT NULL, -- carousel | video_script
    content_draft JSONB DEFAULT '{}'::jsonb NOT NULL, -- Texto dos slides, legenda e imagens
    review_score INTEGER, -- Nota 0-100
    review_feedback TEXT, -- Explicação do Harness de Revisão
    status TEXT DEFAULT 'draft' NOT NULL, -- draft | manual_review | approved | scheduled | posted
    scheduled_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. LANDING PAGES Table
CREATE TABLE IF NOT EXISTS landing_pages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE UNIQUE NOT NULL,
    headline TEXT NOT NULL,
    subheadline TEXT NOT NULL,
    sections JSONB DEFAULT '{}'::jsonb NOT NULL, -- Benefícios, Depoimentos, FAQ, CTAs
    cta_destination TEXT NOT NULL, -- WhatsApp Link, Calendário
    is_published BOOLEAN DEFAULT false NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. CHAT SESSIONS Table (for WhatsApp & Instagram conversation state)
CREATE TABLE IF NOT EXISTS chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    lead_phone TEXT NOT NULL, -- Telefone no WhatsApp ou IGSID no Instagram
    channel TEXT DEFAULT 'whatsapp' NOT NULL, -- whatsapp | instagram
    history JSONB DEFAULT '[]'::jsonb NOT NULL, -- Message history [{role: 'user'|'model', text: '...'}]
    state JSONB DEFAULT '{"status": "qualifying"}'::jsonb NOT NULL, -- Conversation state/variables (includes: lost_reason, lost_category: 'preco'|'horario'|'localizacao'|'concorrente'|'outro', objection_extracted_at)
    last_interaction_by TEXT DEFAULT 'user' NOT NULL,
    last_message_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    followup_count INTEGER DEFAULT 0 NOT NULL,
    followup_status TEXT DEFAULT 'none' NOT NULL,
    score_label TEXT CHECK (score_label IN ('frio', 'morno', 'quente')),
    lead_profile_summary JSONB DEFAULT '{}'::jsonb,
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    fbclid TEXT,
    gclid TEXT,
    opted_out BOOLEAN DEFAULT false NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (client_id, lead_phone, channel)
);

CREATE INDEX IF NOT EXISTS idx_chat_sessions_client_status ON chat_sessions(client_id, (state->>'status'));
CREATE INDEX IF NOT EXISTS idx_chat_sessions_last_message ON chat_sessions(client_id, last_message_at DESC);

-- 6. FAQ BASE Table (Dynamic Knowledge Base from Human Answers)
CREATE TABLE IF NOT EXISTS faq_base (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 8. FAILED WEBHOOKS DLQ Table (Dead Letter Queue)
CREATE TABLE IF NOT EXISTS failed_webhooks_dlq (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'instagram', 'meta_lead_ads', 'google_lead_ads', 'mercadopago', 'cron_growth_ads_pacing', 'system')),
    payload JSONB NOT NULL,
    attempts INTEGER DEFAULT 1 NOT NULL,
    last_error TEXT,
    diagnostic_tag TEXT,
    stack_trace TEXT,
    error_signature TEXT,
    severity TEXT CHECK (severity IN ('P0', 'P1', 'P2')),
    status TEXT DEFAULT 'pending' NOT NULL CHECK (status IN ('pending', 'retried', 'abandoned', 'failed_permanent')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 12. SYSTEM INCIDENTS Table (SRE & Auto-Heal Incident Tracker)
CREATE TABLE IF NOT EXISTS system_incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    severity TEXT NOT NULL CHECK (severity IN ('P0', 'P1', 'P2')),
    component TEXT NOT NULL,
    error_signature TEXT NOT NULL,
    stack_trace TEXT,
    root_cause TEXT NOT NULL,
    suggested_fix TEXT NOT NULL,
    auto_healed BOOLEAN DEFAULT false NOT NULL,
    status TEXT DEFAULT 'open' NOT NULL CHECK (status IN ('open', 'investigating', 'resolved', 'auto_healed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    resolved_at TIMESTAMP WITH TIME ZONE
);

-- 13. AD PERFORMANCE LEARNINGS Table (Growth Ads Agent Continuous Learning)
CREATE TABLE IF NOT EXISTS ad_performance_learnings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    utm_source TEXT NOT NULL,
    hook_type TEXT NOT NULL, -- e.g. 'roi_comparison', 'pain_point', 'urgency', 'de_clique_a_cliente'
    headline_used TEXT NOT NULL,
    description_used TEXT,
    keywords TEXT[] DEFAULT '{}'::text[] NOT NULL,
    hooks TEXT[] DEFAULT '{}'::text[] NOT NULL,
    ctr_percent NUMERIC DEFAULT 0 NOT NULL,
    cpl_amount NUMERIC DEFAULT 0 NOT NULL,
    conversion_to_booking_rate NUMERIC DEFAULT 0 NOT NULL,
    is_winning_variation BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ad_learnings_client_source ON ad_performance_learnings(client_id, utm_source);

-- 9. PIX TRANSACTIONS Table
CREATE TABLE IF NOT EXISTS pix_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    lead_phone TEXT NOT NULL,
    payment_id TEXT UNIQUE NOT NULL,
    gateway TEXT NOT NULL, -- mercadopago | asaas
    amount NUMERIC NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'pending' NOT NULL CHECK (status IN ('pending', 'paid', 'expired', 'cancelled')),
    pix_copia_e_cola TEXT NOT NULL,
    qr_code_base64 TEXT,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 11. USER PROFILES Table
CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    role TEXT DEFAULT 'user' NOT NULL CHECK (role IN ('user', 'admin')),
    accepted_terms_at TIMESTAMP WITH TIME ZONE,
    accepted_terms_version TEXT,
    accepted_ip TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE instagram_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE landing_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE faq_base ENABLE ROW LEVEL SECURITY;
ALTER TABLE failed_webhooks_dlq ENABLE ROW LEVEL SECURITY;
ALTER TABLE pix_transactions ENABLE ROW LEVEL SECURITY;

-- 1.0 Create private schema for internal security helpers
CREATE SCHEMA IF NOT EXISTS private;

-- Security Helper Functions (SECURITY DEFINER to avoid RLS recursion)
CREATE OR REPLACE FUNCTION private.is_admin(user_id UUID)
RETURNS boolean AS $$
BEGIN
  RETURN COALESCE(
    (SELECT role = 'admin' FROM public.user_profiles WHERE id = user_id),
    false
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION private.get_user_client_id(user_id UUID)
RETURNS UUID AS $$
BEGIN
  RETURN (SELECT client_id FROM public.user_profiles WHERE id = user_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION private.restrict_client_update()
RETURNS trigger AS $$
BEGIN
  IF (OLD.active_tier IS DISTINCT FROM NEW.active_tier OR OLD.slug IS DISTINCT FROM NEW.slug) THEN
    IF auth.uid() IS NOT NULL AND NOT private.is_admin(auth.uid()) THEN
      RAISE EXCEPTION 'Only administrators can change active_tier or slug';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Revoke execution rights to prevent RPC API exposure
REVOKE EXECUTE ON FUNCTION private.restrict_client_update() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE TRIGGER trg_restrict_client_update
  BEFORE UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION private.restrict_client_update();

-- Profiles Policies
DROP POLICY IF EXISTS "Allow users to read their own profile" ON user_profiles;
CREATE POLICY "Allow users to read their own profile" ON user_profiles FOR SELECT USING (auth.uid() = id);
DROP POLICY IF EXISTS "Allow admins all access to user_profiles" ON user_profiles;
CREATE POLICY "Allow admins all access to user_profiles" ON user_profiles FOR ALL USING (private.is_admin(auth.uid()));

-- Clients Policies
DROP POLICY IF EXISTS "Allow owners to read their client" ON clients;
CREATE POLICY "Allow owners to read their client" ON clients FOR SELECT USING (id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow owners to update their client" ON clients;
CREATE POLICY "Allow owners to update their client" ON clients FOR UPDATE USING (id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to clients" ON clients;
CREATE POLICY "Allow admins all access to clients" ON clients FOR ALL USING (private.is_admin(auth.uid()));

-- Calendar Events Policies
DROP POLICY IF EXISTS "Allow owners all access to calendar_events" ON calendar_events;
CREATE POLICY "Allow owners all access to calendar_events" ON calendar_events FOR ALL USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to calendar_events" ON calendar_events;
CREATE POLICY "Allow admins all access to calendar_events" ON calendar_events FOR ALL USING (private.is_admin(auth.uid()));

-- Instagram Posts Policies
DROP POLICY IF EXISTS "Allow owners all access to instagram_posts" ON instagram_posts;
CREATE POLICY "Allow owners all access to instagram_posts" ON instagram_posts FOR ALL USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to instagram_posts" ON instagram_posts;
CREATE POLICY "Allow admins all access to instagram_posts" ON instagram_posts FOR ALL USING (private.is_admin(auth.uid()));

-- Landing Pages Policies
DROP POLICY IF EXISTS "Allow owners all access to landing_pages" ON landing_pages;
CREATE POLICY "Allow owners all access to landing_pages" ON landing_pages FOR ALL USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to landing_pages" ON landing_pages;
CREATE POLICY "Allow admins all access to landing_pages" ON landing_pages FOR ALL USING (private.is_admin(auth.uid()));

-- Chat Sessions Policies
DROP POLICY IF EXISTS "Allow owners all access to chat_sessions" ON chat_sessions;
CREATE POLICY "Allow owners all access to chat_sessions" ON chat_sessions FOR ALL USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to chat_sessions" ON chat_sessions;
CREATE POLICY "Allow admins all access to chat_sessions" ON chat_sessions FOR ALL USING (private.is_admin(auth.uid()));

-- FAQ Base Policies
DROP POLICY IF EXISTS "Allow owners all access to faq_base" ON faq_base;
CREATE POLICY "Allow owners all access to faq_base" ON faq_base FOR ALL USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to faq_base" ON faq_base;
CREATE POLICY "Allow admins all access to faq_base" ON faq_base FOR ALL USING (private.is_admin(auth.uid()));
ALTER TABLE failed_webhooks_dlq ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_performance_learnings ENABLE ROW LEVEL SECURITY;

-- Ad Performance Learnings Policies
DROP POLICY IF EXISTS "Allow clients access to their ad_performance_learnings" ON ad_performance_learnings;
CREATE POLICY "Allow clients access to their ad_performance_learnings" ON ad_performance_learnings
    FOR ALL USING (client_id IS NULL OR client_id = private.get_user_client_id(auth.uid()) OR private.is_admin(auth.uid()));

-- Failed Webhooks DLQ Policies
DROP POLICY IF EXISTS "Allow owners access to failed_webhooks_dlq" ON failed_webhooks_dlq;
CREATE POLICY "Allow owners access to failed_webhooks_dlq" ON failed_webhooks_dlq FOR ALL USING (client_id IS NULL OR client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to failed_webhooks_dlq" ON failed_webhooks_dlq;
CREATE POLICY "Allow admins all access to failed_webhooks_dlq" ON failed_webhooks_dlq FOR ALL USING (private.is_admin(auth.uid()));

-- System Incidents Policies
DROP POLICY IF EXISTS "Allow owners access to system_incidents" ON system_incidents;
CREATE POLICY "Allow owners access to system_incidents" ON system_incidents FOR ALL USING (client_id IS NULL OR client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to system_incidents" ON system_incidents;
CREATE POLICY "Allow admins all access to system_incidents" ON system_incidents FOR ALL USING (private.is_admin(auth.uid()));

-- PIX Transactions Policies
DROP POLICY IF EXISTS "Allow owners all access to pix_transactions" ON pix_transactions;
CREATE POLICY "Allow owners all access to pix_transactions" ON pix_transactions FOR ALL USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to pix_transactions" ON pix_transactions;
CREATE POLICY "Allow admins all access to pix_transactions" ON pix_transactions FOR ALL USING (private.is_admin(auth.uid()));

-- 9. BROADCAST CAMPAIGNS Table
CREATE TABLE IF NOT EXISTS broadcast_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    status TEXT DEFAULT 'draft' NOT NULL CHECK (status IN ('draft', 'scheduled', 'processing', 'completed', 'failed', 'paused')),
    template_text TEXT NOT NULL,
    scheduled_at TIMESTAMP WITH TIME ZONE,
    total_contacts INTEGER DEFAULT 0 NOT NULL,
    sent_count INTEGER DEFAULT 0 NOT NULL,
    failed_count INTEGER DEFAULT 0 NOT NULL,
    delay_seconds INTEGER DEFAULT 3 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 10. BROADCAST ITEMS Table
CREATE TABLE IF NOT EXISTS broadcast_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID REFERENCES broadcast_campaigns(id) ON DELETE CASCADE NOT NULL,
    phone_number TEXT NOT NULL,
    variables_json JSONB DEFAULT '{}'::jsonb NOT NULL,
    status TEXT DEFAULT 'pending' NOT NULL CHECK (status IN ('pending', 'sent', 'failed')),
    error_message TEXT,
    sent_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for broadcast tables
ALTER TABLE broadcast_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE broadcast_items ENABLE ROW LEVEL SECURITY;

-- Broadcast Campaigns Policies
DROP POLICY IF EXISTS "Allow owners all access to broadcast_campaigns" ON broadcast_campaigns;
CREATE POLICY "Allow owners all access to broadcast_campaigns" ON broadcast_campaigns FOR ALL USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to broadcast_campaigns" ON broadcast_campaigns;
CREATE POLICY "Allow admins all access to broadcast_campaigns" ON broadcast_campaigns FOR ALL USING (private.is_admin(auth.uid()));

-- Broadcast Items Policies (joined via campaign's client_id or campaign owner)
DROP POLICY IF EXISTS "Allow owners all access to broadcast_items" ON broadcast_items;
CREATE POLICY "Allow owners all access to broadcast_items" ON broadcast_items FOR ALL USING (
    EXISTS (
        SELECT 1 FROM broadcast_campaigns c
        WHERE c.id = broadcast_items.campaign_id
        AND c.client_id = private.get_user_client_id(auth.uid())
    )
);
DROP POLICY IF EXISTS "Allow admins all access to broadcast_items" ON broadcast_items;
CREATE POLICY "Allow admins all access to broadcast_items" ON broadcast_items FOR ALL USING (private.is_admin(auth.uid()));

-- Trigger to automatically create a profile in public.user_profiles when a user signs up
CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.user_profiles (id, client_id, role)
  VALUES (new.id, null, 'user');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Revoke execution rights to prevent RPC API exposure
REVOKE EXECUTE ON FUNCTION private.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Note: In Supabase, the auth.users table triggers must be created in pg_trigger, or handled carefully.
-- This statement is kept for schema completeness.
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();

-- 11. AD BUDGET PACING HISTORY Table (Zelo Growth Engine)
CREATE TABLE IF NOT EXISTS ad_budget_pacing_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    channel TEXT NOT NULL CHECK (channel IN ('meta_ads', 'google_ads', 'whatsapp', 'instagram')),
    previous_share NUMERIC NOT NULL,
    new_share NUMERIC NOT NULL,
    efficiency_score NUMERIC NOT NULL,
    bayesian_factor NUMERIC NOT NULL,
    pacing_applied BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pacing_history_client_created ON ad_budget_pacing_history(client_id, created_at);

ALTER TABLE ad_budget_pacing_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow clients access to their ad_budget_pacing_history" ON ad_budget_pacing_history;
CREATE POLICY "Allow clients access to their ad_budget_pacing_history" ON ad_budget_pacing_history
    FOR ALL USING (client_id = private.get_user_client_id(auth.uid()));

-- Performance Indices for Funnel Analytics & Broadcast Queries
CREATE INDEX IF NOT EXISTS idx_chat_sessions_client_status ON chat_sessions(client_id, (state->>'status'));
CREATE INDEX IF NOT EXISTS idx_chat_sessions_last_message ON chat_sessions(client_id, last_message_at DESC);



