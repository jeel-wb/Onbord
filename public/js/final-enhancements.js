/* ONBOARDS — Final Targeted Enhancements Controller
   1. Atlas-style animated visual navbar dropdowns + Mobile Drawer
   2. Hero cursor/touch-reactive mascot eyes + wind-responsive breathwork particles
   3. Upgraded Switchboard illustrated preview sync
*/
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 1. ATLAS-STYLE TOP NAV DROPDOWNS & MOBILE DRAWER ────────────────────
  var navItems = Array.prototype.slice.call(document.querySelectorAll('.ob-nav-item[data-dropdown]'));
  var closeTimer = null;
  function closeAllDropdowns() {
    window.clearTimeout(closeTimer);
    navItems.forEach(function (item) {
      item.classList.remove('is-open');
      var btn = item.querySelector('.ob-nav-trigger');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }
  navItems.forEach(function (item) {
    var btn = item.querySelector('.ob-nav-trigger');
    var panel = item.querySelector('.ob-nav-panel');
    var hoverOpenedAt = 0;
    if (!btn) return;

    function openItem() {
      window.clearTimeout(closeTimer);
      navItems.forEach(function (other) {
        if (other !== item) {
          other.classList.remove('is-open');
          var ob = other.querySelector('.ob-nav-trigger');
          if (ob) ob.setAttribute('aria-expanded', 'false');
        }
      });
      item.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
    }

    function scheduleClose() {
      window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(function () {
        item.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      }, 240);
    }

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var wasOpen = item.classList.contains('is-open');
      // If hover just opened this dropdown within 450ms, clicking keeps it open instead of slamming it shut
      if (wasOpen && (Date.now() - hoverOpenedAt < 450)) {
        openItem();
        return;
      }
      if (wasOpen) {
        closeAllDropdowns();
      } else {
        openItem();
      }
    });

    item.addEventListener('mouseenter', function () {
      if (window.innerWidth > 1060) {
        if (!item.classList.contains('is-open')) hoverOpenedAt = Date.now();
        openItem();
      }
    });
    item.addEventListener('mouseleave', function () {
      if (window.innerWidth > 1060) {
        scheduleClose();
      }
    });
    if (panel) {
      panel.addEventListener('mouseenter', function () {
        window.clearTimeout(closeTimer);
      });
      panel.addEventListener('mouseleave', function () {
        if (window.innerWidth > 1060) scheduleClose();
      });
    }
  });
  document.addEventListener('click', closeAllDropdowns);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeAllDropdowns();
      closeDrawer();
    }
  });

  // Mobile Drawer
  var burger = document.getElementById('ob-nav-burger');
  var drawer = document.getElementById('ob-mobile-drawer');
  var backdrop = document.getElementById('ob-drawer-backdrop');
  var drawerClose = document.getElementById('ob-drawer-close');

  function openDrawer() {
    if (!drawer || !backdrop) return;
    drawer.classList.add('is-open');
    backdrop.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    if (burger) burger.setAttribute('aria-expanded', 'true');
  }
  function closeDrawer() {
    if (!drawer || !backdrop) return;
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    if (burger) burger.setAttribute('aria-expanded', 'false');
  }
  if (burger) burger.addEventListener('click', openDrawer);
  if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
  if (backdrop) backdrop.addEventListener('click', closeDrawer);
  if (drawer) {
    drawer.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', closeDrawer);
    });
  }

  // ── 2. HERO CURSOR/TOUCH-REACTIVE MASCOT EYES ───────────────────────────
  var hero = document.getElementById('jb-hero');
  var mascot = document.getElementById('jb-mascot');
  var pupils = mascot ? Array.prototype.slice.call(mascot.querySelectorAll('.jb-mascot__pupil')) : [];

  if (hero && mascot && pupils.length && !prefersReduced) {
    function moveEyes(clientX, clientY) {
      var rect = mascot.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var angle = Math.atan2(clientY - cy, clientX - cx);
      var dist = Math.min(4.2, Math.hypot(clientX - cx, clientY - cy) / 48);
      var tx = Math.cos(angle) * dist;
      var ty = Math.sin(angle) * dist;
      pupils.forEach(function (p) {
        p.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0)';
      });
    }
    window.addEventListener('pointermove', function (e) {
      if (window.scrollY < window.innerHeight * 1.1) {
        moveEyes(e.clientX, e.clientY);
      }
    }, { passive: true });
    hero.addEventListener('touchmove', function (e) {
      if (e.touches && e.touches[0]) {
        moveEyes(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });
  }

  // ── 3. HERO WIND-REACTIVE BREATHWORK PARTICLES ──────────────────────────
  var pCanvas = document.getElementById('ob-hero-particles');
  if (pCanvas && hero && !prefersReduced) {
    var ctx = pCanvas.getContext('2d');
    var particles = [];
    var count = window.innerWidth < 768 ? 16 : 30;
    var heroVisible = true;

    function resizeCanvas() {
      var r = hero.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      pCanvas.width = Math.max(1, Math.floor(r.width * dpr));
      pCanvas.height = Math.max(1, Math.floor(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    var pointerDriftX = 0;
    var pointerDriftY = 0;
    hero.addEventListener('pointermove', function (e) {
      var rect = hero.getBoundingClientRect();
      pointerDriftX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 0.55;
      pointerDriftY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 0.35;
    }, { passive: true });

    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * hero.offsetWidth,
        y: Math.random() * hero.offsetHeight,
        r: 2.2 + Math.random() * 3.8,
        vx: 0.25 + Math.random() * 0.48,
        vy: -0.14 + Math.random() * 0.28,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.025,
        leaf: i % 3 === 0,
        alpha: 0.16 + Math.random() * 0.26
      });
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        heroVisible = entries[0] && entries[0].isIntersecting;
      }, { threshold: 0.05 }).observe(hero);
    }

    function drawParticles() {
      if (heroVisible) {
        var w = hero.offsetWidth;
        var h = hero.offsetHeight;
        var windy = hero.getAttribute('data-wind-state') === 'on';
        var boost = windy ? 3.9 : 1.0;
        ctx.clearRect(0, 0, w, h);
        for (var j = 0; j < particles.length; j++) {
          var pt = particles[j];
          pt.x += pt.vx * boost + pointerDriftX * (windy ? 1.4 : 0.7);
          pt.y += pt.vy + Math.sin(pt.x * 0.014) * (windy ? 0.52 : 0.14) + pointerDriftY * 0.45;
          pt.rot += pt.vrot * (windy ? 2.6 : 1.0);
          if (pt.x > w + 16) pt.x = -16;
          if (pt.x < -16) pt.x = w + 16;
          if (pt.y < -16) pt.y = h + 16;
          if (pt.y > h + 16) pt.y = -16;

          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot);
          ctx.fillStyle = windy
            ? 'rgba(35, 83, 71, ' + (pt.alpha * 1.18).toFixed(2) + ')'
            : 'rgba(111, 168, 134, ' + pt.alpha.toFixed(2) + ')';
          if (pt.leaf) {
            ctx.beginPath();
            ctx.ellipse(0, 0, pt.r * 1.8, pt.r * 0.78, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, pt.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
      window.requestAnimationFrame(drawParticles);
    }
    window.requestAnimationFrame(drawParticles);
  }

  // ── 4. SWITCHBOARD ILLUSTRATED PREVIEW SYNC ─────────────────────────────
  var swBoard = document.getElementById('ob3d-space-switchboard');
  var swImg = document.getElementById('ob-sw-preview-img');
  var swCap = document.getElementById('ob-sw-preview-cap');
  if (swBoard && swImg) {
    function syncSwitchVisual() {
      var active = {};
      swBoard.querySelectorAll('.ob3d-sw-btn').forEach(function (b) {
        active[b.getAttribute('data-sw-key')] = b.getAttribute('aria-checked') === 'true';
      });
      if (active.kids && !active.edu) {
        swImg.src = '/assets/images/illus-playzones.webp';
        if (swCap) swCap.textContent = 'Indoor Soft-Play Arenas & Verified Kids Venues';
      } else if (active.edu && !active.kids) {
        swImg.src = '/assets/images/illus-tuitions.webp';
        if (swCap) swCap.textContent = 'Verified Tuitions, Institutes & Study Spaces';
      } else if (active.weekend || active.free) {
        swImg.src = '/assets/images/illus-maker-labs.webp';
        if (swCap) swCap.textContent = 'Weekend STEM Maker Labs, Free Demos & Camps';
      } else {
        swImg.src = '/assets/images/illus-tuitions.webp';
        if (swCap) swCap.textContent = 'Unified Ahmedabad Education & Kids Discovery';
      }
    }
    swBoard.querySelectorAll('.ob3d-sw-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        window.setTimeout(syncSwitchVisual, 30);
      });
    });
  }
})();
