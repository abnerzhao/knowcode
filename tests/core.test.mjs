import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { DIFFICULTIES, LANGUAGES, SCRATCHPAD_STORAGE_KEY, draftKey, initialCode, indentedNewline, smartNewline, indentLines, toggleLineComment, filterQuestions, sortByDifficulty, randomRound, normalizeSaved, validateDataset, parsePracticeRoute, practiceHash, questionHasDraft, summarizeProgress } from '../src/core.js';
import { BANKS, storageKey } from '../src/banks.js';

const dataset = JSON.parse(await readFile(new URL('../public/data/questions.json', import.meta.url), 'utf8'));
const questions = dataset.questions;

test('独立编辑器链接无需题库，按语言保存空白草稿且存储键独立', () => {
  assert.deepEqual(parsePracticeRoute('#/editor'), { bank: null, mode: 'editor' });
  assert.ok(BANKS.every(bank => storageKey(bank.id) !== SCRATCHPAD_STORAGE_KEY));
  const draft = { slug: 'scratchpad', java: '' };
  for (const language of Object.keys(LANGUAGES)) {
    assert.equal(initialCode(draft, language), '');
    const key = draftKey(draft.slug, language);
    assert.equal(normalizeSaved({ drafts: { [key]: '临时代码' }, language }).drafts[key], '临时代码');
    assert.equal(normalizeSaved({ drafts: { [key]: '' }, language }).drafts[key], '');
  }
});

test('目录按简单、中等、困难稳定排序，不修改原题单；搜索子集同样排序', () => {
  const original = ['hard', 'medium', 'easy', 'medium', 'easy'].map((difficulty, i) => ({
    id: String(i), title: '数组', category: '数组', difficulty,
  }));
  assert.deepEqual(sortByDifficulty(original).map(q => q.id), ['2', '4', '1', '3', '0']);
  assert.deepEqual(original.map(q => q.id), ['0', '1', '2', '3', '4']);
  assert.deepEqual(sortByDifficulty(filterQuestions(original, 'medium', '数组')).map(q => q.id), ['1', '3']);
  assert.deepEqual(sortByDifficulty([]), []);
});

test('代码换行沿用当前行缩进，保留空格与 Tab 且不复制光标后的缩进', () => {
  for (const [value, position, expected] of [
    ['', 0, '\n'], ['hello', 5, '\n'], ['    return x;', 13, '\n    '],
    ['\t\treturn x;', 11, '\n\t\t'], [' \t  value', 9, '\n \t  '],
    ['    first\n  second', 18, '\n  '], ['    ', 4, '\n    '],
    ['    value', 0, '\n'], ['    value', 2, '\n  '],
    ['    value', 7, '\n    '], ['    first\n', 10, '\n'],
    ['\n    value', 0, '\n'], ['    if (ok) {', 13, '\n    '],
  ]) assert.equal(indentedNewline(value, position), expected, JSON.stringify([value, position]));
});

test('智能换行支持块缩进与花括号拆分，多行缩进与行注释切换正确', () => {
  assert.deepEqual(smartNewline('    if (ok) {', 13, 'java'), { text: '\n        ', cursorOffset: 9 });
  assert.deepEqual(smartNewline('    if (ok) {}', 13, 'java'), { text: '\n        \n    ', cursorOffset: 9 });
  assert.deepEqual(smartNewline('\tif (ok) {', 10, 'go'), { text: '\n\t\t', cursorOffset: 3 });
  assert.deepEqual(smartNewline('    def f():', 12, 'python'), { text: '\n        ', cursorOffset: 9 });
  assert.deepEqual(smartNewline('    return 1;', 13, 'java'), { text: '\n    ', cursorOffset: 5 });

  const multi = 'int a = 1;\nint b = 2;\nint c = 3;';
  const indented = indentLines(multi, 0, 21, false);
  assert.equal(indented.text, '    int a = 1;\n    int b = 2;');
  assert.equal(indented.changed, true);
  const outdented = indentLines('    int a = 1;\n\tint b = 2;', 0, 26, true);
  assert.equal(outdented.text, 'int a = 1;\nint b = 2;');
  assert.equal(outdented.changed, true);
  assert.equal(indentLines('int a = 1;', 0, 10, true).changed, false);

  const commented = toggleLineComment('    int a = 1;\n    int b = 2;', 4, 28, 'java');
  assert.equal(commented.text, '    // int a = 1;\n    // int b = 2;');
  const uncommented = toggleLineComment(commented.text, commented.nextStart, commented.nextEnd, 'java');
  assert.equal(uncommented.text, '    int a = 1;\n    int b = 2;');
  const pyComment = toggleLineComment('    x = 1', 5, 5, 'python');
  assert.equal(pyComment.text, '    # x = 1');
  assert.equal(toggleLineComment(pyComment.text, pyComment.nextStart, pyComment.nextEnd, 'python').text, '    x = 1');
});

