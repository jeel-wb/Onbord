/**
 * ONBOARDS — Cinematic Scroll-Controlled 3D Cartoon Story ("How ONBOARDS Works")
 * Real Three.js WebGL stylized cartoon character holding an interactive smartphone
 * with live CanvasTexture ONBOARDS UI synced continuously to scroll progress (forward & reverse).
 * Stages: 1. Discover -> 2. Availability -> 3. Select -> 4. Sign in -> 5. Confirm
 */
import * as THREE from '../vendor/three/three.module.js';

const STAGES = [
  {
    id: 'discover',
    num: '01',
    title: 'Discover',
    badge: 'Stage 01 • Discover',
    desc: 'Open ONBOARDS, switch between Events, Courses, and Other, and filter verified listings across 66 Ahmedabad localities.'
  },
  {
    id: 'availability',
    num: '02',
    title: 'Availability',
    badge: 'Stage 02 • Availability',
    desc: 'Inspect live batch dates, morning and evening time slots, open seat counts, duration, and transparent fees.'
  },
  {
    id: 'select',
    num: '03',
    title: 'Select',
    badge: 'Stage 03 • Select Slot',
    desc: 'Tap your preferred batch timing and seat quantity—your chosen slot stays locked while you review details.'
  },
  {
    id: 'signin',
    num: '04',
    title: 'Sign in',
    badge: 'Stage 04 • Secure Sign In',
    desc: 'Sign in or register securely with age and guardian verification before confirming—never losing your selected slot.'
  },
  {
    id: 'confirm',
    num: '05',
    title: 'Confirm',
    badge: 'Stage 05 • Confirmed',
    desc: 'Receive your instant ONBOARDS booking reference with a live status pass synced straight to your Student Portal.'
  }
];

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawPhoneScreen(ctx, W, H, progress) {
  const stageFloat = Math.max(0, Math.min(4.999, progress * 5));
  const stageIdx = Math.min(4, Math.floor(stageFloat));
  const localT = stageFloat - stageIdx;

  // Clean off-white app background
  ctx.fillStyle = '#F8FAFF';
  ctx.fillRect(0, 0, W, H);

  // Top status bar + ONBOARDS app header
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, W, 118);

  // Dynamic Island pill
  ctx.fillStyle = '#020617';
  drawRoundedRect(ctx, W / 2 - 72, 16, 144, 28, 14);
  ctx.fill();

  // ONBOARDS wordmark + Ahmedabad pill
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "DM Sans", system-ui, sans-serif';
  ctx.fillText('ONBOARDS', 34, 92);

  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  drawRoundedRect(ctx, W - 210, 62, 178, 40, 20);
  ctx.fill();
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 18px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Ahmedabad • 66', W - 190, 88);

  // Stage progress bar
  const barY = 136;
  for (let i = 0; i < 5; i++) {
    const segW = (W - 68 - 32) / 5;
    const x = 34 + i * (segW + 8);
    ctx.fillStyle = i <= stageIdx ? '#2563EB' : '#DCE4F5';
    drawRoundedRect(ctx, x, barY, segW, 8, 4);
    ctx.fill();
  }

  // Stage pill
  ctx.fillStyle = '#E0EBFF';
  drawRoundedRect(ctx, 34, 162, 270, 40, 20);
  ctx.fill();
  ctx.fillStyle = '#1D4ED8';
  ctx.font = '700 19px "DM Sans", system-ui, sans-serif';
  ctx.fillText(STAGES[stageIdx].badge, 52, 189);

  if (stageIdx === 0) {
    // STAGE 1: DISCOVER
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, 34, 224, W - 68, 66, 16);
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#64748B';
    ctx.font = '500 21px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Search Navrangpura, Courses, Events...', 56, 265);

    // 3 Top-Level Category Pills
    const cats = [
      { label: 'Courses', active: true },
      { label: 'Events', active: false },
      { label: 'Other', active: false }
    ];
    cats.forEach((c, idx) => {
      const x = 34 + idx * 168;
      ctx.fillStyle = c.active ? '#1D4ED8' : '#E2E8F0';
      drawRoundedRect(ctx, x, 312, 154, 48, 24);
      ctx.fill();
      ctx.fillStyle = c.active ? '#FFFFFF' : '#1E293B';
      ctx.font = '700 20px "DM Sans", system-ui, sans-serif';
      ctx.fillText(c.label, x + 36, 343);
    });

    // Listing Cards
    const cards = [
      { tag: 'COURSES • TUITION', title: 'Navrangpura Physics & Maths', meta: 'Navrangpura • ₹2,400 / term' },
      { tag: 'EVENTS • WORKSHOP', title: 'Robotics & AI Weekend Lab', meta: 'Vastrapur • ₹299 • Sat' },
      { tag: 'OTHER • LIBRARY', title: 'Satellite Quiet Study Hall', meta: 'Satellite • ₹900 / month' }
    ];
    cards.forEach((card, idx) => {
      const y = 386 + idx * 188 - Math.sin(localT * Math.PI) * 10;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, 34, y, W - 68, 166, 22);
      ctx.fill();
      ctx.strokeStyle = idx === 0 ? '#2563EB' : '#E2E8F0';
      ctx.lineWidth = idx === 0 ? 3 : 2;
      ctx.stroke();

      ctx.fillStyle = idx === 1 ? '#EA580C' : '#2563EB';
      ctx.font = '700 16px "DM Sans", system-ui, sans-serif';
      ctx.fillText(card.tag, 58, y + 40);

      ctx.fillStyle = '#0F172A';
      ctx.font = '700 24px "DM Sans", system-ui, sans-serif';
      ctx.fillText(card.title, 58, y + 84);

      ctx.fillStyle = '#475569';
      ctx.font = '500 19px "DM Sans", system-ui, sans-serif';
      ctx.fillText(card.meta, 58, y + 126);
    });
  } else if (stageIdx === 1) {
    // STAGE 2: AVAILABILITY
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 28px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Full-Stack & AI Studio', 34, 252);
    ctx.fillStyle = '#475569';
    ctx.font = '500 19px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Satellite, Ahmedabad • Verified Partner', 34, 286);

    // Date strip
    const dates = ['Thu 24', 'Fri 25', 'Sat 26', 'Sun 27'];
    dates.forEach((d, idx) => {
      const x = 34 + idx * 124;
      const active = idx === 2;
      ctx.fillStyle = active ? '#1D4ED8' : '#FFFFFF';
      drawRoundedRect(ctx, x, 316, 112, 86, 18);
      ctx.fill();
      ctx.strokeStyle = active ? '#1D4ED8' : '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = active ? '#FFFFFF' : '#0F172A';
      ctx.font = '700 20px "DM Sans", system-ui, sans-serif';
      ctx.fillText(d, x + 22, 368);
    });

    // Live slots card
    const slots = [
      { name: 'Morning Batch A', time: '08:00 AM – 10:00 AM', seats: '6 seats open', fee: '₹0 Free Demo' },
      { name: 'Afternoon Lab', time: '02:00 PM – 04:00 PM', seats: '11 seats open', fee: '₹0 Free Demo' },
      { name: 'Evening Batch B', time: '05:30 PM – 07:30 PM', seats: '4 seats open', fee: '₹0 Free Demo' }
    ];
    slots.forEach((s, idx) => {
      const y = 432 + idx * 168;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, 34, y, W - 68, 144, 20);
      ctx.fill();
      ctx.strokeStyle = '#DCE4F5';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 23px "DM Sans", system-ui, sans-serif';
      ctx.fillText(s.name, 58, y + 48);
      ctx.fillStyle = '#475569';
      ctx.font = '500 19px "DM Sans", system-ui, sans-serif';
      ctx.fillText(s.time, 58, y + 86);
      ctx.fillStyle = '#15803D';
      ctx.font = '700 18px "DM Sans", system-ui, sans-serif';
      ctx.fillText(s.seats, 58, y + 122);
      ctx.fillStyle = '#1D4ED8';
      ctx.fillText(s.fee, W - 200, y + 122);
    });
  } else if (stageIdx === 2) {
    // STAGE 3: SELECT SLOT & SEAT
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 28px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Choose Your Seat', 34, 252);

    // Highlighted Selected Slot
    ctx.fillStyle = '#EEF4FF';
    drawRoundedRect(ctx, 34, 286, W - 68, 178, 22);
    ctx.fill();
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#1D4ED8';
    ctx.font = '700 18px "DM Sans", system-ui, sans-serif';
    ctx.fillText('SELECTED SLOT', 58, 326);
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 26px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Morning Batch A • Sat 26', 58, 372);
    ctx.fillStyle = '#334155';
    ctx.font = '500 20px "DM Sans", system-ui, sans-serif';
    ctx.fillText('08:00 AM – 10:00 AM • Satellite', 58, 412);
    ctx.fillStyle = '#15803D';
    ctx.font = '700 19px "DM Sans", system-ui, sans-serif';
    ctx.fillText('6 seats available', 58, 444);

    // Seat quantity selector
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, 34, 492, W - 68, 128, 22);
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 22px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Seats to Reserve', 58, 546);
    ctx.fillStyle = '#475569';
    ctx.font = '500 18px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Demo Pass • ₹0 payable now', 58, 584);

    ctx.fillStyle = '#1D4ED8';
    drawRoundedRect(ctx, W - 150, 524, 92, 60, 16);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 26px "DM Sans", system-ui, sans-serif';
    ctx.fillText('1', W - 112, 563);

    // Tap ripple ring
    const pulse = 18 + Math.sin(localT * Math.PI * 2) * 8;
    ctx.strokeStyle = 'rgba(37,99,235,0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(W / 2, 760, pulse + 16, 0, Math.PI * 2);
    ctx.stroke();

    // Continue button
    ctx.fillStyle = '#1D4ED8';
    drawRoundedRect(ctx, 34, 720, W - 68, 84, 22);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 24px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Continue to Book →', 166, 771);
  } else if (stageIdx === 3) {
    // STAGE 4: SECURE SIGN IN
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, 34, 232, W - 68, 576, 26);
    ctx.fill();
    ctx.strokeStyle = '#DCE4F5';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#1D4ED8';
    ctx.font = '700 18px "DM Sans", system-ui, sans-serif';
    ctx.fillText('SECURE ACCOUNT CHECK', 62, 282);
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 30px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Sign in to confirm', 62, 326);
    ctx.fillStyle = '#475569';
    ctx.font = '500 19px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Your Sat 26 slot stays reserved.', 62, 362);

    // Email & Password fields
    ctx.fillStyle = '#F1F5F9';
    drawRoundedRect(ctx, 62, 396, W - 124, 68, 16);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.font = '500 20px "DM Sans", system-ui, sans-serif';
    ctx.fillText('aarav.patel@example.com', 84, 438);

    ctx.fillStyle = '#F1F5F9';
    drawRoundedRect(ctx, 62, 484, W - 124, 68, 16);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.fillText('••••••••••••', 84, 528);

    // Age/Guardian safety pill
    ctx.fillStyle = '#ECFDF5';
    drawRoundedRect(ctx, 62, 574, W - 124, 64, 16);
    ctx.fill();
    ctx.fillStyle = '#047857';
    ctx.font = '600 18px "DM Sans", system-ui, sans-serif';
    ctx.fillText('✓ Verified Student • Guardian-Safe', 86, 613);

    // Submit CTA
    ctx.fillStyle = '#1D4ED8';
    drawRoundedRect(ctx, 62, 672, W - 124, 80, 20);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 23px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Verify & Confirm Seat', 152, 720);
  } else {
    // STAGE 5: CONFIRM + ANIMATED CHECKMARK
    const checkProgress = Math.min(1, localT * 1.65 + 0.15);

    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, 34, 232, W - 68, 610, 28);
    ctx.fill();
    ctx.strokeStyle = '#BBF7D0';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Animated green checkmark circle
    const cx = W / 2;
    const cy = 354;
    ctx.fillStyle = '#DCFCE7';
    ctx.beginPath();
    ctx.arc(cx, cy, 68, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#16A34A';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 56, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * checkProgress);
    ctx.stroke();

    // Animated checkmark stroke
    ctx.beginPath();
    const p1 = Math.min(1, checkProgress * 2);
    const p2 = Math.max(0, (checkProgress - 0.5) * 2);
    ctx.moveTo(cx - 24, cy + 2);
    ctx.lineTo(cx - 24 + 18 * p1, cy + 2 + 18 * p1);
    if (p2 > 0) {
      ctx.lineTo(cx - 6 + 34 * p2, cy + 20 - 38 * p2);
    }
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 32px "DM Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Booking Confirmed!', cx, 474);
    ctx.fillStyle = '#15803D';
    ctx.font = '700 20px "DM Sans", system-ui, sans-serif';
    ctx.fillText('REF #ONB-2026-4812', cx, 514);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#F8FAFC';
    drawRoundedRect(ctx, 62, 548, W - 124, 174, 18);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 22px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Full-Stack & AI Studio', 86, 594);
    ctx.fillStyle = '#475569';
    ctx.font = '500 19px "DM Sans", system-ui, sans-serif';
    ctx.fillText('Sat 26 • 08:00 AM • Satellite', 86, 634);
    ctx.fillText('1 Seat Reserved • Saved to Portal', 86, 672);

    ctx.fillStyle = '#0F172A';
    drawRoundedRect(ctx, 62, 746, W - 124, 68, 18);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px "DM Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Illustrative Demo • Open Student Portal', cx, 787);
    ctx.textAlign = 'left';
  }
}

