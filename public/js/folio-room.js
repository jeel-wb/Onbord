(function (global) {
  'use strict';

  // 12 Real ONBOARDS Ahmedabad Education & Event Cards (with verified local images)
  const FALLBACK_PROGRAMS = [
    { id: 'ob-tuition-navrangpura', title: 'Navrangpura Foundation Maths & Science', author: 'Navrangpura, Ahmedabad', category: 'Tuitions', fee: '₹1,800/mo', seats: '8 seats left', score: '4.9', cover: '#163832', spine: '#0B2B26', endpaper: '#DAF1DE', tilt: -16, img: '/assets/images/stream-tuition.webp', href: '/category.html?id=tuition', note: 'Small-batch CBSE & GSEB Maths & Science foundation tuition with weekly tests in Navrangpura.' },
    { id: 'ob-event-stem-vastrapur', title: 'Weekend Robotics & Mini-Rover Lab', author: 'Vastrapur, Ahmedabad', category: 'Events', fee: '₹499', seats: '12 seats left', score: '4.8', cover: '#235347', spine: '#163832', endpaper: '#DAF1DE', tilt: 12, img: '/assets/images/illus-maker-labs.webp', href: '/kids', note: 'Hands-on sensor robotics and block coding workshop for curious learners ages 8–16 in Vastrapur.' },
    { id: 'ob-course-fullstack', title: 'Full-Stack Web & UI Engineering Track', author: 'Satellite, Ahmedabad', category: 'Courses', fee: '₹3,500/term', seats: '6 seats left', score: '4.9', cover: '#0B2B26', spine: '#051F20', endpaper: '#DAF1DE', tilt: -8, img: '/assets/images/photo-coding-bootcamp.webp', href: '/category.html?id=course', note: 'Project-driven web development, React, and Node.js studio batch with live Ahmedabad mentors.' },
    { id: 'ob-inst-paldi-design', title: 'Paldi School of Design & Architecture', author: 'Paldi, Ahmedabad', category: 'Institutes', fee: '₹4,800/term', seats: '10 seats left', score: '4.9', cover: '#1B4B3E', spine: '#0D2F27', endpaper: '#DAF1DE', tilt: 15, img: '/assets/images/illus-tuitions.webp', href: '/category.html?id=institution', note: 'Portfolio studio and NATA/NID design foundation institute in Paldi with verified faculty.' },
    { id: 'ob-course-spoken-cg', title: 'CG Road Spoken English & IELTS Lab', author: 'CG Road, Ahmedabad', category: 'Courses', fee: '₹2,900/term', seats: '9 seats left', score: '4.7', cover: '#235347', spine: '#14362E', endpaper: '#DAF1DE', tilt: -13, img: '/assets/images/forest-education-studio.webp', href: '/category.html?id=course', note: 'Interactive communication, public speaking, and IELTS band prep studio on CG Road.' },
    { id: 'ob-event-playzone-bopal', title: 'Bopal Soft-Play & Sensory Arena', author: 'Bopal, Ahmedabad', category: 'Events', fee: '₹350', seats: 'Open slots', score: '4.8', cover: '#163832', spine: '#0A2521', endpaper: '#DAF1DE', tilt: 9, img: '/assets/images/illus-playzones.webp', href: '/playzone', note: 'Sanitized indoor kids soft-play arena in Bopal with verified guardian QR Pickup Pass safety.' },
    { id: 'ob-tuition-commerce', title: 'Commerce & Accountancy Board Circle', author: 'Prahladnagar, Ahmedabad', category: 'Tuitions', fee: '₹2,200/mo', seats: '5 seats left', score: '4.8', cover: '#1E4D40', spine: '#103128', endpaper: '#DAF1DE', tilt: -18, img: '/assets/images/stream-tuition.webp', href: '/category.html?id=tuition', note: 'Std 11–12 Accountancy, Statistics, and Economics coaching with paper-solving clinics.' },
    { id: 'ob-inst-library-ellis', title: 'Ellisbridge Heritage Academic Library', author: 'Ellisbridge, Ahmedabad', category: 'Institutes', fee: '₹900/mo', seats: '14 desks', score: '4.9', cover: '#051F20', spine: '#031415', endpaper: '#DAF1DE', tilt: 11, img: '/assets/images/photo-library-reading.webp', href: '/category.html?id=other', note: 'Quiet air-conditioned study desks, competitive exam reference shelves, and Wi-Fi reading hall.' },
    { id: 'ob-event-story-satellite', title: 'Free Bilingual Story & Puppet Circle', author: 'Satellite, Ahmedabad', category: 'Events', fee: 'Free ₹0', seats: '18 seats left', score: '4.9', cover: '#2B6153', spine: '#193E35', endpaper: '#DAF1DE', tilt: -6, img: '/assets/images/forest-events-workshop.webp', href: '/kids', note: 'Honest ₹0 free weekend English & Gujarati storytelling and puppet theatre for ages 3–8.' },
    { id: 'ob-course-python-sat', title: 'Satellite Data Analytics & Python Track', author: 'Satellite, Ahmedabad', category: 'Courses', fee: '₹4,500/term', seats: '7 seats left', score: '4.8', cover: '#163832', spine: '#0B2420', endpaper: '#DAF1DE', tilt: 17, img: '/assets/images/stream-course.webp', href: '/category.html?id=course', note: 'Hands-on Python, SQL, and dashboard analytics cohort for college students and working learners.' },
    { id: 'ob-tuition-humanities', title: 'Paldi Humanities & Social Sciences Batch', author: 'Paldi, Ahmedabad', category: 'Tuitions', fee: '₹1,600/mo', seats: '11 seats left', score: '4.7', cover: '#235347', spine: '#13352D', endpaper: '#DAF1DE', tilt: -12, img: '/assets/images/learning-studio.webp', href: '/category.html?id=tuition', note: 'History, Political Science, Geography, and English Literature coaching for CBSE & ICSE.' },
    { id: 'ob-inst-hackathon', title: 'Vastrapur Weekend Coding Hackathon', author: 'Vastrapur, Ahmedabad', category: 'Institutes', fee: '₹299', seats: '20 seats left', score: '4.8', cover: '#0B2B26', spine: '#051A17', endpaper: '#DAF1DE', tilt: 7, img: '/assets/images/photo-robotics-workshop.webp', href: '/category.html?id=event', note: 'One-day Ahmedabad student build sprint with local engineering mentors and demo showcase.' }
  ];

  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function mapCategory(rawCat) {
    const c = String(rawCat || '').toLowerCase();
    if (c.includes('tuition')) return 'Tuitions';
    if (c.includes('course')) return 'Courses';
    if (c.includes('event') || c.includes('camp') || c.includes('playzone') || c.includes('workshop')) return 'Events';
    return 'Institutes';
  }

  async function loadPrograms() {
    try {
      if (!global.ONBORDS_API) return FALLBACK_PROGRAMS;
      const res = await global.ONBORDS_API.get('/api/listings?limit=12');
      const live = (res && Array.isArray(res.items)) ? res.items : [];
      if (live.length < 6) return FALLBACK_PROGRAMS;
      return live.slice(0, 12).map((item, i) => {
        const fb = FALLBACK_PROGRAMS[i % FALLBACK_PROGRAMS.length];
        const feeNum = Number(item.fee_min ?? item.price ?? 0);
        return {
          id: String(item.id || fb.id),
          title: item.name || item.title || fb.title,
          author: (item.locality_name || item.locality || 'Ahmedabad'),
          category: mapCategory(item.category_id || item.category_name || item.category),
          fee: feeNum === 0 ? 'Free ₹0' : '₹' + feeNum.toLocaleString('en-IN'),
          seats: item.seats_available ? (item.seats_available + ' seats') : 'Open seats',
          score: String(item.rating_avg || item.rating || fb.score),
          cover: fb.cover,
          spine: fb.spine,
          endpaper: fb.endpaper,
          tilt: fb.tilt,
          img: item.image_url || item.cover_image || fb.img,
          href: '/listing-details.html?id=' + encodeURIComponent(item.id),
          note: item.short_description || item.description || fb.note
        };
      });
    } catch (_) {
      return FALLBACK_PROGRAMS;
    }
  }

  async function initFolioRoom() {
    const root = document.getElementById('ob-folio-room');
    if (!root || root.dataset.frInit === '1') return;
    root.dataset.frInit = '1';

    const BOOKS = await loadPrograms();

    const stage = root.querySelector('#fr-stage');
    const searchInput = root.querySelector('#fr-search-input');
    const searchResults = root.querySelector('#fr-search-results');
    const shelfBtn = root.querySelector('#fr-shelf-btn');
    const shelfCountEl = root.querySelector('#fr-shelf-count');
    const shelfDropdown = root.querySelector('#fr-shelf-dropdown');
    const shelfGrid = root.querySelector('#fr-shelf-grid');
    const miniBook = root.querySelector('#fr-mini-book');
    const miniInner = root.querySelector('#fr-mini-book-inner');
    const ctaBtn = root.querySelector('#fr-cta-btn');
    const switchBtns = root.querySelectorAll('[data-fr-layout]');
    const chipBtns = root.querySelectorAll('[data-fr-cat]');
    const tooltip = root.querySelector('#fr-tooltip');
    const toast = root.querySelector('#fr-toast');
    const closeBtn = root.querySelector('#fr-close-btn');
    const prevBtn = root.querySelector('#fr-prev-btn');
    const nextBtn = root.querySelector('#fr-next-btn');

    const fpKicker = root.querySelector('#fr-fp-kicker');
    const fpTitle = root.querySelector('#fr-fp-title');
    const fpAuthor = root.querySelector('#fr-fp-author');
    const fpPages = root.querySelector('#fr-fp-pages');
    const fpEdition = root.querySelector('#fr-fp-edition');
    const fpScore = root.querySelector('#fr-fp-score');
    const fpNote = root.querySelector('#fr-fp-note');
    const fpReadBtn = root.querySelector('#fr-fp-read');
    const fpSaveBtn = root.querySelector('#fr-fp-save');

    // Update chip counts dynamically
    chipBtns.forEach((btn) => {
      const cat = btn.getAttribute('data-fr-cat');
      const cnt = BOOKS.filter((b) => b.category === cat).length;
      const sp = btn.querySelector('span');
      if (sp) sp.textContent = String(cnt);
    });

    let W = root.clientWidth || 1000;
    let H = root.clientHeight || 680;
    let BW = 152, BH = 202, D = 13;
    let ringPts = [];
    let layout = 'orbit';
    let activeCat = '';
    let searchQuery = '';
    let focusIdx = -1;
    let hoverIdx = -1;
    let dragIdx = -1;
    let openTimer = null;
    let phase = 0;
    let phaseV = 0;
    let mx = 0.5, my = 0.5;
    let px = 0, py = 0;
    let dragStart = null;
    let stageDragging = false;
    let stageLastX = 0;
    let toastTimer = null;
    let selSearchIdx = -1;
    let miniIdx = 0;
    let shelf = [];
    try { shelf = JSON.parse(localStorage.getItem('onboards_student_shortlist') || '[]'); } catch (_) {}

    function showToast(msg) {
      toast.textContent = msg;
      toast.classList.add('is-show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('is-show'), 1900);
    }

    function computeMetrics() {
      W = root.clientWidth || 1000;
      H = root.clientHeight || 680;
      const mobile = W < 760;
      BW = mobile ? Math.min(W * 0.28, 130) : Math.max(126, Math.min(W * 0.122, 190));
      BH = BW * 1.327;
      D = BW * 0.085;
      root.style.setProperty('--w', BW + 'px');
      root.style.setProperty('--h', BH + 'px');
      root.style.setProperty('--d', D + 'px');

      const rx = mobile ? W * 0.46 : W * 0.41;
      const ry = mobile ? H * 0.41 : H * 0.41;
      const cx = W * 0.5;
      const cy = H * 0.54;
      const N = 720;
      const raw = [];
      let total = 0;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const x = cx + Math.sign(ca) * Math.pow(Math.abs(ca), 0.5) * rx;
        const y = cy + Math.sign(sa) * Math.pow(Math.abs(sa), 0.5) * ry;
        if (i > 0) total += Math.hypot(x - raw[i - 1].x, y - raw[i - 1].y);
        raw.push({ x, y, s: total });
      }
      ringPts = [];
      for (let i = 0; i < N; i++) {
        const target = (i / N) * total;
        let lo = 0, hi = N;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (raw[mid].s < target) lo = mid + 1; else hi = mid;
        }
        ringPts.push(raw[Math.min(lo, N)]);
      }
    }

    function sampleRing(u) {
      const n = ringPts.length;
      if (!n) return { x: W / 2, y: H / 2 };
      const wrapped = ((u % 1) + 1) % 1;
      return ringPts[Math.floor(wrapped * n)] || ringPts[0];
    }

    const items = BOOKS.map((b, i) => {
      const seed = Math.sin(i * 91.7) * 0.5 + 0.5;
      const shadowEl = document.createElement('div');
      shadowEl.className = 'fr-bshadow';
      stage.appendChild(shadowEl);

      const el = document.createElement('div');
      el.className = 'fr-book';
      el.style.setProperty('--cover', b.cover);
      el.style.setProperty('--spine', b.spine);
      el.style.setProperty('--endpaper', b.endpaper);
      el.innerHTML =
        '<div class="fr-b3d">' +
          '<div class="fr-face fr-back"></div>' +
          '<div class="fr-face fr-spine"></div>' +
          '<div class="fr-face fr-fore"></div>' +
          '<div class="fr-face fr-top-edge"></div>' +
          '<div class="fr-face fr-bot-edge"></div>' +
          '<div class="fr-face fr-page1">' +
            '<div>' +
              '<div class="fr-p1-cat">' + esc(b.category) + ' · AHMEDABAD</div>' +
              '<div class="fr-p1-title">' + esc(b.title) + '</div>' +
              '<p class="fr-p1-note">' + esc(b.note) + '</p>' +
            '</div>' +
            '<div class="fr-p1-foot"><span>' + esc(b.fee) + '</span><span>★ ' + esc(b.score) + '</span></div>' +
          '</div>' +
          '<div class="fr-face fr-front">' +
            '<div class="fr-cv">' +
              '<img src="' + esc(b.img) + '" alt="' + esc(b.title) + '" draggable="false">' +
              '<div class="fr-cv__overlay">' +
                '<span class="fr-cv__pill">' + esc(b.category) + '</span>' +
                '<div class="fr-cv__title">' + esc(b.title) + '</div>' +
                '<div class="fr-cv__loc">' + esc(b.author.replace(', Ahmedabad', '')) + ' · ' + esc(b.fee) + '</div>' +
              '</div>' +
              '<div class="fr-sheen"></div>' +
            '</div>' +
            '<div class="fr-inside"></div>' +
          '</div>' +
        '</div>';
      stage.appendChild(el);

      const state = {
        book: b, i, seed, el, shadowEl,
        tilt: b.tilt,
        released: false,
        p: { x: W / 2, y: H / 2, z: 0, rx: 0, ry: 0, rz: b.tilt, s: 0.15, o: 0, open: 0 },
        v: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 0, o: 0, open: 0 }
      };

      el.addEventListener('pointerenter', () => { if (focusIdx < 0 && dragIdx < 0) hoverIdx = i; });
      el.addEventListener('pointerleave', () => { if (hoverIdx === i) hoverIdx = -1; });
      el.addEventListener('pointerdown', (e) => {
        if (focusIdx >= 0) return;
        e.stopPropagation();
        el.setPointerCapture(e.pointerId);
        dragIdx = i;
        hoverIdx = -1;
        const rect = root.getBoundingClientRect();
        dragStart = { sx: e.clientX, sy: e.clientY, lx: e.clientX - rect.left, ly: e.clientY - rect.top, vx: 0, vy: 0, moved: 0, lt: performance.now() };
      });
      el.addEventListener('pointermove', (e) => {
        if (dragIdx !== i || !dragStart) return;
        const rect = root.getBoundingClientRect();
        const nx = e.clientX - rect.left, ny = e.clientY - rect.top;
        const now = performance.now();
        const dt = Math.max(8, now - dragStart.lt);
        dragStart.vx = (nx - dragStart.lx) / (dt / 16.67);
        dragStart.vy = (ny - dragStart.ly) / (dt / 16.67);
        dragStart.moved += Math.hypot(nx - dragStart.lx, ny - dragStart.ly);
        dragStart.lx = nx; dragStart.ly = ny; dragStart.lt = now;
      });
      el.addEventListener('pointerup', () => {
        if (dragIdx !== i || !dragStart) return;
        const wasClick = dragStart.moved < 6;
        const vx = dragStart.vx, vy = dragStart.vy;
        dragIdx = -1; dragStart = null;
        if (wasClick) {
          openFocus(i);
        } else {
          state.v.x = vx * 60; state.v.y = vy * 60;
          showToast('Snapped back to Ahmedabad orbit.');
        }
      });

      return state;
    });

    function isActive(b) {
      if (activeCat && b.category !== activeCat) return false;
      if (searchQuery) {
        const q = norm(searchQuery);
        if (!norm(b.title + ' ' + b.author + ' ' + b.category).includes(q)) return false;
      }
      return true;
    }

    function updateShelfUI() {
      shelfCountEl.textContent = String(shelf.length);
      if (focusIdx >= 0) {
        const saved = shelf.includes(BOOKS[focusIdx].id);
        fpSaveBtn.classList.toggle('is-saved', saved);
        fpSaveBtn.textContent = saved ? 'Shortlisted ✓' : 'Save to Shortlist';
      }
      if (!shelf.length) {
        shelfGrid.innerHTML = '<div style="grid-column:1/-1;font-size:12px;color:#5A6E68;padding:10px 0;text-align:center;">No programs shortlisted yet.</div>';
      } else {
        shelfGrid.innerHTML = shelf.map((id) => {
          const idx = BOOKS.findIndex((b) => b.id === id);
          if (idx < 0) return '';
          const b = BOOKS[idx];
          return '<button type="button" class="fr-shelf-mini" data-shelf-open="' + idx + '" title="' + esc(b.title) + '">' +
            '<div class="fr-shelf-mini__cov" style="background:' + b.cover + ';"><img src="' + esc(b.img) + '" alt="' + esc(b.title) + '"></div></button>';
        }).join('');
      }
    }

    function openFocus(idx) {
      focusIdx = idx;
      hoverIdx = -1;
      root.classList.add('is-focus');
      const b = BOOKS[idx];
      fpKicker.textContent = b.category + ' · AHMEDABAD';
      fpTitle.textContent = b.title;
      fpAuthor.textContent = b.author;
      fpPages.textContent = b.fee;
      fpEdition.textContent = b.seats;
      fpScore.textContent = '★ ' + b.score;
      fpNote.textContent = b.note;
      fpReadBtn.href = b.href;
      updateShelfUI();
      clearTimeout(openTimer);
      items.forEach((it) => { it.targetOpen = 0; });
      openTimer = setTimeout(() => { if (focusIdx === idx) items[idx].targetOpen = 0.92; }, 580);
    }

    function closeFocus() {
      focusIdx = -1;
      clearTimeout(openTimer);
      items.forEach((it) => { it.targetOpen = 0; });
      root.classList.remove('is-focus');
    }

    function setLayout(next) {
      if (layout === next) return;
      layout = next;
      root.classList.toggle('is-grid', layout === 'grid');
      ctaBtn.innerHTML = layout === 'grid'
        ? 'Back to Orbit <span class="fr-cta__arr" aria-hidden="true">&rarr;</span>'
        : 'View All Cards <span class="fr-cta__arr" aria-hidden="true">&rarr;</span>';
      switchBtns.forEach((btn) => btn.classList.toggle('is-active', btn.getAttribute('data-fr-layout') === layout));
      items.forEach((it) => { it.v.rz += (Math.random() - 0.5) * 400; it.v.z += 240; });
    }

    function renderMini() {
      const b = BOOKS[miniIdx % BOOKS.length];
      miniInner.style.backgroundColor = b.cover;
      miniInner.innerHTML = '<img src="' + esc(b.img) + '" alt="">';
    }
    renderMini();
    setInterval(() => {
      miniIdx = (miniIdx + 1) % BOOKS.length;
      miniInner.style.transform = 'rotateY(90deg)';
      setTimeout(() => { renderMini(); miniInner.style.transform = 'rotateY(0deg)'; }, 220);
    }, 2600);

    miniBook.addEventListener('click', () => {
      items.forEach((it) => { it.tilt = (Math.random() - 0.5) * 30; it.v.rz += (Math.random() - 0.5) * 480; it.v.z += 260; });
      phaseV += 0.25;
      showToast('Ahmedabad picks shuffled');
    });

    ctaBtn.addEventListener('click', () => setLayout(layout === 'orbit' ? 'grid' : 'orbit'));
    switchBtns.forEach((btn) => btn.addEventListener('click', () => setLayout(btn.getAttribute('data-fr-layout'))));
    chipBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = btn.getAttribute('data-fr-cat');
        activeCat = activeCat === c ? '' : c;
        chipBtns.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-fr-cat') === activeCat));
      });
    });

    closeBtn.addEventListener('click', closeFocus);
    prevBtn.addEventListener('click', () => { if (focusIdx >= 0) openFocus((focusIdx - 1 + BOOKS.length) % BOOKS.length); });
    nextBtn.addEventListener('click', () => { if (focusIdx >= 0) openFocus((focusIdx + 1) % BOOKS.length); });

    fpSaveBtn.addEventListener('click', () => {
      if (focusIdx < 0) return;
      const b = BOOKS[focusIdx];
      if (shelf.includes(b.id)) {
        shelf = shelf.filter((id) => id !== b.id);
        localStorage.setItem('onboards_student_shortlist', JSON.stringify(shelf));
        updateShelfUI();
        showToast('Removed from shortlist');
        return;
      }
      shelf.push(b.id);
      localStorage.setItem('onboards_student_shortlist', JSON.stringify(shelf));
      const bookRect = items[focusIdx].el.getBoundingClientRect();
      const targetRect = shelfBtn.getBoundingClientRect();
      const clone = document.createElement('div');
      clone.className = 'fr-fly-clone';
      clone.style.cssText = 'left:' + bookRect.left + 'px;top:' + bookRect.top + 'px;width:' + bookRect.width + 'px;height:' + bookRect.height + 'px;background:' + b.cover + ';';
      clone.innerHTML = '<img src="' + esc(b.img) + '" style="width:100%;height:100%;object-fit:cover;display:block;">';
      document.body.appendChild(clone);
      const dx = (targetRect.left + targetRect.width / 2) - (bookRect.left + bookRect.width / 2);
      const dy = (targetRect.top + targetRect.height / 2) - (bookRect.top + bookRect.height / 2);
      clone.animate([
        { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
        { transform: 'translate(' + (dx * 0.5) + 'px,' + (dy * 0.5 - 80) + 'px) rotate(140deg) scale(0.45)', opacity: 0.95 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(320deg) scale(0.08)', opacity: 0.2 }
      ], { duration: 850, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => {
        clone.remove();
        shelfCountEl.classList.add('is-bump');
        setTimeout(() => shelfCountEl.classList.remove('is-bump'), 320);
      };
      updateShelfUI();
      showToast('Saved to Shortlist');
    });

    shelfBtn.addEventListener('click', (e) => { e.stopPropagation(); shelfDropdown.hidden = !shelfDropdown.hidden; });
    shelfGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-shelf-open]');
      if (!btn) return;
      shelfDropdown.hidden = true;
      openFocus(Number(btn.getAttribute('data-shelf-open')));
    });

    function renderSearchResults() {
      const q = searchInput.value.trim();
      searchQuery = q;
      if (!q) { searchResults.hidden = true; selSearchIdx = -1; return; }
      const nq = norm(q);
      const matches = BOOKS.map((b, idx) => ({ b, idx })).filter(({ b }) => norm(b.title + ' ' + b.author + ' ' + b.category).includes(nq));
      searchResults.hidden = false;
      if (!matches.length) {
        searchResults.innerHTML = '<div class="fr-search-empty">No Ahmedabad listings match &ldquo;' + esc(q) + '&rdquo;</div>';
        return;
      }
      const rx = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
      searchResults.innerHTML = matches.map(({ b, idx }, k) =>
        '<button type="button" class="fr-srow ' + (k === selSearchIdx ? 'is-sel' : '') + '" data-s-open="' + idx + '">' +
          '<div class="fr-srow__thumb" style="background:' + b.cover + ';"><img src="' + esc(b.img) + '" alt=""></div>' +
          '<div><div class="fr-srow__title">' + esc(b.title).replace(rx, '<mark>$1</mark>') + '</div>' +
          '<div class="fr-srow__meta">' + esc(b.author) + ' · ' + esc(b.fee) + '</div></div>' +
        '</button>'
      ).join('');
    }

    searchInput.addEventListener('input', () => { selSearchIdx = 0; renderSearchResults(); });
    searchResults.addEventListener('click', (e) => {
      const row = e.target.closest('[data-s-open]');
      if (!row) return;
      searchResults.hidden = true;
      openFocus(Number(row.getAttribute('data-s-open')));
    });

    root.addEventListener('pointermove', (e) => {
      const rect = root.getBoundingClientRect();
      px = e.clientX - rect.left; py = e.clientY - rect.top;
      mx = px / Math.max(1, W); my = py / Math.max(1, H);
      if (stageDragging && focusIdx < 0 && layout === 'orbit') {
        phaseV += (e.clientX - stageLastX) * 0.0022;
        stageLastX = e.clientX;
      }
    });
    stage.addEventListener('pointerdown', (e) => {
      if (e.target === stage) {
        shelfDropdown.hidden = true; searchResults.hidden = true;
        if (focusIdx >= 0) { closeFocus(); return; }
        stageDragging = true; stageLastX = e.clientX;
      }
    });
    window.addEventListener('pointerup', () => { stageDragging = false; });

    items.forEach((it, i) => { setTimeout(() => { it.released = true; }, 200 + i * 60); });
    computeMetrics();
    updateShelfUI();
    window.addEventListener('resize', computeMetrics);

    const K = { x: 120, y: 120, z: 140, rx: 160, ry: 160, rz: 120, s: 170, o: 90, open: 110 };
    const C = { x: 17, y: 17, z: 20, rx: 18, ry: 18, rz: 15, s: 21, o: 19, open: 20 };
    const KEYS = ['x', 'y', 'z', 'rx', 'ry', 'rz', 's', 'o', 'open'];

    let lastT = performance.now();
    function tick(now) {
      const dt = Math.min(0.033, (now - lastT) / 1000);
      lastT = now;
      const t = now / 1000;
      if (focusIdx < 0 && layout === 'orbit') { phase += 0.035 * dt + phaseV; phaseV *= 0.93; }

      const activeIndices = [];
      items.forEach((it, idx) => { if (isActive(it.book)) activeIndices.push(idx); });
      const activeCount = Math.max(1, activeIndices.length);
      const mobile = W < 760;

      if (hoverIdx >= 0 && focusIdx < 0 && dragIdx < 0) {
        tooltip.textContent = BOOKS[hoverIdx].title + ' · ' + BOOKS[hoverIdx].fee;
        tooltip.style.left = px + 'px'; tooltip.style.top = py + 'px';
        tooltip.classList.add('is-show');
      } else {
        tooltip.classList.remove('is-show');
      }

      items.forEach((it, idx) => {
        const tgt = { x: W / 2, y: H / 2, z: 0, rx: 0, ry: 0, rz: it.tilt, s: 1, o: 1, open: it.targetOpen || 0 };
        if (!it.released) {
          tgt.s = 0.15; tgt.o = 0;
        } else if (dragIdx === idx && dragStart) {
          tgt.x = dragStart.lx; tgt.y = dragStart.ly; tgt.z = 110; tgt.s = 1.1;
          tgt.rz = it.tilt + dragStart.vx * 2.2; tgt.ry = dragStart.vx * 3; tgt.rx = -dragStart.vy * 3;
        } else if (focusIdx >= 0) {
          if (focusIdx === idx) {
            const sc = Math.min(1.45, (H * 0.52) / BH);
            tgt.s = mobile ? Math.min(1.05, (H * 0.34) / BH) : sc;
            tgt.x = mobile ? W * 0.5 : Math.max(BW * tgt.s * 1.1 + 26, W * 0.52 - (BW * tgt.s) / 2 - 20);
            tgt.y = mobile ? H * 0.34 : H * 0.50;
            tgt.z = 120; tgt.rz = 0; tgt.ry = -12 + (mx - 0.5) * 10; tgt.rx = (my - 0.5) * -8; tgt.o = 1;
          } else {
            const ang = (idx / BOOKS.length) * Math.PI * 2;
            tgt.x = W * 0.5 + Math.cos(ang) * W * 0.62;
            tgt.y = H * 0.5 + Math.sin(ang) * H * 0.62;
            tgt.o = 0; tgt.s = 0.85;
          }
        } else {
          const k = activeIndices.indexOf(idx);
          if (k < 0) {
            tgt.x = it.p.x; tgt.y = H + 1.2 * BH; tgt.rz = it.tilt + 35; tgt.o = 0; tgt.s = 0.8;
          } else if (layout === 'grid') {
            const cols = mobile ? 3 : 6;
            const rows = Math.ceil(activeCount / cols);
            const r = Math.floor(k / cols), c = k % cols;
            const sc = Math.min(0.76, (H * 0.24) / BH);
            tgt.x = W * 0.5 + (c - (cols - 1) / 2) * (BW * sc * 1.2) + (mx - 0.5) * -12;
            tgt.y = H * 0.66 + (r - (rows - 1) / 2) * (BH * sc * 1.18) + (my - 0.5) * -8;
            tgt.s = sc; tgt.rz = 0; tgt.rx = (my - 0.5) * -10; tgt.ry = (mx - 0.5) * 14;
            if (hoverIdx === idx) { tgt.z = 70; tgt.s = sc * 1.07; tgt.open = 0.06; }
          } else {
            const u = phase / (Math.PI * 2) + k / activeCount;
            const pt = sampleRing(u);
            const depth = 0.6 + it.seed * 0.8;
            let tx = pt.x + (mx - 0.5) * -32 * depth;
            let ty = pt.y + (my - 0.5) * -22 * depth + Math.sin(t * 0.7 + idx * 1.7) * 5;
            let sc = 1;
            const dxTop = Math.abs(tx - W * 0.5);
            if (ty < H * 0.45 && dxTop < W * 0.22) {
              const f = 1 - dxTop / (W * 0.22);
              ty -= f * (H * 0.14 + BH * 0.22);
              sc = 1 - f * 0.24;
            }
            const cdx = tx - px, cdy = ty - py, dist = Math.hypot(cdx, cdy), repelR = BW * 1.2;
            if (dist > 1 && dist < repelR && hoverIdx !== idx) {
              const push = (1 - dist / repelR) * BW * 0.32;
              tx += (cdx / dist) * push; ty += (cdy / dist) * push;
            }
            tgt.x = tx; tgt.y = ty; tgt.s = sc;
            tgt.rx = (my - 0.5) * -15; tgt.ry = (mx - 0.5) * 20;
            tgt.rz = it.tilt + Math.sin(t * 0.6 + idx) * 2;
            if (hoverIdx === idx) { tgt.z = 70; tgt.s = sc * 1.07; tgt.rz = it.tilt * 0.45; tgt.open = 0.06; }
          }
        }

        const subDt = dt / 4;
        for (let s = 0; s < 4; s++) {
          for (let j = 0; j < KEYS.length; j++) {
            const key = KEYS[j];
            const a = (tgt[key] - it.p[key]) * K[key] - it.v[key] * C[key];
            it.v[key] += a * subDt;
            it.p[key] += it.v[key] * subDt;
          }
        }
        const p = it.p;
        it.el.style.transform =
          'translate3d(' + (p.x - BW / 2).toFixed(2) + 'px,' + (p.y - BH / 2).toFixed(2) + 'px,' + p.z.toFixed(1) + 'px) ' +
          'rotateZ(' + p.rz.toFixed(2) + 'deg) rotateX(' + p.rx.toFixed(2) + 'deg) rotateY(' + p.ry.toFixed(2) + 'deg) scale(' + p.s.toFixed(3) + ')';
        it.el.style.opacity = Math.max(0, Math.min(1, p.o)).toFixed(3);
        it.el.style.zIndex = String(Math.round(100 + p.z));
        it.el.style.setProperty('--open', Math.max(0, Math.min(1, p.open)).toFixed(3));
        it.el.style.setProperty('--gx', (p.ry / 30).toFixed(2));
        const lift = Math.max(0, p.z);
        it.shadowEl.style.transform =
          'translate3d(' + (p.x - BW / 2 + 10 + lift * 0.14).toFixed(1) + 'px,' + (p.y - BH / 2 + 16 + lift * 0.2).toFixed(1) + 'px,0) ' +
          'rotateZ(' + p.rz.toFixed(2) + 'deg) scale(' + (p.s * (1 + lift * 0.0008)).toFixed(3) + ')';
        it.shadowEl.style.opacity = (Math.max(0, Math.min(1, p.o)) * Math.max(0.12, 0.65 - lift * 0.003)).toFixed(3);
      });

      requestAnimationFrame(tick);
    }

    global.ONBOARDS_FOLIO_RESIZE = computeMetrics;
    requestAnimationFrame(tick);
  }

  global.initOnboardsFolioRoom = initFolioRoom;
  document.addEventListener('DOMContentLoaded', initFolioRoom);
})(window);
