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
  ['LANGUAGES & FRAMEWORKS', '语言基础、工程工具与开发实践。', 'languages-frameworks', '#25457c', 'light'],
  ['STRUCTURES & ALGORITHMS', '把知识点串起来，把基本功练扎实。', 'data-structures-algorithms', '#c9dbe0', 'dark'],
  ['DESIGN PATTERNS', '理解设计的意图，而不只是记住名字。', 'design-patterns', '#303236', 'light'],
  ['ALGORITHM SPRINT', '按题型梳理，识别信号，掌握解法。', 'algorithm-fasttrack', '#d9a16d', 'dark'],
];

export function circularOffset(index, active, count) {
  return ((index - active + count + Math.floor(count / 2)) % count) - Math.floor(count / 2);
}

export function initBookshelf(openBank) {
  const root = document.getElementById('bank-picker');
  const stage = document.getElementById('bank-options');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let wheelTotal = 0, lastWheel = 0, wheelLock = 0;
  let drag = null, suppressClick = false;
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

  function render(instant = false) {
    const width = buttons[0].offsetWidth;
    root.classList.toggle('shelf-instant', instant || reduced.matches);
    buttons.forEach((button, index) => {
      const offset = circularOffset(index, active, BANKS.length);
      const distance = Math.abs(offset);
      const x = offset ? Math.sign(offset) * width * (.70 + (distance - 1) * .32) : 0;
      button.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${distance ? 12 : 0}px, ${-distance * 80}px) rotateY(${offset ? -Math.sign(offset) * 68 : 0}deg)`;
      // Layer order follows depth; no page-level arbitrary z-index values.
      button.style.zIndex = String(BANKS.length - distance);
      button.style.opacity = distance > 4 ? '0' : '1';
      button.style.setProperty('--cover-shade', String(distance * .12));
      button.style.pointerEvents = distance > 4 ? 'none' : 'auto';
      button.tabIndex = offset === 0 ? 0 : -1;
      button.dataset.active = String(offset === 0);
      button.setAttribute('aria-current', String(offset === 0));
      button.setAttribute('aria-label', `${BANKS[index].name}，${BANKS[index].count} 题，${offset === 0 ? '打开习题册' : '切换到此习题册'}`);
    });
    const bank = BANKS[active];
    document.getElementById('shelf-status').textContent = `${bank.name}，${bank.count} 道题，第 ${active + 1} 册，共 ${BANKS.length} 册。左右方向键切换，回车打开。`;
  }

  function select(index, instant = false) {
    active = (index + BANKS.length) % BANKS.length;
    render(instant);
  }

  stage.addEventListener('click', event => {
    if (suppressClick) { suppressClick = false; return; }
    const button = event.target.closest('[data-bank]');
    if (!button) return;
    const index = buttons.indexOf(button);
    if (index === active) openBank(BANKS[active].id);
    else select(index);
  });
  root.addEventListener('keydown', event => {
    if (event.target.closest('select, a') || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: BANKS.length - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    select(target, true);
    buttons[active].focus({ preventScroll: true });
  });
  // Only consume wheel gestures over the gallery. Pinch zoom remains native.
  stage.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || root.hidden) return;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!delta) return;
    event.preventDefault();
    const now = performance.now();
    if (now - lastWheel > 180) wheelTotal = 0;
    lastWheel = now;
    if (now < wheelLock) return;
    wheelTotal += delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1);
    if (Math.abs(wheelTotal) < 45) return;
    select(active + Math.sign(wheelTotal));
    wheelTotal = 0;
    wheelLock = now + 250;
  }, { passive: false });
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX };
  });
  stage.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    if (!suppressClick && (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(event.clientY - drag.y))) return;
    if (!suppressClick) stage.setPointerCapture(event.pointerId);
    suppressClick = true;
    const travel = event.clientX - drag.lastX;
    if (Math.abs(travel) > Math.max(45, buttons[active].offsetWidth * .25)) {
      select(active - Math.sign(travel));
      drag.lastX = event.clientX;
    }
  });
  const endDrag = event => {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    if (event.type === 'pointercancel') suppressClick = false;
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('lostpointercapture', () => { drag = null; });
  stage.addEventListener('dragstart', event => event.preventDefault());
  new ResizeObserver(() => render(true)).observe(stage);
  reduced.addEventListener('change', () => render(true));
  render(true);
}
