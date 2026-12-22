/* ONBORDS Minimalist 3D Casa Nopal Architecture: Lenis + Scroll Choreography + 3D Perspective Tilt */
(() => {
  const d = document, root = d.documentElement, $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const sysReduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const store = {
    get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeOut = t => 1 - Math.pow(1 - t, 3);

  let reduce = sysReduce || !!store.get('onbord-reduce-motion');
  const applyMotion = () => {
    d.body.classList.toggle('reduce-motion', reduce);
    const btn = $('#reduce-motion-btn');
    if (btn) {
      btn.setAttribute('aria-checked', String(reduce));
      btn.textContent = `Reduce Motion: ${reduce ? 'On' : 'Off'}`;
    }
  };
  applyMotion();

  /* Smooth scroll */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: .1, anchors: { offset: -96 } });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }

  /* Intro */
  const ready = () => d.body.classList.add('is-ready');
  if (root.classList.contains('intro')) {
    lenis?.stop();
    setTimeout(() => { root.classList.add('intro-out'); setTimeout(ready, 160); }, reduce ? 0 : 270);
    setTimeout(() => {
      root.classList.remove('intro', 'intro-out');
      lenis?.start();
      try { sessionStorage.setItem('onbord-intro', '1'); } catch {}
    }, reduce ? 0 : 650);
  } else {
    requestAnimationFrame(() => requestAnimationFrame(ready));
  }

  /* Word split */
  let wi = 0;
  const splitNode = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = d.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        const w = d.createElement('span'); w.className = 'w';
        const i = d.createElement('span'); i.textContent = part; i.style.setProperty('--d', wi++);
        w.append(i); frag.append(w);
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('dot')) splitNode(n);
  });
  $$('[data-split],[data-scrub]').forEach(el => {
    wi = 0;
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    splitNode(el);
    $$('.w', el).forEach(w => w.setAttribute('aria-hidden', 'true'));
  });

  /* Reveal */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  $$('[data-reveal],[data-split]').forEach(el => io.observe(el));

  /* Pill header */
  const pill = $('[data-header]');
  let lastY = scrollY;
  const onPill = y => {
    if (!pill || d.body.classList.contains('menu-open')) return;
    if (y > 260 && y > lastY + 3) pill.classList.add('is-hidden');
    else if (y < lastY - 3) pill.classList.remove('is-hidden');
    lastY = y;
  };

  /* Overlay menu */
  const mBtn = $('.pill-menu'), ov = $('#overlay'), ovImg = $('.overlay-img img');
  const setMenu = open => {
    if (!mBtn || !ov) return;
    mBtn.setAttribute('aria-expanded', open);
    const lbl = $('.pill-menu-label'); if (lbl) lbl.textContent = open ? 'Close' : 'Menu';
    $$('main, footer, .cookie').forEach(el => { el.inert = open; });
    if (open) {
      ov.hidden = false;
      requestAnimationFrame(() => ov.classList.add('is-open'));
      lenis?.stop();
      pill?.classList.remove('is-hidden');
      setTimeout(() => $('.overlay-nav a')?.focus({ preventScroll: true }), 260);
    } else {
      ov.classList.remove('is-open');
      setTimeout(() => { ov.hidden = true; }, 750);
      lenis?.start();
      mBtn.focus({ preventScroll: true });
    }
    d.body.classList.toggle('menu-open', open);
  };
  mBtn?.addEventListener('click', () => setMenu(mBtn.getAttribute('aria-expanded') !== 'true'));
  d.addEventListener('keydown', e => {
    if (!mBtn || mBtn.getAttribute('aria-expanded') !== 'true') return;
    if (e.key === 'Escape') setMenu(false);
  });
  $$('.overlay-nav a').forEach(a => {
    a.addEventListener('click', () => {
      if (a.getAttribute('href')?.startsWith('#')) setMenu(false);
    });
    a.addEventListener('mouseenter', () => {
      if (!ovImg || !a.dataset.img || ovImg.src.endsWith(a.dataset.img)) return;
      ovImg.style.opacity = 0;
      setTimeout(() => { ovImg.src = a.dataset.img; ovImg.style.opacity = 1; }, 140);
    });
  });

  $('#reduce-motion-btn')?.addEventListener('click', () => {
    reduce = !reduce;
    store.set('onbord-reduce-motion', reduce);
    applyMotion();
    if (window.ONBORD_3D && typeof window.ONBORD_3D.setReducedMotion === 'function') {
      window.ONBORD_3D.setReducedMotion(reduce);
    }
    frame();
  });

  /* Hero mouse image trail */
  const trail = $('[data-trail]');
  if (trail && fine && !reduce) {
    const imgs = trail.dataset.trailImgs.split(',');
    let k = 0, lx = -999, ly = -999, z = 1;
    const spawn = (x, y) => {
      const im = d.createElement('img');
      im.src = imgs[k++ % imgs.length]; im.alt = ''; im.className = 'trail-img';
      im.style.left = x + 'px'; im.style.top = y + 'px'; im.style.zIndex = 5 + (z++ % 35);
      im.style.setProperty('--r', (Math.random() * 12 - 6).toFixed(1) + 'deg');
      trail.append(im);
      setTimeout(() => im.remove(), 1200);
    };
    trail.addEventListener('mousemove', e => {
      if (reduce) return;
      const r = trail.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (Math.hypot(x - lx, y - ly) > 130) { spawn(x, y); lx = x; ly = y; }
    });
  }

  /* 3D Scroll Scenes */
  const expands = $$('[data-expand]'), scrubs = $$('[data-scrub]'), carta = $('[data-carta]'), tHome = $('.ticket--home');
  const par = $$('[data-parallax]');
  const frame = () => {
    const vh = innerHeight;
    if (!reduce) expands.forEach(s => {
      const r = s.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
      const p = clamp(-r.top / (r.height - vh)); const e = easeOut(clamp(p / .6));
      const m = s.querySelector('.expand-media'), c = s.querySelector('.expand-sticky');
      m.style.setProperty('--ix', (22 * (1 - e)).toFixed(2) + '%');
      m.style.setProperty('--iy', (18 * (1 - e)).toFixed(2) + '%');
      m.style.setProperty('--rr', (18 * (1 - e)).toFixed(1) + 'px');
      m.style.setProperty('--rx', (5 * (1 - e)).toFixed(2) + 'deg');
      m.style.setProperty('--s', (1.14 - .14 * e).toFixed(3));
      c.style.setProperty('--o', clamp((p - .48) / .3).toFixed(3));
    });
    scrubs.forEach(s => {
      const r = s.getBoundingClientRect(); if (r.bottom < -50 || r.top > vh + 50) return;
      const ws = s._ws || (s._ws = $$('.w>span', s));
      const p = clamp((vh * .85 - r.top) / (r.height + vh * .35));
      const lit = Math.round(p * ws.length);
      ws.forEach((w, i) => w.classList.toggle('on', i < lit || reduce));
    });
    if (!reduce) par.forEach(el => {
      const r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
      const k = parseFloat(el.dataset.parallax) || .1;
      el.style.transform = `translate3d(0,${((r.top + r.height / 2 - vh / 2) * -k).toFixed(1)}px,0)`;
    });
    if (carta && !reduce) {
      const r = carta.getBoundingClientRect(); const c = clamp((r.top + r.height / 2) / vh, -.5, 1.5);
      carta.style.setProperty('--rot', (-1.5 - c * 2.5).toFixed(2) + 'deg');
      carta.style.setProperty('--ty', ((c - .5) * 36).toFixed(1) + 'px');
    }
    if (tHome && !reduce) {
      const r = tHome.getBoundingClientRect();
      tHome.style.setProperty('--ty', (((r.top + r.height / 2) / vh - .5) * 32).toFixed(1) + 'px');
    }
  };
  let ticking = false;
  const onScroll = () => {
    onPill(scrollY);
    if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; frame(); }); }
  };
  if (lenis) lenis.on('scroll', onScroll); else addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll); frame();

  /* 3D Pointer Card Tilt & Spotlight delegated to js/animations/card-effects.js */

  /* Hover preview */
  const prev = $('.cursor-preview'), prevImg = prev && $('img', prev);
  if (prev && fine) {
    let x = 0, y = 0, cx = 0, cy = 0, raf, on = false;
    const loop = () => {
      cx += (x - cx) * .2; cy += (y - cy) * .2;
      prev.style.transform = `translate3d(${cx + 24}px,${cy - 110}px,0) rotate(${((x - cx) * .04).toFixed(2)}deg)`;
      if (on || Math.abs(x - cx) > .5) raf = requestAnimationFrame(loop);
    };
    $$('[data-preview]').forEach(a => {
      if (!a.dataset.preview) return;
      a.addEventListener('mouseenter', e => {
        prevImg.src = a.dataset.preview;
        if (!on) { x = cx = e.clientX; y = cy = e.clientY; }
        on = true; prev.classList.add('is-on'); cancelAnimationFrame(raf); loop();
      });
      a.addEventListener('mousemove', e => { x = e.clientX; y = e.clientY; });
      a.addEventListener('mouseleave', () => { on = false; prev.classList.remove('is-on'); });
    });
  }

  /* Horizontal slider */
  const track = $('[data-slider]'), bar = $('[data-slide-bar]');
  if (track && bar) {
    const upd = () => {
      const max = track.scrollWidth - track.clientWidth;
      const w = track.clientWidth / track.scrollWidth;
      bar.style.width = (w * 100) + '%';
      bar.style.transform = `translateX(${max ? (track.scrollLeft / max) * ((1 - w) / w) * 100 : 0}%)`;
    };
    track.addEventListener('scroll', upd, { passive: true }); upd();
    $$('[data-slide]').forEach(b => b.addEventListener('click', () => {
      const c = track.firstElementChild;
      track.scrollBy({ left: (+b.dataset.slide) * (c.offsetWidth + 18), behavior: 'smooth' });
    }));
  }

  /* Interactive 3D Showcase Mode Switcher */
  const modeBtns = $$('[data-3d-mode]');
  const setHero3DMode = mode => {
    const targetMode = mode || 'All';
    modeBtns.forEach(btn => {
      const active = (btn.dataset['3dMode'] || 'All') === targetMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if (window.ONBORD_3D && typeof window.ONBORD_3D.setStreamMode === 'function') {
      window.ONBORD_3D.setStreamMode(targetMode);
    }
  };
  modeBtns.forEach(btn => btn.addEventListener('click', () => {
    const mode = btn.dataset['3dMode'] || 'All';
    setHero3DMode(mode);
    if (window.ONBORD_FILTERS && typeof window.ONBORD_FILTERS.applyFilterSelection === 'function') {
      window.ONBORD_FILTERS.applyFilterSelection({ stream: mode === 'All' ? '' : mode });
    }
  }));

  /* Quick Stream Jump from Carta Card & Polaroids into Discovery Section */
  $$('[data-stream-jump]').forEach(a => a.addEventListener('click', () => {
    const stream = a.dataset.streamJump || '';
    setHero3DMode(stream || 'All');
    if (window.ONBORD_FILTERS && typeof window.ONBORD_FILTERS.applyFilterSelection === 'function') {
      window.ONBORD_FILTERS.applyFilterSelection({ stream });
    }
  }));

  /* Quick Locality & Stream Ticket Jump */
  const ticketForm = $('#ticket-jump-form');
  if (ticketForm) {
    const areaSel = $('#ticket-area-select');
    if (areaSel && window.ONBORD_DATA?.AREAS) {
      window.ONBORD_DATA.AREAS.forEach(areaObj => {
        const o = d.createElement('option');
        o.value = areaObj.name;
        o.textContent = areaObj.name + ' (' + areaObj.zone + ')';
        areaSel.append(o);
      });
    }
    ticketForm.addEventListener('submit', e => {
      e.preventDefault();
      const areaVal = $('#ticket-area-select')?.value || '';
      const streamVal = $('#ticket-stream-select')?.value || '';
      if (window.ONBORD_FILTERS && typeof window.ONBORD_FILTERS.applyFilterSelection === 'function') {
        window.ONBORD_FILTERS.applyFilterSelection({ area: areaVal, stream: streamVal });
      }
      $('#discovery-section')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* Footer click-to-stamp */
  const sz = $('[data-stamps]');
  sz?.addEventListener('click', e => {
    if (e.target.closest('a')) return;
    const r = sz.getBoundingClientRect(); const s = d.createElement('span');
    s.className = 'foot-stamp is-new'; s.innerHTML = $('.foot-stamp').innerHTML;
    s.style.setProperty('--x', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    s.style.setProperty('--y', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    s.style.setProperty('--r', (Math.random() * 26 - 13).toFixed(1) + 'deg');
    s.style.opacity = (.32 + Math.random() * .48).toFixed(2);
    sz.append(s);
    const all = $$('.foot-stamp.is-new', sz); if (all.length > 14) all[0].remove();
  });

  /* Footer newsletter demo form */
  $$('[data-form]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const msg = $('.form-msg', f);
    const email = $('input[type=email]', f);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
      if (msg) msg.textContent = 'Please enter a valid email address.';
      return;
    }
    if (msg) msg.textContent = 'Saved locally (Prototype Demo — backend integration pending approval).';
    f.reset();
  }));

  /* Cookie preferences */
  const ck = $('[data-cookie]');
  if (ck) {
    const prefs = $('[data-cookie-prefs]', ck), save = $('[data-cookie-save]', ck);
    const show = () => { ck.hidden = false; requestAnimationFrame(() => ck.classList.add('is-in')); };
    const hide = () => { ck.classList.remove('is-in'); setTimeout(() => { ck.hidden = true; }, 450); };
    const set = (analytics, marketing) => { store.set('onbord-consent', { essential: true, analytics, marketing }); hide(); };
    if (!store.get('onbord-consent')) setTimeout(show, 1400);
    $('[data-cookie-accept]', ck).addEventListener('click', () => set(true, true));
    $('[data-cookie-reject]', ck).addEventListener('click', () => set(false, false));
    $('[data-cookie-custom]', ck).addEventListener('click', e => {
      prefs.hidden = !prefs.hidden; save.hidden = prefs.hidden;
      e.target.textContent = prefs.hidden ? 'Preferences' : 'Hide';
    });
    save.addEventListener('click', () => set($('[name=analytics]', ck).checked, $('[name=marketing]', ck).checked));
    $$('[data-cookie-open]').forEach(b => b.addEventListener('click', () => { prefs.hidden = false; save.hidden = false; show(); }));
  }
})();
