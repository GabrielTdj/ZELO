import { test, expect } from '@playwright/test';
import {
  getDictionary,
  getCurrencyDetails,
  formatDate,
  formatTime,
  formatCurrency,
  dictionaries,
} from '../../src/lib/i18n';

test.describe('i18n & Internationalization Unit Tests (src/lib/i18n.ts)', () => {
  test.describe('getDictionary Tests', () => {
    test('should default to pt-BR dictionary when locale is undefined or null', () => {
      expect(getDictionary(undefined)).toBe(dictionaries['pt-BR']);
      expect(getDictionary(null as any)).toBe(dictionaries['pt-BR']);
      expect(getDictionary('')).toBe(dictionaries['pt-BR']);
    });

    test('should return correct translation dictionary for supported locales', () => {
      expect(getDictionary('pt-BR')).toBe(dictionaries['pt-BR']);
      expect(getDictionary('en-US')).toBe(dictionaries['en-US']);
      expect(getDictionary('es-ES')).toBe(dictionaries['es-ES']);
      expect(getDictionary('es-MX')).toBe(dictionaries['es-MX']);
      expect(getDictionary('es-CO')).toBe(dictionaries['es-CO']);
      expect(getDictionary('es-AR')).toBe(dictionaries['es-AR']);
    });

    test('should handle locale prefix fallbacks correctly (en-GB -> en-US, es-CL -> es-ES)', () => {
      expect(getDictionary('en-GB')).toBe(dictionaries['en-US']);
      expect(getDictionary('en')).toBe(dictionaries['en-US']);
      expect(getDictionary('es-CL')).toBe(dictionaries['es-ES']);
      expect(getDictionary('es')).toBe(dictionaries['es-ES']);
    });

    test('should verify dictionary structure completeness across all locales', () => {
      const locales: (keyof typeof dictionaries)[] = ['pt-BR', 'en-US', 'es-ES', 'es-MX', 'es-CO', 'es-AR'];

      locales.forEach((loc) => {
        const dict = dictionaries[loc];
        expect(dict.nav.login).toBeTruthy();
        expect(dict.nav.signup).toBeTruthy();
        expect(dict.hero.ctaPrimary).toBeTruthy();
        expect(dict.solutions.card1Title).toBeTruthy();
        expect(dict.calculator.timeSaved).toBeTruthy();
        expect(dict.dashboard.welcome).toBeTruthy();
        expect(dict.chat.statusCompleted).toBeTruthy();
      });
    });
  });

  test.describe('getCurrencyDetails Tests', () => {
    test('should return correct currency code and symbol per locale', () => {
      expect(getCurrencyDetails('pt-BR')).toEqual({ currency: 'BRL', symbol: 'R$' });
      expect(getCurrencyDetails('en-US')).toEqual({ currency: 'USD', symbol: '$' });
      expect(getCurrencyDetails('es-ES')).toEqual({ currency: 'EUR', symbol: '€' });
    });

    test('should allow custom symbol override', () => {
      expect(getCurrencyDetails('pt-BR', 'R$ (BRL)')).toEqual({
        currency: 'BRL',
        symbol: 'R$ (BRL)',
      });
      expect(getCurrencyDetails('en-US', 'US$')).toEqual({
        currency: 'USD',
        symbol: 'US$',
      });
    });

    test('should default to pt-BR BRL currency when locale is missing', () => {
      expect(getCurrencyDetails()).toEqual({ currency: 'BRL', symbol: 'R$' });
    });
  });

  test.describe('formatDate & formatTime Tests', () => {
    test('should format Date object and ISO string cleanly', () => {
      const isoString = '2026-07-29T15:00:00Z';
      const dateObj = new Date(isoString);

      const formattedStr = formatDate(isoString, 'pt-BR');
      const formattedObj = formatDate(dateObj, 'pt-BR');

      expect(formattedStr).toBeTruthy();
      expect(formattedObj).toBe(formattedStr);
    });

    test('should format time string cleanly', () => {
      const isoString = '2026-07-29T15:30:00Z';
      const formattedTime = formatTime(isoString, 'pt-BR');

      expect(formattedTime).toBeTruthy();
      expect(formattedTime).toMatch(/\d{2}:\d{2}/);
    });
  });

  test.describe('formatCurrency Tests', () => {
    test('should format currency numbers according to specified locale', () => {
      const amount = 1500.5;

      const brl = formatCurrency(amount, 'pt-BR');
      expect(brl).toContain('1.500,50');

      const usd = formatCurrency(amount, 'en-US');
      expect(usd).toContain('1,500.50');
    });

    test('should handle zero and negative numbers', () => {
      expect(formatCurrency(0, 'pt-BR')).toContain('0,00');
      expect(formatCurrency(-50, 'pt-BR')).toContain('50,00');
    });
  });
});
