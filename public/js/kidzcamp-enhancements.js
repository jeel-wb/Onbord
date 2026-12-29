/* ONBOARDS × KidzCamp — Progressive Enhancement Controller for Existing Pages */
(function () {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function getCsrf() {
    const res = await fetch('/api/auth/csrf', { credentials: 'include' });
    const data = await res.json();
    return data.csrfToken || '';
  }

  /* 1. Homepage Kids Discovery Band Hydration */
  async function hydrateHomepageKidsBand() {
    const band = document.getElementById('ob-kidzcamp-band');
    if (!band) return;
    try {
      const res = await fetch('/api/kids/home');
      if (!res.ok) return;
      const data = await res.json();
      const card = (item) => {
        const href = item.slug ? `/events/${encodeURIComponent(item.slug)}` : `/listing.html?id=${encodeURIComponent(item.id)}`;
        const isFree = Number(item.is_free) === 1 || Number(item.price_inr) === 0;
        const price = isFree ? 'FREE' : `₹${Number(item.price_inr || 0).toLocaleString('en-IN')}`;
        const cta = isFree ? 'Free Register' : 'Book Now';
        return `<article class="kc-card">
          <img src="/${esc((item.image_url || 'assets/images/stream-event.webp').replace(/^\//, ''))}" alt="${esc(item.name)}" loading="lazy">
          <div class="kc-card-body">
            <span class="kc-pill">${esc(item.locality_name || 'Ahmedabad')}</span>
            <h3><a href="${href}">${esc(item.name)}</a></h3>
            <p>${esc(item.short_description || '')}</p>
            <div class="kc-card-foot">
              <span class="kc-price ${isFree ? 'kc-price-free' : ''}">${price}</span>
              <a class="kc-btn" href="${href}">${cta}</a>
            </div>
          </div>
        </article>`;
      };
      const put = (id, list) => {
        const el = document.getElementById(id);
        if (el && Array.isArray(list)) el.innerHTML = list.slice(0, 3).map(card).join('');
      };
      put('ob-kc-weekend', data.weekendPicks);
      put('ob-kc-short', data.shortDuration);
      put('ob-kc-pocket', data.pocketFriendly);

      const blogEl = document.getElementById('ob-kc-blogs');
      if (blogEl && Array.isArray(data.blogs)) {
        blogEl.innerHTML = data.blogs.slice(0, 3).map((b) => `<article class="kc-card">
          <img src="/${esc((b.cover_image || 'assets/images/event-library.webp').replace(/^\//, ''))}" alt="${esc(b.title)}" loading="lazy">
          <div class="kc-card-body">
            <span class="kc-pill">${esc(b.category)}</span>
            <h3><a href="/blog/${encodeURIComponent(b.slug)}">${esc(b.title)}</a></h3>
            <p>${esc(b.excerpt || '')}</p>
          </div>
        </article>`).join('');
      }
    } catch (_e) {}
  }

  /* 2. Student / Parent Dashboard — My Children, QR Pickup Passes, Birthday Inquiries */
  async function hydrateParentDashboard() {
    const root = document.getElementById('kc-parent-module');
    if (!root) return;

    const childListEl = document.getElementById('kc-children-list');
    const qrListEl = document.getElementById('kc-qr-passes-list');
    const bdayListEl = document.getElementById('kc-bday-my-list');
    const addForm = document.getElementById('kc-add-child-form');

    async function refresh() {
      try {
        const [cRes, qRes, bRes] = await Promise.all([
          fetch('/api/children', { credentials: 'include' }),
          fetch('/api/qr-passes/my', { credentials: 'include' }),
          fetch('/api/birthdays/my', { credentials: 'include' })
        ]);
        if (cRes.ok && childListEl) {
          const { children = [] } = await cRes.json();
          childListEl.innerHTML = children.length
            ? children.map((c) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid var(--kc-border);border-radius:10px;margin-bottom:8px;">
                <div><strong>${esc(c.name)}</strong> • DOB: ${esc(c.dob)}</div>
                <button class="kc-btn kc-btn-outline" data-del-child="${c.id}" style="padding:5px 10px;font-size:0.8rem;">Remove</button>
              </div>`).join('')
            : '<p style="color:var(--kc-muted);">No child profiles added yet.</p>';
          childListEl.querySelectorAll('[data-del-child]').forEach((btn) => {
            btn.addEventListener('click', async () => {
              const csrf = await getCsrf();
              await fetch('/api/children/' + btn.getAttribute('data-del-child'), {
                method: 'DELETE',
                credentials: 'include',
                headers: { 'x-csrf-token': csrf }
              });
              refresh();
            });
          });
        }
        if (qRes.ok && qrListEl) {
          const { passes = [] } = await qRes.json();
          qrListEl.innerHTML = passes.length
            ? passes.map((p) => `<div style="padding:12px;border:1px solid var(--kc-border);border-radius:12px;margin-bottom:8px;background:var(--kc-mint-soft);">
                <strong>${esc(p.listing_name || 'Ahmedabad Activity')}</strong> (${esc(p.reference_code)})<br>
                Pass Code: <code style="font-size:1rem;font-weight:800;">${esc(p.pass_code)}</code> •
                Status: <strong>${p.picked_up_at ? 'Picked Up' : (p.checked_in_at ? 'Checked In' : 'Active — Ready for Drop-Off')}</strong>
              </div>`).join('')
            : '<p style="color:var(--kc-muted);">Book a kids activity to receive your QR Pickup Pass here.</p>';
        }
        if (bRes.ok && bdayListEl) {
          const { inquiries = [] } = await bRes.json();
          bdayListEl.innerHTML = inquiries.length
            ? inquiries.map((b) => `<div style="padding:12px;border:1px solid var(--kc-border);border-radius:12px;margin-bottom:8px;">
                <strong>Party on ${esc(b.preferred_date)}</strong> (${Number(b.guest_count)} guests • ${esc(b.budget_band)})<br>
                Status: <span class="kc-pill">${esc(b.status)}</span>
              </div>`).join('')
            : '<p style="color:var(--kc-muted);">No birthday inquiries yet. <a href="/birthday-party">Plan an Ahmedabad Birthday →</a></p>';
        }
      } catch (_e) {}
    }

    if (addForm) {
      addForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const csrf = await getCsrf();
        const res = await fetch('/api/children', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
          body: JSON.stringify({
            name: document.getElementById('kc-child-name').value.trim(),
            dob: document.getElementById('kc-child-dob').value
          })
        });
        if (res.ok) {
          addForm.reset();
          refresh();
        }
      });
    }
    refresh();
  }

  /* 3. Institute Dashboard — QR Check-In, Birthday Leads, 24-hr Removal SLA */
  async function hydrateInstituteKidsOps() {
    const root = document.getElementById('kc-institute-ops');
    if (!root) return;

    const leadsEl = document.getElementById('kc-inst-bday-leads');
    if (leadsEl) {
      try {
        const res = await fetch('/api/institute/birthday-leads', { credentials: 'include' });
        if (res.ok) {
          const { leads = [] } = await res.json();
          leadsEl.innerHTML = leads.length
            ? leads.map((l) => `<div style="padding:10px;border:1px solid var(--kc-border);border-radius:10px;margin-bottom:8px;">
                <strong>${esc(l.contact_name)}</strong> • ${esc(l.preferred_date)} • ${Number(l.guest_count)} guests (${esc(l.budget_band)}) — <span class="kc-pill">${esc(l.status)}</span>
              </div>`).join('')
            : '<p style="color:var(--kc-muted);">No Ahmedabad birthday leads assigned yet.</p>';
        }
      } catch (_e) {}
    }

    const qrForm = document.getElementById('kc-qr-checkin-form');
    if (qrForm) {
      qrForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const st = document.getElementById('kc-qr-checkin-status');
        const csrf = await getCsrf();
        const res = await fetch('/api/institute/qr-checkin', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
          body: JSON.stringify({
            passCode: document.getElementById('kc-qr-code-input').value.trim(),
            action: document.getElementById('kc-qr-action-select').value
          })
        });
        const data = await res.json();
        st.innerHTML = res.ok
          ? `<div class="kc-alert kc-alert-ok">${esc(data.message || 'QR Pass verified!')}</div>`
          : `<div class="kc-alert kc-alert-err">${esc(data.error || 'Invalid QR Pass code.')}</div>`;
      });
    }

    const remForm = document.getElementById('kc-removal-sla-form');
    if (remForm) {
      remForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const st = document.getElementById('kc-removal-sla-status');
        const csrf = await getCsrf();
        const res = await fetch('/api/institute/removal-request', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
          body: JSON.stringify({ reason: document.getElementById('kc-removal-reason').value.trim() })
        });
        const data = await res.json();
        st.innerHTML = res.ok
          ? `<div class="kc-alert kc-alert-ok">${esc(data.message || '24-business-hour removal request logged.')}</div>`
          : `<div class="kc-alert kc-alert-err">${esc(data.error || 'Could not submit request.')}</div>`;
      });
    }
  }

  /* 4. Admin Console — Kids & KidzCamp Ops */
  async function hydrateAdminKidsOps() {
    const root = document.getElementById('kc-admin-ops');
    if (!root) return;
    try {
      const res = await fetch('/api/admin/kids-overview', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      const kpisEl = document.getElementById('kc-admin-kpis');
      if (kpisEl && data.kpis) {
        kpisEl.innerHTML = `
          <span class="kc-pill">Approved Kids Listings: ${Number(data.kpis.approvedKids || 0)}</span>
          <span class="kc-pill">Blocked Test Listings: ${Number(data.kpis.blockedTest || 0)}</span>
          <span class="kc-pill">Birthday Inquiries: ${Number(data.kpis.birthdayInquiries || 0)}</span>
          <span class="kc-pill">Active QR Passes: ${Number(data.kpis.qrPasses || 0)}</span>
          <span class="kc-pill">Out-of-City Waitlist: ${Number(data.kpis.waitlistCount || 0)}</span>
        `;
      }
      const modEl = document.getElementById('kc-admin-mod-list');
      if (modEl && Array.isArray(data.listings)) {
        modEl.innerHTML = data.listings.map((l) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border-bottom:1px solid var(--kc-border);">
          <div><strong>${esc(l.name)}</strong> (${esc(l.locality_name)}) — status: <code>${esc(l.moderation_status)}</code>, test: <code>${l.is_test_listing ? 'YES (blocked)' : 'no'}</code></div>
          <div style="display:flex;gap:6px;">
            <button class="kc-btn kc-btn-mint" style="padding:5px 10px;font-size:0.78rem;" data-mod-id="${esc(l.id)}" data-mod-act="approve">Approve</button>
            <button class="kc-btn kc-btn-outline" style="padding:5px 10px;font-size:0.78rem;" data-mod-id="${esc(l.id)}" data-mod-act="block_test">Flag Test</button>
          </div>
        </div>`).join('');
        modEl.querySelectorAll('[data-mod-id]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const csrf = await getCsrf();
            const act = btn.getAttribute('data-mod-act');
            const body = act === 'approve'
              ? { moderationStatus: 'approved', isTestListing: false }
              : { moderationStatus: 'rejected', isTestListing: true };
            await fetch('/api/admin/moderation/' + encodeURIComponent(btn.getAttribute('data-mod-id')), {
              method: 'PATCH',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
              body: JSON.stringify(body)
            });
            hydrateAdminKidsOps();
          });
        });
      }
      const wlEl = document.getElementById('kc-admin-waitlist');
      if (wlEl && Array.isArray(data.waitlist)) {
        wlEl.innerHTML = data.waitlist.length
          ? data.waitlist.map((w) => `<div style="padding:6px 0;border-bottom:1px solid var(--kc-border);">${esc(w.city_text)} — ${esc(w.email)} (${esc(w.role_type)})</div>`).join('')
          : '<p style="color:var(--kc-muted);">No out-of-city waitlist entries yet.</p>';
      }
    } catch (_e) {}
  }

  /* 5. Student Login — Mobile OTP Parent Sign-In */
  function hydrateMobileOtpLogin() {
    const reqForm = document.getElementById('kc-otp-request-form');
    const verForm = document.getElementById('kc-otp-verify-form');
    if (!reqForm || !verForm) return;
    const statusEl = document.getElementById('kc-otp-status');

    reqForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const phone = document.getElementById('kc-otp-phone').value.trim();
      const csrf = await getCsrf();
      const res = await fetch('/api/auth/otp/mobile-request', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({ phone })
      });
      const data = await res.json();
      if (!res.ok) {
        statusEl.innerHTML = `<div class="kc-alert kc-alert-err">${esc(data.error || 'Could not send OTP.')}</div>`;
        return;
      }
      verForm.style.display = 'block';
      statusEl.innerHTML = `<div class="kc-alert kc-alert-ok">${esc(data.message)}${data.devOtpPreview ? ` <strong>(Demo OTP: ${esc(data.devOtpPreview)})</strong>` : ''}</div>`;
    });

    verForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const csrf = await getCsrf();
      const res = await fetch('/api/auth/otp/mobile-verify', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({
          phone: document.getElementById('kc-otp-phone').value.trim(),
          otp: document.getElementById('kc-otp-code').value.trim(),
          name: document.getElementById('kc-otp-name').value.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) {
        statusEl.innerHTML = `<div class="kc-alert kc-alert-err">${esc(data.error || 'Invalid OTP.')}</div>`;
        return;
      }
      const next = new URLSearchParams(window.location.search).get('next') || '/student-dashboard.html';
      window.location.href = next;
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    hydrateHomepageKidsBand();
    hydrateParentDashboard();
    hydrateInstituteKidsOps();
    hydrateAdminKidsOps();
    hydrateMobileOtpLogin();
  });
})();
