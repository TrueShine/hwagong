import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const still = (dir, times, extra = []) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'hwpr-'));
  try { execFileSync('node', ['core/render/still.mjs', dir, ...times, ...extra, '--out', out], { cwd: ROOT, stdio: 'pipe' }); }
  catch (e) { assert.fail(String(e.stderr || e.message)); }
  finally { fs.rmSync(out, { recursive: true, force: true }); }
};

for (const size of ['1080x1920', '1920x1080']) test(`panhwa print.js checks pass in a real page at ${size}`, () => still(path.join(ROOT, 'tests/fixtures/print-page'), ['0.5'], ['--size', size]));
// the demo page renders through its scenes and roller wipes, in Korean and as a dubbed version
for (const q of ['', 'lang=ja', 'lang=th'])
  test(`panhwa demo renders${q ? ` (?${q})` : ''}`, () => still(path.join(ROOT, 'styles/panhwa/demo'), ['3', '9.2', '17', '25.6', '29.4', '37', '43', '47'], [...(q ? ['--q', q] : []), '--size', '1080x1920']));
