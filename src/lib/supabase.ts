import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/database.types';
import { resolveDataRuntimeMode } from './runtime-mode';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder-supabase-url.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

// NEXT_PUBLIC values must be referenced statically so Next.js can inline them
// into the browser test bundle. Server-only test flags never cross that boundary.
const publicRuntimeEnvironment = {
  NODE_ENV: process.env.NODE_ENV,
  ZELO_TEST_MODE: typeof window === 'undefined' ? process.env.ZELO_TEST_MODE : undefined,
  ZELO_TEST_NETWORK_GUARD: typeof window === 'undefined' ? process.env.ZELO_TEST_NETWORK_GUARD : undefined,
  ZELO_PILOT_MODE: typeof window === 'undefined' ? process.env.ZELO_PILOT_MODE : undefined,
  NEXT_PUBLIC_ZELO_TEST_MODE: process.env.NEXT_PUBLIC_ZELO_TEST_MODE,
  NEXT_PUBLIC_ZELO_TEST_NETWORK_GUARD: process.env.NEXT_PUBLIC_ZELO_TEST_NETWORK_GUARD,
  NEXT_PUBLIC_ZELO_PILOT_MODE: process.env.NEXT_PUBLIC_ZELO_PILOT_MODE,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
};

export const dataRuntimeMode = resolveDataRuntimeMode(publicRuntimeEnvironment);
export const isMockMode = dataRuntimeMode === 'test';

function assertConfiguredRuntime(): void {
  if (dataRuntimeMode === 'misconfigured') {
    throw new Error('Supabase runtime is not configured. Set real Supabase public variables or enable explicit non-production ZELO_TEST_MODE.');
  }
}

declare global {
  // eslint-disable-next-line no-var
  var _zelo_mock_db: Record<string, Array<Record<string, unknown>>> | undefined;
}

