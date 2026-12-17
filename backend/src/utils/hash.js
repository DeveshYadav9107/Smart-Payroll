import crypto from 'crypto';
import bcrypt from 'bcryptjs';

const BCRYPT_ROUNDS = 12;

export async function hashPassword(plainPassword) {
  return bcrypt.hash(String(plainPassword), BCRYPT_ROUNDS);
}

export async function comparePassword(plainPassword, passwordHash) {
  if (!plainPassword || !passwordHash) {
    return false;
  }
  return bcrypt.compare(String(plainPassword), passwordHash);
}

/**
 * Deterministic SHA-256 hex digest for Refresh Tokens & OTPs stored in PostgreSQL.
 */
export function sha256Hash(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}
