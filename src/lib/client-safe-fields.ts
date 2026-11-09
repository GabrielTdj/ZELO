/**
 * Browser-readable fields guaranteed by the minimum sandbox client schema.
 * Optional legacy/product fields stay out of this MVP query; provider
 * credentials intentionally never cross this contract.
 */
export const SAFE_CLIENT_SELECT = [
  'id',
  'name',
  'slug',
  'active_tier',
  'has_lp_addon',
  'has_traffic_addon',
  'has_whatsapp_bot',
  'financial_params',
  'weekly_report_enabled',
  'payment_gateway',
].join(', ');
