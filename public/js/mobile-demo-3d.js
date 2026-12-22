/**
 * ONBOARDS — 3D Mobile & Cartoon Story Controller (public/js/mobile-demo-3d.js)
 * Preserves the existing ONBOARDS phone UI and synchronizes it with the continuous
 * Three.js 3D cartoon character across 5 scroll-controlled stages:
 *   0: Discover -> 1: Available Slots & Seats -> 2: Select -> 3: Sign-In -> 4: Confirm
 * Supports forward & reverse scroll scrubbing, step buttons, prev/next, keyboard arrows,
 * and clean static stepped fallback under prefers-reduced-motion.
 */
(function (global) {
  'use strict';

  const SCENE_TRANSFORMS = [
    'rotateY(-12deg) rotateX(5deg) translateY(0px)',
    'rotateY(-6deg) rotateX(3deg) translateY(-4px)',
    'rotateY(2deg) rotateX(2deg) translateY(-6px)',
    'rotateY(9deg) rotateX(4deg) translateY(-4px)',
    'rotateY(0deg) rotateX(0deg) translateY(-8px) scale(1.02)'
  ];

  function initMobileDemo() {
    const section = document.getElementById('ob-fx-wave-section');
    const device = document.getElementById('ob-phone-device');
    const counter = document.getElementById('ob-demo-counter');
    if (!section || !device || section.dataset.obDemoInit === '1') return;
    section.dataset.obDemoInit = '1';

    const stepBtns = Array.from(section.querySelectorAll('[data-demo-step]'));
    const scenes = Array.from(section.querySelectorAll('[data-phone-scene]'));
    const prevBtn = document.getElementById('ob-demo-prev');
    const nextBtn = document.getElementById('ob-demo-next');
    const prefersReduced =
      global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let current = 0;
    let userLockedUntil = 0;

    function syncCartoon(progress) {
      if (typeof global.__obCartoonSetProgress === 'function') {
        global.__obCartoonSetProgress(progress);
      }
    }

    function applyStep(idx, fromUser, explicitProgress) {
      const clamped = Math.max(0, Math.min(scenes.length - 1, idx));
      current = clamped;
      if (fromUser) userLockedUntil = Date.now() + 2600;

      stepBtns.forEach((btn, i) => {
        const active = i === clamped;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-current', active ? 'step' : 'false');
      });

      scenes.forEach((sc, i) => {
        const active = i === clamped;
        sc.classList.toggle('is-active', active);
        sc.setAttribute('aria-hidden', active ? 'false' : 'true');
      });

      if (!prefersReduced) {
        device.style.transform = SCENE_TRANSFORMS[clamped] || SCENE_TRANSFORMS[0];
      } else {
        device.style.transform = 'none';
      }

      if (counter) {
        counter.textContent = `Scene 0${clamped + 1} / 0${scenes.length}`;
      }
      if (prevBtn) prevBtn.disabled = clamped === 0;
      if (nextBtn) nextBtn.disabled = clamped === scenes.length - 1;

      const p = typeof explicitProgress === 'number'
        ? explicitProgress
        : (scenes.length > 1 ? clamped / (scenes.length - 1) : 0);
      syncCartoon(p);
    }

    stepBtns.forEach((btn, i) => {
      btn.addEventListener('click', () => applyStep(i, true));
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => applyStep(current - 1, true));
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => applyStep(current + 1, true));
    }

    section.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        if (document.activeElement && section.contains(document.activeElement) && document.activeElement.matches('[data-demo-step]')) {
          e.preventDefault();
          applyStep((current + 1) % scenes.length, true);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        if (document.activeElement && section.contains(document.activeElement) && document.activeElement.matches('[data-demo-step]')) {
          e.preventDefault();
          applyStep((current - 1 + scenes.length) % scenes.length, true);
        }
      }
    });

    // Bidirectional scroll-linked progression (forward on scroll down, reverse on scroll up)
    if (!prefersReduced) {
      let ticking = false;
      const updateFromScroll = () => {
        ticking = false;
        if (Date.now() < userLockedUntil) return;
        const rect = section.getBoundingClientRect();
        const vh = global.innerHeight || 800;
        if (rect.bottom < 0 || rect.top > vh) return;

        let progress;
        const scrollable = section.offsetHeight - vh;
        if (scrollable > 120 && global.innerWidth >= 820) {
          progress = Math.max(0, Math.min(0.999, -rect.top / scrollable));
        } else {
          progress = Math.max(0, Math.min(0.999, (vh * 0.72 - rect.top) / (rect.height + vh * 0.2)));
        }

        const idx = Math.min(scenes.length - 1, Math.floor(progress * scenes.length));
        if (idx !== current) {
          applyStep(idx, false, progress);
        } else {
          syncCartoon(progress);
        }
      };

      global.addEventListener(
        'scroll',
        () => {
          if (!ticking) {
            ticking = true;
            global.requestAnimationFrame(updateFromScroll);
          }
        },
        { passive: true }
      );
    }

    // Subtle 3D tilt on Education & Events entry cards
    if (!prefersReduced) {
      document.querySelectorAll('.ob-split-card').forEach((card) => {
        card.addEventListener('pointermove', (e) => {
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          card.style.transform = `rotateY(${(x * 6).toFixed(2)}deg) rotateX(${(-y * 5).toFixed(2)}deg) translateY(-4px)`;
        });
        card.addEventListener('pointerleave', () => {
          card.style.transform = '';
        });
      });
    }

    applyStep(0, false, 0);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMobileDemo, { once: true });
  } else {
    initMobileDemo();
  }
})(window);
