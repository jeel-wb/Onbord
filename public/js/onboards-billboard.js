/* ==========================================================================
   ONBOARDS — SIGNATURE BILLBOARD CONTROLLER + CHITRA-INSPIRED SCROLL MOTION
   Combines:
   - Optional lightweight Three.js twilight atmosphere (auto-pauses off-screen)
   - GSAP ScrollTrigger scrubbed expanding circular video mask & editorial parallax
   - Accessible 4-beat Ahmedabad outdoor hoarding (@onbords) with 2.5D fallback
   - Interactive 5-step visual booking timeline
   ========================================================================== */
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 1. BILLBOARD BEAT CONTROLLER ─────────────────────────────────────────
  var runway = document.getElementById('ob-billboard');
  var assembly = document.getElementById('ob-bb-assembly');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.ob-bb-slide'));
  var beatBtns = Array.prototype.slice.call(document.querySelectorAll('.ob-bb-beat-btn'));
  var progressFill = document.getElementById('ob-bb-progress-fill');
  var progressLabel = document.getElementById('ob-bb-progress-label');
  var currentBeat = 0;

  function setBeat(idx) {
    if (!slides.length) return;
    currentBeat = Math.max(0, Math.min(slides.length - 1, idx));
    slides.forEach(function (s, i) {
      var active = i === currentBeat;
      s.classList.toggle('is-active', active);
      s.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    beatBtns.forEach(function (b, i) {
      var active = i === currentBeat;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (progressFill) {
      progressFill.style.width = ((currentBeat + 1) / slides.length * 100).toFixed(0) + '%';
    }
    if (progressLabel) {
      progressLabel.textContent = '0' + (currentBeat + 1) + ' / 0' + slides.length;
    }
  }

  beatBtns.forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      setBeat(idx);
    });
  });

  // Subtle 2.5D pointer perspective tilt on desktop only (respects reduced motion)
  if (runway && assembly && !prefersReduced && window.matchMedia('(pointer: fine)').matches) {
    var tiltRaf = 0;
    runway.addEventListener('pointermove', function (e) {
      if (window.innerWidth < 900) return;
      var rect = runway.getBoundingClientRect();
      var nx = (e.clientX - rect.left) / rect.width - 0.5;
      var ny = (e.clientY - rect.top) / rect.height - 0.5;
      if (tiltRaf) cancelAnimationFrame(tiltRaf);
      tiltRaf = requestAnimationFrame(function () {
        var rx = (-ny * 3.4).toFixed(2);
        var ry = (nx * 4.2).toFixed(2);
        assembly.style.transform = 'rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)';
      });
    }, { passive: true });
    runway.addEventListener('pointerleave', function () {
      assembly.style.transform = '';
    });
  }

  // Scroll-sync billboard beats gently without trapping the user
  if (runway && slides.length > 1) {
    var autoBeat = null;
    var startAuto = function () {
      if (prefersReduced || autoBeat) return;
      autoBeat = setInterval(function () {
        setBeat((currentBeat + 1) % slides.length);
      }, 6200);
    };
    var stopAuto = function () {
      if (autoBeat) {
        clearInterval(autoBeat);
        autoBeat = null;
      }
    };
    beatBtns.forEach(function (btn) {
      btn.addEventListener('click', stopAuto);
    });
    runway.addEventListener('pointerenter', stopAuto);
    startAuto();
  }

  setBeat(0);

  // ── 2. LIGHTWEIGHT THREE.JS TWILIGHT DEPTH BACKDROP ──────────────────────
  var glCanvas = document.getElementById('ob-bb-webgl');
  if (glCanvas && window.THREE && !prefersReduced && window.innerWidth >= 768) {
    try {
      var THREE = window.THREE;
      var renderer = new THREE.WebGLRenderer({ canvas: glCanvas, alpha: true, antialias: false, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
      camera.position.z = 12;

      var count = 90;
      var positions = new Float32Array(count * 3);
      for (var i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 28;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2;
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      var mat = new THREE.PointsMaterial({ color: 0xDAF1DE, size: 0.12, transparent: true, opacity: 0.55 });
      var pts = new THREE.Points(geo, mat);
      scene.add(pts);

      var resize = function () {
        if (!runway) return;
        var w = runway.clientWidth || window.innerWidth;
        var h = Math.max(420, glCanvas.clientHeight || 640);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      window.addEventListener('resize', resize, { passive: true });

      var activeInView = true;
      if ('IntersectionObserver' in window && runway) {
        var io = new IntersectionObserver(function (entries) {
          activeInView = entries[0].isIntersecting;
        }, { threshold: 0.05 });
        io.observe(runway);
      }

      var tick = function (t) {
        if (activeInView) {
          pts.rotation.y = t * 0.00008;
          pts.position.y = Math.sin(t * 0.0004) * 0.25;
          renderer.render(scene, camera);
        }
        rafId = requestAnimationFrame(tick);
      };
      var rafId = requestAnimationFrame(tick);
      window.addEventListener('pagehide', function () {
        cancelAnimationFrame(rafId);
        geo.dispose();
        mat.dispose();
        renderer.dispose();
      }, { once: true });
    } catch (_e) {
      // Graceful fallback to CSS 2.5D hoarding backdrop
    }
  }

  // ── 3. CHITRA-INSPIRED EXPANDING CIRCULAR VIDEO MASK ─────────────────────
  var cinemaStage = document.getElementById('ob-cinema-mask');
  if (cinemaStage && !prefersReduced) {
    var updateMask = function () {
      if (window.innerWidth <= 780) {
        cinemaStage.style.setProperty('--ob-mask-radius', '100%');
        return;
      }
      var r = cinemaStage.getBoundingClientRect();
      var vh = window.innerHeight || 800;
      // 0 when entering bottom of viewport, 1 when centered/upper
      var prog = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.92)));
      var radius = 26 + prog * 68;
      cinemaStage.style.setProperty('--ob-mask-radius', radius.toFixed(1) + '%');
    };
    window.addEventListener('scroll', updateMask, { passive: true });
    window.addEventListener('resize', updateMask, { passive: true });
    updateMask();
  }

  // ── 4. GSAP SCROLLTRIGGER PARALLAX (WHEN LOADED) ─────────────────────────
  if (window.gsap && window.ScrollTrigger && !prefersReduced) {
    try {
      window.gsap.registerPlugin(window.ScrollTrigger);
      window.gsap.utils.toArray('.ob-ed-card').forEach(function (card, idx) {
        var dir = idx % 2 === 0 ? -18 : 22;
        window.gsap.fromTo(card, { y: dir * 1.4, opacity: 0.92 }, {
          y: 0,
          opacity: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: card,
            start: 'top 92%',
            end: 'top 42%',
            scrub: 0.6
          }
        });
      });
    } catch (_err) {
      // Native scrolling remains untouched
    }
  }

  // ── 5. INTERACTIVE 5-STEP VISUAL BOOKING TIMELINE ────────────────────────
  var stepData = [
    {
      kicker: '01 / 05 • DISCOVER',
      title: 'Explore 66 Ahmedabad Localities',
      desc: 'Filter verified Education (Institutes, Tuitions, Skill Courses) and Events (Workshops, Libraries, Hackathons, Seminars) in your neighbourhood.',
      ctaText: 'Browse Education →',
      ctaHref: 'category.html?category=education'
    },
    {
      kicker: '02 / 05 • LIVE AVAILABILITY',
      title: 'Check Real-Time Dates & Open Seats',
      desc: 'Inspect live batch timings, transparent fees, instructor profiles, and conflict-free remaining seat counts directly synced with institutes.',
      ctaText: 'Browse Events →',
      ctaHref: 'category.html?category=events'
    },
    {
      kicker: '03 / 05 • SELECT SLOT',
      title: 'Choose Your Preferred Batch or Pass',
      desc: 'Pick the exact session timing, demo class, or workshop ticket with honest ₹0 free events and zero hidden charges.',
      ctaText: 'View Institutes →',
      ctaHref: 'institutes.html'
    },
    {
      kicker: '04 / 05 • SIGN IN',
      title: 'Verify Your Account Safely',
      desc: 'Sign in with Email & Password or Mobile OTP. Under-18 learners complete one-time guardian consent before booking unlocks.',
      ctaText: 'Student Login →',
      ctaHref: 'student-login.html'
    },
    {
      kicker: '05 / 05 • CONFIRMED SEAT',
      title: 'Instant Reference & Live Portal Tracking',
      desc: 'Your seat locks immediately in the database. Track live confirmation status from your Student Portal while institutes see it in real time.',
      ctaText: 'Open Student Portal →',
      ctaHref: 'student-dashboard.html'
    }
  ];

  var jBtns = Array.prototype.slice.call(document.querySelectorAll('.ob-j-step'));
  var jKicker = document.getElementById('ob-j-kicker');
  var jTitle = document.getElementById('ob-j-title');
  var jDesc = document.getElementById('ob-j-desc');
  var jCta = document.getElementById('ob-j-cta');

  function activateStep(idx) {
    var d = stepData[idx];
    if (!d) return;
    jBtns.forEach(function (b, i) {
      var active = i === idx;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (jKicker) jKicker.textContent = d.kicker;
    if (jTitle) jTitle.textContent = d.title;
    if (jDesc) jDesc.textContent = d.desc;
    if (jCta) {
      jCta.textContent = d.ctaText;
      jCta.setAttribute('href', d.ctaHref);
    }
  }

  jBtns.forEach(function (b, idx) {
    b.addEventListener('click', function () { activateStep(idx); });
  });
  activateStep(0);
})();
