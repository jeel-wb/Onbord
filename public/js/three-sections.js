/* ONBOARDS — Section Motion Controller
   1. #jb-benefits       — Editorial Bento stagger reveal (GSAP ScrollTrigger)
   2. #ob-cinema-mask    — Expanding circular video reveal on scroll
   3. #ob-editorial      — Staggered editorial card parallax
*/
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 1. EDITORIAL BENTO MORPH SCROLL REVEAL ──────────────────────────────
  function initBento() {
    if (prefersReduced || !window.gsap || !window.ScrollTrigger) return;
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.gsap.fromTo('.ob-bm-card',
      { y: 26, opacity: 0.92 },
      {
        y: 0,
        opacity: 1,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '#jb-benefits',
          start: 'top 78%',
          once: true
        }
      }
    );
  }

  // ── 2. EXPANDING CIRCULAR VIDEO MASK (#ob-cinema-mask) ──────────────────
  var maskStage = document.getElementById('ob-cinema-mask');
  var scrim = maskStage ? maskStage.querySelector('.ob-cinema-scrim') : null;
  var tickingCinema = false;

  function updateCinemaMask() {
    tickingCinema = false;
    if (!maskStage) return;
    if (prefersReduced || window.innerWidth <= 780) {
      maskStage.style.clipPath = 'none';
      if (scrim) scrim.style.opacity = '1';
      return;
    }
    var rect = maskStage.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    var raw = (vh * 0.92 - rect.top) / (vh * 0.62);
    var p = Math.max(0, Math.min(1, raw));
    var radius = 34 + p * 64;
    maskStage.style.clipPath = 'circle(' + radius.toFixed(1) + '% at 50% 50%)';
    if (scrim) {
      var textAlpha = Math.max(0, Math.min(1, (p - 0.25) / 0.45));
      scrim.style.opacity = textAlpha.toFixed(2);
    }
  }

  function reqCinemaTick() {
    if (!tickingCinema) {
      tickingCinema = true;
      window.requestAnimationFrame(updateCinemaMask);
    }
  }

  window.addEventListener('scroll', reqCinemaTick, { passive: true });
  window.addEventListener('resize', reqCinemaTick, { passive: true });
  updateCinemaMask();

  // ── 3. STAGGERED EDITORIAL PARALLAX (#ob-editorial) ─────────────────────
  function initEditorialParallax() {
    if (prefersReduced || !window.gsap || !window.ScrollTrigger || window.innerWidth <= 780) return;
    window.gsap.registerPlugin(window.ScrollTrigger);
    document.querySelectorAll('.ob-ed-card').forEach(function (card, i) {
      window.gsap.fromTo(card,
        { y: i % 2 === 0 ? 18 : 34 },
        {
          y: i % 2 === 0 ? -12 : -18,
          ease: 'none',
          scrollTrigger: {
            trigger: card,
            start: 'top 90%',
            end: 'bottom 15%',
            scrub: 0.6
          }
        }
      );
    });
  }

  function boot() {
    initBento();
    initEditorialParallax();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
