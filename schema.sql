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
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    last_pacing_adjustment_at TIMESTAMP WITH TIME ZONE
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
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    claim_review_status TEXT DEFAULT 'pending' NOT NULL CHECK (claim_review_status IN ('pending', 'approved', 'rejected')),
    claim_evidence JSONB DEFAULT '{}'::jsonb NOT NULL,
    claim_reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    claim_reviewed_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT landing_page_publication_requires_approval CHECK (NOT is_published OR claim_review_status = 'approved'),
    CONSTRAINT landing_page_approval_requires_evidence CHECK (
      claim_review_status <> 'approved' OR (
        claim_reviewed_by IS NOT NULL AND claim_reviewed_at IS NOT NULL
        AND NULLIF(BTRIM(claim_evidence->>'source'), '') IS NOT NULL
        AND NULLIF(BTRIM(claim_evidence->>'period'), '') IS NOT NULL
        AND NULLIF(BTRIM(claim_evidence->>'sample'), '') IS NOT NULL
        AND NULLIF(BTRIM(claim_evidence->>'method'), '') IS NOT NULL
        AND NULLIF(BTRIM(claim_evidence->>'authorization'), '') IS NOT NULL
      )
    )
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
CREATE INDEX IF NOT EXISTS idx_dlq_status_attempts ON failed_webhooks_dlq(status, attempts, created_at);
CREATE INDEX IF NOT EXISTS idx_dlq_client_id ON failed_webhooks_dlq(client_id);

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
CREATE INDEX IF NOT EXISTS idx_incidents_severity_status ON system_incidents(severity, status, created_at);
CREATE INDEX IF NOT EXISTS idx_incidents_signature ON system_incidents(error_signature);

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

CREATE TABLE IF NOT EXISTS financial_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    event_type TEXT NOT NULL,
    amount NUMERIC NOT NULL,
    currency TEXT DEFAULT 'BRL' NOT NULL,
    invoice_number TEXT,
    tax_status TEXT DEFAULT 'pending' NOT NULL CHECK (tax_status IN ('pending', 'issued', 'exempt', 'failed')),
    dunning_stage INTEGER DEFAULT 0 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_financial_audits_client ON financial_audits(client_id, created_at);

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

CREATE TABLE IF NOT EXISTS payment_checkout_intents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    plan_tier TEXT NOT NULL CHECK (plan_tier IN ('basic', 'intermediate', 'premium', 'growth_media_ads')),
    expected_amount NUMERIC(14,2) NOT NULL CHECK (expected_amount > 0),
    currency TEXT NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    selected_addons TEXT[] NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'simulated', 'preference_created', 'processed', 'failed', 'expired')),
    provider_preference_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payment_webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider TEXT NOT NULL CHECK (provider IN ('mercadopago')),
    event_key TEXT NOT NULL,
    resource_id TEXT NOT NULL,
    client_id UUID REFERENCES clients(id) ON DELETE RESTRICT NOT NULL,
    request_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'completed', 'failed', 'manual_review')),
    last_error TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (provider, event_key)
);

CREATE INDEX IF NOT EXISTS idx_payment_checkout_intents_client_created
    ON payment_checkout_intents(client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_client_created
    ON payment_webhook_events(client_id, created_at DESC);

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

-- Human-reviewed quarantine for content derived from users, web or models.
CREATE TABLE IF NOT EXISTS memory_review_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    candidate_type TEXT NOT NULL CHECK (candidate_type IN ('faq', 'tone_rule', 'brand_identity')),
    source TEXT NOT NULL,
    content JSONB NOT NULL,
    candidate_hash TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'blocked', 'approved', 'rejected', 'rolled_back')),
    provenance JSONB NOT NULL DEFAULT '{}'::jsonb,
    reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    UNIQUE (client_id, candidate_type, candidate_hash)
);

