'use strict';

// 根据已有作品的设计主题拟写的感悟文案。可将任意标题、两行聚字和正文
// 替换为自己的感悟。具体日期始终从 works.js 的作品落款中取得。
const REFLECTION_NOTES = {
  overview: {
    lines: ['线条是思考的起点，', '让想法慢慢长出形状。'],
    title: '从手绘练习走向设计表达',
    body: '手绘是把抽象想法变得可见的过程。线条、结构、材质和使用情境相互连接，每一次小练习都让作品表达得更清楚。保持观察，尝试推演，也为下一次落笔留住好奇心。'
  },
  '12.03': {
    lines: ['从基本的线条出发，', '在纸上理解空间。'],
    title: '让线条建立空间感',
    body: '方体、椭圆和三角形是造型的共同语言。先判断物体与视点的关系，再观察手与物体的比例，复杂的形态就能从几条有依据的线开始生长。'
  },
  '12.04': {
    lines: ['看见物体的轴线，', '才看见形态的秩序。'],
    title: '在几何之中寻找秩序',
    body: '圆柱、椭圆和简单曲面有各自的体积规律。沿着轴线推演比例与转折，可以让日常小物的结构变得清晰，也让后续的造型变化更有依据。'
  },
  '12.05': {
    lines: ['一张草图有多种答案，', '让构思在变化里展开。'],
    title: '草图为方案留下可能性',
    body: '早餐机、U 盘和滑板车有着不同的结构与使用尺度。比较多种造型、拆解模块、补充不同视角，能帮助发现比例与功能之间尚可继续调整的空间。'
  },
  '12.06': {
    lines: ['每一条曲线的转折，', '都与握持的感受有关。'],
    title: '在造型中思考握持',
    body: '熨斗的曲面与手柄需要一起推演。除了外观的流动感，手部接触的位置、操作时的方向与产品整体比例也值得用草图反复比较。'
  },
  '12.07': {
    lines: ['看见壶嘴和手柄之间，', '藏着使用动作的故事。'],
    title: '从动作理解造型',
    body: '水壶的轮廓与倾倒、握持、收起等动作紧密相连。把壶嘴、手柄和主体当作一个整体来构思，产品就能更自然地提示自己的用法。'
  },
  '12.10': {
    lines: ['材质让形态有温度，', '细节让想法更完整。'],
    title: '让材质与细节一起说话',
    body: '智能打印机、便携吸尘器和材质练习提供了不同的观察角度。颜色分区帮助表达功能，明暗与纹理则让体积更立体。将材质表达与结构细节结合，可以让设计意图更直观。'
  },
  '12.11': {
    lines: ['从整体走向零部件，', '让每个细节都有理由。'],
    title: '沿着功能拆解结构',
    body: '抛光机与美工刀的模块、刀头和外壳各自承担着功能。通过分解图观察结构，再把部件放回使用场景，能更容易判断哪些形态细节值得保留。'
  },
  '12.12': {
    lines: ['好看的轮廓之外，', '还要看见使用的可能。'],
    title: '结构服务于实际动作',
    body: '不同产品有不同的握持、操作与收纳需求。将功能分区、整体轮廓和结构推演放在同一张图中，可以帮助检查一份方案是否表达得足够完整。'
  },
  '12.13': {
    lines: ['色彩描绘物体的气质，', '造型描绘日常的节奏。'],
    title: '从色彩反推产品体验',
    body: '咖啡机的颜色、体块和使用流程可以一起理解。辨识操作区与主要结构，让醒目的色彩与视觉层级形成配合，表现手绘中的生活感。'
  },
  '12.14': {
    lines: ['放大一个小小细节，', '也能看见设计的用心。'],
    title: '关注手与产品的接触',
    body: '粘毛器的手持方式、卷轴结构和使用细节值得单独观察。把局部放大，是从真实动作出发思考产品的一种方法，让整体方案更容易被理解。'
  },
  '12.15': {
    lines: ['有趣的灵感落入日常，', '便有了新的设计命题。'],
    title: '在小型产品中发现创意',
    body: '泡泡机与卷笔刀都可以通过简单的结构产生有趣的体验。用轮廓表现个性，用结构说明功能，再通过颜色建立层次，让创意有机会走向可以使用的产品。'
  },
  '12.16': {
    lines: ['沿着功能理顺思路，', '让形态自然地发生。'],
    title: '围绕功能展开概念',
    body: '吸尘器的握持、吸尘路径、按钮与工作场景相互关联。推演这些关系有助于理解产品体量和细节布局，使外形设计与操作逻辑保持一致。'
  },
  '12.17': {
    lines: ['让想象飞得更远，', '也给构思安上结构。'],
    title: '让未来概念拥有依据',
    body: '未来通勤载具容纳大胆想象，也需要考虑人与结构、空间和行动的关系。用不同视图表达概念，既能呈现气质，也能帮助判断一个想法如何进一步展开。'
  },
  '12.18': {
    lines: ['从观察世界开始，', '把创意带回真实生活。'],
    title: '让设计成为使用场景中的一部分',
    body: '商用清洁机器人需要在真实环境中与人、空间及任务产生联系。造型之外，功能提示、部件关系和工作情境也能成为手绘表达的重要组成部分。'
  }
};

