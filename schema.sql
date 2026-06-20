-- SQL Schema for Zelo.AI (Supabase / Postgres)

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. CLIENTS Table
CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    logo_url TEXT,
    brand_identity JSONB DEFAULT '{}'::jsonb NOT NULL, -- Cores, Fontes, Tom de Voz
    brand_description TEXT,
    feedback_rules TEXT[] DEFAULT '{}'::text[] NOT NULL, -- Regras acumuladas do feedback loop
    active_tier TEXT DEFAULT 'basic' NOT NULL, -- basic | intermediate | premium
    google_calendar_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. CALENDAR EVENTS Table
CREATE TABLE IF NOT EXISTS calendar_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    lead_name TEXT NOT NULL,
    lead_phone TEXT,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    google_event_id TEXT,
    status TEXT DEFAULT 'scheduled' NOT NULL, -- scheduled | cancelled
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. INSTAGRAM POSTS Table
CREATE TABLE IF NOT EXISTS instagram_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    post_type TEXT DEFAULT 'carousel' NOT NULL, -- carousel | video_script
    content_draft JSONB DEFAULT '{}'::jsonb NOT NULL, -- Texto dos slides, legenda e imagens
    review_score INTEGER, -- Nota 0-100
    review_feedback TEXT, -- Explicação do Harness de Revisão
    status TEXT DEFAULT 'draft' NOT NULL, -- draft | manual_review | approved | scheduled | posted
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. LANDING PAGES Table
CREATE TABLE IF NOT EXISTS landing_pages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE UNIQUE NOT NULL,
    headline TEXT NOT NULL,
    subheadline TEXT NOT NULL,
    sections JSONB DEFAULT '{}'::jsonb NOT NULL, -- Benefícios, Depoimentos, FAQ, CTAs
    cta_destination TEXT NOT NULL, -- WhatsApp Link, Calendário
    is_published BOOLEAN DEFAULT false NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. CHAT SESSIONS Table (for WhatsApp conversation state)
CREATE TABLE IF NOT EXISTS chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    lead_phone TEXT NOT NULL,
    history JSONB DEFAULT '[]'::jsonb NOT NULL, -- Message history [{role: 'user'|'model', text: '...'}]
    state JSONB DEFAULT '{"status": "qualifying"}'::jsonb NOT NULL, -- Conversation state/variables
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (client_id, lead_phone)
);

-- 6. FAQ BASE Table (Dynamic Knowledge Base from Human Answers)
CREATE TABLE IF NOT EXISTS faq_base (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE instagram_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE landing_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE faq_base ENABLE ROW LEVEL SECURITY;

-- Create policies (allowing all access to authenticated users for administration)
CREATE POLICY "Allow all access to authenticated users" ON clients FOR ALL USING (true);
CREATE POLICY "Allow all access to authenticated users" ON calendar_events FOR ALL USING (true);
CREATE POLICY "Allow all access to authenticated users" ON instagram_posts FOR ALL USING (true);
CREATE POLICY "Allow all access to authenticated users" ON landing_pages FOR ALL USING (true);
CREATE POLICY "Allow all access to authenticated users" ON chat_sessions FOR ALL USING (true);
CREATE POLICY "Allow all access to authenticated users" ON faq_base FOR ALL USING (true);

-- Public reads for landing page and client metadata
CREATE POLICY "Allow public read for landing pages" ON landing_pages FOR SELECT USING (is_published = true);
CREATE POLICY "Allow public read for clients" ON clients FOR SELECT USING (true);
CREATE POLICY "Allow public read for faq_base" ON faq_base FOR SELECT USING (true);
