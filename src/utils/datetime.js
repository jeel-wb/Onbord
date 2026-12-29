const { APP_TIMEZONE } = require('../config/app');

/**
 * Formats a UTC ISO-8601 timestamp strictly in Asia/Kolkata (IST)
 * Prevents glued date strings (e.g., Tue, Dec 224:00 PM) and UTC/IST shift bugs.
 */
function formatEventSlotIST(utcIso) {
  if (!utcIso) return '';
  const d = new Date(utcIso);
  if (Number.isNaN(d.getTime())) return '';
  const date = new Intl.DateTimeFormat('en-IN', {
    timeZone: APP_TIMEZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  }).format(d);
  const time = new Intl.DateTimeFormat('en-IN', {
    timeZone: APP_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(d);
  return `${date} • ${time.toUpperCase()} IST`;
}

function formatDateIST(utcIso) {
  if (!utcIso) return '';
  const d = new Date(utcIso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: APP_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(d);
}

/**
 * Validates and normalizes KidzCamp/ONBOARDS listing pricing & duration hygiene.
 * Enforces price_inr = 0 when is_free = 1 (bans ₹1 free placeholders) and positive duration_minutes.
 */
function sanitizeListingEconomics(payload = {}) {
  const isFree = payload.is_free === true || Number(payload.is_free) === 1 ? 1 : 0;
  let priceInr = Math.max(0, Math.round(Number(payload.price_inr || 0)));
  if (isFree === 1 || priceInr === 1) {
    priceInr = 0;
  }
  const durationMinutes = Math.max(15, Math.round(Number(payload.duration_minutes || 90)));
  return {
    is_free: isFree || (priceInr === 0 ? 1 : 0),
    price_inr: priceInr,
    duration_minutes: durationMinutes
  };
}

module.exports = {
  formatEventSlotIST,
  formatDateIST,
  sanitizeListingEconomics
};