test('首页先选择题库，练习链接保留题库、模式、题目和难度，兼容旧链接', () => {
  for (const hash of ['', '#/', '#rotate-array', '#/unknown/two-sum']) {
    assert.deepEqual(parsePracticeRoute(hash), { bank: null, mode: null });
  }
  assert.deepEqual(parsePracticeRoute(practiceHash('ordered', 'two-sum')), { bank: 'hot100', mode: 'ordered', slug: 'two-sum', difficulty: 'all', category: 'all' });
  assert.deepEqual(parsePracticeRoute(practiceHash('random', 'trapping-rain-water', 'hard')), { bank: 'hot100', mode: 'random', slug: 'trapping-rain-water', difficulty: 'hard', category: 'all' });
  assert.equal(parsePracticeRoute('#/random/two-sum?difficulty=invalid').difficulty, 'all');
  assert.equal(parsePracticeRoute('#/random/two-sum?difficulty=constructor').difficulty, 'all');
  assert.equal(parsePracticeRoute('#/ordered').slug, null);
  assert.deepEqual(parsePracticeRoute('#/random'), { bank: 'hot100', mode: 'random', slug: null, difficulty: 'all', category: 'all' });
  for (const bank of BANKS) {
    assert.deepEqual(parsePracticeRoute(`#/${bank.id}`), { bank: bank.id, mode: null });
    assert.equal(parsePracticeRoute(`#/${bank.id}/random`).slug, null);
    assert.equal(parsePracticeRoute(practiceHash('random', 'two-sum', 'easy', bank.id)).bank, bank.id);
  }
  assert.equal(storageKey('hot100'), 'hot100-review:v1');
  assert.equal(new Set(BANKS.map(bank => storageKey(bank.id))).size, BANKS.length);
});

test('随机链接保留分类，中文与特殊字符正确往返，顺序模式忽略分类', () => {
  for (const category of ['all', '数组', '基础 · 搜索 / 排序 & 堆+栈']) {
    const hash = practiceHash('random', 'two-sum', 'easy', 'algorithm-fasttrack', category);
    assert.equal(parsePracticeRoute(hash).category, category);
    assert.equal(parsePracticeRoute(hash).difficulty, 'easy');
    assert.equal(parsePracticeRoute(practiceHash('ordered', 'two-sum', 'all', 'hot100', category)).category, 'all');
  }
  assert.equal(parsePracticeRoute('#/hot100/random?category=').category, 'all');
  assert.equal(parsePracticeRoute('#/hot100/ordered/two-sum?category=数组').category, 'all');
});

test('所有习题册支持难度与分类精确交集，抽题不重复且不改变题单', async () => {
  const banks = BANKS.filter(bank => bank.randomCategories);
  assert.equal(banks.length, BANKS.length);
  for (const bank of banks) {
    const data = JSON.parse(await readFile(new URL(`../public/data/${bank.file}`, import.meta.url), 'utf8'));
    const snapshot = JSON.stringify(data.questions);
    for (const category of ['all', ...data.groups.map(group => group.name), '不存在的分类']) {
      for (const difficulty of ['all', ...Object.keys(DIFFICULTIES)]) {
        const expected = data.questions.filter(q => (category === 'all' || q.category === category) &&
          (difficulty === 'all' || q.difficulty === difficulty));
        const pool = filterQuestions(data.questions, difficulty, '', category);
        assert.deepEqual(pool, expected);
        const round = randomRound(pool, pool[0]?.slug);
        assert.equal(round.length, expected.length);
        assert.deepEqual(new Set(round), new Set(expected.map(q => q.slug)));
        if (pool.length > 1) assert.notEqual(round[0], pool[0].slug);
      }
    }
    assert.equal(JSON.stringify(data.questions), snapshot);
  }
  assert.deepEqual(filterQuestions(questions, 'easy', '两数', '哈希').map(q => q.slug), ['two-sum']);
});

for (const bank of BANKS) {
  test(`${bank.name} 完整性、分类、随机抽题与本地图片`, async () => {
    const data = JSON.parse(await readFile(new URL(`../public/data/${bank.file}`, import.meta.url), 'utf8'));
    assert.equal(validateDataset(data, bank.count), true);
    if (bank.plan) assert.equal(data.source, `https://leetcode.cn/studyplan/${bank.plan}/`);
    for (const group of data.groups) assert.equal(data.questions.filter(q => q.category === group.name).length, group.count);
    for (const difficulty of ['all', ...Object.keys(DIFFICULTIES)]) {
      const pool = filterQuestions(data.questions, difficulty);
      assert.deepEqual(new Set(randomRound(pool)), new Set(pool.map(q => q.slug)));
    }
    for (const q of data.questions) {
      assert.match(q.content, q.format === 'questions-only' ? /？/ : /示例/);
      if (bank.kind === 'discussion') {
        assert.equal(q.kind, 'discussion');
        if (q.format !== 'questions-only') {
          assert.match(q.content, /追问/);
          assert.match(q.content, /练习假设/);
          assert.match(q.content, /参考来源/);
        }
        assert.ok(q.references.length > 0);
        assert.equal(initialCode(q, 'java'), q.answerTemplate);
        assert.equal(initialCode(q, 'python'), q.answerTemplate);
      } else assert.match(q.java, /class\s+\w+/);
      for (const [, src] of q.content.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)) {
        assert.match(src, /^\.\/images\/[a-f0-9]{20}\.(png|jpe?g|gif|webp|svg)$/);
        assert.ok((await stat(new URL(`../public/${src}`, import.meta.url))).size > 0);
      }
    }
    if (bank.id === 'offer') assert.ok(data.questions.every(q => q.slug.endsWith('-lcof')));
  });
}

