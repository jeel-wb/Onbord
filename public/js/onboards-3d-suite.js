/* ==========================================================================
   ONBOARDS 3D MOTION SUITE — Self-Contained WebGL + Interactive 3D Engine
   Combines:
   1. Ondel-inspired WebGL Particle Morph Field + Magnetic Cursor Velocity Push
   2. Energy Fibres-inspired WebGL Flowing Light Strands & Radial Iris
   3. Oat & Ember-inspired Interactive 3D Ring Carousel + Glowing Orbit Ribbon
   4. Bowl Room-inspired Interactive 3D Space Explorer & Live Switchboard
   5. Universal A-to-Z 3D Spring Tilt, Specular Sheen & Perspective Scroll Rise
   Zero external CDN dependencies • Full prefers-reduced-motion compliance.
   ========================================================================== */
(function () {
  'use strict';

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. ONDEL-INSPIRED LIVE WEBGL PARTICLE FIELD WITH MAGNETIC CURSOR PUSH
     ------------------------------------------------------------------------ */
  function initWebGLParticleField() {
    if (reducedMotion) return;
    if (document.getElementById('ob3d-particles-canvas')) return;

    const canvas = document.createElement('canvas');
    canvas.id = 'ob3d-particles-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(canvas, document.body.firstChild);

    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) return;

    const isMobile = Math.min(window.innerWidth, window.innerHeight) < 620;
    const COUNT = isMobile ? 900 : 2400;

    // Deterministic seeded PRNG (same organic cloud on every visit)
    let seed = 20261224;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    // Generate 3 distinct 3D formations (Campus Dome, Playzone Starburst, Event Spiral)
    const posA = new Float32Array(COUNT * 2);
    const posB = new Float32Array(COUNT * 2);
    const posC = new Float32Array(COUNT * 2);
    const meta = new Float32Array(COUNT * 4); // size, phase, tint, looseFactor

    for (let i = 0; i < COUNT; i++) {
      // Formation A: Ambient floating dome / arch framing the Janeb hero
      const angA = rand() * Math.PI * 2;
      const radA = 0.28 + Math.pow(rand(), 0.72) * 0.68;
      posA[i * 2] = Math.cos(angA) * radA * 1.15;
      posA[i * 2 + 1] = Math.sin(angA) * radA * 0.85;

      // Formation B: Nautilus / Kids Activity Spiral
      const tB = (i / COUNT) * Math.PI * 6.5;
      const rB = 0.08 + (i / COUNT) * 0.82 + (rand() - 0.5) * 0.14;
      posB[i * 2] = Math.cos(tB) * rB;
      posB[i * 2 + 1] = Math.sin(tB) * rB * 0.78;

      // Formation C: Coral / Celebration Fan
      const branch = Math.floor(rand() * 7);
      const bAng = -Math.PI * 0.85 + (branch / 6) * Math.PI * 0.7 + (rand() - 0.5) * 0.24;
      const bLen = 0.12 + Math.pow(rand(), 0.65) * 0.88;
      posC[i * 2] = Math.cos(bAng) * bLen;
      posC[i * 2 + 1] = -0.65 + Math.abs(Math.sin(bAng)) * bLen * 1.35;

      meta[i * 4] = 1.6 + Math.pow(rand(), 1.8) * 3.8; // point size
      meta[i * 4 + 1] = rand() * Math.PI * 2;          // flicker/drift phase
      meta[i * 4 + 2] = rand();                        // color ramp t
      meta[i * 4 + 3] = 0.4 + rand() * 1.25;           // cursor push responsiveness
    }

    const vsSrc = `
      attribute vec2 aPosA;
      attribute vec2 aPosB;
      attribute vec2 aPosC;
      attribute vec4 aMeta;
      uniform float uTime;
      uniform float uScroll;
      uniform float uDpr;
      uniform vec2 uMouse;
      uniform float uMouseEnergy;
      varying float vTint;
      varying float vGlow;
      varying float vAlpha;

      void main() {
        float m1 = clamp(uScroll * 2.0, 0.0, 1.0);
        float m2 = clamp((uScroll - 0.5) * 2.0, 0.0, 1.0);
        vec2 p = mix(mix(aPosA, aPosB, smoothstep(0.0, 1.0, m1)), aPosC, smoothstep(0.0, 1.0, m2));

        // Rest life: gentle orbital drift
        float ph = aMeta.y;
        p.x += cos(uTime * 0.55 + ph) * 0.012 * aMeta.w;
        p.y += sin(uTime * 0.48 + ph * 1.3) * 0.014 * aMeta.w;

        // Magnetic cursor velocity push (Ondel formula: peaks 1/3 out, zero at center)
        vec2 diff = p - uMouse;
        float dist = length(diff);
        float radius = 0.34;
        float q = clamp(dist / radius, 0.0, 1.0);
        float push = uMouseEnergy * 0.16 * 6.75 * q * (1.0 - q) * (1.0 - q) * aMeta.w;
        vec2 dir = dist > 0.0001 ? normalize(diff) : vec2(0.0, 1.0);
        // Slight tangential bend so particles part loosely
        vec2 perp = vec2(-dir.y, dir.x);
        p += (dir + perp * 0.24 * sin(ph)) * push;

        // Travelling icy-mint shimmer band
        float bandY = 1.2 - mod(uTime * 0.55, 2.4);
        float band = exp(-pow((p.y - bandY) * 5.2, 2.0));

        gl_Position = vec4(p, 0.0, 1.0);
        gl_PointSize = aMeta.x * uDpr * (1.0 + band * 0.35 + (1.0 - q) * uMouseEnergy * 0.45);
        vTint = aMeta.z;
        vGlow = clamp(band * 0.75 + (1.0 - q) * uMouseEnergy * 0.55, 0.0, 1.0);
        vAlpha = 0.26 + 0.24 * sin(uTime * 1.6 + ph) + vGlow * 0.32;
      }
    `;

    const fsSrc = `
      precision mediump float;
      varying float vTint;
      varying float vGlow;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float r = length(c);
        if (r > 0.5) discard;
        float disc = smoothstep(0.5, 0.12, r);
        vec3 deepForest = vec3(0.043, 0.231, 0.180);
        vec3 sage = vec3(0.322, 0.651, 0.514);
        vec3 mint = vec3(0.322, 0.898, 0.659);
        vec3 col = mix(deepForest, mix(sage, mint, vTint), vTint);
        col = mix(col, vec3(0.86, 0.98, 0.92), vGlow * 0.75);
        float a = disc * clamp(vAlpha, 0.05, 0.72);
        gl_FragColor = vec4(col * a, a);
      }
    `;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    function bindAttr(name, data, size) {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }
    bindAttr('aPosA', posA, 2);
    bindAttr('aPosB', posB, 2);
    bindAttr('aPosC', posC, 2);
    bindAttr('aMeta', meta, 4);

    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uScroll = gl.getUniformLocation(prog, 'uScroll');
    const uDpr = gl.getUniformLocation(prog, 'uDpr');
    const uMouse = gl.getUniformLocation(prog, 'uMouse');
    const uMouseEnergy = gl.getUniformLocation(prog, 'uMouseEnergy');

    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    let mx = 0, my = 0, lastMx = 0, lastMy = 0, lastMove = 0, energy = 0, targetEnergy = 0;
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      const now = performance.now();
      const dt = Math.max(0.016, (now - lastMove) / 1000);
      const speed = Math.hypot(nx - lastMx, ny - lastMy) / dt;
      targetEnergy = Math.min(1, speed / 2.2);
      mx = nx; my = ny; lastMx = nx; lastMy = ny; lastMove = now;
    }, { passive: true });

    let smoothScroll = 0;
    let lastT = performance.now();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    function frame(now) {
      if (document.hidden) { requestAnimationFrame(frame); return; }
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;

      if (now - lastMove > 90) targetEnergy = 0;
      const rate = targetEnergy > energy ? 12 : 4.2;
      energy += (targetEnergy - energy) * Math.min(1, dt * rate);

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const rawScroll = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      smoothScroll += (rawScroll - smoothScroll) * Math.min(1, dt * 6);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uTime, now * 0.001);
      gl.uniform1f(uScroll, smoothScroll);
      gl.uniform1f(uDpr, dpr);
      gl.uniform2f(uMouse, mx, my);
      gl.uniform1f(uMouseEnergy, energy);
      gl.drawArrays(gl.POINTS, 0, COUNT);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------------
     2. ENERGY FIBRES-INSPIRED FLOWING LIGHT STRANDS & RADIAL IRIS CANVAS
     ------------------------------------------------------------------------ */
  function initEnergyFibresCanvas() {
    if (reducedMotion) return;
    document.querySelectorAll('.ob3d-fibres-canvas').forEach((canvas) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const STRANDS = window.innerWidth < 640 ? 28 : 54;
      const strands = Array.from({ length: STRANDS }, (_, i) => ({
        angle: (i / STRANDS) * Math.PI * 2,
        phase: i * 0.43,
        speed: 0.7 + (i % 7) * 0.14,
        amp: 14 + (i % 5) * 8,
        hue: i % 3 === 0 ? 'rgba(231,189,100,' : 'rgba(82,229,168,'
      }));

      function size() {
        const rect = canvas.parentElement.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      size();
      window.addEventListener('resize', size, { passive: true });

      function tick(now) {
        if (!document.hidden) {
          const t = now * 0.001;
          const w = canvas.parentElement.clientWidth;
          const h = canvas.parentElement.clientHeight;
          ctx.clearRect(0, 0, w, h);
          ctx.globalCompositeOperation = 'lighter';

          const cx = w * 0.76;
          const cy = h * 0.45;
          for (let i = 0; i < strands.length; i++) {
            const s = strands[i];
            const spread = ((i / strands.length) - 0.5) * 1.45;
            ctx.beginPath();
            ctx.moveTo(w + 20, cy + spread * 40);
            for (let step = 1; step <= 18; step++) {
              const p = step / 18;
              const x = w + 20 - p * (w * 1.05);
              const wave = Math.sin(p * 4.5 + s.phase - t * s.speed) * s.amp * p;
              const y = cy + spread * h * 0.65 * Math.pow(p, 1.15) + wave;
              ctx.lineTo(x, y);
            }
            ctx.strokeStyle = `${s.hue}${(0.12 + 0.08 * Math.sin(t + s.phase)).toFixed(3)})`;
            ctx.lineWidth = 1.25;
            ctx.stroke();
          }

          // Radial Iris Glow
          const irisR = Math.min(w, h) * 0.34;
          const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, irisR);
          grad.addColorStop(0, 'rgba(247, 230, 196, 0.24)');
          grad.addColorStop(0.42, 'rgba(82, 229, 168, 0.12)');
          grad.addColorStop(1, 'rgba(5, 31, 32, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  /* ------------------------------------------------------------------------
     3. OAT & EMBER-INSPIRED INTERACTIVE 3D RING CAROUSEL
     ------------------------------------------------------------------------ */
  function init3DRingCarousels() {
    document.querySelectorAll('[data-ob3d-ring]').forEach((root) => {
      const items = Array.from(root.querySelectorAll('.ob3d-ring-item'));
      const dotsWrap = root.querySelector('.ob3d-ring-controls');
      const stage = root.querySelector('.ob3d-ring-stage');
      if (!items.length || !stage) return;

      let active = 0;
      const total = items.length;
      const dots = [];

      if (dotsWrap) {
        dotsWrap.innerHTML = '';
        items.forEach((_, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ob3d-ring-dot';
          btn.setAttribute('aria-label', `Show spotlight ${idx + 1}`);
          btn.addEventListener('click', () => go(idx));
          dotsWrap.appendChild(btn);
          dots.push(btn);
        });
      }

      function layout() {
        const isSmall = window.innerWidth < 760;
        const rx = isSmall ? 185 : 340;
        const rz = isSmall ? 200 : 320;
        items.forEach((el, idx) => {
          let diff = idx - active;
          if (diff > total / 2) diff -= total;
          if (diff < -total / 2) diff += total;
          const theta = (diff / total) * Math.PI * 2;
          const x = Math.sin(theta) * rx;
          const z = (Math.cos(theta) - 1) * rz;
          const yaw = -theta * 18;
          const scale = 0.78 + 0.22 * ((Math.cos(theta) + 1) * 0.5);
          const op = Math.max(0.18, (Math.cos(theta) + 0.45) / 1.45);
          el.style.transform = `translate3d(${x.toFixed(1)}px, 0px, ${z.toFixed(1)}px) rotateY(${yaw.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
          el.style.opacity = op.toFixed(3);
          el.style.zIndex = String(Math.round(50 + Math.cos(theta) * 40));
          el.classList.toggle('is-active', idx === active);
        });
        dots.forEach((d, i) => d.classList.toggle('is-active', i === active));
      }

      function go(idx) {
        active = ((idx % total) + total) % total;
        layout();
      }

      let startX = null;
      stage.addEventListener('pointerdown', (e) => { startX = e.clientX; });
      stage.addEventListener('pointerup', (e) => {
        if (startX === null) return;
        const dx = e.clientX - startX;
        startX = null;
        if (Math.abs(dx) > 45) {
          go(active + (dx < 0 ? 1 : -1));
        } else if (!e.target.closest('a, button')) {
          const rect = stage.getBoundingClientRect();
          const relX = (e.clientX - rect.left) / rect.width;
          if (relX < 0.34) go(active - 1);
          else if (relX > 0.66) go(active + 1);
        }
      });

      window.addEventListener('resize', layout, { passive: true });
      layout();
    });
  }

  /* ------------------------------------------------------------------------
     4. BOWL ROOM-INSPIRED INTERACTIVE 3D SPACE SWITCHBOARD
     ------------------------------------------------------------------------ */
  function initSpaceSwitchboard() {
    const board = document.getElementById('ob3d-space-switchboard');
    if (!board) return;
    const titleEl = board.querySelector('[data-sw-title]');
    const descEl = board.querySelector('[data-sw-desc]');
    const badgeEl = board.querySelector('[data-sw-badge]');
    const pinsEl = board.querySelector('[data-sw-pins]');
    const switches = Array.from(board.querySelectorAll('.ob3d-sw-btn'));

    const state = { edu: true, kids: true, weekend: true, free: false, qr: true };

    function renderState() {
      const activeTags = [];
      if (state.edu) activeTags.push('Education & Tuitions');
      if (state.kids) activeTags.push('Kids Playzones & Camps');
      if (state.weekend) activeTags.push('Weekend Batches');
      if (state.free) activeTags.push('Free ₹0 Entry');
      if (state.qr) activeTags.push('QR Pickup Safety');

      if (badgeEl) badgeEl.textContent = `${activeTags.length} Live Filters • Ahmedabad (66 Localities)`;
      if (titleEl) {
        titleEl.textContent = state.kids && !state.edu
          ? 'Ahmedabad Kids Playzones, Camps & Workshops'
          : (state.edu && !state.kids ? 'Ahmedabad Institutes, Tuitions & Skill Courses' : 'Unified Ahmedabad Education & Kids Discovery');
      }
      if (descEl) {
        descEl.textContent = state.free
          ? 'Showing verified ₹0 Free Register sessions across Bopal, Satellite, Navrangpura & Vastrapur — zero ₹1 placeholders.'
          : 'Flip any live switch on the left to reshape your Ahmedabad discovery path, or click a locality pin below to jump straight in.';
      }
      if (pinsEl) {
        const pins = [];
        if (state.kids) {
          pins.push({ label: 'Bopal Playzones', href: '/playzone' });
          pins.push({ label: 'Vastrapur STEM Robotics', href: '/kids' });
          pins.push({ label: 'Birthday Concierge', href: '/birthday-party' });
        }
        if (state.edu) {
          pins.push({ label: 'Navrangpura Tuitions', href: '/category.html?category=education' });
          pins.push({ label: 'Satellite Institutes', href: '/institutes.html' });
        }
        if (state.weekend) pins.push({ label: 'Weekend Camps', href: '/camps' });
        if (state.qr) pins.push({ label: 'QR Safety FAQs', href: '/faq/parents' });
        pinsEl.innerHTML = pins.map((p) => `<a class="ob3d-hotspot-pin" href="${p.href}">${p.label}</a>`).join('');
      }
    }

    switches.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-sw-key');
        state[key] = !state[key];
        btn.setAttribute('aria-checked', String(state[key]));
        renderState();
      });
    });
    renderState();
  }

  /* ------------------------------------------------------------------------
     5. UNIVERSAL A-TO-Z 3D CARD TILT, SPECULAR SHEEN & SCROLL RISE
     ------------------------------------------------------------------------ */
  function attach3DCards(root = document) {
    const selector = [
      '.kc-card', '.kc-panel', '.jb-card', '.jb-bento-card', '.jb-service-card',
      '.jb-step-card', '.jb-listing-card', '.jb-stat-card', '.jb-faq-item',
      '.listing-card', '.stream-card', '.category-card', '.stat-card', '.dashboard-card',
      '.ob3d-space-viewport', '.ob3d-switches-panel', '.kc-trust-strip'
    ].join(',');

    const cards = Array.from(root.querySelectorAll(selector));
    if (!cards.length) return;

    const io = (!reducedMotion && 'IntersectionObserver' in window)
      ? new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('ob3d-in');
              io.unobserve(entry.target);
            }
          });
        }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' })
      : null;

    cards.forEach((card, idx) => {
      if (card.dataset.ob3dBound === '1') return;
      card.dataset.ob3dBound = '1';
      card.classList.add('ob3d-card-enhanced');

      if (io) {
        const rect = card.getBoundingClientRect();
        if (rect.top > window.innerHeight * 0.92) {
          card.classList.add('ob3d-reveal-ready');
          card.style.transitionDelay = `${(idx % 4) * 55}ms`;
          io.observe(card);
        }
      }

      if (reducedMotion) return;
      card.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * 7.5;
        const ry = (px - 0.5) * 9.5;
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        card.style.transform = `perspective(1050px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
      }, { passive: true });

      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  function boot() {
    initWebGLParticleField();
    initEnergyFibresCanvas();
    init3DRingCarousels();
    initSpaceSwitchboard();
    attach3DCards(document);

    // Re-bind dynamically injected cards (from /api/kids/listings, /api/kids/home, dashboards)
    if ('MutationObserver' in window) {
      let timer = null;
      const mo = new MutationObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(() => attach3DCards(document), 120);
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
