-- Empty-database baseline for the historical Zelo.AI migration chain.
-- This file is intentionally additive and local-only until a separate remote
-- migration-history review is approved. Do not apply it to production.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  logo_url TEXT,
  brand_identity JSONB NOT NULL DEFAULT '{}'::jsonb,
  brand_description TEXT,
  feedback_rules TEXT[] NOT NULL DEFAULT '{}'::text[],
  active_tier TEXT NOT NULL DEFAULT 'basic',
  has_lp_addon BOOLEAN NOT NULL DEFAULT false,
  has_traffic_addon BOOLEAN NOT NULL DEFAULT false,
  external_lp_url TEXT,
  has_whatsapp_bot BOOLEAN NOT NULL DEFAULT true,
  google_calendar_id TEXT,
  financial_params JSONB NOT NULL DEFAULT '{"ticket_medio": 200, "conversao_agendamento": 20, "custo_hora_humana": 15, "custo_criacao_post": 50}'::jsonb,
  locale TEXT NOT NULL DEFAULT 'pt-BR',
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  currency_symbol TEXT NOT NULL DEFAULT 'R$',
  currency_code TEXT NOT NULL DEFAULT 'BRL',
  weekly_report_enabled BOOLEAN NOT NULL DEFAULT true,
  payment_gateway TEXT NOT NULL DEFAULT 'none',
  gateway_api_key TEXT,
  pix_expiration_minutes INTEGER NOT NULL DEFAULT 30,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  lead_name TEXT NOT NULL,
  lead_phone TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  google_event_id TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled',
  is_recovered BOOLEAN NOT NULL DEFAULT false,
  reminder_sent_24h BOOLEAN NOT NULL DEFAULT false,
  reminder_sent_2h BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.instagram_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  post_type TEXT NOT NULL DEFAULT 'carousel',
  content_draft JSONB NOT NULL DEFAULT '{}'::jsonb,
  review_score INTEGER,
  review_feedback TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  scheduled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.landing_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL UNIQUE REFERENCES public.clients(id) ON DELETE CASCADE,
  headline TEXT NOT NULL,
  subheadline TEXT NOT NULL,
  sections JSONB NOT NULL DEFAULT '{}'::jsonb,
  cta_destination TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  lead_phone TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'whatsapp',
  history JSONB NOT NULL DEFAULT '[]'::jsonb,
  state JSONB NOT NULL DEFAULT '{"status": "qualifying"}'::jsonb,
  last_interaction_by TEXT NOT NULL DEFAULT 'user',
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  followup_count INTEGER NOT NULL DEFAULT 0,
  followup_status TEXT NOT NULL DEFAULT 'none',
  score_label TEXT CHECK (score_label IN ('frio', 'morno', 'quente')),
  lead_profile_summary JSONB DEFAULT '{}'::jsonb,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  fbclid TEXT,
  gclid TEXT,
  opted_out BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE (client_id, lead_phone, channel)
);

