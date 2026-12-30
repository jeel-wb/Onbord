/* ONBOARDS Kids & Events — Shared Frontend Controller (Ahmedabad, 66 Localities) */
(function () {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function getCsrfToken() {
    const res = await fetch('/api/auth/csrf', { credentials: 'include' });
    const data = await res.json();
    return data.csrfToken || '';
  }

  async function getCurrentUser() {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' });
      if (!res.ok) return null;
      const data = await res.json();
      return data.user || null;
    } catch {
      return null;
    }
  }

  function formatAgeBadge(minM, maxM) {
    const lo = Number(minM || 60);
    const hi = Number(maxM || 192);
    const fmt = (m) => (m < 24 ? `${m}m` : `${Math.round(m / 12)}y`);
    return `Ages ${fmt(lo)}–${fmt(hi)}`;
  }

  function renderListingCard(item, opts) {
    const href = item.slug ? `/events/${encodeURIComponent(item.slug)}` : `/listing.html?id=${encodeURIComponent(item.id)}`;
    const isFree = Number(item.is_free) === 1 || Number(item.price_inr) === 0;
    const priceHtml = isFree
      ? '<span class="aw-price aw-price--free">FREE (₹0)</span>'
      : `<span class="aw-price">₹${Number(item.price_inr || 0).toLocaleString('en-IN')}</span>`;
    const ctaText = isFree ? 'Free Register →' : 'Book Now →';
    const batchCount = Number(item.batch_count || 0);
    const batchBadge = batchCount > 0 ? `<span>📅 ${batchCount} ${batchCount === 1 ? 'Batch' : 'Batches'}</span>` : '';
    const slotText = item.starts_at_ist ? `<span>🕒 ${esc(item.starts_at_ist)}</span>` : '';
    const durText = item.duration_minutes ? `<span>⏱ ${Number(item.duration_minutes)} min</span>` : '';
    const imgSrc = '/' + esc((item.image_url || 'assets/images/stream-event.webp').replace(/^\//, ''));

    if (opts && opts.compactTicket) {
      return `<article class="aw-ticket-card">
        <img src="${imgSrc}" alt="${esc(item.name)}" loading="lazy">
        <div style="min-width:0;display:flex;flex-direction:column;gap:5px;">
          <div class="aw-chip-row">
            <span class="aw-mini-pill">${esc(item.locality_name || 'Ahmedabad')}</span>
            ${item.duration_minutes ? `<span class="aw-mini-pill" style="background:var(--aw-honey-soft);color:#5c3d00;">⏱ ${Number(item.duration_minutes)}m</span>` : ''}
          </div>
          <h3><a href="${href}">${esc(item.name)}</a></h3>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:2px;">
            <span style="font-weight:800;font-size:0.95rem;color:${isFree ? '#0d7a4f' : 'var(--aw-forest-950)'};">${isFree ? 'FREE ₹0' : '₹' + Number(item.price_inr || 0).toLocaleString('en-IN')}</span>
            <a class="aw-btn-solid" style="padding:6px 12px;font-size:0.78rem;" href="${href}">${isFree ? 'Register' : 'Book'}</a>
          </div>
        </div>
      </article>`;
    }

    const cakeSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/><circle cx="7" cy="5" r="0.8" fill="#d99b26" stroke="none"/><circle cx="12" cy="5" r="0.8" fill="#d99b26" stroke="none"/><circle cx="17" cy="5" r="0.8" fill="#d99b26" stroke="none"/></svg>';
    const bdayBadge = Number(item.accepts_birthdays) === 1
      ? `<span class="aw-bday-chip">${cakeSvg}<span>Birthday Ready</span></span>`
      : '';
    const freeBadge = isFree ? '<span class="aw-badge-glass aw-badge-mint">FREE ₹0</span>' : '';

    return `<article class="aw-card">
      <div class="aw-card__media">
        <img src="${imgSrc}" alt="${esc(item.name)}" loading="lazy">
        <div class="aw-card__media-badges">
          <span class="aw-badge-glass">${esc(item.locality_name || 'Ahmedabad')}</span>
          ${freeBadge || bdayBadge}
        </div>
      </div>
      <div class="aw-card__body">
        <div class="aw-chip-row">
          <span class="aw-mini-pill">${esc(formatAgeBadge(item.min_age_months, item.max_age_months))}</span>
          ${item.pillar ? `<span class="aw-mini-pill">${esc(String(item.pillar).replace(/_/g, ' '))}</span>` : ''}
        </div>
        <h3><a href="${href}">${esc(item.name)}</a></h3>
        <p class="aw-card__desc">${esc(item.short_description || '')}</p>
        <div class="aw-card__meta">
          ${slotText}
          ${durText}
          ${batchBadge}
        </div>
        <div class="aw-card__foot">
          ${priceHtml}
          <a class="aw-btn-solid" href="${href}">${ctaText}</a>
        </div>
      </div>
    </article>`;
  }

  async function populateAhmedabadLocalities(selectEl, includeAll) {
    if (!selectEl) return;
    const res = await fetch('/api/localities');
    const data = await res.json();
    const list = data.localities || [];
    selectEl.innerHTML =
      (includeAll ? '<option value="">All 66 Ahmedabad Localities</option>' : '<option value="">Select Ahmedabad Locality (Optional)</option>') +
      list.map((loc) => `<option value="${esc(loc.id)}">${esc(loc.name)} (${esc(loc.zone)})</option>`).join('');
    selectEl.dispatchEvent(new Event('aw:options-updated'));
  }

  /* 1. /kids Hub */
  async function initKidsHub() {
    const grid = document.getElementById('kc-kids-grid');
    if (!grid) return;

    const locSel = document.getElementById('kc-filter-locality');
    const ageSel = document.getElementById('kc-filter-age');
    const kindSel = document.getElementById('kc-filter-kind');
    const searchInput = document.getElementById('kc-filter-q');
    const freeOnly = document.getElementById('kc-filter-free');
    const weekendOnly = document.getElementById('kc-filter-weekend');
    const countBadge = document.getElementById('aw-results-count');

    await populateAhmedabadLocalities(locSel, true);

    try {
      const hRes = await fetch('/api/kids/home');
      const home = await hRes.json();
      const renderStrip = (elId, items, opts) => {
        const el = document.getElementById(elId);
        if (!el) return;
        el.innerHTML = items && items.length
          ? items.map((item) => renderListingCard(item, opts)).join('')
          : '<div class="aw-empty-state"><img src="/assets/images/adv-kids-world.webp" alt="Conceptual adventure world"><div><h3>New Ahmedabad sessions opening soon</h3><p>Check back shortly or explore other age groups and localities.</p></div></div>';
      };
      renderStrip('kc-carousel-weekend', home.weekendPicks);
      renderStrip('kc-carousel-short', home.shortDuration, { compactTicket: true });
      renderStrip('kc-carousel-pocket', home.pocketFriendly);

      const blogEl = document.getElementById('kc-home-blogs');
      if (blogEl && home.blogs) {
        blogEl.innerHTML = home.blogs.map((b) => `<article class="aw-card">
          <div class="aw-card__media">
            <img src="/${esc((b.cover_image || 'assets/images/event-library.webp').replace(/^\//, ''))}" alt="${esc(b.title)}" loading="lazy">
            <div class="aw-card__media-badges">
              <span class="aw-badge-glass">${esc(b.category)}</span>
            </div>
          </div>
          <div class="aw-card__body">
            <h3><a href="/blog/${encodeURIComponent(b.slug)}">${esc(b.title)}</a></h3>
            <p class="aw-card__desc">${esc(b.excerpt || '')}</p>
            <div class="aw-card__foot">
              <span style="font-size:0.78rem;font-weight:700;color:var(--aw-muted);">Ahmedabad Parent Guide</span>
              <a class="aw-btn-ghost" href="/blog/${encodeURIComponent(b.slug)}">Read Guide →</a>
            </div>
          </div>
        </article>`).join('');
      }
    } catch (_e) {}

    async function loadFiltered() {
      const params = new URLSearchParams();
      if (locSel?.value) params.set('locality', locSel.value);
      if (ageSel?.value) params.set('ageBucket', ageSel.value);
      if (kindSel?.value) params.set('kind', kindSel.value);
      if (searchInput?.value.trim()) params.set('q', searchInput.value.trim());
      if (freeOnly?.checked) params.set('free', '1');
      if (weekendOnly?.checked) params.set('weekend', '1');

      const res = await fetch('/api/kids/listings?' + params.toString());
      const data = await res.json();
      let items = data.listings || [];
      if (ageSel?.value) {
        const ranges = {
          '12m-3y': [12, 36],
          '3-5y': [36, 60],
          '5-8y': [60, 96],
          '8-12y': [96, 144],
          '12-16y': [144, 192]
        };
        const target = ranges[ageSel.value];
        if (target) {
          items = items.filter((it) => {
            const lo = Number(it.min_age_months || 0);
            const hi = Number(it.max_age_months || 240);
            return lo < target[1] && hi > target[0];
          });
        }
      }

      if (countBadge) {
        countBadge.textContent = `${items.length} ${items.length === 1 ? 'Activity' : 'Activities'}`;
      }
      const activeBar = document.getElementById('aw-active-filters');
      if (activeBar) {
        const chips = [];
        if (searchInput?.value.trim()) chips.push({ label: `Search: "${esc(searchInput.value.trim())}"`, clear: () => { searchInput.value = ''; searchInput.dispatchEvent(new Event('input')); } });
        if (kindSel?.value) chips.push({ label: kindSel.selectedOptions[0]?.textContent || kindSel.value, clear: () => { kindSel.value = ''; kindSel.dispatchEvent(new Event('change')); } });
        if (locSel?.value) chips.push({ label: locSel.selectedOptions[0]?.textContent || locSel.value, clear: () => { locSel.value = ''; locSel.dispatchEvent(new Event('change')); } });
        if (ageSel?.value) chips.push({ label: ageSel.selectedOptions[0]?.textContent || ageSel.value, clear: () => { ageSel.value = ''; document.querySelectorAll('[data-age-chip]').forEach((b) => b.classList.toggle('active', (b.getAttribute('data-age-chip') || '') === '')); ageSel.dispatchEvent(new Event('change')); } });
        if (weekendOnly?.checked) chips.push({ label: 'Weekend Only', clear: () => { weekendOnly.checked = false; weekendOnly.dispatchEvent(new Event('change')); } });
        if (freeOnly?.checked) chips.push({ label: 'Free Only (₹0)', clear: () => { freeOnly.checked = false; freeOnly.dispatchEvent(new Event('change')); } });
        activeBar.classList.toggle('has-items', chips.length > 0);
        activeBar.innerHTML = chips.length
          ? chips.map((c, i) => `<span class="aw-active-tag">${c.label}<button type="button" data-clear-idx="${i}" aria-label="Remove filter">×</button></span>`).join('') +
            '<button type="button" class="aw-clear-all-link" id="aw-active-clear-all">Clear all</button>'
          : '';
        activeBar.querySelectorAll('[data-clear-idx]').forEach((btn) => {
          btn.addEventListener('click', () => chips[Number(btn.getAttribute('data-clear-idx'))]?.clear());
        });
        document.getElementById('aw-active-clear-all')?.addEventListener('click', () => {
          if (searchInput) { searchInput.value = ''; searchInput.dispatchEvent(new Event('input')); }
          if (kindSel) kindSel.value = '';
          if (locSel) locSel.value = '';
          if (ageSel) ageSel.value = '';
          if (weekendOnly) weekendOnly.checked = false;
          if (freeOnly) freeOnly.checked = false;
          document.querySelectorAll('[data-age-chip]').forEach((b) => b.classList.toggle('active', (b.getAttribute('data-age-chip') || '') === ''));
          kindSel?.dispatchEvent(new Event('change'));
          locSel?.dispatchEvent(new Event('change'));
          ageSel?.dispatchEvent(new Event('change'));
        });
      }

      grid.classList.toggle('aw-single-spotlight', items.length === 1);
      grid.innerHTML = items.length
        ? items.map((x) => renderListingCard(x)).join('')
        : `<div class="aw-empty-state">
            <img src="/assets/images/adv-kids-world.webp" alt="Conceptual adventure world illustration">
            <div>
              <h3>No Ahmedabad activities matched those filters</h3>
              <p>Try clearing one filter or switching to All Ages to explore verified sessions across all 66 Ahmedabad localities.</p>
              <button type="button" class="aw-btn-solid" id="aw-clear-filters-btn">Show All Activities</button>
            </div>
          </div>`;

      const clearBtn = document.getElementById('aw-clear-filters-btn');
      if (clearBtn) {
        clearBtn.addEventListener('click', () => {
          if (locSel) locSel.value = '';
          if (ageSel) ageSel.value = '';
          if (kindSel) kindSel.value = '';
          if (searchInput) searchInput.value = '';
          if (freeOnly) freeOnly.checked = false;
          if (weekendOnly) weekendOnly.checked = false;
          document.querySelectorAll('[data-age-chip]').forEach((b) => {
            b.classList.toggle('active', (b.getAttribute('data-age-chip') || '') === '');
          });
          loadFiltered();
        });
      }
    }

    [locSel, ageSel, kindSel, freeOnly, weekendOnly].forEach((el) => el && el.addEventListener('change', loadFiltered));
    if (searchInput) searchInput.addEventListener('input', loadFiltered);

    document.querySelectorAll('[data-age-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-age-chip]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (ageSel) ageSel.value = btn.getAttribute('data-age-chip') || '';
        loadFiltered();
      });
    });

    // Quick-jump filter links from 3D World Explorer
    document.querySelectorAll('[data-aw-filter-kind]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const k = link.getAttribute('data-aw-filter-kind');
        if (kindSel && k !== null) {
          e.preventDefault();
          kindSel.value = k;
          kindSel.dispatchEvent(new Event('change', { bubbles: true }));
          const sec = document.getElementById('aw-discover-section');
          if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    await loadFiltered();
  }

  /* 2. /playzone Directory */
  async function initPlayzones() {
    const grid = document.getElementById('kc-playzones-grid');
    if (!grid) return;
    const locSel = document.getElementById('kc-pz-locality');
    const bdayOnly = document.getElementById('kc-pz-birthday');
    const countBadge = document.getElementById('aw-pz-count');
    await populateAhmedabadLocalities(locSel, true);

    async function load() {
      const params = new URLSearchParams({ kind: 'playzone' });
      if (locSel?.value) params.set('locality', locSel.value);
      const res = await fetch('/api/kids/listings?' + params.toString());
      const data = await res.json();
      let items = data.listings || [];
      if (bdayOnly?.checked) items = items.filter((x) => Number(x.accepts_birthdays) === 1);

      if (countBadge) {
        countBadge.textContent = `${items.length} ${items.length === 1 ? 'Verified Venue' : 'Verified Venues'}`;
      }
      grid.classList.toggle('aw-single-spotlight', items.length === 1);
      grid.innerHTML = items.length
        ? items.map((x) => renderListingCard(x)).join('')
        : `<div class="aw-empty-state">
            <img src="/assets/images/adv-playzone-arena.webp" alt="Conceptual indoor soft-play arena illustration">
            <div>
              <h3>No verified playzones in that locality yet</h3>
              <p>We only list moderation-approved Ahmedabad venues. Clear your locality filter to view available soft-play spaces or plan a private birthday party anywhere in Ahmedabad.</p>
              <a class="aw-btn-solid" href="/birthday-party">Plan a Birthday Party →</a>
            </div>
          </div>`;
    }
    if (locSel) locSel.addEventListener('change', load);
    if (bdayOnly) bdayOnly.addEventListener('change', load);
    await load();
  }

  /* 3. /camps & /festive/:slug */
  async function initCamps() {
    const grid = document.getElementById('kc-camps-grid');
    if (!grid) return;
    const countBadge = document.getElementById('aw-camps-count');
    const res = await fetch('/api/kids/listings?kind=camp');
    const data = await res.json();
    const allItems = data.listings || [];

    function renderSeason(season) {
      const key = String(season || '').toLowerCase();
      const filtered = !key
        ? allItems
        : allItems.filter((item) => {
            const hay = `${item.name || ''} ${item.short_description || ''} ${item.season || ''}`.toLowerCase();
            return hay.includes(key);
          });

      if (countBadge) {
        countBadge.textContent = `${filtered.length} ${filtered.length === 1 ? 'Active Camp' : 'Active Camps'}`;
      }
      grid.classList.toggle('aw-single-spotlight', filtered.length === 1);
      grid.innerHTML = filtered.length
        ? filtered.map((x) => renderListingCard(x)).join('')
        : `<div class="aw-empty-state">
            <img src="/assets/images/adv-camp-summer-festive.webp" alt="Conceptual seasonal camp illustration">
            <div>
              <h3>No ${esc(season)} camps open for booking right now</h3>
              <p>New moderation-approved Ahmedabad seasonal camps are published closer to school holidays. Browse all open camps or weekend workshops in the Kids Hub.</p>
              <button type="button" class="aw-btn-solid" id="aw-reset-season-btn">View All Open Camps</button>
            </div>
          </div>`;

      const resetBtn = document.getElementById('aw-reset-season-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          document.querySelectorAll('[data-aw-season]').forEach((b) => {
            b.classList.toggle('is-active', !b.getAttribute('data-aw-season'));
          });
          renderSeason('');
        });
      }
    }

    document.querySelectorAll('[data-aw-season]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-aw-season]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        renderSeason(btn.getAttribute('data-aw-season') || '');
      });
    });

    renderSeason('');
  }

  /* 4. /events/:slug Event Detail + Booking + QR Pass */
  async function initEventDetail() {
    const root = document.getElementById('kc-event-detail');
    if (!root) return;
    const parts = window.location.pathname.split('/').filter(Boolean);
    const slug = parts[1] || new URLSearchParams(window.location.search).get('slug') || '';
    if (!slug) {
      root.innerHTML = '<div class="kc-empty">Activity not specified. <a href="/kids">Browse Ahmedabad Kids Activities</a></div>';
      return;
    }

    const res = await fetch('/api/kids/events/' + encodeURIComponent(slug));
    if (!res.ok) {
      root.innerHTML = '<div class="kc-empty">This Ahmedabad activity could not be found. <a href="/kids">Explore all activities</a></div>';
      return;
    }
    const data = await res.json();
    const ev = data.listing;
    const batches = data.batches || [];
    const user = await getCurrentUser();
    let children = [];
    if (user) {
      try {
        const cRes = await fetch('/api/children', { credentials: 'include' });
        if (cRes.ok) children = (await cRes.json()).children || [];
      } catch {}
    }

    const isFree = Number(ev.is_free) === 1 || Number(ev.price_inr) === 0;
    const ctaLabel = isFree ? 'Free Register & Get QR Pass' : 'Book Now & Get QR Pass';
    const priceLabel = isFree ? 'FREE (₹0)' : `₹${Number(ev.price_inr || 0).toLocaleString('en-IN')}`;
    const highlights = Array.isArray(ev.highlights) ? ev.highlights : [];

    root.innerHTML = `
      <nav class="kc-crumbs"><a href="/kids">Kids Ahmedabad</a> / <span>${esc(ev.locality_name)}</span> / <span>${esc(ev.name)}</span></nav>
      <div class="kc-grid-2">
        <div class="kc-panel">
          <img src="/${esc((ev.image_url || 'assets/images/stream-event.webp').replace(/^\//, ''))}" alt="${esc(ev.name)}" style="width:100%;height:280px;object-fit:cover;border-radius:14px;margin-bottom:16px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <span class="kc-pill">📍 ${esc(ev.locality_name)}, Ahmedabad</span>
            <span class="kc-pill">${esc(formatAgeBadge(ev.min_age_months, ev.max_age_months))}</span>
            <span class="kc-pill">⏱ ${Number(ev.duration_minutes || 90)} min</span>
            ${Number(ev.materials_included) ? '<span class="kc-pill">🎨 Materials Included</span>' : ''}
            ${Number(ev.food_included) ? '<span class="kc-pill">🍎 Snacks Included</span>' : ''}
          </div>
          <h1 class="kc-h1" style="font-size:1.85rem;color:var(--kc-forest-deep);">${esc(ev.name)}</h1>
          <p>${esc(ev.full_description || ev.short_description || '')}</p>
          ${ev.starts_at_ist ? `<p><strong>Next Session (IST):</strong> ${esc(ev.starts_at_ist)}</p>` : ''}
          <p><strong>Venue:</strong> ${esc(ev.address || (ev.locality_name + ', Ahmedabad'))}</p>
          ${highlights.length ? `<h3>What Kids Will Do</h3><ul>${highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
          <p style="font-size:0.86rem;color:var(--kc-muted);"><strong>Refund &amp; Safety:</strong> ${esc(ev.refund_policy_text || '100% refund up to 24 hours before session start. QR Pickup Pass required at exit.')} <a href="/cancellation-policy">Read policy</a></p>
        </div>
        <div class="kc-panel">
          <h2 style="margin-top:0;color:var(--kc-forest-deep);">Reserve a Spot</h2>
          <p class="kc-price ${isFree ? 'kc-price-free' : ''}" style="font-size:1.4rem;margin:0 0 14px;">${priceLabel}</p>
          ${!user ? `
            <div class="kc-alert kc-alert-info">
              Sign in with your ONBOARDS Parent/Student account to book and receive your verified <strong>QR Pickup Pass</strong>.
            </div>
            <a class="kc-btn kc-btn-mint" href="/student-login.html?next=${encodeURIComponent(window.location.pathname)}">Sign In to Book</a>
          ` : `
            <form id="kc-book-form" class="kc-field" style="gap:12px;">
              ${batches.length ? `
                <div class="kc-field">
                  <label for="kc-batch-id">Select Batch / Slot (IST)</label>
                  <select id="kc-batch-id" class="kc-select" required>
                    ${batches.map((b) => `<option value="${b.id}">${esc(b.batch_name || b.batch_label)} — ${esc(b.time_slot || '')} (${b.seats_available} seats left)</option>`).join('')}
                  </select>
                </div>
              ` : ''}
              ${children.length ? `
                <div class="kc-field">
                  <label for="kc-child-id">Select Child Profile</label>
                  <select id="kc-child-id" class="kc-select">
                    <option value="">Attach later in Dashboard</option>
                    ${children.map((c) => `<option value="${c.id}">${esc(c.name)} (${esc(c.dob)})</option>`).join('')}
                  </select>
                </div>
              ` : ''}
              <div class="kc-field">
                <label for="kc-book-phone">Parent Contact Phone (Ahmedabad)</label>
                <input id="kc-book-phone" class="kc-input" type="tel" value="${esc(user.phone || '')}" placeholder="+91 98765 43210" required>
              </div>
              <button type="submit" class="kc-btn kc-btn-mint">${ctaLabel}</button>
              <div id="kc-book-status"></div>
            </form>
          `}
        </div>
      </div>
    `;

    const form = document.getElementById('kc-book-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const statusEl = document.getElementById('kc-book-status');
        statusEl.innerHTML = '<div class="kc-alert kc-alert-info">Confirming booking &amp; issuing QR Pickup Pass...</div>';
        const csrf = await getCsrfToken();
        const payload = {
          listingId: ev.id,
          batchId: document.getElementById('kc-batch-id')?.value || null,
          childProfileId: document.getElementById('kc-child-id')?.value || null,
          participantName: user.name,
          participantPhone: document.getElementById('kc-book-phone').value.trim()
        };
        const bRes = await fetch('/api/bookings', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
          body: JSON.stringify(payload)
        });
        const bData = await bRes.json();
        if (!bRes.ok) {
          statusEl.innerHTML = `<div class="kc-alert kc-alert-err">${esc(bData.error || 'Could not complete booking.')}</div>`;
          return;
        }
        const passCode = bData.qrPass?.pass_code || 'Issued in Dashboard';
        statusEl.innerHTML = `<div class="kc-alert kc-alert-ok">
          <strong>Booking Confirmed!</strong> Ref: <code>${esc(bData.booking.referenceCode)}</code><br>
          <strong>QR Pickup Pass:</strong> <code>${esc(passCode)}</code> — Show this code at drop-off &amp; pickup.<br>
          <a href="/student-dashboard.html">View Pass in Parent Dashboard →</a>
        </div>`;
      });
    }
  }

  /* 5. /birthday-party Concierge (Login-Gated, Ahmedabad Only, Zero City Input) */
  async function initBirthdayParty() {
    const form = document.getElementById('kc-bday-form');
    if (!form) return;

    const gate = document.getElementById('kc-bday-auth-gate');
    const locSel = document.getElementById('kc-bday-locality');
    const statusEl = document.getElementById('kc-bday-status');
    await populateAhmedabadLocalities(locSel, false);

    const user = await getCurrentUser();
    if (!user) {
      if (gate) {
        gate.style.display = 'block';
        gate.innerHTML = `<div class="aw-alert aw-alert-warn">
          <strong>Sign in required:</strong> To protect parent contact details and track your Ahmedabad birthday inquiry, please <a href="/student-login.html?next=/birthday-party" style="color:inherit;text-decoration:underline;"><strong>Sign In or Register</strong></a> before submitting.
        </div>`;
      }
      form.querySelectorAll('input, select, textarea, button').forEach((el) => { el.disabled = true; });
      return;
    }

    if (document.getElementById('kc-bday-name') && !document.getElementById('kc-bday-name').value) {
      document.getElementById('kc-bday-name').value = user.name || '';
    }
    if (document.getElementById('kc-bday-email') && !document.getElementById('kc-bday-email').value) {
      document.getElementById('kc-bday-email').value = user.email || '';
    }
    if (document.getElementById('kc-bday-phone') && !document.getElementById('kc-bday-phone').value) {
      document.getElementById('kc-bday-phone').value = user.phone || '';
    }
    window.dispatchEvent(new CustomEvent('aw:bday-updated'));

    // Enforce max-3 party type checkboxes
    const typeBoxes = Array.from(form.querySelectorAll('input[name="partyTypes"]'));
    typeBoxes.forEach((cb) => {
      cb.addEventListener('change', () => {
        const checked = typeBoxes.filter((x) => x.checked);
        if (checked.length > 3) {
          cb.checked = false;
          statusEl.innerHTML = '<div class="aw-alert aw-alert-warn">You can pick up to 3 party styles.</div>';
        }
        window.dispatchEvent(new CustomEvent('aw:bday-updated'));
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const partyTypes = typeBoxes.filter((x) => x.checked).map((x) => x.value);
      if (partyTypes.length < 1 || partyTypes.length > 3) {
        statusEl.innerHTML = '<div class="aw-alert aw-alert-err">Please select between 1 and 3 party styles.</div>';
        return;
      }
      statusEl.innerHTML = '<div class="aw-alert aw-alert-info">Submitting your Ahmedabad birthday inquiry...</div>';
      const csrf = await getCsrfToken();
      const payload = {
        contactName: document.getElementById('kc-bday-name').value.trim(),
        contactPhone: document.getElementById('kc-bday-phone').value.trim(),
        contactEmail: document.getElementById('kc-bday-email').value.trim(),
        childDob: document.getElementById('kc-bday-dob').value,
        preferredDate: document.getElementById('kc-bday-date').value,
        backupDate: document.getElementById('kc-bday-backup').value || null,
        localityId: locSel.value || null,
        guestCount: Number(document.getElementById('kc-bday-guests').value || 20),
        partyTypes,
        budgetBand: document.getElementById('kc-bday-budget').value
      };
      const res = await fetch('/api/birthdays', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        statusEl.innerHTML = `<div class="aw-alert aw-alert-err">${esc(data.error || 'Could not submit inquiry.')}</div>`;
        return;
      }
      statusEl.innerHTML = `<div class="aw-alert aw-alert-ok">
        <strong>Inquiry Received!</strong> Our Ahmedabad Birthday Concierge will share curated venue quotes shortly. <a href="/student-dashboard.html">Track in My Dashboard →</a>
      </div>`;
      form.reset();
      window.dispatchEvent(new CustomEvent('aw:bday-updated'));
    });
  }

  /* 6. /list-your-event Out-of-City Waitlist Form */
  function initListYourEvent() {
    const wlForm = document.getElementById('kc-waitlist-form');
    if (!wlForm) return;
    wlForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const statusEl = document.getElementById('kc-waitlist-status');
      const csrf = await getCsrfToken();
      const res = await fetch('/api/waitlist/out-of-city', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({
          email: document.getElementById('kc-wl-email').value.trim(),
          phone: document.getElementById('kc-wl-phone').value.trim(),
          cityText: document.getElementById('kc-wl-city').value.trim(),
          roleType: 'vendor'
        })
      });
      const data = await res.json();
      statusEl.innerHTML = res.ok
        ? `<div class="kc-alert kc-alert-ok">${esc(data.message || 'Added to our expansion waitlist!')}</div>`
        : `<div class="kc-alert kc-alert-err">${esc(data.error || 'Could not save waitlist entry.')}</div>`;
      if (res.ok) wlForm.reset();
    });
  }

  /* 7. /blog & /blog/:slug */
  async function initBlog() {
    if (document.getElementById('ed-blog-app') || document.getElementById('ed-article-app')) return;
    const grid = document.getElementById('kc-blog-grid');
    if (grid) {
      const res = await fetch('/api/blog');
      const data = await res.json();
      const posts = data.items || data.posts || [];
      grid.innerHTML = posts.length
        ? posts.map((p) => `<article class="kc-card">
            <img src="/${esc((p.cover_image || 'assets/images/event-library.webp').replace(/^\//, ''))}" alt="${esc(p.title)}" loading="lazy">
            <div class="kc-card-body">
              <span class="kc-pill">${esc(p.category)}</span>
              <h2><a href="/blog/${encodeURIComponent(p.slug)}">${esc(p.title)}</a></h2>
              <p>${esc(p.excerpt || '')}</p>
              <div class="kc-card-foot">
                <span>Ahmedabad Parents</span>
                <a class="kc-btn" href="/blog/${encodeURIComponent(p.slug)}">Read Article</a>
              </div>
            </div>
          </article>`).join('')
        : '<div class="kc-empty">No Ahmedabad guides published yet.</div>';
    }

    const articleEl = document.getElementById('kc-blog-article');
    if (articleEl) {
      const parts = window.location.pathname.split('/').filter(Boolean);
      const slug = parts[1] || new URLSearchParams(window.location.search).get('slug') || '';
      const res = await fetch('/api/blog/' + encodeURIComponent(slug));
      if (!res.ok) {
        articleEl.innerHTML = '<div class="kc-empty">Article not found. <a href="/blog">Back to Ahmedabad Blog</a></div>';
        return;
      }
      const { post } = await res.json();
      const paras = String(post.body_md || '').split(/\n\n+/).map((p) => `<p>${esc(p)}</p>`).join('');
      articleEl.innerHTML = `
        <nav class="kc-crumbs"><a href="/blog">Ahmedabad Blog</a> / <span>${esc(post.category)}</span></nav>
        <span class="kc-pill">${esc(post.category)}</span>
        <h1 class="kc-h1" style="color:var(--kc-forest-deep);margin-top:10px;">${esc(post.title)}</h1>
        <img src="/${esc((post.cover_image || 'assets/images/event-library.webp').replace(/^\//, ''))}" alt="${esc(post.title)}" style="width:100%;max-height:360px;object-fit:cover;border-radius:16px;margin:16px 0 22px;">
        <div class="kc-panel">${paras}</div>
      `;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initKidsHub();
    initPlayzones();
    initCamps();
    initEventDetail();
    initBirthdayParty();
    initListYourEvent();
    initBlog();
  });
})();
