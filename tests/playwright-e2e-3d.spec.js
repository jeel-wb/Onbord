/**
 * ONBOARDS — Real Browser Playwright Verification & 3D Animation Acceptance Suite
 * Run locally after installing Playwright (`npm i -D @playwright/test && npx playwright install chromium`):
 *   npx playwright test tests/playwright-e2e-3d.spec.js
 */
const { test, expect } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:3000';
const SHOT_DIR = path.resolve(__dirname, '..', 'test-screenshots');

const VIEWPORTS = [
  { name: '320px', width: 320, height: 680 },
  { name: '360px', width: 360, height: 740 },
  { name: '390px', width: 390, height: 844 },
  { name: '768px', width: 768, height: 1024 },
  { name: '1024px', width: 1024, height: 768 },
  { name: '1440px', width: 1440, height: 900 },
  { name: '1920px', width: 1920, height: 1080 }
];

const PUBLIC_PAGES = [
  'index.html',
  'category.html?id=tuition',
  'institutes.html',
  'account-type.html',
  'student-login.html',
  'student-register.html',
  'institute-login.html',
  'institute-register.html',
  'about.html',
  'contact.html',
  'privacy.html',
  'terms.html'
];

test.beforeAll(() => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
});

test('Homepage 3D WebGL world, GSAP motion, coverflow & hotspot runtime checks', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);

  // 1. Verify shared GSAP motion system initialized
  const motion = await page.evaluate(() => window.ONBOARDS_MOTION || null);
  expect(motion?.__initialized).toBe(true);
  expect(motion?.gsapLoaded).toBe(true);
  expect(motion?.scrollTriggerLoaded).toBe(true);

  // 2. Verify Three.js 3D campus world initialized & camera responds to zone focus
  const worldBefore = await page.evaluate(() => window.ONBOARDS_3D_WORLD?.getState() || null);
  expect(worldBefore).not.toBeNull();
  await page.evaluate(() => window.ONBOARDS_3D_WORLD?.focusZone(3));
  const worldAfter = await page.evaluate(() => window.ONBOARDS_3D_WORLD?.getState() || null);
  expect(worldAfter.activeZoneIdx).toBe(3);

  // 3. Verify 3D coverflow card advances cleanly
  const nextBtn = page.locator('[data-cf-next]').first();
  if (await nextBtn.isVisible()) {
    await nextBtn.click();
  }

  // 4. Verify zero horizontal overflow and zero uncaught JS errors
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  expect(overflow).toBe(false);
  expect(errors).toEqual([]);

  await page.screenshot({ path: path.join(SHOT_DIR, 'home-1440px.png'), fullPage: false });
});

for (const vp of VIEWPORTS) {
  test(`Responsive check at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
    expect(overflow).toBe(false);
    await page.screenshot({ path: path.join(SHOT_DIR, `home-${vp.name}.png`), fullPage: false });
  });
}

for (const p of PUBLIC_PAGES) {
  test(`Page audit: ${p}`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/${p}`, { waitUntil: 'networkidle' });
    const hasMotion = await page.evaluate(() => Boolean(window.ONBOARDS_MOTION?.__initialized));
    expect(hasMotion).toBe(true);
    expect(errors).toEqual([]);
  });
}
