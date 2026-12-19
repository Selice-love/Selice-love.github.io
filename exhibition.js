'use strict';

function initializeExhibition(works, categories, openLightbox) {
  const viewport = document.querySelector('#wall-viewport');
  const stage = document.querySelector('#wall-stage');
  const detail = document.querySelector('#wall-detail');
  const zoomOutput = document.querySelector('#wall-zoom');
  const zoomOut = document.querySelector('.wall-zoom-out');
  const zoomIn = document.querySelector('.wall-zoom-in');
  const reset = document.querySelector('.wall-reset');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const zoomLevels = [1, 1.4, 1.9, 2.5];
  const defaultDetail = '所有练习 · 集训作品墙';
  const order = [7, 1, 25, 17, 11, 20, 21, 8, 23, 9, 14, 6, 4, 13, 19, 5, 16, 24, 18, 22, 2, 10, 3, 12, 15]
    .map(number => `work-${String(number).padStart(2, '0')}`);
  const orderedWorks = order.map(id => works.find(work => work.id === id)).filter(Boolean);
  orderedWorks.push(...works.filter(work => !order.includes(work.id)));
  let zoomIndex = 0;
  let panX = 0;
  let panY = 0;
  let driftX = 0;
  let driftY = 0;
  let drag = null;
  let suppressClick = false;

  document.querySelector('#wall-work-count').textContent = String(orderedWorks.length);
  orderedWorks.forEach((work, index) => {
    const card = document.createElement('button');
    card.className = 'wall-card';
    card.type = 'button';
    card.dataset.workId = work.id;
    card.setAttribute('aria-label', `查看${work.title}，${categories[work.category]}`);
    const ratio = work.height / work.width;
    if (ratio > 1.8) card.classList.add('wall-card-long');
    else if (ratio > 1.1) card.classList.add('wall-card-portrait');
    card.style.setProperty('--card-tilt', `${[-1.5, .6, -0.5, 1.2, -.8, 1.6, -1][index % 7]}deg`);
    card.style.setProperty('--enter-x', `${(index % 5 - 2) * 24}px`);
    card.style.setProperty('--enter-y', `${38 + (index % 4) * 12}px`);
    card.style.setProperty('--enter-rotation', `${[-9, 6, -4, 8, -6][index % 5]}deg`);
    card.style.setProperty('--enter-delay', `${index * 24}ms`);

    const image = document.createElement('img');
    image.src = work.wallThumb || work.thumb || work.src;
    image.alt = work.alt;
    image.draggable = false;
    image.decoding = 'async';
    card.append(image);

    const arrow = document.createElement('span');
    arrow.className = 'wall-card-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';
    card.append(arrow);
    card.addEventListener('pointerenter', () => { detail.textContent = `${work.title} · ${categories[work.category]}`; });
    card.addEventListener('pointerleave', () => { detail.textContent = defaultDetail; });
    card.addEventListener('focus', () => {
      detail.textContent = `${work.title} · ${categories[work.category]}`;
      if (card.matches(':focus-visible')) bringIntoView(card);
    });
    card.addEventListener('blur', () => { detail.textContent = defaultDetail; });
    card.addEventListener('click', () => openLightbox(work, orderedWorks));
    stage.append(card);
  });

  function applyTransform() {
    const scale = zoomLevels[zoomIndex];
    const maxX = viewport.clientWidth * (scale - 1) / 2;
    const maxY = viewport.clientHeight * (scale - 1) / 2;
    panX = Math.min(maxX, Math.max(-maxX, panX));
    panY = Math.min(maxY, Math.max(-maxY, panY));
    stage.style.transform = `translate3d(${panX + driftX}px, ${panY + driftY}px, 0) scale(${scale})`;
  }

  function setZoom(index) {
    const previousScale = zoomLevels[zoomIndex];
    zoomIndex = Math.max(0, Math.min(zoomLevels.length - 1, index));
    const scale = zoomLevels[zoomIndex];
    panX = scale === 1 ? 0 : panX * scale / previousScale;
    panY = scale === 1 ? 0 : panY * scale / previousScale;
    driftX = 0;
    driftY = 0;
    viewport.classList.toggle('is-zoomed', scale !== 1);
    zoomOut.disabled = zoomIndex === 0;
    zoomIn.disabled = zoomIndex === zoomLevels.length - 1;
    zoomOutput.textContent = `${Math.round(scale * 100)}%`;
    if (scale > 1) {
      orderedWorks.forEach((work, workIndex) => {
        const image = stage.children[workIndex].querySelector('img');
        if (work.thumb && image.getAttribute('src') !== work.thumb) image.src = work.thumb;
      });
    }
    applyTransform();
  }

  function bringIntoView(card) {
    if (zoomIndex === 0) return;
    const view = viewport.getBoundingClientRect();
    const rect = card.getBoundingClientRect();
    if (rect.left < view.left || rect.right > view.right) panX += (view.left + view.right - rect.left - rect.right) / 2;
    if (rect.top < view.top || rect.bottom > view.bottom) panY += (view.top + view.bottom - rect.top - rect.bottom) / 2;
    applyTransform();
  }

  zoomOut.addEventListener('click', () => setZoom(zoomIndex - 1));
  zoomIn.addEventListener('click', () => setZoom(zoomIndex + 1));
  reset.addEventListener('click', () => setZoom(0));

  viewport.addEventListener('pointerdown', event => {
    if (zoomIndex === 0 || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, panX, panY, moved: false };
  });
  viewport.addEventListener('pointermove', event => {
    if (drag && drag.id === event.pointerId) {
      const deltaX = event.clientX - drag.x;
      const deltaY = event.clientY - drag.y;
      if (!drag.moved && Math.hypot(deltaX, deltaY) > 5) {
        drag.moved = true;
        viewport.classList.add('is-dragging');
        viewport.setPointerCapture(event.pointerId);
      }
      if (drag.moved) {
        panX = drag.panX + deltaX;
        panY = drag.panY + deltaY;
        applyTransform();
      }
      return;
    }
    if (zoomIndex !== 0 || event.pointerType !== 'mouse' || reducedMotion.matches) return;
    const rect = viewport.getBoundingClientRect();
    driftX = (event.clientX - rect.left - rect.width / 2) / rect.width * 9;
    driftY = (event.clientY - rect.top - rect.height / 2) / rect.height * 8;
    applyTransform();
  });
  function finishDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    if (drag.moved) {
      suppressClick = true;
      window.setTimeout(() => { suppressClick = false; }, 0);
    }
    viewport.classList.remove('is-dragging');
    drag = null;
  }
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);
  viewport.addEventListener('click', event => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  viewport.addEventListener('pointerleave', () => {
    if (drag) return;
    driftX = 0;
    driftY = 0;
    applyTransform();
  });
  viewport.addEventListener('keydown', event => {
    if (event.target !== viewport) return;
    if (event.key === '+' || event.key === '=') setZoom(zoomIndex + 1);
    else if (event.key === '-') setZoom(zoomIndex - 1);
    else if (event.key === 'Home' && zoomIndex !== 0) setZoom(0);
    else if (zoomIndex > 0 && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      if (event.key === 'ArrowLeft') panX += 60;
      if (event.key === 'ArrowRight') panX -= 60;
      if (event.key === 'ArrowUp') panY += 60;
      if (event.key === 'ArrowDown') panY -= 60;
      applyTransform();
    } else return;
    event.preventDefault();
  });
  new ResizeObserver(applyTransform).observe(viewport);
  applyTransform();
}
