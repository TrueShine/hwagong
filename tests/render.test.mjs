import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const FIX = path.join(ROOT, 'tests/fixtures/blank');

function jpegSize(file) { // read width/height from the first SOFn marker
  const b = fs.readFileSync(file); let i = 2;
  while (i < b.length) {
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xC0 && m <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(m)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  throw new Error('no SOF marker');
}
const still = (dir, out) => execFileSync('node', ['core/render/still.mjs', dir, '0.5', '--size', '1080x1920', '--out', out], { cwd: ROOT, stdio: 'pipe' });

test('renders a 1080x1920 still', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'hw-'));
  still(FIX, out);
  const f = fs.readdirSync(out).find(n => n.endsWith('.jpg'));
  assert.ok(f, 'a jpg was written');
  assert.deepEqual(jpegSize(path.join(out, f)), { w: 1080, h: 1920 });
});

test('renders from a Korean path with spaces', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'hw-')), dir = path.join(base, '한글 폴더', '새 영상');
  fs.mkdirSync(dir, { recursive: true }); fs.copyFileSync(path.join(FIX, 'index.html'), path.join(dir, 'index.html'));
  const out = path.join(base, 'out'); still(dir, out);
  assert.ok(fs.readdirSync(out).some(n => n.endsWith('.jpg')));
});

test('no lemo names outside NOTICE', () => {
  let hits = '';
  try { hits = execFileSync('grep', ['-rniE', 'lemo|opuscar', 'core', 'package.json'], { cwd: ROOT, encoding: 'utf8' }); } catch (e) { if (e.status !== 1) throw e; }
  assert.equal(hits, '');
});
