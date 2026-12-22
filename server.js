require('dotenv').config();
const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { initSchema, get } = require('./src/db/database');
const { seedDatabase } = require('./src/db/seed');
const { attachSession } = require('./src/middleware/auth');

const authRoutes = require('./src/routes/auth');
const publicRoutes = require('./src/routes/public');
const bookingRoutes = require('./src/routes/bookings');
const instituteRoutes = require('./src/routes/institute');
const adminRoutes = require('./src/routes/admin');
const analyticsRoutes = require('./src/routes/analytics');

const app = express();
const PORT = Number(process.env.PORT || 3000);

const rawAdminPath = String(process.env.ADMIN_SECRET_PATH || '/control-center-9f4a8c2e').trim();
const ADMIN_SECRET_PATH = rawAdminPath.startsWith('/') ? rawAdminPath : `/${rawAdminPath}`;

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        fontSrc: ["'self'", 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"],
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
  res.json({ status: 'ok', service: 'ONBOARDS', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api', publicRoutes);
app.use('/api', writeLimiter, bookingRoutes);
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

// Clean public route aliases
app.get('/category', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'category.html')));
app.get('/institutes', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'institutes.html')));
app.get('/terms', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'terms.html')));
app.get('/privacy', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'privacy.html')));
app.get('/unsubscribe', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'unsubscribe.html')));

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
