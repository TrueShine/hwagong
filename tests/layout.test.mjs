import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fit } from '../core/layout.js';
import { SAFE } from '../core/brush.js';

test('fit: the 1080x1920 design is the canvas at 1080x1920 and half of it at 540x960', () => {
  const a = fit({ W: 1080, H: 1920 }), b = fit({ W: 540, H: 960 });
  assert.equal(a.k, 1); assert.deepEqual(a.at(540, 320), [540, 320]);
  assert.equal(b.k, .5); assert.deepEqual(b.at(540, 320), [270, 160]); assert.equal(b.len(120), 60);
  assert.deepEqual(b.box(100, 200, 980, 400), { x0: 50, y0: 100, x1: 490, y1: 200 });
});

test('fit: other frames contain the design and centre it', () => {
  const tall = fit({ W: 1080, H: 2340 });   // a taller phone: same width, room above and below
  assert.equal(tall.k, 1); assert.deepEqual(tall.at(0, 0), [0, 210]);
  const wide = fit({ W: 1920, H: 1080 });   // 16:9: the whole design fits the height, centred, room left and right
  assert.equal(wide.k, 1080 / 1920); assert.deepEqual(wide.at(0, 0), [(1920 - 1080 * wide.k) / 2, 0]);
  const [x1, y1] = wide.at(1080, 1920); assert.ok(x1 <= 1920 && y1 <= 1080);
});

test('fit: what is inside the design safe area stays inside the safe area of any vertical frame', () => {
  for (const [W, H] of [[1080, 1920], [540, 960], [1080, 1350], [1080, 2340], [720, 1280]]) {
    const L = fit({ W, H }), b = L.box(0, 0, 1080 * (1 - SAFE.right), 1920 * (1 - SAFE.bottom));
    assert.ok(b.x1 <= W * (1 - SAFE.right) + 1e-9 && b.y1 <= H * (1 - SAFE.bottom) + 1e-9, `${W}x${H}: ${JSON.stringify(b)}`);
  }
});
