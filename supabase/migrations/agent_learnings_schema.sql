-- Migration: Autonomous Agent Learning Loops & System Incident Tracking
-- File: supabase/migrations/agent_learnings_schema.sql

-- 1. SYSTEM INCIDENTS Table (SRE Bug Hunter Agent)
CREATE TABLE IF NOT EXISTS system_incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    severity TEXT NOT NULL CHECK (severity IN ('P0', 'P1', 'P2')),
    component TEXT NOT NULL, -- e.g. 'whatsapp_webhook', 'gemini_api', 'mercadopago_checkout'
    error_signature TEXT NOT NULL, -- Hash or unique identifier of the stack trace
    root_cause TEXT NOT NULL,
    suggested_fix TEXT NOT NULL,
    status TEXT DEFAULT 'open' NOT NULL CHECK (status IN ('open', 'auto_fixed', 'resolved', 'ignored')),
    metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    resolved_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_incidents_severity_status ON system_incidents(severity, status, created_at);
CREATE INDEX IF NOT EXISTS idx_incidents_signature ON system_incidents(error_signature);

-- 2. AD PERFORMANCE LEARNINGS Table (Growth Ads Agent)
CREATE TABLE IF NOT EXISTS ad_performance_learnings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    utm_source TEXT NOT NULL,
    hook_type TEXT NOT NULL, -- e.g. 'roi_comparison', 'pain_point', 'urgency'
    headline_used TEXT NOT NULL,
    ctr_percent NUMERIC DEFAULT 0 NOT NULL,
    cpl_amount NUMERIC DEFAULT 0 NOT NULL,
    conversion_to_booking_rate NUMERIC DEFAULT 0 NOT NULL,
    is_winning_variation BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ad_learnings_client_source ON ad_performance_learnings(client_id, utm_source);

-- 3. FINANCIAL AUDITS Table (Fiscal & Subscription Agent)
CREATE TABLE IF NOT EXISTS financial_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    event_type TEXT NOT NULL, -- 'payment_success', 'payment_failed', 'invoice_issued', 'tax_exempt_latam'
    amount NUMERIC NOT NULL,
    currency TEXT DEFAULT 'BRL' NOT NULL,
    invoice_number TEXT,
    tax_status TEXT DEFAULT 'pending' NOT NULL CHECK (tax_status IN ('pending', 'issued', 'exempt', 'failed')),
    dunning_stage INTEGER DEFAULT 0 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_financial_audits_client ON financial_audits(client_id, created_at);

-- Enable RLS
ALTER TABLE system_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_performance_learnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_audits ENABLE ROW LEVEL SECURITY;

-- Policies for system_incidents
CREATE POLICY "Allow admins access to system_incidents" ON system_incidents
    FOR ALL USING (private.is_admin(auth.uid()));

-- Policies for ad_performance_learnings
CREATE POLICY "Allow clients access to their ad_performance_learnings" ON ad_performance_learnings
    FOR ALL USING (client_id = private.get_user_client_id(auth.uid()) OR private.is_admin(auth.uid()));

-- Policies for financial_audits
CREATE POLICY "Allow clients access to their financial_audits" ON financial_audits
    FOR ALL USING (client_id = private.get_user_client_id(auth.uid()) OR private.is_admin(auth.uid()));
