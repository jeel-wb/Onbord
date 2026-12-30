/* ONBOARDS Kids & Events — Shared 3D Adventure World Motion & Interactivity Engine
 * Integrates local GSAP + ScrollTrigger when available, with lightweight CSS/2.5D fallback.
 * Respects prefers-reduced-motion and pauses offscreen animations via IntersectionObserver.
 */
(function () {
  'use strict';

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Mobile Navigation Drawer */
  function initMobileDrawer() {
    const btn = document.getElementById('aw-burger-btn');
    const drawer = document.getElementById('aw-mobile-drawer');
    if (!btn || !drawer) return;
    btn.addEventListener('click', () => {
      const open = drawer.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? '✕' : '☰';
    });
  }

  /* 2. 2.5D Diorama Pointer Depth & Scroll-Linked Camera Parallax */
  function initDioramaStages() {
    if (reducedMotion) return;
    const stages = Array.from(document.querySelectorAll('[data-aw-stage]'));
    if (!stages.length) return;

    const active = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) active.add(e.target);
        else active.delete(e.target);
      });
    }, { threshold: 0.05 });

    stages.forEach((stage) => {
      io.observe(stage);
      const diorama = stage.querySelector('.aw-diorama');
      if (!diorama) return;

      stage.addEventListener('pointermove', (e) => {
        if (!active.has(stage)) return;
        const r = stage.getBoundingClientRect();
        const x = (e.clientX - r.left) / Math.max(r.width, 1) - 0.5;
        const y = (e.clientY - r.top) / Math.max(r.height, 1) - 0.5;
        diorama.style.setProperty('--aw-ry', (x * 7).toFixed(2) + 'deg');
        diorama.style.setProperty('--aw-rx', (-y * 5.5).toFixed(2) + 'deg');
      });

      stage.addEventListener('pointerleave', () => {
        diorama.style.setProperty('--aw-rx', '0deg');
        diorama.style.setProperty('--aw-ry', '0deg');
      });
    });

    let ticking = false;
    function onScroll() {
      if (ticking || !active.size) return;
      ticking = true;
      requestAnimationFrame(() => {
        active.forEach((stage) => {
          const diorama = stage.querySelector('.aw-diorama');
          if (!diorama) return;
          const r = stage.getBoundingClientRect();
          const vh = window.innerHeight || 800;
          const progress = Math.max(-1, Math.min(1, (vh * 0.5 - (r.top + r.height * 0.5)) / vh));
          const dive = stage.hasAttribute('data-aw-dive') ? 1 + Math.max(0, progress * 0.06) : 1;
          diorama.style.setProperty('--aw-scroll-y', (progress * -14).toFixed(1) + 'px');
          diorama.style.setProperty('--aw-scroll-s', dive.toFixed(3));
        });
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* 3. Scroll Reveal Observer + GSAP ScrollTrigger Staggers */
  function initReveals() {
    const els = Array.from(document.querySelectorAll('.aw-reveal'));
    if (!els.length) return;
    if (reducedMotion || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.08 });
    els.forEach((el) => io.observe(el));

    // Optional local GSAP stagger enhancement for safety cards & age squad
    if (window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      const safetyCards = document.querySelectorAll('.aw-safety-card');
      if (safetyCards.length) {
        window.gsap.fromTo(safetyCards,
          { y: 18, opacity: 0.85 },
          {
            y: 0, opacity: 1, duration: 0.55, stagger: 0.08, ease: 'power2.out',
            scrollTrigger: { trigger: '.aw-safety-shell', start: 'top 88%', once: true }
          }
        );
      }
    }
  }

  /* 4. Playzones Interactive Conceptual Cutaway Hotspots */
  function initHotspots() {
    const pins = Array.from(document.querySelectorAll('[data-aw-hotspot]'));
    const cardTitle = document.getElementById('aw-hotspot-title');
    const cardDesc = document.getElementById('aw-hotspot-desc');
    if (!pins.length || !cardTitle || !cardDesc) return;

    pins.forEach((pin) => {
      const activate = () => {
        pins.forEach((p) => p.classList.remove('is-active'));
        pin.classList.add('is-active');
        cardTitle.textContent = pin.getAttribute('data-title') || '';
        cardDesc.textContent = pin.getAttribute('data-desc') || '';
      };
      pin.addEventListener('click', activate);
      pin.addEventListener('mouseenter', activate);
    });
  }

  /* 5. Dimensional Interactive World Explorer (Drag/Swipe + Focus + Dots + Keyboard) */
  function initWorldExplorer() {
    const track = document.getElementById('aw-explorer-track');
    const prevBtn = document.getElementById('aw-exp-prev');
    const nextBtn = document.getElementById('aw-exp-next');
    const dotsWrap = document.getElementById('aw-explorer-dots');
    if (!track || !prevBtn || !nextBtn) return;

    const cards = Array.from(track.children);
    let idx = 0;

    if (dotsWrap) {
      dotsWrap.innerHTML = cards.map((_, i) =>
        `<button type="button" class="aw-exp-dot${i === 0 ? ' is-active' : ''}" aria-label="View zone ${i + 1}" data-dot-idx="${i}"></button>`
      ).join('');
      dotsWrap.querySelectorAll('[data-dot-idx]').forEach((dot) => {
        dot.addEventListener('click', () => {
          idx = Number(dot.getAttribute('data-dot-idx') || 0);
          update();
        });
      });
    }

    function getMax() {
      const visible = Math.max(1, Math.floor(track.parentElement.clientWidth / 296));
      return Math.max(0, cards.length - visible);
    }

    function update() {
      const maxIdx = getMax();
      idx = Math.max(0, Math.min(idx, Math.max(maxIdx, cards.length - 1)));
      const scrollIdx = Math.min(idx, maxIdx);
      const cardW = (cards[0]?.getBoundingClientRect().width || 290) + 16;
      track.style.transform = `translate3d(${-scrollIdx * cardW}px, 0, 0)`;

      cards.forEach((c, i) => c.classList.toggle('is-focused', i === idx));
      if (dotsWrap) {
        dotsWrap.querySelectorAll('.aw-exp-dot').forEach((d, i) => d.classList.toggle('is-active', i === idx));
      }
    }

    prevBtn.addEventListener('click', () => { idx = Math.max(0, idx - 1); update(); });
    nextBtn.addEventListener('click', () => { idx = Math.min(cards.length - 1, idx + 1); update(); });

    // Touch / pointer swipe support
    let startX = 0;
    let dragging = false;
    track.addEventListener('pointerdown', (e) => {
      if (e.target.closest('a, button')) return;
      dragging = true;
      startX = e.clientX;
      track.classList.add('is-dragging');
    });
    window.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      track.classList.remove('is-dragging');
      const dx = e.clientX - startX;
      if (dx < -50) { idx = Math.min(cards.length - 1, idx + 1); update(); }
      else if (dx > 50) { idx = Math.max(0, idx - 1); update(); }
    });

    // Keyboard navigation when focused inside explorer
    const section = track.closest('.aw-explorer');
    if (section) {
      section.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { idx = Math.min(cards.length - 1, idx + 1); update(); }
        if (e.key === 'ArrowLeft') { idx = Math.max(0, idx - 1); update(); }
      });
    }

    window.addEventListener('resize', update);
    update();
  }

  /* 6. Custom Accessible Dropdown Component (Syncs with hidden native <select>) */
  function enhanceSelect(selectEl, opts) {
    if (!selectEl || selectEl.dataset.awEnhanced === '1') return null;
    selectEl.dataset.awEnhanced = '1';
    selectEl.classList.add('aw-native-hidden');

    const wrapper = document.createElement('div');
    wrapper.className = 'aw-dd';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'aw-dd-btn';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.innerHTML = `<span class="aw-dd-label"></span><svg class="aw-dd-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`;

    const menu = document.createElement('div');
    menu.className = 'aw-dd-menu';
    menu.setAttribute('role', 'listbox');

    let searchInput = null;
    if (opts && opts.searchable) {
      searchInput = document.createElement('input');
      searchInput.type = 'search';
      searchInput.className = 'aw-dd-search';
      searchInput.placeholder = opts.searchPlaceholder || 'Search…';
      searchInput.setAttribute('aria-label', opts.searchPlaceholder || 'Search options');
      menu.appendChild(searchInput);
    }

    const listEl = document.createElement('div');
    listEl.className = 'aw-dd-list';
    menu.appendChild(listEl);

    wrapper.appendChild(trigger);
    wrapper.appendChild(menu);
    selectEl.parentNode.insertBefore(wrapper, selectEl.nextSibling);

    function syncLabel() {
      const sel = selectEl.selectedOptions && selectEl.selectedOptions[0];
      const label = sel ? sel.textContent : (opts?.placeholder || 'Select');
      trigger.querySelector('.aw-dd-label').textContent = label;
      wrapper.classList.toggle('has-value', Boolean(selectEl.value));
    }

    function renderOptions(filterText) {
      const q = String(filterText || '').trim().toLowerCase();
      const options = Array.from(selectEl.options);
      const filtered = q ? options.filter((o) => o.textContent.toLowerCase().includes(q)) : options;
      listEl.innerHTML = filtered.length
        ? filtered.map((o) => {
            const active = o.value === selectEl.value;
            return `<button type="button" role="option" aria-selected="${active}" class="aw-dd-opt${active ? ' is-selected' : ''}" data-val="${o.value.replace(/"/g, '&quot;')}">
              <span>${o.textContent}</span>
              ${active ? '<span class="aw-dd-opt__check">✓</span>' : ''}
            </button>`;
          }).join('')
        : '<div style="padding:10px 12px;font-size:0.82rem;color:#506662;">No matching options</div>';

      listEl.querySelectorAll('.aw-dd-opt').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectEl.value = btn.getAttribute('data-val') || '';
          selectEl.dispatchEvent(new Event('change', { bubbles: true }));
          syncLabel();
          close();
        });
      });
    }

    function open() {
      document.querySelectorAll('.aw-dd.is-open').forEach((el) => {
        if (el !== wrapper) {
          el.classList.remove('is-open');
          el.querySelector('.aw-dd-btn')?.setAttribute('aria-expanded', 'false');
        }
      });
      renderOptions(searchInput ? searchInput.value : '');
      wrapper.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
      if (searchInput) setTimeout(() => searchInput.focus(), 40);
    }

    function close() {
      wrapper.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
    }

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      if (wrapper.classList.contains('is-open')) close();
      else open();
    });

    if (searchInput) {
      searchInput.addEventListener('input', () => renderOptions(searchInput.value));
      searchInput.addEventListener('click', (e) => e.stopPropagation());
    }

    selectEl.addEventListener('change', syncLabel);
    selectEl.addEventListener('aw:options-updated', () => {
      syncLabel();
      if (wrapper.classList.contains('is-open')) renderOptions(searchInput ? searchInput.value : '');
    });

    // Expose sync globally via dataset event
    syncLabel();
    return { syncLabel, close };
  }

  function initCustomFilters() {
    enhanceSelect(document.getElementById('kc-filter-kind'), { placeholder: 'All Activity Types' });
    enhanceSelect(document.getElementById('kc-filter-locality'), { searchable: true, searchPlaceholder: 'Search 66 localities…' });
    enhanceSelect(document.getElementById('kc-filter-age'), { placeholder: 'All Ages' });
    enhanceSelect(document.getElementById('kc-pz-locality'), { searchable: true, searchPlaceholder: 'Search 66 localities…' });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.aw-dd')) {
        document.querySelectorAll('.aw-dd.is-open').forEach((el) => {
          el.classList.remove('is-open');
          el.querySelector('.aw-dd-btn')?.setAttribute('aria-expanded', 'false');
        });
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.aw-dd.is-open').forEach((el) => {
          el.classList.remove('is-open');
          el.querySelector('.aw-dd-btn')?.setAttribute('aria-expanded', 'false');
        });
      }
    });

    // Clear button on search input
    const qInput = document.getElementById('kc-filter-q');
    const qClear = document.getElementById('aw-search-clear');
    if (qInput && qClear) {
      const toggle = () => qClear.classList.toggle('is-visible', qInput.value.trim().length > 0);
      qInput.addEventListener('input', toggle);
      qClear.addEventListener('click', () => {
        qInput.value = '';
        toggle();
        qInput.dispatchEvent(new Event('input', { bubbles: true }));
        qInput.focus();
      });
      toggle();
    }
  }

  /* 7. Live Birthday Studio Preview + Interactive Step Pills */
  function initBirthdayStudio() {
    const previewImg = document.getElementById('aw-bday-preview-img');
    const previewLabel = document.getElementById('aw-bday-preview-label');
    const sumStyles = document.getElementById('aw-sum-styles');
    const sumDate = document.getElementById('aw-sum-date');
    const sumGuests = document.getElementById('aw-sum-guests');
    const sumBudget = document.getElementById('aw-sum-budget');
    const sumLocality = document.getElementById('aw-sum-locality');
    const form = document.getElementById('kc-bday-form');
    if (!form) return;

    function syncPreview() {
      const checked = Array.from(form.querySelectorAll('input[name="partyTypes"]:checked')).map((c) => c.value);
      if (sumStyles) sumStyles.textContent = checked.length ? checked.join(', ') : 'Pick 1 to 3 styles';
      const dateVal = document.getElementById('kc-bday-date')?.value;
      if (sumDate) sumDate.textContent = dateVal || 'Not selected yet';
      const guestsVal = document.getElementById('kc-bday-guests')?.value;
      if (sumGuests) sumGuests.textContent = guestsVal ? `${guestsVal} guests` : '25 guests';
      const budgetVal = document.getElementById('kc-bday-budget')?.value;
      if (sumBudget) sumBudget.textContent = budgetVal || '₹10k–₹20k';
      const locSel = document.getElementById('kc-bday-locality');
      if (sumLocality) {
        const optText = locSel?.selectedOptions?.[0]?.textContent || '';
        sumLocality.textContent = locSel?.value ? optText : 'Any Ahmedabad locality';
      }

      if (previewImg && previewLabel) {
        const hasArtOrStem = checked.some((v) => /art|science|robotics/i.test(v));
        const hasPlay = checked.some((v) => /playzone|trampoline|sports/i.test(v));
        let nextSrc = '/assets/images/adv-birthday-studio.webp';
        let label = 'Concept Celebration Studio';
        if (hasArtOrStem && !hasPlay) {
          nextSrc = '/assets/images/adv-bday-art-stem.webp';
          label = 'Creative Art & STEM Party Mood';
        } else if (hasPlay && !hasArtOrStem) {
          nextSrc = '/assets/images/adv-bday-playzone.webp';
          label = 'Active Playzone Party Mood';
        } else if (checked.length > 0) {
          nextSrc = '/assets/images/adv-birthday-studio.webp';
          label = 'Mixed Celebration Experience';
        }
        if (previewImg.getAttribute('src') !== nextSrc) {
          previewImg.style.opacity = '0.6';
          setTimeout(() => {
            previewImg.setAttribute('src', nextSrc);
            previewImg.style.opacity = '1';
          }, 120);
        }
        previewLabel.textContent = label;
      }
    }

    form.addEventListener('change', syncPreview);
    form.addEventListener('input', syncPreview);
    window.addEventListener('aw:bday-updated', syncPreview);

    document.querySelectorAll('[data-aw-step-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-aw-step-jump]').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const target = document.getElementById(btn.getAttribute('data-aw-step-jump'));
        if (target) target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
      });
    });

    syncPreview();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initMobileDrawer();
    initDioramaStages();
    initReveals();
    initHotspots();
    initWorldExplorer();
    initCustomFilters();
    initBirthdayStudio();
  });
})();