function initializeReflections(works, categories, openLightbox) {
  const journal = document.querySelector('#journal.reflection-journal');
  const calendarSection = document.querySelector('#training-calendar.reflection-calendar-section');
  if (!journal || !calendarSection) return;
  const stage = journal.querySelector('#reflection-pixel-stage');
  const canvas = journal.querySelector('.reflection-pixel-canvas');
  const quote = journal.querySelector('#reflection-quote');
  const calendar = calendarSection.querySelector('#calendar');
  const related = calendarSection.querySelector('#reflection-related');
  const overviewButton = calendarSection.querySelector('.reflection-overview');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ctx = canvas.getContext('2d');

  const worksByDate = new Map();
  works.forEach(work => {
    if (typeof work.date !== 'string' || !/^12\.(0[1-9]|[12][0-9]|3[01])$/.test(work.date)) return;
    if (!worksByDate.has(work.date)) worksByDate.set(work.date, []);
    worksByDate.get(work.date).push(work);
  });
  const dates = [...worksByDate.keys()].sort();
  const entryKeys = ['overview', ...dates];
  let current = 0;
  let pending = true;
  let visible = false;
  let frame = 0;
  let particles = [];
  let stageWidth = 0;
  let stageHeight = 0;
  let pixelSize = 2;
  let lastWidth = 0;
  let lastHeight = 0;
  const dateButtons = new Map();

  const dateLabel = key => key === 'overview' ? '12 月 · 月度感悟' : `12 月 ${Number(key.slice(3))} 日 · 练习感悟`;
  journal.querySelector('#journal-count').textContent = String(works.length);

  function reflectionFor(key) {
    return REFLECTION_NOTES[key] || {
      lines: ['把每一次设计尝试，', '留在想法的成长里。'],
      title: '为今天的练习留下思考',
      body: '从已有的设计作品出发，可以继续观察比例、结构、色彩与实际用法之间的关系。'
    };
  }

  for (let day = 1; day <= 31; day++) {
    const key = `12.${String(day).padStart(2, '0')}`;
    const dailyWorks = worksByDate.get(key);
    const item = document.createElement(dailyWorks ? 'button' : 'span');
    item.className = 'reflection-day';
    item.textContent = String(day).padStart(2, '0');
    if (dailyWorks) {
      item.type = 'button';
      item.classList.add('has-work');
      item.setAttribute('aria-label', `12 月 ${day} 日，${dailyWorks.length} 件作品，查看感悟`);
      item.setAttribute('aria-pressed', 'false');
      item.addEventListener('click', () => selectEntry(entryKeys.indexOf(key)));
      dateButtons.set(key, item);
    } else {
      item.setAttribute('aria-label', `12 月 ${day} 日，暂无具体日期作品`);
    }
    calendar.append(item);
  }

  function showRelated(collection) {
    related.replaceChildren();
    if (!collection || !collection.length) {
      const link = document.createElement('a');
      link.className = 'text-link';
      link.href = '#works';
      link.textContent = '浏览完整作品集 ↗';
      related.append(link);
      return;
    }
    const heading = document.createElement('p');
    heading.className = 'reflection-related-heading';
    heading.textContent = `对应作品 · ${collection.length} 件`;
    related.append(heading);
    const list = document.createElement('div');
    list.className = 'reflection-related-list';
    collection.forEach(work => {
      const button = document.createElement('button');
      button.className = 'reflection-work';
      button.type = 'button';
      button.setAttribute('aria-label', `查看${work.title}`);
      const image = document.createElement('img');
      image.src = work.wallThumb || work.thumb || work.src;
      image.alt = work.alt;
      image.loading = 'lazy';
      image.decoding = 'async';
      const name = document.createElement('span');
      const title = document.createElement('strong');
      title.textContent = work.title;
      const category = document.createElement('small');
      category.textContent = categories[work.category] || work.category;
      name.append(title, category);
      const arrow = document.createElement('span');
      arrow.textContent = '↗';
      arrow.setAttribute('aria-hidden', 'true');
      button.append(image, name, arrow);
      button.addEventListener('click', () => openLightbox(work, collection));
      list.append(button);
    });
    related.append(list);
  }

  function pauseAssembly(keepPending = false) {
    cancelAnimationFrame(frame);
    frame = 0;
    if (ctx) ctx.clearRect(0, 0, stageWidth, stageHeight);
    stage.classList.remove('is-assembling');
    if (keepPending) pending = true;
  }

  function buildParticles() {
    stageWidth = stage.clientWidth;
    stageHeight = stage.clientHeight;
    if (!stageWidth || !stageHeight) return false;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(stageWidth * dpr);
    canvas.height = Math.round(stageHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Draw the current DOM quote at its actual layout positions onto a mask in
    // CSS pixels, so both rows and all punctuation land on the same text.
    const mask = document.createElement('canvas');
    mask.width = stageWidth;
    mask.height = stageHeight;
    const ink = mask.getContext('2d');
    if (!ink) return false;
    const bounds = stage.getBoundingClientRect();
    ink.fillStyle = '#fff';
    ink.textAlign = 'center';
    ink.textBaseline = 'middle';
    quote.querySelectorAll('.reflection-quote-line').forEach(line => {
      const style = getComputedStyle(line);
      const rect = line.getBoundingClientRect();
      ink.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ink.fillText(line.textContent, rect.left - bounds.left + rect.width / 2, rect.top - bounds.top + rect.height / 2, rect.width);
    });
    const pixels = ink.getImageData(0, 0, mask.width, mask.height).data;
    const step = stageWidth < 500 ? 3 : 4;
    pixelSize = step < 4 ? 1.8 : 2.5;
    particles = [];
    for (let y = 0; y < mask.height; y += step) {
      for (let x = 0; x < mask.width; x += step) {
        const alpha = pixels[(y * mask.width + x) * 4 + 3];
        if (alpha < 115) continue;
        const color = Math.random() < .19 ? '#f3d58f' : Math.random() < .42 ? '#eee2ff' : '#b8a2ed';
        particles.push({
          tx: x, ty: y,
          sx: Math.random() * stageWidth,
          sy: Math.random() * stageHeight,
          bend: (Math.random() - .5) * 90,
          delay: (x / stageWidth) * 620 + Math.random() * 240,
          color
        });
      }
    }
    lastWidth = stageWidth;
    lastHeight = stageHeight;
    return particles.length > 0;
  }

  function startAssembly() {
    if (!pending || !visible || reducedMotion.matches || !ctx) return;
    pauseAssembly();
    pending = false;
    if (!buildParticles()) return;
    stage.classList.add('is-assembling');
    let start = null;
    function draw(time) {
      if (start === null) start = time;
      const elapsed = time - start;
      ctx.clearRect(0, 0, stageWidth, stageHeight);
      particles.forEach(particle => {
        const progress = Math.max(0, Math.min(1, (elapsed - particle.delay) / 760));
        const ease = 1 - Math.pow(1 - progress, 3);
        const x = particle.sx + (particle.tx - particle.sx) * ease;
        const y = particle.sy + (particle.ty - particle.sy) * ease + Math.sin(progress * Math.PI) * particle.bend;
        ctx.fillStyle = particle.color;
        ctx.globalAlpha = .22 + ease * .78;
        const size = pixelSize * (1.35 - progress * .35);
        ctx.fillRect(x, y, size, size);
      });
      ctx.globalAlpha = 1;
      if (elapsed < 1850) frame = requestAnimationFrame(draw);
      else {
        frame = 0;
        ctx.clearRect(0, 0, stageWidth, stageHeight);
        stage.classList.remove('is-assembling');
      }
    }
    frame = requestAnimationFrame(draw);
  }

  function requestAssembly() {
    pauseAssembly();
    pending = true;
    startAssembly();
  }

  function selectEntry(index, animate = true) {
    const previous = current;
    current = (index + entryKeys.length) % entryKeys.length;
    const key = entryKeys[current];
    const note = reflectionFor(key);
    pauseAssembly();
    quote.replaceChildren();
    note.lines.forEach(text => {
      const line = document.createElement('span');
      line.className = 'reflection-quote-line';
      line.textContent = text;
      quote.append(line);
    });
    journal.querySelector('#reflection-stage-label').textContent = key === 'overview' ? '月度感悟' : dateLabel(key);
    journal.querySelector('#reflection-progress').textContent = `${String(current + 1).padStart(2, '0')} / ${String(entryKeys.length).padStart(2, '0')}`;
    calendarSection.querySelector('#reflection-date-label').textContent = dateLabel(key);
    calendarSection.querySelector('#reflection-note-title').textContent = note.title;
    calendarSection.querySelector('#reflection-note').textContent = note.body;
    dateButtons.forEach((button, date) => button.setAttribute('aria-pressed', String(date === key)));
    overviewButton.setAttribute('aria-pressed', String(key === 'overview'));
    showRelated(worksByDate.get(key));
    const reading = calendarSection.querySelector('.reflection-reading');
    if (current !== previous && animate && !reducedMotion.matches && typeof reading.animate === 'function') {
      reading.getAnimations().forEach(effect => effect.cancel());
      reading.animate([
        { opacity: .3, transform: 'translateY(11px) rotateX(7deg)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 420, easing: 'cubic-bezier(.19,.76,.25,1)' });
    }
    pending = animate;
    startAssembly();
  }

  overviewButton.addEventListener('click', () => selectEntry(0));
  journal.querySelector('.reflection-prev').addEventListener('click', () => selectEntry(current - 1));
  journal.querySelector('.reflection-next').addEventListener('click', () => selectEntry(current + 1));
  journal.querySelector('.reflection-replay').addEventListener('click', requestAssembly);

  selectEntry(0);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting && entries[0].intersectionRatio >= .18;
      if (visible) startAssembly();
      else if (frame) pauseAssembly(true);
    }, { threshold: .18 }).observe(stage);
  }

  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      if (lastWidth === stage.clientWidth && lastHeight === stage.clientHeight) return;
      if (frame) pauseAssembly(true);
      if (visible && pending) startAssembly();
    }).observe(stage);
  }

  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) pauseAssembly();
    else requestAssembly();
  });
}
