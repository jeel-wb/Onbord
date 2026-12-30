const express = require('express');
const crypto = require('crypto');
const { all, get, run } = require('../db/database');
const { requireAuth, requireRole, verifyCsrf } = require('../middleware/auth');
const { APP_CITY, PUBLIC_LISTING_GUARD, KIDS_PILLARS, AGE_BUCKETS } = require('../config/app');
const { formatEventSlotIST, formatDateIST, sanitizeListingEconomics } = require('../utils/datetime');
const { normalizeAhmedabadLocality } = require('../utils/locality-normalizer');

const router = express.Router();

function enrichKidsListing(row, batchCountMap, tagsMap) {
  let highlights = { love: [], experience: [], skills: [], why_parents: [] };
  try {
    if (row.highlights_json) highlights = JSON.parse(row.highlights_json);
  } catch (_) {}
  const batchCount = batchCountMap ? (batchCountMap.get(row.id) || 0) : Number(row.batch_count || 0);
  const isFree = Number(row.is_free) === 1 || Number(row.price_inr) === 0;
  const minY = Math.floor((Number(row.min_age_months) || 36) / 12);
  const maxY = Math.floor((Number(row.max_age_months) || 144) / 12);
  const ageLabel = Number(row.min_age_months) < 36
    ? `${row.min_age_months}m–${maxY}y`
    : `${minY}–${maxY} yrs`;

  return {
    ...row,
    city: APP_CITY,
    is_free: isFree,
    price_inr: isFree ? 0 : Number(row.price_inr || 0),
    cta_label: isFree ? 'Free Register' : 'Book Now',
    batch_count: batchCount,
    show_batch_badge: batchCount > 0,
    age_label: ageLabel,
    slot_ist: formatEventSlotIST(row.starts_at_utc),
    date_ist: formatDateIST(row.starts_at_utc),
    highlights,
    tags: tagsMap ? (tagsMap.get(row.id) || []) : []
  };
}

async function fetchListingMetadataMaps(ids) {
  const batchCountMap = new Map();
  const tagsMap = new Map();
  if (!ids.length) return { batchCountMap, tagsMap };
  const placeholders = ids.map(() => '?').join(',');

  const bRows = await all(
    `SELECT listing_id, COUNT(*) AS cnt FROM batches WHERE listing_id IN (${placeholders}) GROUP BY listing_id`,
    ids
  );
  bRows.forEach((b) => batchCountMap.set(b.listing_id, Number(b.cnt)));

  const tRows = await all(
    `SELECT m.listing_id, t.slug, t.label
     FROM listing_tag_map m JOIN event_tags t ON t.id = m.tag_id
     WHERE m.listing_id IN (${placeholders})`,
    ids
  );
  tRows.forEach((t) => {
    if (!tagsMap.has(t.listing_id)) tagsMap.set(t.listing_id, []);
    tagsMap.get(t.listing_id).push({ slug: t.slug, label: t.label });
  });
  return { batchCountMap, tagsMap };
}

// 1. GET /api/kids/home — Curated Kids Vertical Landing Payload (Ahmedabad Only)
router.get('/kids/home', async (_req, res, next) => {
  try {
    const rows = await all(
      `SELECT l.*, loc.name AS locality_name, loc.zone
       FROM listings l
       JOIN localities loc ON loc.id = l.locality_id
       WHERE l.vertical = 'kids' AND l.status = 'published' AND ${PUBLIC_LISTING_GUARD}
       ORDER BY l.is_featured DESC, l.created_at DESC`
    );
    const { batchCountMap, tagsMap } = await fetchListingMetadataMaps(rows.map((r) => r.id));
    const items = rows.map((r) => enrichKidsListing(r, batchCountMap, tagsMap));

    const weekendOnly = items.filter((i) => Number(i.is_weekend_only) === 1).slice(0, 6);
    const shortDuration = items.filter((i) => Number(i.duration_minutes || 90) <= 90).slice(0, 6);
    const pocketFriendly = items.filter((i) => i.is_free || i.price_inr <= 500).slice(0, 6);

    const seasons = await all('SELECT * FROM season_configs WHERE is_active_in_nav = 1 ORDER BY starts_at ASC');
    const posts = await all('SELECT id, slug, title, category, excerpt, cover_image, published_at FROM blog_posts WHERE is_published = 1 ORDER BY published_at DESC LIMIT 4');

    res.json({
      city: APP_CITY,
      pillars: KIDS_PILLARS,
      ageBuckets: AGE_BUCKETS,
      carousels: { weekendOnly, shortDuration, pocketFriendly },
      weekendPicks: weekendOnly,
      shortDuration,
      pocketFriendly,
      seasons,
      blogPosts: posts,
      blogs: posts,
      totalApproved: items.length
    });
  } catch (err) {
    next(err);
  }
});

