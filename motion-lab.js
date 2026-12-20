'use strict';

function initializeCollections(works, categories, openLightbox) {
  initializeSpiralGallery(works, categories, openLightbox);
  initializeStickers();
}

function initializeSpiralGallery(works, categories, openLightbox) {
  const viewport = document.querySelector('.spiral-viewport');
  const track = document.querySelector('.spiral-track');
  const directory = document.querySelector('.spiral-directory');
  const selectedName = document.querySelector('.spiral-selected-name');
  const selectedCategory = document.querySelector('.spiral-selected-category');
  const pageNumber = document.querySelector('.spiral-count');
  const previous = document.querySelector('.spiral-prev');
  const next = document.querySelector('.spiral-next');
  const viewWork = document.querySelector('.spiral-view');
  if (!viewport || !track || !directory) return;

  const items = works.filter(work => work.category !== 'practice');
  if (!items.length) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cards = [];
  const rows = [];
  const count = items.length;
  let phase = 0;
  let active = -1;
  let animation = null;
  let drag = null;
  let frame = 0;
  let ignoreClick = false;
  let wheelDistance = 0;
  let lastWheelEvent = 0;
  let lastWheelStep = -Infinity;
  let focusOnSelect = false;
  let spacing = 0;
  let visibleDistance = 0;

  function wrap(index) {
    return ((index % count) + count) % count;
  }

  function relativeTo(value, center) {
    return ((value - center + count / 2) % count + count) % count - count / 2;
  }

  items.forEach((work, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'spiral-card';
    card.setAttribute('aria-label', `查看${work.title}`);
    const image = document.createElement('img');
    image.src = work.wallThumb || work.thumb || work.src;
    image.alt = work.alt;
    image.draggable = false;
    image.decoding = 'async';
    const arrow = document.createElement('span');
    arrow.className = 'spiral-card-arrow';
    arrow.textContent = '↗';
    arrow.setAttribute('aria-hidden', 'true');
    card.append(image, arrow);
    card.addEventListener('click', () => {
      if (ignoreClick) return;
      openLightbox(work, items);
    });
    track.append(card);
    cards.push(card);

    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'spiral-row';
    row.setAttribute('aria-pressed', 'false');
    const number = document.createElement('span');
    number.className = 'spiral-row-number';
    number.textContent = String(index + 1).padStart(2, '0');
    const description = document.createElement('span');
    const title = document.createElement('strong');
    title.textContent = work.title;
    const category = document.createElement('small');
    category.textContent = categories[work.category] || '';
    description.append(title, category);
    const rowArrow = document.createElement('span');
    rowArrow.className = 'spiral-row-arrow';
    rowArrow.textContent = '↗';
    rowArrow.setAttribute('aria-hidden', 'true');
    row.append(number, description, rowArrow);
    row.addEventListener('click', () => goTo(index));
    directory.append(row);
    rows.push(row);
  });

  function keepRowVisible(row) {
    const top = row.offsetTop;
    const bottom = top + row.offsetHeight;
    if (top < directory.scrollTop) directory.scrollTop = top;
    else if (bottom > directory.scrollTop + directory.clientHeight) directory.scrollTop = bottom - directory.clientHeight;
  }

  function fitCards() {
    const viewportWidth = viewport.clientWidth;
    const viewportHeight = viewport.clientHeight;
    if (!viewportWidth || !viewportHeight) return;
    const compact = viewportWidth < 600;
    const maxWidth = compact ? 210 : 270;
    const maxHeight = compact ? 150 : 185;
    let tallestCard = 0;

    cards.forEach((card, index) => {
      const work = items[index];
      const ratio = work.width / work.height;
      let width = maxWidth;
      let height = width / ratio;
      if (height > maxHeight) {
        height = maxHeight;
        width = height * ratio;
      }
      card.style.width = `${width.toFixed(2)}px`;
      card.style.height = `${height.toFixed(2)}px`;
      tallestCard = Math.max(tallestCard, height);
    });
    spacing = Math.max(118, tallestCard + 24, viewportHeight * .36);
    // Leave room for each card's rotation and shadow outside the clipped stage.
    visibleDistance = (viewportHeight / 2 + tallestCard + 50) / spacing;
    render();
  }

  function updateSelection(index) {
    if (active === index) return;
    const direction = active < 0 ? 0 : Math.sign(relativeTo(index, active));
    active = index;
    const work = items[index];
    cards.forEach((card, cardIndex) => {
      card.classList.toggle('is-active', cardIndex === active);
      card.tabIndex = cardIndex === active ? 0 : -1;
    });
    rows.forEach((row, rowIndex) => {
      row.classList.toggle('is-active', rowIndex === active);
      row.setAttribute('aria-pressed', String(rowIndex === active));
    });
    selectedName.textContent = work.title;
    selectedCategory.textContent = categories[work.category] || '';
    if (direction && !reducedMotion.matches && typeof selectedName.animate === 'function') {
      selectedName.getAnimations().forEach(effect => effect.cancel());
      selectedName.animate([
        { opacity: .18, transform: `translateY(${direction * 12}px)`, clipPath: 'inset(12% 0 0 0)' },
        { opacity: 1, transform: 'none', clipPath: 'inset(0)' }
      ], { duration: 300, easing: 'cubic-bezier(.17,.75,.24,1)' });
    }
    pageNumber.textContent = `${String(active + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`;
    viewWork.setAttribute('aria-label', `查看${work.title}高清图`);
    const activeImage = cards[index].querySelector('img');
    if (work.thumb && activeImage.getAttribute('src') !== work.thumb) activeImage.src = work.thumb;
    keepRowVisible(rows[index]);
    if (focusOnSelect) {
      focusOnSelect = false;
      if (track.contains(document.activeElement)) cards[index].focus({ preventScroll: true });
    }
  }

  function render() {
    if (!spacing) return;
    cards.forEach((card, index) => {
      const relative = relativeTo(index, phase);
      const distance = Math.abs(relative);
      if (distance > visibleDistance) {
        card.style.visibility = 'hidden';
        return;
      }
      card.style.visibility = 'visible';
      const x = Math.sin(relative * .65) * 42;
      const y = relative * spacing;
      const angle = relative * 24;
      const scale = 1 - Math.min(1, distance * .12);
      // This is the same orthographic Y rotation projected onto a flat sheet.
      // The 2D equivalent avoids nested 3D surfaces inside the scrolling chapter.
      const widthScale = Math.cos(angle * Math.PI / 180);
      card.style.transform = `translate(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px)) scaleX(${widthScale.toFixed(3)}) rotate(${(angle * -.16).toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      card.style.opacity = String(1 - Math.min(.92, distance * .23));
      card.style.zIndex = String(100 - Math.round(distance * 10));
    });
    updateSelection(wrap(Math.round(phase)));
  }

  function tick(time) {
    frame = 0;
    if (!animation) return;
    if (animation.start === null) animation.start = time;
    const progress = Math.min(1, (time - animation.start) / 440);
    const eased = 1 - Math.pow(1 - progress, 3);
    phase = animation.from + (animation.to - animation.from) * eased;
    render();
    if (progress < 1) frame = requestAnimationFrame(tick);
    else animation = null;
  }

  function animateTo(target) {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (reducedMotion.matches) {
      phase = target;
      animation = null;
      render();
      return;
    }
    animation = { from: phase, to: target, start: null };
    frame = requestAnimationFrame(tick);
  }

  function goTo(index) {
    const current = animation ? animation.to : phase;
    animateTo(current + relativeTo(index, current));
  }

  function step(direction) {
    animateTo(Math.round(animation ? animation.to : phase) + direction);
  }

  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  viewWork.addEventListener('click', () => openLightbox(items[active], items));

  viewport.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    focusOnSelect = false;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    animation = null;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, phase, moved: false, touch: event.pointerType === 'touch' };
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && (drag.touch ? Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy) : Math.hypot(dx, dy) > 8)) {
      drag.moved = true;
      drag.axis = drag.touch || Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      viewport.classList.add('is-dragging');
      viewport.setPointerCapture(event.pointerId);
    }
    if (!drag.moved) return;
    const movement = drag.axis === 'x' ? dx : dy;
    phase = drag.phase - movement / Math.max(92, viewport.clientHeight * .27);
    render();
  });
  function finishDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    if (drag.moved) {
      ignoreClick = true;
      setTimeout(() => { ignoreClick = false; }, 0);
      animateTo(Math.round(phase));
    }
    viewport.classList.remove('is-dragging');
    drag = null;
  }
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);
  viewport.addEventListener('click', event => {
    if (!ignoreClick) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  // The wheel can select another drawing while normal page scrolling continues.
  viewport.addEventListener('wheel', event => {
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!delta) return;
    const now = performance.now();
    if (now - lastWheelEvent > 250) wheelDistance = 0;
    lastWheelEvent = now;
    wheelDistance += delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1);
    if (Math.abs(wheelDistance) > 65 && now - lastWheelStep > 300) {
      step(wheelDistance > 0 ? 1 : -1);
      wheelDistance = 0;
      lastWheelStep = now;
    }
  }, { passive: true });

  viewport.addEventListener('keydown', event => {
    if (['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(event.key)) {
      event.preventDefault();
      focusOnSelect = event.target !== viewport;
      step(event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1);
    } else if (event.target === viewport && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      if (active >= 0) openLightbox(items[active], items);
    }
  });
  directory.addEventListener('keydown', event => {
    const index = rows.indexOf(event.target.closest('.spiral-row'));
    if (index < 0 || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : wrap(index + (event.key === 'ArrowDown' ? 1 : -1));
    rows[target].focus({ preventScroll: true });
    goTo(target);
  });
  new ResizeObserver(fitCards).observe(viewport);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches && animation) animateTo(animation.to);
  });
  fitCards();
}

function initializeStickers() {
  const canvas = document.querySelector('.sticker-canvas');
  const reset = document.querySelector('.sticker-reset');
  const status = document.querySelector('.sticker-status');
  if (!canvas || !reset) return;
  const stickers = [...canvas.querySelectorAll('.sticker')];
  let drag = null;
  let layer = stickers.length + 10;

  function place(sticker, centerX, centerY) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const halfWidth = Math.min(sticker.offsetWidth / 2 + 4, width / 2);
    const halfHeight = Math.min(sticker.offsetHeight / 2 + 4, height / 2);
    const x = Math.min(width - halfWidth, Math.max(halfWidth, centerX));
    const y = Math.min(height - halfHeight, Math.max(halfHeight, centerY));
    sticker.style.left = `${x / width * 100}%`;
    sticker.style.top = `${y / height * 100}%`;
  }

  function lift(sticker) {
    layer++;
    sticker.style.zIndex = String(layer);
  }

  function restore(sticker) {
    sticker.style.removeProperty('left');
    sticker.style.removeProperty('top');
    sticker.style.removeProperty('z-index');
    sticker.classList.remove('is-dragging');
  }

  stickers.forEach(sticker => {
    sticker.addEventListener('pointerdown', event => {
      if (drag || !event.isPrimary || event.button !== 0) return;
      drag = { sticker, id: event.pointerId, startX: event.clientX, startY: event.clientY, x: sticker.offsetLeft, y: sticker.offsetTop };
      lift(sticker);
      sticker.classList.add('is-dragging');
      sticker.setPointerCapture(event.pointerId);
    });
    sticker.addEventListener('pointermove', event => {
      if (!drag || drag.sticker !== sticker || drag.id !== event.pointerId) return;
      place(sticker, drag.x + event.clientX - drag.startX, drag.y + event.clientY - drag.startY);
    });
    function finish(event) {
      if (!drag || drag.sticker !== sticker || drag.id !== event.pointerId) return;
      drag = null;
      sticker.classList.remove('is-dragging');
    }
    sticker.addEventListener('pointerup', finish);
    sticker.addEventListener('pointercancel', finish);
    sticker.addEventListener('lostpointercapture', finish);
    sticker.addEventListener('keydown', event => {
      if (event.key === 'Home') {
        event.preventDefault();
        restore(sticker);
        status.textContent = `${sticker.dataset.label}已归位。`;
        return;
      }
      const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (!directions[event.key]) return;
      event.preventDefault();
      const [dx, dy] = directions[event.key];
      const distance = event.shiftKey ? 26 : 10;
      lift(sticker);
      place(sticker, sticker.offsetLeft + dx * distance, sticker.offsetTop + dy * distance);
      status.textContent = `${sticker.dataset.label}已移动。`;
    });
  });

  reset.addEventListener('click', () => {
    stickers.forEach(restore);
    layer = stickers.length + 10;
    status.textContent = '所有贴纸已回到初始位置。';
  });
  new ResizeObserver(() => {
    stickers.forEach(sticker => {
      if (sticker.style.left) place(sticker, sticker.offsetLeft, sticker.offsetTop);
    });
  }).observe(canvas);
}
