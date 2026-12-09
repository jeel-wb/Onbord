/**
 * ONBORDS 2.0 — Homepage Controller (public/js/home.js)
 * Powers:
 * - Dynamic Hero Promo Banner Carousel (arrows, dots, autoplay, pause-on-hover, swipe)
 * - API-backed BookMyShow-style Horizontal Discovery Rails (with skeletons & error/empty states)
 * - Popular Institutes Rail & Recently Viewed Courses Rail
 * - 66 Ahmedabad Localities Discovery Grid
 * - Preserved 3D Scene Mode Switcher
 */
(function (global) {
  'use strict';

  const doc = global.document;
  const esc = (s) => (global.ONBORDS_UI ? global.ONBORDS_UI.esc(s) : String(s || ''));

  function initHeroCarousel(banners) {
    const root = doc.getElementById('bms-hero-carousel');
    if (!root) return;
    if (!banners || !banners.length) {
      root.hidden = true;
      return;
    }
    root.hidden = false;

    const track = root.querySelector('.bms-carousel__track');
    const dotsWrap = root.querySelector('.bms-carousel__dots');
    const prevBtn = root.querySelector('[data-carousel-prev]');
    const nextBtn = root.querySelector('[data-carousel-next]');

    track.innerHTML = banners.map((b, idx) =>
      '<article class="bms-carousel__slide ' + (idx === 0 ? 'is-active' : '') + '">' +
        '<img src="' + esc(b.image_url) + '" alt="' + esc(b.title) + '" loading="' + (idx === 0 ? 'eager' : 'lazy') + '">' +
        '<div class="bms-carousel__scrim"></div>' +
        '<div class="bms-carousel__content">' +
          (b.badge ? '<span class="bms-carousel__badge">' + esc(b.badge) + '</span>' : '') +
          '<h2>' + esc(b.title) + '</h2>' +
          (b.subtitle ? '<p>' + esc(b.subtitle) + '</p>' : '') +
          '<a class="btn btn-sm" href="' + esc(b.cta_url || 'category.html') + '">' + esc(b.cta_text || 'Explore Now') + ' &rarr;</a>' +
        '</div>' +
      '</article>'
    ).join('');

    dotsWrap.innerHTML = banners.map((_, idx) =>
      '<button type="button" class="bms-carousel__dot ' + (idx === 0 ? 'is-active' : '') + '" data-slide-idx="' + idx + '" aria-label="Go to slide ' + (idx + 1) + '"></button>'
    ).join('');

    let current = 0;
    let timer = null;
    const total = banners.length;

    function goTo(idx) {
      current = (idx + total) % total;
      track.style.transform = 'translateX(-' + (current * 100) + '%)';
      track.querySelectorAll('.bms-carousel__slide').forEach((s, i) => s.classList.toggle('is-active', i === current));
      dotsWrap.querySelectorAll('.bms-carousel__dot').forEach((d, i) => d.classList.toggle('is-active', i === current));
    }

    function startAuto() {
      stopAuto();
      if (total > 1) {
        timer = setInterval(() => goTo(current + 1), 5000);
      }
    }
    function stopAuto() {
      if (timer) clearInterval(timer);
    }

    prevBtn?.addEventListener('click', () => { goTo(current - 1); startAuto(); });
    nextBtn?.addEventListener('click', () => { goTo(current + 1); startAuto(); });
    dotsWrap.addEventListener('click', (e) => {
      const dot = e.target.closest('[data-slide-idx]');
      if (!dot) return;
      goTo(Number(dot.getAttribute('data-slide-idx')));
      startAuto();
    });

    root.addEventListener('mouseenter', stopAuto);
    root.addEventListener('mouseleave', startAuto);

    let touchX = 0;
    track.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    track.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 40) {
        goTo(dx < 0 ? current + 1 : current - 1);
        startAuto();
      }
    }, { passive: true });

    startAuto();
  }

  function renderShelfSkeletons(container) {
    container.innerHTML = [1, 2].map(() =>
      '<div class="curated-shelf">' +
        '<div class="curated-shelf__head"><div><div class="skel skel-line" style="width:160px;"></div><div class="skel skel-line" style="width:280px;height:24px;margin-top:8px;"></div></div></div>' +
        '<div class="curated-shelf__track">' +
          [1, 2, 3, 4].map(() => '<div class="shelf-card skel-card"><div class="skel" style="height:150px;border-radius:12px;"></div><div class="skel skel-line" style="margin-top:12px;"></div><div class="skel skel-line" style="width:60%;margin-top:8px;"></div></div>').join('') +
        '</div>' +
      '</div>'
    ).join('');
  }

  function renderInstitutesRail(institutes) {
    const wrap = doc.getElementById('bms-institutes-rail');
    if (!wrap || !institutes || !institutes.length) return;
    wrap.innerHTML =
      '<div class="curated-shelf">' +
        '<div class="curated-shelf__head">' +
          '<div>' +
            '<p class="label">Verified &amp; Sample Campuses</p>' +
            '<h3 class="curated-shelf__title">Popular Institutes in Ahmedabad</h3>' +
          '</div>' +
          '<div class="curated-shelf__actions">' +
            '<button type="button" class="shelf-nav-btn" data-shelf-scroll="-1" aria-label="Scroll left">&larr;</button>' +
            '<button type="button" class="shelf-nav-btn" data-shelf-scroll="1" aria-label="Scroll right">&rarr;</button>' +
            '<a href="institutes.html" class="link-arr curated-shelf__viewall">All Institutes &rarr;</a>' +
          '</div>' +
        '</div>' +
        '<div class="curated-shelf__track">' +
          institutes.map((inst) =>
            '<article class="shelf-card">' +
              '<a href="institute-details.html?id=' + encodeURIComponent(inst.id) + '" class="bms-card__body" style="padding:0;">' +
                '<div class="bms-card__media">' +
                  '<img src="' + esc(inst.image_url) + '" alt="' + esc(inst.name) + '" loading="lazy" onerror="this.onerror=null;this.src=\'assets/images/stream-institution.webp\';">' +
                  '<div class="bms-card__badges">' +
                    '<span class="listing-badge--stream">INSTITUTION</span>' +
                    '<span class="listing-badge--demo ' + (inst.is_verified ? 'is-verified' : '') + '">' + esc(inst.is_verified ? 'Verified' : inst.badge) + '</span>' +
                  '</div>' +
                '</div>' +
                '<div style="padding:14px;">' +
                  '<div class="bms-card__topmeta"><span class="bms-card__loc">' + esc(inst.locality_name) + ' • ' + esc(inst.zone) + '</span></div>' +
                  '<h3 class="bms-card__title">' + esc(inst.name) + '</h3>' +
                  '<p class="bms-card__desc">' + esc(inst.short_description) + '</p>' +
                  '<div class="bms-card__foot"><span class="bms-card__price">View Campus Profile</span><span class="btn btn-sm bms-card__cta">Explore &rarr;</span></div>' +
                '</div>' +
              '</a>' +
            '</article>'
          ).join('') +
        '</div>' +
      '</div>';
  }

  async function renderRecentlyViewedRail() {
    const wrap = doc.getElementById('bms-recent-rail');
    if (!wrap || !global.ONBORDS_UI || !global.ONBORDS_API) return;
    const ids = global.ONBORDS_UI.getRecentViews();
    if (!ids.length) {
      wrap.innerHTML = '';
      return;
    }
    try {
      const res = await global.ONBORDS_API.get('/api/listings?ids=' + encodeURIComponent(ids.join(',')) + '&limit=8');
      const items = res.items || [];
      if (!items.length) {
        wrap.innerHTML = '';
        return;
      }
      wrap.innerHTML =
        '<div class="curated-shelf">' +
          '<div class="curated-shelf__head">' +
            '<div>' +
              '<p class="label">Continue Exploring</p>' +
              '<h3 class="curated-shelf__title">Recently Viewed Programs</h3>' +
            '</div>' +
            '<div class="curated-shelf__actions">' +
              '<button type="button" class="shelf-nav-btn" data-shelf-scroll="-1" aria-label="Scroll left">&larr;</button>' +
              '<button type="button" class="shelf-nav-btn" data-shelf-scroll="1" aria-label="Scroll right">&rarr;</button>' +
            '</div>' +
          '</div>' +
          '<div class="curated-shelf__track">' +
            items.map((it) => global.ONBORDS_UI.renderListingCard(it, { rail: true })).join('') +
          '</div>' +
        '</div>';
    } catch (_e) {}
  }

  async function loadHomepageDiscovery(localityId) {
    const container = doc.getElementById('bms-shelves-container');
    if (!container || !global.ONBORDS_API) return;
    renderShelfSkeletons(container);

    try {
      const qs = localityId ? ('?locality=' + encodeURIComponent(localityId)) : '';
      const data = await global.ONBORDS_API.get('/api/homepage' + qs);

      initHeroCarousel(data.banners || []);
      renderInstitutesRail(data.popularInstitutes || []);

      const sections = data.sections || [];
      if (!sections.length) {
        container.innerHTML = '<p style="color:var(--text-secondary);">No curated discovery rails available right now.</p>';
        return;
      }

      container.innerHTML = sections.map(function (sec) {
        const items = sec.items || [];
        if (!items.length) return '';
        let viewAllHref = 'category.html';
        if (sec.category_id) viewAllHref = 'category.html?id=' + encodeURIComponent(sec.category_id);
        else if (sec.id === 'online-learning') viewAllHref = 'category.html?mode=online,hybrid';
        else if (sec.id === 'offline-classroom') viewAllHref = 'category.html?mode=offline';

        const cardsHtml = items.map((item) => global.ONBORDS_UI.renderListingCard(item, { rail: true })).join('');
        return (
          '<div class="curated-shelf" data-shelf-id="' + esc(sec.id) + '">' +
            '<div class="curated-shelf__head">' +
              '<div>' +
                '<p class="label">' + esc(sec.subtitle || 'Recommended in Ahmedabad') + '</p>' +
                '<h3 class="curated-shelf__title">' + esc(sec.title) + '</h3>' +
              '</div>' +
              '<div class="curated-shelf__actions">' +
                '<button type="button" class="shelf-nav-btn" data-shelf-scroll="-1" aria-label="Scroll left">&larr;</button>' +
                '<button type="button" class="shelf-nav-btn" data-shelf-scroll="1" aria-label="Scroll right">&rarr;</button>' +
                '<a href="' + viewAllHref + '" class="link-arr curated-shelf__viewall">See All &rarr;</a>' +
              '</div>' +
            '</div>' +
            '<div class="curated-shelf__track">' + cardsHtml + '</div>' +
          '</div>'
        );
      }).join('');
    } catch (err) {
      container.innerHTML = '<div class="admin-panel-box"><p>Could not load discovery shelves. <button type="button" class="linklike" id="retry-shelves">Retry</button></p></div>';
      doc.getElementById('retry-shelves')?.addEventListener('click', () => loadHomepageDiscovery(localityId));
    }
  }

  async function initLocalitiesGrid() {
    const locQuickInput = doc.getElementById('bms-locality-quick-search');
    const locPillsWrap = doc.getElementById('bms-localities-grid');
    if (!locPillsWrap || !global.ONBORDS_API) return;

    try {
      const locRes = await global.ONBORDS_API.get('/api/localities');
      const allLocalities = locRes.localities || [];
      const renderLocalities = function (q) {
        const term = (q || '').trim().toLowerCase();
        const filtered = allLocalities.filter(function (l) {
          return !term || l.name.toLowerCase().includes(term) || l.zone.toLowerCase().includes(term) || (l.pin || '').includes(term);
        }).slice(0, term ? 24 : 18);

        locPillsWrap.innerHTML = filtered.map(function (l) {
          return (
            '<a class="locality-chip" href="category.html?locality=' + encodeURIComponent(l.id) + '">' +
              '<strong>' + esc(l.name) + '</strong>' +
              '<span>' + esc(l.zone) + ' • ' + (l.listing_count || 0) + '</span>' +
            '</a>'
          );
        }).join('');
      };
      renderLocalities('');
      if (locQuickInput) {
        locQuickInput.addEventListener('input', () => renderLocalities(locQuickInput.value));
      }
    } catch (_err) {}
  }

  function initHero3DSwitcher() {
    const modeBtns = doc.querySelectorAll('[data-3d-mode]');
    modeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const mode = btn.getAttribute('data-3d-mode') || 'All';
        modeBtns.forEach(function (b) {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        if (global.ONBORD_3D && typeof global.ONBORD_3D.setStreamMode === 'function') {
          global.ONBORD_3D.setStreamMode(mode);
        }
      });
    });
  }

  doc.addEventListener('DOMContentLoaded', function () {
    const storedLoc = global.ONBORDS_UI?.getStoredLocality();
    loadHomepageDiscovery(storedLoc?.id || '');
    initLocalitiesGrid();
    renderRecentlyViewedRail();
    initHero3DSwitcher();

    // Horizontal shelf scrolling across all rails
    doc.addEventListener('click', function (e) {
      const scrollBtn = e.target.closest('[data-shelf-scroll]');
      if (!scrollBtn) return;
      const shelfEl = scrollBtn.closest('.curated-shelf');
      const track = shelfEl && shelfEl.querySelector('.curated-shelf__track');
      if (track) {
        const dir = Number(scrollBtn.getAttribute('data-shelf-scroll')) || 1;
        track.scrollBy({ left: dir * 340, behavior: 'smooth' });
      }
    });

    global.addEventListener('onbords:locality-changed', function (e) {
      loadHomepageDiscovery(e.detail?.id || '');
    });
  });
})(window);
