const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { get, run, all } = require('../db/database');
const { SESSION_COOKIE, CSRF_COOKIE, requireAuth, verifyCsrf, createSession } = require('../middleware/auth');
const otpService = require('../services/otp');
const mailer = require('../services/mailer');
const miniredis = require('../services/miniredis');
const audit = require('../services/audit');
const realtime = require('../services/realtime');

const router = express.Router();


const CURRENT_TERMS_VERSION = '2026-12-v1';

function hashSecretToken(raw) {
  const secret = process.env.OTP_SECRET || 'onboards_default_dev_secret_change_me';
  return crypto.createHmac('sha256', secret).update(String(raw)).digest('hex');
}

function hashEmailForSuppression(email) {
  return crypto.createHash('sha256').update(String(email || '').trim().toLowerCase()).digest('hex');
}

function getTodayInKolkata() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

function parseAndValidateDob(dobStr) {
  const raw = String(dobStr || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return { valid: false, error: 'Date of Birth must be a valid YYYY-MM-DD calendar date.' };
  }
  const [y, m, d] = raw.split('-').map(Number);
  if (y < 1900 || m < 1 || m > 12 || d < 1 || d > 31) {
    return { valid: false, error: 'Please enter a valid calendar Date of Birth.' };
  }
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    return { valid: false, error: 'That calendar date does not exist. Please check Date of Birth.' };
  }
  const todayStr = getTodayInKolkata();
  if (raw > todayStr) {
    return { valid: false, error: 'Date of Birth cannot be in the future.' };
  }
  const [ty, tm, td] = todayStr.split('-').map(Number);
  let age = ty - y;
  if (tm < m || (tm === m && td < d)) age -= 1;
  return { valid: true, dob: raw, age, isAdult: age >= 18 };
}

const LOGIN_FAIL_MAX = 8;
const LOGIN_FAIL_WINDOW_SEC = 15 * 60;

async function checkLoginThrottle(ip, email) {
  const key = `login:fail:${ip}:${email}`;
  try {
    if (await miniredis.isAvailable()) {
      const count = Number((await miniredis.get(key)) || 0);
      if (count >= LOGIN_FAIL_MAX) {
        const ttl = await miniredis.ttl(key);
        return { blocked: true, retryAfter: ttl > 0 ? ttl : LOGIN_FAIL_WINDOW_SEC };
      }
    }
  } catch {
    // Graceful fallback to express-rate-limit
  }
  return { blocked: false };
}

async function recordLoginFailure(ip, email) {
  const key = `login:fail:${ip}:${email}`;
  try {
    if (await miniredis.isAvailable()) {
      const n = await miniredis.incr(key);
      if (n === 1) await miniredis.expire(key, LOGIN_FAIL_WINDOW_SEC);
    }
  } catch {
    // Ignore
  }
}

async function clearLoginFailures(ip, email) {
  try {
    if (await miniredis.isAvailable()) {
      await miniredis.del(`login:fail:${ip}:${email}`);
    }
  } catch {
    // Ignore
  }
}

router.get('/csrf', (req, res) => {
  let token = req.session?.csrfToken || req.cookies?.[CSRF_COOKIE];
  if (!token) {
    token = uuidv4();
    res.cookie(CSRF_COOKIE, token, {
      httpOnly: false,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE === 'true',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });
  }
  res.json({ csrfToken: token });
});

