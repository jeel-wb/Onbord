(function (global) {
  'use strict';

  const doc = global.document;
  const params = new URLSearchParams(global.location.search);
  const id = params.get('id');
  const esc = (s) => (global.ONBORDS_UI ? global.ONBORDS_UI.esc(s) : String(s || ''));

  async function init() {
    const root = doc.getElementById('listing-details-root');
    const relatedEl = doc.getElementById('related-listings-grid');
    if (!root || !global.ONBORDS_API) return;

    try {
      let targetId = id;
      if (!targetId) {
        const listRes = await global.ONBORDS_API.get('/api/listings?limit=1');
        targetId = listRes.items?.[0]?.id;
      }
      if (!targetId) {
        root.innerHTML = '<p>Listing not found.</p>';
        return;
      }

      const [data, meRes] = await Promise.all([
        global.ONBORDS_API.get('/api/listings/' + encodeURIComponent(targetId)),
        global.ONBORDS_API.get('/api/auth/me').catch(() => ({ user: null }))
      ]);

      const item = data.listing;
      const images = data.images || [];
      const batches = data.batches || [];
      const schedules = data.schedules || [];
      const reviews = data.reviews || [];
      const related = data.related || [];
      const user = meRes.user || null;

      global.ONBORDS_UI?.trackRecentView(item.id);
      doc.title = item.name + ' — ONBORDS Ahmedabad';

      const thumbsHtml = images.map(function (img, idx) {
        return '<button type="button" class="details-thumb ' + (idx === 0 ? 'is-active' : '') + '" data-thumb-src="' + esc(img.image_url) + '"><img src="' + esc(img.image_url) + '" alt="' + esc(img.caption || item.name) + '" loading="lazy"></button>';
      }).join('');

      const batchCardsHtml = batches.map(function (b, idx) {
        const full = b.seats_available <= 0;
        return (
          '<label class="batch-option-card ' + (full ? 'is-full' : '') + '">' +
            '<input type="radio" name="batchChoice" value="' + b.id + '" ' + (idx === 0 && !full ? 'checked' : '') + (full ? ' disabled' : '') + '>' +
            '<div>' +
              '<strong>' + esc(b.batch_name) + '</strong>' +
              '<span>' + esc(b.days_label) + ' • ' + esc(b.time_slot) + '</span>' +
              '<em>' + (full ? 'Batch Full' : (b.seats_available + ' of ' + b.seats_total + ' seats available')) + '</em>' +
            '</div>' +
          '</label>'
        );
      }).join('');

      const schedHtml = schedules.map(function (s) {
        return '<li><strong>' + esc(s.day_of_week) + '</strong><span>' + esc(s.start_time) + ' – ' + esc(s.end_time) + '</span></li>';
      }).join('');

      const syllabusItems = (item.syllabus || '').split('|').map((s) => s.trim()).filter(Boolean);
      const syllabusHtml = syllabusItems.length
        ? '<div class="details-syllabus"><h3>Curriculum &amp; Syllabus</h3><ul>' + syllabusItems.map((m) => '<li>' + esc(m) + '</li>').join('') + '</ul></div>'
        : '';

      const instLink = item.owner_user_id
        ? ('<a href="institute-details.html?id=partner-' + encodeURIComponent(item.owner_user_id) + '" class="linklike">' + esc(item.institute_name || item.name) + ' &rarr;</a>')
        : ('<a href="institute-details.html?id=' + encodeURIComponent(item.id) + '" class="linklike">' + esc(item.institute_name || item.name) + ' &rarr;</a>');

      const reviewsHtml = reviews.length
        ? reviews.map(function (r) {
            return '<div class="review-item"><strong>' + esc(r.author_name) + ' • ★ ' + r.rating + '/5</strong><p>' + esc(r.comment) + '</p></div>';
          }).join('')
        : '<p style="color:var(--text-secondary);font-size:.9rem;">No reviews yet. Sign in to add the first review.</p>';

      const defaultDate = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

      root.innerHTML =
        '<nav class="bms-breadcrumb" aria-label="Breadcrumb">' +
          '<a href="index.html">Home</a> &rsaquo; ' +
          '<a href="category.html?id=' + encodeURIComponent(item.category_id) + '">' + esc(item.category_name) + '</a> &rsaquo; ' +
          '<span>' + esc(item.name) + '</span>' +
        '</nav>' +

        '<div class="details-layout">' +
          '<div class="details-main">' +
            '<div class="details-gallery">' +
              '<div class="details-gallery__hero">' +
                '<img id="details-main-img" src="' + esc(item.image_url) + '" alt="' + esc(item.name) + '">' +
                '<div class="listing-card__badges">' +
                  '<span class="listing-badge--stream">' + esc(item.category_name) + '</span>' +
                  '<span class="listing-badge--demo ' + (item.is_verified ? 'is-verified' : '') + '">' + esc(item.is_verified ? 'Verified Partner' : item.badge) + '</span>' +
                '</div>' +
              '</div>' +
              (thumbsHtml ? '<div class="details-thumbs">' + thumbsHtml + '</div>' : '') +
            '</div>' +

            '<div class="details-info-card">' +
              '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">' +
                '<div>' +
                  '<p class="label">' + esc(item.locality_name) + ', Ahmedabad • ' + esc(item.zone) + ' (PIN ' + esc(item.pin) + ') • ' + esc(item.mode) + '</p>' +
                  '<h1 class="wide" style="margin-top:6px;">' + esc(item.name) + '</h1>' +
                  '<p style="margin-top:6px;font-size:.92rem;color:var(--text-secondary);">Offered by: ' + instLink + '</p>' +
                '</div>' +
                '<button type="button" class="btn btn-sm ' + (data.isFavourited ? '' : 'btn-ghost') + '" id="fav-toggle-btn">' + (data.isFavourited ? '♥ Saved' : '♡ Save') + '</button>' +
              '</div>' +
              '<p style="color:var(--text-secondary);margin-top:14px;line-height:1.65;">' + esc(item.full_description) + '</p>' +
              '<div class="details-specs-grid">' +
                '<div class="details-spec"><strong>Fee / Pricing</strong><span>' + esc(item.price_label || 'Contact for Fee') + '</span></div>' +
                '<div class="details-spec"><strong>Duration</strong><span>' + esc(item.duration || 'Academic Term') + '</span></div>' +
                '<div class="details-spec"><strong>Eligibility</strong><span>' + esc(item.eligibility || item.target_audience) + '</span></div>' +
                '<div class="details-spec"><strong>Instructor / Lead</strong><span>' + esc(item.instructor_name || 'Faculty Lead') + '</span></div>' +
                '<div class="details-spec"><strong>Facilities</strong><span>' + esc(item.facilities || 'Classroom & Study Material') + '</span></div>' +
                '<div class="details-spec"><strong>Address</strong><span>' + esc(item.address || item.locality_name + ', Ahmedabad') + ' (<a href="' + esc(item.map_url) + '" target="_blank" rel="noopener">Map &#8599;</a>)</span></div>' +
              '</div>' +
              syllabusHtml +
              (schedHtml ? '<div class="details-schedules"><h3>Weekly Schedule</h3><ul>' + schedHtml + '</ul></div>' : '') +
            '</div>' +

            '<div class="details-info-card">' +
              '<h3>Reviews &amp; Ratings ' + (item.rating && item.review_count > 0 ? '(★ ' + item.rating + ' / 5 • ' + item.review_count + ' reviews)' : '') + '</h3>' +
              '<div class="reviews-list" id="reviews-list">' + reviewsHtml + '</div>' +
              '<form id="review-form" class="details-inquiry-form" style="margin-top:16px;">' +
                '<div class="details-inquiry-row">' +
                  '<select id="rev-rating"><option value="5">5 Stars</option><option value="4">4 Stars</option><option value="3">3 Stars</option><option value="2">2 Stars</option><option value="1">1 Star</option></select>' +
                  '<input type="text" id="rev-comment" placeholder="Write your review (sign in required)..." required>' +
                '</div>' +
                '<button type="submit" class="btn btn-sm">Submit Review</button>' +
                '<p id="rev-status" class="form-feedback-box" role="status"></p>' +
              '</form>' +
            '</div>' +
          '</div>' +

          '<aside class="details-booking-aside" id="book-panel">' +
            '<div class="booking-panel-card">' +
              '<p class="label">Step-by-Step Seat Reservation</p>' +
              '<h2>Book This ' + esc(item.category_name) + '</h2>' +
              '<p class="booking-price">' + esc(item.price_label || 'Contact for Fee') + '</p>' +

              '<div id="booking-confirmation-box" class="booking-confirm-box" hidden></div>' +

              '<form id="booking-form" class="admin-form">' +
                (batchCardsHtml ? '<div class="batch-picker"><span class="label" style="margin-bottom:6px;display:block;">1. Choose Batch</span>' + batchCardsHtml + '</div>' : '') +
                '<label><span>2. Preferred Start Date</span><input type="date" id="book-date" value="' + defaultDate + '" required></label>' +
                '<label><span>3. Participant Full Name</span><input type="text" id="book-name" value="' + esc(user?.name || '') + '" placeholder="Student or Parent Name" required></label>' +
                '<label><span>Email Address</span><input type="email" id="book-email" value="' + esc(user?.email || '') + '" placeholder="you@example.com" required></label>' +
                '<label><span>Phone Number</span><input type="tel" id="book-phone" value="' + esc(user?.phone || '') + '" placeholder="+91 9876543210" required></label>' +
                '<label><span>Notes (Optional)</span><textarea id="book-notes" rows="2" placeholder="Questions or preferred timing..."></textarea></label>' +
                '<button type="submit" class="btn btn-block" id="book-submit-btn">Confirm Booking Request</button>' +
                '<p id="book-status" class="form-feedback-box" role="status"></p>' +
              '</form>' +
              '<hr style="border:0;border-top:1px solid var(--line);margin:18px 0;">' +
              '<form id="enquiry-form" class="admin-form">' +
                '<h3 style="font:700 1rem/1.3 var(--display);">Quick Enquiry</h3>' +
                '<input type="text" id="enq-name" value="' + esc(user?.name || '') + '" placeholder="Your Name" required>' +
                '<input type="email" id="enq-email" value="' + esc(user?.email || '') + '" placeholder="Your Email" required>' +
                '<input type="tel" id="enq-phone" value="' + esc(user?.phone || '') + '" placeholder="Mobile Number" required>' +
                '<textarea id="enq-msg" rows="2" placeholder="Ask about fees, syllabus, or demo class..." required></textarea>' +
                '<button type="submit" class="btn btn-sm btn-ghost">Send Enquiry</button>' +
                '<p id="enq-status" class="form-feedback-box" role="status"></p>' +
              '</form>' +
            '</div>' +
          '</aside>' +
        '</div>';

      // Gallery thumbnails
      root.querySelectorAll('[data-thumb-src]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          doc.getElementById('details-main-img').src = btn.getAttribute('data-thumb-src');
          root.querySelectorAll('.details-thumb').forEach((b) => b.classList.toggle('is-active', b === btn));
        });
      });

      // Save/Favourite
      const favBtn = doc.getElementById('fav-toggle-btn');
      favBtn.addEventListener('click', async function () {
        try {
          const r = await global.ONBORDS_API.post('/api/listings/' + encodeURIComponent(item.id) + '/favourite', {});
          favBtn.textContent = r.favourited ? '♥ Saved' : '♡ Save';
          favBtn.classList.toggle('btn-ghost', !r.favourited);
        } catch (err) {
          if (err.status === 401) global.location.href = 'student-login.html';
        }
      });

      // Booking submit
      doc.getElementById('booking-form').addEventListener('submit', async function (e) {
        e.preventDefault();
        const st = doc.getElementById('book-status');
        const confirmBox = doc.getElementById('booking-confirmation-box');
        const chosenBatch = root.querySelector('input[name="batchChoice"]:checked')?.value || null;

        try {
          const res = await global.ONBORDS_API.post('/api/bookings', {
            listingId: item.id,
            batchId: chosenBatch ? Number(chosenBatch) : null,
            preferredDate: doc.getElementById('book-date').value,
            participantName: doc.getElementById('book-name').value.trim(),
            participantEmail: doc.getElementById('book-email').value.trim(),
            participantPhone: doc.getElementById('book-phone').value.trim(),
            notes: doc.getElementById('book-notes').value.trim()
          });

          const bk = res.booking;
          confirmBox.hidden = false;
          confirmBox.innerHTML =
            '<p class="label" style="color:#047857;">Booking Confirmed (Pending Institute Review)</p>' +
            '<h3>Reference: ' + esc(bk.referenceCode) + '</h3>' +
            '<p>' + esc(bk.listingName) + (bk.batchName ? ' • ' + esc(bk.batchName) + ' (' + esc(bk.timeSlot) + ')' : '') + '</p>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">' +
              '<a href="student-dashboard.html" class="btn btn-sm">View in Student Portal</a>' +
            '</div>';
          st.className = 'form-feedback-box';
          st.textContent = '';
          e.target.hidden = true;
        } catch (err) {
          st.className = 'form-feedback-box form-feedback-box--error is-visible';
          st.textContent = err.message;
        }
      });

      // Enquiry submit
      doc.getElementById('enquiry-form').addEventListener('submit', async function (e) {
        e.preventDefault();
        const st = doc.getElementById('enq-status');
        try {
          await global.ONBORDS_API.post('/api/enquiries', {
            listingId: item.id,
            name: doc.getElementById('enq-name').value.trim(),
            email: doc.getElementById('enq-email').value.trim(),
            phone: doc.getElementById('enq-phone').value.trim(),
            message: doc.getElementById('enq-msg').value.trim()
          });
          st.className = 'form-feedback-box form-feedback-box--success is-visible';
          st.textContent = 'Enquiry submitted and saved to the platform.';
          e.target.reset();
        } catch (err) {
          st.className = 'form-feedback-box form-feedback-box--error is-visible';
          st.textContent = err.message;
        }
      });

      // Review submit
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
          st.className = 'form-feedback-box form-feedback-box--error is-visible';
          st.textContent = err.status === 401 ? 'Please sign in as a Student or Parent to post a review.' : err.message;
        }
      });

      // Related listings
      relatedEl.innerHTML = related.map((r) => global.ONBORDS_UI.renderListingCard(r)).join('');
    } catch (err) {
      root.innerHTML = '<p style="color:#DC2626;">Could not load listing details.</p>';
    }
  }

  doc.addEventListener('DOMContentLoaded', init);
})(window);