test('完整 100 题，官方顺序、分类、中文题干、示例与 Java 模板均存在', () => {
  assert.equal(validateDataset(dataset), true);
  assert.deepEqual(questions.slice(0, 9).map(q => q.id), ['1', '49', '128', '283', '11', '15', '42', '3', '438']);
  assert.equal(new Set(questions.map(q => q.id)).size, 100);
  for (const group of dataset.groups) assert.equal(questions.filter(q => q.category === group.name).length, group.count);
  for (const q of questions) {
    assert.match(q.content, /输入|Input/, q.slug);
    assert.match(q.content, /输出|Output/, q.slug);
    assert.match(q.java, /class\s+\w+/, q.slug);
    assert.match(q.content, /提示|约束/, q.slug);
    assert.ok(q.tags.length > 0);
  }
});

test('数据损坏、缺题、重复题会明确失败', () => {
  assert.throws(() => validateDataset({ ...dataset, questions: questions.slice(1) }));
  assert.throws(() => validateDataset({ ...dataset, questions: questions.map((q, i) => i === 1 ? questions[0] : q) }));
  assert.throws(() => validateDataset({ ...dataset, questions: questions.map((q, i) => i === 1 ? { ...q, content: '' } : q) }));
});

test('所有题目图片已本地化，文件存在且非空', async () => {
  const images = new Set();
  for (const q of questions) {
    for (const [, src] of q.content.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)) {
      assert.match(src, /^\.\/images\/[a-f0-9]{20}\.(png|jpe?g|gif|webp|svg)$/);
      images.add(src);
    }
  }
  assert.ok(images.size > 0);
  for (const image of images) {
    const info = await stat(new URL(`../public/${image}`, import.meta.url));
    assert.ok(info.size > 100, image);
  }
});

test('筛选保持官方顺序，难度、中文、英文、编号、空结果均正确', () => {
  assert.deepEqual(filterQuestions(questions), questions);
  assert.equal(filterQuestions(questions, 'all', '  两数之和  ')[0].slug, 'two-sum');
  assert.equal(filterQuestions(questions, 'all', 'TWO SUM')[0].slug, 'two-sum');
  assert.equal(filterQuestions(questions, 'all', '438')[0].slug, 'find-all-anagrams-in-a-string');
  assert.equal(filterQuestions(questions, 'hard', '两数之和').length, 0);
  assert.equal(filterQuestions(questions, 'all', 'no-such-question-xyz').length, 0);
  for (const difficulty of Object.keys(DIFFICULTIES)) {
    const pool = filterQuestions(questions, difficulty);
    assert.ok(pool.length > 0);
    assert.ok(pool.every(q => q.difficulty === difficulty));
    assert.deepEqual(pool.map(q => q.order), pool.map(q => q.order).sort((a, b) => a - b));
  }
});

test('随机抽题每轮完整覆盖、无重复、仅来自指定难度且不会立即重抽当前题', () => {
  let seed = 731;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
  for (const difficulty of ['all', ...Object.keys(DIFFICULTIES)]) {
    const pool = filterQuestions(questions, difficulty);
    let current = pool[0].slug;
    for (let i = 0; i < 30; i++) {
      const round = randomRound(pool, current, random);
      assert.equal(round.length, pool.length);
      assert.equal(new Set(round).size, pool.length);
      assert.notEqual(round[0], current);
      assert.deepEqual([...round].sort(), pool.map(q => q.slug).sort());
      current = round.at(-1);
    }
  }
  assert.deepEqual(randomRound([], null), []);
  assert.deepEqual(randomRound([questions[0]], questions[0].slug), [questions[0].slug]);
});

test('草稿保持空字符串、Unicode、多行与特殊字符；非法状态被忽略', () => {
  const saved = normalizeSaved({ drafts: { 'two-sum': '', '3sum': '// 中文\nList<Integer> xs;\n', bad: 4 }, statuses: { 'two-sum': 'done', '3sum': 'review', bad: 'arbitrary' }, current: '3sum' });
  assert.equal(saved.drafts['two-sum'], '');
  assert.equal(saved.drafts['3sum'], '// 中文\nList<Integer> xs;\n');
  assert.equal(saved.drafts.bad, undefined);
  assert.equal(saved.statuses.bad, undefined);
  assert.deepEqual(normalizeSaved(null), { drafts: {}, statuses: {}, current: null, language: 'java' });
});

