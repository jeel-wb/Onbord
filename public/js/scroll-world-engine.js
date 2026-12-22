/**
 * ONBOARDS — Scroll-World Scrub Engine (public/js/scroll-world-engine.js)
 * Portable, zero-dependency scroll-scrubbed camera journey engine.
 *
 * Dual-Mode Architecture:
 * 1. Video Chain Mode (when scene.clip MP4s are supplied):
 *    - Fetches clips as in-memory Blobs (always seekable even without HTTP Range headers)
 *    - Scrubs video.currentTime from scroll position with rAF smoothing & seek coalescing
 *    - Supports optional connectors[], clipMobile, connectorsMobile, iOS priming, & seam crossfades
 * 2. High-Fidelity Still-Camera Mode (default out-of-the-box with zero video bloat):
 *    - Continuously drives smooth camera zoom, pan, and seamless crossfades across all N scenes
 *    - Pinned editorial copy per beat + interactive route rail (01..N) + reduced-motion fallback
 */
(function (global) {
  'use strict';

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function mountScrollWorld(container, config) {
    if (!container || !config || !Array.isArray(config.sections) || !config.sections.length) return null;

    const sections = config.sections;
    const isReduced = Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const isMobile = Boolean(global.matchMedia && global.matchMedia('(max-width: 860px), (pointer: coarse)').matches);
    const vhPerScene = isMobile ? (config.mobileVhPerScene || 82) : (config.vhPerScene || 105);

    container.classList.add('sw-world-host');
    container.style.setProperty('--sw-total-height', (sections.length * vhPerScene) + 'vh');

    const layersHtml = sections.map((sec, i) => {
      const poster = (isMobile && sec.stillMobile) ? sec.stillMobile : sec.still;
      const clipUrl = (isMobile && sec.clipMobile) ? sec.clipMobile : sec.clip;
      return (
        '<div class="sw-layer ' + (i === 0 ? 'is-active' : '') + '" data-sw-layer="' + i + '">' +
          '<img class="sw-still" src="' + esc(poster) + '" alt="' + esc(sec.title) + '" loading="' + (i < 2 ? 'eager' : 'lazy') + '">' +
          (clipUrl && !isReduced
            ? '<video class="sw-video" muted playsinline preload="metadata" data-sw-src="' + esc(clipUrl) + '" aria-hidden="true"></video>'
            : '') +
        '</div>'
      );
    }).join('');

    const railHtml = sections.map((sec, i) =>
      '<button type="button" class="sw-rail__dot ' + (i === 0 ? 'is-active' : '') + '" data-sw-jump="' + i + '" aria-label="Jump to ' + esc(sec.label) + '">' +
        '<span class="sw-rail__num">0' + (i + 1) + '</span>' +
        '<span class="sw-rail__lbl">' + esc(sec.label) + '</span>' +
      '</button>'
    ).join('');

    container.innerHTML =
      '<div class="sw-sticky">' +
        '<div class="sw-stage">' +
          layersHtml +
          '<div class="sw-scrim" aria-hidden="true"></div>' +
          '<div class="sw-copy-wrap">' +
            '<p class="sw-eyebrow" id="sw-eyebrow">' + esc(sections[0].eyebrow) + '</p>' +
            '<h2 class="sw-title" id="sw-title">' + esc(sections[0].title) + '</h2>' +
            '<p class="sw-body" id="sw-body">' + esc(sections[0].body) + '</p>' +
            '<div class="sw-actions">' +
              '<a class="btn btn-sm" id="sw-cta" href="' + esc(sections[0].href || 'category.html') + '">' + esc(sections[0].ctaLabel || 'Explore Stream') + ' &rarr;</a>' +
              '<span class="sw-progress-pill" id="sw-progress-pill">01 / 0' + sections.length + '</span>' +
            '</div>' +
          '</div>' +
          '<nav class="sw-rail" aria-label="Ahmedabad Learning Journey">' + railHtml + '</nav>' +
        '</div>' +
      '</div>';

    const layers = Array.from(container.querySelectorAll('.sw-layer'));
    const railDots = Array.from(container.querySelectorAll('.sw-rail__dot'));
    const eyebrowEl = container.querySelector('#sw-eyebrow');
    const titleEl = container.querySelector('#sw-title');
    const bodyEl = container.querySelector('#sw-body');
    const ctaEl = container.querySelector('#sw-cta');
    const pillEl = container.querySelector('#sw-progress-pill');

    // Blob-backed video loader for seekability when MP4 clips are present
    const videoStates = layers.map((layer) => {
      const video = layer.querySelector('video.sw-video');
      if (!video) return null;
      const st = { video, loaded: false, seeking: false, pendingTime: null, ready: false };
      const src = video.getAttribute('data-sw-src');
      if (src) {
        fetch(src)
          .then((r) => (r.ok ? r.blob() : null))
          .then((blob) => {
            if (!blob) return;
            video.src = URL.createObjectURL(blob);
            video.addEventListener('loadedmetadata', () => { st.ready = true; }, { once: true });
            video.addEventListener('seeked', () => {
              st.seeking = false;
              if (st.pendingTime !== null) {
                const t = st.pendingTime;
                st.pendingTime = null;
                seekVideo(st, t);
              }
            });
            st.loaded = true;
          })
          .catch(() => {});
      }
      return st;
    });

    function seekVideo(st, targetTime) {
      if (!st || !st.ready || !st.video.duration) return;
      const clamped = clamp(targetTime, 0, Math.max(0, st.video.duration - 0.04));
      if (st.seeking) {
        st.pendingTime = clamped;
        return;
      }
      if (Math.abs(st.video.currentTime - clamped) < 0.02) return;
      st.seeking = true;
      try { st.video.currentTime = clamped; } catch (_e) { st.seeking = false; }
    }

    // iOS first-touch priming for muted videos
    let primed = false;
    function primeVideos() {
      if (primed) return;
      primed = true;
      videoStates.forEach((st) => {
        if (!st) return;
        st.video.play().then(() => { st.video.pause(); }).catch(() => {});
      });
    }
    global.addEventListener('touchstart', primeVideos, { passive: true, once: true });

    let activeIdx = 0;
    let targetProgress = 0;
    let smoothProgress = 0;
    let rafId = null;
    let lastWidth = global.innerWidth;

    function updateCopy(idx) {
      if (idx === activeIdx) return;
      activeIdx = idx;
      const sec = sections[idx];
      if (eyebrowEl) eyebrowEl.textContent = sec.eyebrow || '';
      if (titleEl) titleEl.textContent = sec.title || '';
      if (bodyEl) bodyEl.textContent = sec.body || '';
      if (ctaEl) {
        ctaEl.href = sec.href || 'category.html';
        ctaEl.innerHTML = esc(sec.ctaLabel || 'Explore Stream') + ' &rarr;';
      }
      if (pillEl) pillEl.textContent = '0' + (idx + 1) + ' / 0' + sections.length;
      railDots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
    }

    function computeScrollProgress() {
      const rect = container.getBoundingClientRect();
      const scrollable = Math.max(1, container.offsetHeight - global.innerHeight);
      return clamp(-rect.top / scrollable, 0, 1);
    }

    function renderFrame(progress) {
      const totalSegments = sections.length;
      const scaled = progress * (totalSegments - 0.001);
      const idx = clamp(Math.floor(scaled), 0, totalSegments - 1);
      const localT = clamp(scaled - idx, 0, 1);

      updateCopy(idx);

      layers.forEach((layer, i) => {
        const still = layer.querySelector('.sw-still');
        const vst = videoStates[i];
        let opacity = 0;
        let scale = 1.02;
        let panX = 0;

        if (i === idx) {
          // Crossfade out gently near the final 16% of the beat into the next scene
          const fadeOut = (i < totalSegments - 1 && localT > 0.84) ? (1 - (localT - 0.84) / 0.16) : 1;
          opacity = fadeOut;
          scale = isReduced ? 1 : lerp(1.0, 1.13, localT);
          panX = isReduced ? 0 : lerp(0, i % 2 === 0 ? -1.8 : 1.8, localT);
          if (vst && vst.ready) {
            vst.video.style.opacity = '1';
            seekVideo(vst, localT * vst.video.duration);
          }
        } else if (i === idx + 1 && localT > 0.84) {
          const fadeIn = (localT - 0.84) / 0.16;
          opacity = fadeIn;
          scale = isReduced ? 1 : lerp(1.06, 1.0, fadeIn);
          panX = 0;
        }

        layer.style.opacity = opacity.toFixed(3);
        layer.style.zIndex = opacity > 0 ? (i === idx ? '2' : '3') : '0';
        if (still && !isReduced) {
          still.style.transform = 'scale(' + scale.toFixed(4) + ') translate3d(' + panX.toFixed(2) + '%, 0, 0)';
        }
      });
    }

    function tick() {
      targetProgress = computeScrollProgress();
      smoothProgress = isReduced ? targetProgress : lerp(smoothProgress, targetProgress, 0.14);
      renderFrame(smoothProgress);
      if (Math.abs(targetProgress - smoothProgress) > 0.0008) {
        rafId = global.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    function onScroll() {
      if (!rafId) rafId = global.requestAnimationFrame(tick);
    }

    global.addEventListener('scroll', onScroll, { passive: true });
    global.addEventListener('resize', () => {
      // Ignore mobile URL-bar height-only resizes so the page never jumps
      if (isMobile && global.innerWidth === lastWidth) return;
      lastWidth = global.innerWidth;
      onScroll();
    });

    railDots.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetIdx = Number(btn.getAttribute('data-sw-jump')) || 0;
        const scrollable = Math.max(1, container.offsetHeight - global.innerHeight);
        const top = container.getBoundingClientRect().top + global.scrollY + (targetIdx / sections.length) * scrollable + 12;
        global.scrollTo({ top, behavior: isReduced ? 'auto' : 'smooth' });
      });
    });

    renderFrame(0);
    return { destroy() { global.removeEventListener('scroll', onScroll); } };
  }

  global.mountScrollWorld = mountScrollWorld;
})(window);
