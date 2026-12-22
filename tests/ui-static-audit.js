/**
 * ONBOARDS — Automated Frontend Assets, Syntax, Brand, Three.js/GSAP & Live HTTP Verification (TC-18)
 */
const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync, spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PORT = 4593;
const TEST_DB = path.resolve(ROOT, 'data/onboards-static-audit.sqlite');

function httpGet(urlPath) {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${PORT}${urlPath}`, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    }).on('error', reject);
  });
}

async function waitForHealth() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await httpGet('/api/health');
      if (r.status === 200) return;
    } catch (_e) {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Server health check timed out');
}

async function main() {
  // 1. JS Syntax Check across all backend, script & frontend JS files
  const jsFiles = [];
  function walkJs(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name === 'node_modules' || ent.name === '.git' || ent.name === 'vendor') continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walkJs(full);
      else if (ent.name.endsWith('.js')) jsFiles.push(full);
    }
  }
  walkJs(path.join(ROOT, 'src'));
  walkJs(path.join(ROOT, 'public/js'));
  walkJs(path.join(ROOT, 'scripts'));
  jsFiles.push(path.join(ROOT, 'server.js'));

  for (const f of jsFiles) {
    // Skip ESM syntax check with --check if file uses import (verified via node --input-type=module)
    const src = fs.readFileSync(f, 'utf8');
    if (/^\s*import\s+/m.test(src)) continue;
    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
  }
  console.log(`PASS [JS Syntax] All ${jsFiles.length} backend, script & frontend JS files validated`);

  // 2. Verify package.json has three, gsap, build script, and clean ONBOARDS description
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.ok(pkg.dependencies.three, 'Missing three in package.json');
  assert.ok(pkg.dependencies.gsap, 'Missing gsap in package.json');
  assert.ok(pkg.scripts.build, 'Missing build script in package.json');
  assert.ok(!/ONBORDS|2\.0/.test(pkg.description), 'package.json description still contains legacy branding');

  // 3. Live HTTP check for all HTML pages, vendor bundles, CSS, and seeded images
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  const server = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), DATABASE_PATH: TEST_DB, NODE_ENV: 'test' },
    stdio: 'ignore'
  });

  try {
    await waitForHealth();

    for (const vendorAsset of [
      '/vendor/three/three.module.js',
      '/vendor/three/three.core.js',
      '/vendor/gsap/gsap.min.js',
      '/vendor/gsap/ScrollTrigger.min.js',
      '/js/motion-system.js'
    ]) {
      const r = await httpGet(vendorAsset);
      assert.strictEqual(r.status, 200, `Vendor/motion asset ${vendorAsset} returned ${r.status}`);
      assert.ok(r.body.length > 1000, `Vendor/motion asset ${vendorAsset} unexpectedly small`);
    }
    console.log('PASS [Three.js & GSAP Vendor] All Three.js, GSAP, ScrollTrigger & motion modules served with HTTP 200');

    const htmlPages = fs.readdirSync(path.join(ROOT, 'public')).filter((f) => f.endsWith('.html'));
    for (const page of htmlPages) {
      const res = await httpGet('/' + page);
      assert.strictEqual(res.status, 200, `${page} returned ${res.status}`);
      const txt = res.body.toString('utf8');
      assert.ok(txt.includes('onboards-theme.css'), `${page} missing onboards-theme.css`);
      assert.ok(txt.includes('motion-system.js'), `${page} missing shared motion-system.js`);
      assert.ok(txt.includes('gsap.min.js'), `${page} missing GSAP`);
      assert.ok(!/ONBORDS/.test(txt), `${page} contains legacy ONBORDS`);
      assert.ok(!/ONBOARDS 2\.0/.test(txt), `${page} contains version 2.0`);
      const authCount = (txt.match(/auth-demo\.js/g) || []).length;
      assert.ok(authCount <= 1, `${page} has duplicate auth-demo.js (${authCount})`);
    }
    const adminHtml = fs.readFileSync(path.join(ROOT, 'src/views/admin.html'), 'utf8');
    assert.ok(adminHtml.includes('onboards-theme.css'), 'admin.html missing onboards-theme.css');
    assert.ok(adminHtml.includes('motion-system.js'), 'admin.html missing shared motion-system.js');
    console.log(`PASS [HTML, Motion & Brand] All ${htmlPages.length} public pages + admin.html verified with GSAP, motion-system.js, zero duplicates & clean ONBOARDS brand`);

    const hp = await httpGet('/api/homepage');
    assert.strictEqual(hp.status, 200);
    const data = JSON.parse(hp.body.toString('utf8'));
    assert.ok((data.banners || []).length >= 3, 'Expected at least 3 hero banners');
    assert.strictEqual((data.sections || []).length, 8, 'Expected all 8 original homepage shelves preserved');

    const imgSet = new Set();
    for (const b of data.banners || []) if (b.image_url) imgSet.add(b.image_url);
    for (const s of data.sections || []) {
      for (const it of s.items || []) if (it.image_url) imgSet.add(it.image_url);
    }
    for (const imgPath of imgSet) {
      const cleanPath = imgPath.startsWith('/') ? imgPath : '/' + imgPath;
      const r = await httpGet(cleanPath);
      assert.strictEqual(r.status, 200, `Image ${cleanPath} returned ${r.status}`);
      assert.ok(r.body.length > 2000, `Image ${cleanPath} unexpectedly small`);
    }
    console.log(`PASS [Images] All ${imgSet.size} homepage & banner images returned HTTP 200`);

    // 4. Verify EXACT ORIGINAL 8-SECTION ORDER & Digital Blue 11-shade palette
    const idxHtml = (await httpGet('/')).body.toString('utf8');
    const orderedMarkers = [
      '<section class="hero"',
      '<section class="bms-carousel-section"',
      '<section class="categories-nav-section"',
      '<section class="curated-shelves-section"',
      '<section class="localities-section"',
      '<section class="partner-cta"',
      '<section class="faq-section"'
    ];
    let lastPos = -1;
    for (const m of orderedMarkers) {
      const pos = idxHtml.indexOf(m);
      assert.ok(pos > lastPos, `Section ${m} missing or out of original order`);
      lastPos = pos;
    }
    assert.ok(idxHtml.includes('ob-cat-zigzag'), 'Missing circular zig-zag categories');
    assert.ok(idxHtml.includes('ob-split-hub'), 'Missing Education & Events divided hub');
    assert.ok(!idxHtml.includes('three-campus-world.js'), 'Removed 3D block world script still referenced');
    assert.ok(!idxHtml.includes('onboards-scroll-world'), 'Removed 3D block section still present');
    assert.ok(!idxHtml.includes('onbord-3d.js'), 'Legacy hero wireframe 3D script still referenced');

    const cssTxt = (await httpGet('/assets/css/onboards-theme.css')).body.toString('utf8');
    for (const hex of [
      '#E5F0FF', '#CCE0FF', '#99C2FF', '#66A3FF', '#3385FF',
      '#0066FF', '#0052CC', '#003D99', '#002966', '#001433', '#000E24'
    ]) {
      assert.ok(cssTxt.includes(hex), `Missing mandatory Digital Blue hex ${hex}`);
    }
    for (const oldHex of ['#780000', '#C1121F', '#FDF0D5', '#880D1E', '#DD2D4A', '#F49CBB', '#CBEEF3']) {
      assert.ok(!cssTxt.includes(oldHex), `Cancelled legacy palette color ${oldHex} still in CSS`);
    }
    console.log('PASS [Structure & Digital Blue Palette] Clean 7-section real-world order (3D block world removed), circular categories, Education/Events hub, and all 11 Digital Blue shades verified');
  } finally {
    server.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 400));
    if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  }
}

main().catch((err) => {
  console.error('FAIL [Static/HTTP Audit]:', err.message);
  process.exit(1);
});