router.post('/register', verifyCsrf, async (req, res) => {
  try {
    const roleName = req.body.role === 'institute' ? 'institute' : 'student';
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim();
    const password = String(req.body.password || '');
    const termsAccepted = req.body.termsAccepted === true || req.body.termsAccepted === 'true';

    if (!name || name.length < 2) return res.status(400).json({ error: 'Full name is required (min 2 characters).' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ error: 'Valid email address is required.' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    if (!termsAccepted) {
      return res.status(400).json({ error: 'You must explicitly accept the ONBOARDS Terms & Conditions and Privacy Policy to create an account.' });
    }

    let dobVal = null;
    let ageGroup = 'adult';
    let guardianConsentStatus = 'not_required';
    let guardianName = null;
    let guardianEmail = null;
    let guardianTokenHash = null;
    let guardianExpiresAt = null;
    let rawGuardianToken = null;

    if (roleName === 'student') {
      const dobCheck = parseAndValidateDob(req.body.dob);
      if (!dobCheck.valid) {
        return res.status(400).json({ error: dobCheck.error });
      }
      dobVal = dobCheck.dob;
      if (!dobCheck.isAdult) {
        ageGroup = 'minor';
        guardianConsentStatus = 'pending';
        guardianName = String(req.body.guardianName || req.body.parentName || '').trim();
        guardianEmail = String(req.body.guardianEmail || '').trim().toLowerCase();
        if (guardianName.length < 2) {
          return res.status(400).json({ error: 'Parent or legal guardian full name is required for students under 18.' });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(guardianEmail)) {
          return res.status(400).json({ error: 'A valid parent or legal guardian email address is required for students under 18.' });
        }
        if (guardianEmail === email) {
          return res.status(400).json({ error: 'Guardian email must be different from the student email address.' });
        }
        rawGuardianToken = 'grd_' + crypto.randomBytes(24).toString('hex');
        guardianTokenHash = hashSecretToken(rawGuardianToken);
        guardianExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().replace('T', ' ').slice(0, 19);
      }
    }

    const marketingOptIn = req.body.marketingOptIn === true || req.body.marketingOptIn === 'true' ? 1 : 0;
    const analyticsOptIn =
      ageGroup === 'adult' && (req.body.analyticsOptIn === true || req.body.analyticsOptIn === 'true') ? 1 : 0;
    const unsubToken = 'unsub_' + crypto.randomBytes(24).toString('hex');

    const existing = await get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });

    const roleRow = await get('SELECT id FROM roles WHERE name = ?', [roleName]);
    const passwordHash = await bcrypt.hash(password, 12);

    const ins = await run(
      `INSERT INTO users (
        role_id, name, email, phone, password_hash, email_verified,
        dob, age_group, guardian_consent_status, guardian_name, guardian_email,
        guardian_consent_token_hash, guardian_consent_expires_at, guardian_consent_version,
        terms_version, terms_accepted_at,
        marketing_opt_in, marketing_opt_in_at, marketing_unsubscribe_token,
        analytics_opt_in, analytics_opt_in_at
      ) VALUES (
        ?, ?, ?, ?, ?, 0,
        ?, ?, ?, ?, ?,
        ?, ?, ?,
        ?, datetime('now'),
        ?, ?, ?,
        ?, ?
      )`,
      [
        roleRow.id, name, email, phone, passwordHash,
        dobVal, ageGroup, guardianConsentStatus, guardianName, guardianEmail,
        guardianTokenHash, guardianExpiresAt, ageGroup === 'minor' ? CURRENT_TERMS_VERSION : null,
        CURRENT_TERMS_VERSION,
        marketingOptIn, marketingOptIn ? new Date().toISOString().replace('T', ' ').slice(0, 19) : null, unsubToken,
        analyticsOptIn, analyticsOptIn ? new Date().toISOString().replace('T', ' ').slice(0, 19) : null
      ]
    );
    const userId = ins.lastID;

    if (roleName === 'institute') {
      const instituteName = String(req.body.instituteName || name).trim();
      const locality = String(req.body.locality || 'Navrangpura').trim();
      await run(
        'INSERT INTO institute_profiles (user_id, institute_name, locality, address, website) VALUES (?, ?, ?, ?, ?)',
        [userId, instituteName, locality, String(req.body.address || '').trim(), String(req.body.website || '').trim()]
      );
    } else {
      await run(
        'INSERT INTO student_profiles (user_id, preferred_locality, grade_or_stage, parent_name) VALUES (?, ?, ?, ?)',
        [userId, String(req.body.preferredLocality || 'Navrangpura').trim(), String(req.body.gradeOrStage || '').trim(), guardianName || String(req.body.parentName || '').trim()]
      );
    }

    let guardianEmailDispatch = null;
    if (ageGroup === 'minor' && rawGuardianToken) {
      const baseUrl = `${req.protocol}://${req.get('host')}`;
      guardianEmailDispatch = await mailer.sendGuardianConsentEmail({
        to: guardianEmail,
        guardianName,
        studentName: name,
        token: rawGuardianToken,
        baseUrl
      });
    }

    let otpSent = false;
    const smtpConfigured = mailer.isConfigured();
    if (smtpConfigured) {
      try {
        const issued = await otpService.issueOtp({ userId, email, role: roleName, purpose: 'verify_email' });
        await mailer.sendOtpEmail({ to: email, name, otp: issued.otp, purpose: 'verify_email' });
        otpSent = true;
      } catch {
        otpSent = false;
      }
    }

    await audit.recordActivity({
      actorId: userId,
      actorRole: roleName,
      action: roleName === 'institute' ? 'INSTITUTE_REGISTERED' : 'STUDENT_REGISTERED',
      targetType: 'user',
      targetId: userId,
      details: `${name} (${email}) registered as ${roleName} [${ageGroup}]`,
      changedFields: { name, email, role: roleName, ageGroup, guardianConsentStatus, termsVersion: CURRENT_TERMS_VERSION }
    });
    realtime.emitToAdmins('user_registered', { id: userId, name, email, role: roleName, ageGroup });
    const sess = await createSession(res, userId);
    return res.status(201).json({
      user: {
        id: userId,
        name,
        email,
        phone,
        role: roleName,
        emailVerified: false,
        ageGroup,
        guardianConsentStatus,
        termsVersion: CURRENT_TERMS_VERSION,
        marketingOptIn: Boolean(marketingOptIn),
        analyticsOptIn: Boolean(analyticsOptIn)
      },
      csrfToken: sess.csrfToken,
      otpSent,
      smtpConfigured,
      guardianVerificationRequired: ageGroup === 'minor',
      guardianEmailSent: Boolean(guardianEmailDispatch?.sent),
      ...(mailer.isTestMode() && rawGuardianToken ? { testGuardianToken: rawGuardianToken } : {})
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

router.post('/login', verifyCsrf, async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const expectedRole = req.body.expectedRole || null;
    const mfaOtp = req.body.otp ? String(req.body.otp).trim() : null;
    const ip = req.ip || 'unknown';

    if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

    const throttle = await checkLoginThrottle(ip, email);
    if (throttle.blocked) {
      return res.status(429).json({
        error: `Too many failed login attempts. Please wait ${Math.ceil(throttle.retryAfter / 60)} minute(s) and try again.`
      });
    }

    const user = await get(
      `SELECT u.id, u.name, u.email, u.phone, u.password_hash, u.is_active, u.email_verified, r.name AS role
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.email = ?`,
      [email]
    );

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      await recordLoginFailure(ip, email);
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'This account is currently deactivated.' });
    }
    if (expectedRole && user.role !== expectedRole) {
      return res.status(403).json({ error: 'Please sign in through your designated account portal.' });
    }

    // Optional Admin MFA via Email OTP when ADMIN_MFA_REQUIRED=true and SMTP is configured
    if (user.role === 'admin' && process.env.ADMIN_MFA_REQUIRED === 'true' && mailer.isConfigured()) {
      if (!mfaOtp) {
        const issued = await otpService.issueOtp({ userId: user.id, email: user.email, role: 'admin', purpose: 'admin_mfa' });
        await mailer.sendOtpEmail({ to: user.email, name: user.name, otp: issued.otp, purpose: 'admin_mfa' });
        return res.status(202).json({
          mfaRequired: true,
          message: 'A 6-digit verification code has been sent to your admin email.'
        });
      }
      const check = await otpService.verifyOtp({ email: user.email, role: 'admin', purpose: 'admin_mfa', otp: mfaOtp });
      if (!check.valid) {
        await recordLoginFailure(ip, email);
        return res.status(401).json({ error: check.error, mfaRequired: true });
      }
    }

    await clearLoginFailures(ip, email);
    const ttlMs = user.role === 'admin' ? 8 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
    const sess = await createSession(res, user.id, ttlMs);

    await audit.recordActivity({
      actorId: user.id,
      actorRole: user.role,
      action: user.role === 'admin' ? 'ADMIN_LOGIN' : 'USER_LOGIN',
      targetType: 'user',
      targetId: user.id,
      details: `${user.name} signed in (${user.role})`,
      changedFields: { role: user.role }
    });

    return res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        emailVerified: Boolean(user.email_verified)
      },
      csrfToken: sess.csrfToken
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

router.post('/send-otp', verifyCsrf, async (req, res) => {
  try {
    if (!mailer.isConfigured()) {
      return res.status(503).json({
        error: 'Email delivery is not configured on this server. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and SMTP_FROM in .env.',
        smtpConfigured: false
      });
    }

    const purpose = req.body.purpose === 'reset' ? 'reset' : 'verify_email';
    const email = String(req.user?.email || req.body.email || '').trim().toLowerCase();
    const role = String(req.user?.role || req.body.role || 'student').trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return res.status(400).json({ error: 'Valid email address is required.' });
    }

    const user = await get(
      `SELECT u.id, u.name, u.email, r.name AS role
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.email = ?`,
      [email]
    );

    if (user && user.role === role) {
      const issued = await otpService.issueOtp({ userId: user.id, email: user.email, role: user.role, purpose });
      await mailer.sendOtpEmail({ to: user.email, name: user.name, otp: issued.otp, purpose });
    }

    // Generic response to prevent email enumeration
    return res.json({
      ok: true,
      smtpConfigured: true,
      cooldownSeconds: otpService.RESEND_COOLDOWN_SECONDS,
      message: 'If a matching account exists, a 6-digit verification code has been sent to the email address.'
    });
  } catch (err) {
    if (err.status === 429) {
      return res.status(429).json({ error: err.message, retryAfter: err.retryAfter });
    }
    console.error('Send OTP error:', err);
    return res.status(500).json({ error: 'Unable to send verification code. Please check SMTP configuration.' });
  }
});

router.post('/verify-otp', verifyCsrf, async (req, res) => {
  try {
    const email = String(req.user?.email || req.body.email || '').trim().toLowerCase();
    const role = String(req.user?.role || req.body.role || 'student').trim().toLowerCase();
    const purpose = req.body.purpose === 'reset' ? 'reset' : 'verify_email';
    const otp = String(req.body.otp || '').trim();

    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and 6-digit verification code are required.' });
    }

    const check = await otpService.verifyOtp({ email, role, purpose, otp });
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    if (purpose === 'verify_email') {
      await run(
        "UPDATE users SET email_verified = 1, email_verified_at = datetime('now'), updated_at = datetime('now') WHERE email = ?",
        [email]
      );
    }

    return res.json({
      ok: true,
      emailVerified: purpose === 'verify_email',
      backend: check.backend,
      message: 'Verification successful.'
    });
  } catch (err) {
    console.error('Verify OTP error:', err);
    return res.status(500).json({ error: 'Verification failed.' });
  }
});

