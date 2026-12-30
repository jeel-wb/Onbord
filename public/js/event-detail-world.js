/* ONBOARDS Kids Activity Detail & Digital Adventure Pass Engine */
(function () {
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatAge(minM, maxM) {
    const a = Number(minM || 0);
    const b = Number(maxM || 192);
    const fmt = (m) => (m < 24 ? `${m}m` : `${Math.round(m / 12)}y`);
    return `Ages ${fmt(a)}–${fmt(b)}`;
  }

  function pickIllustration(ev) {
    const hay = `${ev.name || ''} ${ev.category || ''} ${ev.short_description || ''}`.toLowerCase();
    if (/robot|stem|rover|coding|science|sensor/.test(hay)) return '/assets/images/illus-maker-labs.webp';
    if (/playzone|soft-play|sensory|trampoline|canopy/.test(hay)) return '/assets/images/adv-playzone-arena.webp';
    if (/camp|winter|summer|holiday/.test(hay)) return '/assets/images/adv-camps-world.webp';
    if (/pottery|clay|art|craft|story|puppet/.test(hay)) return '/assets/images/adv-bday-art-stem.webp';
    if (/birthday|party/.test(hay)) return '/assets/images/adv-birthday-studio.webp';
    return '/assets/images/adv-kids-world.webp';
  }

  function ageMonthsFromDob(dob) {
    if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
    const d = new Date(dob + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return null;
    const now = new Date();
    return (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
  }

  async function getCurrentUser() {
    try {
      const r = await fetch('/api/auth/me', { credentials: 'include' });
      if (!r.ok) return null;
      const d = await r.json();
      return d.user || null;
    } catch {
      return null;
    }
  }

  async function getCsrfToken() {
    try {
      const r = await fetch('/api/csrf-token', { credentials: 'include' });
      if (r.ok) {
        const d = await r.json();
        return d.csrfToken || d.token || '';
      }
    } catch {}
    return '';
  }

  function attachGlassGlow() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll('.edw-glass').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
      });
    });
  }

  async function init() {
    const root = document.getElementById('edw-root');
    if (!root) return;

    const parts = window.location.pathname.split('/').filter(Boolean);
    const slug = parts[1] || new URLSearchParams(window.location.search).get('slug') || '';
    if (!slug) {
      root.innerHTML = `<div class="edw-glass edw-hero-pad" style="text-align:center;padding:48px 24px;"><h2>Activity not specified</h2><p class="edw-desc" style="margin:10px auto 20px;">Browse all verified Ahmedabad kids activities across 66 localities.</p><a class="edw-cta-primary" style="max-width:260px;margin:0 auto;" href="/kids">Explore Kids Hub →</a></div>`;
      return;
    }

    const res = await fetch('/api/kids/events/' + encodeURIComponent(slug));
    if (!res.ok) {
      root.innerHTML = `<div class="edw-glass edw-hero-pad" style="text-align:center;padding:48px 24px;"><h2>Activity not found</h2><p class="edw-desc" style="margin:10px auto 20px;">This listing may no longer be active or available.</p><a class="edw-cta-primary" style="max-width:260px;margin:0 auto;" href="/kids">Browse All Activities →</a></div>`;
      return;
    }

    const data = await res.json();
    const ev = data.listing;
    const batches = Array.isArray(data.batches) ? data.batches : [];
    const user = await getCurrentUser();
    let children = [];
    if (user) {
      try {
        const cRes = await fetch('/api/children', { credentials: 'include' });
        if (cRes.ok) children = (await cRes.json()).children || [];
      } catch {}
    }

    document.title = `${ev.name} | ONBOARDS Kids Ahmedabad`;

    const realPhoto = '/' + String(ev.image_url || 'assets/images/stream-event.webp').replace(/^\/+/, '');
    const conceptIllus = pickIllustration(ev);
    const isFree = Number(ev.is_free) === 1 || Number(ev.price_inr) === 0;
    const priceLabel = isFree ? 'FREE (₹0)' : `₹${Number(ev.price_inr || 0).toLocaleString('en-IN')}`;
    const highlights = Array.isArray(ev.highlights) ? ev.highlights : [];
    const totalSeats = batches.reduce((acc, b) => acc + Math.max(0, Number(b.seats_available || 0)), 0);
    const firstOpenBatch = batches.find((b) => Number(b.seats_available || 0) > 0) || batches[0] || null;
    const loginUrl = `/student-login.html?next=${encodeURIComponent(window.location.pathname)}`;

    root.innerHTML = `
      <nav class="edw-crumbs" aria-label="Breadcrumb">
        <a href="/kids">Kids Hub</a>
        <span>/</span>
        <span>${esc(ev.locality_name || 'Ahmedabad')}</span>
        <span>/</span>
        <span>${esc(ev.name)}</span>
      </nav>

      <div class="edw-layout">
        <!-- LEFT COLUMN: GALLERY + ADVENTURE DETAILS -->
        <div class="edw-stack">
          <section class="edw-glass edw-hero-pad">
            <div class="edw-gallery-main">
              <img id="edw-main-img" src="${esc(realPhoto)}" alt="${esc(ev.name)} venue photograph">
              <span class="edw-media-badge" id="edw-media-badge">Actual Venue Photo</span>
            </div>
            <div class="edw-thumbs" role="group" aria-label="Switch between venue photo and conceptual illustration">
              <button type="button" class="edw-thumb is-active" data-src="${esc(realPhoto)}" data-badge="Actual Venue Photo">
                <img src="${esc(realPhoto)}" alt="Actual venue preview">
                <span><span class="edw-thumb-title">Venue Photo</span><span class="edw-thumb-sub">Actual listing image</span></span>
              </button>
              <button type="button" class="edw-thumb" data-src="${esc(conceptIllus)}" data-badge="Conceptual 3D Illustration">
                <img src="${esc(conceptIllus)}" alt="Conceptual 3D illustration">
                <span><span class="edw-thumb-title">3D Concept Art</span><span class="edw-thumb-sub">Themed world preview</span></span>
              </button>
            </div>

            <div class="edw-pills">
              <span class="edw-pill">${esc(ev.locality_name || 'Ahmedabad')}, Ahmedabad</span>
              <span class="edw-pill">${esc(formatAge(ev.min_age_months, ev.max_age_months))}</span>
              <span class="edw-pill">${Number(ev.duration_minutes || 90)} min</span>
              ${Number(ev.materials_included) ? '<span class="edw-pill">Materials Included</span>' : ''}
              ${Number(ev.food_included) ? '<span class="edw-pill">Snacks Included</span>' : ''}
              ${Number(ev.accepts_birthdays) === 1 ? '<span class="edw-pill edw-pill--gold">Birthday Ready</span>' : ''}
            </div>

            <h1 class="edw-title">${esc(ev.name)}</h1>
            <p class="edw-desc">${esc(ev.full_description || ev.short_description || '')}</p>
          </section>

          <section class="edw-glass edw-section-card">
            <div class="edw-sec-head">
              <div class="edw-sec-ico" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
              </div>
              <h2 class="edw-sec-title">Activity Overview &amp; Inclusions</h2>
            </div>
            <div class="edw-fact-grid">
              <div class="edw-fact"><span class="edw-fact-k">Age Suitability</span><span class="edw-fact-v">${esc(formatAge(ev.min_age_months, ev.max_age_months))}</span></div>
              <div class="edw-fact"><span class="edw-fact-k">Duration</span><span class="edw-fact-v">${Number(ev.duration_minutes || 90)} minutes</span></div>
              <div class="edw-fact"><span class="edw-fact-k">Materials</span><span class="edw-fact-v">${Number(ev.materials_included) ? 'Included in booking' : 'Check with venue'}</span></div>
              <div class="edw-fact"><span class="edw-fact-k">Snacks / Refreshments</span><span class="edw-fact-v">${Number(ev.food_included) ? 'Included' : 'Not included'}</span></div>
            </div>
            ${highlights.length ? `<ul style="margin:16px 0 0;padding-left:20px;color:#2c4742;line-height:1.65;">${highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
          </section>

          ${batches.length ? `
          <section class="edw-glass edw-section-card">
            <div class="edw-sec-head">
              <div class="edw-sec-ico" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/></svg>
              </div>
              <h2 class="edw-sec-title">Available Sessions (IST)</h2>
            </div>
            <div class="edw-batch-list" id="edw-batch-list">
              ${batches.map((b) => {
                const seats = Number(b.seats_available || 0);
                const cls = seats <= 0 ? 'is-full' : (seats <= 3 ? 'is-low' : '');
                const selected = firstOpenBatch && b.id === firstOpenBatch.id ? ' is-selected' : '';
                return `<button type="button" class="edw-batch-card${selected}" data-batch-id="${esc(b.id)}" ${seats <= 0 ? 'disabled' : ''}>
                  <span><span class="edw-batch-name">${esc(b.batch_name || b.batch_label || 'Session')}</span><span class="edw-batch-time">${esc(b.time_slot || 'IST schedule')}</span></span>
                  <span class="edw-seats ${cls}">${seats <= 0 ? 'Full' : `${seats} seats left`}</span>
                </button>`;
              }).join('')}
            </div>
          </section>` : ''}

          <section class="edw-glass edw-section-card">
            <div class="edw-sec-head">
              <div class="edw-sec-ico" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-4.5 7-11V6l-7-3-7 3v5c0 6.5 7 11 7 11z"/><path d="M9 12l2 2 4-4"/></svg>
              </div>
              <h2 class="edw-sec-title">Venue, Pickup Safety &amp; Refund Policy</h2>
            </div>
            <p class="edw-desc" style="margin-bottom:10px;"><strong>Venue:</strong> ${esc(ev.address || `${ev.locality_name || 'Ahmedabad'}, Ahmedabad`)}</p>
            <p class="edw-desc" style="margin-bottom:12px;"><strong>Pickup Safety:</strong> Every confirmed booking issues a unique <strong>QR Pickup Pass</strong> checked at venue exit. Pass codes are accessible privately in your Parent Dashboard.</p>
            <p style="margin:0;font-size:0.88rem;color:#4b635e;"><strong>Refund Policy:</strong> ${esc(ev.refund_policy_text || 'Check session cancellation window before booking.')} <a href="/cancellation-policy" style="color:#0b3b2c;font-weight:700;">Read policy →</a></p>
          </section>
        </div>

        <!-- RIGHT COLUMN: COMPACT STICKY GLASS RESERVATION PANEL -->
        <aside class="edw-sticky">
          <div class="edw-glass edw-book-pad">
            <div class="edw-price-row">
              <div>
                <span style="display:block;font-size:0.72rem;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#53706a;">Reserve a Spot</span>
                <span class="edw-price ${isFree ? 'edw-price--free' : ''}">${priceLabel}</span>
              </div>
              ${batches.length ? `<span class="edw-pill">${totalSeats} open ${totalSeats === 1 ? 'seat' : 'seats'}</span>` : ''}
            </div>

            <div class="edw-steps" aria-label="Booking progress">
              <div class="edw-step ${firstOpenBatch ? 'is-done' : 'is-active'}">1. Slot</div>
              <div class="edw-step ${user ? 'is-done' : 'is-active'}">2. Sign In</div>
              <div class="edw-step ${user ? 'is-active' : ''}">3. Details</div>
              <div class="edw-step">4. QR Pass</div>
            </div>

            ${!user ? `
              <div class="edw-guest-box">
                <h3>Sign in to book your spot</h3>
                <p>Use your ONBOARDS Parent or Student account to reserve this session and receive your verified <strong>QR Pickup Pass</strong>.</p>
              </div>
              <a class="edw-cta-primary" href="${loginUrl}">Sign In to Book →</a>
              <a class="edw-cta-secondary" href="/student-dashboard.html">Create / Open Account</a>
            ` : `
              <form id="edw-book-form">
                ${batches.length ? `
                <div class="edw-field">
                  <label for="edw-batch-select">Selected Session (IST)</label>
                  <select id="edw-batch-select" class="edw-input" required>
                    ${batches.map((b) => `<option value="${esc(b.id)}" ${firstOpenBatch && b.id === firstOpenBatch.id ? 'selected' : ''} ${Number(b.seats_available || 0) <= 0 ? 'disabled' : ''}>${esc(b.batch_name || b.batch_label || 'Session')} — ${esc(b.time_slot || '')} (${Number(b.seats_available || 0)} left)</option>`).join('')}
                  </select>
                </div>` : ''}
                ${children.length ? `
                <div class="edw-field">
                  <label for="edw-child-select">Child Profile</label>
                  <select id="edw-child-select" class="edw-input">
                    <option value="">Attach later in Dashboard</option>
                    ${children.map((c) => `<option value="${esc(c.id)}" data-dob="${esc(c.dob || '')}">${esc(c.name)} (${esc(c.dob || '')})</option>`).join('')}
                  </select>
                  <div id="edw-age-hint"></div>
                </div>` : ''}
                <div class="edw-field">
                  <label for="edw-phone">Parent Contact Phone</label>
                  <input id="edw-phone" class="edw-input" type="tel" value="${esc(user.phone || '')}" placeholder="+91 98765 43210" required>
                </div>
                <button type="submit" id="edw-submit-btn" class="edw-cta-primary">${isFree ? 'Free Register & Get QR Pass →' : `Confirm Booking (${priceLabel}) →`}</button>
                <div id="edw-book-status"></div>
              </form>
            `}

            <div class="edw-trust-strip">
              <span>Verified Venue</span>
              <span>QR Exit Safety</span>
              <span>Instant Status</span>
            </div>
          </div>
        </aside>
      </div>

      <!-- RELATED REAL ACTIVITIES -->
      <section class="edw-related">
        <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:18px;">
          <div>
            <span style="display:block;font-size:0.72rem;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#11533f;">Explore Nearby</span>
            <h2 style="margin:4px 0 0;font-size:1.55rem;font-weight:800;color:#051f20;">More Ahmedabad Kids Activities</h2>
          </div>
          <a href="/kids" class="aw-btn-ghost">View All →</a>
        </div>
        <div id="edw-related-grid" class="edw-related-grid"></div>
      </section>
    `;

    // Upgrade any new native selects inside the booking panel with our global rounded custom dropdown!
    if (window.OBUI && window.OBUI.scanSelects) window.OBUI.scanSelects();
    attachGlassGlow();

    // Gallery switcher
    const mainImg = document.getElementById('edw-main-img');
    const mainBadge = document.getElementById('edw-media-badge');
    root.querySelectorAll('.edw-thumb').forEach((btn) => {
      btn.addEventListener('click', () => {
        root.querySelectorAll('.edw-thumb').forEach((t) => t.classList.remove('is-active'));
        btn.classList.add('is-active');
        if (mainImg) {
          mainImg.style.opacity = '0.35';
          setTimeout(() => {
            mainImg.src = btn.dataset.src;
            if (mainBadge) mainBadge.textContent = btn.dataset.badge;
            mainImg.style.opacity = '1';
          }, 120);
        }
      });
    });

    // Bidirectional sync between Session cards and Reservation dropdown
    const batchSel = document.getElementById('edw-batch-select');
    root.querySelectorAll('.edw-batch-card').forEach((card) => {
      card.addEventListener('click', () => {
        root.querySelectorAll('.edw-batch-card').forEach((c) => c.classList.remove('is-selected'));
        card.classList.add('is-selected');
        if (batchSel) {
          batchSel.value = card.dataset.batchId;
          batchSel.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    });

    // Live child age eligibility hint
    const childSel = document.getElementById('edw-child-select');
    const ageHint = document.getElementById('edw-age-hint');
    if (childSel && ageHint) {
      childSel.addEventListener('change', () => {
        const opt = childSel.options[childSel.selectedIndex];
        const dob = opt ? opt.getAttribute('data-dob') : '';
        const months = ageMonthsFromDob(dob);
        if (months == null) { ageHint.innerHTML = ''; return; }
        const minM = Number(ev.min_age_months || 0);
        const maxM = Number(ev.max_age_months || 192);
        if (months >= minM && months <= maxM) {
          ageHint.innerHTML = `<div class="edw-age-hint edw-age-hint--ok">Age eligible for this activity (${formatAge(minM, maxM)}).</div>`;
        } else {
          ageHint.innerHTML = `<div class="edw-age-hint edw-age-hint--warn">Note: This activity is listed for ${formatAge(minM, maxM)}. Please check before confirming.</div>`;
        }
      });
    }

    // Real booking submission -> Digital Adventure Pass
    const form = document.getElementById('edw-book-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const statusEl = document.getElementById('edw-book-status');
        const btn = document.getElementById('edw-submit-btn');
        if (btn) btn.disabled = true;
        statusEl.innerHTML = '<div class="edw-age-hint edw-age-hint--ok" style="margin-top:10px;">Confirming reservation &amp; issuing QR Pickup Pass...</div>';
        try {
          const csrf = await getCsrfToken();
          const bRes = await fetch('/api/bookings', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
            body: JSON.stringify({
              listingId: ev.id,
              batchId: document.getElementById('edw-batch-select')?.value || null,
              childProfileId: document.getElementById('edw-child-select')?.value || null,
              participantName: user.name,
              participantPhone: document.getElementById('edw-phone').value.trim()
            })
          });
          const bData = await bRes.json();
          if (!bRes.ok) {
            statusEl.innerHTML = `<div class="edw-err-box">${esc(bData.error || 'Could not complete booking.')}</div>`;
            if (btn) btn.disabled = false;
            return;
          }
          const passCode = bData.qrPass?.pass_code || 'Issued in Dashboard';
          const refCode = bData.booking?.referenceCode || '';
          statusEl.innerHTML = `
            <div class="edw-ticket">
              <div class="edw-ticket-top">
                <strong style="font-size:0.95rem;">Digital Adventure Pass</strong>
                <span class="edw-ticket-badge">CONFIRMED</span>
              </div>
              <div style="font-size:0.84rem;color:rgba(255,255,255,0.8);">${esc(ev.name)}</div>
              <div style="font-size:0.78rem;color:rgba(199,242,220,0.85);margin-top:4px;">Ref: ${esc(refCode)}</div>
              <div style="margin-top:10px;">
                <span style="display:block;font-size:0.7rem;text-transform:uppercase;letter-spacing:0.08em;color:rgba(199,242,220,0.8);">QR Pickup Pass Code</span>
                <span class="edw-ticket-code">${esc(passCode)}</span>
              </div>
              <a href="/student-dashboard.html" style="display:inline-block;margin-top:14px;color:#c7f2dc;font-size:0.82rem;font-weight:700;text-decoration:none;">Open Pass in Dashboard →</a>
            </div>`;
        } catch {
          statusEl.innerHTML = '<div class="edw-err-box">Network error while confirming reservation. Please retry.</div>';
          if (btn) btn.disabled = false;
        }
      });
    }

    // Load real related Ahmedabad activities
    try {
      const rRes = await fetch('/api/kids/listings');
      if (rRes.ok) {
        const rData = await rRes.json();
        const others = (rData.items || []).filter((x) => x.slug !== ev.slug).slice(0, 3);
        const relGrid = document.getElementById('edw-related-grid');
        if (relGrid && others.length) {
          relGrid.innerHTML = others.map((o) => {
            const oFree = Number(o.is_free) === 1 || Number(o.price_inr) === 0;
            return `<a class="edw-rel-card" href="/event/${encodeURIComponent(o.slug)}">
              <img src="/${esc((o.image_url || 'assets/images/stream-event.webp').replace(/^\/+/, ''))}" alt="${esc(o.name)}" loading="lazy">
              <div class="edw-rel-body">
                <span class="edw-pill" style="padding:4px 10px;font-size:0.72rem;">${esc(o.locality_name || 'Ahmedabad')}</span>
                <h3>${esc(o.name)}</h3>
                <div style="font-size:0.86rem;font-weight:800;color:${oFree ? '#0b7a53' : '#051f20'};">${oFree ? 'FREE (₹0)' : `₹${Number(o.price_inr || 0).toLocaleString('en-IN')}`}</div>
              </div>
            </a>`;
          }).join('');
        }
      }
    } catch {}
  }

  document.addEventListener('DOMContentLoaded', init);
})();
