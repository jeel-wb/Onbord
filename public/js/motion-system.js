/**
 * ONBOARDS — Site-Wide Content Architecture × Delightex Edu 3D Motion System
 * (public/js/motion-system.js)
 * Loaded across ALL 17 public pages + admin.html.
 * Features:
 * - Odometer character-roll micro-interactions on nav links & primary CTAs
 * - GSAP + ScrollTrigger masked typography line reveals (reversible on scroll-up)
 * - Scroll-driven digit reels for live stats & KPIs
 * - Realistic 3D pointer tilt with dynamic radial specular light glint (--mx, --my)
 * - Hero 3D spatial photography stack with multi-layer Z-depth mouse parallax
 * - MutationObserver for dynamically loaded API cards
 * - Full prefers-reduced-motion & touch-device safety
 */
(function (global) {
  'use strict';

  if (global.ONBOARDS_MOTION && global.ONBOARDS_MOTION.__initialized) return;

  const doc = global.document;
  const reducedMotion = () => doc.body?.classList.contains("reduce-motion") || Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const isCoarsePointer = () => Boolean(global.matchMedia && global.matchMedia('(pointer: coarse)').matches);

  const gsap = global.gsap || null;
  const ScrollTrigger = global.ScrollTrigger || null;
  if (gsap && ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  let resizeTimer = null;
  const observers = [];

  /* 1. Content Architecture–inspired Odometer Character-Roll Links & CTAs */
  function initOdometerLinks(rootEl) {
    if (reducedMotion() || isCoarsePointer()) return;
    const scope = rootEl || doc;
    const targets = scope.querySelectorAll('.navlinks a, .topbar-nav a, .btn:not(.btn-icon), .hero-cta, .ob-about-cta-primary, .ob-about-cta-ghost');
    targets.forEach((el) => {
      if (el.dataset.obOdo === '1' || el.dataset.noOdometer === '1') return;
      if (el.children.length > 0) return; // skip complex buttons with icons/badges
      const rawText = (el.textContent || '').trim();
      if (!rawText || rawText.length > 34) return;

      el.dataset.obOdo = '1';
      if (!el.getAttribute('aria-label')) {
        el.setAttribute('aria-label', rawText);
      }
      el.classList.add('ob-odo');
      el.textContent = '';

      const sr = doc.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = rawText;
      el.appendChild(sr);

      const visual = doc.createElement('span');
      visual.className = 'ob-odo__visual';
      visual.setAttribute('aria-hidden', 'true');

      Array.from(rawText).forEach((ch, idx) => {
        if (ch === ' ') {
          const sp = doc.createElement('span');
          sp.className = 'ob-odo__space';
          sp.textContent = '\u00A0';
          visual.appendChild(sp);
          return;
        }
        const mask = doc.createElement('span');
        mask.className = 'ob-odo__char';
        mask.style.setProperty('--odo-delay', Math.min(idx * 24, 240) + 'ms');

        const track = doc.createElement('span');
        track.className = 'ob-odo__track';

        const top = doc.createElement('span');
        top.textContent = ch;
        const bot = doc.createElement('span');
        bot.textContent = ch;

        track.appendChild(top);
        track.appendChild(bot);
        mask.appendChild(track);
        visual.appendChild(mask);
      });

      el.appendChild(visual);
    });
  }

  /* 2. Content Architecture–inspired Masked Typography Line Reveals */
  function initMaskedHeadings() {
    if (!gsap || !ScrollTrigger || reducedMotion()) return;
    const headings = doc.querySelectorAll(
      '.localities-head h2, .partner-cta__copy h2, .faq-head h2, .ob-coverflow-head h2, .page-hero h1, .auth-title, .section-head h2'
    );
    headings.forEach((h) => {
      if (h.dataset.obMaskBound === '1' || h.closest('#ob-about-3d-shell')) return;
      if (h.children.length > 0) return;
      const txt = (h.textContent || '').trim();
      if (!txt) return;
      h.dataset.obMaskBound = '1';
      h.classList.add('ob-mask-line');
      const inner = doc.createElement('span');
      inner.textContent = txt;
      h.textContent = '';
      h.appendChild(inner);

      gsap.fromTo(
        inner,
        { yPercent: 105, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.72,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: h,
            start: 'top 88%',
            toggleActions: 'play none none reverse'
          }
        }
      );
    });
  }

  /* 3. Scroll-Driven Digit Reels */
  function initDigitReels(rootEl) {
    if (!gsap || !ScrollTrigger || reducedMotion()) return;
    const scope = rootEl || doc;
    scope.querySelectorAll('[data-digit-reel], .ob-kpi-value, .stat-value').forEach((el) => {
      if (el.dataset.obReelBound === '1') return;
      const txt = (el.textContent || '').trim();
      const match = txt.match(/^([^0-9]*)([0-9][0-9,]*)(.*)$/);
      if (!match) return;
      const prefix = match[1];
      const targetNum = parseInt(match[2].replace(/,/g, ''), 10);
      const suffix = match[3];
      if (!Number.isFinite(targetNum) || targetNum <= 0) return;

      el.dataset.obReelBound = '1';
      const counter = { val: 0 };
      gsap.to(counter, {
        val: targetNum,
        duration: 1.05,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 92%',
          once: true
        },
        onUpdate: () => {
          el.textContent = prefix + Math.round(counter.val).toLocaleString('en-IN') + suffix;
        }
      });
    });
  }

  /* 4. Realistic 3D Pointer Tilt + Specular Glint Across All Cards */
  function bindRealistic3DCards(rootEl) {
    const scope = rootEl || doc;
    if (reducedMotion() || isCoarsePointer()) return;
    const selector =
      '.shelf-card, .listing-card, .bms-card, .ob-split-card, .ob-activity-card, .ob-cat-pill__circle, .ob-kpi-card, .role-card, .account-card, .institute-card, .booking-card, .pcard';
    scope.querySelectorAll(selector).forEach((card) => {
      if (card.dataset.obMotionTilt === '1') return;
      card.dataset.obMotionTilt = '1';

      const isCircle = card.classList.contains('ob-cat-pill__circle');
      const maxRx = isCircle ? 11 : 5.5;
      const maxRy = isCircle ? 12 : 6.5;
      const liftY = isCircle ? -6 : -5;

      card.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const nx = px - 0.5;
        const ny = py - 0.5;
        const rx = (-ny * maxRx).toFixed(2);
        const ry = (nx * maxRy).toFixed(2);

        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        card.style.transform =
          'perspective(1050px) translateY(' + liftY + 'px) translateZ(10px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)';

        const img = card.querySelector('.bms-card__media img, .ob-about-pcard__media img, .listing-thumb img');
        if (img) {
          img.style.transform = 'scale(1.06) translate3d(' + (-nx * 8).toFixed(1) + 'px, ' + (-ny * 6).toFixed(1) + 'px, 0)';
        }
      });

      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
        card.style.removeProperty('--mx');
        card.style.removeProperty('--my');
        const img = card.querySelector('.bms-card__media img, .ob-about-pcard__media img, .listing-thumb img');
        if (img) img.style.transform = '';
      });
    });
  }

  /* 5. Hero 3D Spatial Photo Stack */
  function bindHero3DStage() {
    const stage = doc.getElementById('ob-hero-3d-stage');
    const hero = doc.querySelector('.hero');
    if (!stage || !hero || reducedMotion() || isCoarsePointer()) return;

    let frame = 0;
    let x, y;
    function tilt() {
      frame = 0;
      const rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height || reducedMotion()) return reset();
      const nx = (x - rect.left) / rect.width - 0.5;
      const ny = (y - rect.top) / rect.height - 0.5;
      stage.style.transform = `rotateX(${-ny * 5}deg) rotateY(${nx * 6}deg)`;
      stage.style.setProperty('--hx', nx * 34 + 'px');
      stage.style.setProperty('--hy', ny * 28 + 'px');
    }
    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      stage.style.transform = '';
      stage.style.removeProperty('--hx');
      stage.style.removeProperty('--hy');
    }
    hero.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch') return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(tilt);
    }, { passive: true });
    hero.addEventListener('pointerleave', reset);
    global.addEventListener('pagehide', reset);
  }

  function animateDynamicCards(rootEl) {
    const scope = rootEl || doc;
    bindRealistic3DCards(scope);
    initOdometerLinks(scope);
    initDigitReels(scope);
    if (!gsap || reducedMotion()) return;
    const freshCards = Array.from(scope.querySelectorAll('.shelf-card, .listing-card, .bms-card, .ob-kpi-card'))
      .filter((el) => el.dataset.obEntered !== '1');
    if (!freshCards.length) return;
    freshCards.forEach((el) => { el.dataset.obEntered = '1'; });
    gsap.fromTo(
      freshCards,
      { opacity: 0, y: 18, rotationX: 4, transformPerspective: 1000 },
      { opacity: 1, y: 0, rotationX: 0, duration: 0.5, stagger: 0.04, ease: 'power3.out', clearProps: 'transform,opacity' }
    );
  }

  function initPageChoreography() {
    if (!gsap || reducedMotion()) return;

    const heroTargets = doc.querySelectorAll('.hero-sub, .hero-cta, .hero-quick-areas, .ob-hero-3d-col, .page-hero h1, .auth-card');
    if (heroTargets.length) {
      gsap.fromTo(
        heroTargets,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.58, stagger: 0.06, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
    }

    if (ScrollTrigger) {
      const heroImg = doc.querySelector('.ob-hero-card--front img');
      const heroEl = doc.querySelector('.hero');
      if (heroImg && heroEl && !isCoarsePointer()) {
        gsap.to(heroImg, {
          yPercent: 4,
          scale: 1.09,
          ease: 'none',
          scrollTrigger: {
            trigger: heroEl,
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        });
      }

      const catPills = doc.querySelectorAll('.ob-cat-pill');
      if (catPills.length) {
        gsap.fromTo(
          catPills,
          { opacity: 0, y: 22, rotationX: 12, transformPerspective: 900 },
          {
            opacity: 1,
            y: 0,
            rotationX: 0,
            duration: 0.55,
            stagger: 0.07,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: '.categories-nav-section', start: 'top 86%', once: true }
          }
        );
      }

      doc.querySelectorAll('.ob-split-hub, .curated-shelf, .ob-coverflow-section, .partner-cta__card, .faq-item, .dash-card, .admin-panel-box').forEach((sec) => {
        if (sec.dataset.obRevealBound === '1') return;
        sec.dataset.obRevealBound = '1';
        gsap.fromTo(
          sec,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: sec, start: 'top 90%', once: true }
          }
        );
      });
    }
  }

  function observeDynamicContainers() {
    if (!('MutationObserver' in global)) return;
    const ids = [
      'bms-shelves-container',
      'bms-institutes-rail',
      'bms-recent-rail',
      'bms-localities-grid',
      'category-results',
      'institutes-grid',
      'listings-grid'
    ];
    ids.forEach((id) => {
      const el = doc.getElementById(id);
      if (!el) return;
      const mo = new MutationObserver(() => {
        animateDynamicCards(el);
      });
      mo.observe(el, { childList: true, subtree: true });
      observers.push(mo);
    });
  }

  function boot() {
    initOdometerLinks(doc);
    initMaskedHeadings();
    initDigitReels(doc);
    bindRealistic3DCards(doc);
    bindHero3DStage();
    initPageChoreography();
    observeDynamicContainers();
  }

  global.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (ScrollTrigger) ScrollTrigger.refresh();
    }, 180);
  }, { passive: true });

  global.addEventListener('pagehide', () => {
    observers.forEach((mo) => mo.disconnect());
    if (ScrollTrigger) ScrollTrigger.getAll().forEach((t) => t.kill());
  }, { once: true });

  global.ONBOARDS_MOTION = {
    __initialized: true,
    gsapLoaded: Boolean(gsap),
    scrollTriggerLoaded: Boolean(ScrollTrigger),
    refresh: (el) => animateDynamicCards(el || doc),
    bindRealistic3DCards
  };

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})(window);
