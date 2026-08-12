-- Migration: Fix RLS Policy on ad_budget_pacing_history & Add High Performance Indexes on chat_sessions
-- File: supabase/migrations/20260808_fix_pacing_history_rls_and_indexes.sql

-- 1. Update RLS Policy for ad_budget_pacing_history
DROP POLICY IF EXISTS "Allow clients access to their ad_budget_pacing_history" ON ad_budget_pacing_history;
CREATE POLICY "Allow clients access to their ad_budget_pacing_history" ON ad_budget_pacing_history
    FOR ALL USING (client_id = private.get_user_client_id(auth.uid()));

-- 2. Add Composite Index for Funnel Conversion Panel (status lookup per client)
CREATE INDEX IF NOT EXISTS idx_chat_sessions_client_status ON chat_sessions(client_id, (state->>'status'));

-- 3. Add Index for Broadcast Dispatch & Conversation Timeline Ordering
CREATE INDEX IF NOT EXISTS idx_chat_sessions_last_message ON chat_sessions(client_id, last_message_at DESC);
