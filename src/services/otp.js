/**
 * ONBORDS 2.0 — OTP Service (src/services/otp.js)
 * - Crypto-random 6-digit OTPs
 * - HMAC-SHA256 hashed before storage (never stored or returned in plaintext)
 * - Primary store: MiniRedis (with TTL expiration & rate-limit counters)
 * - Automatic safe fallback: SQLite / PostgreSQL otp_tokens table
 */
const crypto = require('crypto');
const miniredis = require('./miniredis');
const { get, run } = require('../db/database');

const OTP_EXPIRY_SECONDS = Number(process.env.OTP_EXPIRY_SECONDS || 600); // 10 min
const RESEND_COOLDOWN_SECONDS = Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 60);
const MAX_ATTEMPTS = Number(process.env.OTP_MAX_ATTEMPTS || 5);

function getHmacSecret() {
  return process.env.OTP_SECRET || process.env.SESSION_SECRET || 'onbords-otp-hmac-key-change-in-env';
}

function hashOtp(email, role, purpose, otp) {
  return crypto
    .createHmac('sha256', getHmacSecret())
    .update(`${role}:${email.toLowerCase()}:${purpose}:${otp}`)
    .digest('hex');
}

function emailKeyHash(email) {
  return crypto.createHash('sha256').update(email.toLowerCase()).digest('hex').slice(0, 24);
}

function redisKeys(email, role, purpose) {
  const id = emailKeyHash(email);
  return {
    code: `otp:${purpose}:${role}:${id}`,
    attempts: `otp:attempts:${purpose}:${role}:${id}`,
    cooldown: `otp:cooldown:${purpose}:${role}:${id}`
  };
}

function generateNumericOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

async function checkResendCooldown(email, role, purpose) {
  const keys = redisKeys(email, role, purpose);
  try {
    if (await miniredis.isAvailable()) {
      const rem = await miniredis.ttl(keys.cooldown);
      if (typeof rem === 'number' && rem > 0) {
        return { blocked: true, retryAfter: rem };
      }
      return { blocked: false, backend: 'miniredis' };
    }
  } catch {
    // Fall through to DB check
  }

  const recent = await get(
    `SELECT created_at FROM otp_tokens
     WHERE email = ? AND role = ? AND purpose = ?
     ORDER BY id DESC LIMIT 1`,
    [email.toLowerCase(), role, purpose]
  );
  if (recent?.created_at) {
    const createdMs = new Date(recent.created_at.replace(' ', 'T') + 'Z').getTime();
    const elapsedSec = Math.floor((Date.now() - createdMs) / 1000);
    if (elapsedSec < RESEND_COOLDOWN_SECONDS) {
      return { blocked: true, retryAfter: RESEND_COOLDOWN_SECONDS - elapsedSec };
    }
  }
  return { blocked: false, backend: 'database' };
}

async function issueOtp({ userId = null, email, role, purpose }) {
  const normEmail = String(email || '').trim().toLowerCase();
  const cooldown = await checkResendCooldown(normEmail, role, purpose);
  if (cooldown.blocked) {
    const err = new Error(`Please wait ${cooldown.retryAfter}s before requesting another verification code.`);
    err.status = 429;
    err.retryAfter = cooldown.retryAfter;
    throw err;
  }

  const otp = generateNumericOtp();
  const otpHash = hashOtp(normEmail, role, purpose, otp);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000).toISOString().replace('T', ' ').slice(0, 19);
  const keys = redisKeys(normEmail, role, purpose);
  let backend = 'database';

  try {
    if (await miniredis.isAvailable()) {
      await miniredis.setEx(keys.code, OTP_EXPIRY_SECONDS, otpHash);
      await miniredis.setEx(keys.attempts, OTP_EXPIRY_SECONDS, '0');
      await miniredis.setEx(keys.cooldown, RESEND_COOLDOWN_SECONDS, '1');
      backend = 'miniredis';
    }
  } catch {
    backend = 'database';
  }

  // Invalidate prior unused DB tokens for this purpose and insert audit/fallback row
  await run(
    `UPDATE otp_tokens SET used_at = datetime('now')
     WHERE email = ? AND role = ? AND purpose = ? AND used_at IS NULL`,
    [normEmail, role, purpose]
  );
  await run(
    `INSERT INTO otp_tokens (user_id, role, email, purpose, otp_hash, attempts, expires_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`,
    [userId, role, normEmail, purpose, otpHash, expiresAt]
  );

  return {
    otp,
    expiresInSeconds: OTP_EXPIRY_SECONDS,
    cooldownSeconds: RESEND_COOLDOWN_SECONDS,
    backend
  };
}

