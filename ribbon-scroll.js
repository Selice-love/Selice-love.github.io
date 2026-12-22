'use strict';

// Stable layout slots keep scroll measurements independent of the 3D sheets.
// The paper hinges use the same projection as the sheets on either side.
function initializePaperRibbon() {
  const main = document.querySelector('main');
  const sections = [...main.querySelectorAll(':scope > section')];
  if (!sections.length) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ns = 'http://www.w3.org/2000/svg';
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const radians = degrees => degrees * Math.PI / 180;
  const joints = [];
  let frame = 0;
  let openSheet = null;

  function svgElement(name, attributes) {
    const element = document.createElementNS(ns, name);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
  }

  const svg = svgElement('svg', {
    class: 'paper-ribbon-joins',
    'aria-hidden': 'true',
    focusable: 'false'
  });
  const defs = svgElement('defs', {});
  const ink = svgElement('linearGradient', { id: 'ribbon-joint-paint', x1: '0%', y1: '0%', x2: '0%', y2: '100%' });
  [
    ['0%', '#f0e4d8'], ['24%', '#f4eadf'], ['48%', '#cdbacb'],
    ['53%', '#e8d9dc'], ['76%', '#faf1e4'], ['100%', '#eee4df']
  ].forEach(([offset, color]) => ink.append(svgElement('stop', { offset, 'stop-color': color })));
  const grain = svgElement('pattern', { id: 'ribbon-joint-texture', patternUnits: 'userSpaceOnUse', width: '1184', height: '800' });
  grain.append(svgElement('image', { href: 'assets/decor/crumpled-paper.jpg', width: '1184', height: '800', opacity: '.27' }));
  defs.append(ink, grain);
  svg.append(defs);
  main.prepend(svg);
  main.classList.add('paper-ribbon');

  const sheets = sections.map((section, index) => {
    const slot = document.createElement('div');
    slot.className = 'paper-ribbon-slot';
    section.before(slot);
    slot.append(section);
    section.classList.add('paper-ribbon-sheet');
    const surface = document.createElement('span');
    surface.className = 'paper-ribbon-surface';
    surface.setAttribute('aria-hidden', 'true');
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'paper-ribbon-toggle';
    toggle.setAttribute('aria-pressed', 'false');
    toggle.textContent = '展开平面';
    section.prepend(surface, toggle);
    const sheet = { section, slot, toggle, index, blend: 0, target: 0, transition: null, hasBeenNear: false, transform: '' };

    toggle.addEventListener('click', () => setFlat(sheet, openSheet !== sheet));
    section.addEventListener('click', event => {
      if (event.defaultPrevented || event.target.closest('.paper-ribbon-toggle, .layout-press-track')) return;
      // Controls keep their own click actions; the sheet settles beneath them.
      if (openSheet !== sheet) setFlat(sheet, true);
    });
    section.addEventListener('focusin', event => {
      // The press has its own scroll viewport; focusing its controls must not
      // reproject that viewport while the visitor is turning a page.
      if (event.target.closest('.layout-press-track')) return;
      if (event.target === toggle || !event.target.matches(':focus-visible')) return;
      setFlat(sheet, true, true);
    });
    section.addEventListener('pointerdown', event => {
      // A sticker drag needs stable, unprojected coordinates from its first move.
      if (event.isPrimary && event.button === 0 && event.target.closest('.sticker')) {
        setFlat(sheet, true, true);
      }
    }, true);
    return sheet;
  });

  for (let index = 1; index < sheets.length; index++) {
    const group = svgElement('g', { class: 'paper-ribbon-joint' });
    const body = svgElement('path', { class: 'paper-ribbon-joint-body', fill: 'url(#ribbon-joint-paint)' });
    const texture = svgElement('path', { class: 'paper-ribbon-joint-texture', fill: 'url(#ribbon-joint-texture)' });
    const crease = svgElement('path', { class: 'paper-ribbon-joint-crease', fill: 'none' });
    const edges = svgElement('path', { class: 'paper-ribbon-joint-edges', fill: 'none' });
    group.append(body, texture, crease, edges);
    svg.append(group);
    joints.push({ body, texture, crease, edges });
  }

  function targetBlend(sheet, flat, immediate) {
    const target = flat ? 1 : 0;
    sheet.target = target;
    sheet.section.classList.toggle('is-flat', flat);
    sheet.toggle.setAttribute('aria-pressed', String(flat));
    sheet.toggle.textContent = flat ? '回到纸带' : '展开平面';
    if (immediate || reducedMotion.matches) {
      sheet.blend = target;
      sheet.transition = null;
    } else {
      sheet.transition = { from: sheet.blend, start: performance.now() };
    }
  }

  function setFlat(sheet, flat, immediate = false) {
    if (reducedMotion.matches) return;
    if (flat) {
      if (openSheet && openSheet !== sheet) targetBlend(openSheet, false, immediate);
      if (openSheet !== sheet) sheet.hasBeenNear = false;
      openSheet = sheet;
    } else if (openSheet === sheet) {
      openSheet = null;
    }
    if (sheet.target !== Number(flat) || (immediate && sheet.transition)) targetBlend(sheet, flat, immediate);
    if (immediate) {
      if (frame) cancelAnimationFrame(frame);
      paint(performance.now());
    } else {
      requestPaint();
    }
  }

  function updateBlend(sheet, now) {
    if (!sheet.transition) return false;
    const elapsed = clamp((now - sheet.transition.start) / 440, 0, 1);
    const eased = 1 - Math.pow(1 - elapsed, 3);
    sheet.blend = sheet.transition.from + (sheet.target - sheet.transition.from) * eased;
    if (elapsed === 1) sheet.transition = null;
    return Boolean(sheet.transition);
  }

  function poseFor(sheet, bounds, viewportHeight, viewerCenter) {
    if (reducedMotion.matches) return { pitch: 0, yaw: 0, depth: 0, scale: 1, lift: 0, perspective: 1500 };
    const distance = bounds.top + bounds.height / 2 - viewerCenter;
    // A long archive stays near the viewer while reading its interior, then
    // bends at each end as the preceding or following chapter comes into view.
    const readingArea = Math.max(0, (bounds.height - viewportHeight * .86) / 2);
    const effective = Math.sign(distance) * Math.max(0, Math.abs(distance) - readingArea);
    const progress = clamp(effective / (viewportHeight * .70 + Math.min(bounds.height, viewportHeight) * .24), -1, 1);
    const amount = Math.abs(progress);
    const bend = amount * amount * (3 - 2 * amount);
    const tallness = Math.min(1, viewportHeight * 1.12 / Math.max(1, bounds.height));
    const mobile = window.innerWidth <= 760;
    const heroOpening = sheet.index === 0 ? clamp(1 - window.scrollY / (viewportHeight * .36), 0, 1) : 0;
    const remaining = (1 - sheet.blend) * (1 - heroOpening);

    // Sheets that have scrolled past the viewer roll away like a paper scroll:
    // they recede in depth, shrink under true perspective, tilt back and rise
    // slightly. `past` grows smoothly from 0 to 1 only for the upper section.
    const past = progress < 0 ? Math.pow(-progress, 1.25) : 0;
    const depthUnit = mobile ? 150 : 300;

    return {
      pitch: (-progress * (mobile ? 30 : 38) * tallness - past * 10) * remaining,
      yaw: (progress * (mobile ? 2 : 3.4) * tallness + past * 2.4) * remaining,
      depth: (-(18 + depthUnit * bend) - past * (mobile ? 190 : 340)) * remaining,
      scale: 1 - ((.02 + .055 * bend) + past * .13) * remaining,
      lift: past * (mobile ? 26 : 52) * remaining,
      perspective: Math.max(mobile ? 1100 : 1500, bounds.height * 1.32)
    };
  }

  function projectedCorners(bounds, pose, mainBounds) {
    const centerX = bounds.left - mainBounds.left + bounds.width / 2;
    const centerY = bounds.top - mainBounds.top + bounds.height / 2;
    const sinX = Math.sin(radians(pose.pitch));
    const cosX = Math.cos(radians(pose.pitch));
    const sinY = Math.sin(radians(pose.yaw));
    const cosY = Math.cos(radians(pose.yaw));
    function project(x, y) {
      const localX = x * pose.scale;
      const localY = y * pose.scale;
      const rotatedX = localX * cosY;
      const rotatedZ = -localX * sinY;
      const screenY = localY * cosX - rotatedZ * sinX + (pose.lift || 0);
      const screenZ = localY * sinX + rotatedZ * cosX + pose.depth;
      const distance = pose.perspective / (pose.perspective - screenZ);
      return { x: centerX + rotatedX * distance, y: centerY + screenY * distance };
    }
    return {
      tl: project(-bounds.width / 2, -bounds.height / 2),
      tr: project(bounds.width / 2, -bounds.height / 2),
      bl: project(-bounds.width / 2, bounds.height / 2),
      br: project(bounds.width / 2, bounds.height / 2)
    };
  }

  function setPath(path, value) {
    if (path.getAttribute('d') !== value) path.setAttribute('d', value);
  }

  function drawJoint(joint, previous, next) {
    const point = value => `${value.x.toFixed(1)} ${value.y.toFixed(1)}`;
    const midpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const body = `M ${point(previous.bl)} L ${point(previous.br)} L ${point(next.tr)} L ${point(next.tl)} Z`;
    setPath(joint.body, body);
    setPath(joint.texture, body);
    setPath(joint.crease, `M ${point(midpoint(previous.bl, next.tl))} L ${point(midpoint(previous.br, next.tr))}`);
    setPath(joint.edges, `M ${point(previous.bl)} L ${point(next.tl)} M ${point(previous.br)} L ${point(next.tr)}`);
  }

  function paint(now) {
    frame = 0;
    const mainBounds = main.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const headerHeight = document.querySelector('.site-header')?.offsetHeight || 0;
    const viewerCenter = (viewportHeight + headerHeight) / 2;
    // Collect all layout measurements before setting transforms or SVG paths.
    const measurements = sheets.map(sheet => {
      const slot = sheet.slot.getBoundingClientRect();
      return {
        left: slot.left + sheet.section.offsetLeft,
        top: slot.top + sheet.section.offsetTop,
        width: sheet.section.offsetWidth,
        height: sheet.section.offsetHeight
      };
    });
    if (openSheet) {
      const bounds = measurements[openSheet.index];
      const near = bounds.top + bounds.height >= -viewportHeight * .45 && bounds.top <= viewportHeight * 1.45;
      if (near) {
        openSheet.hasBeenNear = true;
      } else if (openSheet.hasBeenNear) {
        targetBlend(openSheet, false, false);
        openSheet = null;
      }
    }

    let animating = false;
    const corners = sheets.map((sheet, index) => {
      if (updateBlend(sheet, now)) animating = true;
      const bounds = measurements[index];
      const pose = poseFor(sheet, bounds, viewportHeight, viewerCenter);
      const isFlatPose = pose.scale === 1 && pose.depth === 0 && pose.pitch === 0 && pose.yaw === 0 && !pose.lift;
      const transform = isFlatPose
        ? 'none'
        : `perspective(${pose.perspective.toFixed(1)}px) translate3d(0, ${(pose.lift || 0).toFixed(2)}px, ${pose.depth.toFixed(2)}px) rotateX(${pose.pitch.toFixed(3)}deg) rotateY(${pose.yaw.toFixed(3)}deg) scale(${pose.scale.toFixed(5)})`;
      if (sheet.transform !== transform) {
        sheet.section.style.transform = transform;
        sheet.transform = transform;
      }
      return projectedCorners(bounds, pose, mainBounds);
    });
    joints.forEach((joint, index) => drawJoint(joint, corners[index], corners[index + 1]));
    if (animating) requestPaint();
  }

  function requestPaint() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function openHash(hash) {
    if (!hash || hash === '#top') return;
    const sheet = sheets.find(item => item.section.id === hash.slice(1));
    if (sheet) setFlat(sheet, true, true);
  }

  // Native links still perform their normal scrolling, after locating a flat
  // target. Hash changes and direct page entry also select readable sheets.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link && !event.defaultPrevented) openHash(link.hash);
  });
  window.addEventListener('hashchange', () => openHash(window.location.hash));
  window.addEventListener('scroll', requestPaint, { passive: true });
  window.addEventListener('resize', requestPaint);
  if ('ResizeObserver' in window) {
    const resizeObserver = new ResizeObserver(requestPaint);
    sheets.forEach(sheet => resizeObserver.observe(sheet.slot));
  }
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      if (openSheet) targetBlend(openSheet, false, true);
      openSheet = null;
      sheets.forEach(sheet => {
        sheet.blend = 0;
        sheet.transition = null;
      });
    }
    requestPaint();
  });
  paint(performance.now());
  openHash(window.location.hash);
}
