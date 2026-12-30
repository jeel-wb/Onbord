require('dotenv').config();
const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { initSchema, get, all } = require('./src/db/database');
const { seedDatabase } = require('./src/db/seed');
const { attachSession } = require('./src/middleware/auth');
const { APP_CITY, PUBLIC_LISTING_GUARD, KIDS_PILLARS } = require('./src/config/app');
const { sanitizeListingEconomics } = require('./src/utils/datetime');

const authRoutes = require('./src/routes/auth');
const publicRoutes = require('./src/routes/public');
const bookingRoutes = require('./src/routes/bookings');
const instituteRoutes = require('./src/routes/institute');
const adminRoutes = require('./src/routes/admin');
const analyticsRoutes = require('./src/routes/analytics');
const kidsMod = require('./src/routes/kids');
const kidsRoutes = kidsMod.router || kidsMod;
const birthdayRoutes = require('./src/routes/birthdays');

const app = express();
const PORT = Number(process.env.PORT || 3000);

// Render sits behind a single reverse proxy hop; trust 1 hop (never boolean true)
// so express-rate-limit identifies client IPs safely without ERR_ERL_UNEXPECTED_X_FORWARDED_FOR.
const trustProxyHops = process.env.TRUST_PROXY !== undefined ? Number(process.env.TRUST_PROXY) : 1;
app.set('trust proxy', Number.isFinite(trustProxyHops) ? trustProxyHops : 1);

const rawAdminPath = String(process.env.ADMIN_SECRET_PATH || '/control-center-9f4a8c2e').trim();
const ADMIN_SECRET_PATH = rawAdminPath.startsWith('/') ? rawAdminPath : `/${rawAdminPath}`;

app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'blob:', 'https://cdn.jsdelivr.net', 'https://unpkg.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net', 'https://unpkg.com', 'https://tiles.openfreemap.org'],
        fontSrc: ["'self'", 'data:', 'https://tiles.openfreemap.org', 'https://*.openfreemap.org'],
        imgSrc: [
          "'self'",
          'data:',
          'blob:',
          'https://tiles.openfreemap.org',
          'https://*.openfreemap.org',
          'https://tile.openstreetmap.org',
          'https://*.tile.openstreetmap.org',
          'https://*.basemaps.cartocdn.com'
        ],
        connectSrc: [
          "'self'",
          'blob:',
          'data:',
          'https://tiles.openfreemap.org',
          'https://*.openfreemap.org',
          'https://tile.openstreetmap.org',
          'https://*.tile.openstreetmap.org',
          'https://*.basemaps.cartocdn.com',
          'https://cdn.jsdelivr.net',
          'https://unpkg.com'
        ],
        workerSrc: ["'self'", 'blob:'],
        childSrc: ["'self'", 'blob:'],
        upgradeInsecureRequests: process.env.FORCE_HTTPS === '1' ? [] : null
      }
    }
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(attachSession);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 80,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' }
});

const adminAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many admin access attempts. Please try again later.' }
});

const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 150,
  standardHeaders: true,
  legacyHeaders: false
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'ONBOARDS',
    city: APP_CITY,
    timezone: 'Asia/Kolkata',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api', publicRoutes);
