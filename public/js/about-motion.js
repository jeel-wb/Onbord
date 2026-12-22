/**
 * ONBOARDS — Hadrian-Inspired Scroll Choreography & Matrix Canvas Engine
 * (public/js/about-motion.js)
 * Strictly scoped to #ob-hadrian-about:
 *  - Animated dotted/particle matrix <canvas> overlays for Opening, Situation (3),
 *    Mission (1), and Final CTA top/bottom strips (2)
 *  - Pinned < WHAT WE DO > 3-layer progression (Discover -> Connect -> Grow)
 *    with smooth forward & reverse scroll + clickable layer tabs
 *  - Pinned < WHO WE SERVE > 4-layer progression (Students -> Parents ->
 *    Educational Institutions -> Learning & Event Organizers) synced to
 *    window.ONBOARDS_HADRIAN_3D + clickable smooth-scroll audience buttons
 *  - GSAP + ScrollTrigger masked typography reveals (reversible on scroll-up)
 */
(function (global) {
  'use strict';

  const doc = global.document;
  const root = doc.getElementById('ob-hadrian-about');
  if (!root) return;

  const reducedMotion = Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const gsap = global.gsap || null;
  const ScrollTrigger = global.ScrollTrigger || null;
  if (gsap && ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  /* ------------------------------------------------------------------------
     1. Animated Dotted Matrix Canvases (Hadrian Signature Technical Overlays)
     ------------------------------------------------------------------------ */
  const activeCanvases = [];

  function initMatrixCanvases() {
    const canvases = Array.from(root.querySelectorAll('canvas[data-matrix-canvas]'));
    canvases.forEach((canvas, idx) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const theme = canvas.dataset.matrixTheme || 'dark';
      const density = parseInt(canvas.dataset.matrixSpacing || '22', 10);
      const reticle = canvas.dataset.matrixReticle === '1';

      const state = {
        canvas,
        ctx,
        theme,
        density,
        reticle,
        seed: idx * 1.7 + 0.5,
        w: 0,
        h: 0,
        visible: true
      };

      function sizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(global.devicePixelRatio || 1, 2);
        state.w = Math.max(1, Math.floor(rect.width));
        state.h = Math.max(1, Math.floor(rect.height));
        canvas.width = Math.floor(state.w * dpr);
        canvas.height = Math.floor(state.h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      sizeCanvas();
      if ('ResizeObserver' in global) {
        const ro = new ResizeObserver(sizeCanvas);
        ro.observe(canvas);
      }

      if ('IntersectionObserver' in global) {
        const io = new IntersectionObserver((entries) => {
          state.visible = entries[0].isIntersecting;
        }, { threshold: 0.02 });
        io.observe(canvas);
      }

      activeCanvases.push(state);
    });

    function drawFrame(t) {
      const sec = t * 0.001;
      activeCanvases.forEach((s) => {
        if (!s.visible || s.w < 2 || s.h < 2) return;
        const { ctx, w, h, density, theme, seed, reticle } = s;
        ctx.clearRect(0, 0, w, h);

        const cols = Math.ceil(w / density);
        const rows = Math.ceil(h / density);

        for (let r = 0; r <= rows; r++) {
          for (let c = 0; c <= cols; c++) {
            const x = c * density + density * 0.5;
            const y = r * density + density * 0.5;
            const wave = Math.sin(c * 0.45 + sec * 1.15 + seed) * Math.cos(r * 0.45 - sec * 0.85);
            const alpha = theme === 'light'
              ? 0.08 + Math.max(0, wave) * 0.22
              : 0.14 + Math.max(0, wave) * 0.44;
            ctx.fillStyle = theme === 'light'
              ? `rgba(0, 82, 204, ${alpha.toFixed(3)})`
              : `rgba(153, 194, 255, ${alpha.toFixed(3)})`;
            const rad = wave > 0.55 ? 1.7 : 1.05;
            ctx.beginPath();
            ctx.arc(x, y, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (reticle) {
          const cx = w * 0.5;
          const cy = h * 0.5;
          const rr = Math.min(w, h) * 0.26;
          ctx.strokeStyle = 'rgba(204, 224, 255, 0.34)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + sec * 0.12;
            const px = cx + Math.cos(a) * rr;
            const py = cy + Math.sin(a) * rr;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
      });

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    }

    let rafId = requestAnimationFrame(drawFrame);
    global.addEventListener('pagehide', () => cancelAnimationFrame(rafId), { once: true });
  }

  /* ------------------------------------------------------------------------
     2. Pinned < WHAT WE DO > 3-Layer Scroll Choreography (Discover / Connect / Grow)
     ------------------------------------------------------------------------ */
  function initWhatWeDo() {
    const track = doc.getElementById('ob-h-what-track');
    if (!track) return;
    const slides = Array.from(track.querySelectorAll('.ob-h-cap-slide'));
    const tabs = Array.from(track.querySelectorAll('.ob-h-what-tab'));
    const bar = doc.getElementById('ob-h-what-progress-bar');

    function setLayer(idx) {
      const clamped = Math.max(0, Math.min(slides.length - 1, idx));
      track.setAttribute('data-layer', String(clamped));
      slides.forEach((s, i) => s.classList.toggle('is-active', i === clamped));
      tabs.forEach((t, i) => {
        t.classList.toggle('is-active', i === clamped);
        t.setAttribute('aria-selected', i === clamped ? 'true' : 'false');
      });
      if (bar) bar.style.width = (((clamped + 1) / slides.length) * 100).toFixed(2) + '%';
    }

    tabs.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        if (reducedMotion) {
          setLayer(idx);
          return;
        }
        const rect = track.getBoundingClientRect();
        const trackTop = rect.top + global.scrollY;
        const scrollable = Math.max(1, track.offsetHeight - global.innerHeight);
        const targetY = trackTop + scrollable * ((idx + 0.15) / slides.length);
        global.scrollTo({ top: targetY, behavior: 'smooth' });
      });
    });

    if (reducedMotion) {
      setLayer(0);
      return;
    }

    function updateFromScroll() {
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, track.offsetHeight - global.innerHeight);
      const raw = -rect.top / scrollable;
      const progress = Math.max(0, Math.min(0.9999, raw));
      const idx = Math.min(slides.length - 1, Math.floor(progress * slides.length));
      setLayer(idx);
    }

    global.addEventListener('scroll', updateFromScroll, { passive: true });
    updateFromScroll();
  }

  /* ------------------------------------------------------------------------
     3. Pinned < WHO WE SERVE > 4-Layer Audience + 3D Model Sync
     ------------------------------------------------------------------------ */
  const AUDIENCES = [
    {
      desc: 'Helping students across Ahmedabad discover nearby tuitions, skill courses, and workshops with transparent schedules.',
      href: 'category.html?id=tuition',
      cta: 'Explore Student Opportunities'
    },
    {
      desc: 'Helping parents compare verified local programs by neighbourhood and stream with clarity and confidence.',
      href: 'category.html',
      cta: 'Browse Verified Programs'
    },
    {
      desc: 'Helping schools, colleges, and coaching centers reach local learners and manage enquiries and batches.',
      href: 'institutes.html',
      cta: 'View Institutes Directory'
    },
    {
      desc: 'Helping workshop hosts and seminar organizers connect educational events with learners across the city.',
      href: 'category.html?id=event',
      cta: 'Explore Educational Events'
    }
  ];

  function initWhoWeServe() {
    const track = doc.getElementById('ob-h-serve-track');
    if (!track) return;
    const btns = Array.from(track.querySelectorAll('.ob-h-serve-btn'));
    const descEl = doc.getElementById('ob-h-serve-desc');
    const linkEl = doc.getElementById('ob-h-serve-link');
    const linkLabel = doc.getElementById('ob-h-serve-link-label');

    function setAudience(idx) {
      const clamped = Math.max(0, Math.min(AUDIENCES.length - 1, idx));
      btns.forEach((b, i) => {
        b.classList.toggle('is-active', i === clamped);
        b.setAttribute('aria-pressed', i === clamped ? 'true' : 'false');
      });
      if (descEl) descEl.textContent = AUDIENCES[clamped].desc;
      if (linkEl) linkEl.setAttribute('href', AUDIENCES[clamped].href);
      if (linkLabel) linkLabel.textContent = AUDIENCES[clamped].cta;
      if (global.ONBOARDS_HADRIAN_3D && typeof global.ONBOARDS_HADRIAN_3D.setModelIndex === 'function') {
        global.ONBOARDS_HADRIAN_3D.setModelIndex(clamped);
      }
    }

    btns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        if (reducedMotion) {
          setAudience(idx);
          return;
        }
        const rect = track.getBoundingClientRect();
        const trackTop = rect.top + global.scrollY;
        const scrollable = Math.max(1, track.offsetHeight - global.innerHeight);
        const targetY = trackTop + scrollable * ((idx + 0.15) / AUDIENCES.length);
        global.scrollTo({ top: targetY, behavior: 'smooth' });
      });
    });

    if (reducedMotion) {
      setAudience(0);
      return;
    }

    function updateFromScroll() {
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, track.offsetHeight - global.innerHeight);
      const raw = -rect.top / scrollable;
      const progress = Math.max(0, Math.min(0.9999, raw));
      const idx = Math.min(AUDIENCES.length - 1, Math.floor(progress * AUDIENCES.length));
      setAudience(idx);
    }

    global.addEventListener('scroll', updateFromScroll, { passive: true });
    updateFromScroll();
  }

  /* ------------------------------------------------------------------------
     4. Masked Typography & Staggered Row Reveals (Forward & Reverse)
     ------------------------------------------------------------------------ */
  function initReveals() {
    if (!gsap || !ScrollTrigger || reducedMotion) return;

    root.querySelectorAll('.ob-h-mask > span').forEach((span) => {
      gsap.fromTo(
        span,
        { yPercent: 108, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.78,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: span.closest('.ob-h-mask'),
            start: 'top 90%',
            toggleActions: 'play none none reverse'
          }
        }
      );
    });

    root.querySelectorAll('.ob-h-sit-row').forEach((row) => {
      gsap.fromTo(
        row,
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.72,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: row,
            start: 'top 84%',
            toggleActions: 'play none none reverse'
          }
        }
      );
    });
  }

  function boot() {
    initMatrixCanvases();
    initWhatWeDo();
    initWhoWeServe();
    initReveals();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})(window);
