'use strict';

// The site uses native animations and scroll position; ordinary scrolling and
// the original links remain usable if motion is unavailable or reduced.
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let cardsObserver = null;

function animateGalleryCards(cards) {
  if (motionPreference.matches || !('IntersectionObserver' in window)) return;
  if (!cardsObserver) {
    cardsObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const card = entry.target;
        observer.unobserve(card);
        card.classList.remove('card-awaiting');
        if (motionPreference.matches || typeof card.animate !== 'function') return;
        card.animate([
          { opacity: 0, transform: 'perspective(800px) translateY(35px) rotateX(12deg) scale(.91)' },
          { opacity: 1, transform: 'perspective(800px) translateY(-3px) rotateX(-2deg) scale(1.015)', offset: .78 },
          { opacity: 1, transform: 'none' }
        ], { duration: 620, delay: Number(card.dataset.motionDelay || 0), easing: 'cubic-bezier(.18,.72,.25,1)', fill: 'backwards' });
      });
    }, { threshold: .12 });
  }
  cards.forEach((card, index) => {
    card.classList.add('card-awaiting');
    card.dataset.motionDelay = String((index % 3) * 68);
    cardsObserver.observe(card);
    card.addEventListener('focus', () => {
      if (card.classList.contains('card-awaiting')) {
        cardsObserver.unobserve(card);
        card.classList.remove('card-awaiting');
      }
    }, { once: true });
  });
}

function clearGalleryCardAnimations(cards) {
  if (!cardsObserver) return;
  cards.forEach(card => cardsObserver.unobserve(card));
}

function animateMotionImage(image) {
  if (motionPreference.matches || typeof image.animate !== 'function') return;
  image.getAnimations().forEach(effect => effect.cancel());
  image.animate([
    { opacity: .2, transform: 'translateX(22px) scale(1.055)', clipPath: 'inset(0 0 0 16%)' },
    { opacity: 1, transform: 'translateX(0) scale(1)', clipPath: 'inset(0 0 0 0)' }
  ], { duration: 430, easing: 'cubic-bezier(.18,.72,.25,1)' });
}

function initializeChapterMotion() {
  if (!('IntersectionObserver' in window) || typeof Element.prototype.animate !== 'function') return;

  const headings = document.querySelectorAll('.collection-heading, .reflection-heading, .works .section-heading');
  const dividers = document.querySelectorAll('.section-divider');
  const stickerCanvas = document.querySelector('.sticker-canvas');
  const activeAnimations = new Set();

  function play(element, keyframes, options) {
    const animation = element.animate(keyframes, options);
    activeAnimations.add(animation);
    animation.addEventListener('finish', () => activeAnimations.delete(animation), { once: true });
    animation.addEventListener('cancel', () => activeAnimations.delete(animation), { once: true });
  }

  const observer = new IntersectionObserver((entries, entryObserver) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const element = entry.target;
      entryObserver.unobserve(element);
      if (motionPreference.matches) return;

      if (element === stickerCanvas) {
        element.querySelectorAll('.sticker-art').forEach((art, index) => {
          const rotation = getComputedStyle(art).getPropertyValue('--rotation').trim() || '0deg';
          play(art, [
            { opacity: 0, transform: `translate(0, -43px) rotate(calc(${rotation} - 23deg)) scale(.72)` },
            { opacity: 1, transform: `translate(0, 4px) rotate(calc(${rotation} + 7deg)) scale(1.06)`, offset: .72 },
            { opacity: 1, transform: `rotate(${rotation})` }
          ], { duration: 690, delay: (index % 6) * 75, easing: 'cubic-bezier(.17,.73,.24,1)', fill: 'backwards' });
        });
      } else if (element.classList.contains('section-divider')) {
        element.querySelectorAll('span:not(.divider-flower)').forEach(line => {
          play(line, [
            { opacity: .25, transform: 'scaleX(0)' },
            { opacity: 1, transform: 'scaleX(1)' }
          ], { duration: 900, easing: 'cubic-bezier(.19,1,.22,1)' });
        });
        play(element.querySelector('.divider-flower'), [
          { opacity: 0, transform: 'rotate(-145deg) scale(.35)' },
          { opacity: 1, transform: 'rotate(12deg) scale(1.18)', offset: .78 },
          { opacity: 1, transform: 'none' }
        ], { duration: 900, easing: 'cubic-bezier(.19,1,.22,1)' });
      } else {
        const parts = element.querySelectorAll('.section-kicker, h2, .section-description, .reflection-stat');
        parts.forEach((part, index) => {
          play(part, [
            { opacity: 0, transform: 'translateY(22px) rotate(-2deg)' },
            { opacity: 1, transform: 'none' }
          ], { duration: 700, delay: index * 95, easing: 'cubic-bezier(.16,.76,.23,1)', fill: 'backwards' });
        });
      }
    });
  }, { threshold: .12 });

  headings.forEach(heading => observer.observe(heading));
  dividers.forEach(divider => observer.observe(divider));
  if (stickerCanvas) {
    observer.observe(stickerCanvas);
    // Dragging or keyboard focus always takes precedence over the landing effect.
    const releaseSticker = event => {
      const art = event.target.closest('.sticker')?.querySelector('.sticker-art');
      if (art) art.getAnimations().filter(animation => activeAnimations.has(animation)).forEach(animation => animation.cancel());
    };
    stickerCanvas.addEventListener('pointerdown', releaseSticker);
    stickerCanvas.addEventListener('focusin', releaseSticker);
  }
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) activeAnimations.forEach(animation => animation.cancel());
  });
}

