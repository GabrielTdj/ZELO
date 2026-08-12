-- Migration: Dead Letter Queue (DLQ) for Failed Webhooks
-- File: supabase/migrations/dlq_schema.sql

CREATE TABLE IF NOT EXISTS failed_webhooks_dlq (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'instagram', 'meta_lead_ads')),
    payload JSONB NOT NULL,
    attempts INTEGER DEFAULT 1 NOT NULL,
    last_error TEXT,
    status TEXT DEFAULT 'pending' NOT NULL CHECK (status IN ('pending', 'retried', 'abandoned', 'failed_permanent')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index for efficient querying by cron job
CREATE INDEX IF NOT EXISTS idx_dlq_status_attempts ON failed_webhooks_dlq(status, attempts, created_at);
CREATE INDEX IF NOT EXISTS idx_dlq_client_id ON failed_webhooks_dlq(client_id);

-- Enable RLS
ALTER TABLE failed_webhooks_dlq ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Allow owners access to failed_webhooks_dlq" ON failed_webhooks_dlq 
    FOR ALL USING (client_id IS NULL OR client_id = private.get_user_client_id(auth.uid()));

CREATE POLICY "Allow admins all access to failed_webhooks_dlq" ON failed_webhooks_dlq 
    FOR ALL USING (private.is_admin(auth.uid()));