CREATE TABLE IF NOT EXISTS agent_action_effects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    action_key TEXT NOT NULL,
    action_type TEXT NOT NULL CHECK (action_type IN ('create_booking', 'reschedule_booking')),
    status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'simulated', 'completed', 'failed', 'manual_review')),
    last_error TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    UNIQUE (client_id, action_key)
);

CREATE TABLE IF NOT EXISTS outbound_delivery_effects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    effect_key TEXT NOT NULL,
    effect_type TEXT NOT NULL,
    object_id TEXT NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'instagram', 'admin', 'fiscal')),
    status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'simulated', 'delivered', 'failed', 'manual_review')),
    last_error TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    UNIQUE (client_id, effect_key)
);

CREATE TABLE IF NOT EXISTS inbound_webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider TEXT NOT NULL CHECK (provider IN ('evolution', 'instagram')),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    event_key TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'completed', 'ignored', 'failed', 'manual_review')),
    last_error TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    UNIQUE (provider, client_id, event_key)
);

CREATE TABLE IF NOT EXISTS privacy_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    request_key TEXT NOT NULL,
    request_type TEXT NOT NULL CHECK (request_type IN ('anonymize_lead')),
    status TEXT NOT NULL CHECK (status IN ('processing', 'completed', 'partial')),
    results JSONB NOT NULL DEFAULT '{}'::jsonb,
    requested_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
    UNIQUE (client_id, request_key)
);

