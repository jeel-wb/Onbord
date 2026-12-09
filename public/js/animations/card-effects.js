/**
 * ONBORD — Manhar-Inspired 3D Card Effects & Filter Cascade (js/animations/card-effects.js)
 * Features:
 * - Single delegated pointermove/pointerout for 3D perspective tilt + radial spotlight (--mx, --my)
 * - Smooth return to rest on mouseleave
 * - MutationObserver on #listings-grid so filtered cards cascade in smoothly without conflicts
 * - Touch-safe & prefers-reduced-motion aware
 */
(function (global) {
  'use strict';

  const doc = global.document;
  const CARD_SELECTOR = '.listing-card, .shelf-card, .category-chip-card, .pcard, .exp-card, .auth-card';

  function isReduced() {
    return global.ONBORD_MOTION ? global.ONBORD_MOTION.isReducedMotion() : false;
  }

  function isFine() {
    return global.ONBORD_MOTION
      ? global.ONBORD_MOTION.isFinePointer()
      : (global.matchMedia && global.matchMedia('(hover: hover) and (pointer: fine)').matches);
  }

  function initDelegatedCardTilt() {
    let activeCard = null;

    doc.addEventListener('pointermove', function (e) {
      if (isReduced() || !isFine()) return;
      if (e.pointerType && e.pointerType !== 'mouse') return;

      const card = e.target && e.target.closest ? e.target.closest(CARD_SELECTOR) : null;
      if (!card) {
        if (activeCard) {
          resetCard(activeCard);
          activeCard = null;
        }
        return;
      }

      if (activeCard && activeCard !== card) {
        resetCard(activeCard);
      }
      activeCard = card;

      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const ny = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));

      const maxTilt = card.classList.contains('auth-card') ? 2.5 : 5.5;
      const rx = ((ny - 0.5) * -2 * maxTilt).toFixed(2);
      const ry = ((nx - 0.5) * 2 * maxTilt).toFixed(2);

      card.classList.add('is-tilting');
      card.style.setProperty('--mx', (nx * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (ny * 100).toFixed(1) + '%');
      card.style.transform =
        'perspective(1100px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateZ(10px)';

      // Subtle counter-parallax on listing card media
      const mediaImg = card.querySelector('.listing-card__media img, .exp-card img');
      if (mediaImg) {
        const px = ((nx - 0.5) * -8).toFixed(1);
        const py = ((ny - 0.5) * -6).toFixed(1);
        mediaImg.style.transform = 'scale(1.06) translate3d(' + px + 'px,' + py + 'px,0)';
      }
    }, { passive: true });


    // Touch / Tablet 3D card press feedback
    doc.addEventListener('pointerdown', function (e) {
      if (isReduced() || (e.pointerType && e.pointerType === 'mouse')) return;
      const card = e.target && e.target.closest ? e.target.closest(CARD_SELECTOR) : null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const ny = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      const maxTilt = card.classList.contains('auth-card') ? 2.0 : 4.0;
      const rx = ((ny - 0.5) * -2 * maxTilt).toFixed(2);
      const ry = ((nx - 0.5) * 2 * maxTilt).toFixed(2);
      card.classList.add('is-tilting');
      card.style.setProperty('--mx', (nx * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (ny * 100).toFixed(1) + '%');
      card.style.transform =
        'perspective(1100px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateZ(8px)';
      activeCard = card;
    }, { passive: true });

    ['pointerup', 'pointercancel'].forEach(function (evt) {
      doc.addEventListener(evt, function () {
        if (activeCard) {
          resetCard(activeCard);
          activeCard = null;
        }
      }, { passive: true });
    });

    doc.addEventListener('pointerout', function (e) {
      const card = e.target && e.target.closest ? e.target.closest(CARD_SELECTOR) : null;
      if (card && !card.contains(e.relatedTarget)) {
        resetCard(card);
        if (activeCard === card) activeCard = null;
      }
    });
  }

  function resetCard(card) {
    card.classList.remove('is-tilting');
    card.style.transform = '';
    const mediaImg = card.querySelector('.listing-card__media img, .exp-card img');
    if (mediaImg) {
      mediaImg.style.transform = '';
    }
  }

  function animateListingCascade(grid) {
    const cards = Array.from(grid.querySelectorAll('.listing-card'));
    if (!cards.length) return;

    if (isReduced()) {
      cards.forEach(function (c) { c.classList.add('is-card-entered'); });
      return;
    }

    cards.forEach(function (card, idx) {
      card.classList.remove('is-card-entered');
      card.style.setProperty('--card-delay', Math.min(idx * 45, 320) + 'ms');
    });

    global.requestAnimationFrame(function () {
      global.requestAnimationFrame(function () {
        cards.forEach(function (card) {
          card.classList.add('is-card-entered');
        });
      });
    });
  }

  function initListingObserver() {
    const grid = doc.getElementById('listings-grid');
    if (!grid) return;

    animateListingCascade(grid);

    if ('MutationObserver' in global) {
      let scheduled = false;
      const mo = new MutationObserver(function () {
        if (scheduled) return;
        scheduled = true;
        global.requestAnimationFrame(function () {
          scheduled = false;
          animateListingCascade(grid);
        });
      });
      mo.observe(grid, { childList: true });
    }
  }

  doc.addEventListener('DOMContentLoaded', function () {
    initDelegatedCardTilt();
    initListingObserver();
  });
})(window);
