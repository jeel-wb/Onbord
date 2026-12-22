/**
 * ONBOARDS — Headless Chromium Responsive & Overlap Audit (TC-18)
 * Verifies 320px, 375px, 768px, 1280px, 1440px viewports against live server:
 * - Zero horizontal overflow
 * - Hero image loaded (naturalWidth > 0)
 * - Hero slider arrows/dots/pause buttons have ZERO bounding-box overlap with heading, description, or CTA
 * - Circular category items rendered cleanly (5 items, zero "Category 01" text)
 * - 3D Coverflow rendered with Grid View toggle
 * - Zero uncaught JavaScript errors
 */
const http = require('http');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const PORT = 4592;
const CDP_PORT = 9229;
const TEST_DB = path.resolve(__dirname, '../data/onboards-ui-audit.sqlite');

function httpGet(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = '';
      res.on('data', (c) => { d += c; });
      res.on('end', () => resolve({ status: res.statusCode, text: d }));
    }).on('error', reject);
  });
}

async function waitForUrl(url, ms = 15000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    try {
      const r = await httpGet(url);
      if (r.status === 200) return r.text;
    } catch (_e) {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Timeout waiting for ' + url);
}

// Minimal RFC 6455 WebSocket client over Node net for CDP (zero external dependencies)
const net = require('net');
const crypto = require('crypto');

class SimpleCDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 0;
    this.pending = new Map();
    this.listeners = [];
    this.buf = Buffer.alloc(0);
  }
  connect() {
    return new Promise((resolve, reject) => {
      const u = new URL(this.wsUrl);
      this.sock = net.createConnection({ host: u.hostname, port: Number(u.port) }, () => {
        const key = crypto.randomBytes(16).toString('base64');
        this.sock.write(
          `GET ${u.pathname}${u.search} HTTP/1.1\r\n` +
          `Host: ${u.host}\r\n` +
          `Upgrade: websocket\r\n` +
          `Connection: Upgrade\r\n` +
          `Sec-WebSocket-Key: ${key}\r\n` +
          `Sec-WebSocket-Version: 13\r\n\r\n`
        );
      });
      let upgraded = false;
      this.sock.on('data', (chunk) => {
        this.buf = Buffer.concat([this.buf, chunk]);
        if (!upgraded) {
          const idx = this.buf.indexOf('\r\n\r\n');
          if (idx === -1) return;
          upgraded = true;
          this.buf = this.buf.slice(idx + 4);
          resolve();
        }
        this._drainFrames();
      });
      this.sock.on('error', reject);
    });
  }
  _drainFrames() {
    while (this.buf.length >= 2) {
      const b0 = this.buf[0];
      const b1 = this.buf[1];
      const opcode = b0 & 0x0f;
      let len = b1 & 0x7f;
      let offset = 2;
      if (len === 126) {
        if (this.buf.length < 4) return;
        len = this.buf.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (this.buf.length < 10) return;
        len = Number(this.buf.readBigUInt64BE(2));
        offset = 10;
      }
      if (this.buf.length < offset + len) return;
      const payload = this.buf.slice(offset, offset + len);
      this.buf = this.buf.slice(offset + len);
      if (opcode === 1) {
        const msg = JSON.parse(payload.toString('utf8'));
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        } else if (msg.method) {
          this.listeners.forEach((fn) => fn(msg));
        }
      }
    }
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.pending.set(id, { resolve, reject });
      const data = Buffer.from(JSON.stringify({ id, method, params }), 'utf8');
      const mask = crypto.randomBytes(4);
      let header;
      if (data.length < 126) {
        header = Buffer.from([0x81, 0x80 | data.length]);
      } else if (data.length < 65536) {
        header = Buffer.alloc(4);
        header[0] = 0x81; header[1] = 0x80 | 126; header.writeUInt16BE(data.length, 2);
      } else {
        header = Buffer.alloc(10);
        header[0] = 0x81; header[1] = 0x80 | 127; header.writeBigUInt64BE(BigInt(data.length), 2);
      }
      const masked = Buffer.alloc(data.length);
      for (let i = 0; i < data.length; i++) masked[i] = data[i] ^ mask[i % 4];
      this.sock.write(Buffer.concat([header, mask, masked]));
    });
  }
  close() {
    try { this.sock.destroy(); } catch (_e) {}
  }
}

