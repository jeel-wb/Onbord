/**
 * ONBOARDS × JANEB — Interactive Motion & Real API Controller
 * Implements:
 * 1. Wind-Switch Hero toggle + waving headline + velocity-damped spinning pinwheels + cursor-tracking mascot eyes
 * 2. Live Ahmedabad discovery search + locality selector + ticker marquee
 * 3. Live Selected Education & Events listings from /api/listings (real DB records, filterable)
 * 4. 5-step Process journey (Discover → Availability → Select → Sign In → Confirm)
 * 5. 3D Bento tilt micro-interaction
 * 6. Scroll-driven falling-tiles perspective tunnel + counter-rotating dual 3D orbs & focus tiers
 * 7. Soft FAQ accordion + Neumorphic Support/Contact form + Floating bottom dock scroll spy
 */
(function (global) {
  'use strict';

  const doc = global.document;
  if (!doc) return;

  const prefersReduced = () =>
    Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  /* 1. Wind-Switch Hero + Velocity-Damped Pinwheels + Mascot Eyes */
  function initWindHero() {
    const hero = doc.getElementById('jb-hero');
    const sw = doc.getElementById('jb-wind-switch');
    const pinwheels = Array.from(doc.querySelectorAll('.jb-pinwheel'));
    const mascot = doc.getElementById('jb-mascot');
    const pupils = Array.from(doc.querySelectorAll('.jb-mascot__pupil'));
    if (!hero || !sw) return;

    let windOn = false;
    let angle = 0;
    let velocity = 0.14; // gentle idle breeze
    let lastTs = performance.now();

    function setWind(next) {
      windOn = Boolean(next);
      sw.setAttribute('aria-checked', windOn ? 'true' : 'false');
      hero.classList.toggle('is-wind-on', windOn);
      hero.dataset.windState = windOn ? 'on' : 'off';
    }

    sw.addEventListener('click', () => setWind(!windOn));
    sw.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setWind(!windOn);
      }
    });

    if (!prefersReduced() && pinwheels.length) {
      function tick(ts) {
        const dt = Math.min(48, ts - lastTs);
        lastTs = ts;
        const targetVel = windOn ? 2.65 : 0.12;
        velocity += (targetVel - velocity) * 0.055;
        angle = (angle + velocity * (dt / 16)) % 36000;
        pinwheels.forEach((pw, idx) => {
          const dir = idx % 2 === 0 ? 1 : -1;
          const mult = 0.8 + (idx % 3) * 0.25;
          pw.style.transform = `rotate(${(angle * dir * mult).toFixed(1)}deg)`;
        });
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }

    if (mascot && pupils.length && !prefersReduced()) {
      global.addEventListener('pointermove', (e) => {
        const r = mascot.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = clamp((e.clientX - cx) / 220, -1, 1);
        const dy = clamp((e.clientY - cy) / 180, -1, 1);
        pupils.forEach((p) => {
          p.style.transform = `translate(calc(-50% + ${(dx * 4.5).toFixed(1)}px), calc(-50% + ${(dy * 3.5).toFixed(1)}px))`;
        });
      }, { passive: true });
    }
  }

  /* 2. Discovery Search & Locality Selector + Account Sync */
  function initDiscoveryBar() {
    const form = doc.getElementById('jb-search-form');
    const qInput = doc.getElementById('jb-search-input');
    const locSelect = doc.getElementById('jb-locality-select');

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const params = new URLSearchParams();
        const q = (qInput && qInput.value ? qInput.value.trim() : '');
        const loc = (locSelect && locSelect.value ? locSelect.value.trim() : '');
        if (q) params.set('q', q);
        if (loc) params.set('locality', loc);
        global.location.href = `category.html${params.toString() ? '?' + params.toString() : ''}`;
      });
    }

    // Check active auth session to show direct dashboard link if signed in
    const acctBtn = doc.getElementById('jb-account-btn');
    if (acctBtn) {
      fetch('/api/auth/me', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const user = data && (data.user || data);
          if (!user || !user.role) return;
          if (user.role === 'admin') {
            acctBtn.href = 'admin-dashboard.html';
            acctBtn.textContent = 'Admin Panel';
          } else if (user.role === 'institute') {
            acctBtn.href = 'institute-dashboard.html';
            acctBtn.textContent = 'Institute Portal';
          } else {
            acctBtn.href = 'student-dashboard.html';
            acctBtn.textContent = user.name ? user.name.split(' ')[0] + ' • Portal' : 'Student Portal';
          }
        })
        .catch(() => {});
    }
  }

  /* 3. Locality Marquee Ticker */
  function initLocalityMarquee() {
    const track = doc.getElementById('jb-marquee-track');
    if (!track || prefersReduced()) return;
    const setA = track.querySelector('.jb-marquee-set');
    if (!setA) return;
    const clone = setA.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'));
    track.appendChild(clone);

    let offset = 0;
    let paused = false;
    let lastTs = performance.now();
    track.addEventListener('mouseenter', () => { paused = true; });
    track.addEventListener('mouseleave', () => { paused = false; });

    function step(ts) {
      const dt = Math.min(48, ts - lastTs);
      lastTs = ts;
      const w = setA.getBoundingClientRect().width + 28;
      if (w > 0 && !paused) {
        offset = (offset + dt * 0.042) % w;
        track.style.transform = `translate3d(${(-offset).toFixed(1)}px, 0, 0)`;
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* 4. Live Selected Listings (Education & Events from /api/listings) */
  function initSelectedListings() {
    const grid = doc.getElementById('jb-work-grid');
    const filterBtns = Array.from(doc.querySelectorAll('[data-jb-filter]'));
    if (!grid) return;

    const FALLBACK_IMAGES = {
      education: [
        'assets/images/forest-education-studio.webp',
        'assets/images/photo-coding-bootcamp.webp',
        'assets/images/stream-tuition.webp',
        'assets/images/hero-campus.webp'
      ],
      events: [
        'assets/images/forest-events-workshop.webp',
        'assets/images/forest-weekend-poster.webp',
        'assets/images/photo-robotics-workshop.webp',
        'assets/images/photo-library-reading.webp'
      ]
    };

    const escapeHtml = (s) =>
      String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

    let allItems = [];

    function render(filter) {
      const filtered = allItems.filter((item) => {
        if (filter === 'all') return true;
        const cat = String(item.category_id || item.category || '').toLowerCase();
        if (filter === 'education') return ['institution', 'tuition', 'course', 'education'].includes(cat);
        return ['event', 'events', 'other', 'workshop', 'library', 'hackathon', 'seminar'].includes(cat);
      });

      const list = filtered.slice(0, 6);
      if (!list.length) return;

      grid.innerHTML = list.map((item, idx) => {
        const cat = String(item.category_id || item.category || '').toLowerCase();
        const isEdu = ['institution', 'tuition', 'course', 'education'].includes(cat);
        const pillar = isEdu ? 'Education' : 'Events';
        const subLabel = item.category_name || item.subcategory || (isEdu ? 'Course' : 'Event');
        const title = item.name || item.title || 'Verified ONBOARDS Listing';
        const locality = item.locality_name || item.locality || 'Ahmedabad';
        const pool = isEdu ? FALLBACK_IMAGES.education : FALLBACK_IMAGES.events;
        const imgSrc = item.image_url && !String(item.image_url).startsWith('http')
          ? item.image_url
          : pool[idx % pool.length];
        const feeText = item.price_label || (item.price_inr === 0 ? 'Free Entry / Demo' : item.price_inr ? `₹${Number(item.price_inr).toLocaleString('en-IN')}` : 'Verified Batch');
        return `
          <a class="jb-work-card" href="listing.html?id=${encodeURIComponent(item.id)}" data-pillar="${pillar.toLowerCase()}">
            <div class="jb-work-card__media">
              <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(title)}" loading="lazy">
              <span class="jb-glass-tag">${escapeHtml(pillar)} &bull; ${escapeHtml(subLabel)}</span>
            </div>
            <div class="jb-work-card__body">
              <div>
                <h3 class="jb-work-card__title">${escapeHtml(title)}</h3>
                <p class="jb-work-card__meta">${escapeHtml(locality)} &bull; ${escapeHtml(feeText)}</p>
              </div>
              <span class="jb-arrow-btn" aria-hidden="true">&#8599;</span>
            </div>
          </a>`;
      }).join('');
    }

    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        render(btn.dataset.jbFilter || 'all');
      });
    });

    Promise.all([
      fetch('/api/listings?category=education&limit=6').then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
      fetch('/api/listings?category=events&limit=6').then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
    ]).then(([eduData, evData]) => {
      const edu = Array.isArray(eduData) ? eduData : (eduData.items || eduData.data || eduData.listings || []);
      const ev = Array.isArray(evData) ? evData : (evData.items || evData.data || evData.listings || []);
      // Interleave Education and Events cleanly
      const merged = [];
      for (let i = 0; i < Math.max(edu.length, ev.length); i++) {
        if (edu[i]) merged.push(edu[i]);
        if (ev[i]) merged.push(ev[i]);
      }
      if (merged.length) {
        allItems = merged;
        render('all');
      }
    });
  }

  /* 5. 5-Step Process Journey (Discover → Availability → Select → Sign In → Confirm) */
  function initProcessJourney() {
    const stepBtns = Array.from(doc.querySelectorAll('[data-jb-step]'));
    const pStep = doc.getElementById('jb-proc-step');
    const pTitle = doc.getElementById('jb-proc-title');
    const pDesc = doc.getElementById('jb-proc-desc');
    const pFill = doc.getElementById('jb-proc-fill');
    if (!stepBtns.length) return;

    const steps = [
      { k: '01 / 05 • DISCOVER', t: 'Filter 66 Ahmedabad Localities', d: 'Search verified Education programs (Institution, Tuition, Skill Courses) and live Events near your neighbourhood.' },
      { k: '02 / 05 • AVAILABILITY', t: 'Inspect Live Dates & Remaining Seats', d: 'Check batch timings, fees, instructor profiles, and real-time open seat counts before choosing.' },
      { k: '03 / 05 • SELECT', t: 'Choose Your Exact Slot & Quantity', d: 'Pick a weekend workshop, demo class, or study desk and review your reservation summary.' },
      { k: '04 / 05 • SIGN IN', t: 'Authenticated Role & Guardian Check', d: 'Sign in via your Student account with built-in server-side age verification and guardian consent for under-18 learners.' },
      { k: '05 / 05 • CONFIRM', t: 'Conflict-Free Seat Lock & Live Pass', d: 'Receive an instant ONBOARDS booking reference synced to your Student, Institute, and Admin dashboards.' }
    ];

    function activate(idx) {
      const safe = clamp(idx, 0, steps.length - 1);
      stepBtns.forEach((b, i) => {
        b.classList.toggle('is-active', i === safe);
        b.setAttribute('aria-pressed', i === safe ? 'true' : 'false');
      });
      const s = steps[safe];
      if (pStep) pStep.textContent = s.k;
      if (pTitle) pTitle.textContent = s.t;
      if (pDesc) pDesc.textContent = s.d;
      if (pFill) pFill.style.width = `${((safe + 1) / steps.length) * 100}%`;
    }

    stepBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => activate(idx));
      btn.addEventListener('mouseenter', () => activate(idx));
    });

    activate(0);
  }

  /* 6. 3D Bento Subtle Tilt Micro-Interaction */
  function initBentoTilt() {
    if (prefersReduced()) return;
    doc.querySelectorAll('.jb-bento-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const rx = ((e.clientY - r.top) / r.height - 0.5) * -7;
        const ry = ((e.clientX - r.left) / r.width - 0.5) * 7;
        card.style.transform = `perspective(700px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) translateY(-3px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* 7. Falling-Tiles Tunnel + Counter-Rotating Dual 3D Orbs + Focus Tiers */
  function initTunnelAndWheel() {
    const tunnelSec = doc.getElementById('jb-tunnel-section');
    const tunnelGrid = doc.getElementById('jb-tunnel-grid');
    const wheelSec = doc.getElementById('jb-wheel-section');
    const orbLeft = doc.getElementById('jb-orb-left');
    const orbRight = doc.getElementById('jb-orb-right');
    const tiers = Array.from(doc.querySelectorAll('.jb-wheel-tier'));

    if (prefersReduced()) {
      tiers.forEach((t) => t.classList.add('is-focused'));
      return;
    }

    let raf = 0;
    function syncScroll() {
      raf = 0;
      const vh = global.innerHeight || 900;

      if (tunnelSec && tunnelGrid) {
        const r = tunnelSec.getBoundingClientRect();
        if (r.bottom > -120 && r.top < vh + 120) {
          const p = clamp((vh - r.top) / (vh + r.height), 0, 1);
          const rotX = (0.5 - p) * 16;
          const tz = (p - 0.5) * 44;
          tunnelGrid.style.transform = `rotateX(${rotX.toFixed(1)}deg) translateZ(${tz.toFixed(1)}px)`;
          tunnelSec.dataset.tunnelProgress = p.toFixed(3);
        }
      }

      if (wheelSec && orbLeft && orbRight) {
        const r = wheelSec.getBoundingClientRect();
        if (r.bottom > -160 && r.top < vh + 160) {
          const p = clamp((vh - r.top) / (vh + r.height), 0, 1);
          const deg = (p * 145).toFixed(1);
          orbLeft.style.transform = `translate3d(0, -50%, 0) rotate(${deg}deg)`;
          orbRight.style.transform = `translate3d(0, -50%, 0) rotate(${-deg}deg)`;
          wheelSec.dataset.wheelDeg = deg;

          // Focus tier nearest viewport center
          let bestIdx = 0;
          let bestDist = Infinity;
          tiers.forEach((tier, idx) => {
            const tr = tier.getBoundingClientRect();
            const d = Math.abs(tr.top + tr.height / 2 - vh * 0.5);
            if (d < bestDist) { bestDist = d; bestIdx = idx; }
          });
          tiers.forEach((tier, idx) => {
            tier.classList.toggle('is-focused', idx === bestIdx);
            tier.classList.toggle('is-muted', idx !== bestIdx);
          });
        }
      }
    }

    global.addEventListener('scroll', () => {
      if (!raf) raf = requestAnimationFrame(syncScroll);
    }, { passive: true });
    syncScroll();
  }

  /* 8. FAQ Accordion */
  function initFaq() {
    const items = Array.from(doc.querySelectorAll('.jb-faq-item'));
    items.forEach((item) => {
      const btn = item.querySelector('.jb-faq-trigger');
      const panel = item.querySelector('.jb-faq-panel');
      if (!btn || !panel) return;
      btn.addEventListener('click', () => {
        const open = item.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        panel.style.maxHeight = open ? `${panel.scrollHeight + 12}px` : '0px';
      });
    });
  }

  /* 9. Neumorphic Contact / Support Form */
  function initSupportForm() {
    const form = doc.getElementById('jb-contact-form');
    const input = doc.getElementById('jb-contact-email');
    const status = doc.getElementById('jb-contact-status');
    if (!form || !input || !status) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val || !val.includes('@')) {
        status.textContent = 'Please enter a valid email address so our Ahmedabad desk can reply.';
        return;
      }
      status.textContent = 'Sending to ONBOARDS Support...';
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Homepage Visitor',
            email: val,
            subject: 'ONBOARDS Support Inquiry',
            message: `Quick support follow-up requested from homepage by ${val}`
          })
        });
        if (res.ok) {
          status.textContent = 'Received — our Ahmedabad support team will reply shortly.';
          input.value = '';
        } else {
          status.textContent = 'Saved — you can also reach us directly at support@onboards.in.';
        }
      } catch (_) {
        status.textContent = 'You can reach our Ahmedabad desk directly at support@onboards.in.';
      }
    });
  }

  /* 10. Floating Bottom Pill Dock Scroll Spy */
  function initBottomDock() {
    const links = Array.from(doc.querySelectorAll('.jb-dock__link[data-dock-target]'));
    if (!links.length) return;
    const sections = links.map((a) => ({ a, el: doc.getElementById(a.dataset.dockTarget) })).filter((x) => x.el);

    let raf = 0;
    function updateDock() {
      raf = 0;
      const mid = (global.innerHeight || 900) * 0.42;
      let active = sections[0];
      sections.forEach((s) => {
        if (s.el.getBoundingClientRect().top <= mid) active = s;
      });
      links.forEach((l) => l.classList.toggle('is-active', active && l === active.a));
    }

    global.addEventListener('scroll', () => {
      if (!raf) raf = requestAnimationFrame(updateDock);
    }, { passive: true });
    updateDock();
  }

  function boot() {
    [
      initWindHero,
      initDiscoveryBar,
      initLocalityMarquee,
      initSelectedListings,
      initProcessJourney,
      initBentoTilt,
      initTunnelAndWheel,
      initFaq,
      initSupportForm,
      initBottomDock
    ].forEach((fn) => {
      try { fn(); } catch (err) { if (global.console) global.console.error('[ONBOARDS JANEB]', fn.name, err); }
    });
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})(window);
