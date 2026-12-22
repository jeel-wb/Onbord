/**
 * ONBOARDS — "The ONBOARDS World" Architectural Miniature 3D Campus (public/js/about-3d.js)
 * Built with Three.js (ES Module via /vendor/three/three.module.js).
 * Features:
 * - Blender-style architectural miniature campus on a terraced Digital Blue plaza
 *   with PCFSoftShadowMap directional sunlight & hemisphere studio bounce
 * - Distinct buildings:
 *   1. Central ONBOARDS Welcome Pavilion
 *   2. Classroom & Tuition Wing (Tuition hotspot -> category.html?id=tuition)
 *   3. Computer & Tech Laboratory (Course hotspot -> category.html?id=course)
 *   4. Library & Quiet Study Tower (Other hotspot -> category.html?id=other)
 *   5. Educational Event Auditorium Dome (Event hotspot -> category.html?id=event)
 *   6. Institutional & Career Hall (Institution hotspot -> category.html?id=institution)
 * - Connected CatmullRomCurve3 campus pathways + real-time API data sync (/api/categories,
 *   /api/localities, /api/institutes)
 * - 4-Scene scroll-controlled camera path (Scene 1..4), pointer parallax, raycasted
 *   building highlighting & click navigation, offscreen pause, WebGL fallback, disposal
 */
import * as THREE from '/vendor/three/three.module.js';

