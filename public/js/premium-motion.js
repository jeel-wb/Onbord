/* ONBOARDS — Premium Motion & Interactive Direction
   1. Client Search Bar persistence (sessionStorage) & verified category routing
   2. Hero Wind-Triggered 3D Paper Flyer: enters with wind -> flutters/bends/rolls ->
      collides briefly with capital "L" in "Local" -> straightens & settles in open
      whitespace revealing ONLY the original ONBOARDS logo -> resets cleanly on wind OFF
   3. ONBOARDS Kids interactive shelf tabs (Weekend / Short / Pocket / Guides / All)
   4. Bending-page book dog-ear corner & ScrollTrigger entrance
   5. Bento Morph Studio + Glassmorphic Feature Tabs (#jb-benefits)
*/
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 1. CLIENT SEARCH BAR PERSISTENCE & VERIFIED ROUTING ─────────────────
  var finderForm = document.getElementById('ob-hero-finder');
  var locSelect = document.getElementById('ob-hero-loc-select');
  var catSelect = document.getElementById('ob-hero-cat-select');
  var STORAGE_LOC = 'ob_hero_finder_loc';
  var STORAGE_CAT = 'ob_hero_finder_cat';

  function restoreFinderSelections() {
    try {
      var savedCat = window.sessionStorage.getItem(STORAGE_CAT);
      var savedLoc = window.sessionStorage.getItem(STORAGE_LOC);
      if (catSelect && savedCat !== null) {
        for (var i = 0; i < catSelect.options.length; i++) {
          if (catSelect.options[i].value === savedCat) {
            catSelect.value = savedCat;
            break;
          }
        }
      }
      if (locSelect && savedLoc !== null) {
        for (var j = 0; j < locSelect.options.length; j++) {
          if (locSelect.options[j].value === savedLoc) {
            locSelect.value = savedLoc;
            break;
          }
        }
      }
    } catch (e) { /* storage unavailable */ }
  }

  if (locSelect) {
    locSelect.addEventListener('change', function () {
      try { window.sessionStorage.setItem(STORAGE_LOC, locSelect.value); } catch (e) {}
    });
    // Re-apply saved locality once /api/localities finishes hydrating the 66 options
    if ('MutationObserver' in window) {
      new MutationObserver(restoreFinderSelections).observe(locSelect, { childList: true });
    }
  }
  if (catSelect) {
    catSelect.addEventListener('change', function () {
      try { window.sessionStorage.setItem(STORAGE_CAT, catSelect.value); } catch (e) {}
    });
  }
  restoreFinderSelections();

  if (finderForm && locSelect && catSelect) {
    // Capture-phase submit so we handle all real category values cleanly
    finderForm.addEventListener('submit', function (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      var loc = locSelect.value;
      var cat = catSelect.value;
      try {
        window.sessionStorage.setItem(STORAGE_LOC, loc);
        window.sessionStorage.setItem(STORAGE_CAT, cat);
      } catch (err) {}

      if (cat === 'kids') {
        window.location.href = loc ? '/kids?locality=' + encodeURIComponent(loc) : '/kids';
        return;
      }
      var params = [];
      if (cat === 'education' || cat === 'events') {
        params.push('category=' + encodeURIComponent(cat));
      } else if (cat) {
        params.push('id=' + encodeURIComponent(cat));
      }
      if (loc) params.push('locality=' + encodeURIComponent(loc));
      window.location.href = 'category.html' + (params.length ? '?' + params.join('&') : '');
    }, true);
  }

  // ── 2. HERO WIND-TRIGGERED 3D PAPER ADVERTISEMENT (LOGO-ONLY REVEAL) ────
  var hero = document.getElementById('jb-hero');
  var paper = document.getElementById('ob-wind-paper');
  var paperSheet = paper ? paper.querySelector('.ob-wind-paper__sheet') : null;
  var capL = document.getElementById('ob-local-cap-l');
  var paperTl = null;

  function computePaperTargets() {
    var heroRect = hero.getBoundingClientRect();
    var lRect = capL ? capL.getBoundingClientRect() : null;
    var isMobile = window.innerWidth <= 768;
    var pw = paper.offsetWidth || (isMobile ? 96 : 148);
    var ph = paper.offsetHeight || (isMobile ? 114 : 176);

    // Exact collision coordinates against the left side of the capital "L" in "Local"
    var collideX = lRect ? (lRect.left - heroRect.left - pw * 0.62) : (heroRect.width * 0.48);
    var collideY = lRect ? (lRect.top - heroRect.top + lRect.height * 0.08) : (heroRect.height * 0.24);

    // Measure title & finder bounds so settled paper NEVER hides headline, switch, search bar, or buttons
    var titleEl = hero.querySelector('.jb-hero-title');
    var finderEl = document.getElementById('ob-hero-finder');
    var titleRect = titleEl ? titleEl.getBoundingClientRect() : null;
    var finderRect = finderEl ? finderEl.getBoundingClientRect() : null;

    var settleX, settleY;
    if (isMobile) {
      settleX = Math.max(14, heroRect.width - pw - 16);
      settleY = finderRect
        ? Math.min(heroRect.height - ph - 14, finderRect.bottom - heroRect.top + 12)
        : heroRect.height - ph - 20;
    } else if (window.innerWidth <= 1024) {
      // Tablet: settle cleanly below search bar on the right
      settleX = heroRect.width - pw - 28;
      settleY = finderRect
        ? Math.min(heroRect.height - ph - 24, finderRect.bottom - heroRect.top + 22)
        : heroRect.height - ph - 40;
    } else {
      // Desktop: settle cleanly in the open lower-right margin clear of "Learning" & search bar
      settleX = Math.min(heroRect.width - pw - 42, Math.max(heroRect.width * 0.82, finderRect ? finderRect.right - heroRect.left + 44 : heroRect.width * 0.82));
      settleY = titleRect
        ? Math.min(heroRect.height - ph - 36, titleRect.bottom - heroRect.top + 16)
        : heroRect.height * 0.56;
    }

    return {
      startX: -pw - 50,
      startY: Math.max(16, collideY - 46),
      midX: collideX * 0.44,
      midY: collideY - 24,
      collideX: collideX,
      collideY: collideY,
      reboundX: collideX + (isMobile ? 28 : 74),
      reboundY: collideY + (isMobile ? -34 : 38),
      settleX: settleX,
      settleY: settleY
    };
  }

  function playWindPaperIn() {
    if (!hero || !paper) return;
    if (paperTl) {
      paperTl.kill();
      paperTl = null;
    }

    var t = computePaperTargets();

    // Reduced-motion or GSAP-unavailable graceful reveal
    if (prefersReduced || !window.gsap) {
      paper.style.visibility = 'visible';
      paper.style.opacity = '1';
      paper.style.transform = 'translate3d(' + t.settleX.toFixed(0) + 'px,' + t.settleY.toFixed(0) + 'px,0) rotate(3deg)';
      if (paperSheet) paperSheet.style.transform = 'none';
      return;
    }

    var gsap = window.gsap;
    paperTl = gsap.timeline({ defaults: { overwrite: 'auto' } });

    // 1. Park off-screen left, curled & tilted in the breeze
    paperTl.set(paper, {
      visibility: 'visible',
      opacity: 0,
      x: t.startX,
      y: t.startY,
      scale: 0.78,
      rotation: -28,
      rotationX: 38,
      rotationY: -52,
      skewY: 14
    });
    if (paperSheet) {
      paperTl.set(paperSheet, { scaleX: 0.88, scaleY: 1 });
    }

    // 2. Carried in by the wind — natural 3D flutter, bend & roll toward "Local"
    paperTl.to(paper, {
      opacity: 1,
      x: t.midX,
      y: t.midY,
      scale: 0.94,
      rotation: 12,
      rotationX: -24,
      rotationY: 26,
      skewY: -10,
      duration: 0.62,
      ease: 'power2.out'
    });

    // 3. Brief collision against the capital "L" in "Local" (paper bends/creases without moving heading)
    paperTl.to(paper, {
      x: t.collideX,
      y: t.collideY,
      scale: 1.0,
      rotation: -8,
      rotationX: 16,
      rotationY: 36,
      skewY: -13,
      duration: 0.42,
      ease: 'power2.in'
    });
    if (paperSheet) {
      paperTl.to(paperSheet, {
        scaleX: 0.82,
        scaleY: 1.04,
        duration: 0.16,
        ease: 'power2.out'
      }, '-=0.06');
    }

    // 4. Elastic rebound & flutter recovery off the "L"
    paperTl.to(paper, {
      x: t.reboundX,
      y: t.reboundY,
      rotation: 14,
      rotationX: -14,
      rotationY: -18,
      skewY: 7,
      duration: 0.46,
      ease: 'power2.out'
    });
    if (paperSheet) {
      paperTl.to(paperSheet, {
        scaleX: 1,
        scaleY: 1,
        duration: 0.38,
        ease: 'elastic.out(1, 0.55)'
      }, '<');
    }

    // 5. Straighten & settle calmly in open right-hand margin revealing ONLY the ONBOARDS logo
    paperTl.to(paper, {
      x: t.settleX,
      y: t.settleY,
      scale: 1,
      rotation: 3.5,
      rotationX: 0,
      rotationY: -5,
      skewY: 0,
      duration: 0.72,
      ease: 'power3.out'
    });
  }

  function playWindPaperOut() {
    if (!paper) return;
    if (paperTl) {
      paperTl.kill();
      paperTl = null;
    }

    if (prefersReduced || !window.gsap) {
      paper.style.opacity = '0';
      paper.style.visibility = 'hidden';
      return;
    }

    var gsap = window.gsap;
    paperTl = gsap.timeline({
      onComplete: function () {
        gsap.set(paper, { visibility: 'hidden', opacity: 0 });
        paperTl = null;
      }
    });
    paperTl.to(paper, {
      y: '-=36',
      x: '+=90',
      rotation: 22,
      rotationX: 28,
      rotationY: 42,
      opacity: 0,
      scale: 0.76,
      duration: 0.48,
      ease: 'power2.in'
    });
  }

  if (hero && paper) {
    var lastWindState = hero.getAttribute('data-wind-state') || 'off';
    if ('MutationObserver' in window) {
      new MutationObserver(function () {
        var nextState = hero.getAttribute('data-wind-state') || 'off';
        if (nextState === lastWindState) return;
        lastWindState = nextState;
        if (nextState === 'on') {
          playWindPaperIn();
        } else {
          playWindPaperOut();
        }
      }).observe(hero, { attributes: true, attributeFilter: ['data-wind-state'] });
    }
  }

  // ── 3. ONBOARDS KIDS INTERACTIVE SHELF TABS ─────────────────────────────
  var kidsTabBar = document.getElementById('ob-kids-tabs');
  if (kidsTabBar) {
    var kidsTabs = Array.prototype.slice.call(kidsTabBar.querySelectorAll('.ob-kids-tab'));
    var kidsPanels = Array.prototype.slice.call(document.querySelectorAll('.ob-kids-shelf-panel'));

    function setKidsShelf(key) {
      kidsTabs.forEach(function (btn) {
        var active = btn.getAttribute('data-kids-shelf') === key;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      kidsPanels.forEach(function (panel) {
        var show = (key === 'all') || (panel.getAttribute('data-kids-panel') === key);
        panel.classList.toggle('is-hidden', !show);
      });
    }

    kidsTabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setKidsShelf(btn.getAttribute('data-kids-shelf'));
      });
    });
    setKidsShelf('weekend');
  }

  // ── 4. BENDING-PAGE BOOK DOG-EAR CORNER & SCROLL ENTRANCE ───────────────
  var cornerBtn = document.getElementById('ob-pbook-corner-next');
  var nextArrow = document.getElementById('ob-pbook-next');
  if (cornerBtn && nextArrow) {
    cornerBtn.addEventListener('click', function () {
      if (!nextArrow.disabled) {
        nextArrow.click();
      } else {
        var firstTab = document.querySelector('.ob-pbook-tab[data-book-step="0"]');
        if (firstTab) firstTab.click();
      }
    });
  }

  function initBookScrollEntrance() {
    var desk = document.getElementById('ob-pbook-desk');
    if (!desk || prefersReduced || !window.gsap || !window.ScrollTrigger || window.innerWidth <= 860) return;
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.gsap.fromTo(desk,
      { rotateX: 14, y: 24, opacity: 0.92 },
      {
        rotateX: 4,
        y: 0,
        opacity: 1,
        duration: 0.75,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '#jb-process',
          start: 'top 76%',
          once: true
        }
      }
    );
  }

  // ── 5. GLASSMORPHIC FEATURE TABS + BENTO MORPH STUDIO (#jb-benefits) ────
  var bentoTabBar = document.getElementById('ob-bento-tabs');
  if (bentoTabBar) {
    var bTabs = Array.prototype.slice.call(bentoTabBar.querySelectorAll('.ob-bento-tab'));
    var bCards = Array.prototype.slice.call(document.querySelectorAll('#jb-benefits .ob-bm-card'));

    bTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var filter = tab.getAttribute('data-bento-filter');
        bTabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        bCards.forEach(function (card) {
          var groups = (card.getAttribute('data-bento-group') || '').split(',');
          if (filter === 'all') {
            card.classList.remove('is-dimmed', 'is-highlighted');
          } else {
            var match = groups.indexOf(filter) !== -1;
            card.classList.toggle('is-highlighted', match);
            card.classList.toggle('is-dimmed', !match);
          }
        });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBookScrollEntrance);
  } else {
    initBookScrollEntrance();
  }
})();