router.post('/forgot-password', verifyCsrf, async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const role = String(req.body.role || 'student').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    if (!mailer.isConfigured()) {
      return res.status(503).json({
        error: 'Email delivery is not configured on this server. Configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and SMTP_FROM in .env to send password reset codes.',
        smtpConfigured: false
      });
    }

    const user = await get(
      `SELECT u.id, u.name, u.email, r.name AS role
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.email = ?`,
      [email]
    );

    if (user && user.role === role) {
      const issued = await otpService.issueOtp({ userId: user.id, email: user.email, role: user.role, purpose: 'reset' });
      await mailer.sendOtpEmail({ to: user.email, name: user.name, otp: issued.otp, purpose: 'reset' });
    }

    return res.json({
      ok: true,
      smtpConfigured: true,
      message: 'If an account matches that email, a 6-digit password reset code has been sent.'
    });
  } catch (err) {
    if (err.status === 429) {
      return res.status(429).json({ error: err.message, retryAfter: err.retryAfter });
    }
    console.error('Forgot password error:', err);
    return res.status(500).json({ error: 'Unable to process password reset request.' });
  }
});

router.post('/reset-password', verifyCsrf, async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const role = String(req.body.role || 'student').trim().toLowerCase();
    const otp = String(req.body.otp || '').trim();
    const newPassword = String(req.body.newPassword || '');

    if (!email || !otp) return res.status(400).json({ error: 'Email and 6-digit reset code are required.' });
    if (newPassword.length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters.' });

    const check = await otpService.verifyOtp({ email, role, purpose: 'reset', otp });
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const user = await get(
      `SELECT u.id, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = ?`,
      [email]
    );
    if (!user || user.role !== role) {
      return res.status(400).json({ error: 'Invalid reset request.' });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await run("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?", [newHash, user.id]);
    await run('DELETE FROM sessions WHERE user_id = ?', [user.id]);

    return res.json({ ok: true, message: 'Password reset successfully. Please sign in with your new password.' });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ error: 'Password reset failed.' });
  }
});