test('进度汇总、草稿判定与按状态筛选题目正确', () => {
  const saved = normalizeSaved({
    drafts: { 'two-sum': '// java', 'two-sum:python': '# py', 'group-anagrams:go': '// go' },
    statuses: { 'two-sum': 'done', 'group-anagrams': 'review' },
  });
  assert.equal(questionHasDraft(saved, 'two-sum'), true);
  assert.equal(questionHasDraft(saved, 'group-anagrams'), true);
  assert.equal(questionHasDraft(saved, 'longest-consecutive-sequence'), false);
  assert.deepEqual(summarizeProgress(saved, 100), { done: 1, review: 1, drafted: 2, total: 100 });
  const sample = questions.slice(0, 5);
  assert.deepEqual(filterQuestions(sample, 'all', '', 'all', 'done', saved).map(q => q.slug), ['two-sum']);
  assert.deepEqual(filterQuestions(sample, 'all', '', 'all', 'review', saved).map(q => q.slug), ['group-anagrams']);
  assert.deepEqual(filterQuestions(sample, 'all', '', 'all', 'draft', saved).map(q => q.slug), ['two-sum', 'group-anagrams']);
  assert.equal(filterQuestions(sample, 'all', '', 'all', 'todo', saved).length, 4);
  assert.equal(filterQuestions(sample, 'all', '', 'all', 'all', saved).length, 5);
});

test('语言草稿分开存储，兼容原 Java 草稿并校验语言偏好', () => {
  const legacy = normalizeSaved({ drafts: { 'two-sum': '// 原有 Java 草稿' } });
  assert.equal(legacy.language, 'java');
  assert.equal(legacy.drafts[draftKey('two-sum', 'java')], '// 原有 Java 草稿');
  const saved = normalizeSaved({
    language: 'python',
    drafts: { 'two-sum': '// Java', 'two-sum:python': '# Python\n', 'two-sum:go': '', 'two-sum:invalid': 'bad', 'two-sum:python:extra': 'bad' },
  });
  assert.equal(saved.language, 'python');
  assert.equal(saved.drafts[draftKey('two-sum', 'python')], '# Python\n');
  assert.equal(saved.drafts[draftKey('two-sum', 'go')], '');
  assert.equal(saved.drafts['two-sum:invalid'], undefined);
  assert.equal(saved.drafts['two-sum:python:extra'], undefined);
  assert.equal(normalizeSaved({ language: 'constructor' }).language, 'java');
  assert.equal(initialCode(questions[0], 'java'), questions[0].java);
  for (const language of Object.keys(LANGUAGES).filter(x => x !== 'java')) {
    assert.equal(initialCode(questions[0], language), '');
    assert.notEqual(draftKey('two-sum', language), draftKey('two-sum', 'java'));
  }
});

test('讨论题草稿保留纯文本与空值，不改变算法语言偏好', () => {
  const saved = normalizeSaved({ language: 'python', drafts: {
    'url-shortener:text': '需求\n容量与取舍', 'activation-code-service:text': '',
    'url-shortener:python': '# 独立草稿', 'url-shortener:text:extra': '非法',
  } });
  assert.equal(saved.language, 'python');
  assert.equal(saved.drafts[draftKey('url-shortener', 'text')], '需求\n容量与取舍');
  assert.equal(saved.drafts[draftKey('activation-code-service', 'text')], '');
  assert.equal(saved.drafts['url-shortener:text:extra'], undefined);
});

test('讨论题拒绝缺失来源、模板及危险链接', async () => {
  const data = JSON.parse(await readFile(new URL('../public/data/scenarios.json', import.meta.url), 'utf8'));
  for (const patch of [
    { answerTemplate: '' }, { references: [] },
    { source: 'javascript:alert(1)' },
    { references: [{ title: '危险链接', url: 'https://github.com.evil.example/path' }] },
    { references: [{ title: '危险链接', url: 'javascript:alert(1)' }] },
  ]) {
    assert.throws(() => validateDataset({ ...data, questions: data.questions.map((q, i) => i ? q : { ...q, ...patch }) }, 36));
  }
});

test('数据与中间件覆盖四个专题，只含问题，空白草稿与来源校验独立', async () => {
  const data = JSON.parse(await readFile(new URL('../public/data/data-middleware.json', import.meta.url), 'utf8'));
  assert.equal(data.questions.length, 80);
  assert.equal(new Set(data.questions.map(q => q.id)).size, 80);
  assert.equal(new Set(data.questions.map(q => q.title)).size, 80);
  assert.deepEqual(data.groups, ['MySQL', 'Redis', 'Elasticsearch', 'Kafka'].flatMap(name => [
    { name: `${name} · 基础知识`, count: 8 }, { name: `${name} · 面试考点`, count: 12 },
  ]));
  for (const q of data.questions) {
    assert.equal(q.format, 'questions-only');
    assert.equal(q.answerTemplate, '');
    assert.match(q.content, /^(<p>[^<>]+？<\/p>)+$/);
    assert.doesNotMatch(q.content, /答案|提示|示例|考点清单|参考来源/);
    assert.equal(initialCode(q, 'text'), '');
  }
  assert.equal(filterQuestions(data.questions, 'all', 'ES').length, 20);
  assert.equal(filterQuestions(data.questions, 'all', 'Kafka').length, 20);
  for (const name of ['MySQL', 'Redis', 'Elasticsearch', 'Kafka']) {
    for (const difficulty of Object.keys(DIFFICULTIES)) assert.ok(filterQuestions(data.questions, difficulty, name).length > 0);
  }
  for (const patch of [
    { format: undefined }, { format: 'unknown' }, { kind: 'algorithm' },
    { content: '' }, { content: '<p>不是问题</p>' }, { answerTemplate: '答案提纲' },
    { references: [] }, { source: 'https://redis.io.evil.example/' },
    { references: [{ title: '伪造来源', url: 'https://dev.mysql.com.evil.example/' }] },
  ]) {
    const broken = structuredClone(data);
    Object.assign(broken.questions[0], patch);
    assert.throws(() => validateDataset(broken, 80));
  }
});

