const { all } = require('../db/database');

const OUT_OF_CITY_KEYWORDS = [
  'gandhinagar', 'gift city', 'surat', 'vadodara', 'baroda', 'rajkot',
  'mumbai', 'pune', 'delhi', 'bengaluru', 'bangalore', 'jaipur', 'udaipur', 'anand', 'mehsana'
];

const ALIAS_MAP = {
  'cg road': 'cg-road',
  'c.g. road': 'cg-road',
  'c g road': 'cg-road',
  'sg highway': 'sg-highway',
  's.g. highway': 'sg-highway',
  's g highway': 'sg-highway',
  'south bopal': 'south-bopal',
  'sobo': 'south-bopal',
  'science city': 'science-city',
  'prahlad nagar': 'prahladnagar',
  'navrang pura': 'navrangpura',
  'sp ring road': 'bopal'
};

/**
 * Normalizes a messy Ahmedabad area string to one of the 66 canonical locality_id values.
 * Drops/flags Gandhinagar and out-of-city areas cleanly.
 */
async function normalizeAhmedabadLocality(rawArea) {
  const cleaned = String(rawArea || '').trim().toLowerCase();
  if (!cleaned) return { status: 'missing', locality_id: null };

  for (const blocked of OUT_OF_CITY_KEYWORDS) {
    if (cleaned.includes(blocked)) {
      return { status: 'out_of_city', locality_id: null, blockedCity: blocked };
    }
  }

  const rows = await all('SELECT id, name FROM localities');
  const byId = new Map(rows.map((r) => [r.id.toLowerCase(), r]));
  const byName = new Map(rows.map((r) => [r.name.toLowerCase(), r]));

  if (byId.has(cleaned)) return { status: 'matched', locality_id: byId.get(cleaned).id };
  if (byName.has(cleaned)) return { status: 'matched', locality_id: byName.get(cleaned).id };

  for (const [alias, targetId] of Object.entries(ALIAS_MAP)) {
    if (cleaned.includes(alias) && byId.has(targetId)) {
      return { status: 'matched', locality_id: targetId };
    }
  }

  for (const row of rows) {
    const n = row.name.toLowerCase();
    if (cleaned.includes(n) || n.includes(cleaned)) {
      return { status: 'matched', locality_id: row.id };
    }
  }

  return { status: 'unmapped_review', locality_id: null };
}

module.exports = {
  normalizeAhmedabadLocality,
  OUT_OF_CITY_KEYWORDS
};
