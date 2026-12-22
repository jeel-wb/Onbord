/**
 * ONBOARDS — Real-Time SSE Client (public/js/realtime-client.js)
 * Connects authenticated dashboards to /api/events/stream with automatic
 * exponential backoff reconnection and optional fallback polling.
 */
(function (global) {
  'use strict';

  function connect(options) {
    const onEvent = options && typeof options.onEvent === 'function' ? options.onEvent : () => {};
    const onStatus = options && typeof options.onStatus === 'function' ? options.onStatus : () => {};
    const fallbackPoll = options && typeof options.fallbackPoll === 'function' ? options.fallbackPoll : null;
    const pollIntervalMs = (options && options.pollIntervalMs) || 30000;

    let es = null;
    let retryDelay = 1500;
    let closed = false;
    let retryTimer = null;
    let pollTimer = null;

    function startPollingFallback() {
      if (!fallbackPoll || pollTimer) return;
      pollTimer = setInterval(() => {
        if (!closed) fallbackPoll();
      }, pollIntervalMs);
    }

    function stopPollingFallback() {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    }

    function openStream() {
      if (closed || typeof global.EventSource === 'undefined') {
        startPollingFallback();
        return;
      }

      try {
        es = new global.EventSource('/api/events/stream', { withCredentials: true });
      } catch (_e) {
        onStatus('reconnecting');
        startPollingFallback();
        return;
      }

      es.addEventListener('connected', (ev) => {
        retryDelay = 1500;
        stopPollingFallback();
        onStatus('connected');
        try {
          onEvent('connected', JSON.parse(ev.data || '{}'));
        } catch (_e) {}
      });

      const eventNames = [
        'booking.created',
        'booking.updated',
        'listing.created',
        'listing.updated',
        'user.registered',
        'user.updated',
        'profile.updated',
        'audit.created',
        'enquiry.created'
      ];

      eventNames.forEach((evtName) => {
        es.addEventListener(evtName, (ev) => {
          try {
            onEvent(evtName, JSON.parse(ev.data || '{}'));
          } catch (_e) {
            onEvent(evtName, {});
          }
        });
      });

      es.onerror = () => {
        if (closed) return;
        onStatus('reconnecting');
        try { es.close(); } catch (_e) {}
        startPollingFallback();
        clearTimeout(retryTimer);
        retryTimer = setTimeout(() => {
          retryDelay = Math.min(retryDelay * 1.8, 15000);
          openStream();
        }, retryDelay);
      };
    }

    openStream();

    return {
      close() {
        closed = true;
        clearTimeout(retryTimer);
        stopPollingFallback();
        try { es && es.close(); } catch (_e) {}
      }
    };
  }

  global.ONBOARDS_REALTIME = { connect };
})(window);
