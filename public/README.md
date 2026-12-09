# ONBORDS — Hyper-Local Education Discovery (Ahmedabad, Gujarat)

Static multi-page web platform with interactive 3D WebGL constellation & scroll camera, KidzCamp-inspired discovery shelves, and ONBORDS's locked visual identity.

## Quick Local Preview

Run a local static server from this folder:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html`.

## Key Features

- **Official Branding & Split Intro Animation**: Transparent PNG logo (`assets/icons/onbord-logo.png`) and favicon (`assets/icons/onbord-icon.png`) with first-open split reveal (logo glides left, wordmark glides right).
- **Interactive 3D Scene (`js/onbord-3d.js`)**: WebGL1/WebGL2 dual-layer geodesic lattice + 5 orbiting stream octahedra, scroll-linked camera depth/tilt, cursor parallax, stream-mode lighting switcher (`All`, `Tuition`, `Course`, `Event`, `Institution`, `Other`), automatic 2D Canvas fallback, `IntersectionObserver` + `visibilitychange` pausing, and `prefers-reduced-motion` support.
- **Discovery Architecture**:
  - Hero 3D Mode & Stream Switcher
  - Curated Horizontal Discovery Shelves (`Academic Tuition & Board Prep`, `Skill Courses & Workshops`, `Institutions & Study Commons`) with `View All` filtering and detail modals
  - Searchable 66 Ahmedabad Localities + 5 Education Streams + Learner Buckets + Keyword Directory (`30` clearly marked `Sample Demo Listing` cards)
  - Partner / Institute Onboarding CTA & 7-item FAQ Accordion
- **9 Complete Pages**: `index.html`, `about.html`, `contact.html`, `account-type.html`, `student-login.html`, `student-register.html`, `institute-login.html`, `institute-register.html`, and `404.html`.
