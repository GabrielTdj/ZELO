/**
 * Pure, side-effect free client-safe template interpolation utilities for broadcast campaigns.
 */

export interface BroadcastContactInput {
  phone: string;
  name?: string;
  [key: string]: string | undefined;
}

/**
 * Interpolates variables inside a template string.
 * Example: "Olá {{name}}, seu cupom é {{coupon}}" -> "Olá Ana, seu cupom é DESC10"
 */
export function interpolateTemplate(
  templateText: string,
  variables: Record<string, string | undefined>
): string {
  if (!templateText) return '';
  return templateText.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
    const val = variables[key];
    return val !== undefined && val !== null ? String(val) : '';
  });
}

/**
 * Extracts unique variable keys from template text.
 * Example: "Olá {{name}}, seu cupom {{code}}" -> ["name", "code"]
 */
export function extractTemplateVariables(templateText: string): string[] {
  if (!templateText) return [];
  const matches = templateText.match(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g) || [];
  const keys = matches.map((m) => m.replace(/[\{\}\s]/g, ''));
  return Array.from(new Set(keys));
}

/**
 * Calculates pacing delay with random jitter (±1s) in milliseconds.
 * Enforces a minimum safety boundary of 1000ms.
 */
export function calculatePacingDelay(delaySeconds: number): number {
  const base = Math.max(1, delaySeconds || 3);
  // Random jitter between -1s and +1s
  const jitter = Math.random() * 2 - 1;
  const targetSeconds = Math.max(1, base + jitter);
  return Math.round(targetSeconds * 1000);
}
