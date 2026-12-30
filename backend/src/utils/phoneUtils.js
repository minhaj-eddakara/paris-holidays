/**
 * Normalizes mobile phone numbers for consistent storage and verification.
 * Indian 10-digit numbers and +91 / 91 prefixed numbers normalize to last 10 digits
 * for matching, while preserving clean display formatting.
 */
function digitsOnly(input) {
  return String(input || '').replace(/\D/g, '');
}

function normalizePhone(input) {
  const digits = digitsOnly(input);
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

function isValidMobile(input) {
  const normalized = normalizePhone(input);
  // Support 10-digit Indian mobile numbers (6-9 start) or international 10-15 digits
  if (/^[6-9]\d{9}$/.test(normalized)) return true;
  const raw = digitsOnly(input);
  return raw.length >= 10 && raw.length <= 15;
}

function formatDisplayPhone(input) {
  const normalized = normalizePhone(input);
  if (normalized.length === 10) {
    return `+91 ${normalized.slice(0, 5)} ${normalized.slice(5)}`;
  }
  return String(input || '').trim();
}

module.exports = {
  digitsOnly,
  normalizePhone,
  isValidMobile,
  formatDisplayPhone,
};
