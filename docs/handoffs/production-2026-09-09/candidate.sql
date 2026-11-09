-- REVIEW CANDIDATE ONLY. Target: <SUPABASE_PROD_PROJECT_REF>. No remote execution by this script.

-- Derived from observed catalog and preserved migrations. No business row updates or deletes.

-- Requires reviewed comparison, backup/recovery and data constraint compatibility.

BEGIN;

SET LOCAL lock_timeout = '5s';

SET LOCAL statement_timeout = '60s';

SELECT pg_advisory_xact_lock(hashtextextended('zelo-production-reconciliation-2026-09-09',0));

CREATE SCHEMA IF NOT EXISTS private;

GRANT USAGE ON SCHEMA private TO authenticated, service_role;

REVOKE ALL ON SCHEMA private FROM anon;

CREATE TABLE IF NOT EXISTS public."ad_performance_learnings" (
 "id" uuid DEFAULT gen_random_uuid() NOT NULL,
 "client_id" uuid,
 "utm_source" text NOT NULL,
 "hook_type" text NOT NULL,
 "headline_used" text NOT NULL,
 "description_used" text,
 "keywords" text[] DEFAULT '{}'::text[] NOT NULL,
 "hooks" text[] DEFAULT '{}'::text[] NOT NULL,
 "ctr_percent" numeric DEFAULT 0 NOT NULL,
 "cpl_amount" numeric DEFAULT 0 NOT NULL,
 "conversion_to_booking_rate" numeric DEFAULT 0 NOT NULL,
 "is_winning_variation" boolean DEFAULT false NOT NULL,
 "created_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public."agent_action_effects" (
 "id" uuid DEFAULT gen_random_uuid() NOT NULL,
 "client_id" uuid NOT NULL,
 "action_key" text NOT NULL,
 "action_type" text NOT NULL,
 "status" text DEFAULT 'processing'::text NOT NULL,
 "last_error" text,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public."calendar_events" ADD COLUMN IF NOT EXISTS "reminder_sent_24h" boolean DEFAULT false NOT NULL;

ALTER TABLE public."calendar_events" ADD COLUMN IF NOT EXISTS "reminder_sent_2h" boolean DEFAULT false NOT NULL;

ALTER TABLE public."chat_sessions" ADD COLUMN IF NOT EXISTS "channel" text DEFAULT 'whatsapp'::text NOT NULL;

ALTER TABLE public."chat_sessions" ADD COLUMN IF NOT EXISTS "score_label" text;

ALTER TABLE public."chat_sessions" ADD COLUMN IF NOT EXISTS "lead_profile_summary" jsonb DEFAULT '{}'::jsonb;

ALTER TABLE public."chat_sessions" ADD COLUMN IF NOT EXISTS "utm_source" text;

ALTER TABLE public."chat_sessions" ADD COLUMN IF NOT EXISTS "utm_medium" text;

ALTER TABLE public."chat_sessions" ADD COLUMN IF NOT EXISTS "utm_campaign" text;

ALTER TABLE public."chat_sessions" ADD COLUMN IF NOT EXISTS "fbclid" text;

ALTER TABLE public."chat_sessions" ADD COLUMN IF NOT EXISTS "gclid" text;

ALTER TABLE public."chat_sessions" ADD COLUMN IF NOT EXISTS "opted_out" boolean DEFAULT false NOT NULL;

ALTER TABLE public."clients" ADD COLUMN IF NOT EXISTS "has_traffic_addon" boolean DEFAULT false NOT NULL;

ALTER TABLE public."clients" ADD COLUMN IF NOT EXISTS "external_lp_url" text;

ALTER TABLE public."clients" ADD COLUMN IF NOT EXISTS "has_whatsapp_bot" boolean DEFAULT true NOT NULL;

ALTER TABLE public."clients" ADD COLUMN IF NOT EXISTS "locale" text DEFAULT 'pt-BR'::text NOT NULL;

ALTER TABLE public."clients" ADD COLUMN IF NOT EXISTS "timezone" text DEFAULT 'America/Sao_Paulo'::text NOT NULL;

ALTER TABLE public."clients" ADD COLUMN IF NOT EXISTS "currency_symbol" text DEFAULT 'R$'::text NOT NULL;

ALTER TABLE public."clients" ADD COLUMN IF NOT EXISTS "currency_code" text DEFAULT 'BRL'::text NOT NULL;

ALTER TABLE public."clients" ADD COLUMN IF NOT EXISTS "payment_gateway" text DEFAULT 'none'::text NOT NULL;

ALTER TABLE public."clients" ADD COLUMN IF NOT EXISTS "gateway_api_key" text;

ALTER TABLE public."clients" ADD COLUMN IF NOT EXISTS "pix_expiration_minutes" integer DEFAULT 30 NOT NULL;

ALTER TABLE public."clients" ADD COLUMN IF NOT EXISTS "last_pacing_adjustment_at" timestamp with time zone;

ALTER TABLE public."failed_webhooks_dlq" ADD COLUMN IF NOT EXISTS "diagnostic_tag" text;

ALTER TABLE public."failed_webhooks_dlq" ADD COLUMN IF NOT EXISTS "stack_trace" text;

ALTER TABLE public."failed_webhooks_dlq" ADD COLUMN IF NOT EXISTS "error_signature" text;

ALTER TABLE public."failed_webhooks_dlq" ADD COLUMN IF NOT EXISTS "severity" text;

ALTER TABLE public."faq_base" ADD COLUMN IF NOT EXISTS "source_candidate_id" uuid;

CREATE TABLE IF NOT EXISTS public."financial_audits" (
 "id" uuid DEFAULT gen_random_uuid() NOT NULL,
 "client_id" uuid NOT NULL,
 "event_type" text NOT NULL,
 "amount" numeric NOT NULL,
 "currency" text DEFAULT 'BRL'::text NOT NULL,
 "invoice_number" text,
 "tax_status" text DEFAULT 'pending'::text NOT NULL,
 "dunning_stage" integer DEFAULT 0 NOT NULL,
 "created_at" timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public."inbound_webhook_events" (
 "id" uuid DEFAULT gen_random_uuid() NOT NULL,
 "provider" text NOT NULL,
 "client_id" uuid NOT NULL,
 "event_key" text NOT NULL,
 "status" text DEFAULT 'processing'::text NOT NULL,
 "last_error" text,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public."landing_pages" ADD COLUMN IF NOT EXISTS "claim_review_status" text DEFAULT 'pending'::text NOT NULL;

ALTER TABLE public."landing_pages" ADD COLUMN IF NOT EXISTS "claim_evidence" jsonb DEFAULT '{}'::jsonb NOT NULL;

ALTER TABLE public."landing_pages" ADD COLUMN IF NOT EXISTS "claim_reviewed_by" uuid;

ALTER TABLE public."landing_pages" ADD COLUMN IF NOT EXISTS "claim_reviewed_at" timestamp with time zone;

CREATE TABLE IF NOT EXISTS public."memory_review_queue" (
 "id" uuid DEFAULT gen_random_uuid() NOT NULL,
 "client_id" uuid NOT NULL,
 "candidate_type" text NOT NULL,
 "source" text NOT NULL,
 "content" jsonb NOT NULL,
 "candidate_hash" text NOT NULL,
 "status" text DEFAULT 'pending'::text NOT NULL,
 "provenance" jsonb DEFAULT '{}'::jsonb NOT NULL,
 "reviewed_by" uuid,
 "reviewed_at" timestamp with time zone,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."outbound_delivery_effects" (
 "id" uuid DEFAULT gen_random_uuid() NOT NULL,
 "client_id" uuid NOT NULL,
 "effect_key" text NOT NULL,
 "effect_type" text NOT NULL,
 "object_id" text NOT NULL,
 "channel" text NOT NULL,
 "status" text DEFAULT 'processing'::text NOT NULL,
 "last_error" text,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."payment_checkout_intents" (
 "id" uuid DEFAULT gen_random_uuid() NOT NULL,
 "client_id" uuid NOT NULL,
 "plan_tier" text NOT NULL,
 "expected_amount" numeric(14,2) NOT NULL,
 "currency" text NOT NULL,
 "selected_addons" text[] DEFAULT '{}'::text[] NOT NULL,
 "status" text DEFAULT 'initiated'::text NOT NULL,
 "provider_preference_id" text,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."payment_webhook_events" (
 "id" uuid DEFAULT gen_random_uuid() NOT NULL,
 "provider" text NOT NULL,
 "event_key" text NOT NULL,
 "resource_id" text NOT NULL,
 "client_id" uuid NOT NULL,
 "request_id" text NOT NULL,
 "status" text DEFAULT 'processing'::text NOT NULL,
 "last_error" text,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public."privacy_requests" (
 "id" uuid DEFAULT gen_random_uuid() NOT NULL,
 "client_id" uuid NOT NULL,
 "request_key" text NOT NULL,
 "request_type" text NOT NULL,
 "status" text NOT NULL,
 "results" jsonb DEFAULT '{}'::jsonb NOT NULL,
 "requested_by" uuid,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public."user_profiles" ADD COLUMN IF NOT EXISTS "accepted_terms_at" timestamp with time zone;

ALTER TABLE public."user_profiles" ADD COLUMN IF NOT EXISTS "accepted_terms_version" text;

ALTER TABLE public."user_profiles" ADD COLUMN IF NOT EXISTS "accepted_ip" text;

CREATE OR REPLACE FUNCTION private.get_user_client_id(user_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN (SELECT client_id FROM public.user_profiles WHERE id = user_id);
END;
$function$;

CREATE OR REPLACE FUNCTION private.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.user_profiles (id, client_id, role) VALUES (new.id, NULL, 'user');
  RETURN new;
END;
$function$;

CREATE OR REPLACE FUNCTION private.is_admin(user_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN COALESCE((SELECT role = 'admin' FROM public.user_profiles WHERE id = user_id), false);
END;
$function$;

CREATE OR REPLACE FUNCTION private.restrict_client_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF OLD.active_tier IS DISTINCT FROM NEW.active_tier OR OLD.slug IS DISTINCT FROM NEW.slug THEN
    IF auth.uid() IS NOT NULL AND NOT private.is_admin(auth.uid()) THEN
      RAISE EXCEPTION 'Only administrators can change active_tier or slug';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION private.handle_new_user(), private.restrict_client_update() FROM PUBLIC, anon, authenticated;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_performance_learnings'::regclass AND conname='ad_performance_learnings_pkey') THEN ALTER TABLE public."ad_performance_learnings" ADD CONSTRAINT "ad_performance_learnings_pkey" PRIMARY KEY (id); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.agent_action_effects'::regclass AND conname='agent_action_effects_pkey') THEN ALTER TABLE public."agent_action_effects" ADD CONSTRAINT "agent_action_effects_pkey" PRIMARY KEY (id); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.financial_audits'::regclass AND conname='financial_audits_pkey') THEN ALTER TABLE public."financial_audits" ADD CONSTRAINT "financial_audits_pkey" PRIMARY KEY (id); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.inbound_webhook_events'::regclass AND conname='inbound_webhook_events_pkey') THEN ALTER TABLE public."inbound_webhook_events" ADD CONSTRAINT "inbound_webhook_events_pkey" PRIMARY KEY (id); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_pkey') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_pkey" PRIMARY KEY (id); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.outbound_delivery_effects'::regclass AND conname='outbound_delivery_effects_pkey') THEN ALTER TABLE public."outbound_delivery_effects" ADD CONSTRAINT "outbound_delivery_effects_pkey" PRIMARY KEY (id); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_pkey') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_pkey" PRIMARY KEY (id); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_webhook_events'::regclass AND conname='payment_webhook_events_pkey') THEN ALTER TABLE public."payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_pkey" PRIMARY KEY (id); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.privacy_requests'::regclass AND conname='privacy_requests_pkey') THEN ALTER TABLE public."privacy_requests" ADD CONSTRAINT "privacy_requests_pkey" PRIMARY KEY (id); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.agent_action_effects'::regclass AND conname='agent_action_effects_client_id_action_key_key') THEN ALTER TABLE public."agent_action_effects" ADD CONSTRAINT "agent_action_effects_client_id_action_key_key" UNIQUE (client_id, action_key); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.chat_sessions'::regclass AND conname='chat_sessions_client_id_lead_phone_channel_key') THEN ALTER TABLE public."chat_sessions" ADD CONSTRAINT "chat_sessions_client_id_lead_phone_channel_key" UNIQUE (client_id, lead_phone, channel); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.inbound_webhook_events'::regclass AND conname='inbound_webhook_events_provider_client_id_event_key_key') THEN ALTER TABLE public."inbound_webhook_events" ADD CONSTRAINT "inbound_webhook_events_provider_client_id_event_key_key" UNIQUE (provider, client_id, event_key); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_client_id_candidate_type_candidate_hash_key') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_client_id_candidate_type_candidate_hash_key" UNIQUE (client_id, candidate_type, candidate_hash); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.outbound_delivery_effects'::regclass AND conname='outbound_delivery_effects_client_id_effect_key_key') THEN ALTER TABLE public."outbound_delivery_effects" ADD CONSTRAINT "outbound_delivery_effects_client_id_effect_key_key" UNIQUE (client_id, effect_key); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_webhook_events'::regclass AND conname='payment_webhook_events_provider_event_key_key') THEN ALTER TABLE public."payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_provider_event_key_key" UNIQUE (provider, event_key); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.privacy_requests'::regclass AND conname='privacy_requests_client_id_request_key_key') THEN ALTER TABLE public."privacy_requests" ADD CONSTRAINT "privacy_requests_client_id_request_key_key" UNIQUE (client_id, request_key); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_budget_pacing_history'::regclass AND conname='ad_budget_pacing_history_bayesian_factor_not_null') THEN ALTER TABLE public."ad_budget_pacing_history" ADD CONSTRAINT "ad_budget_pacing_history_bayesian_factor_not_null" NOT NULL bayesian_factor; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_budget_pacing_history'::regclass AND conname='ad_budget_pacing_history_channel_not_null') THEN ALTER TABLE public."ad_budget_pacing_history" ADD CONSTRAINT "ad_budget_pacing_history_channel_not_null" NOT NULL channel; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_budget_pacing_history'::regclass AND conname='ad_budget_pacing_history_client_id_not_null') THEN ALTER TABLE public."ad_budget_pacing_history" ADD CONSTRAINT "ad_budget_pacing_history_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_budget_pacing_history'::regclass AND conname='ad_budget_pacing_history_created_at_not_null') THEN ALTER TABLE public."ad_budget_pacing_history" ADD CONSTRAINT "ad_budget_pacing_history_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_budget_pacing_history'::regclass AND conname='ad_budget_pacing_history_efficiency_score_not_null') THEN ALTER TABLE public."ad_budget_pacing_history" ADD CONSTRAINT "ad_budget_pacing_history_efficiency_score_not_null" NOT NULL efficiency_score; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_budget_pacing_history'::regclass AND conname='ad_budget_pacing_history_id_not_null') THEN ALTER TABLE public."ad_budget_pacing_history" ADD CONSTRAINT "ad_budget_pacing_history_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_budget_pacing_history'::regclass AND conname='ad_budget_pacing_history_new_share_not_null') THEN ALTER TABLE public."ad_budget_pacing_history" ADD CONSTRAINT "ad_budget_pacing_history_new_share_not_null" NOT NULL new_share; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_budget_pacing_history'::regclass AND conname='ad_budget_pacing_history_pacing_applied_not_null') THEN ALTER TABLE public."ad_budget_pacing_history" ADD CONSTRAINT "ad_budget_pacing_history_pacing_applied_not_null" NOT NULL pacing_applied; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_budget_pacing_history'::regclass AND conname='ad_budget_pacing_history_previous_share_not_null') THEN ALTER TABLE public."ad_budget_pacing_history" ADD CONSTRAINT "ad_budget_pacing_history_previous_share_not_null" NOT NULL previous_share; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_performance_learnings'::regclass AND conname='ad_performance_learnings_conversion_to_booking_rate_not_null') THEN ALTER TABLE public."ad_performance_learnings" ADD CONSTRAINT "ad_performance_learnings_conversion_to_booking_rate_not_null" NOT NULL conversion_to_booking_rate; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_performance_learnings'::regclass AND conname='ad_performance_learnings_cpl_amount_not_null') THEN ALTER TABLE public."ad_performance_learnings" ADD CONSTRAINT "ad_performance_learnings_cpl_amount_not_null" NOT NULL cpl_amount; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_performance_learnings'::regclass AND conname='ad_performance_learnings_created_at_not_null') THEN ALTER TABLE public."ad_performance_learnings" ADD CONSTRAINT "ad_performance_learnings_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_performance_learnings'::regclass AND conname='ad_performance_learnings_ctr_percent_not_null') THEN ALTER TABLE public."ad_performance_learnings" ADD CONSTRAINT "ad_performance_learnings_ctr_percent_not_null" NOT NULL ctr_percent; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_performance_learnings'::regclass AND conname='ad_performance_learnings_headline_used_not_null') THEN ALTER TABLE public."ad_performance_learnings" ADD CONSTRAINT "ad_performance_learnings_headline_used_not_null" NOT NULL headline_used; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_performance_learnings'::regclass AND conname='ad_performance_learnings_hook_type_not_null') THEN ALTER TABLE public."ad_performance_learnings" ADD CONSTRAINT "ad_performance_learnings_hook_type_not_null" NOT NULL hook_type; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_performance_learnings'::regclass AND conname='ad_performance_learnings_hooks_not_null') THEN ALTER TABLE public."ad_performance_learnings" ADD CONSTRAINT "ad_performance_learnings_hooks_not_null" NOT NULL hooks; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_performance_learnings'::regclass AND conname='ad_performance_learnings_id_not_null') THEN ALTER TABLE public."ad_performance_learnings" ADD CONSTRAINT "ad_performance_learnings_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_performance_learnings'::regclass AND conname='ad_performance_learnings_is_winning_variation_not_null') THEN ALTER TABLE public."ad_performance_learnings" ADD CONSTRAINT "ad_performance_learnings_is_winning_variation_not_null" NOT NULL is_winning_variation; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_performance_learnings'::regclass AND conname='ad_performance_learnings_keywords_not_null') THEN ALTER TABLE public."ad_performance_learnings" ADD CONSTRAINT "ad_performance_learnings_keywords_not_null" NOT NULL keywords; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_performance_learnings'::regclass AND conname='ad_performance_learnings_utm_source_not_null') THEN ALTER TABLE public."ad_performance_learnings" ADD CONSTRAINT "ad_performance_learnings_utm_source_not_null" NOT NULL utm_source; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.agent_action_effects'::regclass AND conname='agent_action_effects_action_key_not_null') THEN ALTER TABLE public."agent_action_effects" ADD CONSTRAINT "agent_action_effects_action_key_not_null" NOT NULL action_key; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.agent_action_effects'::regclass AND conname='agent_action_effects_action_type_check') THEN ALTER TABLE public."agent_action_effects" ADD CONSTRAINT "agent_action_effects_action_type_check" CHECK ((action_type = ANY (ARRAY['create_booking'::text, 'reschedule_booking'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.agent_action_effects'::regclass AND conname='agent_action_effects_action_type_not_null') THEN ALTER TABLE public."agent_action_effects" ADD CONSTRAINT "agent_action_effects_action_type_not_null" NOT NULL action_type; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.agent_action_effects'::regclass AND conname='agent_action_effects_client_id_not_null') THEN ALTER TABLE public."agent_action_effects" ADD CONSTRAINT "agent_action_effects_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.agent_action_effects'::regclass AND conname='agent_action_effects_created_at_not_null') THEN ALTER TABLE public."agent_action_effects" ADD CONSTRAINT "agent_action_effects_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.agent_action_effects'::regclass AND conname='agent_action_effects_id_not_null') THEN ALTER TABLE public."agent_action_effects" ADD CONSTRAINT "agent_action_effects_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.agent_action_effects'::regclass AND conname='agent_action_effects_status_check') THEN ALTER TABLE public."agent_action_effects" ADD CONSTRAINT "agent_action_effects_status_check" CHECK ((status = ANY (ARRAY['processing'::text, 'simulated'::text, 'completed'::text, 'failed'::text, 'manual_review'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.agent_action_effects'::regclass AND conname='agent_action_effects_status_not_null') THEN ALTER TABLE public."agent_action_effects" ADD CONSTRAINT "agent_action_effects_status_not_null" NOT NULL status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.agent_action_effects'::regclass AND conname='agent_action_effects_updated_at_not_null') THEN ALTER TABLE public."agent_action_effects" ADD CONSTRAINT "agent_action_effects_updated_at_not_null" NOT NULL updated_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_campaigns'::regclass AND conname='broadcast_campaigns_client_id_not_null') THEN ALTER TABLE public."broadcast_campaigns" ADD CONSTRAINT "broadcast_campaigns_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_campaigns'::regclass AND conname='broadcast_campaigns_created_at_not_null') THEN ALTER TABLE public."broadcast_campaigns" ADD CONSTRAINT "broadcast_campaigns_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_campaigns'::regclass AND conname='broadcast_campaigns_delay_seconds_not_null') THEN ALTER TABLE public."broadcast_campaigns" ADD CONSTRAINT "broadcast_campaigns_delay_seconds_not_null" NOT NULL delay_seconds; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_campaigns'::regclass AND conname='broadcast_campaigns_failed_count_not_null') THEN ALTER TABLE public."broadcast_campaigns" ADD CONSTRAINT "broadcast_campaigns_failed_count_not_null" NOT NULL failed_count; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_campaigns'::regclass AND conname='broadcast_campaigns_id_not_null') THEN ALTER TABLE public."broadcast_campaigns" ADD CONSTRAINT "broadcast_campaigns_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_campaigns'::regclass AND conname='broadcast_campaigns_name_not_null') THEN ALTER TABLE public."broadcast_campaigns" ADD CONSTRAINT "broadcast_campaigns_name_not_null" NOT NULL name; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_campaigns'::regclass AND conname='broadcast_campaigns_sent_count_not_null') THEN ALTER TABLE public."broadcast_campaigns" ADD CONSTRAINT "broadcast_campaigns_sent_count_not_null" NOT NULL sent_count; END IF; END $zelo$;

