import { test, expect } from '@playwright/test';
import { LANGUAGE_OPTIONS, LanguageOption } from '../../src/components/LanguageSelector';

test.describe('LanguageSelector Component & SVG Flag Verification', () => {
  test('should provide valid language options with sigla and SVG components', () => {
    expect(LANGUAGE_OPTIONS.length).toBeGreaterThanOrEqual(3);

    const codes = LANGUAGE_OPTIONS.map((l: LanguageOption) => l.code);
    expect(codes).toContain('pt-BR');
    expect(codes).toContain('es-ES');
    expect(codes).toContain('en-US');

    LANGUAGE_OPTIONS.forEach((option: LanguageOption) => {
      expect(option.sigla).toBeTruthy();
      expect(option.label).toBeTruthy();
      expect(typeof option.FlagComponent).toBe('function');
    });
  });

  test('should enforce Windows Rule: No Unicode Flag Emojis in labels', () => {
    // Flag emojis in range U+1F1E6 to U+1F1FF
    const flagEmojiRegex = /[\uD83C][\uDDE6-\uDDFF][\uD83C][\uDDE6-\uDDFF]/;

    LANGUAGE_OPTIONS.forEach((option: LanguageOption) => {
      expect(option.label).not.toMatch(flagEmojiRegex);
    });
  });
});
