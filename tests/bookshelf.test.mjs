import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { BANKS } from '../src/banks.js';
import { EDITIONS, circularOffset, circularDelta, projectMomentum, bookPose } from '../src/bookshelf.js';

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

test('连续环形偏移、动量投射与书籍位姿计算连续且有界', () => {
  assert.equal(circularDelta(11, 0, 12), -1);
  assert.equal(circularDelta(0, 11, 12), 1);
  assert.equal(circularDelta(0, 0.5, 12), -0.5);
  assert.equal(circularDelta(1, 0.5, 12), 0.5);
  assert.equal(projectMomentum(0), 0);
  assert.ok(projectMomentum(10) > 0 && projectMomentum(10) <= 3.5);
  assert.equal(projectMomentum(500), 3.5);
  assert.equal(projectMomentum(-500), -3.5);
  const center = bookPose(0, 260);
  assert.equal(center.x, 0);
  assert.equal(center.y, 0);
  assert.equal(center.z, 0);
  assert.equal(center.rotateY, 0);
  assert.equal(center.opacity, 1);
  assert.equal(center.visible, true);
  assert.ok(center.scale > 1);
  const side = bookPose(1, 260);
  assert.ok(side.x > 0 && side.z < 0 && side.rotateY < 0 && side.opacity === 1);
  const fading = bookPose(3.5, 260);
  assert.ok(fading.opacity > 0 && fading.opacity < 1 && fading.visible);
  const hidden = bookPose(4.2, 260);
  assert.equal(hidden.opacity, 0);
  assert.equal(hidden.visible, false);
});

test('index.html 不含内联 script 标签，兼容严格 CSP', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length >= 2);
  for (const [, attrs, body] of scripts) {
    assert.match(attrs, /\bsrc=/i);
    assert.equal(body.trim(), '');
  }
});
