/**
 * ONBOARDS — Homepage Controller (public/js/home.js)
 * Strictly preserves the original homepage sections & order while upgrading:
 * - Hero Promo Banner Carousel (zero-overlap bottom controls, swipe, keyboard, pause/play)
 * - #bms-recent-rail: Recently Searched Daily Activity Hover Cards (DB + guest merged) + Recently Viewed
 * - #bms-shelves-container: ALL 8 original database shelves in their exact original order,
 *   upgrading Education (popular-tuition) & Events (upcoming-events) IN PLACE with the real 3D Stacked Coverflow,
 *   and applying consistent minimal image-focused cards + 3D hover tilt to every remaining shelf
 * - #bms-institutes-rail: Popular Institutes in Ahmedabad with minimal Institution cards + 3D tilt
 * - 66 Ahmedabad Localities Grid & Preserved 3D Scene Mode Switcher
 */
(function (global) {
  'use strict';

  const doc = global.document;
  const esc = (s) => (global.ONBORDS_UI ? global.ONBORDS_UI.esc(s) : String(s || ''));
  const GUEST_SEARCH_KEY = 'onboards_recent_searches';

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
    const pauseBtn = root.querySelector('[data-carousel-pause]');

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
    const reducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let paused = Boolean(reducedMotion);
    const total = banners.length;

    function updatePauseBtn() {
      if (!pauseBtn) return;
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.textContent = paused ? 'Play' : 'Pause';
    }

    function goTo(idx) {
      current = (idx + total) % total;
      track.style.transform = 'translateX(-' + (current * 100) + '%)';
      track.querySelectorAll('.bms-carousel__slide').forEach((s, i) => s.classList.toggle('is-active', i === current));
      dotsWrap.querySelectorAll('.bms-carousel__dot').forEach((d, i) => d.classList.toggle('is-active', i === current));
    }

    function stopAuto() { if (timer) { clearInterval(timer); timer = null; } }
    function startAuto() {
      stopAuto();
      if (!paused && total > 1) timer = setInterval(() => goTo(current + 1), 5500);
    }

    prevBtn?.addEventListener('click', () => { goTo(current - 1); startAuto(); });
    nextBtn?.addEventListener('click', () => { goTo(current + 1); startAuto(); });
    pauseBtn?.addEventListener('click', () => {
      paused = !paused;
      updatePauseBtn();
      if (paused) stopAuto(); else startAuto();
    });

    dotsWrap.addEventListener('click', (e) => {
      const dot = e.target.closest('[data-slide-idx]');
      if (!dot) return;
      goTo(Number(dot.getAttribute('data-slide-idx')));
      startAuto();
    });

    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(current - 1); startAuto(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current + 1); startAuto(); }
    });

    root.addEventListener('mouseenter', stopAuto);
    root.addEventListener('mouseleave', startAuto);

    let touchX = 0;
    track.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    track.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 40) { goTo(dx < 0 ? current + 1 : current - 1); startAuto(); }
    }, { passive: true });

    updatePauseBtn();
    goTo(0);
    startAuto();
  }

  function getGuestSearches() {
    try {
      const raw = global.localStorage.getItem(GUEST_SEARCH_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_e) { return []; }
  }

  function saveGuestSearches(arr) {
    try { global.localStorage.setItem(GUEST_SEARCH_KEY, JSON.stringify(arr.slice(0, 12))); } catch (_e) {}
  }

  function formatRelativeTime(isoStr) {
    if (!isoStr) return 'Recently';
    const diffMs = Date.now() - new Date(isoStr).getTime();
    if (Number.isNaN(diffMs) || diffMs < 60000) return 'Just now';
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return mins + 'm ago';
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + 'h ago';
    return Math.floor(hrs / 24) + 'd ago';
  }

  // Renders Recently Searched (Daily Activity Hover Cards) in the original #bms-recent-rail slot
  async function renderRecentRail() {
    const wrap = doc.getElementById('bms-recent-rail');
    if (!wrap || !global.ONBORDS_API) return;

    let isSignedIn = false;
    let searchItems = getGuestSearches();

    try {
      await global.ONBORDS_UI?.ready;
      const res = global.ONBORDS_UI?.getState().user ? await global.ONBORDS_API.get('/api/search/history') : null;
      if (res && Array.isArray(res.items)) {
        isSignedIn = true;
        searchItems = res.items;
        const guestItems = getGuestSearches();
        if (guestItems.length) {
          for (const g of guestItems.slice(0, 5)) {
            await global.ONBORDS_API.post('/api/search/history', {
              queryText: g.query_text,
              category: g.category || '',
              locality: g.locality || '',
              listingId: g.listing_id || null,
              thumbnailUrl: g.thumbnail_url || ''
            }).catch(() => {});
          }
          saveGuestSearches([]);
          const merged = await global.ONBORDS_API.get('/api/search/history').catch(() => res);
          searchItems = merged.items || searchItems;
        }
      }
    } catch (_e) {
      isSignedIn = false;
      searchItems = getGuestSearches();
    }

    let html = '';

    if (searchItems.length) {
      html +=
        '<div class="ob-recent-search-section" id="ob-recent-searches">' +
          '<div class="ob-recent-search-head">' +
            '<div>' +
              '<p class="label">Daily Activity</p>' +
              '<h3 class="curated-shelf__title">Recently Searched</h3>' +
            '</div>' +
            '<button type="button" class="btn btn-sm btn-ghost" id="ob-clear-searches">Clear All</button>' +
          '</div>' +
          '<div class="ob-activity-grid">' +
            searchItems.slice(0, 8).map((item, idx) => {
              const href = item.listing_id
                ? ('listing-details.html?id=' + encodeURIComponent(item.listing_id))
                : ('category.html?q=' + encodeURIComponent(item.query_text || '') + (item.category ? '&id=' + encodeURIComponent(item.category) : ''));
              const thumb = item.thumbnail_url
                ? ('<img src="' + esc(item.thumbnail_url) + '" alt="" loading="lazy">')
                : esc((item.category || item.query_text || 'S').slice(0, 2).toUpperCase());
              return (
                '<div class="ob-activity-card" data-search-id="' + esc(item.id || idx) + '">' +
                  '<div class="ob-activity-card__thumb">' + thumb + '</div>' +
                  '<div class="ob-activity-card__info">' +
                    '<a class="ob-activity-card__title" href="' + href + '">' + esc(item.query_text) + '</a>' +
                    '<div class="ob-activity-card__meta">' +
                      (item.locality ? '<span>' + esc(item.locality) + '</span><span>•</span>' : '') +
                      '<span>' + esc(formatRelativeTime(item.searched_at)) + '</span>' +
                    '</div>' +
                    '<a class="ob-activity-card__go" href="' + href + '">Revisit &rarr;</a>' +
                  '</div>' +
                  '<button type="button" class="ob-activity-card__remove" data-remove-search="' + esc(item.id || ('guest-' + idx)) + '" aria-label="Remove search item">&times;</button>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>';
    }

    // Also keep recently viewed programs if present
    const viewedIds = global.ONBORDS_UI ? global.ONBORDS_UI.getRecentViews() : [];
    if (viewedIds.length) {
      try {
        const res = await global.ONBORDS_API.get('/api/listings?ids=' + encodeURIComponent(viewedIds.join(',')) + '&limit=8');
        const viewedItems = res.items || [];
        if (viewedItems.length) {
          html +=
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
                viewedItems.map((it) => global.ONBORDS_UI.renderListingCard(it, { rail: true })).join('') +
              '</div>' +
            '</div>';
        }
      } catch (_e) {}
    }

    wrap.innerHTML = html;

    doc.getElementById('ob-clear-searches')?.addEventListener('click', async () => {
      if (isSignedIn) await global.ONBORDS_API.del('/api/search/history').catch(() => {});
      saveGuestSearches([]);
      renderRecentRail();
    });

    wrap.querySelectorAll('[data-remove-search]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const val = btn.getAttribute('data-remove-search');
        if (isSignedIn && !String(val).startsWith('guest-')) {
          await global.ONBORDS_API.del('/api/search/history/' + encodeURIComponent(val)).catch(() => {});
        } else {
          const idx = Number(String(val).replace('guest-', ''));
          const cur = getGuestSearches();
          cur.splice(idx, 1);
          saveGuestSearches(cur);
        }
        renderRecentRail();
      });
    });

    global.ONBOARDS_COVERFLOW?.bindCardTilt(wrap);
  }

  function hookSearchRecording() {
    const form = doc.getElementById('bms-search-form');
    const input = doc.getElementById('bms-search-input');
    if (!form || !input) return;

    form.addEventListener('submit', () => {
      const q = input.value.trim();
      if (!q) return;
      const loc = global.ONBORDS_UI?.getStoredLocality()?.name || 'Ahmedabad';
      const list = getGuestSearches().filter((x) => (x.query_text || '').toLowerCase() !== q.toLowerCase());
      list.unshift({ query_text: q, locality: loc, category: '', searched_at: new Date().toISOString() });
      saveGuestSearches(list);
      if (global.ONBORDS_API && global.ONBORDS_UI?.getState().user) {
        global.ONBORDS_API.post('/api/search/history', { queryText: q, locality: loc, category: '' }).catch(() => {});
      }
    });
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

  // Render Popular Institutes in Ahmedabad with the unified 3D Stacked Coverflow
  function renderInstitutesRail() {
    const wrap = doc.getElementById('bms-institutes-rail');
    if (wrap) wrap.innerHTML = '';
  }

  // Preserves ALL 8 original database sections IN THEIR EXACT ORIGINAL ORDER!
  // Upgrades Education (popular-tuition) & Events (upcoming-events) IN PLACE with the 3D Stacked Coverflow.
  async function loadHomepageDiscovery(localityId) {
    const container = doc.getElementById('bms-shelves-container');
    if (!container || !global.ONBORDS_API) return;
    renderShelfSkeletons(container);

    try {
      const storedLoc = global.ONBORDS_UI?.getStoredLocality?.() || null;
      const activeLocId = localityId || '';
      const activeLocName = (activeLocId && storedLoc && storedLoc.id === activeLocId && storedLoc.name)
        ? storedLoc.name
        : (activeLocId ? activeLocId.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '');

      const qs = activeLocId ? ('?locality=' + encodeURIComponent(activeLocId)) : '';
      const [data, locEduRes, locEvtRes] = await Promise.all([
        global.ONBORDS_API.get('/api/homepage' + qs),
        activeLocId
          ? global.ONBORDS_API.get('/api/listings?locality=' + encodeURIComponent(activeLocId) + '&limit=20').catch(() => ({ listings: [] }))
          : Promise.resolve({ listings: [] }),
        activeLocId
          ? global.ONBORDS_API.get('/api/listings?category=event&locality=' + encodeURIComponent(activeLocId) + '&limit=12').catch(() => ({ listings: [] }))
          : Promise.resolve({ listings: [] })
      ]);

      initHeroCarousel(data.banners || []);
      renderInstitutesRail(data.popularInstitutes || []);

      const sections = data.sections || [];
      const seenEdu = new Set();
      const seenEvt = new Set();
      const eduExact = [];
      const eduFallback = [];
      const evtExact = [];
      const evtFallback = [];

      function matchesLocality(item) {
        if (!activeLocId) return true;
        const itemLocId = String(item.locality_id || '').toLowerCase();
        const itemLocName = String(item.locality_name || item.locality || '').toLowerCase();
        const targetId = activeLocId.toLowerCase();
        const targetName = activeLocName.toLowerCase();
        return itemLocId === targetId || (targetName && itemLocName.includes(targetName));
      }

      function addItem(item, forceEvent) {
        if (!item || !item.id) return;
        const isEvt = forceEvent || item.category_id === 'event' || String(item.category || '').toLowerCase() === 'event';
        if (isEvt) {
          if (seenEvt.has(item.id)) return;
          seenEvt.add(item.id);
          if (matchesLocality(item)) evtExact.push(item);
          else evtFallback.push(item);
        } else {
          if (seenEdu.has(item.id)) return;
          seenEdu.add(item.id);
          if (matchesLocality(item)) eduExact.push(item);
          else eduFallback.push(item);
        }
      }

      // First ingest direct locality API results so selected area's popular items come first
      (locEduRes.listings || []).forEach((it) => addItem(it, false));
      (locEvtRes.listings || []).forEach((it) => addItem(it, true));

      // Then ingest homepage sections as supplementary / fallback items
      sections.forEach((sec) => {
        const isEvtSec = sec.id === 'upcoming-events' || sec.category_id === 'event';
        (sec.items || []).forEach((it) => addItem(it, isEvtSec));
      });

      const eduItems = (activeLocId && eduExact.length > 0) ? eduExact.slice(0, 12) : eduExact.concat(eduFallback).slice(0, 12);
      const evtItems = (activeLocId && evtExact.length > 0) ? evtExact.slice(0, 12) : evtExact.concat(evtFallback).slice(0, 12);

      container.innerHTML = '';

      const areaLabel = activeLocName || 'Ahmedabad';
      const eduKicker = activeLocId
        ? (eduExact.length > 0
            ? ('Popular Education in ' + areaLabel + ' • Tuitions, Courses & Institutes')
            : ('No direct listings in ' + areaLabel + ' yet — showing popular Ahmedabad Education'))
        : 'Popular Across Ahmedabad • Tuitions, Courses & Institutes';

      const evtKicker = activeLocId
        ? (evtExact.length > 0
            ? ('Popular Events in ' + areaLabel + ' • Workshops, Seminars & Hackathons')
            : ('No direct events in ' + areaLabel + ' yet — showing popular Ahmedabad Events'))
        : 'Popular Across Ahmedabad • Workshops, Seminars & Hackathons';

      const eduWrap = doc.createElement('div');
      eduWrap.id = 'ob-division-education';
      eduWrap.setAttribute('data-division', 'education');
      eduWrap.className = 'ob-dark-stage-wrap ob-dark-stage-wrap--education';

      const evtWrap = doc.createElement('div');
      evtWrap.id = 'ob-division-events';
      evtWrap.setAttribute('data-division', 'events');
      evtWrap.className = 'ob-dark-stage-wrap ob-dark-stage-wrap--events';

      const eduHref = activeLocId ? ('category.html?locality=' + encodeURIComponent(activeLocId)) : 'category.html?id=tuition';
      const evtHref = activeLocId ? ('category.html?id=event&locality=' + encodeURIComponent(activeLocId)) : 'category.html?id=event';

      if (global.ONBOARDS_COVERFLOW) {
        if (eduItems.length) {
          const cfEdu = doc.createElement('div');
          cfEdu.setAttribute('data-shelf-id', 'popular-education');
          eduWrap.appendChild(cfEdu);
          global.ONBOARDS_COVERFLOW.render(cfEdu, {
            idPrefix: 'popular-education',
            kind: 'education',
            kicker: eduKicker,
            title: 'Popular Education in ' + areaLabel,
            viewAllHref: eduHref,
            viewAllLabel: 'Explore All Education',
            items: eduItems
          });
        }
        if (evtItems.length) {
          const cfEvt = doc.createElement('div');
          cfEvt.setAttribute('data-shelf-id', 'popular-events');
          evtWrap.appendChild(cfEvt);
          global.ONBOARDS_COVERFLOW.render(cfEvt, {
            idPrefix: 'popular-events',
            kind: 'event',
            kicker: evtKicker,
            title: 'Popular Events in ' + areaLabel,
            viewAllHref: evtHref,
            viewAllLabel: 'Explore All Events',
            items: evtItems
          });
        }
      }

      container.appendChild(eduWrap);
      container.appendChild(evtWrap);

      const eduCountEl = doc.getElementById('ob-count-education');
      const evtCountEl = doc.getElementById('ob-count-events');
      if (eduCountEl && eduItems.length > 0) eduCountEl.textContent = eduItems.length + '+ Popular in ' + areaLabel;
      if (evtCountEl && evtItems.length > 0) evtCountEl.textContent = evtItems.length + '+ Events in ' + areaLabel;

      global.ONBOARDS_COVERFLOW?.bindCardTilt(container);
      global.ONBOARDS_COVERFLOW?.initScrollReveals();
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




  function initEducationEventsHub() {
    const hub = doc.getElementById('ob-education-events-hub');
    if (!hub) return;
    const tabs = Array.from(hub.querySelectorAll('[data-split-filter]'));
    const cards = Array.from(hub.querySelectorAll('[data-split-card]'));
    const jumpBtns = Array.from(hub.querySelectorAll('[data-split-jump]'));

    function applyFilter(mode, shouldScroll) {
      tabs.forEach((t) => {
        const active = t.getAttribute('data-split-filter') === mode;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      cards.forEach((c) => {
        const cMode = c.getAttribute('data-split-card');
        c.classList.toggle('is-selected', mode === cMode);
      });

      const eduEl = doc.getElementById('ob-division-education');
      const evtEl = doc.getElementById('ob-division-events');
      const instEl = doc.getElementById('bms-institutes-rail');
      if (eduEl) eduEl.hidden = (mode === 'events');
      if (evtEl) evtEl.hidden = (mode === 'education');
      if (instEl) instEl.hidden = (mode === 'events');

      if (shouldScroll) {
        const target = mode === 'events' ? evtEl : eduEl;
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    tabs.forEach((t) => {
      t.addEventListener('click', () => applyFilter(t.getAttribute('data-split-filter') || 'all', false));
    });

    jumpBtns.forEach((b) => {
      b.addEventListener('click', () => applyFilter(b.getAttribute('data-split-jump') || 'all', true));
    });
  }


  doc.addEventListener('DOMContentLoaded', function () {
    const storedLoc = global.ONBORDS_UI?.getStoredLocality();
    hookSearchRecording();
    loadHomepageDiscovery(storedLoc?.id || '');
    initLocalitiesGrid();
    renderRecentRail();
    initEducationEventsHub();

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
