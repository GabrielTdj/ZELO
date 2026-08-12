-- Migration: Zelo Growth Engine Schema & Ad Budget Pacing History
-- File: supabase/migrations/20260807_growth_engine_schema.sql

-- 1. Create ad_budget_pacing_history Table
CREATE TABLE IF NOT EXISTS ad_budget_pacing_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    channel TEXT NOT NULL CHECK (channel IN ('meta_ads', 'google_ads', 'whatsapp', 'instagram')),
    previous_share NUMERIC NOT NULL,
    new_share NUMERIC NOT NULL,
    efficiency_score NUMERIC NOT NULL, -- Efficiency metric eta_c
    bayesian_factor NUMERIC NOT NULL, -- Bayesian factor Phi(N_c)
    pacing_applied BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index for efficient lookup by client and timestamp
CREATE INDEX IF NOT EXISTS idx_pacing_history_client_created ON ad_budget_pacing_history(client_id, created_at);

-- 2. Add last_pacing_adjustment_at column to clients table (Non-destructive)
ALTER TABLE clients ADD COLUMN IF NOT EXISTS last_pacing_adjustment_at TIMESTAMP WITH TIME ZONE;

-- 3. Enable Row Level Security (RLS)
ALTER TABLE ad_budget_pacing_history ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policy for ad_budget_pacing_history
DROP POLICY IF EXISTS "Allow clients access to their ad_budget_pacing_history" ON ad_budget_pacing_history;
CREATE POLICY "Allow clients access to their ad_budget_pacing_history" ON ad_budget_pacing_history
    FOR ALL USING (client_id = private.get_user_client_id(auth.uid()));

