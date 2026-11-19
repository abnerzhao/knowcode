import { DIFFICULTIES, LANGUAGES, SCRATCHPAD_STORAGE_KEY, draftKey, initialCode, indentedNewline, validateDataset, filterQuestions, sortByDifficulty, randomRound, normalizeSaved, parsePracticeRoute, practiceHash } from './core.js';
import { highlightCode } from './highlight.js';
import { canFormat, formatDraft } from './formatter.js';
import { BANKS, bankById, storageKey } from './banks.js';
import { renderProblemHTML } from './content.js';

const $ = id => document.getElementById(id);
const SITE_NAME = '一题一会';
const EDITOR_THEME_KEY = 'knowcode:editor-theme:v1';
let editorTheme = 'light';
try { if (localStorage.getItem(EDITOR_THEME_KEY) === 'dark') editorTheme = 'dark'; }
catch { /* Storage is optional; keep the default light palette. */ }
function applyEditorTheme(theme) {
  document.querySelector('.editor-panel').dataset.editorTheme = theme;
  $('editor-theme').value = theme;
}
applyEditorTheme(editorTheme);
$('editor-theme').addEventListener('change', () => {
  editorTheme = $('editor-theme').value === 'dark' ? 'dark' : 'light';
  applyEditorTheme(editorTheme);
  try { localStorage.setItem(EDITOR_THEME_KEY, editorTheme); }
  catch { notify('配色已切换，但浏览器无法保存此偏好。'); }
});
let data;
let bank = bankById('hot100');
let routeVersion = 0;
const datasets = new Map();
const bankSaves = new Map();
let current;
let mode = null;
let difficulty = 'all';
let category = 'all';
let queue = [];
let randomHistory = [];
let historyIndex = -1;
let query = '';
const expandedCatalogGroups = new Set();
const searchCatalogGroups = new Map();
let toastTimer;
let saveTimer;
let editorRevision = 0;
let formatting = false;
let storageWarning = false;
let memoryWarning = false;
let saved;
try { saved = normalizeSaved(JSON.parse(localStorage.getItem(storageKey(bank.id)))); }
catch { saved = normalizeSaved(null); storageWarning = true; }
bankSaves.set(bank.id, saved);
let scratchSaved;
try { scratchSaved = normalizeSaved(JSON.parse(localStorage.getItem(SCRATCHPAD_STORAGE_KEY))); }
catch { scratchSaved = normalizeSaved(null); }
// Reuse the editor's draft contract, without adding a question or loading a bank.
const scratchDraft = { slug: 'scratchpad', java: '' };
let language = saved.language;
for (const [value, { label }] of Object.entries(LANGUAGES)) {
  $('code-language').add(new Option(label, value));
}
$('code-language').value = language;
let shelfRow;
for (const [index, item] of BANKS.entries()) {
  if (index % 3 === 0) {
    shelfRow = document.createElement('div');
    shelfRow.className = 'book-row';
    $('bank-options').append(shelfRow);
  }
  const button = document.createElement('button');
  button.className = 'workbook';
  button.dataset.bank = item.id;
  button.setAttribute('aria-label', `${item.name}，${item.count} 题，开始练习`);
  const book = document.createElement('span');
  book.className = 'book-object';
  const cover = document.createElement('span');
  cover.className = 'book-cover';
  const title = document.createElement('strong');
  title.className = 'book-title';
  title.textContent = item.name;
  const footer = document.createElement('span');
  footer.className = 'book-footer';
  const count = document.createElement('span');
  count.textContent = `${item.count} 道题`;
  footer.append(count);
  cover.append(title, footer);
  book.append(cover);
  button.append(book);
  shelfRow.append(button);
}

function isDiscussion() { return current?.kind === 'discussion'; }
function isScratchpad() { return mode === 'editor'; }
function draftLanguage() { return isDiscussion() ? 'text' : language; }
function interviewStarLabel(question) {
  return bank.id === 'algorithm-fasttrack' && question.interviewFocus
    ? `面试重点：${question.interviewFocus} 按经典考点整理，非出题频率统计。` : '';
}
function hot100Label(question) {
  return bank.id === 'algorithm-fasttrack' && question.hot100 === true
    ? '收录于 HOT 100（以本站题单为准）' : '';
}

