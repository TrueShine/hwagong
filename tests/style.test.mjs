import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const S = path.join(ROOT, 'styles/minhwa');
const KEYS = ['paper', 'ink', 'red', 'dred', 'blue', 'indigo', 'yellow', 'ochre', 'white', 'green', 'dgreen', 'pink', 'lpink', 'brown', 'skin', 'beige', 'grey'];

test('style.json palette and motifs PALETTE agree', async () => {
  const j = JSON.parse(fs.readFileSync(path.join(S, 'style.json'), 'utf8'));
  assert.equal(j.slug, 'minhwa'); assert.equal(j.size, '1080x1920'); assert.equal(j.fps, 24);
  assert.deepEqual(Object.keys(j.palette).sort(), [...KEYS].sort());
  const { PALETTE } = await import(path.join(S, 'motifs.js'));
  assert.deepEqual(PALETTE, j.palette);
});

test('STYLE.md has its ten sections', () => {
  const md = fs.readFileSync(path.join(S, 'STYLE.md'), 'utf8');
  for (let i = 1; i <= 10; i++) assert.match(md, new RegExp(`^## ${i}\\. `, 'm'), `section ${i}`);
});

test('style frames render', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'hws-'));
  execFileSync('node', ['core/render/still.mjs', path.join(S, 'frames'), '0.5', '1.5', '2.5', '--size', '1080x1920', '--out', out], { cwd: ROOT, stdio: 'pipe' });
  assert.equal(fs.readdirSync(out).filter(n => n.endsWith('.jpg')).length, 3);
});
