-- Local-only migration. Do not apply remotely without explicit approval.

CREATE TABLE IF NOT EXISTS public.outbound_delivery_effects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  effect_key TEXT NOT NULL,
  effect_type TEXT NOT NULL,
  object_id TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'instagram', 'admin', 'fiscal')),
  status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'simulated', 'delivered', 'failed', 'manual_review')),
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (client_id, effect_key)
);

ALTER TABLE public.outbound_delivery_effects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their delivery effects" ON public.outbound_delivery_effects
  FOR SELECT TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
CREATE POLICY "Admins manage delivery effects" ON public.outbound_delivery_effects
  FOR ALL TO authenticated USING (private.is_admin(auth.uid())) WITH CHECK (private.is_admin(auth.uid()));

ALTER TABLE public.broadcast_items DROP CONSTRAINT IF EXISTS broadcast_items_status_check;
ALTER TABLE public.broadcast_items ADD CONSTRAINT broadcast_items_status_check
  CHECK (status IN ('pending', 'simulated', 'sent', 'failed'));
ALTER TABLE public.broadcast_campaigns DROP CONSTRAINT IF EXISTS broadcast_campaigns_status_check;
ALTER TABLE public.broadcast_campaigns ADD CONSTRAINT broadcast_campaigns_status_check
  CHECK (status IN ('draft', 'scheduled', 'processing', 'simulated', 'completed', 'failed', 'paused'));
