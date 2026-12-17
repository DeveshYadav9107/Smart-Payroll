import crypto from 'crypto';
import jwt from 'jsonwebtoken';

function requireSecret(key) {
  const secret = process.env[key];
  if (!secret || String(secret).trim() === '') {
    throw new Error(`${key} is not configured in environment.`);
  }
  return secret;
}

/**
 * Signs a short-lived Access Token with standard payload { sub, role, email }.
 */
export function signAccessToken({ sub, role, email }) {
  const secret = requireSecret('JWT_ACCESS_SECRET');
  const expiresIn = process.env.JWT_ACCESS_EXPIRES_IN;
  if (!expiresIn) {
    throw new Error('JWT_ACCESS_EXPIRES_IN is not configured in environment.');
  }

  return jwt.sign({ sub, role, email }, secret, { expiresIn });
}

export function verifyAccessToken(token) {
  const secret = requireSecret('JWT_ACCESS_SECRET');
  return jwt.verify(token, secret);
}

/**
 * Signs a Refresh Token with unique jwtid so rapid rotations always produce distinct hashes.
 */
export function signRefreshToken({ sub, role, email }) {
  const secret = requireSecret('JWT_REFRESH_SECRET');
  const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN;
  if (!expiresIn) {
    throw new Error('JWT_REFRESH_EXPIRES_IN is not configured in environment.');
  }

  return jwt.sign({ sub, role, email }, secret, {
    expiresIn,
    jwtid: crypto.randomUUID(),
  });
}

export function verifyRefreshToken(token) {
  const secret = requireSecret('JWT_REFRESH_SECRET');
  return jwt.verify(token, secret);
}

/**
 * Reads the exact expiration timestamp from a signed JWT.
 */
export function getTokenExpiryDate(token) {
  const decoded = jwt.decode(token);
  if (!decoded || typeof decoded === 'string' || !decoded.exp) {
    throw new Error('Unable to determine token expiration.');
  }
  return new Date(decoded.exp * 1000);
}