test('操作系统与网络覆盖三类五组（精简基础命令），保留纯问题、空白草稿和安全来源', async () => {
  const data = JSON.parse(await readFile(new URL('../public/data/os-network.json', import.meta.url), 'utf8'));
  assert.equal(validateDataset(data, 52), true);
  assert.equal(new Set(data.questions.map(q => q.id)).size, 52);
  assert.equal(new Set(data.questions.map(q => q.title)).size, 52);
  assert.deepEqual(data.groups, [
    { name: '操作系统 · 基础知识', count: 8 },
    { name: '操作系统 · 面试考点', count: 12 },
    { name: 'Linux 常用命令 · 面试考点', count: 12 },
    { name: '计算机网络 · 基础知识', count: 8 },
    { name: '计算机网络 · 面试考点', count: 12 },
  ]);
  for (const q of data.questions) {
    assert.equal(q.kind, 'discussion');
    assert.equal(q.format, 'questions-only');
    assert.match(q.content, /^(<p>[^<>]+？<\/p>)+$/);
    assert.doesNotMatch(q.content, /答案|提示|示例|考点清单|参考来源/);
    assert.equal(q.answerTemplate, '');
    assert.equal(initialCode(q, 'text'), '');
  }
  for (const [name, expectedCount] of [['操作系统', 20], ['Linux 常用命令', 12], ['计算机网络', 20]]) {
    assert.equal(filterQuestions(data.questions, 'all', name).length, expectedCount);
  }
  for (const command of ['kill', 'df', 'du', 'free', 'vmstat', 'iostat', 'systemctl', 'journalctl', 'ip', 'ss', 'dig', 'curl', 'tcpdump']) {
    assert.ok(filterQuestions(data.questions, 'all', command).some(q => q.category.startsWith('Linux')), command);
  }
  for (const host of ['man7.org', 'www.gnu.org', 'www.rfc-editor.org', 'curl.se']) {
    const broken = structuredClone(data);
    const url = `https://${host}.evil.example/`;
    broken.questions[0].source = url;
    broken.questions[0].references = [{ title: '伪造来源', url }];
    assert.throws(() => validateDataset(broken, 52));
  }
});

test('Java 与后端框架聚焦大厂高频考点（Java/Spring/GC/源码/排障工具），共60题', async () => {
  const data = JSON.parse(await readFile(new URL('../public/data/languages-frameworks.json', import.meta.url), 'utf8'));
  assert.equal(validateDataset(data, 60), true);
  assert.equal(new Set(data.questions.map(q => q.id)).size, 60);
  assert.equal(new Set(data.questions.map(q => q.title)).size, 60);
  const expected = [
    ['Java · 基础知识', 8], ['Java · 核心考点', 12], ['Java Web · Spring', 10],
    ['Java · 内存与 GC 排查', 12], ['Java · 并发与框架源码', 8], ['工程工具 · Git / Docker / JDK', 10],
  ].map(([name, count]) => ({ name, count }));
  assert.deepEqual(data.groups, expected);
  for (const q of data.questions) {
    assert.equal(q.kind, 'discussion');
    assert.equal(q.format, 'questions-only');
    assert.equal(q.answerTemplate, '');
    assert.equal(initialCode(q, 'text'), '');
    assert.match(q.content, /^(<p>[^<>]+？<\/p>)+$/);
    assert.doesNotMatch(q.content, /答案|提示|示例|考点清单|参考来源/);
  }
  assert.equal(filterQuestions(data.questions, 'all', 'Spring').length >= 10, true);
  assert.equal(filterQuestions(data.questions, 'all', 'Java · 内存与 GC 排查').length, 12);
  assert.equal(filterQuestions(data.questions, 'all', 'Java · 并发与框架源码').length, 8);
  assert.equal(filterQuestions(data.questions, 'all', '工程工具 · Git / Docker / JDK').length, 10);
  for (const query of ['AQS', 'Netty', 'MyBatis', 'RPC', 'OOM', 'Metaspace', 'jcmd', 'Docker', 'rebase']) {
    assert.ok(filterQuestions(data.questions, 'all', query).length > 0, query);
  }
  for (const host of ['docs.oracle.com', 'docs.spring.io', 'docs.docker.com', 'git-scm.com', 'help.eclipse.org']) {
    const broken = structuredClone(data);
    const url = `https://${host}.evil.example/`;
    broken.questions[0].source = url;
    broken.questions[0].references = [{ title: '伪造来源', url }];
    assert.throws(() => validateDataset(broken, 60));
  }
});

