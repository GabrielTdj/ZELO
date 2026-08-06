import { test, expect } from '@playwright/test';
import { normalizePhoneNumber } from '../../src/lib/phone-normalizer';

test.describe('Phone Normalizer Unit Tests (src/lib/phone-normalizer.ts)', () => {
  test('should return empty string for null, undefined, or empty inputs', () => {
    expect(normalizePhoneNumber('')).toBe('');
    expect(normalizePhoneNumber(null as any)).toBe('');
    expect(normalizePhoneNumber(undefined as any)).toBe('');
  });

  test('should strip all non-numeric characters (spaces, dashes, parens, plus sign)', () => {
    expect(normalizePhoneNumber('+55 (11) 99999-8888')).toBe('5511999998888');
    expect(normalizePhoneNumber('+52 1 55 1234-5678')).toBe('525512345678');
    expect(normalizePhoneNumber('   54 9 11 2345 6789   ')).toBe('541123456789');
    expect(normalizePhoneNumber('phone: +55 (21) 98765-4321')).toBe('5521987654321');
  });

  test('should normalize Mexico (+52) mobile numbers by stripping extra "1" prefix when 13 digits long', () => {
    expect(normalizePhoneNumber('5215512345678')).toBe('525512345678');
    expect(normalizePhoneNumber('+5215512345678')).toBe('525512345678');
    expect(normalizePhoneNumber('525512345678')).toBe('525512345678');
    expect(normalizePhoneNumber('521551234567')).toBe('521551234567');
  });

  test('should normalize Argentina (+54) mobile numbers by stripping extra "9" prefix when 13 digits long', () => {
    expect(normalizePhoneNumber('5491123456789')).toBe('541123456789');
    expect(normalizePhoneNumber('+54 9 11 2345 6789')).toBe('541123456789');
    expect(normalizePhoneNumber('541123456789')).toBe('541123456789');
    expect(normalizePhoneNumber('549112345678')).toBe('549112345678');
  });

  test('should process other LatAm numbers cleanly without altering valid digits', () => {
    expect(normalizePhoneNumber('+55 11 98888-7777')).toBe('5511988887777');
    expect(normalizePhoneNumber('+57 300 123 4567')).toBe('573001234567');
    expect(normalizePhoneNumber('+56 9 1234 5678')).toBe('56912345678');
    expect(normalizePhoneNumber('+51 912 345 678')).toBe('51912345678');
  });

  test('should auto-prepend default country code (55) for local 10/11 digit numbers without leading "+"', () => {
    expect(normalizePhoneNumber('11999998888')).toBe('5511999998888');
    expect(normalizePhoneNumber('(11) 98888-7777')).toBe('5511988887777');
    expect(normalizePhoneNumber('1133334444')).toBe('551133334444');
    expect(normalizePhoneNumber('+51 912 345 678')).toBe('51912345678');
  });
});
