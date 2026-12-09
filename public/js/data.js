/**
 * ONBORD — Maintainable Mock Data Source (Frontend Demonstration Only)
 * All records in this file are strictly sample demonstration data for client prototype review.
 * No real business relationships, verified statuses, or live enrollments are claimed.
 */
(function (global) {
  'use strict';

  // 1. Broad, maintainable directory of Ahmedabad localities (includes all 47 required areas + 18 additional localities)
  const AHMEDABAD_AREAS = [
    { id: 'navrangpura', name: 'Navrangpura', zone: 'West / Central', pin: '380009', featured: true },
    { id: 'cg-road', name: 'CG Road', zone: 'West / Central', pin: '380006', featured: true },
    { id: 'ashram-road', name: 'Ashram Road', zone: 'Central Riverfront', pin: '380009', featured: false },
    { id: 'ellisbridge', name: 'Ellisbridge', zone: 'Central', pin: '380006', featured: false },
    { id: 'usmanpura', name: 'Usmanpura', zone: 'West / Central', pin: '380013', featured: false },
    { id: 'naranpura', name: 'Naranpura', zone: 'West', pin: '380013', featured: true },
    { id: 'paldi', name: 'Paldi', zone: 'West / Central', pin: '380007', featured: true },
    { id: 'ambawadi', name: 'Ambawadi', zone: 'West', pin: '380015', featured: false },
    { id: 'vastrapur', name: 'Vastrapur', zone: 'West', pin: '380015', featured: true },
    { id: 'satellite', name: 'Satellite', zone: 'West', pin: '380015', featured: true },
    { id: 'bodakdev', name: 'Bodakdev', zone: 'West', pin: '380054', featured: true },
    { id: 'thaltej', name: 'Thaltej', zone: 'West', pin: '380059', featured: true },
    { id: 'science-city', name: 'Science City', zone: 'West', pin: '380060', featured: true },
    { id: 'sola', name: 'Sola', zone: 'North West', pin: '380060', featured: false },
    { id: 'gota', name: 'Gota', zone: 'North West', pin: '382481', featured: true },
    { id: 'ghatlodia', name: 'Ghatlodia', zone: 'North West', pin: '380061', featured: false },
    { id: 'memnagar', name: 'Memnagar', zone: 'West', pin: '380052', featured: false },
    { id: 'gurukul', name: 'Gurukul', zone: 'West', pin: '380052', featured: false },
    { id: 'jodhpur', name: 'Jodhpur', zone: 'West', pin: '380015', featured: false },
    { id: 'prahladnagar', name: 'Prahladnagar', zone: 'South West', pin: '380015', featured: true },
    { id: 'south-bopal', name: 'South Bopal', zone: 'South West', pin: '380058', featured: false },
    { id: 'bopal', name: 'Bopal', zone: 'South West', pin: '380058', featured: true },
    { id: 'shela', name: 'Shela', zone: 'South West', pin: '380058', featured: false },
    { id: 'shilaj', name: 'Shilaj', zone: 'West', pin: '380059', featured: false },
    { id: 'chandkheda', name: 'Chandkheda', zone: 'North', pin: '382424', featured: true },
    { id: 'motera', name: 'Motera', zone: 'North', pin: '380005', featured: false },
    { id: 'sabarmati', name: 'Sabarmati', zone: 'North', pin: '380005', featured: false },
    { id: 'ranip', name: 'Ranip', zone: 'North', pin: '382480', featured: false },
    { id: 'new-ranip', name: 'New Ranip', zone: 'North', pin: '382470', featured: false },
    { id: 'jagatpur', name: 'Jagatpur', zone: 'North West', pin: '382470', featured: false },
    { id: 'tragad', name: 'Tragad', zone: 'North', pin: '382470', featured: false },
    { id: 'zundal', name: 'Zundal', zone: 'North', pin: '382421', featured: false },
    { id: 'shahibaug', name: 'Shahibaug', zone: 'Central / North', pin: '380004', featured: false },
    { id: 'maninagar', name: 'Maninagar', zone: 'South / East', pin: '380008', featured: true },
    { id: 'isanpur', name: 'Isanpur', zone: 'South', pin: '382443', featured: false },
    { id: 'naroda', name: 'Naroda', zone: 'North East', pin: '382330', featured: false },
    { id: 'nikol', name: 'Nikol', zone: 'East', pin: '382350', featured: false },
    { id: 'odhav', name: 'Odhav', zone: 'East', pin: '382415', featured: false },
    { id: 'vastral', name: 'Vastral', zone: 'South East', pin: '382418', featured: false },
    { id: 'bapunagar', name: 'Bapunagar', zone: 'East', pin: '380024', featured: false },
    { id: 'saraspur', name: 'Saraspur', zone: 'Central East', pin: '380018', featured: false },
    { id: 'khokhra', name: 'Khokhra', zone: 'South East', pin: '380026', featured: false },
    { id: 'ctm', name: 'CTM', zone: 'South East', pin: '380026', featured: false },
    { id: 'hatkeshwar', name: 'Hatkeshwar', zone: 'South East', pin: '380026', featured: false },
    { id: 'vatva', name: 'Vatva', zone: 'South', pin: '382440', featured: false },
    { id: 'vasna', name: 'Vasna', zone: 'South West', pin: '380007', featured: false },
    { id: 'juhapura', name: 'Juhapura', zone: 'South West', pin: '380055', featured: false },
    { id: 'sarkhej', name: 'Sarkhej', zone: 'South West', pin: '382210', featured: false },
    // Extended Ahmedabad localities for maintainability
    { id: 'university-area', name: 'University Area', zone: 'West / Central', pin: '380009', featured: false },
    { id: 'sindhu-bhavan-road', name: 'Sindhu Bhavan Road', zone: 'West', pin: '380054', featured: false },
    { id: 'sg-highway', name: 'SG Highway', zone: 'West Corridor', pin: '380054', featured: false },
    { id: 'law-garden', name: 'Law Garden', zone: 'Central', pin: '380006', featured: false },
    { id: 'mithakhali', name: 'Mithakhali', zone: 'Central West', pin: '380006', featured: false },
    { id: 'drive-in-road', name: 'Drive-In Road', zone: 'West', pin: '380052', featured: false },
    { id: 'vejalpur', name: 'Vejalpur', zone: 'South West', pin: '380051', featured: false },
    { id: 'makarba', name: 'Makarba', zone: 'South West', pin: '380051', featured: false },
    { id: 'shyamal', name: 'Shyamal', zone: 'West', pin: '380015', featured: false },
    { id: 'anandnagar', name: 'Anandnagar', zone: 'West', pin: '380015', featured: false },
    { id: 'shivranjani', name: 'Shivranjani', zone: 'West', pin: '380015', featured: false },
    { id: 'nehrunagar', name: 'Nehrunagar', zone: 'West', pin: '380015', featured: false },
    { id: 'kankaria', name: 'Kankaria', zone: 'South Central', pin: '380022', featured: false },
    { id: 'vaishnodevi-circle', name: 'Vaishnodevi Circle', zone: 'North Corridor', pin: '382421', featured: false },
    { id: 'hansol', name: 'Hansol', zone: 'North East', pin: '382475', featured: false },
    { id: 'meghaninagar', name: 'Meghaninagar', zone: 'North East', pin: '380016', featured: false },
    { id: 'narol', name: 'Narol', zone: 'South', pin: '382405', featured: false },
    { id: 'koba', name: 'Koba', zone: 'North Corridor', pin: '382007', featured: false }
  ];

  // 2. Five Required Streams / Categories with custom inline SVG icon paths
  const STREAMS = [
    {
      id: 'Tuition',
      label: 'Tuition',
      shortTitle: 'Academic Tuition',
      description: 'Subject coaching, board preparation, and foundation study support for K-12 and undergraduate learners.',
      accent: '#4F46E5',
      bgTint: '#EEF2FF',
      iconSvg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>'
    },
    {
      id: 'Course',
      label: 'Course',
      shortTitle: 'Skill & Career Courses',
      description: 'Short-term and certification tracks in coding, design, languages, analytics, and commerce.',
      accent: '#0891B2',
      bgTint: '#ECFEFF',
      iconSvg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>'
    },
    {
      id: 'Event',
      label: 'Event',
      shortTitle: 'Workshops & Academic Events',
      description: 'Seminars, career counseling workshops, science exhibitions, hackathons, and open-house sessions.',
      accent: '#9333EA',
      bgTint: '#FAF5FF',
      iconSvg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg>'
    },
    {
      id: 'Institution',
      label: 'Institution',
      shortTitle: 'Colleges, Schools & Institutes',
      description: 'Discover degree colleges, higher-secondary campuses, training academies, and departmental programs.',
      accent: '#2563EB',
      bgTint: '#EFF6FF',
      iconSvg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg>'
    },
    {
      id: 'Other',
      label: 'Other',
      shortTitle: 'Libraries, Labs & Study Spaces',
      description: 'Reading rooms, maker spaces, language clubs, sports academies, and specialized learning resources.',
      accent: '#0D9488',
      bgTint: '#F0FDFA',
      iconSvg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>'
    }
  ];

  // 3. Three Hero Carousel Slides (Configurable Data Source)
  const HERO_SLIDES = [
    {
      id: 'slide-1',
      eyebrow: 'Hyper-Local Education Discovery • Navrangpura Spotlight',
      titleTop: 'Discover',
      titleHighlight: 'Local Learning',
      titleBottom: 'in Your Ahmedabad Area',
      description: 'Explore neighbourhood learning opportunities starting with Navrangpura and 60+ Ahmedabad localities. Filter seamlessly across Tuition, Course, Event, Institution, and Other categories.',
      featuredArea: 'Navrangpura',
      primaryCta: {
        label: 'Explore Navrangpura',
        actionType: 'filter-area',
        areaValue: 'Navrangpura',
        targetSelector: '#discovery-section'
      },
      secondaryCta: {
        label: 'Browse All Streams',
        actionType: 'scroll',
        targetSelector: '#featured-categories'
      },
      streamPills: ['Tuition', 'Course', 'Event', 'Institution', 'Other'],
      image: 'assets/images/hero-student-learning.jpg',
      fallbackIllustration: 'assets/images/hero-slide-1.svg',
      imageAlt: 'Student learning at a desk with a globe and headphones in a bright study space',
      floatingCardTitle: 'Navrangpura Discovery Example',
      floatingCardSub: 'Instant Area + Stream filtering across 5 categories'
    },
    {
      id: 'slide-2',
      eyebrow: 'For Students & Parents Across Ahmedabad',
      titleTop: 'Find Courses',
      titleHighlight: 'and Tutors',
      titleBottom: 'Tailored to Your Goals',
      description: 'Compare academic tuition batches, skill certifications, and weekend workshops right in your neighbourhood. Students and parents can narrow options by locality and stream without page reloads.',
      featuredArea: 'Satellite',
      primaryCta: {
        label: 'Start Discovering Now',
        actionType: 'scroll',
        targetSelector: '#discovery-section'
      },
      secondaryCta: {
        label: 'Student / Parent Portal',
        actionType: 'link',
        href: 'student-register.html'
      },
      streamPills: ['Tuition', 'Course', 'Event'],
      image: 'assets/images/hero-slide-2.svg',
      fallbackIllustration: 'assets/images/hero-slide-2.svg',
      imageAlt: 'Illustration of personalized tutoring, course comparison, and stream selection for students and parents',
      floatingCardTitle: 'Student & Parent Journey',
      floatingCardSub: 'Filter by area, inspect program details, and save preferences'
    },
    {
      id: 'slide-3',
      eyebrow: 'For Colleges, Coaching Centres & Organizers',
      titleTop: 'Connect With',
      titleHighlight: 'Institutions',
      titleBottom: '& Showcase Programs',
      description: 'Colleges, schools, coaching institutes, and academic event hosts can present their offerings by Ahmedabad locality and stream so local families can discover them effortlessly.',
      featuredArea: 'Vastrapur',
      primaryCta: {
        label: 'Explore Institutional Hub',
        actionType: 'scroll',
        targetSelector: '#institute-section'
      },
      secondaryCta: {
        label: 'Register an Institute (Demo)',
        actionType: 'link',
        href: 'institute-register.html'
      },
      streamPills: ['Institution', 'Course', 'Event'],
      image: 'assets/images/hero-slide-3.svg',
      fallbackIllustration: 'assets/images/hero-slide-3.svg',
      imageAlt: 'Illustration of modern college campus and institutional program showcase on ONBORD',
      floatingCardTitle: 'College & Institute Onboarding',
      floatingCardSub: 'Dedicated registration & profile flow for educational providers'
    }
  ];

  // 4. Realistic Sample Demonstration Listings Catalogue
  // Explicitly marked as sample demonstration records for prototype testing.
  const DEMO_LISTINGS = [
    // --- NAVRANGPURA (All 5 streams represented for complete demo testing) ---
    {
      id: 'onb-demo-101',
      name: 'Navrangpura Foundation Maths & Science Tuition Circle',
      stream: 'Tuition',
      area: 'Navrangpura',
      shortDescription: 'Sample demonstration listing for small-group Class 9–12 Mathematics and Physics coaching near Swastik Cross Road.',
      schedule: 'Mon–Sat • Morning & Evening Batches',
      mode: 'In-Person Classroom (Sample)',
      audience: 'Class 9–12 Students',
      image: 'assets/images/stream-tuition.webp',
      actionLabel: 'View Sample Details',
      badge: 'Sample Demo Listing',
      highlights: ['Concept-first problem solving sessions', 'Weekly practice worksheets (Demo)', 'Parent progress summary format']
    },
    {
      id: 'onb-demo-102',
      name: 'Commerce & Accountancy Study Group — Navrangpura',
      stream: 'Tuition',
      area: 'Navrangpura',
      shortDescription: 'Prototype sample tuition listing covering Class 11–12 Accountancy, Economics, and Statistics near Commerce Six Roads.',
      schedule: 'Weekdays • 4:30 PM – 7:30 PM',
      mode: 'Classroom & Doubt Desk (Sample)',
      audience: 'Commerce Stream Learners',
      image: 'assets/images/stream-tuition.webp',
      actionLabel: 'View Sample Details',
      badge: 'Sample Demo Listing',
      highlights: ['Structured ledger & balance sheet practice', 'Small batch discussion format', 'Sample revision timetable']
    },
    {
      id: 'onb-demo-103',
      name: 'Full-Stack Web & UI Engineering Studio Track',
      stream: 'Course',
      area: 'Navrangpura',
      shortDescription: 'Sample skill course covering modern HTML5, CSS3, JavaScript fundamentals, and responsive interface architecture.',
      schedule: '12 Weeks • Weekend & Evening Tracks',
      mode: 'Hybrid Lab Session (Sample)',
      audience: 'College Students & Beginners',
      image: 'assets/images/stream-course.webp',
      actionLabel: 'Inspect Course Outline',
      badge: 'Sample Demo Listing',
      highlights: ['Project-based frontend portfolio modules', 'Accessibility & responsive layout labs', 'Peer code review simulations']
    },
    {
      id: 'onb-demo-104',
      name: 'Navrangpura Annual STEM & Robotics Open Showcase',
      stream: 'Event',
      area: 'Navrangpura',
      shortDescription: 'Sample weekend academic exhibition and student project demonstration hosted in the Navrangpura University corridor.',
      schedule: 'Saturday • 10:00 AM – 4:00 PM (Demo Schedule)',
      mode: 'Open Community Seminar (Sample)',
      audience: 'Students, Parents & Educators',
      image: 'assets/images/stream-event.webp',
      actionLabel: 'View Event Schedule',
      badge: 'Sample Demo Listing',
      highlights: ['Interactive robotics & science booths', 'Career pathway Q&A panels', 'Open entry for student observers']
    },
    {
      id: 'onb-demo-105',
      name: 'Central Ahmedabad Institute of Commerce & Management (Sample)',
      stream: 'Institution',
      area: 'Navrangpura',
      shortDescription: 'Sample institutional profile illustrating how a degree or diploma campus in Navrangpura displays departments on ONBORD.',
      schedule: 'Academic Year Showcase • Mon–Sat',
      mode: 'Campus Profile (Sample)',
      audience: 'Undergraduate Applicants & Parents',
      image: 'assets/images/stream-institution.webp',
      actionLabel: 'Explore Campus Profile',
      badge: 'Sample Demo Listing',
      highlights: ['Departmental overview & library facilities', 'Academic calendar & seminar halls', 'Prospective student inquiry desk']
    },
    {
      id: 'onb-demo-106',
      name: 'Navrangpura Quiet Reading Room & Study Commons',
      stream: 'Other',
      area: 'Navrangpura',
      shortDescription: 'Sample learning-support listing for a quiet self-study library, reference book desk, and exam preparation reading room.',
      schedule: 'Daily • 7:00 AM – 10:00 PM',
      mode: 'Study Space & Reference Library (Sample)',
      audience: 'Competitive Exam & University Learners',
      image: 'assets/images/stream-other.webp',
      actionLabel: 'View Facility Info',
      badge: 'Sample Demo Listing',
      highlights: ['Individual reading desks with lighting', 'Reference textbooks & quiet zones', 'Flexible daily/monthly demo passes']
    },

    // --- CG ROAD & ELLISBRIDGE & ASHRAM ROAD & PALDI ---
    {
      id: 'onb-demo-107',
      name: 'CG Road Spoken English & Communication Lab',
      stream: 'Course',
      area: 'CG Road',
      shortDescription: 'Sample short-term course focused on presentation fluency, academic writing, and interview communication skills.',
      schedule: '8 Weeks • Tue, Thu, Sat',
      mode: 'Interactive Studio (Sample)',
      audience: 'Students & Early Professionals',
      image: 'assets/images/stream-course.webp',
      actionLabel: 'Inspect Course Outline',
      badge: 'Sample Demo Listing',
      highlights: ['Group debate & public speaking practice', 'Structured vocabulary workshops', 'Mock presentation feedback']
    },
    {
      id: 'onb-demo-108',
      name: 'CG Road Senior Secondary Physics & Chemistry Mentors',
      stream: 'Tuition',
      area: 'CG Road',
      shortDescription: 'Sample tuition centre profile for science stream board and entrance preparation near CG Road crossroad.',
      schedule: 'Mon–Fri • Afternoon & Evening',
      mode: 'Classroom Coaching (Sample)',
      audience: 'Class 11–12 Science Students',
      image: 'assets/images/stream-tuition.webp',
      actionLabel: 'View Sample Details',
      badge: 'Sample Demo Listing',
      highlights: ['Topic-wise numerical problem sets', 'Lab concept visualization', 'Dedicated doubt resolution hours']
    },
    {
      id: 'onb-demo-109',
      name: 'Ellisbridge Heritage Academic Library & Study Hall',
      stream: 'Other',
      area: 'Ellisbridge',
      shortDescription: 'Sample study resource centre and reading room profile situated in the Ellisbridge educational belt.',
      schedule: 'Mon–Sun • 8:00 AM – 9:00 PM',
      mode: 'Reading Room (Sample)',
      audience: 'All Learners',
      image: 'assets/images/stream-other.webp',
      actionLabel: 'View Facility Info',
      badge: 'Sample Demo Listing',
      highlights: ['Curated reference periodicals', 'Quiet reading cubicles', 'Group discussion booking slot']
    },
    {
      id: 'onb-demo-110',
      name: 'Ashram Road Career Guidance & Stream Selection Seminar',
      stream: 'Event',
      area: 'Ashram Road',
      shortDescription: 'Sample parent-student orientation seminar explaining post-Class 10 and Class 12 academic pathways.',
      schedule: 'Sunday • 10:30 AM – 1:30 PM (Demo)',
      mode: 'Auditorium Session (Sample)',
      audience: 'Class 9–12 Students & Parents',
      image: 'assets/images/stream-event.webp',
      actionLabel: 'View Event Schedule',
      badge: 'Sample Demo Listing',
      highlights: ['Aptitude mapping overview', 'Humanities, Commerce & STEM panels', 'Interactive parent Q&A']
    },
    {
      id: 'onb-demo-111',
      name: 'Paldi Foundation Humanities & Social Sciences Tuition',
      stream: 'Tuition',
      area: 'Paldi',
      shortDescription: 'Sample coaching listing for History, Political Science, Geography, and English Literature in Paldi.',
      schedule: 'Mon–Sat • 5:00 PM – 7:00 PM',
      mode: 'Small Batch Classroom (Sample)',
      audience: 'Class 8–12 Learners',
      image: 'assets/images/stream-tuition.webp',
      actionLabel: 'View Sample Details',
      badge: 'Sample Demo Listing',
      highlights: ['Answer-writing structure workshops', 'Map & source analysis practice', 'Fortnightly review assessments']
    },
    {
      id: 'onb-demo-112',
      name: 'Paldi School of Design & Creative Arts (Sample Profile)',
      stream: 'Institution',
      area: 'Paldi',
      shortDescription: 'Sample institutional showcase for visual communication, architectural sketching, and foundational design studies.',
      schedule: 'Full-Time & Foundation Tracks',
      mode: 'Campus Studio (Sample)',
      audience: 'Design Aspirants',
      image: 'assets/images/stream-institution.webp',
      actionLabel: 'Explore Campus Profile',
      badge: 'Sample Demo Listing',
      highlights: ['Exhibition gallery & drafting studios', 'Portfolio preparation guidance', 'Annual student design open house']
    },

    // --- SATELLITE, VASTRAPUR, BODAKDEV, THALTEJ, PRAHLADNAGAR ---
    {
      id: 'onb-demo-113',
      name: 'Satellite Integrated Science & Olympiad Tuition Hub',
      stream: 'Tuition',
      area: 'Satellite',
      shortDescription: 'Sample tuition listing in Satellite offering structured Mathematics and Science mentoring for middle and high school.',
      schedule: 'Mon–Sat • 4:00 PM – 8:00 PM',
      mode: 'In-Person Batch (Sample)',
      audience: 'Class 7–10 Students',
      image: 'assets/images/stream-tuition.webp',
      actionLabel: 'View Sample Details',
      badge: 'Sample Demo Listing',
      highlights: ['Olympiad logical reasoning drills', 'Chapter-by-chapter concept notes', 'Parent-teacher feedback sessions']
    },
    {
      id: 'onb-demo-114',
      name: 'Satellite Data Analytics & Python Foundations Course',
      stream: 'Course',
      area: 'Satellite',
      shortDescription: 'Sample hands-on technical course introducing Python programming, spreadsheet modeling, and data visualization.',
      schedule: '10 Weeks • Weekend Batches',
      mode: 'Instructor-Led Lab (Sample)',
      audience: 'Undergraduate & High School Learners',
      image: 'assets/images/stream-course.webp',
      actionLabel: 'Inspect Course Outline',
      badge: 'Sample Demo Listing',
      highlights: ['Structured coding exercises', 'Real-world dataset case studies', 'Capstone dashboard demonstration']
    },
    {
      id: 'onb-demo-115',
      name: 'Vastrapur Lakefront College of Technology & Sciences (Sample)',
      stream: 'Institution',
      area: 'Vastrapur',
      shortDescription: 'Sample college profile demonstrating how an engineering and computer applications institute appears in Vastrapur.',
      schedule: 'Campus Visits: Mon–Fri • 10 AM – 4 PM',
      mode: 'Higher Education Campus (Sample)',
      audience: 'Class 12 Graduates & Parents',
      image: 'assets/images/stream-institution.webp',
      actionLabel: 'Explore Campus Profile',
      badge: 'Sample Demo Listing',
      highlights: ['Computing & electronics laboratories', 'Innovation & entrepreneurship cell', 'Semester project symposiums']
    },
    {
      id: 'onb-demo-116',
      name: 'Vastrapur Weekend Coding & Logic Hackathon (Demo Event)',
      stream: 'Event',
      area: 'Vastrapur',
      shortDescription: 'Sample collaborative student event focused on algorithmic thinking and web prototyping in Vastrapur.',
      schedule: 'Saturday • 9:30 AM – 5:00 PM (Demo)',
      mode: 'In-Person Workshop (Sample)',
      audience: 'High School & College Coders',
      image: 'assets/images/stream-event.webp',
      actionLabel: 'View Event Schedule',
      badge: 'Sample Demo Listing',
      highlights: ['Team problem-solving challenges', 'Mentor feedback circles', 'Prototype presentation stage']
    },
    {
      id: 'onb-demo-117',
      name: 'Bodakdev International Languages & IELTS Prep Track',
      stream: 'Course',
      area: 'Bodakdev',
      shortDescription: 'Sample language proficiency and global communication course profile located in Bodakdev.',
      schedule: '6 Weeks • Morning & Evening Options',
      mode: 'Classroom & Audio Lab (Sample)',
      audience: 'Study-Abroad Aspirants & Learners',
      image: 'assets/images/stream-course.webp',
      actionLabel: 'Inspect Course Outline',
      badge: 'Sample Demo Listing',
      highlights: ['Reading, listening & speaking modules', 'Mock diagnostic assessments', 'Small-group conversation practice']
    },
    {
      id: 'onb-demo-118',
      name: 'Thaltej Senior Secondary Maths & Physics Scholars Batch',
      stream: 'Tuition',
      area: 'Thaltej',
      shortDescription: 'Sample academic tuition listing near Thaltej Cross Road for Class 11–12 board and competitive exam foundations.',
      schedule: 'Mon–Sat • 5:30 PM – 8:30 PM',
      mode: 'Classroom Coaching (Sample)',
      audience: 'Class 11–12 Science Learners',
      image: 'assets/images/stream-tuition.webp',
      actionLabel: 'View Sample Details',
      badge: 'Sample Demo Listing',
      highlights: ['Step-by-step calculus & mechanics modules', 'Weekly test simulation', 'Individual progress tracking']
    },
    {
      id: 'onb-demo-119',
      name: 'Prahladnagar Digital Marketing & Business Essentials Course',
      stream: 'Course',
      area: 'Prahladnagar',
      shortDescription: 'Sample business skill course in Prahladnagar covering content strategy, analytics basics, and brand communication.',
      schedule: '8 Weeks • Evening & Weekend',
      mode: 'Practical Workshop Track (Sample)',
      audience: 'Students & Aspiring Entrepreneurs',
      image: 'assets/images/stream-course.webp',
      actionLabel: 'Inspect Course Outline',
      badge: 'Sample Demo Listing',
      highlights: ['Campaign planning templates', 'Case study discussions', 'Portfolio presentation review']
    },
    {
      id: 'onb-demo-120',
      name: 'Prahladnagar Co-Learning Pod & Maker Library',
      stream: 'Other',
      area: 'Prahladnagar',
      shortDescription: 'Sample collaborative study lounge and maker resource center for project teams and independent learners.',
      schedule: 'Mon–Sat • 8:00 AM – 9:30 PM',
      mode: 'Study & Project Space (Sample)',
      audience: 'Students & Independent Learners',
      image: 'assets/images/stream-other.webp',
      actionLabel: 'View Facility Info',
      badge: 'Sample Demo Listing',
      highlights: ['Whiteboard collaboration booths', 'Quiet study zone', 'Reference library access']
    },

    // --- SCIENCE CITY, BOPAL, SOUTH BOPAL, GOTA, CHANDKHEDA, NARANPURA, MANINAGAR, NIKOL ---
    {
      id: 'onb-demo-121',
      name: 'Science City Astronomy & Experimental Physics Workshop',
      stream: 'Event',
      area: 'Science City',
      shortDescription: 'Sample hands-on weekend science workshop exploring optics, mechanics, and observational astronomy concepts.',
      schedule: 'Sunday • 4:00 PM – 7:30 PM (Demo)',
      mode: 'Interactive Science Lab (Sample)',
      audience: 'Class 6–12 Students & Families',
      image: 'assets/images/stream-event.webp',
      actionLabel: 'View Event Schedule',
      badge: 'Sample Demo Listing',
      highlights: ['Live physics demonstrations', 'Telescope & optics orientation', 'Student experiment logbook']
    },
    {
      id: 'onb-demo-122',
      name: 'Bopal Comprehensive K-10 All-Subjects Tuition Center',
      stream: 'Tuition',
      area: 'Bopal',
      shortDescription: 'Sample neighbourhood tuition centre in Bopal supporting CBSE and GSEB students in Maths, Science, English, and Social Studies.',
      schedule: 'Mon–Sat • 3:30 PM – 7:30 PM',
      mode: 'In-Person Batches (Sample)',
      audience: 'Class 5–10 Students',
      image: 'assets/images/stream-tuition.webp',
      actionLabel: 'View Sample Details',
      badge: 'Sample Demo Listing',
      highlights: ['Board-aligned study modules', 'Regular parent feedback notes', 'Dedicated grammar & maths clinics']
    },
    {
      id: 'onb-demo-123',
      name: 'South Bopal Creative Robotics & Scratch Coding Studio',
      stream: 'Course',
      area: 'South Bopal',
      shortDescription: 'Sample foundational STEM & coding course designed for school learners in South Bopal.',
      schedule: '10 Weeks • Sat & Sun Mornings',
      mode: 'Hands-on Kit Lab (Sample)',
      audience: 'Ages 10–16',
      image: 'assets/images/stream-course.webp',
      actionLabel: 'Inspect Course Outline',
      badge: 'Sample Demo Listing',
      highlights: ['Logic building without prior experience', 'Sensor & microcontroller demos', 'Showcase day for parents']
    },
    {
      id: 'onb-demo-124',
      name: 'Gota North-West Academy of Commerce & Science (Sample)',
      stream: 'Institution',
      area: 'Gota',
      shortDescription: 'Sample higher-secondary and undergraduate educational institution profile serving Gota and SG Highway families.',
      schedule: 'Mon–Sat • 8:30 AM – 4:00 PM',
      mode: 'Educational Institution (Sample)',
      audience: 'Students & Parents',
      image: 'assets/images/stream-institution.webp',
      actionLabel: 'Explore Campus Profile',
      badge: 'Sample Demo Listing',
      highlights: ['Science & computer laboratories', 'Structured academic mentoring', 'Sports & library infrastructure']
    },
    {
      id: 'onb-demo-125',
      name: 'Chandkheda Engineering & Polytechnic Prep Tuition',
      stream: 'Tuition',
      area: 'Chandkheda',
      shortDescription: 'Sample coaching batch in Chandkheda focused on diploma engineering mathematics, physics, and foundational mechanics.',
      schedule: 'Mon–Sat • Evening Batches',
      mode: 'Classroom Coaching (Sample)',
      audience: 'Class 10–12 & Diploma Learners',
      image: 'assets/images/stream-tuition.webp',
      actionLabel: 'View Sample Details',
      badge: 'Sample Demo Listing',
      highlights: ['Applied mathematics practice', 'Bilingual explanation support', 'Unit test preparation']
    },
    {
      id: 'onb-demo-126',
      name: 'Naranpura Vedic Maths & Mental Arithmetic Workshop',
      stream: 'Other',
      area: 'Naranpura',
      shortDescription: 'Sample enrichment program in Naranpura helping students build calculation speed and numerical confidence.',
      schedule: 'Weekend Batches • 2 Hours/Session',
      mode: 'Skill Enrichment Club (Sample)',
      audience: 'Class 4–9 Students',
      image: 'assets/images/stream-other.webp',
      actionLabel: 'View Facility Info',
      badge: 'Sample Demo Listing',
      highlights: ['Rapid mental calculation techniques', 'Interactive puzzle worksheets', 'Confidence-building group activities']
    },
    {
      id: 'onb-demo-127',
      name: 'Maninagar East Ahmedabad Degree & Junior College (Sample)',
      stream: 'Institution',
      area: 'Maninagar',
      shortDescription: 'Sample institutional listing in Maninagar highlighting undergraduate streams in Arts, Commerce, and Computer Studies.',
      schedule: 'Mon–Sat • 9:00 AM – 4:30 PM',
      mode: 'College Campus (Sample)',
      audience: 'Higher Education Applicants',
      image: 'assets/images/stream-institution.webp',
      actionLabel: 'Explore Campus Profile',
      badge: 'Sample Demo Listing',
      highlights: ['Central Maninagar connectivity', 'Seminar & digital library rooms', 'Cultural & academic societies']
    },
    {
      id: 'onb-demo-128',
      name: 'Maninagar Board Exam Success Tuition Classes',
      stream: 'Tuition',
      area: 'Maninagar',
      shortDescription: 'Sample tuition listing in Maninagar for Class 10 and Class 12 board preparation across Science and Commerce.',
      schedule: 'Mon–Sat • Morning & Evening',
      mode: 'Classroom Coaching (Sample)',
      audience: 'Class 10 & 12 Students',
      image: 'assets/images/stream-tuition.webp',
      actionLabel: 'View Sample Details',
      badge: 'Sample Demo Listing',
      highlights: ['Paper-presentation workshops', 'Timed mock test series', 'Doubt-clearing clinics']
    },
    {
      id: 'onb-demo-129',
      name: 'Nikol Accounting Tally & GST Practical Certification',
      stream: 'Course',
      area: 'Nikol',
      shortDescription: 'Sample career-oriented commerce and computerized accounting course located in Nikol.',
      schedule: '6 Weeks • Daily 1.5 Hour Lab',
      mode: 'Practical Computer Lab (Sample)',
      audience: 'Commerce Students & Graduates',
      image: 'assets/images/stream-course.webp',
      actionLabel: 'Inspect Course Outline',
      badge: 'Sample Demo Listing',
      highlights: ['Hands-on voucher & ledger entry', 'Taxation workflow simulation', 'Practice business scenarios']
    },
    {
      id: 'onb-demo-130',
      name: 'Gurukul Annual Inter-School Debate & Quiz Symposium',
      stream: 'Event',
      area: 'Gurukul',
      shortDescription: 'Sample academic competition and public speaking event hosted in the Gurukul Drive-In Road educational belt.',
      schedule: 'Saturday • 9:00 AM – 3:00 PM (Demo)',
      mode: 'Inter-School Event (Sample)',
      audience: 'Middle & High School Students',
      image: 'assets/images/stream-event.webp',
      actionLabel: 'View Event Schedule',
      badge: 'Sample Demo Listing',
      highlights: ['Current affairs & general knowledge quiz', 'Structured parliamentary debate format', 'Participation certificates (Demo)']
    }
  ];

  // Expose cleanly on global namespace for file:// compatibility across all HTML pages
  global.ONBORD_DATA = {
    BRAND_NAME: 'ONBORD',
    PROTOTYPE_VERSION: '1.0.0-client-demo',
    AREAS: AHMEDABAD_AREAS,
    STREAMS: STREAMS,
    HERO_SLIDES: HERO_SLIDES,
    LISTINGS: DEMO_LISTINGS
  };
})(window);