app.use('/api', kidsRoutes);
app.use('/api', writeLimiter, bookingRoutes);
app.use('/api', writeLimiter, birthdayRoutes);
app.use('/api/institute', instituteRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/analytics', analyticsRoutes);

// Block predictable /admin routes completely
app.get(['/admin', '/admin/', '/admin.html'], (_req, res) => {
  return res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

// Hidden configurable Admin Control Center route
app.get(ADMIN_SECRET_PATH, adminAuthLimiter, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  return res.sendFile(path.join(__dirname, 'src', 'views', 'admin.html'));
});

function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Dynamic Single-City Ahmedabad Sitemap (lists ONLY /kids/:category/:locality pairs with >= 1 approved non-test listing)
app.get('/sitemap.xml', async (req, res) => {
  try {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const staticUrls = [
      '/',
      '/kids',
      '/playzone',
      '/camps',
      '/birthday-party',
      '/list-your-event',
      '/blog',
      '/faq/parents',
      '/faq/vendors',
      '/cancellation-policy',
      '/category',
      '/institutes',
      '/about.html',
      '/contact.html',
      '/privacy',
      '/terms'
    ];

    const pairs = await all(
      `SELECT l.listing_kind, l.locality_id, COUNT(l.id) AS cnt
       FROM listings l
       JOIN localities loc ON loc.id = l.locality_id
       WHERE l.status = 'published' AND l.vertical = 'kids' AND ${PUBLIC_LISTING_GUARD}
       GROUP BY l.listing_kind, l.locality_id
       HAVING COUNT(l.id) >= 1`
    );

    const kindToSlug = {
      playzone: 'playzones',
      workshop: 'workshops',
      camp: 'summer-winter-camps',
      mini_program: 'mini-programs',
      sports: 'sports-fitness',
      art_craft: 'art-craft',
      stem_robotics: 'stem-robotics',
      extracurricular: 'extra-curricular'
    };

    const events = await all(
      `SELECT slug FROM listings l WHERE l.status = 'published' AND l.vertical = 'kids' AND l.slug IS NOT NULL AND ${PUBLIC_LISTING_GUARD}`
    );
    const posts = await all(`SELECT slug FROM blog_posts WHERE is_published = 1`);

    const urls = [...staticUrls];
    for (const p of pairs) {
      const catSlug = kindToSlug[p.listing_kind] || 'workshops';
      urls.push(`/kids/${encodeURIComponent(catSlug)}/${encodeURIComponent(p.locality_id)}`);
    }
    for (const ev of events) {
      if (ev.slug) urls.push(`/events/${encodeURIComponent(ev.slug)}`);
    }
    for (const post of posts) {
      if (post.slug) urls.push(`/blog/${encodeURIComponent(post.slug)}`);
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${escHtml(baseUrl + u)}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    return res.send(xml);
  } catch (err) {
    console.error('Sitemap error:', err);
    return res.status(500).send('Could not generate sitemap.');
  }
});

// Programmatic Single-City Ahmedabad SEO Route: /kids/:category/:locality
app.get('/kids/:category/:locality', async (req, res) => {
  try {
    const catParam = String(req.params.category || '').trim().toLowerCase();
    const locParam = String(req.params.locality || '').trim().toLowerCase();

    const pillar = KIDS_PILLARS.find(
      (p) => p.slug === catParam || p.kind === catParam || p.id === catParam
    );
    const locality = await get(
      `SELECT id, name, zone, pin FROM localities WHERE LOWER(id) = ? OR LOWER(name) = ? LIMIT 1`,
      [locParam, locParam.replace(/-/g, ' ')]
    );

    if (!pillar || !locality) {
      return res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
    }

    const listings = (
      await all(
        `SELECT l.*, loc.name AS locality_name, loc.zone, loc.pin
         FROM listings l
         JOIN localities loc ON loc.id = l.locality_id
         WHERE l.status = 'published' AND l.vertical = 'kids' AND ${PUBLIC_LISTING_GUARD}
           AND l.listing_kind = ? AND l.locality_id = ?
         ORDER BY l.is_featured DESC, l.created_at DESC`,
        [pillar.kind, locality.id]
      )
    ).map((it) => ({ ...it, ...sanitizeListingEconomics(it) }));

    const title = `${pillar.label} for Kids in ${locality.name}, Ahmedabad | ONBOARDS`;
    const desc = `Discover verified kids ${pillar.label.toLowerCase()} in ${locality.name}, Ahmedabad. Book safe weekend batches, playzones, and camps with QR Pickup Pass on ONBOARDS.`;

    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'LocalBusiness',
          name: `ONBOARDS Kids — ${pillar.label} in ${locality.name}`,
          areaServed: 'Ahmedabad',
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Ahmedabad',
            addressRegion: 'Gujarat',
            postalCode: locality.pin || '380009',
            addressCountry: 'IN'
          }
        },
        ...listings.map((item) => ({
          '@type': 'Event',
          name: item.name,
          description: item.short_description,
          location: {
            '@type': 'Place',
            name: item.address || `${locality.name}, Ahmedabad`,
            address: {
              '@type': 'PostalAddress',
              addressLocality: 'Ahmedabad',
              addressRegion: 'Gujarat',
              addressCountry: 'IN'
            }
          },
          offers: {
            '@type': 'Offer',
            price: Number(item.is_free) ? 0 : Number(item.price_inr || 0),
            priceCurrency: 'INR'
          }
        })),
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: `How do I book kids ${pillar.label.toLowerCase()} in ${locality.name}, Ahmedabad?`,
              acceptedAnswer: {
                '@type': 'Answer',
                text: `Choose a verified Ahmedabad session in ${locality.name} on ONBOARDS, sign in with Mobile OTP or email, select your child profile, and receive a QR Pickup Pass upon confirmation.`
              }
            },
            {
              '@type': 'Question',
              name: `Are all ${pillar.label.toLowerCase()} in ${locality.name} verified?`,
              acceptedAnswer: {
                '@type': 'Answer',
                text: `Yes, ONBOARDS reviews every Ahmedabad kids activity partner before publishing and excludes test or unapproved records.`
              }
            }
          ]
        }
      ]
    };

    const cardsHtml = listings.length
      ? listings
          .map((item) => {
            const href = item.slug ? `/events/${encodeURIComponent(item.slug)}` : `/listing.html?id=${encodeURIComponent(item.id)}`;
            const cta = Number(item.is_free) ? 'Free Register' : 'Book Now';
            const priceText = Number(item.is_free) ? 'FREE' : `₹${Number(item.price_inr || 0).toLocaleString('en-IN')}`;
            return `<article class="kc-card">
              <img src="/${escHtml(item.image_url || 'assets/images/stream-event.webp')}" alt="${escHtml(item.name)}" loading="lazy">
              <div class="kc-card-body">
                <span class="kc-pill">${escHtml(pillar.label)} • ${escHtml(locality.name)}</span>
                <h2><a href="${href}">${escHtml(item.name)}</a></h2>
                <p>${escHtml(item.short_description)}</p>
                <div class="kc-card-foot">
                  <strong>${escHtml(priceText)}</strong>
                  <a class="kc-btn" href="${href}">${cta}</a>
                </div>
              </div>
            </article>`;
          })
          .join('')
      : `<div class="kc-empty"><p>No active ${escHtml(pillar.label.toLowerCase())} in ${escHtml(locality.name)} right now. Explore all <a href="/kids">Ahmedabad Kids Activities</a> across 66 localities.</p></div>`;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escHtml(title)}</title>
  <meta name="description" content="${escHtml(desc)}">
  <link rel="stylesheet" href="/assets/css/janeb-onboards.css">
  <link rel="stylesheet" href="/assets/css/onboards-3d-suite.css">
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body class="jb-body kc-body">
  <header class="jb-topbar">
    <div class="jb-topbar__inner">
      <a class="jb-brand" href="/"><img src="/assets/icons/onbord-logo.png" alt="ONBOARDS"><span>ONBOARDS</span></a>
      <span class="kc-pill">📍 Ahmedabad • 66 Localities</span>
      <div class="jb-topbar__actions">
        <a href="/">Education</a>
        <a href="/kids" class="active">Kids &amp; Events</a>
        <a href="/playzone">Playzones</a>
        <a href="/camps">Camps</a>
        <a href="/birthday-party">Birthday Party</a>
        <a href="/list-your-event" class="kc-cta-sm">List Your Event</a>
      </div>
    </div>
  </header>
  <main class="kc-wrap kc-main">
    <nav class="kc-crumbs"><a href="/kids">Kids Ahmedabad</a> / <span>${escHtml(pillar.label)}</span> / <span>${escHtml(locality.name)}</span></nav>
    <h1 class="kc-h1">${escHtml(pillar.label)} for Kids in ${escHtml(locality.name)}, Ahmedabad</h1>
    <p class="kc-lead">${escHtml(desc)}</p>
    <section class="kc-grid">${cardsHtml}</section>
  </main>
  <footer class="kc-footer">
    <div class="kc-wrap kc-footer-row">
      <span>© ONBOARDS Ahmedabad — Safe Kids &amp; Education Discovery (66 Localities)</span>
      <div class="kc-footer-links">
        <a href="/faq/parents">Parent FAQs</a>
        <a href="/faq/vendors">Vendor FAQs</a>
        <a href="/cancellation-policy">Cancellation Policy</a>
        <a href="/privacy">Privacy</a>
      </div>
    </div>
  </footer>
  <script src="/js/onboards-3d-suite.js" defer></script>