router.post('/change-password', requireAuth, verifyCsrf, async (req, res) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ error: 'New password must be different from your current password.' });
    }

    const user = await get('SELECT id, password_hash FROM users WHERE id = ?', [req.user.id]);
    if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await run("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?", [newHash, req.user.id]);
    await run('DELETE FROM sessions WHERE user_id = ? AND id != ?', [req.user.id, req.session.id]);

    return res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ error: 'Failed to update password.' });
  }
});

router.post('/logout', verifyCsrf, async (req, res) => {
  try {
    const sid = req.cookies?.[SESSION_COOKIE];
    if (sid) {
      await run('DELETE FROM sessions WHERE id = ?', [sid]);
    }
    res.clearCookie(SESSION_COOKIE);
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: 'Logout failed.' });
  }
});

router.get('/me', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!req.user) {
    return res.json({ user: null, smtpConfigured: mailer.isConfigured() });
  }
  let profile = null;
  if (req.user.role === 'student') {
    profile = await get('SELECT preferred_locality, grade_or_stage, parent_name FROM student_profiles WHERE user_id = ?', [req.user.id]);
  } else if (req.user.role === 'institute') {
    profile = await get('SELECT institute_name, locality, address, website, is_verified FROM institute_profiles WHERE user_id = ?', [req.user.id]);
  }
  const favourites = await all('SELECT listing_id FROM favourites WHERE user_id = ?', [req.user.id]);
  const privacyRow = await get(
    'SELECT age_group, guardian_consent_status, terms_version, marketing_opt_in, analytics_opt_in, marketing_unsubscribe_token FROM users WHERE id = ?',
    [req.user.id]
  );
  return res.json({
    user: {
      ...req.user,
      ageGroup: privacyRow?.age_group || 'adult',
      guardianConsentStatus: privacyRow?.guardian_consent_status || 'not_required',
      termsVersion: privacyRow?.terms_version || null,
      marketingOptIn: Boolean(privacyRow?.marketing_opt_in),
      analyticsOptIn: Boolean(privacyRow?.analytics_opt_in)
    },
    profile,
    favouriteIds: favourites.map((f) => f.listing_id),
    csrfToken: req.session.csrfToken,
    smtpConfigured: mailer.isConfigured()
  });
});

