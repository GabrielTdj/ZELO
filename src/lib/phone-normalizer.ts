/**
 * Utility to clean, normalize, and validate phone numbers for WhatsApp and Latin American / international formats.
 * Strips formatting characters and handles mobile carrier prefix anomalies (like Mexico's '1' and Argentina's '9').
 */

export const VALID_BRAZILIAN_DDDS = new Set([
  '11', '12', '13', '14', '15', '16', '17', '18', '19',
  '21', '22', '24', '27', '28',
  '31', '32', '33', '34', '35', '37', '38',
  '41', '42', '43', '44', '45', '46', '47', '48', '49',
  '51', '53', '54', '55',
  '61', '62', '63', '64', '65', '66', '67', '68', '69',
  '71', '73', '74', '75', '77', '79',
  '81', '82', '83', '84', '85', '86', '87', '88', '89',
  '91', '92', '93', '94', '95', '96', '97', '98', '99',
]);

export interface PhoneValidationResult {
  valid: boolean;
  normalized?: string;
  error?: string;
}

export function normalizePhoneNumber(phone: string, defaultCountryCode: string = '55'): string {
  if (!phone) return '';

  const hasPlusPrefix = phone.trim().startsWith('+');

  // 1. Strip all non-numeric characters
  let cleaned = phone.replace(/\D/g, '');
  if (!cleaned) return '';

  // 2. Handle Mexico (+52) mobile number format:
  // WhatsApp JIDs from Mexico mobile users often arrive as '521XXXXXXXXXX' (13 digits).
  // The official sending format or standard search key is usually '52XXXXXXXXXX' (12 digits).
  // If the number starts with '521' and is 13 digits long, remove the '1'.
  if (cleaned.startsWith('521') && cleaned.length === 13) {
    cleaned = '52' + cleaned.substring(3);
  }

  // 3. Handle Argentina (+54) mobile number format:
  // WhatsApp JIDs from Argentina often arrive as '549XXXXXXXXXX' (13 digits).
  // Standard format without the mobile '9' prefix is '54XXXXXXXXXX' (12 digits).
  // If the number starts with '549' and is 13 digits long, remove the '9'.
  if (cleaned.startsWith('549') && cleaned.length === 13) {
    cleaned = '54' + cleaned.substring(3);
  }

  // 4. Handle local 10 or 11 digit numbers without DDI prefix (e.g. 11988887777 or 1133334444)
  // Prepend default country code (55 for Brazil) if no leading '+' was provided and number is 10/11 digits.
  if (!hasPlusPrefix && (cleaned.length === 10 || cleaned.length === 11) && defaultCountryCode) {
    const cleanDdi = defaultCountryCode.replace(/\D/g, '');
    if (!cleaned.startsWith(cleanDdi)) {
      cleaned = cleanDdi + cleaned;
    }
  }

  return cleaned;
}

export function validateWhatsAppPhoneNumber(phone: string): PhoneValidationResult {
  if (!phone || typeof phone !== 'string' || phone.trim().length === 0) {
    return { valid: false, error: 'Phone number cannot be empty.' };
  }

  const normalized = normalizePhoneNumber(phone);
  if (!normalized || normalized.length < 10 || normalized.length > 15) {
    return { valid: false, error: 'Phone number must have between 10 and 15 digits.' };
  }

  if (normalized.startsWith('0')) {
    return { valid: false, error: 'Phone number must not start with 0.' };
  }

  // Brazilian Number Validation (DDI 55)
  if (normalized.startsWith('55')) {
    if (normalized.length !== 12 && normalized.length !== 13) {
      return { valid: false, error: 'Brazilian phone number must have 12 (landline) or 13 (mobile) digits.' };
    }
    const ddd = normalized.substring(2, 4);
    if (!VALID_BRAZILIAN_DDDS.has(ddd)) {
      return { valid: false, error: `Invalid Brazilian area code (DDD): ${ddd}` };
    }
    // If 12 digits (landline), must start with 2, 3, 4, or 5 after the DDD
    if (normalized.length === 12 && !/^[2-5]/.test(normalized.substring(4))) {
      return {
        valid: false,
        error: 'Brazilian landlines must begin with 2, 3, 4, or 5 after DDD. Mobile numbers require 9 digits.',
      };
    }
    // If 13 digits (mobile), 9th digit must be '9'
    if (normalized.length === 13 && normalized.charAt(4) !== '9') {
      return { valid: false, error: 'Brazilian mobile numbers must start with digit 9 after the DDD.' };
    }
    return { valid: true, normalized };
  }

  // International Number Validation
  const knownDdis = ['1', '52', '54', '56', '57', '51', '58', '591', '593', '595', '598', '351', '34', '44', '33', '49', '39', '81', '86'];
  const hasKnownDdi = knownDdis.some((ddi) => normalized.startsWith(ddi));
  if (!hasKnownDdi) {
    return { valid: false, error: 'Phone number must include a valid country code (DDI).' };
  }

  return { valid: true, normalized };
}
