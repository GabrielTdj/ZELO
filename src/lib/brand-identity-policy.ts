const TEXT_FIELDS = [
  'tone_of_voice',
  'unique_value_proposition',
  'niche',
  'business_name',
  'flagship_offer',
] as const;
const LIST_FIELDS = ['primary_pain_points', 'common_objections'] as const;

function boundedText(value: unknown, max = 1_000): string | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim();
  return normalized.length > 0 && normalized.length <= max ? normalized : null;
}

function boundedList(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > 10) return null;
  const items = value.map((item) => boundedText(item, 500));
  return items.every((item): item is string => Boolean(item)) ? items : null;
}

/**
 * Extracts only editorial fields that a model-derived proposal may change.
 * Provider IDs, owner contacts, webhook URLs and other operational keys are
 * intentionally absent and therefore cannot be overwritten by review.
 */
export function pickEditableBrandIdentity(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const source = value as Record<string, unknown>;
  const result: Record<string, unknown> = {};

  for (const key of TEXT_FIELDS) {
    const text = boundedText(source[key]);
    if (text) result[key] = text;
  }
  for (const key of LIST_FIELDS) {
    const list = boundedList(source[key]);
    if (list) result[key] = list;
  }

  if (typeof source.tone_attributes === 'string') {
    const text = boundedText(source.tone_attributes, 500);
    if (text) result.tone_attributes = text;
  } else {
    const list = boundedList(source.tone_attributes);
    if (list) result.tone_attributes = list;
  }

  if (source.colors && typeof source.colors === 'object' && !Array.isArray(source.colors)) {
    const colors: Record<string, string> = {};
    for (const key of ['primary', 'secondary', 'accent', 'background', 'text']) {
      const color = (source.colors as Record<string, unknown>)[key];
      if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) colors[key] = color.toLowerCase();
    }
    if (Object.keys(colors).length > 0) result.colors = colors;
  }

  if (source.fonts && typeof source.fonts === 'object' && !Array.isArray(source.fonts)) {
    const fonts: Record<string, string> = {};
    for (const key of ['heading', 'body']) {
      const font = boundedText((source.fonts as Record<string, unknown>)[key], 100);
      if (font) fonts[key] = font;
    }
    if (Object.keys(fonts).length > 0) result.fonts = fonts;
  }

  if (Array.isArray(source.brand_angles) && source.brand_angles.length <= 3) {
    const angles = source.brand_angles.map((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
      const record = item as Record<string, unknown>;
      const name = boundedText(record.name, 200);
      const headline = boundedText(record.headline, 300);
      const subheadline = boundedText(record.subheadline, 500);
      const angleType = record.angle_type;
      if (!name || !headline || !subheadline || !['pain', 'uvp', 'risk_free'].includes(String(angleType))) return null;
      return { name, headline, subheadline, angle_type: angleType };
    });
    if (angles.every((item) => item !== null)) result.brand_angles = angles;
  }

  return result;
}

export function mergeEditableBrandIdentity(current: unknown, proposed: unknown): Record<string, unknown> {
  const base = current && typeof current === 'object' && !Array.isArray(current)
    ? { ...(current as Record<string, unknown>) }
    : {};
  return { ...base, ...pickEditableBrandIdentity(proposed) };
}

export function restoreEditableBrandIdentity(current: unknown, proposed: unknown, previous: unknown): Record<string, unknown> {
  const restored = current && typeof current === 'object' && !Array.isArray(current)
    ? { ...(current as Record<string, unknown>) }
    : {};
  const proposedPatch = pickEditableBrandIdentity(proposed);
  const previousPatch = pickEditableBrandIdentity(previous);
  for (const key of Object.keys(proposedPatch)) {
    if (Object.prototype.hasOwnProperty.call(previousPatch, key)) restored[key] = previousPatch[key];
    else delete restored[key];
  }
  return restored;
}