// 2. GET /api/kids/listings — Filtered Ahmedabad Kids Listings (NO ?city= allowed)
router.get('/kids/listings', async (req, res, next) => {
  try {
    const where = ["l.vertical = 'kids'", "l.status = 'published'", PUBLIC_LISTING_GUARD];
    const params = [];

    if (req.query.locality_id) {
      where.push('l.locality_id = ?');
      params.push(String(req.query.locality_id).trim());
    }
    if (req.query.kind) {
      where.push('LOWER(l.listing_kind) = ?');
      params.push(String(req.query.kind).trim().toLowerCase());
    }
    if (req.query.age_months) {
      const m = parseInt(req.query.age_months, 10);
      if (!Number.isNaN(m) && m >= 0) {
        where.push('COALESCE(l.min_age_months, 0) <= ? AND COALESCE(l.max_age_months, 240) >= ?');
        params.push(m, m);
      }
    }
    if (req.query.max_duration) {
      const d = parseInt(req.query.max_duration, 10);
      if (!Number.isNaN(d) && d > 0) {
        where.push('COALESCE(l.duration_minutes, 90) <= ?');
        params.push(d);
      }
    }
    if (req.query.weekend === '1') where.push('COALESCE(l.is_weekend_only, 0) = 1');
    if (req.query.free === '1') where.push('(COALESCE(l.is_free, 0) = 1 OR l.price_inr = 0)');
    if (req.query.food === '1') where.push('COALESCE(l.food_included, 0) = 1');
    if (req.query.birthdays === '1') where.push('COALESCE(l.accepts_birthdays, 0) = 1');

    if (req.query.tags) {
      const tagSlug = String(req.query.tags).trim().toLowerCase();
      where.push(`EXISTS (
        SELECT 1 FROM listing_tag_map m JOIN event_tags t ON t.id = m.tag_id
        WHERE m.listing_id = l.id AND t.slug = ?
      )`);
      params.push(tagSlug);
    }

    if (req.query.q) {
      const q = `%${String(req.query.q).trim().toLowerCase()}%`;
      where.push('(LOWER(l.name) LIKE ? OR LOWER(l.short_description) LIKE ? OR LOWER(loc.name) LIKE ?)');
      params.push(q, q, q);
    }

    let orderBy = 'l.is_featured DESC, l.created_at DESC';
    if (req.query.sort === 'price_asc') orderBy = 'l.price_inr ASC, l.name ASC';
    else if (req.query.sort === 'price_desc') orderBy = 'l.price_inr DESC, l.name ASC';
    else if (req.query.sort === 'duration_asc') orderBy = 'l.duration_minutes ASC, l.name ASC';

    const rows = await all(
      `SELECT l.*, loc.name AS locality_name, loc.zone
       FROM listings l
       JOIN localities loc ON loc.id = l.locality_id
       WHERE ${where.join(' AND ')}
       ORDER BY ${orderBy}`,
      params
    );
    const { batchCountMap, tagsMap } = await fetchListingMetadataMaps(rows.map((r) => r.id));
    const enriched = rows.map((r) => enrichKidsListing(r, batchCountMap, tagsMap));
    res.json({
      city: APP_CITY,
      items: enriched,
      listings: enriched
    });
  } catch (err) {
    next(err);
  }
});