ALTER TABLE faq_base
    ADD COLUMN IF NOT EXISTS source_candidate_id UUID REFERENCES memory_review_queue(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS faq_base_source_candidate_unique
    ON faq_base(source_candidate_id) WHERE source_candidate_id IS NOT NULL;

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
ALTER TABLE financial_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_checkout_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_review_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_action_effects ENABLE ROW LEVEL SECURITY;
ALTER TABLE outbound_delivery_effects ENABLE ROW LEVEL SECURITY;
ALTER TABLE inbound_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE privacy_requests ENABLE ROW LEVEL SECURITY;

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
CREATE POLICY "Allow users to read their own profile" ON user_profiles FOR SELECT TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "Allow admins all access to user_profiles" ON user_profiles;

-- Clients Policies
DROP POLICY IF EXISTS "Allow owners to read their client" ON clients;
CREATE POLICY "Allow owners to read their client" ON clients FOR SELECT TO authenticated USING (id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow owners to update their client" ON clients;
CREATE POLICY "Allow owners to update their client" ON clients FOR UPDATE TO authenticated USING (id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to clients" ON clients;

REVOKE ALL ON TABLE public.clients FROM anon, authenticated;
GRANT SELECT (
  id, name, slug, logo_url, brand_identity, brand_description, active_tier,
  has_lp_addon, has_traffic_addon, external_lp_url, has_whatsapp_bot,
  google_calendar_id, feedback_rules, financial_params, locale, timezone,
  currency_symbol, currency_code, weekly_report_enabled, payment_gateway,
  pix_expiration_minutes, last_pacing_adjustment_at, created_at
) ON TABLE public.clients TO authenticated;
GRANT UPDATE (
  name, logo_url, brand_identity, brand_description, google_calendar_id,
  feedback_rules, financial_params, locale, timezone, currency_symbol,
  currency_code, weekly_report_enabled
) ON TABLE public.clients TO authenticated;
REVOKE ALL ON TABLE public.clients FROM anon;

-- Calendar Events Policies
DROP POLICY IF EXISTS "Allow owners all access to calendar_events" ON calendar_events;
CREATE POLICY "Allow owners all access to calendar_events" ON calendar_events FOR ALL TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to calendar_events" ON calendar_events;

-- Instagram Posts Policies
DROP POLICY IF EXISTS "Allow owners all access to instagram_posts" ON instagram_posts;
CREATE POLICY "Allow owners all access to instagram_posts" ON instagram_posts FOR ALL TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to instagram_posts" ON instagram_posts;

-- Landing Pages Policies
DROP POLICY IF EXISTS "Allow owners all access to landing_pages" ON landing_pages;
DROP POLICY IF EXISTS "Owners read their landing page" ON landing_pages;
CREATE POLICY "Owners read their landing page" ON landing_pages FOR SELECT TO authenticated
    USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Owners create pending landing page drafts" ON landing_pages;
CREATE POLICY "Owners create pending landing page drafts" ON landing_pages FOR INSERT TO authenticated
    WITH CHECK (client_id = private.get_user_client_id(auth.uid()) AND is_published = false AND claim_review_status = 'pending');
DROP POLICY IF EXISTS "Owners update pending landing page drafts" ON landing_pages;
CREATE POLICY "Owners update pending landing page drafts" ON landing_pages FOR UPDATE TO authenticated
    USING (client_id = private.get_user_client_id(auth.uid()))
    WITH CHECK (client_id = private.get_user_client_id(auth.uid()) AND is_published = false AND claim_review_status = 'pending');
DROP POLICY IF EXISTS "Owners delete their landing page draft" ON landing_pages;
CREATE POLICY "Owners delete their landing page draft" ON landing_pages FOR DELETE TO authenticated
    USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to landing_pages" ON landing_pages;

-- Chat Sessions Policies
DROP POLICY IF EXISTS "Allow owners all access to chat_sessions" ON chat_sessions;
CREATE POLICY "Allow owners all access to chat_sessions" ON chat_sessions FOR ALL TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to chat_sessions" ON chat_sessions;

-- FAQ Base Policies
DROP POLICY IF EXISTS "Allow owners all access to faq_base" ON faq_base;
CREATE POLICY "Allow owners all access to faq_base" ON faq_base FOR ALL TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to faq_base" ON faq_base;
ALTER TABLE failed_webhooks_dlq ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_performance_learnings ENABLE ROW LEVEL SECURITY;

-- Ad Performance Learnings Policies
DROP POLICY IF EXISTS "Allow clients access to their ad_performance_learnings" ON ad_performance_learnings;
CREATE POLICY "Allow clients access to their ad_performance_learnings" ON ad_performance_learnings
    FOR ALL TO authenticated
    USING (client_id = private.get_user_client_id(auth.uid()))
    WITH CHECK (client_id = private.get_user_client_id(auth.uid()));

DROP POLICY IF EXISTS "Allow clients access to their financial_audits" ON financial_audits;
CREATE POLICY "Allow clients access to their financial_audits" ON financial_audits
    FOR ALL TO authenticated
    USING (client_id = private.get_user_client_id(auth.uid()))
    WITH CHECK (client_id = private.get_user_client_id(auth.uid()));

-- Failed Webhooks DLQ Policies
DROP POLICY IF EXISTS "Allow owners access to failed_webhooks_dlq" ON failed_webhooks_dlq;
CREATE POLICY "Allow owners access to failed_webhooks_dlq" ON failed_webhooks_dlq FOR ALL TO authenticated
  USING (client_id = private.get_user_client_id(auth.uid()))
  WITH CHECK (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to failed_webhooks_dlq" ON failed_webhooks_dlq;

-- System Incidents Policies
DROP POLICY IF EXISTS "Allow owners access to system_incidents" ON system_incidents;
CREATE POLICY "Allow owners access to system_incidents" ON system_incidents FOR ALL TO authenticated
  USING (client_id = private.get_user_client_id(auth.uid()))
  WITH CHECK (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to system_incidents" ON system_incidents;

-- PIX Transactions Policies
DROP POLICY IF EXISTS "Allow owners all access to pix_transactions" ON pix_transactions;
CREATE POLICY "Allow owners all access to pix_transactions" ON pix_transactions FOR ALL TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to pix_transactions" ON pix_transactions;

DROP POLICY IF EXISTS "Owners read their payment checkout intents" ON payment_checkout_intents;
CREATE POLICY "Owners read their payment checkout intents" ON payment_checkout_intents
    FOR SELECT TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Owners read their payment webhook events" ON payment_webhook_events;
CREATE POLICY "Owners read their payment webhook events" ON payment_webhook_events
    FOR SELECT TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));

-- 9. BROADCAST CAMPAIGNS Table
CREATE TABLE IF NOT EXISTS broadcast_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    status TEXT DEFAULT 'draft' NOT NULL CHECK (status IN ('draft', 'scheduled', 'processing', 'simulated', 'completed', 'failed', 'paused')),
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
    status TEXT DEFAULT 'pending' NOT NULL CHECK (status IN ('pending', 'simulated', 'sent', 'failed')),
    error_message TEXT,
    sent_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for broadcast tables
ALTER TABLE broadcast_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE broadcast_items ENABLE ROW LEVEL SECURITY;

-- Broadcast Campaigns Policies
DROP POLICY IF EXISTS "Allow owners all access to broadcast_campaigns" ON broadcast_campaigns;
CREATE POLICY "Allow owners all access to broadcast_campaigns" ON broadcast_campaigns FOR ALL TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Allow admins all access to broadcast_campaigns" ON broadcast_campaigns;

-- Broadcast Items Policies (joined via campaign's client_id or campaign owner)
DROP POLICY IF EXISTS "Allow owners all access to broadcast_items" ON broadcast_items;
CREATE POLICY "Allow owners all access to broadcast_items" ON broadcast_items FOR ALL TO authenticated USING (
    EXISTS (
        SELECT 1 FROM broadcast_campaigns campaign
        WHERE campaign.id = broadcast_items.campaign_id
        AND campaign.client_id = private.get_user_client_id(auth.uid())
    )
);
DROP POLICY IF EXISTS "Allow admins all access to broadcast_items" ON broadcast_items;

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

-- Quarantined memory is never writable through the public API without an
-- authenticated tenant review. Runtime effects use a separately authorized
-- server client and the application policy gate.
DROP POLICY IF EXISTS "Owners read their memory review queue" ON memory_review_queue;
CREATE POLICY "Owners read their memory review queue" ON memory_review_queue
    FOR SELECT TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Owners review their memory candidates" ON memory_review_queue;
-- Deliberately no owner UPDATE policy. Reviews go through the authenticated
-- server route, which binds reviewer, tenant, decision and rollback semantics.
DROP POLICY IF EXISTS "Admins manage memory review queue" ON memory_review_queue;

DROP POLICY IF EXISTS "Owners read their agent action effects" ON agent_action_effects;
CREATE POLICY "Owners read their agent action effects" ON agent_action_effects
    FOR SELECT TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Admins manage agent action effects" ON agent_action_effects;

DROP POLICY IF EXISTS "Owners read their delivery effects" ON outbound_delivery_effects;
CREATE POLICY "Owners read their delivery effects" ON outbound_delivery_effects
    FOR SELECT TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Admins manage delivery effects" ON outbound_delivery_effects;

REVOKE ALL ON TABLE inbound_webhook_events FROM anon, authenticated;

DROP POLICY IF EXISTS "Owners read their privacy requests" ON privacy_requests;
CREATE POLICY "Owners read their privacy requests" ON privacy_requests
    FOR SELECT TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Admins manage privacy requests" ON privacy_requests;

-- First-company provisioning: authenticated administrator, own unlinked profile only.
-- Additive local candidate. Do not apply remotely without migration reconciliation.
CREATE TABLE IF NOT EXISTS public.company_provisioning_requests (
    request_id UUID PRIMARY KEY,
    actor_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL UNIQUE REFERENCES public.clients(id) ON DELETE CASCADE,
    company_name TEXT NOT NULL,
    company_slug TEXT NOT NULL,
    terms_version TEXT NOT NULL,
    privacy_version TEXT NOT NULL,
    accepted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.company_provisioning_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.company_provisioning_requests FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.company_provisioning_requests TO authenticated;
GRANT SELECT, DELETE ON public.company_provisioning_requests TO service_role;
CREATE POLICY "Actor reads own provisioning receipt"
    ON public.company_provisioning_requests FOR SELECT TO authenticated
    USING (actor_id = (SELECT auth.uid()));

CREATE FUNCTION public.provision_first_company(
    p_request_id UUID, p_name TEXT, p_slug TEXT,
    p_accept_terms BOOLEAN, p_terms_version TEXT, p_privacy_version TEXT
)
RETURNS TABLE (client_id UUID, replayed BOOLEAN)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    v_actor UUID := auth.uid();
    v_profile public.user_profiles%ROWTYPE;
    v_receipt public.company_provisioning_requests%ROWTYPE;
    v_client UUID;
    v_accepted_at TIMESTAMPTZ := now();
BEGIN
    IF v_actor IS NULL THEN
        RAISE EXCEPTION 'Provisioning forbidden' USING ERRCODE = '42501';
    END IF;
    -- This lock serializes requests for the same account, including different keys.
    SELECT * INTO v_profile FROM public.user_profiles WHERE id = v_actor FOR UPDATE;
    IF NOT FOUND OR v_profile.role <> 'admin' THEN
        RAISE EXCEPTION 'Provisioning forbidden' USING ERRCODE = '42501';
    END IF;
    IF p_request_id IS NULL OR p_name IS NULL OR p_name <> btrim(p_name)
       OR char_length(p_name) NOT BETWEEN 2 AND 120 OR p_name ~ '[[:cntrl:]]'
       OR p_slug IS NULL OR char_length(p_slug) NOT BETWEEN 3 AND 63
       OR p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
       OR p_accept_terms IS DISTINCT FROM true
       OR p_terms_version IS DISTINCT FROM 'terms-2026-07-26-v1'
       OR p_privacy_version IS DISTINCT FROM 'privacy-2026-07-26-v1' THEN
        RAISE EXCEPTION 'Invalid provisioning request' USING ERRCODE = '22023';
    END IF;

    SELECT * INTO v_receipt FROM public.company_provisioning_requests
        WHERE actor_id = v_actor;
    IF FOUND THEN
        IF v_receipt.request_id = p_request_id
           AND v_receipt.company_name = p_name AND v_receipt.company_slug = p_slug
           AND v_receipt.terms_version = p_terms_version
           AND v_receipt.privacy_version = p_privacy_version
           AND v_profile.client_id = v_receipt.client_id THEN
            RETURN QUERY SELECT v_receipt.client_id, true;
            RETURN;
        END IF;
        RAISE EXCEPTION 'Provisioning conflict' USING ERRCODE = '23505';
    END IF;
    IF v_profile.client_id IS NOT NULL THEN
        RAISE EXCEPTION 'Provisioning conflict' USING ERRCODE = '23505';
    END IF;

    INSERT INTO public.clients (
        name, slug, active_tier, has_lp_addon, has_traffic_addon, has_whatsapp_bot,
        weekly_report_enabled, financial_params, payment_gateway
    ) VALUES (p_name, p_slug, 'pending', false, false, false, false, '{}'::jsonb, 'none')
    RETURNING id INTO v_client;

    INSERT INTO public.company_provisioning_requests (
        request_id, actor_id, client_id, company_name, company_slug,
        terms_version, privacy_version, accepted_at
    ) VALUES (
        p_request_id, v_actor, v_client, p_name, p_slug,
        p_terms_version, p_privacy_version, v_accepted_at
    );
    UPDATE public.user_profiles
        SET client_id = v_client, accepted_terms_at = v_accepted_at,
            accepted_terms_version = p_terms_version
        WHERE id = v_actor;
    RETURN QUERY SELECT v_client, false;
EXCEPTION WHEN unique_violation THEN
    -- Roll back company, profile and receipt together; do not reveal slug/actor ownership.
    RAISE EXCEPTION 'Provisioning conflict' USING ERRCODE = '23505';
END;
$$;
REVOKE ALL ON FUNCTION public.provision_first_company(UUID, TEXT, TEXT, BOOLEAN, TEXT, TEXT)
    FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.provision_first_company(UUID, TEXT, TEXT, BOOLEAN, TEXT, TEXT)
    TO authenticated;
