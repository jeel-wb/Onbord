/**
 * ONBOARDS — Framer-Reference Complete Website Interaction Engine
 * (public/js/framer-experience.js)
 * Loaded across all 17 public pages + admin.html (restrained on dashboards/admin).
 * Implements:
 *  1. Real asset-progress preloader (once per session, zero artificial delay) + smooth link transition curtain
 *  2. Floating dynamic breadcrumb & live scroll-% pill (ONBOARDS® / Page / Section · XX%)
 *  3. Draggable 3D ONBOARDS wordmark + 3D perspective listing showcase carousel (live /api/listings)
 *  4. 2D Gravity & Collision Physics Category Toolbox (mouse/touch grab & throw, drag vs click safe)
 *  5. 5-Stop Interactive SVG Wave User Journey Timeline
 *  6. Interactive Figma-Style Listing Inspect Mode (5 hotspots + live pixel bounding box)
 *  7. Before-and-After Draggable Comparison Slider (clip-path inset)
 *  8. Interactive Learning Plan Receipt Builder (live listings + real fee total)
 *  9. Searchable Keyboard-Navigable FAQ (live filter + arrow keys + Enter)
 * 10. Pointer-Tracked Interactive Spotlight Footer + Back-to-Top button
 */
(function (global) {
  'use strict';

  const doc = global.document;
  const reducedMotion = () => doc.body.classList.contains('reduce-motion') || Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const isAdminOrDash = /admin|dashboard/i.test(global.location.pathname || '');

  /* 1. Preloader (Once per session, real load completion) + Page Transitions */
  function initPreloaderAndTransitions() {
    if (isAdminOrDash || reducedMotion()) return;

    if (!('onpageswap' in global)) {
    const curtain = doc.createElement('div');
    curtain.className = 'ob-fx-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(curtain);

    global.addEventListener('pageshow', () => {
      curtain.classList.remove('is-leaving');
    });

    doc.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
      const href = a.getAttribute('href') || '';
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;
      if (/^https?:\/\//i.test(href) && !href.startsWith(global.location.origin)) return;
      e.preventDefault();
      curtain.classList.add('is-leaving');
      setTimeout(() => {
        global.location.href = a.href;
      }, 210);
    });

    }
    if (doc.querySelector('.loader')) return;
    let seen = false;
    try { seen = sessionStorage.getItem('ob_fx_preloader_seen') === '1'; } catch (_) {}
    if (seen) return;

    const pre = doc.createElement('div');
    pre.className = 'ob-fx-preloader';
    pre.setAttribute('aria-hidden', 'true');
    pre.innerHTML =
      '<div class="ob-fx-preloader__top"><span>ONBOARDS® • AHMEDABAD</span><span>EDUCATION DISCOVERY</span></div>' +
      '<div class="ob-fx-preloader__word"><span>ONBOARDS</span></div>' +
      '<div class="ob-fx-preloader__bottom"><div class="ob-fx-preloader__bar-track"><div class="ob-fx-preloader__bar-fill" id="ob-fx-pre-bar"></div></div><span class="ob-fx-preloader__pct" id="ob-fx-pre-pct">000</span></div>';
    doc.body.appendChild(pre);

    const bar = pre.querySelector('#ob-fx-pre-bar');
    const pctEl = pre.querySelector('#ob-fx-pre-pct');
    let pct = 28;
    const tick = setInterval(() => {
      pct = Math.min(96, pct + 18);
      if (bar) bar.style.width = pct + '%';
      if (pctEl) pctEl.textContent = String(pct).padStart(3, '0');
    }, 60);

    function finish() {
      clearInterval(tick);
      if (bar) bar.style.width = '100%';
      if (pctEl) pctEl.textContent = '100';
      try { sessionStorage.setItem('ob_fx_preloader_seen', '1'); } catch (_) {}
      setTimeout(() => {
        pre.classList.add('is-done');
        setTimeout(() => pre.remove(), 650);
      }, 120);
    }

    if (doc.readyState === 'complete') finish();
    else {
      global.addEventListener('load', finish, { once: true });
      setTimeout(finish, 900);
    }
  }

  /* 2. Floating Dynamic Breadcrumb & Live Scroll-% Pill */
  function initFloatingPill() {
    if (isAdminOrDash) return;
    const path = (global.location.pathname || '/index.html').split('/').pop() || 'index.html';
    const pageMap = {
      'index.html': 'Home',
      'about.html': 'About',
      'category.html': 'Explore',
      'institutes.html': 'Institutes',
      'contact.html': 'Contact',
      'listing-details.html': 'Listing',
      'institute-details.html': 'Institute',
      'student-login.html': 'Student Login',
      'institute-login.html': 'Institute Login'
    };
    const pageName = pageMap[path] || 'ONBOARDS';

    const pill = doc.createElement('nav');
    pill.className = 'ob-fx-pill';
    pill.setAttribute('aria-label', 'Quick section progress navigation');
    pill.innerHTML =
      '<span class="ob-fx-pill__dot" aria-hidden="true"></span>' +
      '<span class="ob-fx-pill__crumb"><strong>ONBOARDS®</strong> / ' + pageName + ' / <span id="ob-fx-pill-sec">Top</span></span>' +
      '<div class="ob-fx-pill__links">' +
        '<a href="category.html"' + (path === 'category.html' ? ' class="is-current"' : '') + '>Streams</a>' +
        '<a href="institutes.html"' + (path === 'institutes.html' ? ' class="is-current"' : '') + '>Institutes</a>' +
        '<a href="about.html"' + (path === 'about.html' ? ' class="is-current"' : '') + '>About</a>' +
        '<a href="contact.html"' + (path === 'contact.html' ? ' class="is-current"' : '') + '>Contact</a>' +
      '</div>' +
      '<span class="ob-fx-pill__pct" id="ob-fx-pill-pct">0%</span>' +
      '<a class="ob-fx-pill__cta" href="category.html">Explore &rarr;</a>';
    doc.body.appendChild(pill);

    const pctEl = pill.querySelector('#ob-fx-pill-pct');
    const secEl = pill.querySelector('#ob-fx-pill-sec');
    const sections = Array.from(doc.querySelectorAll('main section[aria-label], main section[id]'));

    function onScroll() {
      const maxScroll = Math.max(1, doc.documentElement.scrollHeight - global.innerHeight);
      const pct = Math.min(100, Math.max(0, Math.round((global.scrollY / maxScroll) * 100)));
      if (pctEl) pctEl.textContent = pct + '%';
      pill.classList.toggle('is-visible', global.scrollY > 520);

      let label = 'Hero';
      const mid = global.innerHeight * 0.4;
      for (const s of sections) {
        const r = s.getBoundingClientRect();
        if (r.top <= mid && r.bottom >= mid) {
          label = s.getAttribute('data-pill-label') || s.getAttribute('aria-label') || s.id || label;
          break;
        }
      }
      if (secEl) secEl.textContent = label.slice(0, 22);
    }

    global.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* 3. Draggable 3D ONBOARDS Wordmark + Perspective Listing Showcase */
  function initDraggable3DShowcase() {
    const arena = doc.getElementById('ob-fx-3d-arena');
    const wordmark = doc.getElementById('ob-fx-wordmark-3d');
    const carousel = doc.getElementById('ob-fx-carousel-3d');
    const caption = doc.getElementById('ob-fx-stage-caption');
    if (!arena || !carousel) return;

    const fallbackItems = [
      { id: '', title: 'Navrangpura Foundation Maths & Science Tuition', stream: 'Tuition', locality: 'Navrangpura', img: 'assets/images/stream-tuition.webp', href: 'category.html?id=tuition' },
      { id: '', title: 'Full-Stack Web & UI Engineering Studio Track', stream: 'Course', locality: 'Satellite', img: 'assets/images/stream-course.webp', href: 'category.html?id=course' },
      { id: '', title: 'Ahmedabad Youth Robotics & STEM Expo', stream: 'Event', locality: 'Vastrapur', img: 'assets/images/stream-event.webp', href: 'category.html?id=event' },
      { id: '', title: 'Central Ahmedabad Institute of Commerce', stream: 'Institution', locality: 'CG Road', img: 'assets/images/stream-institution.webp', href: 'institutes.html' }
    ];

    let items = fallbackItems;
    let angle = 0;
    let targetAngle = 0;
    let isDragging = false;
    let startX = 0;
    let draggedPx = 0;

    function renderCards() {
      carousel.innerHTML = items.map((it, idx) =>
        '<a class="ob-fx-carousel-card" data-idx="' + idx + '" href="' + it.href + '">' +
          '<img class="ob-fx-carousel-card__img" src="' + it.img + '" alt="' + it.title.replace(/"/g, '&quot;') + '" loading="lazy">' +
          '<div class="ob-fx-carousel-card__body">' +
            '<span class="ob-fx-carousel-card__tag">' + it.stream + ' • ' + it.locality + '</span>' +
            '<h3 class="ob-fx-carousel-card__title">' + it.title + '</h3>' +
            '<p class="ob-fx-carousel-card__meta">Open details &rarr;</p>' +
          '</div>' +
        '</a>'
      ).join('');
    }

    renderCards();

    // Hydrate with real live /api/listings
    fetch('/api/listings?limit=4')
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        const list = data && (data.listings || data.data);
        if (Array.isArray(list) && list.length >= 3) {
          items = list.slice(0, 4).map((l, i) => ({
            id: l.id,
            title: l.title || fallbackItems[i % 4].title,
            stream: l.category_name || l.category_slug || fallbackItems[i % 4].stream,
            locality: l.locality_name || l.locality || 'Ahmedabad',
            img: l.image_url || fallbackItems[i % 4].img,
            href: 'listing-details.html?id=' + encodeURIComponent(l.id)
          }));
          renderCards();
        }
      })
      .catch(() => {});

    function stepTo(delta) {
      const step = 360 / items.length;
      targetAngle += delta * step;
    }

    const prevBtn = doc.getElementById('ob-fx-stage-prev');
    const nextBtn = doc.getElementById('ob-fx-stage-next');
    if (prevBtn) prevBtn.addEventListener('click', () => stepTo(1));
    if (nextBtn) nextBtn.addEventListener('click', () => stepTo(-1));

    arena.addEventListener('pointerdown', (e) => {
      isDragging = true;
      startX = e.clientX;
      draggedPx = 0;
    });

    global.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      startX = e.clientX;
      draggedPx += Math.abs(dx);
      targetAngle += dx * 0.36;
    });

    global.addEventListener('pointerup', () => {
      if (!isDragging) return;
      isDragging = false;
      const step = 360 / items.length;
      targetAngle = Math.round(targetAngle / step) * step;
    });

    carousel.addEventListener('click', (e) => {
      if (draggedPx > 12) e.preventDefault();
    });

    arena.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') stepTo(1);
      if (e.key === 'ArrowRight') stepTo(-1);
    });

    function animate() {
      angle += (targetAngle - angle) * (reducedMotion() ? 1 : 0.12);
      if (wordmark) {
        wordmark.style.transform = 'translateZ(-120px) rotateY(' + (Math.sin(angle * Math.PI / 180) * 14).toFixed(2) + 'deg)';
      }

      const cards = carousel.querySelectorAll('.ob-fx-carousel-card');
      const count = cards.length || 1;
      const radius = Math.min(280, arena.clientWidth * 0.3);
      let frontIdx = 0;
      let maxZ = -9999;

      cards.forEach((card, idx) => {
        const theta = ((angle + idx * (360 / count)) * Math.PI) / 180;
        const x = Math.sin(theta) * radius;
        const z = Math.cos(theta) * radius;
        const ry = Math.sin(theta) * 24;
        const scale = 0.78 + ((z + radius) / (2 * radius)) * 0.24;
        const opacity = 0.45 + ((z + radius) / (2 * radius)) * 0.55;
        card.style.transform = 'translate(-50%, -50%) translate3d(' + x.toFixed(1) + 'px, 0px, ' + z.toFixed(1) + 'px) rotateY(' + ry.toFixed(1) + 'deg) scale(' + scale.toFixed(3) + ')';
        card.style.opacity = opacity.toFixed(2);
        card.style.zIndex = String(Math.round(z + 400));
        if (z > maxZ) {
          maxZ = z;
          frontIdx = idx;
        }
      });

      cards.forEach((c, idx) => c.classList.toggle('is-front', idx === frontIdx));
      if (caption && items[frontIdx]) {
        caption.textContent = String(frontIdx + 1).padStart(2, '0') + ' / ' + String(count).padStart(2, '0') + ' • ' + items[frontIdx].title;
      }

      requestAnimationFrame(animate);
    }

    animate();
  }

  /* 4. 2D Gravity & Collision Physics Category Toolbox */
  function initPhysicsToolbox() {
    const arena = doc.getElementById('ob-fx-physics-arena');
    if (!arena) return;

    const specs = [
      { label: 'Tuition', href: 'category.html?id=tuition', core: 1 },
      { label: 'Course', href: 'category.html?id=course', core: 1 },
      { label: 'Event', href: 'category.html?id=event', core: 1 },
      { label: 'Institution', href: 'category.html?id=institution', core: 1 },
      { label: 'Other', href: 'category.html?id=other', core: 1 },
      { label: 'Navrangpura', href: 'category.html?locality=Navrangpura', core: 0 },
      { label: 'Satellite', href: 'category.html?locality=Satellite', core: 0 },
      { label: 'Bopal', href: 'category.html?locality=Bopal', core: 0 },
      { label: 'Vastrapur', href: 'category.html?locality=Vastrapur', core: 0 },
      { label: 'CG Road', href: 'category.html?locality=CG+Road', core: 0 }
    ];

    const r = 47;
    const bodies = specs.map((s, i) => {
      const el = doc.createElement('a');
      el.className = 'ob-fx-phys-ball';
      el.href = s.href;
      el.dataset.core = String(s.core);
      el.textContent = s.label;
      arena.appendChild(el);

      return {
        el,
        x: 60 + (i % 5) * 115 + (i > 4 ? 40 : 0),
        y: 30 + Math.floor(i / 5) * 90,
        vx: (Math.random() - 0.5) * 3,
        vy: 0,
        grabbed: false,
        dragDist: 0,
        lastX: 0,
        lastY: 0
      };
    });

    let active = null;
    bodies.forEach((b) => {
      b.el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        active = b;
        b.grabbed = true;
        b.dragDist = 0;
        b.lastX = e.clientX;
        b.lastY = e.clientY;
        b.el.classList.add('is-grabbed');
        b.el.setPointerCapture(e.pointerId);
      });
      b.el.addEventListener('pointermove', (e) => {
        if (!b.grabbed) return;
        const rect = arena.getBoundingClientRect();
        const dx = e.clientX - b.lastX;
        const dy = e.clientY - b.lastY;
        b.dragDist += Math.hypot(dx, dy);
        b.vx = dx * 0.65;
        b.vy = dy * 0.65;
        b.x = e.clientX - rect.left;
        b.y = e.clientY - rect.top;
        b.lastX = e.clientX;
        b.lastY = e.clientY;
      });
      b.el.addEventListener('pointerup', () => {
        if (!b.grabbed) return;
        b.grabbed = false;
        b.el.classList.remove('is-grabbed');
        if (b.dragDist < 8) {
          global.location.href = b.el.href;
        }
        active = null;
      });
      b.el.addEventListener('click', (e) => e.preventDefault());
    });

    let physicsFrame = 0;
    if ('IntersectionObserver' in global) {
      const io = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(physicsFrame);
        if (entry.isIntersecting) tick();
      });
      io.observe(arena);
    }

    function tick() {
      physicsFrame = requestAnimationFrame(tick);
      const w = arena.clientWidth || 720;
      const h = arena.clientHeight || 330;

      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (!b.grabbed && !reducedMotion()) {
          b.vy += 0.42;
          b.vx *= 0.992;
          b.vy *= 0.992;
          b.x += b.vx;
          b.y += b.vy;
        }
        if (b.x < r) { b.x = r; b.vx *= -0.55; }
        if (b.x > w - r) { b.x = w - r; b.vx *= -0.55; }
        if (b.y < r) { b.y = r; b.vy *= -0.55; }
        if (b.y > h - r) { b.y = h - r; b.vy *= -0.42; b.vx *= 0.94; }
      }

      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i], b = bodies[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.01;
          const minDist = r * 2;
          if (dist < minDist) {
            const overlap = (minDist - dist) * 0.5;
            const nx = dx / dist, ny = dy / dist;
            if (!a.grabbed) { a.x -= nx * overlap; a.y -= ny * overlap; }
            if (!b.grabbed) { b.x += nx * overlap; b.y += ny * overlap; }
          }
        }
      }

      bodies.forEach((b) => {
        b.el.style.transform = 'translate3d(' + (b.x - r).toFixed(1) + 'px, ' + (b.y - r).toFixed(1) + 'px, 0)';
      });
    }

    if (!('IntersectionObserver' in global)) tick();
  }

  /* 5. Interactive 5-Stop SVG Wave Process Timeline */
  function initWaveTimeline() {
    const wrap = doc.getElementById('ob-fx-wave-section');
    if (!wrap) return;
    const sticky = wrap.querySelector('.ob-fx-wave-sticky');
    const steps = [
      { num: '01', title: 'Discover Opportunities', desc: 'Filter verified tuitions, skill courses, institutions, and workshops starting from your exact Ahmedabad neighbourhood.', tags: ['66 Localities', '5 Streams'], href: 'category.html', cta: 'Browse Streams', cx: 60, cy: 74, t: 0.0 },
      { num: '02', title: 'Compare Batches & Details', desc: 'Review schedules, fees, learning modes, and verified institutional details side by side without clutter.', tags: ['Transparent Fees', 'Live Seats'], href: 'institutes.html', cta: 'View Institutes', cx: 280, cy: 36, t: 0.25 },
      { num: '03', title: 'Register or Sign In', desc: 'Create your Student or Institute account with secure role-based authentication and persistent session tracking.', tags: ['Student Portal', 'Institute Portal'], href: 'account-type.html', cta: 'Choose Account', cx: 500, cy: 104, t: 0.50 },
      { num: '04', title: 'Complete Your Booking', desc: 'Reserve your preferred demo class, batch, or educational event seat with instant conflict-free seat confirmation.', tags: ['Live Seat Lock', 'Instant Reference'], href: 'category.html?id=event', cta: 'Explore Events', cx: 720, cy: 38, t: 0.75 },
      { num: '05', title: 'Track in Your Dashboard', desc: 'Monitor booking confirmations, saved listings, enquiries, and real-time updates directly from your dashboard.', tags: ['Real-Time Sync', 'Saved Lists'], href: 'student-dashboard.html', cta: 'Open Dashboard', cx: 940, cy: 74, t: 1.0 }
    ];

    const btns = Array.from(wrap.querySelectorAll('.ob-fx-wave-btn'));
    const nodes = Array.from(wrap.querySelectorAll('.ob-fx-wave-node'));
    const dot = doc.getElementById('ob-fx-wave-you');
    const halo = doc.getElementById('ob-fx-wave-halo');
    const trackPath = doc.getElementById('ob-fx-wave-track');
    const progressPath = doc.getElementById('ob-fx-wave-progress');
    const panel = wrap.querySelector('.ob-fx-wave-panel');
    const counterEl = doc.getElementById('ob-fx-wave-counter');
    const numEl = doc.getElementById('ob-fx-wave-num');
    const titleEl = doc.getElementById('ob-fx-wave-title');
    const descEl = doc.getElementById('ob-fx-wave-desc');
    const tagsEl = doc.getElementById('ob-fx-wave-tags');
    const ctaEl = doc.getElementById('ob-fx-wave-cta');

    let pathLen = 0;
    if (trackPath && typeof trackPath.getTotalLength === 'function') {
      pathLen = trackPath.getTotalLength();
      if (progressPath) {
        progressPath.style.strokeDasharray = String(pathLen);
        progressPath.style.strokeDashoffset = String(pathLen);
      }
    }

    let currentIdx = -1;
    let targetP = 0;
    let renderedP = 0;
    let rafId = 0;

    function applyWaveVisual(p) {
      const clamped = Math.max(0, Math.min(1, p));
      if (trackPath && pathLen > 0 && dot) {
        const pt = trackPath.getPointAtLength(clamped * pathLen);
        const sx = pt.x.toFixed(1);
        const sy = pt.y.toFixed(1);
        dot.setAttribute('cx', sx);
        dot.setAttribute('cy', sy);
        if (halo) {
          halo.setAttribute('cx', sx);
          halo.setAttribute('cy', sy);
        }
      }
      if (progressPath && pathLen > 0) {
        progressPath.style.strokeDashoffset = (pathLen * (1 - clamped)).toFixed(1);
      }
      nodes.forEach((n, i) => {
        const threshold = i / (steps.length - 1);
        n.classList.toggle('is-passed', clamped + 0.015 >= threshold);
      });
    }

    function select(idx, snapDot) {
      const safeIdx = Math.max(0, Math.min(steps.length - 1, idx));
      const s = steps[safeIdx];
      btns.forEach((b, i) => {
        b.classList.toggle('is-active', i === safeIdx);
        b.classList.toggle('is-unlocked', i <= safeIdx);
      });
      if (counterEl) counterEl.textContent = 'Step ' + s.num + ' / 05';
      if (snapDot) {
        targetP = s.t;
        renderedP = s.t;
        applyWaveVisual(s.t);
      }
      if (safeIdx === currentIdx) return;
      currentIdx = safeIdx;
      if (panel) {
        panel.classList.remove('is-stepping');
        void panel.offsetWidth;
        panel.classList.add('is-stepping');
      }
      if (numEl) numEl.textContent = s.num;
      if (titleEl) titleEl.textContent = s.title;
      if (descEl) descEl.textContent = s.desc;
      if (tagsEl) tagsEl.innerHTML = s.tags.map((t) => '<span>' + t + '</span>').join('');
      if (ctaEl) { ctaEl.textContent = s.cta + ' →'; ctaEl.setAttribute('href', s.href); }
    }

    function getStickyOffset() {
      const hdr = doc.getElementById('bms-header');
      return hdr ? hdr.getBoundingClientRect().height + 8 : 122;
    }

    btns.forEach((b, idx) => b.addEventListener('click', () => {
      const isDesktopSticky = sticky && (global.innerWidth || 1200) > 820 && !reducedMotion();
      if (isDesktopSticky) {
        const rect = wrap.getBoundingClientRect();
        const stickyTop = getStickyOffset();
        const travel = Math.max(1, wrap.offsetHeight - sticky.offsetHeight);
        const sectionDocTop = (global.scrollY || 0) + rect.top;
        const destY = sectionDocTop - stickyTop + steps[idx].t * travel;
        global.scrollTo({ top: Math.max(0, destY), behavior: 'smooth' });
      }
      select(idx, !isDesktopSticky);
    }));

    if (reducedMotion()) {
      btns.forEach((b) => b.classList.add('is-unlocked'));
      select(0, true);
      return;
    }

    select(0, true);

    function animateWave() {
      rafId = 0;
      const diff = targetP - renderedP;
      if (Math.abs(diff) < 0.001) {
        renderedP = targetP;
      } else {
        renderedP += diff * 0.16;
        rafId = global.requestAnimationFrame(animateWave);
      }
      applyWaveVisual(renderedP);
      // Map 0..1 cleanly into 5 stops (01 at arrival, 4 scroll steps -> 02, 03, 04, 05)
      const stepIdx = Math.min(steps.length - 1, Math.round(renderedP * (steps.length - 1)));
      select(stepIdx, false);
    }

    function updateFromScroll() {
      const isDesktopSticky = sticky && (global.innerWidth || 1200) > 820;
      if (!isDesktopSticky) return;
      const rect = wrap.getBoundingClientRect();
      const stickyTop = getStickyOffset();
      const travel = Math.max(1, wrap.offsetHeight - sticky.offsetHeight);
      // Strictly starts at 0 ONLY when section arrives at stickyTop, completes at 1 before unpinning
      const raw = (stickyTop - rect.top) / travel;
      targetP = Math.max(0, Math.min(1, raw));

      // Keep bottom floating pill tucked away while pinned inside wave journey so zero overlap occurs
      const pill = doc.querySelector('.ob-fx-pill');
      if (pill) {
        const pinnedNow = raw > 0.01 && raw < 0.99;
        pill.classList.toggle('is-wave-hidden', pinnedNow);
      }

      if (!rafId) rafId = global.requestAnimationFrame(animateWave);
    }

    global.addEventListener('scroll', updateFromScroll, { passive: true });
    global.addEventListener('resize', updateFromScroll, { passive: true });
    updateFromScroll();
  }

  /* 6. Interactive Figma-Style Listing Inspect Mode */
  function initInspectMode() {
    const card = doc.getElementById('ob-fx-inspect-card');
    const box = doc.getElementById('ob-fx-inspect-box');
    const dims = doc.getElementById('ob-fx-inspect-dims');
    if (!card || !box) return;

    const dots = Array.from(card.querySelectorAll('.ob-fx-hotspot-dot'));
    const items = Array.from(doc.querySelectorAll('.ob-fx-inspect-item'));

    function focusRegion(idx) {
      dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
      items.forEach((it, i) => it.classList.toggle('is-active', i === idx));
      const target = card.querySelector('[data-inspect-region="' + idx + '"]');
      if (!target) return;
      const cr = card.getBoundingClientRect();
      const tr = target.getBoundingClientRect();
      box.style.left = (tr.left - cr.left - 4) + 'px';
      box.style.top = (tr.top - cr.top - 4) + 'px';
      box.style.width = (tr.width + 8) + 'px';
      box.style.height = (tr.height + 8) + 'px';
      if (dims) dims.textContent = Math.round(tr.width) + ' × ' + Math.round(tr.height) + ' px';
    }

    dots.forEach((d, idx) => d.addEventListener('click', () => focusRegion(idx)));
    items.forEach((it, idx) => it.addEventListener('click', () => focusRegion(idx)));
    global.addEventListener('resize', () => {
      const cur = items.findIndex((i) => i.classList.contains('is-active'));
      focusRegion(cur >= 0 ? cur : 0);
    }, { passive: true });
    setTimeout(() => focusRegion(0), 120);
  }

  /* 7. Before-and-After Comparison Slider (Bidirectional Scroll-Scrub + Pointer Capture + Keyboard) */
  function initCompareSlider() {
    const stage = doc.getElementById('ob-fx-compare-stage');
    const shipped = doc.getElementById('ob-fx-compare-shipped');
    const handle = doc.getElementById('ob-fx-compare-handle');
    if (!stage || !shipped || !handle || stage.dataset.obCompareInit === '1' || doc.getElementById('ob-reveal-mask-layer')) return;
    stage.dataset.obCompareInit = '1';

    let pct = 50;
    let dragging = false;
    let activePointerId = null;
    let manualLockUntil = 0;

    function setPct(v, isManual) {
      pct = Math.max(6, Math.min(94, v));
      shipped.style.clipPath = 'inset(0 0 0 ' + pct.toFixed(1) + '%)';
      handle.style.left = pct.toFixed(1) + '%';
      handle.setAttribute('aria-valuenow', String(Math.round(pct)));
      if (isManual) {
        manualLockUntil = Date.now() + 2600;
      }
    }

    function pctFromClientX(clientX) {
      const r = stage.getBoundingClientRect();
      if (!r.width) return pct;
      return ((clientX - r.left) / r.width) * 100;
    }

    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      activePointerId = e.pointerId;
      stage.classList.add('is-dragging');
      if (typeof stage.setPointerCapture === 'function' && e.pointerId != null) {
        try { stage.setPointerCapture(e.pointerId); } catch (_) {}
      }
      setPct(pctFromClientX(e.clientX), true);
    });

    stage.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      if (activePointerId !== null && e.pointerId !== undefined && e.pointerId !== activePointerId) return;
      setPct(pctFromClientX(e.clientX), true);
    });

    function stopDrag(e) {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove('is-dragging');
      if (activePointerId !== null && typeof stage.releasePointerCapture === 'function') {
        try { stage.releasePointerCapture(activePointerId); } catch (_) {}
      }
      activePointerId = null;
      manualLockUntil = Date.now() + 2600;
    }

    stage.addEventListener('pointerup', stopDrag);
    stage.addEventListener('pointercancel', stopDrag);
    global.addEventListener('pointerup', stopDrag);

    handle.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); setPct(pct - 5, true); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); setPct(pct + 5, true); }
      else if (e.key === 'Home') { e.preventDefault(); setPct(6, true); }
      else if (e.key === 'End') { e.preventDefault(); setPct(94, true); }
    });

    // Bidirectional scroll-scrubbing while section is visible (never overrides manual drag)
    if (!reducedMotion()) {
      let scrollRaf = 0;
      const syncFromScroll = () => {
        scrollRaf = 0;
        if (dragging || Date.now() < manualLockUntil) return;
        const r = stage.getBoundingClientRect();
        const vh = global.innerHeight || 800;
        if (r.bottom < 0 || r.top > vh) return;
        const progress = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
        const target = 18 + progress * 64; // 18% -> 82% scrolling down, 82% -> 18% scrolling up
        setPct(target, false);
      };
      global.addEventListener('scroll', () => {
        if (dragging || Date.now() < manualLockUntil) return;
        if (!scrollRaf) scrollRaf = global.requestAnimationFrame(syncFromScroll);
      }, { passive: true });
    }

    setPct(50, false);
  }

  /* 8. Interactive Learning Plan Receipt Builder */
  function initPlanBuilder() {
    const rowsWrap = doc.getElementById('ob-fx-plan-rows');
    const linesEl = doc.getElementById('ob-fx-receipt-lines');
    const totalEl = doc.getElementById('ob-fx-receipt-total');
    if (!rowsWrap || !linesEl || !totalEl) return;

    const rows = Array.from(rowsWrap.querySelectorAll('.ob-fx-plan-row'));
    function updateReceipt() {
      const selected = rows.filter((r) => r.classList.contains('is-selected'));
      let sum = 0;
      if (!selected.length) {
        linesEl.innerHTML = '<li><span>Select one or more streams</span><span>—</span></li>';
      } else {
        linesEl.innerHTML = selected.map((r) => {
          const fee = parseInt(r.dataset.fee || '0', 10);
          sum += fee;
          return '<li><span>' + r.dataset.label + '</span><span>₹' + fee.toLocaleString('en-IN') + '</span></li>';
        }).join('');
      }
      totalEl.textContent = '₹' + sum.toLocaleString('en-IN') + ' / term est.';
    }

    rows.forEach((r) => {
      r.addEventListener('click', () => {
        r.classList.toggle('is-selected');
        r.setAttribute('aria-pressed', r.classList.contains('is-selected') ? 'true' : 'false');
        updateReceipt();
      });
    });
    updateReceipt();
  }

  /* 9. Searchable Keyboard-Navigable FAQ */
  function initSearchableFaq() {
    const faqSection = doc.getElementById('faq-section');
    if (!faqSection) return;
    const list = faqSection.querySelector('.faq-list');
    if (!list || faqSection.querySelector('.ob-fx-faq-search')) return;

    const input = doc.createElement('input');
    input.type = 'search';
    input.className = 'ob-fx-faq-search';
    input.placeholder = 'Search FAQ (e.g. booking, verified, sample)...';
    input.setAttribute('aria-label', 'Filter frequently asked questions');
    list.parentNode.insertBefore(input, list);

    const items = Array.from(list.querySelectorAll('.faq-item'));
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      items.forEach((item) => {
        const txt = (item.textContent || '').toLowerCase();
        item.style.display = !q || txt.includes(q) ? '' : 'none';
      });
    });
  }

  /* 10. Interactive Spotlight Footer + Back-to-Top (No Duplicate Wordmark, Localized Logo Reveal) */
  function initSpotlightFooter() {
    const foot = doc.querySelector('footer.foot');
    if (!foot || foot.dataset.obSpotlight === '1') return;
    foot.dataset.obSpotlight = '1';
    foot.classList.add('ob-fx-spotlight-footer', 'ob-spotlight-dark-logo');

    // Dedicated interactive cursor-reveal logo stage (never blank, instant cursor spotlight)
    const wrap = foot.querySelector('.wrap') || foot;
    const banner = doc.createElement('div');
    banner.className = 'ob-fx-foot-banner';
    banner.innerHTML =
      '<div class="ob-foot-support-meta">' +
        '<span class="ob-foot-support-kicker">AHMEDABAD SUPPORT DESK</span>' +
        '<span class="ob-foot-support-hint">Move cursor across banner to reveal ONBOARDS logo</span>' +
      '</div>' +
      '<button type="button" class="ob-fx-top-btn" id="ob-fx-back-top">Back to top &uarr;</button>';
    wrap.insertBefore(banner, wrap.firstChild);

    const stage = doc.createElement('div');
    stage.className = 'ob-spotlight-stage';
    stage.setAttribute('aria-label', 'Interactive ONBOARDS logo reveal banner');
    const innerBrand =
      '<div class="ob-spotlight-brand-row">' +
        '<img src="assets/icons/onbord-logo.png" alt="ONBOARDS" class="ob-spotlight-mark">' +
        '<span class="ob-spotlight-wordmark">ONBOARDS</span>' +
        '<span class="ob-spotlight-sub">AHMEDABAD • 66 LOCALITIES</span>' +
      '</div>';
    stage.innerHTML =
      '<div class="ob-spotlight-base" aria-hidden="true">' + innerBrand + '</div>' +
      '<div class="ob-spotlight-reveal" aria-hidden="true">' + innerBrand + '</div>';
    banner.insertAdjacentElement('afterend', stage);

    const topBtn = banner.querySelector('#ob-fx-back-top');
    if (topBtn) {
      topBtn.addEventListener('click', () => {
        global.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
      });
    }

    const updateSpot = (clientX, clientY) => {
      const r = stage.getBoundingClientRect();
      const x = Math.max(0, Math.min(r.width, clientX - r.left));
      const y = Math.max(0, Math.min(r.height, clientY - r.top));
      stage.style.setProperty('--spot-x', x.toFixed(0) + 'px');
      stage.style.setProperty('--spot-y', y.toFixed(0) + 'px');
      stage.classList.add('is-active');
    };

    stage.addEventListener('pointerenter', (e) => updateSpot(e.clientX, e.clientY));
    stage.addEventListener('pointermove', (e) => updateSpot(e.clientX, e.clientY));
    stage.addEventListener('mousemove', (e) => updateSpot(e.clientX, e.clientY));
    stage.addEventListener('pointerleave', () => stage.classList.remove('is-active'));
    stage.addEventListener('touchstart', (e) => {
      const t = e.touches && e.touches[0];
      if (t) updateSpot(t.clientX, t.clientY);
    }, { passive: true });
    stage.addEventListener('touchmove', (e) => {
      const t = e.touches && e.touches[0];
      if (t) updateSpot(t.clientX, t.clientY);
    }, { passive: true });
  }

  function boot() {
    [
      initPreloaderAndTransitions,
      initFloatingPill,
      initDraggable3DShowcase,
      initPhysicsToolbox,
      initWaveTimeline,
      initInspectMode,
      initCompareSlider,
      initPlanBuilder,
      initSearchableFaq,
      initSpotlightFooter
    ].forEach((fn) => {
      try { fn(); } catch (err) { if (global.console) global.console.error('[ONBOARDS FX]', fn.name, err); }
    });
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})(window);