function notify(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').hidden = false;
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3500);
}

function persist() {
  clearTimeout(saveTimer);
  try {
    localStorage.setItem(isScratchpad() ? SCRATCHPAD_STORAGE_KEY : storageKey(bank.id), JSON.stringify(saved));
    $('save-status').textContent = '已自动保存到此浏览器';
    storageWarning = false;
  } catch {
    $('save-status').textContent = '保存失败，请复制草稿备份';
    if (!memoryWarning) notify('浏览器存储不可用或已满，请复制草稿备份。');
    storageWarning = true;
    memoryWarning = true;
  }
}

function syncDraft() {
  if (!current) return;
  const code = $('code-editor').value;
  const key = draftKey(current.slug, draftLanguage());
  if (code === initialCode(current, language)) delete saved.drafts[key];
  else saved.drafts[key] = code;
}

function renderEditor() {
  editorRevision++;
  const discussion = isDiscussion();
  const originalExercise = current.contentOrigin === 'original-exercise';
  const config = LANGUAGES[language];
  const editor = $('code-editor');
  editor.value = saved.drafts[draftKey(current.slug, draftLanguage())] ?? initialCode(current, language);
  editor.placeholder = discussion ? '写下你的分析、方案和取舍…' : `在此编写 ${config.label} ${isScratchpad() ? '代码' : '解法'}（仅编辑，不执行）`;
  editor.setAttribute('aria-label', discussion ? '思路草稿编辑框' : `${config.label} 代码编辑框`);
  editor.wrap = discussion ? 'soft' : 'off';
  document.querySelector('.editor-panel').classList.toggle('discussion-editor', discussion);
  document.querySelector('.editor-panel').setAttribute('aria-label', discussion ? '思路草稿' : '代码草稿');
  $('code-language').hidden = discussion;
  $('line-numbers').hidden = discussion;
  $('editor-heading-label').textContent = discussion ? '思路草稿' : '代码草稿';
  $('show-editor').textContent = discussion ? '思路草稿' : '代码编辑框';
  $('copy-code').textContent = discussion ? '复制思路' : '复制代码';
  $('verify-link').hidden = isScratchpad();
  $('editor-note-text').textContent = isScratchpad()
    ? '临时代码按语言单独保存在此浏览器，不影响题目草稿。仅编辑，不执行代码。'
    : discussion
    ? '先独立推演，再对照来源补充。此处保存纯文本，不执行代码或自动评分。'
    : originalExercise ? '本站自编练习，请自行验证示例与边界。此处仅编辑与保存代码，不执行或判题。'
    : '先独立写一遍，再去力扣验证。此处仅编辑与保存代码，不执行或判题。';
  $('verify-link').textContent = discussion || originalExercise ? '参考来源 ↗' : '去验证 ↗';
  editor.scrollTop = 0;
  editor.scrollLeft = 0;
  editor.setSelectionRange(0, 0);
  $('editor-file').textContent = discussion ? '思路笔记.txt' : language === 'java'
    ? (current.java.includes('class Solution') ? 'Solution.java' : `${current.java.match(/class\s+(\w+)/)?.[1] || 'Solution'}.java`)
    : config.file;
  $('reset-code').textContent = isScratchpad() || current.format === 'questions-only' ? '清空草稿' : discussion || language === 'java' ? '重置模板' : '清空草稿';
  $('reset-code').title = isScratchpad() ? `清空临时编辑器的 ${config.label} 草稿` : discussion ? '重置本题的思路草稿' : `重置本题的 ${config.label} 草稿`;
  updateEditorInfo();
  renderHighlight();
  updateFormatButton();
}

function updateFormatButton() {
  const button = $('format-code');
  button.hidden = isDiscussion();
  button.disabled = formatting || !canFormat(language);
  button.textContent = formatting ? '格式化中…' : '格式化';
  button.title = canFormat(language) ? '格式化当前代码，可用 Ctrl / ⌘ + Z 撤销'
    : '暂支持 Java、JavaScript、TypeScript 格式化';
}

