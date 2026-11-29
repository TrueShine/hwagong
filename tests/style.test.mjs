import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

// every style folder with a style.json is checked; a new style needs no entry here
const SLUGS = fs.readdirSync(path.join(ROOT, 'styles')).filter(s => fs.existsSync(path.join(ROOT, 'styles', s, 'style.json'))).sort();
test('styles are found', () => assert.ok(SLUGS.length >= 5, SLUGS.join()));
for (const slug of SLUGS) {
  const S = path.join(ROOT, 'styles', slug);

  test(`${slug}: style.json and motifs PALETTE agree`, async () => {
    const j = JSON.parse(fs.readFileSync(path.join(S, 'style.json'), 'utf8'));
    assert.equal(j.slug, slug); assert.equal(j.size, '1080x1920'); assert.equal(j.fps, 24);
    assert.ok(Object.keys(j.palette).length >= 10);
    const { PALETTE } = await import(path.join(S, 'motifs.js'));
    assert.deepEqual(PALETTE, j.palette);
  });

  test(`${slug}: STYLE.md has its ten sections`, () => {
    const md = fs.readFileSync(path.join(S, 'STYLE.md'), 'utf8');
    for (let i = 1; i <= 10; i++) assert.match(md, new RegExp(`^## ${i}\\. `, 'm'), `section ${i}`);
  });

  test(`${slug}: frames read their subtitles from lines.json`, () => {
    const lines = path.join(S, 'frames', 'lines.json'); if (!fs.existsSync(lines)) return;
    const html = fs.readFileSync(path.join(S, 'frames', 'index.html'), 'utf8');
    const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');   // any style's subtitle call (P.subtitle, cobaltSubtitle(P, …)) given the line's text literally
    for (const l of JSON.parse(fs.readFileSync(lines, 'utf8'))) assert.ok(!new RegExp(`[sS]ubtitle\\(\\s*(?:P\\s*,\\s*)?['"\`]${esc(l.text)}`).test(html), `hard-coded subtitle (read it from lines.json): ${l.text}`);
  });

  test(`${slug}: style frames render`, () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'hws-'));
    execFileSync('node', ['core/render/still.mjs', path.join(S, 'frames'), '0.5', '1.5', '2.5', '--size', '1080x1920', '--out', out], { cwd: ROOT, stdio: 'pipe' });
    assert.equal(fs.readdirSync(out).filter(n => n.endsWith('.jpg')).length, 3);
  });
}
