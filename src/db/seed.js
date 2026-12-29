require('dotenv').config();
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const bcrypt = require('bcryptjs');
const { initSchema, transaction } = require('./database');

const STREAM_PHOTOS = {
  tuition: [
    'assets/images/stream-tuition.webp',
    'assets/images/photo-commerce-class.webp',
    'assets/images/photo-science-lab.webp'
  ],
  course: [
    'assets/images/stream-course.webp',
    'assets/images/photo-coding-bootcamp.webp',
    'assets/images/learning-studio.webp'
  ],
  event: [
    'assets/images/stream-event.webp',
    'assets/images/photo-robotics-workshop.webp',
    'assets/images/event-library.webp'
  ],
  institution: [
    'assets/images/stream-institution.webp',
    'assets/images/hero-campus.webp',
    'assets/images/photo-science-lab.webp'
  ],
  other: [
    'assets/images/stream-other.webp',
    'assets/images/photo-library-reading.webp',
    'assets/images/event-library.webp'
  ]
};

const STREAM_FEES = {
  tuition: [1800, 2400, 3200, 4500],
  course: [3500, 4900, 6500, 8900],
  event: [0, 299, 499, 750],
  institution: [12000, 18500, 24000, 32000],
  other: [500, 900, 1200, 1500]
};

const STREAM_SYLLABUS = {
  tuition: 'Module 1: Core Concept Foundations | Module 2: Board & Competitive Problem Solving | Module 3: Weekly Mock Assessments | Module 4: Doubt-Clearing & Revision Clinics',
  course: 'Module 1: Fundamentals & Tooling | Module 2: Guided Hands-On Projects | Module 3: Industry Case Studies | Module 4: Portfolio Review & Assessment',
  event: 'Session 1: Expert Keynote & Live Demo | Session 2: Interactive Activity & Q&A | Session 3: Takeaways & Networking',
  institution: 'Academic Term Structure: Classroom Instruction, Lab Practicals, Mentoring Hours & Internal Evaluations',
  other: 'Access Plan: Quiet Study Desks, Reference Library, High-Speed Wi-Fi & Academic Guidance Desk'
};

