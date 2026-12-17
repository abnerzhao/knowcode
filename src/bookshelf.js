import { BANKS } from './banks.js';

// Cover Flow is isolated from routing, question data and draft storage.
export const EDITIONS = [
  ['ALGORITHMS', '经典算法，逐题精进。', 'hot100', '#152b36', 'light'],
  ['INTERVIEW ESSENTIALS', '从基础到综合，准备下一次面试。', 'interview150', '#eee6d7', 'dark'],
  ['CODING INTERVIEWS', '拆解思路，练习清晰的表达。', 'offer', '#d3ddcc', 'dark'],
  ['REAL-WORLD SCENARIOS', '走进工程现场，推演问题与取舍。', 'scenarios', '#e8d8ca', 'dark'],
  ['SYSTEM DESIGN', '从一个需求，搭建完整的系统。', 'system-design', '#1c3349', 'light'],
  ['RELIABILITY ENGINEERING', '让系统稳定运行，让故障有迹可循。', 'devops-sre', '#17443e', 'light'],
  ['DATA & MIDDLEWARE', '理解数据如何存储、流动与协作。', 'data-middleware', '#eee5d4', 'dark'],
  ['OPERATING SYSTEMS', '从进程与内存，到网络与协议。', 'os-network', '#292e4c', 'light'],
  ['JAVA & BACKEND', 'Java 并发、JVM、Spring 与后端工程实践。', 'languages-frameworks', '#25457c', 'light'],
  ['STRUCTURES & ALGORITHMS', '把知识点串起来，把基本功练扎实。', 'data-structures-algorithms', '#c9dbe0', 'dark'],
  ['DESIGN PATTERNS', '理解设计的意图，而不只是记住名字。', 'design-patterns', '#303236', 'light'],
  ['ALGORITHM SPRINT', '按题型梳理，识别信号，掌握解法。', 'algorithm-fasttrack', '#d9a16d', 'dark'],
  ['FRONTEND & BROWSER', '从浏览器内核到现代前端工程实践。', 'frontend-engineering', '#2e2640', 'light'],
  ['AI & LLM ENGINEERING', '上下文、RAG、Agent 与推理系统的工程落地。', 'ai-llm-engineering', '#dde3e0', 'dark'],
];

export function circularOffset(index, active, count) {
  return ((index - active + count + Math.floor(count / 2)) % count) - Math.floor(count / 2);
}

export function circularDelta(index, position, count) {
  const half = count / 2;
  const raw = ((((index - position) % count) + count) % count);
  return raw >= half ? raw - count : raw;
}

export function projectMomentum(velocity, decelerationRate = 0.993) {
  const raw = (velocity / 1000) * decelerationRate / (1 - decelerationRate);
  return Math.max(-3.5, Math.min(3.5, raw));
}

export function bookPose(delta, width) {
  const abs = Math.abs(delta);
  const sign = delta === 0 ? 0 : Math.sign(delta);
  const t = Math.min(1, abs);
  const smooth = t * t * (3 - 2 * t);
  const x = abs <= 1 ? delta * width * 0.72 : sign * width * (0.72 + (abs - 1) * 0.30);
  const rotateY = (-sign * smooth * 64) || 0;
  const z = (-smooth * 95 - Math.max(0, abs - 1) * 52) || 0;
  const y = smooth * 14;
  const scale = 1.03 - smooth * 0.07 - Math.max(0, abs - 1) * 0.015;
  const opacity = abs <= 3.1 ? 1 : Math.max(0, 1 - (abs - 3.1) / 0.9);
  const shade = Math.min(0.54, abs * 0.13);
  const sheen = Math.max(0, 1 - abs * 1.15);
  return { x, y, z, rotateY, scale, opacity, shade, sheen, visible: abs < 4 };
}