ALTER TABLE public."broadcast_campaigns" DROP CONSTRAINT IF EXISTS "broadcast_campaigns_status_check";

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_campaigns'::regclass AND conname='broadcast_campaigns_status_check') THEN ALTER TABLE public."broadcast_campaigns" ADD CONSTRAINT "broadcast_campaigns_status_check" CHECK ((status = ANY (ARRAY['draft'::text, 'scheduled'::text, 'processing'::text, 'simulated'::text, 'completed'::text, 'failed'::text, 'paused'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_campaigns'::regclass AND conname='broadcast_campaigns_status_not_null') THEN ALTER TABLE public."broadcast_campaigns" ADD CONSTRAINT "broadcast_campaigns_status_not_null" NOT NULL status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_campaigns'::regclass AND conname='broadcast_campaigns_template_text_not_null') THEN ALTER TABLE public."broadcast_campaigns" ADD CONSTRAINT "broadcast_campaigns_template_text_not_null" NOT NULL template_text; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_campaigns'::regclass AND conname='broadcast_campaigns_total_contacts_not_null') THEN ALTER TABLE public."broadcast_campaigns" ADD CONSTRAINT "broadcast_campaigns_total_contacts_not_null" NOT NULL total_contacts; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_items'::regclass AND conname='broadcast_items_campaign_id_not_null') THEN ALTER TABLE public."broadcast_items" ADD CONSTRAINT "broadcast_items_campaign_id_not_null" NOT NULL campaign_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_items'::regclass AND conname='broadcast_items_created_at_not_null') THEN ALTER TABLE public."broadcast_items" ADD CONSTRAINT "broadcast_items_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_items'::regclass AND conname='broadcast_items_id_not_null') THEN ALTER TABLE public."broadcast_items" ADD CONSTRAINT "broadcast_items_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_items'::regclass AND conname='broadcast_items_phone_number_not_null') THEN ALTER TABLE public."broadcast_items" ADD CONSTRAINT "broadcast_items_phone_number_not_null" NOT NULL phone_number; END IF; END $zelo$;

