import { bankById } from './banks.js';

export const DIFFICULTIES = { easy: '简单', medium: '中等', hard: '困难' };
export const STATUSES = { done: '已掌握', review: '待复习' };
export const STATUS_FILTERS = { all: '全部', todo: '未掌握', review: '待复习', done: '已掌握', draft: '有草稿' };
export const STORAGE_KEY = 'hot100-review:v1';
export const SCRATCHPAD_STORAGE_KEY = 'knowcode:scratchpad:v1';
export const LANGUAGES = {
  java: { label: 'Java', file: 'Solution.java' },
  javascript: { label: 'JavaScript', file: 'solution.js' },
  typescript: { label: 'TypeScript', file: 'solution.ts' },
  python: { label: 'Python', file: 'solution.py' },
  cpp: { label: 'C++', file: 'solution.cpp' },
  go: { label: 'Go', file: 'solution.go' },
};

export function indentedNewline(value, position) {
  const before = value.slice(0, position);
  const line = before.slice(before.lastIndexOf('\n') + 1);
  return '\n' + line.match(/^[\t ]*/)[0];
}

export function smartNewline(value, position, language = 'java') {
  const before = value.slice(0, position);
  const line = before.slice(before.lastIndexOf('\n') + 1);
  const indent = line.match(/^[\t ]*/)[0];
  const unit = indent.startsWith('\t') && !indent.includes(' ') ? '\t' : '    ';
  const trimmed = line.trimEnd();
  const opensBlock = language === 'python' ? trimmed.endsWith(':') : trimmed.endsWith('{');
  if (opensBlock) {
    const inner = indent + unit;
    if (language !== 'python' && value[position] === '}') {
      return { text: `\n${inner}\n${indent}`, cursorOffset: 1 + inner.length };
    }
    return { text: `\n${inner}`, cursorOffset: 1 + inner.length };
  }
  return { text: `\n${indent}`, cursorOffset: 1 + indent.length };
}

function lineRange(value, start, end) {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  const endProbe = end > start && value[end - 1] === '\n' ? end - 1 : end;
  const nextNl = value.indexOf('\n', endProbe);
  const lineEnd = nextNl === -1 ? value.length : nextNl;
  return { lineStart, lineEnd };
}

export function indentLines(value, start, end, outdent = false) {
  const { lineStart, lineEnd } = lineRange(value, start, end);
  const block = value.slice(lineStart, lineEnd);
  const lines = block.split('\n');
  let firstDelta = 0;
  let totalDelta = 0;
  const updated = lines.map((line, idx) => {
    if (!outdent) {
      if (lines.length > 1 && line === '') return line;
      if (idx === 0) firstDelta = 4;
      totalDelta += 4;
      return `    ${line}`;
    }
    let removed = 0;
    if (line.startsWith('\t')) removed = 1;
    else {
      const m = line.match(/^ {1,4}/);
      if (m) removed = m[0].length;
    }
    if (idx === 0) firstDelta = -removed;
    totalDelta -= removed;
    return line.slice(removed);
  });
  const text = updated.join('\n');
  const nextStart = Math.max(lineStart, start + firstDelta);
  const nextEnd = Math.max(nextStart, end + totalDelta);
  return { text, replaceStart: lineStart, replaceEnd: lineEnd, nextStart, nextEnd, changed: text !== block };
}

export function toggleLineComment(value, start, end, language = 'java') {
  const token = language === 'python' ? '#' : '//';
  const { lineStart, lineEnd } = lineRange(value, start, end);
  const block = value.slice(lineStart, lineEnd);
  const lines = block.split('\n');
  const nonEmpty = lines.filter(line => line.trim().length > 0);
  const targetLines = nonEmpty.length ? nonEmpty : lines;
  const allCommented = targetLines.every(line => line.trimStart().startsWith(token));
  let firstDelta = 0;
  let totalDelta = 0;
  let updated;
  if (allCommented) {
    updated = lines.map((line, idx) => {
      if (nonEmpty.length && !line.trim()) return line;
      const lead = line.match(/^[\t ]*/)[0];
      const rest = line.slice(lead.length);
      const cut = rest.startsWith(`${token} `) ? token.length + 1 : rest.startsWith(token) ? token.length : 0;
      if (idx === 0) firstDelta = -cut;
      totalDelta -= cut;
      return lead + rest.slice(cut);
    });
  } else {
    const minIndent = nonEmpty.length
      ? Math.min(...nonEmpty.map(line => line.match(/^[\t ]*/)[0].length))
      : 0;
    const prefix = `${token} `;
    updated = lines.map((line, idx) => {
      if (nonEmpty.length && !line.trim()) return line;
      if (idx === 0) firstDelta = prefix.length;
      totalDelta += prefix.length;
      return line.slice(0, minIndent) + prefix + line.slice(minIndent);
    });
  }
  const text = updated.join('\n');
  const nextStart = Math.max(lineStart, start + firstDelta);
  const nextEnd = start === end ? nextStart : Math.max(nextStart, end + totalDelta);
  return { text, replaceStart: lineStart, replaceEnd: lineEnd, nextStart, nextEnd };
}

