# Supabase Migration Runbook: Operational Pilot Staging

## 1. Overview and Scope

This runbook documents the database migration assets, architectural alignment, and controlled operational procedures for running the **Zelo.AI Operational Staging Pilot** against the cloud Supabase project:
- **Cloud Project Reference**: `<SUPABASE_STAGING_PROJECT_REF>`
- **Database Engine**: PostgreSQL 17 (Supabase Managed Cloud)
- **Primary Domain Modules**: Leads & Messaging (`chat_sessions`, `outbound_delivery_effects`), Appointment Scheduling (`calendar_events`), Campaigns (`broadcast_campaigns`, `broadcast_items`), and Multi-Tenant Security (`clients`, `user_profiles`, RLS helper functions).

In accordance with **AGENTS.md Section 1** (*"Trabalho local seguro não autoriza deploy, acesso a produção, SQL remoto, compras, mensagens, webhooks reais ou qualquer outro efeito externo"*) and **AGENTS.md Section 7** (*"Migrations são aditivas, ordenadas e reproduzíveis. Não edite histórico possivelmente aplicado nem execute SQL remoto sem aprovação"*), automatic remote execution is strictly prohibited. This document provides the verified assets and instructions for authorized manual execution.

---

## 2. Inventory of Migration Assets

The Zelo.AI repository maintains two levels of database schema definitions:

### 2.1 Declarative Schema Snapshot (`schema.sql`)
- **Location**: `schema.sql` (root directory, 650 lines)
- **Scope**: Canonical declarative representation of all 23 public tables, composite types, indexes, trigger functions, and Row-Level Security (RLS) policies.
- **Key Tables**:
  - `clients`: Tenant identity, slug, plan tier, brand identity, and settings.
  - `chat_sessions`: Conversational history with leads (`history` JSONB array), lead qualification state (`state` JSONB), and delivery metadata.
  - `outbound_delivery_effects`: Idempotency ledger for all outbound messages, tracking `effect_key` (SHA-256), `effect_type`, `object_id`, `channel`, and delivery `status`.
  - `calendar_events`: Google Calendar appointment sync, recovery status, and automated 24h / 2h reminder flags.
  - `broadcast_campaigns` & `broadcast_items`: Targeted WhatsApp campaign metadata, scheduling, variables, and recipient item delivery statuses.
  - `user_profiles`: User identity mapping to `client_id` and administrative role.

### 2.2 Discrete Migration Files (`supabase/migrations/`)
The `supabase/migrations/` directory contains 16 historical and incremental migration files:
1. `20260801_initial_schema_baseline.sql` — Core baseline schema (tables, RLS helper `private.get_user_client_id`).
2. `20260807_growth_engine_schema.sql` — Campaign and growth metrics structures.
3. `20260808_fix_pacing_history_rls_and_indexes.sql` — Budget pacing indexes and RLS policies.
4. `20260820_agent_action_and_memory_quarantine.sql` — AI memory quarantine and audited action effects.
5. `20260820_client_secret_column_privileges.sql` — Column-level privilege hardening for client secrets.
6. `20260820_outbound_delivery_integrity.sql` — Outbound delivery effects table and unique constraints.
7. `20260820_payment_integrity_and_global_rls.sql` — Payment webhook events, checkout intents, and RLS gates.
8. `20260820_privacy_request_integrity.sql` — LGPD compliance tables and request integrity.
9. `20260820_public_claim_review_gate.sql` — Public marketing claim reviews.
10. `20260820_z_remove_browser_admin_bypass.sql` — Browser anon key privilege revocation.
11. `20260820_zz_inbound_webhook_integrity.sql` — Inbound webhook idempotency ledger.
12. `20260915180000_first_company_provisioning.sql` — Automated tenant onboarding and provisioning requests.
13. `agent_learnings_schema.sql` — Semantic memory and learning quarantine.
14. `dlq_schema.sql` — Dead letter queue (`failed_webhooks_dlq`).
15. `zzzz_20260820_remove_browser_admin_bypass.sql` — Hardened anon privilege drop.
16. `zzzzz_20260820_browser_privilege_hardening.sql` — Grants and service-role isolation.

