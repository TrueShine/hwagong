import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { shade, spline, strokePoly, ell, wrapLines, SAFE } from '../core/brush.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const FIX = path.join(ROOT, 'tests/fixtures/brush-page');

test('shade mixes toward black or white and returns hex', () => {
  assert.equal(shade('#ffffff', -1), '#000000');
  assert.equal(shade('rgb(255,0,0)', 0), '#ff0000');
  assert.equal(shade('#000000', 1), '#ffffff');
});
test('spline and strokePoly sizes', () => {
  const pts = [[0, 0], [100, 0], [100, 100], [0, 100]];
  assert.equal(spline(pts, true, 10).length, 40);
  const P = spline(pts, false, 10);
  assert.equal(strokePoly(P, 8).length, 2 * P.length);
  assert.equal(ell(0, 0, 10, 10, 14).length, 14);
});
test('wrapLines breaks Korean at spaces', () => {
  assert.deepEqual(wrapLines('떡 하나 주면 안 잡아먹지~'), ['떡 하나 주면 안 잡아먹지~']);
  assert.equal(wrapLines('하나 둘 셋 넷 다섯 여섯 일곱 여덟 아홉 열 열하나 열둘 열셋 열넷 열다섯 열여섯').length, 3);
  assert.ok(wrapLines('가나다라마바사아자차카타파하가나다라마바사').every(l => l.length <= 18));
});
test('safe area for vertical video', () => { assert.equal(SAFE.bottom, .2); assert.equal(SAFE.right, .12); });

const still = (size, out, q) => execFileSync('node', ['core/render/still.mjs', FIX, '0.5', '--size', size, '--out', out, ...(q ? ['--q', q] : [])], { cwd: ROOT, stdio: 'pipe' });
const jpg = dir => fs.readFileSync(path.join(dir, fs.readdirSync(dir).find(n => n.endsWith('.jpg'))));

test('page checks pass in vertical and landscape', () => {
  const a = fs.mkdtempSync(path.join(os.tmpdir(), 'hwb-')), b = fs.mkdtempSync(path.join(os.tmpdir(), 'hwb-'));
  still('1080x1920', a); still('1920x1080', b, 'size=1920x1080');
  const c = fs.mkdtempSync(path.join(os.tmpdir(), 'hwb-')); still('720x1280', c);
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'hwb-')); still('1080x1080', d);
});
test('rendering is deterministic', () => {
  const a = fs.mkdtempSync(path.join(os.tmpdir(), 'hwb-')), b = fs.mkdtempSync(path.join(os.tmpdir(), 'hwb-'));
  still('1080x1920', a); still('1080x1920', b);
  assert.ok(jpg(a).equals(jpg(b)));
});
