'use strict';

const works = window.WORKS || [];
const categories = {
  all: '全部作品',
  color: '彩色设计',
  sketch: '线稿构思',
  practice: '基础训练'
};

const grid = document.querySelector('#work-grid');
const filters = document.querySelector('.filters');
const workCount = document.querySelector('.work-count');
const moreButton = document.querySelector('.more-button');
const pageSize = 9;
let category = 'all';
let visibleCount = pageSize;

function matchingWorks() {
  return category === 'all' ? works : works.filter(work => work.category === category);
}

function formatDate(date) {
  if (!date) return '';
  if (date === '12月') return date;
  const [month, day] = date.split('.');
  return `${Number(month)} 月 ${Number(day)} 日`;
}

function makeCard(work, collection) {
  const card = document.createElement('button');
  card.className = 'work-card';
  card.type = 'button';
  card.setAttribute('aria-label', `查看${work.title}`);

  const media = document.createElement('span');
  media.className = 'work-media';
  media.classList.toggle('is-tall', work.height > work.width * 1.15);
  const image = document.createElement('img');
  image.src = work.thumb || work.src;
  image.alt = work.alt;
  image.width = work.thumbWidth || work.width;
  image.height = work.thumbHeight || work.height;
  image.loading = 'lazy';
  image.decoding = 'async';
  const open = document.createElement('span');
  open.className = 'work-open';
  open.setAttribute('aria-hidden', 'true');
  open.innerHTML = '查看作品 <span>↗</span>';
  media.append(image, open);

  const meta = document.createElement('span');
  meta.className = 'work-meta';
  const name = document.createElement('span');
  name.className = 'work-name';
  name.textContent = work.title;
  const type = document.createElement('span');
  type.className = 'work-type';
  type.textContent = categories[work.category];
  meta.append(name, type);
  card.append(media, meta);
  card.addEventListener('click', () => openLightbox(work, collection));
  return card;
}

function renderGallery(append = false) {
  const collection = matchingWorks();
  const start = append ? grid.childElementCount : 0;
  if (!append) {
    clearGalleryCardAnimations([...grid.children]);
    grid.replaceChildren();
  }
  const fragment = document.createDocumentFragment();
  collection.slice(start, visibleCount).forEach(work => fragment.append(makeCard(work, collection)));
  grid.append(fragment);
  animateGalleryCards([...grid.children].slice(start));
  workCount.textContent = `共 ${collection.length} 件`;
  const remaining = collection.length - visibleCount;
  moreButton.parentElement.hidden = remaining <= 0;
  if (remaining > 0) moreButton.innerHTML = `再看 ${Math.min(remaining, pageSize)} 件作品 <span aria-hidden="true">↓</span>`;
}

Object.entries(categories).forEach(([key, label]) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'filter';
  button.textContent = label;
  button.setAttribute('aria-pressed', String(key === category));
  button.addEventListener('click', () => {
    category = key;
    visibleCount = pageSize;
    Array.from(filters.children).forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
    renderGallery();
  });
  filters.append(button);
});

moreButton.addEventListener('click', () => {
  const firstNewIndex = grid.childElementCount;
  visibleCount += pageSize;
  renderGallery(true);
  if (moreButton.parentElement.hidden) grid.children[firstNewIndex]?.focus({ preventScroll: true });
});
renderGallery();

const lightbox = document.querySelector('#lightbox');
const lightboxBody = lightbox.querySelector('.lightbox-body');
const lightboxImage = document.querySelector('#lightbox-image');
const lightboxPrevious = lightbox.querySelector('.lightbox-prev');
const lightboxNext = lightbox.querySelector('.lightbox-next');
let lightboxCollection = [];
let lightboxIndex = 0;

function updateLightbox() {
  const work = lightboxCollection[lightboxIndex];
  const date = formatDate(work.date);
  document.querySelector('#lightbox-category').textContent = [categories[work.category], date].filter(Boolean).join(' · ');
  document.querySelector('#lightbox-title').textContent = work.title;
  lightboxImage.alt = work.alt;
  lightboxImage.src = work.src;
  lightboxImage.width = work.width;
  lightboxImage.height = work.height;
  animateMotionImage(lightboxImage);
  lightboxBody.classList.toggle('is-long', work.height / work.width > 1.8);
  lightboxBody.scrollTop = 0;
  document.querySelector('#lightbox-full').href = work.src;
  document.querySelector('#lightbox-count').textContent = `${lightboxIndex + 1} / ${lightboxCollection.length}`;
  lightboxPrevious.disabled = lightboxIndex === 0;
  lightboxNext.disabled = lightboxIndex === lightboxCollection.length - 1;
}

function openLightbox(work, collection = works) {
  lightboxCollection = collection;
  lightboxIndex = collection.indexOf(work);
  updateLightbox();
  if (!lightbox.open) {
    lightbox.showModal();
    lightbox.querySelector('.lightbox-close').focus();
  }
}

