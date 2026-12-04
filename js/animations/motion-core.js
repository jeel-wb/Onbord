/**
 * ONBORD — Animation Motion Core (js/animations/motion-core.js)
 * Centralizes capability detection, reduced-motion state, scroll progress bar,
 * and shared animation utilities without conflicting with Lenis or filters.js.
 */
(function (global) {
  'use strict';

  const doc = global.document;
  const sysReduceQuery = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const finePointerQuery = global.matchMedia ? global.matchMedia('(hover: hover) and (pointer: fine)') : null;

  function readStoredReduce() {
    try {
      return Boolean(JSON.parse(localStorage.getItem('onbord-reduce-motion')));
    } catch (_e) {
      return false;
    }
  }

  const listeners = new Set();

  function isReducedMotion() {
    return Boolean((sysReduceQuery && sysReduceQuery.matches) || readStoredReduce() || doc.body.classList.contains('reduce-motion'));
  }

  function isFinePointer() {
    return Boolean(finePointerQuery && finePointerQuery.matches);
  }

  function notifyReduceChange() {
    const reduced = isReducedMotion();
    listeners.forEach(function (fn) {
      try { fn(reduced); } catch (_e) {}
    });
  }

  if (sysReduceQuery && sysReduceQuery.addEventListener) {
    sysReduceQuery.addEventListener('change', notifyReduceChange);
  }

  // Sync with the overlay #reduce-motion-btn toggle
  doc.addEventListener('click', function (e) {
    if (e.target && e.target.closest('#reduce-motion-btn')) {
      setTimeout(notifyReduceChange, 0);
    }
  });

  // Top Scroll Progress Indicator Bar
  function initScrollProgressBar() {
    if (doc.getElementById('scroll-progress-bar')) return;
    const bar = doc.createElement('div');
    bar.id = 'scroll-progress-bar';
    bar.className = 'scroll-progress-bar';
    bar.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(bar);

    let rafPending = false;
    function update() {
      rafPending = false;
      if (isReducedMotion()) {
        bar.style.transform = 'scaleX(0)';
        return;
      }
      const maxScroll = Math.max(1, doc.documentElement.scrollHeight - global.innerHeight);
      const progress = Math.min(1, Math.max(0, global.scrollY / maxScroll));
      bar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
    }

    function onScroll() {
      if (!rafPending) {
        rafPending = true;
        global.requestAnimationFrame(update);
      }
    }

    global.addEventListener('scroll', onScroll, { passive: true });
    global.addEventListener('resize', onScroll, { passive: true });
    update();
  }

  doc.addEventListener('DOMContentLoaded', initScrollProgressBar);

  global.ONBORD_MOTION = {
    isReducedMotion: isReducedMotion,
    isFinePointer: isFinePointer,
    onReduceChange: function (fn) {
      if (typeof fn === 'function') listeners.add(fn);
      return function () { listeners.delete(fn); };
    }
  };
})(window);
