/**
 * ONBORD — Scroll Animations, Counters & Staggered Reveals (js/animations/scroll-animations.js)
 * Coordinates with Lenis and IntersectionObserver for GPU-friendly entrances.
 */
(function (global) {
  'use strict';

  const doc = global.document;

  function isReduced() {
    return global.ONBORD_MOTION ? global.ONBORD_MOTION.isReducedMotion() : false;
  }

  function animateCounters() {
    const counters = Array.from(doc.querySelectorAll('.facts strong'));
    if (!counters.length) return;

    counters.forEach(function (el) {
      const target = parseInt((el.textContent || '').trim(), 10);
      if (Number.isNaN(target)) return;
      el.dataset.countTarget = String(target);
    });

    if (isReduced() || !('IntersectionObserver' in global)) return;

    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        io.unobserve(el);
        const target = parseInt(el.dataset.countTarget || '0', 10);
        if (!target || isReduced()) {
          el.textContent = String(target);
          return;
        }
        const duration = 1100;
        const start = performance.now();
        function step(now) {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 4);
          el.textContent = String(Math.round(target * eased));
          if (t < 1) {
            global.requestAnimationFrame(step);
          } else {
            el.textContent = String(target);
          }
        }
        global.requestAnimationFrame(step);
      });
    }, { threshold: 0.35 });

    counters.forEach(function (el) { io.observe(el); });
  }

  function initStaggeredSections() {
    const selectors = [
      '.featured-categories-grid .category-chip-card',
      '.trending-areas-list .area-pill-btn',
      '.exp-track .exp-card',
      '.auth-card',
      '.demo-credentials-box'
    ];
    const items = Array.from(doc.querySelectorAll(selectors.join(',')));
    if (!items.length) return;

    if (isReduced() || !('IntersectionObserver' in global)) {
      items.forEach(function (el) { el.classList.add('is-anim-in'); });
      return;
    }

    items.forEach(function (el, idx) {
      el.classList.add('anim-stagger-item');
      el.style.setProperty('--anim-delay', Math.min((idx % 6) * 55, 275) + 'ms');
    });

    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-anim-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });

    items.forEach(function (el) { io.observe(el); });
  }

  function initClipReveals() {
    const mediaEls = Array.from(doc.querySelectorAll('.split-media, .overlay-img'));
    if (!mediaEls.length) return;

    if (isReduced() || !('IntersectionObserver' in global)) {
      mediaEls.forEach(function (el) { el.classList.add('is-clip-revealed'); });
      return;
    }

    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-clip-revealed');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12 });

    mediaEls.forEach(function (el) { io.observe(el); });
  }

  function init() {
    animateCounters();
    initStaggeredSections();
    initClipReveals();
  }

  doc.addEventListener('DOMContentLoaded', init);
})(window);
