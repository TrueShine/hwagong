// Translated subtitles break by width at word boundaries, in scripts with and without spaces.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wrapWidth } from '../core/brush.js';

const g = { measureText: s => ({ width: [...s].length * 10 }) };   // 10 px a character

test('breaks at spaces and keeps every word', () => {
  const t = 'Give me a rice cake, and I won\'t eat you~', L = wrapWidth(g, t, 200);
  assert.ok(L.length > 1); assert.ok(L.every(l => l.length * 10 <= 200), L.join('|'));
  assert.equal(L.join(' '), t);
});

test('a line never starts with punctuation', () => {
  const L = wrapWidth(g, 'おまえたち、母さんだよ。戸を開けておくれ！', 60);
  assert.ok(L.every(l => !/^[、。！？!?,.]/.test(l)), L.join('|'));
  assert.equal(L.join(''), 'おまえたち、母さんだよ。戸を開けておくれ！');
});

test('Thai breaks between words, never inside one', () => {
  const t = 'คนตัดฟืนใจดีเก็บลูกเฮเซลนัตบนภูเขา', L = wrapWidth(g, t, 120);
  assert.ok(L.length > 1); assert.equal(L.join(''), t);
  assert.ok(L.every(l => !/^[ัิ-ฺ็-๎]/.test(l)), L.join('|'));   // no line starts with a vowel or tone mark
});

test('short text stays on one line', () => assert.deepEqual(wrapWidth(g, 'Ttuk-ttak!', 500), ['Ttuk-ttak!']));
