-- Final browser-role privilege boundary after all legacy migrations.
-- RLS controls rows; these grants independently prevent browser roles from
-- selecting, inserting, updating or otherwise addressing provider secrets.

REVOKE ALL ON TABLE public.clients FROM anon, authenticated;

GRANT SELECT (
  id, name, slug, logo_url, brand_identity, brand_description, active_tier,
  has_lp_addon, has_traffic_addon, external_lp_url, has_whatsapp_bot,
  google_calendar_id, feedback_rules, financial_params, locale, timezone,
  currency_symbol, currency_code, weekly_report_enabled, payment_gateway,
  pix_expiration_minutes, last_pacing_adjustment_at, created_at
) ON TABLE public.clients TO authenticated;

GRANT UPDATE (
  name, logo_url, brand_identity, brand_description, google_calendar_id,
  feedback_rules, financial_params, locale, timezone, currency_symbol,
  currency_code, weekly_report_enabled
) ON TABLE public.clients TO authenticated;

REVOKE ALL ON TABLE public.inbound_webhook_events FROM anon, authenticated;