(function initAboutWorld3D() {
  const host = document.getElementById('ob-about-3d-canvas-wrap');
  const stageEl = document.getElementById('ob-about-3d-visual');
  const fallbackEl = document.getElementById('ob-about-3d-fallback');
  const tooltipEl = document.getElementById('ob-about-3d-tooltip');
  const badgeLabelEl = document.getElementById('ob-about-3d-badge-text');
  if (!host || !stageEl) return;

  const reducedMotion = () => Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const CATEGORIES = [
    { id: 'tuition', label: 'Tuition Wing', short: 'Tuition', desc: 'Classroom & competitive coaching', href: 'category.html?id=tuition', count: null },
    { id: 'course', label: 'Computer & Tech Lab', short: 'Course', desc: 'Coding, design & career labs', href: 'category.html?id=course', count: null },
    { id: 'event', label: 'Event Auditorium', short: 'Event', desc: 'Workshops, seminars & hackathons', href: 'category.html?id=event', count: null },
    { id: 'institution', label: 'Institutional Hall', short: 'Institution', desc: 'Colleges, schools & campuses', href: 'category.html?id=institution', count: null },
    { id: 'other', label: 'Library & Study Tower', short: 'Other', desc: 'Libraries, reading halls & guidance', href: 'category.html?id=other', count: null }
  ];

  let liveSummary = {
    totalListings: 0,
    totalLocalities: 66,
    totalInstitutes: 0,
    lastSyncedAt: null
  };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (_err) {
    if (fallbackEl) fallbackEl.classList.add('is-visible');
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(host.clientWidth || 580, host.clientHeight || 540);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, (host.clientWidth || 580) / (host.clientHeight || 540), 0.1, 100);
  camera.position.set(0, 6.2, 11.4);

  // Architectural Studio Lighting (Balanced Light & Digital Blue Contrast)
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcce0ff, 1.15);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffffff, 1.75);
  sunLight.position.set(7, 11, 6);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 30;
  sunLight.shadow.camera.left = -7;
  sunLight.shadow.camera.right = 7;
  sunLight.shadow.camera.top = 7;
  sunLight.shadow.camera.bottom = -7;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x99c2ff, 0.7);
  fillLight.position.set(-7, 4, -5);
  scene.add(fillLight);

  // Shared Digital Blue Architectural Materials
  const mats = {
    plazaBase: new THREE.MeshStandardMaterial({ color: 0xe5f0ff, roughness: 0.72, metalness: 0.05 }),
    plazaDeck: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.05 }),
    path: new THREE.MeshStandardMaterial({ color: 0x99c2ff, roughness: 0.6, metalness: 0.08 }),
    wallWhite: new THREE.MeshStandardMaterial({ color: 0xf7faff, roughness: 0.45, metalness: 0.05 }),
    wallIce: new THREE.MeshStandardMaterial({ color: 0xcce0ff, roughness: 0.42, metalness: 0.08 }),
    navyRoof: new THREE.MeshStandardMaterial({ color: 0x002966, roughness: 0.35, metalness: 0.25 }),
    deepRoof: new THREE.MeshStandardMaterial({ color: 0x001433, roughness: 0.32, metalness: 0.3 }),
    electricBlue: new THREE.MeshStandardMaterial({ color: 0x0066ff, roughness: 0.25, metalness: 0.22 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x66a3ff, roughness: 0.12, metalness: 0.1, clearcoat: 1.0, transparent: true, opacity: 0.78 }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x3385ff, roughness: 0.65, metalness: 0.05 })
  };

  const world = new THREE.Group();
  scene.add(world);

  // 1. Terraced Architectural Campus Base
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.9, 0.45, 48), mats.plazaBase);
  basePlate.position.y = -0.24;
  basePlate.receiveShadow = true;
  world.add(basePlate);

  const upperDeck = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.85, 0.14, 48), mats.plazaDeck);
  upperDeck.position.y = 0.05;
  upperDeck.receiveShadow = true;
  world.add(upperDeck);

  // 2. Central ONBOARDS Welcome Pavilion
  const pavilion = new THREE.Group();
  const pavStep = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.16, 32), mats.wallIce);
  pavStep.position.y = 0.18;
  pavStep.receiveShadow = true;
  pavilion.add(pavStep);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 12), mats.wallWhite);
    col.position.set(Math.cos(a) * 0.82, 0.7, Math.sin(a) * 0.82);
    col.castShadow = true;
    pavilion.add(col);
  }

  const pavRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.22, 0.14, 32), mats.navyRoof);
  pavRoof.position.y = 1.2;
  pavRoof.castShadow = true;
  pavilion.add(pavRoof);

  const pavCrown = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.04, 12, 48), mats.electricBlue);
  pavCrown.rotation.x = Math.PI / 2;
  pavCrown.position.y = 1.34;
  pavilion.add(pavCrown);
  world.add(pavilion);

  // Helper to tag clickable buildings + add floating beacon
  const hotspots = [];
  function registerHotspot(group, catId, beaconY) {
    const cat = CATEGORIES.find((c) => c.id === catId);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0x0066ff, emissive: 0x003d99, emissiveIntensity: 0.45, roughness: 0.2 })
    );
    beacon.position.y = beaconY;
    group.add(beacon);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.016, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0x3385ff, transparent: true, opacity: 0.75 })
    );
    halo.rotation.x = Math.PI / 2;
    beacon.add(halo);

    group.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.userData = { category: cat, group, beacon };
      }
    });
    hotspots.push({ group, cat, beacon, baseY: beaconY });
  }

  // 3. Classroom & Tuition Wing (West-North-West)
  const tuitionWing = new THREE.Group();
  tuitionWing.position.set(-2.55, 0.12, -0.75);
  tuitionWing.rotation.y = 0.25;
  const tBody = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.95, 1.15), mats.wallWhite);
  tBody.position.y = 0.48;
  tuitionWing.add(tBody);
  const tGlass = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 1.18), mats.glass);
  tGlass.position.y = 0.56;
  tuitionWing.add(tGlass);
  const tRoof = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.14, 1.3), mats.navyRoof);
  tRoof.position.y = 1.02;
  tuitionWing.add(tRoof);
  registerHotspot(tuitionWing, 'tuition', 1.48);
  world.add(tuitionWing);

  // 4. Computer & Tech Laboratory (North-West)
  const courseLab = new THREE.Group();
  courseLab.position.set(-1.35, 0.12, -2.45);
  courseLab.rotation.y = -0.2;
  const cLower = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.65, 1.05), mats.wallIce);
  cLower.position.y = 0.32;
  courseLab.add(cLower);
  const cUpper = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.65, 1.15), mats.wallWhite);
  cUpper.position.set(0.18, 0.95, 0);
  courseLab.add(cUpper);
  const cScreen = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 1.18), mats.glass);
  cScreen.position.set(0.18, 0.95, 0);
  courseLab.add(cScreen);
  const cRoof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 1.24), mats.electricBlue);
  cRoof.position.set(0.18, 1.34, 0);
  courseLab.add(cRoof);
  registerHotspot(courseLab, 'course', 1.78);
  world.add(courseLab);

  // 5. Institutional & Career Hall (South-West)
  const instHall = new THREE.Group();
  instHall.position.set(-1.85, 0.12, 1.85);
  instHall.rotation.y = 0.55;
  const iBody = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.15, 1.25), mats.wallWhite);
  iBody.position.y = 0.58;
  instHall.add(iBody);
  for (let p = -0.6; p <= 0.61; p += 0.4) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.08, 12), mats.wallIce);
    pillar.position.set(p, 0.55, 0.68);
    instHall.add(pillar);
  }
  const iRoof = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.16, 1.46), mats.deepRoof);
  iRoof.position.y = 1.22;
  instHall.add(iRoof);
  registerHotspot(instHall, 'institution', 1.68);
  world.add(instHall);

  // 6. Educational Event Auditorium Dome (East)
  const eventAud = new THREE.Group();
  eventAud.position.set(2.45, 0.12, 0.35);
  const aBase = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.42, 32), mats.wallWhite);
  aBase.position.y = 0.21;
  eventAud.add(aBase);
  const aRing = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.22, 32), mats.glass);
  aRing.position.y = 0.52;
  eventAud.add(aRing);
  const aDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.12, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mats.navyRoof
  );
  aDome.position.y = 0.6;
  eventAud.add(aDome);
  const aRib = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.035, 12, 48), mats.electricBlue);
  aRib.rotation.x = Math.PI / 2;
  aRib.position.y = 0.62;
  eventAud.add(aRib);
  registerHotspot(eventAud, 'event', 2.02);
  world.add(eventAud);

  // 7. Library & Quiet Study Tower (North-East)
  const libraryTower = new THREE.Group();
  libraryTower.position.set(1.55, 0.12, -2.05);
  libraryTower.rotation.y = -0.35;
  const lTier1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 1.1), mats.wallWhite);
  lTier1.position.y = 0.36;
  libraryTower.add(lTier1);
  const lTier2 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.68, 0.88), mats.wallIce);
  lTier2.position.y = 1.06;
  libraryTower.add(lTier2);
  const lGlass = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.42, 0.92), mats.glass);
  lGlass.position.y = 1.08;
  libraryTower.add(lGlass);
  const lCap = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.12, 0.98), mats.navyRoof);
  lCap.position.y = 1.46;
  libraryTower.add(lCap);
  registerHotspot(libraryTower, 'other', 1.88);
  world.add(libraryTower);

  // 8. Connected Campus Pathways (Pavilion <-> All 5 Buildings)
  const pathMeshes = [];
  hotspots.forEach((h) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.13, 0),
      new THREE.Vector3(h.group.position.x * 0.5, 0.13, h.group.position.z * 0.5),
      new THREE.Vector3(h.group.position.x * 0.85, 0.13, h.group.position.z * 0.85)
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.08, 8, false);
    const tube = new THREE.Mesh(tubeGeo, mats.path);
    tube.receiveShadow = true;
    world.add(tube);
    pathMeshes.push(tubeGeo);
  });

  // Architectural courtyard trees
  const treeCoords = [
    [-0.4, 2.7], [1.2, 2.3], [3.5, -1.3], [-3.4, 0.9], [0.2, -3.2]
  ];
  treeCoords.forEach(([tx, tz]) => {
    const tree = new THREE.Group();
    tree.position.set(tx, 0.12, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.28, 8), mats.navyRoof);
    trunk.position.y = 0.14;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), mats.foliage);
    crown.position.y = 0.42;
    crown.castShadow = true;
    tree.add(trunk, crown);
    world.add(tree);
  });

  // Real-Time Live Data Sync (/api/categories, /api/localities, /api/institutes)
  function updateLiveDom() {
    const liveBar = document.getElementById('ob-about-live-metrics');
    if (liveBar) {
      const t = liveSummary.lastSyncedAt
        ? new Date(liveSummary.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        : 'Live';
      liveBar.textContent = `${liveSummary.totalListings} Active Listings • ${liveSummary.totalInstitutes} Institutes • ${liveSummary.totalLocalities} Ahmedabad Localities • Synced ${t}`;
    }

    CATEGORIES.forEach((cat) => {
      const pill = document.querySelector(`[data-about-node="${cat.id}"] .ob-about-node-link__count`);
      if (pill && cat.count !== null) pill.textContent = String(cat.count);
    });

    const pListings = document.getElementById('ob-about-pillar-listings');
    const pInstitutes = document.getElementById('ob-about-pillar-institutes');
    const pLocalities = document.getElementById('ob-about-pillar-localities');
    if (pListings && liveSummary.totalListings > 0) {
      pListings.textContent = `${liveSummary.totalListings} live listings across 5 streams ready to compare and book.`;
    }
    if (pInstitutes && liveSummary.totalInstitutes > 0) {
      pInstitutes.textContent = `${liveSummary.totalInstitutes} institutes managing live batches, seats, and schedules.`;
    }
    if (pLocalities && liveSummary.totalLocalities > 0) {
      pLocalities.textContent = `${liveSummary.totalLocalities} Ahmedabad neighbourhoods indexed with live availability.`;
    }
  }

  async function fetchLiveData() {
    try {
      const [catRes, locRes, instRes] = await Promise.all([
        fetch('/api/categories').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/localities').then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch('/api/institutes').then((r) => (r.ok ? r.json() : null)).catch(() => null)
      ]);
      if (catRes && Array.isArray(catRes.categories)) {
        let total = 0;
        catRes.categories.forEach((row) => {
          const cnt = Number(row.listing_count || 0);
          total += cnt;
          const cat = CATEGORIES.find((c) => c.id === row.id || c.id === row.slug);
          if (cat) cat.count = cnt;
        });
        liveSummary.totalListings = total;
      }
      if (locRes && Array.isArray(locRes.localities)) liveSummary.totalLocalities = locRes.localities.length;
      if (instRes && Array.isArray(instRes.institutes)) liveSummary.totalInstitutes = instRes.institutes.length;
      liveSummary.lastSyncedAt = new Date().toISOString();
      updateLiveDom();
    } catch (_e) {}
  }

  fetchLiveData();
  const pollTimer = setInterval(fetchLiveData, 30000);

  // Camera Choreography Keyframes across Scenes 1..4
  const camKeys = [
    { p: 0.0,  pos: [0.0, 6.2, 11.4], look: [0.0, 0.5, 0.0] },   // Scene 1: Welcome
    { p: 0.34, pos: [-4.1, 3.1, 5.2], look: [-1.8, 0.7, -0.5] },  // Scene 2: Discover Education
    { p: 0.68, pos: [4.3, 2.9, 4.9],  look: [2.0, 0.7, -0.5] },   // Scene 3: Explore Events & Library
    { p: 1.0,  pos: [0.3, 5.9, 10.6], look: [0.0, 0.4, 0.0] }    // Scene 4: Connect and Grow
  ];

  function sampleCamera(progress) {
    const p = Math.max(0, Math.min(1, progress));
    let a = camKeys[0], b = camKeys[camKeys.length - 1];
    for (let i = 0; i < camKeys.length - 1; i++) {
      if (p >= camKeys[i].p && p <= camKeys[i + 1].p) {
        a = camKeys[i];
        b = camKeys[i + 1];
        break;
      }
    }
    const span = Math.max(0.0001, b.p - a.p);
    const t = THREE.MathUtils.smoothstep((p - a.p) / span, 0, 1);
    return {
      pos: new THREE.Vector3(
        THREE.MathUtils.lerp(a.pos[0], b.pos[0], t),
        THREE.MathUtils.lerp(a.pos[1], b.pos[1], t),
        THREE.MathUtils.lerp(a.pos[2], b.pos[2], t)
      ),
      look: new THREE.Vector3(
        THREE.MathUtils.lerp(a.look[0], b.look[0], t),
        THREE.MathUtils.lerp(a.look[1], b.look[1], t),
        THREE.MathUtils.lerp(a.look[2], b.look[2], t)
      )
    };
  }

  let scrollProgress = 0;
  let pointerX = 0;
  let pointerY = 0;
  let hoveredCat = null;
  let isVisible = true;
  let rafId = null;
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2(-99, -99);
  const currentLook = new THREE.Vector3(0, 0.5, 0);

  function syncHtmlHighlight(catId) {
    document.querySelectorAll('.ob-about-node-link').forEach((el) => {
      el.classList.toggle('is-highlighted', Boolean(catId && el.dataset.aboutNode === catId));
    });
  }

  function updateTooltip(cat) {
    if (!tooltipEl) return;
    if (!cat) {
      tooltipEl.innerHTML = '<strong>The ONBOARDS World</strong><span>Hover or click any campus building to explore live listings.</span>';
      return;
    }
    const countTxt = cat.count !== null ? ` (${cat.count} live)` : '';
    tooltipEl.innerHTML = `<strong>${cat.label}${countTxt}</strong><span>${cat.desc} — Click to open ${cat.short} &rarr;</span>`;
  }

  const domEl = renderer.domElement;
  domEl.addEventListener('pointermove', (e) => {
    const rect = domEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    pointerNDC.set(pointerX, -pointerY);
  });

  domEl.addEventListener('pointerleave', () => {
    pointerX = 0;
    pointerY = 0;
    pointerNDC.set(-99, -99);
    hoveredCat = null;
    domEl.style.cursor = 'default';
    syncHtmlHighlight(null);
    updateTooltip(null);
  });

  domEl.addEventListener('click', () => {
    if (hoveredCat && hoveredCat.href) window.location.href = hoveredCat.href;
  });

  document.querySelectorAll('.ob-about-node-link').forEach((link) => {
    link.addEventListener('mouseenter', () => {
      const cat = CATEGORIES.find((c) => c.id === link.dataset.aboutNode);
      if (cat) updateTooltip(cat);
    });
    link.addEventListener('mouseleave', () => updateTooltip(null));
  });

  function onResize() {
    const w = host.clientWidth || 580;
    const h = host.clientHeight || 540;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', onResize, { passive: true });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      isVisible = Boolean(entries[0]?.isIntersecting);
    }, { threshold: 0.05 });
    io.observe(stageEl);
  }

  const clock = new THREE.Clock();
  const clickableMeshes = [];
  hotspots.forEach((h) => h.group.traverse((m) => { if (m.isMesh) clickableMeshes.push(m); }));

  function renderFrame() {
    rafId = requestAnimationFrame(renderFrame);
    if (!isVisible) return;

    const elapsed = reducedMotion() ? 0 : clock.getElapsedTime();
    const isMobile = window.innerWidth <= 960;
    const camTarget = sampleCamera(scrollProgress);
    const mobileZBoost = isMobile ? 2.1 : 0;

    camera.position.x += (camTarget.pos.x + pointerX * 0.45 - camera.position.x) * 0.07;
    camera.position.y += (camTarget.pos.y - pointerY * 0.3 - camera.position.y) * 0.07;
    camera.position.z += (camTarget.pos.z + mobileZBoost - camera.position.z) * 0.07;

    currentLook.lerp(camTarget.look, 0.08);
    camera.lookAt(currentLook);

    world.rotation.y = Math.sin(elapsed * 0.12) * 0.06 + pointerX * 0.06;

    // Gentle float on building beacons + highlight hovered building
    hotspots.forEach((h, idx) => {
      const active = hoveredCat && hoveredCat.id === h.cat.id;
      h.beacon.position.y = h.baseY + Math.sin(elapsed * 2.1 + idx) * 0.07;
      h.beacon.scale.setScalar(active ? 1.45 : 1.0);
      const targetScale = active ? 1.05 : 1.0;
      h.group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.14);
    });

    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(clickableMeshes, false);
    const nextCat = hits.length && hits[0].object.userData ? hits[0].object.userData.category : null;
    if (nextCat !== hoveredCat) {
      hoveredCat = nextCat;
      domEl.style.cursor = hoveredCat ? 'pointer' : 'default';
      syncHtmlHighlight(hoveredCat ? hoveredCat.id : null);
      updateTooltip(hoveredCat);
    }

    renderer.render(scene, camera);
  }

  renderFrame();

  const SCENE_NAMES = [
    'Scene 01 • Welcome to ONBOARDS',
    'Scene 02 • Discover Education',
    'Scene 03 • Explore Events',
    'Scene 04 • Connect and Grow'
  ];

  window.ONBOARDS_ABOUT_3D = {
    setProgress(p) {
      scrollProgress = Math.max(0, Math.min(1, Number(p) || 0));
      const idx = scrollProgress < 0.25 ? 0 : (scrollProgress < 0.55 ? 1 : (scrollProgress < 0.8 ? 2 : 3));
      if (badgeLabelEl) badgeLabelEl.textContent = SCENE_NAMES[idx];
    },
    refreshLiveData: fetchLiveData,
    getState() {
      return {
        scrollProgress,
        cameraPos: camera.position.toArray().map((n) => Number(n.toFixed(3))),
        buildingCount: hotspots.length,
        liveSummary
      };
    }
  };

  window.addEventListener('pagehide', () => {
    clearInterval(pollTimer);
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    pathMeshes.forEach((g) => g.dispose());
    Object.values(mats).forEach((m) => m.dispose());
    renderer.dispose();
  }, { once: true });
})();
