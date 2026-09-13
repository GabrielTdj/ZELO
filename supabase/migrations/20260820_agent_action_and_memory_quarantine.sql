-- Local-only migration. Do not apply remotely without explicit approval.

CREATE TABLE IF NOT EXISTS public.memory_review_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  candidate_type TEXT NOT NULL CHECK (candidate_type IN ('faq', 'tone_rule', 'brand_identity')),
  source TEXT NOT NULL,
  content JSONB NOT NULL,
  candidate_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'blocked', 'approved', 'rejected', 'rolled_back')),
  provenance JSONB NOT NULL DEFAULT '{}'::jsonb,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (client_id, candidate_type, candidate_hash)
);

CREATE TABLE IF NOT EXISTS public.agent_action_effects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  action_key TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('create_booking', 'reschedule_booking')),
  status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'simulated', 'completed', 'failed', 'manual_review')),
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (client_id, action_key)
);

ALTER TABLE public.faq_base
  ADD COLUMN IF NOT EXISTS source_candidate_id UUID REFERENCES public.memory_review_queue(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS faq_base_source_candidate_unique
  ON public.faq_base(source_candidate_id) WHERE source_candidate_id IS NOT NULL;

ALTER TABLE public.memory_review_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_action_effects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners read their memory review queue" ON public.memory_review_queue
  FOR SELECT TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
-- Deliberately no owner UPDATE policy. Reviews go through the authenticated
-- server route, which binds reviewer, tenant, decision and rollback semantics.
CREATE POLICY "Admins manage memory review queue" ON public.memory_review_queue
  FOR ALL TO authenticated USING (private.is_admin(auth.uid())) WITH CHECK (private.is_admin(auth.uid()));

CREATE POLICY "Owners read their agent action effects" ON public.agent_action_effects
  FOR SELECT TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
CREATE POLICY "Admins manage agent action effects" ON public.agent_action_effects
  FOR ALL TO authenticated USING (private.is_admin(auth.uid())) WITH CHECK (private.is_admin(auth.uid()));