for (const [bankId, count, prefix, expectedGroups] of [
  [
    "data-structures-algorithms",
    50,
    "dsa-",
    [
      {
        "name": "基础 · 复杂度与正确性",
        "count": 5
      },
      {
        "name": "结构 · 数组与链表",
        "count": 5
      },
      {
        "name": "结构 · 哈希与集合",
        "count": 5
      },
      {
        "name": "结构 · 树与堆",
        "count": 5
      },
      {
        "name": "结构 · 图与并查集",
        "count": 5
      },
      {
        "name": "算法 · 排序与二分",
        "count": 5
      },
      {
        "name": "算法 · 双指针与区间",
        "count": 5
      },
      {
        "name": "算法 · 搜索与动态规划",
        "count": 5
      },
      {
        "name": "结构 · 字符串与索引",
        "count": 5
      },
      {
        "name": "应用 · 综合面试场景",
        "count": 5
      }
    ]
  ],
  [
    "design-patterns",
    30,
    "pattern-",
    [
      {
        "name": "基础 · 设计原则",
        "count": 5
      },
      {
        "name": "创建型 · 对象构建",
        "count": 4
      },
      {
        "name": "结构型 · 组织与适配",
        "count": 3
      },
      {
        "name": "行为型 · 协作与控制",
        "count": 6
      },
      {
        "name": "场景 · 模式选型与重构",
        "count": 12
      }
    ]
  ]
]) {
  test(`${bankId} 覆盖基础与应用，只给问题并支持独立检索`, async () => {
    const data = JSON.parse(await readFile(new URL(`../public/data/${bankId}.json`, import.meta.url), 'utf8'));
    assert.equal(validateDataset(data, count), true);
    assert.deepEqual(data.groups, expectedGroups);
    assert.equal(new Set(data.questions.map(q => q.title)).size, count);
    for (const q of data.questions) {
      assert.ok(q.slug.startsWith(prefix));
      assert.equal(q.kind, 'discussion');
      assert.equal(q.format, 'questions-only');
      assert.equal(q.answerTemplate, '');
      assert.equal(initialCode(q, 'text'), '');
      assert.match(q.content, /^(<p>[^<>]+？<\/p>)+$/);
      assert.doesNotMatch(q.content, /答案|提示|示例|参考来源|练习假设/);
      assert.equal(filterQuestions(data.questions, 'all', q.id).length, 1);
    }
    for (const group of expectedGroups) {
      const pool = filterQuestions(data.questions, 'all', group.name);
      assert.equal(pool.length, group.count);
      if (bankId === 'data-structures-algorithms') {
        for (const difficulty of Object.keys(DIFFICULTIES)) assert.ok(filterQuestions(pool, difficulty).length > 0, `${group.name} / ${difficulty}`);
      }
    }
    if (bankId === 'data-structures-algorithms') {
      for (const query of ['复杂度', '链表', '哈希', '平衡树', 'Top K', 'BFS', 'Dijkstra', '并查集', '排序', '二分', '滑动窗口', '前缀和', '动态规划', 'KMP', 'Trie', '线段树', 'LRU']) {
        assert.ok(filterQuestions(data.questions, 'all', query).length > 0, query);
      }
      assert.match(data.questions.find(q => q.slug === 'dsa-sliding-window').content, /负数.*失效/);
      assert.match(data.questions.find(q => q.slug === 'dsa-hashing').content, /平均.*条件.*最坏/);
    } else {
      const patternSlugs = ["pattern-singleton","pattern-factory-method","pattern-abstract-factory","pattern-builder","pattern-adapter","pattern-decorator","pattern-proxy","pattern-chain","pattern-command","pattern-observer","pattern-state","pattern-strategy","pattern-template-method"];
      assert.deepEqual(data.questions.slice(5, 18).map(q => q.slug), patternSlugs);
      assert.equal(new Set(patternSlugs).size, 13);
      assert.equal(filterQuestions(data.questions, 'all', 'Abstract Factory').length, 1);
      assert.match(data.questions.find(q => q.slug === 'pattern-singleton').content, /进程.*类加载器.*容器作用域/);
      assert.match(data.questions.find(q => q.slug === 'pattern-observer').content, /不保证可靠投递/);
    }
    for (const host of ['algs4.cs.princeton.edu', 'ocw.mit.edu', 'cses.fi', 'www.informit.com', 'www.unicode.org', 'blog.cleancoder.com']) {
      const broken = structuredClone(data);
      const url = `https://${host}.evil.example/`;
      broken.questions[0].source = url;
      broken.questions[0].references = [{ title: '伪造来源', url }];
      assert.throws(() => validateDataset(broken, count));
    }
  });
}

