/**
 * ONBORDS — Custom Ahmedabad Area Selector, Stream Selector & Live Listing Filter (js/filters.js)
 * Features:
 * - Custom searchable Ahmedabad Area selector (65 localities, keyboard accessible, clearable, empty-search state)
 * - Custom Stream selector (Tuition, Course, Event, Institution, Other) with SVG icons
 * - Instant combined Area + Stream + Keyword filtering without page reload
 * - Synchronized Featured Category cards & Trending Ahmedabad Area pills
 * - Interactive Listing Details Modal
 */
(function (global) {
  'use strict';

  const filterState = {
    area: '',
    stream: '',
    keyword: '',
    bucket: ''
  };

  const LEARNER_BUCKETS = {
    'school': ['class 4', 'class 5', 'class 6', 'class 7', 'class 8', 'class 9', 'class 10', 'ages 10', 'middle', 'high school'],
    'board': ['class 11', 'class 12', 'board', 'competitive', 'diploma', 'olympiad'],
    'college': ['college', 'undergraduate', 'higher education', 'university', 'graduates', 'professionals', 'beginners'],
    'parents': ['parent', 'families', 'educators', 'all learners']
  };

  let areaDropdownOpen = false;
  let streamDropdownOpen = false;
  let areaFocusedIndex = -1;
  let streamFocusedIndex = -1;

  let pendingFilterAction = null;

  function isDirectoryUnlocked() {
    try {
      if (localStorage.getItem('onbord_demo_session') || localStorage.getItem('onbords_admin_session')) return true;
      if (sessionStorage.getItem('onbords-directory-unlocked') === '1') return true;
    } catch (_e) {}
    return false;
  }

  function openAuthGateModal() {
    const modal = document.getElementById('directory-auth-gate-modal');
    if (!modal) return;
    modal.hidden = false;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    const closeBtn = document.getElementById('directory-auth-gate-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeAuthGateModal() {
    pendingFilterAction = null;
    const modal = document.getElementById('directory-auth-gate-modal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getStreamMeta(streamId) {
    const streams = (global.ONBORD_DATA && global.ONBORD_DATA.STREAMS) || [];
    return streams.find(function (s) { return s.id === streamId; }) || null;
  }

  // ---------------------------------------------------------------------------
  // 1. Custom Searchable Ahmedabad Area Selector
  // ---------------------------------------------------------------------------
  function initAreaSelector() {
    const container = document.getElementById('area-custom-select');
    const triggerBtn = document.getElementById('area-select-trigger');
    const valueEl = document.getElementById('area-select-value');
    const clearBtn = document.getElementById('area-select-clear');
    const panelEl = document.getElementById('area-select-panel');
    const searchInput = document.getElementById('area-search-input');
    const listEl = document.getElementById('area-options-list');

    if (!container || !triggerBtn || !listEl || !global.ONBORD_DATA) return;

    const allAreas = global.ONBORD_DATA.AREAS || [];

    function renderAreaOptions(searchTerm) {
      const query = (searchTerm || '').trim().toLowerCase();
      const filtered = allAreas.filter(function (item) {
        return (
          item.name.toLowerCase().includes(query) ||
          item.zone.toLowerCase().includes(query) ||
          item.pin.includes(query)
        );
      });

      listEl.innerHTML = '';
      areaFocusedIndex = -1;

      if (filtered.length === 0) {
        const emptyLi = document.createElement('li');
        emptyLi.className = 'custom-select__empty';
        emptyLi.setAttribute('role', 'status');
        emptyLi.innerHTML =
          '<p>No Ahmedabad locality matches "<strong>' +
          escapeHtml(searchTerm) +
          '</strong>".</p>' +
          '<button type="button" class="btn btn--outline btn--sm" id="reset-area-search-btn" style="margin-top:10px;">Reset Area Search</button>';
        listEl.appendChild(emptyLi);

        const resetSearchBtn = emptyLi.querySelector('#reset-area-search-btn');
        if (resetSearchBtn && searchInput) {
          resetSearchBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            searchInput.value = '';
            renderAreaOptions('');
            searchInput.focus();
          });
        }
        return;
      }

      // Option to show All Ahmedabad Areas
      if (!query) {
        const allLi = document.createElement('li');
        allLi.className = 'custom-select__option';
        allLi.setAttribute('role', 'option');
        allLi.setAttribute('data-area-value', '');
        allLi.setAttribute('aria-selected', filterState.area === '' ? 'true' : 'false');
        allLi.innerHTML =
          '<span class="custom-select__option-main"><span>All Ahmedabad Areas (' +
          allAreas.length +
          ' Localities)</span></span>' +
          '<span class="custom-select__option-zone">Citywide</span>';
        allLi.addEventListener('click', function () {
          selectArea('');
          closeAreaDropdown(true);
        });
        listEl.appendChild(allLi);
      }

      filtered.forEach(function (areaObj) {
        const li = document.createElement('li');
        li.className = 'custom-select__option';
        li.setAttribute('role', 'option');
        li.setAttribute('data-area-value', areaObj.name);
        const isSelected = filterState.area === areaObj.name;
        li.setAttribute('aria-selected', isSelected ? 'true' : 'false');

        li.innerHTML =
          '<span class="custom-select__option-main">' +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>' +
          '<span>' + escapeHtml(areaObj.name) + '</span>' +
          '</span>' +
          '<span class="custom-select__option-zone">' + escapeHtml(areaObj.zone) + '</span>';

        li.addEventListener('click', function () {
          selectArea(areaObj.name);
          closeAreaDropdown(true);
        });

        listEl.appendChild(li);
      });
    }

    function openAreaDropdown() {
    if (streamDropdownOpen) closeStreamDropdown(false);
      const streamContainer = document.getElementById("stream-custom-select");
      const streamTrigger = document.getElementById("stream-select-trigger");
      const streamPanel = document.getElementById("stream-select-panel");
      if (streamContainer && streamTrigger) {
        streamDropdownOpen = false;
        streamContainer.classList.remove("is-open");
        streamTrigger.setAttribute("aria-expanded", "false");
        if (streamPanel) streamPanel.hidden = true;
      }
      areaDropdownOpen = true;
      container.classList.add('is-open');
      triggerBtn.setAttribute('aria-expanded', 'true');
      if (panelEl) panelEl.hidden = false;
      renderAreaOptions(searchInput ? searchInput.value : '');
      if (searchInput) {
        setTimeout(function () {
          searchInput.focus();
        }, 20);
      }
    }

    function closeAreaDropdown(returnFocus) {
      if (!areaDropdownOpen) return;
      areaDropdownOpen = false;
      container.classList.remove('is-open');
      triggerBtn.setAttribute('aria-expanded', 'false');
      if (panelEl) panelEl.hidden = true;
      if (returnFocus) {
        triggerBtn.focus();
      }
    }

    function moveAreaFocus(delta) {
      const options = Array.from(listEl.querySelectorAll('.custom-select__option'));
      if (options.length === 0) return;
      areaFocusedIndex = Math.max(0, Math.min(options.length - 1, areaFocusedIndex + delta));
      options.forEach(function (opt, idx) {
        opt.classList.toggle('is-focused', idx === areaFocusedIndex);
      });
      options[areaFocusedIndex].scrollIntoView({ block: 'nearest' });
    }

    triggerBtn.addEventListener('click', function (e) {
      if (e.target.closest('#area-select-clear')) return;
      if (areaDropdownOpen) {
        closeAreaDropdown(false);
      } else {
        openAreaDropdown();
      }
    });

    triggerBtn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        if (!areaDropdownOpen) {
          e.preventDefault();
          openAreaDropdown();
        }
      } else if (e.key === 'Escape' && areaDropdownOpen) {
        e.preventDefault();
        closeAreaDropdown(true);
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (searchInput) searchInput.value = '';
        selectArea('');
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        renderAreaOptions(searchInput.value);
      });

      searchInput.addEventListener('keydown', function (e) {
        const options = Array.from(listEl.querySelectorAll('.custom-select__option'));
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          moveAreaFocus(1);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          moveAreaFocus(-1);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          if (areaFocusedIndex >= 0 && options[areaFocusedIndex]) {
            const val = options[areaFocusedIndex].getAttribute('data-area-value');
            selectArea(val);
            closeAreaDropdown(true);
          } else if (options.length === 1) {
            const val = options[0].getAttribute('data-area-value');
            selectArea(val);
            closeAreaDropdown(true);
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          closeAreaDropdown(true);
        }
      });
    }

    renderAreaOptions('');
    updateAreaSelectorUI();
  }

  function updateAreaSelectorUI() {
    const valueEl = document.getElementById('area-select-value');
    const clearBtn = document.getElementById('area-select-clear');
    const listEl = document.getElementById('area-options-list');

    if (valueEl) {
      if (filterState.area) {
        valueEl.textContent = filterState.area;
        valueEl.classList.remove('is-placeholder');
      } else {
        valueEl.textContent = 'Select your area';
        valueEl.classList.add('is-placeholder');
      }
    }

    if (clearBtn) {
      clearBtn.hidden = !filterState.area;
      clearBtn.style.display = filterState.area ? 'inline-flex' : 'none';
    }

    if (listEl) {
      const options = Array.from(listEl.querySelectorAll('.custom-select__option'));
      options.forEach(function (opt) {
        const val = opt.getAttribute('data-area-value');
        opt.setAttribute('aria-selected', val === filterState.area ? 'true' : 'false');
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Custom Stream / Category Selector (5 Required Streams)
  // ---------------------------------------------------------------------------
  function initStreamSelector() {
    const container = document.getElementById('stream-custom-select');
    const triggerBtn = document.getElementById('stream-select-trigger');
    const clearBtn = document.getElementById('stream-select-clear');
    const panelEl = document.getElementById('stream-select-panel');
    const listEl = document.getElementById('stream-options-list');

    if (!container || !triggerBtn || !listEl || !global.ONBORD_DATA) return;

    const streams = global.ONBORD_DATA.STREAMS || [];

    function renderStreamOptions() {
      listEl.innerHTML = '';

      // All Streams option
      const allLi = document.createElement('li');
      allLi.className = 'custom-select__option';
      allLi.setAttribute('role', 'option');
      allLi.setAttribute('data-stream-value', '');
      allLi.setAttribute('aria-selected', filterState.stream === '' ? 'true' : 'false');
      allLi.innerHTML =
        '<span class="custom-select__option-main">' +
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>' +
        '<span>All Streams (5 Categories)</span>' +
        '</span>' +
        '<span class="custom-select__option-zone">Show All</span>';
      allLi.addEventListener('click', function () {
        selectStream('');
        closeStreamDropdown(true);
      });
      listEl.appendChild(allLi);

      streams.forEach(function (streamObj) {
        const li = document.createElement('li');
        li.className = 'custom-select__option';
        li.setAttribute('role', 'option');
        li.setAttribute('data-stream-value', streamObj.id);
        li.setAttribute('aria-selected', filterState.stream === streamObj.id ? 'true' : 'false');

        li.innerHTML =
          '<span class="custom-select__option-main">' +
          streamObj.iconSvg +
          '<span>' + escapeHtml(streamObj.label) + '</span>' +
          '</span>' +
          '<span class="custom-select__option-zone">' + escapeHtml(streamObj.shortTitle) + '</span>';

        li.addEventListener('click', function () {
          selectStream(streamObj.id);
          closeStreamDropdown(true);
        });

        listEl.appendChild(li);
      });
    }

    function openStreamDropdown() {
    if (areaDropdownOpen) closeAreaDropdown(false);
      const areaContainer = document.getElementById('area-custom-select');
      const areaTrigger = document.getElementById('area-select-trigger');
      const areaPanel = document.getElementById('area-select-panel');
      if (areaContainer && areaTrigger) {
        areaDropdownOpen = false;
        areaContainer.classList.remove('is-open');
        areaTrigger.setAttribute('aria-expanded', 'false');
        if (areaPanel) areaPanel.hidden = true;
      }

      streamDropdownOpen = true;
      streamFocusedIndex = -1;
      container.classList.add('is-open');
      triggerBtn.setAttribute('aria-expanded', 'true');
      if (panelEl) panelEl.hidden = false;
      renderStreamOptions();
    }

    function closeStreamDropdown(returnFocus) {
      if (!streamDropdownOpen) return;
      streamDropdownOpen = false;
      container.classList.remove('is-open');
      triggerBtn.setAttribute('aria-expanded', 'false');
      if (panelEl) panelEl.hidden = true;
      if (returnFocus) {
        triggerBtn.focus();
      }
    }

    function moveStreamFocus(delta) {
      const options = Array.from(listEl.querySelectorAll('.custom-select__option'));
      if (options.length === 0) return;
      streamFocusedIndex = Math.max(0, Math.min(options.length - 1, streamFocusedIndex + delta));
      options.forEach(function (opt, idx) {
        opt.classList.toggle('is-focused', idx === streamFocusedIndex);
      });
      options[streamFocusedIndex].scrollIntoView({ block: 'nearest' });
    }

    triggerBtn.addEventListener('click', function (e) {
      if (e.target.closest('#stream-select-clear')) return;
      if (streamDropdownOpen) {
        closeStreamDropdown(false);
      } else {
        openStreamDropdown();
      }
    });

    triggerBtn.addEventListener('keydown', function (e) {
      const options = Array.from(listEl.querySelectorAll('.custom-select__option'));
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!streamDropdownOpen) {
          openStreamDropdown();
        } else {
          moveStreamFocus(1);
        }
      } else if (e.key === 'ArrowUp' && streamDropdownOpen) {
        e.preventDefault();
        moveStreamFocus(-1);
      } else if ((e.key === 'Enter' || e.key === ' ') && streamDropdownOpen && streamFocusedIndex >= 0) {
        e.preventDefault();
        if (options[streamFocusedIndex]) {
          const val = options[streamFocusedIndex].getAttribute('data-stream-value');
          selectStream(val);
          closeStreamDropdown(true);
        }
      } else if (e.key === 'Escape' && streamDropdownOpen) {
        e.preventDefault();
        closeStreamDropdown(true);
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        selectStream('');
      });
    }

    renderStreamOptions();
    updateStreamSelectorUI();
  }

  function updateStreamSelectorUI() {
    const valueEl = document.getElementById('stream-select-value');
    const iconBox = document.getElementById('stream-select-icon');
    const clearBtn = document.getElementById('stream-select-clear');
    const listEl = document.getElementById('stream-options-list');

    if (valueEl) {
      if (filterState.stream) {
        const meta = getStreamMeta(filterState.stream);
        valueEl.textContent = meta ? (meta.label + ' — ' + meta.shortTitle) : filterState.stream;
        valueEl.classList.remove('is-placeholder');
        if (iconBox && meta) {
          iconBox.innerHTML = meta.iconSvg;
        }
      } else {
        valueEl.textContent = 'Select Stream (Explore Categories)';
        valueEl.classList.add('is-placeholder');
        if (iconBox) {
          iconBox.innerHTML =
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>';
        }
      }
    }

    if (clearBtn) {
      clearBtn.hidden = !filterState.stream;
      clearBtn.style.display = filterState.stream ? 'inline-flex' : 'none';
    }

    if (listEl) {
      const options = Array.from(listEl.querySelectorAll('.custom-select__option'));
      options.forEach(function (opt) {
        const val = opt.getAttribute('data-stream-value');
        opt.setAttribute('aria-selected', val === filterState.stream ? 'true' : 'false');
      });
    }

    // Highlight selected card in Featured Categories section
    const categoryCards = document.querySelectorAll('[data-category-card]');
    categoryCards.forEach(function (card) {
      const cardStream = card.getAttribute('data-category-card');
      const isSelected = filterState.stream === cardStream;
      card.classList.toggle('is-selected', isSelected);
      card.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    });
  }

  // Close custom dropdowns when clicking outside
  document.addEventListener('click', function (e) {
    const areaContainer = document.getElementById('area-custom-select');
    const areaTrigger = document.getElementById('area-select-trigger');
    if (areaDropdownOpen && areaContainer && !areaContainer.contains(e.target)) {
      areaDropdownOpen = false;
      areaContainer.classList.remove('is-open');
      if (areaTrigger) areaTrigger.setAttribute('aria-expanded', 'false');
      const ap = document.getElementById('area-select-panel');
      if (ap) ap.hidden = true;
    }

    const streamContainer = document.getElementById('stream-custom-select');
    const streamTrigger = document.getElementById('stream-select-trigger');
    if (streamDropdownOpen && streamContainer && !streamContainer.contains(e.target)) {
      streamDropdownOpen = false;
      streamContainer.classList.remove('is-open');
      if (streamTrigger) streamTrigger.setAttribute('aria-expanded', 'false');
      const sp = document.getElementById('stream-select-panel');
      if (sp) sp.hidden = true;
    }
  });

  // ---------------------------------------------------------------------------
  // 3. Featured Categories & Trending Ahmedabad Areas Initialization
  // ---------------------------------------------------------------------------
  function initFeaturedAndTrending() {
    if (!global.ONBORD_DATA) return;
    const listings = global.ONBORD_DATA.LISTINGS || [];
    const streams = global.ONBORD_DATA.STREAMS || [];
    const areas = global.ONBORD_DATA.AREAS || [];

    // Render & update live counts on the 5 Featured Category cards
    const catGrid = document.getElementById('featured-categories-grid');
    if (catGrid) {
      if (catGrid.children.length === 0) {
        streams.forEach(function (streamObj) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'category-chip-card';
          btn.setAttribute('data-category-card', streamObj.id);
          btn.setAttribute('aria-pressed', 'false');
          btn.style.setProperty('--stream-accent', streamObj.accent);
          btn.style.setProperty('--stream-tint', streamObj.bgTint);
          btn.innerHTML =
            '<span class="category-chip-card__icon" aria-hidden="true">' + streamObj.iconSvg + '</span>' +
            '<strong>' + escapeHtml(streamObj.label) + '</strong>' +
            '<small>' + escapeHtml(streamObj.shortTitle) + '</small>' +
            '<span data-stream-count="' + escapeHtml(streamObj.id) + '">0 sample listings</span>';
          catGrid.appendChild(btn);
        });
      }
      streams.forEach(function (streamObj) {
        const countEl = catGrid.querySelector('[data-stream-count="' + streamObj.id + '"]');
        if (countEl) {
          const matchingCount = listings.filter(function (item) {
            const areaMatches = !filterState.area || item.area === filterState.area;
            return item.stream === streamObj.id && areaMatches;
          }).length;
          countEl.textContent = matchingCount + (matchingCount === 1 ? ' sample listing' : ' sample listings');
        }
      });

      catGrid.addEventListener('click', function (e) {
        const card = e.target.closest('[data-category-card]');
        if (!card) return;
        const chosenStream = card.getAttribute('data-category-card');
        selectStream(filterState.stream === chosenStream ? '' : chosenStream);
        const resultsEl = document.getElementById('discovery-results-anchor');
        if (resultsEl) {
          resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    }

    // Populate Trending Ahmedabad Area Pills
    const trendingListEl = document.getElementById('trending-areas-list');
    if (trendingListEl && trendingListEl.children.length === 0) {
      const featuredAreas = areas.filter(function (a) { return a.featured; });
      featuredAreas.forEach(function (areaObj) {
        const count = listings.filter(function (l) { return l.area === areaObj.name; }).length;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'area-pill-btn';
        btn.setAttribute('data-trending-area', areaObj.name);
        btn.setAttribute('aria-pressed', 'false');
        btn.innerHTML =
          '<span>' + escapeHtml(areaObj.name) + '</span>' +
          '<span class="area-pill-btn__count">' + count + '</span>';
        btn.addEventListener('click', function () {
          selectArea(filterState.area === areaObj.name ? '' : areaObj.name);
          const resultsEl = document.getElementById('discovery-results-anchor');
          if (resultsEl) {
            resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
        trendingListEl.appendChild(btn);
      });
    }
  }

  function updateTrendingAreaPillsUI() {
    const pills = document.querySelectorAll('[data-trending-area]');
    pills.forEach(function (pill) {
      const areaName = pill.getAttribute('data-trending-area');
      const active = filterState.area === areaName;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    // Update Featured Category counts relative to selected Area
    if (global.ONBORD_DATA) {
      const listings = global.ONBORD_DATA.LISTINGS || [];
      const streams = global.ONBORD_DATA.STREAMS || [];
      streams.forEach(function (streamObj) {
        const countEl = document.querySelector('[data-stream-count="' + streamObj.id + '"]');
        if (countEl) {
          const matchingCount = listings.filter(function (item) {
            const areaMatches = !filterState.area || item.area === filterState.area;
            return item.stream === streamObj.id && areaMatches;
          }).length;
          countEl.textContent = matchingCount + (matchingCount === 1 ? ' sample listing' : ' sample listings');
        }
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Combined Filtering Engine & Result Rendering
  // ---------------------------------------------------------------------------

  function updateLearnerBucketsUI() {
    const btns = document.querySelectorAll('[data-learner-bucket]');
    btns.forEach(function (btn) {
      const val = btn.getAttribute('data-learner-bucket') || '';
      const active = filterState.bucket === val;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function selectBucket(bucketId) {
    if (!isDirectoryUnlocked() && bucketId) {
      pendingFilterAction = { bucket: bucketId };
      openAuthGateModal();
      return;
    }
    filterState.bucket = bucketId || '';
    updateLearnerBucketsUI();
    renderFilteredListings();
  }

  function selectArea(areaName) {
    if (!isDirectoryUnlocked() && areaName) {
      pendingFilterAction = { area: areaName };
      closeAreaDropdown(false);
      closeStreamDropdown(false);
      openAuthGateModal();
      return;
    }
    filterState.area = areaName || '';
    updateAreaSelectorUI();
    updateTrendingAreaPillsUI();
    renderFilteredListings();
  }

  function selectStream(streamName) {
    filterState.stream = streamName || '';
    updateStreamSelectorUI();
    renderFilteredListings();
  }

  function setKeyword(keywordText) {
    filterState.keyword = (keywordText || '').trim();
    const kwInput = document.getElementById('discovery-keyword-input');
    if (kwInput && kwInput.value !== filterState.keyword) {
      kwInput.value = filterState.keyword;
    }
    const headerInput = document.getElementById('header-search-input');
    if (headerInput && headerInput.value !== filterState.keyword) {
      headerInput.value = filterState.keyword;
    }
    renderFilteredListings();
  }

  function clearAllFilters() {
    filterState.area = '';
    filterState.stream = '';
    filterState.keyword = '';
    filterState.bucket = '';
    const kwInput = document.getElementById('discovery-keyword-input');
    if (kwInput) kwInput.value = '';
    const headerInput = document.getElementById('header-search-input');
    if (headerInput) headerInput.value = '';
    const areaSearchInput = document.getElementById('area-search-input');
    if (areaSearchInput) areaSearchInput.value = '';
    updateAreaSelectorUI();
    updateStreamSelectorUI();
    updateTrendingAreaPillsUI();
    updateLearnerBucketsUI();
    renderFilteredListings();
  }

  function renderFilteredListings() {
    const gridEl = document.getElementById('listings-grid');
    const emptyStateEl = document.getElementById('empty-results-state');
    const emptyDescEl = document.getElementById('empty-results-desc');
    const countBadgeEl = document.getElementById('results-count-badge');
    const contextTitleEl = document.getElementById('results-context-title');
    const activeTagsEl = document.getElementById('active-filter-tags');
    const clearAllBtn = document.getElementById('clear-all-filters-btn');

    if (!gridEl || !global.ONBORD_DATA) return;

    let customListings = [];
    try { customListings = JSON.parse(localStorage.getItem('onbords_custom_listings') || '[]'); } catch (_e) {}
    const allListings = customListings.concat(global.ONBORD_DATA.LISTINGS || []);
    const seenIds = new Set();

    const matched = allListings.filter(function (item) {
      if (seenIds.has(item.id)) return false;

      const areaMatch = !filterState.area || item.area.toLowerCase() === filterState.area.toLowerCase();
      const streamMatch = !filterState.stream || item.stream.toLowerCase() === filterState.stream.toLowerCase();

      let keywordMatch = true;
      if (filterState.keyword) {
        const kw = filterState.keyword.toLowerCase();
        const haystack = (
          item.name + ' ' +
          item.area + ' ' +
          item.stream + ' ' +
          item.shortDescription + ' ' +
          item.audience
        ).toLowerCase();
        keywordMatch = haystack.includes(kw);
      }

      let bucketMatch = true;
      if (filterState.bucket && LEARNER_BUCKETS[filterState.bucket]) {
        const aud = ((item.audience || '') + ' ' + (item.shortDescription || '') + ' ' + (item.name || '')).toLowerCase();
        bucketMatch = LEARNER_BUCKETS[filterState.bucket].some(function (term) { return aud.includes(term); });
      }

      if (areaMatch && streamMatch && keywordMatch && bucketMatch) {
        seenIds.add(item.id);
        return true;
      }
      return false;
    });

    // Update count badge & dynamic heading
    if (countBadgeEl) {
      countBadgeEl.textContent =
        matched.length + (matched.length === 1 ? ' Sample Result' : ' Sample Results');
    }

    if (contextTitleEl) {
      const parts = [];
      if (filterState.area) parts.push(filterState.area);
      if (filterState.stream) parts.push(filterState.stream + ' Stream');
      if (filterState.keyword) parts.push('"' + filterState.keyword + '"');
      contextTitleEl.textContent =
        parts.length > 0
          ? 'Showing Local Discovery Listings for ' + parts.join(' • ')
          : 'Showing All Featured Ahmedabad Sample Listings';
    }

    // Render active filter tags
    if (activeTagsEl) {
      activeTagsEl.innerHTML = '';

      if (filterState.area) {
        const tag = document.createElement('span');
        tag.className = 'filter-tag';
        tag.innerHTML =
          '<span>Area: ' + escapeHtml(filterState.area) + '</span>' +
          '<button type="button" aria-label="Remove Area filter ' + escapeHtml(filterState.area) + '">&times;</button>';
        tag.querySelector('button').addEventListener('click', function () {
          selectArea('');
        });
        activeTagsEl.appendChild(tag);
      }

      if (filterState.stream) {
        const tag = document.createElement('span');
        tag.className = 'filter-tag';
        tag.innerHTML =
          '<span>Stream: ' + escapeHtml(filterState.stream) + '</span>' +
          '<button type="button" aria-label="Remove Stream filter ' + escapeHtml(filterState.stream) + '">&times;</button>';
        tag.querySelector('button').addEventListener('click', function () {
          selectStream('');
        });
        activeTagsEl.appendChild(tag);
      }

      if (filterState.keyword) {
        const tag = document.createElement('span');
        tag.className = 'filter-tag';
        tag.innerHTML =
          '<span>Keyword: ' + escapeHtml(filterState.keyword) + '</span>' +
          '<button type="button" aria-label="Remove Keyword filter">&times;</button>';
        tag.querySelector('button').addEventListener('click', function () {
          setKeyword('');
        });
        activeTagsEl.appendChild(tag);
      }

      if (filterState.bucket) {
        const bucketLabels = { school: 'School (Class 5-10)', board: 'Board & Competitive (11-12)', college: 'College & Career', parents: 'Parents & Families' };
        const tag = document.createElement('span');
        tag.className = 'filter-tag';
        tag.innerHTML =
          '<span>Learners: ' + escapeHtml(bucketLabels[filterState.bucket] || filterState.bucket) + '</span>' +
          '<button type="button" aria-label="Remove Learner Bucket filter">&times;</button>';
        tag.querySelector('button').addEventListener('click', function () {
          selectBucket('');
        });
        activeTagsEl.appendChild(tag);
      }
    }

    const hasActiveFilter = Boolean(filterState.area || filterState.stream || filterState.keyword || filterState.bucket);
    if (clearAllBtn) {
      clearAllBtn.style.display = hasActiveFilter ? 'inline-flex' : 'none';
    }

    const unlocked = isDirectoryUnlocked();
    const isCapped = !unlocked && matched.length > 3;
    const displayList = isCapped ? matched.slice(0, 3) : matched;
    const unlockBanner = document.getElementById('directory-unlock-banner');
    if (unlockBanner) {
      unlockBanner.hidden = !isCapped;
    }
    if (countBadgeEl && isCapped) {
      countBadgeEl.textContent = '3 of ' + matched.length + ' preview';
    }

    // Handle Empty Results State
    if (matched.length === 0) {
      if (unlockBanner) unlockBanner.hidden = true;
      gridEl.style.display = 'none';
      gridEl.innerHTML = '';
      if (emptyStateEl) {
        emptyStateEl.hidden = false;
        emptyStateEl.style.display = 'grid';
      }
      if (emptyDescEl) {
        const filterSummary = [
          filterState.area ? ('Area "' + filterState.area + '"') : '',
          filterState.stream ? ('Stream "' + filterState.stream + '"') : '',
          filterState.keyword ? ('Keyword "' + filterState.keyword + '"') : ''
        ].filter(Boolean).join(' and ');

        emptyDescEl.textContent =
          'No sample demonstration listings currently match ' +
          (filterSummary || 'your selected filters') +
          '. Try selecting Navrangpura, Satellite, Vastrapur, or Bopal, or clear filters to view all 30 Ahmedabad demonstration records.';
      }
      return;
    }

    if (emptyStateEl) {
      emptyStateEl.hidden = true;
      emptyStateEl.style.display = 'none';
    }
    gridEl.style.display = 'grid';
    gridEl.innerHTML = '';

    displayList.forEach(function (item) {
      const card = document.createElement('article');
      card.className = 'listing-card';
      card.setAttribute('data-listing-id', item.id);

      card.innerHTML =
        '<div class="listing-card__media">' +
          '<img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + ' sample visual">' +
          '<div class="listing-card__badges">' +
            '<span class="listing-badge--stream">' + escapeHtml(item.stream) + '</span>' +
            '<span class="listing-badge--demo">' + escapeHtml(item.badge) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="listing-card__body">' +
          '<div class="listing-card__area">' +
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>' +
            '<span>' + escapeHtml(item.area) + ', Ahmedabad</span>' +
          '</div>' +
          '<h3 class="listing-card__title">' + escapeHtml(item.name) + '</h3>' +
          '<p class="listing-card__desc">' + escapeHtml(item.shortDescription) + '</p>' +
          '<div class="listing-card__meta">' +
            '<div class="listing-card__meta-item">' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' +
              '<span>' + escapeHtml(item.schedule) + '</span>' +
            '</div>' +
            '<div class="listing-card__meta-item">' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>' +
              '<span>' + escapeHtml(item.audience) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="listing-card__footer">' +
            '<button type="button" class="btn btn--primary btn--sm" data-open-listing="' + escapeHtml(item.id) + '">' +
              escapeHtml(item.actionLabel) +
            '</button>' +
            '<button type="button" class="btn btn--outline btn--sm" data-filter-same-area="' + escapeHtml(item.area) + '">' +
              'More in ' + escapeHtml(item.area) +
            '</button>' +
          '</div>' +
        '</div>';

      gridEl.appendChild(card);
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Listing Details Modal Behaviour
  // ---------------------------------------------------------------------------
  function openListingModal(listingId) {
    if (!global.ONBORD_DATA) return;
    const item = (global.ONBORD_DATA.LISTINGS || []).find(function (l) {
      return l.id === listingId;
    });
    if (!item) return;

    const modalBackdrop = document.getElementById('listing-detail-modal');
    const modalContent = document.getElementById('listing-modal-body');
    if (!modalBackdrop || !modalContent) return;

    const highlightsHtml = (item.highlights || [])
      .map(function (h) {
        return '<li style="margin-bottom:6px;display:flex;align-items:center;gap:8px;">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4F46E5" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
          '<span>' + escapeHtml(h) + '</span></li>';
      })
      .join('');

    modalContent.innerHTML =
      '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">' +
        '<span class="results-count-badge">' + escapeHtml(item.stream) + ' Stream</span>' +
        '<span class="filter-tag">' + escapeHtml(item.area) + ', Ahmedabad</span>' +
        '<span class="listing-badge--demo">' + escapeHtml(item.badge) + '</span>' +
      '</div>' +
      '<h2 id="listing-modal-title" style="font-size:1.45rem;font-weight:800;margin-bottom:10px;color:var(--text-primary);">' +
        escapeHtml(item.name) +
      '</h2>' +
      '<p style="color:var(--text-secondary);margin-bottom:18px;">' +
        escapeHtml(item.shortDescription) +
      '</p>' +
      '<div style="background:var(--bg-subtle);border-radius:var(--radius-md);padding:16px;margin-bottom:18px;font-size:0.9rem;">' +
        '<p><strong>Locality:</strong> ' + escapeHtml(item.area) + ', Ahmedabad</p>' +
        '<p style="margin-top:6px;"><strong>Schedule (Sample):</strong> ' + escapeHtml(item.schedule) + '</p>' +
        '<p style="margin-top:6px;"><strong>Format:</strong> ' + escapeHtml(item.mode) + '</p>' +
        '<p style="margin-top:6px;"><strong>Intended Audience:</strong> ' + escapeHtml(item.audience) + '</p>' +
      '</div>' +
      '<h3 style="font-size:1rem;font-weight:700;margin-bottom:10px;">Sample Demonstration Highlights</h3>' +
      '<ul style="margin-bottom:22px;font-size:0.92rem;color:var(--text-secondary);">' +
        highlightsHtml +
      '</ul>' +
      '<div class="auth-prototype-notice" style="margin-bottom:20px;">' +
        '<strong>Prototype Notice:</strong> This listing is mock demonstration content illustrating how ' +
        escapeHtml(item.area) + ' ' + escapeHtml(item.stream) +
        ' entries appear on ONBORDS. No live business relationship or enrollment is claimed.' +
      '</div>' +
      '<div id="modal-inquiry-feedback" class="form-feedback-box form-feedback-box--success" role="status"></div>' +
      '<div style="display:flex;gap:12px;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn--primary" id="modal-demo-inquire-btn">Send Prototype Inquiry Demo</button>' +
        '<a href="student-register.html" class="btn btn--outline">Student / Parent Registration</a>' +
      '</div>';

    const inquireBtn = modalContent.querySelector('#modal-demo-inquire-btn');
    const feedbackBox = modalContent.querySelector('#modal-inquiry-feedback');
    if (inquireBtn && feedbackBox) {
      inquireBtn.addEventListener('click', function () {
        feedbackBox.textContent =
          'Prototype Demonstration: Sample inquiry recorded in the UI preview for "' +
          item.name +
          '" (' + item.area + '). Backend notification routing will be connected after client approval.';
        feedbackBox.classList.add('is-visible');
      });
    }

    modalBackdrop.hidden = false;
    modalBackdrop.classList.add('is-open');
    modalBackdrop.setAttribute('aria-hidden', 'false');
    const closeBtn = document.getElementById('listing-modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeListingModal() {
    const modalBackdrop = document.getElementById('listing-detail-modal');
    if (!modalBackdrop) return;
    modalBackdrop.classList.remove('is-open');
    modalBackdrop.hidden = true;
    modalBackdrop.setAttribute('aria-hidden', 'true');
  }


  function renderCuratedShelves() {
    const container = document.getElementById('curated-shelves-container');
    if (!container || !global.ONBORD_DATA || !Array.isArray(global.ONBORD_DATA.LISTINGS)) return;

    const listings = global.ONBORD_DATA.LISTINGS;
    const shelves = [
      {
        id: 'tuition-shelf',
        kicker: 'Stream 01 • School & Board Prep',
        title: 'Academic Tuition & Board Prep',
        streamFilter: 'Tuition',
        items: listings.filter(function (x) { return x.stream === 'Tuition'; }).slice(0, 4)
      },
      {
        id: 'courses-shelf',
        kicker: 'Streams 02 & 03 • Skills & Live Sessions',
        title: 'Skill Courses & Workshops',
        streamFilter: 'Course',
        items: listings.filter(function (x) { return x.stream === 'Course' || x.stream === 'Event'; }).slice(0, 4)
      },
      {
        id: 'institutions-shelf',
        kicker: 'Streams 04 & 05 • Campuses & Study Hubs',
        title: 'Institutions & Study Commons',
        streamFilter: 'Institution',
        items: listings.filter(function (x) { return x.stream === 'Institution' || x.stream === 'Other'; }).slice(0, 4)
      }
    ];

    container.innerHTML = '';

    shelves.forEach(function (shelf) {
      if (!shelf.items.length) return;
      const section = document.createElement('div');
      section.className = 'curated-shelf';
      section.setAttribute('data-shelf-id', shelf.id);

      const cardsHtml = shelf.items.map(function (item) {
        const meta = getStreamMeta(item.stream) || { accent: '#4F46E5', bgTint: '#EEF2FF' };
        return (
          '<article class="shelf-card" tabindex="0">' +
            '<div class="shelf-card__media">' +
              '<img src="' + escapeHtml(item.image || ('assets/images/stream-' + item.stream.toLowerCase() + '.webp')) + '" alt="' + escapeHtml(item.name) + '" loading="lazy">' +
            '</div>' +
            '<div class="shelf-card__top">' +
              '<span class="shelf-card__stream" style="color:' + meta.accent + ';background:' + meta.bgTint + ';">' + escapeHtml(item.stream) + '</span>' +
              '<span class="shelf-card__demo">Sample Demo Listing</span>' +
            '</div>' +
            '<h3 class="shelf-card__title">' + escapeHtml(item.name) + '</h3>' +
            '<p class="shelf-card__meta">' + escapeHtml(item.area) + ' • ' + escapeHtml(item.zone) + '</p>' +
            '<p class="shelf-card__desc">' + escapeHtml(item.summary) + '</p>' +
            '<div class="shelf-card__foot">' +
              '<span class="shelf-card__audience">' + escapeHtml(item.targetAudience) + '</span>' +
              '<a class="btn btn-sm shelf-card__cta" href="listing-details.html?id=' + encodeURIComponent(item.id) + '" target="_blank" rel="noopener">Details ↗</a>' +
            '</div>' +
          '</article>'
        );
      }).join('');

      section.innerHTML =
        '<div class="curated-shelf__head">' +
          '<div>' +
            '<p class="label">' + escapeHtml(shelf.kicker) + '</p>' +
            '<h3 class="curated-shelf__title">' + escapeHtml(shelf.title) + '</h3>' +
          '</div>' +
          '<div class="curated-shelf__actions">' +
            '<button type="button" class="shelf-nav-btn" data-shelf-scroll="-1" aria-label="Scroll ' + escapeHtml(shelf.title) + ' left">&larr;</button>' +
            '<button type="button" class="shelf-nav-btn" data-shelf-scroll="1" aria-label="Scroll ' + escapeHtml(shelf.title) + ' right">&rarr;</button>' +
            '<a href="#discovery-section" class="link-arr curated-shelf__viewall" data-shelf-viewall="' + escapeHtml(shelf.streamFilter) + '">View All <span class="arr" aria-hidden="true"><svg viewBox="0 0 12 12" fill="none"><path d="M2 6h8M6.5 2.5L10 6l-3.5 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>' +
          '</div>' +
        '</div>' +
        '<div class="curated-shelf__track" role="region" aria-label="' + escapeHtml(shelf.title) + '">' +
          cardsHtml +
        '</div>';

      container.appendChild(section);
    });

    container.addEventListener('click', function (e) {
      const detailBtn = e.target.closest('[data-open-listing]');
      if (detailBtn) {
        openListingModal(detailBtn.getAttribute('data-open-listing'));
        return;
      }

      const viewAll = e.target.closest('[data-shelf-viewall]');
      if (viewAll) {
        e.preventDefault();
        const streamVal = viewAll.getAttribute('data-shelf-viewall') || '';
        selectStream(streamVal);
        if (global.ONBORD_3D && typeof global.ONBORD_3D.setStreamMode === 'function') {
          global.ONBORD_3D.setStreamMode(streamVal || 'All');
        }
        const target = document.getElementById('discovery-section');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      const scrollBtn = e.target.closest('[data-shelf-scroll]');
      if (scrollBtn) {
        const shelfEl = scrollBtn.closest('.curated-shelf');
        const track = shelfEl && shelfEl.querySelector('.curated-shelf__track');
        if (track) {
          const dir = Number(scrollBtn.getAttribute('data-shelf-scroll')) || 1;
          track.scrollBy({ left: dir * 340, behavior: 'smooth' });
        }
      }
    });
  }

  function initFilterEvents() {
    const gridEl = document.getElementById('listings-grid');
    if (!gridEl) return;

    initAreaSelector();
    initStreamSelector();
    initFeaturedAndTrending();
    renderCuratedShelves();

    const bucketsWrap = document.getElementById('learner-buckets-list');
    if (bucketsWrap) {
      bucketsWrap.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-learner-bucket]');
        if (!btn) return;
        const val = btn.getAttribute('data-learner-bucket') || '';
        selectBucket(filterState.bucket === val ? '' : val);
      });
      updateLearnerBucketsUI();
    }

    // Keyword filter input
    const kwInput = document.getElementById('discovery-keyword-input');
    if (kwInput) {
      kwInput.addEventListener('input', function () {
        setKeyword(kwInput.value);
      });
    }

    // Clear all buttons
    const clearAllBtn = document.getElementById('clear-all-filters-btn');
    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', clearAllFilters);
    }

    const emptyResetBtn = document.getElementById('empty-state-reset-btn');
    if (emptyResetBtn) {
      emptyResetBtn.addEventListener('click', clearAllFilters);
    }

    const quickNavrangpuraBtn = document.getElementById('empty-state-navrangpura-btn');
    if (quickNavrangpuraBtn) {
      quickNavrangpuraBtn.addEventListener('click', function () {
        filterState.keyword = '';
        const kw = document.getElementById('discovery-keyword-input');
        if (kw) kw.value = '';
        selectArea('Navrangpura');
        selectStream('Tuition');
      });
    }

    // Delegated card actions
    gridEl.addEventListener('click', function (e) {
      const detailBtn = e.target.closest('[data-open-listing]');
      if (detailBtn) {
        openListingModal(detailBtn.getAttribute('data-open-listing'));
        return;
      }

      const sameAreaBtn = e.target.closest('[data-filter-same-area]');
      if (sameAreaBtn) {
        selectArea(sameAreaBtn.getAttribute('data-filter-same-area'));
      }
    });

    // Directory 3-card preview unlock & auth gate modal
    const unlockBtn = document.getElementById('unlock-directory-btn');
    if (unlockBtn) {
      unlockBtn.addEventListener('click', openAuthGateModal);
    }
    const authGateBackdrop = document.getElementById('directory-auth-gate-modal');
    const authGateClose = document.getElementById('directory-auth-gate-close');
    if (authGateClose) {
      authGateClose.addEventListener('click', closeAuthGateModal);
    }
    if (authGateBackdrop) {
      authGateBackdrop.addEventListener('click', function (e) {
        if (e.target === authGateBackdrop) closeAuthGateModal();
      });
    }
    // Gate Details links when directory is not unlocked
    document.addEventListener('click', function (e) {
      if (isDirectoryUnlocked()) return;
      const detailsLink = e.target.closest('.shelf-card__cta, .listing-card__footer a[href*="listing-details.html"]');
      if (detailsLink) {
        e.preventDefault();
        openAuthGateModal();
      }
    });

    const quickUnlockBtn = document.getElementById('quick-demo-unlock-btn');
    if (quickUnlockBtn) {
      quickUnlockBtn.addEventListener('click', function () {
        try { sessionStorage.setItem('onbords-directory-unlocked', '1'); } catch (_e) {}
        closeAuthGateModal();
        if (pendingFilterAction) {
          if (pendingFilterAction.area) filterState.area = pendingFilterAction.area;
          if (pendingFilterAction.stream) filterState.stream = pendingFilterAction.stream;
          if (pendingFilterAction.bucket) filterState.bucket = pendingFilterAction.bucket;
          if (pendingFilterAction.keyword) filterState.keyword = pendingFilterAction.keyword;
          pendingFilterAction = null;
          updateAreaSelectorUI();
          updateStreamSelectorUI();
          updateTrendingAreaPillsUI();
          updateLearnerBucketsUI();
        }
        renderFilteredListings();
      });
    }

        // Modal close events
    const modalBackdrop = document.getElementById('listing-detail-modal');
    const modalCloseBtn = document.getElementById('listing-modal-close');
    if (modalCloseBtn) {
      modalCloseBtn.addEventListener('click', closeListingModal);
    }
    if (modalBackdrop) {
      modalBackdrop.addEventListener('click', function (e) {
        if (e.target === modalBackdrop) closeListingModal();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modalBackdrop && modalBackdrop.classList.contains('is-open')) {
        closeListingModal();
      }
      if (e.key === 'Escape' && authGateBackdrop && authGateBackdrop.classList.contains('is-open')) {
        closeAuthGateModal();
      }
    });

    // Apply URL query parameters if navigated from another page (?area=...&stream=...&q=...)
    try {
      const params = new URLSearchParams(global.location.search);
      const qArea = params.get('area');
      const qStream = params.get('stream');
      const qKeyword = params.get('q');
      if (qArea) filterState.area = qArea;
      if (qStream) filterState.stream = qStream;
      if (qKeyword) {
        filterState.keyword = qKeyword;
        if (kwInput) kwInput.value = qKeyword;
      }
    } catch (_err) {
      // Ignore URLSearchParams issues in older environments
    }

    updateAreaSelectorUI();
    updateStreamSelectorUI();
    updateTrendingAreaPillsUI();
    renderFilteredListings();
  }

  global.ONBORD_FILTERS = {
    init: initFilterEvents,
    applyFilterSelection: function (opts) {
      if (!opts) return;
      if (!isDirectoryUnlocked() && (opts.area || opts.stream || opts.keyword)) {
        pendingFilterAction = opts;
        openAuthGateModal();
        return;
      }
      if (typeof opts.area === 'string') {
        filterState.area = opts.area;
      }
      if (typeof opts.stream === 'string') {
        filterState.stream = opts.stream;
      }
      if (typeof opts.keyword === 'string') {
        filterState.keyword = opts.keyword;
        const kwInput = document.getElementById('discovery-keyword-input');
        if (kwInput) kwInput.value = opts.keyword;
      }
      updateAreaSelectorUI();
      updateStreamSelectorUI();
      updateTrendingAreaPillsUI();
      renderFilteredListings();
    },
    clearAll: clearAllFilters,
    openListing: openListingModal
  };
})(window);
