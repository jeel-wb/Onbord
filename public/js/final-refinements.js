/* ONBOARDS — Final Targeted Refinements Controller
   1. Hero Quick Locality Finder (hydrated from /api/localities)
   2. Interactive 3D Pop-Up Book Learning Journey (#jb-process)
   3. Switchboard Free-Filter Pin Sync
   4. Real Ahmedabad Map (MapLibre GL JS + OpenFreeMap vector tiles + 3D buildings + fallback)
*/
(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 1. HERO QUICK LOCALITY FINDER ───────────────────────────────────────
  var finderForm = document.getElementById('ob-hero-finder');
  var finderLoc = document.getElementById('ob-hero-loc-select');
  var finderCat = document.getElementById('ob-hero-cat-select');

  if (finderForm && finderLoc && finderCat) {
    finderForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var loc = finderLoc.value;
      var cat = finderCat.value;
      if (cat === 'kids') {
        window.location.href = loc ? '/kids?locality=' + encodeURIComponent(loc) : '/kids';
        return;
      }
      var params = [];
      if (cat) params.push('category=' + encodeURIComponent(cat));
      if (loc) params.push('locality=' + encodeURIComponent(loc));
      window.location.href = 'category.html' + (params.length ? '?' + params.join('&') : '');
    });
  }

  // Hydrate all 66 Ahmedabad localities from real backend once
  var cachedLocalities = null;
  function loadRealLocalities(cb) {
    if (cachedLocalities) return cb(cachedLocalities);
    fetch('/api/localities')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var list = Array.isArray(data) ? data : (data && Array.isArray(data.localities) ? data.localities : []);
        cachedLocalities = list.map(function (item) {
          return typeof item === 'string' ? item : (item && item.name ? item.name : '');
        }).filter(Boolean);
        cb(cachedLocalities);
      })
      .catch(function () {
        cachedLocalities = [];
        cb(cachedLocalities);
      });
  }

  if (finderLoc) {
    loadRealLocalities(function (names) {
      if (!names.length) return;
      var existing = {};
      Array.prototype.forEach.call(finderLoc.options, function (opt) {
        existing[opt.value] = true;
      });
      names.forEach(function (name) {
        if (!existing[name]) {
          var opt = document.createElement('option');
          opt.value = name;
          opt.textContent = name;
          finderLoc.appendChild(opt);
        }
      });
    });
  }

  // ── 2. INTERACTIVE 3D POP-UP BOOK LEARNING JOURNEY (#jb-process) ────────
  var bookSection = document.getElementById('jb-process');
  var bookSpread = document.getElementById('ob-pbook-spread');
  var bookLeaf = document.getElementById('ob-pbook-leaf');
  var bookDesk = document.getElementById('ob-pbook-desk');
  var bookFolio = document.getElementById('ob-pbook-folio-step');
  var bookTitle = document.getElementById('ob-pbook-title');
  var bookDesc = document.getElementById('ob-pbook-desc');
  var bookTags = document.getElementById('ob-pbook-tags');
  var bookCta = document.getElementById('ob-pbook-cta');
  var bookImg = document.getElementById('ob-pbook-img');
  var bookChip = document.getElementById('ob-pbook-chip');
  var bookCapLeft = document.getElementById('ob-pbook-cap-left');
  var bookCapRight = document.getElementById('ob-pbook-cap-right');
  var bookPageNum = document.getElementById('ob-pbook-page-num');
  var btnPrev = document.getElementById('ob-pbook-prev');
  var btnNext = document.getElementById('ob-pbook-next');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.ob-pbook-tab'));
  var dots = Array.prototype.slice.call(document.querySelectorAll('.ob-pbook-dot'));

  var BOOK_PAGES = [
    {
      folio: '01 / 05 • DISCOVER',
      title: 'Filter 66 Ahmedabad Localities.',
      desc: 'Browse verified Institutes, Tuitions, Skill Courses, Workshops, Libraries, Hackathons, and Kids Playzones right in your neighbourhood.',
      tags: ['66 Localities', 'Education & Events', 'Verified Hosts'],
      ctaText: 'Explore Listings →',
      ctaHref: 'category.html?category=education',
      img: '/assets/images/hero-campus.webp',
      imgAlt: 'Ahmedabad campus courtyard',
      chip: 'Step 01 • Discover',
      capLeft: 'Navrangpura • Satellite • Bopal',
      capRight: '66 Areas'
    },
    {
      folio: '02 / 05 • AVAILABILITY',
      title: 'Inspect Live Dates & Open Seats.',
      desc: 'Check real batch timings, transparent fees, syllabus coverage, and live remaining seat counts synced directly with Ahmedabad institutes.',
      tags: ['Real-Time Seats', 'Transparent Fees', 'Verified Schedules'],
      ctaText: 'Check Institutes →',
      ctaHref: 'institutes.html',
      img: '/assets/images/forest-education-studio.webp',
      imgAlt: 'Students reviewing batch schedules and courses',
      chip: 'Step 02 • Live Seats',
      capLeft: 'Live Batch Counts',
      capRight: 'Updated Daily'
    },
    {
      folio: '03 / 05 • SELECT',
      title: 'Pick Your Preferred Slot or Pass.',
      desc: 'Choose a trial demo class, full coaching batch, reading-room desk, kids playzone session, or weekend workshop pass with zero hidden charges.',
      tags: ['Demo Classes', 'Full Batches', 'Weekend Passes'],
      ctaText: 'Browse Events →',
      ctaHref: 'category.html?category=events',
      img: '/assets/images/stream-course.webp',
      imgAlt: 'Focused classroom learning session',
      chip: 'Step 03 • Select',
      capLeft: 'Demo • Batch • Pass',
      capRight: 'Clear Fees'
    },
    {
      folio: '04 / 05 • SIGN IN',
      title: 'Verify Safely in Seconds.',
      desc: 'Sign in with your Student or Parent account. Under-18 learners include built-in parent/guardian consent verification and QR pickup safety.',
      tags: ['Student & Parent Auth', 'Under-18 Consent', 'QR Pickup Safe'],
      ctaText: 'Student Sign In →',
      ctaHref: 'student-login.html',
      img: '/assets/images/photo-library-reading.webp',
      imgAlt: 'Quiet reading library study desk',
      chip: 'Step 04 • Age-Safe',
      capLeft: 'Guardian Verified',
      capRight: 'Protected'
    },
    {
      folio: '05 / 05 • CONFIRM',
      title: 'Seat Locked & Tracked Live.',
      desc: 'Your reservation is locked conflict-free on the server. Track live confirmation status and QR passes anytime inside your Student Dashboard.',
      tags: ['Instant Lock', 'QR Pickup Pass', 'Live Dashboard'],
      ctaText: 'Open Dashboard →',
      ctaHref: 'student-dashboard.html',
      img: '/assets/images/forest-events-workshop.webp',
      imgAlt: 'Collaborative Ahmedabad workshop session',
      chip: 'Step 05 • Confirmed',
      capLeft: 'Conflict-Free Booking',
      capRight: 'Confirmed'
    }
  ];

  var currentPage = 0;
  var flipTimer = null;

  function renderBookPage(idx, direction) {
    idx = Math.max(0, Math.min(BOOK_PAGES.length - 1, idx));
    var data = BOOK_PAGES[idx];
    var isChange = idx !== currentPage;
    currentPage = idx;

    function applyContent() {
      if (bookFolio) bookFolio.textContent = data.folio;
      if (bookTitle) bookTitle.textContent = data.title;
      if (bookDesc) bookDesc.textContent = data.desc;
      if (bookTags) {
        bookTags.innerHTML = data.tags.map(function (t) {
          return '<span class="ob-pbook-tag">' + t + '</span>';
        }).join('');
      }
      if (bookCta) {
        bookCta.textContent = data.ctaText;
        bookCta.setAttribute('href', data.ctaHref);
      }
      if (bookImg) {
        bookImg.src = data.img;
        bookImg.alt = data.imgAlt;
      }
      if (bookChip) bookChip.textContent = data.chip;
      if (bookCapLeft) bookCapLeft.textContent = data.capLeft;
      if (bookCapRight) bookCapRight.textContent = data.capRight;
      if (bookPageNum) bookPageNum.textContent = 'Page 0' + (idx + 1) + ' of 05';

      tabs.forEach(function (t, i) {
        var active = i === idx;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      dots.forEach(function (d, i) {
        d.classList.toggle('is-active', i === idx);
        d.setAttribute('aria-current', i === idx ? 'step' : 'false');
      });
      if (btnPrev) btnPrev.disabled = idx === 0;
      if (btnNext) btnNext.disabled = idx === BOOK_PAGES.length - 1;
    }

    if (isChange && bookSpread && bookLeaf && !prefersReduced && window.innerWidth > 860) {
      window.clearTimeout(flipTimer);
      bookSpread.classList.add('is-turning');
      bookLeaf.classList.remove('is-flipping-next', 'is-flipping-prev');
      void bookLeaf.offsetWidth; // restart animation cleanly
      bookLeaf.classList.add(direction < 0 ? 'is-flipping-prev' : 'is-flipping-next');

      flipTimer = window.setTimeout(function () {
        applyContent();
        bookSpread.classList.remove('is-turning');
      }, 210);
    } else {
      applyContent();
    }
  }

  if (bookSpread) {
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var nextIdx = parseInt(tab.getAttribute('data-book-step'), 10);
        if (!isNaN(nextIdx)) renderBookPage(nextIdx, nextIdx >= currentPage ? 1 : -1);
      });
    });
    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        var nextIdx = parseInt(dot.getAttribute('data-book-dot'), 10);
        if (!isNaN(nextIdx)) renderBookPage(nextIdx, nextIdx >= currentPage ? 1 : -1);
      });
    });
    if (btnPrev) {
      btnPrev.addEventListener('click', function () {
        renderBookPage(currentPage - 1, -1);
      });
    }
    if (btnNext) {
      btnNext.addEventListener('click', function () {
        renderBookPage(currentPage + 1, 1);
      });
    }

    // Subtle pointer tilt on desktop for tactile 3D hardcover feel
    if (bookDesk && !prefersReduced) {
      bookDesk.addEventListener('pointermove', function (e) {
        if (window.innerWidth <= 860) return;
        var rect = bookDesk.getBoundingClientRect();
        var nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        var ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        bookDesk.style.transform =
          'rotateX(' + (4 - ny * 2.4).toFixed(2) + 'deg) rotateY(' + (nx * 3.0).toFixed(2) + 'deg)';
      });
      bookDesk.addEventListener('pointerleave', function () {
        bookDesk.style.transform = 'rotateX(4deg) rotateY(0deg)';
      });
    }

    // Keyboard navigation when focused inside book section
    if (bookSection) {
      bookSection.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') renderBookPage(currentPage + 1, 1);
        if (e.key === 'ArrowLeft') renderBookPage(currentPage - 1, -1);
      });
    }

    renderBookPage(0, 1);
  }

  // ── 3. SWITCHBOARD FREE-FILTER PIN SYNC ─────────────────────────────────
  var swBoard = document.getElementById('ob3d-space-switchboard');
  if (swBoard) {
    var freeBtn = swBoard.querySelector('[data-sw-key="free"]');
    var pinsBox = swBoard.querySelector('[data-sw-pins]');
    function syncFreePin() {
      if (!freeBtn || !pinsBox) return;
      var isFree = freeBtn.getAttribute('aria-checked') === 'true';
      var existingFree = pinsBox.querySelector('[data-free-pin]');
      if (isFree && !existingFree) {
        var a = document.createElement('a');
        a.className = 'ob3d-hotspot-pin';
        a.setAttribute('data-free-pin', '1');
        a.href = '/kids?budget=free';
        a.textContent = 'Free ₹0 Sessions';
        pinsBox.insertBefore(a, pinsBox.firstChild);
      } else if (!isFree && existingFree) {
        existingFree.remove();
      }
    }
    swBoard.querySelectorAll('.ob3d-sw-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        window.setTimeout(syncFreePin, 40);
      });
    });
  }

  // ── 4. REAL AHMEDABAD MAP (MAPLIBRE GL JS + OPENFREEMAP) ────────────────
  var mapStage = document.getElementById('ob-realmap-stage');
  var mapContainer = document.getElementById('ob-ahmedabad-map');
  var mapZoneEl = document.getElementById('ob-map-zone');
  var mapNameEl = document.getElementById('ob-map-name');
  var mapCtaEl = document.getElementById('ob-map-cta');
  var locSearchInput = document.getElementById('ob-loc-search');
  var locListEl = document.getElementById('ob-loc-list');
  var btn3dToggle = document.getElementById('ob-map-3d-toggle');

  // Verified Ahmedabad WGS84 coordinates [lng, lat]
  var AHMEDABAD_CENTER = [72.5550, 23.0330];
  var LOCALITY_COORDS = {
    'Ambawadi':           { coords: [72.5480, 23.0218], zone: 'Central West • Residential' },
    'Anandnagar':         { coords: [72.5175, 23.0128], zone: 'West Hub • Prahladnagar Border' },
    'Ashram Road':        { coords: [72.5698, 23.0358], zone: 'Central Riverfront • Spine' },
    'Bapunagar':          { coords: [72.6290, 23.0398], zone: 'East Ahmedabad • Core' },
    'Bodakdev':           { coords: [72.5070, 23.0410], zone: 'West Hub • Sindhu Bhavan Belt' },
    'Bopal':              { coords: [72.4634, 23.0338], zone: 'West Growth • Ring Road Belt' },
    'CG Road':            { coords: [72.5597, 23.0272], zone: 'City Center • Commercial Spine' },
    'CTM':                { coords: [72.6338, 22.9960], zone: 'East Ahmedabad • Highway' },
    'Chandkheda':         { coords: [72.5877, 23.1116], zone: 'North Ahmedabad • Sabarmati' },
    'Drive-In Road':      { coords: [72.5295, 23.0470], zone: 'West Hub • Thaltej Corridor' },
    'Ellisbridge':        { coords: [72.5655, 23.0242], zone: 'Central • Riverfront Heritage' },
    'Ghatlodia':          { coords: [72.5367, 23.0695], zone: 'North West • Residential' },
    'Gota':               { coords: [72.5365, 23.1003], zone: 'North West • SG Highway North' },
    'Gurukul':            { coords: [72.5360, 23.0485], zone: 'West Hub • Campus Area' },
    'Hansol':             { coords: [72.6168, 23.0772], zone: 'North East • Airport Belt' },
    'Hatkeshwar':         { coords: [72.6265, 23.0052], zone: 'East Core • Amraiwadi' },
    'Isanpur':            { coords: [72.5960, 22.9765], zone: 'South East • Narol Belt' },
    'Jagatpur':           { coords: [72.5480, 23.1145], zone: 'North West • SG Highway' },
    'Jodhpur':            { coords: [72.5205, 23.0205], zone: 'West Hub • Satellite' },
    'Juhapura':           { coords: [72.5210, 22.9990], zone: 'South West • Sarkhej Road' },
    'Kankaria':           { coords: [72.6010, 23.0063], zone: 'East Core • Lakefront' },
    'Khokhra':            { coords: [72.6152, 23.0040], zone: 'East Core • Maninagar North' },
    'Koba':               { coords: [72.6335, 23.1335], zone: 'North • Gandhinagar Link' },
    'Law Garden':         { coords: [72.5565, 23.0248], zone: 'Central West • Park Belt' },
    'Makarba':            { coords: [72.5020, 22.9935], zone: 'South West • SG Highway South' },
    'Maninagar':          { coords: [72.6033, 22.9962], zone: 'East Core • Kankaria Lakefront' },
    'Meghaninagar':       { coords: [72.6085, 23.0585], zone: 'North East • Civil Belt' },
    'Memnagar':           { coords: [72.5365, 23.0545], zone: 'West Hub • Drive-In Belt' },
    'Mithakhali':         { coords: [72.5620, 23.0308], zone: 'Central West • Navrangpura' },
    'Motera':             { coords: [72.5982, 23.0955], zone: 'North • Stadium Corridor' },
    'Naranpura':          { coords: [72.5535, 23.0588], zone: 'North West • Residential Core' },
    'Naroda':             { coords: [72.6580, 23.0740], zone: 'North East • Ring Road' },
    'Narol':              { coords: [72.5875, 22.9615], zone: 'South East • Highway Circle' },
    'Navrangpura':        { coords: [72.5610, 23.0365], zone: 'Central West • University Belt' },
    'Nehrunagar':         { coords: [72.5405, 23.0220], zone: 'Central West • Ambawadi' },
    'New Ranip':          { coords: [72.5615, 23.0940], zone: 'North • Ranip Extension' },
    'Nikol':              { coords: [72.6656, 23.0457], zone: 'East Growth • Ring Road East' },
    'Odhav':              { coords: [72.6610, 23.0230], zone: 'East • Industrial & Residential' },
    'Paldi':              { coords: [72.5616, 23.0126], zone: 'Central West • Riverfront Belt' },
    'Prahladnagar':       { coords: [72.5078, 23.0120], zone: 'Tech Corridor • Corporate Zone' },
    'Ranip':              { coords: [72.5735, 23.0810], zone: 'North • Sabarmati West' },
    'SG Highway':         { coords: [72.5065, 23.0469], zone: 'University Zone • West Spine' },
    'Sabarmati':          { coords: [72.5880, 23.0760], zone: 'North • Riverfront Heritage' },
    'Saraspur':           { coords: [72.6165, 23.0338], zone: 'Central East • Heritage' },
    'Sarkhej':            { coords: [72.4958, 22.9870], zone: 'South West • Roza Corridor' },
    'Satellite':          { coords: [72.5177, 23.0285], zone: 'West Hub • SG & Prahlad Border' },
    'Science City':       { coords: [72.4945, 23.0748], zone: 'North West • STEM Corridor' },
    'Shahibaug':          { coords: [72.5930, 23.0580], zone: 'North Central • Cantonment' },
    'Shela':              { coords: [72.4565, 23.0055], zone: 'South West • Growth Belt' },
    'Shilaj':             { coords: [72.4675, 23.0575], zone: 'North West • Green Belt' },
    'Shivranjani':        { coords: [72.5320, 23.0245], zone: 'West Hub • Satellite Spine' },
    'Shyamal':            { coords: [72.5300, 23.0135], zone: 'West Hub • Crossroads' },
    'Sindhu Bhavan Road': { coords: [72.4990, 23.0418], zone: 'West Hub • SBR Lifestyle' },
    'Sola':               { coords: [72.5190, 23.0695], zone: 'North West • Science City Rd' },
    'South Bopal':        { coords: [72.4660, 23.0155], zone: 'West Growth • Ring Road' },
    'Thaltej':            { coords: [72.4998, 23.0498], zone: 'North West • SG Crossroad' },
    'Tragad':             { coords: [72.5675, 23.1180], zone: 'North • Chandkheda West' },
    'University Area':    { coords: [72.5465, 23.0380], zone: 'Central West • Campus Hub' },
    'Usmanpura':          { coords: [72.5700, 23.0458], zone: 'Central Riverfront • North' },
    'Vaishnodevi Circle': { coords: [72.5415, 23.1335], zone: 'North West • SG Highway' },
    'Vasna':              { coords: [72.5470, 23.0020], zone: 'South West • Riverfront' },
    'Vastral':            { coords: [72.6580, 23.0010], zone: 'East Growth • Metro Belt' },
    'Vastrapur':          { coords: [72.5293, 23.0395], zone: 'Campus Belt • Lake & IIM Road' },
    'Vatva':              { coords: [72.6340, 22.9570], zone: 'South East • Ring Road' },
    'Vejalpur':           { coords: [72.5170, 23.0025], zone: 'South West • Prahladnagar' },
    'Zundal':             { coords: [72.5815, 23.1345], zone: 'North • Chandkheda Ring Rd' }
  };

  var mlMap = null;
  var markerButtons = {};
  var is3DEnabled = !prefersReduced;
  var selectedLocality = 'Navrangpura';

  function activateFallback() {
    if (mapStage) mapStage.classList.add('is-fallback');
  }

  function updateCallout(name) {
    selectedLocality = name;
    var meta = LOCALITY_COORDS[name] || { zone: 'Ahmedabad • Verified Localities' };
    if (mapZoneEl) mapZoneEl.textContent = meta.zone;
    if (mapNameEl) mapNameEl.textContent = name;
    if (mapCtaEl) {
      mapCtaEl.setAttribute('href', 'category.html?locality=' + encodeURIComponent(name));
      mapCtaEl.textContent = 'View ' + name + ' Listings →';
    }

    // Highlight active list row, fallback chip, and MapLibre marker
    if (locListEl) {
      locListEl.querySelectorAll('.ob-loc-item').forEach(function (li) {
        li.classList.toggle('is-active', li.getAttribute('data-loc') === name);
      });
    }
    document.querySelectorAll('.ob-fb-zone-chip').forEach(function (chip) {
      chip.classList.toggle('is-active', chip.getAttribute('data-loc') === name);
    });
    Object.keys(markerButtons).forEach(function (k) {
      markerButtons[k].classList.toggle('is-active', k === name);
      markerButtons[k].setAttribute('aria-pressed', k === name ? 'true' : 'false');
    });

    // Smooth camera focus on real MapLibre map
    if (mlMap && meta.coords) {
      var camOpts = {
        center: meta.coords,
        zoom: 13.4,
        pitch: is3DEnabled ? 46 : 0,
        bearing: is3DEnabled ? -10 : 0
      };
      if (prefersReduced) {
        mlMap.jumpTo(camOpts);
      } else {
        mlMap.flyTo(Object.assign({ duration: 1050, essential: true }, camOpts));
      }
    }
  }

  // Bind fallback chips
  document.querySelectorAll('.ob-fb-zone-chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      updateCallout(chip.getAttribute('data-loc'));
    });
  });

  // Bind locality list & hydrate all 66 DB localities for live search
  function bindListItems() {
    if (!locListEl) return;
    locListEl.querySelectorAll('.ob-loc-item').forEach(function (li) {
      var btn = li.querySelector('.ob-loc-item__btn');
      if (btn && !btn.dataset.bound) {
        btn.dataset.bound = '1';
        btn.addEventListener('click', function () {
          updateCallout(li.getAttribute('data-loc'));
        });
      }
    });
  }
  bindListItems();

  if (locListEl) {
    loadRealLocalities(function (names) {
      if (!names.length) return;
      var existing = {};
      locListEl.querySelectorAll('.ob-loc-item').forEach(function (li) {
        existing[li.getAttribute('data-loc')] = true;
      });
      names.forEach(function (name) {
        if (existing[name]) return;
        var li = document.createElement('li');
        li.className = 'ob-loc-item';
        li.setAttribute('data-loc', name);
        var zoneLabel = (LOCALITY_COORDS[name] && LOCALITY_COORDS[name].zone.split('•')[0].trim()) || 'Ahmedabad';
        li.innerHTML =
          '<button class="ob-loc-item__btn" type="button">' +
            '<span class="ob-loc-item__zone"></span>' +
            '<span class="ob-loc-item__name"></span>' +
          '</button>' +
          '<a class="ob-loc-item__go">View &rarr;</a>';
        li.querySelector('.ob-loc-item__zone').textContent = zoneLabel;
        li.querySelector('.ob-loc-item__name').textContent = name;
        li.querySelector('.ob-loc-item__go').setAttribute('href', 'category.html?locality=' + encodeURIComponent(name));
        locListEl.appendChild(li);
      });
      bindListItems();
    });
  }

  if (locSearchInput && locListEl) {
    locSearchInput.addEventListener('input', function () {
      var q = locSearchInput.value.trim().toLowerCase();
      locListEl.querySelectorAll('.ob-loc-item').forEach(function (li) {
        var nm = (li.getAttribute('data-loc') || '').toLowerCase();
        li.style.display = (!q || nm.indexOf(q) !== -1) ? '' : 'none';
      });
    });
  }

  // Initialize MapLibre GL JS + OpenFreeMap vector tiles (with backup CDN & real OSM/Carto raster fallback)
  var RASTER_OSM_STYLE = {
    version: 8,
    sources: {
      'carto-voyager': {
        type: 'raster',
        tiles: [
          'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
          'https://b.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
          'https://c.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png'
        ],
        tileSize: 256,
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO'
      }
    },
    layers: [
      { id: 'carto-voyager-layer', type: 'raster', source: 'carto-voyager', minzoom: 0, maxzoom: 19 }
    ]
  };

  var mlRetries = 0;
  var backupCdnInjected = false;

  function loadBackupMapLibre() {
    if (backupCdnInjected) return;
    backupCdnInjected = true;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css';
    document.head.appendChild(link);
    var sc = document.createElement('script');
    sc.src = 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js';
    sc.onload = function () { initAhmedabadMap(); };
    sc.onerror = function () { activateFallback(); };
    document.head.appendChild(sc);
  }

  function initAhmedabadMap() {
    if (!mapContainer || !mapStage || mlMap) return;
    if (typeof window.maplibregl === 'undefined') {
      if (mlRetries < 6) {
        mlRetries += 1;
        window.setTimeout(initAhmedabadMap, 350);
        return;
      }
      if (!backupCdnInjected) {
        loadBackupMapLibre();
        return;
      }
      activateFallback();
      return;
    }

    // Quick WebGL support check
    try {
      var testCanvas = document.createElement('canvas');
      var gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
      if (!gl) {
        activateFallback();
        return;
      }
    } catch (e) {
      activateFallback();
      return;
    }

    var vectorFailed = false;
    var tileErrorCount = 0;
    var rasterErrorCount = 0;

    function switchToRasterStyle() {
      if (vectorFailed || !mlMap) return;
      vectorFailed = true;
      try {
        mlMap.setStyle(RASTER_OSM_STYLE);
      } catch (e) {
        activateFallback();
      }
    }

    try {
      mlMap = new window.maplibregl.Map({
        container: 'ob-ahmedabad-map',
        style: 'https://tiles.openfreemap.org/styles/positron',
        center: AHMEDABAD_CENTER,
        zoom: 11.8,
        pitch: is3DEnabled ? 42 : 0,
        bearing: is3DEnabled ? -8 : 0,
        attributionControl: true
      });

      mlMap.addControl(new window.maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

      mlMap.on('error', function () {
        if (!vectorFailed) {
          tileErrorCount += 1;
          if (tileErrorCount >= 2 && !mlMap.isStyleLoaded()) {
            switchToRasterStyle();
          }
        } else {
          rasterErrorCount += 1;
          if (rasterErrorCount >= 3 && !mlMap.loaded()) {
            activateFallback();
          }
        }
      });

      // If OpenFreeMap vector style doesn't respond in 5s, switch to real OSM/Carto raster tiles
      var vectorGuard = window.setTimeout(function () {
        if (mlMap && !mlMap.isStyleLoaded() && !vectorFailed) {
          switchToRasterStyle();
        }
      }, 5000);

      // Final offline guard: only show 2D directory if neither vector nor raster tiles loaded after 10s
      var offlineGuard = window.setTimeout(function () {
        if (mlMap && !mlMap.isStyleLoaded()) {
          activateFallback();
        }
      }, 10000);

      mlMap.on('style.load', function () {
        window.clearTimeout(vectorGuard);
        window.clearTimeout(offlineGuard);
        if (mapStage) mapStage.classList.remove('is-fallback');

        // Subtle ONBOARDS mint/forest styling & 3D buildings on OpenFreeMap vector layers
        if (!vectorFailed) {
          try {
            var layers = mlMap.getStyle().layers || [];
            layers.forEach(function (layer) {
              if (layer.id.indexOf('water') !== -1 && layer.type === 'fill') {
                mlMap.setPaintProperty(layer.id, 'fill-color', '#B8DFD2');
              }
              if ((layer.id.indexOf('park') !== -1 || layer.id.indexOf('green') !== -1) && layer.type === 'fill') {
                mlMap.setPaintProperty(layer.id, 'fill-color', '#DCEFE0');
              }
            });

            var sourceKey = mlMap.getSource('openmaptiles') ? 'openmaptiles' : null;
            if (sourceKey && !mlMap.getLayer('ob-3d-buildings')) {
              var labelLayerId = null;
              for (var i = 0; i < layers.length; i++) {
                if (layers[i].type === 'symbol' && layers[i].layout && layers[i].layout['text-field']) {
                  labelLayerId = layers[i].id;
                  break;
                }
              }
              mlMap.addLayer({
                id: 'ob-3d-buildings',
                source: sourceKey,
                'source-layer': 'building',
                type: 'fill-extrusion',
                minzoom: 12.2,
                paint: {
                  'fill-extrusion-color': '#D4E7DA',
                  'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 14],
                  'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
                  'fill-extrusion-opacity': 0.72
                }
              }, labelLayerId || undefined);
            }
          } catch (err) {
            // Non-fatal style enhancement
          }
        }
      });

      // Add ALL 66 verified Ahmedabad localities as a clustered GeoJSON source
      var allGeoFeatures = Object.keys(LOCALITY_COORDS).map(function (name) {
        return {
          type: 'Feature',
          properties: { name: name, zone: LOCALITY_COORDS[name].zone },
          geometry: { type: 'Point', coordinates: LOCALITY_COORDS[name].coords }
        };
      });
      var geoData = { type: 'FeatureCollection', features: allGeoFeatures };

      mlMap.on('load', function () {
        try {
          if (!mlMap.getSource('ob-all-localities')) {
            mlMap.addSource('ob-all-localities', {
              type: 'geojson',
              data: geoData,
              cluster: true,
              clusterMaxZoom: 13,
              clusterRadius: 42
            });
            mlMap.addLayer({
              id: 'ob-clusters',
              type: 'circle',
              source: 'ob-all-localities',
              filter: ['has', 'point_count'],
              paint: {
                'circle-color': '#0b3b2c',
                'circle-radius': ['step', ['get', 'point_count'], 16, 8, 20, 18, 24],
                'circle-stroke-width': 3,
                'circle-stroke-color': '#c7f2dc',
                'circle-opacity': 0.92
              }
            });
            mlMap.addLayer({
              id: 'ob-cluster-count',
              type: 'symbol',
              source: 'ob-all-localities',
              filter: ['has', 'point_count'],
              layout: {
                'text-field': '{point_count_abbreviated}',
                'text-size': 12
              },
              paint: { 'text-color': '#ffffff' }
            });
            mlMap.addLayer({
              id: 'ob-unclustered-dot',
              type: 'circle',
              source: 'ob-all-localities',
              filter: ['!', ['has', 'point_count']],
              paint: {
                'circle-color': '#138a63',
                'circle-radius': 6.5,
                'circle-stroke-width': 2,
                'circle-stroke-color': '#ffffff'
              }
            });
            mlMap.on('click', 'ob-clusters', function (e) {
              var features = mlMap.queryRenderedFeatures(e.point, { layers: ['ob-clusters'] });
              if (!features.length) return;
              var cid = features[0].properties.cluster_id;
              mlMap.getSource('ob-all-localities').getClusterExpansionZoom(cid, function (err, zoom) {
                if (err) return;
                mlMap.easeTo({ center: features[0].geometry.coordinates, zoom: Math.min(zoom + 0.5, 15), duration: 520 });
              });
            });
            mlMap.on('click', 'ob-unclustered-dot', function (e) {
              var f = e.features && e.features[0];
              if (f && f.properties && f.properties.name) updateCallout(f.properties.name);
            });
            mlMap.on('mouseenter', 'ob-clusters', function () { mlMap.getCanvas().style.cursor = 'pointer'; });
            mlMap.on('mouseleave', 'ob-clusters', function () { mlMap.getCanvas().style.cursor = ''; });
            mlMap.on('mouseenter', 'ob-unclustered-dot', function () { mlMap.getCanvas().style.cursor = 'pointer'; });
            mlMap.on('mouseleave', 'ob-unclustered-dot', function () { mlMap.getCanvas().style.cursor = ''; });
          }
        } catch (err) {}
      });

      // Add verified Ahmedabad locality markers
      var featuredPins = [
        'Navrangpura', 'Bopal', 'Science City', 'Prahladnagar', 'Maninagar', 'Satellite', 'Chandkheda'
      ];
      featuredPins.forEach(function (name) {
        var meta = LOCALITY_COORDS[name];
        if (!meta) return;
        var el = document.createElement('button');
        el.type = 'button';
        el.className = 'ob-ml-marker' + (name === selectedLocality ? ' is-active' : '');
        el.setAttribute('aria-label', 'Focus ' + name + ' on Ahmedabad map');
        el.setAttribute('aria-pressed', name === selectedLocality ? 'true' : 'false');
        el.innerHTML = '<span class="ob-ml-marker__dot" aria-hidden="true"></span><span></span>';
        el.querySelector('span:last-child').textContent = name;
        el.addEventListener('click', function () {
          updateCallout(name);
        });
        markerButtons[name] = el;
        new window.maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat(meta.coords)
          .addTo(mlMap);
      });

      if (btn3dToggle) {
        btn3dToggle.setAttribute('aria-pressed', is3DEnabled ? 'true' : 'false');
        btn3dToggle.textContent = is3DEnabled ? '3D View: On' : '2D View';
        btn3dToggle.addEventListener('click', function () {
          is3DEnabled = !is3DEnabled;
          btn3dToggle.setAttribute('aria-pressed', is3DEnabled ? 'true' : 'false');
          btn3dToggle.textContent = is3DEnabled ? '3D View: On' : '2D View';
          if (mlMap) {
            mlMap.easeTo({
              pitch: is3DEnabled ? 46 : 0,
              bearing: is3DEnabled ? -10 : 0,
              duration: prefersReduced ? 0 : 550
            });
          }
        });
      }
    } catch (err) {
      activateFallback();
    }
  }

  // Lazy-init map when near viewport to keep initial hero paint fast
  if (mapStage && 'IntersectionObserver' in window) {
    var mapStarted = false;
    var mapIO = new IntersectionObserver(function (entries) {
      if (entries[0] && entries[0].isIntersecting && !mapStarted) {
        mapStarted = true;
        mapIO.disconnect();
        initAhmedabadMap();
      }
    }, { rootMargin: '320px 0px' });
    mapIO.observe(mapStage);
  } else {
    initAhmedabadMap();
  }
})();