// Keep the original Java keys so existing drafts need no migration.
export function draftKey(slug, language) {
  return language === 'java' ? slug : `${slug}:${language}`;
}

export function initialCode(question, language) {
  if (question.kind === 'discussion') return question.answerTemplate;
  return language === 'java' ? question.java : '';
}

export function isReferenceURL(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password &&
      ['github.com', 'www.nowcoder.com', 'leetcode.cn', 'leetcode.com',
        'sre.google', 'kubernetes.io', 'docs.kernel.org', 'cdn.kernel.org',
        'docs.openssl.org', 'docs.github.com', 'opengitops.dev',
        'developer.hashicorp.com', 'prometheus.io', 'opentelemetry.io',
        'docs.aws.amazon.com', 'www.postgresql.org', 'dev.mysql.com',
        'redis.io', 'www.elastic.co', 'kafka.apache.org', 'man7.org',
        'www.gnu.org', 'www.rfc-editor.org', 'datatracker.ietf.org', 'curl.se',
        'docs.oracle.com', 'docs.python.org', 'go.dev', 'pkg.go.dev',
        'docs.spring.io', 'docs.djangoproject.com', 'fastapi.tiangolo.com', 'gin-gonic.com',
        'git-scm.com', 'docs.docker.com', 'maven.apache.org', 'docs.astral.sh', 'help.eclipse.org',
        'algs4.cs.princeton.edu', 'ocw.mit.edu', 'cses.fi', 'www.informit.com',
        'www.unicode.org', 'blog.cleancoder.com', 'bytebytego.com',
        'developer.mozilla.org', 'react.dev', 'vuejs.org', 'www.typescriptlang.org',
        'web.dev', 'vite.dev', 'webpack.js.org', 'tc39.es', 'html.spec.whatwg.org', 'v8.dev',
        'platform.openai.com', 'docs.anthropic.com', 'ai.google.dev', 'huggingface.co',
        'modelcontextprotocol.io', 'docs.vllm.ai', 'arxiv.org', 'owasp.org', 'genai.owasp.org'].includes(url.hostname);
  } catch { return false; }
}