function syncEditorScroll() {
  const editor = $('code-editor');
  $('line-numbers').scrollTop = editor.scrollTop;
  $('code-highlight').style.width = `${editor.clientWidth}px`;
  $('code-highlight').style.height = `${editor.clientHeight}px`;
  $('highlight-content').style.transform = `translate(${-editor.scrollLeft}px, ${-editor.scrollTop}px)`;
}

function renderHighlight() {
  const editor = $('code-editor');
  $('highlight-content').innerHTML = isDiscussion() ? '' : highlightCode(editor.value, language);
  editor.classList.toggle('highlighted', !isDiscussion());
  syncEditorScroll();
}

new ResizeObserver(syncEditorScroll).observe($('code-editor'));

// Page fullscreen keeps the same textarea, undo history and draft state.
let editorFullscreen = false;
const fullscreenBackground = [...document.querySelectorAll('.sidebar, .session-bar, .mobile-tabs, .problem-panel, .navigation-bar')];
function setEditorFullscreen(enabled, restoreFocus = true) {
  if (editorFullscreen === enabled) return;
  const editor = $('code-editor');
  const { scrollTop, scrollLeft } = editor;
  editorFullscreen = enabled;
  const panel = $('editor-panel');
  const button = $('toggle-editor-fullscreen');
  panel.classList.toggle('is-fullscreen', enabled);
  document.body.classList.toggle('editor-fullscreen', enabled);
  for (const element of fullscreenBackground) element.inert = enabled;
  button.setAttribute('aria-pressed', String(enabled));
  button.setAttribute('aria-label', enabled ? '退出全屏' : '全屏编辑');
  button.title = enabled ? '退出全屏（Esc）' : '全屏编辑';
  if (enabled) {
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    editor.focus({ preventScroll: true });
  } else {
    panel.removeAttribute('role');
    panel.removeAttribute('aria-modal');
    if (restoreFocus) button.focus({ preventScroll: true });
  }
  editor.scrollTop = scrollTop;
  editor.scrollLeft = scrollLeft;
  syncEditorScroll();
}
$('toggle-editor-fullscreen').addEventListener('click', () => setEditorFullscreen(!editorFullscreen));
document.addEventListener('keydown', event => {
  if (!editorFullscreen || event.isComposing || $('reset-dialog').open) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    setEditorFullscreen(false);
  } else if (event.key === 'Tab' && !event.defaultPrevented) {
    const controls = [...$('editor-panel').querySelectorAll('button, select, textarea, a[href]')]
      .filter(element => !element.disabled && element.getClientRects().length);
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  }
});

function updateEditorInfo() {
  const editor = $('code-editor');
  const count = editor.value.split('\n').length;
  $('line-numbers').textContent = Array.from({ length: count }, (_, i) => i + 1).join('\n');
  $('line-numbers').scrollTop = editor.scrollTop;
  const before = editor.value.slice(0, editor.selectionStart);
  const lines = before.split('\n');
  $('cursor-position').textContent = `Ln ${lines.length}, Col ${lines.at(-1).length + 1}`;
}

