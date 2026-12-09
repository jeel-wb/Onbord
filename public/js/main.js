/**
 * ONBORDS — Main Application Controller (js/main.js)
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
      if (returnFocus) toggleBtn.focus();
    }

    toggleBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (navPill.classList.contains('is-open')) closeMenu(false);
      else {
        navPill.classList.add('is-open');
        toggleBtn.setAttribute('aria-expanded', 'true');
      }
    });

    navPill.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => closeMenu(false)));
    document.addEventListener('click', (e) => {
      if (navPill.classList.contains('is-open') && !navPill.contains(e.target) && !toggleBtn.contains(e.target)) closeMenu(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navPill.classList.contains('is-open')) closeMenu(true);
    });
    global.addEventListener('resize', () => {
      if (global.innerWidth > 991 && navPill.classList.contains('is-open')) closeMenu(false);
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
        if (errEl) errEl.textContent = msg || '';
        return !msg;
      }

      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        let valid = true;

        const nameVal = nameInput ? (nameInput.value || '').trim() : '';
        const emailVal = emailInput ? (emailInput.value || '').trim() : '';
        const subjectVal = subjectInput ? (subjectInput.value || '').trim() : '';
        const messageVal = messageInput ? (messageInput.value || '').trim() : '';

        if (nameVal.length < 2) valid = showFieldError(nameInput, 'contactName', 'Please enter your name (at least 2 characters).') && valid;
        else showFieldError(nameInput, 'contactName', '');

        if (!EMAIL_REGEX.test(emailVal)) valid = showFieldError(emailInput, 'contactEmail', 'Please enter a valid email address.') && valid;
        else showFieldError(emailInput, 'contactEmail', '');

        if (subjectVal.length < 3) valid = showFieldError(subjectInput, 'contactSubject', 'Please enter a subject (at least 3 characters).') && valid;
        else showFieldError(subjectInput, 'contactSubject', '');

        if (messageVal.length < 10) valid = showFieldError(messageInput, 'contactMessage', 'Please enter a message of at least 10 characters.') && valid;
        else showFieldError(messageInput, 'contactMessage', '');

        if (!valid) {
          if (feedbackBox) {
            feedbackBox.className = 'form-feedback-box form-feedback-box--error is-visible';
            feedbackBox.textContent = 'Please check the highlighted fields and try again.';
          }
          return;
        }

        try {
          if (global.ONBORDS_API) {
            await global.ONBORDS_API.post('/api/enquiries', {
              name: nameVal,
              email: emailVal,
              phone: 'Not Provided',
              message: '[' + subjectVal + '] ' + messageVal
            });
          }
          if (feedbackBox) {
            feedbackBox.className = 'form-feedback-box form-feedback-box--success is-visible';
            feedbackBox.textContent = 'Thank you, ' + nameVal + '! Your message regarding "' + subjectVal + '" has been saved and routed to the ONBORDS support team.';
          }
          form.reset();
        } catch (err) {
          if (feedbackBox) {
            feedbackBox.className = 'form-feedback-box form-feedback-box--error is-visible';
            feedbackBox.textContent = err.message || 'Could not submit inquiry right now.';
          }
        }
      });
    });
  }

  function initFaqAccordions() {
    document.querySelectorAll('[data-faq-toggle]').forEach(function (btn) {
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
    initContactForms();
    initFaqAccordions();
  });
})(window);
