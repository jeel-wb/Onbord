const express = require('express');
const { all, get, run } = require('../db/database');
const { requireAuth, verifyCsrf } = require('../middleware/auth');
const { BIRTHDAY_PARTY_TYPES, BIRTHDAY_BUDGET_BANDS } = require('../config/app');

const router = express.Router();

// GET /api/birthdays/my — Authenticated parent/student birthday inquiry tracker
router.get('/birthdays/my', requireAuth, async (req, res, next) => {
  try {
    const rows = await all(
      `SELECT b.*, loc.name AS locality_name, l.name AS venue_name
       FROM birthday_inquiries b
       LEFT JOIN localities loc ON loc.id = b.locality_id
       LEFT JOIN listings l ON l.id = b.venue_listing_id
       WHERE b.user_id = ?
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    const items = rows.map((r) => ({
      ...r,
      party_types: (() => { try { return JSON.parse(r.party_types_json || '[]'); } catch { return []; } })()
    }));
    res.json({ items, inquiries: items });
  } catch (err) {
    next(err);
  }
});

// POST /api/birthdays — Login-gated, CSRF-protected Ahmedabad Birthday Party Concierge
router.post('/birthdays', requireAuth, verifyCsrf, async (req, res, next) => {
  try {
    // Reject any out-of-city parameter cleanly
    if (req.body.city && String(req.body.city).trim().toLowerCase() !== 'ahmedabad') {
      return res.status(400).json({ error: 'ONBOARDS Birthday Concierge currently serves Ahmedabad (66 localities) only.' });
    }

    const contactName = String(req.body.contact_name || req.body.contactName || req.user.name || '').trim();
    const contactPhone = String(req.body.contact_phone || req.body.contactPhone || req.user.phone || '').trim();
    const contactEmail = String(req.body.contact_email || req.body.contactEmail || req.user.email || '').trim();
    const childDob = String(req.body.child_dob || req.body.childDob || '').trim();
    const preferredDate = String(req.body.preferred_date || req.body.preferredDate || '').trim();
    const backupDate = (req.body.backup_date || req.body.backupDate) ? String(req.body.backup_date || req.body.backupDate).trim() : null;
    const localityId = (req.body.locality_id || req.body.localityId) ? String(req.body.locality_id || req.body.localityId).trim() : null;
    const guestCount = Math.max(5, Math.min(500, parseInt(req.body.guest_count || req.body.guestCount || '25', 10) || 25));
    const budgetBand = String(req.body.budget_band || req.body.budgetBand || '').trim();
    const venueListingId = (req.body.venue_listing_id || req.body.venueListingId) ? String(req.body.venue_listing_id || req.body.venueListingId).trim() : null;

    const rawTypes = Array.isArray(req.body.party_types) ? req.body.party_types : (Array.isArray(req.body.partyTypes) ? req.body.partyTypes : []);
    const partyTypes = rawTypes.map((t) => String(t).trim()).filter(Boolean);

    if (!contactName || !contactPhone || !contactEmail) {
      return res.status(400).json({ error: 'Contact name, phone, and email are required.' });
    }
    if (!childDob || !/^\d{4}-\d{2}-\d{2}$/.test(childDob)) {
      return res.status(400).json({ error: 'Please provide a valid Child DOB (YYYY-MM-DD).' });
    }
    if (!preferredDate || !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
      return res.status(400).json({ error: 'Please choose a valid preferred party date (YYYY-MM-DD).' });
    }
    const todayStr = new Date().toISOString().slice(0, 10);
    if (preferredDate < todayStr) {
      return res.status(400).json({ error: 'Preferred party date must be today or in the future.' });
    }
    if (partyTypes.length === 0 || partyTypes.length > 3) {
      return res.status(400).json({ error: 'Please select between 1 and 3 party types.' });
    }
    if (!BIRTHDAY_BUDGET_BANDS.includes(budgetBand)) {
      return res.status(400).json({ error: 'Please select a valid budget band.' });
    }
    if (localityId) {
      const loc = await get('SELECT id FROM localities WHERE id = ?', [localityId]);
      if (!loc) return res.status(400).json({ error: 'Selected locality must be one of the 66 Ahmedabad localities.' });
    }

    const result = await run(
      `INSERT INTO birthday_inquiries (
        user_id, contact_name, contact_phone, contact_email, child_dob,
        preferred_date, backup_date, locality_id, guest_count, party_types_json,
        budget_band, venue_listing_id, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted')`,
      [
        req.user.id, contactName, contactPhone, contactEmail, childDob,
        preferredDate, backupDate, localityId, guestCount, JSON.stringify(partyTypes),
        budgetBand, venueListingId
      ]
    );

    const created = await get('SELECT * FROM birthday_inquiries WHERE id = ?', [result.lastID]);
    res.status(201).json({
      message: 'Birthday inquiry submitted! Our Ahmedabad concierge will share curated venue matches.',
      inquiry: created
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
