import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const FIX = path.join(ROOT, 'tests/fixtures/paper-page');

for (const size of ['1080x1920', '1920x1080']) {
  test(`hanji paper.js checks pass in a real page at ${size}`, () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'hwp-'));
    try { execFileSync('node', ['core/render/still.mjs', FIX, '0.5', '--size', size, '--out', out], { cwd: ROOT, stdio: 'pipe' }); }
    catch (e) { assert.fail(String(e.stderr || e.message)); }
    finally { fs.rmSync(out, { recursive: true, force: true }); }
  });
}

// the demo page itself renders (a page error such as a duplicate declaration fails still.mjs), in Korean and as a dubbed version
for (const q of ['', 'lang=ja', 'lang=th']) {
  test(`hanji demo renders across its scenes and wipes${q ? ` (?${q})` : ''}`, () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'hwd-'));
    try { execFileSync('node', ['core/render/still.mjs', path.join(ROOT, 'styles/hanji/demo'), '3', '6.0', '18', '32.4', '36.0', '41', ...(q ? ['--q', q] : []), '--size', '1080x1920', '--out', out], { cwd: ROOT, stdio: 'pipe' }); }
    catch (e) { assert.fail(String(e.stderr || e.message)); }
    finally { fs.rmSync(out, { recursive: true, force: true }); }
  });
}
