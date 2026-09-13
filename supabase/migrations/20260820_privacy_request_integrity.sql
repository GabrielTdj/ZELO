-- Local-only migration. Do not apply remotely without explicit approval.

CREATE TABLE IF NOT EXISTS public.privacy_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  request_key TEXT NOT NULL,
  request_type TEXT NOT NULL CHECK (request_type IN ('anonymize_lead')),
  status TEXT NOT NULL CHECK (status IN ('processing', 'completed', 'partial')),
  results JSONB NOT NULL DEFAULT '{}'::jsonb,
  requested_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (client_id, request_key)
);

ALTER TABLE public.privacy_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their privacy requests" ON public.privacy_requests
  FOR SELECT TO authenticated USING (client_id = private.get_user_client_id(auth.uid()));
CREATE POLICY "Admins manage privacy requests" ON public.privacy_requests
  FOR ALL TO authenticated USING (private.is_admin(auth.uid())) WITH CHECK (private.is_admin(auth.uid()));