function initializeScrollPainting() {
  const sections = Array.from(document.querySelectorAll('main > section'));
  if (!sections.length) return () => {};

  sections.forEach(section => {
    section.classList.add('scroll-paper-section');
    const topRoll = document.createElement('span');
    topRoll.className = 'scroll-paper-roll scroll-paper-roll-top';
    topRoll.setAttribute('aria-hidden', 'true');
    const bottomRoll = document.createElement('span');
    bottomRoll.className = 'scroll-paper-roll scroll-paper-roll-bottom';
    bottomRoll.setAttribute('aria-hidden', 'true');
    section.append(topRoll, bottomRoll);
    section.addEventListener('click', event => {
      if (event.target.closest('button, a')) return;
      section.classList.toggle('is-flat');
    });
  });

  function update() {
    const maximum = document.documentElement.scrollHeight - window.innerHeight;
    const pageProgress = maximum > 0 ? Math.max(0, Math.min(1, window.scrollY / maximum)) : 0;
    document.documentElement.style.setProperty('--gallery-stage-shift', `${((pageProgress - .5) * 26).toFixed(2)}px`);
    document.documentElement.style.setProperty('--gallery-stage-tilt', `${(58 + pageProgress * 8).toFixed(2)}deg`);
    document.documentElement.style.setProperty('--gallery-stage-turn', `${((pageProgress - .5) * 14).toFixed(2)}deg`);

    sections.forEach(section => {
      if (motionPreference.matches) {
        section.style.removeProperty('--scroll-paper-roll');
        section.style.removeProperty('--scroll-paper-sway');
        section.style.removeProperty('--scroll-paper-depth');
        section.style.removeProperty('--scroll-paper-unfold');
        section.style.removeProperty('--section-bg-x');
        section.style.removeProperty('--section-bg-y');
        return;
      }
      const rect = section.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const progress = Math.max(-1, Math.min(1, (center - window.innerHeight / 2) / (window.innerHeight * .72)));
      section.style.setProperty('--scroll-paper-roll', `${(progress * 11).toFixed(2)}deg`);
      section.style.setProperty('--scroll-paper-sway', `${(progress * -2.4).toFixed(2)}deg`);
      section.style.setProperty('--scroll-paper-depth', `${(Math.abs(progress) * 18).toFixed(2)}px`);
      section.style.setProperty('--scroll-paper-unfold', (1 - Math.abs(progress) * .18).toFixed(3));
      section.style.setProperty('--section-bg-x', `${(progress * -18).toFixed(2)}px`);
      section.style.setProperty('--section-bg-y', `${(progress * 26).toFixed(2)}px`);
    });
  }

  motionPreference.addEventListener('change', update);
  update();
  return update;
}

