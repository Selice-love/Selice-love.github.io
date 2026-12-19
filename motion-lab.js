'use strict';

const motionWorks = window.WORKS || [];

function openMotionLightbox(work) {
  const dialog = document.querySelector('#lightbox');
  if (!dialog || !work) return;
  document.querySelector('#lightbox-category').textContent = '曲面照片墙';
  document.querySelector('#lightbox-title').textContent = work.title;
  const image = document.querySelector('#lightbox-image');
  image.src = work.src;
  image.alt = work.alt;
  image.width = work.width;
  image.height = work.height;
  document.querySelector('#lightbox-full').href = work.src;
  document.querySelector('#lightbox-count').textContent = '作品预览';
  dialog.showModal();
}

function initializeCurvedWall() {
  const viewport = document.querySelector('.curved-wall-viewport');
  const track = viewport?.querySelector('.curved-wall-track');
  if (!viewport || !track || !motionWorks.length) return;

  const items = motionWorks.slice(0, 16);
  const cards = [];
  items.forEach((work, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'wall-item';
    card.setAttribute('aria-label', `查看${work.title}`);
    card.innerHTML = `<img src="${work.wallThumb || work.thumb || work.src}" alt="${work.alt}" draggable="false">`;
    card.addEventListener('click', () => {
      if (!viewport.classList.contains('did-drag')) openMotionLightbox(work);
    });
    track.append(card);
    cards.push(card);
  });

  let offset = 0;
  let velocity = 0;
  let drag = null;
  let frame = 0;
  const spacing = 168;

  function render() {
    const width = viewport.clientWidth;
    const center = width / 2;
    cards.forEach((card, index) => {
      let x = index * spacing + offset;
      const period = spacing * cards.length;
      while (x < -period / 2) x += period;
      while (x > period / 2) x -= period;
      const distance = x;
      const normalized = Math.max(-1.25, Math.min(1.25, distance / (width * .52)));
      const y = normalized * normalized * 72 - 18;
      const scale = 1 - Math.abs(normalized) * .26;
      const rotate = normalized * -24;
      card.style.transform = `translate3d(${(distance - card.offsetWidth / 2).toFixed(1)}px, ${((viewport.clientHeight - card.offsetHeight) / 2 + y).toFixed(1)}px, 0) rotateY(${rotate.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      card.style.zIndex = String(100 - Math.round(Math.abs(normalized) * 20));
      card.style.filter = `brightness(${(1 - Math.abs(normalized) * .16).toFixed(2)})`;
      card.classList.toggle('is-center', Math.abs(normalized) < .12);
    });
  }

  function animate() {
    if (!drag) {
      offset += velocity;
      velocity *= .94;
      if (Math.abs(velocity) < .08) velocity = 0;
    }
    render();
    if (velocity || drag) frame = requestAnimationFrame(animate);
    else frame = 0;
  }

  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, offset, moved: false, lastX: event.clientX, lastTime: event.timeStamp };
    velocity = 0;
    viewport.classList.add('is-dragging');
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) > 5) drag.moved = true;
    if (drag.moved) viewport.classList.add('did-drag');
    offset = drag.offset + dx + dy * .12;
    const dt = Math.max(8, event.timeStamp - drag.lastTime);
    velocity = (event.clientX - drag.lastX) / dt * 16;
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;
    render();
  });
  function finish(event) {
    if (!drag || drag.id !== event.pointerId) return;
    drag = null;
    viewport.classList.remove('is-dragging');
    if (!frame) frame = requestAnimationFrame(animate);
    setTimeout(() => viewport.classList.remove('did-drag'), 120);
  }
  viewport.addEventListener('pointerup', finish);
  viewport.addEventListener('pointercancel', finish);
  viewport.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      offset += event.key === 'ArrowLeft' ? spacing : -spacing;
      velocity = 0;
      render();
    }
  });
  new ResizeObserver(render).observe(viewport);
  render();
}

function initializeDiscWheel() {
  const viewport = document.querySelector('.disc-viewport');
  const track = document.querySelector('.disc-track');
  if (!viewport || !track || !motionWorks.length) return;

  const discs = motionWorks.slice(0, 10);
  const titles = ['普渡机器人', '粘毛器 · 细节图', '啡你不可', '未来飞行', 'CHAMFER', 'VACUUM', '吸尘器设计', '泡泡机', '美工刀', '智能打印机'];
  const discsElements = [];
  discs.forEach((work, index) => {
    const disc = document.createElement('button');
    disc.type = 'button';
    disc.className = 'disc';
    disc.setAttribute('aria-label', `切换到${titles[index]}`);
    disc.innerHTML = `<img src="${work.thumb || work.src}" alt="" draggable="false">`;
    disc.addEventListener('click', () => setDisc(index));
    track.append(disc);
    discsElements.push(disc);
  });

  let active = 0;
  let wheelLocked = false;
  let wheelTimer = 0;
  let dragY = null;
  let startActive = 0;

  function wrapIndex(index) {
    return ((index % discs.length) + discs.length) % discs.length;
  }

  function setDisc(index) {
    let delta = index - active;
    if (delta > discs.length / 2) delta -= discs.length;
    if (delta < -discs.length / 2) delta += discs.length;
    active = wrapIndex(active + delta);
    render();
  }

  function render() {
    const w = viewport.clientWidth;
    const h = viewport.clientHeight;
    discsElements.forEach((disc, index) => {
      let relative = index - active;
      if (relative > discs.length / 2) relative -= discs.length;
      if (relative < -discs.length / 2) relative += discs.length;
      const x = relative * Math.min(150, w * .19);
      const y = -relative * Math.min(100, h * .22);
      const distance = Math.abs(relative);
      const scale = relative === 0 ? 1 : .72 - Math.min(distance - 1, 2) * .09;
      const rotation = relative * -32;
      disc.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px), 0) rotate(${rotation.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      disc.style.zIndex = String(100 - distance * 10);
      disc.style.opacity = String(distance > 2.5 ? .18 : 1);
    });
    const work = discs[active];
    document.querySelector('.disc-count').textContent = `${String(active + 1).padStart(2, '0')} / ${String(discs.length).padStart(2, '0')}`;
    document.querySelector('.disc-title').textContent = titles[active];
    document.querySelector('.disc-meta').textContent = `${work.category === 'sketch' ? '线稿构思' : '工业设计手绘'} · 20${20 + (active % 6)}`;
  }

  viewport.addEventListener('wheel', event => {
    event.preventDefault();
    if (wheelLocked) return;
    const threshold = Math.abs(event.deltaY) > 3 ? event.deltaY : event.deltaX;
    if (!threshold) return;
    active = wrapIndex(active + (threshold > 0 ? 1 : -1));
    render();
    wheelLocked = true;
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => { wheelLocked = false; }, 700);
  }, { passive: false });
  viewport.addEventListener('pointerdown', event => {
    dragY = event.clientY;
    startActive = active;
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove', event => {
    if (dragY === null) return;
    const dy = dragY - event.clientY;
    if (Math.abs(dy) > 55) {
      active = wrapIndex(startActive + (dy > 0 ? 1 : -1));
      dragY = event.clientY;
      startActive = active;
      render();
    }
  });
  viewport.addEventListener('pointerup', () => { dragY = null; });
  viewport.addEventListener('pointercancel', () => { dragY = null; });
  viewport.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      active = wrapIndex(active + (event.key === 'ArrowDown' ? 1 : -1));
      render();
    }
  });
  new ResizeObserver(render).observe(viewport);
  render();
}

function initializeStickers() {
  const canvas = document.querySelector('.sticker-canvas');
  const button = document.querySelector('.sticker-main-button');
  if (!canvas) return;

  canvas.querySelectorAll('.sticker').forEach(sticker => {
    sticker.addEventListener('pointerdown', event => {
      event.stopPropagation();
      if (event.button !== 0) return;
      const rect = sticker.getBoundingClientRect();
      const parent = canvas.getBoundingClientRect();
      sticker.classList.add('is-dragging');
      sticker.setPointerCapture(event.pointerId);
      const offsetX = event.clientX - rect.left;
      const offsetY = event.clientY - rect.top;
      let left = rect.left - parent.left;
      let top = rect.top - parent.top;

      sticker.addEventListener('pointermove', move);
      sticker.addEventListener('pointerup', finish);
      sticker.addEventListener('pointercancel', finish);

      function move(moveEvent) {
        left = moveEvent.clientX - parent.left - offsetX;
        top = moveEvent.clientY - parent.top - offsetY;
        const keep = 28;
        left = Math.max(-rect.width + keep, Math.min(parent.width - keep, left));
        top = Math.max(-rect.height + keep, Math.min(parent.height - keep, top));
        sticker.style.left = `${left}px`;
        sticker.style.top = `${top}px`;
        sticker.style.right = 'auto';
        sticker.style.bottom = 'auto';
        sticker.style.transform = `${sticker.classList.contains('tape-sticker') ? 'rotate(4deg)' : sticker === document.querySelector('.lemon-sticker') ? 'rotate(6deg) scale(1.08)' : 'rotate(-3deg)'}`;

        if (button) {
          const b = button.getBoundingClientRect();
          const s = sticker.getBoundingClientRect();
          const overlap = s.left < b.right + 20 && s.right > b.left - 20 && s.top < b.bottom + 20 && s.bottom > b.top - 20;
          button.style.transform = overlap ? 'translateX(-50%) translateY(25px) scale(.92)' : 'translateX(-50%)';
        }
      }
      function finish(upEvent) {
        sticker.releasePointerCapture(upEvent.pointerId);
        sticker.removeEventListener('pointermove', move);
        sticker.removeEventListener('pointerup', finish);
        sticker.removeEventListener('pointercancel', finish);
        sticker.classList.remove('is-dragging');
        if (button) button.style.transform = 'translateX(-50%)';
      }
    });
  });
}

function initializeSpiralGallery() {
  const viewport = document.querySelector('.spiral-viewport');
  const track = document.querySelector('.spiral-track');
  const directory = document.querySelector('.spiral-directory');
  if (!viewport || !track || !directory || !motionWorks.length) return;

  const spiralWorks = motionWorks.slice(0, 9);
  const cards = [];
  spiralWorks.forEach((work, index) => {
    const card = document.createElement('div');
    card.className = 'spiral-card';
    card.innerHTML = `<img src="${work.wallThumb || work.thumb || work.src}" alt="${work.alt}" draggable="false">`;
    track.append(card);
    cards.push(card);

    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'spiral-row';
    row.innerHTML = `<span>${String(index + 1).padStart(2, '0')}</span><strong>${work.title}</strong><small>${work.category === 'sketch' ? '线稿构思与结构推演' : '工业设计手绘与色彩表现'}</small><span class="row-arrow">↗</span>`;
    row.addEventListener('click', () => setActive(index));
    directory.append(row);
  });

  let active = 0;
  let target = 0;
  let drag = null;
  let frame = 0;

  function render() {
    cards.forEach((card, index) => {
      let relative = index - active;
      if (relative > spiralWorks.length / 2) relative -= spiralWorks.length;
      if (relative < -spiralWorks.length / 2) relative += spiralWorks.length;
      const y = relative * 118;
      const x = Math.sin(relative * .65) * 42;
      const angle = relative * 24;
      const scale = 1 - Math.min(1, Math.abs(relative) * .12);
      const opacity = 1 - Math.min(.92, Math.abs(relative) * .23);
      card.style.transform = `translate3d(calc(-50% + ${x}px), calc(-50% + ${y}px), 0) rotateY(${angle}deg) rotateZ(${angle * -.16}deg) scale(${scale})`;
      card.style.opacity = String(opacity);
      card.style.zIndex = String(100 - Math.round(Math.abs(relative) * 10));
      card.style.filter = relative === 0 ? 'saturate(1)' : 'saturate(.72)';
    });
    [...directory.children].forEach((row, index) => row.classList.toggle('is-active', index === active));
  }

  function setActive(index) {
    let delta = index - active;
    if (delta > spiralWorks.length / 2) delta -= spiralWorks.length;
    if (delta < -spiralWorks.length / 2) delta += spiralWorks.length;
    active = ((active + delta) + spiralWorks.length) % spiralWorks.length;
    target = active;
    render();
  }

  function animateTo() {
    const difference = target - active;
    if (difference) setActive(target);
  }

  viewport.addEventListener('pointerdown', event => {
    drag = { id: event.pointerId, y: event.clientY, active };
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dy = drag.y - event.clientY;
    if (Math.abs(dy) > 75) {
      const direction = dy > 0 ? 1 : -1;
      active = ((drag.active + direction) + spiralWorks.length) % spiralWorks.length;
      drag.active = active;
      drag.y = event.clientY;
      render();
    }
  });
  function finishDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    drag = null;
  }
  viewport.addEventListener('pointerup', finishDrag);
  viewport.addEventListener('pointercancel', finishDrag);
  viewport.addEventListener('wheel', event => {
    event.preventDefault();
    const direction = event.deltaY > 0 ? 1 : -1;
    setActive((active + direction + spiralWorks.length) % spiralWorks.length);
  }, { passive: false });
  viewport.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((active + (event.key === 'ArrowDown' ? 1 : -1) + spiralWorks.length) % spiralWorks.length);
    }
  });
  render();
}

function initializePixelTitle() {
  const stage = document.querySelector('.pixel-stage');
  const canvas = document.querySelector('.pixel-canvas');
  const title = document.querySelector('.pixel-title');
  const replayButton = document.querySelector('.pixel-replay');
  if (!stage || !canvas || !title) return;
  const ctx = canvas.getContext('2d');
  let particles = [];
  let animation = 0;
  let start = 0;

  function build() {
    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const off = document.createElement('canvas');
    off.width = canvas.width;
    off.height = canvas.height;
    const offCtx = off.getContext('2d');
    offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const text = '收集灵感，慢慢发光';
    const fontSize = Math.max(34, Math.min(78, rect.width * .065));
    offCtx.font = `650 ${fontSize}px "Iowan Old Style","Baskerville","Songti SC",serif`;
    offCtx.textBaseline = 'middle';
    offCtx.fillStyle = '#fff';
    const maxWidth = rect.width * .86;
    offCtx.fillText(text, (rect.width - Math.min(maxWidth, offCtx.measureText(text).width)) / 2, rect.height * .62);
    const image = offCtx.getImageData(0, 0, off.width, off.height);
    const step = rect.width < 600 ? 5 : 6;
    particles = [];
    for (let y = 0; y < off.height; y += step * dpr) {
      for (let x = 0; x < off.width; x += step * dpr) {
        const alpha = image.data[(y * off.width + x) * 4 + 3];
        if (alpha > 120) {
          const tx = x / dpr;
          const ty = y / dpr;
          const hue = 250 + (tx / rect.width) * 100;
          particles.push({
            tx, ty,
            sx: -40 + Math.random() * 70,
            sy: ty + (Math.random() - .5) * 260,
            delay: tx / rect.width * 1550,
            hue
          });
        }
      }
    }
  }

  function draw(time) {
    if (!start) start = time;
    const elapsed = time - start;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(particle => {
      const local = Math.max(0, Math.min(1, (elapsed - particle.delay) / 900));
      const ease = 1 - Math.pow(1 - local, 3);
      const x = particle.sx + (particle.tx - particle.sx) * ease;
      const y = particle.sy + (particle.ty - particle.sy) * ease;
      const size = local < .75 ? 2.4 : 1.7;
      ctx.fillStyle = `hsla(${particle.hue},68%,68%,${ease > .2 ? .9 : .55})`;
      ctx.fillRect(x, y, size, size);
    });
    if (elapsed < 2700) animation = requestAnimationFrame(draw);
    else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      title.classList.add('is-ready');
    }
  }

  function replay() {
    cancelAnimationFrame(animation);
    title.classList.remove('is-ready');
    build();
    start = 0;
    animation = requestAnimationFrame(draw);
  }
  replayButton?.addEventListener('click', replay);
  new ResizeObserver(replay).observe(stage);
  replay();
}

function initializeRibbon() {
  const viewport = document.querySelector('.ribbon-viewport');
  const canvas = document.querySelector('.ribbon-canvas');
  const name = document.querySelector('.ribbon-name');
  if (!viewport || !canvas || !motionWorks.length) return;
  const ctx = canvas.getContext('2d');
  const items = motionWorks.slice(0, 14);
  const images = items.map(work => {
    const image = new Image();
    image.src = work.thumb || work.src;
    return image;
  });
  let offset = 0;
  let velocity = .12;
  let drag = null;
  let frame = 0;

  function point(t) {
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const a = t * Math.PI * 2;
    return {
      x: cx + Math.cos(a) * rect.width * .38,
      y: cy + Math.sin(a * 2) * rect.height * .22
    };
  }

  function draw() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    ctx.clearRect(0, 0, rect.width, rect.height);
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#ac9e8b55';
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const p = point(i / 100);
      i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();

    const slots = rect.width < 600 ? 9 : 13;
    const segmentData = [];
    for (let i = 0; i < slots; i++) {
      const t = (((i / slots + offset) % 1) + 1) % 1;
      segmentData.push({ t, i });
    }
    segmentData.sort((a, b) => {
      const ay = point(a.t).y;
      const by = point(b.t).y;
      return ay - by;
    });
    segmentData.forEach(({ t, i }) => {
      const p = point(t);
      const index = ((i + Math.floor(offset * slots)) % items.length + items.length) % items.length;
      const image = images[index];
      const size = rect.width < 600 ? 74 : 98;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.sin(t * Math.PI * 2) * .12);
      ctx.beginPath();
      ctx.rect(-size * .58, -size * .44, size * 1.16, size * .88);
      ctx.clip();
      if (image.complete) ctx.drawImage(image, -size * .58, -size * .44, size * 1.16, size * .88);
      else {
        ctx.fillStyle = '#d8cfee';
        ctx.fillRect(-size * .58, -size * .44, size * 1.16, size * .88);
      }
      ctx.restore();
      ctx.strokeStyle = '#fffdf7';
      ctx.lineWidth = 5;
      ctx.strokeRect(p.x - size * .58, p.y - size * .44, size * 1.16, size * .88);
    });
    name.textContent = items[((Math.floor(offset * slots) % items.length) + items.length) % items.length].title;
  }

  function animate() {
    if (!drag) {
      offset = (offset + velocity) % 1;
      if (Math.abs(velocity - .0007) > .0001) velocity += (.0007 - velocity) * .012;
    }
    draw();
    frame = requestAnimationFrame(animate);
  }

  viewport.addEventListener('pointerdown', event => {
    drag = { id: event.pointerId, x: event.clientX, offset, lastX: event.clientX };
    velocity = 0;
    viewport.classList.add('is-dragging');
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    offset = (drag.offset - dx / viewport.clientWidth) % 1;
    velocity = -(event.clientX - drag.lastX) / viewport.clientWidth * .08;
    drag.lastX = event.clientX;
  });
  function finish(event) {
    if (!drag || drag.id !== event.pointerId) return;
    drag = null;
    viewport.classList.remove('is-dragging');
  }
  viewport.addEventListener('pointerup', finish);
  viewport.addEventListener('pointercancel', finish);
  viewport.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      offset = (offset + (event.key === 'ArrowRight' ? -.08 : .08)) % 1;
    }
  });
  animate();
}

function initializeMotionLab() {
  initializeCurvedWall();
  initializeDiscWheel();
  initializeStickers();
  initializeSpiralGallery();
  initializePixelTitle();
  initializeRibbon();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeMotionLab);
} else {
  initializeMotionLab();
}
