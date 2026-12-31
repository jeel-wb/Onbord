const express = require('express');
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { all, get, run } = require('../db/database');
const { requireRole, verifyCsrf } = require('../middleware/auth');
const miniredis = require('../services/miniredis');
const mailer = require('../services/mailer');
const { buildCsvBuffer, buildPdfBuffer } = require('../services/pdfExport');
const audit = require('../services/audit');
const realtime = require('../services/realtime');

const router = express.Router();
router.use(requireRole('admin'));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.resolve(__dirname, '../../public/uploads')),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '.webp').toLowerCase() || '.webp';
    cb(null, 'upload-' + uuidv4().slice(0, 8) + ext);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|avif)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPG, PNG, WebP, or AVIF images are allowed.'));
  }
});

async function logAdmin(adminId, action, targetType, targetId, details = '', changedFields = null) {
  await audit.recordActivity({
    actorId: adminId,
    actorRole: 'admin',
    action,
    targetType,
    targetId,
    details,
    changedFields
  });
}

router.get('/overview', async (_req, res) => {
  const counts = {
    totalUsers: Number((await get('SELECT COUNT(*) AS c FROM users'))?.c || 0),
    totalStudents: Number((await get("SELECT COUNT(*) AS c FROM users u JOIN roles r ON r.id=u.role_id WHERE r.name='student'"))?.c || 0),
    totalInstitutes: Number((await get("SELECT COUNT(*) AS c FROM users u JOIN roles r ON r.id=u.role_id WHERE r.name='institute'"))?.c || 0),
    totalListings: Number((await get('SELECT COUNT(*) AS c FROM listings'))?.c || 0),
    pendingApprovals: Number((await get("SELECT COUNT(*) AS c FROM listings WHERE status='pending'"))?.c || 0),
    publishedListings: Number((await get("SELECT COUNT(*) AS c FROM listings WHERE status='published'"))?.c || 0),
    totalBookings: Number((await get('SELECT COUNT(*) AS c FROM bookings'))?.c || 0),
    pendingBookings: Number((await get("SELECT COUNT(*) AS c FROM bookings WHERE status='pending'"))?.c || 0),
    totalEnquiries: Number((await get('SELECT COUNT(*) AS c FROM enquiries'))?.c || 0),
    totalReviews: Number((await get('SELECT COUNT(*) AS c FROM reviews'))?.c || 0),
    verifiedEmails: Number((await get('SELECT COUNT(*) AS c FROM users WHERE email_verified = 1'))?.c || 0),
    verifiedInstitutes: Number((await get('SELECT COUNT(*) AS c FROM institute_profiles WHERE is_verified = 1'))?.c || 0)
  };
  const systemHealth = {
    miniredisOnline: await miniredis.isAvailable(),
    smtpConfigured: mailer.isConfigured()
  };
  const recentLogs = await all(
    `SELECT l.*, u.name AS admin_name
     FROM admin_activity_logs l LEFT JOIN users u ON u.id = l.admin_user_id
     ORDER BY l.created_at DESC LIMIT 20`
  );
  res.json({ counts, systemHealth, recentLogs });
});

router.post('/upload', verifyCsrf, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image uploaded.' });
  return res.status(201).json({ imageUrl: 'uploads/' + req.file.filename });
});

router.get('/listings', async (req, res) => {
  const status = String(req.query.status || '').trim();
  const category = String(req.query.category || '').trim().toLowerCase();
  const q = String(req.query.q || '').trim().toLowerCase();

  const where = ['1=1'];
  const params = [];
  if (status) { where.push('l.status = ?'); params.push(status); }
  if (category) { where.push('l.category_id = ?'); params.push(category); }
  if (q) { where.push('(LOWER(l.name) LIKE ? OR LOWER(loc.name) LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }

  const rows = await all(
    `SELECT l.*, loc.name AS locality_name, c.name AS category_name
     FROM listings l
     JOIN localities loc ON loc.id = l.locality_id
     JOIN categories c ON c.id = l.category_id
     WHERE ${where.join(' AND ')}
     ORDER BY l.created_at DESC`,
    params
  );
  res.json({ listings: rows });
});

router.post('/listings', verifyCsrf, async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const categoryId = String(req.body.categoryId || 'tuition').trim().toLowerCase();
    const localityId = String(req.body.localityId || '').trim();
    const shortDescription = String(req.body.shortDescription || '').trim() || `Featured ${categoryId} listing in Ahmedabad.`;
    const fullDescription = String(req.body.fullDescription || shortDescription).trim();
    const syllabus = String(req.body.syllabus || '').trim();
    const duration = String(req.body.duration || 'Academic Term').trim();
    const priceInr = Math.max(0, Number(req.body.priceInr || 0));
    const scheduleSummary = String(req.body.scheduleSummary || 'Mon–Sat • Morning & Evening Batches').trim();
    const targetAudience = String(req.body.targetAudience || 'Students & Learners').trim();
    const mode = ['offline', 'online', 'hybrid'].includes(req.body.mode) ? req.body.mode : 'offline';
    const isVerified = req.body.isVerified ? 1 : 0;

    if (!name || !localityId) return res.status(400).json({ error: 'Name and locality are required.' });

    const imgMap = {
      tuition: 'assets/images/stream-tuition.webp',
      course: 'assets/images/stream-course.webp',
      event: 'assets/images/stream-event.webp',
      institution: 'assets/images/stream-institution.webp',
      other: 'assets/images/stream-other.webp'
    };
    const id = 'adm-' + uuidv4().slice(0, 8);
    const priceLabel = priceInr === 0 ? 'Free / Contact' : `₹${priceInr.toLocaleString('en-IN')}`;

    await run(
      `INSERT INTO listings (
        id, owner_user_id, category_id, locality_id, name, institute_name, short_description, full_description,
        syllabus, duration, mode, price_inr, price_label, schedule_summary, target_audience, image_url,
        badge, is_sample, is_verified, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 'published')`,
      [id, req.user.id, categoryId, localityId, name, name, shortDescription, fullDescription, syllabus, duration, mode, priceInr, priceLabel, scheduleSummary, targetAudience, req.body.imageUrl || imgMap[categoryId] || imgMap.tuition, isVerified ? 'Verified Partner' : 'ONBOARDS Listing', isVerified]
    );
    await run(
      'INSERT INTO batches (listing_id, batch_name, days_label, time_slot, seats_total, seats_available, fee_inr) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, 'Standard Batch', 'Mon – Sat', '08:00 AM – 10:00 AM', 30, 30, priceInr]
    );

    await logAdmin(req.user.id, 'CREATE_LISTING', 'listing', id, name);
    res.status(201).json({ id, ok: true });
  } catch (err) {
    console.error('Admin create listing error:', err);
    res.status(500).json({ error: 'Failed to create listing.' });
  }
});