test('系统设计保留20道场景题，按指定双来源补全40道纯问题', async () => {
  const data = JSON.parse(await readFile(new URL('../public/data/system-design.json', import.meta.url), 'utf8'));
  assert.equal(validateDataset(data, 60), true);
  assert.equal(new Set(data.questions.map(q => q.id)).size, 60);
  assert.equal(new Set(data.questions.map(q => q.title)).size, 60);
  assert.deepEqual(data.groups, [{"name":"基础服务","count":5},{"name":"交易系统","count":5},{"name":"内容与互动","count":5},{"name":"数据与协作","count":5},{"name":"设计基础 · 方法与扩展","count":5},{"name":"流量设计 · 接口与分发","count":5},{"name":"数据设计 · 存储与扩容","count":5},{"name":"可靠性设计 · 一致性与事件","count":5},{"name":"分布式机制 · 路由与故障","count":5},{"name":"基础设施 · 完整系统设计","count":5},{"name":"空间与检索 · 场景设计","count":5},{"name":"业务系统 · 交易与内容","count":5}]);
  const original = data.questions.slice(0, 20);
  assert.deepEqual(original.map(q => q.slug), ["url-shortener","activation-code-service","api-rate-limiter","distributed-cache","job-scheduler","flash-sale-platform","seat-reservation","order-platform","payment-integration","subscription-entitlements","social-feed","instant-messaging","notification-hub","file-storage-sharing","video-on-demand","nearby-drivers","sales-leaderboard","content-search","analytics-alerting","collaborative-documents"]);
  assert.ok(original.every(q => q.format === undefined && q.answerTemplate.includes('容量估算')));
  assert.equal(new Set(original.map(q => q.answerTemplate)).size, 1);
  const added = data.questions.slice(20);
  for (const [i, q] of added.entries()) {
    assert.equal(q.order, 21 + i);
    assert.equal(q.id, `D${21 + i}`);
    assert.match(q.slug, /^sd-[a-z-]+$/);
    assert.equal(q.kind, 'discussion');
    assert.equal(q.format, 'questions-only');
    assert.equal(q.answerTemplate, '');
    assert.equal(initialCode(q, 'text'), '');
    assert.match(q.content, /^(<p>[^<>]+？<\/p>)+$/);
    assert.doesNotMatch(q.content, /答案|提示|示例|参考来源|练习假设|<img/);
    assert.ok(q.references.every(ref => ref.url.startsWith('https://bytebytego.com/guides/') ||
      ref.url.startsWith('https://github.com/liquidslr/system-design-notes/blob/main/')));
  }
  assert.ok(added.some(q => q.source.startsWith('https://bytebytego.com/')));
  assert.ok(added.some(q => q.source.startsWith('https://github.com/liquidslr/')));
  for (const group of data.groups.slice(4)) {
    const pool = filterQuestions(added, 'all', group.name);
    assert.equal(pool.length, 5);
    assert.deepEqual(new Set(randomRound(pool)), new Set(pool.map(q => q.slug)));
  }
  for (const difficulty of Object.keys(DIFFICULTIES)) assert.ok(filterQuestions(added, difficulty).length > 0);
  for (const query of ['容量', 'CAP', 'SSE', 'CDC', 'Quorum', '一致性哈希', '唯一 ID', '爬虫', '联想', '地图', '消息队列', '对象存储', '文件同步', '钱包', '撮合']) {
    assert.ok(filterQuestions(added, 'all', query).length > 0, query);
  }
  assert.match(added.find(q => q.slug === 'sd-durable-kv').content, /quorum.*并不独立证明/);
  assert.match(added.find(q => q.slug === 'sd-delivery').content, /处理边界.*外部支付/);
  assert.match(added.find(q => q.slug === 'sd-global-id').content, /时钟回拨/);
  for (const url of ['https://bytebytego.com.evil.example/guides/', 'http://bytebytego.com/guides/', 'https://user:pass@bytebytego.com/guides/']) {
    const broken = structuredClone(data);
    broken.questions[20].source = url;
    broken.questions[20].references = [{ title: '不安全来源', url }];
    assert.throws(() => validateDataset(broken, 60));
  }
});

