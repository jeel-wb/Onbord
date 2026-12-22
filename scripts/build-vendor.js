/**
 * ONBOARDS — Frontend Vendor Asset Builder (scripts/build-vendor.js)
 * Copies browser-ready Three.js (ES module + core), GSAP (core + ScrollTrigger),
 * and Chart.js (UMD) from node_modules into public/vendor/ without relying on CDNs.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const VENDOR_ROOT = path.join(ROOT, 'public', 'vendor');

const copies = [
  {
    src: path.join(ROOT, 'node_modules', 'three', 'build', 'three.module.js'),
    dest: path.join(VENDOR_ROOT, 'three', 'three.module.js')
  },
  {
    src: path.join(ROOT, 'node_modules', 'three', 'build', 'three.core.js'),
    dest: path.join(VENDOR_ROOT, 'three', 'three.core.js')
  },
  {
    src: path.join(ROOT, 'node_modules', 'gsap', 'dist', 'gsap.min.js'),
    dest: path.join(VENDOR_ROOT, 'gsap', 'gsap.min.js')
  },
  {
    src: path.join(ROOT, 'node_modules', 'gsap', 'dist', 'ScrollTrigger.min.js'),
    dest: path.join(VENDOR_ROOT, 'gsap', 'ScrollTrigger.min.js')
  },
  {
    src: path.join(ROOT, 'node_modules', 'chart.js', 'dist', 'chart.umd.js'),
    dest: path.join(VENDOR_ROOT, 'chartjs', 'chart.umd.js')
  }
];

for (const item of copies) {
  if (!fs.existsSync(item.src)) {
    console.error(`[build-vendor] Missing source file: ${item.src}`);
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(item.dest), { recursive: true });
  fs.copyFileSync(item.src, item.dest);
  const kb = (fs.statSync(item.dest).size / 1024).toFixed(1);
  console.log(`[build-vendor] Copied ${path.relative(ROOT, item.dest)} (${kb} KB)`);
}

console.log('[build-vendor] Browser vendor bundle ready.');
