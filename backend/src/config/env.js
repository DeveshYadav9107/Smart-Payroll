import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const ENV_GROUPS = {
  required: [
    'NODE_ENV',
    'PORT',
    'CLIENT_ORIGIN',
    'DATABASE_URL',
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_SECRET',
    'JWT_ACCESS_EXPIRES_IN',
    'JWT_REFRESH_EXPIRES_IN',
  ],
  storage: [
    'STORAGE_ENDPOINT',
    'STORAGE_REGION',
    'STORAGE_BUCKET',
    'STORAGE_ACCESS_KEY_ID',
    'STORAGE_SECRET_ACCESS_KEY',
  ],
  smtp: [
    'SMTP_HOST',
    'SMTP_PORT',
    'SMTP_USER',
    'SMTP_PASS',
    'SMTP_FROM',
  ],
  seed: [
    'DEFAULT_ADMIN_EMAIL',
    'DEFAULT_ADMIN_PASSWORD',
    'DEFAULT_STAFF_ID',
    'DEFAULT_STAFF_EMAIL',
    'DEFAULT_STAFF_PASSWORD',
    'DEFAULT_STUDENT_ROLL',
    'DEFAULT_STUDENT_EMAIL',
    'DEFAULT_STUDENT_PASSWORD',
  ],
};

function findEmptyKeys(keys) {
  return keys.filter((key) => {
    const val = process.env[key];
    return val === undefined || String(val).trim() === '';
  });
}

/**
 * Inspects environment variables and prints a clean summary of any keys
 * that are still empty in backend/.env without throwing a stack trace.
 */
export function inspectEnv() {
  const missingRequired = findEmptyKeys(ENV_GROUPS.required);
  const missingStorage = findEmptyKeys(ENV_GROUPS.storage);
  const missingSmtp = findEmptyKeys(ENV_GROUPS.smtp);
  const missingSeed = findEmptyKeys(ENV_GROUPS.seed);

  return {
    ok: missingRequired.length === 0,
    missingRequired,
    missingStorage,
    missingSmtp,
    missingSeed,
  };
}

/**
 * Prints a readable startup report for empty environment keys.
 * Returns true if all core required env vars are populated, false otherwise.
 */
export function validateEnvOnStartup() {
  const report = inspectEnv();
  const hasAnyMissing =
    report.missingRequired.length > 0 ||
    report.missingStorage.length > 0 ||
    report.missingSmtp.length > 0 ||
    report.missingSeed.length > 0;

  if (!hasAnyMissing) {
    return true;
  }

  console.log('\n============================================================');
  console.log(' Smart-Payroll Environment Configuration Check (backend/.env)');
  console.log('============================================================');

  if (report.missingRequired.length > 0) {
    console.log('\n[REQUIRED - Core Server, Database & JWT Auth] Empty keys:');
    report.missingRequired.forEach((key) => console.log(`  - ${key}`));
  }

  if (report.missingStorage.length > 0) {
    console.log('\n[REQUIRED FOR UPLOADS - S3 / Cloudflare R2 Storage] Empty keys:');
    report.missingStorage.forEach((key) => console.log(`  - ${key}`));
  }

  if (report.missingSmtp.length > 0) {
    console.log('\n[REQUIRED FOR EMAIL/OTP - SMTP Mailer] Empty keys:');
    report.missingSmtp.forEach((key) => console.log(`  - ${key}`));
  }

  if (report.missingSeed.length > 0) {
    console.log('\n[OPTIONAL - Initial Seed Defaults] Empty keys:');
    report.missingSeed.forEach((key) => console.log(`  - ${key}`));
  }

  console.log('\nAction: Fill in the empty values in backend/.env and restart.');
  console.log('============================================================\n');

  return report.ok;
}

export function getEnv(key) {
  return process.env[key];
}

export function getNumericEnv(key) {
  const raw = process.env[key];
  if (raw === undefined || String(raw).trim() === '') {
    return null;
  }
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}
