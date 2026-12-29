const express = require('express');
const { all, get, run, transaction } = require('../db/database');
const { requireAuth, verifyCsrf } = require('../middleware/auth');
const audit = require('../services/audit');
const realtime = require('../services/realtime');
const mailer = require('../services/mailer');
const { createQrPassForBooking } = require('./kids');

const router = express.Router();

function genReference() {
  return 'ONB-' + Math.random().toString(36).slice(2, 8).toUpperCase();
}

router.post('/bookings', requireAuth, verifyCsrf, async (req, res) => {
  try {
    const listingId = String(req.body.listingId || '').trim();
    const batchId = req.body.batchId ? Number(req.body.batchId) : null;
    const participantName = String(req.body.participantName || req.user.name || '').trim();
    const participantEmail = String(req.user.email || '').trim().toLowerCase();
    const participantPhone = String(req.body.participantPhone || req.user.phone || '').trim();
    const preferredDate = String(req.body.preferredDate || '').trim();
    const notes = String(req.body.notes || '').trim();
    const childProfileId = req.body.childProfileId || req.body.child_profile_id ? Number(req.body.childProfileId || req.body.child_profile_id) : null;
    const variantId = req.body.variantId || req.body.variant_id ? Number(req.body.variantId || req.body.variant_id) : null;

    if (!listingId) return res.status(400).json({ error: 'Listing ID is required.' });

    const eligibilityRow = await get(
      'SELECT age_group, guardian_consent_status FROM users WHERE id = ?',
      [req.user.id]
    );
    if (eligibilityRow && eligibilityRow.age_group === 'minor' && eligibilityRow.guardian_consent_status !== 'verified') {
      return res.status(403).json({
        error: 'Verified parent/legal guardian consent is required before an under-18 student account can book classes, library seats, or events.',
        code: 'GUARDIAN_CONSENT_REQUIRED',
        guardianConsentStatus: eligibilityRow.guardian_consent_status
      });
    }
    if (participantName.length < 2) return res.status(400).json({ error: 'Participant full name is required.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(participantEmail)) return res.status(400).json({ error: 'Valid account email is required.' });
    if (!/^[0-9+\-\s]{8,16}$/.test(participantPhone)) return res.status(400).json({ error: 'Valid phone number is required.' });

    const outcome = await transaction(async (tx) => {
      const listing = await tx.get(
        "SELECT id, name, category_id, owner_user_id FROM listings WHERE id = ? AND status = 'published'",
        [listingId]
      );
      if (!listing) return { status: 404, error: 'Listing is not available for booking.' };

      const dup = await tx.get(
        `SELECT id, reference_code FROM bookings
         WHERE listing_id = ?
           AND COALESCE(batch_id, -1) = COALESCE(?, -1)
           AND user_id = ?
           AND status IN ('pending', 'confirmed')
         LIMIT 1`,
        [listingId, batchId, req.user.id]
      );
      if (dup) {
        return { status: 409, error: `You already have an active booking (${dup.reference_code}) for this session.` };
      }

      let batchInfo = null;
      if (batchId) {
        const batch = await tx.get(
          'SELECT id, batch_name, time_slot, seats_available, seats_total FROM batches WHERE id = ? AND listing_id = ?',
          [batchId, listingId]
        );
        if (!batch) return { status: 400, error: 'Selected session does not belong to this listing.' };
        if (Number(batch.seats_available) <= 0) return { status: 409, error: 'Selected session is currently full.' };

        const upd = await tx.run(
          'UPDATE batches SET seats_available = seats_available - 1 WHERE id = ? AND seats_available > 0',
          [batchId]
        );
        if (upd.changes === 0) return { status: 409, error: 'Selected session just filled up. Please choose another slot.' };
        batchInfo = batch;
      }

      const referenceCode = genReference();
      const ins = await tx.run(
        `INSERT INTO bookings (
          reference_code, listing_id, batch_id, user_id,
          participant_name, participant_email, participant_phone,
          preferred_date, notes, child_profile_id, variant_id, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [referenceCode, listingId, batchId, req.user.id, participantName, participantEmail, participantPhone, preferredDate, notes, childProfileId, variantId]
      );

      await tx.run(
        'INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)',
        [req.user.id, 'Booking Request Received', `Reference ${referenceCode} for ${listing.name} is pending confirmation.`]
      );
      if (listing.owner_user_id && listing.owner_user_id !== req.user.id) {
        await tx.run(
          'INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)',
          [listing.owner_user_id, 'New Student Booking', `${participantName} booked ${listing.name} (${referenceCode}).`]
        );
      }

      return {
        status: 201,
        ownerUserId: listing.owner_user_id,
        booking: {
          id: ins.lastID,
          referenceCode,
          listingId,
          listingName: listing.name,
          categoryId: listing.category_id,
          batchId,
          batchName: batchInfo?.batch_name || null,
          timeSlot: batchInfo?.time_slot || null,
          preferredDate,
          status: 'pending'
        }
      };
    });

    if (outcome.error) {
      return res.status(outcome.status).json({ error: outcome.error });
    }

    let emailNotification = { sent: false, configured: mailer.isConfigured() };
    if (mailer.isConfigured() && typeof mailer.sendBookingConfirmationEmail === 'function') {
      try {
        emailNotification = await mailer.sendBookingConfirmationEmail({
          to: participantEmail,
          name: participantName,
          booking: outcome.booking
        });
      } catch {
        emailNotification = { sent: false, configured: true };
      }
    }

    await audit.recordActivity({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'BOOKING_CREATED',
      targetType: 'booking',
      targetId: outcome.booking.id,
      details: `${req.user.name} booked "${outcome.booking.listingName}" (${outcome.booking.referenceCode})`,
      changedFields: {
        referenceCode: outcome.booking.referenceCode,
        listingId: outcome.booking.listingId,
        batchName: outcome.booking.batchName,
        preferredDate: outcome.booking.preferredDate,
        status: 'pending'
      }
    });

    realtime.emitToUser(req.user.id, 'booking_created', outcome.booking);
    if (outcome.ownerUserId) {
      realtime.emitToUser(outcome.ownerUserId, 'booking_created', outcome.booking);
    }
    realtime.emitToAdmins('booking_created', outcome.booking);

    let qrPass = null;
    try {
      qrPass = await createQrPassForBooking(outcome.booking.id, childProfileId);
    } catch (_qrErr) {}
    return res.status(201).json({ booking: outcome.booking, qrPass, emailNotification });
  } catch (err) {
    console.error('Booking error:', err);
    return res.status(500).json({ error: 'Could not save booking request.' });
  }
});

router.get('/bookings/my', requireAuth, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const bookings = await all(
    `SELECT b.*, l.name AS listing_name, l.institute_name, l.image_url, l.category_id, l.price_label, l.vertical,
            loc.name AS locality_name, bt.batch_name, bt.time_slot, bt.days_label,
            qp.pass_code AS qr_pass_code, qp.checked_in_at AS qr_checked_in_at, qp.picked_up_at AS qr_picked_up_at, cp.name AS child_name
     FROM bookings b
     JOIN listings l ON l.id = b.listing_id
     JOIN localities loc ON loc.id = l.locality_id
     LEFT JOIN batches bt ON bt.id = b.batch_id
     LEFT JOIN qr_passes qp ON qp.booking_id = b.id
     LEFT JOIN child_profiles cp ON cp.id = b.child_profile_id
     WHERE b.user_id = ?
     ORDER BY b.created_at DESC`,
    [req.user.id]
  );
  const favourites = await all(
    `SELECT l.*, loc.name AS locality_name, loc.zone, c.name AS category_name
     FROM favourites f
     JOIN listings l ON l.id = f.listing_id
     JOIN localities loc ON loc.id = l.locality_id
     JOIN categories c ON c.id = l.category_id
     WHERE f.user_id = ?
     ORDER BY f.created_at DESC`,
    [req.user.id]
  );
  res.json({ bookings, favourites });
});

router.get('/bookings/:id', requireAuth, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const bk = await get(
    `SELECT b.*, l.name AS listing_name, l.owner_user_id, l.category_id, loc.name AS locality_name, bt.batch_name, bt.time_slot
     FROM bookings b
     JOIN listings l ON l.id = b.listing_id
     JOIN localities loc ON loc.id = l.locality_id
     LEFT JOIN batches bt ON bt.id = b.batch_id
     WHERE b.id = ?`,
    [req.params.id]
  );
  if (!bk) return res.status(404).json({ error: 'Booking not found.' });
  const isOwner = Number(bk.user_id) === Number(req.user.id);
  const isInstituteOwner = req.user.role === 'institute' && Number(bk.owner_user_id) === Number(req.user.id);
  if (req.user.role !== 'admin' && !isOwner && !isInstituteOwner) {
    return res.status(403).json({ error: 'Access denied to this booking record.' });
  }
  return res.json({ booking: bk });
});

router.post('/bookings/:id/cancel', requireAuth, verifyCsrf, async (req, res) => {
  try {
    const outcome = await transaction(async (tx) => {
      const bk = await tx.get(
        `SELECT b.*, l.name AS listing_name, l.owner_user_id
         FROM bookings b JOIN listings l ON l.id = b.listing_id
         WHERE b.id = ?`,
        [req.params.id]
      );
      if (!bk) return { status: 404, error: 'Booking not found.' };
      if (req.user.role !== 'admin' && Number(bk.user_id) !== Number(req.user.id)) {
        return { status: 403, error: 'You can only cancel your own bookings.' };
      }
      if (bk.status === 'cancelled' || bk.status === 'rejected') {
        return { status: 400, error: `Booking is already ${bk.status}.` };
      }

      await tx.run("UPDATE bookings SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?", [bk.id]);
      if (bk.batch_id) {
        await tx.run(
          'UPDATE batches SET seats_available = MIN(seats_total, seats_available + 1) WHERE id = ?',
          [bk.batch_id]
        );
      }
      if (bk.user_id) {
        await tx.run(
          'INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)',
          [bk.user_id, 'Booking Cancelled', `Booking ${bk.reference_code} for ${bk.listing_name} was cancelled.`]
        );
      }
      return { status: 200, ok: true, bk };
    });

    if (outcome.error) return res.status(outcome.status).json({ error: outcome.error });

    await audit.recordActivity({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: 'BOOKING_CANCELLED',
      targetType: 'booking',
      targetId: outcome.bk.id,
      details: `${req.user.name} cancelled booking ${outcome.bk.reference_code} for "${outcome.bk.listing_name}"`,
      changedFields: { previousStatus: outcome.bk.status, status: 'cancelled' }
    });

    realtime.emitToUser(outcome.bk.user_id, 'booking_updated', { id: outcome.bk.id, status: 'cancelled' });
    if (outcome.bk.owner_user_id) {
      realtime.emitToUser(outcome.bk.owner_user_id, 'booking_updated', { id: outcome.bk.id, status: 'cancelled' });
    }
    realtime.emitToAdmins('booking_updated', { id: outcome.bk.id, status: 'cancelled' });

    return res.json({ ok: true, status: 'cancelled' });
  } catch (err) {
    console.error('Cancel booking error:', err);
    return res.status(500).json({ error: 'Could not cancel booking.' });
  }
});

router.post('/enquiries', verifyCsrf, async (req, res) => {
  try {
    const listingId = req.body.listingId ? String(req.body.listingId).trim() : null;
    const name = String(req.body.name || req.user?.name || '').trim();
    const email = String(req.body.email || req.user?.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || req.user?.phone || '').trim();
    const message = String(req.body.message || '').trim();

    if (name.length < 2) return res.status(400).json({ error: 'Name is required.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ error: 'Valid email is required.' });
    if (!phone) return res.status(400).json({ error: 'Phone number is required.' });
    if (message.length < 4) return res.status(400).json({ error: 'Please enter your enquiry message.' });

    const ins = await run(
      `INSERT INTO enquiries (listing_id, user_id, name, email, phone, message, status)
       VALUES (?, ?, ?, ?, ?, ?, 'new')`,
      [listingId, req.user?.id || null, name, email, phone, message]
    );
    await audit.recordActivity({
      actorId: req.user?.id || null,
      actorRole: req.user?.role || 'guest',
      action: 'ENQUIRY_SUBMITTED',
      targetType: 'enquiry',
      targetId: ins.lastID,
      details: `${name} submitted an enquiry${listingId ? ` for ${listingId}` : ''}`
    });
    return res.status(201).json({ ok: true, enquiryId: ins.lastID });
  } catch (err) {
    console.error('Enquiry error:', err);
    return res.status(500).json({ error: 'Could not submit enquiry.' });
  }
});

router.get('/enquiries/my', requireAuth, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const enquiries = await all(
    `SELECT e.*, l.name AS listing_name
     FROM enquiries e
     LEFT JOIN listings l ON l.id = e.listing_id
     WHERE e.user_id = ?
     ORDER BY e.created_at DESC`,
    [req.user.id]
  );
  res.json({ enquiries });
});

module.exports = router;
