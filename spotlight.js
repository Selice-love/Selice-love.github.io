'use strict';

function initializeSpotlight(works, categories, openLightbox) {
  const section = document.querySelector('#spotlight');
  if (!section) return;

  // These are actual works from the existing collection, including one vertical composition.
  const curatedIds = ['work-25', 'work-17', 'work-11', 'work-12', 'work-23'];
  const tones = [[174, 166, 112], [194, 121, 150], [116, 157, 211], [167, 135, 213], [116, 188, 166]];
  const featured = curatedIds.map((id, index) => ({ work: works.find(work => work.id === id), tone: tones[index] })).filter(item => item.work);
  const collection = featured.map(item => item.work);
  if (!collection.length) return;

  const sticky = section.querySelector('.spotlight-sticky');
  const deck = section.querySelector('.spotlight-deck');
  const chapterList = section.querySelector('.spotlight-chapters');
  const caption = section.querySelector('.spotlight-caption');
  const captionCategory = section.querySelector('.spotlight-category');
  const captionTitle = section.querySelector('.spotlight-work-title');
  const previous = section.querySelector('.spotlight-prev');
  const next = section.querySelector('.spotlight-next');
  const view = section.querySelector('.spotlight-view');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const shortViewport = window.matchMedia('(max-height: 500px)');
  let headerHeight = 82;
  let travel = 0;
  let staticMode = false;
  let active = -1;
  let frame = 0;
  let cardWidth = 0;
  let captionAnimation;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const chapterNumber = index => String(index + 1).padStart(2, '0');

  const cards = collection.map((work, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'spotlight-card';
    if (work.height > work.width) card.classList.add('is-portrait');
    card.setAttribute('aria-label', `查看${work.title}`);
    card.dataset.chapter = String(index + 1);

    const picture = document.createElement('span');
    picture.className = 'spotlight-card-picture';
    const image = document.createElement('img');
    image.src = work.thumb || work.src;
    image.alt = work.alt;
    image.width = work.thumbWidth || work.width;
    image.height = work.thumbHeight || work.height;
    image.loading = 'lazy';
    image.decoding = 'async';
    picture.append(image);

    const label = document.createElement('span');
    label.className = 'spotlight-card-label';
    label.textContent = work.title;
    label.setAttribute('aria-hidden', 'true');
    card.append(picture, label);
    card.addEventListener('click', () => openLightbox(work, collection));
    deck.append(card);
    return card;
  });

  const chapters = collection.map((work, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'spotlight-chapter';
    button.textContent = chapterNumber(index);
    button.setAttribute('aria-label', `跳转到${work.title}`);
    button.addEventListener('click', () => moveTo(index));
    chapterList.append(button);
    return button;
  });

  function select(index, announce = true) {
    if (index === active && announce) return;
    active = index;
    const work = collection[index];
    captionCategory.textContent = `${chapterNumber(index)} / ${collection.length.toString().padStart(2, '0')} · ${categories[work.category] || ''}`;
    captionTitle.textContent = work.title;
    view.setAttribute('aria-label', `查看${work.title}高清大图`);
    previous.disabled = index === 0;
    next.disabled = index === collection.length - 1;
    chapters.forEach((chapter, i) => {
      if (i === index) chapter.setAttribute('aria-current', 'true');
      else chapter.removeAttribute('aria-current');
    });
    cards.forEach((card, i) => {
      card.classList.toggle('is-active', i === index);
      card.tabIndex = staticMode || i === index ? 0 : -1;
    });
    if (!staticMode && announce && typeof caption.animate === 'function') {
      captionAnimation?.cancel();
      captionAnimation = caption.animate([{ opacity: 0, transform: 'translateY(9px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 320, easing: 'cubic-bezier(.2,.7,.25,1)' });
    }
  }

  function transformDeck(progress) {
    const position = progress * (cards.length - 1);
    cards.forEach((card, index) => {
      const delta = index - position;
      const distance = Math.abs(delta);
      const direction = Math.sign(delta);
      const depth = Math.min(distance, 2.5);
      const x = delta * cardWidth * (window.innerWidth <= 760 ? .74 : .81);
      const y = depth * (window.innerWidth <= 760 ? 15 : 24) - Math.sin(delta * 1.2) * 8;
      const z = -145 * depth;
      const scale = Math.max(.57, 1 - depth * .12);
      const yaw = -direction * Math.min(distance * 30, 54);
      const roll = direction * Math.min(distance * 6, 13);
      card.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px), ${z.toFixed(2)}px) rotateY(${yaw.toFixed(2)}deg) rotateZ(${roll.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      card.style.setProperty('--card-opacity', String(clamp(1 - distance * .27, .12, 1)));
      card.style.zIndex = String(Math.round(100 - depth * 20));
      card.classList.toggle('is-outside', distance > 2.1);
    });

    // The halo blends between colors so the background travels with the images.
    const floor = Math.floor(position);
    const upper = Math.min(floor + 1, featured.length - 1);
    const blend = position - floor;
    const tone = featured[floor].tone.map((channel, i) => Math.round(channel + (featured[upper].tone[i] - channel) * blend));
    section.style.setProperty('--spot-halo', tone.join(', '));
    section.style.setProperty('--spot-progress', String(progress));
    select(Math.round(position));
  }

  function update() {
    frame = 0;
    if (staticMode) return;
    const progress = clamp((headerHeight - section.getBoundingClientRect().top) / travel, 0, 1);
    transformDeck(progress);
  }

  function queueUpdate() {
    if (!frame) frame = window.requestAnimationFrame(update);
  }

  function layout() {
    staticMode = reducedMotion.matches || shortViewport.matches || collection.length < 2;
    section.classList.toggle('is-static', staticMode);
    if (staticMode) {
      captionAnimation?.cancel();
      cards.forEach(card => {
        card.classList.remove('is-outside');
        card.tabIndex = 0;
      });
      select(0, false);
      return;
    }

    const header = document.querySelector('.site-header');
    headerHeight = header ? header.getBoundingClientRect().height : 0;
    const viewportHeight = Math.max(1, window.innerHeight - headerHeight);
    travel = clamp(window.innerHeight * .62, 315, 535) * (cards.length - 1);
    section.style.setProperty('--spot-header-height', `${headerHeight}px`);
    section.style.setProperty('--spot-viewport', `${viewportHeight}px`);
    section.style.setProperty('--spot-travel', `${travel}px`);
    cardWidth = cards[0].offsetWidth;
    select(Math.max(active, 0), false);
    queueUpdate();
  }

  function moveTo(index) {
    if (staticMode) return;
    const step = clamp(index, 0, collection.length - 1);
    const top = section.getBoundingClientRect().top + window.scrollY - headerHeight + travel * step / (collection.length - 1);
    window.scrollTo({ top, behavior: 'smooth' });
  }

  previous.addEventListener('click', () => moveTo(active - 1));
  next.addEventListener('click', () => moveTo(active + 1));
  view.addEventListener('click', () => openLightbox(collection[active], collection));
  section.addEventListener('keydown', event => {
    if (staticMode || !event.target.closest('button')) return;
    let step;
    if (event.key === 'ArrowLeft') step = active - 1;
    else if (event.key === 'ArrowRight') step = active + 1;
    else if (event.key === 'Home') step = 0;
    else if (event.key === 'End') step = collection.length - 1;
    else return;
    event.preventDefault();
    moveTo(step);
  });

  section.hidden = false;
  layout();
  window.addEventListener('scroll', queueUpdate, { passive: true });
  window.addEventListener('resize', layout);
  reducedMotion.addEventListener('change', layout);
  shortViewport.addEventListener('change', layout);
}