ALTER TABLE public."broadcast_items" DROP CONSTRAINT IF EXISTS "broadcast_items_status_check";

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_items'::regclass AND conname='broadcast_items_status_check') THEN ALTER TABLE public."broadcast_items" ADD CONSTRAINT "broadcast_items_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'simulated'::text, 'sent'::text, 'failed'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_items'::regclass AND conname='broadcast_items_status_not_null') THEN ALTER TABLE public."broadcast_items" ADD CONSTRAINT "broadcast_items_status_not_null" NOT NULL status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.broadcast_items'::regclass AND conname='broadcast_items_variables_json_not_null') THEN ALTER TABLE public."broadcast_items" ADD CONSTRAINT "broadcast_items_variables_json_not_null" NOT NULL variables_json; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.calendar_events'::regclass AND conname='calendar_events_client_id_not_null') THEN ALTER TABLE public."calendar_events" ADD CONSTRAINT "calendar_events_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.calendar_events'::regclass AND conname='calendar_events_created_at_not_null') THEN ALTER TABLE public."calendar_events" ADD CONSTRAINT "calendar_events_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.calendar_events'::regclass AND conname='calendar_events_end_time_not_null') THEN ALTER TABLE public."calendar_events" ADD CONSTRAINT "calendar_events_end_time_not_null" NOT NULL end_time; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.calendar_events'::regclass AND conname='calendar_events_id_not_null') THEN ALTER TABLE public."calendar_events" ADD CONSTRAINT "calendar_events_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.calendar_events'::regclass AND conname='calendar_events_is_recovered_not_null') THEN ALTER TABLE public."calendar_events" ADD CONSTRAINT "calendar_events_is_recovered_not_null" NOT NULL is_recovered; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.calendar_events'::regclass AND conname='calendar_events_lead_name_not_null') THEN ALTER TABLE public."calendar_events" ADD CONSTRAINT "calendar_events_lead_name_not_null" NOT NULL lead_name; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.calendar_events'::regclass AND conname='calendar_events_reminder_sent_24h_not_null') THEN ALTER TABLE public."calendar_events" ADD CONSTRAINT "calendar_events_reminder_sent_24h_not_null" NOT NULL reminder_sent_24h; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.calendar_events'::regclass AND conname='calendar_events_reminder_sent_2h_not_null') THEN ALTER TABLE public."calendar_events" ADD CONSTRAINT "calendar_events_reminder_sent_2h_not_null" NOT NULL reminder_sent_2h; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.calendar_events'::regclass AND conname='calendar_events_start_time_not_null') THEN ALTER TABLE public."calendar_events" ADD CONSTRAINT "calendar_events_start_time_not_null" NOT NULL start_time; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.calendar_events'::regclass AND conname='calendar_events_status_not_null') THEN ALTER TABLE public."calendar_events" ADD CONSTRAINT "calendar_events_status_not_null" NOT NULL status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.chat_sessions'::regclass AND conname='chat_sessions_channel_not_null') THEN ALTER TABLE public."chat_sessions" ADD CONSTRAINT "chat_sessions_channel_not_null" NOT NULL channel; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.chat_sessions'::regclass AND conname='chat_sessions_client_id_not_null') THEN ALTER TABLE public."chat_sessions" ADD CONSTRAINT "chat_sessions_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.chat_sessions'::regclass AND conname='chat_sessions_followup_count_not_null') THEN ALTER TABLE public."chat_sessions" ADD CONSTRAINT "chat_sessions_followup_count_not_null" NOT NULL followup_count; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.chat_sessions'::regclass AND conname='chat_sessions_followup_status_not_null') THEN ALTER TABLE public."chat_sessions" ADD CONSTRAINT "chat_sessions_followup_status_not_null" NOT NULL followup_status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.chat_sessions'::regclass AND conname='chat_sessions_history_not_null') THEN ALTER TABLE public."chat_sessions" ADD CONSTRAINT "chat_sessions_history_not_null" NOT NULL history; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.chat_sessions'::regclass AND conname='chat_sessions_id_not_null') THEN ALTER TABLE public."chat_sessions" ADD CONSTRAINT "chat_sessions_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.chat_sessions'::regclass AND conname='chat_sessions_last_interaction_by_not_null') THEN ALTER TABLE public."chat_sessions" ADD CONSTRAINT "chat_sessions_last_interaction_by_not_null" NOT NULL last_interaction_by; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.chat_sessions'::regclass AND conname='chat_sessions_last_message_at_not_null') THEN ALTER TABLE public."chat_sessions" ADD CONSTRAINT "chat_sessions_last_message_at_not_null" NOT NULL last_message_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.chat_sessions'::regclass AND conname='chat_sessions_lead_phone_not_null') THEN ALTER TABLE public."chat_sessions" ADD CONSTRAINT "chat_sessions_lead_phone_not_null" NOT NULL lead_phone; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.chat_sessions'::regclass AND conname='chat_sessions_opted_out_not_null') THEN ALTER TABLE public."chat_sessions" ADD CONSTRAINT "chat_sessions_opted_out_not_null" NOT NULL opted_out; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.chat_sessions'::regclass AND conname='chat_sessions_score_label_check') THEN ALTER TABLE public."chat_sessions" ADD CONSTRAINT "chat_sessions_score_label_check" CHECK ((score_label = ANY (ARRAY['frio'::text, 'morno'::text, 'quente'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.chat_sessions'::regclass AND conname='chat_sessions_state_not_null') THEN ALTER TABLE public."chat_sessions" ADD CONSTRAINT "chat_sessions_state_not_null" NOT NULL state; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.chat_sessions'::regclass AND conname='chat_sessions_updated_at_not_null') THEN ALTER TABLE public."chat_sessions" ADD CONSTRAINT "chat_sessions_updated_at_not_null" NOT NULL updated_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_active_tier_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_active_tier_not_null" NOT NULL active_tier; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_brand_identity_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_brand_identity_not_null" NOT NULL brand_identity; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_created_at_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_currency_code_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_currency_code_not_null" NOT NULL currency_code; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_currency_symbol_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_currency_symbol_not_null" NOT NULL currency_symbol; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_feedback_rules_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_feedback_rules_not_null" NOT NULL feedback_rules; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_financial_params_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_financial_params_not_null" NOT NULL financial_params; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_has_lp_addon_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_has_lp_addon_not_null" NOT NULL has_lp_addon; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_has_traffic_addon_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_has_traffic_addon_not_null" NOT NULL has_traffic_addon; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_has_whatsapp_bot_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_has_whatsapp_bot_not_null" NOT NULL has_whatsapp_bot; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_id_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_locale_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_locale_not_null" NOT NULL locale; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_name_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_name_not_null" NOT NULL name; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_payment_gateway_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_payment_gateway_not_null" NOT NULL payment_gateway; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_pix_expiration_minutes_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_pix_expiration_minutes_not_null" NOT NULL pix_expiration_minutes; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_slug_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_slug_not_null" NOT NULL slug; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_timezone_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_timezone_not_null" NOT NULL timezone; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.clients'::regclass AND conname='clients_weekly_report_enabled_not_null') THEN ALTER TABLE public."clients" ADD CONSTRAINT "clients_weekly_report_enabled_not_null" NOT NULL weekly_report_enabled; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.failed_webhooks_dlq'::regclass AND conname='failed_webhooks_dlq_attempts_not_null') THEN ALTER TABLE public."failed_webhooks_dlq" ADD CONSTRAINT "failed_webhooks_dlq_attempts_not_null" NOT NULL attempts; END IF; END $zelo$;

ALTER TABLE public."failed_webhooks_dlq" DROP CONSTRAINT IF EXISTS "failed_webhooks_dlq_channel_check";

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.failed_webhooks_dlq'::regclass AND conname='failed_webhooks_dlq_channel_check') THEN ALTER TABLE public."failed_webhooks_dlq" ADD CONSTRAINT "failed_webhooks_dlq_channel_check" CHECK ((channel = ANY (ARRAY['whatsapp'::text, 'instagram'::text, 'meta_lead_ads'::text, 'google_lead_ads'::text, 'mercadopago'::text, 'cron_growth_ads_pacing'::text, 'system'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.failed_webhooks_dlq'::regclass AND conname='failed_webhooks_dlq_channel_not_null') THEN ALTER TABLE public."failed_webhooks_dlq" ADD CONSTRAINT "failed_webhooks_dlq_channel_not_null" NOT NULL channel; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.failed_webhooks_dlq'::regclass AND conname='failed_webhooks_dlq_created_at_not_null') THEN ALTER TABLE public."failed_webhooks_dlq" ADD CONSTRAINT "failed_webhooks_dlq_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.failed_webhooks_dlq'::regclass AND conname='failed_webhooks_dlq_id_not_null') THEN ALTER TABLE public."failed_webhooks_dlq" ADD CONSTRAINT "failed_webhooks_dlq_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.failed_webhooks_dlq'::regclass AND conname='failed_webhooks_dlq_payload_not_null') THEN ALTER TABLE public."failed_webhooks_dlq" ADD CONSTRAINT "failed_webhooks_dlq_payload_not_null" NOT NULL payload; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.failed_webhooks_dlq'::regclass AND conname='failed_webhooks_dlq_severity_check') THEN ALTER TABLE public."failed_webhooks_dlq" ADD CONSTRAINT "failed_webhooks_dlq_severity_check" CHECK ((severity = ANY (ARRAY['P0'::text, 'P1'::text, 'P2'::text]))); END IF; END $zelo$;

