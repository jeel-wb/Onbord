/**
 * ONBOARDS — Privacy-by-Design Opt-In Discovery Analytics (public/js/privacy-analytics.js)
 * Default OFF. Never records guests, minors, age-unknown accounts, or opted-out users.
 * Allowlisted public discovery routes ONLY. Strips all inputs, query params, and PII.
 */
(function (global) {
  'use strict';
  if (global.__ONBOARDS_PRIVACY_ANALYTICS__) return;
  global.__ONBOARDS_PRIVACY_ANALYTICS__ = true;

  function detectRouteGroup() {
    const p = (global.location.pathname || '/').toLowerCase();
    if (p === '/' || p.endsWith('/index.html')) return 'home';
    if (p.endsWith('/category.html') || p === '/category') return 'category';
    if (p.endsWith('/institutes.html') || p === '/institutes') return 'institutes';
    if (p.endsWith('/listing-details.html')) return 'listing_detail';
    if (p.endsWith('/about.html')) return 'about';
    return null; // Deny-by-default for auth, dashboards, admin, checkout, etc.
  }

  function getDeviceClass() {
    const w = global.innerWidth || 1024;
    if (w < 640) return 'mobile';
    if (w < 1024) return 'tablet';
    return 'desktop';
  }

  async function init() {
    const routeGroup = detectRouteGroup();
    if (!routeGroup || !global.ONBORDS_API) return;

    let me;
    try {
      me = await global.ONBORDS_API.get('/api/auth/me');
    } catch {
      return;
    }
    const user = me && me.user;
    if (!user || user.ageGroup !== 'adult' || user.analyticsOptIn !== true) {
      return; // Strict deny-by-default
    }

    const startTs = Date.now();
    const events = [{ t: 0, type: 'pageview', routeGroup, target: routeGroup }];
    let maxScroll = 0;
    let flushed = false;

    const record = (type, target, extra) => {
      if (events.length >= 40) return;
      events.push({
        t: Date.now() - startTs,
        type,
        routeGroup,
        target: String(target || '').slice(0, 48),
        ...(extra || {})
      });
    };

    global.addEventListener(
      'scroll',
      () => {
        const docH = Math.max(1, document.documentElement.scrollHeight - global.innerHeight);
        const pct = Math.min(100, Math.round((global.scrollY / docH) * 100));
        if (pct >= maxScroll + 25) {
          maxScroll = pct;
          record('scroll_depth', routeGroup, { scrollPct: pct });
        }
      },
      { passive: true }
    );

    document.addEventListener('click', (e) => {
      const el = e.target && e.target.closest ? e.target.closest('a, button') : null;
      if (!el) return;
      // Never capture text inside forms or inputs
      if (el.closest('form') || el.matches('input, textarea, select')) return;
      const tag = el.getAttribute('data-analytics-label') || el.getAttribute('aria-label') || el.tagName.toLowerCase();
      record('cta_click', tag);
    });

    const flush = () => {
      if (flushed || events.length === 0) return;
      flushed = true;
      global.ONBORDS_API.post('/api/analytics/collect', {
        routeGroup,
        deviceClass: getDeviceClass(),
        durationMs: Date.now() - startTs,
        funnelStage: routeGroup,
        events
      }).catch(() => {});
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
    });
    global.addEventListener('pagehide', flush);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
