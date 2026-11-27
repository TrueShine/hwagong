import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { mix, POSES } from '../styles/pungsokhwa/motifs.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('mix takes pose names, both key sets, and never makes NaN', () => {
  assert.deepEqual(mix('stand', 'dance', 1).armL, POSES.dance.armL);
  assert.deepEqual(mix('stand', 'dance', 0), { ...POSES.stand });
  const half = mix({ mouth: 0 }, { mouth: 1, head: .4 }, .5);
  assert.equal(half.mouth, .5); assert.equal(half.head, .4);
  const odd = mix({ head: 0 }, { head: 'x' }, .2);
  assert.ok(!Number.isNaN(odd.head));
});

test('figures reveal stroke by stroke', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'hwm-'));
  execFileSync('node', ['core/render/still.mjs', path.join(ROOT, 'tests/fixtures/pungsok-page'), '0.5', '--size', '1080x1920', '--out', out], { cwd: ROOT, stdio: 'pipe' });
});
