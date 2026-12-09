/**
 * ONBORDS 2.0 — Real SMTP Email Service (src/services/mailer.js)
 * Sends OTP verification, password reset, and admin MFA emails via Nodemailer.
 * Never fakes delivery or logs OTP codes when SMTP is unconfigured.
 */
const nodemailer = require('nodemailer');

let cachedTransporter = null;

function isConfigured() {
  const host = String(process.env.SMTP_HOST || '').trim();
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '').trim();
  if (!host || !user || !pass) return false;
  if (/your_|example\.com|changeme/i.test(host + user + pass)) return false;
  return true;
}

function getTransporter() {
  if (!isConfigured()) return null;
  if (!cachedTransporter) {
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST.trim(),
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER.trim(),
        pass: process.env.SMTP_PASS.trim()
      }
    });
  }
  return cachedTransporter;
}

async function sendOtpEmail({ to, name, otp, purpose, expiryMinutes = 10 }) {
  if (!isConfigured()) {
    return {
      sent: false,
      configured: false,
      error: 'Email delivery is not configured on this server (SMTP_HOST, SMTP_USER, SMTP_PASS required).'
    };
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const purposeLabel =
    purpose === 'reset'
      ? 'Password Reset Verification'
      : purpose === 'admin_mfa'
        ? 'Admin Control Center Verification'
        : 'Email Verification';

  const subject = `ONBORDS ${purposeLabel} Code`;
  const greeting = name ? `Hello ${name},` : 'Hello,';
  const text = [
    greeting,
    '',
    `Your ONBORDS ${purposeLabel.toLowerCase()} code is: ${otp}`,
    '',
    `This one-time code expires in ${expiryMinutes} minutes. Do not share it with anyone.`,
    '',
    'If you did not request this code, you can safely ignore this email.',
    '',
    'ONBORDS — Ahmedabad Education Discovery Platform'
  ].join('\n');

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #E5E0D5;border-radius:14px;background:#FFFFFF;color:#111315;">
      <p style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#0F6B7A;font-weight:700;margin:0 0 8px;">ONBORDS Security</p>
      <h2 style="margin:0 0 12px;font-size:20px;color:#111315;">${purposeLabel}</h2>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#475569;">${greeting} Use the one-time verification code below to continue:</p>
      <div style="margin:18px 0;padding:16px;border-radius:12px;background:#FAF8F4;border:1px solid #E0D3B8;text-align:center;">
        <span style="font-size:28px;font-weight:800;letter-spacing:6px;color:#111315;">${otp}</span>
      </div>
      <p style="margin:0 0 8px;font-size:13px;color:#475569;">This code expires in <strong>${expiryMinutes} minutes</strong> and can only be used once.</p>
      <p style="margin:0;font-size:12px;color:#64748B;">If you did not request this, please ignore this email.</p>
    </div>
  `;

  const transporter = getTransporter();
  await transporter.sendMail({ from, to, subject, text, html });
  return { sent: true, configured: true };
}

module.exports = {
  isConfigured,
  sendOtpEmail
};