async function verifyOtp({ email, role, purpose, otp }) {
  const normEmail = String(email || '').trim().toLowerCase();
  const code = String(otp || '').trim();
  if (!/^\d{6}$/.test(code)) {
    return { valid: false, error: 'Please enter a valid 6-digit verification code.' };
  }

  const candidateHash = hashOtp(normEmail, role, purpose, code);
  const keys = redisKeys(normEmail, role, purpose);

  try {
    if (await miniredis.isAvailable()) {
      const storedHash = await miniredis.get(keys.code);
      if (!storedHash) {
        // Check DB fallback in case token was issued during a brief Redis restart
        return verifyOtpFromDb(normEmail, role, purpose, candidateHash, keys);
      }
      const attempts = Number((await miniredis.incr(keys.attempts)) || 1);
      await miniredis.expire(keys.attempts, OTP_EXPIRY_SECONDS);
      if (attempts > MAX_ATTEMPTS) {
        await miniredis.del(keys.code);
        await miniredis.del(keys.attempts);
        return { valid: false, error: 'Maximum verification attempts exceeded. Please request a new code.' };
      }

      const a = Buffer.from(storedHash, 'hex');
      const b = Buffer.from(candidateHash, 'hex');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return { valid: false, error: `Invalid verification code (${MAX_ATTEMPTS - attempts} attempts remaining).` };
      }

      // One-time use: delete from MiniRedis and mark DB row used
      await miniredis.del(keys.code);
      await miniredis.del(keys.attempts);
      await run(
        `UPDATE otp_tokens SET used_at = datetime('now')
         WHERE email = ? AND role = ? AND purpose = ? AND used_at IS NULL`,
        [normEmail, role, purpose]
      );
      return { valid: true, backend: 'miniredis' };
    }
  } catch {
    // Fall through to DB
  }

  return verifyOtpFromDb(normEmail, role, purpose, candidateHash, keys);
}

async function verifyOtpFromDb(normEmail, role, purpose, candidateHash) {
  const row = await get(
    `SELECT * FROM otp_tokens
     WHERE email = ? AND role = ? AND purpose = ? AND used_at IS NULL
     ORDER BY id DESC LIMIT 1`,
    [normEmail, role, purpose]
  );

  if (!row) {
    return { valid: false, error: 'Verification code not found or already used. Please request a new code.' };
  }

  const expMs = new Date(row.expires_at.replace(' ', 'T') + 'Z').getTime();
  if (Date.now() > expMs) {
    await run("UPDATE otp_tokens SET used_at = datetime('now') WHERE id = ?", [row.id]);
    return { valid: false, error: 'Verification code has expired. Please request a new code.' };
  }

  const nextAttempts = Number(row.attempts || 0) + 1;
  await run('UPDATE otp_tokens SET attempts = ? WHERE id = ?', [nextAttempts, row.id]);
  if (nextAttempts > MAX_ATTEMPTS) {
    await run("UPDATE otp_tokens SET used_at = datetime('now') WHERE id = ?", [row.id]);
    return { valid: false, error: 'Maximum verification attempts exceeded. Please request a new code.' };
  }

  const a = Buffer.from(row.otp_hash, 'hex');
  const b = Buffer.from(candidateHash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, error: `Invalid verification code (${MAX_ATTEMPTS - nextAttempts} attempts remaining).` };
  }

  await run("UPDATE otp_tokens SET used_at = datetime('now') WHERE id = ?", [row.id]);
  return { valid: true, backend: 'database' };
}

module.exports = {
  OTP_EXPIRY_SECONDS,
  RESEND_COOLDOWN_SECONDS,
  MAX_ATTEMPTS,
  issueOtp,
  verifyOtp
};