### 2.3 Consolidated Preserved Baseline Asset
- **Asset**: `20260908000000_preserved_legacy_baseline.sql`
- **Purpose**: A deterministic, single-file concatenation of all 16 discrete migration files, created by the automated test harness (`tests/database/supabase-cli-migrations.mjs`). This asset resolves file ordering, eliminates CLI version collision, and matches the exact catalog of the declarative `schema.sql`.

---

## 3. Why Automatic `supabase db push` Must NOT Be Executed As-Is

Attempting to run `npx supabase db push` directly against the cloud PostgreSQL instance (`<SUPABASE_STAGING_PROJECT_REF>`) will fail fatally and risks schema corruption due to the following three structural blockers:

### 3.1 Duplicate Migration Version Prefixes (`20260820`)
Supabase CLI parses the filename timestamp prefix up to the first underscore as the migration version key. In `supabase/migrations/`, **eight files share the exact same prefix `20260820`**:
- `20260820_agent_action_and_memory_quarantine.sql`
- `20260820_client_secret_column_privileges.sql`
- `20260820_outbound_delivery_integrity.sql`
- `20260820_payment_integrity_and_global_rls.sql`
- `20260820_privacy_request_integrity.sql`
- `20260820_public_claim_review_gate.sql`
- `20260820_z_remove_browser_admin_bypass.sql`
- `20260820_zz_inbound_webhook_integrity.sql`

When the CLI attempts to record these into `supabase_migrations.schema_migrations`, PostgreSQL throws a fatal primary key collision:
```
ERROR: duplicate key value violates unique constraint "schema_migrations_pkey"
DETAIL: Key (version)=(20260820) already exists.
```
*(Reproduced and documented in `tests/database/supabase-cli-migrations.mjs:152-165`)*.

### 3.2 Non-Numeric Filenames
Four migration files lack standard numeric timestamp prefixes:
- `agent_learnings_schema.sql`
- `dlq_schema.sql`
- `zzzz_20260820_remove_browser_admin_bypass.sql`
- `zzzzz_20260820_browser_privilege_hardening.sql`

Supabase CLI ignores or rejects non-numeric files during `db push`, leading to an incomplete schema application where critical security hardening and dead-letter queues are omitted.

### 3.3 Remote Cloud State vs. Empty Migration Ledger
As audited in `supabase/migration-history-manifest.json`:
- The remote cloud database (`<SUPABASE_STAGING_PROJECT_REF>`) **already contains 22 public tables** created during initial development.
- However, the remote migration ledger table `supabase_migrations.schema_migrations` is **empty** (the dashboard displays *"Run your first migration"*).
- If `supabase db push` is run naively, the CLI will attempt to execute `CREATE TABLE clients`, `CREATE TABLE calendar_events`, etc., from scratch, immediately crashing with `relation "clients" already exists`.

---

## 4. Controlled Execution Procedures

Depending on the operational access available to the engineering team, follow **Procedure A** (recommended CLI repair workflow) or **Procedure B** (Dashboard SQL Editor workflow).

### Procedure A: Controlled CLI Migration Baseline Repair (Recommended)

This procedure links the project, applies the consolidated baseline without version collisions, and repairs the remote migration ledger without re-creating existing tables.

#### Step A.1: Authenticate and Link
Run from the repository root:
```bash
# 1. Log in with your personal Supabase access token (obtain from https://supabase.com/dashboard/account/tokens)
npx supabase login

# 2. Link the repository to the cloud staging project
npx supabase link --project-ref <SUPABASE_STAGING_PROJECT_REF>
```

#### Step A.2: Repair Migration Ledger
Since the remote database already has the baseline tables created, mark the consolidated baseline as already applied so future incremental migrations can proceed smoothly:
```bash
# Mark the baseline as applied in the cloud schema_migrations ledger
npx supabase migration repair 20260908000000 --status applied
```

#### Step A.3: Verify Migration List
Verify that the CLI recognizes the cloud database as aligned:
```bash
npx supabase migration list
```
*Expected Output*: Version `20260908000000` is displayed with status `Applied` on remote.

---

### Procedure B: Manual Execution via Supabase Dashboard SQL Editor

If Supabase CLI credentials are unavailable or if direct SQL inspection is preferred, use the web-based SQL Editor.

