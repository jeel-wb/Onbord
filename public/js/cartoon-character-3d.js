/**
 * ONBOARDS — Continuous 3D Cartoon Character Controller (public/js/cartoon-character-3d.js)
 * Renders a stylized 3D cartoon student character holding and interacting with the
 * preserved ONBOARDS smartphone UI across all 5 scroll-controlled stages:
 *   0: Discover -> 1: Available Slots & Seats -> 2: Select -> 3: Sign-In -> 4: Confirm
 * Uses local vendored Three.js (../vendor/three/three.module.js). Zero external requests.
 */
import * as THREE from '../vendor/three/three.module.js';

function initCartoonCharacter3D() {
  const section = document.getElementById('ob-fx-wave-section');
  const canvas = document.getElementById('ob-cartoon-3d-canvas');
  if (!section || !canvas) return;

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 820;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isMobile,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch {
    canvas.hidden = true;
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0.15, 0.45, 4.4);

  // Studio 3-point lighting
  scene.add(new THREE.AmbientLight(0xe0ecff, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(2.8, 4.2, 4.2);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x60a5fa, 0.95);
  rim.position.set(-3.2, 2.0, -2.4);
  scene.add(rim);
  const fill = new THREE.PointLight(0xffedd5, 0.7, 10);
  fill.position.set(-1.5, 0.3, 2.8);
  scene.add(fill);

  const root = new THREE.Group();
  scene.add(root);

  // Subtle glowing orbit pedestal
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.028, 16, 64),
    new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.4
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -1.12;
  root.add(ring);

  // Stylized 3D Cartoon Student Character
  const character = new THREE.Group();
  character.position.set(-0.08, -0.22, 0);
  root.add(character);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6ad82, roughness: 0.55, metalness: 0.02 });
  const hoodieMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5, metalness: 0.05 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xeff6ff, roughness: 0.42 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.62 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.55 });

  // Torso (rounded hoodie)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.58, 12, 24), hoodieMat);
  torso.position.set(0, -0.22, 0);
  character.add(torso);

  // Hoodie collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.08, 12, 28), accentMat);
  collar.rotation.x = Math.PI / 2.2;
  collar.position.set(0, 0.32, 0.04);
  character.add(collar);

  // Head group (expressive tilt, look-at-phone, celebratory nod on confirm)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.80, 0.04);
  character.add(headGroup);

  headGroup.add(new THREE.Mesh(new THREE.SphereGeometry(0.41, 28, 28), skinMat));

  // Stylized hair cap + front swoosh
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.435, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.position.set(0, 0.04, -0.02);
  hairCap.rotation.x = -0.18;
  headGroup.add(hairCap);

  const hairFront = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.25, 8, 14), hairMat);
  hairFront.position.set(-0.08, 0.33, 0.23);
  hairFront.rotation.set(0, 0.25, 1.25);
  headGroup.add(hairFront);

  // Ears
  [-0.4, 0.4].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 14), skinMat);
    ear.position.set(ex, -0.02, 0);
    headGroup.add(ear);
  });

  // Eyes + glasses
  [-0.14, 0.14].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.066, 16, 16), eyeWhiteMat);
    eye.position.set(ex, 0.05, 0.35);
    headGroup.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 14), pupilMat);
    pupil.position.set(ex + 0.018, 0.04, 0.405);
    headGroup.add(pupil);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.014, 10, 24), glassMat);
    frame.position.set(ex, 0.05, 0.40);
    headGroup.add(frame);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.018, 0.018), glassMat);
  bridge.position.set(0, 0.06, 0.405);
  headGroup.add(bridge);

  // Smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.092, 0.016, 10, 20, Math.PI * 0.78),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.4 })
  );
  smile.position.set(0, -0.1, 0.37);
  smile.rotation.z = Math.PI + 0.34;
  headGroup.add(smile);

  // Left arm reaching toward the phone to cradle it
  const leftArmGroup = new THREE.Group();
  leftArmGroup.position.set(-0.42, 0.10, 0.08);
  character.add(leftArmGroup);

  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.50, 8, 16), hoodieMat);
  leftArm.position.set(0.06, -0.16, 0.24);
  leftArm.rotation.set(1.08, 0.18, 0.32);
  leftArmGroup.add(leftArm);

  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 16), skinMat);
  leftHand.position.set(0.24, -0.22, 0.56);
  leftArmGroup.add(leftHand);

  // Right arm reaching across to tap/select on the smartphone screen
  const rightArmGroup = new THREE.Group();
  rightArmGroup.position.set(0.42, 0.14, 0.10);
  character.add(rightArmGroup);

  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.56, 8, 16), hoodieMat);
  rightArm.position.set(0.18, -0.14, 0.28);
  rightArm.rotation.set(1.16, -0.45, -0.42);
  rightArmGroup.add(rightArm);

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.102, 16, 16), skinMat);
  rightHand.position.set(0.46, -0.18, 0.62);
  rightArmGroup.add(rightHand);

  const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.14, 8, 12), skinMat);
  finger.position.set(0.58, -0.15, 0.72);
  finger.rotation.set(1.38, -0.45, -0.35);
  rightArmGroup.add(finger);

  // Floating ambient accent orbs
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x2563eb,
    emissiveIntensity: 0.4,
    roughness: 0.22
  });
  const orbs = [
    { pos: [-1.05, 0.85, -0.5], r: 0.085 },
    { pos: [1.05, 0.92, -0.4], r: 0.075 },
    { pos: [-0.95, -0.68, 0.2], r: 0.065 }
  ].map((cfg) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(cfg.r, 16, 16), orbMat);
    m.position.set(...cfg.pos);
    root.add(m);
    return { mesh: m, baseY: cfg.pos[1] };
  });

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(180, Math.round(rect.width));
    const h = Math.max(240, Math.round(rect.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  let targetP = 0;
  let currentP = 0;
  let isVisible = true;
  let rafId = 0;

  // Exposed sync hook so mobile-demo-3d.js scroll & step clicks drive the character continuously
  window.__obCartoonSetProgress = function setProgress(p) {
    targetP = Math.max(0, Math.min(1, Number(p) || 0));
    if (prefersReduced) {
      currentP = targetP;
      applyPose(currentP, 0);
      renderer.render(scene, camera);
    } else if (!rafId && isVisible) {
      loop();
    }
  };

  function applyPose(p, timeSec) {
    const stageIdx = Math.min(4, Math.floor(p * 4.999));

    // Smooth camera orbit across 5 stages
    camera.position.x = 0.18 - Math.sin(p * Math.PI) * 0.28;
    camera.position.y = 0.46 - p * 0.14;
    camera.position.z = 4.35 - Math.sin(p * Math.PI) * 0.32;
    camera.lookAt(0.08, 0.05, 0.05);

    // Character looks attentively toward the phone on the right and celebrates on Confirm (stage 4)
    character.rotation.y = 0.34 - p * 0.12;
    headGroup.rotation.y = 0.28 + Math.sin(p * Math.PI * 2) * 0.07;
    headGroup.rotation.x = 0.08 - (stageIdx === 4 ? 0.14 : 0) + Math.sin(timeSec * 1.4) * 0.025;

    // Right arm tapping/selecting gesture synced continuously to scroll progress
    const tapWave = Math.sin(p * Math.PI * 5);
    rightArmGroup.rotation.x = -0.10 - Math.max(0, tapWave) * 0.24;
    rightArmGroup.rotation.y = -0.06 + tapWave * 0.14;
    rightArmGroup.rotation.z = stageIdx === 4 ? 0.28 : 0;

    // Left arm subtle cradle shift
    leftArmGroup.rotation.x = -0.04 + Math.sin(p * Math.PI * 2) * 0.08;

    ring.rotation.z = p * Math.PI * 1.5;
    orbs.forEach((o, i) => {
      o.mesh.position.y = o.baseY + Math.sin(timeSec * 1.3 + i * 2.1) * 0.07;
    });

    canvas.dataset.storyProgress = p.toFixed(3);
    canvas.dataset.storyStage = String(stageIdx);
  }

  if (prefersReduced) {
    applyPose(0, 0);
    renderer.render(scene, camera);
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      isVisible = Boolean(entries[0]?.isIntersecting);
      if (isVisible && !rafId) loop();
    },
    { rootMargin: '160px 0px' }
  );
  io.observe(section);

  function loop() {
    if (!isVisible) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(loop);
    const delta = targetP - currentP;
    const ease = Math.abs(delta) > 0.22 ? 0.34 : 0.16;
    currentP += delta * ease;
    if (Math.abs(targetP - currentP) < 0.001) currentP = targetP;
    applyPose(currentP, performance.now() * 0.001);
    renderer.render(scene, camera);
  }
  loop();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCartoonCharacter3D, { once: true });
} else {
  initCartoonCharacter3D();
}
