/* ===========================================================
   Selice · 启动页 3D 土星
   three.js 程序化生成：条纹球体 + 多层环带 + 光晕 + 拖拽旋转
   =========================================================== */
import * as THREE from 'three';

(function () {
  'use strict';

  const host = document.querySelector('.intro-planet-orbit');
  if (!host) return;

  // 若浏览器不支持 WebGL，保留原来的 CSS 土星降级方案
  try {
    const testCanvas = document.createElement('canvas');
    if (!(window.WebGLRenderingContext && (testCanvas.getContext('webgl2') || testCanvas.getContext('webgl')))) return;
  } catch (e) {
    return;
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmall = window.innerWidth < 760;

  /* ---------- 渲染器 / 场景 / 相机 ---------- */
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 1.15, 8.4);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const canvas = renderer.domElement;
  canvas.className = 'intro-saturn-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.classList.add('has-3d'); // 3D 就绪，隐藏 CSS 降级土星
  host.appendChild(canvas);

  /* ---------- 灯光 ---------- */
  scene.add(new THREE.AmbientLight(0xb9a7d6, 0.55));

  const keyLight = new THREE.DirectionalLight(0xfff3e2, 2.4);
  keyLight.position.set(-4, 5, 6);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xc9a8ff, 1.8);
  rimLight.position.set(5, -2, -6);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0xffd9b0, 0.9, 30);
  fillLight.position.set(3, 3, 4);
  scene.add(fillLight);

  /* ---------- 土星群 ---------- */
  const saturn = new THREE.Group();
  saturn.rotation.z = -0.32; // 轴倾角
  scene.add(saturn);

  /* 球体：程序化条纹纹理（CanvasTexture） */
  function makePlanetTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');

    // 底色：暖紫米色渐变
    const base = ctx.createLinearGradient(0, 0, 0, c.height);
    base.addColorStop(0, '#f6e6d8');
    base.addColorStop(0.28, '#e9d3cf');
    base.addColorStop(0.52, '#d8bcd0');
    base.addColorStop(0.74, '#c3a7c4');
    base.addColorStop(1, '#a98fae');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, c.width, c.height);

    // 横向云带：不同宽度与透明度
    const bands = [
      [0.10, 0.055, '#fff7ea', 0.50], [0.17, 0.032, '#c9a2b8', 0.35],
      [0.24, 0.070, '#f2ddc9', 0.42], [0.33, 0.026, '#a98aa8', 0.30],
      [0.40, 0.060, '#fbe9d6', 0.48], [0.50, 0.040, '#c1a0bd', 0.35],
      [0.57, 0.075, '#efdcc9', 0.40], [0.68, 0.030, '#a98baa', 0.32],
      [0.75, 0.058, '#f7e6d3', 0.44], [0.85, 0.036, '#b99ab8', 0.30],
      [0.92, 0.050, '#e8d3c8', 0.38]
    ];
    bands.forEach(([y, h, color, alpha]) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(0, y * c.height, c.width, h * c.height);
    });

    // 加入细微噪点模拟纸纹
    ctx.globalAlpha = 0.05;
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * c.width;
      const y = Math.random() * c.height;
      ctx.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#4a3b5c';
      ctx.fillRect(x, y, 1.5, 1.5);
    }
    ctx.globalAlpha = 1;

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }

  const planetGeo = new THREE.SphereGeometry(1.55, 96, 96);
  const planetMat = new THREE.MeshStandardMaterial({
    map: makePlanetTexture(),
    roughness: 0.86,
    metalness: 0.02
  });
  const planet = new THREE.Mesh(planetGeo, planetMat);
  saturn.add(planet);

  // 柔和大气层（背面渲染的略大球体）
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.62, 64, 64),
    new THREE.MeshBasicMaterial({
      color: 0xd9bff0,
      transparent: true,
      opacity: 0.10,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  saturn.add(atmosphere);

  /* ---------- 环带 ---------- */
  // 沿半径方向的明暗带纹理，含卡西尼缝（透明间隙）
  function makeRingTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 4;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    const bands = [
      [0.00, 0.07, 'rgba(226,210,196,0.30)'],
      [0.07, 0.14, 'rgba(255,242,224,0.82)'],
      [0.14, 0.31, 'rgba(246,228,208,0.72)'],
      [0.31, 0.36, 'rgba(120,100,112,0.12)'],  // 缝
      [0.36, 0.61, 'rgba(252,238,218,0.88)'],
      [0.61, 0.65, 'rgba(80,66,88,0.08)'],     // 卡西尼缝
      [0.65, 0.87, 'rgba(240,222,204,0.66)'],
      [0.87, 1.00, 'rgba(214,198,190,0.22)']
    ];
    bands.forEach(([s, e, color]) => {
      ctx.fillStyle = color;
      ctx.fillRect(s * c.width, 0, (e - s) * c.width, c.height);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const ringGroup = new THREE.Group();
  ringGroup.rotation.x = -Math.PI / 2 + 0.16; // 环带相对赤道略微倾斜
  saturn.add(ringGroup);

  const ringInner = 1.78;
  const ringOuter = 3.34;
  const ringGeo = new THREE.RingGeometry(ringInner, ringOuter, 256, 1);
  // RingGeometry 默认 UV 是方形映射，改为沿半径线性映射，让纹理按环带宽度铺开
  const pos = ringGeo.attributes.position;
  const uv = ringGeo.attributes.uv;
  for (let v = 0; v < pos.count; v++) {
    const r = Math.sqrt(pos.getX(v) ** 2 + pos.getY(v) ** 2);
    uv.setXY(v, (r - ringInner) / (ringOuter - ringInner), 0.5);
  }
  uv.needsUpdate = true;
  const ringMat = new THREE.MeshBasicMaterial({
    map: makeRingTexture(),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
    depthWrite: false
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.renderOrder = 3;
  ringGroup.add(ring);

  // 外缘细环线，增加层次
  const edgeGeo = new THREE.RingGeometry(3.38, 3.42, 200, 1);
  const edge = new THREE.Mesh(edgeGeo, new THREE.MeshBasicMaterial({
    color: 0xf3e8d8, side: THREE.DoubleSide, transparent: true, opacity: 0.4, depthWrite: false
  }));
  edge.renderOrder = 4;
  ringGroup.add(edge);

  /* ---------- 环绕的小卫星 / 星尘 ---------- */
  const dustGeo = new THREE.BufferGeometry();
  const dustCount = 260;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const r = 4.2 + Math.random() * 3.2;
    const a = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 2.4;
    dustPos[i * 3] = Math.cos(a) * r;
    dustPos[i * 3 + 1] = y;
    dustPos[i * 3 + 2] = Math.sin(a) * r;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0xefe3ff, size: 0.035, transparent: true, opacity: 0.75, depthWrite: false })
  );
  scene.add(dust);

  /* ---------- 尺寸自适应 ---------- */
  function resize() {
    const w = host.clientWidth || 360;
    const h = host.clientHeight || 360;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  /* ---------- 拖拽旋转 ---------- */
  let dragging = false;
  let lastX = 0, lastY = 0;
  let spinY = 0, spinX = 0;
  let velY = 0, velX = 0;
  const canvasEl = renderer.domElement;

  function onDown(e) {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvasEl.style.cursor = 'grabbing';
  }
  function onMove(e) {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    velY = dx * 0.006;
    velX = dy * 0.004;
    spinY += velY;
    spinX = Math.max(-0.5, Math.min(0.5, spinX + velX));
    lastX = e.clientX;
    lastY = e.clientY;
  }
  function onUp() {
    dragging = false;
    canvasEl.style.cursor = 'grab';
  }
  canvasEl.style.cursor = 'grab';
  canvasEl.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  canvasEl.addEventListener('pointercancel', onUp);

  /* ---------- 入场 + 动画循环 ---------- */
  const intro = document.getElementById('intro');
  let entersAt = performance.now() + 450;
  const clock = new THREE.Clock();
  let raf = 0;

  function animate() {
    raf = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    const elapsed = performance.now() - entersAt;

    // 整体位移入场由 CSS 容器动画负责；这里只做土星自身的环绕旋转入场
    const p = Math.min(1, Math.max(0, elapsed / 2600));
    const ease = 1 - Math.pow(1 - p, 3);
    // 环带从几乎侧向缓缓转到倾斜角，形成"环绕入场"的立体感
    ringGroup.rotation.x = (-Math.PI / 2 + 0.16) - (1 - ease) * 0.55;
    saturn.rotation.y = (1 - ease) * -0.7;

    if (!dragging) {
      // 惯性衰减
      spinY *= 0.94;
      spinX *= 0.94;
      // 自转 + 拖拽惯性
      planet.rotation.y += reduceMotion ? 0 : 0.0035;
      ringGroup.rotation.z += reduceMotion ? 0 : 0.0012;
      saturn.rotation.y += spinY;
      saturn.rotation.x += spinX;
    }

    // 悬浮呼吸
    if (!reduceMotion) {
      planet.position.y = Math.sin(t * 0.9) * 0.035;
      dust.rotation.y += 0.0006;
    }

    renderer.render(scene, camera);

    // 启动页移除后停止渲染，释放资源
    if (intro && !intro.isConnected) {
      cancelAnimationFrame(raf);
      renderer.dispose();
      planetGeo.dispose();
      if (planetMat.map) planetMat.map.dispose();
      planetMat.dispose();
      ringGeo.dispose();
      if (ringMat.map) ringMat.map.dispose();
      ringMat.dispose();
    }
  }
  animate();

  // 暴露给 intro.js：离场时驱动土星加速冲向镜头
  window.__saturnWarp = function () {
    const start = performance.now();
    const from = { x: saturn.position.x, y: saturn.position.y, z: saturn.position.z, s: saturn.scale.x };
    const dur = 1000;
    function warp(now) {
      const k = Math.min(1, (now - start) / dur);
      const e = k * k;
      saturn.position.set(from.x * (1 - e), from.y * (1 - e), from.z + e * 10);
      saturn.scale.setScalar(from.s + e * 3.4);
      saturn.rotation.y += 0.05;
      if (k < 1) requestAnimationFrame(warp);
    }
    requestAnimationFrame(warp);
  };
})();