ALTER TABLE public."failed_webhooks_dlq" DROP CONSTRAINT IF EXISTS "failed_webhooks_dlq_status_check";

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.failed_webhooks_dlq'::regclass AND conname='failed_webhooks_dlq_status_check') THEN ALTER TABLE public."failed_webhooks_dlq" ADD CONSTRAINT "failed_webhooks_dlq_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'retried'::text, 'abandoned'::text, 'failed_permanent'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.failed_webhooks_dlq'::regclass AND conname='failed_webhooks_dlq_status_not_null') THEN ALTER TABLE public."failed_webhooks_dlq" ADD CONSTRAINT "failed_webhooks_dlq_status_not_null" NOT NULL status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.failed_webhooks_dlq'::regclass AND conname='failed_webhooks_dlq_updated_at_not_null') THEN ALTER TABLE public."failed_webhooks_dlq" ADD CONSTRAINT "failed_webhooks_dlq_updated_at_not_null" NOT NULL updated_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.faq_base'::regclass AND conname='faq_base_answer_not_null') THEN ALTER TABLE public."faq_base" ADD CONSTRAINT "faq_base_answer_not_null" NOT NULL answer; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.faq_base'::regclass AND conname='faq_base_client_id_not_null') THEN ALTER TABLE public."faq_base" ADD CONSTRAINT "faq_base_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.faq_base'::regclass AND conname='faq_base_created_at_not_null') THEN ALTER TABLE public."faq_base" ADD CONSTRAINT "faq_base_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.faq_base'::regclass AND conname='faq_base_id_not_null') THEN ALTER TABLE public."faq_base" ADD CONSTRAINT "faq_base_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.faq_base'::regclass AND conname='faq_base_question_not_null') THEN ALTER TABLE public."faq_base" ADD CONSTRAINT "faq_base_question_not_null" NOT NULL question; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.financial_audits'::regclass AND conname='financial_audits_amount_not_null') THEN ALTER TABLE public."financial_audits" ADD CONSTRAINT "financial_audits_amount_not_null" NOT NULL amount; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.financial_audits'::regclass AND conname='financial_audits_client_id_not_null') THEN ALTER TABLE public."financial_audits" ADD CONSTRAINT "financial_audits_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.financial_audits'::regclass AND conname='financial_audits_created_at_not_null') THEN ALTER TABLE public."financial_audits" ADD CONSTRAINT "financial_audits_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.financial_audits'::regclass AND conname='financial_audits_currency_not_null') THEN ALTER TABLE public."financial_audits" ADD CONSTRAINT "financial_audits_currency_not_null" NOT NULL currency; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.financial_audits'::regclass AND conname='financial_audits_dunning_stage_not_null') THEN ALTER TABLE public."financial_audits" ADD CONSTRAINT "financial_audits_dunning_stage_not_null" NOT NULL dunning_stage; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.financial_audits'::regclass AND conname='financial_audits_event_type_not_null') THEN ALTER TABLE public."financial_audits" ADD CONSTRAINT "financial_audits_event_type_not_null" NOT NULL event_type; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.financial_audits'::regclass AND conname='financial_audits_id_not_null') THEN ALTER TABLE public."financial_audits" ADD CONSTRAINT "financial_audits_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.financial_audits'::regclass AND conname='financial_audits_tax_status_check') THEN ALTER TABLE public."financial_audits" ADD CONSTRAINT "financial_audits_tax_status_check" CHECK ((tax_status = ANY (ARRAY['pending'::text, 'issued'::text, 'exempt'::text, 'failed'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.financial_audits'::regclass AND conname='financial_audits_tax_status_not_null') THEN ALTER TABLE public."financial_audits" ADD CONSTRAINT "financial_audits_tax_status_not_null" NOT NULL tax_status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.inbound_webhook_events'::regclass AND conname='inbound_webhook_events_client_id_not_null') THEN ALTER TABLE public."inbound_webhook_events" ADD CONSTRAINT "inbound_webhook_events_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.inbound_webhook_events'::regclass AND conname='inbound_webhook_events_created_at_not_null') THEN ALTER TABLE public."inbound_webhook_events" ADD CONSTRAINT "inbound_webhook_events_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.inbound_webhook_events'::regclass AND conname='inbound_webhook_events_event_key_not_null') THEN ALTER TABLE public."inbound_webhook_events" ADD CONSTRAINT "inbound_webhook_events_event_key_not_null" NOT NULL event_key; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.inbound_webhook_events'::regclass AND conname='inbound_webhook_events_id_not_null') THEN ALTER TABLE public."inbound_webhook_events" ADD CONSTRAINT "inbound_webhook_events_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.inbound_webhook_events'::regclass AND conname='inbound_webhook_events_provider_check') THEN ALTER TABLE public."inbound_webhook_events" ADD CONSTRAINT "inbound_webhook_events_provider_check" CHECK ((provider = 'evolution'::text)); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.inbound_webhook_events'::regclass AND conname='inbound_webhook_events_provider_not_null') THEN ALTER TABLE public."inbound_webhook_events" ADD CONSTRAINT "inbound_webhook_events_provider_not_null" NOT NULL provider; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.inbound_webhook_events'::regclass AND conname='inbound_webhook_events_status_check') THEN ALTER TABLE public."inbound_webhook_events" ADD CONSTRAINT "inbound_webhook_events_status_check" CHECK ((status = ANY (ARRAY['processing'::text, 'completed'::text, 'ignored'::text, 'failed'::text, 'manual_review'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.inbound_webhook_events'::regclass AND conname='inbound_webhook_events_status_not_null') THEN ALTER TABLE public."inbound_webhook_events" ADD CONSTRAINT "inbound_webhook_events_status_not_null" NOT NULL status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.inbound_webhook_events'::regclass AND conname='inbound_webhook_events_updated_at_not_null') THEN ALTER TABLE public."inbound_webhook_events" ADD CONSTRAINT "inbound_webhook_events_updated_at_not_null" NOT NULL updated_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.instagram_posts'::regclass AND conname='instagram_posts_client_id_not_null') THEN ALTER TABLE public."instagram_posts" ADD CONSTRAINT "instagram_posts_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.instagram_posts'::regclass AND conname='instagram_posts_content_draft_not_null') THEN ALTER TABLE public."instagram_posts" ADD CONSTRAINT "instagram_posts_content_draft_not_null" NOT NULL content_draft; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.instagram_posts'::regclass AND conname='instagram_posts_created_at_not_null') THEN ALTER TABLE public."instagram_posts" ADD CONSTRAINT "instagram_posts_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.instagram_posts'::regclass AND conname='instagram_posts_id_not_null') THEN ALTER TABLE public."instagram_posts" ADD CONSTRAINT "instagram_posts_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.instagram_posts'::regclass AND conname='instagram_posts_post_type_not_null') THEN ALTER TABLE public."instagram_posts" ADD CONSTRAINT "instagram_posts_post_type_not_null" NOT NULL post_type; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.instagram_posts'::regclass AND conname='instagram_posts_status_not_null') THEN ALTER TABLE public."instagram_posts" ADD CONSTRAINT "instagram_posts_status_not_null" NOT NULL status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.landing_pages'::regclass AND conname='landing_page_approval_requires_evidence') THEN ALTER TABLE public."landing_pages" ADD CONSTRAINT "landing_page_approval_requires_evidence" CHECK (((claim_review_status <> 'approved'::text) OR ((claim_reviewed_by IS NOT NULL) AND (claim_reviewed_at IS NOT NULL) AND (NULLIF(btrim((claim_evidence ->> 'source'::text)), ''::text) IS NOT NULL) AND (NULLIF(btrim((claim_evidence ->> 'period'::text)), ''::text) IS NOT NULL) AND (NULLIF(btrim((claim_evidence ->> 'sample'::text)), ''::text) IS NOT NULL) AND (NULLIF(btrim((claim_evidence ->> 'method'::text)), ''::text) IS NOT NULL) AND (NULLIF(btrim((claim_evidence ->> 'authorization'::text)), ''::text) IS NOT NULL)))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.landing_pages'::regclass AND conname='landing_page_publication_requires_approval') THEN ALTER TABLE public."landing_pages" ADD CONSTRAINT "landing_page_publication_requires_approval" CHECK (((NOT is_published) OR (claim_review_status = 'approved'::text))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.landing_pages'::regclass AND conname='landing_pages_claim_evidence_not_null') THEN ALTER TABLE public."landing_pages" ADD CONSTRAINT "landing_pages_claim_evidence_not_null" NOT NULL claim_evidence; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.landing_pages'::regclass AND conname='landing_pages_claim_review_status_check') THEN ALTER TABLE public."landing_pages" ADD CONSTRAINT "landing_pages_claim_review_status_check" CHECK ((claim_review_status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.landing_pages'::regclass AND conname='landing_pages_claim_review_status_not_null') THEN ALTER TABLE public."landing_pages" ADD CONSTRAINT "landing_pages_claim_review_status_not_null" NOT NULL claim_review_status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.landing_pages'::regclass AND conname='landing_pages_client_id_not_null') THEN ALTER TABLE public."landing_pages" ADD CONSTRAINT "landing_pages_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.landing_pages'::regclass AND conname='landing_pages_cta_destination_not_null') THEN ALTER TABLE public."landing_pages" ADD CONSTRAINT "landing_pages_cta_destination_not_null" NOT NULL cta_destination; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.landing_pages'::regclass AND conname='landing_pages_headline_not_null') THEN ALTER TABLE public."landing_pages" ADD CONSTRAINT "landing_pages_headline_not_null" NOT NULL headline; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.landing_pages'::regclass AND conname='landing_pages_id_not_null') THEN ALTER TABLE public."landing_pages" ADD CONSTRAINT "landing_pages_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.landing_pages'::regclass AND conname='landing_pages_is_published_not_null') THEN ALTER TABLE public."landing_pages" ADD CONSTRAINT "landing_pages_is_published_not_null" NOT NULL is_published; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.landing_pages'::regclass AND conname='landing_pages_sections_not_null') THEN ALTER TABLE public."landing_pages" ADD CONSTRAINT "landing_pages_sections_not_null" NOT NULL sections; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.landing_pages'::regclass AND conname='landing_pages_subheadline_not_null') THEN ALTER TABLE public."landing_pages" ADD CONSTRAINT "landing_pages_subheadline_not_null" NOT NULL subheadline; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.landing_pages'::regclass AND conname='landing_pages_updated_at_not_null') THEN ALTER TABLE public."landing_pages" ADD CONSTRAINT "landing_pages_updated_at_not_null" NOT NULL updated_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_candidate_hash_not_null') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_candidate_hash_not_null" NOT NULL candidate_hash; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_candidate_type_check') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_candidate_type_check" CHECK ((candidate_type = ANY (ARRAY['faq'::text, 'tone_rule'::text, 'brand_identity'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_candidate_type_not_null') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_candidate_type_not_null" NOT NULL candidate_type; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_client_id_not_null') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_content_not_null') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_content_not_null" NOT NULL content; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_created_at_not_null') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_id_not_null') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_provenance_not_null') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_provenance_not_null" NOT NULL provenance; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_source_not_null') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_source_not_null" NOT NULL source; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_status_check') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'blocked'::text, 'approved'::text, 'rejected'::text, 'rolled_back'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_status_not_null') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_status_not_null" NOT NULL status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.outbound_delivery_effects'::regclass AND conname='outbound_delivery_effects_channel_check') THEN ALTER TABLE public."outbound_delivery_effects" ADD CONSTRAINT "outbound_delivery_effects_channel_check" CHECK ((channel = ANY (ARRAY['whatsapp'::text, 'instagram'::text, 'admin'::text, 'fiscal'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.outbound_delivery_effects'::regclass AND conname='outbound_delivery_effects_channel_not_null') THEN ALTER TABLE public."outbound_delivery_effects" ADD CONSTRAINT "outbound_delivery_effects_channel_not_null" NOT NULL channel; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.outbound_delivery_effects'::regclass AND conname='outbound_delivery_effects_client_id_not_null') THEN ALTER TABLE public."outbound_delivery_effects" ADD CONSTRAINT "outbound_delivery_effects_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.outbound_delivery_effects'::regclass AND conname='outbound_delivery_effects_created_at_not_null') THEN ALTER TABLE public."outbound_delivery_effects" ADD CONSTRAINT "outbound_delivery_effects_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.outbound_delivery_effects'::regclass AND conname='outbound_delivery_effects_effect_key_not_null') THEN ALTER TABLE public."outbound_delivery_effects" ADD CONSTRAINT "outbound_delivery_effects_effect_key_not_null" NOT NULL effect_key; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.outbound_delivery_effects'::regclass AND conname='outbound_delivery_effects_effect_type_not_null') THEN ALTER TABLE public."outbound_delivery_effects" ADD CONSTRAINT "outbound_delivery_effects_effect_type_not_null" NOT NULL effect_type; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.outbound_delivery_effects'::regclass AND conname='outbound_delivery_effects_id_not_null') THEN ALTER TABLE public."outbound_delivery_effects" ADD CONSTRAINT "outbound_delivery_effects_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.outbound_delivery_effects'::regclass AND conname='outbound_delivery_effects_object_id_not_null') THEN ALTER TABLE public."outbound_delivery_effects" ADD CONSTRAINT "outbound_delivery_effects_object_id_not_null" NOT NULL object_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.outbound_delivery_effects'::regclass AND conname='outbound_delivery_effects_status_check') THEN ALTER TABLE public."outbound_delivery_effects" ADD CONSTRAINT "outbound_delivery_effects_status_check" CHECK ((status = ANY (ARRAY['processing'::text, 'simulated'::text, 'delivered'::text, 'failed'::text, 'manual_review'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.outbound_delivery_effects'::regclass AND conname='outbound_delivery_effects_status_not_null') THEN ALTER TABLE public."outbound_delivery_effects" ADD CONSTRAINT "outbound_delivery_effects_status_not_null" NOT NULL status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.outbound_delivery_effects'::regclass AND conname='outbound_delivery_effects_updated_at_not_null') THEN ALTER TABLE public."outbound_delivery_effects" ADD CONSTRAINT "outbound_delivery_effects_updated_at_not_null" NOT NULL updated_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_client_id_not_null') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_created_at_not_null') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_currency_check') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_currency_check" CHECK ((currency ~ '^[A-Z]{3}$'::text)); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_currency_not_null') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_currency_not_null" NOT NULL currency; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_expected_amount_check') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_expected_amount_check" CHECK ((expected_amount > (0)::numeric)); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_expected_amount_not_null') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_expected_amount_not_null" NOT NULL expected_amount; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_id_not_null') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_plan_tier_check') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_plan_tier_check" CHECK ((plan_tier = ANY (ARRAY['basic'::text, 'intermediate'::text, 'premium'::text, 'growth_media_ads'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_plan_tier_not_null') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_plan_tier_not_null" NOT NULL plan_tier; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_selected_addons_not_null') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_selected_addons_not_null" NOT NULL selected_addons; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_status_check') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_status_check" CHECK ((status = ANY (ARRAY['initiated'::text, 'simulated'::text, 'preference_created'::text, 'processed'::text, 'failed'::text, 'expired'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_status_not_null') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_status_not_null" NOT NULL status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_updated_at_not_null') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_updated_at_not_null" NOT NULL updated_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_webhook_events'::regclass AND conname='payment_webhook_events_client_id_not_null') THEN ALTER TABLE public."payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_webhook_events'::regclass AND conname='payment_webhook_events_created_at_not_null') THEN ALTER TABLE public."payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_webhook_events'::regclass AND conname='payment_webhook_events_event_key_not_null') THEN ALTER TABLE public."payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_event_key_not_null" NOT NULL event_key; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_webhook_events'::regclass AND conname='payment_webhook_events_id_not_null') THEN ALTER TABLE public."payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_webhook_events'::regclass AND conname='payment_webhook_events_provider_check') THEN ALTER TABLE public."payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_provider_check" CHECK ((provider = 'mercadopago'::text)); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_webhook_events'::regclass AND conname='payment_webhook_events_provider_not_null') THEN ALTER TABLE public."payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_provider_not_null" NOT NULL provider; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_webhook_events'::regclass AND conname='payment_webhook_events_request_id_not_null') THEN ALTER TABLE public."payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_request_id_not_null" NOT NULL request_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_webhook_events'::regclass AND conname='payment_webhook_events_resource_id_not_null') THEN ALTER TABLE public."payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_resource_id_not_null" NOT NULL resource_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_webhook_events'::regclass AND conname='payment_webhook_events_status_check') THEN ALTER TABLE public."payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_status_check" CHECK ((status = ANY (ARRAY['processing'::text, 'completed'::text, 'failed'::text, 'manual_review'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_webhook_events'::regclass AND conname='payment_webhook_events_status_not_null') THEN ALTER TABLE public."payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_status_not_null" NOT NULL status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_webhook_events'::regclass AND conname='payment_webhook_events_updated_at_not_null') THEN ALTER TABLE public."payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_updated_at_not_null" NOT NULL updated_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.pix_transactions'::regclass AND conname='pix_transactions_amount_not_null') THEN ALTER TABLE public."pix_transactions" ADD CONSTRAINT "pix_transactions_amount_not_null" NOT NULL amount; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.pix_transactions'::regclass AND conname='pix_transactions_client_id_not_null') THEN ALTER TABLE public."pix_transactions" ADD CONSTRAINT "pix_transactions_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.pix_transactions'::regclass AND conname='pix_transactions_created_at_not_null') THEN ALTER TABLE public."pix_transactions" ADD CONSTRAINT "pix_transactions_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.pix_transactions'::regclass AND conname='pix_transactions_gateway_not_null') THEN ALTER TABLE public."pix_transactions" ADD CONSTRAINT "pix_transactions_gateway_not_null" NOT NULL gateway; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.pix_transactions'::regclass AND conname='pix_transactions_id_not_null') THEN ALTER TABLE public."pix_transactions" ADD CONSTRAINT "pix_transactions_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.pix_transactions'::regclass AND conname='pix_transactions_lead_phone_not_null') THEN ALTER TABLE public."pix_transactions" ADD CONSTRAINT "pix_transactions_lead_phone_not_null" NOT NULL lead_phone; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.pix_transactions'::regclass AND conname='pix_transactions_payment_id_not_null') THEN ALTER TABLE public."pix_transactions" ADD CONSTRAINT "pix_transactions_payment_id_not_null" NOT NULL payment_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.pix_transactions'::regclass AND conname='pix_transactions_pix_copia_e_cola_not_null') THEN ALTER TABLE public."pix_transactions" ADD CONSTRAINT "pix_transactions_pix_copia_e_cola_not_null" NOT NULL pix_copia_e_cola; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.pix_transactions'::regclass AND conname='pix_transactions_status_not_null') THEN ALTER TABLE public."pix_transactions" ADD CONSTRAINT "pix_transactions_status_not_null" NOT NULL status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.pix_transactions'::regclass AND conname='pix_transactions_updated_at_not_null') THEN ALTER TABLE public."pix_transactions" ADD CONSTRAINT "pix_transactions_updated_at_not_null" NOT NULL updated_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.privacy_requests'::regclass AND conname='privacy_requests_client_id_not_null') THEN ALTER TABLE public."privacy_requests" ADD CONSTRAINT "privacy_requests_client_id_not_null" NOT NULL client_id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.privacy_requests'::regclass AND conname='privacy_requests_created_at_not_null') THEN ALTER TABLE public."privacy_requests" ADD CONSTRAINT "privacy_requests_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.privacy_requests'::regclass AND conname='privacy_requests_id_not_null') THEN ALTER TABLE public."privacy_requests" ADD CONSTRAINT "privacy_requests_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.privacy_requests'::regclass AND conname='privacy_requests_request_key_not_null') THEN ALTER TABLE public."privacy_requests" ADD CONSTRAINT "privacy_requests_request_key_not_null" NOT NULL request_key; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.privacy_requests'::regclass AND conname='privacy_requests_request_type_check') THEN ALTER TABLE public."privacy_requests" ADD CONSTRAINT "privacy_requests_request_type_check" CHECK ((request_type = 'anonymize_lead'::text)); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.privacy_requests'::regclass AND conname='privacy_requests_request_type_not_null') THEN ALTER TABLE public."privacy_requests" ADD CONSTRAINT "privacy_requests_request_type_not_null" NOT NULL request_type; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.privacy_requests'::regclass AND conname='privacy_requests_results_not_null') THEN ALTER TABLE public."privacy_requests" ADD CONSTRAINT "privacy_requests_results_not_null" NOT NULL results; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.privacy_requests'::regclass AND conname='privacy_requests_status_check') THEN ALTER TABLE public."privacy_requests" ADD CONSTRAINT "privacy_requests_status_check" CHECK ((status = ANY (ARRAY['processing'::text, 'completed'::text, 'partial'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.privacy_requests'::regclass AND conname='privacy_requests_status_not_null') THEN ALTER TABLE public."privacy_requests" ADD CONSTRAINT "privacy_requests_status_not_null" NOT NULL status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.privacy_requests'::regclass AND conname='privacy_requests_updated_at_not_null') THEN ALTER TABLE public."privacy_requests" ADD CONSTRAINT "privacy_requests_updated_at_not_null" NOT NULL updated_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.system_incidents'::regclass AND conname='system_incidents_auto_healed_not_null') THEN ALTER TABLE public."system_incidents" ADD CONSTRAINT "system_incidents_auto_healed_not_null" NOT NULL auto_healed; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.system_incidents'::regclass AND conname='system_incidents_component_not_null') THEN ALTER TABLE public."system_incidents" ADD CONSTRAINT "system_incidents_component_not_null" NOT NULL component; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.system_incidents'::regclass AND conname='system_incidents_created_at_not_null') THEN ALTER TABLE public."system_incidents" ADD CONSTRAINT "system_incidents_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.system_incidents'::regclass AND conname='system_incidents_error_signature_not_null') THEN ALTER TABLE public."system_incidents" ADD CONSTRAINT "system_incidents_error_signature_not_null" NOT NULL error_signature; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.system_incidents'::regclass AND conname='system_incidents_id_not_null') THEN ALTER TABLE public."system_incidents" ADD CONSTRAINT "system_incidents_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.system_incidents'::regclass AND conname='system_incidents_root_cause_not_null') THEN ALTER TABLE public."system_incidents" ADD CONSTRAINT "system_incidents_root_cause_not_null" NOT NULL root_cause; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.system_incidents'::regclass AND conname='system_incidents_severity_not_null') THEN ALTER TABLE public."system_incidents" ADD CONSTRAINT "system_incidents_severity_not_null" NOT NULL severity; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.system_incidents'::regclass AND conname='system_incidents_status_not_null') THEN ALTER TABLE public."system_incidents" ADD CONSTRAINT "system_incidents_status_not_null" NOT NULL status; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.system_incidents'::regclass AND conname='system_incidents_suggested_fix_not_null') THEN ALTER TABLE public."system_incidents" ADD CONSTRAINT "system_incidents_suggested_fix_not_null" NOT NULL suggested_fix; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.user_profiles'::regclass AND conname='user_profiles_created_at_not_null') THEN ALTER TABLE public."user_profiles" ADD CONSTRAINT "user_profiles_created_at_not_null" NOT NULL created_at; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.user_profiles'::regclass AND conname='user_profiles_id_not_null') THEN ALTER TABLE public."user_profiles" ADD CONSTRAINT "user_profiles_id_not_null" NOT NULL id; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.user_profiles'::regclass AND conname='user_profiles_role_check') THEN ALTER TABLE public."user_profiles" ADD CONSTRAINT "user_profiles_role_check" CHECK ((role = ANY (ARRAY['user'::text, 'admin'::text]))); END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.user_profiles'::regclass AND conname='user_profiles_role_not_null') THEN ALTER TABLE public."user_profiles" ADD CONSTRAINT "user_profiles_role_not_null" NOT NULL role; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.ad_performance_learnings'::regclass AND conname='ad_performance_learnings_client_id_fkey') THEN ALTER TABLE public."ad_performance_learnings" ADD CONSTRAINT "ad_performance_learnings_client_id_fkey" FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.agent_action_effects'::regclass AND conname='agent_action_effects_client_id_fkey') THEN ALTER TABLE public."agent_action_effects" ADD CONSTRAINT "agent_action_effects_client_id_fkey" FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.faq_base'::regclass AND conname='faq_base_source_candidate_id_fkey') THEN ALTER TABLE public."faq_base" ADD CONSTRAINT "faq_base_source_candidate_id_fkey" FOREIGN KEY (source_candidate_id) REFERENCES memory_review_queue(id) ON DELETE SET NULL; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.financial_audits'::regclass AND conname='financial_audits_client_id_fkey') THEN ALTER TABLE public."financial_audits" ADD CONSTRAINT "financial_audits_client_id_fkey" FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.inbound_webhook_events'::regclass AND conname='inbound_webhook_events_client_id_fkey') THEN ALTER TABLE public."inbound_webhook_events" ADD CONSTRAINT "inbound_webhook_events_client_id_fkey" FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.landing_pages'::regclass AND conname='landing_pages_claim_reviewed_by_fkey') THEN ALTER TABLE public."landing_pages" ADD CONSTRAINT "landing_pages_claim_reviewed_by_fkey" FOREIGN KEY (claim_reviewed_by) REFERENCES auth.users(id) ON DELETE SET NULL; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_client_id_fkey') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_client_id_fkey" FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.memory_review_queue'::regclass AND conname='memory_review_queue_reviewed_by_fkey') THEN ALTER TABLE public."memory_review_queue" ADD CONSTRAINT "memory_review_queue_reviewed_by_fkey" FOREIGN KEY (reviewed_by) REFERENCES auth.users(id) ON DELETE SET NULL; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.outbound_delivery_effects'::regclass AND conname='outbound_delivery_effects_client_id_fkey') THEN ALTER TABLE public."outbound_delivery_effects" ADD CONSTRAINT "outbound_delivery_effects_client_id_fkey" FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_checkout_intents'::regclass AND conname='payment_checkout_intents_client_id_fkey') THEN ALTER TABLE public."payment_checkout_intents" ADD CONSTRAINT "payment_checkout_intents_client_id_fkey" FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payment_webhook_events'::regclass AND conname='payment_webhook_events_client_id_fkey') THEN ALTER TABLE public."payment_webhook_events" ADD CONSTRAINT "payment_webhook_events_client_id_fkey" FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.privacy_requests'::regclass AND conname='privacy_requests_client_id_fkey') THEN ALTER TABLE public."privacy_requests" ADD CONSTRAINT "privacy_requests_client_id_fkey" FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE; END IF; END $zelo$;