export function initBookshelf(openBank) {
  const root = document.getElementById('bank-picker');
  const stage = document.getElementById('bank-options');
  const statusEl = document.getElementById('shelf-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const count = BANKS.length;
  const wrapIndex = n => ((n % count) + count) % count;

  let active = 0;
  let position = 0;
  let velocity = 0;
  let target = 0;
  let damping = 1.0;
  let rafId = 0;
  let lastTime = 0;
  let wheelLock = 0;
  let wheelSnapTimer = 0;
  let drag = null;
  let suppressClick = false;

  const buttons = BANKS.map((bank, index) => {
    const [edition, , art, color, ink] = EDITIONS[index];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'workbook';
    button.dataset.bank = bank.id;
    button.style.setProperty('--cover-color', color);
    button.dataset.ink = ink;
    const cover = document.createElement('span');
    cover.className = 'book-cover';
    const image = document.createElement('img');
    image.className = 'cover-art';
    image.src = `./covers/${art}.jpg`;
    image.alt = '';
    image.draggable = false;
    image.decoding = 'async';
    image.fetchPriority = index === 0 ? 'high' : 'low';
    image.width = 600;
    image.height = 900;
    const artwork = document.createElement('span');
    artwork.className = 'cover-art-frame';
    artwork.append(image);
    const label = document.createElement('span');
    label.className = 'cover-edition';
    label.textContent = edition;
    const title = document.createElement('strong');
    title.className = 'book-title';
    title.textContent = bank.name;
    const footer = document.createElement('span');
    footer.className = 'book-footer';
    footer.textContent = `${bank.count} 道题`;
    const open = document.createElement('span');
    open.className = 'cover-open';
    open.textContent = '打开习题册';
    cover.append(artwork, label, title, footer, open);
    button.append(cover);
    stage.append(button);
    return button;
  });

  function shortestTarget(fromPos, desiredIndex) {
    const base = Math.round(fromPos);
    const delta = circularDelta(desiredIndex, wrapIndex(base), count);
    return base + delta;
  }

  function syncActiveState(nextActive) {
    active = nextActive;
    root.style.setProperty('--shelf-glow', EDITIONS[active][3]);
    buttons.forEach((button, index) => {
      const isActive = index === active;
      button.tabIndex = isActive ? 0 : -1;
      button.dataset.active = String(isActive);
      button.setAttribute('aria-current', String(isActive));
      button.setAttribute('aria-label', `${BANKS[index].name}，${BANKS[index].count} 题，${isActive ? '打开习题册' : '切换到此习题册'}`);
    });
    const bank = BANKS[active];
    if (statusEl) {
      statusEl.textContent = `${bank.name}，${bank.count} 道题，第 ${active + 1} 册，共 ${count} 册。左右方向键切换，回车打开。`;
    }
  }

  function renderAt(pos) {
    const width = buttons[0].offsetWidth || 260;
    buttons.forEach((button, index) => {
      const delta = circularDelta(index, pos, count);
      const pose = bookPose(delta, width);
      button.style.transform = `translate(-50%, -50%) translate3d(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px, ${pose.z.toFixed(2)}px) rotateY(${pose.rotateY.toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`;
      button.style.zIndex = String(Math.round((count - Math.abs(delta)) * 10));
      button.style.opacity = pose.opacity.toFixed(3);
      button.style.setProperty('--cover-shade', pose.shade.toFixed(3));
      button.style.setProperty('--cover-sheen', pose.sheen.toFixed(3));
      button.style.pointerEvents = pose.visible ? 'auto' : 'none';
    });
  }

  function stopSpring() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (!drag?.dragging) root.classList.remove('shelf-moving');
  }

  function tick(now) {
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
    lastTime = now;
    const response = 0.34;
    const omega = (2 * Math.PI) / response;
    const k = omega * omega;
    const c = 2 * damping * omega;
    const step = dt / 2;
    for (let i = 0; i < 2; i++) {
      const force = -k * (position - target) - c * velocity;
      velocity += force * step;
      position += velocity * step;
    }
    renderAt(position);
    if (Math.abs(target - position) < 0.0008 && Math.abs(velocity) < 0.002) {
      position = target;
      velocity = 0;
      renderAt(position);
      stopSpring();
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  function startSpring() {
    root.classList.add('shelf-moving');
    if (rafId) return;
    lastTime = 0;
    rafId = requestAnimationFrame(tick);
  }

  function selectTo(nextTarget, { instant = false, initialVelocity = null, springDamping = 1.0 } = {}) {
    clearTimeout(wheelSnapTimer);
    target = nextTarget;
    syncActiveState(wrapIndex(target));
    if (instant || reduced.matches) {
      stopSpring();
      position = target;
      velocity = 0;
      renderAt(position);
      return;
    }
    damping = springDamping;
    if (initialVelocity !== null) velocity = initialVelocity;
    startSpring();
  }

  function selectIndex(index, instant = false) {
    selectTo(shortestTarget(position, index), { instant });
  }

  stage.addEventListener('click', event => {
    if (suppressClick) { suppressClick = false; return; }
    const button = event.target.closest('[data-bank]');
    if (!button) return;
    const index = buttons.indexOf(button);
    if (index === active) openBank(BANKS[active].id);
    else selectIndex(index);
  });

  root.addEventListener('keydown', event => {
    if (event.target.closest('select, a') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectTo(target - 1, { instant: true });
      buttons[active].focus({ preventScroll: true });
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectTo(target + 1, { instant: true });
      buttons[active].focus({ preventScroll: true });
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectIndex(0, true);
      buttons[active].focus({ preventScroll: true });
    } else if (event.key === 'End') {
      event.preventDefault();
      selectIndex(count - 1, true);
      buttons[active].focus({ preventScroll: true });
    }
  });

  // Only consume wheel gestures over the gallery. Pinch zoom remains native.
  stage.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || root.hidden) return;
    const raw = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!raw) return;
    event.preventDefault();
    const delta = raw * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1);
    const now = performance.now();
    if (Math.abs(delta) >= 40) {
      if (now < wheelLock) return;
      wheelLock = now + 85;
      selectTo(target + Math.sign(delta));
      return;
    }
    stopSpring();
    clearTimeout(wheelSnapTimer);
    const unit = Math.max(160, (buttons[0].offsetWidth || 260) * 0.72);
    position += delta / unit;
    target = Math.round(position);
    renderAt(position);
    syncActiveState(wrapIndex(target));
    wheelSnapTimer = setTimeout(() => {
      selectTo(Math.round(position));
    }, 110);
  }, { passive: false });

  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    stopSpring();
    clearTimeout(wheelSnapTimer);
    suppressClick = false;
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startPos: position,
      dragging: false,
      samples: [{ x: event.clientX, t: performance.now() }],
    };
  });

  stage.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.dragging) {
      if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy)) return;
      drag.dragging = true;
      suppressClick = true;
      stage.setPointerCapture(event.pointerId);
      root.classList.add('shelf-moving');
    }
    const unit = Math.max(120, (buttons[0].offsetWidth || 260) * 0.72);
    position = drag.startPos - dx / unit;
    renderAt(position);
    const preview = wrapIndex(Math.round(position));
    if (preview !== active) syncActiveState(preview);
    const now = performance.now();
    drag.samples.push({ x: event.clientX, t: now });
    while (drag.samples.length > 2 && now - drag.samples[0].t > 100) drag.samples.shift();
  });

  const endDrag = event => {
    if (drag?.id !== event.pointerId) return;
    const ended = drag;
    drag = null;
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    if (!ended.dragging) return;
    if (event.type === 'pointercancel') {
      suppressClick = false;
      selectTo(Math.round(position));
      return;
    }
    const unit = Math.max(120, (buttons[0].offsetWidth || 260) * 0.72);
    const first = ended.samples[0];
    const last = ended.samples[ended.samples.length - 1];
    const dtSec = Math.max(0.016, (last.t - first.t) / 1000);
    const releaseVelocity = -((last.x - first.x) / unit) / dtSec;
    const projected = position + projectMomentum(releaseVelocity);
    const nextTarget = Math.round(projected);
    selectTo(nextTarget, {
      initialVelocity: releaseVelocity,
      springDamping: Math.abs(releaseVelocity) > 0.8 ? 0.86 : 1.0,
    });
  };

  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('lostpointercapture', () => {
    if (!drag) return;
    const wasDragging = drag.dragging;
    drag = null;
    if (wasDragging) selectTo(Math.round(position));
  });
  stage.addEventListener('dragstart', event => event.preventDefault());
  new ResizeObserver(() => renderAt(position)).observe(stage);
  reduced.addEventListener('change', () => {
    if (reduced.matches) selectTo(target, { instant: true });
  });

  syncActiveState(0);
  renderAt(0);
}
