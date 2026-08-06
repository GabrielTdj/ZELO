/**
 * Utility to clean and normalize phone numbers for Latin American countries.
 * Strips formatting characters and handles mobile carrier prefix anomalies (like Mexico's '1' and Argentina's '9').
 */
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