function initializePageMotion() {
  const viewport = document.querySelector('#orbit-viewport');
  const sparkLayer = document.querySelector('.cursor-sparks');
  const hero = document.querySelector('.exhibition');
  const grid = document.querySelector('#work-grid');
  const updateScrollPainting = initializeScrollPainting();
  let lastSpark = null;
  let lastSparkTime = 0;
  let sparkIndex = 0;
  let activeTilt = null;
  let frame = 0;

  function paintScroll() {
    const maximum = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maximum > 0 ? Math.max(0, Math.min(1, window.scrollY / maximum)) : 0;
    document.documentElement.style.setProperty('--reading-progress', String(progress));
    const heroProgress = Math.max(0, Math.min(1, -hero.getBoundingClientRect().top / hero.offsetHeight));
    hero.style.setProperty('--hero-scroll', motionPreference.matches ? '0' : heroProgress.toFixed(3));
    updateScrollPainting();
    frame = 0;
  }
  function requestPaint() {
    if (!frame) frame = requestAnimationFrame(paintScroll);
  }
  window.addEventListener('scroll', requestPaint, { passive: true });
  window.addEventListener('resize', requestPaint);
  paintScroll();

  viewport.addEventListener('pointermove', event => {
    if (motionPreference.matches || event.pointerType !== 'mouse' || viewport.classList.contains('is-dragging') || viewport.classList.contains('is-intro')) return;
    const now = performance.now();
    if (lastSpark && (now - lastSparkTime < 38 || Math.hypot(event.clientX - lastSpark.x, event.clientY - lastSpark.y) < 24)) return;
    lastSpark = { x: event.clientX, y: event.clientY };
    lastSparkTime = now;
    if (sparkLayer.childElementCount >= 18) sparkLayer.firstElementChild.remove();
    const rect = viewport.getBoundingClientRect();
    const particle = document.createElement('span');
    particle.className = `trail-spark trail-spark-${sparkIndex % 3}`;
    particle.style.left = `${event.clientX - rect.left}px`;
    particle.style.top = `${event.clientY - rect.top}px`;
    particle.style.setProperty('--spark-x', `${(sparkIndex % 5 - 2) * 9}px`);
    particle.style.setProperty('--spark-y', `${-19 - (sparkIndex % 4) * 6}px`);
    particle.style.setProperty('--spark-angle', `${(sparkIndex % 5 - 2) * 29}deg`);
    sparkIndex++;
    sparkLayer.append(particle);
    particle.addEventListener('animationend', () => particle.remove(), { once: true });
    setTimeout(() => particle.remove(), 1000);
  });
  viewport.addEventListener('pointerleave', () => { lastSpark = null; });

  function clearTilt() {
    if (!activeTilt) return;
    activeTilt.style.removeProperty('--tilt-x');
    activeTilt.style.removeProperty('--tilt-y');
    activeTilt.style.removeProperty('--glow-x');
    activeTilt.style.removeProperty('--glow-y');
    activeTilt = null;
  }
  grid.addEventListener('pointermove', event => {
    if (motionPreference.matches || event.pointerType !== 'mouse') return;
    const card = event.target.closest('.work-card');
    if (!card) {
      clearTilt();
      return;
    }
    if (card !== activeTilt) clearTilt();
    activeTilt = card;
    const rect = card.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    card.style.setProperty('--tilt-x', `${(0.5 - y) * 9}deg`);
    card.style.setProperty('--tilt-y', `${(x - .5) * 10}deg`);
    card.style.setProperty('--glow-x', `${x * 100}%`);
    card.style.setProperty('--glow-y', `${y * 100}%`);
  });
  grid.addEventListener('pointerleave', clearTilt);

  const journalCount = document.querySelector('#journal-count');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, entryObserver) => {
      if (!entries[0].isIntersecting) return;
      entryObserver.disconnect();
      if (motionPreference.matches) return;
      const total = Number(journalCount.textContent);
      let start = null;
      function tick(time) {
        if (motionPreference.matches) {
          journalCount.textContent = String(total);
          return;
        }
        if (start === null) start = time;
        const fraction = Math.min(1, (time - start) / 950);
        journalCount.textContent = String(Math.round(total * (1 - Math.pow(1 - fraction, 3))));
        if (fraction < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }, { threshold: .4 });
    observer.observe(journalCount);
  }
  motionPreference.addEventListener('change', () => {
    clearTilt();
    if (motionPreference.matches) {
      if (cardsObserver) cardsObserver.disconnect();
      document.querySelectorAll('.card-awaiting').forEach(card => card.classList.remove('card-awaiting'));
      sparkLayer.replaceChildren();
    }
    requestPaint();
  });
  initializeChapterMotion();
}
