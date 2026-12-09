require('dotenv').config();
const bcrypt = require('bcryptjs');
const { initSchema, get, run } = require('./database');

async function createAdmin() {
  const email = (process.argv[2] || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.argv[3] || process.env.ADMIN_PASSWORD || '';
  const name = (process.argv[4] || 'ONBORDS Administrator').trim();

  if (!email || !password || password.length < 8) {
    console.error('Usage: npm run create-admin -- <email> <password(min 8 chars)> [name]');
    process.exit(1);
  }

  await initSchema();
  await run("INSERT OR IGNORE INTO roles (name, description) VALUES ('admin', 'Platform Administrator')");
  const adminRole = await get("SELECT id FROM roles WHERE name = 'admin'");
  const hash = await bcrypt.hash(password, 12);

  const existing = await get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) {
    await run('UPDATE users SET role_id = ?, password_hash = ?, is_active = 1, updated_at = datetime(\'now\') WHERE id = ?', [adminRole.id, hash, existing.id]);
    console.log(`Updated existing user ${email} as active admin.`);
  } else {
    await run('INSERT INTO users (role_id, name, email, password_hash) VALUES (?, ?, ?, ?)', [adminRole.id, name, email, hash]);
    console.log(`Created new admin account: ${email}`);
  }
}

createAdmin()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