export function parsePracticeRoute(hash) {
  const [pathname, query = ''] = hash.replace(/^#\/?/, '').split('?');
  if (pathname === 'editor') return { bank: null, mode: 'editor' };
  const parts = pathname.split('/');
  const bank = bankById(parts[0]) ? parts.shift() : null;
  const [mode, slug] = parts;
  if (!['ordered', 'random'].includes(mode)) return { bank, mode: null };
  const params = new URLSearchParams(query);
  const difficulty = params.get('difficulty');
  return { bank: bank || 'hot100', mode, slug: slug || null,
    difficulty: Object.hasOwn(DIFFICULTIES, difficulty) ? difficulty : 'all',
    category: mode === 'random' ? (params.get('category') || 'all') : 'all' };
}

export function practiceHash(mode, slug, difficulty = 'all', bank = 'hot100', category = 'all') {
  const params = new URLSearchParams({ difficulty });
  if (category !== 'all') params.set('category', category);
  return `#/${bank}/${mode}/${slug}${mode === 'random' ? `?${params}` : ''}`;
}

export function validateDataset(data, count = 100) {
  if (data?.version !== 1 || data.questions?.length !== count) throw new Error(`题库需要完整的 ${count} 道题。`);
  if (new Set(data.questions.map(q => q.slug)).size !== count) throw new Error('题库包含重复题目。');
  data.questions.forEach((q, i) => {
    const questionsOnly = q.format === 'questions-only';
    if (q.hot100 !== undefined && typeof q.hot100 !== 'boolean') throw new Error('HOT 100 标记必须为布尔值。');
    if (q.interviewFocus !== undefined && (typeof q.interviewFocus !== 'string' || !q.interviewFocus.trim())) {
      throw new Error('面试重点标记缺少有效说明。');
    }
    if (q.checklist !== undefined) {
      const validList = (list, min) => Array.isArray(list) && list.length >= min && list.every(item => typeof item === 'string' && item.trim().length > 0);
      if (!q.checklist || typeof q.checklist !== 'object' || Array.isArray(q.checklist) ||
          !validList(q.checklist.focus, 2) || !validList(q.checklist.followUps, 1) || !validList(q.checklist.pitfalls, 1)) {
        throw new Error('面试自检清单不完整。');
      }
    }
    if (q.review !== undefined && (typeof q.review !== 'string' || !q.review.trim() ||
        typeof q.technique !== 'string' || !q.technique.trim())) throw new Error('速通笔记或题型不完整。');
    if ((q.format !== undefined && !questionsOnly) || (questionsOnly && q.kind !== 'discussion')) throw new Error('题目格式无效。');
    if (q.order !== i + 1 || !q.title || !q.id || !q.category || !DIFFICULTIES[q.difficulty] || !Array.isArray(q.tags) ||
        typeof q.content !== 'string' || !q.content.trim() || !(questionsOnly ? q.content.includes('？') : q.content.includes('示例'))) {
      throw new Error(`第 ${i + 1} 道题数据不完整。`);
    }
    if (q.kind === 'discussion') {
      if (typeof q.answerTemplate !== 'string' || (questionsOnly ? q.answerTemplate !== '' : !q.answerTemplate.trim()) || !q.references?.length ||
          !q.references.every(ref => ref.title && isReferenceURL(ref.url)) ||
          !q.references.some(ref => ref.url === q.source)) throw new Error('讨论题的作答模板或来源不完整。');
    } else {
      if ((q.kind && q.kind !== 'algorithm') || !q.java) throw new Error('算法题模板不完整。');
      if (q.contentOrigin === 'original-exercise') {
        if (!q.references?.length || !q.references.every(ref => ref.title && isReferenceURL(ref.url)) ||
            !q.references.some(ref => ref.url === q.source)) throw new Error('自编题的参考来源不完整。');
      } else if (!/^https:\/\/leetcode\.cn\/problems\/[a-z0-9-]+\/description\/$/.test(q.source)) throw new Error('题目来源地址无效。');
    }
  });
  if (data.groups.reduce((sum, g) => sum + g.count, 0) !== count) throw new Error('分类数量不正确。');
  return true;
}

export function questionHasDraft(saved, slug) {
  if (!saved?.drafts || !slug) return false;
  if (Object.hasOwn(saved.drafts, slug)) return true;
  const prefix = `${slug}:`;
  return Object.keys(saved.drafts).some(key => key.startsWith(prefix));
}

export function summarizeProgress(saved, total = 0) {
  const statuses = saved?.statuses || {};
  let done = 0;
  let review = 0;
  for (const value of Object.values(statuses)) {
    if (value === 'done') done++;
    else if (value === 'review') review++;
  }
  const draftSlugs = new Set();
  for (const key of Object.keys(saved?.drafts || {})) {
    const slug = key.split(':')[0];
    if (slug) draftSlugs.add(slug);
  }
  return { done, review, drafted: draftSlugs.size, total };
}

export function filterQuestions(questions, difficulty = 'all', query = '', category = 'all', statusFilter = 'all', saved = null) {
  const text = query.trim().toLowerCase();
  return questions.filter(q => {
    if (difficulty !== 'all' && q.difficulty !== difficulty) return false;
    if (category !== 'all' && q.category !== category) return false;
    if (statusFilter !== 'all' && saved) {
      const status = saved.statuses?.[q.slug];
      if (statusFilter === 'todo' && status === 'done') return false;
      if (statusFilter === 'review' && status !== 'review') return false;
      if (statusFilter === 'done' && status !== 'done') return false;
      if (statusFilter === 'draft' && !questionHasDraft(saved, q.slug)) return false;
    }
    return !text || `${q.id} ${q.title} ${q.englishTitle} ${q.category} ${q.technique || ''}`.toLowerCase().includes(text);
  });
}

// Sort a catalog group without changing the workbook's practice order.
export function sortByDifficulty(questions) {
  const rank = { easy: 0, medium: 1, hard: 2 };
  return [...questions].sort((a, b) => rank[a.difficulty] - rank[b.difficulty]);
}

// Fisher–Yates: one complete round with no duplicates, avoiding the current
// problem as the first draw when at least two candidates exist.
export function randomRound(questions, currentSlug, random = Math.random) {
  const slugs = questions.map(q => q.slug);
  for (let i = slugs.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [slugs[i], slugs[j]] = [slugs[j], slugs[i]];
  }
  if (slugs.length > 1 && slugs[0] === currentSlug) [slugs[0], slugs[1]] = [slugs[1], slugs[0]];
  return slugs;
}

export function normalizeSaved(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { drafts: {}, statuses: {}, current: null, language: 'java' };
  const drafts = {};
  const statuses = {};
  for (const [key, text] of Object.entries(value.drafts || {})) {
    const [slug, language, extra] = key.split(':');
    if (/^[a-z0-9-]+$/.test(slug) && extra === undefined &&
        (language === undefined || language === 'text' || Object.hasOwn(LANGUAGES, language)) && typeof text === 'string') drafts[key] = text;
  }
  for (const [slug, status] of Object.entries(value.statuses || {})) {
    if (/^[a-z0-9-]+$/.test(slug) && ['review', 'done'].includes(status)) statuses[slug] = status;
  }
  return { drafts, statuses, current: typeof value.current === 'string' ? value.current : null,
    language: Object.hasOwn(LANGUAGES, value.language) ? value.language : 'java' };
}
