/**
 * ONBORD — Three-Slide Hero Carousel Controller (js/carousel.js)
 * Features:
 * - Configurable from window.ONBORD_DATA.HERO_SLIDES
 * - Automatic rotation (6000ms) with timer-overlap prevention
 * - Pause on mouse hover & keyboard focus inside carousel
 * - Respects prefers-reduced-motion: reduce
 * - Manual Prev / Next / Indicator dots / Pause-Play toggle
 * - Interactive stream pills & CTA actions integrated with discovery filters
 */
(function (global) {
  'use strict';

  function initHeroCarousel() {
    const carouselEl = document.getElementById('hero-carousel');
    if (!carouselEl || !global.ONBORD_DATA) return;

    const slides = Array.from(carouselEl.querySelectorAll('.hero-slide'));
    const dots = Array.from(carouselEl.querySelectorAll('.carousel-dot'));
    const sideDots = Array.from(carouselEl.querySelectorAll('.hero-side-dot'));
    const prevBtn = document.getElementById('carousel-prev');
    const nextBtn = document.getElementById('carousel-next');
    const pauseBtn = document.getElementById('carousel-pause-toggle');
    const statusLiveEl = document.getElementById('carousel-live-status');

    if (slides.length === 0) return;

    const INTERVAL_MS = 6000;
    const reducedMotionQuery = global.matchMedia
      ? global.matchMedia('(prefers-reduced-motion: reduce)')
      : { matches: false };

    let currentIndex = 0;
    let timerId = null;
    let isHovered = false;
    let isFocusedInside = false;
    let isManuallyPaused = Boolean(reducedMotionQuery.matches);

    function stopTimer() {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function updatePauseButtonUI() {
      if (!pauseBtn) return;
      const paused = isManuallyPaused || reducedMotionQuery.matches;
      pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pauseBtn.setAttribute(
        'aria-label',
        paused ? 'Resume automatic slide rotation' : 'Pause automatic slide rotation'
      );
      const labelSpan = pauseBtn.querySelector('.carousel-pause-label');
      if (labelSpan) {
        labelSpan.textContent = paused ? 'Autoplay Paused' : 'Autoplay On';
      }
    }

    function startTimerIfAllowed() {
      stopTimer();
      if (isManuallyPaused || isHovered || isFocusedInside || reducedMotionQuery.matches) {
        return;
      }
      timerId = setInterval(function () {
        goToSlide((currentIndex + 1) % slides.length, false);
      }, INTERVAL_MS);
    }

    function goToSlide(targetIndex, announceToScreenReader) {
      const total = slides.length;
      currentIndex = ((targetIndex % total) + total) % total;

      slides.forEach(function (slide, idx) {
        const active = idx === currentIndex;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', active ? 'false' : 'true');
      });

      dots.forEach(function (dot, idx) {
        const active = idx === currentIndex;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      sideDots.forEach(function (sDot, idx) {
        sDot.classList.toggle('is-active', idx === currentIndex);
      });

      if (announceToScreenReader && statusLiveEl) {
        const slideTitle = slides[currentIndex].getAttribute('data-slide-title') || ('Slide ' + (currentIndex + 1));
        statusLiveEl.textContent = 'Showing ' + slideTitle + ' (' + (currentIndex + 1) + ' of ' + total + ')';
      }
    }

    // Previous / Next buttons
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        goToSlide(currentIndex - 1, true);
        startTimerIfAllowed();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        goToSlide(currentIndex + 1, true);
        startTimerIfAllowed();
      });
    }

    // Indicator dots
    dots.forEach(function (dot, idx) {
      dot.addEventListener('click', function () {
        goToSlide(idx, true);
        startTimerIfAllowed();
      });
    });

    sideDots.forEach(function (sDot, idx) {
      sDot.addEventListener('click', function () {
        goToSlide(idx, true);
        startTimerIfAllowed();
      });
    });

    // Pause / Resume toggle
    if (pauseBtn) {
      pauseBtn.addEventListener('click', function () {
        isManuallyPaused = !isManuallyPaused;
        updatePauseButtonUI();
        if (isManuallyPaused) {
          stopTimer();
        } else {
          startTimerIfAllowed();
        }
      });
    }

    // Hover pause on desktop
    carouselEl.addEventListener('mouseenter', function () {
      isHovered = true;
      stopTimer();
    });

    carouselEl.addEventListener('mouseleave', function () {
      isHovered = false;
      startTimerIfAllowed();
    });

    // Keyboard focus pause inside carousel
    carouselEl.addEventListener('focusin', function () {
      isFocusedInside = true;
      stopTimer();
    });

    carouselEl.addEventListener('focusout', function (e) {
      if (!carouselEl.contains(e.relatedTarget)) {
        isFocusedInside = false;
        startTimerIfAllowed();
      }
    });

    // Keyboard Left/Right arrow navigation when focused inside carousel
    carouselEl.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToSlide(currentIndex - 1, true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToSlide(currentIndex + 1, true);
      }
    });

    // Reduced motion listener
    if (reducedMotionQuery.addEventListener) {
      reducedMotionQuery.addEventListener('change', function (e) {
        if (e.matches) {
          stopTimer();
        } else if (!isManuallyPaused) {
          startTimerIfAllowed();
        }
        updatePauseButtonUI();
      });
    }

    // Wire up Hero Slide interactive stream chips & filter CTAs
    carouselEl.addEventListener('click', function (e) {
      const streamChip = e.target.closest('[data-hero-stream]');
      if (streamChip) {
        const streamVal = streamChip.getAttribute('data-hero-stream');
        const areaVal = streamChip.getAttribute('data-hero-area') || '';
        if (global.ONBORD_FILTERS && typeof global.ONBORD_FILTERS.applyFilterSelection === 'function') {
          global.ONBORD_FILTERS.applyFilterSelection({
            area: areaVal || undefined,
            stream: streamVal
          });
        }
        const targetEl = document.getElementById('discovery-section');
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }

      const areaCta = e.target.closest('[data-hero-filter-area]');
      if (areaCta) {
        e.preventDefault();
        const areaName = areaCta.getAttribute('data-hero-filter-area');
        if (global.ONBORD_FILTERS && typeof global.ONBORD_FILTERS.applyFilterSelection === 'function') {
          global.ONBORD_FILTERS.applyFilterSelection({ area: areaName });
        }
        const targetEl = document.getElementById('discovery-section');
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });

    updatePauseButtonUI();
    goToSlide(0, false);
    startTimerIfAllowed();
  }

  global.ONBORD_CAROUSEL = {
    init: initHeroCarousel
  };
})(window);
