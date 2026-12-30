const { isPostgres, all, get, run } = require('./database');

async function addColumnIfMissing(table, col, defSql) {
  if (isPostgres) {
    await run(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${col} ${defSql}`);
    return;
  }
  const cols = await all(`PRAGMA table_info(${table})`);
  if (!cols.some((c) => c.name === col)) {
    await run(`ALTER TABLE ${table} ADD COLUMN ${col} ${defSql}`);
  }
}

async function runKidzCampMigrations() {
  // 1. Additive columns on listings (backward-compatible defaults)
  const listingCols = [
    ['vertical', "TEXT NOT NULL DEFAULT 'education'"],
    ['listing_kind', "TEXT NOT NULL DEFAULT 'course'"],
    ['slug', 'TEXT'],
    ['min_age_months', 'INTEGER DEFAULT 60'],
    ['max_age_months', 'INTEGER DEFAULT 216'],
    ['duration_minutes', 'INTEGER DEFAULT 90'],
    ['is_free', 'INTEGER NOT NULL DEFAULT 0'],
    ['is_weekend_only', 'INTEGER NOT NULL DEFAULT 0'],
    ['accepts_birthdays', 'INTEGER NOT NULL DEFAULT 0'],
    ['highlights_json', 'TEXT'],
    ['food_included', 'INTEGER NOT NULL DEFAULT 0'],
    ['materials_included', 'INTEGER NOT NULL DEFAULT 0'],
    ['refund_policy_text', 'TEXT'],
    ['is_featured', 'INTEGER NOT NULL DEFAULT 0'],
    ['is_test_listing', 'INTEGER NOT NULL DEFAULT 0'],
    ['moderation_status', "TEXT NOT NULL DEFAULT 'approved'"],
    ['starts_at_utc', 'TEXT'],
    ['ends_at_utc', 'TEXT'],
    ['timezone', "TEXT NOT NULL DEFAULT 'Asia/Kolkata'"]
  ];
  for (const [col, defSql] of listingCols) {
    await addColumnIfMissing('listings', col, defSql);
  }

  // 2. Additive columns on batches
  const batchCols = [
    ['variant_name', 'TEXT'],
    ['batch_label', 'TEXT'],
    ['price_inr', 'INTEGER DEFAULT 0'],
    ['seats_booked', 'INTEGER NOT NULL DEFAULT 0'],
    ['slot_start_utc', 'TEXT'],
    ['slot_end_utc', 'TEXT']
  ];
  for (const [col, defSql] of batchCols) {
    await addColumnIfMissing('batches', col, defSql);
  }

  // 3. Additive columns on users, bookings, institute_profiles
  await addColumnIfMissing('users', 'is_parent', 'INTEGER NOT NULL DEFAULT 0');
  await addColumnIfMissing('bookings', 'child_profile_id', 'INTEGER');
  await addColumnIfMissing('bookings', 'variant_id', 'INTEGER');
  await addColumnIfMissing('institute_profiles', 'vendor_type', "TEXT DEFAULT 'coaching_institute'");
  await addColumnIfMissing('institute_profiles', 'instagram_handle', 'TEXT');
  await addColumnIfMissing('institute_profiles', 'safety_checked', 'INTEGER NOT NULL DEFAULT 0');
  await addColumnIfMissing('institute_profiles', 'asset_consent_at', 'TEXT');

  // 4. Create 8 new KidzCamp tables (PostgreSQL & SQLite compatible)
  const pkCol = isPostgres ? 'SERIAL PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
  const nowDef = isPostgres ? 'CURRENT_TIMESTAMP' : "(datetime('now'))";
  const tsType = isPostgres ? 'TIMESTAMP' : 'TEXT';

  await run(`
    CREATE TABLE IF NOT EXISTS child_profiles (
      id ${pkCol},
      parent_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      dob TEXT NOT NULL,
      interests_json TEXT DEFAULT '[]',
      created_at ${tsType} NOT NULL DEFAULT ${nowDef}
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS birthday_inquiries (
      id ${pkCol},
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      contact_name TEXT NOT NULL,
      contact_phone TEXT NOT NULL,
      contact_email TEXT NOT NULL,
      child_dob TEXT NOT NULL,
      preferred_date TEXT NOT NULL,
      backup_date TEXT,
      locality_id TEXT REFERENCES localities(id) ON DELETE SET NULL,
      guest_count INTEGER NOT NULL DEFAULT 20,
      party_types_json TEXT NOT NULL DEFAULT '[]',
      budget_band TEXT NOT NULL,
      venue_listing_id TEXT REFERENCES listings(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'submitted',
      assigned_notes TEXT,
      created_at ${tsType} NOT NULL DEFAULT ${nowDef}
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS qr_passes (
      id ${pkCol},
      booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      child_profile_id INTEGER REFERENCES child_profiles(id) ON DELETE SET NULL,
      pass_token_hash TEXT NOT NULL UNIQUE,
      pass_code TEXT NOT NULL,
      checked_in_at TEXT,
      picked_up_at TEXT,
      verified_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at ${tsType} NOT NULL DEFAULT ${nowDef}
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS event_tags (
      id ${pkCol},
      slug TEXT NOT NULL UNIQUE,
      label TEXT NOT NULL
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS listing_tag_map (
      listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
      tag_id INTEGER NOT NULL REFERENCES event_tags(id) ON DELETE CASCADE,
      PRIMARY KEY (listing_id, tag_id)
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS vendor_verifications (
      id ${pkCol},
      institute_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      vendor_type TEXT NOT NULL DEFAULT 'kids_activity_provider',
      venue_verified INTEGER NOT NULL DEFAULT 0,
      safety_checked INTEGER NOT NULL DEFAULT 0,
      asset_consent_at TEXT,
      removal_requested_at TEXT,
      removal_reason TEXT,
      approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at ${tsType} NOT NULL DEFAULT ${nowDef}
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS blog_posts (
      id ${pkCol},
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      excerpt TEXT,
      body_md TEXT NOT NULL,
      cover_image TEXT NOT NULL,
      view_count INTEGER NOT NULL DEFAULT 0,
      published_at ${tsType} NOT NULL DEFAULT ${nowDef},
      is_published INTEGER NOT NULL DEFAULT 1
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS season_configs (
      slug TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      description TEXT,
      is_active_in_nav INTEGER NOT NULL DEFAULT 1,
      starts_at TEXT,
      ends_at TEXT
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS out_of_city_waitlist (
      id ${pkCol},
      email TEXT NOT NULL,
      phone TEXT,
      city_text TEXT NOT NULL,
      role_type TEXT NOT NULL DEFAULT 'vendor',
      created_at ${tsType} NOT NULL DEFAULT ${nowDef}
    )
  `);

  await run('CREATE INDEX IF NOT EXISTS idx_listings_vertical_mod ON listings(vertical, moderation_status, is_test_listing)');
  await run('CREATE INDEX IF NOT EXISTS idx_child_parent ON child_profiles(parent_user_id)');
  await run('CREATE INDEX IF NOT EXISTS idx_bday_user ON birthday_inquiries(user_id)');
  await run('CREATE INDEX IF NOT EXISTS idx_qr_booking ON qr_passes(booking_id)');
}

async function seedKidzCampData() {
  // Ensure tags exist
  const tags = [
    ['weekend', 'Weekend'],
    ['free', 'Free'],
    ['screen-free', 'Screen-Free'],
    ['food-included', 'Food Included'],
    ['stem', 'STEM'],
    ['soft-play', 'Soft Play'],
    ['toddler-safe', 'Toddler Safe'],
    ['birthday-ready', 'Birthday Ready']
  ];
  for (const [slug, label] of tags) {
    await run('INSERT OR IGNORE INTO event_tags (slug, label) VALUES (?, ?)', [slug, label]);
  }

  // Ensure season_configs exist
  const seasons = [
    ['summer-camps', 'Summer Camps 2027', 'Full-day & half-day Ahmedabad summer camps for ages 4–15.', 1, '2027-04-15T03:30:00Z', '2027-06-15T12:30:00Z'],
    ['winter-camps', 'Winter Camps', 'Cozy creative, robotics, and sports winter camps across Ahmedabad.', 1, '2026-12-20T03:30:00Z', '2027-01-10T12:30:00Z'],
    ['christmas', 'Christmas Makers Fest', 'Holiday baking, ornament craft, and storytelling mornings.', 1, '2026-12-20T04:30:00Z', '2026-12-28T13:30:00Z'],
    ['diwali', 'Diwali Creative Camps', 'Eco-diya pottery, rangoli art, and festive theatre labs.', 0, '2026-11-01T04:30:00Z', '2026-11-15T13:30:00Z'],
    ['navratri', 'Navratri Kids Garba', 'Rhythm, traditional steps, and safe family garba workshops.', 0, '2026-10-10T11:30:00Z', '2026-10-20T15:30:00Z'],
    ['holi', 'Organic Holi Play', 'Natural flower-colour sensory play for toddlers and families.', 0, '2027-03-10T04:00:00Z', '2027-03-16T08:00:00Z']
  ];
  for (const s of seasons) {
    await run(
      'INSERT OR IGNORE INTO season_configs (slug, label, description, is_active_in_nav, starts_at, ends_at) VALUES (?, ?, ?, ?, ?, ?)',
      s
    );
  }

  // Pick verified locality IDs safely from existing 66 localities
  const locRows = await all('SELECT id, name FROM localities');
  const locMap = new Map(locRows.map((r) => [r.name.toLowerCase(), r.id]));
  const pickLoc = (name) => locMap.get(name.toLowerCase()) || (locRows[0] && locRows[0].id) || 'navrangpura';

  const kidsListings = [
    {
      id: 'kc-playzone-bopal',
      slug: 'little-canopy-soft-play-bopal',
      category_id: 'event',
      locality_id: pickLoc('Bopal'),
      name: 'Little Canopy Indoor Playzone & Sensory Café',
      institute_name: 'Little Canopy Ahmedabad',
      listing_kind: 'playzone',
      min_age_months: 12,
      max_age_months: 96,
      duration_minutes: 90,
      is_free: 0,
      price_inr: 450,
      price_label: '₹450 / 90 min',
      is_weekend_only: 0,
      accepts_birthdays: 1,
      food_included: 0,
      materials_included: 1,
      is_featured: 1,
      is_test_listing: 0,
      moderation_status: 'approved',
      starts_at_utc: '2026-12-27T05:00:00Z',
      ends_at_utc: '2026-12-27T06:30:00Z',
      address: '2nd Floor, Courtyard Plaza, Bopal-Ambli Road, Bopal, Ahmedabad',
      image_url: 'assets/images/forest-events-workshop.webp',
      short_description: 'Sanitised soft-play arena with padded toddler zone, climbing frames, and parent viewing café.',
      full_description: 'Hourly supervised soft-play sessions in Bopal with sock-only entry, cushioned Montessori climbing zones, and a quiet parent café overlooking the entire play floor.',
      refund_policy_text: 'Vendor-managed: Free slot reschedule up to 6 hours before entry; 100% credit on venue cancellation.',
      highlights_json: JSON.stringify({
        love: ['Cushioned sensory ball-pit & wooden slides', 'Dedicated 12m–3y toddler enclosure', 'Friendly trained floor supervisors'],
        experience: ['90 minutes of screen-free active play', 'Guided mini parachute circle every hour', 'Complimentary filtered water & nursing room'],
        skills: ['Gross motor balance & climbing confidence', 'Social turn-taking with peers', 'Sensory exploration'],
        why_parents: ['Sanitised between every slot', 'Full visibility from parent café seating', 'QR-verified child pickup pass included']
      }),
      tags: ['soft-play', 'toddler-safe', 'screen-free', 'birthday-ready'],
      batches: [
        ['Morning Play Slot', 'Daily', '10:30 AM – 12:00 PM IST', 20, 450, '2026-12-27T05:00:00Z', '2026-12-27T06:30:00Z'],
        ['Evening Play Slot', 'Daily', '4:30 PM – 6:00 PM IST', 20, 499, '2026-12-27T11:00:00Z', '2026-12-27T12:30:00Z']
      ]
    },
    {
      id: 'kc-stem-vastrapur',
      slug: 'weekend-robotics-rover-lab-vastrapur',
      category_id: 'event',
      locality_id: pickLoc('Vastrapur'),
      name: 'Weekend Robotics & Mini Rover Lab',
      institute_name: 'Ahmedabad Maker Guild',
      listing_kind: 'stem_robotics',
      min_age_months: 96,
      max_age_months: 168,
      duration_minutes: 120,
      is_free: 0,
      price_inr: 650,
      price_label: '₹650 / workshop',
      is_weekend_only: 1,
      accepts_birthdays: 1,
      food_included: 1,
      materials_included: 1,
      is_featured: 1,
      is_test_listing: 0,
      moderation_status: 'approved',
      starts_at_utc: '2026-12-27T04:30:00Z',
      ends_at_utc: '2026-12-27T06:30:00Z',
      address: 'Studio 4B, Lakeview Innovation Hub, Vastrapur, Ahmedabad',
      image_url: 'assets/images/forest-weekend-poster.webp',
      short_description: 'Build and program a sensor-guided mini rover in small mentor-led teams (all kits & snacks included).',
      full_description: 'A hands-on 2-hour weekend robotics build in Vastrapur where 8–14 year olds wire ultrasonic sensors, test obstacle avoidance, and race their rover on our indoor track.',
      refund_policy_text: 'Vendor-managed: 100% refund up to 24 hours prior; seat transfer to next Sunday available.',
      highlights_json: JSON.stringify({
        love: ['Real snap-fit motors & obstacle sensors', 'Live mini-rover track race', 'Take-home certificate & circuit booklet'],
        experience: ['Zero prior coding needed', '1:6 mentor-to-student ratio', 'Healthy mid-session snack box included'],
        skills: ['Logical troubleshooting', 'Sensor & motor fundamentals', 'Team prototyping'],
        why_parents: ['All robotics hardware supplied on site', 'Verified Vastrapur campus lab', 'QR pickup pass verification at exit']
      }),
      tags: ['weekend', 'stem', 'food-included', 'birthday-ready'],
      batches: [
        ['Saturday Morning Lab', 'Sat', '10:00 AM – 12:00 PM IST', 16, 650, '2026-12-26T04:30:00Z', '2026-12-26T06:30:00Z'],
        ['Sunday Morning Lab', 'Sun', '10:00 AM – 12:00 PM IST', 16, 650, '2026-12-27T04:30:00Z', '2026-12-27T06:30:00Z']
      ]
    },
    {
      id: 'kc-art-navrangpura',
      slug: 'terracotta-pottery-mornings-navrangpura',
      category_id: 'event',
      locality_id: pickLoc('Navrangpura'),
      name: 'Terracotta Pottery & Clay Storytelling',
      institute_name: 'Mitti & Brush Studio',
      listing_kind: 'art_craft',
      min_age_months: 60,
      max_age_months: 144,
      duration_minutes: 75,
      is_free: 0,
      price_inr: 350,
      price_label: '₹350 / session',
      is_weekend_only: 1,
      accepts_birthdays: 1,
      food_included: 0,
      materials_included: 1,
      is_featured: 1,
      is_test_listing: 0,
      moderation_status: 'approved',
      starts_at_utc: '2026-12-27T05:30:00Z',
      ends_at_utc: '2026-12-27T06:45:00Z',
      address: '14 Heritage Bungalow Lane, Near HL College, Navrangpura, Ahmedabad',
      image_url: 'assets/images/forest-education-studio.webp',
      short_description: 'Pocket-friendly wheel-throwing and hand-building clay workshop using non-toxic Gujarat terracotta.',
      full_description: 'Children shape their own planter or animal figurine on kid-safe potter wheels and take their creation home in a protective box.',
      refund_policy_text: 'Vendor-managed: Reschedule once with 12 hours notice.',
      highlights_json: JSON.stringify({
        love: ['Real kid-sized pottery wheels', 'Aprons & natural clay included', 'Take your clay artwork home'],
        experience: ['75 minutes of tactile screen-free craft', 'Guided coil & pinch techniques'],
        skills: ['Fine motor dexterity', 'Spatial creativity & patience'],
        why_parents: ['Non-toxic washable clay', 'Shaded courtyard studio in Navrangpura']
      }),
      tags: ['weekend', 'screen-free', 'birthday-ready'],
      batches: [
        ['Sunday Clay Circle', 'Sun', '11:00 AM – 12:15 PM IST', 14, 350, '2026-12-27T05:30:00Z', '2026-12-27T06:45:00Z']
      ]
    },
    {
      id: 'kc-free-story-satellite',
      slug: 'free-bilingual-story-circle-satellite',
      category_id: 'event',
      locality_id: pickLoc('Satellite'),
      name: 'Free Bilingual Story & Puppet Circle (EN / Gujarati)',
      institute_name: 'Kathavachan Reading Room',
      listing_kind: 'workshop',
      min_age_months: 36,
      max_age_months: 96,
      duration_minutes: 60,
      is_free: 1,
      price_inr: 0,
      price_label: 'Free Register',
      is_weekend_only: 1,
      accepts_birthdays: 0,
      food_included: 0,
      materials_included: 1,
      is_featured: 1,
      is_test_listing: 0,
      moderation_status: 'approved',
      starts_at_utc: '2026-12-27T04:30:00Z',
      ends_at_utc: '2026-12-27T05:30:00Z',
      address: 'Ground Floor Reading Deck, Jodhpur Cross Road, Satellite, Ahmedabad',
      image_url: 'assets/images/photo-library-reading.webp',
      short_description: 'Interactive English & Gujarati picture-book storytelling with finger puppets — completely free community slot.',
      full_description: 'A warm 60-minute weekend storytelling circle for 3–8 year olds in Satellite fostering listening skills, bilingual vocabulary, and joyful reading habits.',
      refund_policy_text: 'Free community event — please cancel in dashboard if unable to attend so another child gets the seat.',
      highlights_json: JSON.stringify({
        love: ['Animated puppet characters', 'Interactive rhythm & song breaks'],
        experience: ['60 minutes of cosy library storytelling', 'Free book-borrowing orientation'],
        skills: ['Early literacy & bilingual confidence', 'Active listening'],
        why_parents: ['100% free — zero hidden charges', 'Verified Satellite reading room']
      }),
      tags: ['weekend', 'free', 'screen-free'],
      batches: [
        ['Sunday Story Hour', 'Sun', '10:00 AM – 11:00 AM IST', 25, 0, '2026-12-27T04:30:00Z', '2026-12-27T05:30:00Z']
      ]
    },
    {
      id: 'kc-winter-camp-prahladnagar',
      slug: 'winter-explorers-mini-camp-prahladnagar',
      category_id: 'event',
      locality_id: pickLoc('Prahladnagar'),
      name: 'Winter Explorers 4-Day Creative & Science Camp',
      institute_name: 'SparkTrail Academy',
      listing_kind: 'camp',
      min_age_months: 60,
      max_age_months: 144,
      duration_minutes: 180,
      is_free: 0,
      price_inr: 1850,
      price_label: '₹1,850 / 4 days',
      is_weekend_only: 0,
      accepts_birthdays: 0,
      food_included: 1,
      materials_included: 1,
      is_featured: 1,
      is_test_listing: 0,
      moderation_status: 'approved',
      starts_at_utc: '2026-12-28T04:00:00Z',
      ends_at_utc: '2026-12-31T07:00:00Z',
      address: 'A-301 Maple Trade Centre, Prahladnagar, Ahmedabad',
      image_url: 'assets/images/campus-life.webp',
      short_description: 'Four mornings of kitchen chemistry, origami engineering, theatre games, and outdoor relay fun.',
      full_description: 'Structured 4-day winter break camp in Prahladnagar with vetted educators, daily healthy fruit snacks, and a parent showcase on Day 4.',
      refund_policy_text: 'Vendor-managed: 80% refund up to 48 hours before camp start.',
      highlights_json: JSON.stringify({
        love: ['Safe volcano & slime chemistry labs', 'Team treasure hunt & theatre games'],
        experience: ['3 hours daily across 4 festive mornings', 'Healthy snacks & all craft kits included'],
        skills: ['Curiosity & teamwork', 'Stage confidence'],
        why_parents: ['Verified Prahladnagar venue', 'Daily QR check-in & pickup pass']
      }),
      tags: ['screen-free', 'food-included', 'stem'],
      batches: [
        ['Winter Break Batch (Dec 28–31)', 'Mon–Thu', '9:30 AM – 12:30 PM IST', 20, 1850, '2026-12-28T04:00:00Z', '2026-12-31T07:00:00Z']
      ]
    },
    {
      id: 'kc-sports-thaltej',
      slug: 'junior-skating-agility-club-thaltej',
      category_id: 'event',
      locality_id: pickLoc('Thaltej'),
      name: 'Junior Skating & Balance Agility Mini Program',
      institute_name: 'GlideArena Sports Club',
      listing_kind: 'sports',
      min_age_months: 60,
      max_age_months: 168,
      duration_minutes: 60,
      is_free: 0,
      price_inr: 400,
      price_label: '₹400 / trial',
      is_weekend_only: 1,
      accepts_birthdays: 0,
      food_included: 0,
      materials_included: 1,
      is_featured: 0,
      is_test_listing: 0,
      moderation_status: 'approved',
      starts_at_utc: '2026-12-27T11:30:00Z',
      ends_at_utc: '2026-12-27T12:30:00Z',
      address: 'Outdoor Rink 2, Sindhu Bhavan Link Road, Thaltej, Ahmedabad',
      image_url: 'assets/images/hero-campus.webp',
      short_description: 'Certified roller-skating fundamentals and obstacle balance drills with protective gear provided.',
      full_description: 'Evening rink sessions in Thaltej led by NIS-certified coaches. Helmets and knee guards provided for trial sessions.',
      refund_policy_text: 'Vendor-managed: Free weather reschedule or credit.',
      highlights_json: JSON.stringify({
        love: ['Smooth outdoor banked rink', 'Fun cone slalom challenges'],
        experience: ['60-minute guided warm-up & skating drills'],
        skills: ['Core balance, posture & stamina'],
        why_parents: ['Mandatory protective gear checked before entry', 'Shaded parent viewing benches']
      }),
      tags: ['weekend', 'screen-free'],
      batches: [
        ['Sunday Evening Rink', 'Sun', '5:00 PM – 6:00 PM IST', 18, 400, '2026-12-27T11:30:00Z', '2026-12-27T12:30:00Z']
      ]
    },
    {
      id: 'kc-internal-test-blocked',
      slug: 'app-review-demo-test-event',
      category_id: 'event',
      locality_id: pickLoc('Navrangpura'),
      name: 'App Review Demo Test Event (Must Never Leak)',
      institute_name: 'Internal QA Harness',
      listing_kind: 'workshop',
      min_age_months: 60,
      max_age_months: 144,
      duration_minutes: 60,
      is_free: 1,
      price_inr: 0,
      price_label: 'Internal Test',
      is_weekend_only: 1,
      accepts_birthdays: 0,
      food_included: 0,
      materials_included: 0,
      is_featured: 0,
      is_test_listing: 1,
      moderation_status: 'pending',
      starts_at_utc: '2026-12-27T04:30:00Z',
      ends_at_utc: '2026-12-27T05:30:00Z',
      address: 'Internal QA Sandbox',
      image_url: 'assets/images/forest-events-workshop.webp',
      short_description: 'Internal test listing to verify PUBLIC_LISTING_GUARD blocks test/unapproved events.',
      full_description: 'Must never appear on any public endpoint or sitemap.',
      refund_policy_text: 'N/A',
      highlights_json: JSON.stringify({ love: [], experience: [], skills: [], why_parents: [] }),
      tags: ['weekend'],
      batches: []
    }
  ];

  const tagRows = await all('SELECT id, slug FROM event_tags');
  const tagBySlug = new Map(tagRows.map((t) => [t.slug, t.id]));

  for (const item of kidsListings) {
    const existing = await get('SELECT id FROM listings WHERE id = ?', [item.id]);
    if (!existing) {
      await run(
        `INSERT INTO listings (
          id, category_id, locality_id, name, institute_name, short_description, full_description,
          address, mode, price_inr, price_label, duration, image_url, badge, is_sample, is_verified,
          status, vertical, listing_kind, slug, min_age_months, max_age_months, duration_minutes,
          is_free, is_weekend_only, accepts_birthdays, highlights_json, food_included, materials_included,
          refund_policy_text, is_featured, is_test_listing, moderation_status, starts_at_utc, ends_at_utc, timezone
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'offline', ?, ?, ?, ?, 'Verified Ahmedabad', 0, 1, 'published',
          'kids', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Asia/Kolkata')`,
        [
          item.id, item.category_id, item.locality_id, item.name, item.institute_name,
          item.short_description, item.full_description, item.address, item.price_inr, item.price_label,
          `${item.duration_minutes} mins`, item.image_url,
          item.listing_kind, item.slug, item.min_age_months, item.max_age_months, item.duration_minutes,
          item.is_free, item.is_weekend_only, item.accepts_birthdays, item.highlights_json,
          item.food_included, item.materials_included, item.refund_policy_text, item.is_featured,
          item.is_test_listing, item.moderation_status, item.starts_at_utc, item.ends_at_utc
        ]
      );

      for (const b of item.batches) {
        await run(
          `INSERT INTO batches (listing_id, batch_name, variant_name, batch_label, days_label, time_slot, seats_total, seats_available, fee_inr, price_inr, slot_start_utc, slot_end_utc)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [item.id, b[0], b[0], b[0], b[1], b[2], b[3], b[3], b[4], b[4], b[5], b[6]]
        );
      }
    }
    for (const ts of item.tags) {
      const tid = tagBySlug.get(ts);
      if (tid) {
        await run('INSERT OR IGNORE INTO listing_tag_map (listing_id, tag_id) VALUES (?, ?)', [item.id, tid]);
      }
    }
  }

  // Seed Ahmedabad-native Blog Posts
  const posts = [
    [
      'best-indoor-playzones-ahmedabad-parents-guide',
      'Best Sanitised Indoor Playzones in Ahmedabad (Parent Hygiene Checklist)',
      'Playzones',
      'What Ahmedabad parents check before booking an hourly soft-play or trampoline slot in Bopal, Satellite, and Vastrapur.',
      '## Choosing a Safe Indoor Playzone in Ahmedabad\n\nWhen temperatures climb or monsoon evenings hit Ahmedabad, indoor playzones become a lifesaver for ages 1 to 9. Look for three essentials: **dedicated toddler enclosures (12m–3y)**, **sanitisation windows between slots**, and **clear sightlines from the parent seating area**.\n\n### Top Checks Before You Book\n- Confirm sock-only entry and padded floor corners.\n- Check whether a QR pickup pass is verified at exit.\n- Prefer fixed 90-minute capacity-capped slots over overcrowded walk-ins.',
      'assets/images/forest-events-workshop.webp'
    ],
    [
      'weekend-stem-robotics-workshops-ahmedabad-kids',
      'How Weekend STEM & Robotics Labs Spark Curiosity Without Extra Screen Time',
      'STEM & Robotics',
      'Inside Vastrapur and Navrangpura hands-on maker studios where 8–14 year olds wire sensors and build mini rovers.',
      '## Tactile STEM Over Passive Screens\n\nHands-on robotics workshops let students wire motors, test ultrasonic sensors, and debug physical builds with mentors. Across **Vastrapur**, **Navrangpura**, and **Prahladnagar**, 2-hour Sunday labs give kids a finished build without committing to a year-long tuition.',
      'assets/images/forest-weekend-poster.webp'
    ],
    [
      'stress-free-kids-birthday-party-venues-ahmedabad',
      'Planning a Stress-Free Kids Birthday Party Across Ahmedabad’s 66 Localities',
      'Birthday Parties',
      'How to match guest count, age group, and budget bands from Under ₹10k to ₹50k+ across playzones, pottery studios, and science labs.',
      '## Pick the Experience Before the Decor\n\nWhether your child loves soft play in **Bopal**, clay wheel-throwing in **Navrangpura**, or a mini robotics race in **Vastrapur**, starting with a verified venue that handles supervision and materials saves hours of coordination.',
      'assets/images/forest-education-studio.webp'
    ]
  ];
  for (const [slug, title, category, excerpt, body_md, cover_image] of posts) {
    await run(
      `INSERT OR IGNORE INTO blog_posts (slug, title, category, excerpt, body_md, cover_image, is_published)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [slug, title, category, excerpt, body_md, cover_image]
    );
  }
}

module.exports = {
  runKidzCampMigrations,
  seedKidzCampData
};
