import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const check = (size, q = '') => {
  const r = spawnSync('node', ['core/render/readcheck.mjs', 'tests/fixtures/readcheck-page', '--size', size, '--step', '0.1', ...(q ? ['--q', q] : [])], { cwd: ROOT, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
};

test('readcheck: boxes in the safe area that only touch, and pass: true boxes, pass', () => {
  for (const size of ['1080x1920', '540x960', '1920x1080']) { const r = check(size); assert.equal(r.code, 0, size + '\n' + r.out); }
});

test('readcheck: a box in the bottom 20% of a vertical frame fails, naming id, time and box', () => {
  const r = check('1080x1920', 'case=bottom');
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /BAD low .*at 0\.00s.*Shorts UI.*\[108, 1440, 432, 1632\]/);
});

test('readcheck: a box in the right 12% of a vertical frame fails', () => {
  const r = check('1080x1920', 'case=right');
  assert.equal(r.code, 1, r.out); assert.match(r.out, /BAD edge .*Shorts UI/);
});

test('readcheck: the right 12% is only the button column, in the lower half: a title at the top may reach the edge', () => {
  const r = check('1080x1920', 'case=topright'); assert.equal(r.code, 0, r.out);
});

test('readcheck: a box on its way in from outside the frame is judged where it lands', () => {
  const r = check('1080x1920', 'case=flyin'); assert.equal(r.code, 0, r.out);
});

test('readcheck: a word that passes over the UI for less than half a second as it lands is judged where it settles', () => {
  const r = check('1080x1920', 'case=slam'); assert.equal(r.code, 0, r.out);
});

test('readcheck: a horizontal frame has no Shorts UI to avoid', () => {
  assert.equal(check('1920x1080', 'case=bottom').code, 0);
});

test('readcheck: two boxes on screen at once that overlap fail', () => {
  const r = check('1080x1920', 'case=overlap');
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /BAD ok × b .*at 0\.00s.*overlap.*\[108, 192, 540, 384\].*\[324, 288, 486, 480\]/);
});