// Default static data for the tables to fall back on when local storage is empty
export function getStaticDefaultData(tableName: string): Array<Record<string, unknown>> {
  switch (tableName) {
    case 'clients':
      return [
        {
          id: 'mock-client-123',
          name: 'Minha Empresa',
          slug: 'minha-empresa',
          logo_url: null,
          brand_identity: {
            colors: {
              primary: '#6366f1',
              text: '#f8fafc',
              background: '#0b0f19'
            },
            font: 'Outfit',
            toneOfVoice: 'Profissional e acolhedor',
            // Explicit provider identities used only by the local test runtime.
            instagram_page_id: '178414000000000',
            meta_page_id: 'page_meta_123'
          },
          brand_description: 'Clínica de estética e bem-estar focada em tratamentos faciais e autocuidado.',
          feedback_rules: [
            'Evitar usar exclamações exageradas em todos os títulos.',
            'Focar nos benefícios à saúde da pele e não apenas em vaidade superficial.'
          ],
          active_tier: 'premium',
          has_lp_addon: true,
          has_traffic_addon: true,
          external_lp_url: null,
          has_whatsapp_bot: true,
          google_calendar_id: 'primary',
          financial_params: {
            ticket_medio: 250,
            conversao_agendamento: 20,
            custo_hora_humana: 15,
            custo_criacao_post: 50
          },
          locale: 'pt-BR',
          timezone: 'America/Sao_Paulo',
          currency_symbol: 'R$',
          currency_code: 'BRL',
          weekly_report_enabled: true,
          payment_gateway: 'mercadopago',
          gateway_api_key: 'TEST-MERCADOPAGO-KEY',
          pix_expiration_minutes: 30,
          last_pacing_adjustment_at: null,
          created_at: new Date().toISOString()
        }
      ];
    case 'user_profiles':
      return [
        {
          id: 'mock-user-123',
          client_id: 'mock-client-123',
          role: 'admin',
          created_at: new Date().toISOString()
        },
        {
          id: 'mock-user-google',
          client_id: 'mock-client-123',
          role: 'user',
          accepted_terms_at: new Date().toISOString(),
          accepted_terms_version: 'v1.0',
          accepted_ip: '127.0.0.1',
          created_at: new Date().toISOString()
        },
        {
          id: 'mock-user-azure',
          client_id: 'mock-client-123',
          role: 'user',
          accepted_terms_at: new Date().toISOString(),
          accepted_terms_version: 'v1.0',
          accepted_ip: '127.0.0.1',
          created_at: new Date().toISOString()
        },
        {
          id: 'mock-user-apple',
          client_id: 'mock-client-123',
          role: 'user',
          accepted_terms_at: new Date().toISOString(),
          accepted_terms_version: 'v1.0',
          accepted_ip: '127.0.0.1',
          created_at: new Date().toISOString()
        }
      ];
    case 'calendar_events':
      return [
        {
          id: 'mock-event-1',
          client_id: 'mock-client-123',
          lead_name: 'Ana Silva',
          lead_phone: '+55 11 99999-1111',
          start_time: new Date(Date.now() - 4 * 3600000).toISOString(),
          end_time: new Date(Date.now() - 3.5 * 3600000).toISOString(),
          status: 'scheduled',
          is_recovered: false,
          created_at: new Date().toISOString()
        },
        {
          id: 'mock-event-2',
          client_id: 'mock-client-123',
          lead_name: 'Bruno Ramos',
          lead_phone: '+55 11 99999-2222',
          start_time: new Date(Date.now() + 24 * 3600000).toISOString(),
          end_time: new Date(Date.now() + 24.5 * 3600000).toISOString(),
          status: 'scheduled',
          is_recovered: true,
          created_at: new Date().toISOString()
        },
        {
          id: 'mock-event-noshow',
          client_id: 'mock-client-123',
          lead_name: 'Carlos Mendes',
          lead_phone: '+55 11 98888-3333',
          start_time: new Date(Date.now() - 48 * 3600000).toISOString(),
          end_time: new Date(Date.now() - 47.5 * 3600000).toISOString(),
          status: 'no_show',
          is_recovered: false,
          created_at: new Date(Date.now() - 50 * 3600000).toISOString()
        },
        {
          id: 'mock-event-cancelled',
          client_id: 'mock-client-123',
          lead_name: 'Fernanda Lima',
          lead_phone: '+55 11 97777-4444',
          start_time: new Date(Date.now() - 24 * 3600000).toISOString(),
          end_time: new Date(Date.now() - 23.5 * 3600000).toISOString(),
          status: 'cancelled',
          is_recovered: false,
          created_at: new Date(Date.now() - 30 * 3600000).toISOString()
        }
      ];
    case 'chat_sessions':
      return [
        {
          id: 'mock-chat-1',
          client_id: 'mock-client-123',
          lead_phone: '+55 11 99999-1111',
          channel: 'whatsapp',
          history: [
            { role: 'user', text: 'Olá, gostaria de agendar uma consulta.' },
            { role: 'model', text: 'Olá! Temos horários disponíveis amanhã às 14:00. Deseja agendar?' },
            { role: 'user', text: 'Sim, por favor.' }
          ],
          state: { status: 'scheduled', leadName: 'Ana Silva', estimatedValue: 350 },
          winback_status: 'none',
          utm_source: 'google',
          utm_campaign: 'estetica_verao',
          last_interaction_by: 'model',
          last_message_at: new Date(Date.now() - 1 * 3600000).toISOString(),
          updated_at: new Date(Date.now() - 1 * 3600000).toISOString()
        },
        {
          id: 'mock-chat-new-1',
          client_id: 'mock-client-123',
          lead_phone: '+55 11 97777-1234',
          channel: 'instagram',
          history: [
            { role: 'user', text: 'Boa tarde! Vi o post no Instagram e quero saber mais.' }
          ],
          state: { status: 'new', leadName: 'Mariana Costa', estimatedValue: 250 },
          winback_status: 'none',
          utm_source: 'instagram',
          utm_campaign: 'reels_promocao',
          last_interaction_by: 'user',
          last_message_at: new Date(Date.now() - 0.5 * 3600000).toISOString(),
          updated_at: new Date(Date.now() - 0.5 * 3600000).toISOString()
        },
        {
          id: 'mock-chat-qualifying-1',
          client_id: 'mock-client-123',
          lead_phone: '+55 11 96666-5555',
          channel: 'whatsapp',
          history: [
            { role: 'user', text: 'Quanto custa a avaliação?' },
            { role: 'model', text: 'A avaliação custa R$ 150. Quer agendar?' }
          ],
          state: { status: 'qualifying', leadName: 'Roberto Souza', estimatedValue: 200 },
          winback_status: 'none',
          utm_source: 'facebook',
          utm_campaign: 'lead_ads_inverno',
          last_interaction_by: 'model',
          last_message_at: new Date(Date.now() - 2 * 3600000).toISOString(),
          updated_at: new Date(Date.now() - 2 * 3600000).toISOString()
        },
        {
          id: 'mock-chat-qualified-1',
          client_id: 'mock-client-123',
          lead_phone: '+55 11 95555-8888',
          channel: 'whatsapp',
          history: [
            { role: 'user', text: 'Tenho interesse na harmonização facial.' },
            { role: 'model', text: 'Excelente escolha! Esse procedimento é um dos nossos mais buscados.' }
          ],
          state: { status: 'qualified', leadName: 'Juliana Paes', estimatedValue: 1200 },
          winback_status: 'none',
          utm_source: 'google',
          utm_campaign: 'search_harmonizacao',
          last_interaction_by: 'model',
          last_message_at: new Date(Date.now() - 4 * 3600000).toISOString(),
          updated_at: new Date(Date.now() - 4 * 3600000).toISOString()
        },
        {
          id: 'mock-chat-escalated-1',
          client_id: 'mock-client-123',
          lead_phone: '+55 11 98888-3333',
          channel: 'whatsapp',
          history: [
            { role: 'user', text: 'Preciso falar com um atendente humano urgente sobre minha consulta.' },
            { role: 'model', text: 'Entendi! Transferindo para nosso atendimento humano agora mesmo.' }
          ],
          state: { status: 'escalated', leadName: 'Carlos Mendes', estimatedValue: 500, reason: 'Solicitação de atendente humano' },
          winback_status: 'none',
          utm_source: 'organico',
          last_interaction_by: 'user',
          last_message_at: new Date(Date.now() - 6 * 3600000).toISOString(),
          updated_at: new Date(Date.now() - 6 * 3600000).toISOString()
        }
      ];
    case 'instagram_posts':
      return [
        {
          id: 'mock-post-1',
          client_id: 'mock-client-123',
          post_type: 'carousel',
          content_draft: {
            slides: [
              { text: '5 Dicas de Cuidado com a Pele no Frio' },
              { text: '1. Use hidratante facial adequado' },
              { text: '2. Beba bastante água diariamente' },
              { text: '3. Nunca esqueça o protetor solar' }
            ],
            caption: 'Cuide da sua pele mesmo nos dias frios! ❄️ Agende sua avaliação gratuita pelo WhatsApp (link na bio).'
          },
          review_score: 85,
          review_feedback: 'Conteúdo excelente e bem estruturado.',
          status: 'approved',
          scheduled_at: new Date(Date.now() + 48 * 3600000).toISOString(),
          created_at: new Date().toISOString()
        }
      ];
    case 'landing_pages':
      return [
        {
          id: 'mock-lp-1',
          client_id: 'mock-client-123',
            headline: 'Informações da empresa',
            subheadline: 'Conteúdo local em rascunho, pendente de revisão antes da publicação.',
            sections: {
              benefits: [{ title: 'Informações', description: 'Detalhes fornecidos pelo operador e ainda não aprovados para publicação.' }]
            },
            cta_destination: 'whatsapp',
            is_published: false,
            claim_review_status: 'pending',
            claim_evidence: {},
            claim_reviewed_by: null,
            claim_reviewed_at: null,
          updated_at: new Date().toISOString()
        }
      ];
    case 'faq_base':
      return [
        {
          id: 'mock-faq-1',
          client_id: 'mock-client-123',
          question: 'Qual o horário de atendimento?',
          answer: 'Atendemos de segunda a sexta, das 9h às 18h.',
          created_at: new Date().toISOString()
        }
      ];
    case 'broadcast_campaigns':
      return [
        {
          id: 'mock-campaign-1',
          client_id: 'mock-client-123',
          name: 'Reengajamento de Inverno 2026',
          status: 'completed',
          template_text: 'Olá {{name}}, temos uma condição especial para você!',
          scheduled_at: new Date(Date.now() - 24 * 3600000).toISOString(),
          total_contacts: 10,
          sent_count: 9,
          failed_count: 1,
          delay_seconds: 3,
          created_at: new Date(Date.now() - 48 * 3600000).toISOString()
        }
      ];
    case 'broadcast_items':
      return [
        {
          id: 'mock-item-1',
          campaign_id: 'mock-campaign-1',
          phone_number: '5511999991111',
          variables_json: { name: 'Ana Silva' },
          status: 'sent',
          error_message: null,
          sent_at: new Date(Date.now() - 24 * 3600000).toISOString(),
          created_at: new Date(Date.now() - 48 * 3600000).toISOString()
        }
      ];
    case 'pix_transactions':
      return [
        {
          id: 'mock-pix-1',
          client_id: 'mock-client-123',
          lead_phone: '+55 11 99999-1111',
          payment_id: 'mp-12345678',
          gateway: 'mercadopago',
          amount: 250,
          description: 'Consulta Médica',
          status: 'pending',
          pix_copia_e_cola: '00020126580014BR.GOV.BCB.PIX013612345678-90ab-cdef-1234-567890abcdef5204000053039865405250.005802BR5913Zelo AI6009SAO PAULO62070503***6304ABCD',
          qr_code_base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
          expires_at: new Date(Date.now() + 30 * 60000).toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      ];
    case 'failed_webhooks_dlq':
      return [
        {
          id: 'mock-dlq-1',
          client_id: 'mock-client-123',
          channel: 'whatsapp',
          payload: { phone: '+5511999991111', message: 'test' },
          attempts: 1,
          last_error: 'Evolution API Timeout 504: Gateway Timeout',
          diagnostic_tag: '[SRE Diagnostic] Evolution API Connection Timeout',
          stack_trace: 'Error: Timeout at checkEvolutionApi (src/app/api/healthz/route.ts:125)',
          error_signature: 'ERR_EVOLUTION_TIMEOUT_504',
          severity: 'P0',
          status: 'investigating',
          created_at: new Date().toISOString(),
          resolved_at: null
        }
      ];
    case 'ad_performance_learnings':
      return [
        {
          id: 'mock-ad-learning-1',
          client_id: 'mock-client-123',
          utm_source: 'meta_lead_ads',
          hook_type: 'de_clique_a_cliente',
          headline_used: 'De Clique a Cliente no Calendário em 5s',
          description_used: 'Esqueça agências de R$ 3.500+. Zelo.AI qualifica e agenda 24/7 por R$ 399/mês.',
          keywords: ['calendário', 'automação', 'agendamento', 'roi', 'meta_ads'],
          hooks: ['De Clique a Cliente no Calendário', 'Economize R$ 3.100 por mês'],
          ctr_percent: 4.8,
          cpl_amount: 12.50,
          conversion_to_booking_rate: 32.5,
          is_winning_variation: true,
          created_at: new Date().toISOString()
        }
      ];
    case 'financial_audits':
      return [
        {
          id: 'mock-audit-1',
          client_id: 'mock-client-123',
          event_type: 'payment_success',
          amount: 299,
          currency: 'BRL',
          invoice_number: 'NFE-BR-MOCK123',
          tax_status: 'issued',
          dunning_stage: 0,
          created_at: new Date().toISOString()
        },
        {
          id: 'mock-audit-2',
          client_id: 'mock-client-123',
          event_type: 'tax_exempt_latam',
          amount: 199,
          currency: 'USD',
          invoice_number: 'NFE-EXP-MOCK456',
          tax_status: 'exempt',
          dunning_stage: 0,
          created_at: new Date(Date.now() - 86400000).toISOString()
        }
      ];
    case 'system_incidents':
      return [
        {
          id: 'mock-incident-1',
          client_id: 'mock-client-123',
          severity: 'P1',
          component: 'Gemini AI Engine',
          error_signature: 'ERR_GEMINI_TIMEOUT_504',
          stack_trace: 'Error: Gemini API Timeout at runChatAgent (src/lib/ai-agent.ts:140)',
          root_cause: 'Timeout on Google Gemini primary model response',
          suggested_fix: 'Activate OpenRouter DeepSeek fallback model',
          auto_healed: true,
          status: 'auto_healed',
          created_at: new Date(Date.now() - 3600000).toISOString(),
          resolved_at: new Date(Date.now() - 3590000).toISOString()
        }
      ];
    case 'ad_budget_pacing_history':
      return [
        {
          id: 'mock-pacing-1',
          client_id: 'mock-client-123',
          channel: 'meta_ads',
          previous_share: 0.4,
          new_share: 0.45,
          efficiency_score: 1.25,
          bayesian_factor: 0.85,
          pacing_applied: true,
          created_at: new Date().toISOString()
        }
      ];
    default:
      return [];
  }
}

// Mock builder for Supabase queries
class MockQueryBuilder {
  private tableName: string;
  private isCountQuery: boolean = false;
  private isSingleQuery: boolean = false;
  private filters: Array<{ type: 'eq' | 'neq' | 'gte' | 'lte' | 'lt' | 'gt' | 'contains'; col: string; val: unknown }> = [];
  private orderCol: string | null = null;
  private orderAsc: boolean = true;
  private limitCount: number | null = null;
  private updateData: Record<string, unknown> | null = null;
  private insertData: Record<string, unknown> | Array<Record<string, unknown>> | null = null;
  private isDelete: boolean = false;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  delete() {
    this.isDelete = true;
    return this;
  }

  select(_columns?: string, options?: { count?: 'exact' | 'planned' | 'estimated'; head?: boolean }) {
    if (options?.count) {
      this.isCountQuery = true;
    }
    return this;
  }

  eq(column: string, value: unknown) {
    this.filters.push({ type: 'eq', col: column, val: value });
    return this;
  }

  neq(column: string, value: unknown) {
    this.filters.push({ type: 'neq', col: column, val: value });
    return this;
  }

  gte(column: string, value: unknown) {
    this.filters.push({ type: 'gte', col: column, val: value });
    return this;
  }

  lte(column: string, value: unknown) {
    this.filters.push({ type: 'lte', col: column, val: value });
    return this;
  }

  lt(column: string, value: unknown) {
    this.filters.push({ type: 'lt', col: column, val: value });
    return this;
  }

  gt(column: string, value: unknown) {
    this.filters.push({ type: 'gt', col: column, val: value });
    return this;
  }

  contains(column: string, value: unknown) {
    this.filters.push({ type: 'contains', col: column, val: value });
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orderCol = column;
    this.orderAsc = options?.ascending ?? true;
    return this;
  }

  limit(n: number) {
    this.limitCount = n;
    return this;
  }

  single() {
    this.isSingleQuery = true;
    return this;
  }

  maybeSingle() {
    this.isSingleQuery = true;
    return this;
  }

  update(values: Record<string, unknown>) {
    this.updateData = values;
    return this;
  }

  insert(values: Record<string, unknown> | Array<Record<string, unknown>>) {
    this.insertData = values;
    return this;
  }

  upsert(values: Record<string, unknown> | Array<Record<string, unknown>>) {
    this.insertData = values;
    return this;
  }

  private getStoreData(): Array<Record<string, unknown>> {
    if (typeof window === 'undefined') {
      if (!globalThis._zelo_mock_db) {
        globalThis._zelo_mock_db = {};
      }
      if (!globalThis._zelo_mock_db[this.tableName]) {
        globalThis._zelo_mock_db[this.tableName] = getStaticDefaultData(this.tableName);
      }
      return globalThis._zelo_mock_db[this.tableName];
    }
    const key = `zelo_mock_db_${this.tableName}`;
    const stored = localStorage.getItem(key);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error('Error parsing mock db data:', e);
      }
    }
    const defaults = getStaticDefaultData(this.tableName);
    try {
      localStorage.setItem(key, JSON.stringify(defaults));
    } catch {}
    return defaults;
  }

  private saveStoreData(data: Array<Record<string, unknown>>) {
    if (typeof window === 'undefined') {
      if (!globalThis._zelo_mock_db) {
        globalThis._zelo_mock_db = {};
      }
      globalThis._zelo_mock_db[this.tableName] = data;
    } else {
      try {
        localStorage.setItem(`zelo_mock_db_${this.tableName}`, JSON.stringify(data));
      } catch {}
    }
  }

  async then<TResult1 = unknown, TResult2 = never>(
    onfulfilled?: ((value: { data: unknown; error: unknown; count: number }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ) {
    try {
      let dataList: Array<Record<string, unknown>>;
      if (typeof window === 'undefined') {
        dataList = this.getStoreData();
      } else {
        try {
          const res = await fetch(`/api/mock-db?table=${this.tableName}`);
          if (res.ok) {
            const json = await res.json();
            dataList = json.data;
            try {
              localStorage.setItem(`zelo_mock_db_${this.tableName}`, JSON.stringify(dataList));
            } catch {
              // Ignore localStorage quota errors in mock mode
            }
          } else {
            dataList = this.getStoreData();
          }
        } catch (e) {
          console.warn('Failed to fetch from mock-db API, falling back to localStorage:', e);
          dataList = this.getStoreData();
        }
      }

      // Handle insert
      if (this.insertData) {
        const newRecords = Array.isArray(this.insertData) ? this.insertData : [this.insertData];
        const added: Array<Record<string, unknown>> = [];
        for (const item of newRecords) {
          const newRecord = {
            id: item.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'mock-uuid-' + Math.floor(Math.random() * 1000000)),
            created_at: new Date().toISOString(),
            ...item
          };
          dataList.push(newRecord);
          added.push(newRecord);
        }
        
        if (typeof window === 'undefined') {
          this.saveStoreData(dataList);
        } else {
          this.saveStoreData(dataList);
          try {
            await fetch('/api/mock-db', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ table: this.tableName, data: dataList })
            });
          } catch (e) {
            console.error('Failed to sync insert to mock-db API:', e);
          }
        }
        const resultData = Array.isArray(this.insertData) ? added : added[0];
        const result = { data: resultData, error: null, count: Array.isArray(resultData) ? resultData.length : 1 };
        return Promise.resolve(result as any).then(onfulfilled, onrejected);
      }

      // Handle delete
      if (this.isDelete) {
        const deletedRecords: Array<Record<string, unknown>> = [];
        dataList = dataList.filter(item => {
          let match = true;
          for (const filter of this.filters) {
            const itemVal = item[filter.col];
            if (filter.type === 'eq' && itemVal !== filter.val) match = false;
            if (filter.type === 'neq' && itemVal === filter.val) match = false;
            if (filter.type === 'gte' && !((itemVal as number | string) >= (filter.val as number | string))) match = false;
            if (filter.type === 'lte' && !((itemVal as number | string) <= (filter.val as number | string))) match = false;
            if (filter.type === 'lt' && !((itemVal as number | string) < (filter.val as number | string))) match = false;
            if (filter.type === 'gt' && !((itemVal as number | string) > (filter.val as number | string))) match = false;
            if (filter.type === 'contains') {
              const expected = filter.val as Record<string, unknown>;
              const actual = itemVal as Record<string, unknown> | null;
              if (!actual || !Object.entries(expected).every(([key, value]) => actual[key] === value)) match = false;
            }
          }
          if (match) {
            deletedRecords.push(item);
            return false;
          }
          return true;
        });

        if (typeof window === 'undefined') {
          this.saveStoreData(dataList);
        } else {
          this.saveStoreData(dataList);
          try {
            await fetch('/api/mock-db', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ table: this.tableName, data: dataList })
            });
          } catch (e) {
            console.error('Failed to sync delete to mock-db API:', e);
          }
        }
        const result = { data: deletedRecords, error: null, count: deletedRecords.length };
        return Promise.resolve(result as any).then(onfulfilled, onrejected);
      }

      // Handle update
      if (this.updateData) {
        let updatedRecord: Record<string, unknown> | null = null;
        const updatedList: Array<Record<string, unknown>> = [];
        dataList = dataList.map(item => {
          let match = true;
          for (const filter of this.filters) {
            const itemVal = item[filter.col];
            if (filter.type === 'eq' && itemVal !== filter.val) match = false;
            if (filter.type === 'neq' && itemVal === filter.val) match = false;
            if (filter.type === 'gte' && !((itemVal as number | string) >= (filter.val as number | string))) match = false;
            if (filter.type === 'lte' && !((itemVal as number | string) <= (filter.val as number | string))) match = false;
            if (filter.type === 'lt' && !((itemVal as number | string) < (filter.val as number | string))) match = false;
            if (filter.type === 'gt' && !((itemVal as number | string) > (filter.val as number | string))) match = false;
          }
          if (match) {
            updatedRecord = { ...item, ...this.updateData };
            updatedList.push(updatedRecord);
            return updatedRecord;
          }
          return item;
        });

        if (typeof window === 'undefined') {
          this.saveStoreData(dataList);
        } else {
          this.saveStoreData(dataList);
          try {
            await fetch('/api/mock-db', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ table: this.tableName, data: dataList })
            });
          } catch (e) {
            console.error('Failed to sync update to mock-db API:', e);
          }
        }
        const result = { data: updatedRecord || this.updateData, error: null, count: updatedList.length };
        return Promise.resolve(result).then(onfulfilled, onrejected);
      }

      // Handle select filtering
      let filtered = [...dataList];
      for (const filter of this.filters) {
        filtered = filtered.filter(item => {
          const itemVal = item[filter.col];
          if (filter.type === 'eq') {
            if (filter.val === false) {
              return itemVal === false || itemVal === undefined || itemVal === null;
            }
            if (this.tableName === 'clients' && filter.col === 'slug' && (filter.val === 'zelo-demo' || filter.val === 'minha-empresa')) {
              return true;
            }
            return itemVal === filter.val;
          }
          if (filter.type === 'neq') return itemVal !== filter.val;
          if (filter.type === 'gte') return (itemVal as number | string) >= (filter.val as number | string);
          if (filter.type === 'lte') return (itemVal as number | string) <= (filter.val as number | string);
          if (filter.type === 'lt') return (itemVal as number | string) < (filter.val as number | string);
          if (filter.type === 'gt') return (itemVal as number | string) > (filter.val as number | string);
          if (filter.type === 'contains') {
            const expected = filter.val as Record<string, unknown>;
            const actual = itemVal as Record<string, unknown> | null;
            if (!actual) return false;
            return Object.entries(expected).every(([key, value]) => actual[key] === value);
          }
          return true;
        });
      }

      // Handle order
      if (this.orderCol) {
        filtered.sort((a, b) => {
          const valA = a[this.orderCol!] as string | number;
          const valB = b[this.orderCol!] as string | number;
          if (valA < valB) return this.orderAsc ? -1 : 1;
          if (valA > valB) return this.orderAsc ? 1 : -1;
          return 0;
        });
      }

      // Handle limit
      if (this.limitCount !== null) {
        filtered = filtered.slice(0, this.limitCount);
      }

      // Prepare final data result
      let resultData: unknown = filtered;
      if (this.isSingleQuery) {
        resultData = filtered.length > 0 ? filtered[0] : null;
      }

      // Attach clients relation if needed
      if (this.tableName === 'instagram_posts' || this.tableName === 'chat_sessions') {
        let clientsData: Array<Record<string, unknown>>;
        if (typeof window === 'undefined') {
          const clientsBuilder = new MockQueryBuilder('clients');
          clientsData = clientsBuilder.getStoreData();
        } else {
          try {
            const res = await fetch('/api/mock-db?table=clients');
            if (res.ok) {
              const json = await res.json();
              clientsData = json.data;
            } else {
              const clientsBuilder = new MockQueryBuilder('clients');
              clientsData = clientsBuilder.getStoreData();
            }
          } catch {
            const clientsBuilder = new MockQueryBuilder('clients');
            clientsData = clientsBuilder.getStoreData();
          }
        }
        
        const attachClient = (item: Record<string, unknown>) => {
          if (item && item.client_id) {
            const client = clientsData.find((c: Record<string, unknown>) => c.id === item.client_id);
            return { ...item, clients: client || null };
          }
          return item;
        };

        if (Array.isArray(resultData)) {
          resultData = (resultData as Array<Record<string, unknown>>).map(attachClient);
        } else if (resultData && typeof resultData === 'object') {
          resultData = attachClient(resultData as Record<string, unknown>);
        }
      }

      const result = {
        data: this.isCountQuery ? null : resultData,
        error: null,
        count: filtered.length
      };

      return Promise.resolve(result).then(onfulfilled, onrejected);
    } catch (err) {
      return Promise.resolve({ data: null, error: err, count: 0 }).then(onfulfilled, onrejected);
    }
  }
}