router.put('/profile', requireAuth, verifyCsrf, async (req, res) => {
  try {
    const name = String(req.body.name || req.user.name).trim();
    const phone = String(req.body.phone ?? req.user.phone ?? '').trim();
    await run("UPDATE users SET name = ?, phone = ?, updated_at = datetime('now') WHERE id = ?", [name, phone, req.user.id]);

    if (req.user.role === 'student') {
      await run(
        `INSERT INTO student_profiles (user_id, preferred_locality, grade_or_stage, parent_name, updated_at)
         VALUES (?, ?, ?, ?, datetime('now'))
         ON CONFLICT(user_id) DO UPDATE SET
           preferred_locality = excluded.preferred_locality,
           grade_or_stage = excluded.grade_or_stage,
           parent_name = excluded.parent_name,
           updated_at = datetime('now')`,
        [req.user.id, String(req.body.preferredLocality || ''), String(req.body.gradeOrStage || ''), String(req.body.parentName || '')]
      );
    } else if (req.user.role === 'institute') {
      await run(
        `UPDATE institute_profiles SET institute_name = ?, locality = ?, address = ?, website = ?, updated_at = datetime('now')
         WHERE user_id = ?`,
        [String(req.body.instituteName || name), String(req.body.locality || ''), String(req.body.address || ''), String(req.body.website || ''), req.user.id]
      );
    }

    await audit.recordActivity({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'PROFILE_UPDATED',
      targetType: 'user',
      targetId: req.user.id,
      details: `${req.user.role === 'institute' ? 'Institute' : 'Student'} ${name} updated profile`,
      changedFields: {
        previousName: req.user.name,
        name,
        previousPhone: req.user.phone || '',
        phone
      }
    });
    realtime.emitToUser(req.user.id, 'profile_updated', { name, phone });
    return res.json({ ok: true, user: { ...req.user, name, phone } });
  } catch (err) {
    return res.status(500).json({ error: 'Profile update failed.' });
  }
});


