// Single-city & timezone source of truth for ONBOARDS (Ahmedabad Only)
const APP_CITY = 'Ahmedabad';
const APP_TIMEZONE = 'Asia/Kolkata';

// Shared SQL guard appended to EVERY public listing endpoint
const PUBLIC_LISTING_GUARD = "l.moderation_status = 'approved' AND COALESCE(l.is_test_listing, 0) = 0";

const KIDS_PILLARS = [
  { slug: 'workshops', label: 'Workshops', kind: 'workshop', desc: 'Hands-on weekend creative, science, and maker workshops across Ahmedabad.' },
  { slug: 'playzones', label: 'Playzones', kind: 'playzone', desc: 'Verified indoor soft-play arenas, trampoline parks, and STEM playzones.' },
  { slug: 'mini-programs', label: 'Mini Programs', kind: 'mini_program', desc: 'Short 2-to-6 session discovery programs designed for busy school weeks.' },
  { slug: 'camps', label: 'Summer & Winter Camps', kind: 'camp', desc: 'Curated seasonal day camps with verified supervision and structured activities.' },
  { slug: 'sports-fitness', label: 'Sports & Fitness', kind: 'sports', desc: 'Swimming, skating, football, gymnastics, and movement clubs by locality.' },
  { slug: 'extra-curricular', label: 'Extra-Curricular', kind: 'extra_curricular', desc: 'Music, dance, theatre, chess, and public speaking batches near home.' },
  { slug: 'art-craft', label: 'Art & Craft', kind: 'art_craft', desc: 'Pottery, sketching, watercolour, and tactile craft studios for young makers.' },
  { slug: 'stem-robotics', label: 'STEM & Robotics', kind: 'stem_robotics', desc: 'Coding, LEGO robotics, electronics, and curiosity labs in Ahmedabad.' }
];

const AGE_BUCKETS = [
  { id: 'toddler', label: 'Toddler Safe', range: '12m–3y', minMonths: 12, maxMonths: 36 },
  { id: 'play-learn', label: 'Play & Learn', range: '3–5y', minMonths: 36, maxMonths: 60 },
  { id: 'curious-minds', label: 'Curious Minds', range: '5–8y', minMonths: 60, maxMonths: 96 },
  { id: 'skill-builder', label: 'Skill Builder', range: '8–12y', minMonths: 96, maxMonths: 144 },
  { id: 'teen', label: 'Teen Experiences', range: '12–16y', minMonths: 144, maxMonths: 192 }
];

const BIRTHDAY_PARTY_TYPES = [
  'Playzone', 'Trampoline Park', 'Art & Craft', 'Science', 'Robotics',
  'Farm/Nature', 'Museums', 'Movie', 'Sports', 'Other'
];

const BIRTHDAY_BUDGET_BANDS = [
  'Under ₹10k', '₹10k–₹20k', '₹20k–₹35k', '₹35k–₹50k', '₹50k+', 'Not sure'
];

module.exports = {
  APP_CITY,
  APP_TIMEZONE,
  PUBLIC_LISTING_GUARD,
  KIDS_PILLARS,
  AGE_BUCKETS,
  BIRTHDAY_PARTY_TYPES,
  BIRTHDAY_BUDGET_BANDS
};
