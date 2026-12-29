const express = require('express');
const { all, get, run } = require('../db/database');
const { requireAuth, verifyCsrf } = require('../middleware/auth');
const realtime = require('../services/realtime');
const { PUBLIC_LISTING_GUARD } = require('../config/app');
const { sanitizeListingEconomics } = require('../utils/datetime');

const router = express.Router();

router.get('/categories', async (_req, res) => {
  const rows = await all(
    `SELECT c.*, COUNT(l.id) AS listing_count
     FROM categories c
     LEFT JOIN listings l ON l.category_id = c.id AND l.status = 'published' AND ${PUBLIC_LISTING_GUARD}
     GROUP BY c.id
     ORDER BY c.sort_order ASC`
  );
  res.json({ categories: rows });
});

router.get('/localities', async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  let rows = await all(
    `SELECT loc.*, COUNT(l.id) AS listing_count
     FROM localities loc
     LEFT JOIN listings l ON l.locality_id = loc.id AND l.status = 'published' AND ${PUBLIC_LISTING_GUARD}
     GROUP BY loc.id
     ORDER BY loc.is_featured DESC, loc.name ASC`
  );
  if (q) {
    rows = rows.filter((r) =>
      r.name.toLowerCase().includes(q) || r.zone.toLowerCase().includes(q) || (r.pin || '').includes(q)
    );
  }
  res.json({ localities: rows });
});

router.get('/search/suggest', async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (q.length < 1) {
    return res.json({ listings: [], institutes: [], categories: [], localities: [] });
  }
  const like = `%${q}%`;

  const [listings, categories, localities, institutes] = await Promise.all([
    all(
      `SELECT l.id, l.name, l.institute_name, l.image_url, l.price_label, c.name AS category_name, loc.name AS locality_name
       FROM listings l
       JOIN categories c ON c.id = l.category_id
       JOIN localities loc ON loc.id = l.locality_id
       WHERE l.status = 'published' AND ${PUBLIC_LISTING_GUARD}
         AND (LOWER(l.name) LIKE ? OR LOWER(COALESCE(l.institute_name,'')) LIKE ? OR LOWER(l.short_description) LIKE ? OR LOWER(loc.name) LIKE ?)
       ORDER BY l.is_verified DESC, l.created_at DESC
       LIMIT 6`,
      [like, like, like, like]
    ),
    all(
      `SELECT id, name, slug, description FROM categories WHERE LOWER(name) LIKE ? OR LOWER(description) LIKE ? LIMIT 4`,
      [like, like]
    ),
    all(
      `SELECT id, name, zone, pin FROM localities WHERE LOWER(name) LIKE ? OR LOWER(zone) LIKE ? OR COALESCE(pin,'') LIKE ? LIMIT 5`,
      [like, like, like]
    ),
    all(
      `SELECT ip.user_id AS id, ip.institute_name AS name, ip.locality, ip.is_verified
       FROM institute_profiles ip
       JOIN users u ON u.id = ip.user_id AND u.is_active = 1
       WHERE LOWER(ip.institute_name) LIKE ? OR LOWER(COALESCE(ip.locality,'')) LIKE ?
       LIMIT 4`,
      [like, like]
    )
  ]);

  res.json({ listings, institutes, categories, localities });
});

