const express = require('express');
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { all, get, run } = require('../db/database');
const { requireRole, verifyCsrf } = require('../middleware/auth');
const audit = require('../services/audit');
const realtime = require('../services/realtime');

const router = express.Router();
router.use(requireRole('institute', 'admin'));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.resolve(__dirname, '../../public/uploads')),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '.webp').toLowerCase() || '.webp';
    cb(null, 'inst-' + uuidv4().slice(0, 8) + ext);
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

router.post('/upload', verifyCsrf, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image uploaded.' });
  return res.status(201).json({ imageUrl: 'uploads/' + req.file.filename });
});

router.get('/listings', async (req, res) => {
  const rows = await all(
    `SELECT l.*, loc.name AS locality_name, c.name AS category_name,
            COALESCE((SELECT SUM(b.seats_available) FROM batches b WHERE b.listing_id = l.id), 0) AS seats_available
     FROM listings l
     JOIN localities loc ON loc.id = l.locality_id
     JOIN categories c ON c.id = l.category_id
     WHERE l.owner_user_id = ?
     ORDER BY l.created_at DESC`,
    [req.user.id]
  );
  res.json({ listings: rows });
});

router.post('/listings', verifyCsrf, async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const categoryId = String(req.body.categoryId || 'tuition').trim().toLowerCase();
    const localityId = String(req.body.localityId || '').trim();
    const shortDescription = String(req.body.shortDescription || '').trim();
    const fullDescription = String(req.body.fullDescription || shortDescription).trim();
    const syllabus = String(req.body.syllabus || '').trim();
    const duration = String(req.body.duration || 'Academic Term').trim();
    const facilities = String(req.body.facilities || 'Classroom mentoring, Study material').trim();
    const instructorName = String(req.body.instructorName || '').trim();
    const priceInr = Math.max(0, Number(req.body.priceInr || 0));
    const scheduleSummary = String(req.body.scheduleSummary || 'Mon–Sat • Morning & Evening Batches').trim();
    const targetAudience = String(req.body.targetAudience || 'Students & Learners').trim();
    const mode = ['offline', 'online', 'hybrid'].includes(req.body.mode) ? req.body.mode : 'offline';

    if (name.length < 3) return res.status(400).json({ error: 'Listing name is required (min 3 characters).' });
    if (!localityId) return res.status(400).json({ error: 'Locality is required.' });
    if (shortDescription.length < 8) return res.status(400).json({ error: 'Short description is required.' });

    const prof = await get('SELECT institute_name FROM institute_profiles WHERE user_id = ?', [req.user.id]);
    const instName = String(req.body.instituteName || prof?.institute_name || req.user.name).trim();

    const imgMap = {
      tuition: 'assets/images/stream-tuition.webp',
      course: 'assets/images/stream-course.webp',
      event: 'assets/images/stream-event.webp',
      institution: 'assets/images/stream-institution.webp',
      other: 'assets/images/stream-other.webp'
    };
    const id = 'inst-' + uuidv4().slice(0, 8);
    const priceLabel = priceInr === 0 ? 'Contact for Fee' : `₹${priceInr.toLocaleString('en-IN')}`;
    const primaryImg = req.body.imageUrl || imgMap[categoryId] || imgMap.tuition;

    await run(
      `INSERT INTO listings (
        id, owner_user_id, category_id, locality_id, name, institute_name, short_description, full_description,
        syllabus, duration, facilities, instructor_name, mode, price_inr, price_label, schedule_summary, target_audience,
        image_url, badge, is_sample, is_verified, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Approval', 0, 0, 'pending')`,
      [id, req.user.id, categoryId, localityId, name, instName, shortDescription, fullDescription, syllabus, duration, facilities, instructorName, mode, priceInr, priceLabel, scheduleSummary, targetAudience, primaryImg]
    );

    await run(
      'INSERT INTO listing_images (listing_id, image_url, caption, sort_order) VALUES (?, ?, ?, 0)',
      [id, primaryImg, name]
    );

    const seatsTotal = Math.max(1, Number(req.body.seatsTotal || 30));
    await run(
      'INSERT INTO batches (listing_id, batch_name, days_label, time_slot, seats_total, seats_available, fee_inr) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, String(req.body.batchName || 'Regular Batch'), String(req.body.daysLabel || 'Mon – Sat'), String(req.body.timeSlot || '08:00 AM – 10:00 AM'), seatsTotal, seatsTotal, priceInr]
    );

    await audit.recordActivity({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: categoryId === 'event' ? 'EVENT_CREATED' : 'LISTING_CREATED',
      targetType: 'listing',
      targetId: id,
      details: `${instName} submitted ${categoryId}: "${name}" (pending approval)`,
      changedFields: { name, categoryId, localityId, priceInr, status: 'pending' }
    });
    realtime.emitToAdmins('listing_created', { id, name, categoryId, status: 'pending' });

    return res.status(201).json({
      id,
      status: 'pending',
      message: 'Listing submitted! It is pending Admin approval before appearing publicly.'
    });
  } catch (err) {
    console.error('Institute create listing error:', err);
    return res.status(500).json({ error: 'Could not submit listing.' });
  }
});

