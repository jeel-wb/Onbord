/**
 * ONBORDS 2.0 — Frontend REST API & CSRF Client (public/js/api.js)
 */
(function (global) {
  'use strict';

  let cachedCsrf = null;

  function getCookie(name) {
    const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return match ? decodeURIComponent(match[1]) : null;
  }

  async function ensureCsrf() {
    const fromCookie = getCookie('onbords_csrf');
    if (fromCookie) {
      cachedCsrf = fromCookie;
      return cachedCsrf;
    }
    if (cachedCsrf) return cachedCsrf;
    const res = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
    const data = await res.json();
    cachedCsrf = data.csrfToken;
    return cachedCsrf;
  }

  async function request(url, opts = {}) {
    const method = (opts.method || 'GET').toUpperCase();
    const headers = Object.assign({}, opts.headers || {});
    const fetchOpts = {
      method,
      credentials: 'same-origin',
      headers
    };

    if (method !== 'GET' && method !== 'HEAD') {
      const token = await ensureCsrf();
      headers['x-csrf-token'] = token;
      if (opts.body && !(opts.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
        fetchOpts.body = JSON.stringify(opts.body);
      } else if (opts.body instanceof FormData) {
        fetchOpts.body = opts.body;
      }
    }

    const res = await fetch(url, fetchOpts);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(json.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = json;
      throw err;
    }
    if (json.csrfToken) cachedCsrf = json.csrfToken;
    return json;
  }

  global.ONBORDS_API = {
    get: (url) => request(url, { method: 'GET' }),
    post: (url, body) => request(url, { method: 'POST', body }),
    put: (url, body) => request(url, { method: 'PUT', body }),
    patch: (url, body) => request(url, { method: 'PATCH', body }),
    del: (url) => request(url, { method: 'DELETE' }),
    ensureCsrf
  };
})(window);
