/* ==========================================================================
   ONBOARDS — Directory Redesign Shared Controller (Education, Institutes, Events)
   - Approved single-row navbar dropdowns (with hover grace & click guard) + drawer
   - Auth-aware account button (#jb-account-btn)
   - Honest visual de-duplication for sample/fallback listing cards
   - Spacious premium listing card renderer (real DB fields only, zero fabrication)
   - Staggered scroll reveals (prefers-reduced-motion safe)
   ========================================================================== */
(function (global) {
  'use strict';

  const doc = global.document;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* 1. Approved Navbar Dropdowns + Mobile Drawer + Auth State */
  function initHeader(activeKey) {
    if (activeKey) {
      doc.querySelectorAll('[data-nav-key]').forEach((el) => {
        el.classList.toggle('is-current', el.getAttribute('data-nav-key') === activeKey);
      });
    }

    const navItems = Array.from(doc.querySelectorAll('.ob-nav-item[data-dropdown]'));
    const closeTimers = new WeakMap();
    const hoverOpenedAt = new WeakMap();

    function cancelClose(item) {
      const t = closeTimers.get(item);
      if (t) {
        clearTimeout(t);
        closeTimers.delete(item);
      }
    }

    function openItem(item, viaHover) {
      cancelClose(item);
      navItems.forEach((other) => {
        if (other !== item) {
          cancelClose(other);
          other.classList.remove('is-open');
          const ot = other.querySelector('.ob-nav-trigger');
          if (ot) ot.setAttribute('aria-expanded', 'false');
        }
      });
      const wasOpen = item.classList.contains('is-open');
      item.classList.add('is-open');
      const tr = item.querySelector('.ob-nav-trigger');
      if (tr) tr.setAttribute('aria-expanded', 'true');
      if (viaHover && !wasOpen) hoverOpenedAt.set(item, Date.now());
    }

    function closeItem(item) {
      cancelClose(item);
      item.classList.remove('is-open');
      const tr = item.querySelector('.ob-nav-trigger');
      if (tr) tr.setAttribute('aria-expanded', 'false');
    }

    function closeAll() {
      navItems.forEach(closeItem);
    }

    navItems.forEach((item) => {
      const trigger = item.querySelector('.ob-nav-trigger');
      const panel = item.querySelector('.ob-nav-panel');
      if (!trigger) return;

      item.addEventListener('mouseenter', () => {
        if (global.innerWidth > 960) openItem(item, true);
      });
      if (panel) {
        panel.addEventListener('mouseenter', () => cancelClose(item));
      }
      item.addEventListener('mouseleave', () => {
        if (global.innerWidth > 960) {
          cancelClose(item);
          closeTimers.set(item, setTimeout(() => closeItem(item), 240));
        }
      });
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = item.classList.contains('is-open');
        const openedAt = hoverOpenedAt.get(item) || 0;
        if (isOpen && Date.now() - openedAt < 450) {
          cancelClose(item);
          return;
        }
        if (isOpen) closeItem(item);
        else openItem(item, false);
      });
    });

    doc.addEventListener('click', (e) => {
      if (!e.target.closest('.ob-nav-item[data-dropdown]')) closeAll();
    });

    // Mobile drawer
    const burger = doc.getElementById('ob-nav-burger');
    const drawer = doc.getElementById('ob-mobile-drawer');
    const backdrop = doc.getElementById('ob-drawer-backdrop');
    const closeBtn = doc.getElementById('ob-drawer-close');

    function setDrawer(open) {
      if (!drawer || !backdrop) return;
      drawer.classList.toggle('is-open', open);
      backdrop.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      backdrop.setAttribute('aria-hidden', String(!open));
      if (burger) burger.setAttribute('aria-expanded', String(open));
      doc.body.style.overflow = open ? 'hidden' : '';
    }

    if (burger) burger.addEventListener('click', () => setDrawer(true));
    if (closeBtn) closeBtn.addEventListener('click', () => setDrawer(false));
    if (backdrop) backdrop.addEventListener('click', () => setDrawer(false));
    doc.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAll();
        setDrawer(false);
      }
    });

    // Live Auth button sync
    const accountBtn = doc.getElementById('jb-account-btn');
    if (accountBtn && global.ONBORDS_API) {
      global.ONBORDS_API.get('/api/auth/me')
        .then((res) => {
          const u = res && res.user;
          if (!u) return;
          if (u.role === 'institute') {
            accountBtn.textContent = 'Institute Portal';
            accountBtn.href = 'institute-dashboard.html';
          } else if (u.role === 'admin') {
            accountBtn.textContent = 'Admin';
            accountBtn.href = '/admin/';
          } else {
            accountBtn.textContent = 'My Bookings';
            accountBtn.href = 'student-dashboard.html';
          }
        })
        .catch(() => {});
    }
  }

  /* 2. Subject-Matched Image De-duplication (keeps verified real images intact) */
  const CATEGORY_POOLS = {
    institution: [
      'assets/images/dir-hero-institutes.webp',
      'assets/images/dir-campus-design.webp',
      'assets/images/dir-campus-commerce.webp',
      'assets/images/campus-life.webp',
      'assets/images/photo-science-lab.webp',
      'assets/images/hero-campus.webp'
    ],
    tuition: [
      'assets/images/illus-tuitions.webp',
      'assets/images/learning-studio.webp',
      'assets/images/photo-commerce-class.webp',
      'assets/images/stream-tuition.webp',
      'assets/images/photo-science-lab.webp',
      'assets/images/forest-education-studio.webp',
      'assets/images/workflow-student.webp'
    ],
    course: [
      'assets/images/photo-coding-bootcamp.webp',
      'assets/images/forest-education-studio.webp',
      'assets/images/illus-maker-labs.webp',
      'assets/images/learning-studio.webp',
      'assets/images/stream-course.webp',
      'assets/images/photo-robotics-workshop.webp',
      'assets/images/photo-commerce-class.webp'
    ],
    event: [
      'assets/images/forest-events-workshop.webp',
      'assets/images/forest-weekend-poster.webp',
      'assets/images/photo-robotics-workshop.webp',
      'assets/images/photo-library-reading.webp',
      'assets/images/campus-life.webp',
      'assets/images/illus-playzones.webp',
      'assets/images/illus-maker-labs.webp',
      'assets/images/stream-event.webp',
      'assets/images/event-library.webp',
      'assets/images/dir-hero-events.webp',
      'assets/images/photo-science-lab.webp'
    ],
    other: [
      'assets/images/photo-library-reading.webp',
      'assets/images/event-library.webp',
      'assets/images/stream-other.webp',
      'assets/images/learning-studio.webp'
    ]
  };

  function hashStr(str) {
    let h = 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  function resolveCardImage(item, idx, usedSet) {
    const raw = (item && item.image_url) ? String(item.image_url).trim() : '';
    const isCustomUpload = raw && (raw.startsWith('/uploads/') || raw.startsWith('http://') || raw.startsWith('https://'));
    if (isCustomUpload) return raw;

    const cat = String(item.category_id || 'course').toLowerCase();
    const pool = CATEGORY_POOLS[cat] || CATEGORY_POOLS.course;

    // For verified non-sample listings with an existing image not yet repeated, preserve it
    if (raw && !item.is_sample && !usedSet.has(raw)) {
      usedSet.add(raw);
      return raw;
    }

    // For campuses, map deterministically across our distinct architectural visuals
    if (cat === 'institution') {
      const pick = pool[idx % pool.length];
      usedSet.add(pick);
      return pick;
    }

    // If raw image hasn't been used yet in this page view, keep it!
    if (raw && !usedSet.has(raw)) {
      usedSet.add(raw);
      return raw;
    }

    // Otherwise pick an unused subject-appropriate image from the pool
    const start = (hashStr(item.id || item.name) + idx) % pool.length;
    for (let offset = 0; offset < pool.length; offset++) {
      const cand = pool[(start + offset) % pool.length];
      if (!usedSet.has(cand)) {
        usedSet.add(cand);
        return cand;
      }
    }
    return pool[start];
  }

  /* 3. Format Real Event Date / Age Metadata without Fabricating */
  function formatEventSchedule(item) {
    if (item.starts_at_utc) {
      try {
        const d = new Date(item.starts_at_utc);
        if (!Number.isNaN(d.getTime())) {
          return d.toLocaleDateString('en-IN', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            timeZone: item.timezone || 'Asia/Kolkata'
          }) + ' · ' + d.toLocaleTimeString('en-IN', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
            timeZone: item.timezone || 'Asia/Kolkata'
          });
        }
      } catch (_e) {}
    }
    if (item.schedule_summary) {
      return String(item.schedule_summary).replace(/\s*\(Demo[^)]*\)/i, '').trim();
    }
    return '';
  }

  function formatAgeBadge(item) {
    const minM = Number(item.min_age_months);
    const maxM = Number(item.max_age_months);
    if (Number.isFinite(minM) && Number.isFinite(maxM) && maxM > 0) {
      const lo = minM < 24 ? (minM + 'm') : (Math.round(minM / 12) + 'y');
      const hi = Math.round(maxM / 12) + 'y';
      return 'Ages ' + lo + '–' + hi;
    }
    if (item.eligibility && item.eligibility.length <= 36) {
      return item.eligibility;
    }
    return '';
  }

  /* 4. Spacious Premium Listing Card Renderer */
  function renderPremiumCard(item, idx, usedSet, opts) {
    const options = opts || {};
    const imgSrc = resolveCardImage(item, idx || 0, usedSet || new Set());
    const catId = String(item.category_id || '').toLowerCase();
    const catLabel = item.category_name || (catId ? catId.charAt(0).toUpperCase() + catId.slice(1) : 'Program');
    const isFav = Boolean(global.ONBORDS_UI && global.ONBORDS_UI.isFavourite && global.ONBORDS_UI.isFavourite(item.id));
    const isEvent = catId === 'event';
    const isInst = catId === 'institution';

    const scheduleStr = isEvent ? formatEventSchedule(item) : '';
    const ageStr = formatAgeBadge(item);
    const modeLabel = item.mode ? (item.mode.charAt(0).toUpperCase() + item.mode.slice(1)) : '';
    const seatsNum = Number(item.seats_available);
    const ratingHtml = item.rating && Number(item.review_count) > 0
      ? '<span class="dir-card__rating">★ ' + esc(item.rating) + ' (' + esc(item.review_count) + ')</span>'
      : '';

    const statusBadge = item.is_verified
      ? '<span class="dir-badge dir-badge--verified">Verified</span>'
      : '<span class="dir-badge dir-badge--sample">' + (isInst ? 'Sample Profile' : 'Sample') + '</span>';

    const mediaFootPill = scheduleStr
      ? '<div class="dir-card__media-foot"><span class="dir-media-pill"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>' + esc(scheduleStr) + '</span></div>'
      : (modeLabel ? '<div class="dir-card__media-foot"><span class="dir-media-pill">' + esc(modeLabel) + (item.duration ? ' · ' + esc(item.duration) : '') + '</span></div>' : '');

    const tags = [];
    if (seatsNum > 0) {
      tags.push('<span class="dir-meta-tag dir-meta-tag--seats">' + esc(seatsNum) + ' seats open</span>');
    }
    if (ageStr) {
      tags.push('<span class="dir-meta-tag">' + esc(ageStr) + '</span>');
    }
    if (isEvent && item.duration) {
      tags.push('<span class="dir-meta-tag">' + esc(item.duration) + '</span>');
    } else if (!isEvent && item.duration && !modeLabel) {
      tags.push('<span class="dir-meta-tag">' + esc(item.duration) + '</span>');
    }
    if (item.is_weekend_only) {
      tags.push('<span class="dir-meta-tag">Weekend</span>');
    }

    const priceClean = String(item.price_label || (item.is_free ? 'Free Entry' : 'View Details')).replace(/\s*\(Sample\)/i, '').trim();
    const ctaText = isEvent ? 'Register' : (isInst ? 'View Institute' : 'Book / View');
    const detailHref = 'listing-details.html?id=' + encodeURIComponent(item.id);
    const delayStyle = 'transition-delay:' + Math.min((idx || 0) * 45, 270) + 'ms;';

    return (
      '<article class="dir-card" data-listing-id="' + esc(item.id) + '" style="' + delayStyle + '">' +
        '<div class="dir-card__media">' +
          '<a href="' + detailHref + '" class="dir-card__img-link" aria-label="View ' + esc(item.name) + '">' +
            '<img src="' + esc(imgSrc) + '" alt="' + esc(item.name) + '" loading="lazy">' +
          '</a>' +
          '<div class="dir-card__top-badges">' +
            '<span class="dir-badge dir-badge--cat">' + esc(catLabel) + '</span>' +
            statusBadge +
          '</div>' +
          '<button type="button" class="dir-fav-btn ' + (isFav ? 'is-fav' : '') + '" data-fav-toggle="' + esc(item.id) + '" aria-label="' + (isFav ? 'Remove from saved' : 'Save listing') + '" title="' + (isFav ? 'Saved' : 'Save') + '">' +
            (isFav ? '♥' : '♡') +
          '</button>' +
          mediaFootPill +
        '</div>' +
        '<a href="' + detailHref + '" class="dir-card__body">' +
          '<div class="dir-card__meta">' +
            '<span class="dir-card__loc">' +
              '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>' +
              esc(item.locality_name || 'Ahmedabad') + (item.pin ? ' · ' + esc(item.pin) : '') +
            '</span>' +
            ratingHtml +
          '</div>' +
          '<h3 class="dir-card__title">' + esc(item.name) + '</h3>' +
          (item.short_description ? '<p class="dir-card__desc">' + esc(item.short_description) + '</p>' : '') +
          (tags.length ? '<div class="dir-card__tags">' + tags.join('') + '</div>' : '') +
          '<div class="dir-card__foot">' +
            '<div class="dir-card__price-wrap">' +
              '<span class="dir-card__price-label">' + (isEvent ? 'Entry / Fee' : (isInst ? 'Indicative Fee' : 'Program Fee')) + '</span>' +
              '<span class="dir-card__price">' + esc(priceClean) + '</span>' +
            '</div>' +
            '<span class="dir-card__cta">' + ctaText + ' <span aria-hidden="true">&rarr;</span></span>' +
          '</div>' +
        '</a>' +
      '</article>'
    );
  }

  /* 5. Smooth Scroll Reveal for Directory Cards */
  function observeReveals(container) {
    if (!container) return;
    const cards = Array.from(container.querySelectorAll('.dir-card'));
    if (!cards.length) return;

    const reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in global)) {
      cards.forEach((c) => c.classList.add('is-revealed'));
      return;
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '80px 0px', threshold: 0.04 });

    cards.forEach((c) => io.observe(c));
    // Fallback safety reveal so nothing ever stays hidden
    setTimeout(() => {
      cards.forEach((c) => c.classList.add('is-revealed'));
    }, 650);
  }

  function renderSkeletons(count) {
    let html = '';
    for (let i = 0; i < (count || 6); i++) {
      html +=
        '<div class="dir-skeleton-card" aria-hidden="true">' +
          '<div class="dir-skel-box dir-skel-media"></div>' +
          '<div class="dir-skel-box dir-skel-line dir-skel-line--short"></div>' +
          '<div class="dir-skel-box dir-skel-line dir-skel-line--med"></div>' +
          '<div class="dir-skel-box dir-skel-line"></div>' +
        '</div>';
    }
    return html;
  }

  global.ONBOARDS_DIR = {
    esc,
    initHeader,
    resolveCardImage,
    renderPremiumCard,
    observeReveals,
    renderSkeletons
  };
})(window);
