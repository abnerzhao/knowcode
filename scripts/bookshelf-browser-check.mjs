import assert from 'node:assert/strict';
import { BANKS } from '../src/banks.js';

export async function selectWorkbook(page, id) {
  await page.locator('#bank-picker').waitFor({ state: 'visible' });
  const selected = page.locator('.workbook[data-active="true"]');
  const current = BANKS.findIndex(bank => bank.id === id);
  assert.ok(current >= 0);
  const previousId = await selected.getAttribute('data-bank');
  const previous = BANKS.findIndex(bank => bank.id === previousId);
  let steps = (current - previous + BANKS.length) % BANKS.length;
  if (steps > BANKS.length / 2) steps -= BANKS.length;
  await selected.focus();
  for (let index = 0; index < Math.abs(steps); index++) {
    await page.keyboard.press(steps > 0 ? 'ArrowRight' : 'ArrowLeft');
  }
  assert.equal(await selected.getAttribute('data-bank'), id);
}

export async function openWorkbook(page, id) {
  await selectWorkbook(page, id);
  await page.locator(`[data-bank="${id}"]`).click();
}

export async function checkBookshelf(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const selected = () => page.locator('.workbook[data-active="true"]');
  const expectBank = async id => assert.equal(await selected().getAttribute('data-bank'), id);
  try {
    await page.goto('http://127.0.0.1:4173/');
    await page.locator('#bank-picker').waitFor({ state: 'visible' });
    await expectBank('hot100');
    assert.equal(await page.locator('.workbook').count(), BANKS.length);
    assert.equal(await page.locator('.workbook[tabindex="0"]').count(), 1);
    assert.equal(await page.locator('.shelf-bar, .shelf-caption, .shelf-footer, #shelf-picker').count(), 0);
    assert.equal(await page.locator(':root').evaluate(el => getComputedStyle(el).colorScheme), 'light');
    await page.locator('#site-theme-toggle').click();
    assert.equal(await page.locator(':root').evaluate(el => getComputedStyle(el).colorScheme), 'dark');
    await selected().focus();
    await page.keyboard.press('ArrowLeft');
    await expectBank('algorithm-fasttrack');
    assert.equal(await selected().evaluate(el => getComputedStyle(el).transitionDuration), '0s');
    await page.keyboard.press('ArrowRight');
    await expectBank('hot100');
    await page.keyboard.press('ArrowRight');
    await expectBank('interview150');
    await page.keyboard.press('ArrowLeft');
    await expectBank('hot100');
    // Side covers select; the centered cover opens. The route stays unchanged on selection.
    await page.locator('[data-bank="interview150"]').click();
    await expectBank('interview150');
    assert.equal(await page.locator('#bank-picker').isVisible(), true);
    await selected().click();
    await page.locator('#mode-picker').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#mode-title').textContent(), '面试经典 150');
    assert.equal(await page.locator('.mode-option').first().evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(16, 16, 16)');
    assert.equal(await page.locator('#mode-theme-slot #site-theme-toggle').count(), 1);
    await page.locator('#back-to-banks').click();
    await page.locator('#bank-picker').waitFor({ state: 'visible' });
    await expectBank('interview150');
    await selectWorkbook(page, 'hot100');
    await page.locator('#bank-options').hover();
    await page.mouse.wheel(0, 120);
    await page.waitForFunction(() => document.querySelector('.workbook[data-active=true]').dataset.bank === 'interview150');
    await expectBank('interview150');
    // Dragging across a cover never activates a workbook.
    const box = await selected().boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 140, box.y + box.height / 2, { steps: 10 });
    await page.mouse.up();
    assert.equal(await page.locator('#bank-picker').isVisible(), true);
    assert.notEqual(await selected().getAttribute('data-bank'), 'interview150');
    for (const bank of BANKS) {
      await openWorkbook(page, bank.id);
      await page.locator('#mode-picker').waitFor({ state: 'visible' });
      assert.equal(new URL(page.url()).hash, `#/${bank.id}`);
      await page.locator('#back-to-banks').click();
      await page.locator('#bank-picker').waitFor({ state: 'visible' });
      await expectBank(bank.id);
    }
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const bank of BANKS) {
        await selectWorkbook(page, bank.id);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.ok(await selected().locator('.book-title').evaluate(el => el.scrollWidth <= el.clientWidth));
        assert.ok(await selected().locator('img').evaluate(el => el.complete && el.naturalWidth > 0));
        const box = await selected().boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= width + 1);
      }
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await selected().press('ArrowRight');
    assert.equal(await selected().evaluate(el => getComputedStyle(el).transitionDuration), '0s');
    await page.locator('#open-scratchpad').click();
    await page.locator('#code-editor').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#workspace').evaluate(el => el.classList.contains('editor-workspace')), true);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
}
