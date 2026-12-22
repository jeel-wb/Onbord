/**
 * ONBOARDS — Shared UI Components & Global Header Controller (public/js/components.js)
 * Powers:
 * - Persistent Ahmedabad Locality Selector Modal (66 areas + popular shortcuts)
 * - Global Debounced Search with Categorized Suggestions, Recent Searches & Keyboard Navigation
 * - Notification Bell & Dropdown for Authenticated Users
 * - Reusable Listing Card with Favourite Toggle & Genuine Ratings
 * - Recently Viewed Courses Tracker
 */
(function (global) {
  'use strict';

  const doc = global.document;
  const LOC_STORAGE_KEY = 'onbords_locality';
  const RECENT_SEARCH_KEY = 'onbords_recent_searches';
  const RECENT_VIEW_KEY = 'onbords_recent_views';

  let state = {
    user: null,
    favouriteIds: new Set(),
    localities: [],
    selectedLocality: null
  };

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getStoredLocality() {
    try {
      const raw = global.localStorage.getItem(LOC_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_e) {
      return null;
    }
  }

  function setStoredLocality(locObj) {
    state.selectedLocality = locObj || null;
    try {
      if (locObj) global.localStorage.setItem(LOC_STORAGE_KEY, JSON.stringify(locObj));
      else global.localStorage.removeItem(LOC_STORAGE_KEY);
    } catch (_e) {}
    updateLocalityPill();
    global.dispatchEvent(new CustomEvent('onbords:locality-changed', { detail: locObj }));
  }

  function updateLocalityPill() {
    const labelEl = doc.getElementById('bms-locality-label');
    if (labelEl) {
      labelEl.textContent = state.selectedLocality ? state.selectedLocality.name : 'Ahmedabad (All 66)';
    }
    const sel = doc.getElementById('bms-locality-select');
    if (sel) {
      sel.value = state.selectedLocality ? state.selectedLocality.id : '';
    }
  }

  function getRecentSearches() {
    try {
      return JSON.parse(global.localStorage.getItem(RECENT_SEARCH_KEY) || '[]');
    } catch (_e) {
      return [];
    }
  }

  function addRecentSearch(term) {
    const clean = String(term || '').trim();
    if (!clean) return;
    try {
      const list = getRecentSearches().filter((x) => x.toLowerCase() !== clean.toLowerCase());
      list.unshift(clean);
      global.localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(list.slice(0, 6)));
    } catch (_e) {}
  }

  function trackRecentView(listingId) {
    if (!listingId) return;
    try {
      const list = JSON.parse(global.localStorage.getItem(RECENT_VIEW_KEY) || '[]').filter((x) => x !== listingId);
      list.unshift(listingId);
      global.localStorage.setItem(RECENT_VIEW_KEY, JSON.stringify(list.slice(0, 10)));
    } catch (_e) {}
  }

  function getRecentViews() {
    try {
      return JSON.parse(global.localStorage.getItem(RECENT_VIEW_KEY) || '[]');
    } catch (_e) {
      return [];
    }
  }

  function renderListingCard(item, opts = {}) {
    const isFav = state.favouriteIds.has(item.id);
    const statusBadge = item.is_verified ? 'Verified Partner' : (item.badge || 'Sample Demo');
    const ratingHtml = item.rating && Number(item.review_count) > 0
      ? '<span class="bms-card__rating">★ ' + esc(item.rating) + ' (' + esc(item.review_count) + ')</span>'
      : '';
    const seatsHtml = Number(item.seats_available) > 0
      ? '<span class="bms-card__seats">' + esc(item.seats_available) + ' seats open</span>'
      : '';
    const modeLabel = item.mode ? (item.mode.charAt(0).toUpperCase() + item.mode.slice(1)) : 'Offline';
    const compactClass = opts.rail ? ' shelf-card' : ' listing-card';

    return (
      '<article class="' + compactClass.trim() + '" data-listing-id="' + esc(item.id) + '">' +
        '<div class="bms-card__media">' +
          '<a href="listing-details.html?id=' + encodeURIComponent(item.id) + '" class="bms-card__img-link">' +
            '<img src="' + esc(item.image_url) + '" alt="' + esc(item.name) + '" loading="lazy" data-fallback="assets/images/stream-tuition.webp">' +
          '</a>' +
          '<button type="button" class="bms-fav-btn ' + (isFav ? 'is-fav' : '') + '" data-fav-toggle="' + esc(item.id) + '" aria-label="' + (isFav ? 'Remove from saved' : 'Save listing') + '" title="' + (isFav ? 'Saved' : 'Save') + '">' +
            (isFav ? '♥' : '♡') +
          '</button>' +
          '<div class="bms-card__badges">' +
            '<span class="listing-badge--demo ' + (item.is_verified ? 'is-verified' : '') + '">' + esc(item.is_verified ? 'Verified' : 'Sample') + '</span>' +
          '</div>' +
        '</div>' +
        '<a href="listing-details.html?id=' + encodeURIComponent(item.id) + '" class="bms-card__body">' +
          '<div class="bms-card__topmeta">' +
            '<span class="bms-card__loc">' + esc(item.category_id === 'event' ? ((item.schedule_summary || 'Upcoming') + ' • ' + (item.locality_name || 'Ahmedabad')) : (item.locality_name || 'Ahmedabad')) + '</span>' +
            ratingHtml +
          '</div>' +
          '<h3 class="bms-card__title">' + esc(item.name) + '</h3>' +
          '<div class="bms-card__foot">' +
            '<span class="bms-card__price">' + esc((item.price_label || 'View Details').replace(/\s*\(Sample\)/i, '')) + '</span>' +
            '<span class="btn btn-sm bms-card__cta">' + (item.category_id === 'event' ? 'Register' : (item.category_id === 'institution' ? 'View Institute' : 'Book / View')) + ' &rarr;</span>' +
          '</div>' +
        '</a>' +
      '</article>'
    );
  }

  function ensureLocalityModal() {
    if (doc.getElementById('bms-locality-modal')) return;
    const modal = doc.createElement('div');
    modal.id = 'bms-locality-modal';
    modal.className = 'bms-modal';
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'bms-loc-modal-title');
    modal.innerHTML =
      '<div class="bms-modal__backdrop" data-close-loc-modal></div>' +
      '<div class="bms-modal__card">' +
        '<div class="bms-modal__head">' +
          '<div>' +
            '<p class="label">Ahmedabad, Gujarat</p>' +
            '<h2 id="bms-loc-modal-title" style="font:800 1.25rem/1.2 var(--display);margin-top:4px;">Select Your Neighbourhood</h2>' +
          '</div>' +
          '<button type="button" class="bms-modal__close" data-close-loc-modal aria-label="Close locality selector">&times;</button>' +
        '</div>' +
        '<div class="bms-loc-modal__controls">' +
          '<input type="search" id="bms-loc-modal-search" placeholder="Search 66 Ahmedabad localities or PIN (e.g. 380009)..." autocomplete="off">' +
          '<button type="button" class="btn btn-sm btn-ghost" id="bms-loc-all-btn">All 66 Areas</button>' +
        '</div>' +
        '<div class="bms-loc-modal__popular">' +
          '<p class="label" style="margin-bottom:8px;">Popular Neighbourhoods</p>' +
          '<div id="bms-loc-popular-chips" class="bms-loc-chips"></div>' +
        '</div>' +
        '<div class="bms-loc-modal__all">' +
          '<p class="label" style="margin-bottom:8px;">All Localities</p>' +
          '<div id="bms-loc-all-list" class="bms-loc-list"></div>' +
        '</div>' +
      '</div>';
    doc.body.appendChild(modal);

    modal.addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-close-loc-modal')) {
        modal.hidden = true;
      }
      const chip = e.target.closest('[data-pick-loc]');
      if (chip) {
        const id = chip.getAttribute('data-pick-loc');
        const found = state.localities.find((l) => l.id === id);
        if (found) {
          setStoredLocality(found);
          modal.hidden = true;
        }
      }
    });

    doc.getElementById('bms-loc-all-btn').addEventListener('click', function () {
      setStoredLocality(null);
      modal.hidden = true;
    });

    const searchEl = doc.getElementById('bms-loc-modal-search');
    searchEl.addEventListener('input', function () {
      renderLocalityModalLists(searchEl.value);
    });
  }

  function renderLocalityModalLists(filterText) {
    const popWrap = doc.getElementById('bms-loc-popular-chips');
    const allWrap = doc.getElementById('bms-loc-all-list');
    if (!popWrap || !allWrap) return;

    const term = String(filterText || '').trim().toLowerCase();
    const popular = state.localities.filter((l) => l.is_featured).slice(0, 10);
    popWrap.innerHTML = popular.map((l) =>
      '<button type="button" class="bms-loc-chip ' + (state.selectedLocality?.id === l.id ? 'is-selected' : '') + '" data-pick-loc="' + esc(l.id) + '">' +
        esc(l.name) +
      '</button>'
    ).join('');

    const filtered = state.localities.filter((l) =>
      !term || l.name.toLowerCase().includes(term) || l.zone.toLowerCase().includes(term) || (l.pin || '').includes(term)
    );
    allWrap.innerHTML = filtered.length
      ? filtered.map((l) =>
          '<button type="button" class="bms-loc-row ' + (state.selectedLocality?.id === l.id ? 'is-selected' : '') + '" data-pick-loc="' + esc(l.id) + '">' +
            '<span><strong>' + esc(l.name) + '</strong> <small>' + esc(l.zone) + (l.pin ? ' • ' + esc(l.pin) : '') + '</small></span>' +
            '<em>' + (l.listing_count || 0) + '</em>' +
          '</button>'
        ).join('')
      : '<p style="color:var(--text-secondary);font-size:.9rem;">No matching Ahmedabad locality found.</p>';
  }

  async function initNotifications(authSlot) {
    if (!state.user || !global.ONBORDS_API) return;
    try {
      const res = await global.ONBORDS_API.get('/api/notifications');
      const notifs = res.notifications || [];
      const unread = res.unreadCount || 0;

      const wrap = doc.createElement('div');
      wrap.className = 'bms-notif-wrap';
      wrap.innerHTML =
        '<button type="button" class="bms-notif-btn" id="bms-notif-btn" aria-label="Notifications" aria-expanded="false">' +
          '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>' +
          (unread > 0 ? '<span class="bms-notif-badge" id="bms-notif-badge">' + unread + '</span>' : '') +
        '</button>' +
        '<div class="bms-notif-panel" id="bms-notif-panel" hidden>' +
          '<div class="bms-notif-panel__head"><strong>Notifications</strong><button type="button" class="linklike" id="bms-notif-readall" style="font-size:.78rem;">Mark all read</button></div>' +
          '<div class="bms-notif-panel__list">' +
            (notifs.length
              ? notifs.slice(0, 8).map((n) =>
                  '<div class="bms-notif-item ' + (n.is_read ? '' : 'is-unread') + '">' +
                    '<strong>' + esc(n.title) + '</strong>' +
                    '<p>' + esc(n.body) + '</p>' +
                  '</div>'
                ).join('')
              : '<p style="padding:12px;color:var(--text-secondary);font-size:.85rem;">No notifications yet.</p>') +
          '</div>' +
        '</div>';

      authSlot.prepend(wrap);

      const btn = doc.getElementById('bms-notif-btn');
      const panel = doc.getElementById('bms-notif-panel');
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        panel.hidden = !panel.hidden;
        btn.setAttribute('aria-expanded', String(!panel.hidden));
      });
      doc.addEventListener('click', function (e) {
        if (!wrap.contains(e.target)) {
          panel.hidden = true;
          btn.setAttribute('aria-expanded', 'false');
        }
      });
      const readAllBtn = doc.getElementById('bms-notif-readall');
      if (readAllBtn) {
        readAllBtn.addEventListener('click', async function () {
          await global.ONBORDS_API.post('/api/notifications/read-all', {});
          const badge = doc.getElementById('bms-notif-badge');
          if (badge) badge.remove();
          wrap.querySelectorAll('.bms-notif-item.is-unread').forEach((el) => el.classList.remove('is-unread'));
        });
      }
    } catch (_e) {}
  }

  async function initGlobalHeader() {
    if (!global.ONBORDS_API) return;
    state.selectedLocality = getStoredLocality();

    // Load auth state & localities in parallel
    try {
      const [meRes, locRes] = await Promise.all([
        global.ONBORDS_API.get('/api/auth/me').catch(() => ({ user: null, favouriteIds: [] })),
        global.ONBORDS_API.get('/api/localities').catch(() => ({ localities: [] }))
      ]);

      state.user = meRes.user || null;
      state.favouriteIds = new Set(meRes.favouriteIds || []);
      state.localities = locRes.localities || [];

      const authSlot = doc.getElementById('bms-header-auth');
      if (authSlot) {
        if (!state.user) {
          authSlot.innerHTML =
            '<a href="account-type.html" class="ob-account-icon-btn" aria-label="Sign In or Register" title="Sign In / Register"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></a>';
        } else {
          const dashHref = state.user.role === 'institute' ? 'institute-dashboard.html' : 'student-dashboard.html';
          authSlot.innerHTML =
            '<div class="user-menu">' +
              '<a href="' + dashHref + '" class="btn btn-sm btn-ghost">' + esc(state.user.name.split(' ')[0]) + ' (' + esc(state.user.role) + ')</a>' +
              '<button type="button" class="btn btn-sm" id="bms-logout-btn">Logout</button>' +
            '</div>';
          const logoutBtn = doc.getElementById('bms-logout-btn');
          if (logoutBtn) {
            logoutBtn.addEventListener('click', async function () {
              await global.ONBORDS_API.post('/api/auth/logout', {});
              global.location.reload();
            });
          }
          initNotifications(authSlot);
        }
      }

      // Wire locality modal button or select
      const locBtn = doc.getElementById('bms-locality-btn');
      if (locBtn) {
        ensureLocalityModal();
        updateLocalityPill();
        locBtn.addEventListener('click', function () {
          renderLocalityModalLists('');
          doc.getElementById('bms-locality-modal').hidden = false;
          setTimeout(() => doc.getElementById('bms-loc-modal-search')?.focus(), 40);
        });
      }

      const locSelect = doc.getElementById('bms-locality-select');
      if (locSelect) {
        state.localities.forEach(function (loc) {
          const opt = doc.createElement('option');
          opt.value = loc.id;
          opt.textContent = loc.name + ' (' + loc.zone + ')';
          locSelect.appendChild(opt);
        });
        updateLocalityPill();
        locSelect.addEventListener('change', function () {
          const found = state.localities.find((l) => l.id === locSelect.value) || null;
          setStoredLocality(found);
          if (found && !doc.getElementById('bms-shelves-container')) {
            global.location.href = 'category.html?locality=' + encodeURIComponent(found.id);
          }
        });
      }
    } catch (_err) {}

    // Wire Global Live Search
    const searchForm = doc.getElementById('bms-search-form');
    const searchInput = doc.getElementById('bms-search-input');
    const suggBox = doc.getElementById('bms-search-suggestions');

    if (searchForm && searchInput) {
      let activeIdx = -1;
      let timer = null;

      function renderRecentInSugg() {
        if (!suggBox) return;
        const recent = getRecentSearches();
        if (!recent.length) {
          suggBox.hidden = true;
          return;
        }
        suggBox.innerHTML =
          '<div class="bms-sugg-group">Recent Searches</div>' +
          recent.map((term) =>
            '<a class="bms-sugg-item" href="category.html?q=' + encodeURIComponent(term) + '"><span>' + esc(term) + '</span><em>Search</em></a>'
          ).join('');
        suggBox.hidden = false;
        activeIdx = -1;
      }

      searchForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const q = searchInput.value.trim();
        if (q) addRecentSearch(q);
        const params = new URLSearchParams();
        if (q) params.set('q', q);
        if (state.selectedLocality?.id) params.set('locality', state.selectedLocality.id);
        global.location.href = 'category.html' + (params.toString() ? '?' + params.toString() : '');
      });

      searchInput.addEventListener('focus', function () {
        if (searchInput.value.trim().length < 2) renderRecentInSugg();
      });

      searchInput.addEventListener('input', function () {
        clearTimeout(timer);
        const q = searchInput.value.trim();
        if (q.length < 2 || !suggBox) {
          renderRecentInSugg();
          return;
        }
        timer = setTimeout(async function () {
          try {
            const res = await global.ONBORDS_API.get('/api/search/suggest?q=' + encodeURIComponent(q));
            let html = '';
            if (res.categories?.length) {
              html += '<div class="bms-sugg-group">Categories</div>';
              res.categories.forEach((c) => {
                html += '<a class="bms-sugg-item" href="category.html?id=' + encodeURIComponent(c.id) + '"><span><strong>' + esc(c.name) + '</strong></span><em>Stream</em></a>';
              });
            }
            if (res.localities?.length) {
              html += '<div class="bms-sugg-group">Ahmedabad Localities</div>';
              res.localities.forEach((l) => {
                html += '<a class="bms-sugg-item" href="category.html?locality=' + encodeURIComponent(l.id) + '"><span><strong>' + esc(l.name) + '</strong></span><em>' + esc(l.zone) + '</em></a>';
              });
            }
            if (res.institutes?.length) {
              html += '<div class="bms-sugg-group">Institutes</div>';
              res.institutes.forEach((inst) => {
                html += '<a class="bms-sugg-item" href="institute-details.html?id=partner-' + encodeURIComponent(inst.id) + '"><span><strong>' + esc(inst.name) + '</strong></span><em>' + esc(inst.locality || 'Ahmedabad') + '</em></a>';
              });
            }
            if (res.listings?.length) {
              html += '<div class="bms-sugg-group">Courses, Tuitions &amp; Events</div>';
              res.listings.forEach((it) => {
                html += '<a class="bms-sugg-item" href="listing-details.html?id=' + encodeURIComponent(it.id) + '"><span><strong>' + esc(it.name) + '</strong></span><em>' + esc(it.category_name) + ' • ' + esc(it.locality_name) + '</em></a>';
              });
            }
            if (!html) {
              html = '<div class="bms-sugg-empty">No instant matches. Press Enter to search all listings.</div>';
            }
            suggBox.innerHTML = html;
            suggBox.hidden = false;
            activeIdx = -1;
          } catch (_e) {}
        }, 180);
      });

      searchInput.addEventListener('keydown', function (e) {
        if (!suggBox || suggBox.hidden) return;
        const items = suggBox.querySelectorAll('.bms-sugg-item');
        if (!items.length) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          activeIdx = (activeIdx + 1) % items.length;
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          activeIdx = (activeIdx - 1 + items.length) % items.length;
        } else if (e.key === 'Enter' && activeIdx >= 0) {
          e.preventDefault();
          items[activeIdx].click();
          return;
        } else if (e.key === 'Escape') {
          suggBox.hidden = true;
          return;
        } else {
          return;
        }
        items.forEach((el, i) => el.classList.toggle('is-highlighted', i === activeIdx));
      });

      doc.addEventListener('click', function (e) {
        if (suggBox && !searchForm.contains(e.target)) {
          suggBox.hidden = true;
        }
      });
    }

    // Global delegated Favourite heart toggle on any card
    doc.addEventListener('click', async function (e) {
      const favBtn = e.target.closest('[data-fav-toggle]');
      if (!favBtn) return;
      e.preventDefault();
      e.stopPropagation();
      const id = favBtn.getAttribute('data-fav-toggle');
      try {
        const res = await global.ONBORDS_API.post('/api/listings/' + encodeURIComponent(id) + '/favourite', {});
        if (res.favourited) state.favouriteIds.add(id);
        else state.favouriteIds.delete(id);
        doc.querySelectorAll('[data-fav-toggle="' + CSS.escape(id) + '"]').forEach((btn) => {
          btn.classList.toggle('is-fav', res.favourited);
          btn.textContent = res.favourited ? '♥' : '♡';
          btn.setAttribute('aria-label', res.favourited ? 'Remove from saved' : 'Save listing');
        });
      } catch (err) {
        if (err.status === 401) {
          global.location.href = 'student-login.html?next=' + encodeURIComponent(global.location.pathname + global.location.search);
        }
      }
    });
  }

  doc.addEventListener('DOMContentLoaded', () => { global.ONBORDS_UI.ready = initGlobalHeader(); });

  global.ONBORDS_UI = {
    esc,
    getState: () => state,
    getStoredLocality,
    setStoredLocality,
    trackRecentView,
    getRecentViews,
    renderListingCard
  };
})(window);
