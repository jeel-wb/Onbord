/**
 * ONBOARDS — Real Interactive 3D Stacked Coverflow & Shared 3D Card Tilt Engine (public/js/coverflow.js)
 * Features:
 * - Genuine perspective translateZ, translateX, rotateY, progressive scale, blur & depth stacking
 * - Live mouse-drag & touch-swipe with momentum snapping
 * - Interactive pointer hover tilt + internal image parallax on the active foreground card
 * - Click rear card to smoothly bring it forward, Prev/Next buttons, Keyboard Left/Right
 * - Minimal, image-focused card content tailored to Education / Event / Institution
 * - Shared bindTilt(container) helper applying smooth 3D hover tilt across ALL listing shelves
 * - Respects prefers-reduced-motion and provides an accessible Grid View toggle
 */
(function (global) {
  'use strict';

  const esc = (s) => (global.ONBORDS_UI ? global.ONBORDS_UI.esc(s) : String(s || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));

  function isReducedMotion() {
    return Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function renderCoverflow(container, options) {
    if (!container) return;
    const items = options.items || [];
    if (!items.length) {
      container.innerHTML = '';
      return;
    }

    const title = options.title || 'Featured Programs';
    const kicker = options.kicker || 'Curated in Ahmedabad';
    const viewAllHref = options.viewAllHref || 'category.html';
    const viewAllLabel = options.viewAllLabel || 'See All';
    const idPrefix = options.idPrefix || 'cf';
    const kind = options.kind || 'education'; // 'education' | 'event' | 'institution'

    const reducedMotion = isReducedMotion();
    let activeIdx = items.length >= 3 ? Math.min(2, Math.floor(items.length / 2)) : 0;
    let gridMode = reducedMotion;

    const cardsMarkup = items.map((item, idx) => {
      const href = kind === 'institution'
        ? ('institute-details.html?id=' + encodeURIComponent(item.id))
        : ('listing-details.html?id=' + encodeURIComponent(item.id));
      const fallbackImg = 'assets/images/stream-' + encodeURIComponent(item.category_id || (kind === 'event' ? 'event' : (kind === 'institution' || kind === 'institution-listing' ? 'institution' : 'tuition'))) + '.webp';

      const metaLine = kind === 'event'
        ? esc((item.schedule_summary || 'Upcoming Session') + ' • ' + (item.locality_name || 'Ahmedabad'))
        : (kind === 'institution'
            ? esc((item.locality_name || 'Ahmedabad') + (item.zone ? ' • ' + item.zone : ''))
            : esc((item.institute_name && item.institute_name !== item.name ? item.institute_name + ' • ' : '') + (item.locality_name || 'Ahmedabad')));

      const ctaLabel = kind === 'event' ? 'Register' : (kind === 'institution' || kind === 'institution-listing' ? 'View Institute' : 'Book / View');
      const priceText = kind === 'institution'
        ? esc(item.zone || 'Ahmedabad')
        : esc(item.price_label ? item.price_label.replace(/\s*\(Sample\)/i, '') : 'View Details');

      const samplePill = item.is_verified
        ? '<span class="ob-coverflow-card__sample is-verified">Verified</span>'
        : (item.is_sample ? '<span class="ob-coverflow-card__sample">Sample</span>' : '');

      return (
        '<article class="ob-coverflow-card" data-cf-idx="' + idx + '">' +
          '<div class="ob-coverflow-card__media">' +
            '<img class="ob-coverflow-card__img" src="' + esc(item.image_url || fallbackImg) + '" alt="' + esc(item.name) + '" loading="lazy" draggable="false" data-fallback="' + fallbackImg + '">' +
            samplePill +
          '</div>' +
          '<div class="ob-coverflow-card__body">' +
            '<div class="ob-coverflow-card__meta">' + metaLine + '</div>' +
            '<h3 class="ob-coverflow-card__title">' + esc(item.name) + '</h3>' +
            '<div class="ob-coverflow-card__foot">' +
              '<span class="ob-coverflow-card__price">' + priceText + '</span>' +
              '<a class="btn btn-sm" href="' + href + '">' + ctaLabel + ' &rarr;</a>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    container.innerHTML =
      '<div class="ob-coverflow-section" id="' + esc(idPrefix) + '-section">' +
        '<div class="ob-coverflow-head">' +
          '<div>' +
            '<p class="label">' + esc(kicker) + '</p>' +
            '<h3 class="curated-shelf__title">' + esc(title) + '</h3>' +
          '</div>' +
          '<div class="ob-coverflow-controls">' +
            '<button type="button" class="ob-view-toggle" data-cf-toggle aria-pressed="' + String(gridMode) + '">' +
              (gridMode ? '3D Stack View' : 'Grid View') +
            '</button>' +
            '<a href="' + esc(viewAllHref) + '" class="link-arr curated-shelf__viewall">' + esc(viewAllLabel) + ' &rarr;</a>' +
          '</div>' +
        '</div>' +
        '<div class="ob-coverflow-stage ' + (gridMode ? 'is-grid-mode' : '') + '" tabindex="0" role="region" aria-label="' + esc(title) + ' 3D showcase">' +
          '<div class="ob-cf-backdrop" aria-hidden="true">' +
            '<img class="ob-cf-backdrop__logo" src="assets/icons/onbord-logo.png" alt="" loading="lazy">' +
            '' +
          '</div>' +
          '<button type="button" class="ob-coverflow-stage__arrow ob-coverflow-stage__arrow--prev" data-cf-prev aria-label="Previous card">&lsaquo;</button>' +
          cardsMarkup +
          '<button type="button" class="ob-coverflow-stage__arrow ob-coverflow-stage__arrow--next" data-cf-next aria-label="Next card">&rsaquo;</button>' +
        '</div>' +
        '<div class="ob-coverflow-nav" ' + (gridMode ? 'hidden' : '') + '>' +
          '<button type="button" data-cf-prev aria-label="Previous card">&larr;</button>' +
          '<span class="ob-coverflow-counter" data-cf-counter></span>' +
          '<button type="button" data-cf-next aria-label="Next card">&rarr;</button>' +
        '</div>' +
      '</div>';

    const stage = container.querySelector('.ob-coverflow-stage');
    const cards = Array.from(stage.querySelectorAll('.ob-coverflow-card'));
    const counter = container.querySelector('[data-cf-counter]');
    const navWrap = container.querySelector('.ob-coverflow-nav');
    const toggleBtn = container.querySelector('[data-cf-toggle]');

    let dragOffsetPx = 0;

    const backdropWord = stage.querySelector('.ob-cf-backdrop__wordmark');

    function layout(extraOffsetPx) {
      const offsetPx = extraOffsetPx || 0;
      if (counter) counter.textContent = (activeIdx + 1) + ' / ' + cards.length;
      if (gridMode) return;

      const stageW = stage.clientWidth || 1080;
      const radius = Math.min(310, Math.max(170, stageW * 0.275));
      const dragFrac = offsetPx / radius;

      if (backdropWord) {
        const wordRot = Math.max(-16, Math.min(16, (activeIdx * 6 + dragFrac * 14) % 28 - 14));
        backdropWord.style.transform = 'translateZ(-120px) rotateY(' + wordRot.toFixed(2) + 'deg)';
      }

      cards.forEach((card, i) => {
        // Shortest circular distance for seamless 3-card 3D orbit
        let rawDiff = i - activeIdx;
        if (cards.length >= 3) {
          if (rawDiff > cards.length / 2) rawDiff -= cards.length;
          if (rawDiff < -cards.length / 2) rawDiff += cards.length;
        }
        const diff = rawDiff + dragFrac;
        const abs = Math.abs(diff);
        const isFront = Math.round(diff) === 0 && offsetPx === 0;
        card.classList.toggle('is-active', isFront);
        card.classList.toggle('is-side', !isFront && abs <= 1.35);

        // Show ONLY 3 crisp cards at a time (1 front center + 1 left + 1 right) — exact Image 2 geometry
        if (abs > 1.35) {
          card.style.opacity = '0';
          card.style.pointerEvents = 'none';
          card.style.zIndex = '1';
          card.style.filter = 'none';
          card.style.transform =
            'translate(-50%, -50%) translate3d(' + (Math.sign(diff) * radius * 1.15).toFixed(1) + 'px, 0px, -220px) rotateY(' + (Math.sign(diff) * -28).toFixed(1) + 'deg) scale(0.72)';
          return;
        }

        const theta = diff * (Math.PI * 0.44);
        const tx = Math.sin(theta) * radius;
        const tz = Math.cos(theta) * 160 - 60;
        const ry = -Math.sin(theta) * 22;
        const scale = 0.80 + (1 - Math.min(1, abs)) * 0.22;
        const opacity = abs < 0.08 ? 1 : Math.max(0.76, 0.92 - abs * 0.14);

        card.style.zIndex = String(isFront ? 35 : Math.round(20 - abs * 6));
        card.style.opacity = opacity.toFixed(3);
        card.style.filter = isFront ? 'none' : 'brightness(0.88) saturate(0.92)';
        card.style.pointerEvents = 'auto';
        card.style.transform =
          'translate(-50%, -50%) translate3d(' + tx.toFixed(1) + 'px, 0px, ' + tz.toFixed(1) + 'px) rotateY(' + ry.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';

        if (!isFront) {
          const img = card.querySelector('.ob-coverflow-card__img');
          if (img) img.style.transform = 'scale(1.02)';
        }
      });
    }

    function setIndex(next) {
      activeIdx = (next + cards.length) % cards.length;
      dragOffsetPx = 0;
      layout(0);
    }

    // Active card interactive 3D pointer tilt + internal image parallax (desktop pointer)
    stage.addEventListener('pointermove', (e) => {
      if (gridMode || isReducedMotion() || dragStartX !== null || e.pointerType === 'touch') return;
      const frontCard = cards[activeIdx];
      if (!frontCard) return;
      const rect = frontCard.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
        layout(0);
        return;
      }
      const nx = ((e.clientX - rect.left) / rect.width) - 0.5;  // -0.5..0.5
      const ny = ((e.clientY - rect.top) / rect.height) - 0.5;
      const tiltY = nx * 9;
      const tiltX = -ny * 7;
      frontCard.style.transform =
        'translate(-50%, -50%) translateZ(56px) rotateX(' + tiltX.toFixed(2) + 'deg) rotateY(' + tiltY.toFixed(2) + 'deg) scale(1.015)';
      const img = frontCard.querySelector('.ob-coverflow-card__img');
      if (img) {
        img.style.transform = 'scale(1.09) translate3d(' + (-nx * 14).toFixed(1) + 'px, ' + (-ny * 10).toFixed(1) + 'px, 0)';
      }
    });

    stage.addEventListener('pointerleave', () => {
      if (!gridMode && dragStartX === null) layout(0);
    });

    // Click rear card to bring it forward
    cards.forEach((card, i) => {
      card.addEventListener('click', (e) => {
        if (!gridMode && i !== activeIdx) {
          e.preventDefault();
          setIndex(i);
        }
      });
    });

    container.querySelectorAll('[data-cf-prev]').forEach((b) => b.addEventListener('click', () => setIndex(activeIdx - 1)));
    container.querySelectorAll('[data-cf-next]').forEach((b) => b.addEventListener('click', () => setIndex(activeIdx + 1)));

    toggleBtn?.addEventListener('click', () => {
      gridMode = !gridMode;
      stage.classList.toggle('is-grid-mode', gridMode);
      if (navWrap) navWrap.hidden = gridMode;
      toggleBtn.setAttribute('aria-pressed', String(gridMode));
      toggleBtn.textContent = gridMode ? '3D Stack View' : 'Grid View';
      layout(0);
    });

    stage.addEventListener('keydown', (e) => {
      if (gridMode) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); setIndex(activeIdx - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); setIndex(activeIdx + 1); }
    });

    // Live interactive mouse drag & touch swipe with snapping
    let dragStartX = null;
    stage.addEventListener('pointerdown', (e) => {
      if (gridMode || e.target.closest('a, button')) return;
      dragStartX = e.clientX;
      dragOffsetPx = 0;
      stage.classList.add('is-dragging');
    });

    global.addEventListener('pointermove', (e) => {
      if (dragStartX === null || gridMode) return;
      dragOffsetPx = e.clientX - dragStartX;
      layout(dragOffsetPx);
    });

    global.addEventListener('pointerup', () => {
      if (dragStartX === null || gridMode) return;
      const dx = dragOffsetPx;
      dragStartX = null;
      dragOffsetPx = 0;
      stage.classList.remove('is-dragging');
      if (Math.abs(dx) > 42) {
        setIndex(dx < 0 ? activeIdx + 1 : activeIdx - 1);
      } else {
        layout(0);
      }
    });

    global.addEventListener('resize', () => layout(0));
    layout(0);
  }

  // Shared subtle 3D pointer tilt for all standard shelf & directory cards
  function bindCardTilt(rootEl) {
    if (isReducedMotion() || !rootEl) return;
    if (global.matchMedia && global.matchMedia('(pointer: coarse)').matches) return;
    const cards = rootEl.querySelectorAll('.shelf-card, .bms-card');
    cards.forEach((card) => {
      if (card.dataset.obTiltBound) return;
      card.dataset.obTiltBound = '1';
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) - 0.5;
        const ny = ((e.clientY - rect.top) / rect.height) - 0.5;
        card.style.transform = 'perspective(900px) translateY(-5px) rotateX(' + (-ny * 6).toFixed(2) + 'deg) rotateY(' + (nx * 7).toFixed(2) + 'deg)';
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  // Subtle scroll-reveal observer for homepage sections
  function initScrollReveals() {
    if (isReducedMotion() || !('IntersectionObserver' in global)) return;
    const targets = document.querySelectorAll('.curated-shelf, .ob-coverflow-section, .localities-section, .partner-cta, .faq-section');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    targets.forEach((el) => {
      el.classList.add('ob-reveal');
      io.observe(el);
    });
  }

  global.ONBOARDS_COVERFLOW = { render: renderCoverflow, bindCardTilt, initScrollReveals };
})(window);