router.post('/guardian-consent/verify', verifyCsrf, async (req, res) => {
  try {
    const token = String(req.body.token || '').trim();
    if (!token || token.length < 16) {
      return res.status(400).json({ error: 'Valid guardian verification token is required.' });
    }
    const tokenHash = hashSecretToken(token);
    const user = await get(
      `SELECT id, name, email, age_group, guardian_consent_status, guardian_consent_expires_at
       FROM users WHERE guardian_consent_token_hash = ?`,
      [tokenHash]
    );
    if (!user) {
      return res.status(400).json({ error: 'Invalid or already used guardian verification token.' });
    }
    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 19);
    if (user.guardian_consent_expires_at && user.guardian_consent_expires_at < nowStr) {
      return res.status(410).json({ error: 'This guardian verification link has expired. Please request a new one.' });
    }
    await run(
      `UPDATE users
       SET guardian_consent_status = 'verified',
           guardian_consent_verified_at = datetime('now'),
           guardian_consent_token_hash = NULL,
           guardian_consent_expires_at = NULL,
           updated_at = datetime('now')
       WHERE id = ?`,
      [user.id]
    );
    await audit.recordActivity({
      actorId: user.id,
      actorRole: 'guardian',
      action: 'GUARDIAN_CONSENT_VERIFIED',
      targetType: 'user',
      targetId: user.id,
      details: `Parent/legal guardian verified consent for minor account #${user.id}`
    });
    return res.json({ ok: true, guardianConsentStatus: 'verified' });
  } catch (err) {
    console.error('Guardian verify error:', err);
    return res.status(500).json({ error: 'Could not verify guardian consent.' });
  }
});