// 3. GET /api/kids/events/:slug — Dedicated Event Detail Payload
router.get('/kids/events/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').trim();
    const row = await get(
      `SELECT l.*, loc.name AS locality_name, loc.zone
       FROM listings l
       JOIN localities loc ON loc.id = l.locality_id
       WHERE (l.slug = ? OR l.id = ?) AND l.status = 'published' AND ${PUBLIC_LISTING_GUARD}`,
      [slug, slug]
    );
    if (!row) return res.status(404).json({ error: 'Event or activity not found.' });

    const batches = await all('SELECT * FROM batches WHERE listing_id = ? ORDER BY id ASC', [row.id]);
    const formattedBatches = batches.map((b) => ({
      ...b,
      slot_ist: formatEventSlotIST(b.slot_start_utc) || b.time_slot,
      price_inr: Number(row.is_free) === 1 ? 0 : Number(b.price_inr || b.fee_inr || 0)
    }));
    const { batchCountMap, tagsMap } = await fetchListingMetadataMaps([row.id]);
    const enriched = enrichKidsListing(row, batchCountMap, tagsMap);
    res.json({
      city: APP_CITY,
      event: enriched,
      listing: enriched,
      batches: formattedBatches
    });
  } catch (err) {
    next(err);
  }
});

// 4. GET /api/kids/seo/:category/:locality — Programmatic SEO JSON + JSON-LD
router.get('/kids/seo/:category/:locality', async (req, res, next) => {
  try {
    const catSlug = String(req.params.category || '').trim().toLowerCase();
    const locSlug = String(req.params.locality || '').trim().toLowerCase();
    const pillar = KIDS_PILLARS.find((p) => p.slug === catSlug || p.kind === catSlug);
    const loc = await get('SELECT id, name, zone FROM localities WHERE LOWER(id) = ? OR LOWER(name) = ?', [locSlug, locSlug.replace(/-/g, ' ')]);
    if (!loc) return res.status(404).json({ error: 'Ahmedabad locality not found.' });

    const where = ["l.vertical = 'kids'", "l.status = 'published'", PUBLIC_LISTING_GUARD, 'l.locality_id = ?'];
    const params = [loc.id];
    if (pillar) {
      where.push('l.listing_kind = ?');
      params.push(pillar.kind);
    }
    const rows = await all(
      `SELECT l.*, loc.name AS locality_name, loc.zone
       FROM listings l JOIN localities loc ON loc.id = l.locality_id
       WHERE ${where.join(' AND ')} ORDER BY l.is_featured DESC`,
      params
    );
    const { batchCountMap, tagsMap } = await fetchListingMetadataMaps(rows.map((r) => r.id));
    const items = rows.map((r) => enrichKidsListing(r, batchCountMap, tagsMap));

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: `${pillar ? pillar.label : 'Kids Activities'} in ${loc.name}, ${APP_CITY}`,
      itemListElement: items.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        item: {
          '@type': item.listing_kind === 'playzone' ? 'LocalBusiness' : 'Event',
          name: item.name,
          location: {
            '@type': 'Place',
            name: item.institute_name || item.name,
            address: {
              '@type': 'PostalAddress',
              streetAddress: item.address || `${loc.name}, ${APP_CITY}`,
              addressLocality: APP_CITY,
              addressRegion: 'Gujarat',
              addressCountry: 'IN'
            }
          }
        }
      }))
    };

    res.json({ city: APP_CITY, locality: loc, pillar: pillar || { slug: catSlug, label: catSlug }, items, jsonLd });
  } catch (err) {
    next(err);
  }
});