function initStory3D() {
  const section = document.getElementById('ob-fx-wave-section');
  const canvas = document.getElementById('ob-story-3d-canvas');
  if (!section || !canvas) return;

  const stepBtns = Array.from(section.querySelectorAll('[data-story-step]'));
  const badgeEl = document.getElementById('ob-story-stage-badge');
  const titleEl = document.getElementById('ob-story-stage-title');
  const descEl = document.getElementById('ob-story-stage-desc');
  const progressBar = document.getElementById('ob-story-progress-fill');
  const fallbackEl = document.getElementById('ob-story-fallback');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;

  let activeStep = 0;
  function updateCopy(stepIdx, progress) {
    if (stepIdx !== activeStep || !badgeEl.dataset.init) {
      activeStep = stepIdx;
      badgeEl.dataset.init = '1';
      const st = STAGES[stepIdx];
      if (badgeEl) badgeEl.textContent = st.badge;
      if (titleEl) titleEl.textContent = st.title;
      if (descEl) descEl.textContent = st.desc;
      stepBtns.forEach((b, i) => {
        const isCurrent = i === stepIdx;
        b.classList.toggle('is-active', isCurrent);
        b.setAttribute('aria-current', isCurrent ? 'step' : 'false');
      });
    }
    if (progressBar) {
      progressBar.style.width = `${Math.max(4, Math.min(100, progress * 100)).toFixed(1)}%`;
    }
  }

  // Clickable stage buttons scroll smoothly to that stage (or switch directly on reduced motion)
  let manualTargetProgress = null;
  stepBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      const targetP = (idx + 0.35) / 5;
      if (reducedMotion || isMobile) {
        manualTargetProgress = targetP;
        updateCopy(idx, targetP);
        if (renderOnce) renderOnce(targetP);
        return;
      }
      const rect = section.getBoundingClientRect();
      const scrollRange = Math.max(1, section.offsetHeight - window.innerHeight);
      const topY = window.scrollY + rect.top;
      window.scrollTo({ top: topY + scrollRange * targetP, behavior: 'smooth' });
    });
  });

  // WebGL setup
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
  } catch {
    canvas.hidden = true;
    if (fallbackEl) fallbackEl.hidden = false;
    updateCopy(0, 0.1);
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0.25, 0.65, 5.4);

  // Soft studio lighting
  scene.add(new THREE.AmbientLight(0xdbeafe, 1.15));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
  keyLight.position.set(3.2, 4.8, 4.5);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.95);
  rimLight.position.set(-3.5, 2.2, -2.5);
  scene.add(rimLight);
  const warmFill = new THREE.PointLight(0xffedd5, 0.75, 12);
  warmFill.position.set(-1.6, 0.4, 3.0);
  scene.add(warmFill);

  // Stage pedestal ring
  const root = new THREE.Group();
  scene.add(root);

  const ringGeo = new THREE.TorusGeometry(1.65, 0.032, 16, 72);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.4
  });
  const orbitRing = new THREE.Mesh(ringGeo, ringMat);
  orbitRing.rotation.x = Math.PI / 2;
  orbitRing.position.y = -1.25;
  root.add(orbitRing);

  // Stylized 3D Cartoon Student Character
  const character = new THREE.Group();
  character.position.set(-0.62, -0.35, -0.25);
  root.add(character);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6ad82, roughness: 0.55, metalness: 0.02 });
  const hoodieMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.52, metalness: 0.05 });
  const hoodieAccentMat = new THREE.MeshStandardMaterial({ color: 0xeff6ff, roughness: 0.45 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.65 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });

  // Torso (rounded capsule hoodie)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.58, 12, 24), hoodieMat);
  torso.position.set(0, -0.22, 0);
  character.add(torso);

  // Hoodie collar ring
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.085, 12, 28), hoodieAccentMat);
  collar.rotation.x = Math.PI / 2.2;
  collar.position.set(0, 0.33, 0.04);
  character.add(collar);

  // Head group (animated tilt & nod)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0.04);
  character.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 28), skinMat);
  headGroup.add(head);

  // Stylized hair cap + swoosh
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.445, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.position.set(0, 0.04, -0.02);
  hairCap.rotation.x = -0.18;
  headGroup.add(hairCap);

  const hairFront = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.26, 8, 14), hairMat);
  hairFront.position.set(-0.08, 0.34, 0.24);
  hairFront.rotation.z = 1.25;
  hairFront.rotation.y = 0.25;
  headGroup.add(hairFront);

  // Ears
  [-0.41, 0.41].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), skinMat);
    ear.position.set(ex, -0.02, 0);
    headGroup.add(ear);
  });

  // Expressive eyes + glasses frames
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.5 });
  [-0.145, 0.145].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 16), eyeWhiteMat);
    eye.position.set(ex, 0.05, 0.36);
    headGroup.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), pupilMat);
    pupil.position.set(ex + 0.015, 0.04, 0.415);
    headGroup.add(pupil);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.014, 10, 24), glassMat);
    frame.position.set(ex, 0.05, 0.41);
    headGroup.add(frame);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.018), glassMat);
  bridge.position.set(0, 0.06, 0.415);
  headGroup.add(bridge);

  // Friendly smile arc
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.095, 0.016, 10, 20, Math.PI * 0.78),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.4 })
  );
  smile.position.set(0, -0.1, 0.38);
  smile.rotation.z = Math.PI + 0.34;
  headGroup.add(smile);

  // Left arm cradling the smartphone
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.54, 8, 16), hoodieMat);
  leftArm.position.set(-0.42, -0.04, 0.32);
  leftArm.rotation.set(1.05, 0.15, 0.35);
  character.add(leftArm);

  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), skinMat);
  leftHand.position.set(-0.18, -0.05, 0.66);
  character.add(leftHand);

  // Right arm + tapping hand group (animated across scroll stages!)
  const rightArmGroup = new THREE.Group();
  rightArmGroup.position.set(0.45, 0.15, 0.12);
  character.add(rightArmGroup);

  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.56, 8, 16), hoodieMat);
  rightArm.position.set(0.05, -0.18, 0.28);
  rightArm.rotation.set(1.12, -0.25, -0.35);
  rightArmGroup.add(rightArm);

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 16), skinMat);
  rightHand.position.set(0.14, -0.24, 0.66);
  rightArmGroup.add(rightHand);

  const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.13, 8, 12), skinMat);
  finger.position.set(0.22, -0.22, 0.78);
  finger.rotation.set(1.35, 0.35, -0.3);
  rightArmGroup.add(finger);

  // 3D Smartphone held in foreground with crisp live ONBOARDS CanvasTexture
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(0.74, 0.02, 0.72);
  root.add(phoneGroup);

  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 2.24, 0.11),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.22, metalness: 0.72 })
  );
  phoneGroup.add(phoneBody);

  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 560;
  screenCanvas.height = 1040;
  const screenCtx = screenCanvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = 4;

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.08, 2.08),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  screenMesh.position.z = 0.058;
  phoneGroup.add(screenMesh);

  // Subtle floating accent orbs around stage
  const orbMat = new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x2563eb, emissiveIntensity: 0.4, roughness: 0.2 });
  const orbs = [
    { pos: [-1.5, 0.95, -0.6], r: 0.09 },
    { pos: [1.65, 0.85, -0.5], r: 0.11 },
    { pos: [1.55, -0.75, 0.1], r: 0.075 }
  ].map((cfg) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(cfg.r, 16, 16), orbMat);
    m.position.set(...cfg.pos);
    root.add(m);
    return { mesh: m, baseY: cfg.pos[1] };
  });

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width));
    const h = Math.max(320, Math.round(rect.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  let targetP = 0;
  let currentP = 0;
  let lastDrawnStageKey = '';
  let isVisible = true;
  let rafId = 0;

  function computeScrollProgress() {
    if (manualTargetProgress !== null && (reducedMotion || isMobile)) {
      return manualTargetProgress;
    }
    const rect = section.getBoundingClientRect();
    const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
    if (isMobile) {
      const p = (window.innerHeight * 0.72 - rect.top) / (rect.height + window.innerHeight * 0.35);
      return Math.max(0, Math.min(1, p));
    }
    return Math.max(0, Math.min(1, -rect.top / scrollable));
  }

  function applyScenePose(p, timeSec) {
    const stageIdx = Math.min(4, Math.floor(p * 4.999));
    updateCopy(stageIdx, p);

    // Smooth camera arc across the 5 stages (forward & reverse continuous)
    camera.position.x = 0.28 - Math.sin(p * Math.PI) * 0.35;
    camera.position.y = 0.58 - p * 0.18;
    camera.position.z = isMobile ? 5.95 - Math.sin(p * Math.PI) * 0.35 : 5.15 - Math.sin(p * Math.PI) * 0.45;
    camera.lookAt(0.14, 0.02, 0.15);

    // Character head looks attentively at phone & nods gently on Sign in / Confirm
    headGroup.rotation.y = 0.34 + Math.sin(p * Math.PI * 2) * 0.08;
    headGroup.rotation.x = 0.12 - (stageIdx === 4 ? 0.14 : 0) + Math.sin(timeSec * 1.4) * 0.025;
    character.rotation.y = 0.24 - p * 0.14;

    // Right hand tap gesture peaks during Select (stage 2) & Sign in (stage 3)
    const tapWave = Math.sin(p * Math.PI * 5);
    rightArmGroup.rotation.x = -0.15 - Math.max(0, tapWave) * 0.22;
    rightArmGroup.rotation.y = -0.08 + tapWave * 0.12;

    // Phone gently tilts toward viewer for readability
    phoneGroup.rotation.y = -0.26 + p * 0.22;
    phoneGroup.rotation.x = 0.06 - Math.sin(p * Math.PI) * 0.05;
    phoneGroup.position.y = 0.02 + Math.sin(timeSec * 1.6) * 0.035;

    orbitRing.rotation.z = p * Math.PI * 1.4;
    orbs.forEach((o, i) => {
      o.mesh.position.y = o.baseY + Math.sin(timeSec * 1.2 + i * 2.1) * 0.08;
    });

    // Redraw phone screen CanvasTexture whenever progress shifts visibly
    const key = `${stageIdx}_${Math.round(p * 100)}`;
    if (key !== lastDrawnStageKey) {
      lastDrawnStageKey = key;
      drawPhoneScreen(screenCtx, screenCanvas.width, screenCanvas.height, p);
      screenTex.needsUpdate = true;
    }
  }

  function renderOnce(p) {
    applyScenePose(p, 0);
    renderer.render(scene, camera);
  }

  if (reducedMotion) {
    renderOnce(0.08);
    return;
  }

  const io = new IntersectionObserver((entries) => {
    isVisible = Boolean(entries[0]?.isIntersecting);
    if (isVisible && !rafId) loop();
  }, { rootMargin: '180px 0px' });
  io.observe(section);

  function onScrollWake() {
    const rect = section.getBoundingClientRect();
    const nearView = rect.bottom > -180 && rect.top < window.innerHeight + 180;
    if (nearView) {
      isVisible = true;
      targetP = computeScrollProgress();
      if (!rafId) loop();
    }
  }
  window.addEventListener('scroll', onScrollWake, { passive: true });

  function loop() {
    if (!isVisible) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(loop);
    targetP = computeScrollProgress();
    const delta = targetP - currentP;
    const ease = Math.abs(delta) > 0.22 ? 0.34 : 0.16;
    currentP += delta * ease;
    if (Math.abs(targetP - currentP) < 0.001) currentP = targetP;
    applyScenePose(currentP, performance.now() * 0.001);
    renderer.render(scene, camera);
  }
  loop();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initStory3D, { once: true });
} else {
  initStory3D();
}
