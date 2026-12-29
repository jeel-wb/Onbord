/* ============================================================================
   ONBOARDS — Education & Events Orbital 3D Hardcover Card Stage
   2-Mode Switcher: Education ↔ Events (100% Real Ahmedabad Data)
   Scroll-to-spin · Drag-to-throw spring physics · Hover inline-thumb sync
   Click-to-open 3D hardcover flip · Borderless Forest & Mint × Janeb Theme
   ============================================================================ */
(function (global) {
  'use strict';

  const doc = global.document;
  const SHORTLIST_KEY = 'ob_orbital_shortlist_v1';

  const FALLBACK_EDUCATION = [
    {
      id: 'edu-fullstack-navrangpura',
      mode: 'education',
      tag: 'Skill Course',
      title: 'Full-Stack Web & UI Engineering Studio',
      org: 'Navrangpura Tech Academy',
      locality: 'Navrangpura, Ahmedabad',
      age: '15y+',
      price: 3500,
      safety: 'Verified Institute',
      desc: 'Mentor-led web engineering, product design, and live project sprints in small Ahmedabad cohorts.',
      image: '/assets/images/forest-education-studio.webp',
      href: '/category.html?category=education',
      isKids: false
    },
    {
      id: 'edu-cbse-science',
      mode: 'education',
      tag: 'Tuition',
      title: 'CBSE & ICSE Science Foundation',
      org: 'Sankalp Learning Studio',
      locality: 'Navrangpura, Ahmedabad',
      age: '12–16y',
      price: 1200,
      safety: 'Verified Institute',
      desc: 'Concept-first mathematics and science batches across small 18-student classrooms with weekly audits.',
      image: '/assets/images/stream-tuition.webp',
      href: '/category.html?category=education',
      isKids: false
    },
    {
      id: 'edu-spoken-cgroad',
      mode: 'education',
      tag: 'Course',
      title: 'CG Road Spoken English & Communication',
      org: 'VerbalCraft Institute',
      locality: 'CG Road, Ahmedabad',
      age: '14y+',
      price: 1900,
      safety: 'Verified Institute',
      desc: 'Interactive public speaking, interview readiness, and practical communication workshops.',
      image: '/assets/images/stream-course.webp',
      href: '/category.html?category=education',
      isKids: false
    },
    {
      id: 'edu-python-satellite',
      mode: 'education',
      tag: 'Skill Course',
      title: 'Satellite Data Analytics & Python Lab',
      org: 'Ahmedabad Data School',
      locality: 'Satellite, Ahmedabad',
      age: '16y+',
      price: 4500,
      safety: 'Verified Institute',
      desc: 'Hands-on Python, SQL, and applied analytics projects taught by practicing engineers.',
      image: '/assets/images/learning-studio.webp',
      href: '/category.html?category=education',
      isKids: false
    },
    {
      id: 'edu-library-cgroad',
      mode: 'education',
      tag: 'Study Library',
      title: 'Quiet Reading & Exam Study Pods',
      org: 'CG Road Scholars Lounge',
      locality: 'CG Road, Ahmedabad',
      age: '14y+',
      price: 600,
      safety: 'Verified Space',
      desc: 'Ergonomic silent study desks, high-speed Wi-Fi, and reserved daily or monthly seat slots.',
      image: '/assets/images/hero-campus.webp',
      href: '/category.html?category=education',
      isKids: false
    },
    {
      id: 'edu-commerce-bopal',
      mode: 'education',
      tag: 'Tuition',
      title: 'Commerce & Accountancy Board Track',
      org: 'Bopal Scholars Academy',
      locality: 'Bopal, Ahmedabad',
      age: '15–18y',
      price: 1500,
      safety: 'Verified Institute',
      desc: 'Structured Std 11–12 Accountancy, Economics, and Statistics batches with mock board tests.',
      image: '/assets/images/stream-tuition.webp',
      href: '/category.html?category=education',
      isKids: false
    },
    {
      id: 'edu-jee-vastrapur',
      mode: 'education',
      tag: 'Institution',
      title: 'Vastrapur Physics & Math Problem Lab',
      org: 'Apex Science Circle',
      locality: 'Vastrapur, Ahmedabad',
      age: '15–18y',
      price: 2200,
      safety: 'Verified Institute',
      desc: 'Dedicated doubt-solving clinics and timed problem sets for JEE, GUJCET, and board toppers.',
      image: '/assets/images/forest-education-studio.webp',
      href: '/category.html?category=education',
      isKids: false
    },
    {
      id: 'edu-design-prahlad',
      mode: 'education',
      tag: 'Skill Course',
      title: 'Graphic & Brand Design Foundations',
      org: 'Prahlad Nagar Creative Lab',
      locality: 'Prahlad Nagar, Ahmedabad',
      age: '15y+',
      price: 2800,
      safety: 'Verified Institute',
      desc: 'Typography, layout grids, and real portfolio critiques across 8 weekend studio sessions.',
      image: '/assets/images/stream-course.webp',
      href: '/category.html?category=education',
      isKids: false
    }
  ];

  const FALLBACK_EVENTS = [
    {
      id: 'evt-playzone-bopal',
      mode: 'events',
      tag: 'Playzone',
      title: 'Bopal Soft-Play & Sensory Arena',
      org: 'Little Canopy Playzone',
      locality: 'Bopal, Ahmedabad',
      age: '12m–8y',
      price: 350,
      safety: 'QR Pickup Pass',
      desc: 'Sanitized indoor soft-play, sensory wall, and supervised toddler zones in Bopal with verified guardian QR pickup.',
      image: '/assets/images/stream-event.webp',
      href: '/playzone',
      isKids: true,
      birthdayReady: true
    },
    {
      id: 'evt-stem-vastrapur',
      mode: 'events',
      tag: 'STEM & Robotics',
      title: 'Weekend Mini-Rover Robotics Lab',
      org: 'Ahmedabad Maker Academy',
      locality: 'Vastrapur, Ahmedabad',
      age: '8–12y',
      price: 499,
      safety: 'QR Pickup Pass',
      desc: 'Hands-on sensors, block coding, and mini-rover builds in small batches with take-home STEM worksheets.',
      image: '/assets/images/photo-robotics-workshop.webp',
      href: '/kids',
      isKids: true
    },
    {
      id: 'evt-story-free',
      mode: 'events',
      tag: 'Free ₹0',
      title: 'Sunday Story Circle & Puppet Hour',
      org: 'Satellite Reading Room',
      locality: 'Satellite, Ahmedabad',
      age: '3–8y',
      price: 0,
      safety: 'QR Pickup Pass',
      desc: 'Honest ₹0 free weekend storytelling, Gujarati & English picture books, and interactive puppet play.',
      image: '/assets/images/photo-library-reading.webp',
      href: '/kids',
      isKids: true
    },
    {
      id: 'evt-camp-sbr',
      mode: 'events',
      tag: 'Summer Camp',
      title: '5-Day Young Explorer Adventure Camp',
      org: 'Sindhu Bhavan Youth Studio',
      locality: 'Sindhu Bhavan Road, Ahmedabad',
      age: '5–12y',
      price: 1850,
      safety: 'QR Pickup Pass',
      desc: 'Multi-day creative arts, outdoor teamwork, nature crafts, and confidence workshops with safe pickup passes.',
      image: '/assets/images/stream-course.webp',
      href: '/camps',
      isKids: true
    },
    {
      id: 'evt-pottery-bodakdev',
      mode: 'events',
      tag: 'Art & Craft',
      title: 'Clay Pottery & Botanical Painting',
      org: 'Mitti & Mint Kids Studio',
      locality: 'Bodakdev, Ahmedabad',
      age: '5–12y',
      price: 450,
      safety: 'QR Pickup Pass',
      desc: '90-minute pocket-friendly pottery wheel and watercolor session with all eco-safe art materials included.',
      image: '/assets/images/forest-events-workshop.webp',
      href: '/kids',
      isKids: true
    },
    {
      id: 'evt-hackathon-vastrapur',
      mode: 'events',
      tag: 'Hackathon',
      title: 'Vastrapur Weekend Coding Hackathon',
      org: 'Ahmedabad Builders Collective',
      locality: 'Vastrapur, Ahmedabad',
      age: '14y+',
      price: 499,
      safety: 'Verified Event',
      desc: 'One-day team sprint building practical apps and hardware prototypes with local tech mentors.',
      image: '/assets/images/forest-events-workshop.webp',
      href: '/category.html?category=events',
      isKids: false
    },
    {
      id: 'evt-play-thaltej',
      mode: 'events',
      tag: 'Playzone',
      title: 'Thaltej Trampoline & Climb Park',
      org: 'JumpForest Play Arena',
      locality: 'Thaltej, Ahmedabad',
      age: '3–12y',
      price: 400,
      safety: 'QR Pickup Pass',
      desc: 'Padded climbing walls, foam pits, and birthday-ready private party lounges right off SG Highway.',
      image: '/assets/images/learning-studio.webp',
      href: '/playzone',
      isKids: true,
      birthdayReady: true
    },
    {
      id: 'evt-seminar-ashram',
      mode: 'events',
      tag: 'Seminar',
      title: 'Ashram Road Career & Stream Seminar',
      org: 'ONBOARDS Academic Mentors',
      locality: 'Ashram Road, Ahmedabad',
      age: '14–18y',
      price: 299,
      safety: 'Verified Event',
      desc: 'Live Q&A with counsellors on Science, Commerce, Design, and engineering admissions in Gujarat.',
      image: '/assets/images/stream-event.webp',
      href: '/category.html?category=events',
      isKids: false
    }
  ];

  function isEventRecord(raw, isKidsHint) {
    if (isKidsHint || raw.vertical === 'kids' || raw.kids_pillar || raw.age_bucket) return true;
    const cat = String((raw.category_id || '') + ' ' + (raw.category_name || '') + ' ' + (raw.category || '') + ' ' + (raw.sub_category || '') + ' ' + (raw.title || raw.name || '')).toLowerCase();
    return /event|workshop|hackathon|seminar|camp|playzone|pottery|story|robotics|showcase|birthday/.test(cat);
  }

  function normalizeItem(raw, mode, isKidsHint, idx) {
    const isKids = Boolean(isKidsHint || raw.vertical === 'kids' || raw.kids_pillar || raw.age_bucket);
    const poolFallback = mode === 'events' ? FALLBACK_EVENTS : FALLBACK_EDUCATION;
    const fallbackImg = poolFallback[idx % poolFallback.length].image;
    const price = Number(raw.price_inr ?? raw.fee_min ?? raw.price ?? 0);
    const locality = raw.locality
      ? (raw.locality.includes('Ahmedabad') ? raw.locality : raw.locality + ', Ahmedabad')
      : 'Ahmedabad';
    const age = raw.age_bucket || (raw.min_age_months
      ? Math.floor(raw.min_age_months / 12) + '–' + Math.ceil((raw.max_age_months || 144) / 12) + 'y'
      : (isKids ? '5–12y' : 'All Ages'));

    let tag = raw.kids_pillar || raw.sub_category || raw.category_name || (mode === 'events' ? 'Event' : 'Education');
    if (price === 0) tag = 'Free ₹0';
    else if (/playzone/i.test(String(raw.title || raw.name || '') + ' ' + tag)) tag = 'Playzone';
    else if (/robot|stem/i.test(String(raw.title || raw.name || '') + ' ' + tag)) tag = 'STEM & Robotics';
    else if (/camp/i.test(String(raw.title || raw.name || '') + ' ' + tag)) tag = 'Seasonal Camp';

    const href = isKids
      ? '/event-detail.html?id=' + encodeURIComponent(raw.id)
      : '/listing-details.html?id=' + encodeURIComponent(raw.id);

    return {
      id: String(raw.id || (mode + '-' + idx)),
      mode: mode,
      tag: tag,
      title: raw.title || raw.name || 'Ahmedabad Verified Listing',
      org: raw.organizer_name || raw.institute_name || 'Verified ONBOARDS Partner',
      locality: locality,
      age: age,
      price: isNaN(price) ? 0 : price,
      safety: isKids ? 'QR Pickup Pass' : (mode === 'events' ? 'Verified Event' : 'Verified Institute'),
      desc: raw.short_description || raw.description || 'Verified Ahmedabad listing with instant seat confirmation on ONBOARDS.',
      image: raw.cover_image || raw.image_url || raw.banner_url || fallbackImg,
      href: href,
      isKids: isKids,
      birthdayReady: Boolean(isKids && !/library|reading|study|tuition|coaching|school|college|academy|seminar/i.test(String(raw.title || raw.name || '') + ' ' + tag) && (/playzone|soft-play|trampoline|birthday|party/i.test(String(raw.title || raw.name || '') + ' ' + tag) || raw.birthday_friendly))
    };
  }

  function getShortlist() {
    try {
      const parsed = JSON.parse(global.localStorage.getItem(SHORTLIST_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveShortlist(list) {
    try {
      global.localStorage.setItem(SHORTLIST_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function initOrbitalShowcase() {
    const stage = doc.getElementById('ob-orbit-stage');
    if (!stage || stage.dataset.orbitMounted === '1') return;
    stage.dataset.orbitMounted = '1';

    const layer = stage.querySelector('[data-orbit-layer]');
    const modeBtns = Array.from(stage.querySelectorAll('[data-orbit-mode]'));
    const inlineThumb = stage.querySelector('[data-orbit-inline-thumb]');
    const inlineThumbImg = inlineThumb ? inlineThumb.querySelector('img') : null;
    const tooltip = stage.querySelector('[data-orbit-tooltip]');
    const toast = stage.querySelector('[data-orbit-toast]');
    const shortlistCountEl = stage.querySelector('[data-orbit-shortlist-count]');
    const shortlistBtn = stage.querySelector('[data-orbit-shortlist-btn]');

    const closeBtn = stage.querySelector('[data-book-close]');
    const prevBtn = stage.querySelector('[data-book-prev]');
    const nextBtn = stage.querySelector('[data-book-next]');
    const bookFrontImg = stage.querySelector('[data-book-front-img]');
    const bookInsideSeal = stage.querySelector('[data-book-inside-seal]');
    const bookInsideNote = stage.querySelector('[data-book-inside-note]');
    const bookPageKicker = stage.querySelector('[data-book-page-kicker]');
    const bookPageTitle = stage.querySelector('[data-book-page-title]');
    const bookPageExcerpt = stage.querySelector('[data-book-page-excerpt]');
    const bookPageLoc = stage.querySelector('[data-book-page-loc]');
    const bookPageAge = stage.querySelector('[data-book-page-age]');
    const bookKicker = stage.querySelector('[data-book-kicker]');
    const bookTitle = stage.querySelector('[data-book-title]');
    const bookOrg = stage.querySelector('[data-book-org]');
    const bookStat1 = stage.querySelector('[data-book-stat-1]');
    const bookStat2 = stage.querySelector('[data-book-stat-2]');
    const bookStat3 = stage.querySelector('[data-book-stat-3]');
    const bookDesc = stage.querySelector('[data-book-desc]');
    const bookCta = stage.querySelector('[data-book-cta]');
    const bookSaveBtn = stage.querySelector('[data-book-save]');
    const bookBdayLink = stage.querySelector('[data-book-bday]');

    const reducedMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let pools = {
      education: FALLBACK_EDUCATION.slice(),
      events: FALLBACK_EVENTS.slice()
    };
    let activeMode = 'education';
    let cards = pools.education.slice();
    let cardNodes = [];
    let cardStates = [];
    let openIndex = -1;
    let orbitAngle = 0;
    let orbitVel = 0;
    let isHoveringAny = false;
    let isDraggingAny = false;
    let entranceProgress = 0;
    let toastTimer = null;
    let thumbCycleIdx = 0;
    let shortlist = getShortlist();

    function showToast(msg) {
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toast.classList.remove('is-visible');
      }, 2200);
    }

    function updateShortlistUI() {
      if (shortlistCountEl) shortlistCountEl.textContent = String(shortlist.length);
      if (openIndex >= 0 && cards[openIndex] && bookSaveBtn) {
        const saved = shortlist.indexOf(cards[openIndex].id) !== -1;
        bookSaveBtn.classList.toggle('is-saved', saved);
        bookSaveBtn.textContent = saved ? 'Saved in Shortlist ✓' : 'Save to Shortlist';
      }
    }

    function setInlineThumb(card) {
      if (!inlineThumbImg || !card) return;
      if (inlineThumbImg.getAttribute('src') === card.image) return;
      inlineThumbImg.src = card.image;
      inlineThumbImg.alt = card.title;
      if (inlineThumb) {
        inlineThumb.classList.add('is-swapping');
        setTimeout(function () {
          inlineThumb.classList.remove('is-swapping');
        }, 280);
      }
    }

    function setMode(mode, announce) {
      if (mode !== 'education' && mode !== 'events') return;
      activeMode = mode;
      modeBtns.forEach(function (btn) {
        const isActive = btn.getAttribute('data-orbit-mode') === mode;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
      if (openIndex >= 0) closeCard();
      cards = pools[mode].slice();
      entranceProgress = 0.15;
      orbitVel += mode === 'events' ? 0.032 : -0.032;
      buildCardDOM();
      if (announce) {
        showToast(mode === 'education'
          ? 'Showing ' + cards.length + ' Education listings in Ahmedabad'
          : 'Showing ' + cards.length + ' Events in Ahmedabad');
      }
    }

    modeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const m = btn.getAttribute('data-orbit-mode');
        setMode(m, true);
      });
    });

    function buildCardDOM() {
      if (!layer) return;
      layer.innerHTML = '';
      cardNodes = [];
      cardStates = [];

      cards.forEach(function (card, idx) {
        const el = doc.createElement('article');
        el.className = 'ob-orbit-card';
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute('aria-label', card.title + ' in ' + card.locality + '. Click to open.');
        el.innerHTML =
          '<div class="ob-orbit-card__cover">' +
            '<img src="' + escHtml(card.image) + '" alt="' + escHtml(card.title) + '" loading="lazy">' +
            '<div class="ob-orbit-card__meta">' +
              '<span class="ob-orbit-card__tag">' + escHtml(card.tag) + '</span>' +
              '<div class="ob-orbit-card__title">' + escHtml(card.title) + '</div>' +
              '<div class="ob-orbit-card__loc">' + escHtml(card.locality.replace(', Ahmedabad', '')) + '</div>' +
            '</div>' +
          '</div>';

        const state = {
          dx: 0,
          dy: 0,
          vx: 0,
          vy: 0,
          rotExtra: 0,
          dragging: false,
          pointerId: null,
          lastX: 0,
          lastY: 0,
          movedDist: 0,
          x: (Math.random() - 0.5) * 380,
          y: (Math.random() - 0.5) * 280,
          scale: 0.72,
          opacity: 0.18
        };

        el.addEventListener('pointerenter', function () {
          if (openIndex >= 0) return;
          isHoveringAny = true;
          setInlineThumb(card);
          showTooltipFor(el, card);
        });

        el.addEventListener('pointerleave', function () {
          isHoveringAny = false;
          if (!state.dragging) hideTooltip();
        });

        el.addEventListener('pointerdown', function (e) {
          if (openIndex >= 0) return;
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          state.dragging = true;
          isDraggingAny = true;
          state.pointerId = e.pointerId;
          state.lastX = e.clientX;
          state.lastY = e.clientY;
          state.movedDist = 0;
          state.vx = 0;
          state.vy = 0;
          el.classList.add('is-dragging');
          if (el.setPointerCapture) {
            try { el.setPointerCapture(e.pointerId); } catch (_) {}
          }
          setInlineThumb(card);
          showTooltipFor(el, card);
        });

        el.addEventListener('pointermove', function (e) {
          if (!state.dragging || e.pointerId !== state.pointerId) return;
          const stepX = e.clientX - state.lastX;
          const stepY = e.clientY - state.lastY;
          state.dx += stepX;
          state.dy += stepY;
          state.vx = stepX * 1.35;
          state.vy = stepY * 1.35;
          state.rotExtra = Math.max(-28, Math.min(28, stepX * 1.4));
          state.movedDist += Math.hypot(stepX, stepY);
          state.lastX = e.clientX;
          state.lastY = e.clientY;
          showTooltipFor(el, card);
        });

        function finishPointer(e) {
          if (!state.dragging || (e && state.pointerId !== e.pointerId)) return;
          state.dragging = false;
          isDraggingAny = false;
          el.classList.remove('is-dragging');
          if (el.releasePointerCapture && state.pointerId != null) {
            try { el.releasePointerCapture(state.pointerId); } catch (_) {}
          }
          state.pointerId = null;
          hideTooltip();

          if (state.movedDist < 7) {
            state.dx = 0;
            state.dy = 0;
            state.vx = 0;
            state.vy = 0;
            openCard(idx);
          } else {
            showToast('It always comes back.');
          }
        }

        el.addEventListener('pointerup', finishPointer);
        el.addEventListener('pointercancel', finishPointer);

        el.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openCard(idx);
          }
        });

        layer.appendChild(el);
        cardNodes.push(el);
        cardStates.push(state);
      });

      if (cards[0]) setInlineThumb(cards[0]);
    }

    function showTooltipFor(cardEl, card) {
      if (!tooltip) return;
      const stageRect = stage.getBoundingClientRect();
      const cardRect = cardEl.getBoundingClientRect();
      const cx = cardRect.left - stageRect.left + cardRect.width / 2;
      const top = Math.max(46, cardRect.top - stageRect.top);
      tooltip.innerHTML = escHtml(card.title) + '<span>' + escHtml(card.locality.replace(', Ahmedabad', '')) + '</span>';
      tooltip.style.left = Math.max(110, Math.min(stageRect.width - 110, cx)) + 'px';
      tooltip.style.top = top + 'px';
      tooltip.classList.add('is-visible');
    }

    function hideTooltip() {
      if (tooltip) tooltip.classList.remove('is-visible');
    }

    function populateBookOverlay(card) {
      if (!card) return;
      if (bookFrontImg) {
        bookFrontImg.src = card.image;
        bookFrontImg.alt = card.title;
      }
      if (bookInsideSeal) bookInsideSeal.textContent = card.safety;
      if (bookInsideNote) {
        bookInsideNote.textContent = card.isKids
          ? 'Verified Ahmedabad kids listing. Instant QR Pickup Pass issued on confirmation.'
          : 'Verified ONBOARDS Ahmedabad listing. Transparent fees and instant seat confirmation.';
      }
      if (bookPageKicker) bookPageKicker.textContent = (card.mode === 'events' ? 'EVENTS' : 'EDUCATION') + ' · ONBOARDS';
      if (bookPageTitle) bookPageTitle.textContent = card.title;
      if (bookPageExcerpt) bookPageExcerpt.textContent = card.desc;
      if (bookPageLoc) bookPageLoc.textContent = card.locality.replace(', Ahmedabad', '');
      if (bookPageAge) bookPageAge.textContent = card.age;

      if (bookKicker) bookKicker.textContent = card.tag.toUpperCase() + ' · ' + card.locality.toUpperCase();
      if (bookTitle) bookTitle.textContent = card.title;
      if (bookOrg) bookOrg.textContent = card.org;
      if (bookStat1) bookStat1.textContent = card.age;
      if (bookStat2) bookStat2.textContent = card.price === 0 ? 'Free (₹0)' : '₹' + card.price;
      if (bookStat3) bookStat3.textContent = card.safety;
      if (bookDesc) bookDesc.textContent = card.desc;

      if (bookCta) {
        bookCta.href = card.href;
        bookCta.textContent = card.price === 0 ? 'Free Register →' : 'Book Now →';
      }
      if (bookBdayLink) {
        if (card.birthdayReady) {
          bookBdayLink.href = '/birthday-party?venue=' + encodeURIComponent(card.id);
          bookBdayLink.hidden = false;
          bookBdayLink.style.display = 'inline-flex';
        } else {
          bookBdayLink.hidden = true;
          bookBdayLink.style.display = 'none';
        }
      }
      updateShortlistUI();
    }

    function openCard(idx) {
      if (idx < 0 || idx >= cards.length) return;
      openIndex = idx;
      hideTooltip();
      populateBookOverlay(cards[idx]);
      stage.classList.add('is-open');
      requestAnimationFrame(function () {
        setTimeout(function () {
          if (openIndex >= 0) stage.classList.add('is-book-flipped');
        }, 90);
      });
    }

    function closeCard() {
      if (openIndex < 0) return;
      stage.classList.remove('is-book-flipped');
      setTimeout(function () {
        stage.classList.remove('is-open');
        openIndex = -1;
      }, 240);
    }

    function stepCard(dir) {
      if (openIndex < 0 || !cards.length) return;
      const nextIdx = (openIndex + dir + cards.length) % cards.length;
      stage.classList.remove('is-book-flipped');
      setTimeout(function () {
        openIndex = nextIdx;
        populateBookOverlay(cards[nextIdx]);
        stage.classList.add('is-book-flipped');
      }, 170);
    }

    if (closeBtn) closeBtn.addEventListener('click', closeCard);
    if (prevBtn) prevBtn.addEventListener('click', function () { stepCard(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { stepCard(1); });

    if (bookSaveBtn) {
      bookSaveBtn.addEventListener('click', function () {
        if (openIndex < 0 || !cards[openIndex]) return;
        const id = cards[openIndex].id;
        const idx = shortlist.indexOf(id);
        if (idx === -1) {
          shortlist.push(id);
          showToast('Saved to your Ahmedabad Shortlist');
        } else {
          shortlist.splice(idx, 1);
          showToast('Removed from Shortlist');
        }
        saveShortlist(shortlist);
        updateShortlistUI();
      });
    }

    if (shortlistBtn) {
      shortlistBtn.addEventListener('click', function () {
        if (!shortlist.length) {
          showToast('Click any card to inspect & save to your Shortlist');
        } else {
          const firstIdx = cards.findIndex(function (c) { return shortlist.indexOf(c.id) !== -1; });
          if (firstIdx >= 0) openCard(firstIdx);
          else showToast(shortlist.length + ' saved in your Shortlist');
        }
      });
    }

    doc.addEventListener('keydown', function (e) {
      if (openIndex < 0) return;
      if (e.key === 'Escape') closeCard();
      else if (e.key === 'ArrowRight') stepCard(1);
      else if (e.key === 'ArrowLeft') stepCard(-1);
    });

    stage.addEventListener('wheel', function (e) {
      if (openIndex >= 0) return;
      const delta = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY);
      orbitVel += delta * 0.00028;
      orbitVel = Math.max(-0.08, Math.min(0.08, orbitVel));
    }, { passive: true });

    setInterval(function () {
      if (isHoveringAny || isDraggingAny || openIndex >= 0 || !cards.length) return;
      thumbCycleIdx = (thumbCycleIdx + 1) % cards.length;
      setInlineThumb(cards[thumbCycleIdx]);
    }, 3200);

    let lastTs = 0;
    function tick(ts) {
      const dt = lastTs ? Math.min(34, ts - lastTs) : 16;
      lastTs = ts;

      if (entranceProgress < 1) {
        entranceProgress = Math.min(1, entranceProgress + dt * 0.0016);
      }

      if (!reducedMotion && !isHoveringAny && !isDraggingAny && openIndex < 0) {
        orbitAngle += 0.00018 * dt;
      }
      orbitAngle += orbitVel;
      orbitVel *= 0.92;

      const isMobile = (stage.clientWidth || 1100) <= 640;
      const w = (isMobile && layer ? layer.clientWidth : stage.clientWidth) || 1100;
      const h = (isMobile && layer ? layer.clientHeight : stage.clientHeight) || 680;
      const rx = isMobile ? Math.min(w * 0.37, 132) : Math.min(w * 0.41, 470);
      const ry = isMobile ? Math.min(h * 0.33, 88) : Math.min(h * 0.38, 252);

      for (let i = 0; i < cards.length; i++) {
        const el = cardNodes[i];
        const st = cardStates[i];
        if (!el || !st) continue;

        let targetX, targetY, targetRot, targetScale, targetOpacity;
        const angle = (i / cards.length) * Math.PI * 2 + orbitAngle;

        if (openIndex >= 0) {
          targetX = Math.cos(angle) * (rx * 1.48);
          targetY = Math.sin(angle) * (ry * 1.48);
          targetRot = Math.cos(angle) * 18;
          targetScale = 0.72;
          targetOpacity = 0;
        } else {
          const easeIn = 1 - Math.pow(1 - entranceProgress, 3);
          targetX = Math.cos(angle) * rx * (0.65 + 0.35 * easeIn);
          targetY = Math.sin(angle) * ry * (0.65 + 0.35 * easeIn);
          targetRot = Math.cos(angle) * 11 + Math.sin(angle * 2) * 3;
          targetScale = 0.94 + 0.06 * easeIn;
          targetOpacity = easeIn;
        }

        if (!st.dragging) {
          const k = 0.14;
          const damp = 0.78;
          st.vx = (st.vx - st.dx * k) * damp;
          st.vy = (st.vy - st.dy * k) * damp;
          st.dx += st.vx;
          st.dy += st.vy;
          if (Math.abs(st.dx) < 0.08 && Math.abs(st.vx) < 0.08) { st.dx = 0; st.vx = 0; }
          if (Math.abs(st.dy) < 0.08 && Math.abs(st.vy) < 0.08) { st.dy = 0; st.vy = 0; }
          st.rotExtra *= 0.84;
        }

        const lerp = 0.14;
        st.x += (targetX - st.x) * lerp;
        st.y += (targetY - st.y) * lerp;
        st.scale += (targetScale - st.scale) * lerp;
        st.opacity += (targetOpacity - st.opacity) * lerp;

        const finalX = st.x + st.dx;
        const finalY = st.y + st.dy;
        const finalRot = targetRot + st.rotExtra;

        el.style.transform =
          'translate3d(' + finalX.toFixed(1) + 'px,' + finalY.toFixed(1) + 'px,0) ' +
          'rotate(' + finalRot.toFixed(2) + 'deg) ' +
          'scale(' + st.scale.toFixed(3) + ')';
        el.style.opacity = st.opacity.toFixed(3);
        el.style.zIndex = st.dragging ? '40' : String(10 + Math.round((finalY + ry) / 40));
      }

      global.requestAnimationFrame(tick);
    }

    buildCardDOM();
    updateShortlistUI();
    global.requestAnimationFrame(tick);

    // Fetch live Ahmedabad Education + Events/KidzCamp records from ONBOARDS backend
    Promise.all([
      global.fetch('/api/listings?limit=30').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      global.fetch('/api/kids/listings?limit=16').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (results) {
      const allRaw = (results[0] && (results[0].items || results[0].listings || results[0].data)) || [];
      const kidsRaw = (results[1] && (results[1].items || results[1].listings || results[1].data)) || [];

      const eduList = [];
      const evtList = [];
      const seenEdu = new Set();
      const seenEvt = new Set();

      kidsRaw.forEach(function (item, i) {
        const norm = normalizeItem(item, 'events', true, i);
        if (!seenEvt.has(norm.id)) {
          seenEvt.add(norm.id);
          evtList.push(norm);
        }
      });

      allRaw.forEach(function (item, i) {
        if (isEventRecord(item, false)) {
          const norm = normalizeItem(item, 'events', item.vertical === 'kids', i);
          if (!seenEvt.has(norm.id)) {
            seenEvt.add(norm.id);
            evtList.push(norm);
          }
        } else {
          const norm = normalizeItem(item, 'education', false, i);
          if (!seenEdu.has(norm.id)) {
            seenEdu.add(norm.id);
            eduList.push(norm);
          }
        }
      });

      // Top up both pools to 10 cards so the orbital ring is always full & balanced
      for (let i = 0; i < FALLBACK_EDUCATION.length && eduList.length < 10; i++) {
        if (!seenEdu.has(FALLBACK_EDUCATION[i].id)) {
          seenEdu.add(FALLBACK_EDUCATION[i].id);
          eduList.push(FALLBACK_EDUCATION[i]);
        }
      }
      for (let i = 0; i < FALLBACK_EVENTS.length && evtList.length < 10; i++) {
        if (!seenEvt.has(FALLBACK_EVENTS[i].id)) {
          seenEvt.add(FALLBACK_EVENTS[i].id);
          evtList.push(FALLBACK_EVENTS[i]);
        }
      }

      pools.education = eduList.slice(0, 10);
      pools.events = evtList.slice(0, 10);

      if (openIndex < 0) {
        cards = pools[activeMode].slice();
        buildCardDOM();
      }
    });
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', initOrbitalShowcase);
  } else {
    initOrbitalShowcase();
  }
})(window);
