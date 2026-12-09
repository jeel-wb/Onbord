const express = require('express');
const { all, get, run, transaction } = require('../db/database');
const { requireAuth, verifyCsrf } = require('../middleware/auth');

const router = express.Router();

function genReference() {
  return 'ONB-' + Math.random().toString(36).slice(2, 8).toUpperCase();
}

router.post('/bookings', verifyCsrf, async (req, res) => {
  try {
    const listingId = String(req.body.listingId || '').trim();
    const batchId = req.body.batchId ? Number(req.body.batchId) : null;
    const participantName = String(req.body.participantName || '').trim();
    const participantEmail = String(req.body.participantEmail || '').trim().toLowerCase();
    const participantPhone = String(req.body.participantPhone || '').trim();
    const preferredDate = String(req.body.preferredDate || '').trim();
    const notes = String(req.body.notes || '').trim();

    if (!listingId) return res.status(400).json({ error: 'Listing ID is required.' });
    if (participantName.length < 2) return res.status(400).json({ error: 'Participant full name is required.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(participantEmail)) return res.status(400).json({ error: 'Valid email is required.' });
    if (!/^[0-9+\-\s]{8,16}$/.test(participantPhone)) return res.status(400).json({ error: 'Valid phone number is required.' });

    const outcome = await transaction(async (tx) => {
      const listing = await tx.get("SELECT id, name, owner_user_id FROM listings WHERE id = ? AND status = 'published'", [listingId]);
      if (!listing) return { status: 404, error: 'Listing is not available for booking.' };

      // Prevent duplicate active booking for same listing + batch + user/email
      const userId = req.user?.id || null;
      const dupSql = userId
        ? `SELECT id, reference_code FROM bookings
           WHERE listing_id = ?
             AND COALESCE(batch_id, -1) = COALESCE(?, -1)
             AND (LOWER(participant_email) = ? OR user_id = ?)
             AND status IN ('pending', 'confirmed')
           LIMIT 1`
        : `SELECT id, reference_code FROM bookings
           WHERE listing_id = ?
             AND COALESCE(batch_id, -1) = COALESCE(?, -1)
             AND LOWER(participant_email) = ?
             AND status IN ('pending', 'confirmed')
           LIMIT 1`;

      const dupParams = userId
        ? [listingId, batchId, participantEmail, userId]
        : [listingId, batchId, participantEmail];

      const dup = await tx.get(dupSql, dupParams);
      if (dup) {
        return { status: 409, error: `An active booking (${dup.reference_code}) already exists for this batch.` };
      }

      let batchInfo = null;
      if (batchId) {
        const batch = await tx.get('SELECT id, batch_name, time_slot, seats_available FROM batches WHERE id = ? AND listing_id = ?', [batchId, listingId]);
        if (!batch) return { status: 400, error: 'Selected batch does not belong to this listing.' };
        if (batch.seats_available <= 0) return { status: 409, error: 'Selected batch is currently full.' };

        const upd = await tx.run(
          'UPDATE batches SET seats_available = seats_available - 1 WHERE id = ? AND seats_available > 0',
          [batchId]
        );
        if (upd.changes === 0) return { status: 409, error: 'Selected batch just filled up. Please choose another batch.' };
        batchInfo = batch;
      }

      const referenceCode = genReference();
      const ins = await tx.run(
        `INSERT INTO bookings (
          reference_code, listing_id, batch_id, user_id,
          participant_name, participant_email, participant_phone,
          preferred_date, notes, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [referenceCode, listingId, batchId, userId, participantName, participantEmail, participantPhone, preferredDate, notes]
      );

      if (req.user) {
        await tx.run(
          'INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)',
          [req.user.id, 'Booking Request Received', `Reference ${referenceCode} for ${listing.name} is pending confirmation.`]
        );
      }
      if (listing.owner_user_id) {
        await tx.run(
          'INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)',
          [listing.owner_user_id, 'New Booking Request', `${participantName} requested a seat in ${listing.name} (${referenceCode}).`]
        );
      }

      return {
        status: 201,
        booking: {
          id: ins.lastID,
          referenceCode,
          listingId,
          listingName: listing.name,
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
    return res.status(201).json({ booking: outcome.booking });
  } catch (err) {
    console.error('Booking error:', err);
    return res.status(500).json({ error: 'Could not save booking request.' });
  }
});

router.post('/bookings/:id/cancel', requireAuth, verifyCsrf, async (req, res) => {
  try {
    const outcome = await transaction(async (tx) => {
      const bk = await tx.get(
        `SELECT b.*, l.name AS listing_name
         FROM bookings b JOIN listings l ON l.id = b.listing_id
         WHERE b.id = ?`,
        [req.params.id]
      );
      if (!bk) return { status: 404, error: 'Booking not found.' };
      if (req.user.role !== 'admin' && bk.user_id !== req.user.id) {
        return { status: 403, error: 'You can only cancel your own bookings.' };
      }
      if (bk.status === 'cancelled' || bk.status === 'rejected') {
        return { status: 400, error: `Booking is already ${bk.status}.` };
      }

      await tx.run("UPDATE bookings SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?", [bk.id]);
      if (bk.batch_id) {
        await tx.run(
          'UPDATE batches SET seats_available = CASE WHEN seats_available + 1 > seats_total THEN seats_total ELSE seats_available + 1 END WHERE id = ?',
          [bk.batch_id]
        );
      }
      if (bk.user_id) {
        await tx.run(
          'INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)',
          [bk.user_id, 'Booking Cancelled', `Booking ${bk.reference_code} for ${bk.listing_name} was cancelled.`]
        );
      }
      return { status: 200, ok: true };
    });

    if (outcome.error) return res.status(outcome.status).json({ error: outcome.error });
    return res.json({ ok: true, status: 'cancelled' });
  } catch (err) {
    console.error('Cancel booking error:', err);
    return res.status(500).json({ error: 'Could not cancel booking.' });
  }
});

router.get('/bookings/my', requireAuth, async (req, res) => {
  const bookings = await all(
    `SELECT b.*, l.name AS listing_name, l.image_url, l.category_id, l.price_label, loc.name AS locality_name,
            bt.batch_name, bt.time_slot
     FROM bookings b
     JOIN listings l ON l.id = b.listing_id
     JOIN localities loc ON loc.id = l.locality_id
     LEFT JOIN batches bt ON bt.id = b.batch_id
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

router.post('/enquiries', verifyCsrf, async (req, res) => {
  try {
    const listingId = req.body.listingId ? String(req.body.listingId).trim() : null;
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim();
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
    return res.status(201).json({ ok: true, enquiryId: ins.lastID });
  } catch (err) {
    console.error('Enquiry error:', err);
    return res.status(500).json({ error: 'Could not submit enquiry.' });
  }
});

router.get('/enquiries/my', requireAuth, async (req, res) => {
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
