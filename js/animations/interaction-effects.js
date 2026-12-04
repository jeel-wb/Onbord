/**
 * ONBORD — Magnetic Buttons & Micro-Interaction Effects (js/animations/interaction-effects.js)
 * All interactions remain 100% usable with standard mouse, keyboard, and touch.
 */
(function (global) {
  'use strict';

  const doc = global.document;
  const MAGNETIC_SELECTOR = '.btn, .pill-book';

  function isReduced() {
    return global.ONBORD_MOTION ? global.ONBORD_MOTION.isReducedMotion() : false;
  }

  function isFine() {
    return global.ONBORD_MOTION
      ? global.ONBORD_MOTION.isFinePointer()
      : (global.matchMedia && global.matchMedia('(hover: hover) and (pointer: fine)').matches);
  }

  function initMagneticButtons() {
    let activeBtn = null;

    doc.addEventListener('pointermove', function (e) {
      if (isReduced() || !isFine()) return;
      if (e.pointerType && e.pointerType !== 'mouse') return;

      const btn = e.target && e.target.closest ? e.target.closest(MAGNETIC_SELECTOR) : null;
      if (!btn) {
        if (activeBtn) {
          activeBtn.style.transform = '';
          activeBtn = null;
        }
        return;
      }

      if (activeBtn && activeBtn !== btn) {
        activeBtn.style.transform = '';
      }
      activeBtn = btn;

      const r = btn.getBoundingClientRect();
      if (!r.width || !r.height) return;

      const dx = ((e.clientX - r.left) / r.width - 0.5) * 8;
      const dy = ((e.clientY - r.top) / r.height - 0.5) * 6;
      btn.style.transform = 'translate3d(' + dx.toFixed(2) + 'px,' + (dy - 2).toFixed(2) + 'px,8px)';
    }, { passive: true });

    doc.addEventListener('pointerout', function (e) {
      const btn = e.target && e.target.closest ? e.target.closest(MAGNETIC_SELECTOR) : null;
      if (btn && !btn.contains(e.relatedTarget)) {
        btn.style.transform = '';
        if (activeBtn === btn) activeBtn = null;
      }
    });
  }

  doc.addEventListener('DOMContentLoaded', initMagneticButtons);
})(window);
