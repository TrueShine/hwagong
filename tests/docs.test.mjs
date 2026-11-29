import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const DOCS = ['AGENTS.md', 'DIRECTOR.md', 'TECHNIQUE.md', 'core/README.md', 'README.md', 'styles/README.md'];
const LEMO = path.join(os.homedir(), 'lemo-opuscar');

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.venv', 'docs', '.superpowers'].includes(e.name)) continue;
    const p = path.join(dir, e.name); e.isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
}
const norm = l => l.replace(/^[\s>#*|`-]+/, '').replace(/[`*|]/g, '').replace(/\s+/g, ' ').trim();

test('the guides exist', () => { for (const d of DOCS) assert.ok(fs.existsSync(path.join(ROOT, d)), d); });

test('no line is taken from the Lemo-Opuscar docs', { skip: !fs.existsSync(LEMO) && 'no local Lemo checkout' }, () => {
  const theirs = new Set(walk(LEMO).filter(f => f.endsWith('.md')).flatMap(f => fs.readFileSync(f, 'utf8').split('\n').map(norm)).filter(l => l.length >= 30));
  const ours = walk(ROOT).filter(f => f.endsWith('.md'));
  const hits = ours.flatMap(f => fs.readFileSync(f, 'utf8').split('\n').map(norm).filter(l => l.length >= 30 && theirs.has(l)).map(l => `${path.relative(ROOT, f)}: ${l}`));
  assert.deepEqual(hits, []);
});

test('no lemo names outside NOTICE', () => {
  const hits = walk(ROOT).filter(f => !f.endsWith('NOTICE') && !f.includes('/tests/') && /\.(md|js|mjs|py|sh|json)$/.test(f))
    .filter(f => /lemo|opuscar/i.test(fs.readFileSync(f, 'utf8'))).map(f => path.relative(ROOT, f));
  assert.deepEqual(hits, []);
});

test('DIRECTOR.md carries the shorts, delivery and map rules', () => {
  const d = fs.readFileSync(path.join(ROOT, 'DIRECTOR.md'), 'utf8');
  for (const k of ['YOUTUBE.md', '독도', '동해', '20%', '12%', '1.8']) assert.ok(d.includes(k), k);
});

test('every folder with fonts carries the OFL licence', () => {
  // tracked fonts only: a build may leave scratch fonts in a git-ignored out/ folder
  const tracked = execFileSync('git', ['ls-files', '*.woff2'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean).map(f => path.join(ROOT, f));
  const dirs = [...new Set(tracked.map(f => path.dirname(f)))];
  assert.ok(dirs.length > 0);
  for (const d of dirs) assert.ok(fs.existsSync(path.join(d, 'OFL.txt')), path.relative(ROOT, d));
  assert.match(fs.readFileSync(path.join(ROOT, 'NOTICE'), 'utf8'), /SIL Open Font License/);
});

test('no personal paths or names in the repository', () => {
  const all = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(f => f && !f.endsWith('.woff2') && !f.endsWith('.jpg') && f !== 'tests/docs.test.mjs');
  const hits = all.filter(f => fs.existsSync(path.join(ROOT, f)) && /\/Users\/[a-z]/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  assert.deepEqual(hits, []);
});