function renderCatalog() {
  if (mode !== 'ordered') {
    $('question-list').replaceChildren();
    return;
  }
  const filtered = filterQuestions(data.questions, 'all', query);
  const fragment = document.createDocumentFragment();
  for (const group of data.groups) {
    const questions = sortByDifficulty(filtered.filter(q => q.category === group.name));
    if (!questions.length) continue;
    const section = document.createElement('section');
    section.className = 'question-group';
    const heading = document.createElement('button');
    heading.className = 'group-heading';
    heading.type = 'button';
    heading.dataset.group = group.name;
    const expanded = query.trim() ? (searchCatalogGroups.get(group.name) ?? true) : expandedCatalogGroups.has(group.name);
    heading.setAttribute('aria-expanded', String(expanded));
    const body = document.createElement('div');
    body.className = 'group-questions';
    body.id = `catalog-${bank.id}-${data.groups.indexOf(group)}`;
    body.hidden = !expanded;
    heading.setAttribute('aria-controls', body.id);
    const name = document.createElement('span');
    name.textContent = group.name;
    const count = document.createElement('span');
    count.textContent = questions.length;
    heading.append(name, count);
    section.append(heading, body);
    for (const question of questions) {
      const button = document.createElement('button');
      button.className = 'question-button';
      button.dataset.slug = question.slug;
      button.setAttribute('aria-current', String(current?.slug === question.slug));
      button.title = `${question.id}. ${question.title} · ${DIFFICULTIES[question.difficulty]}`;
      for (const [className, text] of [['question-id', question.id], ['question-name', question.title]]) {
        const span = document.createElement('span'); span.className = className; span.textContent = text; button.append(span);
      }
      const starLabel = interviewStarLabel(question);
      if (starLabel) {
        const star = document.createElement('span');
        star.className = 'interview-star';
        star.textContent = '★';
        star.setAttribute('role', 'img');
        star.setAttribute('aria-label', starLabel);
        star.title = starLabel;
        button.title += ` · ${starLabel}`;
        button.append(star);
      }
      const hotLabel = hot100Label(question);
      if (hotLabel) {
        const mark = document.createElement('span');
        mark.className = 'hot100-mark';
        mark.textContent = '🔥';
        mark.setAttribute('role', 'img');
        mark.setAttribute('aria-label', hotLabel);
        mark.title = hotLabel;
        button.title += ` · ${hotLabel}`;
        button.append(mark);
      }
      const badge = document.createElement('span');
      badge.className = `question-dot ${question.difficulty}`;
      badge.setAttribute('aria-label', DIFFICULTIES[question.difficulty]);
      button.append(badge);
      body.append(button);
    }
    fragment.append(section);
  }
  if (!filtered.length) {
    const empty = document.createElement('p'); empty.className = 'empty-list'; empty.textContent = '没有匹配的题目，试试其他题名或编号。'; fragment.append(empty);
  }
  $('question-list').replaceChildren(fragment);
}

function renderNavigation() {
  const random = mode === 'random';
  const pool = randomPool();
  for (const option of $('difficulty').options) {
    option.disabled = !filterQuestions(data.questions, option.value, '', category).length;
  }
  for (const option of $('category').options) {
    option.disabled = !filterQuestions(data.questions, difficulty, '', option.value).length;
  }
  $('random-controls').hidden = !random;
  $('session-title').textContent = random ? '随机练习' : '顺序练习';
  $('order-label').textContent = random ? '' : `${String(current.order).padStart(2, '0')} / ${data.questions.length}`;
  $('pool-count').textContent = `${pool.length} 题`;
  $('previous').disabled = random ? historyIndex <= 0 : current.order === 1;
  $('next').disabled = !random && current.order === data.questions.length;
  $('next').textContent = random ? '随机下一题 ⤨' : '下一题 →';
}

function visit(slug) {
  const question = data.questions.find(q => q.slug === slug);
  if (!question) return;
  syncDraft();
  current = question;
  saved.current = question.slug;
  persist();
  $('problem-title').textContent = `${question.id}. ${question.title}`;
  const starLabel = interviewStarLabel(question);
  $('problem-star').hidden = !starLabel;
  $('problem-star').title = starLabel;
  $('problem-star').setAttribute('aria-label', starLabel);
  const hotLabel = hot100Label(question);
  $('problem-hot100').hidden = !hotLabel;
  $('problem-hot100').title = hotLabel;
  $('problem-hot100').setAttribute('aria-label', hotLabel);
  $('english-title').textContent = question.englishTitle;
  $('english-title').hidden = !question.englishTitle;
  $('problem-category').textContent = question.category;
  $('problem-number').textContent = `#${question.id}`;
  $('difficulty-badge').className = `difficulty-badge ${question.difficulty}`;
  $('difficulty-badge').textContent = DIFFICULTIES[question.difficulty];
  $('problem-tags').textContent = question.tags.slice(0, 3).join(' · ');
  $('problem-tags').hidden = true;
  $('toggle-tags').setAttribute('aria-expanded', 'false');
  $('toggle-tags').textContent = '查看提示';
  $('problem-hints').hidden = $('tags-divider').hidden = question.tags.length === 0;
  $('source-link').href = question.source;
  $('source-link').textContent = isDiscussion() || question.contentOrigin === 'original-exercise' ? '题目参考 ↗' : '力扣原题 ↗';
  $('verify-link').href = question.source;
  $('problem-content').replaceChildren(renderProblemHTML(question.content));
  $('problem-review').open = false;
  $('problem-review').hidden = !question.review;
  $('review-content').replaceChildren();
  if (question.review) $('review-content').append(renderProblemHTML(question.review));
  $('problem-scroll').scrollTop = 0;
  renderEditor();
  renderCatalog();
  renderNavigation();
  history.replaceState(null, '', practiceHash(mode, question.slug, difficulty, bank.id, category));
  document.title = `${question.title.trim()} · ${bank.name} · ${SITE_NAME}`;
}

