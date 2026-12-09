/**
 * ONBORDS — Human-Crafted 3D Architectural Orbital & Horizon Scene (js/onbord-3d.js)
 * Unslop Design Direction:
 * - Clean negative-space center so hero typography stays 100% legible
 * - Precision-tilted 3D architectural orbital rings + receding perspective horizon grid
 * - 5 Stream landmark satellites orbiting the outer perimeter
 * - WebGL1/WebGL2 primary renderer + automatic 2D-projected 3D Canvas fallback
 * - Full desktop mouse, tablet touch-drag, scroll camera depth, and prefers-reduced-motion support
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
  let activeStreamMode = 'All';

  const STREAM_MODES = {
    All:         { ring: [0.086, 0.439, 0.565], accent: [0.898, 0.659, 0.000], grid: [0.094, 0.078, 0.063], cssRing: '22, 112, 144', cssAccent: '229, 168, 0', cssGrid: '24, 20, 16', camOffset: 0.0, speedMult: 1.0 },
    Tuition:     { ring: [0.086, 0.439, 0.565], accent: [0.961, 0.753, 0.000], grid: [0.059, 0.369, 0.478], cssRing: '22, 112, 144', cssAccent: '245, 192, 0', cssGrid: '15, 94, 122', camOffset: -0.18, speedMult: 1.1 },
    Course:      { ring: [0.051, 0.580, 0.533], accent: [0.086, 0.439, 0.565], grid: [0.059, 0.463, 0.431], cssRing: '13, 148, 136', cssAccent: '22, 112, 144', cssGrid: '15, 118, 110', camOffset: -0.12, speedMult: 1.15 },
    Event:       { ring: [0.851, 0.467, 0.024], accent: [0.961, 0.620, 0.043], grid: [0.706, 0.325, 0.035], cssRing: '217, 119, 6', cssAccent: '245, 158, 11', cssGrid: '180, 83, 9', camOffset: -0.22, speedMult: 1.25 },
    Institution: { ring: [0.094, 0.078, 0.063], accent: [0.086, 0.439, 0.565], grid: [0.322, 0.294, 0.251], cssRing: '24, 20, 16', cssAccent: '22, 112, 144', cssGrid: '82, 75, 64', camOffset: 0.10, speedMult: 0.9 },
    Other:       { ring: [0.086, 0.439, 0.565], accent: [0.882, 0.114, 0.282], grid: [0.094, 0.078, 0.063], cssRing: '22, 112, 144', cssAccent: '225, 29, 72', cssGrid: '24, 20, 16', camOffset: -0.08, speedMult: 1.05 }
  };

  function getModeConfig() {
    return STREAM_MODES[activeStreamMode] || STREAM_MODES.All;
  }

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

  function buildArchitecturalGeometry(isHero, isMobile) {
    // 1. Three precision-tilted 3D orbital rings framing the perimeter (never crossing center text)
    const ringSpecs = isHero
      ? [
          { radius: isMobile ? 2.15 : 2.68, tiltX: 1.18, tiltZ: 0.22, segs: isMobile ? 64 : 96 },
          { radius: isMobile ? 2.45 : 3.05, tiltX: -0.95, tiltZ: -0.34, segs: isMobile ? 64 : 96 },
          { radius: isMobile ? 1.85 : 2.32, tiltX: 0.62, tiltZ: -0.48, segs: isMobile ? 56 : 84 }
        ]
      : [
          { radius: 1.95, tiltX: 1.05, tiltZ: 0.2, segs: 64 },
          { radius: 2.25, tiltX: -0.85, tiltZ: -0.28, segs: 64 }
        ];

    const ringLines = [];
    ringSpecs.forEach(function (spec) {
      const pts = [];
      for (let i = 0; i <= spec.segs; i++) {
        const a = (i / spec.segs) * Math.PI * 2;
        const x0 = Math.cos(a) * spec.radius;
        const y0 = 0;
        const z0 = Math.sin(a) * spec.radius;
        // Tilt around X then Z
        const c1 = Math.cos(spec.tiltX), s1 = Math.sin(spec.tiltX);
        const y1 = y0 * c1 - z0 * s1;
        const z1 = y0 * s1 + z0 * c1;
        const c2 = Math.cos(spec.tiltZ), s2 = Math.sin(spec.tiltZ);
        const x2 = x0 * c2 - y1 * s2;
        const y2 = x0 * s2 + y1 * c2;
        pts.push([x2, y2, z1]);
      }
      for (let i = 0; i < spec.segs; i++) {
        ringLines.push(pts[i], pts[i + 1]);
      }
    });

    // 2. Grounded 3D Architectural Horizon Grid (lower plane, calm spatial depth)
    const gridLines = [];
    if (isHero) {
      const halfW = isMobile ? 3.2 : 4.6;
      const step = isMobile ? 0.8 : 0.65;
      const floorY = -1.42;
      for (let x = -halfW; x <= halfW + 0.01; x += step) {
        gridLines.push([x, floorY, -3.2], [x, floorY, 2.2]);
      }
      for (let z = -3.2; z <= 2.2 + 0.01; z += step) {
        gridLines.push([-halfW, floorY, z], [halfW, floorY, z]);
      }
    }

    // 3. Five Stream Landmark Satellites orbiting outer rings
    const satellites = [
      { radius: isMobile ? 2.15 : 2.68, tiltX: 1.18, tiltZ: 0.22, speed: 0.22, phase: 0.3 },
      { radius: isMobile ? 2.45 : 3.05, tiltX: -0.95, tiltZ: -0.34, speed: -0.18, phase: 1.6 },
      { radius: isMobile ? 1.85 : 2.32, tiltX: 0.62, tiltZ: -0.48, speed: 0.26, phase: 2.9 },
      { radius: isMobile ? 2.15 : 2.68, tiltX: 1.18, tiltZ: 0.22, speed: 0.22, phase: 4.1 },
      { radius: isMobile ? 2.45 : 3.05, tiltX: -0.95, tiltZ: -0.34, speed: -0.18, phase: 5.2 }
    ];

    return { ringLines, gridLines, satellites };
  }

  function evalSatellitePos(sat, timeSec) {
    const a = sat.phase + timeSec * sat.speed;
    const x0 = Math.cos(a) * sat.radius;
    const z0 = Math.sin(a) * sat.radius;
    const c1 = Math.cos(sat.tiltX), s1 = Math.sin(sat.tiltX);
    const y1 = -z0 * s1;
    const z1 = z0 * c1;
    const c2 = Math.cos(sat.tiltZ), s2 = Math.sin(sat.tiltZ);
    return [x0 * c2 - y1 * s2, x0 * s2 + y1 * c2, z1];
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
      '  vDepth = clamp((-p2.z - 1.5) / 5.4, 0.0, 1.0);',
      '  gl_Position = uProj * vec4(p2, 1.0);',
      '  gl_PointSize = uPointSize * (1.25 - vDepth * 0.45);',
      '}'
    ].join('\n');

    const fragSrc = [
      'precision mediump float;',
      'uniform vec4 uColor;',
      'varying float vDepth;',
      'void main() {',
      '  float alpha = uColor.a * (1.0 - vDepth * 0.58);',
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
    const geom = buildArchitecturalGeometry(options.isHero, isMobile);

    const ringArr = new Float32Array(geom.ringLines.length * 3);
    for (let i = 0; i < geom.ringLines.length; i++) {
      ringArr[i * 3] = geom.ringLines[i][0];
      ringArr[i * 3 + 1] = geom.ringLines[i][1];
      ringArr[i * 3 + 2] = geom.ringLines[i][2];
    }
    const ringBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ringBuf);
    gl.bufferData(gl.ARRAY_BUFFER, ringArr, gl.STATIC_DRAW);

    const gridArr = new Float32Array(geom.gridLines.length * 3);
    for (let i = 0; i < geom.gridLines.length; i++) {
      gridArr[i * 3] = geom.gridLines[i][0];
      gridArr[i * 3 + 1] = geom.gridLines[i][1];
      gridArr[i * 3 + 2] = geom.gridLines[i][2];
    }
    const gridBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf);
    gl.bufferData(gl.ARRAY_BUFFER, gridArr, gl.STATIC_DRAW);

    const satArr = new Float32Array(geom.satellites.length * 3);
    const satBuf = gl.createBuffer();

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let proj = mat4Perspective(Math.PI / 4, 1, 0.1, 25);

    function resize() {
      const dpr = Math.min(global.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      const w = Math.max(1, Math.round(host.clientWidth * dpr));
      const h = Math.max(1, Math.round(host.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      proj = mat4Perspective(Math.PI / 4, canvas.width / Math.max(1, canvas.height), 0.1, 25);
    }

    function render(rx, ry, camZ, timeSec) {
      const mc = getModeConfig();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog);
      gl.uniformMatrix4fv(uProj, false, proj);
      gl.uniform1f(uRx, rx);
      gl.uniform1f(uRy, ry);
      gl.uniform1f(uCamZ, camZ);
      gl.enableVertexAttribArray(aPos);

      // 1. Grounded architectural horizon grid (subtle)
      if (geom.gridLines.length) {
        gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf);
        gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
        gl.uniform1f(uPointSize, 1.0);
        gl.uniform4f(uColor, mc.grid[0], mc.grid[1], mc.grid[2], 0.085);
        gl.drawArrays(gl.LINES, 0, geom.gridLines.length);
      }

      // 2. Precision 3D orbital rings
      gl.bindBuffer(gl.ARRAY_BUFFER, ringBuf);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.uniform1f(uPointSize, 1.0);
      gl.uniform4f(uColor, mc.ring[0], mc.ring[1], mc.ring[2], options.isHero ? 0.30 : 0.18);
      gl.drawArrays(gl.LINES, 0, geom.ringLines.length);

      // 3. Orbiting 5 Stream satellites
      for (let i = 0; i < geom.satellites.length; i++) {
        const p = evalSatellitePos(geom.satellites[i], timeSec);
        satArr[i * 3] = p[0];
        satArr[i * 3 + 1] = p[1];
        satArr[i * 3 + 2] = p[2];
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, satBuf);
      gl.bufferData(gl.ARRAY_BUFFER, satArr, gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.uniform1f(uPointSize, isMobile ? 8.0 : 11.0);
      gl.uniform4f(uColor, mc.accent[0], mc.accent[1], mc.accent[2], options.isHero ? 0.85 : 0.5);
      gl.drawArrays(gl.POINTS, 0, geom.satellites.length);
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
    const geom = buildArchitecturalGeometry(options.isHero, isMobile);
    let w = 1, h = 1;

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
      const mc = getModeConfig();
      ctx.clearRect(0, 0, w, h);

      if (geom.gridLines.length) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(' + mc.cssGrid + ', 0.08)';
        ctx.beginPath();
        for (let i = 0; i < geom.gridLines.length; i += 2) {
          const rA = rotatePoint(geom.gridLines[i][0], geom.gridLines[i][1], geom.gridLines[i][2], rx, ry);
          const rB = rotatePoint(geom.gridLines[i + 1][0], geom.gridLines[i + 1][1], geom.gridLines[i + 1][2], rx, ry);
          const sA = project(rA[0], rA[1], rA[2], camZ);
          const sB = project(rB[0], rB[1], rB[2], camZ);
          ctx.moveTo(sA[0], sA[1]);
          ctx.lineTo(sB[0], sB[1]);
        }
        ctx.stroke();
      }

      ctx.lineWidth = 1.3;
      ctx.strokeStyle = 'rgba(' + mc.cssRing + ', ' + (options.isHero ? '0.28' : '0.16') + ')';
      ctx.beginPath();
      for (let i = 0; i < geom.ringLines.length; i += 2) {
        const rA = rotatePoint(geom.ringLines[i][0], geom.ringLines[i][1], geom.ringLines[i][2], rx, ry);
        const rB = rotatePoint(geom.ringLines[i + 1][0], geom.ringLines[i + 1][1], geom.ringLines[i + 1][2], rx, ry);
        const sA = project(rA[0], rA[1], rA[2], camZ);
        const sB = project(rB[0], rB[1], rB[2], camZ);
        ctx.moveTo(sA[0], sA[1]);
        ctx.lineTo(sB[0], sB[1]);
      }
      ctx.stroke();

      for (let i = 0; i < geom.satellites.length; i++) {
        const pos = evalSatellitePos(geom.satellites[i], timeSec);
        const rP = rotatePoint(pos[0], pos[1], pos[2], rx, ry);
        const sP = project(rP[0], rP[1], rP[2], camZ);
        ctx.fillStyle = 'rgba(' + mc.cssAccent + ', 0.88)';
        ctx.beginPath();
        ctx.arc(sP[0], sP[1], isMobile ? 4 : 5.5, 0, Math.PI * 2);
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

    let targetMouseX = 0, targetMouseY = 0, currentMouseX = 0, currentMouseY = 0;
    let angleY = 0.25, timeSec = 0, onScreen = true, rafId = 0, running = false;
    let lastTime = performance.now(), isTouching = false;

    const heroInner = options.isHero ? host.querySelector('.hero-inner') : null;
    const heroLayers = options.isHero ? {
      title: host.querySelector('.hero-title'),
      sticker: host.querySelector('.hero-sticker')
    } : null;

    function updateTargetFromCoords(clientX, clientY) {
      const r = host.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (clientY < r.top || clientY > r.bottom) return;
      targetMouseX = Math.max(-1, Math.min(1, ((clientX - r.left) / r.width - 0.5) * 2));
      targetMouseY = Math.max(-1, Math.min(1, ((clientY - r.top) / r.height - 0.5) * 2));
    }

    function onPointerMove(e) {
      if (reducedMotion) return;
      if (e.pointerType === 'mouse') {
        if (!isFinePointer) return;
        updateTargetFromCoords(e.clientX, e.clientY);
      } else if (isTouching) {
        updateTargetFromCoords(e.clientX, e.clientY);
      }
    }

    function onHostPointerDown(e) {
      if (reducedMotion || e.pointerType === 'mouse') return;
      isTouching = true;
      updateTargetFromCoords(e.clientX, e.clientY);
    }

    function onHostPointerEnd() {
      if (!isTouching) return;
      isTouching = false;
      targetMouseX *= 0.25;
      targetMouseY *= 0.25;
    }

    global.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerdown', onHostPointerDown, { passive: true });
    global.addEventListener('pointerup', onHostPointerEnd, { passive: true });
    global.addEventListener('pointercancel', onHostPointerEnd, { passive: true });

    renderer.resize();

    function drawFrame(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const mc = getModeConfig();

      if (!reducedMotion) {
        angleY += dt * (options.isHero ? 0.09 * mc.speedMult : 0.07);
        timeSec += dt * mc.speedMult;
      }
      currentMouseX += (targetMouseX - currentMouseX) * 0.06;
      currentMouseY += (targetMouseY - currentMouseY) * 0.06;

      const scrollProgress = options.isHero
        ? Math.min(1, Math.max(0, global.scrollY / Math.max(1, host.offsetHeight || 700)))
        : 0;
      const rx = 0.16 + currentMouseY * 0.18 + scrollProgress * 0.24;
      const ry = angleY + currentMouseX * 0.28 + scrollProgress * 0.36;
      const camZ = 4.45 + (options.isHero ? mc.camOffset : 0) - scrollProgress * 0.45;

      renderer.render(rx, ry, camZ, timeSec);

      if (heroInner && !reducedMotion && (isFinePointer || isTouching || Math.abs(currentMouseX) > 0.01 || Math.abs(currentMouseY) > 0.01)) {
        const tx = (-currentMouseX * 7).toFixed(2);
        const ty = (-currentMouseY * 5).toFixed(2);
        const rX = (-currentMouseY * 1.8).toFixed(2);
        const rY = (currentMouseX * 2.2).toFixed(2);
        heroInner.style.transform =
          'perspective(1200px) translate3d(' + tx + 'px,' + ty + 'px,0) rotateX(' + rX + 'deg) rotateY(' + rY + 'deg)';
        if (heroLayers && heroLayers.title) {
          heroLayers.title.style.transform = 'translate3d(' + (-currentMouseX * 4).toFixed(2) + 'px,' + (-currentMouseY * 3).toFixed(2) + 'px,14px)';
        }
        if (heroLayers && heroLayers.sticker) {
          heroLayers.sticker.style.transform = 'translate3d(' + (currentMouseX * 10).toFixed(2) + 'px,' + (currentMouseY * 8).toFixed(2) + 'px,22px)';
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
      if (running || reducedMotion) { drawFrame(performance.now()); return; }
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
      else { stop(); if (reducedMotion) drawFrame(performance.now()); }
    }

    const io = new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      sync();
    }, { threshold: 0 });
    io.observe(host);

    doc.addEventListener('visibilitychange', sync);
    function onResizeOrRotate() {
      renderer.resize();
      drawFrame(performance.now());
    }
    global.addEventListener('resize', onResizeOrRotate, { passive: true });
    global.addEventListener('orientationchange', function () {
      setTimeout(onResizeOrRotate, 120);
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
        host.removeEventListener('pointerdown', onHostPointerDown);
        global.removeEventListener('pointerup', onHostPointerEnd);
        global.removeEventListener('pointercancel', onHostPointerEnd);
        global.removeEventListener('resize', onResizeOrRotate);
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
    },
    setStreamMode: function (mode) {
      activeStreamMode = (mode && STREAM_MODES[mode]) ? mode : 'All';
      instances.forEach(function (inst) { inst.sync(); });
    },
    getStreamMode: function () {
      return activeStreamMode;
    }
  };
})(window);
