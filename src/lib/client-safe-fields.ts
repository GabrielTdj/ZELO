/**
 * Browser-readable client fields. Provider credentials intentionally live
 * outside this contract even while the legacy database column still exists.
 */
export const SAFE_CLIENT_SELECT = [
  'id',
  'name',
  'slug',
  'logo_url',
  'brand_identity',
  'brand_description',
  'active_tier',
  'has_lp_addon',
  'has_traffic_addon',
  'external_lp_url',
  'has_whatsapp_bot',
  'google_calendar_id',
  'feedback_rules',
  'financial_params',
  'locale',
  'timezone',
  'currency_symbol',
  'currency_code',
  'weekly_report_enabled',
  'payment_gateway',
  'pix_expiration_minutes',
  'last_pacing_adjustment_at',
  'created_at',
].join(', ');
