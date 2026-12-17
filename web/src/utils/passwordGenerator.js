function randomIndex(max) {
  const arr = new Uint32Array(1);
  window.crypto.getRandomValues(arr);
  return arr[0] % max;
}

const UPPER_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER_CHARS = 'abcdefghjkmnpqrstuvwxyz';
const SYMBOLS = '@#$';

/**
 * Generates an 8-character readable password (e.g. Rms@7429 style) containing
 * uppercase, lowercase, symbol, and 4 digits so it passes all backend policies.
 */
export function generateStrongPassword() {
  const u = UPPER_CHARS[randomIndex(UPPER_CHARS.length)];
  const l1 = LOWER_CHARS[randomIndex(LOWER_CHARS.length)];
  const l2 = LOWER_CHARS[randomIndex(LOWER_CHARS.length)];
  const sym = SYMBOLS[randomIndex(SYMBOLS.length)];
  const num = String(1000 + randomIndex(9000));
  return `${u}${l1}${l2}${sym}${num}`;
}
