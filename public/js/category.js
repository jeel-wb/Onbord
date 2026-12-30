(function (global) {
  'use strict';

  const doc = global.document;
  const params = new URLSearchParams(global.location.search);

  function parseListParam(val) {
    return (val || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
  }

  function normalizeInitialCategories(raw) {
    const out = [];
    raw.forEach((c) => {
      if (c === 'education') {
        ['tuition', 'course', 'institution'].forEach((k) => { if (!out.includes(k)) out.push(k); });
      } else if (c === 'events') {
        if (!out.includes('event')) out.push('event');
      } else if (!out.includes(c)) {
        out.push(c);
      }
    });
    return out;
  }

  const state = {
    categories: normalizeInitialCategories(parseListParam(params.get('id') || params.get('category'))),
    eventTypes: parseListParam(params.get('eventType') || params.get('event_type')),
    ages: parseListParam(params.get('age') || params.get('ages')),
    streams: parseListParam(params.get('stream') || params.get('streams')),
    languages: parseListParam(params.get('lang') || params.get('language')),
    locality: (params.get('locality') || '').toLowerCase(),
    q: params.get('q') || '',
    modes: parseListParam(params.get('mode')),
    maxPrice: params.get('maxPrice') || '',
    minRating: params.get('minRating') || '',
    hasSeats: params.get('hasSeats') === '1',
    weekendOnly: params.get('weekend') === '1',
    sort: params.get('sort') || 'featured',
    page: Math.max(1, Number(params.get('page') || 1)),
    view: 'grid'
  };

  const AGE_LABELS = {
    '12m-3y': '12m–3y (Toddler)',
    '3-5y': '3–5y (Pre-Primary)',
    '5-8y': '5–8y (Primary)',
    '8-12y': '8–12y (Middle)',
    '12-16y': '12–16y (Teen)',
    '16+': '16y+ (College & Adult)'
  };

  const STREAM_LABELS = {
    science: 'Science',
    commerce: 'Commerce',
    arts: 'Arts & Humanities',
    stem: 'STEM & Coding',
    languages: 'Languages & Skills',
    competitive: 'Competitive Exams'
  };

  const LANGUAGE_LABELS = {
    english: 'English',
    gujarati: 'Gujarati',
    hindi: 'Hindi',
    bilingual: 'Bilingual (EN / Gujarati)'
  };

  const EVENT_TYPE_LABELS = {
    fun: 'Fun & Playzones',
    tech: 'Tech & Workshops',
    arts: 'Arts & Craft',
    cultural: 'Cultural & Seminars'
  };

  function isEventsMode() {
    if (state.eventTypes.length > 0) return true;
    return state.categories.length === 1 && state.categories[0] === 'event';
  }

  function itemText(item) {
    const parts = [
      item.name,
      item.title,
      item.subtitle,
      item.description,
      item.short_description,
      item.category_id,
      item.category_name,
      item.subcategory,
      item.stream,
      item.age_group,
      item.ageGroup,
      item.language,
      item.medium,
      item.event_type,
      item.institute_name,
      item.schedule_summary,
      Array.isArray(item.tags) ? item.tags.join(' ') : item.tags
    ];
    return parts.filter(Boolean).join(' ').toLowerCase();
  }

  function matchesAge(item, ages) {
    if (!ages.length) return true;
    const text = itemText(item);
    const minAge = Number(item.min_age_months != null ? item.min_age_months / 12 : (item.age_min ?? NaN));
    const maxAge = Number(item.max_age_months != null ? item.max_age_months / 12 : (item.age_max ?? NaN));

    const ranges = {
      '12m-3y': [1, 3, ['12m', 'toddler', '1-3', '12m-3y', 'soft-play', 'playzone', 'sensory']],
      '3-5y': [3, 5, ['3-5', 'pre-primary', 'nursery', 'play & learn', 'story', 'puppet', 'playzone']],
      '5-8y': [5, 8, ['5-8', 'primary', 'curious minds', 'skating', 'clay', 'story', 'camp', 'junior']],
      '8-12y': [8, 12, ['8-12', 'middle', 'skill builder', 'robotics', 'science', 'camp', 'foundation', 'school']],
      '12-16y': [12, 16, ['12-16', 'teen', 'secondary', 'board', 'cbse', 'icse', 'gseb', 'high school', 'robotics', 'coding', 'science', 'commerce']],
      '16+': [16, 60, ['16+', 'college', 'adult', 'career', 'full-stack', 'python', 'data analytics', 'spoken english', 'competitive', 'ielts', 'library', 'reading', 'hackathon', 'seminar', 'design']]
    };

    return ages.some((bucket) => {
      const cfg = ranges[bucket];
      if (!cfg) return false;
      const [lo, hi, kws] = cfg;
      if (!Number.isNaN(minAge) && !Number.isNaN(maxAge)) {
        if (minAge <= hi && maxAge >= lo) return true;
      }
      if (kws.some((kw) => text.includes(kw))) return true;
      if ((bucket === '12-16y' || bucket === '16+') && ['tuition', 'course', 'institution'].includes((item.category_id || '').toLowerCase())) {
        if (!text.includes('toddler') && !text.includes('12m')) return true;
      }
      return false;
    });
  }

  function matchesStream(item, streams) {
    if (!streams.length) return true;
    const text = itemText(item);
    const map = {
      science: ['science', 'physics', 'chemistry', 'biology', 'maths', 'math', 'cbse', 'icse', 'gseb', 'stem'],
      commerce: ['commerce', 'accountancy', 'accounts', 'economics', 'finance', 'business', 'ca ', 'management', 'tally', 'gst'],
      arts: ['arts', 'humanities', 'design', 'clay', 'pottery', 'creative', 'heritage', 'story', 'puppet', 'music', 'dance', 'theatre', 'drawing', 'craft'],
      stem: ['stem', 'robotics', 'coding', 'python', 'full-stack', 'web', 'data analytics', 'hackathon', 'tech', 'ai', 'maker', 'rover', 'engineering'],
      languages: ['english', 'gujarati', 'hindi', 'bilingual', 'spoken', 'communication', 'ielts', 'language', 'reading', 'library'],
      competitive: ['competitive', 'jee', 'neet', 'upsc', 'gpsc', 'cat', 'ielts', 'career', 'exam', 'foundation', 'entrance', 'guidance']
    };
    return streams.some((st) => (map[st] || [st]).some((kw) => text.includes(kw)));
  }

  function matchesLanguage(item, langs) {
    if (!langs.length) return true;
    const text = itemText(item);
    return langs.some((lg) => {
      if (lg === 'bilingual') {
        return text.includes('bilingual') || (text.includes('english') && text.includes('gujarati')) || text.includes('en / gujarati');
      }
      if (lg === 'gujarati') {
        return text.includes('gujarati') || text.includes('bilingual') || text.includes('heritage') || text.includes('gseb');
      }
      if (lg === 'hindi') {
        return text.includes('hindi') || text.includes('bilingual') || text.includes('cbse') || text.includes('all ages');
      }
      if (lg === 'english') {
        return text.includes('english') || text.includes('en /') || !text.includes('gujarati only');
      }
      return text.includes(lg);
    });
  }

  function matchesEventType(item, eventTypes) {
    if (!eventTypes.length) return true;
    const text = itemText(item);
    const cat = (item.category_id || '').toLowerCase();
    const map = {
      fun: ['fun', 'playzone', 'soft-play', 'birthday', 'skating', 'camp', 'explorer', 'puppet', 'story', 'adventure', 'games', 'kids'],
      tech: ['tech', 'hackathon', 'coding', 'robotics', 'stem', 'rover', 'python', 'web', 'ai', 'science', 'logic', 'maker', 'astronomy', 'physics'],
      arts: ['arts', 'art', 'clay', 'pottery', 'craft', 'creative', 'design', 'puppet', 'story', 'drawing', 'painting', 'music'],
      cultural: ['cultural', 'culture', 'heritage', 'gujarati', 'bilingual', 'story', 'puppet', 'festival', 'community', 'seminar', 'literature', 'reading', 'debate', 'career', 'library']
    };
    const isEventLike = cat === 'event' || cat === 'other' || text.includes('workshop') || text.includes('camp') || text.includes('seminar') || text.includes('hackathon') || text.includes('playzone') || text.includes('circle') || text.includes('showcase');
    if (!isEventLike) return false;
    return eventTypes.some((et) => (map[et] || [et]).some((kw) => text.includes(kw)));
  }

  function matchesWeekend(item) {
    if (!state.weekendOnly) return true;
    if (item.is_weekend_only) return true;
    const s = String(item.schedule_summary || '').toLowerCase();
    if (s.includes('saturday') || s.includes('sunday') || s.includes('weekend')) return true;
    if (item.starts_at_utc) {
      const d = new Date(item.starts_at_utc);
      if (!Number.isNaN(d.getTime())) {
        const day = d.getUTCDay();
        if (day === 0 || day === 6) return true;
      }
    }
    return false;
  }

  function syncUrl() {
    const qs = new URLSearchParams();
    if (state.categories.length) qs.set('id', state.categories.join(','));
    if (state.eventTypes.length) qs.set('eventType', state.eventTypes.join(','));
    if (state.ages.length) qs.set('age', state.ages.join(','));
    if (state.streams.length) qs.set('stream', state.streams.join(','));
    if (state.languages.length) qs.set('lang', state.languages.join(','));
    if (state.locality) qs.set('locality', state.locality);
    if (state.q) qs.set('q', state.q);
    if (state.modes.length) qs.set('mode', state.modes.join(','));
    if (state.maxPrice !== '') qs.set('maxPrice', state.maxPrice);
    if (state.minRating !== '') qs.set('minRating', state.minRating);
    if (state.hasSeats) qs.set('hasSeats', '1');
    if (state.weekendOnly) qs.set('weekend', '1');
    if (state.sort && state.sort !== 'featured') qs.set('sort', state.sort);
    if (state.page > 1) qs.set('page', String(state.page));
    const nextUrl = global.location.pathname + (qs.toString() ? '?' + qs.toString() : '');
    global.history.replaceState({}, '', nextUrl);
  }

  async function init() {
    if (global.ONBOARDS_DIR) {
      global.ONBOARDS_DIR.initHeader(isEventsMode() ? 'events' : 'education');
    }

    const searchInput = doc.getElementById('cat-search-input');
    const locSel = doc.getElementById('cat-locality-select');
    const priceSel = doc.getElementById('cat-price-select');
    const ratingSel = doc.getElementById('cat-rating-select');
    const seatsChk = doc.getElementById('cat-has-seats');
    const sortSel = doc.getElementById('cat-sort-select');
    const gridEl = doc.getElementById('cat-listings-grid');
    const emptyEl = doc.getElementById('cat-empty');
    const errorEl = doc.getElementById('cat-error');
    const badgeEl = doc.getElementById('cat-count-badge');
    const chipsEl = doc.getElementById('cat-active-chips');
    const pagEl = doc.getElementById('cat-pagination');
    const catChecks = doc.querySelectorAll('#cat-filter-categories input[type="checkbox"]');
    const eventTypeChecks = doc.querySelectorAll('#cat-filter-event-types input[type="checkbox"]');
    const ageChecks = doc.querySelectorAll('#cat-filter-ages input[type="checkbox"]');
    const streamChecks = doc.querySelectorAll('#cat-filter-streams input[type="checkbox"]');
    const langChecks = doc.querySelectorAll('#cat-filter-languages input[type="checkbox"]');
    const modeChecks = doc.querySelectorAll('#cat-filter-modes input[type="checkbox"]');
    const sidebar = doc.getElementById('cat-sidebar');
    const filterBackdrop = doc.getElementById('cat-filter-backdrop');
    const eduTabsEl = doc.getElementById('dir-edu-tabs');
    const eventTabsEl = doc.getElementById('dir-event-tabs');
    const eventQuickRow = doc.getElementById('dir-event-quick-row');
    const heroImg = doc.getElementById('dir-hero-img');
    const heroCaptionText = doc.getElementById('dir-hero-caption-text');
    const heroCaptionTag = doc.getElementById('dir-hero-caption-tag');

    if (searchInput) searchInput.value = state.q;
    if (priceSel) priceSel.value = state.maxPrice;
    if (ratingSel) ratingSel.value = state.minRating;
    if (seatsChk) seatsChk.checked = state.hasSeats;
    if (sortSel) sortSel.value = state.sort;
    catChecks.forEach((c) => { c.checked = state.categories.includes(c.value); });
    eventTypeChecks.forEach((c) => { c.checked = state.eventTypes.includes(c.value); });
    ageChecks.forEach((c) => { c.checked = state.ages.includes(c.value); });
    streamChecks.forEach((c) => { c.checked = state.streams.includes(c.value); });
    langChecks.forEach((c) => { c.checked = state.languages.includes(c.value); });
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

    function syncHeroTabs() {
      const evMode = isEventsMode();
      doc.body.classList.toggle('dir-mode--events', evMode);
      if (eduTabsEl) eduTabsEl.hidden = evMode;
      if (eventTabsEl) eventTabsEl.hidden = !evMode;
      if (eventQuickRow) eventQuickRow.hidden = !evMode;

      doc.querySelectorAll('[data-nav-key]').forEach((el) => {
        el.classList.toggle('is-current', el.getAttribute('data-nav-key') === (evMode ? 'events' : 'education'));
      });

      if (evMode) {
        if (heroImg) {
          heroImg.src = 'assets/images/dir-hero-events.webp';
          heroImg.alt = '3D editorial illustration of Ahmedabad workshops, robotics labs, and creative events';
        }
        if (heroCaptionText) heroCaptionText.textContent = 'Workshops, Playzones, Seminars & Hackathons';
        if (heroCaptionTag) heroCaptionTag.textContent = 'Live Schedule';

        const activeEv = state.eventTypes.length === 1 ? state.eventTypes[0] : '';
        doc.querySelectorAll('[data-event-tab]').forEach((btn) => {
          btn.classList.toggle('is-active', btn.getAttribute('data-event-tab') === activeEv);
        });
        doc.querySelectorAll('[data-event-when]').forEach((btn) => {
          const w = btn.getAttribute('data-event-when');
          btn.classList.toggle('is-active', (w === 'weekend' && state.weekendOnly) || (w === 'all' && !state.weekendOnly));
        });
        const freeBtn = doc.querySelector('[data-event-free]');
        if (freeBtn) freeBtn.classList.toggle('is-active', state.maxPrice === '0');
      } else {
        if (heroImg) {
          heroImg.src = 'assets/images/dir-hero-education.webp';
          heroImg.alt = '3D editorial illustration of hardcover books, open sketchbook, and fountain pen';
        }
        if (heroCaptionText) heroCaptionText.textContent = '66 Ahmedabad Neighbourhoods';
        if (heroCaptionTag) heroCaptionTag.textContent = 'Tuition · Courses · Campuses';

        const sortedCats = state.categories.slice().sort().join(',');
        doc.querySelectorAll('[data-track-cats]').forEach((btn) => {
          const target = btn.getAttribute('data-track-cats').split(',').sort().join(',');
          const isAllEdu = target === 'course,institution,tuition' && (sortedCats === '' || sortedCats === 'course,institution,tuition');
          btn.classList.toggle('is-active', isAllEdu || sortedCats === target);
        });
      }
    }

    function updateHeaderBanner() {
      const kickerEl = doc.getElementById('cat-kicker');
      const titleEl = doc.getElementById('cat-title');
      const descEl = doc.getElementById('cat-desc');
      const evMode = isEventsMode();

      syncHeroTabs();

      if (evMode) {
        kickerEl.innerHTML = '<span class="dir-kicker__dot" aria-hidden="true"></span>ONBOARDS Events &bull; Ahmedabad';
        if (state.eventTypes.length) {
          const label = state.eventTypes.map((et) => EVENT_TYPE_LABELS[et] || et).join(' & ');
          titleEl.innerHTML = global.ONBOARDS_DIR.esc(label) + ' <em>in Ahmedabad</em>';
          descEl.textContent = 'Workshops, playzones, seminars, and hands-on sessions across Ahmedabad with transparent schedules and direct registration.';
          doc.title = label + ' in Ahmedabad — ONBOARDS';
        } else {
          titleEl.innerHTML = 'Events in <em>Ahmedabad</em>';
          descEl.textContent = 'Discover weekend workshops, kids playzones, hackathons, reading rooms, and seminars across 66 Ahmedabad localities.';
          doc.title = 'Events in Ahmedabad — ONBOARDS';
        }
        return;
      }

      kickerEl.innerHTML = '<span class="dir-kicker__dot" aria-hidden="true"></span>ONBOARDS Directory &bull; Ahmedabad';
      if (state.categories.length === 1) {
        const catObj = catList.find((c) => c.id === state.categories[0]);
        if (catObj) {
          const plural = catObj.name === 'Course' ? 'Courses' : (catObj.name === 'Institution' ? 'Institutions' : catObj.name);
          titleEl.innerHTML = global.ONBOARDS_DIR.esc(plural) + ' <em>in Ahmedabad</em>';
          descEl.textContent = catObj.description || 'Browse verified Ahmedabad learning options by locality, mode, and fee.';
          doc.title = plural + ' in Ahmedabad — ONBOARDS';
          return;
        }
      }
      if (state.q) {
        titleEl.innerHTML = 'Results for <em>"' + global.ONBOARDS_DIR.esc(state.q) + '"</em>';
        descEl.textContent = 'Filtered learning programs across Ahmedabad neighbourhoods.';
        doc.title = 'Search: ' + state.q + ' — ONBOARDS Ahmedabad';
        return;
      }
      titleEl.innerHTML = 'All Learning <em>Opportunities</em>';
      descEl.textContent = 'Explore tuitions, skill courses, campuses, and local workshops across 66 Ahmedabad localities with transparent fees and real availability.';
      doc.title = 'All Learning Opportunities — ONBOARDS Ahmedabad';
    }

    function renderActiveChips() {
      const chips = [];
      state.categories.forEach((c) => chips.push({ key: 'cat', val: c, label: c.charAt(0).toUpperCase() + c.slice(1) }));
      state.eventTypes.forEach((et) => chips.push({ key: 'eventType', val: et, label: EVENT_TYPE_LABELS[et] || et }));
      state.ages.forEach((a) => chips.push({ key: 'age', val: a, label: 'Age: ' + (AGE_LABELS[a] || a) }));
      state.streams.forEach((st) => chips.push({ key: 'stream', val: st, label: 'Stream: ' + (STREAM_LABELS[st] || st) }));
      state.languages.forEach((lg) => chips.push({ key: 'lang', val: lg, label: 'Lang: ' + (LANGUAGE_LABELS[lg] || lg) }));
      if (state.locality) {
        const lObj = locList.find((l) => l.id === state.locality);
        chips.push({ key: 'loc', val: state.locality, label: 'Area: ' + (lObj ? lObj.name : state.locality) });
      }
      state.modes.forEach((m) => chips.push({ key: 'mode', val: m, label: 'Mode: ' + m.charAt(0).toUpperCase() + m.slice(1) }));
      if (state.maxPrice !== '') chips.push({ key: 'price', val: state.maxPrice, label: state.maxPrice === '0' ? 'Free Entry' : 'Up to ₹' + Number(state.maxPrice).toLocaleString('en-IN') });
      if (state.minRating !== '') chips.push({ key: 'rating', val: state.minRating, label: state.minRating + '+ ★' });
      if (state.hasSeats) chips.push({ key: 'seats', val: '1', label: 'Open Seats Only' });
      if (state.weekendOnly) chips.push({ key: 'weekend', val: '1', label: 'Weekend Only' });
      if (state.q) chips.push({ key: 'q', val: state.q, label: '"' + state.q + '"' });

      if (!chips.length) {
        chipsEl.innerHTML = '<span class="dir-toolbar__empty-note">Showing all Ahmedabad listings</span>';
        return;
      }

      chipsEl.innerHTML = chips.map((ch) =>
        '<button type="button" class="dir-chip" data-rm-key="' + ch.key + '" data-rm-val="' + global.ONBOARDS_DIR.esc(ch.val) + '">' +
          global.ONBOARDS_DIR.esc(ch.label) + ' <span class="dir-chip__x" aria-hidden="true">&times;</span>' +
        '</button>'
      ).join('');
    }

    async function loadListings() {
      syncUrl();
      updateHeaderBanner();
      renderActiveChips();

      if (errorEl) errorEl.hidden = true;
      emptyEl.hidden = true;
      gridEl.hidden = false;
      gridEl.className = state.view === 'list' ? 'dir-list' : 'dir-grid';
      gridEl.innerHTML = global.ONBOARDS_DIR.renderSkeletons(6);

      const hasClientFacets = Boolean(
        state.ages.length || state.streams.length || state.languages.length || state.eventTypes.length || state.weekendOnly
      );

      const qs = new URLSearchParams();
      if (state.categories.length) qs.set('category', state.categories.join(','));
      if (state.locality) qs.set('locality', state.locality);
      if (state.q) qs.set('q', state.q);
      if (state.modes.length) qs.set('mode', state.modes.join(','));
      if (state.maxPrice !== '') qs.set('maxPrice', state.maxPrice);
      if (state.minRating !== '') qs.set('minRating', state.minRating);
      if (state.hasSeats) qs.set('hasSeats', '1');
      qs.set('sort', state.sort);

      const pageSize = 12;
      if (hasClientFacets) {
        qs.set('page', '1');
        qs.set('limit', '200');
      } else {
        qs.set('page', String(state.page));
        qs.set('limit', String(pageSize));
      }

      try {
        const res = await global.ONBORDS_API.get('/api/listings?' + qs.toString());
        let items = res.items || [];
        let total = Number(res.total || items.length);
        let totalPages = Number(res.totalPages || 1);
        let currentPage = Number(res.page || state.page);

        if (hasClientFacets) {
          items = items.filter((item) =>
            matchesAge(item, state.ages) &&
            matchesStream(item, state.streams) &&
            matchesLanguage(item, state.languages) &&
            matchesEventType(item, state.eventTypes) &&
            matchesWeekend(item)
          );
          total = items.length;
          totalPages = Math.max(1, Math.ceil(total / pageSize));
          currentPage = Math.min(state.page, totalPages);
          state.page = currentPage;
          const start = (currentPage - 1) * pageSize;
          items = items.slice(start, start + pageSize);
        }

        badgeEl.textContent = total + (total === 1 ? ' Result' : ' Results');

        if (!items.length) {
          gridEl.innerHTML = '';
          gridEl.hidden = true;
          emptyEl.hidden = false;
          pagEl.innerHTML = '';
          return;
        }

        gridEl.hidden = false;
        emptyEl.hidden = true;
        gridEl.className = state.view === 'list' ? 'dir-list' : 'dir-grid';

        const usedImgs = new Set();
        gridEl.innerHTML = items.map((item, idx) =>
          global.ONBOARDS_DIR.renderPremiumCard(item, idx, usedImgs)
        ).join('');
        global.ONBOARDS_DIR.observeReveals(gridEl);

        let pagHtml = '';
        if (totalPages > 1) {
          for (let p = 1; p <= totalPages; p++) {
            pagHtml += '<button type="button" class="dir-page-btn ' + (p === currentPage ? 'is-active' : '') + '" data-page="' + p + '" aria-label="Page ' + p + '"' + (p === currentPage ? ' aria-current="page"' : '') + '>' + p + '</button>';
          }
        }
        pagEl.innerHTML = pagHtml;
      } catch (err) {
        console.error(err);
        gridEl.innerHTML = '';
        gridEl.hidden = true;
        if (errorEl) errorEl.hidden = false;
        badgeEl.textContent = 'Unavailable';
      }
    }

    // Hero Education Track Tabs
    doc.querySelectorAll('[data-track-cats]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const vals = btn.getAttribute('data-track-cats').split(',').filter(Boolean);
        state.categories = vals;
        state.eventTypes = [];
        catChecks.forEach((c) => { c.checked = state.categories.includes(c.value); });
        eventTypeChecks.forEach((c) => { c.checked = false; });
        state.page = 1;
        loadListings();
      });
    });

    // Hero Event Category Tabs
    doc.querySelectorAll('[data-event-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-event-tab');
        state.categories = ['event'];
        state.eventTypes = val ? [val] : [];
        catChecks.forEach((c) => { c.checked = c.value === 'event'; });
        eventTypeChecks.forEach((c) => { c.checked = state.eventTypes.includes(c.value); });
        state.page = 1;
        loadListings();
      });
    });

    // Events Schedule & Free Entry Quick Pills
    doc.querySelectorAll('[data-event-when]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.weekendOnly = btn.getAttribute('data-event-when') === 'weekend';
        state.page = 1;
        loadListings();
      });
    });
    const freeQuickBtn = doc.querySelector('[data-event-free]');
    if (freeQuickBtn) {
      freeQuickBtn.addEventListener('click', () => {
        state.maxPrice = state.maxPrice === '0' ? '' : '0';
        priceSel.value = state.maxPrice;
        state.page = 1;
        loadListings();
      });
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

    eventTypeChecks.forEach((chk) => {
      chk.addEventListener('change', () => {
        state.eventTypes = Array.from(eventTypeChecks).filter((c) => c.checked).map((c) => c.value);
        state.page = 1;
        loadListings();
      });
    });

    ageChecks.forEach((chk) => {
      chk.addEventListener('change', () => {
        state.ages = Array.from(ageChecks).filter((c) => c.checked).map((c) => c.value);
        state.page = 1;
        loadListings();
      });
    });

    streamChecks.forEach((chk) => {
      chk.addEventListener('change', () => {
        state.streams = Array.from(streamChecks).filter((c) => c.checked).map((c) => c.value);
        state.page = 1;
        loadListings();
      });
    });

    langChecks.forEach((chk) => {
      chk.addEventListener('change', () => {
        state.languages = Array.from(langChecks).filter((c) => c.checked).map((c) => c.value);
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
      } else if (key === 'eventType') {
        state.eventTypes = state.eventTypes.filter((et) => et !== val);
        eventTypeChecks.forEach((c) => { c.checked = state.eventTypes.includes(c.value); });
      } else if (key === 'age') {
        state.ages = state.ages.filter((a) => a !== val);
        ageChecks.forEach((c) => { c.checked = state.ages.includes(c.value); });
      } else if (key === 'stream') {
        state.streams = state.streams.filter((st) => st !== val);
        streamChecks.forEach((c) => { c.checked = state.streams.includes(c.value); });
      } else if (key === 'lang') {
        state.languages = state.languages.filter((lg) => lg !== val);
        langChecks.forEach((c) => { c.checked = state.languages.includes(c.value); });
      } else if (key === 'mode') {
        state.modes = state.modes.filter((m) => m !== val);
        modeChecks.forEach((c) => { c.checked = state.modes.includes(c.value); });
      } else if (key === 'loc') { state.locality = ''; locSel.value = ''; }
      else if (key === 'price') { state.maxPrice = ''; priceSel.value = ''; }
      else if (key === 'rating') { state.minRating = ''; ratingSel.value = ''; }
      else if (key === 'seats') { state.hasSeats = false; seatsChk.checked = false; }
      else if (key === 'weekend') { state.weekendOnly = false; }
      else if (key === 'q') { state.q = ''; searchInput.value = ''; }
      state.page = 1;
      loadListings();
    });

    function resetAll() {
      const keepEvents = isEventsMode();
      state.categories = keepEvents ? ['event'] : [];
      state.eventTypes = [];
      state.ages = [];
      state.streams = [];
      state.languages = [];
      state.locality = '';
      state.q = '';
      state.modes = [];
      state.maxPrice = '';
      state.minRating = '';
      state.hasSeats = false;
      state.weekendOnly = false;
      state.page = 1;
      searchInput.value = '';
      locSel.value = '';
      priceSel.value = '';
      ratingSel.value = '';
      seatsChk.checked = false;
      catChecks.forEach((c) => { c.checked = state.categories.includes(c.value); });
      eventTypeChecks.forEach((c) => { c.checked = false; });
      ageChecks.forEach((c) => { c.checked = false; });
      streamChecks.forEach((c) => { c.checked = false; });
      langChecks.forEach((c) => { c.checked = false; });
      modeChecks.forEach((c) => { c.checked = false; });
      loadListings();
    }

    doc.getElementById('cat-reset-btn').addEventListener('click', resetAll);
    doc.getElementById('cat-sidebar-reset').addEventListener('click', resetAll);
    doc.getElementById('cat-retry-btn')?.addEventListener('click', loadListings);

    doc.querySelectorAll('[data-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.view = btn.getAttribute('data-view');
        doc.querySelectorAll('[data-view]').forEach(function (b) {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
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

    function setFilterDrawer(open) {
      sidebar.classList.toggle('is-open', open);
      if (filterBackdrop) filterBackdrop.classList.toggle('is-open', open);
      doc.body.style.overflow = open ? 'hidden' : '';
    }
    doc.getElementById('cat-mobile-filter-open')?.addEventListener('click', () => setFilterDrawer(true));
    doc.getElementById('cat-mobile-filter-close')?.addEventListener('click', () => setFilterDrawer(false));
    filterBackdrop?.addEventListener('click', () => setFilterDrawer(false));
    doc.addEventListener('keydown', (e) => { if (e.key === 'Escape') setFilterDrawer(false); });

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
