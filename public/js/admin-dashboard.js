/**
 * ONBOARDS — Reference-Grade Admin Workspace Controller (public/js/admin-dashboard.js)
 * Real DB-backed Chart.js charts, smooth skeleton page transitions, CCC-friendly
 * workflows, bilingual EN/GU helper labels, privacy-safe analytics replay, and full CRUD.
 */
(function (global) {
  'use strict';

  const doc = global.document;
  const charts = {};
  let currentAdmin = null;
  let currentPage = 'home';
  let currentLang = 'en';
  let cachedListings = [];
  let cachedBookings = [];
  let cachedStudents = [];

  const I18N = {
    en: {
      nav_overview: 'Overview', nav_home: 'Home', nav_bookings: 'Bookings',
      nav_education: 'Education', nav_events: 'Events', nav_operations: 'Operations',
      nav_users: 'Users & Institutes', nav_finance: 'Reports & Finance',
      nav_analytics: 'Session Analytics', nav_email: 'Email Preferences',
      nav_tools: 'Tools', nav_enquiries: 'Enquiries & Reviews', nav_logs: 'Activity & Broadcast',
      kpi_bookings: 'Total Bookings', kpi_listings: 'Published Listings',
      kpi_students: 'Students & Parents', kpi_institutes: 'Partner Institutes'
    },
    gu: {
      nav_overview: 'મુખ્ય વિભાગ', nav_home: 'હોમ', nav_bookings: 'બુકિંગ્સ',
      nav_education: 'શિક્ષણ (Education)', nav_events: 'ઇવેન્ટ્સ (Events)', nav_operations: 'સંચાલન',
      nav_users: 'વિદ્યાર્થી અને સંસ્થાઓ', nav_finance: 'રિપોર્ટ અને નાણાં',
      nav_analytics: 'સેશન એનાલિટિક્સ', nav_email: 'ઇમેઇલ પસંદગીઓ',
      nav_tools: 'સાધનો', nav_enquiries: 'પૂછપરછ અને રિવ્યુ', nav_logs: 'પ્રવૃત્તિ અને સૂચના',
      kpi_bookings: 'કુલ બુકિંગ્સ', kpi_listings: 'પ્રકાશિત લિસ્ટિંગ્સ',
      kpi_students: 'વિદ્યાર્થી અને વાલી', kpi_institutes: 'ભાગીદાર સંસ્થાઓ'
    }
  };

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function showToast(msg) {
    const t = doc.getElementById('adm-toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.hidden = true; }, 3200);
  }

  function askConfirm(title, message) {
    return new Promise((resolve) => {
      const modal = doc.getElementById('admin-confirm-modal');
      doc.getElementById('acm-title').textContent = title;
      doc.getElementById('acm-message').textContent = message;
      modal.hidden = false;
      const okBtn = doc.getElementById('acm-ok');
      const cancelBtn = doc.getElementById('acm-cancel');
      const cleanup = (val) => {
        modal.hidden = true;
        okBtn.onclick = null;
        cancelBtn.onclick = null;
        resolve(val);
      };
      okBtn.onclick = () => cleanup(true);
      cancelBtn.onclick = () => cleanup(false);
    });
  }

  function statusPill(st) {
    const s = String(st || '').toLowerCase();
    if (s === 'confirmed' || s === 'published' || s === 'verified' || s === 'active') return `<span class="adm-pill adm-pill--success">${esc(s)}</span>`;
    if (s === 'pending' || s === 'new') return `<span class="adm-pill adm-pill--warn">${esc(s)}</span>`;
    if (s === 'cancelled' || s === 'rejected' || s === 'revoked' || s === 'inactive') return `<span class="adm-pill adm-pill--danger">${esc(s)}</span>`;
    return `<span class="adm-pill adm-pill--neutral">${esc(s || 'n/a')}</span>`;
  }

  function destroyChart(key) {
    if (charts[key]) {
      charts[key].destroy();
      delete charts[key];
    }
  }

  function renderSparkline(canvasId, data, color) {
    const el = doc.getElementById(canvasId);
    if (!el || typeof global.Chart === 'undefined') return;
    destroyChart(canvasId);
    const pts = data.length >= 2 ? data : [0, data[0] || 0];
    charts[canvasId] = new global.Chart(el, {
      type: 'line',
      data: {
        labels: pts.map((_, i) => i),
        datasets: [{
          data: pts,
          borderColor: color,
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.4,
          fill: true,
          backgroundColor: color + '1A'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: { x: { display: false }, y: { display: false, beginAtZero: true } }
      }
    });
  }

  function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  function applyLang() {
    const dict = I18N[currentLang] || I18N.en;
    doc.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (dict[k]) el.textContent = dict[k];
    });
  }

  function switchPage(page) {
    currentPage = page;
    doc.querySelectorAll('[data-adm-page]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-adm-page') === page);
    });
    doc.getElementById('adm-sidebar')?.classList.remove('is-open');

    const titles = {
      home: `${getGreeting()}, ${currentAdmin?.name || 'Admin'}`,
      bookings: 'Bookings Management',
      education: 'Education Listings',
      events: 'Events & Workshops',
      users: 'Users & Partner Institutes',
      finance: 'Reports & Finance',
      analytics: 'Session Analytics (Privacy-by-Design)',
      email: 'Email Preferences & Compliance',
      enquiries: 'Enquiries & Reviews',
      logs: 'Activity Audit Log & Broadcast',
      database: 'Admin Portal Database Explorer'
    };
    doc.getElementById('adm-page-title').textContent = titles[page] || 'ONBOARDS Admin';

    const skel = doc.getElementById('adm-skeleton');
    doc.querySelectorAll('.adm-page').forEach((sec) => { sec.hidden = true; });
    if (skel) skel.hidden = false;

    setTimeout(async () => {
      if (page === 'home') await loadHome();
      else if (page === 'bookings') await loadBookings();
      else if (page === 'education') await loadEducationAndEvents('education');
      else if (page === 'events') await loadEducationAndEvents('events');
      else if (page === 'users') await loadUsersAndInstitutes();
      else if (page === 'finance') await loadFinance();
      else if (page === 'analytics') await loadAnalytics();
      else if (page === 'email') await loadEmailPrefs();
      else if (page === 'enquiries') await loadEnquiriesAndReviews();
      else if (page === 'logs') await loadLogs();
      else if (page === 'database') await loadDatabase();
      if (skel) skel.hidden = true;
      const target = doc.getElementById('page-' + page);
      if (target) target.hidden = false;
    }, 120);
  }


  let activeDbTable = 'admin_settings';

  async function loadDatabaseTable(tableName, query) {
    activeDbTable = tableName;
    const data = await global.ONBORDS_API.get(
      '/api/admin/database/table/' + encodeURIComponent(tableName) + '?limit=50&q=' + encodeURIComponent(query || '')
    );
    const titleEl = doc.getElementById('db-active-table-title');
    const metaEl = doc.getElementById('db-active-table-meta');
    const thead = doc.getElementById('db-rows-thead');
    const tbody = doc.getElementById('db-rows-tbody');
    const csvLink = doc.getElementById('db-export-csv');
    const jsonLink = doc.getElementById('db-export-json');

    if (titleEl) titleEl.textContent = tableName;
    if (metaEl) metaEl.textContent = `${data.total} total rows • Showing ${data.rows.length} rows (PII redacted)`;
    if (csvLink) csvLink.href = '/api/admin/database/export/' + encodeURIComponent(tableName) + '?format=csv';
    if (jsonLink) jsonLink.href = '/api/admin/database/export/' + encodeURIComponent(tableName) + '?format=json';

    doc.querySelectorAll('[data-db-table]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-db-table') === tableName);
    });

    if (!data.columns || !data.columns.length) {
      if (thead) thead.innerHTML = '<tr><th>Empty Table</th></tr>';
      if (tbody) tbody.innerHTML = '<tr><td style="color:#64748B;">No rows stored in this table yet.</td></tr>';
      return;
    }

    if (thead) {
      thead.innerHTML = '<tr>' + data.columns.map((c) => '<th>' + esc(c) + '</th>').join('') + '</tr>';
    }
    if (tbody) {
      tbody.innerHTML = data.rows.map((r) => (
        '<tr>' + data.columns.map((c) => {
          const v = r[c] == null ? '' : String(r[c]);
          return '<td>' + esc(v.length > 90 ? v.slice(0, 87) + '...' : v) + '</td>';
        }).join('') + '</tr>'
      )).join('');
    }
  }

  async function loadDatabase() {
    const [summary, settingsRes] = await Promise.all([
      global.ONBORDS_API.get('/api/admin/database/summary'),
      global.ONBORDS_API.get('/api/admin/database/settings')
    ]);

    const setT = (id, val) => { const el = doc.getElementById(id); if (el) el.textContent = String(val); };
    setT('db-kpi-tables', summary.tableCount || 0);
    setT('db-kpi-engine', summary.engine || 'SQLite');
    setT('db-kpi-rows', summary.totalRows || 0);
    setT('db-kpi-mod', summary.pendingModeration || 0);
    setT('db-kpi-snap', summary.latestSnapshot ? `${summary.latestSnapshot.table_name} (${summary.latestSnapshot.export_format.toUpperCase()})` : 'Ready');

    const listEl = doc.getElementById('db-table-list');
    if (listEl) {
      const grouped = {};
      (summary.tables || []).forEach((t) => {
        if (!grouped[t.group]) grouped[t.group] = [];
        grouped[t.group].push(t);
      });
      listEl.innerHTML = Object.entries(grouped).map(([grp, tbls]) => (
        '<div style="font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#4A5E58;margin-top:8px;">' + esc(grp) + '</div>' +
        tbls.map((t) => (
          '<button type="button" class="adm-nav-btn" style="padding:7px 10px;justify-content:space-between;font-size:.82rem;" data-db-table="' + esc(t.name) + '">' +
            '<span>' + esc(t.name) + '</span>' +
            '<span class="adm-nav-badge">' + t.rowCount + '</span>' +
          '</button>'
        )).join('')
      )).join('');

      listEl.querySelectorAll('[data-db-table]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const q = doc.getElementById('db-row-search')?.value || '';
          loadDatabaseTable(btn.getAttribute('data-db-table'), q);
        });
      });
    }

    const searchInput = doc.getElementById('db-row-search');
    if (searchInput && !searchInput.dataset.bound) {
      searchInput.dataset.bound = '1';
      searchInput.addEventListener('input', () => loadDatabaseTable(activeDbTable, searchInput.value));
    }

    const settingsWrap = doc.getElementById('db-settings-list');
    if (settingsWrap) {
      settingsWrap.innerHTML = (settingsRes.items || []).map((s) => (
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:10px 12px;border:1px solid #E2E8F0;border-radius:10px;">' +
          '<div><strong style="color:#051F20;">' + esc(s.setting_key) + '</strong><div style="font-size:.78rem;color:#64748B;">' + esc(s.description || '') + '</div></div>' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<input class="adm-input" style="width:140px;" data-setting-input="' + esc(s.setting_key) + '" value="' + esc(s.setting_value) + '">' +
            '<button type="button" class="adm-btn adm-btn--sm adm-btn--primary" data-setting-save="' + esc(s.setting_key) + '">Save</button>' +
          '</div>' +
        '</div>'
      )).join('');

      settingsWrap.querySelectorAll('[data-setting-save]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const k = btn.getAttribute('data-setting-save');
          const inp = settingsWrap.querySelector('[data-setting-input="' + k + '"]');
          if (!inp) return;
          await global.ONBORDS_API.put('/api/admin/database/settings/' + encodeURIComponent(k), { setting_value: inp.value });
          showToast('Saved setting: ' + k);
        });
      });
    }

    await loadDatabaseTable(activeDbTable, searchInput?.value || '');
  }

  async function loadHome() {
    const days = doc.getElementById('adm-period-select')?.value || '30';
    const [ov, ch, bks] = await Promise.all([
      global.ONBORDS_API.get('/api/admin/overview'),
      global.ONBORDS_API.get('/api/admin/charts?days=' + encodeURIComponent(days)),
      global.ONBORDS_API.get('/api/admin/bookings')
    ]);
    const c = ov.counts || {};
    doc.getElementById('kpi-total-bookings').textContent = String(c.totalBookings || 0);
    doc.getElementById('kpi-pending-badge').textContent = `${c.pendingBookings || 0} pending`;
    doc.getElementById('nav-badge-bookings').textContent = String(c.pendingBookings || 0);
    doc.getElementById('kpi-total-listings').textContent = String(c.publishedListings || 0);
    doc.getElementById('kpi-approvals-badge').textContent = `${c.pendingApprovals || 0} pending`;
    doc.getElementById('kpi-total-students').textContent = String(c.totalStudents || 0);
    doc.getElementById('kpi-total-institutes').textContent = String(c.totalInstitutes || 0);
    doc.getElementById('kpi-verified-badge').textContent = `${c.verifiedInstitutes || 0} verified`;
    doc.getElementById('adm-page-subtitle').textContent =
      `Ahmedabad Operations • ${c.pendingBookings || 0} pending bookings • ${c.pendingApprovals || 0} listings awaiting approval`;

    const bkSeries = (ch.bookingsTrend || []).map((r) => Number(r.count || 0));
    const uSeries = (ch.usersTrend || []).map((r) => Number(r.count || 0));
    renderSparkline('spark-bookings', bkSeries, '#165DFF');
    renderSparkline('spark-listings', (ch.listingsByCategory || []).map((r) => Number(r.count || 0)), '#6366F1');
    renderSparkline('spark-students', uSeries, '#15803D');
    renderSparkline('spark-institutes', (ch.listingsByLocality || []).map((r) => Number(r.count || 0)), '#0EA5E9');

    // Main Layered Area/Line Chart
    const trendCanvas = doc.getElementById('chart-main-trend');
    if (trendCanvas && typeof global.Chart !== 'undefined') {
      destroyChart('main-trend');
      const allDays = Array.from(new Set([
        ...(ch.bookingsTrend || []).map((x) => x.day),
        ...(ch.usersTrend || []).map((x) => x.day)
      ])).sort();
      const bMap = Object.fromEntries((ch.bookingsTrend || []).map((x) => [x.day, Number(x.count)]));
      const uMap = Object.fromEntries((ch.usersTrend || []).map((x) => [x.day, Number(x.count)]));
      charts['main-trend'] = new global.Chart(trendCanvas, {
        type: 'line',
        data: {
          labels: allDays.length ? allDays : ['Today'],
          datasets: [
            {
              label: 'Bookings',
              data: allDays.length ? allDays.map((d) => bMap[d] || 0) : [c.totalBookings || 0],
              borderColor: '#165DFF',
              backgroundColor: 'rgba(22, 93, 255, 0.14)',
              fill: true,
              tension: 0.35,
              borderWidth: 2.5
            },
            {
              label: 'New Accounts',
              data: allDays.length ? allDays.map((d) => uMap[d] || 0) : [c.totalUsers || 0],
              borderColor: '#6366F1',
              backgroundColor: 'rgba(99, 102, 241, 0.10)',
              fill: true,
              tension: 0.35,
              borderWidth: 2
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'top', align: 'end' } },
          scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
        }
      });
    }

    // Category Donut Chart
    const catCanvas = doc.getElementById('chart-category-donut');
    if (catCanvas && typeof global.Chart !== 'undefined') {
      destroyChart('cat-donut');
      const cats = ch.listingsByCategory || [];
      charts['cat-donut'] = new global.Chart(catCanvas, {
        type: 'doughnut',
        data: {
          labels: cats.map((x) => x.name),
          datasets: [{
            data: cats.map((x) => Number(x.count || 0)),
            backgroundColor: ['#165DFF', '#6366F1', '#F97316', '#0EA5E9', '#10B981'],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: { legend: { position: 'bottom' } }
        }
      });
    }

    // Recent Bookings Table
    const recent = (bks.bookings || []).slice(0, 6);
    doc.getElementById('home-recent-bookings').innerHTML = recent.length
      ? recent.map((b) => `<tr><td><code>${esc(b.reference_code)}</code></td><td>${esc(b.participant_name)}</td><td>${esc(b.listing_name)}</td><td>${esc(b.preferred_date || '—')}</td><td>${statusPill(b.status)}</td></tr>`).join('')
      : '<tr><td colspan="5" style="color:#64748B;">No bookings recorded yet.</td></tr>';

    // Top Ahmedabad Locality Comparison Bars
    const locs = ch.listingsByLocality || [];
    const maxLoc = Math.max(1, ...locs.map((x) => Number(x.count || 0)));
    doc.getElementById('home-locality-bars').innerHTML = locs.length
      ? locs.map((l) => {
          const pct = Math.round((Number(l.count || 0) / maxLoc) * 100);
          return `<div class="adm-bar-row"><div class="adm-bar-row__meta"><span>${esc(l.name)}</span><span>${l.count}</span></div><div class="adm-progress-track"><div class="adm-progress-fill" style="width:${pct}%"></div></div></div>`;
        }).join('')
      : '<p style="color:#64748B;">No locality data available.</p>';
  }

  async function loadBookings() {
    const res = await global.ONBORDS_API.get('/api/admin/bookings');
    cachedBookings = res.bookings || [];
    renderBookingsTable();
  }

  function renderBookingsTable() {
    const st = (doc.getElementById('bk-filter-status')?.value || '').toLowerCase();
    const q = (doc.getElementById('bk-search')?.value || '').trim().toLowerCase();
    const rows = cachedBookings.filter((b) => {
      if (st && String(b.status).toLowerCase() !== st) return false;
      if (q && !(`${b.reference_code} ${b.participant_name} ${b.listing_name}`).toLowerCase().includes(q)) return false;
      return true;
    });
    doc.getElementById('admin-bookings-tbody').innerHTML = rows.length
      ? rows.map((b) => `
        <tr>
          <td><code>${esc(b.reference_code)}</code></td>
          <td><strong>${esc(b.participant_name)}</strong><div style="font-size:.76rem;color:#64748B;">${esc(b.participant_email)}</div></td>
          <td>${esc(b.listing_name)}</td>
          <td>${esc(b.preferred_date || 'Flexible')}</td>
          <td>${statusPill(b.status)}</td>
          <td style="display:flex;gap:6px;flex-wrap:wrap;">
            ${b.status !== 'confirmed' ? `<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" data-bk-action="confirmed" data-bk-id="${b.id}">Confirm</button>` : ''}
            ${b.status !== 'cancelled' ? `<button type="button" class="adm-btn adm-btn--danger adm-btn--sm" data-bk-action="cancelled" data-bk-id="${b.id}">Cancel</button>` : ''}
          </td>
        </tr>`).join('')
      : '<tr><td colspan="6" style="color:#64748B;">No matching bookings found.</td></tr>';
  }

  async function loadEducationAndEvents(mode) {
    const res = await global.ONBORDS_API.get('/api/admin/listings');
    cachedListings = res.listings || [];
    const stFilter = mode === 'education' ? (doc.getElementById('edu-filter-status')?.value || '') : '';
    const filtered = cachedListings.filter((l) => {
      const isEv = String(l.category_id) === 'event';
      if (mode === 'events' && !isEv) return false;
      if (mode === 'education' && isEv) return false;
      if (stFilter && l.status !== stFilter) return false;
      return true;
    });
    const grid = doc.getElementById(mode === 'events' ? 'admin-events-grid' : 'admin-education-grid');
    grid.innerHTML = filtered.length
      ? filtered.map((l) => {
          const imgSrc = l.image_url ? (l.image_url.startsWith('/') ? l.image_url : '/' + l.image_url) : '/assets/images/campus-life.webp';
          return `
            <article class="adm-photo-card">
              <div class="adm-photo-card__img">
                <img src="${esc(imgSrc)}" alt="${esc(l.name)}" loading="lazy">
              </div>
              <div class="adm-photo-card__body">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <span class="adm-pill adm-pill--info">${esc(l.category_name)}</span>
                  ${statusPill(l.status)}
                </div>
                <strong style="font-size:.95rem;color:#0B1530;">${esc(l.name)}</strong>
                <div style="font-size:.8rem;color:#64748B;">${esc(l.locality_name)} • ${esc(l.price_label || ('₹' + (l.price_inr || 0)))}</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;padding-top:8px;">
                  ${l.status !== 'published' ? `<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" data-lst-status="published" data-lst-id="${esc(l.id)}">Approve / Publish</button>` : `<button type="button" class="adm-btn adm-btn--ghost adm-btn--sm" data-lst-status="unpublished" data-lst-id="${esc(l.id)}">Unpublish</button>`}
                  <button type="button" class="adm-btn adm-btn--danger adm-btn--sm" data-lst-delete="${esc(l.id)}" data-lst-name="${esc(l.name)}">Delete</button>
                </div>
              </div>
            </article>`;
        }).join('')
      : '<p style="color:#64748B;">No listings in this section yet.</p>';
  }

  async function loadUsersAndInstitutes() {
    const q = encodeURIComponent(doc.getElementById('users-search')?.value.trim() || '');
    const [stRes, instRes] = await Promise.all([
      global.ONBORDS_API.get('/api/admin/students' + (q ? '?q=' + q : '')),
      global.ONBORDS_API.get('/api/admin/institutes' + (q ? '?q=' + q : ''))
    ]);
    cachedStudents = stRes.students || [];
    doc.getElementById('admin-students-tbody').innerHTML = cachedStudents.length
      ? cachedStudents.map((u) => `
        <tr>
          <td><strong>${esc(u.name)}</strong><div style="font-size:.76rem;color:#64748B;">${esc(u.preferred_locality || 'Ahmedabad')}</div></td>
          <td>${esc(u.email)}</td>
          <td>${statusPill(u.age_group || 'adult')}</td>
          <td>${statusPill(u.guardian_consent_status || 'not_required')}</td>
          <td>${u.booking_count || 0}</td>
          <td>${statusPill(u.is_active ? 'active' : 'inactive')}</td>
          <td style="display:flex;gap:6px;flex-wrap:wrap;">
            ${Number(u.id) !== Number(currentAdmin?.id) ? `<button type="button" class="adm-btn adm-btn--ghost adm-btn--sm" data-usr-toggle="${u.id}" data-usr-active="${u.is_active ? 0 : 1}">${u.is_active ? 'Deactivate' : 'Activate'}</button>` : ''}
            ${u.age_group === 'minor' && u.guardian_consent_status === 'verified' ? `<button type="button" class="adm-btn adm-btn--danger adm-btn--sm" data-guardian-revoke="${u.id}">Revoke Consent</button>` : ''}
          </td>
        </tr>`).join('')
      : '<tr><td colspan="7" style="color:#64748B;">No student accounts found.</td></tr>';

    const insts = instRes.institutes || [];
    doc.getElementById('admin-institutes-tbody').innerHTML = insts.length
      ? insts.map((i) => `
        <tr>
          <td><strong>${esc(i.institute_name || i.name)}</strong></td>
          <td>${esc(i.locality || 'Ahmedabad')}</td>
          <td>${esc(i.email)}</td>
          <td>${i.listing_count || 0}</td>
          <td>${statusPill(i.is_verified ? 'verified' : 'pending')}</td>
          <td>
            <button type="button" class="adm-btn adm-btn--ghost adm-btn--sm" data-inst-verify="${i.id}" data-inst-val="${i.is_verified ? 0 : 1}">${i.is_verified ? 'Remove Badge' : 'Verify Institute'}</button>
          </td>
        </tr>`).join('')
      : '<tr><td colspan="6" style="color:#64748B;">No institute accounts found.</td></tr>';
  }

  async function loadFinance() {
    const ch = await global.ONBORDS_API.get('/api/admin/charts?days=90');
    const fin = ch.finance || {};
    doc.getElementById('finance-gateway-status').textContent = fin.paymentGatewayConfigured
      ? 'Payment gateway configured.'
      : 'Online payment gateway is not configured in this environment. Figures below reflect real listing fee totals from database bookings (no simulated charges).';

    const byStatus = fin.byStatus || [];
    const confirmedRow = byStatus.find((r) => r.status === 'confirmed') || { total_inr: 0, bookings_count: 0 };
    const pendingRow = byStatus.find((r) => r.status === 'pending') || { total_inr: 0, bookings_count: 0 };
    doc.getElementById('finance-kpis').innerHTML = `
      <div class="adm-kpi-card"><span class="adm-kpi-label">Confirmed Booking Value</span><div class="adm-kpi-val">₹${Number(confirmedRow.total_inr || 0).toLocaleString('en-IN')}</div></div>
      <div class="adm-kpi-card"><span class="adm-kpi-label">Pending Booking Value</span><div class="adm-kpi-val">₹${Number(pendingRow.total_inr || 0).toLocaleString('en-IN')}</div></div>
      <div class="adm-kpi-card"><span class="adm-kpi-label">Paid Listings</span><div class="adm-kpi-val">${fin.paidListings || 0}</div></div>
      <div class="adm-kpi-card"><span class="adm-kpi-label">Free / Demo Listings</span><div class="adm-kpi-val">${fin.freeListings || 0}</div></div>`;

    const barEl = doc.getElementById('chart-finance-bar');
    if (barEl && typeof global.Chart !== 'undefined') {
      destroyChart('fin-bar');
      charts['fin-bar'] = new global.Chart(barEl, {
        type: 'bar',
        data: {
          labels: byStatus.length ? byStatus.map((r) => r.status) : ['No Bookings'],
          datasets: [{
            label: 'Total Fee Value (INR)',
            data: byStatus.length ? byStatus.map((r) => Number(r.total_inr || 0)) : [0],
            backgroundColor: ['#165DFF', '#6366F1', '#F97316', '#94A3B8'],
            borderRadius: 8
          }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
      });
    }
  }

  async function loadAnalytics() {
    const [sum, sess] = await Promise.all([
      global.ONBORDS_API.get('/api/analytics/admin/summary'),
      global.ONBORDS_API.get('/api/analytics/admin/sessions')
    ]);
    doc.getElementById('an-retention-days').textContent = String(sum.retentionDays || 30);
    doc.getElementById('analytics-kpis').innerHTML = `
      <div class="adm-kpi-card"><span class="adm-kpi-label">Consented Sessions</span><div class="adm-kpi-val">${sum.totalSessions || 0}</div></div>
      <div class="adm-kpi-card"><span class="adm-kpi-label">Opted-In Adults (18+)</span><div class="adm-kpi-val">${sum.optedInAdults || 0}</div></div>
      <div class="adm-kpi-card"><span class="adm-kpi-label">Active Route Groups</span><div class="adm-kpi-val">${(sum.byRoute || []).length}</div></div>
      <div class="adm-kpi-card"><span class="adm-kpi-label">Retention Cap</span><div class="adm-kpi-val">${sum.retentionDays || 30}d</div></div>`;

    const rows = sess.sessions || [];
    doc.getElementById('admin-analytics-tbody').innerHTML = rows.length
      ? rows.map((s) => `
        <tr>
          <td><code>${esc(s.id)}</code></td>
          <td>${esc(s.route_group)}</td>
          <td>${esc(s.device_class)}</td>
          <td>${s.event_count}</td>
          <td>${Math.round((s.duration_ms || 0) / 1000)}s</td>
          <td>${esc(String(s.expires_at || '').slice(0, 10))}</td>
          <td><button type="button" class="adm-btn adm-btn--ghost adm-btn--sm" data-replay-id="${esc(s.id)}">View Timeline</button></td>
        </tr>`).join('')
      : '<tr><td colspan="7" style="color:#64748B;">No opted-in adult discovery sessions recorded yet.</td></tr>';
  }

  async function loadEmailPrefs() {
    const ep = await global.ONBORDS_API.get('/api/admin/email-preferences');
    doc.getElementById('email-kpis').innerHTML = `
      <div class="adm-kpi-card"><span class="adm-kpi-label">Total Accounts</span><div class="adm-kpi-val">${ep.totalUsers || 0}</div></div>
      <div class="adm-kpi-card"><span class="adm-kpi-label">Marketing Opt-In</span><div class="adm-kpi-val">${ep.marketingOptIn || 0}</div></div>
      <div class="adm-kpi-card"><span class="adm-kpi-label">Marketing Opt-Out</span><div class="adm-kpi-val">${ep.marketingOptOut || 0}</div></div>
      <div class="adm-kpi-card"><span class="adm-kpi-label">Suppression List</span><div class="adm-kpi-val">${ep.suppressedCount || 0}</div></div>`;
    doc.getElementById('email-smtp-status').textContent = ep.smtpConfigured
      ? 'SMTP Status: Configured and ready.'
      : 'SMTP Status: Not configured in .env (transactional & promotional emails will not send until SMTP credentials are set).';
  }

  async function loadEnquiriesAndReviews() {
    const [enq, rev] = await Promise.all([
      global.ONBORDS_API.get('/api/admin/enquiries'),
      global.ONBORDS_API.get('/api/admin/reviews')
    ]);
    const eRows = enq.enquiries || [];
    doc.getElementById('admin-enquiries-tbody').innerHTML = eRows.length
      ? eRows.map((e) => `<tr><td><strong>${esc(e.name)}</strong></td><td>${esc(e.email)}</td><td>${esc(e.message)}</td><td>${statusPill(e.status)}</td><td><button type="button" class="adm-btn adm-btn--ghost adm-btn--sm" data-enq-resolve="${e.id}">Mark Resolved</button></td></tr>`).join('')
      : '<tr><td colspan="5" style="color:#64748B;">No enquiries yet.</td></tr>';

    const rRows = rev.reviews || [];
    doc.getElementById('admin-reviews-tbody').innerHTML = rRows.length
      ? rRows.map((r) => `<tr><td>${esc(r.listing_name || r.listing_id)}</td><td>${esc(r.author_name)}</td><td>★ ${r.rating}/5</td><td>${esc(r.comment)}</td><td>${statusPill(r.status)}</td><td><button type="button" class="adm-btn adm-btn--ghost adm-btn--sm" data-rev-hide="${r.id}" data-rev-st="${r.status === 'hidden' ? 'published' : 'hidden'}">${r.status === 'hidden' ? 'Restore' : 'Hide'}</button></td></tr>`).join('')
      : '<tr><td colspan="6" style="color:#64748B;">No reviews yet.</td></tr>';
  }

  async function loadLogs() {
    const res = await global.ONBORDS_API.get('/api/admin/logs?limit=40');
    const logs = res.logs || [];
    doc.getElementById('admin-logs-tbody').innerHTML = logs.length
      ? logs.map((l) => `<tr><td style="white-space:nowrap;">${esc(String(l.created_at || '').slice(0, 16))}</td><td>${statusPill(l.actor_role || 'admin')}</td><td><code>${esc(l.action)}</code></td><td>${esc(l.details)}</td></tr>`).join('')
      : '<tr><td colspan="4" style="color:#64748B;">No audit logs yet.</td></tr>';
  }

  async function populateLocalities() {
    const sel = doc.getElementById('al-loc');
    if (!sel || sel.options.length > 0) return;
    const res = await global.ONBORDS_API.get('/api/localities');
    sel.innerHTML = (res.localities || []).map((l) => `<option value="${esc(l.id)}">${esc(l.name)} (${esc(l.zone)})</option>`).join('');
  }

  async function bootWorkspace(user) {
    currentAdmin = user;
    doc.getElementById('admin-login-section').hidden = true;
    doc.getElementById('admin-dashboard-section').hidden = false;
    doc.getElementById('adm-user-name').textContent = user.name || 'Admin';
    doc.getElementById('adm-user-initials').textContent = (user.name || 'AD').slice(0, 2).toUpperCase();
    await populateLocalities();
    switchPage('home');
  }

  function wireEvents() {
    // Password toggle
    doc.getElementById('adm-toggle-pass')?.addEventListener('click', (e) => {
      const inp = doc.getElementById('admin-pass');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      e.target.textContent = show ? 'Hide' : 'Show';
    });

    // Admin Login
    doc.getElementById('admin-login-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = doc.getElementById('admin-login-error');
      errEl.textContent = '';
      try {
        const res = await global.ONBORDS_API.post('/api/auth/login', {
          email: doc.getElementById('admin-email').value.trim(),
          password: doc.getElementById('admin-pass').value,
          expectedRole: 'admin',
          otp: doc.getElementById('admin-mfa-otp').value.trim() || undefined
        });
        if (res.mfaRequired) {
          doc.getElementById('admin-mfa-row').hidden = false;
          errEl.style.color = '#165DFF';
          errEl.textContent = res.message || 'Enter the 6-digit OTP sent to your email.';
          return;
        }
        await bootWorkspace(res.user);
      } catch (err) {
        errEl.style.color = '#B91C1C';
        errEl.textContent = err.message || 'Sign-in failed.';
      }
    });

    // Logout
    doc.getElementById('admin-logout-btn')?.addEventListener('click', async () => {
      await global.ONBORDS_API.post('/api/auth/logout', {});
      global.location.reload();
    });

    // Sidebar nav & drawer
    doc.querySelectorAll('[data-adm-page]').forEach((btn) => {
      btn.addEventListener('click', () => switchPage(btn.getAttribute('data-adm-page')));
    });
    doc.querySelectorAll('[data-adm-jump]').forEach((btn) => {
      btn.addEventListener('click', () => switchPage(btn.getAttribute('data-adm-jump')));
    });
    doc.getElementById('adm-open-drawer')?.addEventListener('click', () => doc.getElementById('adm-sidebar')?.classList.add('is-open'));
    doc.getElementById('adm-close-drawer')?.addEventListener('click', () => doc.getElementById('adm-sidebar')?.classList.remove('is-open'));

    // Language toggle, Period filter, Refresh
    doc.getElementById('adm-lang-toggle')?.addEventListener('click', () => {
      currentLang = currentLang === 'en' ? 'gu' : 'en';
      applyLang();
      showToast(currentLang === 'gu' ? 'ગુજરાતી સહાયક લેબલ્સ સક્રિય' : 'English labels active');
    });
    doc.getElementById('adm-period-select')?.addEventListener('change', () => { if (currentPage === 'home') loadHome(); });
    doc.getElementById('adm-refresh-btn')?.addEventListener('click', () => switchPage(currentPage));

    // Filters
    doc.getElementById('bk-filter-status')?.addEventListener('change', renderBookingsTable);
    doc.getElementById('bk-search')?.addEventListener('input', renderBookingsTable);
    doc.getElementById('edu-filter-status')?.addEventListener('change', () => loadEducationAndEvents('education'));
    doc.getElementById('users-search')?.addEventListener('input', () => { if (currentPage === 'users') loadUsersAndInstitutes(); });

    // Guided Add Listing Modal
    const listingModal = doc.getElementById('admin-listing-modal');
    doc.querySelectorAll('[data-open-add-listing]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-open-add-listing') || 'course';
        doc.getElementById('al-cat').value = cat;
        doc.getElementById('alm-title').textContent = cat === 'event' ? 'Add New Event / Workshop' : 'Add New Education Listing';
        doc.getElementById('al-msg').textContent = '';
        listingModal.hidden = false;
      });
    });
    doc.getElementById('alm-close')?.addEventListener('click', () => { listingModal.hidden = true; });
    doc.getElementById('alm-cancel-btn')?.addEventListener('click', () => { listingModal.hidden = true; });

    doc.getElementById('admin-add-listing-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msgEl = doc.getElementById('al-msg');
      try {
        const cat = doc.getElementById('al-cat').value;
        const price = Number(doc.getElementById('al-price').value || 0);
        await global.ONBORDS_API.post('/api/admin/listings', {
          name: doc.getElementById('al-name').value.trim(),
          categoryId: cat,
          localityId: doc.getElementById('al-loc').value,
          priceInr: price,
          priceLabel: price === 0 ? 'Free' : `₹${price.toLocaleString('en-IN')}`,
          mode: doc.getElementById('al-mode').value,
          scheduleSummary: doc.getElementById('al-sched').value.trim(),
          shortDescription: doc.getElementById('al-desc').value.trim(),
          fullDescription: doc.getElementById('al-desc').value.trim(),
          isVerified: doc.getElementById('al-verified').checked
        });
        listingModal.hidden = true;
        e.target.reset();
        showToast('Listing published successfully!');
        switchPage(cat === 'event' ? 'events' : 'education');
      } catch (err) {
        msgEl.style.color = '#B91C1C';
        msgEl.textContent = err.message || 'Failed to save listing.';
      }
    });

    // Delegated Table/Card Actions
    doc.addEventListener('click', async (e) => {
      const bkBtn = e.target.closest('[data-bk-action]');
      if (bkBtn) {
        const id = bkBtn.getAttribute('data-bk-id');
        const st = bkBtn.getAttribute('data-bk-action');
        if (st === 'cancelled' && !(await askConfirm('Cancel Booking?', 'This will cancel the booking and restore the seat to capacity.'))) return;
        await global.ONBORDS_API.patch('/api/admin/bookings/' + id, { status: st });
        showToast(`Booking marked ${st}.`);
        await loadBookings();
        return;
      }

      const lstSt = e.target.closest('[data-lst-status]');
      if (lstSt) {
        const id = lstSt.getAttribute('data-lst-id');
        const st = lstSt.getAttribute('data-lst-status');
        await global.ONBORDS_API.patch('/api/admin/listings/' + encodeURIComponent(id) + '/status', { status: st });
        showToast(`Listing updated to ${st}.`);
        await loadEducationAndEvents(currentPage === 'events' ? 'events' : 'education');
        return;
      }

      const lstDel = e.target.closest('[data-lst-delete]');
      if (lstDel) {
        const id = lstDel.getAttribute('data-lst-delete');
        const name = lstDel.getAttribute('data-lst-name');
        if (!(await askConfirm('Delete Listing?', `Are you sure you want to permanently remove "${name}"?`))) return;
        await global.ONBORDS_API.del('/api/admin/listings/' + encodeURIComponent(id));
        showToast('Listing deleted.');
        await loadEducationAndEvents(currentPage === 'events' ? 'events' : 'education');
        return;
      }

      const usrTgl = e.target.closest('[data-usr-toggle]');
      if (usrTgl) {
        const id = usrTgl.getAttribute('data-usr-toggle');
        const active = usrTgl.getAttribute('data-usr-active') === '1';
        if (!active && !(await askConfirm('Deactivate Account?', 'This user will no longer be able to sign in until reactivated.'))) return;
        await global.ONBORDS_API.patch('/api/admin/users/' + id, { isActive: active });
        showToast(active ? 'User activated.' : 'User deactivated.');
        await loadUsersAndInstitutes();
        return;
      }

      const gRev = e.target.closest('[data-guardian-revoke]');
      if (gRev) {
        const id = gRev.getAttribute('data-guardian-revoke');
        if (!(await askConfirm('Revoke Guardian Consent?', 'This immediately blocks bookings on this under-18 account until re-verified.'))) return;
        await global.ONBORDS_API.post('/api/admin/users/' + id + '/guardian-revoke', {});
        showToast('Guardian consent revoked.');
        await loadUsersAndInstitutes();
        return;
      }

      const instVer = e.target.closest('[data-inst-verify]');
      if (instVer) {
        const id = instVer.getAttribute('data-inst-verify');
        const val = instVer.getAttribute('data-inst-val') === '1';
        await global.ONBORDS_API.patch('/api/admin/institutes/' + id + '/verify', { isVerified: val });
        showToast(val ? 'Institute verified.' : 'Verification removed.');
        await loadUsersAndInstitutes();
        return;
      }

      const replayBtn = e.target.closest('[data-replay-id]');
      if (replayBtn) {
        const sid = replayBtn.getAttribute('data-replay-id');
        const res = await global.ONBORDS_API.get('/api/analytics/admin/sessions/' + encodeURIComponent(sid));
        const s = res.session;
        doc.getElementById('arm-meta').textContent = `Session ${s.id} • Route: ${s.routeGroup} • Device: ${s.deviceClass} • Duration: ${Math.round((s.durationMs || 0) / 1000)}s`;
        doc.getElementById('arm-timeline').innerHTML = (s.events || []).map((ev) =>
          `<div style="padding:10px 12px;border-radius:10px;background:#F8FAFC;border:1px solid #E2E8F0;display:flex;justify-content:space-between;font-size:.82rem;"><span><strong>${esc(ev.type)}</strong> — ${esc(ev.target || ev.routeGroup)} ${ev.scrollPct !== undefined ? `(${ev.scrollPct}%)` : ''}</span><span style="color:#64748B;">+${Math.round((ev.t || 0) / 1000)}s</span></div>`
        ).join('');
        doc.getElementById('admin-replay-modal').hidden = false;
        return;
      }

      const enqBtn = e.target.closest('[data-enq-resolve]');
      if (enqBtn) {
        await global.ONBORDS_API.patch('/api/admin/enquiries/' + enqBtn.getAttribute('data-enq-resolve'), { status: 'resolved' });
        showToast('Enquiry resolved.');
        await loadEnquiriesAndReviews();
        return;
      }

      const revBtn = e.target.closest('[data-rev-hide]');
      if (revBtn) {
        await global.ONBORDS_API.patch('/api/admin/reviews/' + revBtn.getAttribute('data-rev-hide'), { status: revBtn.getAttribute('data-rev-st') });
        showToast('Review status updated.');
        await loadEnquiriesAndReviews();
      }
    });

    doc.getElementById('arm-close')?.addEventListener('click', () => {
      doc.getElementById('admin-replay-modal').hidden = true;
    });

    doc.getElementById('an-purge-btn')?.addEventListener('click', async () => {
      if (!(await askConfirm('Purge Analytics Data?', 'Delete all stored pseudonymous discovery sessions immediately?'))) return;
      await global.ONBORDS_API.del('/api/analytics/admin/purge');
      showToast('Stored analytics sessions purged.');
      await loadAnalytics();
    });

    doc.getElementById('admin-broadcast-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = doc.getElementById('bc-msg');
      try {
        const res = await global.ONBORDS_API.post('/api/admin/notifications', {
          targetRole: doc.getElementById('bc-target').value,
          title: doc.getElementById('bc-title').value.trim(),
          body: doc.getElementById('bc-body').value.trim()
        });
        msg.style.color = '#15803D';
        msg.textContent = `Sent to ${res.sent || 0} account(s).`;
        e.target.reset();
      } catch (err) {
        msg.style.color = '#B91C1C';
        msg.textContent = err.message || 'Broadcast failed.';
      }
    });
  }

  doc.addEventListener('DOMContentLoaded', async () => {
    wireEvents();
    try {
      const me = await global.ONBORDS_API.get('/api/auth/me');
      if (me && me.user && me.user.role === 'admin') {
        await bootWorkspace(me.user);
      }
    } catch (_e) {}
  });
})(window);