router.put('/listings/:id', verifyCsrf, async (req, res) => {
  const existing = await get('SELECT id FROM listings WHERE id = ? AND owner_user_id = ?', [req.params.id, req.user.id]);
  if (!existing) return res.status(404).json({ error: 'Listing not found or unauthorized.' });

  const priceVal = req.body.priceInr !== undefined ? Number(req.body.priceInr) : null;
  const priceLabel = priceVal !== null ? (priceVal === 0 ? 'Contact for Fee' : `₹${priceVal.toLocaleString('en-IN')}`) : null;

  await run(
    `UPDATE listings SET
      name = COALESCE(?, name),
      short_description = COALESCE(?, short_description),
      full_description = COALESCE(?, full_description),
      syllabus = COALESCE(?, syllabus),
      duration = COALESCE(?, duration),
      facilities = COALESCE(?, facilities),
      schedule_summary = COALESCE(?, schedule_summary),
      price_inr = COALESCE(?, price_inr),
      price_label = COALESCE(?, price_label),
      updated_at = datetime('now')
     WHERE id = ? AND owner_user_id = ?`,
    [
      req.body.name || null,
      req.body.shortDescription || null,
      req.body.fullDescription || null,
      req.body.syllabus || null,
      req.body.duration || null,
      req.body.facilities || null,
      req.body.scheduleSummary || null,
      priceVal,
      priceLabel,
      req.params.id,
      req.user.id
    ]
  );
  await audit.recordActivity({
    actorId: req.user.id,
    actorRole: req.user.role,
    action: 'LISTING_UPDATED',
    targetType: 'listing',
    targetId: req.params.id,
    details: `${req.user.name} updated listing ${req.params.id}`,
    changedFields: { name: req.body.name || undefined, priceInr: priceVal !== null ? priceVal : undefined }
  });
  realtime.emitToAdmins('listing_updated', { id: req.params.id });
  res.json({ ok: true });
});

router.get('/listings/:id/batches', async (req, res) => {
  const existing = await get('SELECT id FROM listings WHERE id = ? AND (owner_user_id = ? OR ? = \'admin\')', [req.params.id, req.user.id, req.user.role]);
  if (!existing) return res.status(404).json({ error: 'Listing not found or unauthorized.' });
  const batches = await all('SELECT * FROM batches WHERE listing_id = ? ORDER BY id ASC', [req.params.id]);
  const schedules = await all('SELECT * FROM schedules WHERE listing_id = ? ORDER BY id ASC', [req.params.id]);
  res.json({ batches, schedules });
});

router.post('/listings/:id/batches', verifyCsrf, async (req, res) => {
  const existing = await get('SELECT id FROM listings WHERE id = ? AND (owner_user_id = ? OR ? = \'admin\')', [req.params.id, req.user.id, req.user.role]);
  if (!existing) return res.status(404).json({ error: 'Listing not found or unauthorized.' });

  const batchName = String(req.body.batchName || '').trim();
  const daysLabel = String(req.body.daysLabel || 'Mon – Sat').trim();
  const timeSlot = String(req.body.timeSlot || '').trim();
  const seatsTotal = Math.max(1, Number(req.body.seatsTotal || 25));
  const feeInr = Math.max(0, Number(req.body.feeInr || 0));

  if (!batchName || !timeSlot) return res.status(400).json({ error: 'Batch name and time slot are required.' });
  const ins = await run(
    'INSERT INTO batches (listing_id, batch_name, days_label, time_slot, seats_total, seats_available, fee_inr) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [req.params.id, batchName, daysLabel, timeSlot, seatsTotal, seatsTotal, feeInr]
  );
  res.status(201).json({ ok: true, id: ins.lastID });
});

router.delete('/batches/:batchId', verifyCsrf, async (req, res) => {
  const batch = await get(
    `SELECT b.id FROM batches b JOIN listings l ON l.id = b.listing_id WHERE b.id = ? AND (l.owner_user_id = ? OR ? = 'admin')`,
    [req.params.batchId, req.user.id, req.user.role]
  );
  if (!batch) return res.status(404).json({ error: 'Batch not found or unauthorized.' });
  await run('DELETE FROM batches WHERE id = ?', [req.params.batchId]);
  res.json({ ok: true });
});

