'use strict';

const layoutExtensions = new Set([12, 19, 26]);

window.LAYOUT_WORKS = Array.from({ length: 31 }, (_, index) => {
  const number = index + 1;
  const padded = String(number).padStart(2, '0');
  const extension = layoutExtensions.has(number) ? 'png' : 'jpg';
  const width = extension === 'png' ? 1785 : 1280;
  const height = extension === 'png' ? 2526 : 1811;
  const src = `assets/works/layout/layout-${padded}.${extension}`;
  return {
    id: `layout-${padded}`,
    title: `排版研究 · ${padded}`,
    category: 'layout',
    src,
    alt: `第 ${number} 张竖版排版设计练习页面`,
    width,
    height
  };
});

function initializeLayoutOverview(layoutWorks) {
  initializeOverviewRibbon(layoutWorks, '#layout-overview-viewport', '#layout-overview-pages');
}

function initializeLayoutPress(layoutWorks, openLightbox) {
  const track = document.querySelector('#layout-press-track');
  const press = document.querySelector('#layout-press');
  if (!track || !press || !layoutWorks.length) return;

  const previousPage = press.querySelector('.layout-page-prev');
  const currentPage = press.querySelector('.layout-page-current');
  const nextPage = press.querySelector('.layout-page-next');
  const previousImage = previousPage.querySelector('img');
  const currentImage = currentPage.querySelector('img');
  const nextImage = nextPage.querySelector('img');
  const indexLabel = press.querySelector('#layout-index');
  const titleLabel = press.querySelector('#layout-page-title');
  const captionLabel = press.querySelector('#layout-page-caption');
  const progressLabel = press.querySelector('#layout-progress-label');
  const progressBar = press.querySelector('.layout-press-progress > span');
  const previousButton = press.querySelector('.layout-prev');
  const nextButton = press.querySelector('.layout-next');
  const openButton = press.querySelector('.layout-open');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const count = layoutWorks.length;
  let baseIndex = 0;
  let activeIndex = 0;
  let scrollFrame = 0;
  const scrollSpace = document.createElement('div');
  scrollSpace.className = 'layout-press-scroll-space';
  scrollSpace.setAttribute('aria-hidden', 'true');
  track.append(scrollSpace);

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const padded = value => String(value + 1).padStart(2, '0');

  function assignImage(image, work) {
    if (!work) {
      image.removeAttribute('src');
      image.alt = '';
      return;
    }
    if (image.dataset.workId !== work.id) {
      image.dataset.workId = work.id;
      image.src = work.src;
      image.width = work.width;
      image.height = work.height;
    }
    image.alt = work.alt;
  }

  function updateMeta(index) {
    const work = layoutWorks[index];
    if (!work) return;
    activeIndex = index;
    indexLabel.textContent = `${padded(index)} / ${String(count).padStart(2, '0')}`;
    titleLabel.textContent = work.title;
    captionLabel.textContent = index === 0
      ? '每一页都从图像、文字与秩序开始。'
      : '继续翻页，让新的版式从纸叠中展开。';
    progressLabel.textContent = padded(index);
    currentPage.setAttribute('aria-label', `打开${work.title}高清图`);
    previousButton.disabled = index === 0;
    nextButton.disabled = index === count - 1;
  }

  function assignStack(index) {
    baseIndex = index;
    assignImage(previousImage, layoutWorks[index - 1]);
    assignImage(currentImage, layoutWorks[index]);
    assignImage(nextImage, layoutWorks[index + 1]);
    previousPage.classList.toggle('is-empty', index === 0);
    nextPage.classList.toggle('is-empty', index === count - 1);
  }

  function render(position) {
    const safePosition = clamp(position, 0, count - 1);
    const nextBase = Math.min(Math.floor(safePosition), count - 1);
    const turn = count === 1 ? 0 : safePosition - nextBase;
    if (nextBase !== baseIndex) assignStack(nextBase);

    const nearest = turn >= .5 && nextBase < count - 1 ? nextBase + 1 : nextBase;
    press.style.setProperty('--layout-turn', turn.toFixed(4));
    press.style.setProperty('--layout-progress', (safePosition / Math.max(1, count - 1)).toFixed(4));
    press.style.setProperty('--layout-pointer-x', press.style.getPropertyValue('--layout-pointer-x') || '0');
    press.classList.toggle('is-turning', turn >= .5 && nextBase < count - 1);
    progressBar.style.transform = `scaleX(${(safePosition / Math.max(1, count - 1)).toFixed(4)})`;
    if (nearest !== activeIndex) updateMeta(nearest);
  }

  function renderFromScroll() {
    scrollFrame = 0;
    const travel = Math.max(1, track.scrollHeight - track.clientHeight);
    const progress = clamp(track.scrollTop / travel, 0, 1);
    render(progress * Math.max(1, count - 1));
  }

  function queueRender() {
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(renderFromScroll);
  }

  function syncTrackHeight() {
    const pageDistance = 240;
    scrollSpace.style.height = `${Math.max(0, count - 1) * pageDistance}px`;
    queueRender();
  }

  function scrollToIndex(index) {
    const target = clamp(index, 0, count - 1);
    const travel = Math.max(1, track.scrollHeight - track.clientHeight);
    const top = travel * target / Math.max(1, count - 1);
    track.scrollTo({ top, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  function openCurrent() {
    openLightbox(layoutWorks[activeIndex], layoutWorks);
  }

  assignStack(0);
  updateMeta(0);
  press.querySelector('#layout-total').textContent = `${count} PAGES`;
  render(0);

  currentPage.addEventListener('click', openCurrent);
  openButton.addEventListener('click', openCurrent);
  previousButton.addEventListener('click', () => scrollToIndex(activeIndex - 1));
  nextButton.addEventListener('click', () => scrollToIndex(activeIndex + 1));
  track.addEventListener('scroll', queueRender, { passive: true });
  window.addEventListener('resize', syncTrackHeight);
  reducedMotion.addEventListener('change', syncTrackHeight);

  function playIntro() {
    if (reducedMotion.matches) return;
    press.classList.add('is-intro');
    window.setTimeout(() => press.classList.remove('is-intro'), 1500);
  }

  if ('IntersectionObserver' in window) {
    const introObserver = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      playIntro();
      introObserver.disconnect();
    }, { threshold: .24 });
    introObserver.observe(press);
  } else {
    playIntro();
  }

  new ResizeObserver(queueRender).observe(track);
  syncTrackHeight();
}
