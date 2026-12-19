'use strict';

function initializeExhibition(works, categories, openLightbox) {
  const viewport = document.querySelector('#orbit-viewport');
  const stage = document.querySelector('#orbit-stage');
  const detail = document.querySelector('#orbit-detail');
  const productName = document.querySelector('#orbit-product-name');
  const productMeta = document.querySelector('#orbit-product-meta');
  const playButton = document.querySelector('.orbit-play');
  const playIcon = playButton.firstElementChild;
  const playLabel = playButton.lastElementChild;
  const replayButton = document.querySelector('.orbit-replay');
  const replayIcon = replayButton.firstElementChild;
  const replayLabel = replayButton.lastElementChild;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const selectedWorks = works.filter(work => work.category !== 'practice');
  const order = [25, 17, 11, 10, 1, 23, 8, 5, 12, 19, 14, 2, 9, 20, 16, 6, 3, 24, 13, 15, 22]
    .map(number => `work-${String(number).padStart(2, '0')}`);
  const ringWorks = order.map(id => selectedWorks.find(work => work.id === id)).filter(Boolean);
  ringWorks.push(...selectedWorks.filter(work => !order.includes(work.id)));
  const count = ringWorks.length;
  const cards = [];
  const poses = [];
  let path = [];
  let pathLength = 0;
  let radiusX = 0;
  let radiusY = 0;
  let ribbonCenterY = 0;
  let previousProductId = null;
  let phase = 0;
  let playing = !reducedMotion.matches;
  let autoReady = false;
  let introActive = false;
  let introAnimations = [];
  let introFlyers = [];
  let introRun = 0;
  let introLabelFrame = 0;
  let layoutWidth = 0;
  let layoutHeight = 0;
  let baseCardWidth = 0;
  let hoverCard = null;
  let focusCard = null;
  let focusViewport = false;
  let inView = true;
  let drag = null;
  let suppressClick = false;
  let frontIndex = -1;
  let animation = null;
  let frameRequest = 0;
  let previousTime = 0;
  const autoSpeed = .000030;

  document.querySelector('#orbit-work-count').textContent = String(count);
  if (!count) return;

  function normalPhase(value) {
    return ((value % 1) + 1) % 1;
  }

  function describe(work) {
    return `${work.title} · ${categories[work.category]}`;
  }

  function showProduct(work) {
    if (!work || previousProductId === work.id) return;
    previousProductId = work.id;
    detail.textContent = describe(work);
    if (productName) {
      productName.textContent = work.title;
      if (!reducedMotion.matches && typeof productName.animate === 'function') {
        productName.getAnimations().forEach(effect => effect.cancel());
        productName.animate([
          { opacity: .2, transform: 'translateY(7px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 210, easing: 'ease-out' });
      }
    }
    if (productMeta) {
      const number = String(ringWorks.indexOf(work) + 1).padStart(2, '0');
      productMeta.textContent = `${number} / ${count} · ${categories[work.category]}`;
    }
  }

  function updateDetail() {
    if (!introActive) showProduct(hoverCard || focusCard || ringWorks[frontIndex]);
  }

  ringWorks.forEach((work, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'orbit-card';
    card.dataset.workId = work.id;
    card.setAttribute('aria-label', `查看${work.title}，${categories[work.category]}`);
    if (work.height > work.width * 1.1) card.classList.add('orbit-card-portrait');

    const flipper = document.createElement('span');
    flipper.className = 'orbit-flipper';
    const print = document.createElement('span');
    print.className = 'orbit-print';
    const image = document.createElement('img');
    image.src = work.thumb || work.wallThumb || work.src;
    image.alt = work.alt;
    image.draggable = false;
    image.decoding = 'async';
    const arrow = document.createElement('span');
    arrow.className = 'orbit-card-arrow';
    arrow.textContent = '↗';
    arrow.setAttribute('aria-hidden', 'true');
    print.append(image, arrow);
    const back = document.createElement('span');
    back.className = 'orbit-paper-back';
    back.setAttribute('aria-hidden', 'true');
    const stamp = document.createElement('span');
    stamp.textContent = 'Selice.';
    back.append(stamp);
    flipper.append(print, back);
    card.append(flipper);
    card.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || drag || introActive) return;
      hoverCard = work;
      prepareHoverPose(card, index);
      updateDetail();
    });
    card.addEventListener('pointerleave', () => {
      if (hoverCard === work) hoverCard = null;
      updateDetail();
      wake();
    });
    card.addEventListener('focus', () => {
      if (card.matches(':focus-visible')) {
        focusCard = work;
        hoverCard = null;
        finishEntrance();
        centerWork(index, false);
        prepareHoverPose(card, index);
      }
      updateDetail();
    });
    card.addEventListener('blur', () => {
      if (focusCard === work) focusCard = null;
      updateDetail();
      wake();
    });
    card.addEventListener('click', () => {
      finishEntrance();
      setPlaying(false);
      openLightbox(work, ringWorks);
    });
    stage.append(card);
    cards.push(card);
  });

  // A lemniscate curve forms the continuous figure-eight ribbon. The arc-length
  // table keeps the cards evenly spaced even where the curve changes speed.
  function pointAtAngle(angle) {
    return { x: radiusX * Math.sin(angle), y: ribbonCenterY + radiusY * Math.sin(angle * 2) };
  }

  function drawGuide() {
    const guide = viewport.querySelector('.orbit-track');
    if (!guide) return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${layoutWidth} ${layoutHeight}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.classList.add('ribbon-guide');
    const coordinates = path.map((entry, index) => {
      const point = pointAtAngle(entry.angle);
      return `${index === 0 ? 'M' : 'L'}${(point.x + layoutWidth / 2).toFixed(2)},${(point.y + layoutHeight / 2).toFixed(2)}`;
    }).join(' ');
    ['ribbon-guide-band', 'ribbon-guide-line'].forEach(className => {
      const stroke = document.createElementNS(ns, 'path');
      stroke.setAttribute('d', `${coordinates}Z`);
      stroke.setAttribute('class', className);
      svg.append(stroke);
    });
    guide.replaceChildren(svg);
  }

  function buildPath() {
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    if (width === layoutWidth && height === layoutHeight) return;
    if (introActive) finishEntrance();
    layoutWidth = width;
    layoutHeight = height;
    const small = width < 600;
    baseCardWidth = Math.max(60, Math.min(small ? 82 : 153, width * .155));
    radiusX = Math.max(42, width / 2 - baseCardWidth * .64 - 13);
    // The top title and bottom live name have dedicated space outside the ribbon.
    const textReserve = small ? 194 : 202;
    ribbonCenterY = small ? 8 : 14;
    radiusY = Math.max(40, Math.min(height * .265, (height - textReserve - baseCardWidth * 1.17) / 2));
    viewport.style.setProperty('--orbit-card-width', `${baseCardWidth}px`);
    path = [{ angle: 0, distance: 0 }];
    pathLength = 0;
    let previous = pointAtAngle(0);
    for (let point = 1; point <= 480; point++) {
      const angle = point / 480 * Math.PI * 2;
      const position = pointAtAngle(angle);
      pathLength += Math.hypot(position.x - previous.x, position.y - previous.y);
      path.push({ angle, distance: pathLength });
      previous = position;
    }
    drawGuide();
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
    let nearest = 0;
    let closestDepth = -1;
    cards.forEach((card, index) => {
      const angle = angleAt(phase + index / count);
      const depth = (Math.cos(angle) + 1) / 2;
      const { x, y } = pointAtAngle(angle);
      // The crossing is a genuine front/back layer. Work nearest angle zero
      // occupies the foreground and supplies the title shown under the ribbon.
      const scale = .61 + depth * .56;
      const yaw = Math.sin(angle) * -26;
      const roll = Math.sin(angle * 2) * -8 + (index % 3 - 1) * 1.4;
      const zIndex = Math.round(depth * 80) + 10;
      poses[index] = { x, y, scale, yaw, roll, zIndex };
      card.style.transform = flightTransform(x, y, scale, 0, yaw, roll);
      card.style.zIndex = String(zIndex);
      card.style.setProperty('--depth-opacity', String(.78 + depth * .22));
      if (hoverCard === ringWorks[index] || focusCard === ringWorks[index]) prepareHoverPose(card, index);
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
    }
    updateDetail();
  }

  // The card stays in its original orbit position while its faces flip and enlarge.
  // Offset the enlarged print inward near an edge so none of the drawing is cut off.
  function prepareHoverPose(card, index) {
    const pose = poses[index];
    if (!pose) return;
    const work = ringWorks[index];
    const portrait = card.classList.contains('orbit-card-portrait');
    const hoverScale = Math.min(2.35, 1.83 / pose.scale);
    const finalScale = pose.scale * hoverScale;
    const halfWidth = baseCardWidth * (portrait ? .67 : 1) * finalScale / 2;
    const halfHeight = baseCardWidth * (portrait ? .99 : .75) * finalScale / 2;
    const limitX = Math.max(0, layoutWidth / 2 - halfWidth - 16);
    const limitY = Math.max(0, layoutHeight / 2 - halfHeight - 16);
    const targetX = Math.min(limitX, Math.max(-limitX, pose.x));
    const targetY = Math.min(limitY, Math.max(-limitY, pose.y - 13));
    const deltaX = targetX - pose.x;
    const deltaY = targetY - pose.y;
    const roll = pose.roll * Math.PI / 180;
    const yaw = pose.yaw * Math.PI / 180;
    const shiftX = (deltaX * Math.cos(roll) + deltaY * Math.sin(roll)) / (pose.scale * Math.cos(yaw));
    const shiftY = (-deltaX * Math.sin(roll) + deltaY * Math.cos(roll)) / pose.scale;
    card.style.setProperty('--hover-scale', hoverScale.toFixed(3));
    card.style.setProperty('--hover-shift-x', `${shiftX.toFixed(2)}px`);
    card.style.setProperty('--hover-shift-y', `${shiftY.toFixed(2)}px`);
    card.style.setProperty('--hover-yaw', `${(-pose.yaw).toFixed(2)}deg`);
    card.style.setProperty('--hover-roll', `${(-pose.roll).toFixed(2)}deg`);
    const image = card.querySelector('img');
    if (work.thumb && image.getAttribute('src') !== work.thumb) image.src = work.thumb;
  }

  function flightTransform(x, y, scale, pitch, yaw, roll) {
    return `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px), 0) scale(${scale.toFixed(3)}) perspective(850px) rotateX(${pitch.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg) rotateZ(${roll.toFixed(2)}deg)`;
  }

  function paperFlightTransform(x, y, z, scale, pitch, yaw, roll) {
    return `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px), 0) scale(${scale.toFixed(3)}) perspective(850px) translateZ(${z.toFixed(2)}px) rotateX(${pitch.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg) rotateZ(${roll.toFixed(2)}deg)`;
  }

  function createFlyingPaper(card, nearScale) {
    const flyer = document.createElement('div');
    flyer.className = 'orbit-flight-card';
    if (card.classList.contains('is-front')) flyer.classList.add('is-front');
    flyer.setAttribute('aria-hidden', 'true');
    flyer.style.width = `${card.offsetWidth * nearScale}px`;
    flyer.style.height = `${card.offsetHeight * nearScale}px`;
    flyer.style.setProperty('--flight-scale', String(nearScale));
    flyer.style.setProperty('--paper-depth', `${Math.max(3, nearScale * 1.8)}px`);

    const front = document.createElement('span');
    front.className = 'orbit-flight-face orbit-flight-front';
    const picture = card.querySelector('img').cloneNode(false);
    picture.alt = '';
    front.append(picture);
    const back = document.createElement('span');
    back.className = 'orbit-flight-face orbit-flight-back';
    const stamp = document.createElement('span');
    stamp.textContent = 'Selice.';
    back.append(stamp);
    flyer.append(front, back);
    ['left', 'right', 'top', 'bottom'].forEach(side => {
      const edge = document.createElement('span');
      edge.className = `orbit-flight-edge orbit-flight-edge-${side}`;
      flyer.append(edge);
    });
    return flyer;
  }

  function finishEntrance() {
    if (!introActive) return;
    introActive = false;
    introRun++;
    cancelAnimationFrame(introLabelFrame);
    introLabelFrame = 0;
    introAnimations.forEach(effect => effect.cancel());
    introAnimations = [];
    introFlyers.forEach(flyer => flyer.remove());
    introFlyers = [];
    cards.forEach(card => card.style.removeProperty('visibility'));
    viewport.classList.remove('is-intro');
    replayButton.setAttribute('aria-label', '重播入场动画');
    replayIcon.textContent = '↻';
    replayLabel.textContent = '重播';
    autoReady = true;
    render();
    updateDetail();
    wake();
  }

  function startEntrance(manual = false) {
    if (introActive) finishEntrance();
    if ((!manual && reducedMotion.matches) || typeof stage.animate !== 'function') {
      autoReady = true;
      wake();
      return;
    }
    animation = null;
    autoReady = false;
    phase = 0;
    render();
    introActive = true;
    const run = ++introRun;
    viewport.classList.add('is-intro');
    replayButton.setAttribute('aria-label', '跳过入场动画');
    replayIcon.textContent = '»';
    replayLabel.textContent = '跳过';
    // Each sheet crosses the viewer edge-first, opens to its face, turns onto
    // its edge again and recedes into the ribbon. Only one face fills the centre
    // at a time, while adjacent arrivals and departures overlap.
    const stagger = 320;
    const duration = 1320;
    const faceOffset = .30;
    const nearScale = Math.min(3.6, layoutWidth * .69 / baseCardWidth, layoutHeight * .63 / baseCardWidth);
    cards.forEach((card, index) => {
      const pose = poses[index];
      const sign = index % 2 === 0 ? 1 : -1;
      const exitSign = Math.abs(pose.x) > layoutWidth * .08 ? Math.sign(pose.x) : sign;
      const exitX = pose.x * .4 + exitSign * layoutWidth * .22;
      const exitY = pose.y * .45 + sign * layoutHeight * .11;
      // A near-size paper copy remains sharp at the foreground scale, then hands
      // off to the interactive card at the identical resting pose.
      const flyer = createFlyingPaper(card, nearScale);
      card.style.visibility = 'hidden';
      stage.append(flyer);
      introFlyers.push(flyer);
      const effect = flyer.animate([
        { offset: 0, opacity: 0, zIndex: 145, transform: paperFlightTransform(-sign * layoutWidth * .66, -sign * layoutHeight * .20, 85, .88, 7 * sign, 90 * sign, 16 * sign), easing: 'linear' },
        { offset: .04, opacity: 1, zIndex: 145, transform: paperFlightTransform(-sign * layoutWidth * .57, -sign * layoutHeight * .18, 115, .92, 6 * sign, 90 * sign, 15 * sign), easing: 'cubic-bezier(.34,.03,.72,.63)' },
        { offset: .14, opacity: 1, zIndex: 165, transform: paperFlightTransform(-sign * layoutWidth * .30, -sign * layoutHeight * .10, 145, .91, 5 * sign, 90 * sign, 12 * sign), easing: 'cubic-bezier(.22,.48,.36,1)' },
        { offset: .23, opacity: 1, zIndex: 200, transform: paperFlightTransform(-sign * layoutWidth * .11, -sign * layoutHeight * .035, 185, .86, 3 * sign, 49 * sign, 6 * sign), easing: 'ease-out' },
        { offset: faceOffset, opacity: 1, zIndex: 230, transform: paperFlightTransform(-7 * sign, 0, 185, .82, 0, 0, 0), easing: 'linear' },
        { offset: .49, opacity: 1, zIndex: 230, transform: paperFlightTransform(7 * exitSign, -3 * sign, 185, .82, 0, 0, 0), easing: 'cubic-bezier(.42,0,.74,.6)' },
        { offset: .66, opacity: 1, zIndex: 170, transform: paperFlightTransform(exitX, exitY, -35, .73, -9 * sign, -98 * exitSign, -14 * exitSign), easing: 'linear' },
        { offset: .73, opacity: 1, zIndex: 150, transform: paperFlightTransform(pose.x * .73 + exitSign * layoutWidth * .11, pose.y * .69 + sign * layoutHeight * .07, -125, .61, -7 * sign, -90 * exitSign, -9 * exitSign), easing: 'cubic-bezier(.23,.68,.25,1)' },
        { offset: .91, opacity: 1, zIndex: 100, transform: paperFlightTransform(pose.x, pose.y, -22, pose.scale * 1.1 / nearScale, 0, pose.yaw - 8 * exitSign, pose.roll), easing: 'ease-out' },
        { offset: 1, opacity: 1, zIndex: pose.zIndex, transform: paperFlightTransform(pose.x, pose.y, 0, pose.scale / nearScale, 0, pose.yaw, pose.roll) }
      ], { duration, delay: index * stagger, fill: 'both' });
      introAnimations.push(effect);
      effect.finished.then(() => {
        if (run !== introRun || !introActive) return;
        card.style.removeProperty('visibility');
        flyer.remove();
      }, () => {});
    });
    const title = viewport.querySelector('.orbit-center');
    introAnimations.push(title.animate([
      { opacity: .2, transform: 'translateX(-50%) translateY(-12px)' },
      { opacity: 1, transform: 'translateX(-50%) translateY(0)' }
    ], { duration: 600, easing: 'cubic-bezier(.18,.68,.25,1)', fill: 'both' }));
    title.querySelectorAll('.kinetic-word > span').forEach((letter, index) => {
      introAnimations.push(letter.animate([
        { opacity: 0, transform: 'translateY(22px) rotateX(-55deg)' },
        { opacity: 1, transform: 'translateY(0) rotateX(0deg)' }
      ], { duration: 520, delay: 90 + index * 55, easing: 'cubic-bezier(.16,.74,.24,1)', fill: 'both' }));
    });
    viewport.querySelectorAll('.orbit-track').forEach(track => {
      introAnimations.push(track.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 850, delay: 600, easing: 'ease-out', fill: 'both' }));
    });
    showProduct(ringWorks[0]);
    const clock = introAnimations[count - 1];
    function syncEntranceName() {
      if (run !== introRun || !introActive) return;
      const elapsed = Number(clock.currentTime) || 0;
      const current = Math.min(count - 1, Math.max(0, Math.floor((elapsed - duration * faceOffset) / stagger)));
      showProduct(ringWorks[current]);
      introLabelFrame = requestAnimationFrame(syncEntranceName);
    }
    introLabelFrame = requestAnimationFrame(syncEntranceName);
    Promise.allSettled(introAnimations.map(effect => effect.finished)).then(() => {
      if (run === introRun) finishEntrance();
    });
  }

  function canAutoRotate() {
    return playing && autoReady && inView && !document.hidden && !hoverCard && !focusViewport && !drag;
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
    finishEntrance();
    hoverCard = null;
    focusCard = null;
    setPlaying(false);
    const from = animation ? animation.to : phase;
    rotateTo((Math.round(from * count) + direction) / count);
  }

  document.querySelector('.orbit-prev').addEventListener('click', () => step(1));
  document.querySelector('.orbit-next').addEventListener('click', () => step(-1));
  playButton.addEventListener('click', () => {
    finishEntrance();
    setPlaying(!playing);
  });
  replayButton.addEventListener('click', () => {
    if (introActive) finishEntrance();
    else startEntrance(true);
  });

  viewport.addEventListener('focusin', event => { focusViewport = event.target.matches(':focus-visible'); });
  viewport.addEventListener('focusout', event => {
    if (!viewport.contains(event.relatedTarget)) {
      focusViewport = false;
      wake();
    }
  });
  viewport.addEventListener('pointerleave', () => {
    viewport.style.setProperty('--studio-shift-x', '0px');
    viewport.style.setProperty('--studio-shift-y', '0px');
    hoverCard = null;
    updateDetail();
    wake();
  });
  viewport.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    if (introActive) {
      finishEntrance();
      return;
    }
    animation = null;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, phase, lastX: event.clientX, time: event.timeStamp, velocity: 0, moved: false };
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag && event.pointerType === 'mouse' && !reducedMotion.matches) {
      const rect = viewport.getBoundingClientRect();
      viewport.style.setProperty('--studio-shift-x', `${(event.clientX - rect.left - rect.width / 2) / rect.width * 19}px`);
      viewport.style.setProperty('--studio-shift-y', `${(event.clientY - rect.top - rect.height / 2) / rect.height * 13}px`);
    }
    if (!drag || drag.id !== event.pointerId) return;
    const deltaX = event.clientX - drag.x;
    const deltaY = event.clientY - drag.y;
    if (!drag.moved && Math.abs(deltaX) > 6 && Math.abs(deltaX) > Math.abs(deltaY)) {
      drag.moved = true;
      setPlaying(false);
      viewport.classList.add('is-dragging');
      viewport.setPointerCapture(event.pointerId);
      hoverCard = null;
      focusCard = null;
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
  viewport.addEventListener('wheel', event => {
    if (event.ctrlKey || drag) return;
    const horizontal = event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY);
    const delta = horizontal ? (event.deltaX || event.deltaY) : event.deltaY;
    if (!delta || (reducedMotion.matches && !horizontal)) return;
    // Vertical wheel events still scroll the page normally. Horizontal/shift
    // wheel is an explicit gesture for exploring the ribbon itself.
    if (horizontal) event.preventDefault();
    finishEntrance();
    if (horizontal) setPlaying(false);
    animation = null;
    hoverCard = null;
    focusCard = null;
    const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? layoutHeight : 1;
    phase -= delta * units / Math.max(560, layoutWidth * 1.7);
    render();
    updateDetail();
    wake();
  }, { passive: false });
  viewport.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      if (event.target !== viewport) viewport.focus({ preventScroll: true });
      step(event.key === 'ArrowLeft' ? 1 : -1);
    }
    else if (event.target === viewport && event.key === ' ') {
      finishEntrance();
      setPlaying(!playing);
    }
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
    if (event.matches) {
      finishEntrance();
      setPlaying(false);
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && introActive) finishEntrance();
  });
  document.addEventListener('visibilitychange', wake);
  setPlaying(playing);
  buildPath();
  if (!location.hash || location.hash === '#top') startEntrance();
  else {
    autoReady = true;
    wake();
  }
}
