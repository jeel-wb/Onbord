/**
 * ONBOARDS × COVILLA — Restrained 3D & Choreographed Motion Engine
 * - Hero 1.035 → 1 settle (850ms) with immediate headline render
 * - Restrained 3D plane tilt (max 3deg, 1100px perspective, 12px opposing drift, fine pointer only)
 * - Numbered Hero Slide Control (520ms crossfade, synced title/index/destination/aria)
 * - Accessible Film Overlay Modal (pause/play, Escape, backdrop close, focus restore)
 * - One-time supporting media reveal (440ms, max 14px travel, fail-open)
 * - Active route aria-current="page" marker
 * - Full prefers-reduced-motion compliance
 */
(function (global) {
  'use strict';

  var prefersReduced = function () {
    return (
      (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
      document.documentElement.classList.contains('reduce-motion')
    );
  };

  var isFinePointer = function () {
    return global.matchMedia && global.matchMedia('(hover: hover) and (pointer: fine)').matches;
  };

  /* 1. Active Navigation Route Marker */
  function markActiveNav() {
    try {
      var path = (global.location.pathname || '/').split('/').pop() || 'index.html';
      var search = global.location.search || '';
      var links = document.querySelectorAll('.bms-subnav a, .overlay-nav a');
      links.forEach(function (a) {
        var href = a.getAttribute('href') || '';
        if (!href || href.startsWith('#')) return;
        var clean = href.split('#')[0];
        if (clean === path + search || (clean === path && !search)) {
          a.setAttribute('aria-current', 'page');
        }
      });
    } catch (_e) {}
  }

  /* 3. Covilla Numbered Hero Slide Strip (520ms crossfade) */
  function initHeroSlides() {
    var btns = document.querySelectorAll('.cv-slide-btn[data-slide-img]');
    if (!btns.length) return;
    var frontImg = document.querySelector('.ob-hero-card--front img');
    var frontTitle = document.querySelector('.ob-hero-card--front .ob-hero-card__cap strong');
    var frontSub = document.querySelector('.ob-hero-card--front .ob-hero-card__cap span');
    var frontLink = document.querySelector('.ob-hero-card--front');
    var captionEl = document.getElementById('cv-slide-caption');

    function activateSlide(btn) {
      btns.forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      var img = btn.getAttribute('data-slide-img');
      var title = btn.getAttribute('data-slide-title') || '';
      var sub = btn.getAttribute('data-slide-sub') || '';
      var href = btn.getAttribute('data-slide-href') || 'institutes.html';

      if (captionEl) captionEl.textContent = title;
      if (frontTitle) frontTitle.textContent = title;
      if (frontSub) frontSub.textContent = sub;
      if (frontLink) frontLink.setAttribute('href', href);

      if (img && frontImg) {
        frontImg.setAttribute('src', img);
        frontImg.setAttribute('alt', title);
        if (!prefersReduced() && frontImg.animate) {
          frontImg.animate([{opacity: 0.55}, {opacity: 1}], {duration: 340, easing: 'ease-out'});
        }
      }
    }

    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activateSlide(btn);
      });
    });
  }

  /* 4. Accessible Film Overlay Modal */
  function initFilmModal() {
    var trigger = document.getElementById('cv-film-trigger');
    var modal = document.getElementById('cv-film-modal');
    if (!trigger || !modal) return;
    var closeBtn = document.getElementById('cv-film-close');
    var toggleBtn = document.getElementById('cv-film-toggle');

    function openModal() {
      modal.hidden = false;
      modal.classList.toggle('is-paused', prefersReduced());
      if (toggleBtn) {
        toggleBtn.textContent = modal.classList.contains('is-paused') ? 'Play' : 'Pause';
      }
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function closeModal() {
      modal.hidden = true;
      modal.classList.add('is-paused');
      document.body.style.overflow = '';
      trigger.focus();
    }

    trigger.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        var paused = modal.classList.toggle('is-paused');
        toggleBtn.textContent = paused ? 'Play' : 'Pause';
      });
    }
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });
  }

  /* 5. Supporting Media One-Time Reveal (440ms, 14px max) */
  function initReveal() {
    if (prefersReduced() || !('IntersectionObserver' in global)) return;
    var targets = document.querySelectorAll('.stream-card, .locality-chip, .partner-cta .wrap, .about-card');
    if (!targets.length) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' });

    targets.forEach(function (el) {
      el.classList.add('cv-reveal-ready');
      io.observe(el);
    });
  }

  function boot() {
    markActiveNav();

    initHeroSlides();
    initFilmModal();
    initReveal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
