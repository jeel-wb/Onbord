/**
 * ONBOARDS — Real SMTP & Test-Safe Email Service (src/services/mailer.js)
 * Handles transactional emails (OTP, password reset, booking confirmations, guardian consent)
 * separately from opt-in marketing emails with signed/opaque unsubscribe enforcement.
 */
const nodemailer = require('nodemailer');

let cachedTransporter = null;
const testOutbox = [];

function isTestMode() {
  return process.env.MAILER_TEST_MODE === 'true' || process.env.NODE_ENV === 'test';
}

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

function getTestOutbox() {
  return testOutbox.slice();
}

function clearTestOutbox() {
  testOutbox.length = 0;
}

async function dispatchMail({ to, subject, text, html, category = 'transactional', headers = {} }) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || 'ONBOARDS <no-reply@onboards.in>';
  if (isConfigured()) {
    const transporter = getTransporter();
    await transporter.sendMail({ from, to, subject, text, html, headers });
    return { sent: true, configured: true, mode: 'smtp' };
  }
  if (isTestMode()) {
    testOutbox.push({
      to,
      from,
      subject,
      text,
      html: html || '',
      category,
      headers,
      capturedAt: new Date().toISOString()
    });
    return { sent: true, configured: false, mode: 'test_stub' };
  }
  return {
    sent: false,
    configured: false,
    error: 'Email delivery is not configured on this server (SMTP_HOST, SMTP_USER, SMTP_PASS required).'
  };
}

async function sendOtpEmail({ to, name, otp, purpose, expiryMinutes = 10 }) {
  const purposeLabel =
    purpose === 'reset'
      ? 'Password Reset Verification'
      : purpose === 'admin_mfa'
        ? 'Admin Control Center Verification'
        : 'Email Verification';

  const subject = `ONBOARDS ${purposeLabel} Code`;
  const greeting = name ? `Hello ${name},` : 'Hello,';
  const text = [
    greeting,
    '',
    `Your ONBOARDS ${purposeLabel.toLowerCase()} code is: ${otp}`,
    '',
    `This one-time code expires in ${expiryMinutes} minutes. Do not share it with anyone.`,
    '',
    'If you did not request this code, you can safely ignore this email.',
    '',
    'ONBOARDS — Ahmedabad Education & Events Platform'
  ].join('\n');

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #E2E8F0;border-radius:16px;background:#F7F8FC;color:#111827;">
      <p style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#165DFF;font-weight:700;margin:0 0 8px;">ONBOARDS Security</p>
      <h2 style="margin:0 0 12px;font-size:20px;color:#0B1530;">${purposeLabel}</h2>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#475569;">${greeting} Use the one-time verification code below to continue:</p>
      <div style="margin:18px 0;padding:16px;border-radius:12px;background:#E8EEFE;border:1px solid #C7D7FE;text-align:center;">
        <span style="font-size:28px;font-weight:800;letter-spacing:6px;color:#0B1530;">${otp}</span>
      </div>
      <p style="margin:0 0 8px;font-size:13px;color:#475569;">This code expires in <strong>${expiryMinutes} minutes</strong> and can only be used once.</p>
      <p style="margin:0;font-size:12px;color:#64748B;">If you did not request this, please ignore this email.</p>
    </div>
  `;

  return dispatchMail({ to, subject, text, html, category: 'transactional' });
}

async function sendGuardianConsentEmail({ to, guardianName, studentName, token, baseUrl = '' }) {
  const verifyUrl = baseUrl
    ? `${baseUrl.replace(/\/$/, '')}/student-register.html?guardianToken=${encodeURIComponent(token)}`
    : `guardianToken=${token}`;
  const subject = `ONBOARDS Parent/Guardian Consent Verification for ${studentName}`;
  const text = [
    `Hello ${guardianName || 'Parent / Legal Guardian'},`,
    '',
    `${studentName} created an under-18 student account on ONBOARDS (Ahmedabad Education & Events Platform).`,
    'Independent bookings and restricted features remain blocked until you verify consent.',
    '',
    `One-time verification code/token: ${token}`,
    `Verification link: ${verifyUrl}`,
    '',
    'This link expires in 24 hours and can only be used once. You can revoke consent at any time.',
    '',
    'ONBOARDS — Ahmedabad, Gujarat'
  ].join('\n');

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:540px;margin:0 auto;padding:24px;border:1px solid #E2E8F0;border-radius:16px;background:#FFFFFF;color:#111827;">
      <p style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#165DFF;font-weight:700;margin:0 0 8px;">ONBOARDS Guardian Verification</p>
      <h2 style="margin:0 0 12px;font-size:20px;color:#0B1530;">Approve Student Account for ${studentName}</h2>
      <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#475569;">Hello ${guardianName || 'Parent / Guardian'}, your child/ward registered on ONBOARDS. Until you approve, booking classes, demos, library seats, and events is disabled.</p>
      <div style="margin:16px 0;padding:14px;border-radius:12px;background:#E8EEFE;color:#0B1530;font-family:monospace;font-size:14px;word-break:break-all;">${token}</div>
      <p style="margin:0;font-size:12px;color:#64748B;">This one-time verification expires in 24 hours. You may revoke consent anytime.</p>
    </div>
  `;

  return dispatchMail({ to, subject, text, html, category: 'transactional' });
}

