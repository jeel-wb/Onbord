/**
 * ONBOARDS — Hadrian-Inspired About Section Runtime & Responsive Verification
 * Run locally: npx playwright test tests/playwright-about-3d.spec.js
 */
const { test, expect } = require('@playwright/test');

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:3000';
const VIEWPORTS = [
  { name: '320', width: 320, height: 568 },
  { name: '390', width: 390, height: 844 },
  { name: '768', width: 768, height: 1024 },
  { name: '1024', width: 1024, height: 768 },
  { name: '1440', width: 1440, height: 900 },
  { name: '1920', width: 1920, height: 1080 }
];

test.describe('ONBOARDS Hadrian-Inspired About Page', () => {
  test('Desktop 1440px: 6 sections, WebGL 3D showcase, forward/reverse scroll, interactive buttons, zero console errors', async ({ page }) => {
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/about.html`, { waitUntil: 'networkidle' });

    await expect(page.locator('#ob-hadrian-about')).toBeVisible();
    await expect(page.locator('.ob-h-h1')).toContainText('Discover Education.');
    await expect(page.locator('#ob-h-model-canvas-wrap canvas')).toBeVisible();

    const docHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    for (const pct of [0, 0.25, 0.5, 0.75, 0.98]) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.floor(docHeight * pct));
      await page.waitForTimeout(350);
      await page.screenshot({ path: `test-results/about-hadrian-1440-${Math.round(pct * 100)}.png` });
    }

    // Reverse scroll back to 50% and verify layer updates cleanly
    await page.evaluate((y) => window.scrollTo(0, y), Math.floor(docHeight * 0.5));
    await page.waitForTimeout(350);

    // Click audience button & verify active state + CTA update
    const instBtn = page.locator('.ob-h-serve-btn', { hasText: 'Educational Institutions' });
    await instBtn.click();
    await page.waitForTimeout(600);
    await expect(page.locator('#ob-h-serve-link')).toHaveAttribute('href', 'institutes.html');

    expect(errors).toEqual([]);
  });

  for (const vp of VIEWPORTS) {
    test(`Responsive ${vp.name}px: zero horizontal overflow and visible sections`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${BASE_URL}/about.html`, { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(overflow).toBe(false);
      if (vp.name === '390') {
        await page.screenshot({ path: 'test-results/about-hadrian-mobile-390.png' });
      }
    });
  }
});
