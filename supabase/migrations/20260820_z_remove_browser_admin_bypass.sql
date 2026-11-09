-- Local-only remediation artifact. Do not apply remotely without approval.
-- Administrative cross-tenant work must use a server-side control plane with
-- object authorization and audit, never broad browser RLS policies.

DROP POLICY IF EXISTS "Allow admins all access to user_profiles" ON public.user_profiles;
DROP POLICY IF EXISTS "Allow admins all access to clients" ON public.clients;
DROP POLICY IF EXISTS "Allow admins all access to calendar_events" ON public.calendar_events;
DROP POLICY IF EXISTS "Allow admins all access to instagram_posts" ON public.instagram_posts;
DROP POLICY IF EXISTS "Allow admins all access to landing_pages" ON public.landing_pages;
DROP POLICY IF EXISTS "Allow admins all access to chat_sessions" ON public.chat_sessions;
DROP POLICY IF EXISTS "Allow admins all access to faq_base" ON public.faq_base;
DROP POLICY IF EXISTS "Allow admins all access to failed_webhooks_dlq" ON public.failed_webhooks_dlq;
DROP POLICY IF EXISTS "Allow admins all access to system_incidents" ON public.system_incidents;
DROP POLICY IF EXISTS "Allow admins all access to pix_transactions" ON public.pix_transactions;
DROP POLICY IF EXISTS "Allow admins all access to broadcast_campaigns" ON public.broadcast_campaigns;
DROP POLICY IF EXISTS "Allow admins all access to broadcast_items" ON public.broadcast_items;
DROP POLICY IF EXISTS "Admins manage payment checkout intents" ON public.payment_checkout_intents;
DROP POLICY IF EXISTS "Admins manage payment webhook events" ON public.payment_webhook_events;
