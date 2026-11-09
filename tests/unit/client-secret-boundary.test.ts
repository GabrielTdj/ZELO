import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { SAFE_CLIENT_SELECT } from '../../src/lib/client-safe-fields';

test.describe('client credential column boundary', () => {
  test('browser field contract excludes the legacy provider credential', () => {
    expect(SAFE_CLIENT_SELECT).not.toContain('gateway_api_key');
  });

  test('local migration removes browser column access and global admin RLS', () => {
    const migration = fs.readFileSync(
      path.join(process.cwd(), 'supabase/migrations/20260820_client_secret_column_privileges.sql'),
      'utf8',
    );
    expect(migration).toContain('REVOKE SELECT, UPDATE ON TABLE public.clients FROM anon, authenticated');
    expect(migration).toContain('DROP POLICY IF EXISTS "Allow admins all access to clients"');
    expect(migration).not.toMatch(/GRANT\s+(?:SELECT|UPDATE)\s*\([^)]*gateway_api_key/i);

    const adminMigration = fs.readFileSync(
      path.join(process.cwd(), 'supabase/migrations/20260820_z_remove_browser_admin_bypass.sql'),
      'utf8',
    );
    expect(adminMigration).toContain('DROP POLICY IF EXISTS "Allow admins all access to chat_sessions"');
    expect(adminMigration).toContain('DROP POLICY IF EXISTS "Admins manage payment webhook events"');
    expect(adminMigration).not.toContain('CREATE POLICY');

    const finalMigration = fs.readFileSync(
      path.join(process.cwd(), 'supabase/migrations/zzzz_20260820_remove_browser_admin_bypass.sql'),
      'utf8',
    );
    expect(finalMigration).toContain('DROP POLICY IF EXISTS "Allow admins access to system_incidents"');
    expect(finalMigration).toContain('DROP POLICY IF EXISTS "Admins manage delivery effects"');
    expect(finalMigration).not.toMatch(/client_id\s+IS\s+NULL/i);

    const inboundMigration = fs.readFileSync(
      path.join(process.cwd(), 'supabase/migrations/20260820_zz_inbound_webhook_integrity.sql'),
      'utf8',
    );
    expect(inboundMigration).toMatch(/UNIQUE\s*\(provider,\s*client_id,\s*event_key\)/i);
    expect(inboundMigration).toContain(
      'REVOKE ALL ON TABLE public.inbound_webhook_events FROM anon, authenticated',
    );
  });
});
