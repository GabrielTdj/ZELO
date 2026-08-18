/**
 * Zelo.AI - Webhook Payloads & Multi-Channel Type Definitions
 */

export interface EvolutionMessagePayload {
  event?: string;
  instance?: string;
  data?: {
    key?: {
      remoteJid?: string;
      fromMe?: boolean;
      id?: string;
    };
    pushName?: string;
    message?: {
      conversation?: string;
      extendedTextMessage?: {
        text?: string;
      };
      imageMessage?: {
        caption?: string;
      };
    };
    messageType?: string;
    messageTimestamp?: number;
    owner?: string;
    source?: string;
    [key: string]: unknown;
  };
  sender?: string;
  message?: string;
  [key: string]: unknown;
}

export interface MetaLeadAdsPayload {
  object?: string;
  entry?: Array<{
    id?: string;
    time?: number;
    changes?: Array<{
      field?: string;
      value?: {
        form_id?: string;
        leadgen_id?: string;
        created_time?: number;
        page_id?: string;
        ad_id?: string;
        adset_id?: string;
        campaign_id?: string;
        [key: string]: unknown;
      };
    }>;
  }>;
  [key: string]: unknown;
}

export interface GoogleLeadAdsPayload {
  lead_id?: string;
  form_id?: string;
  campaign_id?: string;
  google_key?: string;
  client_id?: string;
  user_column_data?: Array<{
    column_id?: string;
    string_value?: string;
    column_name?: string;
  }>;
  [key: string]: unknown;
}

export interface InstagramWebhookPayload {
  object?: string;
  entry?: Array<{
    id?: string;
    time?: number;
    messaging?: Array<{
      sender?: { id?: string };
      recipient?: { id?: string };
      timestamp?: number;
      message?: {
        mid?: string;
        text?: string;
        is_echo?: boolean;
        [key: string]: unknown;
      };
      [key: string]: unknown;
    }>;
  }>;
  [key: string]: unknown;
}