DO $zelo$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.privacy_requests'::regclass AND conname='privacy_requests_requested_by_fkey') THEN ALTER TABLE public."privacy_requests" ADD CONSTRAINT "privacy_requests_requested_by_fkey" FOREIGN KEY (requested_by) REFERENCES auth.users(id) ON DELETE SET NULL; END IF; END $zelo$;

ALTER TABLE public.chat_sessions DROP CONSTRAINT IF EXISTS chat_sessions_client_id_lead_phone_key;

CREATE INDEX IF NOT EXISTS idx_pacing_history_client_created ON public.ad_budget_pacing_history USING btree (client_id, created_at);

CREATE INDEX IF NOT EXISTS idx_ad_learnings_client_source ON public.ad_performance_learnings USING btree (client_id, utm_source);

CREATE INDEX IF NOT EXISTS idx_chat_sessions_client_status ON public.chat_sessions USING btree (client_id, ((state ->> 'status'::text)));

CREATE INDEX IF NOT EXISTS idx_chat_sessions_last_message ON public.chat_sessions USING btree (client_id, last_message_at DESC);

CREATE INDEX IF NOT EXISTS idx_dlq_client_id ON public.failed_webhooks_dlq USING btree (client_id);

CREATE INDEX IF NOT EXISTS idx_dlq_status_attempts ON public.failed_webhooks_dlq USING btree (status, attempts, created_at);

