'use strict';

function initializeExhibition(works) {
  const selectedWorks = works.filter(work => work.category !== 'practice');
  const order = [25, 17, 11, 10, 1, 23, 8, 5, 12, 19, 14, 2, 9, 20, 16, 6, 3, 24, 13, 15, 22]
    .map(number => `work-${String(number).padStart(2, '0')}`);
  const ribbonWorks = order.map(id => selectedWorks.find(work => work.id === id)).filter(Boolean);
  ribbonWorks.push(...selectedWorks.filter(work => !order.includes(work.id)));
  initializeOverviewRibbon(ribbonWorks, '#orbit-viewport', '#orbit-stage');
  initializeOverviewCaption();
}

function initializeOverviewCaption() {
  const caption = document.querySelector('.overview-pair-heading .kinetic-caption');
  if (!caption || caption.querySelector('.kinetic-caption-letter')) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const letters = Array.from(caption.textContent);
  const animations = [];
  caption.textContent = '';
  // The complete heading already supplies a readable accessible name.
  caption.setAttribute('aria-hidden', 'true');
  letters.forEach((letter, index) => {
    const span = document.createElement('span');
    span.className = 'kinetic-caption-letter';
    span.textContent = letter;
    caption.append(span);
    if (reducedMotion.matches || typeof span.animate !== 'function') return;
    const sideX = index % 4 < 2 ? -1 : 1;
    const sideY = index % 2 ? 1 : -1;
    animations.push(span.animate([
      {
        offset: 0,
        opacity: 0,
        transform: `translate3d(${sideX * 170}px, ${sideY * 110}px, -130px) rotateX(${sideY * 75}deg) rotateY(${sideX * 70}deg) rotate(${sideX * 30}deg) scale(.55)`
      },
      {
        offset: .58,
        opacity: 1,
        transform: `translate3d(${-sideX * 16}px, ${-sideY * 13}px, 40px) rotateX(${-sideY * 16}deg) rotateY(${-sideX * 18}deg) rotate(${-sideX * 9}deg) scale(1.18)`
      },
      { offset: 1, opacity: 1, transform: 'translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) rotate(0deg) scale(1)' }
    ], {
      duration: 2500 + (index % 3) * 120,
      delay: 280 + index * 140,
      easing: 'cubic-bezier(.3,.25,.35,1)',
      fill: 'backwards'
    }));
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) animations.forEach(animation => animation.cancel());
  });
}