function randomPool() {
  return filterQuestions(data.questions, difficulty, '', category);
}

function randomNext() {
  if (historyIndex < randomHistory.length - 1) {
    visit(randomHistory[++historyIndex]); return;
  }
  if (!queue.length) queue = randomRound(randomPool(), current?.slug);
  const slug = queue.shift();
  if (!slug) { notify('当前没有可抽取的题目。'); return; }
  randomHistory.push(slug);
  historyIndex = randomHistory.length - 1;
  visit(slug);
}

function setMode(nextMode) {
  if (!data) return;
  if (nextMode === 'random') {
    location.hash = `#/${bank.id}/random`;
    return;
  }
  const slug = (data.questions.find(q => q.slug === saved.current) || data.questions[0]).slug;
  location.hash = practiceHash(nextMode, slug, 'all', bank.id);
}

async function applyRoute() {
  if ($('reset-dialog').open) $('reset-dialog').close('cancel');
  setEditorFullscreen(false, false);
  const version = ++routeVersion;
  if (current) { syncDraft(); persist(); }
  current = null;
  const route = parsePracticeRoute(location.hash);
  mode = route.mode;
  saved = isScratchpad() ? scratchSaved : bankSaves.get(bank.id);
  language = saved.language;
  $('code-language').value = language;
  $('workspace').classList.toggle('editor-workspace', isScratchpad());
  for (const id of ['bank-picker', 'mode-picker', 'workspace', 'loading', 'load-error']) $(id).hidden = true;
  if (isScratchpad()) {
    data = null;
    current = scratchDraft;
    $('workspace').classList.remove('random-workspace');
    $('workspace').hidden = false;
    $('random-controls').hidden = true;
    $('order-label').textContent = '';
    $('session-title').textContent = '临时代码';
    $('question-list').replaceChildren();
    renderEditor();
    history.replaceState(null, '', '#/editor');
    document.title = `临时代码 · ${SITE_NAME}`;
    return;
  }
  if (!route.bank) {
    // Legacy problem links still remember the Hot 100 question, but start at banks.
    const legacySlug = location.hash.slice(1);
    if (/^[a-z0-9-]+$/.test(legacySlug)) {
      const legacySaved = bankSaves.get('hot100');
      legacySaved.current = legacySlug;
      try { localStorage.setItem(storageKey('hot100'), JSON.stringify(legacySaved)); } catch { /* in-memory fallback */ }
    }
    $('bank-picker').hidden = false;
    history.replaceState(null, '', '#/');
    document.title = SITE_NAME;
    return;
  }
  if (bank.id !== route.bank) {
    expandedCatalogGroups.clear();
    searchCatalogGroups.clear();
    bank = bankById(route.bank);
    if (!bankSaves.has(bank.id)) {
      try { bankSaves.set(bank.id, normalizeSaved(JSON.parse(localStorage.getItem(storageKey(bank.id))))); }
      catch { bankSaves.set(bank.id, normalizeSaved(null)); storageWarning = true; }
    }
    saved = bankSaves.get(bank.id);
    language = saved.language;
    $('code-language').value = language;
    query = '';
    $('search').value = '';
  }
  data = null;
  $('loading').hidden = false;
  try {
    const selectedBank = bank;
    if (!datasets.has(selectedBank.id)) {
      const response = await fetch(`./data/${selectedBank.file}`);
      if (!response.ok) throw new Error(`题库请求失败（${response.status}）。`);
      const loaded = await response.json();
      validateDataset(loaded, selectedBank.count);
      datasets.set(selectedBank.id, loaded);
    }
    if (version !== routeVersion) return;
    data = datasets.get(selectedBank.id);
  } catch (error) {
    if (version !== routeVersion) return;
    $('loading').hidden = true;
    $('load-error').hidden = false;
    $('load-error-message').textContent = `${error.message} 请通过本地服务器或静态托管访问页面。`;
    return;
  }
  $('loading').hidden = true;
  $('back-to-modes').href = `#/${bank.id}`;
  $('back-to-banks').textContent = `← 书架 · ${bank.name}`;
  $('bank-source').href = data.source;
  $('bank-source').textContent = bank.curated || bank.kind === 'discussion' ? '选题参考 ↗' : '官方题单 ↗';
  $('catalog-caption').textContent = bank.curated ? '按结构与算法分类，可搜索题号或题型' : bank.kind === 'discussion' ? '按主题整理，难度为本站练习分级' : '按官方分类顺序排列';
  $('data-date').textContent = data.fetchedAt.slice(0, 10);
  $('data-date').dateTime = data.fetchedAt;
  $('question-list').setAttribute('aria-label', `${bank.name} 题目`);
  $('category-filter').hidden = !bank.randomCategories;
  $('category').replaceChildren(new Option('全部分类', 'all'));
  if (bank.randomCategories) {
    for (const group of data.groups) $('category').add(new Option(group.name, group.name));
  }
  $('mode-picker').hidden = mode !== null;
  $('workspace').hidden = mode === null;
  if (!mode) {
    history.replaceState(null, '', `#/${bank.id}`);
    document.title = `${bank.name} · ${SITE_NAME}`;
    return;
  }
  difficulty = route.difficulty;
  category = bank.randomCategories && data.groups.some(group => group.name === route.category) ? route.category : 'all';
  // Invalid/empty combinations in old or manually edited URLs retain the category.
  if (!randomPool().length) difficulty = 'all';
  $('difficulty').value = difficulty;
  $('category').value = category;
  $('workspace').classList.toggle('random-workspace', mode === 'random');
  document.querySelector('.sidebar').hidden = mode === 'random';
  document.querySelector('.sidebar').classList.remove('expanded');
  $('toggle-catalog').setAttribute('aria-expanded', 'false');
  $('toggle-catalog').textContent = '展开题目';
  mobileView(false);
  if (mode === 'random') {
    const pool = randomPool();
    queue = randomRound(pool, current?.slug);
    const slug = pool.some(q => q.slug === route.slug) ? route.slug : queue[0];
    queue = queue.filter(item => item !== slug);
    randomHistory = [slug];
    historyIndex = 0;
    visit(slug);
  } else {
    const slug = [route.slug, saved.current].find(slug => data.questions.some(q => q.slug === slug));
    visit(slug || data.questions[0].slug);
  }
}

