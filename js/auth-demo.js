/**
 * ONBORD — Prototype Authentication & Account Flows (js/auth-demo.js)
 * Strict Prototype Security Rules:
 * - Frontend-only demonstration validation for Student/Parents & College/Institute
 * - NEVER stores plaintext or hashed passwords in localStorage, sessionStorage, or cookies
 * - Clearly labels all login, registration, and forgot-password states as prototype demonstrations
 */
(function (global) {
  'use strict';

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const MOBILE_REGEX = /^[6-9]\d{9}$/;

  function populateAreaSelectDropdowns() {
    const areaSelects = document.querySelectorAll('[data-populate-ahmedabad-areas]');
    if (areaSelects.length === 0 || !global.ONBORD_DATA) return;

    const areas = global.ONBORD_DATA.AREAS || [];
    areaSelects.forEach(function (selectEl) {
      // Preserve first placeholder option
      const firstOption = selectEl.querySelector('option[value=""]');
      selectEl.innerHTML = '';
      if (firstOption) {
        selectEl.appendChild(firstOption);
      } else {
        const defaultOpt = document.createElement('option');
        defaultOpt.value = '';
        defaultOpt.textContent = 'Select Ahmedabad locality';
        selectEl.appendChild(defaultOpt);
      }

      areas.forEach(function (areaObj) {
        const opt = document.createElement('option');
        opt.value = areaObj.name;
        opt.textContent = areaObj.name + ' (' + areaObj.zone + ')';
        selectEl.appendChild(opt);
      });
    });
  }

  function initPasswordToggles() {
    const toggleBtns = document.querySelectorAll('[data-toggle-password]');
    toggleBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const targetId = btn.getAttribute('data-toggle-password');
        const inputEl = document.getElementById(targetId);
        if (!inputEl) return;

        const isPassword = inputEl.type === 'password';
        inputEl.type = isPassword ? 'text' : 'password';
        btn.textContent = isPassword ? 'Hide' : 'Show';
        btn.setAttribute(
          'aria-label',
          (isPassword ? 'Hide' : 'Show') + ' password text'
        );
      });
    });
  }

  function setFieldError(inputEl, errorId, message) {
    const errEl = document.getElementById(errorId);
    if (inputEl) {
      inputEl.classList.toggle('is-invalid', Boolean(message));
      inputEl.setAttribute('aria-invalid', message ? 'true' : 'false');
    }
    if (errEl) {
      errEl.textContent = message || '';
    }
    return !message;
  }

  function isEmailOrMobileValid(val) {
    const clean = (val || '').trim().replace(/\s+/g, '');
    return EMAIL_REGEX.test(clean) || MOBILE_REGEX.test(clean);
  }

  // ---------------------------------------------------------------------------
  // Student / Parent Login Form (#student-login-form)
  // ---------------------------------------------------------------------------
  function initStudentLoginForm() {
    const form = document.getElementById('student-login-form');
    if (!form) return;

    const identifierInput = document.getElementById('student-login-identifier');
    const passwordInput = document.getElementById('student-login-password');
    const feedbackBox = document.getElementById('student-login-feedback');
    const dashboardPreview = document.getElementById('student-demo-dashboard');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      let valid = true;

      const idVal = (identifierInput.value || '').trim();
      const passVal = passwordInput.value || '';

      if (!idVal) {
        valid = setFieldError(identifierInput, 'student-login-identifier-error', 'Please enter your email address or 10-digit mobile number.') && valid;
      } else if (!isEmailOrMobileValid(idVal)) {
        valid = setFieldError(identifierInput, 'student-login-identifier-error', 'Enter a valid email (e.g., name@example.com) or 10-digit mobile number.') && valid;
      } else {
        setFieldError(identifierInput, 'student-login-identifier-error', '');
      }

      if (!passVal) {
        valid = setFieldError(passwordInput, 'student-login-password-error', 'Please enter your password for prototype validation.') && valid;
      } else if (passVal.length < 6) {
        valid = setFieldError(passwordInput, 'student-login-password-error', 'Password must be at least 6 characters long.') && valid;
      } else {
        setFieldError(passwordInput, 'student-login-password-error', '');
      }

      if (!valid) {
        if (feedbackBox) {
          feedbackBox.className = 'form-feedback-box form-feedback-box--error is-visible';
          feedbackBox.textContent = 'Please resolve the highlighted validation fields before continuing.';
        }
        return;
      }

      // Immediately clear password field from DOM memory; never store credentials anywhere
      passwordInput.value = '';

      if (feedbackBox) {
        feedbackBox.className = 'form-feedback-box form-feedback-box--success is-visible';
        feedbackBox.textContent =
          'Prototype Demonstration: Student / Parent login flow validated for "' +
          idVal +
          '". (Frontend demonstration state only — no credentials were sent to a server or stored.)';
      }

      if (dashboardPreview) {
        const userSpan = dashboardPreview.querySelector('[data-demo-user-display]');
        if (userSpan) userSpan.textContent = idVal;
        dashboardPreview.hidden = false;
        dashboardPreview.classList.add('is-visible');
        dashboardPreview.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Student / Parent Registration Form (#student-register-form)
  // ---------------------------------------------------------------------------
  function initStudentRegisterForm() {
    const form = document.getElementById('student-register-form');
    if (!form) return;

    const nameInput = document.getElementById('student-reg-name');
    const roleSelect = document.getElementById('student-reg-role');
    const emailInput = document.getElementById('student-reg-email');
    const mobileInput = document.getElementById('student-reg-mobile');
    const areaSelect = document.getElementById('student-reg-area');
    const passInput = document.getElementById('student-reg-password');
    const confirmInput = document.getElementById('student-reg-confirm');
    const feedbackBox = document.getElementById('student-register-feedback');
    const dashboardPreview = document.getElementById('student-reg-demo-dashboard');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      let valid = true;

      const nameVal = (nameInput.value || '').trim();
      const emailVal = (emailInput.value || '').trim();
      const mobileVal = (mobileInput.value || '').trim().replace(/\s+/g, '');
      const areaVal = areaSelect.value || '';
      const passVal = passInput.value || '';
      const confirmVal = confirmInput.value || '';

      if (nameVal.length < 2) {
        valid = setFieldError(nameInput, 'student-reg-name-error', 'Please enter your full name (at least 2 characters).') && valid;
      } else {
        setFieldError(nameInput, 'student-reg-name-error', '');
      }

      if (!EMAIL_REGEX.test(emailVal)) {
        valid = setFieldError(emailInput, 'student-reg-email-error', 'Please enter a valid email address.') && valid;
      } else {
        setFieldError(emailInput, 'student-reg-email-error', '');
      }

      if (!MOBILE_REGEX.test(mobileVal)) {
        valid = setFieldError(mobileInput, 'student-reg-mobile-error', 'Please enter a valid 10-digit mobile number.') && valid;
      } else {
        setFieldError(mobileInput, 'student-reg-mobile-error', '');
      }

      if (!areaVal) {
        valid = setFieldError(areaSelect, 'student-reg-area-error', 'Please select your Ahmedabad locality.') && valid;
      } else {
        setFieldError(areaSelect, 'student-reg-area-error', '');
      }

      if (passVal.length < 8) {
        valid = setFieldError(passInput, 'student-reg-password-error', 'Password must be at least 8 characters long.') && valid;
      } else {
        setFieldError(passInput, 'student-reg-password-error', '');
      }

      if (!confirmVal || confirmVal !== passVal) {
        valid = setFieldError(confirmInput, 'student-reg-confirm-error', 'Passwords do not match. Please confirm your password.') && valid;
      } else {
        setFieldError(confirmInput, 'student-reg-confirm-error', '');
      }

      if (!valid) {
        if (feedbackBox) {
          feedbackBox.className = 'form-feedback-box form-feedback-box--error is-visible';
          feedbackBox.textContent = 'Please complete all required fields accurately to preview registration.';
        }
        return;
      }

      // Clear passwords immediately; never persist passwords in storage
      passInput.value = '';
      confirmInput.value = '';

      if (feedbackBox) {
        feedbackBox.className = 'form-feedback-box form-feedback-box--success is-visible';
        feedbackBox.textContent =
          'Prototype Demonstration: Student / Parent registration validated for ' +
          nameVal + ' (' + (roleSelect ? roleSelect.value : 'Student/Parent') + ', ' + areaVal + '). ' +
          'Note: This is a frontend prototype demonstration; no real account has been created on a server.';
      }

      if (dashboardPreview) {
        const nameEl = dashboardPreview.querySelector('[data-demo-reg-name]');
        const areaEl = dashboardPreview.querySelector('[data-demo-reg-area]');
        const exploreLink = dashboardPreview.querySelector('[data-demo-explore-area-link]');
        if (nameEl) nameEl.textContent = nameVal;
        if (areaEl) areaEl.textContent = areaVal;
        if (exploreLink) {
          exploreLink.href = 'index.html?area=' + encodeURIComponent(areaVal) + '#discovery-section';
        }
        dashboardPreview.hidden = false;
        dashboardPreview.classList.add('is-visible');
        dashboardPreview.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  // ---------------------------------------------------------------------------
  // College / Institute Login Form (#institute-login-form)
  // ---------------------------------------------------------------------------
  function initInstituteLoginForm() {
    const form = document.getElementById('institute-login-form');
    if (!form) return;

    const identifierInput = document.getElementById('institute-login-identifier');
    const passwordInput = document.getElementById('institute-login-password');
    const feedbackBox = document.getElementById('institute-login-feedback');
    const dashboardPreview = document.getElementById('institute-demo-dashboard');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      let valid = true;

      const idVal = (identifierInput.value || '').trim();
      const passVal = passwordInput.value || '';

      if (!idVal) {
        valid = setFieldError(identifierInput, 'institute-login-identifier-error', 'Please enter the institutional email or registered 10-digit mobile number.') && valid;
      } else if (!isEmailOrMobileValid(idVal)) {
        valid = setFieldError(identifierInput, 'institute-login-identifier-error', 'Enter a valid institutional email or 10-digit mobile number.') && valid;
      } else {
        setFieldError(identifierInput, 'institute-login-identifier-error', '');
      }

      if (!passVal) {
        valid = setFieldError(passwordInput, 'institute-login-password-error', 'Please enter your password for prototype validation.') && valid;
      } else if (passVal.length < 6) {
        valid = setFieldError(passwordInput, 'institute-login-password-error', 'Password must be at least 6 characters long.') && valid;
      } else {
        setFieldError(passwordInput, 'institute-login-password-error', '');
      }

      if (!valid) {
        if (feedbackBox) {
          feedbackBox.className = 'form-feedback-box form-feedback-box--error is-visible';
          feedbackBox.textContent = 'Please check the highlighted fields before continuing.';
        }
        return;
      }

      // Never store password
      passwordInput.value = '';

      if (feedbackBox) {
        feedbackBox.className = 'form-feedback-box form-feedback-box--success is-visible';
        feedbackBox.textContent =
          'Prototype Demonstration: College / Institute login validated for "' +
          idVal +
          '". (Frontend demonstration state only — no backend authentication performed.)';
      }

      if (dashboardPreview) {
        const userSpan = dashboardPreview.querySelector('[data-demo-inst-display]');
        if (userSpan) userSpan.textContent = idVal;
        dashboardPreview.hidden = false;
        dashboardPreview.classList.add('is-visible');
        dashboardPreview.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  // ---------------------------------------------------------------------------
  // College / Institute Registration Form (#institute-register-form)
  // ---------------------------------------------------------------------------
  function initInstituteRegisterForm() {
    const form = document.getElementById('institute-register-form');
    if (!form) return;

    const contactInput = document.getElementById('inst-reg-contact-name');
    const instNameInput = document.getElementById('inst-reg-institute-name');
    const emailInput = document.getElementById('inst-reg-email');
    const mobileInput = document.getElementById('inst-reg-mobile');
    const areaSelect = document.getElementById('inst-reg-area');
    const categorySelect = document.getElementById('inst-reg-category');
    const passInput = document.getElementById('inst-reg-password');
    const confirmInput = document.getElementById('inst-reg-confirm');
    const feedbackBox = document.getElementById('institute-register-feedback');
    const dashboardPreview = document.getElementById('institute-reg-demo-dashboard');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      let valid = true;

      const contactVal = (contactInput.value || '').trim();
      const instNameVal = (instNameInput.value || '').trim();
      const emailVal = (emailInput.value || '').trim();
      const mobileVal = (mobileInput.value || '').trim().replace(/\s+/g, '');
      const areaVal = areaSelect.value || '';
      const catVal = categorySelect.value || '';
      const passVal = passInput.value || '';
      const confirmVal = confirmInput.value || '';

      if (contactVal.length < 2) {
        valid = setFieldError(contactInput, 'inst-reg-contact-name-error', 'Please enter the contact person\'s full name.') && valid;
      } else {
        setFieldError(contactInput, 'inst-reg-contact-name-error', '');
      }

      if (instNameVal.length < 3) {
        valid = setFieldError(instNameInput, 'inst-reg-institute-name-error', 'Please enter the College, School, or Institute name.') && valid;
      } else {
        setFieldError(instNameInput, 'inst-reg-institute-name-error', '');
      }

      if (!EMAIL_REGEX.test(emailVal)) {
        valid = setFieldError(emailInput, 'inst-reg-email-error', 'Please enter a valid official email address.') && valid;
      } else {
        setFieldError(emailInput, 'inst-reg-email-error', '');
      }

      if (!MOBILE_REGEX.test(mobileVal)) {
        valid = setFieldError(mobileInput, 'inst-reg-mobile-error', 'Please enter a valid 10-digit contact mobile number.') && valid;
      } else {
        setFieldError(mobileInput, 'inst-reg-mobile-error', '');
      }

      if (!areaVal) {
        valid = setFieldError(areaSelect, 'inst-reg-area-error', 'Please select your Ahmedabad campus/centre locality.') && valid;
      } else {
        setFieldError(areaSelect, 'inst-reg-area-error', '');
      }

      if (!catVal) {
        valid = setFieldError(categorySelect, 'inst-reg-category-error', 'Please select the primary stream / institution category.') && valid;
      } else {
        setFieldError(categorySelect, 'inst-reg-category-error', '');
      }

      if (passVal.length < 8) {
        valid = setFieldError(passInput, 'inst-reg-password-error', 'Password must be at least 8 characters long.') && valid;
      } else {
        setFieldError(passInput, 'inst-reg-password-error', '');
      }

      if (!confirmVal || confirmVal !== passVal) {
        valid = setFieldError(confirmInput, 'inst-reg-confirm-error', 'Passwords do not match. Please confirm your password.') && valid;
      } else {
        setFieldError(confirmInput, 'inst-reg-confirm-error', '');
      }

      if (!valid) {
        if (feedbackBox) {
          feedbackBox.className = 'form-feedback-box form-feedback-box--error is-visible';
          feedbackBox.textContent = 'Please resolve the highlighted validation errors to preview institutional onboarding.';
        }
        return;
      }

      // Clear passwords immediately; never store credentials
      passInput.value = '';
      confirmInput.value = '';

      if (feedbackBox) {
        feedbackBox.className = 'form-feedback-box form-feedback-box--success is-visible';
        feedbackBox.textContent =
          'Prototype Demonstration: Institutional registration preview completed for "' +
          instNameVal + '" (' + catVal + ' • ' + areaVal + '). ' +
          'No database record or live account was created in this frontend-only prototype.';
      }

      if (dashboardPreview) {
        const instEl = dashboardPreview.querySelector('[data-demo-inst-name]');
        const areaEl = dashboardPreview.querySelector('[data-demo-inst-area]');
        const streamEl = dashboardPreview.querySelector('[data-demo-inst-stream]');
        const previewLink = dashboardPreview.querySelector('[data-demo-inst-preview-link]');
        if (instEl) instEl.textContent = instNameVal;
        if (areaEl) areaEl.textContent = areaVal;
        if (streamEl) streamEl.textContent = catVal;
        if (previewLink) {
          previewLink.href =
            'index.html?area=' + encodeURIComponent(areaVal) +
            '&stream=' + encodeURIComponent(catVal) +
            '#discovery-section';
        }
        dashboardPreview.hidden = false;
        dashboardPreview.classList.add('is-visible');
        dashboardPreview.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Forgot Password Demonstration Modal (Both Login Flows)
  // ---------------------------------------------------------------------------
  function initForgotPasswordDemo() {
    const openBtns = document.querySelectorAll('[data-open-forgot-modal]');
    const modalBackdrop = document.getElementById('forgot-password-modal');
    const closeBtn = document.getElementById('forgot-modal-close');
    const form = document.getElementById('forgot-password-demo-form');
    const input = document.getElementById('forgot-demo-identifier');
    const feedback = document.getElementById('forgot-demo-feedback');

    if (!modalBackdrop || openBtns.length === 0) return;

    function openModal() {
      if (feedback) {
        feedback.className = 'form-feedback-box';
        feedback.textContent = '';
      }
      setFieldError(input, 'forgot-demo-identifier-error', '');
      modalBackdrop.hidden = false;
      modalBackdrop.classList.add('is-open');
      modalBackdrop.setAttribute('aria-hidden', 'false');
      if (input) input.focus();
    }

    function closeModal() {
      modalBackdrop.classList.remove('is-open');
      modalBackdrop.hidden = true;
      modalBackdrop.setAttribute('aria-hidden', 'true');
    }

    openBtns.forEach(function (btn) {
      btn.addEventListener('click', openModal);
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', closeModal);
    }

    modalBackdrop.addEventListener('click', function (e) {
      if (e.target === modalBackdrop) closeModal();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modalBackdrop.classList.contains('is-open')) {
        closeModal();
      }
    });

    if (form && input && feedback) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const val = (input.value || '').trim();
        if (!val || !isEmailOrMobileValid(val)) {
          setFieldError(
            input,
            'forgot-demo-identifier-error',
            'Please enter a valid email address or 10-digit mobile number.'
          );
          return;
        }
        setFieldError(input, 'forgot-demo-identifier-error', '');
        feedback.className = 'form-feedback-box form-feedback-box--success is-visible';
        feedback.textContent =
          'Prototype Demonstration Only: A password reset workflow was simulated for "' +
          val +
          '". Because this is a frontend-only prototype with no backend server, no real email or SMS was dispatched.';
      });
    }
  }

  function initAuthFlows() {
    populateAreaSelectDropdowns();
    initPasswordToggles();
    initStudentLoginForm();
    initStudentRegisterForm();
    initInstituteLoginForm();
    initInstituteRegisterForm();
    initForgotPasswordDemo();
  }

  global.ONBORD_AUTH = {
    init: initAuthFlows
  };
})(window);
