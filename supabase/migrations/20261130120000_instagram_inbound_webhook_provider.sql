-- Additive local candidate: allow 'instagram' in inbound_webhook_events.provider.
-- Do not apply remotely without migration reconciliation and backup.
ALTER TABLE public.inbound_webhook_events
  DROP CONSTRAINT IF EXISTS inbound_webhook_events_provider_check;
ALTER TABLE public.inbound_webhook_events
  ADD CONSTRAINT inbound_webhook_events_provider_check
  CHECK (provider IN ('evolution', 'instagram'));
