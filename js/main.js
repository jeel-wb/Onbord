/**
 * ONBORD — Main Application Controller (js/main.js)
 * Coordinates:
 * - Responsive Header & Animated Hamburger Menu (outside click, Escape key, link close)
 * - Header Search Integration across all pages
 * - Contact Us Form Validation & Demonstration Feedback
 * - FAQ Accordions & Global Initialization
 */
(function (global) {
  'use strict';

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function initMobileNavigation() {
    const header = document.querySelector('.site-header');
    const toggleBtn = document.getElementById('mobile-menu-toggle');
    const navPill = document.getElementById('primary-nav-pill');

    if (header) {
      global.addEventListener('scroll', function () {
        header.classList.toggle('is-scrolled', global.scrollY > 12);
      }, { passive: true });
    }

    if (!toggleBtn || !navPill) return;

    function closeMenu(returnFocus) {
      if (!navPill.classList.contains('is-open')) return;
      navPill.classList.remove('is-open');
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.setAttribute('aria-label', 'Open navigation menu');
      if (returnFocus) {
        toggleBtn.focus();
      }
    }

    function openMenu() {
      navPill.classList.add('is-open');
      toggleBtn.setAttribute('aria-expanded', 'true');
      toggleBtn.setAttribute('aria-label', 'Close navigation menu');
    }

    toggleBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      const isOpen = navPill.classList.contains('is-open');
      if (isOpen) {
        closeMenu(false);
      } else {
        openMenu();
      }
    });

    // Close menu after clicking any navigation link inside it
    const navLinks = navPill.querySelectorAll('a');
    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        closeMenu(false);
      });
    });

    // Close menu when clicking outside
    document.addEventListener('click', function (e) {
      if (
        navPill.classList.contains('is-open') &&
        !navPill.contains(e.target) &&
        !toggleBtn.contains(e.target)
      ) {
        closeMenu(false);
      }
    });

    // Close menu on Escape key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navPill.classList.contains('is-open')) {
        closeMenu(true);
      }
    });

    // Ensure menu resets cleanly if viewport resizes to desktop
    global.addEventListener('resize', function () {
      if (global.innerWidth > 991 && navPill.classList.contains('is-open')) {
        closeMenu(false);
      }
    });
  }

  function initHeaderSearch() {
    const searchForm = document.getElementById('header-search-form');
    const searchInput = document.getElementById('header-search-input');
    if (!searchForm || !searchInput) return;

    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const query = (searchInput.value || '').trim();
      const discoverySection = document.getElementById('discovery-section');

      // If on index.html where discovery-section exists, filter in-place
      if (discoverySection && global.ONBORD_FILTERS) {
        global.ONBORD_FILTERS.applyFilterSelection({ keyword: query });
        discoverySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const navPill = document.getElementById('primary-nav-pill');
        const toggleBtn = document.getElementById('mobile-menu-toggle');
        if (navPill && navPill.classList.contains('is-open')) {
          navPill.classList.remove('is-open');
          if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
        }
      } else {
        // Redirect to homepage discovery section with query param
        global.location.href =
          'index.html' + (query ? ('?q=' + encodeURIComponent(query)) : '') + '#discovery-section';
      }
    });
  }

  function initContactForms() {
    const forms = document.querySelectorAll('[data-contact-form]');
    forms.forEach(function (form) {
      const nameInput = form.querySelector('[name="contactName"]');
      const emailInput = form.querySelector('[name="contactEmail"]');
      const subjectInput = form.querySelector('[name="contactSubject"]');
      const messageInput = form.querySelector('[name="contactMessage"]');
      const feedbackBox = form.querySelector('[data-contact-feedback]') || (form.parentElement && form.parentElement.querySelector('[data-contact-feedback]'));

      function showFieldError(inputEl, errorAttr, msg) {
        const errEl = form.querySelector('[data-error-for="' + errorAttr + '"]');
        if (inputEl) {
          inputEl.classList.toggle('is-invalid', Boolean(msg));
          inputEl.setAttribute('aria-invalid', msg ? 'true' : 'false');
        }
        if (errEl) {
          errEl.textContent = msg || '';
        }
        return !msg;
      }

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        let valid = true;

        const nameVal = nameInput ? (nameInput.value || '').trim() : '';
        const emailVal = emailInput ? (emailInput.value || '').trim() : '';
        const subjectVal = subjectInput ? (subjectInput.value || '').trim() : '';
        const messageVal = messageInput ? (messageInput.value || '').trim() : '';

        if (nameVal.length < 2) {
          valid = showFieldError(nameInput, 'contactName', 'Please enter your name (at least 2 characters).') && valid;
        } else {
          showFieldError(nameInput, 'contactName', '');
        }

        if (!EMAIL_REGEX.test(emailVal)) {
          valid = showFieldError(emailInput, 'contactEmail', 'Please enter a valid email address.') && valid;
        } else {
          showFieldError(emailInput, 'contactEmail', '');
        }

        if (subjectVal.length < 3) {
          valid = showFieldError(subjectInput, 'contactSubject', 'Please enter a subject (at least 3 characters).') && valid;
        } else {
          showFieldError(subjectInput, 'contactSubject', '');
        }

        if (messageVal.length < 10) {
          valid = showFieldError(messageInput, 'contactMessage', 'Please enter a message of at least 10 characters.') && valid;
        } else {
          showFieldError(messageInput, 'contactMessage', '');
        }

        if (!valid) {
          if (feedbackBox) {
            feedbackBox.className = 'form-feedback-box form-feedback-box--error is-visible';
            feedbackBox.textContent = 'Please check the highlighted fields and try again.';
          }
          return;
        }

        if (feedbackBox) {
          feedbackBox.className = 'form-feedback-box form-feedback-box--success is-visible';
          feedbackBox.textContent =
            'Prototype Demonstration: Thank you, ' +
            nameVal +
            '! Your inquiry regarding "' +
            subjectVal +
            '" passed frontend validation. Because this is a static frontend prototype, no message was transmitted to a server.';
        }

        form.reset();
      });
    });
  }

  function initFaqAccordions() {
    const faqButtons = document.querySelectorAll('[data-faq-toggle]');
    faqButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const panelId = btn.getAttribute('aria-controls');
        const panel = document.getElementById(panelId);
        if (!panel) return;
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        panel.hidden = expanded;
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initMobileNavigation();
    initHeaderSearch();
    initContactForms();
    initFaqAccordions();

    if (global.ONBORD_CAROUSEL && typeof global.ONBORD_CAROUSEL.init === 'function') {
      global.ONBORD_CAROUSEL.init();
    }
    if (global.ONBORD_FILTERS && typeof global.ONBORD_FILTERS.init === 'function') {
      global.ONBORD_FILTERS.init();
    }
    if (global.ONBORD_AUTH && typeof global.ONBORD_AUTH.init === 'function') {
      global.ONBORD_AUTH.init();
    }
  });
})(window);