async function seedDatabase() {
  await initSchema();

  // Pre-compute optional admin password hash before opening the atomic transaction
  let adminHash = null;
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    adminHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
  }

  // Load existing ONBOARDS frontend data (66 localities + 5 streams + 30 listings)
  const dataJsPath = path.resolve(__dirname, '../../public/js/data.js');
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(dataJsPath, 'utf8'), ctx);
  const { AREAS, STREAMS, LISTINGS } = ctx.window.ONBORD_DATA;

  await transaction(async (tx) => {
    // 1. Seed Roles
    const roles = [
      ['student', 'Student or Parent discovering and booking learning opportunities'],
      ['institute', 'Institute, College, or Tuition Partner managing listings'],
      ['admin', 'Platform Administrator']
    ];
    for (const [name, description] of roles) {
      await tx.run('INSERT OR IGNORE INTO roles (name, description) VALUES (?, ?)', [name, description]);
    }

    // 2. Seed Categories (5 main streams)
    const catDescriptions = {
      tuition: 'School, Board & Competitive Coaching across Ahmedabad neighbourhoods.',
      course: 'Skill Bootcamps, Coding, Languages & Career Certifications.',
      event: 'Workshops, Seminars, Hackathons & Education Fairs.',
      institution: 'Colleges, Schools, Universities & Academic Campuses.',
      other: 'Libraries, Quiet Study Halls, Labs & Academic Counselling.'
    };
    let order = 1;
    for (const s of STREAMS) {
      const id = s.id.toLowerCase();
      await tx.run(
        `INSERT OR IGNORE INTO categories (id, name, slug, description, icon_path, accent_color, bg_tint, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, s.id, id, catDescriptions[id] || s.tagline || '', `assets/icons/${id}.svg`, ({tuition:'#003049',course:'#669BBC',event:'#C1121F',institution:'#003049',other:'#669BBC'})[id] || '#003049', ({tuition:'#FDF0D5',course:'#FDF0D5',event:'#FDF0D5',institution:'#FDF0D5',other:'#FDF0D5'})[id] || '#FAF5F3', order++]
      );
    }

    // 3. Seed all 66 Ahmedabad Localities
    const areaByName = new Map();
    for (const a of AREAS) {
      await tx.run(
        `INSERT OR IGNORE INTO localities (id, name, zone, pin, is_featured) VALUES (?, ?, ?, ?, ?)`,
        [a.id, a.name, a.zone, a.pin || '', a.featured ? 1 : 0]
      );
      areaByName.set(a.name.toLowerCase(), a);
    }

    // 4. Seed 30 Sample Demonstration Listings + Batches + Schedules + Gallery Images
    const streamCounters = { tuition: 0, course: 0, event: 0, institution: 0, other: 0 };
    const seededIdsByCat = { tuition: [], course: [], event: [], institution: [], other: [] };
    const onlineIds = [];
    const offlineIds = [];

    for (let i = 0; i < LISTINGS.length; i++) {
      const item = LISTINGS[i];
      const catId = (item.stream || 'tuition').toLowerCase();
      const areaObj = areaByName.get((item.area || '').toLowerCase()) || AREAS[0];
      const photos = STREAM_PHOTOS[catId] || STREAM_PHOTOS.tuition;
      const idx = streamCounters[catId] || 0;
      streamCounters[catId] = idx + 1;

      const primaryImg = photos[idx % photos.length];
      const fees = STREAM_FEES[catId] || [2000];
      const priceInr = fees[idx % fees.length];
      const priceLabel = priceInr === 0 ? 'Free Demo / Open Entry' : `₹${priceInr.toLocaleString('en-IN')} / term (Sample)`;
      const mode = idx % 4 === 2 ? 'hybrid' : (idx % 5 === 4 ? 'online' : 'offline');

      if (mode === 'online' || mode === 'hybrid') onlineIds.push(item.id);
      if (mode === 'offline' || mode === 'hybrid') offlineIds.push(item.id);

      await tx.run(
        `INSERT OR IGNORE INTO listings (
          id, category_id, locality_id, name, institute_name, short_description, full_description,
          syllabus, address, map_url, mode, price_inr, price_label, duration, eligibility, facilities,
          schedule_summary, target_audience, instructor_name, contact_info, image_url,
          badge, is_sample, is_verified, rating, review_count, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, NULL, 0, 'published')`,
        [
          item.id,
          catId,
          areaObj.id,
          item.name,
          item.name,
          item.shortDescription || item.summary || '',
          item.fullDescription || item.shortDescription || '',
          STREAM_SYLLABUS[catId] || STREAM_SYLLABUS.tuition,
          `${areaObj.name} Study Corridor, Ahmedabad ${areaObj.pin || '380009'}`,
          `https://maps.google.com/?q=${encodeURIComponent(areaObj.name + ', Ahmedabad, Gujarat')}`,
          mode,
          priceInr,
          priceLabel,
          catId === 'event' ? '1-Day / Weekend Session' : (catId === 'course' ? '8–12 Weeks' : 'Academic Term'),
          item.audience || item.targetAudience || 'Students & Learners',
          'Small-batch mentoring, Printed & digital notes, Doubt-clearing desk',
          item.schedule || item.scheduleSummary || 'Mon–Sat • Morning & Evening Batches',
          item.audience || item.targetAudience || 'Students & Learners',
          'Faculty Coordinator (Sample Profile)',
          'Sample Demo Listing — Submit an enquiry or booking to test workflow',
          primaryImg,
          item.badge || 'Sample Demo Listing'
        ]
      );

      seededIdsByCat[catId].push(item.id);

      const existingImg = await tx.get('SELECT id FROM listing_images WHERE listing_id = ? LIMIT 1', [item.id]);
      if (!existingImg) {
        for (let pIdx = 0; pIdx < photos.length; pIdx++) {
          await tx.run(
            'INSERT INTO listing_images (listing_id, image_url, caption, sort_order) VALUES (?, ?, ?, ?)',
            [item.id, photos[(idx + pIdx) % photos.length], `${item.name} — View ${pIdx + 1}`, pIdx]
          );
        }
      }

      const existingBatch = await tx.get('SELECT id FROM batches WHERE listing_id = ? LIMIT 1', [item.id]);
      if (!existingBatch) {
        await tx.run(
          'INSERT INTO batches (listing_id, batch_name, days_label, time_slot, seats_total, seats_available, fee_inr) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [item.id, 'Morning Batch A', 'Mon – Sat', '07:30 AM – 09:30 AM', 25, 18, priceInr]
        );
        await tx.run(
          'INSERT INTO batches (listing_id, batch_name, days_label, time_slot, seats_total, seats_available, fee_inr) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [item.id, 'Evening Batch B', 'Mon – Sat', '04:30 PM – 06:30 PM', 25, 22, priceInr]
        );
      }

      const existingSched = await tx.get('SELECT id FROM schedules WHERE listing_id = ? LIMIT 1', [item.id]);
      if (!existingSched) {
        await tx.run('INSERT INTO schedules (listing_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)', [item.id, 'Mon–Fri', '07:30', '09:30']);
        await tx.run('INSERT INTO schedules (listing_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)', [item.id, 'Saturday', '10:00', '13:00']);
      }
    }

    // 5. Seed Hero Carousel Banners
    const banners = [
      [
        'banner-1',
        'Board & Competitive Tuition Near You',
        'Small-batch coaching across Navrangpura, Satellite & Bopal.',
        'Tuition • Ahmedabad',
        'Explore Tuition',
        'category.html?id=tuition',
        'assets/images/stream-tuition.webp',
        1
      ],
      [
        'banner-2',
        'Hands-On Coding & Career Courses',
        'Practical weekday and weekend skill tracks across Gujarat.',
        'Skill Courses',
        'Browse Courses',
        'category.html?id=course',
        'assets/images/stream-course.webp',
        2
      ],
      [
        'banner-3',
        'Weekend Workshops & Campus Events',
        'Live seminars, hackathons, and quiet study spaces nearby.',
        'Events & Spaces',
        'View Events',
        'category.html?id=event',
        'assets/images/stream-event.webp',
        3
      ]
    ];
    for (const [id, title, subtitle, badge, ctaText, ctaUrl, imageUrl, sortOrder] of banners) {
      await tx.run(
        `INSERT OR IGNORE INTO hero_banners (id, title, subtitle, badge, cta_text, cta_url, image_url, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [id, title, subtitle, badge, ctaText, ctaUrl, imageUrl, sortOrder]
      );
    }

    // 6. Seed BookMyShow-style Homepage Recommendation Shelves
    const sections = [
      ['popular-tuition', 'Popular Tuition Classes in Ahmedabad', 'Board, Foundation & Subject Coaching near your area', 'tuition', 1],
      ['trending-courses', 'Trending Skill Courses', 'Coding, Design, Languages & Career Tracks', 'course', 2],
      ['upcoming-events', 'Upcoming Workshops & Events', 'Weekend STEM, Career Seminars & Education Fairs', 'event', 3],
      ['featured-institutes', 'Featured Educational Institutes', 'Colleges, Schools & Academic Campuses in Ahmedabad', 'institution', 4],
      ['learning-destinations', 'Popular Learning Destinations', 'Quiet Study Halls, Libraries & Academic Counselling', 'other', 5],
      ['online-learning', 'Online & Hybrid Learning', 'Flexible live & hybrid programs across Ahmedabad', null, 6],
      ['offline-classroom', 'Offline Classroom Programs', 'In-person classroom & lab batches near your locality', null, 7],
      ['recent-opportunities', 'Recently Added Opportunities', 'Curated picks across all 5 learning streams', null, 8]
    ];

    for (const [id, title, subtitle, categoryId, sortOrder] of sections) {
      await tx.run(
        `INSERT OR IGNORE INTO homepage_sections (id, title, subtitle, category_id, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [id, title, subtitle, categoryId, sortOrder]
      );

      let listIds = [];
      if (categoryId) {
        listIds = (seededIdsByCat[categoryId] || []).slice(0, 6);
      } else if (id === 'online-learning') {
        listIds = onlineIds.slice(0, 6);
      } else if (id === 'offline-classroom') {
        listIds = offlineIds.slice(0, 6);
      } else {
        listIds = LISTINGS.slice(0, 6).map((x) => x.id);
      }

      for (let sIdx = 0; sIdx < listIds.length; sIdx++) {
        await tx.run(
          'INSERT OR IGNORE INTO homepage_featured_listings (section_id, listing_id, sort_order) VALUES (?, ?, ?)',
          [id, listIds[sIdx], sIdx + 1]
        );
      }
    }

    // 7. Optional env-driven Admin bootstrap (never hardcoded in source)
    if (process.env.ADMIN_EMAIL && adminHash) {
      const existingAdmin = await tx.get('SELECT id FROM users WHERE email = ?', [process.env.ADMIN_EMAIL.toLowerCase()]);
      if (!existingAdmin) {
        const adminRole = await tx.get("SELECT id FROM roles WHERE name = 'admin'");
        await tx.run(
          'INSERT INTO users (role_id, name, email, phone, password_hash) VALUES (?, ?, ?, ?, ?)',
          [adminRole.id, 'ONBOARDS Administrator', process.env.ADMIN_EMAIL.toLowerCase(), '', adminHash]
        );
        console.log(`Seeded admin account from env: ${process.env.ADMIN_EMAIL}`);
      }
    }
  });

  const { seedKidzCampData } = require('./kidzcamp-migration');
  await seedKidzCampData();
  console.log('ONBOARDS database initialized and seeded successfully.');
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