// Both overview rows share their geometry, speed and entrance. The independent
// inner sheet animates in while its parent is already travelling along the band.
function initializeOverviewRibbon(works, viewportSelector, trackSelector) {
  const viewport = document.querySelector(viewportSelector);
  const track = document.querySelector(trackSelector);
  if (!viewport || !track || !works.length) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const count = works.length;
  let phase = 0;
  let previousTime = 0;
  let frame = 0;
  let width = 0;
  let height = 0;
  let visible = true;
  let entrancePlayed = false;
  const entranceAnimations = [];

  const cards = works.map(work => {
    const card = document.createElement('div');
    card.className = 'overview-ribbon-card';
    card.setAttribute('aria-hidden', 'true');
    card.style.aspectRatio = `${work.width} / ${work.height}`;
    const sheet = document.createElement('span');
    sheet.className = 'overview-ribbon-sheet';
    const image = document.createElement('img');
    image.src = work.thumb || work.wallThumb || work.src;
    image.alt = '';
    image.draggable = false;
    image.decoding = 'async';
    sheet.append(image);
    card.append(sheet);
    track.append(card);
    return { card, sheet, portrait: work.height > work.width };
  });

  function render() {
    if (!width || !height) return;
    const compact = width < 620;
    const limit = compact ? 6 : 9;
    const radius = width * .30;
    cards.forEach(({ card, portrait }, index) => {
      const relative = ((index - phase + count / 2) % count + count) % count - count / 2;
      const distance = Math.abs(relative);
      const cardWidth = portrait
        ? Math.min(144, height * .54, width * .22)
        : Math.min(188, height * .82, width * .29);
      const x = Math.sin(relative * .26) * radius + relative * (compact ? 8 : 13);
      const y = Math.sin(relative * .5) * Math.min(25, height * .12);
      const scale = 1 - Math.min(.62, distance * .085);
      // Fade out before the modulo wraps to the other side of the stream.
      const edge = Math.max(0, Math.min(1, limit - distance));
      const opacity = (1 - Math.min(.80, distance * .10)) * edge;
      card.style.width = `${cardWidth.toFixed(2)}px`;
      card.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px), 0) rotate(${(relative * 5).toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      card.style.opacity = opacity.toFixed(3);
      card.style.zIndex = String(100 - Math.round(distance * 8));
      card.style.visibility = opacity > .001 ? 'visible' : 'hidden';
    });
  }

  function measure() {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    render();
  }

  function tick(time) {
    frame = 0;
    if (document.hidden || reducedMotion.matches || !visible) {
      previousTime = 0;
      return;
    }
    if (!previousTime) previousTime = time;
    // Roughly one new page every 1.4 seconds, starting on the very first frame.
    phase = (phase + Math.min(time - previousTime, 64) * .00070) % count;
    previousTime = time;
    render();
    frame = requestAnimationFrame(tick);
  }

  function wake() {
    if (!frame && !document.hidden && !reducedMotion.matches && visible) {
      previousTime = 0;
      frame = requestAnimationFrame(tick);
    }
  }

  measure();

  // 汇聚入场动画：若有启动页，等用户点「探索」进入展厅时才播放，
  // 避免动画在启动页遮盖期间就播完（导致进入展厅只看到静态环带）。
  function playEntrance() {
    if (entrancePlayed) return;
    entrancePlayed = true;
    if (reducedMotion.matches) return;
    cards.forEach(({ sheet }, index) => {
      if (typeof sheet.animate !== 'function') return;
      const sideX = index % 4 < 2 ? -1 : 1;
      const sideY = index % 2 ? 1 : -1;
      const flutter = (index % 3 - 1) * 9;
      const effect = sheet.animate([
        {
          offset: 0,
          opacity: 0,
          transform: `translate3d(${sideX * width * .72}px, ${sideY * height * 1.5}px, -180px) rotateX(${sideY * 100}deg) rotateY(${sideX * 150}deg) rotate(${sideX * 65 + flutter}deg) scale(.6)`
        },
        {
          offset: .22,
          opacity: 1,
          transform: `translate3d(${sideX * width * .26}px, ${sideY * height * .4}px, 30px) rotateX(${sideY * 38}deg) rotateY(${sideX * 62}deg) rotate(${sideX * 28 + flutter}deg) scale(1.1)`
        },
        {
          offset: .60,
          opacity: 1,
          transform: `translate3d(${sideX * width * .09}px, ${-sideY * height * .17}px, 110px) rotateX(${-sideY * 24}deg) rotateY(${-sideX * 32}deg) rotate(${-sideX * 19 + flutter * .4}deg) scale(1.3)`
        },
        {
          offset: .85,
          opacity: 1,
          transform: `translate3d(${-sideX * 15}px, ${sideY * 11}px, 30px) rotateX(${sideY * 8}deg) rotateY(${sideX * 12}deg) rotate(${sideX * 6}deg) scale(1.07)`
        },
        {
          offset: 1,
          opacity: 1,
          transform: 'translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) rotate(0deg) scale(1)'
        }
      ], {
        duration: 4800 + (index % 3) * 220,
        delay: (index % 8) * 210 + (viewportSelector === '#layout-overview-viewport' ? 240 : 0),
        easing: 'cubic-bezier(.3,.25,.35,1)',
        fill: 'backwards'
      });
      entranceAnimations.push(effect);
    });
  }

  // 有启动页时，等用户点「探索」进入展厅再播放汇聚动画；否则立即播放。
  if (document.getElementById('intro')) {
    window.addEventListener('selice:enter-gallery', playEntrance, { once: true });
  } else {
    playEntrance();
  }

  new ResizeObserver(measure).observe(viewport);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      wake();
    }, { rootMargin: '100px' }).observe(viewport);
  }
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) entranceAnimations.forEach(effect => effect.cancel());
    wake();
  });
  document.addEventListener('visibilitychange', wake);
  wake();
}
