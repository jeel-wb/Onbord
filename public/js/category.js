(function (global) {
  'use strict';

  const doc = global.document;
  const params = new URLSearchParams(global.location.search);
  const state = {
    categories: (params.get('id') || params.get('category') || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean),
    locality: (params.get('locality') || '').toLowerCase(),
    q: params.get('q') || '',
    modes: (params.get('mode') || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean),
    maxPrice: params.get('maxPrice') || '',
    minRating: params.get('minRating') || '',
    hasSeats: params.get('hasSeats') === '1',
    sort: params.get('sort') || 'featured',
    page: Math.max(1, Number(params.get('page') || 1)),
    view: 'grid'
  };

  function syncUrl() {
    const qs = new URLSearchParams();
    if (state.categories.length) qs.set('id', state.categories.join(','));
    if (state.locality) qs.set('locality', state.locality);
    if (state.q) qs.set('q', state.q);
    if (state.modes.length) qs.set('mode', state.modes.join(','));
    if (state.maxPrice !== '') qs.set('maxPrice', state.maxPrice);
    if (state.minRating !== '') qs.set('minRating', state.minRating);
    if (state.hasSeats) qs.set('hasSeats', '1');
    if (state.sort && state.sort !== 'featured') qs.set('sort', state.sort);
    if (state.page > 1) qs.set('page', String(state.page));
    const nextUrl = global.location.pathname + (qs.toString() ? '?' + qs.toString() : '');
    global.history.replaceState({}, '', nextUrl);
  }

  async function init() {
    const searchInput = doc.getElementById('cat-search-input');
    const locSel = doc.getElementById('cat-locality-select');
    const priceSel = doc.getElementById('cat-price-select');
    const ratingSel = doc.getElementById('cat-rating-select');
    const seatsChk = doc.getElementById('cat-has-seats');
    const sortSel = doc.getElementById('cat-sort-select');
    const gridEl = doc.getElementById('cat-listings-grid');
    const emptyEl = doc.getElementById('cat-empty');
    const badgeEl = doc.getElementById('cat-count-badge');
    const chipsEl = doc.getElementById('cat-active-chips');
    const pagEl = doc.getElementById('cat-pagination');
    const catChecks = doc.querySelectorAll('#cat-filter-categories input[type="checkbox"]');
    const modeChecks = doc.querySelectorAll('#cat-filter-modes input[type="checkbox"]');
    const sidebar = doc.getElementById('cat-sidebar');

    if (searchInput) searchInput.value = state.q;
    if (priceSel) priceSel.value = state.maxPrice;
    if (ratingSel) ratingSel.value = state.minRating;
    if (seatsChk) seatsChk.checked = state.hasSeats;
    if (sortSel) sortSel.value = state.sort;
    catChecks.forEach((c) => { c.checked = state.categories.includes(c.value); });
    modeChecks.forEach((c) => { c.checked = state.modes.includes(c.value); });

    let catList = [];
    let locList = [];

    try {
      const [catRes, locRes] = await Promise.all([
        global.ONBORDS_API.get('/api/categories'),
        global.ONBORDS_API.get('/api/localities')
      ]);
      catList = catRes.categories || [];
      locList = locRes.localities || [];

      locList.forEach(function (l) {
        const opt = doc.createElement('option');
        opt.value = l.id;
        opt.textContent = l.name + ' (' + l.zone + ')';
        if (state.locality === l.id.toLowerCase() || state.locality === l.name.toLowerCase()) {
          opt.selected = true;
          state.locality = l.id;
        }
        locSel.appendChild(opt);
      });
    } catch (err) {
      console.error(err);
    }

    function updateHeaderBanner() {
      const titleEl = doc.getElementById('cat-title');
      const descEl = doc.getElementById('cat-desc');
      if (state.categories.length === 1) {
        const catObj = catList.find((c) => c.id === state.categories[0]);
        if (catObj) {
          titleEl.textContent = catObj.name + ' in Ahmedabad';
          descEl.textContent = catObj.description || '';
          doc.title = catObj.name + ' — ONBOARDS Ahmedabad';
          return;
        }
      }
      if (state.q) {
        titleEl.textContent = 'Search: "' + state.q + '"';
        descEl.textContent = 'Filtered learning programs across Ahmedabad.';
        return;
      }
      titleEl.textContent = 'All Learning Opportunities';
      descEl.textContent = 'Filter by Ahmedabad locality, learning mode, fee, duration, and batch availability.';
    }

    function renderActiveChips() {
      const chips = [];
      state.categories.forEach((c) => chips.push({ key: 'cat', val: c, label: c.toUpperCase() }));
      if (state.locality) {
        const lObj = locList.find((l) => l.id === state.locality);
        chips.push({ key: 'loc', val: state.locality, label: 'Area: ' + (lObj ? lObj.name : state.locality) });
      }
      state.modes.forEach((m) => chips.push({ key: 'mode', val: m, label: 'Mode: ' + m }));
      if (state.maxPrice !== '') chips.push({ key: 'price', val: state.maxPrice, label: state.maxPrice === '0' ? 'Free' : 'Max ₹' + Number(state.maxPrice).toLocaleString('en-IN') });
      if (state.minRating !== '') chips.push({ key: 'rating', val: state.minRating, label: state.minRating + '+ ★' });
      if (state.hasSeats) chips.push({ key: 'seats', val: '1', label: 'Open Seats Only' });
      if (state.q) chips.push({ key: 'q', val: state.q, label: '"' + state.q + '"' });

      chipsEl.innerHTML = chips.map((ch) =>
        '<button type="button" class="cat-chip" data-rm-key="' + ch.key + '" data-rm-val="' + global.ONBORDS_UI.esc(ch.val) + '">' +
          global.ONBORDS_UI.esc(ch.label) + ' <span aria-hidden="true">&times;</span>' +
        '</button>'
      ).join('');
    }

    async function loadListings() {
      syncUrl();
      updateHeaderBanner();
      renderActiveChips();

      const qs = new URLSearchParams();
      if (state.categories.length) qs.set('category', state.categories.join(','));
      if (state.locality) qs.set('locality', state.locality);
      if (state.q) qs.set('q', state.q);
      if (state.modes.length) qs.set('mode', state.modes.join(','));
      if (state.maxPrice !== '') qs.set('maxPrice', state.maxPrice);
      if (state.minRating !== '') qs.set('minRating', state.minRating);
      if (state.hasSeats) qs.set('hasSeats', '1');
      qs.set('sort', state.sort);
      qs.set('page', String(state.page));
      qs.set('limit', '12');

      const res = await global.ONBORDS_API.get('/api/listings?' + qs.toString());
      const items = res.items || [];
      badgeEl.textContent = res.total + (res.total === 1 ? ' Result' : ' Results');

      if (!items.length) {
        gridEl.innerHTML = '';
        gridEl.hidden = true;
        emptyEl.hidden = false;
        pagEl.innerHTML = '';
        return;
      }

      gridEl.hidden = false;
      emptyEl.hidden = true;
      gridEl.className = state.view === 'list' ? 'listings-list' : 'listings-grid';
      gridEl.innerHTML = items.map((item) => global.ONBORDS_UI.renderListingCard(item)).join('');

      let pagHtml = '';
      if (res.totalPages > 1) {
        for (let p = 1; p <= res.totalPages; p++) {
          pagHtml += '<button type="button" class="btn btn-sm ' + (p === res.page ? '' : 'btn-ghost') + '" data-page="' + p + '">' + p + '</button>';
        }
      }
      pagEl.innerHTML = pagHtml;
    }

    let kwTimer = null;
    searchInput.addEventListener('input', function () {
      clearTimeout(kwTimer);
      kwTimer = setTimeout(function () {
        state.q = searchInput.value.trim();
        state.page = 1;
        loadListings();
      }, 220);
    });

    catChecks.forEach((chk) => {
      chk.addEventListener('change', () => {
        state.categories = Array.from(catChecks).filter((c) => c.checked).map((c) => c.value);
        state.page = 1;
        loadListings();
      });
    });

    modeChecks.forEach((chk) => {
      chk.addEventListener('change', () => {
        state.modes = Array.from(modeChecks).filter((c) => c.checked).map((c) => c.value);
        state.page = 1;
        loadListings();
      });
    });

    locSel.addEventListener('change', () => { state.locality = locSel.value; state.page = 1; loadListings(); });
    priceSel.addEventListener('change', () => { state.maxPrice = priceSel.value; state.page = 1; loadListings(); });
    ratingSel.addEventListener('change', () => { state.minRating = ratingSel.value; state.page = 1; loadListings(); });
    seatsChk.addEventListener('change', () => { state.hasSeats = seatsChk.checked; state.page = 1; loadListings(); });
    sortSel.addEventListener('change', () => { state.sort = sortSel.value; state.page = 1; loadListings(); });

    chipsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-rm-key]');
      if (!btn) return;
      const key = btn.getAttribute('data-rm-key');
      const val = btn.getAttribute('data-rm-val');
      if (key === 'cat') {
        state.categories = state.categories.filter((c) => c !== val);
        catChecks.forEach((c) => { c.checked = state.categories.includes(c.value); });
      } else if (key === 'mode') {
        state.modes = state.modes.filter((m) => m !== val);
        modeChecks.forEach((c) => { c.checked = state.modes.includes(c.value); });
      } else if (key === 'loc') { state.locality = ''; locSel.value = ''; }
      else if (key === 'price') { state.maxPrice = ''; priceSel.value = ''; }
      else if (key === 'rating') { state.minRating = ''; ratingSel.value = ''; }
      else if (key === 'seats') { state.hasSeats = false; seatsChk.checked = false; }
      else if (key === 'q') { state.q = ''; searchInput.value = ''; }
      state.page = 1;
      loadListings();
    });

    function resetAll() {
      state.categories = []; state.locality = ''; state.q = ''; state.modes = [];
      state.maxPrice = ''; state.minRating = ''; state.hasSeats = false; state.page = 1;
      searchInput.value = ''; locSel.value = ''; priceSel.value = ''; ratingSel.value = ''; seatsChk.checked = false;
      catChecks.forEach((c) => { c.checked = false; });
      modeChecks.forEach((c) => { c.checked = false; });
      loadListings();
    }

    doc.getElementById('cat-reset-btn').addEventListener('click', resetAll);
    doc.getElementById('cat-sidebar-reset').addEventListener('click', resetAll);

    doc.querySelectorAll('[data-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.view = btn.getAttribute('data-view');
        doc.querySelectorAll('[data-view]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
          b.classList.toggle('btn-ghost', b !== btn);
        });
        loadListings();
      });
    });

    pagEl.addEventListener('click', function (e) {
      const b = e.target.closest('[data-page]');
      if (!b) return;
      state.page = Number(b.getAttribute('data-page'));
      loadListings();
      global.scrollTo({ top: 0, behavior: 'smooth' });
    });

    doc.getElementById('cat-mobile-filter-open')?.addEventListener('click', () => sidebar.classList.add('is-open'));
    doc.getElementById('cat-mobile-filter-close')?.addEventListener('click', () => sidebar.classList.remove('is-open'));

    global.addEventListener('onbords:locality-changed', function (e) {
      state.locality = e.detail?.id || '';
      locSel.value = state.locality;
      state.page = 1;
      loadListings();
    });

    loadListings();
  }

  doc.addEventListener('DOMContentLoaded', init);
})(window);