router.put('/listings/:id', verifyCsrf, async (req, res) => {
  await run(
    `UPDATE listings SET
      name = COALESCE(?, name),
      category_id = COALESCE(?, category_id),
      locality_id = COALESCE(?, locality_id),
      short_description = COALESCE(?, short_description),
      price_inr = COALESCE(?, price_inr),
      price_label = COALESCE(?, price_label),
      schedule_summary = COALESCE(?, schedule_summary),
      is_verified = COALESCE(?, is_verified),
      badge = COALESCE(?, badge),
      updated_at = datetime('now')
     WHERE id = ?`,
    [
      req.body.name || null,
      req.body.categoryId || null,
      req.body.localityId || null,
      req.body.shortDescription || null,
      req.body.priceInr !== undefined ? Number(req.body.priceInr) : null,
      req.body.priceInr !== undefined ? (Number(req.body.priceInr) === 0 ? 'Free / Contact' : `₹${Number(req.body.priceInr).toLocaleString('en-IN')}`) : null,
      req.body.scheduleSummary || null,
      req.body.isVerified !== undefined ? (req.body.isVerified ? 1 : 0) : null,
      req.body.isVerified !== undefined ? (req.body.isVerified ? 'Verified Partner' : 'ONBOARDS Listing') : null,
      req.params.id
    ]
  );
  await logAdmin(req.user.id, 'UPDATE_LISTING', 'listing', req.params.id, req.body.name || '');
  res.json({ ok: true });
});

