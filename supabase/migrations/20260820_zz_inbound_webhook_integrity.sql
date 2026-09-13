-- Local-only migration. Do not apply remotely without explicit approval.

CREATE TABLE IF NOT EXISTS public.inbound_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL CHECK (provider IN ('evolution')),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  event_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'processing'
    CHECK (status IN ('processing', 'completed', 'ignored', 'failed', 'manual_review')),
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (provider, client_id, event_key)
);

ALTER TABLE public.inbound_webhook_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.inbound_webhook_events FROM anon, authenticated;
