export type DashboardTenantResolution =
  | { kind: 'denied'; reason: 'missing_profile_tenant' | 'tenant_mismatch' }
  | { kind: 'redirect'; clientId: string }
  | { kind: 'authorized'; clientId: string };

/**
 * Resolves the dashboard tenant from the authenticated profile only.
 * The query-string value is a navigation hint, never an authority source.
 */
export function resolveDashboardTenantAccess(
  profileClientId: string | null | undefined,
  requestedClientId: string | null | undefined,
): DashboardTenantResolution {
  if (!profileClientId) {
    return { kind: 'denied', reason: 'missing_profile_tenant' };
  }

  if (requestedClientId && requestedClientId !== profileClientId) {
    return { kind: 'denied', reason: 'tenant_mismatch' };
  }

  if (!requestedClientId) {
    return { kind: 'redirect', clientId: profileClientId };
  }

  return { kind: 'authorized', clientId: profileClientId };
}