router.get('/homepage', async (req, res) => {
  const localityFilter = String(req.query.locality || '').trim().toLowerCase();
  const categories = await all(
    `SELECT c.*, COUNT(l.id) AS listing_count
     FROM categories c
     LEFT JOIN listings l ON l.category_id = c.id AND l.status = 'published' AND ${PUBLIC_LISTING_GUARD}
     GROUP BY c.id
     ORDER BY c.sort_order ASC`
  );
  const banners = await all('SELECT * FROM hero_banners WHERE is_active = 1 ORDER BY sort_order ASC');
  const sections = await all('SELECT * FROM homepage_sections WHERE is_active = 1 ORDER BY sort_order ASC');
  const popularLocalities = await all(
    `SELECT loc.*, COUNT(l.id) AS listing_count
     FROM localities loc
     LEFT JOIN listings l ON l.locality_id = loc.id AND l.status = 'published' AND ${PUBLIC_LISTING_GUARD}
     WHERE loc.is_featured = 1
     GROUP BY loc.id
     ORDER BY listing_count DESC, loc.name ASC`
  );

  for (const sec of sections) {
    const locClause = localityFilter ? 'AND (LOWER(loc.id) = ? OR LOWER(loc.name) = ?)' : '';
    const params = localityFilter ? [sec.id, localityFilter, localityFilter] : [sec.id];
    sec.items = await all(
      `SELECT l.id, l.name, l.institute_name, l.category_id, c.name AS category_name,
              l.locality_id, loc.name AS locality_name, loc.zone,
              l.short_description, l.price_inr, l.price_label, l.mode, l.duration, l.schedule_summary,
              l.image_url, l.badge, l.is_sample, l.is_verified, l.rating, l.review_count,
              COALESCE((SELECT SUM(b.seats_available) FROM batches b WHERE b.listing_id = l.id), 0) AS seats_available
       FROM homepage_featured_listings hfl
       JOIN listings l ON l.id = hfl.listing_id
       JOIN categories c ON c.id = l.category_id
       JOIN localities loc ON loc.id = l.locality_id
       WHERE hfl.section_id = ? AND l.status = 'published' AND ${PUBLIC_LISTING_GUARD} ${locClause}
       ORDER BY hfl.sort_order ASC
       LIMIT 10`,
      params
    );
    if (localityFilter && sec.items.length < 4) {
      const moreItems = await all(
        `SELECT l.id, l.name, l.institute_name, l.category_id, c.name AS category_name,
                l.locality_id, loc.name AS locality_name, loc.zone,
                l.short_description, l.price_inr, l.price_label, l.mode, l.duration, l.schedule_summary,
                l.image_url, l.badge, l.is_sample, l.is_verified, l.rating, l.review_count,
                COALESCE((SELECT SUM(b.seats_available) FROM batches b WHERE b.listing_id = l.id), 0) AS seats_available
         FROM homepage_featured_listings hfl
         JOIN listings l ON l.id = hfl.listing_id
         JOIN categories c ON c.id = l.category_id
         JOIN localities loc ON loc.id = l.locality_id
         WHERE hfl.section_id = ? AND l.status = 'published' AND ${PUBLIC_LISTING_GUARD}
         ORDER BY hfl.sort_order ASC
         LIMIT 10`,
        [sec.id]
      );
      const seenIds = new Set(sec.items.map((x) => x.id));
      for (const m of moreItems) {
        if (!seenIds.has(m.id)) {
          sec.items.push(m);
          seenIds.add(m.id);
        }
        if (sec.items.length >= 6) break;
      }
    }
  }

  const popularInstitutes = await all(
    `SELECT l.id, l.name, l.locality_id, loc.name AS locality_name, loc.zone,
            l.short_description, l.image_url, l.badge, l.is_verified, l.is_sample, l.rating, l.review_count
     FROM listings l
     JOIN localities loc ON loc.id = l.locality_id
     WHERE l.category_id = 'institution' AND l.status = 'published' AND ${PUBLIC_LISTING_GUARD}
     ORDER BY l.is_verified DESC, l.created_at DESC
     LIMIT 8`
  );

  res.json({ categories, banners, sections, popularLocalities, popularInstitutes });
});