async function sendBookingConfirmationEmail({ to, name, booking }) {
  const subject = `ONBOARDS Booking Request Received — ${booking.referenceCode}`;
  const text = [
    `Hello ${name},`,
    '',
    `Your booking request for "${booking.listingName}" has been received.`,
    `Reference Code: ${booking.referenceCode}`,
    booking.batchName ? `Session: ${booking.batchName} (${booking.timeSlot || ''})` : '',
    booking.preferredDate ? `Preferred Date: ${booking.preferredDate}` : '',
    'Status: Pending Institute Confirmation',
    '',
    'This is a transactional service email related to your booking.'
  ].filter(Boolean).join('\n');

  return dispatchMail({ to, subject, text, category: 'transactional' });
}

async function sendMarketingEmail({ to, name, subject, bodyText, unsubscribeToken, baseUrl = '' }) {
  if (!unsubscribeToken) {
    return { sent: false, configured: isConfigured(), error: 'Unsubscribe token is required for marketing mail.' };
  }
  const unsubUrl = `${(baseUrl || '').replace(/\/$/, '')}/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
  const text = [
    `Hello ${name || 'Learner'},`,
    '',
    bodyText,
    '',
    '---',
    'You received this message because you opted in to ONBOARDS updates.',
    `Unsubscribe anytime with one click (no sign-in required): ${unsubUrl}`
  ].join('\n');

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #E2E8F0;border-radius:16px;background:#FFFFFF;color:#111827;">
      <p style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#165DFF;font-weight:700;margin:0 0 8px;">ONBOARDS Updates</p>
      <p style="font-size:14px;line-height:1.6;color:#111827;">Hello ${name || 'Learner'},</p>
      <p style="font-size:14px;line-height:1.6;color:#334155;">${bodyText}</p>
      <hr style="border:0;border-top:1px solid #E2E8F0;margin:20px 0;">
      <p style="font-size:12px;color:#64748B;">Don't want promotional updates? <a href="${unsubUrl}" style="color:#165DFF;">Unsubscribe with one click</a> (no sign-in required). Transactional booking and security notices are not affected.</p>
    </div>
  `;

  return dispatchMail({
    to,
    subject,
    text,
    html,
    category: 'marketing',
    headers: {
      'List-Unsubscribe': `<${unsubUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
    }
  });
}

module.exports = {
  isConfigured,
  isTestMode,
  getTestOutbox,
  clearTestOutbox,
  sendOtpEmail,
  sendGuardianConsentEmail,
  sendBookingConfirmationEmail,
  sendMarketingEmail
};