test('DevOps / SRE 保留核心工程三类36题（故障场景、系统设计、知识考点）', async () => {
  const data = JSON.parse(await readFile(new URL('../public/data/devops-sre.json', import.meta.url), 'utf8'));
  assert.deepEqual(data.groups, [
    { name: '故障场景', count: 12 }, { name: '系统设计', count: 10 }, { name: '知识考点', count: 14 },
  ]);
  assert.equal(validateDataset(data, 36), true);
  assert.equal(new Set(data.questions.map(q => q.id)).size, 36);
  assert.equal(new Set(data.questions.map(q => q.title)).size, 36);
  assert.equal(new Set(data.questions.map(q => q.answerTemplate)).size, 3);
  assert.ok(data.questions.every(q => q.format === undefined));
  assert.equal(data.questions[0].slug, 'release-errors');
  assert.equal(data.questions.at(-1).slug, 'disaster-recovery-basics');
  for (const q of data.questions.filter(q => q.category === '知识考点')) {
    assert.equal(q.knowledgePoints.length, 3);
    assert.ok(q.knowledgePoints.every(point => q.content.includes(point)));
  }
  for (const difficulty of Object.keys(DIFFICULTIES)) assert.ok(filterQuestions(data.questions, difficulty).length > 0);
  assert.equal(filterQuestions(data.questions, 'all', '知识考点').length, 14);
  assert.ok(filterQuestions(data.questions, 'all', 'Terraform').length > 0);
  const unsafe = structuredClone(data);
  unsafe.questions[0].references[0].url = 'https://kubernetes.io.evil.example/';
  unsafe.questions[0].source = unsafe.questions[0].references[0].url;
  assert.throws(() => validateDataset(unsafe, 36));
});

test('所有非算法讨论题册均具备面试自检清单与高频重点标记', async () => {
  for (const bank of BANKS.filter(b => b.kind === 'discussion')) {
    const data = JSON.parse(await readFile(new URL(`../public/data/${bank.file}`, import.meta.url), 'utf8'));
    assert.equal(validateDataset(data, bank.count), true, bank.id);
    assert.ok(data.questions.every(q => q.checklist && q.checklist.focus.length >= 2 && q.checklist.followUps.length >= 1 && q.checklist.pitfalls.length >= 1), bank.id);
    assert.ok(data.questions.filter(q => q.interviewFocus).length >= 10, bank.id);
  }
});

test('场景实战扩充至36题，原20题顺序与slug不变，新增16道高频场景题完整', async () => {
  const data = JSON.parse(await readFile(new URL('../public/data/scenarios.json', import.meta.url), 'utf8'));
  assert.equal(validateDataset(data, 36), true);
  assert.equal(data.questions.length, 36);
  assert.equal(data.questions[0].id, 'S01');
  assert.equal(data.questions[19].id, 'S20');
  assert.equal(data.questions[20].id, 'S21');
  assert.equal(data.questions[35].id, 'S36');
  assert.equal(new Set(data.questions.map(q => q.slug)).size, 36);
});

for (const [bankId, prefix, expectedGroups, sampleQueries] of [
  [
    'frontend-engineering',
    'fe-',
    [
      { name: '浏览器原理与渲染', count: 7 },
      { name: 'JavaScript 核心机制', count: 7 },
      { name: 'TypeScript 类型系统', count: 6 },
      { name: 'React 核心原理', count: 7 },
      { name: 'Vue 与现代响应式', count: 5 },
      { name: 'Web 性能优化', count: 6 },
      { name: '前端安全与工程化', count: 6 },
      { name: '前端高频场景设计', count: 6 },
    ],
    ['Event Loop', 'Fiber', 'TypeScript', 'XSS', 'LCP', 'Vite'],
  ],
  [
    'ai-llm-engineering',
    'ai-',
    [
      { name: 'LLM 基础与推理机制', count: 6 },
      { name: 'Prompt 与上下文工程', count: 6 },
      { name: 'RAG 检索增强实战', count: 7 },
      { name: 'Agent 与 Tool Calling', count: 7 },
      { name: '推理服务与性能优化', count: 6 },
      { name: '评测、可观测性与微调', count: 6 },
      { name: '安全、合规与护栏', count: 6 },
      { name: 'AI 应用系统设计场景', count: 6 },
    ],
    ['KV Cache', 'RAG', 'MCP', 'Agent', 'PagedAttention', 'Prompt Injection'],
  ],
]) {
  test(`${bankId} 覆盖50道面试核心题，安全来源与自检清单完整`, async () => {
    const data = JSON.parse(await readFile(new URL(`../public/data/${bankId}.json`, import.meta.url), 'utf8'));
    assert.equal(validateDataset(data, 50), true);
    assert.deepEqual(data.groups, expectedGroups);
    assert.equal(new Set(data.questions.map(q => q.title)).size, 50);
    for (const q of data.questions) {
      assert.ok(q.slug.startsWith(prefix), q.slug);
      assert.equal(q.kind, 'discussion');
      assert.equal(q.format, 'questions-only');
      assert.equal(q.answerTemplate, '');
      assert.match(q.content, /^(<p>[^<>]+？<\/p>)+$/);
      assert.doesNotMatch(q.content, /答案|提示|示例|考点清单|参考来源/);
      assert.ok(q.checklist.focus.length >= 2 && q.checklist.followUps.length >= 1 && q.checklist.pitfalls.length >= 1);
    }
    for (const group of expectedGroups) {
      const pool = filterQuestions(data.questions, 'all', '', group.name);
      assert.equal(pool.length, group.count);
      for (const difficulty of Object.keys(DIFFICULTIES)) assert.ok(filterQuestions(pool, difficulty).length > 0, `${group.name}/${difficulty}`);
    }
    for (const q of sampleQueries) assert.ok(filterQuestions(data.questions, 'all', q).length > 0, q);
  });
}
