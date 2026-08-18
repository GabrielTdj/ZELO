/**
 * Zelo.AI - Admin System Diagnostics & Preflight Status Types
 */

export type HealthStatus = 'ok' | 'error' | 'degraded' | 'unconfigured';

export interface ServiceHealth {
  status: HealthStatus;
  latencyMs?: number;
  message?: string;
  detail?: Record<string, unknown>;
}

export interface PreflightStatusResponse {
  timestamp: string;
  overall_status: 'healthy' | 'degraded' | 'unhealthy';
  services: {
    database: ServiceHealth;
    ai_engine: ServiceHealth;
    evolution_api: ServiceHealth;
  };
  dlq_pending_count: number;
}
