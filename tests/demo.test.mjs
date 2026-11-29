// Every released style's demo renders in its dubbed languages without a page error, and the same moment twice draws the same picture
// (nothing random per frame). Styles are found on their own; a style in progress ("status": "wip") is skipped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const still = (dir, q, prefix, ...ts) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'hwd-'));
  execFileSync('node', ['core/render/still.mjs', dir, ...ts, '--size', '1080x1920', '--out', out, '--prefix', prefix, ...(q ? ['--q', q] : [])], { cwd: ROOT, stdio: 'pipe' });
  return out;
};
const styles = fs.readdirSync(path.join(ROOT, 'styles')).filter(s => {
  const j = path.join(ROOT, 'styles', s, 'style.json');
  return fs.existsSync(j) && JSON.parse(fs.readFileSync(j, 'utf8')).status !== 'wip' && fs.existsSync(path.join(ROOT, 'styles', s, 'demo', 'index.html'));
}).sort();

for (const s of styles) {
  const dir = path.join(ROOT, 'styles', s, 'demo');
  for (const lang of ['th', 'de']) {
    if (!fs.existsSync(path.join(dir, 'voice', lang, 'dur.json'))) continue;   // a demo without that dub yet
    test(`${s}: the ${lang} dub renders`, () => { assert.equal(fs.readdirSync(still(dir, `lang=${lang}`, 't_', '10', '20')).length, 2); });
  }
  test(`${s}: a moment draws the same picture whatever was drawn before it`, () => {
    // a fresh page at 12.5 s, and a page that drew 20 s first: drawing state left over from an earlier frame (a module variable,
    // a cache keyed wrongly) shows up as a difference here
    const a = still(dir, '', 'a_', '12.5'), b = still(dir, '', 'b_', '20', '12.5');
    assert.ok(fs.readFileSync(path.join(a, 'a_12.5.jpg')).equals(fs.readFileSync(path.join(b, 'b_12.5.jpg'))), 't = 12.5 differs after drawing t = 20 first');
  });
}
