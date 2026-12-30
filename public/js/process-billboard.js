/* ONBOARDS — Surgical Scroll Controller
   1. #jb-process Outdoor Billboard (@onbords): 5 steps driven by scroll + click pills
   2. #ob-cinema-section: Expanding circular video mask reveal
   3. #ob-editorial: Subtle GSAP ScrollTrigger parallax on staggered gallery cards
*/
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 1. PROCESS SECTION BILLBOARD (@onbords) ─────────────────────────────
  var runway = document.getElementById('ob-proc-bb-runway');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.ob-pbb-slide'));
  var pills = Array.prototype.slice.call(document.querySelectorAll('.ob-pbb-pill'));
  var progressFill = document.getElementById('ob-pbb-progress-fill');
  var fasciaStep = document.getElementById('ob-pbb-fascia-step');
  var assembly = document.getElementById('ob-pbb-assembly');

  var STEP_LABELS = ['DISCOVER', 'AVAILABILITY', 'SELECT', 'SIGN IN', 'CONFIRM'];
  var activeIdx = 0;

  function setStep(idx) {
    idx = Math.max(0, Math.min(slides.length - 1, idx));
    if (idx === activeIdx && slides[idx] && slides[idx].classList.contains('is-active')) return;
    activeIdx = idx;

    slides.forEach(function (el, i) {
      var active = i === idx;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    pills.forEach(function (btn, i) {
      var active = i === idx;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    if (progressFill) {
      progressFill.style.width = ((idx + 1) / slides.length * 100) + '%';
    }
    if (fasciaStep) {
      fasciaStep.textContent = '0' + (idx + 1) + ' / 05 • ' + (STEP_LABELS[idx] || '');
    }
  }

  // Clickable pills (scroll to matching progress on desktop, instant switch on mobile)
  pills.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var idx = parseInt(btn.getAttribute('data-pbb-step'), 10);
      if (isNaN(idx)) return;
      if (runway && window.innerWidth > 780) {
        var rect = runway.getBoundingClientRect();
        var topAbs = window.scrollY + rect.top;
        var span = Math.max(1, runway.offsetHeight - window.innerHeight);
        var targetY = topAbs + (idx / Math.max(1, slides.length - 1)) * span * 0.92;
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
      setStep(idx);
    });
  });

  // Scroll-linked progression through the 5 billboard steps
  var ticking = false;
  function updateOnScroll() {
    ticking = false;
    if (runway && slides.length > 0 && window.innerWidth > 780) {
      var rect = runway.getBoundingClientRect();
      var total = runway.offsetHeight - window.innerHeight;
      if (total > 0) {
        var raw = -rect.top / total;
        var progress = Math.max(0, Math.min(1, raw));
        var idx = Math.min(slides.length - 1, Math.floor(progress * slides.length));
        setStep(idx);
        if (progressFill) {
          progressFill.style.width = Math.max(20, progress * 100) + '%';
        }
      }
    }

    // ── 2. EXPANDING CIRCULAR VIDEO MASK ──────────────────────────────────
    var maskStage = document.getElementById('ob-cinema-mask');
    if (maskStage && !prefersReduced && window.innerWidth > 780) {
      var mRect = maskStage.getBoundingClientRect();
      var vh = window.innerHeight || 900;
      var enter = (vh - mRect.top) / (vh * 0.85);
      var p = Math.max(0, Math.min(1, enter));
      var radius = 34 + p * 58; // 34% circle -> 92% (full rounded frame)
      maskStage.style.clipPath = 'circle(' + radius.toFixed(1) + '% at 50% 50%)';
    }
  }

  function requestTick() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateOnScroll);
    }
  }

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick, { passive: true });
  updateOnScroll();

  // Gentle desktop 2.5D pointer tilt on the billboard frame
  if (assembly && !prefersReduced && window.innerWidth > 900) {
    var stage = assembly.parentElement;
    if (stage) {
      stage.addEventListener('pointermove', function (e) {
        var r = stage.getBoundingClientRect();
        var nx = ((e.clientX - r.left) / r.width) - 0.5;
        var ny = ((e.clientY - r.top) / r.height) - 0.5;
        assembly.style.transform = 'rotateY(' + (nx * 4).toFixed(2) + 'deg) rotateX(' + (-ny * 2.5).toFixed(2) + 'deg)';
      });
      stage.addEventListener('pointerleave', function () {
        assembly.style.transform = 'rotateY(0deg) rotateX(0deg)';
      });
    }
  }

  // ── 3. STAGGERED GALLERY PARALLAX (GSAP ScrollTrigger if loaded) ────────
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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEditorialParallax);
  } else {
    initEditorialParallax();
  }
})();
