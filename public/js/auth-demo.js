/**
 * ONBORDS 2.0 — Real Backend Auth Handler (public/js/auth-demo.js)
 * Connects student-login, student-register, institute-login, institute-register,
 * and OTP-based Forgot / Reset Password modals to /api/auth/* endpoints.
 */
(function (global) {
  'use strict';

  const doc = global.document;

  function showFeedback(el, msg, isErr) {
    if (!el) return;
    el.textContent = msg;
    el.className = 'form-feedback-box ' + (isErr ? 'form-feedback-box--error' : 'form-feedback-box--success') + ' is-visible';
  }

  function populateAreas() {
    if (!global.ONBORDS_API) return;
    const selects = doc.querySelectorAll('[data-populate-ahmedabad-areas]');
    if (!selects.length) return;
    global.ONBORDS_API.get('/api/localities').then(function (res) {
      const locs = res.localities || [];
      selects.forEach(function (sel) {
        sel.innerHTML = '';
        locs.forEach(function (l) {
          const opt = doc.createElement('option');
          opt.value = l.name;
          opt.textContent = l.name + ' (' + l.zone + ')';
          sel.appendChild(opt);
        });
      });
    }).catch(function () {});
  }

  function initForgotPasswordModal() {
    const modal = doc.getElementById('forgot-password-modal');
    const openBtns = doc.querySelectorAll('[data-open-forgot-modal], #forgot-password-trigger');
    const closeBtn = doc.getElementById('forgot-modal-close');
    const form = doc.getElementById('forgot-password-demo-form');
    const resetForm = doc.getElementById('reset-password-otp-form');

    openBtns.forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        if (modal) {
          modal.hidden = false;
          modal.classList.add('is-open');
          if (global.ONBORDS_PW_TOGGLE) global.ONBORDS_PW_TOGGLE.enhance(modal);
        }
      });
    });
    if (closeBtn && modal) {
      closeBtn.addEventListener('click', function () {
        modal.classList.remove('is-open');
        modal.hidden = true;
      });
    }
    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        const email = doc.getElementById('forgot-demo-identifier')?.value.trim() || '';
        const role = form.getAttribute('data-role') || 'student';
        const fb = doc.getElementById('forgot-demo-feedback');
        try {
          const res = await global.ONBORDS_API.post('/api/auth/forgot-password', { email, role });
          showFeedback(fb, res.message, false);
          if (resetForm) {
            resetForm.hidden = false;
            const resetEmail = doc.getElementById('reset-otp-email');
            if (resetEmail) resetEmail.value = email;
            if (global.ONBORDS_PW_TOGGLE) global.ONBORDS_PW_TOGGLE.enhance(resetForm);
          }
        } catch (err) {
          showFeedback(fb, err.message, true);
        }
      });
    }
    if (resetForm) {
      resetForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const email = doc.getElementById('reset-otp-email')?.value.trim() || '';
        const otp = doc.getElementById('reset-otp-code')?.value.trim() || '';
        const newPassword = doc.getElementById('reset-new-password')?.value || '';
        const confirmPassword = doc.getElementById('reset-confirm-password')?.value || '';
        const role = resetForm.getAttribute('data-role') || 'student';
        const fb = doc.getElementById('reset-otp-feedback');

        if (newPassword !== confirmPassword) {
          return showFeedback(fb, 'Passwords do not match.', true);
        }
        try {
          const res = await global.ONBORDS_API.post('/api/auth/reset-password', { email, role, otp, newPassword });
          showFeedback(fb, res.message, false);
          setTimeout(function () {
            if (modal) { modal.classList.remove('is-open'); modal.hidden = true; }
          }, 1500);
        } catch (err) {
          showFeedback(fb, err.message, true);
        }
      });
    }
  }

  function initForms() {
    const stLogin = doc.getElementById('student-login-form');
    if (stLogin) {
      stLogin.addEventListener('submit', async function (e) {
        e.preventDefault();
        const fb = doc.getElementById('student-login-feedback');
        try {
          await global.ONBORDS_API.post('/api/auth/login', {
            email: doc.getElementById('student-login-identifier').value.trim(),
            password: doc.getElementById('student-login-password').value,
            expectedRole: 'student'
          });
          showFeedback(fb, 'Signed in! Redirecting...', false);
          setTimeout(function () {
            global.location.href = 'student-dashboard.html';
          }, 400);
        } catch (err) {
          showFeedback(fb, err.message, true);
        }
      });
    }

    const stReg = doc.getElementById('student-register-form');
    if (stReg) {
      stReg.addEventListener('submit', async function (e) {
        e.preventDefault();
        const fb = doc.getElementById('student-register-feedback');
        const pw = doc.getElementById('student-reg-password').value;
        const cf = doc.getElementById('student-reg-confirm').value;
        if (pw !== cf) return showFeedback(fb, 'Passwords do not match.', true);

        try {
          const res = await global.ONBORDS_API.post('/api/auth/register', {
            role: 'student',
            name: doc.getElementById('student-reg-name').value.trim(),
            gradeOrStage: doc.getElementById('student-reg-role').value,
            email: doc.getElementById('student-reg-email').value.trim(),
            phone: doc.getElementById('student-reg-mobile').value.trim(),
            preferredLocality: doc.getElementById('student-reg-area').value,
            password: pw
          });
          const msg = res.otpSent
            ? 'Account created! A 6-digit verification code was sent to your email. Redirecting...'
            : 'Account created! Redirecting to Student Portal...';
          showFeedback(fb, msg, false);
          setTimeout(function () { global.location.href = 'student-dashboard.html'; }, 600);
        } catch (err) {
          showFeedback(fb, err.message, true);
        }
      });
    }

    const instLogin = doc.getElementById('institute-login-form');
    if (instLogin) {
      instLogin.addEventListener('submit', async function (e) {
        e.preventDefault();
        const fb = doc.getElementById('institute-login-feedback');
        try {
          await global.ONBORDS_API.post('/api/auth/login', {
            email: doc.getElementById('institute-login-identifier').value.trim(),
            password: doc.getElementById('institute-login-password').value,
            expectedRole: 'institute'
          });
          showFeedback(fb, 'Signed in! Redirecting...', false);
          setTimeout(function () {
            global.location.href = 'institute-dashboard.html';
          }, 400);
        } catch (err) {
          showFeedback(fb, err.message, true);
        }
      });
    }

    const instReg = doc.getElementById('institute-register-form');
    if (instReg) {
      instReg.addEventListener('submit', async function (e) {
        e.preventDefault();
        const fb = doc.getElementById('institute-register-feedback');
        const pw = doc.getElementById('inst-reg-password').value;
        const cf = doc.getElementById('inst-reg-confirm').value;
        if (pw !== cf) return showFeedback(fb, 'Passwords do not match.', true);

        try {
          const res = await global.ONBORDS_API.post('/api/auth/register', {
            role: 'institute',
            name: doc.getElementById('inst-reg-contact-name').value.trim(),
            instituteName: doc.getElementById('inst-reg-institute-name').value.trim(),
            email: doc.getElementById('inst-reg-email').value.trim(),
            phone: doc.getElementById('inst-reg-mobile').value.trim(),
            locality: doc.getElementById('inst-reg-area').value,
            password: pw
          });
          const msg = res.otpSent
            ? 'Institute registered! A 6-digit verification code was sent to your email. Redirecting...'
            : 'Institute registered! Redirecting to Institute Dashboard...';
          showFeedback(fb, msg, false);
          setTimeout(function () { global.location.href = 'institute-dashboard.html'; }, 600);
        } catch (err) {
          showFeedback(fb, err.message, true);
        }
      });
    }
  }

  doc.addEventListener('DOMContentLoaded', function () {
    populateAreas();
    initForgotPasswordModal();
    initForms();
    if (global.ONBORDS_PW_TOGGLE) global.ONBORDS_PW_TOGGLE.enhance(doc);
  });
})(window);
