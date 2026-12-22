/**
 * ONBOARDS — Hadrian-Inspired Square 3D Model Showcase (public/js/about-scene.js)
 * Real-time Three.js monochromatic Digital Blue architectural 3D models inside
 * the 4-dot-cornered square showcase for < WHO WE SERVE >:
 *   0: Students (Geodesic Knowledge Globe & Locality Rings)
 *   1: Parents (Terraced Neighborhood Compass & Structured Pathways)
 *   2: Educational Institutions (Precision Architectural Campus Pavilion)
 *   3: Learning & Event Organizers (Acoustic Amphitheater & Dome)
 * Includes WebGL fallback, IntersectionObserver pause, DPR cap, reduced-motion,
 * pointer parallax, and full GPU resource disposal on pagehide.
 */
import * as THREE from '/vendor/three/three.module.js';

(function initHadrian3DShowcase() {
  const wrap = document.getElementById('ob-h-model-canvas-wrap');
  const fallback = document.getElementById('ob-h-model-fallback');
  const labelEl = document.getElementById('ob-h-model-label');
  if (!wrap) return;

  const reducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function showFallback() {
    if (fallback) fallback.classList.add('is-visible');
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (_) {
    showFallback();
    return;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  wrap.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(0, 2.35, 6.4);
  camera.lookAt(0, 0.15, 0);

  // Digital Blue Studio Lighting (monochromatic architectural tone)
  const ambient = new THREE.AmbientLight(0xCCE0FF, 0.95);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xFFFFFF, 1.45);
  keyLight.position.set(5.5, 8.5, 6.0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x3385FF, 0.85);
  rimLight.position.set(-6.0, 3.2, -5.0);
  scene.add(rimLight);

  // Shared Digital Blue PBR materials
  const matDeep = new THREE.MeshStandardMaterial({ color: 0x002966, roughness: 0.42, metalness: 0.18 });
  const matMid = new THREE.MeshStandardMaterial({ color: 0x0052CC, roughness: 0.36, metalness: 0.14 });
  const matBright = new THREE.MeshStandardMaterial({ color: 0x3385FF, roughness: 0.32, metalness: 0.12 });
  const matIce = new THREE.MeshStandardMaterial({ color: 0xCCE0FF, roughness: 0.48, metalness: 0.08 });
  const matWire = new THREE.MeshBasicMaterial({ color: 0x0066FF, wireframe: true, transparent: true, opacity: 0.34 });

  // Ground shadow disc
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 48),
    new THREE.MeshStandardMaterial({ color: 0xE5F0FF, roughness: 0.9, metalness: 0.0, transparent: true, opacity: 0.55 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.35;
  ground.receiveShadow = true;
  scene.add(ground);

  const root = new THREE.Group();
  scene.add(root);

  const modelGroups = [];

  // MODEL 0: Students — Geodesic Knowledge Globe & Locality Rings
  {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.18, 2), matMid);
    core.castShadow = true;
    g.add(core);
    const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(1.36, 1), matWire);
    g.add(cage);
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.03, 14, 72), matDeep);
    ring1.rotation.x = Math.PI / 2.4;
    g.add(ring1);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.022, 12, 72), matBright);
    ring2.rotation.x = Math.PI / 3.2;
    ring2.rotation.y = Math.PI / 4;
    g.add(ring2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const node = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), matIce);
      node.position.set(Math.cos(a) * 1.72, Math.sin(a) * 0.42, Math.sin(a) * 1.62);
      g.add(node);
    }
    root.add(g);
    modelGroups.push(g);
  }

  // MODEL 1: Parents — Terraced Neighborhood Compass & Structured Pathways
  {
    const g = new THREE.Group();
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.98, 0.24, 6), matIce);
    base1.position.y = -0.92;
    base1.receiveShadow = true;
    g.add(base1);
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.44, 0.28, 6), matBright);
    base2.position.y = -0.64;
    base2.castShadow = true;
    g.add(base2);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 1.35, 6), matDeep);
    hub.position.y = 0.16;
    hub.castShadow = true;
    g.add(hub);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.52, 6), matMid);
    crown.position.y = 1.1;
    crown.castShadow = true;
    g.add(crown);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55 + (i % 2) * 0.3, 0.42), i % 2 === 0 ? matMid : matIce);
      block.position.set(Math.cos(a) * 1.15, -0.25, Math.sin(a) * 1.15);
      block.rotation.y = -a;
      block.castShadow = true;
      g.add(block);
    }
    root.add(g);
    modelGroups.push(g);
  }

  // MODEL 2: Educational Institutions — Precision Architectural Campus Pavilion
  {
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.26, 2.2), matIce);
    plinth.position.y = -0.9;
    plinth.receiveShadow = true;
    g.add(plinth);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.12, 1.55), matMid);
    body.position.y = -0.2;
    body.castShadow = true;
    g.add(body);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.68, 1.12), matDeep);
    upper.position.set(-0.22, 0.7, 0);
    upper.castShadow = true;
    g.add(upper);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.12, 1.85), matBright);
    canopy.position.y = 0.38;
    canopy.castShadow = true;
    g.add(canopy);
    for (let i = -2; i <= 2; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.16, 12), matIce);
      col.position.set(i * 0.52, -0.2, 0.85);
      g.add(col);
    }
    root.add(g);
    modelGroups.push(g);
  }

  // MODEL 3: Learning & Event Organizers — Acoustic Amphitheater & Dome
  {
    const g = new THREE.Group();
    for (let r = 0; r < 3; r++) {
      const tier = new THREE.Mesh(
        new THREE.CylinderGeometry(1.75 - r * 0.32, 1.85 - r * 0.32, 0.22, 32),
        r === 0 ? matIce : (r === 1 ? matBright : matMid)
      );
      tier.position.y = -0.92 + r * 0.22;
      tier.castShadow = true;
      g.add(tier);
    }
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.12, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2),
      matDeep
    );
    dome.position.y = -0.26;
    dome.castShadow = true;
    g.add(dome);
    const domeWire = new THREE.Mesh(
      new THREE.SphereGeometry(1.24, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      matWire
    );
    domeWire.position.y = -0.26;
    g.add(domeWire);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.65, 12), matBright);
    spire.position.y = 1.12;
    g.add(spire);
    root.add(g);
    modelGroups.push(g);
  }

  const LABELS = [
    '01 / STUDENTS',
    '02 / PARENTS',
    '03 / INSTITUTIONS',
    '04 / ORGANIZERS'
  ];

  let activeIdx = 0;
  let targetRotX = 0;
  let targetRotY = 0;
  let isVisible = true;
  let rafId = null;

  modelGroups.forEach((g, idx) => {
    g.visible = idx === 0;
    g.scale.setScalar(idx === 0 ? 1 : 0.001);
  });

  function setModelIndex(idx) {
    const clamped = Math.max(0, Math.min(modelGroups.length - 1, idx));
    activeIdx = clamped;
    if (labelEl) labelEl.textContent = LABELS[clamped];
  }

  function resize() {
    const rect = wrap.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(wrap);

  wrap.addEventListener('pointermove', (e) => {
    if (reducedMotion || e.pointerType === 'touch') return;
    const rect = wrap.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    targetRotY = nx * 0.55;
    targetRotX = ny * 0.35;
  });

  wrap.addEventListener('pointerleave', () => {
    targetRotX = 0;
    targetRotY = 0;
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting;
    }, { threshold: 0.05 });
    io.observe(wrap);
  }

  let clock = 0;
  function animate() {
    rafId = requestAnimationFrame(animate);
    if (!isVisible) return;

    clock += reducedMotion ? 0 : 0.008;
    root.rotation.y += ((clock * 0.75 + targetRotY) - root.rotation.y) * 0.07;
    root.rotation.x += (targetRotX - root.rotation.x) * 0.07;

    modelGroups.forEach((g, idx) => {
      const targetScale = idx === activeIdx ? 1 : 0.001;
      const next = g.scale.x + (targetScale - g.scale.x) * (reducedMotion ? 1 : 0.14);
      g.scale.setScalar(next);
      g.visible = next > 0.02;
    });

    renderer.render(scene, camera);
  }

  animate();

  window.addEventListener('pagehide', () => {
    if (rafId) cancelAnimationFrame(rafId);
    ro.disconnect();
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    renderer.dispose();
  }, { once: true });

  window.ONBOARDS_HADRIAN_3D = {
    setModelIndex,
    getActiveIndex: () => activeIdx
  };
})();