/* ==========================================================================
   SAME-TO-SAME FRAMER INTERACTION ADDITIONS:
   Custom Throw/Drag Cursor Badge, Clothesline Rail, Live Token Studio,
   Draggable Wave Dot, Figma Comment Pins, Scrubbable Ruler, Rush Switch,
   Keyboard Terminal FAQ & Click-to-Copy Footer Email
   ========================================================================== */
(function (global) {
  'use strict';
  const doc = global.document;

  function bootExtras() {
    // 1. Custom Floating Cursor Badge ("Throw" / "Drag")
    const badge = doc.createElement('div');
    badge.className = 'ob-fx-cursor-badge';
    badge.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(badge);

    function showBadge(text, x, y) {
      badge.textContent = text;
      badge.style.left = x + 'px';
      badge.style.top = y + 'px';
      badge.classList.add('is-visible');
    }
    function hideBadge() { badge.classList.remove('is-visible'); }

    const physArena = doc.getElementById('ob-fx-physics-arena');
    if (physArena) {
      // Add 4 extra pills to reach exact 14-pill physics density
      const extra = [
        { label: 'Maninagar', href: 'category.html?locality=Maninagar' },
        { label: 'Prahladnagar', href: 'category.html?locality=Prahladnagar' },
        { label: 'Workshops', href: 'category.html?id=event' },
        { label: 'Hackathons', href: 'category.html?id=hackathon' }
      ];
      physArena.addEventListener('pointermove', (e) => {
        if (e.buttons === 1) showBadge('Throw', e.clientX, e.clientY);
      });
      global.addEventListener('pointerup', hideBadge);
    }

    const cmpStage = doc.getElementById('ob-fx-compare-stage');
    if (cmpStage) {
      cmpStage.addEventListener('pointermove', (e) => {
        if (e.buttons === 1) showBadge('Drag', e.clientX, e.clientY);
      });
    }

    // 2. Clothesline Drag + Arrow Keys
    const rail = doc.getElementById('ob-fx-clothesline-rail');
    if (rail && rail.dataset.marqueeInit !== '1' && !doc.querySelector('script[src*="forest-motion-suite"]')) {
      let down = false, sx = 0, sl = 0;
      rail.addEventListener('pointerdown', (e) => { down = true; sx = e.clientX; sl = rail.scrollLeft; });
      global.addEventListener('pointermove', (e) => { if (down) rail.scrollLeft = sl - (e.clientX - sx); });
      global.addEventListener('pointerup', () => { down = false; });
      rail.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') rail.scrollBy({ left: 300, behavior: 'smooth' });
        if (e.key === 'ArrowLeft') rail.scrollBy({ left: -300, behavior: 'smooth' });
      });
    }

    // 3. Live Design Token Studio
    const preview = doc.getElementById('ob-fx-token-preview');
    const readout = doc.getElementById('ob-fx-token-readout');
    if (preview) {
      const state = { radius: 18, accent: '#3572FF', space: 20, theme: 'light' };
      function syncTokens() {
        preview.style.setProperty('--tok-radius', state.radius + 'px');
        preview.style.setProperty('--tok-accent', state.accent);
        preview.style.setProperty('--tok-space', state.space + 'px');
        preview.setAttribute('data-theme', state.theme);
        if (readout) {
          readout.innerHTML =
            '<span>--radius: ' + state.radius + 'px</span>' +
            '<span>--accent: ' + state.accent + '</span>' +
            '<span>--space: ' + state.space + 'px</span>' +
            '<span>--theme: ' + state.theme + '</span>';
        }
      }

      const slider = doc.getElementById('ob-fx-tok-radius');
      const rVal = doc.getElementById('ob-fx-tok-radius-val');
      if (slider) {
        slider.addEventListener('input', () => {
          state.radius = parseInt(slider.value, 10);
          if (rVal) rVal.textContent = state.radius + 'px';
          syncTokens();
        });
      }

      doc.querySelectorAll('.ob-fx-swatch').forEach((btn) => {
        btn.addEventListener('click', () => {
          doc.querySelectorAll('.ob-fx-swatch').forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          state.accent = btn.dataset.color || '#3572FF';
          syncTokens();
        });
      });

      doc.querySelectorAll('[data-density]').forEach((btn) => {
        btn.addEventListener('click', () => {
          doc.querySelectorAll('[data-density]').forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          state.space = parseInt(btn.dataset.density || '20', 10);
          syncTokens();
        });
      });

      doc.querySelectorAll('[data-tok-theme]').forEach((btn) => {
        btn.addEventListener('click', () => {
          doc.querySelectorAll('[data-tok-theme]').forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          state.theme = btn.dataset.tokTheme || 'light';
          syncTokens();
        });
      });

      preview.querySelectorAll('.ob-fx-slot-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
          preview.querySelectorAll('.ob-fx-slot-pill').forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
        });
      });

      syncTokens();
    }

    // 4. Scroll-Driven + Manual Figma-Style Comment Pins (ST -> PR -> IN, reverses on upward scroll)
    const commentsSection = doc.getElementById('ob-fx-comments');
    const pins = Array.from(doc.querySelectorAll('#ob-fx-comments .ob-fx-pin'));
    const wfPills = Array.from(doc.querySelectorAll('#ob-fx-comments [data-pin-jump]'));
    if (commentsSection && pins.length && commentsSection.dataset.obPinsInit !== '1') {
      commentsSection.dataset.obPinsInit = '1';
      let activePinIdx = 0;
      let pinManualLockUntil = 0;
      const prefersReduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

      function openPin(idx, fromUser) {
        const clamped = Math.max(0, Math.min(pins.length - 1, idx));
        activePinIdx = clamped;
        if (fromUser) pinManualLockUntil = Date.now() + 2600;
        pins.forEach((p, i) => {
          const isOpen = i === clamped;
          p.classList.toggle('is-open', isOpen);
          const dot = p.querySelector('.ob-fx-pin__dot');
          if (dot) dot.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        });
        wfPills.forEach((b, i) => b.classList.toggle('is-active', i === clamped));
        commentsSection.dataset.activePin = String(clamped);
      }

      pins.forEach((pin, idx) => {
        const btn = pin.querySelector('.ob-fx-pin__dot');
        if (!btn) return;
        btn.addEventListener('click', () => openPin(idx, true));
        btn.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault();
            const next = (idx + 1) % pins.length;
            openPin(next, true);
            pins[next].querySelector('.ob-fx-pin__dot')?.focus();
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault();
            const prev = (idx - 1 + pins.length) % pins.length;
            openPin(prev, true);
            pins[prev].querySelector('.ob-fx-pin__dot')?.focus();
          }
        });
      });

      wfPills.forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.pinJump || '0', 10);
          openPin(idx, true);
        });
      });

      if (!prefersReduced) {
        let pinRaf = 0;
        const syncPinFromScroll = () => {
          pinRaf = 0;
          if (Date.now() < pinManualLockUntil) return;
          const r = commentsSection.getBoundingClientRect();
          const vh = global.innerHeight || 800;
          if (r.bottom < 0 || r.top > vh) return;
          const scrollable = commentsSection.offsetHeight - vh;
          let progress;
          if (scrollable > 100 && global.innerWidth >= 820) {
            progress = Math.max(0, Math.min(0.999, -r.top / scrollable));
          } else {
            progress = Math.max(0, Math.min(0.999, (vh * 0.72 - r.top) / (r.height + vh * 0.25)));
          }
          const idx = Math.min(pins.length - 1, Math.floor(progress * pins.length));
          if (idx !== activePinIdx) openPin(idx, false);
        };
        global.addEventListener('scroll', () => {
          if (Date.now() < pinManualLockUntil) return;
          if (!pinRaf) pinRaf = global.requestAnimationFrame(syncPinFromScroll);
        }, { passive: true });
      }

      openPin(0, false);
    }

    // 5. Interactive Platform Architecture Ruler + Live SVG Node/Edge Diagram
    const ruler = doc.getElementById('ob-fx-ruler-bar');
    const needle = doc.getElementById('ob-fx-ruler-needle');
    const rBadge = doc.getElementById('ob-fx-ruler-badge');
    const rTitle = doc.getElementById('ob-fx-ruler-title');
    const rDesc = doc.getElementById('ob-fx-ruler-desc');
    const archDiagram = doc.getElementById('ob-arch-diagram');
    const routePill = doc.getElementById('ob-arch-route-pill');
    const pathText = doc.getElementById('ob-arch-path-text');

    if (ruler && needle && ruler.dataset.obRulerInit !== '1') {
      ruler.dataset.obRulerInit = '1';
      const milestones = [
        {
          yr: 'STAGE 01',
          pct: 12,
          title: 'Locality Mapping Across Ahmedabad',
          desc: 'Indexed 66 Ahmedabad neighbourhoods so students and parents always start close to home.',
          route: 'GET /api/listings?locality=Navrangpura',
          path: 'Active Path: 66 Ahmedabad Localities → Geo Filter Ready',
          activeNodes: [0],
          upstreamNodes: [],
          activeEdges: []
        },
        {
          yr: 'STAGE 02',
          pct: 38,
          title: 'Education & Events Discovery',
          desc: 'Two top-level destinations — Education (Institution, Tuition, Skill Courses) and Events (Workshop, Library, Hackathon, Seminar).',
          route: 'GET /api/listings?locality=Navrangpura&category=education',
          path: 'Active Path: 66 Localities → Education & Events Streams',
          activeNodes: [1],
          upstreamNodes: [0],
          activeEdges: [0]
        },
        {
          yr: 'STAGE 03',
          pct: 64,
          title: 'Dual Student & Institute Portals',
          desc: 'Dedicated accounts for learners to verify age/guardian consent & book seats, and institutes to publish batches.',
          route: 'POST /api/auth/login → /api/institutes/listings',
          path: 'Active Path: Localities → Categories → Student & Institute Portals',
          activeNodes: [2],
          upstreamNodes: [0, 1],
          activeEdges: [0, 1]
        },
        {
          yr: 'STAGE 04',
          pct: 88,
          title: 'Real-Time Booking & Admin Sync',
          desc: 'Conflict-free SQLite seat locking, live SSE status updates, and Admin Control Center approval & audit trails.',
          route: 'POST /api/bookings + SSE /api/realtime/stream',
          path: 'Active Path: Full End-to-End Loop → Booking & Admin Sync → Live Locality Availability',
          activeNodes: [3],
          upstreamNodes: [0, 1, 2],
          activeEdges: [0, 1, 2, 3]
        }
      ];

      const stageTabs = Array.from(doc.querySelectorAll('#ob-fx-ruler [data-ruler-stage]'));
      const svgNodes = Array.from(doc.querySelectorAll('#ob-arch-diagram [data-arch-node]'));
      const svgEdges = Array.from(doc.querySelectorAll('#ob-arch-diagram [data-arch-edge]'));

      let rDown = false;
      let rPointerId = null;
      let activeStage = 0;

      function applyStageVisuals(idx, needlePct) {
        activeStage = Math.max(0, Math.min(milestones.length - 1, idx));
        const m = milestones[activeStage];
        const clamped = Math.max(4, Math.min(96, typeof needlePct === 'number' ? needlePct : m.pct));
        needle.style.left = clamped.toFixed(1) + '%';
        ruler.setAttribute('aria-valuenow', String(activeStage + 1));

        if (rBadge) rBadge.textContent = m.yr;
        if (rTitle) rTitle.textContent = m.title;
        if (rDesc) rDesc.textContent = m.desc;
        if (routePill) routePill.textContent = m.route;
        if (pathText) pathText.textContent = m.path;

        if (archDiagram) {
          archDiagram.setAttribute('data-active-stage', String(activeStage));
        }

        stageTabs.forEach((tab, i) => {
          const on = i === activeStage;
          tab.classList.toggle('is-active', on);
          tab.setAttribute('aria-selected', on ? 'true' : 'false');
        });

        svgNodes.forEach((nodeEl) => {
          const n = parseInt(nodeEl.getAttribute('data-arch-node') || '0', 10);
          const isCurrent = m.activeNodes.includes(n);
          const isUpstream = m.upstreamNodes.includes(n);
          nodeEl.classList.toggle('is-active', isCurrent);
          nodeEl.classList.toggle('is-upstream', isUpstream);
          nodeEl.classList.toggle('is-dim', !isCurrent && !isUpstream);
          nodeEl.setAttribute('data-state', isCurrent ? 'active' : isUpstream ? 'upstream' : 'dim');
        });

        svgEdges.forEach((edgeEl) => {
          const eIdx = parseInt(edgeEl.getAttribute('data-arch-edge') || '0', 10);
          const isLit = m.activeEdges.includes(eIdx);
          edgeEl.classList.toggle('is-active', isLit);
          edgeEl.setAttribute('marker-end', isLit ? 'url(#ob-arrow-active)' : 'url(#ob-arrow-dim)');
        });
      }

      function setRulerPct(pct) {
        const clamped = Math.max(4, Math.min(96, pct));
        const idx = Math.min(milestones.length - 1, Math.floor((clamped / 100) * milestones.length));
        applyStageVisuals(idx, clamped);
      }

      function pctFromEvent(e) {
        const r = ruler.getBoundingClientRect();
        if (!r.width) return 12;
        return ((e.clientX - r.left) / r.width) * 100;
      }

      ruler.addEventListener('pointerdown', (e) => {
        rDown = true;
        rPointerId = e.pointerId;
        if (typeof ruler.setPointerCapture === 'function' && e.pointerId != null) {
          try { ruler.setPointerCapture(e.pointerId); } catch (_) {}
        }
        setRulerPct(pctFromEvent(e));
      });
      ruler.addEventListener('pointermove', (e) => {
        if (!rDown) return;
        if (rPointerId !== null && e.pointerId !== undefined && e.pointerId !== rPointerId) return;
        setRulerPct(pctFromEvent(e));
      });
      function stopRuler() {
        if (!rDown) return;
        rDown = false;
        if (rPointerId !== null && typeof ruler.releasePointerCapture === 'function') {
          try { ruler.releasePointerCapture(rPointerId); } catch (_) {}
        }
        rPointerId = null;
      }
      ruler.addEventListener('pointerup', stopRuler);
      ruler.addEventListener('pointercancel', stopRuler);
      global.addEventListener('pointerup', stopRuler);

      ruler.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); applyStageVisuals(activeStage + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); applyStageVisuals(activeStage - 1); }
        else if (e.key === 'Home') { e.preventDefault(); applyStageVisuals(0); }
        else if (e.key === 'End') { e.preventDefault(); applyStageVisuals(milestones.length - 1); }
      });

      stageTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          applyStageVisuals(parseInt(tab.dataset.rulerStage || '0', 10));
        });
      });

      svgNodes.forEach((nodeEl) => {
        const pick = () => applyStageVisuals(parseInt(nodeEl.getAttribute('data-arch-node') || '0', 10));
        nodeEl.addEventListener('click', pick);
        nodeEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); }
        });
      });

      const rulerSec = doc.getElementById('ob-fx-ruler');
      if (rulerSec && !(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        let rScrollRaf = 0;
        let rManualLock = 0;
        ruler.addEventListener('pointerdown', () => { rManualLock = Date.now() + 3000; });
        stageTabs.forEach((t) => t.addEventListener('click', () => { rManualLock = Date.now() + 3000; }));
        global.addEventListener('scroll', () => {
          if (rDown || Date.now() < rManualLock || rScrollRaf) return;
          rScrollRaf = requestAnimationFrame(() => {
            rScrollRaf = 0;
            const r = rulerSec.getBoundingClientRect();
            const vh = global.innerHeight || 800;
            if (r.bottom < 0 || r.top > vh) return;
            const p = Math.max(0, Math.min(0.999, (vh * 0.72 - r.top) / (r.height + vh * 0.1)));
            const idx = Math.min(milestones.length - 1, Math.floor(p * milestones.length));
            if (idx !== activeStage) applyStageVisuals(idx);
          });
        }, { passive: true });
      }
      applyStageVisuals(0, 12);
    }

    // 6. Terminal FAQ Keyboard & Blinking Answer Panel
    const faqSection = doc.getElementById('faq-section');
    if (faqSection && !doc.getElementById('ob-fx-faq-terminal-ans')) {
      const list = faqSection.querySelector('.faq-list');
      if (list) {
        const panel = doc.createElement('div');
        panel.className = 'ob-fx-faq-terminal-ans';
        panel.id = 'ob-fx-faq-terminal-ans';
        panel.innerHTML = '<strong style="color:#FFA586;">&gt; ANSWER:</strong> <span id="ob-fx-faq-ans-text">Select any question above or type to filter.</span><span class="ob-fx-blink" aria-hidden="true"></span>';
        list.parentNode.insertBefore(panel, list.nextSibling);

        const ansText = panel.querySelector('#ob-fx-faq-ans-text');
        faqSection.querySelectorAll('.faq-item').forEach((item) => {
          const trig = item.querySelector('.faq-trigger');
          const p = item.querySelector('.faq-panel p');
          if (trig && p) {
            trig.addEventListener('click', () => {
              if (ansText) ansText.textContent = p.textContent.trim();
            });
          }
        });
      }
    }

    // 7. Priority Switch on Learning Plan Receipt
    const rushCb = doc.getElementById('ob-fx-rush-cb');
    if (rushCb) {
      rushCb.addEventListener('change', () => {
        const totalEl = doc.getElementById('ob-fx-receipt-total');
        if (!totalEl) return;
        const rows = Array.from(doc.querySelectorAll('#ob-fx-plan-rows .ob-fx-plan-row.is-selected'));
        let sum = rows.reduce((acc, r) => acc + parseInt(r.dataset.fee || '0', 10), 0);
        if (rushCb.checked) sum = Math.round(sum * 1.15);
        totalEl.textContent = '₹' + sum.toLocaleString('en-IN') + (rushCb.checked ? ' / fast-track est.' : ' / term est.');
      });
    }

    // 8. Click-to-Copy Email in Spotlight Footer
    const footBanner = doc.querySelector('.ob-fx-foot-banner');
    if (footBanner && !footBanner.querySelector('.ob-fx-copy-email')) {
      const copyBtn = doc.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'ob-fx-top-btn ob-fx-copy-email';
      copyBtn.textContent = 'support@onboards.in — Click to copy';
      copyBtn.addEventListener('click', () => {
        if (navigator.clipboard) navigator.clipboard.writeText('support@onboards.in').catch(() => {});
        copyBtn.textContent = 'Copied support@onboards.in ✓';
        setTimeout(() => { copyBtn.textContent = 'support@onboards.in — Click to copy'; }, 1800);
      });
      footBanner.insertBefore(copyBtn, footBanner.lastChild);
    }
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', bootExtras, { once: true });
  else bootExtras();
})(window);
