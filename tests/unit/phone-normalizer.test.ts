import { test, expect } from '@playwright/test';
import {
  normalizePhoneNumber,
  validateWhatsAppPhoneNumber,
  VALID_BRAZILIAN_DDDS,
} from '../../src/lib/phone-normalizer';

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

  test('validateWhatsAppPhoneNumber: accepts valid Brazilian mobile and landline numbers', () => {
    const validMobile = validateWhatsAppPhoneNumber('+55 (11) 99999-8888');
    expect(validMobile.valid).toBe(true);
    expect(validMobile.normalized).toBe('5511999998888');

    const validLandline = validateWhatsAppPhoneNumber('+55 11 3333-4444');
    expect(validLandline.valid).toBe(true);
    expect(validLandline.normalized).toBe('551133334444');

    const validLandline2 = validateWhatsAppPhoneNumber('+55 11 2222-3333');
    expect(validLandline2.valid).toBe(true);
    expect(validLandline2.normalized).toBe('551122223333');

    const localMobile = validateWhatsAppPhoneNumber('21987654321');
    expect(localMobile.valid).toBe(true);
    expect(localMobile.normalized).toBe('5521987654321');
  });

  test('validateWhatsAppPhoneNumber: rejects invalid Brazilian DDDs and invalid formats', () => {
    expect(VALID_BRAZILIAN_DDDS.has('11')).toBe(true);
    expect(VALID_BRAZILIAN_DDDS.has('00')).toBe(false);
    expect(VALID_BRAZILIAN_DDDS.has('20')).toBe(false);

    const invalidDdd1 = validateWhatsAppPhoneNumber('5500999998888');
    expect(invalidDdd1.valid).toBe(false);
    expect(invalidDdd1.error).toContain('Invalid Brazilian area code (DDD)');

    const invalidDdd2 = validateWhatsAppPhoneNumber('+55 20 99999-8888');
    expect(invalidDdd2.valid).toBe(false);

    // Brazilian mobile number (13 digits) missing 9
    const missing9 = validateWhatsAppPhoneNumber('5511899998888');
    expect(missing9.valid).toBe(false);
    expect(missing9.error).toContain('Brazilian mobile numbers must start with digit 9');

    // 12-digit Brazilian numbers missing the 9th digit (obsolete mobile prefixes 6, 7, 8, 9)
    const missing9thDigit8 = validateWhatsAppPhoneNumber('551188888888');
    expect(missing9thDigit8.valid).toBe(false);
    expect(missing9thDigit8.error).toContain('Brazilian landlines must begin with 2, 3, 4, or 5 after DDD');

    const missing9thDigit7 = validateWhatsAppPhoneNumber('551178888888');
    expect(missing9thDigit7.valid).toBe(false);
    expect(missing9thDigit7.error).toContain('Brazilian landlines must begin with 2, 3, 4, or 5 after DDD');

    const missing9thDigit6 = validateWhatsAppPhoneNumber('551168888888');
    expect(missing9thDigit6.valid).toBe(false);
    expect(missing9thDigit6.error).toContain('Brazilian landlines must begin with 2, 3, 4, or 5 after DDD');

    const missing9thDigit9 = validateWhatsAppPhoneNumber('551198888888');
    expect(missing9thDigit9.valid).toBe(false);
    expect(missing9thDigit9.error).toContain('Brazilian landlines must begin with 2, 3, 4, or 5 after DDD');
  });

  test('validateWhatsAppPhoneNumber: rejects empty, too short, or leading zero inputs', () => {
    expect(validateWhatsAppPhoneNumber('').valid).toBe(false);
    expect(validateWhatsAppPhoneNumber('12345').valid).toBe(false);
    expect(validateWhatsAppPhoneNumber('011999998888').valid).toBe(false);
  });

  test('validateWhatsAppPhoneNumber: supports valid international numbers', () => {
    const usNumber = validateWhatsAppPhoneNumber('+1 (415) 555-2671');
    expect(usNumber.valid).toBe(true);
    expect(usNumber.normalized).toBe('14155552671');

    const mxNumber = validateWhatsAppPhoneNumber('+52 1 55 1234-5678');
    expect(mxNumber.valid).toBe(true);
    expect(mxNumber.normalized).toBe('525512345678');

    const unknownDdi = validateWhatsAppPhoneNumber('+999 1234 5678');
    expect(unknownDdi.valid).toBe(false);
    expect(unknownDdi.error).toContain('valid country code (DDI)');
  });
});