router.post('/guardian-consent/revoke', requireAuth, verifyCsrf, async (req, res) => {
  try {
    const targetUserId = req.user.role === 'admin' && req.body.userId ? Number(req.body.userId) : req.user.id;
    const user = await get('SELECT id, age_group, guardian_consent_status FROM users WHERE id = ?', [targetUserId]);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    await run(
      `UPDATE users
       SET guardian_consent_status = 'revoked',
           guardian_consent_revoked_at = datetime('now'),
           guardian_consent_token_hash = NULL,
           updated_at = datetime('now')
       WHERE id = ?`,
      [targetUserId]
    );
    await audit.recordActivity({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'GUARDIAN_CONSENT_REVOKED',
      targetType: 'user',
      targetId: targetUserId,
      details: `Guardian consent revoked for user #${targetUserId}`
    });
    return res.json({ ok: true, guardianConsentStatus: 'revoked' });
  } catch (err) {
    console.error('Guardian revoke error:', err);
    return res.status(500).json({ error: 'Could not revoke guardian consent.' });
  }
});

router.put('/preferences', requireAuth, verifyCsrf, async (req, res) => {
  try {
    const row = await get('SELECT id, email, age_group, marketing_opt_in, analytics_opt_in FROM users WHERE id = ?', [req.user.id]);
    if (!row) return res.status(404).json({ error: 'Account not found.' });

    const updates = [];
    const params = [];

    if (typeof req.body.marketingOptIn === 'boolean') {
      const val = req.body.marketingOptIn ? 1 : 0;
      updates.push('marketing_opt_in = ?');
      params.push(val);
      if (val === 1) {
        updates.push("marketing_opt_in_at = datetime('now')");
        await run('DELETE FROM email_suppression_list WHERE email_hash = ?', [hashEmailForSuppression(row.email)]);
      } else {
        updates.push("marketing_unsubscribed_at = datetime('now')");
        await run(
          'INSERT OR IGNORE INTO email_suppression_list (email_hash, reason) VALUES (?, ?)',
          [hashEmailForSuppression(row.email), 'user_preference_opt_out']
        );
      }
    }

    if (typeof req.body.analyticsOptIn === 'boolean') {
      if (req.body.analyticsOptIn && row.age_group !== 'adult') {
        return res.status(403).json({ error: 'Session analytics opt-in is strictly restricted to verified 18+ adult accounts.' });
      }
      const val = req.body.analyticsOptIn ? 1 : 0;
      updates.push('analytics_opt_in = ?');
      params.push(val);
      updates.push(val ? "analytics_opt_in_at = datetime('now')" : 'analytics_opt_in_at = NULL');
    }

    if (updates.length > 0) {
      updates.push("updated_at = datetime('now')");
      params.push(req.user.id);
      await run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
    }

    const updated = await get('SELECT marketing_opt_in, analytics_opt_in FROM users WHERE id = ?', [req.user.id]);
    return res.json({
      ok: true,
      marketingOptIn: Boolean(updated.marketing_opt_in),
      analyticsOptIn: Boolean(updated.analytics_opt_in)
    });
  } catch (err) {
    console.error('Preferences error:', err);
    return res.status(500).json({ error: 'Could not update privacy preferences.' });
  }
});

async function handleUnsubscribe(req, res) {
  try {
    const token = String(req.body?.token || req.query?.token || '').trim();
    if (!token || token.length < 16 || !token.startsWith('unsub_')) {
      return res.status(400).json({ ok: false, error: 'Invalid or expired unsubscribe link.' });
    }
    const user = await get('SELECT id, email FROM users WHERE marketing_unsubscribe_token = ?', [token]);
    if (user) {
      await run(
        `UPDATE users
         SET marketing_opt_in = 0,
             marketing_unsubscribed_at = datetime('now'),
             updated_at = datetime('now')
         WHERE id = ?`,
        [user.id]
      );
      await run(
        'INSERT OR IGNORE INTO email_suppression_list (email_hash, reason) VALUES (?, ?)',
        [hashEmailForSuppression(user.email), 'one_click_unsubscribe']
      );
    }
    // Always return generic idempotent success without leaking email or account existence
    return res.json({
      ok: true,
      message: 'Your promotional email preference has been updated. Transactional booking and security notices remain active.'
    });
  } catch (err) {
    console.error('Unsubscribe error:', err);
    return res.status(500).json({ ok: false, error: 'Could not process unsubscribe request.' });
  }
}

