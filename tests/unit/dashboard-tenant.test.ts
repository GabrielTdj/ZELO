import { test, expect } from '@playwright/test';
import { resolveDashboardTenantAccess } from '@/lib/dashboard-tenant';

test.describe('dashboard tenant navigation boundary', () => {
  test('rejects a missing authenticated tenant without selecting a default', () => {
    expect(resolveDashboardTenantAccess(null, null)).toEqual({
      kind: 'denied',
      reason: 'missing_profile_tenant',
    });
    expect(resolveDashboardTenantAccess(undefined, 'tenant-a')).toEqual({
      kind: 'denied',
      reason: 'missing_profile_tenant',
    });
  });

  test('rejects a requested tenant different from the authenticated profile', () => {
    expect(resolveDashboardTenantAccess('tenant-a', 'tenant-b')).toEqual({
      kind: 'denied',
      reason: 'tenant_mismatch',
    });
  });

  test('only canonicalizes an absent query parameter to the authenticated tenant', () => {
    expect(resolveDashboardTenantAccess('tenant-a', null)).toEqual({
      kind: 'redirect',
      clientId: 'tenant-a',
    });
    expect(resolveDashboardTenantAccess('tenant-a', 'tenant-a')).toEqual({
      kind: 'authorized',
      clientId: 'tenant-a',
    });
  });
});
