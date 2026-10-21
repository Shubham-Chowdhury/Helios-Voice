/**
 * Find My Yojna — Input Validation Utilities (validation.ts)
 * Type-safe validators for citizen forms, contact inputs, and sanitization.
 *
 * PRIVACY COMPLIANCE:
 * Aadhaar numbers, bank credentials, and OTPs are explicitly not validated or handled.
 */

/**
 * Validates standard email address syntax.
 */
export function validateEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const pattern = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
  return pattern.test(email.trim());
}

/**
 * Validates a 10-digit Indian mobile number (optionally with +91 or 0 prefix).
 */
export function validateIndianMobile(phone: string): boolean {
  if (!phone || typeof phone !== 'string') return false;
  // Matches 6, 7, 8, 9 followed by 9 digits
  const cleaned = phone.replace(/[\s\-()]/g, '');
  const pattern = /^(?:\+91|91|0)?[6-9]\d{9}$/;
  return pattern.test(cleaned);
}

/**
 * Validates 6-digit Indian Postal PIN Code.
 */
export function validatePincode(pincode: string): boolean {
  if (!pincode || typeof pincode !== 'string') return false;
  // Indian PIN codes are 6 digits, first digit non-zero (1-9)
  const pattern = /^[1-9][0-9]{5}$/;
  return pattern.test(pincode.trim());
}

/**
 * Validates reasonable citizen age range (0 to 125).
 */
export function validateAge(age: number | string): boolean {
  const num = typeof age === 'number' ? age : parseInt(age, 10);
  return Number.isInteger(num) && num >= 0 && num <= 125;
}

/**
 * Sanitizes generic user text input by stripping executable tags and script markers.
 */
export function sanitizeTextInput(input: string): string {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim();
}

/**
 * Masks a mobile phone number for safe display (e.g. "+91 9876543210" -> "+91 XXXXX 43210").
 */
export function maskMobile(phone: string | null | undefined): string {
  if (!phone) return '';
  const cleaned = phone.replace(/[\s\-()]/g, '');
  if (cleaned.length < 10) return cleaned;

  const last4 = cleaned.slice(-4);
  return `+91 XXXXX ${last4}`;
}