router.post('/listings/:id/schedules', verifyCsrf, async (req, res) => {
  const existing = await get('SELECT id FROM listings WHERE id = ? AND (owner_user_id = ? OR ? = \'admin\')', [req.params.id, req.user.id, req.user.role]);
  if (!existing) return res.status(404).json({ error: 'Listing not found or unauthorized.' });
  const day = String(req.body.dayOfWeek || '').trim();
  const start = String(req.body.startTime || '').trim();
  const end = String(req.body.endTime || '').trim();
  if (!day || !start || !end) return res.status(400).json({ error: 'Day, start time, and end time are required.' });
  const ins = await run('INSERT INTO schedules (listing_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)', [req.params.id, day, start, end]);
  res.status(201).json({ ok: true, id: ins.lastID });
});

router.get('/bookings', async (req, res) => {
  const rows = await all(
    `SELECT b.*, l.name AS listing_name, bt.batch_name
     FROM bookings b
     JOIN listings l ON l.id = b.listing_id
     LEFT JOIN batches bt ON bt.id = b.batch_id
     WHERE l.owner_user_id = ?
     ORDER BY b.created_at DESC`,
    [req.user.id]
  );
  res.json({ bookings: rows });
});

router.patch('/bookings/:id', verifyCsrf, async (req, res) => {
  const status = String(req.body.status || '').trim();
  if (!['confirmed', 'completed', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status. Must be confirmed or rejected.' });
  }
  const bk = await get(
    `SELECT b.*, l.name AS listing_name FROM bookings b JOIN listings l ON l.id = b.listing_id WHERE b.id = ? AND (l.owner_user_id = ? OR ? = 'admin')`,
    [req.params.id, req.user.id, req.user.role]
  );
  if (!bk) return res.status(404).json({ error: 'Booking not found or unauthorized.' });

  await run("UPDATE bookings SET status = ?, updated_at = datetime('now') WHERE id = ?", [status, bk.id]);
  if (status === 'rejected' && bk.batch_id && bk.status !== 'rejected') {
    await run('UPDATE batches SET seats_available = MIN(seats_total, seats_available + 1) WHERE id = ?', [bk.batch_id]);
  }
  if (bk.user_id) {
    await run(
      'INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)',
      [bk.user_id, `Booking ${status === 'confirmed' ? 'Confirmed' : 'Declined'}`, `Your booking (${bk.reference_code}) for ${bk.listing_name} was ${status}.`]
    );
  }
  await audit.recordActivity({
    actorId: req.user.id,
    actorRole: req.user.role,
    action: 'BOOKING_STATUS_CHANGED',
    targetType: 'booking',
    targetId: bk.id,
    details: `Institute changed booking ${bk.reference_code} for "${bk.listing_name}" to ${status}`,
    changedFields: { previousStatus: bk.status, status }
  });
  realtime.emitToUser(bk.user_id, 'booking_updated', { id: bk.id, referenceCode: bk.reference_code, status });
  realtime.emitToAdmins('booking_updated', { id: bk.id, referenceCode: bk.reference_code, status });
  res.json({ ok: true, status });
});

router.get('/enquiries', async (req, res) => {
  const rows = await all(
    `SELECT e.*, l.name AS listing_name
     FROM enquiries e
     JOIN listings l ON l.id = e.listing_id
     WHERE l.owner_user_id = ?
     ORDER BY e.created_at DESC`,
    [req.user.id]
  );
  res.json({ enquiries: rows });
});

router.patch('/enquiries/:id', verifyCsrf, async (req, res) => {
  const enq = await get(
    `SELECT e.id FROM enquiries e JOIN listings l ON l.id = e.listing_id WHERE e.id = ? AND (l.owner_user_id = ? OR ? = 'admin')`,
    [req.params.id, req.user.id, req.user.role]
  );
  if (!enq) return res.status(404).json({ error: 'Enquiry not found or unauthorized.' });
  await run(
    "UPDATE enquiries SET status = COALESCE(?, status), internal_notes = COALESCE(?, internal_notes), updated_at = datetime('now') WHERE id = ?",
    [req.body.status || null, req.body.internalNotes || null, req.params.id]
  );
  res.json({ ok: true });
});

router.get('/reviews', async (req, res) => {
  const rows = await all(
    `SELECT r.*, l.name AS listing_name, u.name AS author_name
     FROM reviews r
     JOIN listings l ON l.id = r.listing_id
     JOIN users u ON u.id = r.user_id
     WHERE l.owner_user_id = ? AND r.status = 'published'
     ORDER BY r.created_at DESC`,
    [req.user.id]
  );
  res.json({ reviews: rows });
});

module.exports = router;