async function main() {
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);

  const server = spawn(process.execPath, ['server.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, PORT: String(PORT), DATABASE_PATH: TEST_DB, NODE_ENV: 'test' },
    stdio: 'ignore'
  });

  let chrome = null;
  let cdp = null;
  try {
    await waitForUrl(`http://127.0.0.1:${PORT}/api/health`);

    const chromeBin = fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : '/usr/bin/google-chrome';
    chrome = spawn(chromeBin, [
      '--headless=new',
      '--no-sandbox',
      '--no-proxy-server',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      `--remote-debugging-port=${CDP_PORT}`,
      'about:blank'
    ], { stdio: 'ignore', env: { ...process.env, http_proxy: '', https_proxy: '', HTTP_PROXY: '', HTTPS_PROXY: '' } });

    const targetsRaw = await waitForUrl(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const targets = JSON.parse(targetsRaw);
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    cdp = new SimpleCDP(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    const pageErrors = [];
    cdp.listeners.push((msg) => {
      if (msg.method === 'Runtime.exceptionThrown') {
        pageErrors.push(msg.params?.exceptionDetails?.text || 'Uncaught exception');
      }
    });

    const viewports = [
      { name: 'Mobile-320', width: 320, height: 740 },
      { name: 'Mobile-375', width: 375, height: 812 },
      { name: 'Tablet-768', width: 768, height: 1024 },
      { name: 'Desktop-1280', width: 1280, height: 860 },
      { name: 'Wide-1440', width: 1440, height: 900 }
    ];

    let allOk = true;
    for (const vp of viewports) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.width <= 480
      });
      await cdp.send('Page.navigate', { url: `http://localhost:${PORT}/` });
      await new Promise((r) => setTimeout(r, 2200));

      const evalRes = await cdp.send('Runtime.evaluate', {
        returnByValue: true,
        expression: `(() => {
          const overflow = document.documentElement.scrollWidth - window.innerWidth;
          const activeSlide = document.querySelector('.bms-carousel__slide.is-active');
          const img = activeSlide ? activeSlide.querySelector('img') : null;
          const imgLoaded = img ? (img.complete && img.naturalWidth > 0) : false;

          function overlaps(a, b) {
            if (!a || !b) return false;
            return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
          }

          const contentItems = activeSlide ? Array.from(activeSlide.querySelectorAll('h2, p, .btn')).map(el => el.getBoundingClientRect()) : [];
          const controlItems = Array.from(document.querySelectorAll('.bms-carousel__arrow, .bms-carousel__dot, .bms-carousel__pause')).map(el => el.getBoundingClientRect());
          let heroOverlap = false;
          for (const c of contentItems) {
            for (const ctrl of controlItems) {
              if (overlaps(c, ctrl)) heroOverlap = true;
            }
          }

          const cats = document.querySelectorAll('.ob-cat-pill').length;
          const hasLegacyCatLabel = document.body.innerText.includes('Category 01');
          const coverflows = document.querySelectorAll('.ob-coverflow-stage').length;
          const hasLegacyBrand = /\\bONBORDS\\b/.test(document.body.innerText);

          return { url: location.href, title: document.title, errText: (document.body.innerText || '').slice(0,120).replace(/\s+/g,' '), overflow, imgLoaded, heroOverlap, cats, hasLegacyCatLabel, coverflows, hasLegacyBrand };
        })()`
      });

      const r = evalRes.result.value;
      const ok = r.overflow <= 1 && r.imgLoaded && !r.heroOverlap && r.cats === 5 && !r.hasLegacyCatLabel && r.coverflows >= 2 && !r.hasLegacyBrand;
      if (!ok) allOk = false;
      if (r.url.startsWith('chrome-error')) console.log('  err:', r.errText);
      console.log(`${ok ? 'PASS' : 'FAIL'} [${vp.name} ${vp.width}x${vp.height}] overflow=${r.overflow}px imgLoaded=${r.imgLoaded} heroOverlap=${r.heroOverlap} cats=${r.cats} coverflows=${r.coverflows} legacyBrand=${r.hasLegacyBrand}`);
    }

    if (pageErrors.length) {
      allOk = false;
      console.error('Uncaught JS Errors:', pageErrors);
    } else {
      console.log('PASS [Console] Zero uncaught JS errors across all 5 viewports');
    }

    if (!allOk) process.exitCode = 1;
  } finally {
    if (cdp) cdp.close();
    if (chrome) chrome.kill('SIGTERM');
    server.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 400));
    if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  }
}

main().catch((err) => {
  console.error('UI Audit failed:', err);
  process.exit(1);
});
