/**
 * ONBORDS 2.0 — Accessible Password Visibility Toggle (public/js/password-toggle.js)
 * Automatically attaches an eye / eye-off button to every password field on the page.
 * Preserves input value & selection, never submits forms, and works on desktop & mobile.
 */
(function (global) {
  'use strict';

  const EYE_OPEN_SVG =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/>' +
    '<circle cx="12" cy="12" r="3"/>' +
    '</svg>';

  const EYE_OFF_SVG =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.77 21.77 0 0 1 5.06-5.94"/>' +
    '<path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 7 11 7a21.8 21.8 0 0 1-2.16 3.19"/>' +
    '<path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/>' +
    '<line x1="1" y1="1" x2="23" y2="23"/>' +
    '</svg>';

  function bindToggle(input, btn) {
    if (btn.dataset.onbordsToggleBound === '1') return;
    btn.dataset.onbordsToggleBound = '1';
    btn.setAttribute('type', 'button');
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', 'Show password');
    btn.setAttribute('title', 'Show password');
    btn.innerHTML = EYE_OPEN_SVG;

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      const posStart = input.selectionStart;
      const posEnd = input.selectionEnd;
      const willShow = input.type === 'password';
      input.type = willShow ? 'text' : 'password';
      btn.setAttribute('aria-pressed', willShow ? 'true' : 'false');
      btn.setAttribute('aria-label', willShow ? 'Hide password' : 'Show password');
      btn.setAttribute('title', willShow ? 'Hide password' : 'Show password');
      btn.innerHTML = willShow ? EYE_OFF_SVG : EYE_OPEN_SVG;
      try {
        input.focus({ preventScroll: true });
        if (posStart !== null && posEnd !== null) {
          input.setSelectionRange(posStart, posEnd);
        }
      } catch (_err) {}
    });
  }

  function enhancePasswordInputs(root) {
    const scope = root || global.document;
    const inputs = scope.querySelectorAll('input[type="password"]');
    inputs.forEach(function (input) {
      if (input.dataset.onbordsPwEnhanced === '1') return;
      input.dataset.onbordsPwEnhanced = '1';

      let wrap = input.closest('.password-wrap');
      if (!wrap) {
        wrap = global.document.createElement('div');
        wrap.className = 'password-wrap';
        input.parentNode.insertBefore(wrap, input);
        wrap.appendChild(input);
      }

      let btn = wrap.querySelector('.password-toggle');
      if (!btn && input.id) {
        btn = scope.querySelector('[data-toggle-password="' + input.id + '"]');
      }
      if (!btn) {
        btn = global.document.createElement('button');
        btn.type = 'button';
        btn.className = 'password-toggle';
        wrap.appendChild(btn);
      }
      bindToggle(input, btn);
    });
  }

  global.ONBORDS_PW_TOGGLE = { enhance: enhancePasswordInputs };

  if (global.document.readyState === 'loading') {
    global.document.addEventListener('DOMContentLoaded', function () {
      enhancePasswordInputs(global.document);
    });
  } else {
    enhancePasswordInputs(global.document);
  }
})(window);
