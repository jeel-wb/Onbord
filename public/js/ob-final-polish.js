/* ONBOARDS Final Polish — Shared interactions (cursor glow, back-to-top, honest updates routing, reveals) */
(function () {
  'use strict';
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Cursor-reactive emerald lighting on .ob-glow-card and .obf-footer
  function bindGlow(selector, xVar, yVar) {
    if (prefersReduced) return;
    document.querySelectorAll(selector).forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty(xVar, `${e.clientX - rect.left}px`);
        el.style.setProperty(yVar, `${e.clientY - rect.top}px`);
      }, { passive: true });
    });
  }
  bindGlow('.ob-glow-card', '--gx', '--gy');
  bindGlow('.obf-footer', '--fx', '--fy');

  // Smooth Back-to-Top button
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ob-top]');
    if (!btn) return;
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  });

  // Honest footer email updates routing (NO fake subscription)
  document.querySelectorAll('[data-ob-updates-form]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.querySelector('input[type="email"]');
      const email = (input?.value || '').trim();
      const msg = form.closest('.obf-footer')?.querySelector('[data-ob-updates-msg]');
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (msg) msg.textContent = 'Enter a valid email to request Ahmedabad updates via our enquiry desk.';
        input?.focus();
        return;
      }
      window.location.href = `/contact.html?topic=general&subject=${encodeURIComponent('Ahmedabad Listing Updates Request')}&email=${encodeURIComponent(email)}`;
    });
  });

  // Scroll reveal
  const reveals = document.querySelectorAll('.obf-reveal');
  if (reveals.length) {
    if (prefersReduced || !('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('is-in'));
    } else {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      reveals.forEach((el) => io.observe(el));
    }
  }

  // Gentle scroll-linked parallax for About Us Ahmedabad city landscape
  const cityImg = document.querySelector('[data-obf-city-parallax]');
  if (cityImg && !prefersReduced) {
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, 700);
        const scale = 1 + (y / 700) * 0.06;
        const shift = (y / 700) * -14;
        cityImg.style.transform = `translateY(${shift.toFixed(1)}px) scale(${scale.toFixed(3)})`;
        ticking = false;
      });
    }, { passive: true });
  }
})();