CREATE UNIQUE INDEX IF NOT EXISTS faq_base_source_candidate_unique ON public.faq_base USING btree (source_candidate_id) WHERE (source_candidate_id IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_financial_audits_client ON public.financial_audits USING btree (client_id, created_at);

CREATE INDEX IF NOT EXISTS idx_payment_checkout_intents_client_created ON public.payment_checkout_intents USING btree (client_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_client_created ON public.payment_webhook_events USING btree (client_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_incidents_severity_status ON public.system_incidents USING btree (severity, status, created_at);

CREATE INDEX IF NOT EXISTS idx_incidents_signature ON public.system_incidents USING btree (error_signature);

DROP POLICY IF EXISTS "Allow clients access to their ad_budget_pacing_history" ON public."ad_budget_pacing_history";

DROP POLICY IF EXISTS "Allow admins all access to broadcast_campaigns" ON public."broadcast_campaigns";

DROP POLICY IF EXISTS "Allow owners all access to broadcast_campaigns" ON public."broadcast_campaigns";

DROP POLICY IF EXISTS "Allow admins all access to broadcast_items" ON public."broadcast_items";

DROP POLICY IF EXISTS "Allow owners all access to broadcast_items" ON public."broadcast_items";

DROP POLICY IF EXISTS "Allow admins all access to calendar_events" ON public."calendar_events";

DROP POLICY IF EXISTS "Allow owners all access to calendar_events" ON public."calendar_events";

DROP POLICY IF EXISTS "Allow admins all access to chat_sessions" ON public."chat_sessions";

DROP POLICY IF EXISTS "Allow owners all access to chat_sessions" ON public."chat_sessions";

DROP POLICY IF EXISTS "Allow admins all access to clients" ON public."clients";

DROP POLICY IF EXISTS "Allow owners to read their client" ON public."clients";

DROP POLICY IF EXISTS "Allow owners to update their client" ON public."clients";

DROP POLICY IF EXISTS "Allow admins all access to failed_webhooks_dlq" ON public."failed_webhooks_dlq";

DROP POLICY IF EXISTS "Allow owners access to failed_webhooks_dlq" ON public."failed_webhooks_dlq";

DROP POLICY IF EXISTS "Allow admins all access to faq_base" ON public."faq_base";

DROP POLICY IF EXISTS "Allow owners all access to faq_base" ON public."faq_base";

DROP POLICY IF EXISTS "Allow admins all access to instagram_posts" ON public."instagram_posts";

DROP POLICY IF EXISTS "Allow owners all access to instagram_posts" ON public."instagram_posts";

DROP POLICY IF EXISTS "Allow admins all access to landing_pages" ON public."landing_pages";

DROP POLICY IF EXISTS "Allow owners all access to landing_pages" ON public."landing_pages";

DROP POLICY IF EXISTS "Allow admins all access to pix_transactions" ON public."pix_transactions";

DROP POLICY IF EXISTS "Allow owners all access to pix_transactions" ON public."pix_transactions";

DROP POLICY IF EXISTS "Allow owners access to system_incidents" ON public."system_incidents";

DROP POLICY IF EXISTS "Allow admins all access to user_profiles" ON public."user_profiles";

DROP POLICY IF EXISTS "Allow users to read their own profile" ON public."user_profiles";

DROP POLICY IF EXISTS "Allow users to update their own profile" ON public."user_profiles";

DROP POLICY IF EXISTS "Allow clients access to their ad_performance_learnings" ON public."ad_performance_learnings";

DROP POLICY IF EXISTS "Owners access tenant ad_performance_learnings" ON public."ad_performance_learnings";

DROP POLICY IF EXISTS "Owners read their agent action effects" ON public."agent_action_effects";

DROP POLICY IF EXISTS "Owners access tenant failed_webhooks_dlq" ON public."failed_webhooks_dlq";

DROP POLICY IF EXISTS "Allow clients access to their financial_audits" ON public."financial_audits";

DROP POLICY IF EXISTS "Owners create pending landing page drafts" ON public."landing_pages";

DROP POLICY IF EXISTS "Owners delete their landing page draft" ON public."landing_pages";

DROP POLICY IF EXISTS "Owners read their landing page" ON public."landing_pages";

DROP POLICY IF EXISTS "Owners update pending landing page drafts" ON public."landing_pages";

DROP POLICY IF EXISTS "Owners read their memory review queue" ON public."memory_review_queue";

DROP POLICY IF EXISTS "Owners read their delivery effects" ON public."outbound_delivery_effects";

DROP POLICY IF EXISTS "Owners read their payment checkout intents" ON public."payment_checkout_intents";

DROP POLICY IF EXISTS "Owners read their payment webhook events" ON public."payment_webhook_events";

DROP POLICY IF EXISTS "Owners read their privacy requests" ON public."privacy_requests";

DROP POLICY IF EXISTS "Owners access tenant system_incidents" ON public."system_incidents";

CREATE POLICY "Allow clients access to their ad_budget_pacing_history" ON public."ad_budget_pacing_history" AS PERMISSIVE FOR ALL TO "public" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Allow clients access to their ad_performance_learnings" ON public."ad_performance_learnings" AS PERMISSIVE FOR ALL TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid()))) WITH CHECK ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Owners access tenant ad_performance_learnings" ON public."ad_performance_learnings" AS PERMISSIVE FOR ALL TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid()))) WITH CHECK ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Owners read their agent action effects" ON public."agent_action_effects" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Allow owners all access to broadcast_campaigns" ON public."broadcast_campaigns" AS PERMISSIVE FOR ALL TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Allow owners all access to broadcast_items" ON public."broadcast_items" AS PERMISSIVE FOR ALL TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM broadcast_campaigns campaign
  WHERE ((campaign.id = broadcast_items.campaign_id) AND (campaign.client_id = private.get_user_client_id(auth.uid()))))));