router.get('/listings', async (req, res) => {
  const rawCategory = String(req.query.category || '').trim().toLowerCase();
  const rawLocality = String(req.query.locality || '').trim().toLowerCase();
  const rawMode = String(req.query.mode || '').trim().toLowerCase();
  const rawIds = String(req.query.ids || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();
  const duration = String(req.query.duration || '').trim().toLowerCase();
  const institute = String(req.query.institute || '').trim().toLowerCase();
  const hasSeats = req.query.hasSeats === '1' || req.query.hasSeats === 'true';
  const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : null;
  const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : null;
  const minRating = req.query.minRating !== undefined && req.query.minRating !== '' ? Number(req.query.minRating) : null;
  const sort = String(req.query.sort || 'featured');
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));
  const offset = (page - 1) * limit;

  const where = [`l.status = 'published' AND ${PUBLIC_LISTING_GUARD}`];
  const params = [];

  if (rawIds) {
    const idList = rawIds.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 20);
    if (idList.length) {
      where.push(`l.id IN (${idList.map(() => '?').join(',')})`);
      params.push(...idList);
    }
  }
  if (rawCategory) {
    const rawCats = rawCategory.split(',').map((s) => s.trim()).filter(Boolean);
    const expanded = new Set();
    for (const c of rawCats) {
      if (c === 'education' || c === 'courses') {
        expanded.add('institution');
        expanded.add('tuition');
        expanded.add('course');
      } else if (c === 'events' || c === 'event') {
        expanded.add('event');
        expanded.add('other');
      } else if (c === 'workshop' || c === 'workshops' || c === 'hackathon' || c === 'seminar') {
        expanded.add('event');
      } else if (c === 'library' || c === 'libraries') {
        expanded.add('other');
      } else {
        expanded.add(c);
      }
    }
    const cats = Array.from(expanded);
    if (cats.length) {
      where.push(`l.category_id IN (${cats.map(() => '?').join(',')})`);
      params.push(...cats);
    }
  }
  if (rawLocality) {
    const locs = rawLocality.split(',').map((s) => s.trim()).filter(Boolean);
    if (locs.length) {
      const sub = locs.map(() => '(LOWER(loc.id) = ? OR LOWER(loc.name) = ?)').join(' OR ');
      where.push(`(${sub})`);
      locs.forEach((locVal) => params.push(locVal, locVal));
    }
  }
  if (rawMode) {
    const modes = rawMode.split(',').map((s) => s.trim()).filter((m) => ['offline', 'online', 'hybrid'].includes(m));
    if (modes.length) {
      where.push(`l.mode IN (${modes.map(() => '?').join(',')})`);
      params.push(...modes);
    }
  }
  if (duration) {
    where.push('LOWER(COALESCE(l.duration, \'\')) LIKE ?');
    params.push(`%${duration}%`);
  }
  if (institute) {
    where.push('(LOWER(COALESCE(l.institute_name, l.name)) LIKE ?)');
    params.push(`%${institute}%`);
  }
  if (hasSeats) {
    where.push('EXISTS (SELECT 1 FROM batches b WHERE b.listing_id = l.id AND b.seats_available > 0)');
  }
  if (minPrice !== null && !Number.isNaN(minPrice)) {
    where.push('l.price_inr >= ?');
    params.push(minPrice);
  }
  if (maxPrice !== null && !Number.isNaN(maxPrice)) {
    where.push('l.price_inr <= ?');
    params.push(maxPrice);
  }
  if (minRating !== null && !Number.isNaN(minRating)) {
    where.push('COALESCE(l.rating, 0) >= ?');
    params.push(minRating);
  }
  if (q) {
    where.push(`(LOWER(l.name) LIKE ? OR LOWER(COALESCE(l.institute_name,'')) LIKE ? OR LOWER(l.short_description) LIKE ? OR LOWER(loc.name) LIKE ? OR LOWER(c.name) LIKE ?)`);
    const like = `%${q}%`;
    params.push(like, like, like, like, like);
  }

  const orderMap = {
    featured: 'l.is_verified DESC, l.created_at DESC',
    price_asc: 'l.price_inr ASC, l.name ASC',
    price_desc: 'l.price_inr DESC, l.name ASC',
    rating: 'COALESCE(l.rating, 0) DESC, l.name ASC',
    newest: 'l.created_at DESC'
  };
  const orderBy = orderMap[sort] || orderMap.featured;
  const whereSql = where.join(' AND ');

  const totalRow = await get(
    `SELECT COUNT(*) AS cnt FROM listings l JOIN localities loc ON loc.id = l.locality_id JOIN categories c ON c.id = l.category_id WHERE ${whereSql}`,
    params
  );
  const total = totalRow ? Number(totalRow.cnt) : 0;

  const items = await all(
    `SELECT l.*, loc.name AS locality_name, loc.zone, loc.pin, c.name AS category_name,
            COALESCE((SELECT SUM(b.seats_available) FROM batches b WHERE b.listing_id = l.id), 0) AS seats_available
     FROM listings l
     JOIN localities loc ON loc.id = l.locality_id
     JOIN categories c ON c.id = l.category_id
     WHERE ${whereSql}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  res.json({
    items: items.map((it) => ({ ...it, ...sanitizeListingEconomics(it) })),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit))
  });
});

router.get('/listings/:id', async (req, res) => {
  const id = req.params.id;
  const listing = await get(
    `SELECT l.*, loc.name AS locality_name, loc.zone, loc.pin, c.name AS category_name
     FROM listings l
     JOIN localities loc ON loc.id = l.locality_id
     JOIN categories c ON c.id = l.category_id
     WHERE l.id = ? AND (l.status = 'published' AND ${PUBLIC_LISTING_GUARD} OR ? = 'admin' OR l.owner_user_id = ?)`,
    [id, req.user?.role || '', req.user?.id || -1]
  );
  if (!listing) return res.status(404).json({ error: 'Listing not found.' });

  const images = await all('SELECT * FROM listing_images WHERE listing_id = ? ORDER BY sort_order ASC', [id]);
  const batches = await all('SELECT * FROM batches WHERE listing_id = ? ORDER BY id ASC', [id]);
  const schedules = await all('SELECT * FROM schedules WHERE listing_id = ? ORDER BY id ASC', [id]);
  const reviews = await all(
    `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS author_name
     FROM reviews r JOIN users u ON u.id = r.user_id
     WHERE r.listing_id = ? AND r.status = 'published'
     ORDER BY r.created_at DESC`,
    [id]
  );
  const related = await all(
    `SELECT l.*, loc.name AS locality_name, loc.zone, c.name AS category_name
     FROM listings l
     JOIN localities loc ON loc.id = l.locality_id
     JOIN categories c ON c.id = l.category_id
     WHERE l.category_id = ? AND l.id != ? AND l.status = 'published' AND ${PUBLIC_LISTING_GUARD}
     ORDER BY l.created_at DESC LIMIT 4`,
    [listing.category_id, id]
  );

  let isFavourited = false;
  if (req.user) {
    const fav = await get('SELECT 1 FROM favourites WHERE user_id = ? AND listing_id = ?', [req.user.id, id]);
    isFavourited = Boolean(fav);
  }

  res.json({ listing, images, batches, schedules, reviews, related, isFavourited });
});

router.get('/institutes', async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const locality = String(req.query.locality || '').trim().toLowerCase();

  const where = [`l.status = 'published' AND ${PUBLIC_LISTING_GUARD}`, "l.category_id = 'institution'"];
  const params = [];
  if (q) {
    where.push('(LOWER(l.name) LIKE ? OR LOWER(l.short_description) LIKE ? OR LOWER(loc.name) LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (locality) {
    where.push('(LOWER(loc.id) = ? OR LOWER(loc.name) = ?)');
    params.push(locality, locality);
  }

  const listingInstitutes = await all(
    `SELECT l.*, loc.name AS locality_name, loc.zone, c.name AS category_name
     FROM listings l
     JOIN localities loc ON loc.id = l.locality_id
     JOIN categories c ON c.id = l.category_id
     WHERE ${where.join(' AND ')}
     ORDER BY l.is_verified DESC, l.name ASC`,
    params
  );

  const partnerProfiles = await all(
    `SELECT ip.user_id, ip.institute_name, ip.locality, ip.address, ip.website, ip.is_verified,
            COUNT(l.id) AS listing_count
     FROM institute_profiles ip
     JOIN users u ON u.id = ip.user_id AND u.is_active = 1
     LEFT JOIN listings l ON l.owner_user_id = ip.user_id AND l.status = 'published' AND ${PUBLIC_LISTING_GUARD}
     GROUP BY ip.user_id
     ORDER BY ip.is_verified DESC, ip.institute_name ASC`
  );

  res.json({ institutes: listingInstitutes, partnerProfiles });
});

router.get('/institutes/:id', async (req, res) => {
  const rawId = req.params.id;
  // Support either a partner user_id (partner-12 or numeric) or a listing id
  if (rawId.startsWith('partner-') || /^\d+$/.test(rawId)) {
    const uid = Number(rawId.replace('partner-', ''));
    const profile = await get(
      `SELECT ip.*, u.email, u.phone FROM institute_profiles ip JOIN users u ON u.id = ip.user_id WHERE ip.user_id = ?`,
      [uid]
    );
    if (!profile) return res.status(404).json({ error: 'Institute profile not found.' });
    const listings = await all(
      `SELECT l.*, loc.name AS locality_name, loc.zone, c.name AS category_name
       FROM listings l
       JOIN localities loc ON loc.id = l.locality_id
       JOIN categories c ON c.id = l.category_id
       WHERE l.owner_user_id = ? AND l.status = 'published' AND ${PUBLIC_LISTING_GUARD}
       ORDER BY l.created_at DESC`,
      [uid]
    );
    return res.json({ type: 'partner', profile, listings });
  }

  const listing = await get(
    `SELECT l.*, loc.name AS locality_name, loc.zone, loc.pin, c.name AS category_name
     FROM listings l
     JOIN localities loc ON loc.id = l.locality_id
     JOIN categories c ON c.id = l.category_id
     WHERE l.id = ? AND l.status = 'published' AND ${PUBLIC_LISTING_GUARD}`,
    [rawId]
  );
  if (!listing) return res.status(404).json({ error: 'Institute not found.' });

  const relatedListings = await all(
    `SELECT l.*, loc.name AS locality_name, loc.zone, c.name AS category_name
     FROM listings l
     JOIN localities loc ON loc.id = l.locality_id
     JOIN categories c ON c.id = l.category_id
     WHERE l.locality_id = ? AND l.status = 'published' AND ${PUBLIC_LISTING_GUARD}
     ORDER BY l.is_verified DESC, l.created_at DESC
     LIMIT 6`,
    [listing.locality_id]
  );

  return res.json({ type: 'listing', institute: listing, listings: relatedListings });
});

router.post('/listings/:id/reviews', requireAuth, verifyCsrf, async (req, res) => {
  const rating = Number(req.body.rating);
  const comment = String(req.body.comment || '').trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
  }
  if (comment.length < 4) {
    return res.status(400).json({ error: 'Please write a short review (min 4 characters).' });
  }

  await run(
    "INSERT INTO reviews (listing_id, user_id, rating, comment, status) VALUES (?, ?, ?, ?, 'published')",
    [req.params.id, req.user.id, rating, comment]
  );
  const agg = await get("SELECT AVG(rating) AS avg_r, COUNT(*) AS cnt FROM reviews WHERE listing_id = ? AND status = 'published'", [req.params.id]);
  const avgVal = agg?.avg_r ? Number(Number(agg.avg_r).toFixed(1)) : null;
  await run('UPDATE listings SET rating = ?, review_count = ? WHERE id = ?', [avgVal, Number(agg?.cnt || 0), req.params.id]);
  res.status(201).json({ ok: true, rating: avgVal, review_count: Number(agg?.cnt || 0) });
});

router.post('/listings/:id/favourite', requireAuth, verifyCsrf, async (req, res) => {
  const existing = await get('SELECT 1 FROM favourites WHERE user_id = ? AND listing_id = ?', [req.user.id, req.params.id]);
  if (existing) {
    await run('DELETE FROM favourites WHERE user_id = ? AND listing_id = ?', [req.user.id, req.params.id]);
    return res.json({ favourited: false });
  }
  await run('INSERT INTO favourites (user_id, listing_id) VALUES (?, ?)', [req.user.id, req.params.id]);
  return res.json({ favourited: true });
});

router.get('/notifications', requireAuth, async (req, res) => {
  const notifications = await all(
    'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30',
    [req.user.id]
  );
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  res.json({ notifications, unreadCount });
});

router.patch('/notifications/:id/read', requireAuth, verifyCsrf, async (req, res) => {
  await run('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  res.json({ ok: true });
});

router.post('/notifications/read-all', requireAuth, verifyCsrf, async (req, res) => {
  await run('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user.id]);
  res.json({ ok: true });
});


router.get('/events/stream', requireAuth, (req, res) => {
  realtime.addClient(req, res);
});

function mapSearchRow(r) {
  return {
    ...r,
    query_text: r.query,
    category: r.category_id,
    locality: r.locality_name
  };
}

router.get('/search/history', requireAuth, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const rows = (await all(
    `SELECT id, query, category_id, locality_name, listing_id, thumbnail_url, searched_at
     FROM search_history
     WHERE user_id = ?
     ORDER BY searched_at DESC
     LIMIT 12`,
    [req.user.id]
  )).map(mapSearchRow);
  res.json({ history: rows, items: rows });
});

router.post('/search/history', requireAuth, verifyCsrf, async (req, res) => {
  try {
    const items = Array.isArray(req.body.items) ? req.body.items : [req.body];
    for (const item of items.slice(0, 10)) {
      const query = String(item.query || item.queryText || '').trim();
      if (!query || query.length < 2) continue;
      const categoryId = (item.categoryId || item.category) ? String(item.categoryId || item.category).trim() : null;
      const localityName = (item.localityName || item.locality) ? String(item.localityName || item.locality).trim() : 'Ahmedabad';
      const listingId = item.listingId ? String(item.listingId).trim() : null;
      const thumbnailUrl = item.thumbnailUrl ? String(item.thumbnailUrl).trim() : null;
      await run('DELETE FROM search_history WHERE user_id = ? AND LOWER(query) = LOWER(?)', [req.user.id, query]);
      await run(
        `INSERT INTO search_history (user_id, query, category_id, locality_name, listing_id, thumbnail_url)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [req.user.id, query, categoryId, localityName, listingId, thumbnailUrl]
      );
    }
    const rows = (await all(
      `SELECT id, query, category_id, locality_name, listing_id, thumbnail_url, searched_at
       FROM search_history WHERE user_id = ? ORDER BY searched_at DESC LIMIT 12`,
      [req.user.id]
    )).map(mapSearchRow);
    res.status(201).json({ ok: true, history: rows, items: rows });
  } catch (err) {
    res.status(500).json({ error: 'Could not save search history.' });
  }
});

router.delete('/search/history/:id', requireAuth, verifyCsrf, async (req, res) => {
  await run('DELETE FROM search_history WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
  res.json({ ok: true });
});

router.delete('/search/history', requireAuth, verifyCsrf, async (req, res) => {
  await run('DELETE FROM search_history WHERE user_id = ?', [req.user.id]);
  res.json({ ok: true });
});

module.exports = router;