// Custom Mock Client
const MOCK_SESSION_EXPIRY_KEY = 'zelo_mock_session_expires_at';

function mockSessionExpiry(): number | null {
  if (typeof window === 'undefined' || localStorage.getItem('zelo_mock_session') !== 'true') return null;
  const stored = localStorage.getItem(MOCK_SESSION_EXPIRY_KEY);
  if (stored === null) {
    const expiresAt = Math.floor(Date.now() / 1000) + 3600;
    localStorage.setItem(MOCK_SESSION_EXPIRY_KEY, String(expiresAt));
    return expiresAt;
  }
  const expiresAt = Number(stored);
  if (!Number.isFinite(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000)) {
    localStorage.removeItem('zelo_mock_session');
    localStorage.removeItem('zelo_mock_user');
    localStorage.removeItem(MOCK_SESSION_EXPIRY_KEY);
    return null;
  }
  return expiresAt;
}

const mockSupabase = {
  auth: {
    getSession: async () => {
      if (typeof window !== 'undefined' && localStorage.getItem('zelo_mock_session') === 'true') {
        const expiresAt = mockSessionExpiry();
        if (!expiresAt) return { data: { session: null }, error: null };
        const mockUserJson = localStorage.getItem('zelo_mock_user');
        const mockUser = mockUserJson ? JSON.parse(mockUserJson) : {
          id: 'mock-user-123',
          email: 'admin@zelo.ai',
        };
        const mockSession = {
          user: mockUser,
          expires_at: expiresAt,
        };
        return { data: { session: mockSession }, error: null };
      }
      return { data: { session: null }, error: null };
    },
    signUp: async ({ email, password }: { email?: string; password?: string }) => {
      if (!email || !password) {
        return { data: { user: null, session: null }, error: { message: 'E-mail e senha são obrigatórios.' } };
      }

      const emailSlug = email.toLowerCase().replace(/[^a-z0-9]/g, '');
      const userId = `mock-user-${emailSlug}`;

      const mockUser = {
        id: userId,
        email: email,
      };

      return {
        data: {
          user: mockUser,
          // Explicit fixture: email confirmation is pending. No profile/session is provisioned.
          session: null,
        },
        error: null
      };
    },
    signInWithPassword: async ({ email, password }: { email?: string; password?: string }) => {
      if (!email || !password) {
        return { data: { user: null, session: null }, error: { message: 'E-mail e senha são obrigatórios.' } };
      }

      if (email.includes('wrong') || email.includes('incorrect') || password === 'wrongpassword' || password === 'badpass') {
        return { data: { user: null, session: null }, error: { message: 'Erro de Login: Credenciais inválidas.' } };
      }

      let userId = 'mock-user-123';
      let userRole = 'user';
      let client_id: string | null = 'mock-client-123';

      if (email === 'admin@zelo.ai') {
        userId = 'mock-user-123';
        userRole = 'admin';
        client_id = 'mock-client-123';
        if (typeof window !== 'undefined' && localStorage.getItem('zelo_test_recovery_password_hash')) {
          const { hashMockRecoveryPassword } = await import('./password-recovery-mock');
          if (await hashMockRecoveryPassword(password) !== localStorage.getItem('zelo_test_recovery_password_hash')) {
            return { data: { user: null, session: null }, error: { message: 'Erro de Login: Credenciais inválidas.' } };
          }
        }
      } else {
        const emailSlug = email.toLowerCase().replace(/[^a-z0-9]/g, '');
        userId = `mock-user-${emailSlug}`;
        userRole = 'user';
        client_id = null;
        
        if (typeof window !== 'undefined') {
          const storedProfilesKey = 'zelo_mock_db_user_profiles';
          let profiles: Array<Record<string, unknown>> = [];
          try {
            const stored = localStorage.getItem(storedProfilesKey);
            if (stored) {
              profiles = JSON.parse(stored);
            }
          } catch {}

          const foundProfile = profiles.find((p: Record<string, unknown>) => p.id === userId);
          if (!foundProfile) {
            profiles.push({
              id: userId,
              client_id: null,
              role: 'user',
              created_at: new Date().toISOString()
            });
            localStorage.setItem(storedProfilesKey, JSON.stringify(profiles));
          } else {
            client_id = (foundProfile.client_id as string | null) ?? null;
            userRole = (foundProfile.role as string) ?? 'user';
          }
        }
      }

      // Avoid unused variable warnings
      void client_id;
      void userRole;

      if (typeof window !== 'undefined') {
        localStorage.setItem('zelo_mock_session', 'true');
        localStorage.setItem('zelo_mock_user', JSON.stringify({ id: userId, email }));
        localStorage.setItem(MOCK_SESSION_EXPIRY_KEY, String(Math.floor(Date.now() / 1000) + 3600));
      }

      const mockUser = {
        id: userId,
        email: email,
      };

      return {
        data: {
          user: mockUser,
          session: {
            user: mockUser,
            expires_at: Math.floor(Date.now() / 1000) + 3600,
          }
        },
        error: null
      };
    },
    getUser: async () => {
      if (typeof window !== 'undefined' && localStorage.getItem('zelo_mock_session') === 'true') {
        if (!mockSessionExpiry()) return { data: { user: null }, error: null };
        const mockUserJson = localStorage.getItem('zelo_mock_user');
        const mockUser = mockUserJson ? JSON.parse(mockUserJson) : {
          id: 'mock-user-123',
          email: 'admin@zelo.ai',
          user_metadata: { full_name: 'Admin Zelo' }
        };
        return { data: { user: mockUser }, error: null };
      }
      return { data: { user: null }, error: null };
    },
    signInWithOAuth: async ({ provider, options }: { provider: 'google' | 'azure' | 'apple' | string; options?: { redirectTo?: string; queryParams?: Record<string, string> } }) => {
      if (typeof window === 'undefined' || !['google', 'azure', 'apple'].includes(provider) || !options?.redirectTo) {
        return { data: { provider, url: null }, error: { message: 'Fluxo OAuth de teste indisponível.' } };
      }
      const redirectUrl = new URL(options.redirectTo, window.location.origin);
      if (redirectUrl.origin !== window.location.origin || redirectUrl.pathname !== '/auth/callback') {
        return { data: { provider, url: null }, error: { message: 'Retorno OAuth de teste inválido.' } };
      }
      const code = `mock-oauth-code-${crypto.randomUUID()}`;
      sessionStorage.setItem('zelo_mock_oauth_pending', JSON.stringify({ code, provider, issuedAt: Date.now() }));
      redirectUrl.searchParams.set('code', code);
      // A test authorization response is not a session. Only the callback can complete it.
      return { data: { provider, url: redirectUrl.href }, error: null };
    },
    exchangeCodeForSession: async (code: string) => {
      const rejected = { data: { user: null, session: null }, error: { message: 'Código OAuth de teste inválido ou expirado.' } };
      if (typeof window === 'undefined') return rejected;
      const stored = sessionStorage.getItem('zelo_mock_oauth_pending');
      sessionStorage.removeItem('zelo_mock_oauth_pending');
      if (!stored) return rejected;
      let pending: { code?: unknown; provider?: unknown; issuedAt?: unknown };
      try { pending = JSON.parse(stored); } catch { return rejected; }
      if (!pending || pending.code !== code || typeof pending.provider !== 'string' ||
          !['google', 'azure', 'apple'].includes(pending.provider) || typeof pending.issuedAt !== 'number' ||
          Date.now() - pending.issuedAt < 0 || Date.now() - pending.issuedAt > 300_000) return rejected;
      const providerSlug = pending.provider;
      const email = `demo.${providerSlug}@zelo.ai`;
      const userId = `mock-user-${providerSlug}`;

      const mockUser = {
        id: userId,
        email,
        app_metadata: { provider: providerSlug },
        user_metadata: { full_name: `Demo ${providerSlug.toUpperCase()} User` },
      };

      const mockSession = {
        user: mockUser,
        access_token: 'mock-oauth-access-token',
        refresh_token: 'mock-oauth-refresh-token',
        expires_at: Math.floor(Date.now() / 1000) + 3600,
      };

      localStorage.setItem('zelo_mock_session', 'true');
      localStorage.setItem('zelo_mock_user', JSON.stringify(mockUser));
      localStorage.setItem(MOCK_SESSION_EXPIRY_KEY, String(Math.floor(Date.now() / 1000) + 3600));

      return {
        data: { user: mockUser, session: mockSession },
        error: null
      };
    },
    signOut: async () => {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('zelo_mock_session');
        localStorage.removeItem('zelo_mock_user');
        localStorage.removeItem(MOCK_SESSION_EXPIRY_KEY);
      }
      return { error: null };
    }
  },
  storage: {
    from: (bucketName: string) => ({
      upload: async (path: string, _fileBody?: unknown, _options?: unknown) => {
        return { data: { path }, error: null };
      },
      getPublicUrl: (path: string) => {
        const publicUrl = `https://placeholder-supabase-url.supabase.co/storage/v1/object/public/${bucketName}/${path}`;
        return { data: { publicUrl } };
      }
    })
  },
  from: (tableName: string) => {
    return new MockQueryBuilder(tableName);
  }
};

const realSupabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    flowType: 'pkce',
    persistSession: true,
    autoRefreshToken: true,
    // The browser callback owns the single code exchange and its failure states.
    detectSessionInUrl: false,
  },
});

// Public client. Mock behavior is available only in an explicitly marked non-production test process.
export const supabase: any = new Proxy({} as any, {
  get(_target, prop) {
    const mockRecord = mockSupabase as unknown as Record<string | symbol, unknown>;
    const realRecord = realSupabase as unknown as Record<string | symbol, unknown>;
    if (isMockMode) return mockRecord[prop];
    assertConfiguredRuntime();
    return realRecord[prop];
  }
});