// 5. Blog Endpoints
function enrichBlogPost(row) {
  const md = String(row.body_md || '');
  const words = md.replace(/[#*_`>\-[\]()]/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  const readingTimeMin = Math.max(1, Math.ceil(words / 180));
  const titleAndCat = `${row.title || ''} ${row.category || ''}`.toLowerCase();
  const isGuide = /guide|checklist|planning|safety|playzone|how to/.test(titleAndCat);
  const articleType = isGuide ? 'guide' : 'blog';
  const { body_md, ...rest } = row;
  return {
    ...rest,
    word_count: words,
    reading_time_min: readingTimeMin,
    article_type: articleType,
    article_type_label: isGuide ? 'Parent Guide' : 'Activity Blog'
  };
}

router.get('/blog', async (_req, res, next) => {
  try {
    const rows = await all(
      'SELECT id, slug, title, category, excerpt, body_md, cover_image, view_count, published_at FROM blog_posts WHERE is_published = 1 ORDER BY published_at DESC, id DESC'
    );
    const items = rows.map(enrichBlogPost);
    res.json({ city: APP_CITY, items, posts: items });
  } catch (err) { next(err); }
});

router.get('/blog/:slug', async (req, res, next) => {
  try {
    const post = await get('SELECT * FROM blog_posts WHERE slug = ? AND is_published = 1', [String(req.params.slug || '').trim()]);
    if (!post) return res.status(404).json({ error: 'Article not found.' });
    await run('UPDATE blog_posts SET view_count = view_count + 1 WHERE id = ?', [post.id]);
    const meta = enrichBlogPost(post);
    const relatedRows = await all(
      'SELECT id, slug, title, category, excerpt, body_md, cover_image, view_count, published_at FROM blog_posts WHERE is_published = 1 AND id != ? ORDER BY published_at DESC, id DESC LIMIT 3',
      [post.id]
    );
    const related = relatedRows.map(enrichBlogPost);
    res.json({
      city: APP_CITY,
      post: { ...post, reading_time_min: meta.reading_time_min, word_count: meta.word_count, article_type: meta.article_type, article_type_label: meta.article_type_label },
      related
    });
  } catch (err) { next(err); }
});

// 6. Parent Child Profiles CRUD (CSRF-protected)
router.get('/children', requireAuth, async (req, res, next) => {
  try {
    const items = await all('SELECT * FROM child_profiles WHERE parent_user_id = ? ORDER BY created_at DESC', [req.user.id]);
    res.json({ items, children: items });
  } catch (err) { next(err); }
});

router.post('/children', requireAuth, verifyCsrf, async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const dob = String(req.body.dob || '').trim();
    const interests = Array.isArray(req.body.interests) ? req.body.interests.slice(0, 6) : [];
    if (!name || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      return res.status(400).json({ error: 'Child name and valid DOB (YYYY-MM-DD) are required.' });
    }
    const r = await run(
      'INSERT INTO child_profiles (parent_user_id, name, dob, interests_json) VALUES (?, ?, ?, ?)',
      [req.user.id, name, dob, JSON.stringify(interests)]
    );
    await run('UPDATE users SET is_parent = 1 WHERE id = ?', [req.user.id]);
    const child = await get('SELECT * FROM child_profiles WHERE id = ?', [r.lastID]);
    res.status(201).json({ child });
  } catch (err) { next(err); }
});

router.delete('/children/:id', requireAuth, verifyCsrf, async (req, res, next) => {
  try {
    await run('DELETE FROM child_profiles WHERE id = ? AND parent_user_id = ?', [Number(req.params.id), req.user.id]);
    res.json({ deleted: true });
  } catch (err) { next(err); }
});

// 7. QR Pickup Pass Fetch & Institute QR Check-In
router.get('/qr-passes/my', requireAuth, async (req, res, next) => {
  try {
    const passes = await all(
      `SELECT q.*, b.reference_code, b.status AS booking_status, l.name AS listing_name, loc.name AS locality_name
       FROM qr_passes q
       JOIN bookings b ON b.id = q.booking_id
       JOIN listings l ON l.id = b.listing_id
       LEFT JOIN localities loc ON loc.id = l.locality_id
       WHERE b.user_id = ?
       ORDER BY q.created_at DESC`,
      [req.user.id]
    );
    res.json({ passes, items: passes });
  } catch (err) { next(err); }
});