CREATE TABLE IF NOT EXISTS public.faq_base (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- These three historical tables must exist before the date-prefixed hardening
-- migrations. Later legacy files use CREATE TABLE IF NOT EXISTS and add their
-- original indexes/policies; the final hardening migration removes broad access.
CREATE TABLE IF NOT EXISTS public.failed_webhooks_dlq (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'instagram', 'meta_lead_ads', 'google_lead_ads', 'mercadopago', 'cron_growth_ads_pacing', 'system')),
  payload JSONB NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 1,
  last_error TEXT,
  diagnostic_tag TEXT,
  stack_trace TEXT,
  error_signature TEXT,
  severity TEXT CHECK (severity IN ('P0', 'P1', 'P2')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'retried', 'abandoned', 'failed_permanent')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.system_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  severity TEXT NOT NULL CHECK (severity IN ('P0', 'P1', 'P2')),
  component TEXT NOT NULL,
  error_signature TEXT NOT NULL,
  stack_trace TEXT,
  root_cause TEXT NOT NULL,
  suggested_fix TEXT NOT NULL,
  auto_healed BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'auto_healed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.ad_performance_learnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  utm_source TEXT NOT NULL,
  hook_type TEXT NOT NULL,
  headline_used TEXT NOT NULL,
  description_used TEXT,
  keywords TEXT[] NOT NULL DEFAULT '{}'::text[],
  hooks TEXT[] NOT NULL DEFAULT '{}'::text[],
  ctr_percent NUMERIC NOT NULL DEFAULT 0,
  cpl_amount NUMERIC NOT NULL DEFAULT 0,
  conversion_to_booking_rate NUMERIC NOT NULL DEFAULT 0,
  is_winning_variation BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.pix_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  lead_phone TEXT NOT NULL,
  payment_id TEXT UNIQUE NOT NULL,
  gateway TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'expired', 'cancelled')),
  pix_copia_e_cola TEXT NOT NULL,
  qr_code_base64 TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  accepted_terms_at TIMESTAMPTZ,
  accepted_terms_version TEXT,
  accepted_ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.broadcast_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'processing', 'simulated', 'completed', 'failed', 'paused')),
  template_text TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ,
  total_contacts INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  delay_seconds INTEGER NOT NULL DEFAULT 3,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.broadcast_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.broadcast_campaigns(id) ON DELETE CASCADE,
  phone_number TEXT NOT NULL,
  variables_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'simulated', 'sent', 'failed')),
  error_message TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;
REVOKE ALL ON SCHEMA private FROM anon;

CREATE OR REPLACE FUNCTION private.is_admin(user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN COALESCE((SELECT role = 'admin' FROM public.user_profiles WHERE id = user_id), false);
END;
$$;

CREATE OR REPLACE FUNCTION private.get_user_client_id(user_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN (SELECT client_id FROM public.user_profiles WHERE id = user_id);
END;
$$;

CREATE OR REPLACE FUNCTION private.restrict_client_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.active_tier IS DISTINCT FROM NEW.active_tier OR OLD.slug IS DISTINCT FROM NEW.slug THEN
    IF auth.uid() IS NOT NULL AND NOT private.is_admin(auth.uid()) THEN
      RAISE EXCEPTION 'Only administrators can change active_tier or slug';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION private.restrict_client_update() FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE TRIGGER trg_restrict_client_update
  BEFORE UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION private.restrict_client_update();

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.instagram_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.landing_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faq_base ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.failed_webhooks_dlq ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_performance_learnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pix_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.broadcast_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.broadcast_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow users to read their own profile" ON public.user_profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Allow owners to read their client" ON public.clients
  FOR SELECT TO authenticated USING (id = private.get_user_client_id(auth.uid()));
CREATE POLICY "Allow owners to update their client" ON public.clients
  FOR UPDATE TO authenticated USING (id = private.get_user_client_id(auth.uid()));
CREATE POLICY "Allow owners all access to calendar_events" ON public.calendar_events
  FOR ALL TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
CREATE POLICY "Allow owners all access to instagram_posts" ON public.instagram_posts
  FOR ALL TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
CREATE POLICY "Allow owners all access to landing_pages" ON public.landing_pages
  FOR ALL TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
CREATE POLICY "Allow owners all access to chat_sessions" ON public.chat_sessions
  FOR ALL TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
CREATE POLICY "Allow owners all access to faq_base" ON public.faq_base
  FOR ALL TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
CREATE POLICY "Allow owners all access to pix_transactions" ON public.pix_transactions
  FOR ALL TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
CREATE POLICY "Allow owners all access to broadcast_campaigns" ON public.broadcast_campaigns
  FOR ALL TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
CREATE POLICY "Allow owners all access to broadcast_items" ON public.broadcast_items
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.broadcast_campaigns campaign
      WHERE campaign.id = broadcast_items.campaign_id
        AND campaign.client_id = private.get_user_client_id(auth.uid())
    )
  );

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, client_id, role) VALUES (new.id, NULL, 'user');
  RETURN new;
END;
$$;

REVOKE EXECUTE ON FUNCTION private.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();

CREATE INDEX IF NOT EXISTS idx_chat_sessions_client_status
  ON public.chat_sessions(client_id, (state->>'status'));
CREATE INDEX IF NOT EXISTS idx_chat_sessions_last_message
  ON public.chat_sessions(client_id, last_message_at DESC);
