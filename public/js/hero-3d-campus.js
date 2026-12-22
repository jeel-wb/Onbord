/**
 * ONBOARDS — Signature WebGL 3D Hero Scene (public/js/hero-3d-campus.js)
 * Real Three.js 3D composition tied directly to Ahmedabad Education & Events:
 * - Stepped open-campus architectural plinth
 * - Layered 3D Course Batch Card, Perforated Event Ticket Pass, Open Book/Desk Motif, Library Seat Token
 * - WaveForm-inspired orbital particle field
 * - Smooth pointer, touch & scroll camera choreography
 * - Offscreen IntersectionObserver pause, DPR clamp, resource disposal, and static reduced-motion fallback
 */
import * as THREE from '/vendor/three/three.module.js';

function createCardTexture({ tag, title, meta, accent, bgTop, bgBottom, isTicket }) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  // Card background gradient
  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  // Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let x = 40; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 320);
    ctx.stroke();
  }

  // Accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(28, 28, 128, 34);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(tag, 42, 51);

  // Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 28, 134);

  // Meta
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(meta, 28, 178);

  // Ticket stub perforation if event pass
  if (isTicket) {
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, 224);
    ctx.lineTo(484, 224);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#8EB69B';
    ctx.font = '700 20px monospace';
    ctx.fillText('AHMEDABAD • INSTANT SEAT PASS', 28, 272);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(28, 232, 220, 48);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('Book Verified Demo →', 44, 263);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function initHero3D() {
  const wrap = document.getElementById('ob-hero-webgl-wrap');
  const canvas = document.getElementById('ob-hero-webgl-canvas');
  const fallback = document.getElementById('ob-hero-webgl-fallback');
  const captionEl = document.getElementById('ob-hero-webgl-caption');
  if (!wrap || !canvas) return;

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    if (fallback) fallback.hidden = false;
    wrap.setAttribute('data-3d-mode', 'reduced-motion-fallback');
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch {
    if (fallback) fallback.hidden = false;
    wrap.setAttribute('data-3d-mode', 'webgl-unavailable');
    return;
  }

  if (fallback) fallback.hidden = true;
  wrap.setAttribute('data-3d-mode', 'webgl-active');

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  camera.position.set(0, 1.45, 7.6);

  // Studio Lighting
  const hemi = new THREE.HemisphereLight(0xdaf1de, 0x051f20, 1.15);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
  keyLight.position.set(5, 7, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x8eb69b, 3.6, 18);
  rimLight.position.set(-4.5, 2.5, -2.5);
  scene.add(rimLight);

  const accentLight = new THREE.PointLight(0x8eb69b, 1.8, 12);
  accentLight.position.set(3.8, -1.2, 3.2);
  scene.add(accentLight);

  // Root interactive assembly
  const root = new THREE.Group();
  scene.add(root);

  // 1. Stepped Open-Campus Architectural Plinth
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x0b2b26,
    roughness: 0.35,
    metalness: 0.35
  });
  const plinthBase = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 3.05, 0.32, 48), plinthMat);
  plinthBase.position.y = -1.62;
  plinthBase.receiveShadow = true;
  root.add(plinthBase);

  const plinthRingMat = new THREE.MeshStandardMaterial({
    color: 0x235347,
    emissive: 0x235347,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.6
  });
  const plinthRing = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.032, 16, 72), plinthRingMat);
  plinthRing.rotation.x = Math.PI / 2;
  plinthRing.position.y = -1.45;
  root.add(plinthRing);

  // 2. Open Book / Study Desk Sculptural Core
  const bookGroup = new THREE.Group();
  bookGroup.position.set(0, -0.78, 0.2);

  const coverMat = new THREE.MeshStandardMaterial({ color: 0x163832, roughness: 0.38, metalness: 0.22 });
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, metalness: 0.04 });

  const leftPage = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 1.5), pageMat);
  leftPage.position.set(-0.56, 0.08, 0);
  leftPage.rotation.z = 0.2;
  leftPage.castShadow = true;
  leftPage.receiveShadow = true;
  bookGroup.add(leftPage);

  const rightPage = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 1.5), pageMat);
  rightPage.position.set(0.56, 0.08, 0);
  rightPage.rotation.z = -0.2;
  rightPage.castShadow = true;
  rightPage.receiveShadow = true;
  bookGroup.add(rightPage);

  const spine = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.06, 1.62), coverMat);
  spine.position.y = -0.04;
  spine.castShadow = true;
  bookGroup.add(spine);

  // Bookmark ribbon accent
  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.05, 1.72),
    new THREE.MeshStandardMaterial({ color: 0x8eb69b, roughness: 0.4 })
  );
  ribbon.position.set(0.08, 0.14, 0.1);
  bookGroup.add(ribbon);
  root.add(bookGroup);

  // 3. Layered Floating Education & Events 3D Cards
  const cardGeo = new THREE.BoxGeometry(2.35, 1.46, 0.08);
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x0b2b26, roughness: 0.3, metalness: 0.55 });

  const eduTex = createCardTexture({
    tag: 'EDUCATION',
    title: 'Skill & Tuition',
    meta: 'Navrangpura • Satellite • Bopal',
    accent: '#235347',
    bgTop: '#0B2B26',
    bgBottom: '#235347',
    isTicket: false
  });
  const eduCard = new THREE.Mesh(cardGeo, [
    edgeMat, edgeMat, edgeMat, edgeMat,
    new THREE.MeshStandardMaterial({ map: eduTex, roughness: 0.28, metalness: 0.12 }),
    edgeMat
  ]);
  eduCard.position.set(-1.38, 0.88, 0.55);
  eduCard.rotation.set(-0.08, 0.28, -0.04);
  eduCard.castShadow = true;
  root.add(eduCard);

  const eventTex = createCardTexture({
    tag: 'LIVE EVENTS',
    title: 'Workshops & Labs',
    meta: 'Robotics • AI • Campus Seminars',
    accent: '#8EB69B',
    bgTop: '#051F20',
    bgBottom: '#163832',
    isTicket: true
  });
  const eventCard = new THREE.Mesh(cardGeo, [
    edgeMat, edgeMat, edgeMat, edgeMat,
    new THREE.MeshStandardMaterial({ map: eventTex, roughness: 0.26, metalness: 0.16 }),
    edgeMat
  ]);
  eventCard.position.set(1.42, 0.52, -0.15);
  eventCard.rotation.set(0.05, -0.34, 0.06);
  eventCard.castShadow = true;
  root.add(eventCard);

  const libTex = createCardTexture({
    tag: 'STUDY SPACES',
    title: 'Library Seats',
    meta: 'Quiet AC Desks • Hourly & Monthly',
    accent: '#DAF1DE',
    bgTop: '#0B2B26',
    bgBottom: '#1E463B',
    isTicket: false
  });
  const libCard = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.18, 0.07), [
    edgeMat, edgeMat, edgeMat, edgeMat,
    new THREE.MeshStandardMaterial({ map: libTex, roughness: 0.3, metalness: 0.14 }),
    edgeMat
  ]);
  libCard.position.set(0.18, 1.72, -1.15);
  libCard.rotation.set(0.1, 0.04, 0.02);
  root.add(libCard);

  // 4. WaveForm-inspired Orbital Particle Field (GPU-friendly)
  const particleCount = 420;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const c1 = new THREE.Color(0x8eb69b);
  const c2 = new THREE.Color(0xdaf1de);
  const c3 = new THREE.Color(0x235347);

  for (let i = 0; i < particleCount; i++) {
    const theta = (i / particleCount) * Math.PI * 10;
    const radius = 2.6 + (i % 9) * 0.24;
    const y = ((i / particleCount) - 0.5) * 3.8;
    positions[i * 3] = Math.cos(theta) * radius;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(theta) * radius;
    const chosen = i % 11 === 0 ? c3 : i % 2 === 0 ? c1 : c2;
    colors[i * 3] = chosen.r;
    colors[i * 3 + 1] = chosen.g;
    colors[i * 3 + 2] = chosen.b;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.055,
    vertexColors: true,
    transparent: true,
    opacity: 0.78
  });
  const particles = new THREE.Points(pGeo, pMat);
  root.add(particles);

  // Interactive Focus Modes (Overview / Education / Events)
  const focusTargets = {
    overview: { camX: 0, camY: 1.45, camZ: 7.6, rotY: 0, label: 'Move cursor or tap focus to orbit 3D campus' },
    education: { camX: -1.4, camY: 1.25, camZ: 6.3, rotY: 0.22, label: 'Education — Tuitions, Skill Courses & Library Seats' },
    events: { camX: 1.45, camY: 1.1, camZ: 6.3, rotY: -0.26, label: 'Events — Robotics, Workshops & Campus Seminars' }
  };
  let activeFocus = 'overview';

  wrap.querySelectorAll('[data-hero-focus]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-hero-focus') || 'overview';
      if (!focusTargets[mode]) return;
      activeFocus = mode;
      wrap.querySelectorAll('[data-hero-focus]').forEach((b) =>
        b.setAttribute('aria-pressed', String(b === btn))
      );
      if (captionEl) captionEl.textContent = focusTargets[mode].label;
    });
  });

  // Pointer & Scroll responsiveness
  let pointerX = 0;
  let pointerY = 0;
  let scrollProgress = 0;

  const onPointerMove = (e) => {
    const rect = wrap.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };
  const onPointerLeave = () => {
    pointerX = 0;
    pointerY = 0;
  };
  const onScroll = () => {
    const maxScroll = Math.max(window.innerHeight, 600);
    scrollProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
  };

  wrap.addEventListener('pointermove', onPointerMove, { passive: true });
  wrap.addEventListener('pointerleave', onPointerLeave, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });

  // Resize observer
  const resize = () => {
    const w = Math.max(240, wrap.clientWidth);
    const h = Math.max(240, wrap.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(wrap);

  // Offscreen pause via IntersectionObserver
  let isVisible = true;
  const io = new IntersectionObserver(
    (entries) => {
      isVisible = Boolean(entries[0]?.isIntersecting);
    },
    { threshold: 0.05 }
  );
  io.observe(wrap);

  let rafId = 0;
  const clock = new THREE.Clock();

  function renderFrame() {
    rafId = window.requestAnimationFrame(renderFrame);
    if (!isVisible) return;

    const t = clock.getElapsedTime();
    const tgt = focusTargets[activeFocus];

    // Smooth camera interpolation with pointer + scroll arc
    const desiredCamX = tgt.camX + pointerX * 0.72;
    const desiredCamY = tgt.camY - pointerY * 0.42 + scrollProgress * 0.55;
    const desiredCamZ = tgt.camZ - scrollProgress * 0.75;

    camera.position.x += (desiredCamX - camera.position.x) * 0.06;
    camera.position.y += (desiredCamY - camera.position.y) * 0.06;
    camera.position.z += (desiredCamZ - camera.position.z) * 0.06;
    camera.lookAt(0, 0.25, 0);

    // Subtle organic floating choreography
    root.rotation.y += (tgt.rotY + pointerX * 0.16 - root.rotation.y) * 0.05;
    eduCard.position.y = 0.88 + Math.sin(t * 1.15) * 0.08;
    eventCard.position.y = 0.52 + Math.cos(t * 1.05 + 1.0) * 0.08;
    libCard.position.y = 1.72 + Math.sin(t * 0.9 + 2.1) * 0.07;
    bookGroup.rotation.y = Math.sin(t * 0.55) * 0.12;
    particles.rotation.y = t * 0.08 + scrollProgress * 0.8;

    renderer.render(scene, camera);
  }

  renderFrame();

  // Clean disposal on page unload
  window.addEventListener('beforeunload', () => {
    window.cancelAnimationFrame(rafId);
    ro.disconnect();
    io.disconnect();
    wrap.removeEventListener('pointermove', onPointerMove);
    wrap.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('scroll', onScroll);
    eduTex.dispose();
    eventTex.dispose();
    libTex.dispose();
    pGeo.dispose();
    pMat.dispose();
    cardGeo.dispose();
    renderer.dispose();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHero3D);
} else {
  initHero3D();
}
