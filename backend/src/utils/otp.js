import crypto from 'crypto';

/**
 * Generates a cryptographically secure 6-digit numeric OTP string.
 */
export function generateOtp(digits = 6) {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits;
  return String(crypto.randomInt(min, max));
}

export function getOtpExpiryDate(minutes = 5) {
  return new Date(Date.now() + minutes * 60 * 1000);
}