function shiftLightbox(step) {
  const nextIndex = lightboxIndex + step;
  if (nextIndex < 0 || nextIndex >= lightboxCollection.length) return;
  lightboxIndex = nextIndex;
  updateLightbox();
}

lightboxPrevious.addEventListener('click', () => shiftLightbox(-1));
lightboxNext.addEventListener('click', () => shiftLightbox(1));
lightbox.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', event => {
  if (event.target === lightbox) lightbox.close();
});
lightbox.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    shiftLightbox(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

initializeExhibition(works, categories, openLightbox);

const featuredWorks = ['work-25', 'work-01', 'work-11', 'work-23'].map(id => works.find(work => work.id === id)).filter(Boolean);
const featureList = document.querySelector('.featured-list');
const featurePreview = document.querySelector('.featured-preview');
let selectedFeature = 0;
featurePreview.addEventListener('click', () => openLightbox(featuredWorks[selectedFeature], featuredWorks));

function selectFeature(index) {
  if (!featuredWorks.length) return;
  const nextFeature = (index + featuredWorks.length) % featuredWorks.length;
  const changed = nextFeature !== selectedFeature;
  selectedFeature = nextFeature;
  const work = featuredWorks[selectedFeature];
  const image = featurePreview.querySelector('img');
  image.src = work.thumb || work.src;
  image.alt = work.alt;
  if (changed) animateMotionImage(image);
  featurePreview.querySelector('.featured-caption > span').textContent = work.title;
  featurePreview.setAttribute('aria-label', `查看${work.title}`);
  Array.from(featureList.children).forEach((choice, choiceIndex) => choice.setAttribute('aria-pressed', String(choiceIndex === selectedFeature)));
  document.querySelector('#featured-count').textContent = `${String(selectedFeature + 1).padStart(2, '0')} / ${String(featuredWorks.length).padStart(2, '0')}`;
}

featuredWorks.forEach((work, index) => {
  const button = document.createElement('button');
  button.className = 'featured-choice';
  button.type = 'button';
  const number = document.createElement('span');
  number.textContent = String(index + 1).padStart(2, '0');
  const title = document.createElement('span');
  title.textContent = work.title;
  const arrow = document.createElement('span');
  arrow.textContent = '↗';
  arrow.setAttribute('aria-hidden', 'true');
  button.append(number, title, arrow);
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') selectFeature(index);
  });
  button.addEventListener('focus', () => selectFeature(index));
  button.addEventListener('click', () => selectFeature(index));
  featureList.append(button);
});
document.querySelector('.feature-prev').addEventListener('click', () => selectFeature(selectedFeature - 1));
document.querySelector('.feature-next').addEventListener('click', () => selectFeature(selectedFeature + 1));
selectFeature(0);

const calendar = document.querySelector('#calendar');
for (let day = 1; day <= 31; day++) {
  const dayText = String(day).padStart(2, '0');
  const collection = works.filter(work => work.date === `12.${dayText}`);
  const cell = document.createElement(collection.length ? 'button' : 'span');
  cell.className = 'calendar-day';
  cell.textContent = dayText;
  if (collection.length) {
    cell.type = 'button';
    cell.classList.add('has-work');
    cell.setAttribute('aria-label', `12 月 ${day} 日，${collection.length} 件作品`);
    cell.addEventListener('click', () => openLightbox(collection[0], collection));
  } else {
    cell.setAttribute('aria-label', `12 月 ${day} 日，暂无日期记录`);
  }
  calendar.append(cell);
}
document.querySelector('#journal-count').textContent = String(works.length);

const navLinks = [...document.querySelectorAll('.nav-link')];
const pageSections = ['spotlight', 'works', 'journal', 'about'].map(id => document.getElementById(id)).filter(Boolean);
let navFrame = 0;
function updateNavigation() {
  const threshold = Math.max(130, window.innerHeight * .35);
  let active = '#top';
  pageSections.forEach(section => {
    if (section.getBoundingClientRect().top <= threshold) active = section.id === 'spotlight' ? '#works' : `#${section.id}`;
  });
  if (window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 5) active = '#about';
  navLinks.forEach(link => {
    const current = link.hash === active;
    link.classList.toggle('is-active', current);
    if (current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  navFrame = 0;
}
window.addEventListener('scroll', () => {
  if (!navFrame) navFrame = window.requestAnimationFrame(updateNavigation);
}, { passive: true });
updateNavigation();

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -5% 0px', threshold: .06 });
  document.querySelectorAll('.works .section-heading, .featured, .archive-panel, .journal-layout, .about').forEach(section => {
    if (section.getBoundingClientRect().top < window.innerHeight) return;
    section.classList.add('scroll-reveal');
    reveal.observe(section);
  });
}

initializePageMotion();
