/* ===========================================================
   Selice · 宇宙启动页逻辑
   星空生成 / 鼠标视差 / 入场进度 / 探索 → 展厅
   =========================================================== */
(function () {
  'use strict';

  var intro = document.getElementById('intro');
  if (!intro) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sky = intro.querySelector('.intro-sky');
  var planetOrbit = intro.querySelector('.intro-planet-orbit');
  var exploreBtn = intro.querySelector('.intro-explore');
  var skipBtn = intro.querySelector('.intro-skip');

  document.body.classList.add('intro-active');

  /* ---------- 生成星空 ---------- */
  function seededRandom(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  var rand = seededRandom(20261222);
  var starCount = window.innerWidth < 760 ? 120 : 240;
  var frag = document.createDocumentFragment();
  var tints = ['#ffffff', '#fff6e0', '#dcd0ff', '#cfe0ff'];

  // 三层星尘：远(小、慢、暗) / 中 / 近(大、快、亮)，用 depth 区分视差速度
  for (var i = 0; i < starCount; i++) {
    var star = document.createElement('span');
    var layer = i % 3; // 0 远 1 中 2 近
    var big = rand() > 0.95;
    var base = layer === 0 ? 0.5 : layer === 1 ? 1.0 : 1.7;
    var size = big ? base * (2.0 + rand() * 1.2) : base * (0.6 + rand() * 0.9);
    star.className = 'intro-star' + (big ? ' intro-star--big' : '');
    star.style.left = (rand() * 100).toFixed(2) + '%';
    star.style.top = (rand() * 100).toFixed(2) + '%';
    star.style.width = size.toFixed(2) + 'px';
    star.style.height = size.toFixed(2) + 'px';
    star.style.background = tints[Math.floor(rand() * tints.length)];
    star.style.setProperty('--tw', (2.2 + rand() * (layer === 0 ? 6 : 4)).toFixed(2) + 's');
    star.style.setProperty('--delay', (rand() * 5).toFixed(2) + 's');
    star.style.setProperty('--lo', (layer === 0 ? 0.08 + rand() * 0.15 : 0.14 + rand() * 0.24).toFixed(2));
    star.style.setProperty('--hi', (layer === 2 ? 0.75 + rand() * 0.25 : 0.5 + rand() * 0.4).toFixed(2));
    star.dataset.depth = (layer === 0 ? 0.3 + rand() * 0.4 : layer === 1 ? 0.8 + rand() * 0.5 : 1.4 + rand() * 0.7).toFixed(2);
    frag.appendChild(star);
  }
  sky.appendChild(frag);

  /* ---------- 漂浮纸屑/星尘碎片 ---------- */
  var moteCount = window.innerWidth < 760 ? 12 : 22;
  var moteFrag = document.createDocumentFragment();
  for (var m = 0; m < moteCount; m++) {
    var mote = document.createElement('span');
    mote.className = 'intro-mote';
    mote.setAttribute('aria-hidden', 'true');
    var mSize = 3 + rand() * 7;
    mote.style.setProperty('--ms', mSize.toFixed(1) + 'px');
    mote.style.left = (rand() * 100).toFixed(2) + '%';
    mote.style.top = (-10 - rand() * 20).toFixed(2) + '%';
    mote.style.setProperty('--mdx', ((rand() - 0.5) * 26).toFixed(1) + 'vw');
    mote.style.setProperty('--mdur', (14 + rand() * 16).toFixed(1) + 's');
    mote.style.setProperty('--mdelay', (-rand() * 20).toFixed(1) + 's');
    mote.style.setProperty('--mop', (0.35 + rand() * 0.45).toFixed(2));
    moteFrag.appendChild(mote);
  }
  intro.appendChild(moteFrag);

  /* ---------- 鼠标视差 ---------- */
  if (!reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    var stars = sky.querySelectorAll('.intro-star');
    var tracks = intro.querySelector('.intro-tracks');
    var tunnel = intro.querySelector('.intro-tunnel');
    var flare = intro.querySelector('.intro-flare');
    var targetX = 0, targetY = 0, curX = 0, curY = 0;

    window.addEventListener('pointermove', function (e) {
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    function parallax() {
      curX += (targetX - curX) * 0.06;
      curY += (targetY - curY) * 0.06;
      planetOrbit.style.setProperty('--par-x', (curX * 18).toFixed(2) + 'px');
      planetOrbit.style.setProperty('--par-y', (curY * 12).toFixed(2) + 'px');
      planetOrbit.style.translate = (curX * 18).toFixed(2) + 'px ' + (curY * 12).toFixed(2) + 'px';
      for (var i = 0; i < stars.length; i++) {
        var d = parseFloat(stars[i].dataset.depth) || 1;
        stars[i].style.translate = (curX * -11 * d).toFixed(2) + 'px ' + (curY * -8 * d).toFixed(2) + 'px';
      }
      if (tracks) tracks.style.translate = (curX * 10).toFixed(2) + 'px ' + (curY * 7).toFixed(2) + 'px';
      // 隧道与光斑反向轻移，拉开与土星的纵深差
      if (tunnel) tunnel.style.translate = (curX * -16).toFixed(2) + 'px ' + (curY * -11).toFixed(2) + 'px';
      if (flare) flare.style.translate = (curX * 22).toFixed(2) + 'px ' + (curY * 15).toFixed(2) + 'px';
      requestAnimationFrame(parallax);
    }
    requestAnimationFrame(parallax);
  }

  /* ---------- 入场完成 → 启用探索 ---------- */
  var readyDelay = reduceMotion ? 0 : 3100;
  function markReady() {
    intro.classList.add('is-ready');
    exploreBtn.disabled = false;
    exploreBtn.setAttribute('aria-label', '进入展厅');
  }
  exploreBtn.disabled = true;
  window.setTimeout(markReady, readyDelay);

  /* ---------- 探索 / 跳过 → 进入展厅 ---------- */
  var leaving = false;
  function enterGallery() {
    if (leaving) return;
    leaving = true;
    // 土星随启动页一起冲向镜头，增强离场冲击
    if (planetOrbit) planetOrbit.classList.add('is-warping');
    intro.classList.add('is-leaving');
    document.body.classList.remove('intro-active');
    // 立即通知展厅开始播放图片汇聚成环带动画，与启动页淡出同步
    window.dispatchEvent(new CustomEvent('selice:enter-gallery'));
    var done = function () {
      if (intro && intro.parentNode) intro.parentNode.removeChild(intro);
      window.scrollTo(0, 0);
    };
    if (reduceMotion) done();
    else window.setTimeout(done, 1050);
  }

  exploreBtn.addEventListener('click', enterGallery);
  if (skipBtn) skipBtn.addEventListener('click', enterGallery);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !exploreBtn.disabled) enterGallery();
  });
})();
