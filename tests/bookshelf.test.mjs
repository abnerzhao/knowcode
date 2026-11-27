import test from 'node:test';
import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import { BANKS } from '../src/banks.js';
import { EDITIONS, circularOffset } from '../src/bookshelf.js';

test('书架为每本习题册提供封面、描述与本地图片', async () => {
  assert.equal(EDITIONS.length, BANKS.length);
  assert.equal(new Set(EDITIONS.map(edition => edition[2])).size, BANKS.length);
  for (const [label, description, art, color, ink] of EDITIONS) {
    assert.ok(label && description);
    assert.match(color, /^#[0-9a-f]{6}$/);
    assert.ok(['light', 'dark'].includes(ink));
    const file = await stat(new URL(`../public/covers/${art}.jpg`, import.meta.url));
    assert.ok(file.size > 0 && file.size < 250_000);
  }
});

test('首尾循环时仅一册居中，所有偏移唯一且左右距离有界', () => {
  for (const count of [1, 2, 5, BANKS.length]) {
    for (let active = 0; active < count; active++) {
      const offsets = Array.from({ length: count }, (_, index) => circularOffset(index, active, count));
      assert.equal(offsets[active], 0);
      assert.equal(new Set(offsets).size, count);
      assert.ok(offsets.every(value => Math.abs(value) <= Math.floor(count / 2)));
    }
  }
  assert.equal(circularOffset(11, 0, 12), -1);
  assert.equal(circularOffset(0, 11, 12), 1);
});