CREATE POLICY "Allow owners all access to calendar_events" ON public."calendar_events" AS PERMISSIVE FOR ALL TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Allow owners all access to chat_sessions" ON public."chat_sessions" AS PERMISSIVE FOR ALL TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Allow owners to read their client" ON public."clients" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Allow owners to update their client" ON public."clients" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Allow owners access to failed_webhooks_dlq" ON public."failed_webhooks_dlq" AS PERMISSIVE FOR ALL TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid()))) WITH CHECK ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Owners access tenant failed_webhooks_dlq" ON public."failed_webhooks_dlq" AS PERMISSIVE FOR ALL TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid()))) WITH CHECK ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Allow owners all access to faq_base" ON public."faq_base" AS PERMISSIVE FOR ALL TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Allow clients access to their financial_audits" ON public."financial_audits" AS PERMISSIVE FOR ALL TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid()))) WITH CHECK ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Allow owners all access to instagram_posts" ON public."instagram_posts" AS PERMISSIVE FOR ALL TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Owners create pending landing page drafts" ON public."landing_pages" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((client_id = private.get_user_client_id(auth.uid())) AND (is_published = false) AND (claim_review_status = 'pending'::text)));

CREATE POLICY "Owners delete their landing page draft" ON public."landing_pages" AS PERMISSIVE FOR DELETE TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Owners read their landing page" ON public."landing_pages" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Owners update pending landing page drafts" ON public."landing_pages" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid()))) WITH CHECK (((client_id = private.get_user_client_id(auth.uid())) AND (is_published = false) AND (claim_review_status = 'pending'::text)));

CREATE POLICY "Owners read their memory review queue" ON public."memory_review_queue" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Owners read their delivery effects" ON public."outbound_delivery_effects" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Owners read their payment checkout intents" ON public."payment_checkout_intents" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Owners read their payment webhook events" ON public."payment_webhook_events" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Allow owners all access to pix_transactions" ON public."pix_transactions" AS PERMISSIVE FOR ALL TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Owners read their privacy requests" ON public."privacy_requests" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Owners access tenant system_incidents" ON public."system_incidents" AS PERMISSIVE FOR ALL TO "authenticated" USING ((client_id = private.get_user_client_id(auth.uid()))) WITH CHECK ((client_id = private.get_user_client_id(auth.uid())));

CREATE POLICY "Allow users to read their own profile" ON public."user_profiles" AS PERMISSIVE FOR SELECT TO "authenticated" USING ((auth.uid() = id));

ALTER TABLE public."ad_budget_pacing_history" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."ad_performance_learnings" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."agent_action_effects" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."broadcast_campaigns" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."broadcast_items" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."calendar_events" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."chat_sessions" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."clients" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."failed_webhooks_dlq" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."faq_base" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."financial_audits" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."inbound_webhook_events" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."instagram_posts" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."landing_pages" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."memory_review_queue" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."outbound_delivery_effects" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."payment_checkout_intents" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."payment_webhook_events" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."pix_transactions" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."privacy_requests" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."system_incidents" ENABLE ROW LEVEL SECURITY;

ALTER TABLE public."user_profiles" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."ad_budget_pacing_history" FROM anon, authenticated;

REVOKE ALL ON TABLE public."ad_performance_learnings" FROM anon, authenticated;

REVOKE ALL ON TABLE public."agent_action_effects" FROM anon, authenticated;

REVOKE ALL ON TABLE public."broadcast_campaigns" FROM anon, authenticated;

REVOKE ALL ON TABLE public."broadcast_items" FROM anon, authenticated;

REVOKE ALL ON TABLE public."calendar_events" FROM anon, authenticated;

REVOKE ALL ON TABLE public."chat_sessions" FROM anon, authenticated;

REVOKE ALL ON TABLE public."clients" FROM anon, authenticated;

REVOKE ALL ON TABLE public."failed_webhooks_dlq" FROM anon, authenticated;

REVOKE ALL ON TABLE public."faq_base" FROM anon, authenticated;

REVOKE ALL ON TABLE public."financial_audits" FROM anon, authenticated;

REVOKE ALL ON TABLE public."inbound_webhook_events" FROM anon, authenticated;

REVOKE ALL ON TABLE public."instagram_posts" FROM anon, authenticated;

REVOKE ALL ON TABLE public."landing_pages" FROM anon, authenticated;

REVOKE ALL ON TABLE public."memory_review_queue" FROM anon, authenticated;

REVOKE ALL ON TABLE public."outbound_delivery_effects" FROM anon, authenticated;

REVOKE ALL ON TABLE public."payment_checkout_intents" FROM anon, authenticated;

REVOKE ALL ON TABLE public."payment_webhook_events" FROM anon, authenticated;

REVOKE ALL ON TABLE public."pix_transactions" FROM anon, authenticated;

REVOKE ALL ON TABLE public."privacy_requests" FROM anon, authenticated;

REVOKE ALL ON TABLE public."system_incidents" FROM anon, authenticated;

REVOKE ALL ON TABLE public."user_profiles" FROM anon, authenticated;

GRANT DELETE ON TABLE public."ad_budget_pacing_history" TO "anon";

GRANT INSERT ON TABLE public."ad_budget_pacing_history" TO "anon";

GRANT SELECT ON TABLE public."ad_budget_pacing_history" TO "anon";

GRANT UPDATE ON TABLE public."ad_budget_pacing_history" TO "anon";

GRANT DELETE ON TABLE public."ad_budget_pacing_history" TO "authenticated";

GRANT INSERT ON TABLE public."ad_budget_pacing_history" TO "authenticated";

GRANT SELECT ON TABLE public."ad_budget_pacing_history" TO "authenticated";

GRANT UPDATE ON TABLE public."ad_budget_pacing_history" TO "authenticated";

GRANT DELETE ON TABLE public."ad_performance_learnings" TO "anon";

GRANT INSERT ON TABLE public."ad_performance_learnings" TO "anon";

GRANT SELECT ON TABLE public."ad_performance_learnings" TO "anon";

GRANT UPDATE ON TABLE public."ad_performance_learnings" TO "anon";

GRANT DELETE ON TABLE public."ad_performance_learnings" TO "authenticated";

GRANT INSERT ON TABLE public."ad_performance_learnings" TO "authenticated";

GRANT SELECT ON TABLE public."ad_performance_learnings" TO "authenticated";

GRANT UPDATE ON TABLE public."ad_performance_learnings" TO "authenticated";

GRANT DELETE ON TABLE public."agent_action_effects" TO "anon";

GRANT INSERT ON TABLE public."agent_action_effects" TO "anon";

GRANT SELECT ON TABLE public."agent_action_effects" TO "anon";

GRANT UPDATE ON TABLE public."agent_action_effects" TO "anon";

GRANT DELETE ON TABLE public."agent_action_effects" TO "authenticated";

GRANT INSERT ON TABLE public."agent_action_effects" TO "authenticated";

GRANT SELECT ON TABLE public."agent_action_effects" TO "authenticated";

GRANT UPDATE ON TABLE public."agent_action_effects" TO "authenticated";

GRANT DELETE ON TABLE public."broadcast_campaigns" TO "anon";

GRANT INSERT ON TABLE public."broadcast_campaigns" TO "anon";

GRANT SELECT ON TABLE public."broadcast_campaigns" TO "anon";

GRANT UPDATE ON TABLE public."broadcast_campaigns" TO "anon";

GRANT DELETE ON TABLE public."broadcast_campaigns" TO "authenticated";

GRANT INSERT ON TABLE public."broadcast_campaigns" TO "authenticated";

GRANT SELECT ON TABLE public."broadcast_campaigns" TO "authenticated";

GRANT UPDATE ON TABLE public."broadcast_campaigns" TO "authenticated";

GRANT DELETE ON TABLE public."broadcast_items" TO "anon";

GRANT INSERT ON TABLE public."broadcast_items" TO "anon";

GRANT SELECT ON TABLE public."broadcast_items" TO "anon";

GRANT UPDATE ON TABLE public."broadcast_items" TO "anon";

GRANT DELETE ON TABLE public."broadcast_items" TO "authenticated";

GRANT INSERT ON TABLE public."broadcast_items" TO "authenticated";

GRANT SELECT ON TABLE public."broadcast_items" TO "authenticated";

GRANT UPDATE ON TABLE public."broadcast_items" TO "authenticated";

GRANT DELETE ON TABLE public."calendar_events" TO "anon";

GRANT INSERT ON TABLE public."calendar_events" TO "anon";

GRANT SELECT ON TABLE public."calendar_events" TO "anon";

GRANT UPDATE ON TABLE public."calendar_events" TO "anon";

GRANT DELETE ON TABLE public."calendar_events" TO "authenticated";

GRANT INSERT ON TABLE public."calendar_events" TO "authenticated";

GRANT SELECT ON TABLE public."calendar_events" TO "authenticated";

GRANT UPDATE ON TABLE public."calendar_events" TO "authenticated";

GRANT DELETE ON TABLE public."chat_sessions" TO "anon";

GRANT INSERT ON TABLE public."chat_sessions" TO "anon";

GRANT SELECT ON TABLE public."chat_sessions" TO "anon";

GRANT UPDATE ON TABLE public."chat_sessions" TO "anon";

GRANT DELETE ON TABLE public."chat_sessions" TO "authenticated";

GRANT INSERT ON TABLE public."chat_sessions" TO "authenticated";

GRANT SELECT ON TABLE public."chat_sessions" TO "authenticated";

GRANT UPDATE ON TABLE public."chat_sessions" TO "authenticated";

GRANT DELETE ON TABLE public."failed_webhooks_dlq" TO "anon";

GRANT INSERT ON TABLE public."failed_webhooks_dlq" TO "anon";

GRANT SELECT ON TABLE public."failed_webhooks_dlq" TO "anon";

GRANT UPDATE ON TABLE public."failed_webhooks_dlq" TO "anon";

GRANT DELETE ON TABLE public."failed_webhooks_dlq" TO "authenticated";

GRANT INSERT ON TABLE public."failed_webhooks_dlq" TO "authenticated";

GRANT SELECT ON TABLE public."failed_webhooks_dlq" TO "authenticated";

