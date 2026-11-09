-- Final additive hardening pass for empty-database replay.
-- This sorts after legacy non-date-prefixed migrations. Do not apply remotely
-- without explicit approval and an isolated database rehearsal.

DROP POLICY IF EXISTS "Allow admins access to system_incidents" ON public.system_incidents;
DROP POLICY IF EXISTS "Allow admins all access to failed_webhooks_dlq" ON public.failed_webhooks_dlq;
DROP POLICY IF EXISTS "Admins manage memory review queue" ON public.memory_review_queue;
DROP POLICY IF EXISTS "Admins manage agent action effects" ON public.agent_action_effects;
DROP POLICY IF EXISTS "Admins manage delivery effects" ON public.outbound_delivery_effects;
DROP POLICY IF EXISTS "Admins manage privacy requests" ON public.privacy_requests;
DROP POLICY IF EXISTS "Admins manage payment checkout intents" ON public.payment_checkout_intents;
DROP POLICY IF EXISTS "Admins manage payment webhook events" ON public.payment_webhook_events;

DROP POLICY IF EXISTS "Allow owners access to failed_webhooks_dlq" ON public.failed_webhooks_dlq;
CREATE POLICY "Allow owners access to failed_webhooks_dlq" ON public.failed_webhooks_dlq
  FOR ALL TO authenticated
  USING (client_id = private.get_user_client_id(auth.uid()))
  WITH CHECK (client_id = private.get_user_client_id(auth.uid()));

DROP POLICY IF EXISTS "Allow clients access to their ad_performance_learnings" ON public.ad_performance_learnings;
CREATE POLICY "Allow clients access to their ad_performance_learnings" ON public.ad_performance_learnings
  FOR ALL TO authenticated
  USING (client_id = private.get_user_client_id(auth.uid()))
  WITH CHECK (client_id = private.get_user_client_id(auth.uid()));

DROP POLICY IF EXISTS "Allow clients access to their financial_audits" ON public.financial_audits;
CREATE POLICY "Allow clients access to their financial_audits" ON public.financial_audits
  FOR ALL TO authenticated
  USING (client_id = private.get_user_client_id(auth.uid()))
  WITH CHECK (client_id = private.get_user_client_id(auth.uid()));
