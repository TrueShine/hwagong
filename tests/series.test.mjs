import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { seriesWindows } from '../core/series.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('series windows', () => {
  assert.deepEqual(seriesWindows({ open: { seconds: 1.5 }, close: { seconds: 2 } }, 60), { open: [0, 1.5], close: [58, 60] });
  assert.deepEqual(seriesWindows({ open: {}, close: null }, 30), { open: [0, 1.5], close: null });
  assert.deepEqual(seriesWindows(null, 30), { open: null, close: null });
});

test('series marks render in a real page', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'hwsr-'));
  execFileSync('node', ['core/render/still.mjs', path.join(ROOT, 'tests/fixtures/series-page'), '0.5', '--size', '1080x1920', '--out', out], { cwd: ROOT, stdio: 'pipe' });
});