function mobileView(editor) {
  $('panels').classList.toggle('show-editor', editor);
  $('show-description').setAttribute('aria-pressed', String(!editor));
  $('show-editor').setAttribute('aria-pressed', String(editor));
}

$('retry-load').addEventListener('click', applyRoute);
$('bank-options').addEventListener('click', event => {
  const button = event.target.closest('[data-bank]');
  if (button) location.hash = `#/${button.dataset.bank}`;
});
$('ordered-mode').addEventListener('click', () => setMode('ordered'));
$('random-mode').addEventListener('click', () => setMode('random'));
$('code-language').addEventListener('change', event => {
  const nextLanguage = event.target.value;
  if (!current || !Object.hasOwn(LANGUAGES, nextLanguage)) return;
  syncDraft();
  language = nextLanguage;
  saved.language = language;
  renderEditor();
  persist();
});
for (const id of ['difficulty', 'category']) {
  $(id).addEventListener('change', () => {
    difficulty = $('difficulty').value;
    category = $('category').value;
    queue = []; randomHistory = []; historyIndex = -1;
    randomNext();
  });
}
$('search').addEventListener('input', event => {
  query = event.target.value;
  searchCatalogGroups.clear();
  renderCatalog();
});
$('question-list').addEventListener('click', event => {
  const heading = event.target.closest('.group-heading');
  if (heading) {
    const expanded = heading.getAttribute('aria-expanded') !== 'true';
    const name = heading.dataset.group;
    if (query.trim()) searchCatalogGroups.set(name, expanded);
    else if (expanded) expandedCatalogGroups.add(name);
    else expandedCatalogGroups.delete(name);
    heading.setAttribute('aria-expanded', String(expanded));
    $(heading.getAttribute('aria-controls')).hidden = !expanded;
    return;
  }
  const button = event.target.closest('[data-slug]');
  if (!button) return;
  visit(button.dataset.slug);
  document.querySelector('.sidebar').classList.remove('expanded');
  $('toggle-catalog').setAttribute('aria-expanded', 'false');
  $('toggle-catalog').textContent = '展开题目';
});
$('previous').addEventListener('click', () => {
  if (mode === 'random') { if (historyIndex > 0) visit(randomHistory[--historyIndex]); }
  else if (current.order > 1) visit(data.questions[current.order - 2].slug);
});
$('next').addEventListener('click', () => {
  if (mode === 'random') randomNext();
  else if (current.order < data.questions.length) visit(data.questions[current.order].slug);
});
$('code-editor').addEventListener('input', () => {
  editorRevision++;
  syncDraft(); updateEditorInfo(); renderHighlight();
  $('save-status').textContent = '保存中…';
  clearTimeout(saveTimer); saveTimer = setTimeout(persist, 250);
});
$('code-editor').addEventListener('scroll', syncEditorScroll);
$('code-editor').addEventListener('beforeinput', event => {
  if (isDiscussion() || event.isComposing || !event.cancelable ||
      !['insertLineBreak', 'insertParagraph'].includes(event.inputType)) return;
  const editor = event.currentTarget;
  const text = indentedNewline(editor.value, editor.selectionStart);
  if (text === '\n') return; // Leave unindented newlines to the browser.
  event.preventDefault();
  // Native insertion preserves undo history; setRangeText is the fallback.
  let inserted = false;
  try { inserted = document.execCommand('insertText', false, text); }
  catch { /* Some browsers do not support native text insertion. */ }
  if (!inserted) editor.setRangeText(text, editor.selectionStart, editor.selectionEnd, 'end');
  editor.dispatchEvent(new Event('input', { bubbles: true }));
});
for (const event of ['click', 'keyup', 'select']) $('code-editor').addEventListener(event, updateEditorInfo);
$('code-editor').addEventListener('keydown', event => {
  if (event.key === 'Tab' && !event.shiftKey) {
    event.preventDefault();
    const editor = event.currentTarget;
    editor.setRangeText('    ', editor.selectionStart, editor.selectionEnd, 'end');
    editor.dispatchEvent(new Event('input'));
  }
  // Shift+Tab retains the browser's normal focus escape for keyboard access.
});
document.addEventListener('keydown', event => {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's' ||
      event.altKey || event.shiftKey || event.isComposing || !current || $('workspace').hidden) return;
  event.preventDefault();
  if (event.repeat) return;
  syncDraft();
  persist();
  if (storageWarning) {
    notify('保存失败，请复制草稿备份。');
  } else {
    $('save-status').textContent = '已保存到此浏览器';
    notify(isDiscussion() ? '思路草稿已保存到此浏览器。' : '代码草稿已保存到此浏览器。');
  }
});
$('format-code').addEventListener('click', async () => {
  if (!current || isDiscussion() || !canFormat(language) || formatting) return;
  const editor = $('code-editor');
  if (!editor.value.trim()) { notify('先写一点代码再格式化。'); return; }
  const revision = editorRevision;
  const route = routeVersion;
  const source = editor.value;
  const cursor = editor.selectionStart;
  formatting = true;
  updateFormatButton();
  try {
    const result = await formatDraft(source, language, cursor);
    if (revision !== editorRevision || route !== routeVersion) {
      notify('草稿或题目已变化，本次格式化结果未应用。');
      return;
    }
    if (result.formatted === source) { notify('代码已是规范格式。'); return; }
    editor.focus();
    editor.select();
    let inserted = false;
    try { inserted = document.execCommand('insertText', false, result.formatted); }
    catch { /* Fall back when native text insertion is unavailable. */ }
    if (!inserted) editor.setRangeText(result.formatted, 0, source.length, 'end');
    editor.setSelectionRange(result.cursorOffset, result.cursorOffset);
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    persist();
    notify(storageWarning ? '已格式化，但保存失败，请复制草稿备份。' : '已格式化并保存到此浏览器。');
  } catch (error) {
    notify(error.message);
  } finally {
    formatting = false;
    updateFormatButton();
  }
});
$('toggle-tags').addEventListener('click', () => {
  const expanded = $('problem-tags').hidden;
  $('problem-tags').hidden = !expanded;
  $('toggle-tags').setAttribute('aria-expanded', String(expanded));
  $('toggle-tags').textContent = expanded ? '收起提示' : '查看提示';
});
$('copy-code').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('code-editor').value); notify(isScratchpad() ? '代码已复制。' : isDiscussion() ? '思路已复制。' : '代码已复制，可粘贴到力扣验证。'); }
  catch { $('code-editor').focus(); $('code-editor').select(); notify('请按 Ctrl / ⌘ + C 复制已选中的草稿。'); }
});
$('reset-code').addEventListener('click', () => {
  if (!current) return;
  const questionsOnly = current.format === 'questions-only';
  $('reset-title').textContent = questionsOnly ? '清空本题草稿？' : isDiscussion() || language === 'java' ? '恢复初始模板？' : '清空代码草稿？';
  $('reset-description').textContent = questionsOnly ? '将清空本题的思路草稿，其他题目的草稿不受影响。' : isDiscussion() ? '将恢复本题的作答提纲，其他题目的草稿不受影响。' : `将重置本题的 ${LANGUAGES[language].label} 草稿，其他语言和题目的草稿不受影响。`;
  $('reset-confirm').textContent = questionsOnly ? '清空草稿' : isDiscussion() || language === 'java' ? '恢复模板' : '清空草稿';
  if (isScratchpad()) {
    $('reset-title').textContent = '清空临时代码？';
    $('reset-description').textContent = `将清空临时编辑器的 ${LANGUAGES[language].label} 草稿，其他语言和题目草稿不受影响。`;
    $('reset-confirm').textContent = '清空草稿';
  }
  $('reset-dialog').returnValue = '';
  $('reset-dialog').showModal();
});
$('reset-dialog').addEventListener('close', () => {
  if ($('reset-dialog').returnValue !== 'confirm') return;
  delete saved.drafts[draftKey(current.slug, draftLanguage())];
  renderEditor(); persist(); notify(isScratchpad() ? `已清空临时 ${LANGUAGES[language].label} 草稿。` : isDiscussion() ? '已重置本题思路草稿。' : `已重置本题 ${LANGUAGES[language].label} 草稿。`);
});
$('toggle-catalog').addEventListener('click', () => {
  const expanded = document.querySelector('.sidebar').classList.toggle('expanded');
  $('toggle-catalog').setAttribute('aria-expanded', String(expanded));
  $('toggle-catalog').textContent = expanded ? '收起题目' : '展开题目';
});
$('show-description').addEventListener('click', () => mobileView(false));
$('show-editor').addEventListener('click', () => mobileView(true));
window.addEventListener('pagehide', () => { if (current) { syncDraft(); persist(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && current) { syncDraft(); persist(); } });
window.addEventListener('hashchange', applyRoute);
await applyRoute();
