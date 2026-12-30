/* ONBOARDS Website-Wide UI Consistency & Interactive Motion Engine */
(function () {
  const CHECK_SVG = '<svg class="ob-dd-check" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-7.5"/></svg>';
  const CHEV_SVG = '<svg class="ob-dd-chev" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7.5l5 5 5-5"/></svg>';

  const openDropdowns = new Set();

  function closeAll(except) {
    openDropdowns.forEach((wrap) => {
      if (wrap !== except) {
        wrap.classList.remove('is-open');
        const btn = wrap.querySelector('.ob-dd-btn');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.ob-dd')) closeAll();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAll();
  });

  function upgradeSelect(sel) {
    if (!sel || sel.dataset.obDdReady === '1') return;
    if (sel.closest('.aw-dd') || sel.hasAttribute('data-no-custom-dd') || sel.multiple || (sel.size && sel.size > 1)) return;
    if (sel.style.display === 'none' || sel.hidden) return;

    sel.dataset.obDdReady = '1';

    const wrap = document.createElement('div');
    wrap.className = 'ob-dd';
    if (sel.id === 'sort-select' || sel.classList.contains('ed-select') || sel.closest('.dir-toolbar')) {
      wrap.classList.add('ob-dd--compact');
    }

    sel.parentNode.insertBefore(wrap, sel);
    sel.classList.add('ob-dd-native');
    wrap.appendChild(sel);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ob-dd-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = `<span class="ob-dd-label"></span>${CHEV_SVG}`;

    const menu = document.createElement('div');
    menu.className = 'ob-dd-menu';
    menu.setAttribute('role', 'listbox');

    const list = document.createElement('ul');
    list.className = 'ob-dd-list';
    menu.appendChild(list);

    wrap.appendChild(btn);
    wrap.appendChild(menu);
    openDropdowns.add(wrap);

    function syncLabel() {
      const opt = sel.options[sel.selectedIndex] || sel.options[0];
      btn.querySelector('.ob-dd-label').textContent = opt ? opt.textContent.trim() : 'Select';
    }

    function buildOptions() {
      list.innerHTML = '';
      Array.from(sel.options).forEach((opt, idx) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ob-dd-opt' + (idx === sel.selectedIndex ? ' is-selected' : '');
        b.setAttribute('role', 'option');
        b.setAttribute('aria-selected', idx === sel.selectedIndex ? 'true' : 'false');
        b.dataset.value = opt.value;
        b.innerHTML = `<span></span>${CHECK_SVG}`;
        b.querySelector('span').textContent = opt.textContent.trim();
        if (opt.disabled) b.disabled = true;

        b.addEventListener('click', () => {
          if (opt.disabled) return;
          sel.value = opt.value;
          sel.selectedIndex = idx;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
          sel.dispatchEvent(new Event('input', { bubbles: true }));
          syncLabel();
          list.querySelectorAll('.ob-dd-opt').forEach((el, i) => {
            const active = i === idx;
            el.classList.toggle('is-selected', active);
            el.setAttribute('aria-selected', active ? 'true' : 'false');
          });
          wrap.classList.remove('is-open');
          btn.setAttribute('aria-expanded', 'false');
          btn.focus();
        });

        li.appendChild(b);
        list.appendChild(li);
      });
      syncLabel();
    }

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const willOpen = !wrap.classList.contains('is-open');
      closeAll(willOpen ? wrap : null);
      if (willOpen) {
        buildOptions();
        const rect = btn.getBoundingClientRect();
        wrap.classList.toggle('is-align-right', rect.left + 260 > window.innerWidth - 16);
        wrap.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
        const active = list.querySelector('.is-selected');
        if (active) active.scrollIntoView({ block: 'nearest' });
      } else {
        wrap.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });

    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        if (!wrap.classList.contains('is-open')) {
          e.preventDefault();
          btn.click();
          setTimeout(() => (list.querySelector('.is-selected') || list.querySelector('.ob-dd-opt'))?.focus(), 20);
        }
      }
    });

    list.addEventListener('keydown', (e) => {
      const items = Array.from(list.querySelectorAll('.ob-dd-opt:not(:disabled)'));
      const idx = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        items[(idx + 1) % items.length]?.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        items[(idx - 1 + items.length) % items.length]?.focus();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        wrap.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
        btn.focus();
      }
    });

    sel.addEventListener('change', () => {
      syncLabel();
      list.querySelectorAll('.ob-dd-opt').forEach((el) => {
        const active = el.dataset.value === sel.value;
        el.classList.toggle('is-selected', active);
        el.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    });

    // Observe dynamic option injection (e.g., 66 localities loaded async)
    const mo = new MutationObserver(() => {
      buildOptions();
    });
    mo.observe(sel, { childList: true, subtree: true });

    buildOptions();
  }

  function scanSelects() {
    document.querySelectorAll('select').forEach(upgradeSelect);
  }

  /* ---------- Pointer-Reactive 3D Tilt & Emerald Backlight ---------- */
  function initPointerGlowAndTilt() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // 3D Discovery Cards
    document.querySelectorAll('.ob-elo-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = card.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * 100;
        const y = ((e.clientY - r.top) / r.height) * 100;
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--mx', x.toFixed(1) + '%');
        card.style.setProperty('--my', y.toFixed(1) + '%');
        card.style.transform = `perspective(1100px) rotateY(${(px * 6).toFixed(2)}deg) rotateX(${(-py * 5).toFixed(2)}deg) translateY(-5px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });

    // Smart Discovery Switchboard backlight
    document.querySelectorAll('.ob3d-switchboard, .ob-switch-panel, .ob-switch-stage').forEach((el) => {
      el.classList.add('ob-sw-glow-host');
      el.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    scanSelects();
    initPointerGlowAndTilt();
    // Catch selects injected by async scripts shortly after load
    setTimeout(scanSelects, 550);
  });

  window.OBUI = { upgradeSelect, scanSelects };
})();
