import assert from 'node:assert/strict';
import { LANGUAGES, SCRATCHPAD_STORAGE_KEY, draftKey } from '../src/core.js';

export async function checkScratchpad(browser, screenshots) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  const errors = [], bankRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (request.url().includes('/data/')) bankRequests.push(request.url()); });
  const editor = page.locator('#code-editor');
  const language = page.locator('#code-language');
  const fullscreen = page.locator('#toggle-editor-fullscreen');
  const ready = () => page.locator('#workspace').waitFor({ state: 'visible' });
  const stored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SCRATCHPAD_STORAGE_KEY);
  try {
    await page.goto('http://127.0.0.1:4173/');
    assert.equal(await page.locator('#open-scratchpad').textContent(), '');
    assert.equal(await page.locator('#open-scratchpad').getAttribute('title'), '点击使用临时代码编辑器');
    assert.equal(await page.locator('#open-scratchpad').getAttribute('aria-label'), '打开临时代码编辑器');
    await page.locator('#open-scratchpad').click();
    await ready();
    assert.equal(await page.title(), '临时代码 · 一题一会');
    assert.equal(await editor.inputValue(), '');
    for (const selector of ['.sidebar', '.problem-panel', '.navigation-bar', '.mobile-tabs', '#back-to-modes', '#verify-link', '#random-controls']) {
      assert.equal(await page.locator(selector).isVisible(), false, selector);
    }
    assert.equal(await editor.isVisible(), true);
    // Reuse editor behavior in every language, with isolated per-language drafts.
    for (const name of Object.keys(LANGUAGES)) {
      await language.selectOption(name);
      assert.equal(await editor.inputValue(), '');
      await editor.fill('    return 1;');
      await editor.press('End');
      await editor.press('Enter');
      assert.equal(await editor.inputValue(), '    return 1;\n    ');
      await editor.press('Tab');
      assert.equal(await editor.inputValue(), '    return 1;\n        ');
      await editor.fill(`// ${name} draft`);
      await editor.press('Control+s');
      assert.equal((await stored()).drafts[draftKey('scratchpad', name)], `// ${name} draft`);
      assert.equal(await page.locator('#format-code').isDisabled(), !['java', 'javascript', 'typescript'].includes(name));
    }
    for (const name of Object.keys(LANGUAGES)) {
      await language.selectOption(name);
      assert.equal(await editor.inputValue(), `// ${name} draft`);
    }
    for (const [name, source] of [
      ['java', 'class Main{int sum(int a,int b){return a+b;}}'],
      ['javascript', 'function sum(a,b){return a+b}'],
      ['typescript', 'function sum(a:number,b:number){return a+b}'],
    ]) {
      await language.selectOption(name);
      await editor.fill(source);
      await page.locator('#format-code').click();
      await page.waitForFunction(() => !document.getElementById('format-code').disabled);
      assert.match(await editor.inputValue(), /return a \+ b;/);
      assert.ok(await page.locator('#highlight-content span').count() > 0);
      await editor.press('ControlOrMeta+z');
      assert.equal(await editor.inputValue(), source);
    }
    await language.selectOption('python');
    await editor.fill('print("temporary")');
    await page.locator('#copy-code').click();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'print("temporary")');
    await page.locator('#editor-theme').selectOption('dark');
    await fullscreen.click();
    assert.equal(await fullscreen.getAttribute('aria-pressed'), 'true');
    await page.locator('#reset-code').click();
    await page.keyboard.press('Escape');
    assert.equal(await fullscreen.getAttribute('aria-pressed'), 'true');
    assert.equal(await editor.inputValue(), 'print("temporary")');
    await page.keyboard.press('Escape');
    assert.equal(await fullscreen.getAttribute('aria-pressed'), 'false');
    await page.locator('#reset-code').click();
    await page.locator('#reset-confirm').click();
    await page.locator('#reset-dialog').waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.getElementById('code-editor').value === '');
    assert.equal(await editor.inputValue(), '');
    assert.equal((await stored()).drafts.scratchpad, 'class Main{int sum(int a,int b){return a+b;}}');
    await editor.fill('print("saved before leaving")');
    await page.locator('#practice-bookshelf').click();
    await page.locator('#bank-picker').waitFor({ state: 'visible' });
    await page.goBack();
    await ready();
    assert.equal(await editor.inputValue(), 'print("saved before leaving")');
    await page.reload();
    await ready();
    assert.equal(await language.inputValue(), 'python');
    assert.equal(await editor.inputValue(), 'print("saved before leaving")');
    assert.equal(await page.locator('#editor-theme').inputValue(), 'dark');
    assert.deepEqual(bankRequests, []);
    assert.equal(await page.evaluate(() => localStorage.getItem('hot100-review:v1')), null);
    // Same-bank and discussion-book round trips must not replace either draft store.
    for (const [hash, name, draft] of [
      ['#/hot100/ordered/two-sum', 'java', '// question draft'],
      ['#/os-network/ordered/os-process-thread', null, '讨论题思路'],
    ]) {
      await page.evaluate(hash => { location.hash = hash; }, hash);
      await page.waitForFunction(() => !document.getElementById('workspace').classList.contains('editor-workspace') && !document.getElementById('workspace').hidden);
      if (name) assert.equal(await language.inputValue(), name);
      await editor.fill(draft);
      await page.locator('#practice-bookshelf').click();
      await page.locator('#open-scratchpad').click();
      await ready();
      assert.equal(await language.inputValue(), 'python');
      assert.equal(await editor.inputValue(), 'print("saved before leaving")');
      await page.evaluate(hash => { location.hash = hash; }, hash);
      await page.waitForFunction(() => !document.getElementById('workspace').classList.contains('editor-workspace') && !document.getElementById('workspace').hidden);
      assert.equal(await editor.inputValue(), draft);
    }
    await page.evaluate(() => { location.hash = '#/editor'; });
    await page.waitForFunction(() => document.getElementById('workspace').classList.contains('editor-workspace'));
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await editor.isVisible(), true);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.ok(await page.locator('.code-area').evaluate(el => el.clientHeight > 100));
      await fullscreen.click();
      assert.ok(await page.locator('#editor-panel').evaluate(el => Math.abs(el.getBoundingClientRect().width - innerWidth) < 1));
      await page.keyboard.press('Escape');
    }
    await page.locator('#editor-theme').selectOption('light');
    await language.selectOption('java');
    if (screenshots) {
      await page.screenshot({ path: `${screenshots}/scratchpad-desktop.png` });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await page.screenshot({ path: `${screenshots}/scratchpad-mobile.png` });
    }
    assert.deepEqual(errors, []);
  } finally { await context.close(); }

  // Unavailable storage must still allow editing, with honest save failure feedback.
  const blocked = await browser.newContext();
  try {
    await blocked.addInitScript(() => {
      Storage.prototype.getItem = Storage.prototype.setItem = () => { throw new Error('blocked'); };
    });
    const page = await blocked.newPage();
    await page.goto('http://127.0.0.1:4173/#/editor');
    await page.locator('#code-editor').fill('unsaved draft');
    await page.locator('#code-editor').press('Control+s');
    assert.match(await page.locator('#save-status').innerText(), /保存失败/);
    await page.locator('#code-language').selectOption('python');
    await page.locator('#code-language').selectOption('java');
    assert.equal(await page.locator('#code-editor').inputValue(), 'unsaved draft');
  } finally { await blocked.close(); }
}
