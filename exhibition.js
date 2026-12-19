'use strict';

function initializeExhibition(works, categories, openLightbox) {
  const viewport = document.querySelector('#orbit-viewport');
  const stage = document.querySelector('#orbit-stage');
  const detail = document.querySelector('#orbit-detail');
  const playButton = document.querySelector('.orbit-play');
  const playIcon = playButton.firstElementChild;
  const playLabel = playButton.lastElementChild;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const selectedWorks = works.filter(work => work.category !== 'practice');
  const order = [25, 17, 11, 10, 1, 23, 8, 5, 12, 19, 14, 2, 9, 20, 16, 6, 3, 24, 13, 15, 22]
    .map(number => `work-${String(number).padStart(2, '0')}`);
  const ringWorks = order.map(id => selectedWorks.find(work => work.id === id)).filter(Boolean);
  ringWorks.push(...selectedWorks.filter(work => !order.includes(work.id)));
  const count = ringWorks.length;
  const cards = [];
  let path = [];
  let pathLength = 0;
  let radiusX = 0;
  let radiusY = 0;
  let inclination = 0;
  let phase = 0;
  let playing = !reducedMotion.matches;
  let autoReady = reducedMotion.matches;
  let hoverCard = null;
  let focusCard = null;
  let focusViewport = false;
  let hoverViewport = false;
  let inView = true;
  let drag = null;
  let suppressClick = false;
  let frontIndex = -1;
  let animation = null;
  let frameRequest = 0;
  let previousTime = 0;
  const autoSpeed = .000013;

  document.querySelector('#orbit-work-count').textContent = String(count);
  if (!count) return;

  function normalPhase(value) {
    return ((value % 1) + 1) % 1;
  }

  function describe(work) {
    return `${work.title} · ${categories[work.category]}`;
  }

  function updateDetail() {
    const work = hoverCard || focusCard || ringWorks[frontIndex];
    if (work) detail.textContent = describe(work);
  }

  ringWorks.forEach((work, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'orbit-card';
    card.dataset.workId = work.id;
    card.setAttribute('aria-label', `查看${work.title}，${categories[work.category]}`);
    if (work.height > work.width * 1.1) card.classList.add('orbit-card-portrait');

    const print = document.createElement('span');
    print.className = 'orbit-print';
    print.style.setProperty('--enter-delay', `${index * 32}ms`);
    const image = document.createElement('img');
    image.src = work.wallThumb || work.thumb || work.src;
    image.alt = work.alt;
    image.draggable = false;
    image.decoding = 'async';
    const arrow = document.createElement('span');
    arrow.className = 'orbit-card-arrow';
    arrow.textContent = '↗';
    arrow.setAttribute('aria-hidden', 'true');
    print.append(image, arrow);
    card.append(print);
    card.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || drag) return;
      hoverCard = work;
      updateDetail();
    });
    card.addEventListener('pointerleave', () => {
      if (hoverCard === work) hoverCard = null;
      updateDetail();
    });
    card.addEventListener('focus', () => {
      focusCard = work;
      if (card.matches(':focus-visible')) centerWork(index, false);
      updateDetail();
    });
    card.addEventListener('blur', () => {
      if (focusCard === work) focusCard = null;
      updateDetail();
      wake();
    });
    card.addEventListener('click', () => {
      setPlaying(false);
      openLightbox(work, ringWorks);
    });
    stage.append(card);
    cards.push(card);
  });

  // Evenly spaced points along an ellipse keep cards from crowding its sides.
  function buildPath() {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    const cardWidth = Math.max(86, Math.min(155, width * .13));
    radiusX = Math.max(65, width / 2 - cardWidth * .63 - 13);
    radiusY = Math.max(100, height / 2 - cardWidth * .68 - 14);
    inclination = width > 700 ? -.11 : -.025;
    viewport.style.setProperty('--orbit-width', `${radiusX * 2}px`);
    viewport.style.setProperty('--orbit-height', `${radiusY * 2}px`);
    viewport.style.setProperty('--orbit-inclination', `${inclination}rad`);
    viewport.style.setProperty('--orbit-card-width', `${cardWidth}px`);
    path = [{ angle: 0, distance: 0 }];
    pathLength = 0;
    let previousX = 0;
    let previousY = radiusY;
    for (let point = 1; point <= 360; point++) {
      const angle = point / 360 * Math.PI * 2;
      const x = radiusX * Math.sin(angle);
      const y = radiusY * Math.cos(angle);
      pathLength += Math.hypot(x - previousX, y - previousY);
      path.push({ angle, distance: pathLength });
      previousX = x;
      previousY = y;
    }
    render();
  }

  function angleAt(progress) {
    const distance = normalPhase(progress) * pathLength;
    let low = 0;
    let high = path.length - 1;
    while (high - low > 1) {
      const mid = (low + high) >> 1;
      if (path[mid].distance < distance) low = mid;
      else high = mid;
    }
    const before = path[low];
    const after = path[high];
    const fraction = (distance - before.distance) / (after.distance - before.distance);
    return before.angle + (after.angle - before.angle) * fraction;
  }

  function render() {
    if (!pathLength) return;
    const cosine = Math.cos(inclination);
    const sine = Math.sin(inclination);
    let nearest = 0;
    let closestDepth = -1;
    cards.forEach((card, index) => {
      const angle = angleAt(phase + index / count);
      const depth = (Math.cos(angle) + 1) / 2;
      const ellipseX = radiusX * Math.sin(angle);
      const ellipseY = radiusY * Math.cos(angle);
      const x = ellipseX * cosine - ellipseY * sine;
      const y = ellipseX * sine + ellipseY * cosine;
      const scale = .67 + depth * .45;
      const yaw = Math.sin(angle) * -23;
      const roll = Math.sin(angle) * -7 + (index % 3 - 1) * 1.5;
      card.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px), 0) scale(${scale.toFixed(3)}) perspective(850px) rotateY(${yaw.toFixed(2)}deg) rotateZ(${roll.toFixed(2)}deg)`;
      card.style.zIndex = String(Math.round(depth * 80) + 10);
      card.style.setProperty('--depth-opacity', String(.82 + depth * .18));
      if (depth > closestDepth) {
        closestDepth = depth;
        nearest = index;
      }
    });
    if (nearest !== frontIndex) {
      if (frontIndex >= 0) cards[frontIndex].classList.remove('is-front');
      frontIndex = nearest;
      cards[frontIndex].classList.add('is-front');
      viewport.dataset.frontWork = ringWorks[frontIndex].id;
      updateDetail();
    }
  }

  function canAutoRotate() {
    return playing && autoReady && inView && !document.hidden && !hoverViewport && !focusViewport && !drag;
  }

  function frame(time) {
    frameRequest = 0;
    if (animation) {
      if (animation.start === null) animation.start = time;
      const fraction = Math.min(1, (time - animation.start) / 460);
      const ease = 1 - Math.pow(1 - fraction, 3);
      phase = animation.from + (animation.to - animation.from) * ease;
      render();
      if (fraction === 1) animation = null;
    } else if (canAutoRotate() && previousTime) {
      phase += Math.min(time - previousTime, 40) * autoSpeed;
      render();
    }
    previousTime = time;
    if (animation || canAutoRotate()) frameRequest = requestAnimationFrame(frame);
    else previousTime = 0;
  }

  function wake() {
    if (!frameRequest && (animation || canAutoRotate())) {
      previousTime = 0;
      frameRequest = requestAnimationFrame(frame);
    }
  }

  function setPlaying(value) {
    playing = value;
    playButton.setAttribute('aria-pressed', String(playing));
    playButton.setAttribute('aria-label', playing ? '暂停自动旋转' : '播放自动旋转');
    playIcon.textContent = playing ? 'Ⅱ' : '▶';
    playLabel.textContent = playing ? '暂停' : '播放';
    wake();
  }

  function rotateTo(target, animated = true) {
    if (reducedMotion.matches || !animated) {
      animation = null;
      phase = target;
      render();
      return;
    }
    animation = { from: phase, to: target, start: null };
    wake();
  }

  function centerWork(index, animated = true) {
    const target = -index / count;
    rotateTo(target + Math.round(phase - target), animated);
  }

  function step(direction) {
    setPlaying(false);
    const from = animation ? animation.to : phase;
    rotateTo((Math.round(from * count) + direction) / count);
  }

  document.querySelector('.orbit-prev').addEventListener('click', () => step(1));
  document.querySelector('.orbit-next').addEventListener('click', () => step(-1));
  playButton.addEventListener('click', () => setPlaying(!playing));

  viewport.addEventListener('focusin', () => { focusViewport = true; });
  viewport.addEventListener('focusout', event => {
    if (!viewport.contains(event.relatedTarget)) {
      focusViewport = false;
      wake();
    }
  });
  viewport.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') hoverViewport = true;
  });
  viewport.addEventListener('pointerleave', () => {
    hoverViewport = false;
    hoverCard = null;
    updateDetail();
    wake();
  });
  viewport.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    animation = null;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, phase, lastX: event.clientX, time: event.timeStamp, velocity: 0, moved: false };
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const deltaX = event.clientX - drag.x;
    const deltaY = event.clientY - drag.y;
    if (!drag.moved && Math.abs(deltaX) > 6 && Math.abs(deltaX) > Math.abs(deltaY)) {
      drag.moved = true;
      setPlaying(false);
      viewport.classList.add('is-dragging');
      viewport.setPointerCapture(event.pointerId);
      hoverCard = null;
    }
    if (drag.moved) {
      const factor = 1 / Math.max(470, viewport.clientWidth * 1.25);
      const duration = Math.max(1, event.timeStamp - drag.time);
      drag.velocity = (event.clientX - drag.lastX) * factor / duration;
      drag.lastX = event.clientX;
      drag.time = event.timeStamp;
      phase = drag.phase + deltaX * factor;
      render();
    }
  });

  function finishDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    if (drag.moved) {
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);
      const velocity = event.type !== 'pointercancel' && event.timeStamp - drag.time < 90 ? drag.velocity : 0;
      const momentum = Math.max(-.12, Math.min(.12, velocity * 105));
      rotateTo(Math.round((phase + momentum) * count) / count);
    }
    viewport.classList.remove('is-dragging');
    drag = null;
    wake();
  }
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);
  viewport.addEventListener('click', event => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  viewport.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') step(1);
    else if (event.key === 'ArrowRight') step(-1);
    else if (event.target === viewport && event.key === ' ') setPlaying(!playing);
    else return;
    event.preventDefault();
  });

  const observer = new IntersectionObserver(entries => {
    inView = entries[0].isIntersecting;
    wake();
  });
  observer.observe(viewport);
  new ResizeObserver(buildPath).observe(viewport);
  reducedMotion.addEventListener('change', event => {
    if (event.matches) setPlaying(false);
  });
  document.addEventListener('visibilitychange', wake);
  setPlaying(playing);
  buildPath();
  window.setTimeout(() => {
    autoReady = true;
    wake();
  }, 1450);
}
