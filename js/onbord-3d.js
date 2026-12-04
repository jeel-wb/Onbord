/**
 * ONBORD — Interactive 3D WebGL Spatial Constellation & Scroll Camera (js/onbord-3d.js)
 * Features:
 * - Dual-layer WebGL1/WebGL2 3D Geodesic Lattice + 5 Orbiting 3D Stream Octahedra
 * - Automatic 2D-projected 3D Canvas fallback if WebGL is unavailable (never a black screen)
 * - Scroll-based 3D camera zoom & rotation + mouse-responsive parallax on layered hero elements
 * - Lighter, battery-friendly orbit on mobile (<768px / coarse pointer)
 * - IntersectionObserver + visibilitychange lifecycle gating + prefers-reduced-motion support
 */
(function (global) {
  'use strict';

  const doc = global.document;
  const sysReduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFinePointer = global.matchMedia && global.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function getStoredReduce() {
    try {
      return Boolean(JSON.parse(localStorage.getItem('onbord-reduce-motion')));
    } catch (_e) {
      return false;
    }
  }

  let reducedMotion = sysReduce || getStoredReduce();
  const instances = [];

  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  }

  function rotatePoint(x, y, z, rx, ry) {
    const cy = Math.cos(ry);
    const sy = Math.sin(ry);
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const cx = Math.cos(rx);
    const sx = Math.sin(rx);
    const y2 = y * cx - z1 * sx;
    const z2 = y * sx + z1 * cx;
    return [x1, y2, z2];
  }

  function buildLatticeGeometry(isHero, isMobile) {
    const count = isHero ? (isMobile ? 28 : 52) : (isMobile ? 16 : 26);
    const nodes = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const y = 1 - 2 * t;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const r = (isHero ? 1.68 : 1.4) + (i % 3) * 0.24;
      nodes.push({
        x: Math.cos(theta) * radiusAtY * r,
        y: y * r * 0.72,
        z: Math.sin(theta) * radiusAtY * r,
        size: (i % 4 === 0) ? 6.2 : 3.6
      });
    }

    const edges = [];
    const maxDist = isHero ? (isMobile ? 1.4 : 1.2) : 1.38;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dz = nodes[i].z - nodes[j].z;
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) < maxDist) {
          edges.push(i, j);
        }
      }
    }

    // 5 Orbiting 3D Stream Octahedra (Tuition, Course, Event, Institution, Other)
    const octBaseVerts = [
      [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]
    ];
    const octEdgePairs = [
      [0, 2], [0, 3], [0, 4], [0, 5],
      [1, 2], [1, 3], [1, 4], [1, 5],
      [2, 4], [4, 3], [3, 5], [5, 2]
    ];
    const streamOrbits = [
      { radius: 2.15, y: 0.55, speed: 0.35, phase: 0.0, scale: 0.22 },
      { radius: 2.35, y: -0.45, speed: -0.28, phase: 1.3, scale: 0.20 },
      { radius: 1.95, y: 0.85, speed: 0.24, phase: 2.5, scale: 0.18 },
      { radius: 2.45, y: 0.15, speed: -0.22, phase: 3.8, scale: 0.23 },
      { radius: 2.05, y: -0.78, speed: 0.31, phase: 5.0, scale: 0.19 }
    ];

    return { nodes, edges, octBaseVerts, octEdgePairs, streamOrbits };
  }

  function createWebGLScene(canvas, host, options) {
    const gl = canvas.getContext('webgl2', {
      alpha: true, antialias: true, depth: true, premultipliedAlpha: true, powerPreference: 'high-performance'
    }) || canvas.getContext('webgl', {
      alpha: true, antialias: true, depth: true, premultipliedAlpha: true
    });
    if (!gl) return null;

    const vertSrc = [
      'attribute vec3 aPos;',
      'uniform mat4 uProj;',
      'uniform float uRx;',
      'uniform float uRy;',
      'uniform float uCamZ;',
      'uniform float uPointSize;',
      'varying float vDepth;',
      'void main() {',
      '  float cy = cos(uRy); float sy = sin(uRy);',
      '  vec3 p1 = vec3(aPos.x * cy + aPos.z * sy, aPos.y, -aPos.x * sy + aPos.z * cy);',
      '  float cx = cos(uRx); float sx = sin(uRx);',
      '  vec3 p2 = vec3(p1.x, p1.y * cx - p1.z * sx, p1.y * sx + p1.z * cx);',
      '  p2.z -= uCamZ;',
      '  vDepth = clamp((-p2.z - 1.8) / 4.6, 0.0, 1.0);',
      '  gl_Position = uProj * vec4(p2, 1.0);',
      '  gl_PointSize = uPointSize * (1.2 - vDepth * 0.45);',
      '}'
    ].join('\n');

    const fragSrc = [
      'precision mediump float;',
      'uniform vec4 uColor;',
      'varying float vDepth;',
      'void main() {',
      '  float alpha = uColor.a * (1.0 - vDepth * 0.5);',
      '  gl_FragColor = vec4(uColor.rgb * alpha, alpha);',
      '}'
    ].join('\n');

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
      return sh;
    }

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl.deleteProgram(prog); return null; }

    const aPos = gl.getAttribLocation(prog, 'aPos');
    const uProj = gl.getUniformLocation(prog, 'uProj');
    const uRx = gl.getUniformLocation(prog, 'uRx');
    const uRy = gl.getUniformLocation(prog, 'uRy');
    const uCamZ = gl.getUniformLocation(prog, 'uCamZ');
    const uPointSize = gl.getUniformLocation(prog, 'uPointSize');
    const uColor = gl.getUniformLocation(prog, 'uColor');

    const isMobile = global.innerWidth < 768;
    const geom = buildLatticeGeometry(options.isHero, isMobile);

    const linePositions = new Float32Array(geom.edges.length * 3);
    for (let i = 0; i < geom.edges.length; i++) {
      const n = geom.nodes[geom.edges[i]];
      linePositions[i * 3] = n.x;
      linePositions[i * 3 + 1] = n.y;
      linePositions[i * 3 + 2] = n.z;
    }

    const nodePositions = new Float32Array(geom.nodes.length * 3);
    for (let i = 0; i < geom.nodes.length; i++) {
      const n = geom.nodes[i];
      nodePositions[i * 3] = n.x;
      nodePositions[i * 3 + 1] = n.y;
      nodePositions[i * 3 + 2] = n.z;
    }

    const lineBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
    gl.bufferData(gl.ARRAY_BUFFER, linePositions, gl.STATIC_DRAW);

    const nodeBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, nodeBuf);
    gl.bufferData(gl.ARRAY_BUFFER, nodePositions, gl.STATIC_DRAW);

    const octVertCount = geom.streamOrbits.length * geom.octEdgePairs.length * 2;
    const octPositions = new Float32Array(octVertCount * 3);
    const octBuf = gl.createBuffer();

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let proj = mat4Perspective(Math.PI / 4, 1, 0.1, 20);

    function resize() {
      const dpr = Math.min(global.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      const w = Math.max(1, Math.round(host.clientWidth * dpr));
      const h = Math.max(1, Math.round(host.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      proj = mat4Perspective(Math.PI / 4, canvas.width / Math.max(1, canvas.height), 0.1, 20);
    }

    function updateOctahedra(timeSec) {
      let ptr = 0;
      for (let s = 0; s < geom.streamOrbits.length; s++) {
        const orb = geom.streamOrbits[s];
        const a = orb.phase + timeSec * orb.speed;
        const cx = Math.cos(a) * orb.radius;
        const cz = Math.sin(a) * orb.radius;
        const cy = orb.y + Math.sin(timeSec * 0.8 + orb.phase) * 0.12;
        const localRx = timeSec * 0.7 + s;
        const localRy = timeSec * 0.9 - s;

        for (let e = 0; e < geom.octEdgePairs.length; e++) {
          const pA = geom.octBaseVerts[geom.octEdgePairs[e][0]];
          const pB = geom.octBaseVerts[geom.octEdgePairs[e][1]];
          const rA = rotatePoint(pA[0] * orb.scale, pA[1] * orb.scale, pA[2] * orb.scale, localRx, localRy);
          const rB = rotatePoint(pB[0] * orb.scale, pB[1] * orb.scale, pB[2] * orb.scale, localRx, localRy);

          octPositions[ptr++] = cx + rA[0];
          octPositions[ptr++] = cy + rA[1];
          octPositions[ptr++] = cz + rA[2];
          octPositions[ptr++] = cx + rB[0];
          octPositions[ptr++] = cy + rB[1];
          octPositions[ptr++] = cz + rB[2];
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, octBuf);
      gl.bufferData(gl.ARRAY_BUFFER, octPositions, gl.DYNAMIC_DRAW);
    }

    function render(rx, ry, camZ, timeSec) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog);
      gl.uniformMatrix4fv(uProj, false, proj);
      gl.uniform1f(uRx, rx);
      gl.uniform1f(uRy, ry);
      gl.uniform1f(uCamZ, camZ);
      gl.enableVertexAttribArray(aPos);

      // 1. Geodesic lattice lines
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.uniform1f(uPointSize, 1.0);
      gl.uniform4f(uColor, 0.388, 0.4, 0.945, options.isHero ? 0.25 : 0.16);
      gl.drawArrays(gl.LINES, 0, geom.edges.length);

      // 2. Orbiting 3D Stream Octahedra (violet accent)
      if (options.isHero) {
        updateOctahedra(timeSec);
        gl.bindBuffer(gl.ARRAY_BUFFER, octBuf);
        gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
        gl.uniform4f(uColor, 0.486, 0.227, 0.929, 0.42);
        gl.drawArrays(gl.LINES, 0, octVertCount);
      }

      // 3. Spatial nodes
      gl.bindBuffer(gl.ARRAY_BUFFER, nodeBuf);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.uniform1f(uPointSize, isMobile ? 5.5 : 7.5);
      gl.uniform4f(uColor, 0.31, 0.275, 0.898, options.isHero ? 0.54 : 0.34);
      gl.drawArrays(gl.POINTS, 0, geom.nodes.length);
    }

    function destroy() {
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    }

    return { resize, render, destroy };
  }

  function createCanvas2DFallback(canvas, host, options) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const isMobile = global.innerWidth < 768;
    const geom = buildLatticeGeometry(options.isHero, isMobile);
    let w = 1;
    let h = 1;

    function resize() {
      const dpr = Math.min(global.devicePixelRatio || 1, 1.5);
      w = Math.max(1, host.clientWidth);
      h = Math.max(1, host.clientHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function project(x, y, z, camZ) {
      const fov = Math.min(w, h) * 0.92;
      const dist = camZ - z;
      const scale = fov / Math.max(1.2, dist);
      return [w * 0.5 + x * scale, h * 0.5 - y * scale, dist];
    }

    function render(rx, ry, camZ, timeSec) {
      ctx.clearRect(0, 0, w, h);
      const pts = geom.nodes.map(function (n) {
        const r = rotatePoint(n.x, n.y, n.z, rx, ry);
        return project(r[0], r[1], r[2], camZ);
      });

      ctx.lineWidth = 1;
      ctx.strokeStyle = options.isHero ? 'rgba(99, 102, 241, 0.22)' : 'rgba(99, 102, 241, 0.15)';
      ctx.beginPath();
      for (let i = 0; i < geom.edges.length; i += 2) {
        const a = pts[geom.edges[i]];
        const b = pts[geom.edges[i + 1]];
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
      }
      ctx.stroke();

      if (options.isHero) {
        ctx.strokeStyle = 'rgba(124, 58, 237, 0.36)';
        ctx.beginPath();
        for (let s = 0; s < geom.streamOrbits.length; s++) {
          const orb = geom.streamOrbits[s];
          const a = orb.phase + timeSec * orb.speed;
          const cx = Math.cos(a) * orb.radius;
          const cz = Math.sin(a) * orb.radius;
          const cy = orb.y + Math.sin(timeSec * 0.8 + orb.phase) * 0.12;
          const localRx = timeSec * 0.7 + s;
          const localRy = timeSec * 0.9 - s;
          for (let e = 0; e < geom.octEdgePairs.length; e++) {
            const pA = geom.octBaseVerts[geom.octEdgePairs[e][0]];
            const pB = geom.octBaseVerts[geom.octEdgePairs[e][1]];
            const rA = rotatePoint(pA[0] * orb.scale, pA[1] * orb.scale, pA[2] * orb.scale, localRx, localRy);
            const rB = rotatePoint(pB[0] * orb.scale, pB[1] * orb.scale, pB[2] * orb.scale, localRx, localRy);
            const wA = rotatePoint(cx + rA[0], cy + rA[1], cz + rA[2], rx, ry);
            const wB = rotatePoint(cx + rB[0], cy + rB[1], cz + rB[2], rx, ry);
            const sA = project(wA[0], wA[1], wA[2], camZ);
            const sB = project(wB[0], wB[1], wB[2], camZ);
            ctx.moveTo(sA[0], sA[1]);
            ctx.lineTo(sB[0], sB[1]);
          }
        }
        ctx.stroke();
      }

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const alpha = Math.max(0.18, Math.min(0.6, 1.15 - p[2] / 6.0));
        ctx.fillStyle = (i % 3 === 0)
          ? 'rgba(124, 58, 237, ' + alpha.toFixed(2) + ')'
          : 'rgba(79, 70, 229, ' + alpha.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(p[0], p[1], geom.nodes[i].size * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    return { resize, render, destroy: function () {} };
  }

  function mountScene(host, options) {
    if (!host) return null;
    const canvas = doc.createElement('canvas');
    canvas.className = options.className;
    canvas.setAttribute('aria-hidden', 'true');
    host.insertBefore(canvas, host.firstChild);

    let renderer = null;
    try { renderer = createWebGLScene(canvas, host, options); } catch (_e) { renderer = null; }
    if (!renderer) renderer = createCanvas2DFallback(canvas, host, options);
    if (!renderer) { canvas.remove(); return null; }

    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let angleY = 0.25;
    let timeSec = 0;
    let onScreen = true;
    let rafId = 0;
    let running = false;
    let lastTime = performance.now();

    const heroInner = options.isHero ? host.querySelector('.hero-inner') : null;
    const heroLayers = options.isHero ? {
      label: host.querySelector('.hero-label'),
      title: host.querySelector('.hero-title'),
      sub: host.querySelector('.hero-sub'),
      cta: host.querySelector('.hero-cta'),
      sticker: host.querySelector('.hero-sticker')
    } : null;

    function onPointerMove(e) {
      if (!isFinePointer || reducedMotion) return;
      const r = host.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom) return;
      targetMouseX = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      targetMouseY = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    }

    if (isFinePointer) {
      global.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    renderer.resize();

    function drawFrame(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!reducedMotion) {
        angleY += dt * (options.isHero ? 0.14 : 0.10);
        timeSec += dt;
      }
      currentMouseX += (targetMouseX - currentMouseX) * 0.06;
      currentMouseY += (targetMouseY - currentMouseY) * 0.06;

      // Scroll-based camera depth & subtle tilt
      const scrollProgress = options.isHero
        ? Math.min(1, Math.max(0, global.scrollY / Math.max(1, host.offsetHeight || 700)))
        : 0;
      const rx = 0.18 + currentMouseY * 0.22 + scrollProgress * 0.28;
      const ry = angleY + currentMouseX * 0.35 + scrollProgress * 0.45;
      const camZ = 4.25 - scrollProgress * 0.55;

      renderer.render(rx, ry, camZ, timeSec);

      if (heroInner && isFinePointer && !reducedMotion) {
        const tx = (-currentMouseX * 9).toFixed(2);
        const ty = (-currentMouseY * 7).toFixed(2);
        const rX = (-currentMouseY * 2.4).toFixed(2);
        const rY = (currentMouseX * 2.8).toFixed(2);
        heroInner.style.transform =
          'perspective(1200px) translate3d(' + tx + 'px,' + ty + 'px,0) rotateX(' + rX + 'deg) rotateY(' + rY + 'deg)';
        if (heroLayers.title) {
          heroLayers.title.style.transform = 'translate3d(' + (-currentMouseX * 5).toFixed(2) + 'px,' + (-currentMouseY * 4).toFixed(2) + 'px,18px)';
        }
        if (heroLayers.sticker) {
          heroLayers.sticker.style.transform = 'translate3d(' + (currentMouseX * 14).toFixed(2) + 'px,' + (currentMouseY * 12).toFixed(2) + 'px,28px)';
        }
      } else if (heroInner && reducedMotion) {
        heroInner.style.transform = '';
        if (heroLayers && heroLayers.title) heroLayers.title.style.transform = '';
        if (heroLayers && heroLayers.sticker) heroLayers.sticker.style.transform = '';
      }
    }

    function loop(now) {
      rafId = requestAnimationFrame(loop);
      drawFrame(now);
    }

    function start() {
      if (running || reducedMotion) {
        drawFrame(performance.now());
        return;
      }
      running = true;
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }

    function stop() {
      running = false;
      cancelAnimationFrame(rafId);
    }

    function sync() {
      if (onScreen && !doc.hidden && !reducedMotion) start();
      else {
        stop();
        if (reducedMotion) drawFrame(performance.now());
      }
    }

    const io = new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      sync();
    }, { threshold: 0 });
    io.observe(host);

    doc.addEventListener('visibilitychange', sync);
    global.addEventListener('resize', function () {
      renderer.resize();
      drawFrame(performance.now());
    }, { passive: true });

    drawFrame(performance.now());
    sync();

    const api = {
      sync: sync,
      destroy: function () {
        stop();
        io.disconnect();
        doc.removeEventListener('visibilitychange', sync);
        global.removeEventListener('pointermove', onPointerMove);
        renderer.destroy();
        canvas.remove();
      }
    };
    instances.push(api);
    return api;
  }

  function init3D() {
    const hero = doc.querySelector('.hero');
    if (hero) mountScene(hero, { isHero: true, className: 'hero-3d-canvas' });
    const phead = doc.querySelector('.phead');
    if (phead) mountScene(phead, { isHero: false, className: 'phead-3d-canvas' });
  }

  doc.addEventListener('DOMContentLoaded', init3D);

  if (global.ONBORD_MOTION && typeof global.ONBORD_MOTION.onReduceChange === 'function') {
    global.ONBORD_MOTION.onReduceChange(function (flag) {
      reducedMotion = Boolean(flag);
      instances.forEach(function (inst) { inst.sync(); });
    });
  }

  global.ONBORD_3D = {
    setReducedMotion: function (flag) {
      reducedMotion = Boolean(flag);
      instances.forEach(function (inst) { inst.sync(); });
    }
  };
})(window);
