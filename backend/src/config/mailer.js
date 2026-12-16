import nodemailer from 'nodemailer';
import { ENV_GROUPS, getNumericEnv } from './env.js';

let transporterInstance = null;

function ensureMailerConfigured() {
  const missing = ENV_GROUPS.smtp.filter((key) => {
    const val = process.env[key];
    return val === undefined || String(val).trim() === '';
  });

  if (missing.length > 0) {
    throw new Error(
      `SMTP mailer is not configured. Empty env keys: ${missing.join(', ')}`
    );
  }
}

/**
 * Creates or returns a cached Nodemailer transporter purely from env vars.
 */
export function getMailerTransporter() {
  ensureMailerConfigured();

  if (!transporterInstance) {
    const port = getNumericEnv('SMTP_PORT');
    if (!port) {
      throw new Error('SMTP_PORT must be a valid port number in .env.');
    }

    transporterInstance = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  return transporterInstance;
}

/**
 * Sends an email using the configured SMTP transporter.
 */
export async function sendEmail({ to, subject, text, html }) {
  const transporter = getMailerTransporter();
  return transporter.sendMail({
    from: process.env.SMTP_FROM,
    to,
    subject,
    text,
    html,
  });
}

/**
 * Verifies SMTP server connectivity.
 */
export async function verifyMailer() {
  const transporter = getMailerTransporter();
  return transporter.verify();
}
