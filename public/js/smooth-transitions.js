/**
 * ONBOARDS — Smooth Page, Section & Anchor Transitions Engine
 * GPU-composited page curtain, IntersectionObserver staggered reveals,
 * and sticky-header-aware smooth anchor scrolling.
 * Respects prefers-reduced-motion: reduce.
 */
(function (global) {
  'use strict';

  const doc = global.document;
  if (!doc || global.__obSmoothTransitionsInit) return;
  global.__obSmoothTransitionsInit = true;

  const prefersReduced = () =>
    Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* 1. Lightweight Cross-Page Curtain Veil (with bfcache safety) */
  function initPageVeil() {
    if (prefersReduced()) return;

    let veil = doc.getElementById('ob-page-veil');
    if (!veil) {
      veil = doc.createElement('div');
      veil.id = 'ob-page-veil';
      veil.className = 'ob-page-veil is-entering';
      veil.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(veil);
    }

    const revealPage = () => {
      veil.classList.remove('is-leaving');
      requestAnimationFrame(() => {
        veil.classList.remove('is-entering');
      });
    };

    revealPage();
    global.addEventListener('pageshow', revealPage);

    doc.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!anchor) return;
      if (anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return;

      const rawHref = anchor.getAttribute('href') || '';
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) return;

      let dest;
      try {
        dest = new URL(anchor.href, global.location.href);
      } catch (_) {
        return;
      }
      if (dest.origin !== global.location.origin) return;
      if (dest.pathname === global.location.pathname && dest.search === global.location.search && dest.hash) return;

      e.preventDefault();
      veil.classList.add('is-leaving');
      setTimeout(() => {
        global.location.href = dest.href;
      }, 170);
    });
  }

  /* 2. Smooth Scroll-Triggered Section & Card Reveals */
  function initSmoothReveals() {
    const selectors = [
      '.ob-poster-feature',
      '#categories-section .ob-img-accordion',
      '#categories-section .ob-split-card',
      '#ob-spiral-gallery .ob-spiral-stage',
      '#ob-fx-toolbox .ob-fx-toolbox-stage',
      '#ob-fx-ruler .ob-arch-feat-card',
      '.ob-card-grid > *',
      '.listing-card',
      '.inst-card',
      '.faq-item'
    ];

    const targets = [];
    const seen = new Set();
    selectors.forEach((sel) => {
      doc.querySelectorAll(sel).forEach((el, idx) => {
        if (seen.has(el)) return;
        seen.add(el);
        targets.push({ el, stagger: Math.min(idx * 55, 280) });
      });
    });

    if (!targets.length) return;

    if (prefersReduced() || !('IntersectionObserver' in global)) {
      targets.forEach(({ el }) => el.classList.add('ob-is-revealed'));
      return;
    }

    const vh = global.innerHeight || 900;
    targets.forEach(({ el, stagger }) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.92) {
        el.classList.add('ob-is-revealed');
      } else {
        el.classList.add('ob-reveal-ready');
        el.style.setProperty('--ob-reveal-delay', `${stagger}ms`);
      }
    });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('ob-is-revealed');
          entry.target.classList.remove('ob-reveal-ready');
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
    );

    targets.forEach(({ el }) => {
      if (el.classList.contains('ob-reveal-ready')) io.observe(el);
    });
  }

  /* 3. Smooth Header-Aware In-Page Anchor Scrolling */
  function initSmoothAnchors() {
    doc.addEventListener('click', (e) => {
      if (e.defaultPrevented) return;
      const anchor = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!anchor) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      const target = doc.querySelector(hash);
      if (!target) return;

      e.preventDefault();
      const hdr = doc.getElementById('bms-header');
      const offset = hdr ? hdr.getBoundingClientRect().height + 16 : 96;
      const top = Math.max(0, target.getBoundingClientRect().top + (global.scrollY || 0) - offset);
      global.scrollTo({
        top,
        behavior: prefersReduced() ? 'auto' : 'smooth'
      });
      if (history && history.replaceState) {
        try { history.replaceState(null, '', hash); } catch (_) {}
      }
    });
  }

  function boot() {
    initPageVeil();
    initSmoothReveals();
    initSmoothAnchors();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})(window);