router.post('/institute/qr-checkin', requireAuth, requireRole('institute', 'admin'), verifyCsrf, async (req, res, next) => {
  try {
    const passCode = String(req.body.pass_code || '').trim();
    const action = req.body.action === 'pickup' ? 'pickup' : 'checkin';
    if (!passCode) return res.status(400).json({ error: 'QR pass code is required.' });

    const pass = await get('SELECT * FROM qr_passes WHERE pass_code = ?', [passCode]);
    if (!pass) return res.status(404).json({ error: 'QR pass not found.' });

    const now = new Date().toISOString();
    if (action === 'pickup') {
      await run('UPDATE qr_passes SET picked_up_at = ?, verified_by_user_id = ? WHERE id = ?', [now, req.user.id, pass.id]);
    } else {
      await run('UPDATE qr_passes SET checked_in_at = ?, verified_by_user_id = ? WHERE id = ?', [now, req.user.id, pass.id]);
    }
    const updated = await get('SELECT * FROM qr_passes WHERE id = ?', [pass.id]);
    res.json({ message: action === 'pickup' ? 'Child pickup verified.' : 'Child check-in verified.', pass: updated });
  } catch (err) { next(err); }
});

// 8. Institute Birthday Leads Inbox & 24-Hour Removal Request SLA
router.get('/institute/birthday-leads', requireAuth, requireRole('institute', 'admin'), async (req, res, next) => {
  try {
    const items = await all(
      `SELECT b.id, b.preferred_date, b.guest_count, b.party_types_json, b.budget_band, b.status,
              loc.name AS locality_name, b.created_at
       FROM birthday_inquiries b
       LEFT JOIN localities loc ON loc.id = b.locality_id
       ORDER BY b.created_at DESC LIMIT 30`
    );
    res.json({ items });
  } catch (err) { next(err); }
});

router.post('/institute/removal-request', requireAuth, requireRole('institute', 'admin'), verifyCsrf, async (req, res, next) => {
  try {
    const reason = String(req.body.reason || 'Vendor requested listing removal (24-business-hour SLA)').trim();
    const existing = await get('SELECT id FROM vendor_verifications WHERE institute_id = ?', [req.user.id]);
    const now = new Date().toISOString();
    if (existing) {
      await run('UPDATE vendor_verifications SET removal_requested_at = ?, removal_reason = ? WHERE id = ?', [now, reason, existing.id]);
    } else {
      await run(
        'INSERT INTO vendor_verifications (institute_id, vendor_type, removal_requested_at, removal_reason) VALUES (?, ?, ?, ?)',
        [req.user.id, 'kids_activity_provider', now, reason]
      );
    }
    res.json({ message: 'Removal request logged under our 24-business-hour SLA queue.' });
  } catch (err) { next(err); }
});

// 9. Out-of-City Expansion Waitlist (Zero Gandhinagar / Out-of-City public listings)
router.post('/waitlist/out-of-city', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim();
    const phone = String(req.body.phone || '').trim();
    const cityText = String(req.body.city_text || req.body.cityText || req.body.city || '').trim();
    const roleType = (req.body.role_type || req.body.roleType) === 'parent' ? 'parent' : 'vendor';
    if (!email || !email.includes('@') || !cityText) {
      return res.status(400).json({ error: 'Valid email and city name are required to join the expansion waitlist.' });
    }
    await run(
      'INSERT INTO out_of_city_waitlist (email, phone, city_text, role_type) VALUES (?, ?, ?, ?)',
      [email, phone, cityText, roleType]
    );
    res.status(201).json({ message: `Added to our ${cityText} expansion waitlist. ONBOARDS currently serves Ahmedabad (66 localities).` });
  } catch (err) { next(err); }
});

