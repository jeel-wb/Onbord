(function (global) {
  'use strict';

  const doc = global.document;
  const params = new URLSearchParams(global.location.search);
  const id = params.get('id');
  const esc = (s) => (global.ONBOARDS_DIR ? global.ONBOARDS_DIR.esc(s) : String(s == null ? '' : s));

  function bookHeadingFor(item) {
    const catId = String(item.category_id || '').toLowerCase();
    const name = String(item.name || '').toLowerCase();
    if (catId === 'event') return 'Register for Event';
    if (catId === 'institution') return 'Book Campus Visit / Seat';
    if (catId === 'tuition') return 'Book Tuition Batch';
    if (catId === 'course') return 'Enroll in Course';
    if (name.includes('library') || name.includes('reading') || name.includes('study')) return 'Reserve Study Space';
    return 'Reserve Your Seat';
  }

  function formatDate(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (_e) {
      return '';
    }
  }

  async function init() {
    const root = doc.getElementById('listing-details-root');
    const relatedEl = doc.getElementById('related-listings-grid');
    if (!root || !global.ONBORDS_API) return;

    if (global.ONBOARDS_DIR) global.ONBOARDS_DIR.initHeader();

    try {
      let targetId = id;
      if (!targetId) {
        const listRes = await global.ONBORDS_API.get('/api/listings?limit=1');
        targetId = listRes.items?.[0]?.id;
      }
      if (!targetId) {
        root.innerHTML = '<div class="dir-state-box"><h3>Listing not found</h3><p>The program you are looking for is unavailable.</p><a class="dir-btn-primary" href="category.html">Browse Directory</a></div>';
        return;
      }

      const [data, meRes] = await Promise.all([
        global.ONBORDS_API.get('/api/listings/' + encodeURIComponent(targetId)),
        global.ONBORDS_API.get('/api/auth/me').catch(() => ({ user: null }))
      ]);

      const item = data.listing;
      const rawImages = (data.images && data.images.length)
        ? data.images
        : [{ image_url: item.image_url, caption: item.name }];
      const batches = data.batches || [];
      const schedules = data.schedules || [];
      const reviews = data.reviews || [];
      const related = data.related || [];
      const user = meRes.user || null;

      if (global.ONBOARDS_DIR) {
        const catId = String(item.category_id || '').toLowerCase();
        global.ONBOARDS_DIR.initHeader(catId === 'event' ? 'events' : (catId === 'institution' ? 'institutes' : 'education'));
      }

      const browseLink = doc.getElementById('related-browse-link');
      if (browseLink && item.category_id) {
        browseLink.href = 'category.html?id=' + encodeURIComponent(item.category_id);
      }

      global.ONBORDS_UI?.trackRecentView(item.id);
      doc.title = item.name + ' — ONBOARDS Ahmedabad';

      const returnUrl = encodeURIComponent('listing-details.html?id=' + encodeURIComponent(item.id) + '#book-panel');
      const totalOpenSeats = batches.reduce((acc, b) => acc + Math.max(0, Number(b.seats_available || 0)), 0) || Number(item.seats_available || 0);
      const cleanPrice = String(item.price_label || 'Contact for Fee').replace(/\s*\(Sample\)/i, '').trim();

      // Build thumbnails
      const thumbsHtml = rawImages.length > 1
        ? '<div class="dt-thumbs" role="tablist" aria-label="Gallery thumbnails">' +
            rawImages.map((img, idx) =>
              '<button type="button" class="dt-thumb ' + (idx === 0 ? 'is-active' : '') + '" data-thumb-idx="' + idx + '" aria-label="View photo ' + (idx + 1) + '">' +
                '<img src="' + esc(img.image_url) + '" alt="' + esc(img.caption || item.name) + '" loading="lazy">' +
              '</button>'
            ).join('') +
          '</div>'
        : '';

      // Batch picker with real capacity bars
      const batchCardsHtml = batches.map(function (b, idx) {
        const avail = Math.max(0, Number(b.seats_available || 0));
        const total = Math.max(avail, Number(b.seats_total || 1));
        const pct = Math.min(100, Math.round((avail / total) * 100));
        const full = avail <= 0;
        return (
          '<label class="dt-batch-card ' + (full ? 'is-full' : '') + '">' +
            '<input type="radio" name="batchChoice" value="' + esc(b.id) + '" ' + (idx === 0 && !full ? 'checked' : '') + (full ? ' disabled' : '') + '>' +
            '<div class="dt-batch-info">' +
              '<span class="dt-batch-name">' + esc(b.batch_name) + '</span>' +
              '<span class="dt-batch-meta">' + esc(b.days_label) + ' &bull; ' + esc(b.time_slot) + '</span>' +
              '<div class="dt-batch-cap-bar" aria-hidden="true"><div class="dt-batch-cap-fill" style="width:' + pct + '%;"></div></div>' +
              '<span class="dt-batch-seats">' + (full ? 'Batch Full' : (avail + ' of ' + total + ' seats open')) + '</span>' +
            '</div>' +
          '</label>'
        );
      }).join('');

      // Schedule timeline
      const schedHtml = schedules.length
        ? '<div class="dt-subsec">' +
            '<h2 class="dt-subsec__title"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>Weekly Schedule</h2>' +
            '<ul class="dt-schedule-list">' +
              schedules.map((s) =>
                '<li class="dt-schedule-row">' +
                  '<span class="dt-schedule-day"><span class="dt-schedule-dot" aria-hidden="true"></span>' + esc(s.day_of_week) + '</span>' +
                  '<span class="dt-schedule-time">' + esc(s.start_time) + ' &ndash; ' + esc(s.end_time) + '</span>' +
                '</li>'
              ).join('') +
            '</ul>' +
          '</div>'
        : '';

      // Curriculum & Syllabus modules
      const syllabusItems = (item.syllabus || '').split('|').map((s) => s.trim()).filter(Boolean);
      const syllabusHtml = syllabusItems.length
        ? '<div class="dt-subsec">' +
            '<h2 class="dt-subsec__title"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>Curriculum &amp; Syllabus</h2>' +
            '<div class="dt-syllabus-grid">' +
              syllabusItems.map((m, idx) =>
                '<div class="dt-syllabus-step">' +
                  '<span class="dt-syllabus-num">' + String(idx + 1).padStart(2, '0') + '</span>' +
                  '<span class="dt-syllabus-text">' + esc(m) + '</span>' +
                '</div>'
              ).join('') +
            '</div>' +
          '</div>'
        : '';

      const instLink = item.owner_user_id
        ? ('<a href="institute-details.html?id=partner-' + encodeURIComponent(item.owner_user_id) + '">' + esc(item.institute_name || item.name) + ' &rarr;</a>')
        : ('<a href="institute-details.html?id=' + encodeURIComponent(item.id) + '">' + esc(item.institute_name || item.name) + ' &rarr;</a>');

      // Reviews summary & real distribution
      const reviewCount = reviews.length || Number(item.review_count || 0);
      const avgRating = item.rating && reviewCount > 0 ? Number(item.rating).toFixed(1) : null;
      let ratingSummaryHtml = '';
      if (reviewCount > 0 && avgRating) {
        const dist = [5, 4, 3, 2, 1].map((star) => {
          const cnt = reviews.filter((r) => Math.round(Number(r.rating)) === star).length;
          const pct = reviews.length ? Math.round((cnt / reviews.length) * 100) : 0;
          return (
            '<div class="dt-rating-bar-row">' +
              '<span>' + star + '★</span>' +
              '<div class="dt-rating-bar-track"><div class="dt-rating-bar-fill" style="width:' + pct + '%;"></div></div>' +
              '<span>' + cnt + '</span>' +
            '</div>'
          );
        }).join('');
        ratingSummaryHtml =
          '<div class="dt-rating-summary">' +
            '<div class="dt-rating-big">' +
              '<span class="dt-rating-big__num">' + esc(avgRating) + '</span>' +
              '<span class="dt-rating-big__stars" aria-hidden="true">' + '★'.repeat(Math.round(Number(avgRating))) + '</span>' +
              '<span class="dt-rating-big__count">' + reviewCount + (reviewCount === 1 ? ' verified review' : ' verified reviews') + '</span>' +
            '</div>' +
            '<div class="dt-rating-bars">' + dist + '</div>' +
          '</div>';
      }

      const reviewsBodyHtml = reviews.length
        ? '<div class="dt-reviews-track" id="dt-reviews-track">' +
            reviews.map((r) => {
              const initChar = String(r.author_name || 'S').trim().charAt(0).toUpperCase();
              const dStr = formatDate(r.created_at);
              return (
                '<article class="dt-review-card">' +
                  '<div class="dt-review-card__top">' +
                    '<div class="dt-review-author">' +
                      '<span class="dt-review-avatar" aria-hidden="true">' + esc(initChar) + '</span>' +
                      '<div><span class="dt-review-name">' + esc(r.author_name || 'Student') + '</span>' +
                      (dStr ? '<span class="dt-review-date">' + esc(dStr) + '</span>' : '') +
                      '</div>' +
                    '</div>' +
                    '<span class="dt-review-stars">★ ' + esc(r.rating) + '/5</span>' +
                  '</div>' +
                  '<p class="dt-review-body">' + esc(r.comment) + '</p>' +
                '</article>'
              );
            }).join('') +
          '</div>'
        : '<div class="dt-reviews-empty">' +
            '<strong>No verified reviews yet</strong>' +
            '<p>Sign in with your Student or Parent account below to share the first authentic review for this listing.</p>' +
          '</div>';

      const defaultDate = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
      const isMinorBlocked = Boolean(user && user.ageGroup === 'minor' && user.guardianConsentStatus !== 'verified');

      const bookingSectionHtml = !user
        ? (
          '<div class="dt-gate-box" id="booking-auth-gate">' +
            '<h3>Sign in to Book Your Seat</h3>' +
            '<p>Sign in or create a free Student account so your reservation is tracked live across your dashboard and the institute portal.</p>' +
            '<div class="dt-gate-actions">' +
              '<a href="student-login.html?returnTo=' + returnUrl + '" class="dt-submit-btn" style="text-decoration:none;">Sign In to Book <span aria-hidden="true">&rarr;</span></a>' +
              '<a href="student-register.html?returnTo=' + returnUrl + '" class="dir-btn-soft" style="justify-content:center;">Create Student Account</a>' +
            '</div>' +
          '</div>'
        )
        : isMinorBlocked ? (
          '<div class="dt-gate-box dt-gate-box--warn">' +
            '<h3>Parent / Legal Guardian Consent Pending</h3>' +
            '<p>Your under-18 account can browse all Ahmedabad Education and Events listings, while booking classes, study spaces, or events requires verified guardian consent first.</p>' +
            '<a href="student-dashboard.html" class="dir-btn-soft" style="justify-content:center;">View Consent Status in Dashboard</a>' +
          '</div>'
        ) : (
          '<div id="booking-confirmation-box" class="dt-confirm-card" hidden></div>' +
          '<form id="booking-form" class="dt-form">' +
            (batchCardsHtml ? '<div><span class="dt-field-label" style="display:block;margin-bottom:8px;">1. Select Available Batch</span><div class="dt-batch-list">' + batchCardsHtml + '</div></div>' : '') +
            '<div class="dt-field"><label for="book-date">Preferred Start Date</label><input type="date" id="book-date" class="dt-input" value="' + defaultDate + '" required></div>' +
            '<div class="dt-field"><label for="book-name">Participant Full Name</label><input type="text" id="book-name" class="dt-input" value="' + esc(user.name || '') + '" placeholder="Student or Parent Name" required></div>' +
            '<div class="dt-field"><label for="book-email">Email Address</label><input type="email" id="book-email" class="dt-input" value="' + esc(user.email || '') + '" placeholder="you@example.com" required></div>' +
            '<div class="dt-field"><label for="book-phone">Mobile Number</label><input type="tel" id="book-phone" class="dt-input" value="' + esc(user.phone || '') + '" placeholder="+91 9876543210" required></div>' +
            '<div class="dt-field"><label for="book-notes">Notes (Optional)</label><textarea id="book-notes" class="dt-textarea" rows="2" placeholder="Questions or preferred timing..."></textarea></div>' +
            '<div id="book-review-step" class="dt-gate-box" hidden>' +
              '<h3>Confirm Reservation Details</h3>' +
              '<p id="book-review-summary"></p>' +
              '<div class="dt-gate-actions">' +
                '<button type="button" class="dt-submit-btn" id="book-final-confirm">Yes, Confirm Seat</button>' +
                '<button type="button" class="dir-btn-soft" id="book-review-cancel" style="justify-content:center;">Edit Details</button>' +
              '</div>' +
            '</div>' +
            '<button type="submit" class="dt-submit-btn" id="book-submit-btn">' + (Number(item.price_inr ?? item.fee_min ?? 1) === 0 ? 'Review & Free Register' : 'Review & Book Seat') + ' <span aria-hidden="true">&rarr;</span></button>' +
            '<p id="book-status" class="dt-feedback" role="status"></p>' +
          '</form>'
        );

      const addressVal = esc(item.address || (item.locality_name + ', Ahmedabad')) +
        (item.map_url ? ' &middot; <a href="' + esc(item.map_url) + '" target="_blank" rel="noopener">Open Map &#8599;</a>' : '');

      root.innerHTML =
        '<nav class="dt-breadcrumb" aria-label="Breadcrumb">' +
          '<a href="index.html">Home</a>' +
          '<span class="dt-breadcrumb__sep" aria-hidden="true">/</span>' +
          '<a href="category.html?id=' + encodeURIComponent(item.category_id) + '">' + esc(item.category_name) + '</a>' +
          '<span class="dt-breadcrumb__sep" aria-hidden="true">/</span>' +
          '<span>' + esc(item.name) + '</span>' +
        '</nav>' +

        '<div class="dt-layout">' +
          '<div class="dt-left">' +
            /* 1. Immersive Media Gallery */
            '<section class="dt-gallery" aria-label="Venue photo gallery">' +
              '<div class="dt-gallery__stage" id="dt-gallery-stage">' +
                '<img id="details-main-img" class="dt-gallery__img" src="' + esc(rawImages[0].image_url) + '" alt="' + esc(rawImages[0].caption || item.name) + '">' +
                '<div class="dt-gallery__badges">' +
                  '<span class="dir-badge dir-badge--cat">' + esc(item.category_name) + '</span>' +
                  '<span class="dir-badge ' + (item.is_verified ? 'dir-badge--verified' : 'dir-badge--sample') + '">' + esc(item.is_verified ? 'Verified Partner' : (item.badge || 'Sample Demo')) + '</span>' +
                  (item.vertical === 'kids' ? '<span class="dir-badge dir-badge--verified">QR Pickup Safe</span>' : '') +
                '</div>' +
                '<button type="button" class="dt-gallery__zoom-btn" id="dt-open-lightbox" aria-label="Open fullscreen gallery">' +
                  '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>Zoom' +
                '</button>' +
                (rawImages.length > 1
                  ? '<button type="button" class="dt-gallery__nav dt-gallery__nav--prev" id="dt-gal-prev" aria-label="Previous photo">&#8249;</button>' +
                    '<button type="button" class="dt-gallery__nav dt-gallery__nav--next" id="dt-gal-next" aria-label="Next photo">&#8250;</button>'
                  : '') +
                '<div class="dt-gallery__footer">' +
                  '<span class="dt-gallery__caption" id="dt-gal-caption">' + esc(rawImages[0].caption || item.name) + '</span>' +
                  '<span class="dt-gallery__counter" id="dt-gal-counter">1 / ' + rawImages.length + '</span>' +
                '</div>' +
              '</div>' +
              thumbsHtml +
            '</section>' +

            /* 2. Listing Information Card */
            '<section class="dt-card" aria-label="Program details">' +
              '<div class="dt-head">' +
                '<div>' +
                  '<span class="dt-loc-line">' +
                    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>' +
                    esc(item.locality_name || 'Ahmedabad') +
                    (item.zone ? ' &middot; ' + esc(item.zone) : '') +
                    (item.pin ? ' (PIN ' + esc(item.pin) + ')' : '') +
                    (item.mode ? ' &middot; ' + esc(item.mode.charAt(0).toUpperCase() + item.mode.slice(1)) : '') +
                  '</span>' +
                  '<h1 class="dt-title">' + esc(item.name) + '</h1>' +
                  '<p class="dt-provider">Offered by ' + instLink + '</p>' +
                '</div>' +
                '<div class="dt-head-actions">' +
                  '<button type="button" class="dt-action-pill ' + (data.isFavourited ? 'is-saved' : '') + '" id="fav-toggle-btn">' + (data.isFavourited ? '♥ Saved' : '♡ Save') + '</button>' +
                  '<button type="button" class="dt-action-pill" id="dt-share-btn">Share Link</button>' +
                '</div>' +
              '</div>' +

              '<p class="dt-description">' + esc(item.full_description || item.short_description) + '</p>' +

              '<div class="dt-specs-grid">' +
                '<div class="dt-spec-item"><span class="dt-spec-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a4 4 0 0 0 0-8"/></svg></span><div><span class="dt-spec-label">Fee / Pricing</span><span class="dt-spec-value">' + esc(item.price_label || 'Contact for Fee') + '</span></div></div>' +
                '<div class="dt-spec-item"><span class="dt-spec-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg></span><div><span class="dt-spec-label">Duration</span><span class="dt-spec-value">' + esc(item.duration || 'Academic Term') + '</span></div></div>' +
                '<div class="dt-spec-item"><span class="dt-spec-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 2 3 3 6 3s6-1 6-3v-5"/></svg></span><div><span class="dt-spec-label">Eligibility</span><span class="dt-spec-value">' + esc(item.eligibility || item.target_audience || 'Open to learners') + '</span></div></div>' +
                '<div class="dt-spec-item"><span class="dt-spec-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span><div><span class="dt-spec-label">Instructor / Lead</span><span class="dt-spec-value">' + esc(item.instructor_name || 'Faculty Coordinator') + '</span></div></div>' +
                '<div class="dt-spec-item"><span class="dt-spec-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg></span><div><span class="dt-spec-label">Facilities</span><span class="dt-spec-value">' + esc(item.facilities || 'Classroom & Study Material') + '</span></div></div>' +
                '<div class="dt-spec-item"><span class="dt-spec-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></span><div><span class="dt-spec-label">Address</span><span class="dt-spec-value">' + addressVal + '</span></div></div>' +
              '</div>' +

              syllabusHtml +
              schedHtml +
            '</section>' +

            /* 5. Reviews & Ratings (Feedback Slider) */
            '<section class="dt-card" aria-label="Reviews and ratings">' +
              '<div class="dt-reviews-head">' +
                '<div>' +
                  '<h2 class="dt-subsec__title" style="margin-bottom:6px;">Reviews &amp; Ratings</h2>' +
                  (ratingSummaryHtml || '<p style="margin:0;color:var(--dt-muted);font-size:.9rem;">Verified feedback from signed-in ONBOARDS learners and parents.</p>') +
                '</div>' +
                (reviews.length > 1
                  ? '<div class="dt-slider-controls">' +
                      '<button type="button" class="dt-slider-btn" id="dt-rev-prev" aria-label="Previous review">&#8249;</button>' +
                      '<button type="button" class="dt-slider-btn" id="dt-rev-next" aria-label="Next review">&#8250;</button>' +
                    '</div>'
                  : '') +
              '</div>' +

              '<div id="reviews-list">' + reviewsBodyHtml + '</div>' +

              '<form id="review-form" class="dt-review-compose dt-form">' +
                '<div>' +
                  '<span class="dt-field-label" style="display:block;margin-bottom:8px;">Write a Review</span>' +
                  '<div class="dt-star-picker" role="radiogroup" aria-label="Select star rating">' +
                    [1, 2, 3, 4, 5].map((n) =>
                      '<button type="button" class="dt-star-btn is-lit" data-star-val="' + n + '" aria-label="' + n + ' stars">★</button>'
                    ).join('') +
                    '<span class="dt-star-caption" id="dt-star-caption">5 Stars</span>' +
                  '</div>' +
                  '<select id="rev-rating" hidden aria-hidden="true"><option value="5" selected>5</option><option value="4">4</option><option value="3">3</option><option value="2">2</option><option value="1">1</option></select>' +
                '</div>' +
                '<div class="dt-field">' +
                  '<label for="rev-comment">Your Experience</label>' +
                  '<textarea id="rev-comment" class="dt-textarea" rows="3" placeholder="Share helpful details about teaching quality, facilities, or schedule (sign in required)..." required></textarea>' +
                '</div>' +
                '<div><button type="submit" class="dir-btn-primary">Submit Review</button></div>' +
                '<p id="rev-status" class="dt-feedback" role="status"></p>' +
              '</form>' +
            '</section>' +
          '</div>' +

          /* 3 & 4. Sticky Booking Panel + Quick Enquiry */
          '<aside class="dt-aside" id="book-panel">' +
            '<div class="dt-book-panel">' +
              '<div class="dt-book-panel__head">' +
                '<p class="dt-book-panel__kicker">Step-by-Step Reservation</p>' +
                '<h2 class="dt-book-panel__title">' + esc(bookHeadingFor(item)) + '</h2>' +
                '<div class="dt-book-panel__price-row">' +
                  '<span class="dt-book-panel__price">' + esc(cleanPrice) + '</span>' +
                  (totalOpenSeats > 0 ? '<span class="dt-book-panel__avail">' + totalOpenSeats + ' seats open</span>' : '') +
                '</div>' +
                '<div class="dt-stepper" id="dt-stepper" aria-label="Booking progress">' +
                  '<span class="dt-step is-active" data-step="1">1. Slot</span>' +
                  '<span class="dt-step ' + (user ? 'is-active' : '') + '" data-step="2">2. Details</span>' +
                  '<span class="dt-step" data-step="3">3. Confirm</span>' +
                '</div>' +
              '</div>' +
              '<div class="dt-book-panel__body">' +
                bookingSectionHtml +
              '</div>' +
            '</div>' +

            '<div class="dt-enquiry-card">' +
              '<h3 class="dt-enquiry-card__title">Quick Enquiry</h3>' +
              '<p class="dt-enquiry-card__sub">Have a question about timings, curriculum, or fees? Send a direct note to the host.</p>' +
              '<form id="enquiry-form" class="dt-form">' +
                '<div class="dt-field"><label for="enq-name">Your Name</label><input type="text" id="enq-name" class="dt-input" value="' + esc(user?.name || '') + '" placeholder="Full name" required></div>' +
                '<div class="dt-field"><label for="enq-email">Email Address</label><input type="email" id="enq-email" class="dt-input" value="' + esc(user?.email || '') + '" placeholder="you@example.com" required></div>' +
                '<div class="dt-field"><label for="enq-phone">Mobile Number</label><input type="tel" id="enq-phone" class="dt-input" value="' + esc(user?.phone || '') + '" placeholder="+91 98765 43210" required></div>' +
                '<div class="dt-field"><label for="enq-msg">Message</label><textarea id="enq-msg" class="dt-textarea" rows="3" placeholder="Ask about fees, syllabus, or trial session..." required></textarea></div>' +
                '<button type="submit" class="dir-btn-soft" id="enq-submit-btn" style="width:100%;justify-content:center;">Send Enquiry</button>' +
                '<p id="enq-status" class="dt-feedback" role="status"></p>' +
              '</form>' +
            '</div>' +
          '</aside>' +
        '</div>' +

        /* Mobile Sticky Quick-Book Bar */
        '<div class="dt-mobile-book-bar">' +
          '<div><strong>' + esc(cleanPrice) + '</strong><small>' + (totalOpenSeats > 0 ? totalOpenSeats + ' seats available' : esc(item.locality_name || 'Ahmedabad')) + '</small></div>' +
          '<a href="#book-panel">' + (user ? 'Book Seat' : 'Sign In & Book') + ' &rarr;</a>' +
        '</div>';

      /* ---- Gallery, Swipe, 2.5D Depth & Lightbox ---- */
      let activeIdx = 0;
      const mainImg = doc.getElementById('details-main-img');
      const capEl = doc.getElementById('dt-gal-caption');
      const cntEl = doc.getElementById('dt-gal-counter');
      const stageEl = doc.getElementById('dt-gallery-stage');
      const lb = doc.getElementById('dt-lightbox');
      const lbImg = doc.getElementById('dt-lb-img');
      const lbCap = doc.getElementById('dt-lb-caption');
      const lbCnt = doc.getElementById('dt-lb-counter');

      function setSlide(nextIdx) {
        activeIdx = (nextIdx + rawImages.length) % rawImages.length;
        const cur = rawImages[activeIdx];
        mainImg.classList.add('is-fading');
        setTimeout(() => {
          mainImg.src = cur.image_url;
          mainImg.alt = cur.caption || item.name;
          mainImg.classList.remove('is-fading');
        }, 120);
        if (capEl) capEl.textContent = cur.caption || item.name;
        if (cntEl) cntEl.textContent = (activeIdx + 1) + ' / ' + rawImages.length;
        root.querySelectorAll('.dt-thumb').forEach((b, i) => b.classList.toggle('is-active', i === activeIdx));
        if (lb && !lb.hidden) syncLightbox();
      }

      function syncLightbox() {
        const cur = rawImages[activeIdx];
        lbImg.src = cur.image_url;
        lbImg.alt = cur.caption || item.name;
        lbImg.classList.remove('is-zoomed');
        lbCap.textContent = cur.caption || item.name;
        lbCnt.textContent = (activeIdx + 1) + ' / ' + rawImages.length;
      }

      function openLightbox() {
        if (!lb) return;
        syncLightbox();
        lb.hidden = false;
        doc.body.style.overflow = 'hidden';
      }

      function closeLightbox() {
        if (!lb) return;
        lb.hidden = true;
        doc.body.style.overflow = '';
      }

      root.querySelectorAll('[data-thumb-idx]').forEach((btn) => {
        btn.addEventListener('click', () => setSlide(Number(btn.getAttribute('data-thumb-idx'))));
      });
      doc.getElementById('dt-gal-prev')?.addEventListener('click', (e) => { e.stopPropagation(); setSlide(activeIdx - 1); });
      doc.getElementById('dt-gal-next')?.addEventListener('click', (e) => { e.stopPropagation(); setSlide(activeIdx + 1); });
      doc.getElementById('dt-open-lightbox')?.addEventListener('click', (e) => { e.stopPropagation(); openLightbox(); });
      stageEl?.addEventListener('click', (e) => { if (!e.target.closest('button')) openLightbox(); });

      // Subtle 2.5D pointer depth on stage
      const reducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (stageEl && !reducedMotion) {
        stageEl.addEventListener('mousemove', (e) => {
          const r = stageEl.getBoundingClientRect();
          const dx = ((e.clientX - r.left) / r.width - 0.5) * 8;
          const dy = ((e.clientY - r.top) / r.height - 0.5) * 6;
          mainImg.style.transform = 'scale(1.03) translate(' + (-dx).toFixed(1) + 'px, ' + (-dy).toFixed(1) + 'px)';
        });
        stageEl.addEventListener('mouseleave', () => {
          mainImg.style.transform = '';
        });
      }

      // Touch swipe support on gallery & lightbox
      let touchX = 0;
      [stageEl, lb].forEach((el) => {
        if (!el || rawImages.length < 2) return;
        el.addEventListener('touchstart', (e) => { touchX = e.changedTouches[0].clientX; }, { passive: true });
        el.addEventListener('touchend', (e) => {
          const diff = e.changedTouches[0].clientX - touchX;
          if (Math.abs(diff) > 45) setSlide(diff < 0 ? activeIdx + 1 : activeIdx - 1);
        }, { passive: true });
      });

      doc.getElementById('dt-lb-close')?.addEventListener('click', closeLightbox);
      doc.getElementById('dt-lb-prev')?.addEventListener('click', () => setSlide(activeIdx - 1));
      doc.getElementById('dt-lb-next')?.addEventListener('click', () => setSlide(activeIdx + 1));
      doc.getElementById('dt-lb-zoom')?.addEventListener('click', () => lbImg.classList.toggle('is-zoomed'));
      lbImg?.addEventListener('click', () => lbImg.classList.toggle('is-zoomed'));
      doc.addEventListener('keydown', (e) => {
        if (!lb || lb.hidden) return;
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') setSlide(activeIdx - 1);
        if (e.key === 'ArrowRight') setSlide(activeIdx + 1);
      });

      /* ---- Save / Share ---- */
      const favBtn = doc.getElementById('fav-toggle-btn');
      favBtn.addEventListener('click', async function () {
        try {
          const r = await global.ONBORDS_API.post('/api/listings/' + encodeURIComponent(item.id) + '/favourite', {});
          favBtn.textContent = r.favourited ? '♥ Saved' : '♡ Save';
          favBtn.classList.toggle('is-saved', Boolean(r.favourited));
        } catch (err) {
          if (err.status === 401) global.location.href = 'student-login.html?returnTo=' + returnUrl;
        }
      });

      const shareBtn = doc.getElementById('dt-share-btn');
      shareBtn?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(global.location.href);
          shareBtn.textContent = 'Link Copied ✓';
          setTimeout(() => { shareBtn.textContent = 'Share Link'; }, 1800);
        } catch (_e) {}
      });

      /* ---- Review Slider & Interactive Star Picker ---- */
      const revTrack = doc.getElementById('dt-reviews-track');
      doc.getElementById('dt-rev-prev')?.addEventListener('click', () => revTrack?.scrollBy({ left: -376, behavior: 'smooth' }));
      doc.getElementById('dt-rev-next')?.addEventListener('click', () => revTrack?.scrollBy({ left: 376, behavior: 'smooth' }));

      const revRatingSel = doc.getElementById('rev-rating');
      const starCaption = doc.getElementById('dt-star-caption');
      const starBtns = Array.from(root.querySelectorAll('[data-star-val]'));
      function paintStars(val) {
        starBtns.forEach((b) => b.classList.toggle('is-lit', Number(b.getAttribute('data-star-val')) <= val));
        if (revRatingSel) revRatingSel.value = String(val);
        if (starCaption) starCaption.textContent = val + (val === 1 ? ' Star' : ' Stars');
      }
      starBtns.forEach((b) => {
        b.addEventListener('click', () => paintStars(Number(b.getAttribute('data-star-val'))));
      });

      /* ---- Booking 2-Step Confirmation ---- */
      function setStep(stepNum) {
        doc.querySelectorAll('#dt-stepper [data-step]').forEach((el) => {
          const n = Number(el.getAttribute('data-step'));
          el.classList.toggle('is-done', n < stepNum);
          el.classList.toggle('is-active', n === stepNum);
        });
      }

      const bookingForm = doc.getElementById('booking-form');
      if (bookingForm) {
        const reviewBox = doc.getElementById('book-review-step');
        const reviewSummary = doc.getElementById('book-review-summary');
        const submitBtn = doc.getElementById('book-submit-btn');
        const finalConfirmBtn = doc.getElementById('book-final-confirm');
        const cancelReviewBtn = doc.getElementById('book-review-cancel');
        const st = doc.getElementById('book-status');
        const confirmBox = doc.getElementById('booking-confirmation-box');
        let pendingPayload = null;

        bookingForm.addEventListener('submit', function (e) {
          e.preventDefault();
          const chosenBatchEl = root.querySelector('input[name="batchChoice"]:checked');
          const chosenBatch = chosenBatchEl ? chosenBatchEl.value : null;
          const batchLabel = chosenBatchEl ? chosenBatchEl.closest('label')?.querySelector('.dt-batch-name')?.textContent : 'Standard Seat';

          pendingPayload = {
            listingId: item.id,
            batchId: chosenBatch ? Number(chosenBatch) : null,
            preferredDate: doc.getElementById('book-date').value,
            participantName: doc.getElementById('book-name').value.trim(),
            participantEmail: doc.getElementById('book-email').value.trim(),
            participantPhone: doc.getElementById('book-phone').value.trim(),
            notes: doc.getElementById('book-notes').value.trim()
          };

          reviewSummary.textContent =
            item.name + ' • ' + batchLabel + ' • Date: ' + pendingPayload.preferredDate + ' • Participant: ' + pendingPayload.participantName;
          reviewBox.hidden = false;
          submitBtn.hidden = true;
          st.className = 'dt-feedback';
          st.textContent = '';
          setStep(3);
        });

        cancelReviewBtn.addEventListener('click', function () {
          reviewBox.hidden = true;
          submitBtn.hidden = false;
          pendingPayload = null;
          setStep(2);
        });

        finalConfirmBtn.addEventListener('click', async function () {
          if (!pendingPayload) return;
          finalConfirmBtn.disabled = true;
          try {
            const res = await global.ONBORDS_API.post('/api/bookings', pendingPayload);
            const bk = res.booking;
            confirmBox.hidden = false;
            confirmBox.innerHTML =
              '<span class="dir-badge dir-badge--verified">Booking Confirmed</span>' +
              '<h3>Reference: ' + esc(bk.referenceCode) + '</h3>' +
              '<p style="margin:0 0 14px;color:var(--dt-pine);font-size:.9rem;">' + esc(bk.listingName) + (bk.batchName ? ' &bull; ' + esc(bk.batchName) + ' (' + esc(bk.timeSlot) + ')' : '') + '</p>' +
              '<a href="student-dashboard.html" class="dir-btn-primary">View in Student Portal &rarr;</a>';
            bookingForm.hidden = true;
            setStep(3);
          } catch (err) {
            if (err.status === 401) {
              global.location.href = 'student-login.html?returnTo=' + returnUrl;
              return;
            }
            st.className = 'dt-feedback dt-feedback--error is-visible';
            st.textContent = err.message || 'Booking failed. Please check your details.';
            reviewBox.hidden = true;
            submitBtn.hidden = false;
            setStep(2);
          } finally {
            finalConfirmBtn.disabled = false;
          }
        });
      }

      /* ---- Quick Enquiry Submit ---- */
      doc.getElementById('enquiry-form').addEventListener('submit', async function (e) {
        e.preventDefault();
        const st = doc.getElementById('enq-status');
        const btn = doc.getElementById('enq-submit-btn');
        btn.disabled = true;
        try {
          await global.ONBORDS_API.post('/api/enquiries', {
            listingId: item.id,
            name: doc.getElementById('enq-name').value.trim(),
            email: doc.getElementById('enq-email').value.trim(),
            phone: doc.getElementById('enq-phone').value.trim(),
            message: doc.getElementById('enq-msg').value.trim()
          });
          st.className = 'dt-feedback dt-feedback--success is-visible';
          st.textContent = 'Enquiry sent! The institute will follow up shortly.';
          e.target.reset();
        } catch (err) {
          st.className = 'dt-feedback dt-feedback--error is-visible';
          st.textContent = err.message || 'Could not send enquiry.';
        } finally {
          btn.disabled = false;
        }
      });

      /* ---- Review Submit ---- */
      doc.getElementById('review-form').addEventListener('submit', async function (e) {
        e.preventDefault();
        const st = doc.getElementById('rev-status');
        try {
          await global.ONBORDS_API.post('/api/listings/' + encodeURIComponent(item.id) + '/reviews', {
            rating: Number(doc.getElementById('rev-rating').value),
            comment: doc.getElementById('rev-comment').value.trim()
          });
          global.location.reload();
        } catch (err) {
          st.className = 'dt-feedback dt-feedback--error is-visible';
          st.textContent = err.status === 401 ? 'Please sign in as a Student or Parent to post a review.' : (err.message || 'Could not submit review.');
        }
      });

      /* ---- Similar Programs ---- */
      if (relatedEl) {
        const usedImgs = new Set();
        relatedEl.innerHTML = related.map((r, idx) =>
          global.ONBOARDS_DIR
            ? global.ONBOARDS_DIR.renderPremiumCard(r, idx, usedImgs)
            : global.ONBORDS_UI.renderListingCard(r)
        ).join('');
        if (global.ONBOARDS_DIR) global.ONBOARDS_DIR.observeReveals(relatedEl);
      }
    } catch (err) {
      root.innerHTML = '<div class="dir-state-box"><h3>Could not load listing details</h3><p>Please refresh or return to the directory.</p><a class="dir-btn-primary" href="category.html">Back to Directory</a></div>';
    }
  }

  doc.addEventListener('DOMContentLoaded', init);
})(window);
