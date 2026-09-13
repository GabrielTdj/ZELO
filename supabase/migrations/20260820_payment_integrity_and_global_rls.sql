-- Local-only migration. Do not apply remotely without explicit approval and backup/rollback review.

CREATE TABLE IF NOT EXISTS public.payment_checkout_intents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  plan_tier TEXT NOT NULL CHECK (plan_tier IN ('basic', 'intermediate', 'premium', 'growth_media_ads')),
  expected_amount NUMERIC(14,2) NOT NULL CHECK (expected_amount > 0),
  currency TEXT NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  selected_addons TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'simulated', 'preference_created', 'processed', 'failed', 'expired')),
  provider_preference_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL CHECK (provider IN ('mercadopago')),
  event_key TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  request_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'completed', 'failed', 'manual_review')),
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (provider, event_key)
);

CREATE INDEX IF NOT EXISTS idx_payment_checkout_intents_client_created
  ON public.payment_checkout_intents(client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_client_created
  ON public.payment_webhook_events(client_id, created_at DESC);

ALTER TABLE public.payment_checkout_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners read their payment checkout intents" ON public.payment_checkout_intents;
CREATE POLICY "Owners read their payment checkout intents" ON public.payment_checkout_intents
  FOR SELECT TO authenticated
  USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Admins manage payment checkout intents" ON public.payment_checkout_intents;
CREATE POLICY "Admins manage payment checkout intents" ON public.payment_checkout_intents
  FOR ALL TO authenticated
  USING (private.is_admin(auth.uid()))
  WITH CHECK (private.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Owners read their payment webhook events" ON public.payment_webhook_events;
CREATE POLICY "Owners read their payment webhook events" ON public.payment_webhook_events
  FOR SELECT TO authenticated
  USING (client_id = private.get_user_client_id(auth.uid()));
DROP POLICY IF EXISTS "Admins manage payment webhook events" ON public.payment_webhook_events;
CREATE POLICY "Admins manage payment webhook events" ON public.payment_webhook_events
  FOR ALL TO authenticated
  USING (private.is_admin(auth.uid()))
  WITH CHECK (private.is_admin(auth.uid()));

-- Global operational rows are administrative, not shared tenant rows.
DROP POLICY IF EXISTS "Allow owners access to failed_webhooks_dlq" ON public.failed_webhooks_dlq;
CREATE POLICY "Owners access tenant failed_webhooks_dlq" ON public.failed_webhooks_dlq
  FOR ALL TO authenticated
  USING (client_id = private.get_user_client_id(auth.uid()))
  WITH CHECK (client_id = private.get_user_client_id(auth.uid()));

DROP POLICY IF EXISTS "Allow owners access to system_incidents" ON public.system_incidents;
CREATE POLICY "Owners access tenant system_incidents" ON public.system_incidents
  FOR ALL TO authenticated
  USING (client_id = private.get_user_client_id(auth.uid()))
  WITH CHECK (client_id = private.get_user_client_id(auth.uid()));

DROP POLICY IF EXISTS "Allow clients access to their ad_performance_learnings" ON public.ad_performance_learnings;
CREATE POLICY "Owners access tenant ad_performance_learnings" ON public.ad_performance_learnings
  FOR ALL TO authenticated
  USING (client_id = private.get_user_client_id(auth.uid()))
  WITH CHECK (client_id = private.get_user_client_id(auth.uid()));

COMMENT ON TABLE public.payment_webhook_events IS
  'Idempotency ledger. A processing/failed event is not automatically replayed; it requires reviewed recovery.';