// 10. Admin Kids Operations Overview & Actions
router.get('/admin/kids-overview', requireAuth, requireRole('admin'), async (_req, res, next) => {
  try {
    const kidsListings = await all(
      `SELECT l.id, l.name, l.listing_kind, l.moderation_status, l.is_test_listing, l.is_featured,
              l.price_inr, l.is_free, loc.name AS locality_name
       FROM listings l JOIN localities loc ON loc.id = l.locality_id
       WHERE l.vertical = 'kids' ORDER BY l.created_at DESC`
    );
    const birthdays = await all(
      `SELECT b.*, loc.name AS locality_name FROM birthday_inquiries b
       LEFT JOIN localities loc ON loc.id = b.locality_id ORDER BY b.created_at DESC LIMIT 40`
    );
    const seasons = await all('SELECT * FROM season_configs ORDER BY slug ASC');
    const waitlist = await all('SELECT * FROM out_of_city_waitlist ORDER BY created_at DESC LIMIT 40');
    const posts = await all('SELECT id, slug, title, category, is_published, view_count, published_at FROM blog_posts ORDER BY published_at DESC');
    const localityCoverage = await all(
      `SELECT loc.name, COUNT(l.id) AS count
       FROM localities loc
       LEFT JOIN listings l ON l.locality_id = loc.id AND l.vertical = 'kids' AND l.moderation_status = 'approved' AND COALESCE(l.is_test_listing, 0) = 0
       GROUP BY loc.id HAVING count > 0 ORDER BY count DESC`
    );
    res.json({
      city: APP_CITY,
      kpis: {
        totalKidsListings: kidsListings.length,
        approvedLive: kidsListings.filter((l) => l.moderation_status === 'approved' && !l.is_test_listing).length,
        blockedTests: kidsListings.filter((l) => l.is_test_listing).length,
        birthdayLeads: birthdays.length,
        waitlistCount: waitlist.length
      },
      kidsListings,
      birthdays,
      seasons,
      waitlist,
      posts,
      localityCoverage
    });
  } catch (err) { next(err); }
});

router.post('/admin/moderation/:id', requireAuth, requireRole('admin'), verifyCsrf, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const mod = ['approved', 'pending', 'rejected'].includes(req.body.moderation_status) ? req.body.moderation_status : null;
    const isTest = typeof req.body.is_test_listing !== 'undefined' ? (req.body.is_test_listing ? 1 : 0) : null;
    const isFeat = typeof req.body.is_featured !== 'undefined' ? (req.body.is_featured ? 1 : 0) : null;
    if (mod) await run('UPDATE listings SET moderation_status = ? WHERE id = ?', [mod, id]);
    if (isTest !== null) await run('UPDATE listings SET is_test_listing = ? WHERE id = ?', [isTest, id]);
    if (isFeat !== null) await run('UPDATE listings SET is_featured = ? WHERE id = ?', [isFeat, id]);
    res.json({ updated: true, id });
  } catch (err) { next(err); }
});

router.post('/admin/seasons/:slug', requireAuth, requireRole('admin'), verifyCsrf, async (req, res, next) => {
  try {
    const active = req.body.is_active_in_nav ? 1 : 0;
    await run('UPDATE season_configs SET is_active_in_nav = ? WHERE slug = ?', [active, String(req.params.slug)]);
    res.json({ updated: true });
  } catch (err) { next(err); }
});

router.post('/admin/birthdays/:id', requireAuth, requireRole('admin'), verifyCsrf, async (req, res, next) => {
  try {
    const status = ['submitted', 'venues_suggested', 'booked', 'closed'].includes(req.body.status) ? req.body.status : 'venues_suggested';
    const notes = String(req.body.assigned_notes || '').trim();
    await run('UPDATE birthday_inquiries SET status = ?, assigned_notes = ? WHERE id = ?', [status, notes, Number(req.params.id)]);
    res.json({ updated: true });
  } catch (err) { next(err); }
});

// Helper to issue a signed QR pass on booking creation
async function createQrPassForBooking(bookingId, childProfileId = null) {
  const passCode = 'ONB-QR-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  const hash = crypto.createHash('sha256').update(`${bookingId}:${passCode}:${process.env.SESSION_SECRET || 'onboards-ahm'}`).digest('hex');
  await run(
    'INSERT INTO qr_passes (booking_id, child_profile_id, pass_token_hash, pass_code) VALUES (?, ?, ?, ?)',
    [bookingId, childProfileId, hash, passCode]
  );
  return { pass_code: passCode, passCode };
}

// Normalize helper route for dry-run / admin locality check
router.post('/admin/normalize-locality', requireAuth, requireRole('admin'), verifyCsrf, async (req, res, next) => {
  try {
    const out = await normalizeAhmedabadLocality(req.body.area);
    res.json(out);
  } catch (err) { next(err); }
});

module.exports = {
  router,
  createQrPassForBooking,
  sanitizeListingEconomics
};