router.get('/email/unsubscribe', handleUnsubscribe);
router.post('/email/unsubscribe', handleUnsubscribe);


const mobileOtpStore = new Map();

function normalizeIndianMobile(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) return '+91' + digits;
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) return '+' + digits;
  return null;
}

router.post('/otp/mobile-request', verifyCsrf, async (req, res) => {
  try {
    const phone = normalizeIndianMobile(req.body.phone);
    if (!phone) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = hashSecretToken(code);
    mobileOtpStore.set(phone, { codeHash, expiresAt: Date.now() + 10 * 60 * 1000, attempts: 0 });
    const smsConfigured = Boolean(process.env.SMS_API_KEY);
    return res.json({
      ok: true,
      phone,
      smsConfigured,
      message: smsConfigured ? 'OTP sent to your mobile number.' : 'Demo OTP generated for Ahmedabad parent sign-in.',
      ...(smsConfigured ? {} : { devOtpPreview: code })
    });
  } catch (err) {
    console.error('Mobile OTP request error:', err);
    return res.status(500).json({ error: 'Could not generate mobile OTP.' });
  }
});

router.post('/otp/mobile-verify', verifyCsrf, async (req, res) => {
  try {
    const phone = normalizeIndianMobile(req.body.phone);
    const code = String(req.body.otp || req.body.code || '').trim();
    const name = String(req.body.name || '').trim();
    if (!phone || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: 'Valid mobile number and 6-digit OTP are required.' });
    }
    const rec = mobileOtpStore.get(phone);
    if (!rec || Date.now() > rec.expiresAt) {
      mobileOtpStore.delete(phone);
      return res.status(400).json({ error: 'OTP has expired. Please request a new code.' });
    }
    rec.attempts += 1;
    if (rec.attempts > 5) {
      mobileOtpStore.delete(phone);
      return res.status(429).json({ error: 'Too many invalid OTP attempts. Please request a new code.' });
    }
    if (hashSecretToken(code) !== rec.codeHash) {
      return res.status(400).json({ error: 'Invalid OTP code.' });
    }
    mobileOtpStore.delete(phone);

    let user = await get(
      `SELECT u.*, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.phone = ? LIMIT 1`,
      [phone]
    );
    if (!user) {
      const studentRole = await get("SELECT id FROM roles WHERE name = 'student'");
      const synthEmail = 'parent.' + phone.replace(/\D/g, '') + '@mobile.onboards.local';
      const pwdHash = await bcrypt.hash(uuidv4(), 10);
      const ins = await run(
        `INSERT INTO users (role_id, name, email, phone, password_hash, email_verified, age_group, guardian_consent_status, is_parent, terms_version, terms_accepted_at)
         VALUES (?, ?, ?, ?, ?, 1, 'adult', 'not_required', 1, ?, datetime('now'))`,
        [studentRole.id, name || 'Ahmedabad Parent', synthEmail, phone, pwdHash, CURRENT_TERMS_VERSION]
      );
      user = await get(
        `SELECT u.*, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
        [ins.lastID]
      );
    } else {
      await run('UPDATE users SET is_parent = 1 WHERE id = ?', [user.id]);
    }

    const session = await createSession(res, user.id);
    return res.json({
      ok: true,
      csrfToken: session.csrfToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isParent: true
      }
    });
  } catch (err) {
    console.error('Mobile OTP verify error:', err);
    return res.status(500).json({ error: 'Could not verify mobile OTP.' });
  }
});

module.exports = router;
