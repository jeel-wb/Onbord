/**
 * ONBOARDS — Forest & Mint Interactive Motion Suite (public/js/forest-motion-suite.js)
 * Coherent, GPU-budget-aware interactive modules:
 *  1. Hero Cursor-Reactive Liquid-Distorted Image Reveal Trail
 *  2. Venom Button Magnetic Ink-Fill
 *  3. "How ONBOARDS Works" 5-Chapter Scroll-Scrubbed Film + Tracked ONBOARDS UI HUD
 *  4. "Start With Your Area" Pinned Scroll-Scrubbed Video Zoom
 *  5. Single Pinned Scroll-Opening Cinematic Reveal + Manual Scrubber
 *  6. Restrained Particle Portrait (Original Ahmedabad Arch & Learner Silhouette)
 *  7. Image Accordion (Education & Events Subcategories)
 *  8. Scroll-Linked 3D Spiral Gallery
 *  9. "Pinned From Local Classrooms" Seamless Auto-Scroll Marquee
 */
(function (global) {
  'use strict';

  const doc = global.document;
  const reducedMotion = () =>
    Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
    doc.documentElement.classList.contains('reduce-motion');

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  /* 1. Hero Cursor-Reactive Image Trail with Liquid Distortion */
  function initHeroCursorTrail() {
    const hero = doc.querySelector('section.hero');
    const layer = doc.getElementById('ob-hero-trail-layer');
    if (!hero || !layer || reducedMotion() || layer.dataset.init === '1') return;
    layer.dataset.init = '1';

    const images = [
      'assets/images/forest-education-studio.webp',
      'assets/images/forest-events-workshop.webp',
      'assets/images/hero-campus.webp',
      'assets/images/learning-studio.webp',
      'assets/images/stream-tuition.webp',
      'assets/images/stream-course.webp'
    ];
    let imgIdx = 0;
    let lastX = -999;
    let lastY = -999;
    let lastTime = 0;

    function spawnCard(x, y, vx, vy) {
      const card = doc.createElement('div');
      card.className = 'ob-trail-card';
      const img = doc.createElement('img');
      img.src = images[imgIdx % images.length];
      img.alt = '';
      img.decoding = 'async';
      imgIdx++;
      card.appendChild(img);

      const rot = clamp(vx * 0.16, -9, 9);
      card.style.left = `${x - 84}px`;
      card.style.top = `${y - 62}px`;
      card.style.transform = `translate3d(0, 0, 0) scale(0.78) rotate(${rot.toFixed(1)}deg)`;
      layer.appendChild(card);

      requestAnimationFrame(() => {
        card.style.transition = 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1), opacity 620ms ease';
        card.style.opacity = '0.88';
        card.style.transform = `translate3d(${(vx * 0.35).toFixed(1)}px, ${(vy * 0.25 - 12).toFixed(1)}px, 0) scale(1) rotate(${(rot * 1.15).toFixed(1)}deg)`;
      });

      setTimeout(() => {
        card.style.transition = 'transform 560ms ease, opacity 560ms ease';
        card.style.opacity = '0';
        card.style.transform = `translate3d(${(vx * 0.55).toFixed(1)}px, ${(vy * 0.4 + 26).toFixed(1)}px, 0) scale(0.86) rotate(${(rot * 1.4).toFixed(1)}deg)`;
        setTimeout(() => card.remove(), 600);
      }, 680);

      while (layer.children.length > 7) {
        layer.firstElementChild.remove();
      }
    }

    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      const r = hero.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const dx = x - lastX;
      const dy = y - lastY;
      if (Math.hypot(dx, dy) < 86 || now - lastTime < 95) return;
      lastX = x;
      lastY = y;
      lastTime = now;
      spawnCard(x, y, clamp(dx, -60, 60), clamp(dy, -60, 60));
    }, { passive: true });
  }

  /* 2. Venom Button Magnetic Ink-Fill */
  function initVenomButtons() {
    doc.querySelectorAll('.ob-venom-btn').forEach((btn) => {
      if (btn.dataset.venomInit === '1') return;
      btn.dataset.venomInit = '1';
      btn.addEventListener('pointerenter', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--vx', `${(e.clientX - r.left).toFixed(1)}px`);
        btn.style.setProperty('--vy', `${(e.clientY - r.top).toFixed(1)}px`);
      });
    });
  }

  /* Helper: reliable RAF-throttled video scrubbing */
  function createVideoScrubber(videoEl) {
    let targetRatio = 0;
    let raf = 0;
    let ready = false;

    const seekNow = () => {
      raf = 0;
      if (!videoEl || !ready || !videoEl.duration || !isFinite(videoEl.duration)) return;
      const desired = clamp(targetRatio, 0, 0.995) * videoEl.duration;
      if (Math.abs((videoEl.currentTime || 0) - desired) > 0.03) {
        try { videoEl.currentTime = desired; } catch (_) {}
      }
    };

    if (videoEl) {
      const markReady = () => {
        ready = true;
        seekNow();
      };
      if (videoEl.readyState >= 1) ready = true;
      videoEl.addEventListener('loadedmetadata', markReady, { once: true });
      videoEl.addEventListener('canplay', markReady, { once: true });
    }

    return {
      setProgress(ratio) {
        targetRatio = clamp(ratio, 0, 1);
        if (videoEl) videoEl.dataset.scrubProgress = targetRatio.toFixed(3);
        if (!raf) raf = requestAnimationFrame(seekNow);
      }
    };
  }

  /* 3. "How ONBOARDS Works" — 5-Chapter Scroll-Scrubbed Film */
  function initHowItWorksFilm() {
    const section = doc.getElementById('ob-fx-wave-section');
    const video = doc.getElementById('ob-story-film-video');
    if (!section || !video || section.dataset.filmInit === '1') return;
    section.dataset.filmInit = '1';

    const chapters = [
      {
        badge: 'Chapter 01 • Discover',
        title: 'Discover Education & Events Near You',
        desc: 'Open ONBOARDS, filter across 66 Ahmedabad localities, and browse verified Education programs and live Events.',
        hudStep: '01 / 05 • DISCOVER',
        hudTitle: 'Navrangpura • Education & Events',
        hudMeta: 'Full-Stack & AI Studio • Robotics Workshop • Quiet Library Desks',
        hudPill: 'Explore Verified Listings'
      },
      {
        badge: 'Chapter 02 • Availability',
        title: 'Check Live Dates, Slots & Remaining Seats',
        desc: 'Inspect transparent term fees, timings, instructor profiles, and real-time open seat counts before choosing.',
        hudStep: '02 / 05 • AVAILABILITY',
        hudTitle: 'Full-Stack & AI Studio • Navrangpura',
        hudMeta: 'Sat 10:00 AM Demo (8 seats left) • Evening Batch (12 seats left)',
        hudPill: 'Live Seat Count Synced'
      },
      {
        badge: 'Chapter 03 • Select',
        title: 'Select Your Preferred Slot & Quantity',
        desc: 'Pick the exact batch, demo class, workshop, or reading desk and review your chosen seat summary.',
        hudStep: '03 / 05 • SELECT SLOT',
        hudTitle: 'Selected: Sat 10:00 AM Demo',
        hudMeta: '1 Student Seat • ₹0 Free Demo • Instant Hold Ready',
        hudPill: 'Continue to Sign-In →'
      },
      {
        badge: 'Chapter 04 • Sign In',
        title: 'Secure Student Sign-In & Guardian Check',
        desc: 'Sign in or verify guardian consent if under 18—your selected slot remains safely preserved throughout.',
        hudStep: '04 / 05 • SECURE SIGN-IN',
        hudTitle: 'Verified Student Account',
        hudMeta: 'Illustrative demo only • Server-side auth & age consent gate',
        hudPill: 'Verify & Confirm Seat'
      },
      {
        badge: 'Chapter 05 • Confirm',
        title: 'Instant Confirmation & Live Pass',
        desc: 'Receive your ONBOARDS booking reference immediately and track live institute confirmation in your Student Portal.',
        hudStep: '05 / 05 • CONFIRMED ✓',
        hudTitle: 'Booking Confirmed • #ONB-DEMO-2026',
        hudMeta: 'Sat 10:00 AM • Navrangpura • Saved to Student Portal',
        hudPill: '✓ Seat Pass Ready'
      }
    ];

    const badgeEl = doc.getElementById('ob-film-badge');
    const titleEl = doc.getElementById('ob-film-title');
    const descEl = doc.getElementById('ob-film-desc');
    const fillEl = doc.getElementById('ob-film-progress-fill');
    const hudStepEl = doc.getElementById('ob-hud-step');
    const hudTitleEl = doc.getElementById('ob-hud-title');
    const hudMetaEl = doc.getElementById('ob-hud-meta');
    const hudPillEl = doc.getElementById('ob-hud-pill');
    const btns = Array.from(section.querySelectorAll('[data-film-chapter]'));

    const scrubber = createVideoScrubber(video);
    let activeIdx = -1;
    let manualLockUntil = 0;

    function applyChapter(idx, progress, fromUser) {
      const clampedIdx = clamp(idx, 0, chapters.length - 1);
      if (fromUser) manualLockUntil = Date.now() + 2200;

      if (clampedIdx !== activeIdx) {
        activeIdx = clampedIdx;
        const c = chapters[clampedIdx];
        if (badgeEl) badgeEl.textContent = c.badge;
        if (titleEl) titleEl.textContent = c.title;
        if (descEl) descEl.textContent = c.desc;
        if (hudStepEl) hudStepEl.textContent = c.hudStep;
        if (hudTitleEl) hudTitleEl.textContent = c.hudTitle;
        if (hudMetaEl) hudMetaEl.textContent = c.hudMeta;
        if (hudPillEl) hudPillEl.textContent = c.hudPill;
        const hudCard = section.querySelector('.ob-film-hud-card');
        if (hudCard && !reducedMotion()) {
          hudCard.classList.remove('is-chapter-swap');
          void hudCard.offsetWidth;
          hudCard.classList.add('is-chapter-swap');
        }
        btns.forEach((b, i) => {
          const on = i === clampedIdx;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-current', on ? 'step' : 'false');
        });
      }

      const p = typeof progress === 'number' ? clamp(progress, 0, 1) : clampedIdx / (chapters.length - 1);
      if (fillEl) fillEl.style.width = `${Math.max(8, p * 100).toFixed(1)}%`;
      scrubber.setProgress(p);
      if (!reducedMotion()) {
        video.style.transform = `scale(${(1 + p * 0.055).toFixed(3)})`;
      }
      section.dataset.filmChapter = String(clampedIdx);
      section.dataset.filmProgress = p.toFixed(3);
    }

    btns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        const targetP = idx / (chapters.length - 1);
        applyChapter(idx, targetP, true);
      });
    });

    if (!reducedMotion()) {
      let raf = 0;
      let targetP = 0;
      let smoothP = 0;
      const computeTarget = () => {
        const r = section.getBoundingClientRect();
        const vh = global.innerHeight || 800;
        if (r.bottom < -120 || r.top > vh + 120) return null;
        const scrollable = section.offsetHeight - vh;
        return scrollable > 120 && global.innerWidth >= 820
          ? clamp(-r.top / scrollable, 0, 1)
          : clamp((vh * 0.7 - r.top) / (r.height + vh * 0.2), 0, 1);
      };
      const tickSmooth = () => {
        raf = 0;
        if (Date.now() < manualLockUntil) return;
        const diff = targetP - smoothP;
        if (Math.abs(diff) > 0.012) {
          smoothP += diff * 0.45;
          raf = requestAnimationFrame(tickSmooth);
        } else {
          smoothP = targetP;
        }
        const idx = Math.min(chapters.length - 1, Math.floor(smoothP * 4.999));
        applyChapter(idx, smoothP, false);
      };
      global.addEventListener('scroll', () => {
        if (Date.now() < manualLockUntil) return;
        const next = computeTarget();
        if (next === null) return;
        targetP = next;
        if (!raf) raf = requestAnimationFrame(tickSmooth);
      }, { passive: true });
    }

    applyChapter(0, 0, false);
  }

  /* 4. "Start With Your Area" Pinned Scroll-Scrubbed Video Zoom */
  function initAreaVideoZoom() {
    const runway = doc.getElementById('ob-area-zoom-runway');
    const frame = doc.getElementById('ob-area-zoom-frame');
    const video = doc.getElementById('ob-area-zoom-video');
    if (!runway || !frame || !video || runway.dataset.zoomInit === '1') return;
    runway.dataset.zoomInit = '1';

    const scrubber = createVideoScrubber(video);

    function applyZoom(p) {
      const ratio = clamp(p, 0, 1);
      scrubber.setProgress(ratio);
      if (!reducedMotion() && global.innerWidth >= 820) {
        const vInset = (1 - ratio) * 12;
        const hInset = (1 - ratio) * 16;
        const rad = Math.round((1 - ratio) * 24 + 8);
        frame.style.clipPath = `inset(${vInset.toFixed(1)}% ${hInset.toFixed(1)}% ${vInset.toFixed(1)}% ${hInset.toFixed(1)}% round ${rad}px)`;
      } else {
        frame.style.clipPath = 'none';
      }
      runway.dataset.zoomProgress = ratio.toFixed(3);
    }

    if (!reducedMotion()) {
      let raf = 0;
      const syncZoom = () => {
        raf = 0;
        const r = runway.getBoundingClientRect();
        const vh = global.innerHeight || 800;
        if (r.bottom < -120 || r.top > vh + 120) return;
        const scrollable = Math.max(1, runway.offsetHeight - vh);
        const p = clamp(-r.top / scrollable, 0, 1);
        applyZoom(p);
      };
      global.addEventListener('scroll', () => {
        if (!raf) raf = requestAnimationFrame(syncZoom);
      }, { passive: true });
    }

    applyZoom(reducedMotion() ? 1 : 0);
  }

  /* 5. Comparison Replacement — Single Pinned Scroll-Opening Cinematic Reveal + Manual Scrubber */
  function initCinematicMaskReveal() {
    const section = doc.getElementById('ob-fx-compare');
    const panel = doc.getElementById('ob-fx-compare-stage');
    const maskLayer = doc.getElementById('ob-reveal-mask-layer');
    const handle = doc.getElementById('ob-fx-compare-handle');
    const headlineEl = doc.getElementById('ob-reveal-stage-title');
    if (!section || !panel || !maskLayer || !handle || section.dataset.revealInit === '1') return;
    section.dataset.revealInit = '1';

    let ratio = 0.25;
    let dragging = false;
    let pointerId = null;
    let manualLockUntil = 0;

    function applyReveal(r, isManual) {
      ratio = clamp(r, 0.06, 0.96);
      if (isManual) manualLockUntil = Date.now() + 2600;
      const pct = ratio * 100;

      if (!reducedMotion()) {
        const vPad = (1 - ratio) * 18;
        const hPad = (1 - ratio) * 24;
        const rad = Math.round((1 - ratio) * 22 + 6);
        maskLayer.style.clipPath = `inset(${vPad.toFixed(1)}% ${hPad.toFixed(1)}% ${vPad.toFixed(1)}% ${hPad.toFixed(1)}% round ${rad}px)`;
      } else {
        maskLayer.style.clipPath = 'none';
      }

      handle.style.left = `${pct.toFixed(1)}%`;
      handle.setAttribute('aria-valuenow', String(Math.round(pct)));
      section.dataset.revealProgress = ratio.toFixed(3);

      if (headlineEl) {
        if (ratio < 0.38) headlineEl.textContent = 'From scattered flyers to one verified local map';
        else if (ratio < 0.72) headlineEl.textContent = 'Compare fees, timings & open seats at a glance';
        else headlineEl.textContent = '66 Ahmedabad localities • Education & Events unified';
      }
    }

    const ratioFromX = (clientX) => {
      const rect = panel.getBoundingClientRect();
      return rect.width ? (clientX - rect.left) / rect.width : ratio;
    };

    panel.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dragging = true;
      panel.classList.add('is-dragging');
      pointerId = e.pointerId;
      if (typeof panel.setPointerCapture === 'function' && pointerId != null) {
        try { panel.setPointerCapture(pointerId); } catch (_) {}
      }
      applyReveal(ratioFromX(e.clientX), true);
    });
    panel.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      if (pointerId !== null && e.pointerId !== undefined && e.pointerId !== pointerId) return;
      applyReveal(ratioFromX(e.clientX), true);
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      panel.classList.remove('is-dragging');
      if (pointerId !== null && typeof panel.releasePointerCapture === 'function') {
        try { panel.releasePointerCapture(pointerId); } catch (_) {}
      }
      pointerId = null;
      manualLockUntil = Date.now() + 2600;
    };
    panel.addEventListener('pointerup', endDrag);
    panel.addEventListener('pointercancel', endDrag);
    global.addEventListener('pointerup', endDrag);

    handle.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); applyReveal(ratio + 0.08, true); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); applyReveal(ratio - 0.08, true); }
      else if (e.key === 'Home') { e.preventDefault(); applyReveal(0.06, true); }
      else if (e.key === 'End') { e.preventDefault(); applyReveal(0.96, true); }
    });

    if (!reducedMotion()) {
      let raf = 0;
      const syncScroll = () => {
        raf = 0;
        if (dragging || Date.now() < manualLockUntil) return;
        const r = section.getBoundingClientRect();
        const vh = global.innerHeight || 800;
        if (r.bottom < -80 || r.top > vh + 80) return;
        const scrollable = Math.max(1, section.offsetHeight - vh);
        const p = clamp(-r.top / scrollable, 0, 1);
        applyReveal(0.14 + p * 0.82, false);
      };
      global.addEventListener('scroll', () => {
        if (!dragging && Date.now() >= manualLockUntil && !raf) raf = requestAnimationFrame(syncScroll);
      }, { passive: true });
    }

    applyReveal(reducedMotion() ? 0.96 : 0.22, false);
  }

  /* 6. Restrained Particle Portrait (Original Ahmedabad Campus Arch & Learner Silhouette) */
  function initParticlePortrait() {
    const canvas = doc.getElementById('ob-particle-portrait-canvas');
    if (!canvas || canvas.dataset.init === '1') return;
    canvas.dataset.init = '1';
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const points = [];
    // Construct stylized geometric arch + learner silhouette points
    for (let a = Math.PI; a <= Math.PI * 2; a += 0.14) {
      points.push({ tx: W * 0.5 + Math.cos(a) * 44, ty: H * 0.58 + Math.sin(a) * 42 });
    }
    for (let y = H * 0.58; y < H * 0.90; y += 6) {
      points.push({ tx: W * 0.5 - 44, ty: y });
      points.push({ tx: W * 0.5 + 44, ty: y });
    }
    // Stylized head & shoulders silhouette inside arch
    for (let a = 0; a < Math.PI * 2; a += 0.35) {
      points.push({ tx: W * 0.5 + Math.cos(a) * 11, ty: H * 0.46 + Math.sin(a) * 11 });
    }
    for (let a = Math.PI; a <= Math.PI * 2; a += 0.22) {
      points.push({ tx: W * 0.5 + Math.cos(a) * 23, ty: H * 0.86 + Math.sin(a) * 18 });
    }

    const particles = points.map((pt, i) => ({
      tx: pt.tx,
      ty: pt.ty,
      x: pt.tx + (Math.sin(i * 1.9) * 32),
      y: pt.ty + (Math.cos(i * 2.3) * 24),
      phase: i * 0.37
    }));

    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const drift = reducedMotion() ? 0 : Math.sin(t * 0.0018 + p.phase) * 2.2;
        p.x += (p.tx + drift - p.x) * 0.12;
        p.y += (p.ty + drift * 0.6 - p.y) * 0.12;
        ctx.fillStyle = i % 3 === 0 ? '#DAF1DE' : '#8EB69B';
        ctx.beginPath();
        ctx.arc(p.x, p.y, i % 4 === 0 ? 1.8 : 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (reducedMotion()) {
      draw(0);
      return;
    }

    let visible = false;
    let raf = 0;
    const io = new IntersectionObserver((entries) => {
      visible = Boolean(entries[0]?.isIntersecting);
      if (visible && !raf) tick(performance.now());
    }, { rootMargin: '80px 0px' });
    io.observe(canvas);

    function tick(now) {
      if (!visible) { raf = 0; return; }
      raf = requestAnimationFrame(tick);
      draw(now);
    }
  }

  /* 7. Image Accordion */
  function initImageAccordion() {
    const items = Array.from(doc.querySelectorAll('.ob-img-accordion .ob-acc-item'));
    if (!items.length) return;
    items.forEach((item) => {
      const activate = () => {
        items.forEach((el) => el.classList.toggle('is-expanded', el === item));
      };
      item.addEventListener('mouseenter', activate);
      item.addEventListener('focus', activate);
    });
  }

  /* 8. Scroll-Linked 3D Spiral Gallery */
  function initSpiralGallery() {
    const stage = doc.getElementById('ob-spiral-stage');
    if (!stage || stage.dataset.init === '1') return;
    stage.dataset.init = '1';
    const cards = Array.from(stage.querySelectorAll('.ob-spiral-card'));
    const prevBtn = doc.getElementById('ob-spiral-prev');
    const nextBtn = doc.getElementById('ob-spiral-next');
    if (!cards.length) return;

    let active = 0;
    function render(idx) {
      active = ((idx % cards.length) + cards.length) % cards.length;
      if (global.innerWidth < 820 || reducedMotion()) {
        cards.forEach((c, i) => c.classList.toggle('is-center', i === active));
        return;
      }
      cards.forEach((card, i) => {
        let diff = i - active;
        if (diff > cards.length / 2) diff -= cards.length;
        if (diff < -cards.length / 2) diff += cards.length;
        const x = diff * 210;
        const z = -Math.abs(diff) * 140;
        const y = Math.sin(diff * 0.7) * 22;
        const rotY = diff * -20;
        const scale = diff === 0 ? 1 : Math.max(0.76, 1 - Math.abs(diff) * 0.14);
        const op = Math.abs(diff) > 2 ? 0 : Math.max(0.35, 1 - Math.abs(diff) * 0.28);
        card.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateY(${rotY}deg) scale(${scale})`;
        card.style.opacity = String(op);
        card.style.zIndex = String(10 - Math.abs(diff));
        card.classList.toggle('is-center', diff === 0);
      });
    }

    if (prevBtn) prevBtn.addEventListener('click', () => render(active - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => render(active + 1));

    if (!reducedMotion()) {
      let raf = 0;
      global.addEventListener('scroll', () => {
        if (global.innerWidth < 820 || raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const r = stage.getBoundingClientRect();
          const vh = global.innerHeight || 800;
          if (r.bottom < 0 || r.top > vh) return;
          const p = clamp((vh - r.top) / (vh + r.height), 0, 0.999);
          const idx = Math.floor(p * cards.length);
          if (idx !== active) render(idx);
        });
      }, { passive: true });
    }

    render(0);
  }

  /* 9. "Pinned From Local Classrooms" Seamless Auto-Scroll Marquee */
  function initClassroomsMarquee() {
    const rail = doc.getElementById('ob-fx-clothesline-rail');
    if (!rail || rail.dataset.marqueeInit === '1') return;
    const originals = Array.from(rail.querySelectorAll('.ob-fx-polaroid-hang'));
    if (!originals.length) return;
    rail.dataset.marqueeInit = '1';

    const track = doc.createElement('div');
    track.className = 'ob-marquee-track';
    const setA = doc.createElement('div');
    setA.className = 'ob-marquee-set';
    originals.forEach((card) => setA.appendChild(card));

    const setB = setA.cloneNode(true);
    setB.setAttribute('aria-hidden', 'true');
    setB.querySelectorAll('a, button').forEach((el) => el.setAttribute('tabindex', '-1'));

    track.appendChild(setA);
    track.appendChild(setB);
    rail.innerHTML = '';
    rail.appendChild(track);
    rail.classList.add('is-marquee-ready');

    let offset = 0;
    let paused = false;
    let dragging = false;
    let startX = 0;
    let startOffset = 0;
    let lastTs = performance.now();

    let syntheticHover = false;
    let focusPaused = false;
    rail.addEventListener('mouseenter', (e) => { if (!e.isTrusted) syntheticHover = true; });
    rail.addEventListener('mouseleave', () => { syntheticHover = false; });
    rail.addEventListener('focusin', () => { focusPaused = true; });
    rail.addEventListener('focusout', () => { focusPaused = false; });

    rail.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dragging = true;
      paused = true;
      startX = e.clientX;
      startOffset = offset;
    });
    global.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      offset = startOffset - (e.clientX - startX);
    });
    global.addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      paused = false;
    });

    rail.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); offset += 290; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); offset -= 290; }
    });

    if (reducedMotion()) return;

    function step(ts) {
      const dt = Math.min(48, ts - lastTs);
      lastTs = ts;
      const setWidth = setA.getBoundingClientRect().width + 24;
      if (setWidth > 0) {
        const isPaused = syntheticHover || focusPaused || dragging || rail.matches(':hover');
        if (!isPaused) offset += dt * 0.048;
        while (offset >= setWidth) offset -= setWidth;
        while (offset < 0) offset += setWidth;
        track.style.transform = `translate3d(${(-offset).toFixed(1)}px, 0, 0)`;
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function bootSuite() {
    [
      initHeroCursorTrail,
      initVenomButtons,
      initHowItWorksFilm,
      initAreaVideoZoom,
      initCinematicMaskReveal,
      initParticlePortrait,
      initImageAccordion,
      initSpiralGallery,
      initClassroomsMarquee
    ].forEach((fn) => {
      try { fn(); } catch (err) { if (global.console) global.console.error('[ONBOARDS SUITE]', fn.name, err); }
    });
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', bootSuite, { once: true });
  } else {
    bootSuite();
  }
})(window);