router.patch('/listings/:id/status', verifyCsrf, async (req, res) => {
  const status = String(req.body.status || '').trim();
  if (!['published', 'pending', 'rejected', 'unpublished'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }
  const listing = await get('SELECT owner_user_id, name FROM listings WHERE id = ?', [req.params.id]);
  await run("UPDATE listings SET status = ?, updated_at = datetime('now') WHERE id = ?", [status, req.params.id]);
  if (listing?.owner_user_id) {
    await run(
      'INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)',
      [listing.owner_user_id, 'Listing Status Updated', `"${listing.name}" status was changed to ${status.toUpperCase()}.`]
    );
  }
  await logAdmin(req.user.id, 'SET_LISTING_STATUS', 'listing', req.params.id, status);
  res.json({ ok: true, status });
});

router.delete('/listings/:id', verifyCsrf, async (req, res) => {
  await run('DELETE FROM listings WHERE id = ?', [req.params.id]);
  await logAdmin(req.user.id, 'DELETE_LISTING', 'listing', req.params.id);
  res.json({ ok: true });
});

router.get('/users', async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const role = String(req.query.role || '').trim().toLowerCase();
  const where = ['1=1'];
  const params = [];
  if (role) { where.push('r.name = ?'); params.push(role); }
  if (q) { where.push('(LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }

  const users = await all(
    `SELECT u.id, u.name, u.email, u.phone, u.is_active, u.email_verified, u.age_group, u.guardian_consent_status, u.marketing_opt_in, u.analytics_opt_in, u.created_at, r.name AS role
     FROM users u JOIN roles r ON r.id = u.role_id
     WHERE ${where.join(' AND ')}
     ORDER BY u.created_at DESC`,
    params
  );
  res.json({ users });
});

router.patch('/users/:id', verifyCsrf, async (req, res) => {
  const targetId = Number(req.params.id);
  const target = await get(
    `SELECT u.id, u.name, u.is_active, r.name AS role
     FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
    [targetId]
  );
  if (!target) return res.status(404).json({ error: 'User not found.' });

  const requestedActive = req.body.isActive !== undefined ? req.body.isActive : req.body.is_active;
  if (requestedActive === false || requestedActive === 0 || requestedActive === '0') {
    if (target.id === Number(req.user.id)) {
      return res.status(400).json({ error: 'Administrators cannot deactivate their own account.' });
    }
    if (target.role === 'admin') {
      const activeAdmins = await get(
        "SELECT COUNT(*) AS c FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'admin' AND u.is_active = 1"
      );
      if (Number(activeAdmins?.c || 0) <= 1) {
        return res.status(400).json({ error: 'Cannot deactivate the last active administrator.' });
      }
      return res.status(403).json({ error: 'Admin account deactivation is disabled in the control center.' });
    }
  }

  if (req.body.role && target.role === 'admin' && req.body.role !== 'admin') {
    const activeAdmins = await get(
      "SELECT COUNT(*) AS c FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'admin' AND u.is_active = 1"
    );
    if (Number(activeAdmins?.c || 0) <= 1) {
      return res.status(400).json({ error: 'Cannot remove admin role from the last active administrator.' });
    }
  }

  if (req.body.isActive !== undefined) {
    await run("UPDATE users SET is_active = ?, updated_at = datetime('now') WHERE id = ?", [req.body.isActive ? 1 : 0, targetId]);
  }
  if (req.body.role) {
    const r = await get('SELECT id FROM roles WHERE name = ?', [req.body.role]);
    if (r) await run("UPDATE users SET role_id = ?, updated_at = datetime('now') WHERE id = ?", [r.id, targetId]);
  }
  await logAdmin(req.user.id, 'UPDATE_USER', 'user', targetId, `Updated ${target.name}`, req.body);
  res.json({ ok: true });
});

router.get('/bookings', async (req, res) => {
  const status = String(req.query.status || '').trim();
  const where = status ? 'WHERE b.status = ?' : '';
  const params = status ? [status] : [];
  const bookings = await all(
    `SELECT b.*, l.name AS listing_name, loc.name AS locality_name, bt.batch_name
     FROM bookings b
     JOIN listings l ON l.id = b.listing_id
     JOIN localities loc ON loc.id = l.locality_id
     LEFT JOIN batches bt ON bt.id = b.batch_id
     ${where}
     ORDER BY b.created_at DESC`,
    params
  );
  res.json({ bookings });
});

router.patch('/bookings/:id', verifyCsrf, async (req, res) => {
  const status = String(req.body.status || '').trim();
  if (!['pending', 'confirmed', 'completed', 'rejected', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid booking status.' });
  }
  const bk = await get('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
  if (!bk) return res.status(404).json({ error: 'Booking not found.' });
  await run("UPDATE bookings SET status = ?, updated_at = datetime('now') WHERE id = ?", [status, req.params.id]);
  if ((status === 'cancelled' || status === 'rejected') && bk.batch_id && bk.status !== 'cancelled' && bk.status !== 'rejected') {
    await run('UPDATE batches SET seats_available = MIN(seats_total, seats_available + 1) WHERE id = ?', [bk.batch_id]);
  }
  if (bk.user_id) {
    await run(
      'INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)',
      [bk.user_id, 'Booking Status Updated', `Your booking (${bk.reference_code}) is now ${status.toUpperCase()}.`]
    );
  }
  await logAdmin(req.user.id, 'UPDATE_BOOKING', 'booking', req.params.id, `Booking ${bk.reference_code} -> ${status}`, { previousStatus: bk.status, status });
  realtime.emitToUser(bk.user_id, 'booking_updated', { id: bk.id, referenceCode: bk.reference_code, status });
  res.json({ ok: true, status });
});

router.get('/enquiries', async (_req, res) => {
  const enquiries = await all(
    `SELECT e.*, l.name AS listing_name
     FROM enquiries e LEFT JOIN listings l ON l.id = e.listing_id
     ORDER BY e.created_at DESC`
  );
  res.json({ enquiries });
});

router.patch('/enquiries/:id', verifyCsrf, async (req, res) => {
  await run(
    "UPDATE enquiries SET status = COALESCE(?, status), internal_notes = COALESCE(?, internal_notes), updated_at = datetime('now') WHERE id = ?",
    [req.body.status || null, req.body.internalNotes !== undefined ? req.body.internalNotes : null, req.params.id]
  );
  await logAdmin(req.user.id, 'UPDATE_ENQUIRY', 'enquiry', req.params.id, req.body.status || '');
  res.json({ ok: true });
});

router.get('/banners', async (_req, res) => {
  const banners = await all('SELECT * FROM hero_banners ORDER BY sort_order ASC');
  res.json({ banners });
});

router.post('/banners', verifyCsrf, async (req, res) => {
  const title = String(req.body.title || '').trim();
  const subtitle = String(req.body.subtitle || '').trim();
  const badge = String(req.body.badge || 'Featured').trim();
  const ctaText = String(req.body.ctaText || 'Explore Now').trim();
  const ctaUrl = String(req.body.ctaUrl || 'category.html').trim();
  const imageUrl = String(req.body.imageUrl || 'assets/images/hero-campus.webp').trim();
  if (!title) return res.status(400).json({ error: 'Banner title is required.' });

  const id = 'banner-' + uuidv4().slice(0, 6);
  const maxOrder = await get('SELECT COALESCE(MAX(sort_order), 0) AS m FROM hero_banners');
  await run(
    'INSERT INTO hero_banners (id, title, subtitle, badge, cta_text, cta_url, image_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)',
    [id, title, subtitle, badge, ctaText, ctaUrl, imageUrl, Number(maxOrder?.m || 0) + 1]
  );
  await logAdmin(req.user.id, 'CREATE_BANNER', 'hero_banner', id, title);
  res.status(201).json({ id, ok: true });
});

router.put('/banners/:id', verifyCsrf, async (req, res) => {
  await run(
    `UPDATE hero_banners SET
      title = COALESCE(?, title),
      subtitle = COALESCE(?, subtitle),
      cta_text = COALESCE(?, cta_text),
      cta_url = COALESCE(?, cta_url),
      is_active = COALESCE(?, is_active)
     WHERE id = ?`,
    [req.body.title || null, req.body.subtitle || null, req.body.ctaText || null, req.body.ctaUrl || null, req.body.isActive !== undefined ? (req.body.isActive ? 1 : 0) : null, req.params.id]
  );
  res.json({ ok: true });
});

router.delete('/banners/:id', verifyCsrf, async (req, res) => {
  await run('DELETE FROM hero_banners WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

router.get('/categories', async (_req, res) => {
  const categories = await all('SELECT * FROM categories ORDER BY sort_order ASC');
  res.json({ categories });
});

router.put('/categories/:id', verifyCsrf, async (req, res) => {
  await run(
    'UPDATE categories SET name = COALESCE(?, name), description = COALESCE(?, description) WHERE id = ?',
    [req.body.name || null, req.body.description || null, req.params.id]
  );
  await logAdmin(req.user.id, 'UPDATE_CATEGORY', 'category', req.params.id);
  res.json({ ok: true });
});

router.get('/localities', async (_req, res) => {
  const localities = await all('SELECT * FROM localities ORDER BY is_featured DESC, name ASC');
  res.json({ localities });
});

router.post('/localities', verifyCsrf, async (req, res) => {
  const name = String(req.body.name || '').trim();
  const zone = String(req.body.zone || 'West Ahmedabad').trim();
  const pin = String(req.body.pin || '').trim();
  const isFeatured = req.body.isFeatured ? 1 : 0;
  if (!name) return res.status(400).json({ error: 'Locality name is required.' });
  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  await run(
    'INSERT OR IGNORE INTO localities (id, name, zone, pin, is_featured) VALUES (?, ?, ?, ?, ?)',
    [id, name, zone, pin, isFeatured]
  );
  await logAdmin(req.user.id, 'CREATE_LOCALITY', 'locality', id, name);
  res.status(201).json({ id, ok: true });
});

router.patch('/localities/:id', verifyCsrf, async (req, res) => {
  await run('UPDATE localities SET is_featured = ? WHERE id = ?', [req.body.isFeatured ? 1 : 0, req.params.id]);
  res.json({ ok: true });
});

router.get('/reviews', async (_req, res) => {
  const reviews = await all(
    `SELECT r.*, l.name AS listing_name, u.name AS author_name
     FROM reviews r
     JOIN listings l ON l.id = r.listing_id
     JOIN users u ON u.id = r.user_id
     ORDER BY r.created_at DESC`
  );
  res.json({ reviews });
});

router.patch('/reviews/:id', verifyCsrf, async (req, res) => {
  const status = req.body.status === 'hidden' ? 'hidden' : 'published';
  const rev = await get('SELECT listing_id FROM reviews WHERE id = ?', [req.params.id]);
  if (!rev) return res.status(404).json({ error: 'Review not found.' });
  await run('UPDATE reviews SET status = ? WHERE id = ?', [status, req.params.id]);
  const agg = await get("SELECT AVG(rating) AS avg_r, COUNT(*) AS cnt FROM reviews WHERE listing_id = ? AND status = 'published'", [rev.listing_id]);
  const avgVal = agg?.avg_r ? Number(Number(agg.avg_r).toFixed(1)) : null;
  await run('UPDATE listings SET rating = ?, review_count = ? WHERE id = ?', [avgVal, Number(agg?.cnt || 0), rev.listing_id]);
  await logAdmin(req.user.id, 'MODERATE_REVIEW', 'review', req.params.id, status);
  res.json({ ok: true, status });
});

router.get('/homepage-sections', async (_req, res) => {
  const sections = await all('SELECT * FROM homepage_sections ORDER BY sort_order ASC');
  res.json({ sections });
});

router.put('/homepage-sections/:id', verifyCsrf, async (req, res) => {
  await run(
    'UPDATE homepage_sections SET title = COALESCE(?, title), subtitle = COALESCE(?, subtitle), is_active = COALESCE(?, is_active) WHERE id = ?',
    [req.body.title || null, req.body.subtitle || null, req.body.isActive !== undefined ? (req.body.isActive ? 1 : 0) : null, req.params.id]
  );
  await logAdmin(req.user.id, 'UPDATE_HOMEPAGE_SECTION', 'homepage_section', req.params.id);
  res.json({ ok: true });
});

router.post('/notifications', verifyCsrf, async (req, res) => {
  const title = String(req.body.title || '').trim();
  const body = String(req.body.body || '').trim();
  const targetRole = String(req.body.role || 'all').trim().toLowerCase();
  if (!title || !body) return res.status(400).json({ error: 'Title and message body are required.' });

  const users = targetRole === 'all'
    ? await all('SELECT id FROM users WHERE is_active = 1')
    : await all('SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id WHERE u.is_active = 1 AND r.name = ?', [targetRole]);

  for (const u of users) {
    await run('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)', [u.id, title, body]);
  }
  await logAdmin(req.user.id, 'BROADCAST_NOTIFICATION', 'notification', targetRole, `${users.length} recipients`);
  res.status(201).json({ ok: true, sent: users.length });
});


router.get('/students', async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const where = ["r.name = 'student'"];
  const params = [];
  if (q) {
    where.push('(LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(COALESCE(sp.preferred_locality, "")) LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const students = await all(
    `SELECT u.id, u.name, u.email, u.phone, u.is_active, u.email_verified, u.created_at,
            sp.preferred_locality, sp.grade_or_stage, sp.parent_name,
            (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id) AS booking_count
     FROM users u
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN student_profiles sp ON sp.user_id = u.id
     WHERE ${where.join(' AND ')}
     ORDER BY u.created_at DESC`,
    params
  );
  res.json({ students });
});

router.get('/institutes', async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const where = ["r.name = 'institute'"];
  const params = [];
  if (q) {
    where.push('(LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(COALESCE(ip.institute_name, "")) LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const institutes = await all(
    `SELECT u.id, u.name, u.email, u.phone, u.is_active, u.email_verified, u.created_at,
            ip.institute_name, ip.locality, ip.address, ip.website, ip.is_verified,
            (SELECT COUNT(*) FROM listings l WHERE l.owner_user_id = u.id) AS listing_count
     FROM users u
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN institute_profiles ip ON ip.user_id = u.id
     WHERE ${where.join(' AND ')}
     ORDER BY u.created_at DESC`,
    params
  );
  res.json({ institutes });
});

router.patch('/institutes/:userId/verify', verifyCsrf, async (req, res) => {
  const verified = req.body.isVerified ? 1 : 0;
  await run("UPDATE institute_profiles SET is_verified = ?, updated_at = datetime('now') WHERE user_id = ?", [verified, req.params.userId]);
  await run("UPDATE listings SET is_verified = ?, badge = ?, updated_at = datetime('now') WHERE owner_user_id = ?", [
    verified,
    verified ? 'Verified Partner' : 'ONBOARDS Listing',
    req.params.userId
  ]);
  await run(
    'INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)',
    [req.params.userId, 'Institute Verification Updated', verified ? 'Your institute profile is now Verified on ONBOARDS.' : 'Your institute verification badge was removed by Admin.']
  );
  await logAdmin(req.user.id, 'VERIFY_INSTITUTE', 'institute', req.params.userId, verified ? 'verified' : 'unverified');
  res.json({ ok: true, isVerified: Boolean(verified) });
});

router.get('/logs', async (req, res) => {
  const role = String(req.query.role || '').trim().toLowerCase();
  const action = String(req.query.action || '').trim().toUpperCase();
  const q = String(req.query.q || '').trim().toLowerCase();
  const where = ['1=1'];
  const params = [];
  if (role) { where.push('LOWER(COALESCE(l.actor_role, "admin")) = ?'); params.push(role); }
  if (action) { where.push('UPPER(l.action) LIKE ?'); params.push(`%${action}%`); }
  if (q) {
    where.push('(LOWER(COALESCE(l.details,"")) LIKE ? OR LOWER(COALESCE(u.name,"")) LIKE ? OR LOWER(COALESCE(l.action,"")) LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const logs = await all(
    `SELECT l.*, u.name AS admin_name, u.email AS admin_email
     FROM admin_activity_logs l LEFT JOIN users u ON u.id = l.admin_user_id
     WHERE ${where.join(' AND ')}
     ORDER BY l.created_at DESC LIMIT 250`,
    params
  );
  res.json({ logs });
});

router.get('/export/:type', async (req, res) => {
  try {
    const type = String(req.params.type || '').toLowerCase();
    const format = String(req.query.format || 'pdf').toLowerCase() === 'csv' ? 'csv' : 'pdf';
    const q = String(req.query.q || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim();
    const category = String(req.query.category || '').trim().toLowerCase();

    const filtersUsed = [
      status ? `status=${status}` : '',
      category ? `category=${category}` : '',
      q ? `search="${q}"` : ''
    ].filter(Boolean).join(', ') || 'None (All Records)';

    let title = '';
    let columns = [];
    let rows = [];
    let summaryPairs = [];

    if (type === 'students') {
      title = 'Students Directory Report';
      columns = [
        { label: 'ID', key: 'id', weight: 0.4 },
        { label: 'Name', key: 'name', weight: 1.1 },
        { label: 'Email', key: 'email', weight: 1.4 },
        { label: 'Phone', key: 'phone', weight: 0.9 },
        { label: 'Locality', key: 'preferred_locality', weight: 0.9 },
        { label: 'Stage', key: 'grade_or_stage', weight: 0.8 },
        { label: 'Verified', value: (r) => (r.email_verified ? 'Yes' : 'No'), weight: 0.6 },
        { label: 'Bookings', key: 'booking_count', weight: 0.6 }
      ];
      const where = ["r.name = 'student'"];
      const params = [];
      if (q) { where.push('(LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
      rows = await all(
        `SELECT u.id, u.name, u.email, u.phone, u.email_verified, sp.preferred_locality, sp.grade_or_stage,
                (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id) AS booking_count
         FROM users u JOIN roles r ON r.id = u.role_id LEFT JOIN student_profiles sp ON sp.user_id = u.id
         WHERE ${where.join(' AND ')} ORDER BY u.created_at DESC`,
        params
      );
    } else if (type === 'institutes') {
      title = 'Institutes & Partners Report';
      columns = [
        { label: 'ID', key: 'id', weight: 0.4 },
        { label: 'Institute Name', key: 'institute_name', weight: 1.4 },
        { label: 'Contact', key: 'name', weight: 1.0 },
        { label: 'Email', key: 'email', weight: 1.3 },
        { label: 'Locality', key: 'locality', weight: 0.9 },
        { label: 'Verified', value: (r) => (r.is_verified ? 'Verified' : 'Pending'), weight: 0.7 },
        { label: 'Listings', key: 'listing_count', weight: 0.6 }
      ];
      const where = ["r.name = 'institute'"];
      const params = [];
      if (q) { where.push('(LOWER(u.name) LIKE ? OR LOWER(ip.institute_name) LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
      rows = await all(
        `SELECT u.id, u.name, u.email, ip.institute_name, ip.locality, ip.is_verified,
                (SELECT COUNT(*) FROM listings l WHERE l.owner_user_id = u.id) AS listing_count
         FROM users u JOIN roles r ON r.id = u.role_id LEFT JOIN institute_profiles ip ON ip.user_id = u.id
         WHERE ${where.join(' AND ')} ORDER BY u.created_at DESC`,
        params
      );
    } else if (type === 'listings') {
      title = 'Courses & Listings Report';
      columns = [
        { label: 'ID', key: 'id', weight: 0.8 },
        { label: 'Listing Name', key: 'name', weight: 1.5 },
        { label: 'Stream', key: 'category_name', weight: 0.8 },
        { label: 'Locality', key: 'locality_name', weight: 1.0 },
        { label: 'Fee (INR)', key: 'price_inr', weight: 0.7 },
        { label: 'Status', key: 'status', weight: 0.7 },
        { label: 'Verified', value: (r) => (r.is_verified ? 'Yes' : 'No'), weight: 0.6 }
      ];
      const where = ['1=1'];
      const params = [];
      if (status) { where.push('l.status = ?'); params.push(status); }
      if (category) { where.push('l.category_id = ?'); params.push(category); }
      if (q) { where.push('(LOWER(l.name) LIKE ? OR LOWER(loc.name) LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
      rows = await all(
        `SELECT l.id, l.name, c.name AS category_name, loc.name AS locality_name, l.price_inr, l.status, l.is_verified
         FROM listings l JOIN localities loc ON loc.id = l.locality_id JOIN categories c ON c.id = l.category_id
         WHERE ${where.join(' AND ')} ORDER BY l.created_at DESC`,
        params
      );
    } else if (type === 'bookings') {
      title = 'Bookings & Seat Reservations Report';
      columns = [
        { label: 'Ref Code', key: 'reference_code', weight: 0.9 },
        { label: 'Participant', key: 'participant_name', weight: 1.1 },
        { label: 'Email', key: 'participant_email', weight: 1.3 },
        { label: 'Phone', key: 'participant_phone', weight: 0.9 },
        { label: 'Listing', key: 'listing_name', weight: 1.4 },
        { label: 'Batch', key: 'batch_name', weight: 0.9 },
        { label: 'Status', key: 'status', weight: 0.7 }
      ];
      const where = status ? 'WHERE b.status = ?' : '';
      rows = await all(
        `SELECT b.reference_code, b.participant_name, b.participant_email, b.participant_phone, b.status,
                l.name AS listing_name, bt.batch_name
         FROM bookings b JOIN listings l ON l.id = b.listing_id LEFT JOIN batches bt ON bt.id = b.batch_id
         ${where} ORDER BY b.created_at DESC`,
        status ? [status] : []
      );
    } else if (type === 'enquiries') {
      title = 'Student & Parent Enquiries Report';
      columns = [
        { label: 'ID', key: 'id', weight: 0.4 },
        { label: 'Name', key: 'name', weight: 1.0 },
        { label: 'Email', key: 'email', weight: 1.2 },
        { label: 'Phone', key: 'phone', weight: 0.9 },
        { label: 'Listing', key: 'listing_name', weight: 1.2 },
        { label: 'Status', key: 'status', weight: 0.7 },
        { label: 'Message', key: 'message', weight: 1.6 }
      ];
      rows = await all(
        `SELECT e.id, e.name, e.email, e.phone, e.status, e.message, l.name AS listing_name
         FROM enquiries e LEFT JOIN listings l ON l.id = e.listing_id ORDER BY e.created_at DESC`
      );
    } else if (type === 'reviews') {
      title = 'Reviews & Moderation Report';
      columns = [
        { label: 'ID', key: 'id', weight: 0.4 },
        { label: 'Listing', key: 'listing_name', weight: 1.3 },
        { label: 'Author', key: 'author_name', weight: 1.0 },
        { label: 'Rating', value: (r) => `${r.rating} / 5`, weight: 0.6 },
        { label: 'Status', key: 'status', weight: 0.7 },
        { label: 'Comment', key: 'comment', weight: 1.8 }
      ];
      rows = await all(
        `SELECT r.id, r.rating, r.status, r.comment, l.name AS listing_name, u.name AS author_name
         FROM reviews r JOIN listings l ON l.id = r.listing_id JOIN users u ON u.id = r.user_id
         ORDER BY r.created_at DESC`
      );
    } else if (type === 'categories') {
      title = 'Education Streams & Categories Report';
      columns = [
        { label: 'ID', key: 'id', weight: 0.8 },
        { label: 'Name', key: 'name', weight: 1.1 },
        { label: 'Slug', key: 'slug', weight: 0.9 },
        { label: 'Listings', key: 'listing_count', weight: 0.7 },
        { label: 'Description', key: 'description', weight: 1.8 }
      ];
      rows = await all(
        `SELECT c.*, (SELECT COUNT(*) FROM listings l WHERE l.category_id = c.id) AS listing_count
         FROM categories c ORDER BY c.sort_order ASC`
      );
    } else if (type === 'localities') {
      title = 'Ahmedabad Localities & Service Areas';
      columns = [
        { label: 'ID', key: 'id', weight: 0.9 },
        { label: 'Locality', key: 'name', weight: 1.2 },
        { label: 'Zone', key: 'zone', weight: 1.0 },
        { label: 'PIN', key: 'pin', weight: 0.6 },
        { label: 'Featured', value: (r) => (r.is_featured ? 'Yes' : 'No'), weight: 0.6 },
        { label: 'Listings', key: 'listing_count', weight: 0.6 }
      ];
      rows = await all(
        `SELECT loc.*, (SELECT COUNT(*) FROM listings l WHERE l.locality_id = loc.id) AS listing_count
         FROM localities loc ORDER BY loc.is_featured DESC, loc.name ASC`
      );
    } else if (type === 'logs') {
      title = 'Admin Activity & Audit Logs';
      columns = [
        { label: 'ID', key: 'id', weight: 0.4 },
        { label: 'Timestamp', key: 'created_at', weight: 1.0 },
        { label: 'Admin', key: 'admin_name', weight: 1.0 },
        { label: 'Action', key: 'action', weight: 1.1 },
        { label: 'Target', value: (r) => `${r.target_type || ''} ${r.target_id || ''}`.trim(), weight: 1.0 },
        { label: 'Details', key: 'details', weight: 1.4 }
      ];
      rows = await all(
        `SELECT l.id, l.created_at, l.action, l.target_type, l.target_id, l.details, u.name AS admin_name
         FROM admin_activity_logs l LEFT JOIN users u ON u.id = l.admin_user_id
         ORDER BY l.created_at DESC LIMIT 500`
      );
    } else if (type === 'summary') {
      title = 'ONBOARDS Platform Executive Summary';
      const totalUsers = Number((await get('SELECT COUNT(*) AS c FROM users'))?.c || 0);
      const totalStudents = Number((await get("SELECT COUNT(*) AS c FROM users u JOIN roles r ON r.id=u.role_id WHERE r.name='student'"))?.c || 0);
      const totalInstitutes = Number((await get("SELECT COUNT(*) AS c FROM users u JOIN roles r ON r.id=u.role_id WHERE r.name='institute'"))?.c || 0);
      const totalListings = Number((await get('SELECT COUNT(*) AS c FROM listings'))?.c || 0);
      const publishedListings = Number((await get("SELECT COUNT(*) AS c FROM listings WHERE status='published'"))?.c || 0);
      const totalBookings = Number((await get('SELECT COUNT(*) AS c FROM bookings'))?.c || 0);
      const totalEnquiries = Number((await get('SELECT COUNT(*) AS c FROM enquiries'))?.c || 0);
      const totalReviews = Number((await get('SELECT COUNT(*) AS c FROM reviews'))?.c || 0);
      summaryPairs = [
        { label: 'Total Users', value: totalUsers },
        { label: 'Students / Parents', value: totalStudents },
        { label: 'Institutes', value: totalInstitutes },
        { label: 'Published Listings', value: `${publishedListings} / ${totalListings}` },
        { label: 'Bookings', value: totalBookings },
        { label: 'Enquiries', value: totalEnquiries },
        { label: 'Reviews', value: totalReviews }
      ];
      columns = [
        { label: 'Metric', key: 'metric', weight: 1.6 },
        { label: 'Value', key: 'value', weight: 0.8 },
        { label: 'Notes', key: 'notes', weight: 1.6 }
      ];
      rows = [
        { metric: 'Total Registered Users', value: totalUsers, notes: 'Students, Institutes & Admins' },
        { metric: 'Student / Parent Accounts', value: totalStudents, notes: 'Registered learner accounts' },
        { metric: 'Institute Accounts', value: totalInstitutes, notes: 'Registered education partners' },
        { metric: 'Total Listings (Published / All)', value: `${publishedListings} / ${totalListings}`, notes: 'Across 5 education streams' },
        { metric: 'Total Bookings', value: totalBookings, notes: 'Demo & seat reservations' },
        { metric: 'Total Enquiries', value: totalEnquiries, notes: 'Submitted contact enquiries' },
        { metric: 'Total Reviews', value: totalReviews, notes: 'Student & parent ratings' }
      ];
    } else {
      return res.status(400).json({ error: 'Unsupported export type.' });
    }

    await logAdmin(req.user.id, `EXPORT_${format.toUpperCase()}`, type, '', filtersUsed);

    const dateTag = new Date().toISOString().slice(0, 10);
    const filename = `onboards-${type}-${dateTag}.${format}`;

    if (format === 'csv') {
      const buf = buildCsvBuffer(columns, rows);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.send(buf);
    }

    const pdfBuf = await buildPdfBuffer({
      title,
      subtitle: 'ONBOARDS Admin Control Center',
      filtersSummary: filtersUsed,
      columns,
      rows,
      summaryPairs
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(pdfBuf);
  } catch (err) {
    console.error('Export error:', err);
    return res.status(500).json({ error: 'Failed to generate export.' });
  }
});


router.get('/charts', async (req, res) => {
  const days = Math.min(90, Math.max(7, Number(req.query.days || 30)));
  const bookingsByStatus = await all(
    'SELECT status, COUNT(*) AS count FROM bookings GROUP BY status ORDER BY count DESC'
  );
  const listingsByCategory = await all(
    `SELECT c.id, c.name, COUNT(l.id) AS count
     FROM categories c
     LEFT JOIN listings l ON l.category_id = c.id
     GROUP BY c.id, c.name
     ORDER BY count DESC`
  );
  const listingsByLocality = await all(
    `SELECT loc.name, COUNT(l.id) AS count
     FROM listings l
     JOIN localities loc ON loc.id = l.locality_id
     GROUP BY loc.name
     ORDER BY count DESC
     LIMIT 8`
  );
const bookingsTrend = await all(
  `SELECT substr(CAST(created_at AS TEXT), 1, 10) AS day, COUNT(*) AS count
   FROM bookings
   GROUP BY substr(CAST(created_at AS TEXT), 1, 10)
   ORDER BY day DESC
   LIMIT ?`,
  [days]
);

const usersTrend = await all(
  `SELECT substr(CAST(created_at AS TEXT), 1, 10) AS day, COUNT(*) AS count
   FROM users
   GROUP BY substr(CAST(created_at AS TEXT), 1, 10)
   ORDER BY day DESC
   LIMIT ?`,
  [days]
);
  const financeRows = await all(
    `SELECT b.status, COUNT(*) AS bookings_count, COALESCE(SUM(l.price_inr), 0) AS total_inr
     FROM bookings b
     JOIN listings l ON l.id = b.listing_id
     GROUP BY b.status`
  );
  const freeVsPaid = await get(
    `SELECT
       SUM(CASE WHEN l.price_inr = 0 THEN 1 ELSE 0 END) AS free_count,
       SUM(CASE WHEN l.price_inr > 0 THEN 1 ELSE 0 END) AS paid_count
     FROM listings l`
  );
  const guardianSummary = await all(
    `SELECT age_group, guardian_consent_status, COUNT(*) AS count
     FROM users
     GROUP BY age_group, guardian_consent_status`
  );
  return res.json({
    days,
    bookingsByStatus,
    listingsByCategory,
    listingsByLocality,
    bookingsTrend: bookingsTrend.reverse(),
    usersTrend: usersTrend.reverse(),
    finance: {
      byStatus: financeRows,
      freeListings: Number(freeVsPaid?.free_count || 0),
      paidListings: Number(freeVsPaid?.paid_count || 0),
      paymentGatewayConfigured: Boolean(process.env.PAYMENT_GATEWAY_KEY && !/your_|test_placeholder/i.test(process.env.PAYMENT_GATEWAY_KEY))
    },
    guardianSummary
  });
});

router.get('/email-preferences', async (_req, res) => {
  const totalUsers = Number((await get('SELECT COUNT(*) AS c FROM users'))?.c || 0);
  const marketingOptIn = Number((await get('SELECT COUNT(*) AS c FROM users WHERE marketing_opt_in = 1'))?.c || 0);
  const marketingOptOut = Number((await get('SELECT COUNT(*) AS c FROM users WHERE marketing_opt_in = 0'))?.c || 0);
  const suppressedCount = Number((await get('SELECT COUNT(*) AS c FROM email_suppression_list'))?.c || 0);
  return res.json({
    totalUsers,
    marketingOptIn,
    marketingOptOut,
    suppressedCount,
    smtpConfigured: mailer.isConfigured()
  });
});

router.post('/users/:id/guardian-revoke', verifyCsrf, async (req, res) => {
  const uid = Number(req.params.id);
  const target = await get('SELECT id, name, age_group FROM users WHERE id = ?', [uid]);
  if (!target) return res.status(404).json({ error: 'User not found.' });
  await run(
    "UPDATE users SET guardian_consent_status = 'revoked', guardian_consent_revoked_at = datetime('now'), guardian_consent_token_hash = NULL, updated_at = datetime('now') WHERE id = ?",
    [uid]
  );
  await logAdmin(req.user.id, 'REVOKE_GUARDIAN_CONSENT', 'user', uid, `Revoked guardian consent for ${target.name}`);
  return res.json({ ok: true, guardianConsentStatus: 'revoked' });
});

// ============================================================================
// ADMIN PORTAL DATABASE EXPLORER, GOVERNANCE & SNAPSHOT EXPORTS
// ============================================================================
const crypto = require('crypto');

const ADMIN_DB_TABLE_GROUPS = {
  'Admin Portal & Governance': [
    'admin_settings', 'admin_role_permissions', 'admin_moderation_queue',
    'admin_db_snapshots', 'admin_announcements', 'admin_activity_logs'
  ],
  'Core Auth & Users': [
    'users', 'roles', 'sessions', 'student_profiles', 'institute_profiles',
    'otp_tokens', 'email_suppression_list', 'analytics_sessions'
  ],
  'Education & Listings': [
    'listings', 'categories', 'localities', 'batches', 'schedules',
    'listing_images', 'hero_banners', 'homepage_sections', 'homepage_featured_listings'
  ],
  'Bookings & Operations': [
    'bookings', 'enquiries', 'reviews', 'notifications', 'favourites', 'search_history'
  ],
  'KidzCamp Ahmedabad': [
    'child_profiles', 'birthday_inquiries', 'qr_passes', 'event_tags',
    'listing_tag_map', 'vendor_verifications', 'blog_posts', 'season_configs', 'out_of_city_waitlist'
  ]
};

const REDACTED_DB_COLS = new Set([
  'password_hash', 'dob', 'date_of_birth', 'token_hash', 'otp_hash',
  'guardian_consent_token_hash', 'marketing_unsubscribe_token', 'session_token', 'qr_secret'
]);

function safeCsvCell(val) {
  if (val == null) return '';
  let str = String(val);
  if (/^[=+\-@\t\r]/.test(str)) str = "'" + str;
  if (/[",\n\r]/.test(str)) return '"' + str.replace(/"/g, '""') + '"';
  return str;
}

async function listLiveTables() {
  const { isPostgres } = require('../db/database');
  if (isPostgres) {
    const rows = await all("SELECT tablename AS name FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename");
    return rows.map((r) => r.name);
  }
  const rows = await all("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name");
  return rows.map((r) => r.name);
}

router.get('/database/summary', async (_req, res) => {
  const { isPostgres } = require('../db/database');
  const liveTables = await listLiveTables();
  const groupLookup = {};
  for (const [grp, tbls] of Object.entries(ADMIN_DB_TABLE_GROUPS)) {
    tbls.forEach((t) => { groupLookup[t] = grp; });
  }

  let totalRows = 0;
  const tables = [];
  for (const name of liveTables) {
    const cRow = await get(`SELECT COUNT(*) AS c FROM "${name}"`);
    const rowCount = Number(cRow?.c || 0);
    totalRows += rowCount;
    tables.push({
      name,
      group: groupLookup[name] || 'Other',
      rowCount
    });
  }

  const latestSnapshot = await get('SELECT * FROM admin_db_snapshots ORDER BY id DESC LIMIT 1');
  const pendingModeration = Number((await get("SELECT COUNT(*) AS c FROM admin_moderation_queue WHERE status = 'pending'"))?.c || 0);

  return res.json({
    engine: isPostgres ? 'PostgreSQL' : 'SQLite (sql.js)',
    cityLock: 'Ahmedabad (66 Localities)',
    timezone: 'Asia/Kolkata',
    tableCount: tables.length,
    totalRows,
    pendingModeration,
    latestSnapshot: latestSnapshot || null,
    tables
  });
});

router.get('/database/table/:tableName', async (req, res) => {
  const tableName = String(req.params.tableName || '').trim();
  const liveTables = await listLiveTables();
  if (!liveTables.includes(tableName)) {
    return res.status(404).json({ error: 'Table not found in Admin Portal Database.' });
  }
  const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 40));
  const offset = Math.max(0, Number(req.query.offset) || 0);
  const q = String(req.query.q || '').trim().toLowerCase();

  const totalRow = await get(`SELECT COUNT(*) AS c FROM "${tableName}"`);
  const rawRows = await all(`SELECT * FROM "${tableName}" LIMIT ? OFFSET ?`, [limit, offset]);
  const sanitized = rawRows.map((row) => {
    const out = {};
    for (const [k, v] of Object.entries(row)) {
      out[k] = REDACTED_DB_COLS.has(k.toLowerCase()) ? '[REDACTED]' : v;
    }
    return out;
  });

  const filtered = q
    ? sanitized.filter((r) => JSON.stringify(r).toLowerCase().includes(q))
    : sanitized;

  const columns = filtered.length
    ? Object.keys(filtered[0])
    : (sanitized.length ? Object.keys(sanitized[0]) : []);

  return res.json({
    table: tableName,
    total: Number(totalRow?.c || 0),
    limit,
    offset,
    columns,
    rows: filtered
  });
});

router.get('/database/export/:tableName', async (req, res) => {
  const tableName = String(req.params.tableName || '').trim();
  const format = String(req.query.format || 'csv').toLowerCase() === 'json' ? 'json' : 'csv';
  const liveTables = await listLiveTables();
  if (!liveTables.includes(tableName)) {
    return res.status(404).json({ error: 'Table not found.' });
  }

  const rawRows = await all(`SELECT * FROM "${tableName}" LIMIT 2000`);
  const rows = rawRows.map((row) => {
    const out = {};
    for (const [k, v] of Object.entries(row)) {
      out[k] = REDACTED_DB_COLS.has(k.toLowerCase()) ? '[REDACTED]' : v;
    }
    return out;
  });

  let payload = '';
  if (format === 'json') {
    payload = JSON.stringify({ table: tableName, exportedAt: new Date().toISOString(), count: rows.length, rows }, null, 2);
  } else {
    const cols = rows.length ? Object.keys(rows[0]) : ['empty'];
    const lines = [cols.map(safeCsvCell).join(',')];
    rows.forEach((r) => lines.push(cols.map((c) => safeCsvCell(r[c])).join(',')));
    payload = lines.join('\n');
  }

  const checksum = crypto.createHash('sha256').update(payload).digest('hex').slice(0, 24);
  await run(
    'INSERT INTO admin_db_snapshots (table_name, export_format, row_count, checksum_sha256, exported_by) VALUES (?, ?, ?, ?, ?)',
    [tableName, format, rows.length, checksum, req.user.id]
  );
  await logAdmin(req.user.id, 'EXPORT_DB_TABLE', 'database', tableName, `Exported ${tableName} (${rows.length} rows, ${format})`);

  res.setHeader('Content-Disposition', `attachment; filename="onboards-${tableName}.${format}"`);
  res.setHeader('Content-Type', format === 'json' ? 'application/json; charset=utf-8' : 'text/csv; charset=utf-8');
  return res.send(payload);
});

router.get('/database/settings', async (_req, res) => {
  const items = await all('SELECT * FROM admin_settings ORDER BY category, setting_key');
  return res.json({ items });
});

router.put('/database/settings/:key', verifyCsrf, async (req, res) => {
  const key = String(req.params.key || '').trim();
  const value = String(req.body?.setting_value ?? '').trim();
  if (!key || !value) return res.status(400).json({ error: 'Setting key and value are required.' });
  const existing = await get('SELECT setting_key FROM admin_settings WHERE setting_key = ?', [key]);
  if (!existing) return res.status(404).json({ error: 'Setting not found.' });
  await run(
    "UPDATE admin_settings SET setting_value = ?, updated_by = ?, updated_at = datetime('now') WHERE setting_key = ?",
    [value, req.user.id, key]
  );
  await logAdmin(req.user.id, 'UPDATE_ADMIN_SETTING', 'admin_settings', key, `Updated ${key} = ${value}`);
  return res.json({ ok: true, setting_key: key, setting_value: value });
});

router.get('/database/moderation', async (_req, res) => {
  const items = await all("SELECT * FROM admin_moderation_queue ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, id DESC LIMIT 100");
  return res.json({ items });
});

router.patch('/database/moderation/:id', verifyCsrf, async (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body?.status || '').trim().toLowerCase();
  const note = String(req.body?.resolution_note || '').trim().slice(0, 300);
  if (!['approved', 'rejected', 'resolved', 'pending'].includes(status)) {
    return res.status(400).json({ error: 'Invalid moderation status.' });
  }
  const existing = await get('SELECT id, title FROM admin_moderation_queue WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'Moderation item not found.' });
  await run(
    "UPDATE admin_moderation_queue SET status = ?, resolution_note = ?, assigned_admin_id = ?, resolved_at = CASE WHEN ? = 'pending' THEN NULL ELSE datetime('now') END WHERE id = ?",
    [status, note, req.user.id, status, id]
  );
  await logAdmin(req.user.id, 'RESOLVE_MODERATION', 'admin_moderation_queue', id, `${existing.title} -> ${status}`);
  return res.json({ ok: true, id, status });
});

module.exports = router;