</body>
</html>`;
    return res.send(html);
  } catch (err) {
    console.error('SEO route error:', err);
    return res.status(500).sendFile(path.join(__dirname, 'public', '404.html'));
  }
});

// Clean public route aliases (existing + KidzCamp Ahmedabad pages)
app.get('/category', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'category.html')));
app.get('/institutes', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'institutes.html')));
app.get('/terms', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'terms.html')));
app.get('/privacy', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'privacy.html')));
app.get('/unsubscribe', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'unsubscribe.html')));

app.get('/kids', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'kids.html')));
app.get('/playzone', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'playzones.html')));
app.get('/camps', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'camps.html')));
app.get('/festive/:slug', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'camps.html')));
app.get('/events/:slug', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'event-detail.html')));
app.get('/birthday-party', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'birthday-party.html')));
app.get('/list-your-event', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'list-your-event.html')));
app.get('/blog', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'blog.html')));
app.get('/blog/:slug', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'blog-post.html')));
app.get('/faq/parents', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'faq.html')));
app.get('/faq/vendors', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'faq.html')));
app.get('/cancellation-policy', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'cancellation-policy.html')));

app.use(
  express.static(path.join(__dirname, 'public'), {
    maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0
  })
);

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found.' });
  }
  return res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

// Global error handler prevents unhandled Express errors from crashing the process
app.use((err, req, res, _next) => {
  console.error('[ONBOARDS Server Error]', req.method, req.originalUrl, err && err.code ? err.code : '', err && err.message ? err.message : err);
  if (res.headersSent) return;
  const status = err && Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
  if (req.path.startsWith('/api/')) {
    return res.status(status).json({ error: status === 500 ? 'Internal server error.' : err.message });
  }
  return res.status(status).sendFile(path.join(__dirname, 'public', '404.html'));
});

process.on('unhandledRejection', (reason) => {
  console.error('[ONBOARDS UnhandledRejection]', reason && reason.message ? reason.message : reason);
});

async function startServer() {
  await initSchema();
  const catCount = await get('SELECT COUNT(*) AS c FROM categories');
  if (!catCount || Number(catCount.c) === 0) {
    await seedDatabase();
  }
  return app.listen(PORT, () => {
    console.log(`ONBOARDS server running at http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start ONBOARDS server:', err);
    process.exit(1);
  });
}

module.exports = { app, startServer };