#### Step B.1: Access the Dashboard SQL Editor
1. Navigate to: `https://supabase.com/dashboard/project/<SUPABASE_STAGING_PROJECT_REF>/sql/new`
2. Ensure you are operating in the `public` schema.

#### Step B.2: Inspect Existing Tables
Run this query to inspect currently present tables:
```sql
SELECT 
    t.table_name,
    pg_catalog.row_security_active(c.oid) AS rls_active
FROM information_schema.tables t
JOIN pg_class c ON c.relname = t.table_name
JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
WHERE t.table_schema = 'public'
ORDER BY t.table_name;
```
*Expected Result*: 22 or 23 tables listed, with `rls_active = true` for all tenant-scoped tables.

#### Step B.3: Verify Key Messaging & Pilot Tables
Verify that `chat_sessions` and `outbound_delivery_effects` are properly configured:
```sql
-- Verify chat_sessions structure and unique constraint
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'chat_sessions' AND table_schema = 'public';

-- Verify outbound_delivery_effects structure and unique constraint
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'outbound_delivery_effects' AND table_schema = 'public';
```

If `outbound_delivery_effects` is not present, execute the following idempotent DDL:
```sql
CREATE TABLE IF NOT EXISTS public.outbound_delivery_effects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    effect_key TEXT NOT NULL,
    effect_type TEXT NOT NULL,
    object_id TEXT NOT NULL,
    channel TEXT NOT NULL,
    status TEXT NOT NULL,
    last_error TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT outbound_delivery_effects_client_effect_key UNIQUE (client_id, effect_key)
);

ALTER TABLE public.outbound_delivery_effects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant isolation for outbound_delivery_effects"
ON public.outbound_delivery_effects
FOR ALL
USING (client_id = private.get_user_client_id(auth.uid()));
```

#### Step B.4: Verify Row-Level Security Function
Verify that the tenant isolation helper function `private.get_user_client_id` exists:
```sql
SELECT routine_name, routine_type, security_type
FROM information_schema.routines
WHERE routine_schema = 'private' AND routine_name = 'get_user_client_id';
```

If missing, apply:
```sql
CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.get_user_client_id(user_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT client_id FROM public.user_profiles WHERE user_id = $1 LIMIT 1;
$$;
```

---

## 5. Verification and Smoke Testing

After applying or verifying the cloud PostgreSQL schema:

1. **Verify Pilot Mode Server Configuration**:
   Ensure `.env.local` contains:
   ```bash
   ZELO_PILOT_MODE=true
   NEXT_PUBLIC_ZELO_PILOT_MODE=true
   NEXT_PUBLIC_SUPABASE_URL=https://<SUPABASE_STAGING_PROJECT_REF>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<actual-anon-key>
   SUPABASE_SERVICE_ROLE_KEY=<actual-service-role-key>
   ```

2. **Run Automated Test Verification**:
   Execute the isolated unit test suites:
   ```bash
   npm run test:unit -- tests/unit/runtime-boundary.test.ts tests/unit/phone-normalizer.test.ts tests/unit/whatsapp-notifier.test.ts
   npm run harness:quick
   ```

3. **Monitor Clinic Messages in Supabase**:
   When pilot WhatsApp messages are dispatched, verify delivery records in:
   ```sql
   -- View latest outbound effects
   SELECT client_id, effect_key, effect_type, object_id, status, created_at 
   FROM public.outbound_delivery_effects 
   ORDER BY created_at DESC 
   LIMIT 10;

   -- View latest lead chat history updates
   SELECT client_id, lead_phone, last_interaction_by, last_message_at, state
   FROM public.chat_sessions
   ORDER BY last_message_at DESC
   LIMIT 5;
   ```

---

## 6. Rollback and Fail-Closed Contingency

If anomalous behavior or database lock contention is observed during pilot operation:

1. **Immediate Outbound Egress Cutoff**:
   Set `ZELO_PILOT_MODE=false` in `.env.local` and restart the Next.js process. This immediately re-engages the network sandbox boundary for `evolution`, causing all outbound WhatsApp attempts to fail closed or simulate.
2. **Database Data Preservation**:
   Do **NOT** execute `DROP TABLE`, `TRUNCATE`, or `CASCADE` operations. All delivery effects and chat sessions carry tenant timestamps and can be audited or isolated by `client_id`.