GRANT UPDATE ON TABLE public."failed_webhooks_dlq" TO "authenticated";

GRANT DELETE ON TABLE public."faq_base" TO "anon";

GRANT INSERT ON TABLE public."faq_base" TO "anon";

GRANT SELECT ON TABLE public."faq_base" TO "anon";

GRANT UPDATE ON TABLE public."faq_base" TO "anon";

GRANT DELETE ON TABLE public."faq_base" TO "authenticated";

GRANT INSERT ON TABLE public."faq_base" TO "authenticated";

GRANT SELECT ON TABLE public."faq_base" TO "authenticated";

GRANT UPDATE ON TABLE public."faq_base" TO "authenticated";

GRANT DELETE ON TABLE public."financial_audits" TO "anon";

GRANT INSERT ON TABLE public."financial_audits" TO "anon";

GRANT SELECT ON TABLE public."financial_audits" TO "anon";

GRANT UPDATE ON TABLE public."financial_audits" TO "anon";

GRANT DELETE ON TABLE public."financial_audits" TO "authenticated";

GRANT INSERT ON TABLE public."financial_audits" TO "authenticated";

GRANT SELECT ON TABLE public."financial_audits" TO "authenticated";

GRANT UPDATE ON TABLE public."financial_audits" TO "authenticated";

GRANT DELETE ON TABLE public."instagram_posts" TO "anon";

GRANT INSERT ON TABLE public."instagram_posts" TO "anon";

GRANT SELECT ON TABLE public."instagram_posts" TO "anon";

GRANT UPDATE ON TABLE public."instagram_posts" TO "anon";

GRANT DELETE ON TABLE public."instagram_posts" TO "authenticated";

GRANT INSERT ON TABLE public."instagram_posts" TO "authenticated";

GRANT SELECT ON TABLE public."instagram_posts" TO "authenticated";

GRANT UPDATE ON TABLE public."instagram_posts" TO "authenticated";

GRANT DELETE ON TABLE public."landing_pages" TO "anon";

GRANT INSERT ON TABLE public."landing_pages" TO "anon";

GRANT SELECT ON TABLE public."landing_pages" TO "anon";

GRANT UPDATE ON TABLE public."landing_pages" TO "anon";

GRANT DELETE ON TABLE public."landing_pages" TO "authenticated";

GRANT INSERT ON TABLE public."landing_pages" TO "authenticated";

GRANT SELECT ON TABLE public."landing_pages" TO "authenticated";

GRANT UPDATE ON TABLE public."landing_pages" TO "authenticated";

GRANT DELETE ON TABLE public."memory_review_queue" TO "anon";

GRANT INSERT ON TABLE public."memory_review_queue" TO "anon";

GRANT SELECT ON TABLE public."memory_review_queue" TO "anon";

GRANT UPDATE ON TABLE public."memory_review_queue" TO "anon";

GRANT DELETE ON TABLE public."memory_review_queue" TO "authenticated";

GRANT INSERT ON TABLE public."memory_review_queue" TO "authenticated";

GRANT SELECT ON TABLE public."memory_review_queue" TO "authenticated";

GRANT UPDATE ON TABLE public."memory_review_queue" TO "authenticated";

GRANT DELETE ON TABLE public."outbound_delivery_effects" TO "anon";

GRANT INSERT ON TABLE public."outbound_delivery_effects" TO "anon";

GRANT SELECT ON TABLE public."outbound_delivery_effects" TO "anon";

GRANT UPDATE ON TABLE public."outbound_delivery_effects" TO "anon";

GRANT DELETE ON TABLE public."outbound_delivery_effects" TO "authenticated";

GRANT INSERT ON TABLE public."outbound_delivery_effects" TO "authenticated";

GRANT SELECT ON TABLE public."outbound_delivery_effects" TO "authenticated";

GRANT UPDATE ON TABLE public."outbound_delivery_effects" TO "authenticated";

GRANT DELETE ON TABLE public."payment_checkout_intents" TO "anon";

GRANT INSERT ON TABLE public."payment_checkout_intents" TO "anon";

GRANT SELECT ON TABLE public."payment_checkout_intents" TO "anon";

GRANT UPDATE ON TABLE public."payment_checkout_intents" TO "anon";

GRANT DELETE ON TABLE public."payment_checkout_intents" TO "authenticated";

GRANT INSERT ON TABLE public."payment_checkout_intents" TO "authenticated";

GRANT SELECT ON TABLE public."payment_checkout_intents" TO "authenticated";

GRANT UPDATE ON TABLE public."payment_checkout_intents" TO "authenticated";

GRANT DELETE ON TABLE public."payment_webhook_events" TO "anon";

GRANT INSERT ON TABLE public."payment_webhook_events" TO "anon";

GRANT SELECT ON TABLE public."payment_webhook_events" TO "anon";

GRANT UPDATE ON TABLE public."payment_webhook_events" TO "anon";

GRANT DELETE ON TABLE public."payment_webhook_events" TO "authenticated";

GRANT INSERT ON TABLE public."payment_webhook_events" TO "authenticated";

GRANT SELECT ON TABLE public."payment_webhook_events" TO "authenticated";

GRANT UPDATE ON TABLE public."payment_webhook_events" TO "authenticated";

GRANT DELETE ON TABLE public."pix_transactions" TO "anon";

GRANT INSERT ON TABLE public."pix_transactions" TO "anon";

GRANT SELECT ON TABLE public."pix_transactions" TO "anon";

GRANT UPDATE ON TABLE public."pix_transactions" TO "anon";

GRANT DELETE ON TABLE public."pix_transactions" TO "authenticated";

GRANT INSERT ON TABLE public."pix_transactions" TO "authenticated";

GRANT SELECT ON TABLE public."pix_transactions" TO "authenticated";

GRANT UPDATE ON TABLE public."pix_transactions" TO "authenticated";

GRANT DELETE ON TABLE public."privacy_requests" TO "anon";

GRANT INSERT ON TABLE public."privacy_requests" TO "anon";

GRANT SELECT ON TABLE public."privacy_requests" TO "anon";

GRANT UPDATE ON TABLE public."privacy_requests" TO "anon";

GRANT DELETE ON TABLE public."privacy_requests" TO "authenticated";

GRANT INSERT ON TABLE public."privacy_requests" TO "authenticated";

GRANT SELECT ON TABLE public."privacy_requests" TO "authenticated";

GRANT UPDATE ON TABLE public."privacy_requests" TO "authenticated";

GRANT DELETE ON TABLE public."system_incidents" TO "anon";

GRANT INSERT ON TABLE public."system_incidents" TO "anon";

GRANT SELECT ON TABLE public."system_incidents" TO "anon";

GRANT UPDATE ON TABLE public."system_incidents" TO "anon";

GRANT DELETE ON TABLE public."system_incidents" TO "authenticated";

GRANT INSERT ON TABLE public."system_incidents" TO "authenticated";

GRANT SELECT ON TABLE public."system_incidents" TO "authenticated";

GRANT UPDATE ON TABLE public."system_incidents" TO "authenticated";

GRANT DELETE ON TABLE public."user_profiles" TO "anon";

GRANT INSERT ON TABLE public."user_profiles" TO "anon";

GRANT SELECT ON TABLE public."user_profiles" TO "anon";

GRANT UPDATE ON TABLE public."user_profiles" TO "anon";

GRANT DELETE ON TABLE public."user_profiles" TO "authenticated";

GRANT INSERT ON TABLE public."user_profiles" TO "authenticated";

GRANT SELECT ON TABLE public."user_profiles" TO "authenticated";

GRANT UPDATE ON TABLE public."user_profiles" TO "authenticated";

GRANT ALL ON TABLE public."ad_budget_pacing_history" TO service_role;

GRANT ALL ON TABLE public."ad_performance_learnings" TO service_role;

GRANT ALL ON TABLE public."agent_action_effects" TO service_role;

GRANT ALL ON TABLE public."broadcast_campaigns" TO service_role;

GRANT ALL ON TABLE public."broadcast_items" TO service_role;

GRANT ALL ON TABLE public."calendar_events" TO service_role;

GRANT ALL ON TABLE public."chat_sessions" TO service_role;

GRANT ALL ON TABLE public."clients" TO service_role;

GRANT ALL ON TABLE public."failed_webhooks_dlq" TO service_role;

GRANT ALL ON TABLE public."faq_base" TO service_role;

GRANT ALL ON TABLE public."financial_audits" TO service_role;

GRANT ALL ON TABLE public."inbound_webhook_events" TO service_role;

GRANT ALL ON TABLE public."instagram_posts" TO service_role;

GRANT ALL ON TABLE public."landing_pages" TO service_role;

GRANT ALL ON TABLE public."memory_review_queue" TO service_role;

GRANT ALL ON TABLE public."outbound_delivery_effects" TO service_role;

GRANT ALL ON TABLE public."payment_checkout_intents" TO service_role;

GRANT ALL ON TABLE public."payment_webhook_events" TO service_role;

GRANT ALL ON TABLE public."pix_transactions" TO service_role;

GRANT ALL ON TABLE public."privacy_requests" TO service_role;

GRANT ALL ON TABLE public."system_incidents" TO service_role;

GRANT ALL ON TABLE public."user_profiles" TO service_role;

GRANT SELECT ("active_tier") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("brand_description") ON TABLE public."clients" TO "authenticated";

GRANT UPDATE ("brand_description") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("brand_identity") ON TABLE public."clients" TO "authenticated";

GRANT UPDATE ("brand_identity") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("created_at") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("currency_code") ON TABLE public."clients" TO "authenticated";

GRANT UPDATE ("currency_code") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("currency_symbol") ON TABLE public."clients" TO "authenticated";

GRANT UPDATE ("currency_symbol") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("external_lp_url") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("feedback_rules") ON TABLE public."clients" TO "authenticated";

GRANT UPDATE ("feedback_rules") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("financial_params") ON TABLE public."clients" TO "authenticated";

GRANT UPDATE ("financial_params") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("google_calendar_id") ON TABLE public."clients" TO "authenticated";

GRANT UPDATE ("google_calendar_id") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("has_lp_addon") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("has_traffic_addon") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("has_whatsapp_bot") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("id") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("last_pacing_adjustment_at") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("locale") ON TABLE public."clients" TO "authenticated";

GRANT UPDATE ("locale") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("logo_url") ON TABLE public."clients" TO "authenticated";

GRANT UPDATE ("logo_url") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("name") ON TABLE public."clients" TO "authenticated";

GRANT UPDATE ("name") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("payment_gateway") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("pix_expiration_minutes") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("slug") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("timezone") ON TABLE public."clients" TO "authenticated";

GRANT UPDATE ("timezone") ON TABLE public."clients" TO "authenticated";

GRANT SELECT ("weekly_report_enabled") ON TABLE public."clients" TO "authenticated";

GRANT UPDATE ("weekly_report_enabled") ON TABLE public."clients" TO "authenticated";

CREATE OR REPLACE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();

CREATE OR REPLACE TRIGGER trg_restrict_client_update BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION private.restrict_client_update();

NOTIFY pgrst, 'reload schema';

COMMIT;
