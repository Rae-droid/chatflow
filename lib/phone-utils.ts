/**
 * Phone number utilities for E.164 format normalization and validation
 */

/**
 * Normalize phone number to E.164 format
 * @param phone Raw phone number string
 * @returns Normalized phone number in E.164 format
 */
export function normalizePhoneNumber(phone: string): string {
  // Remove all non-digit characters except leading +
  let cleaned = phone.replace(/[^\d+]/g, '');

  // Remove leading + if present, we'll add it back
  if (cleaned.startsWith('+')) {
    cleaned = cleaned.slice(1);
  }

  // Remove leading zeros for country code handling
  cleaned = cleaned.replace(/^0+/, '');

  // Handle different lengths
  if (cleaned.length === 10) {
    // Assume US/Canada number
    return `+1${cleaned}`;
  } else if (cleaned.length === 11) {
    // Could be US/Canada with leading 1, or another country code
    if (cleaned.startsWith('1')) {
      return `+${cleaned}`;
    }
    return `+${cleaned}`;
  } else if (cleaned.length >= 11) {
    // Assume it's a country code + number
    return `+${cleaned}`;
  }

  // Fallback for shorter numbers - prepend 1 if too short
  return `+1${cleaned}`;
}

/**
 * Validate phone number format
 * @param phone Phone number to validate
 * @returns true if valid, false otherwise
 */
export function isValidPhoneNumber(phone: string): boolean {
  const normalized = normalizePhoneNumber(phone);
  // Remove + and check if we have at least 10 digits
  const digits = normalized.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

/**
 * Format phone number for display
 * @param phone Phone number in E.164 format or raw format
 * @returns Formatted phone number for display
 */
export function formatPhoneNumberForDisplay(phone: string): string {
  const normalized = normalizePhoneNumber(phone);
  const digits = normalized.replace(/\D/g, '');

  // Handle US/Canada format
  if (digits.startsWith('1') && digits.length === 11) {
    const area = digits.slice(1, 4);
    const exchange = digits.slice(4, 7);
    const subscriber = digits.slice(7);
    return `+1 (${area}) ${exchange}-${subscriber}`;
  }

  // Default format: +{country}{number}
  if (digits.length > 10) {
    const countryCode = digits.slice(0, digits.length - 10);
    const areaCode = digits.slice(-10, -7);
    const exchange = digits.slice(-7, -4);
    const subscriber = digits.slice(-4);
    return `+${countryCode} (${areaCode}) ${exchange}-${subscriber}`;
  }

  return normalized;
}

/**
 * Extract country code from phone number
 * @param phone Phone number in E.164 format
 * @returns Country code (e.g., '1' for US)
 */
export function getCountryCode(phone: string): string {
  const normalized = normalizePhoneNumber(phone);
  const match = normalized.match(/^\+(\d{1,3})/);
  return match ? match[1] : '1';
}

/**
 * Mask phone number for display (e.g., for privacy)
 * @param phone Phone number to mask
 * @returns Masked phone number
 */
export function maskPhoneNumber(phone: string): string {
  const normalized = normalizePhoneNumber(phone);
  // Show only last 4 digits
  const lastFour = normalized.slice(-4);
  return `***${lastFour}`;
}
