// gold.js — geumni (gold-ink sutra copy, 금니 사경) drawing for hwagong: indigo-dyed paper with fibres, faint gold ruling lines (괘선),
// pictures drawn only in fine gold lines (금니) that can draw on stroke by stroke, a little gold wash, gold dust and a double gold border.
// Everything is seeded: the paper, the gold leaf's mottle, the dust. The gold's sheen moves only with t, so the same t draws the same frame.
import { spline, strokePoly, wrapLines, wrapWidth } from '../../core/brush.js';
import { mulberry, clamp } from '../../core/lib.js';

export const INDIGO = '#1A2150', DEEP = '#0E1330', GOLD = '#D9B65E', BRIGHT = '#F4DD8E', DARK = '#9C7A34', PALE = '#F1DFA6';
const pathOf = (S, closed = true) => { const p = new Path2D(); S.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };

// ── the two seeded textures, made once per frame size: the dyed paper, and the gold leaf (larger by PAD so a sheen shift never shows an edge)
const TEX = new Map(), PAD = 120;
function textures(W, H) {
  const key = `${W}x${H}`; if (TEX.has(key)) return TEX.get(key);
  const R = mulberry(3131), a = W * H / (1080 * 1920), m = Math.max(W, H);
  const paper = document.createElement('canvas'); paper.width = W; paper.height = H;
  const p = paper.getContext('2d'), bg = p.createRadialGradient(W / 2, H * .42, 80, W / 2, H / 2, m * .78);
  bg.addColorStop(0, '#28336E'); bg.addColorStop(.55, INDIGO); bg.addColorStop(1, DEEP); p.fillStyle = bg; p.fillRect(0, 0, W, H);
  for (let i = 0; i < 90 * a; i++) {   // uneven dye: the indigo pooled a little darker or lighter here and there
    const x = R() * W, y = R() * H, r = 60 + R() * 240, gr = p.createRadialGradient(x, y, 0, x, y, r), c = R() < .5 ? '8,10,32' : '52,64,128';
    gr.addColorStop(0, `rgba(${c},${.08 + R() * .1})`); gr.addColorStop(1, `rgba(${c},0)`); p.fillStyle = gr; p.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  p.lineCap = 'round';
  for (let i = 0; i < 2400 * a; i++) {   // paper fibres
    const x = R() * W, y = R() * H, ang = R() * 6.283, l = 8 + R() * 34, bend = (R() - .5) * 14;
    p.strokeStyle = R() < .75 ? `rgba(165,176,236,${.04 + R() * .06})` : `rgba(4,6,22,${.1 + R() * .1})`; p.lineWidth = .5 + R() * 1.1;
    p.beginPath(); p.moveTo(x, y); p.quadraticCurveTo(x + Math.cos(ang) * l / 2 + bend, y + Math.sin(ang) * l / 2 - bend, x + Math.cos(ang) * l, y + Math.sin(ang) * l); p.stroke();
  }
  const gold = document.createElement('canvas'), w = W + 2 * PAD, h = H + 2 * PAD; gold.width = w; gold.height = h;
  const q = gold.getContext('2d'), lg = q.createLinearGradient(0, 0, w, h);
  [[0, '#E9CC78'], [.3, '#C9A04A'], [.52, '#F4DD8E'], [.78, '#B8903E'], [1, '#E6C671']].forEach(([o, c]) => lg.addColorStop(o, c));
  q.fillStyle = lg; q.fillRect(0, 0, w, h);
  const leaf = ['#F7E3A0', '#D8B45C', '#B48A3A', '#FFF0C0', '#C9A04A', '#E8C66E'];
  for (let i = 0; i < 1400 * a; i++) { q.save(); q.translate(R() * w, R() * h); q.rotate(R() * 3.14); q.globalAlpha = .3 + R() * .3; q.fillStyle = leaf[i % 6]; const s = 5 + R() * 24; q.fillRect(-s / 2, -s / 3, s, s * (.4 + R() * .5)); q.restore(); }   // leaf flakes
  for (let i = 0; i < 6000 * a; i++) { q.globalAlpha = .35; q.fillStyle = R() < .5 ? '#FFF6D0' : '#8A6A2A'; q.fillRect(R() * w, R() * h, 1.5, 1.5); }   // grain
  const out = { paper, gold }; TEX.set(key, out); return out;
}
// a texture as a pattern fixed to the screen whatever the current transform (a camera, a joint)
function screenPattern(g, img, dx, dy) {
  const pt = g.createPattern(img, 'no-repeat'), m = g.getTransform();
  pt.setTransform(m.inverse().multiply(new DOMMatrix([1, 0, 0, 1, dx, dy])));
  return pt;
}
// the gold's sheen: the leaf's mottle slides a little as the light moves. Only t moves it (call once per frame); frames use 0.
let SHEEN = 0;
export const sheen = t => { SHEEN = Math.sin(t * .35) * 70; };
export const goldFill = P => screenPattern(P.g, textures(P.W, P.H).gold, SHEEN - PAD, SHEEN * .5 - PAD);
const paperFill = P => screenPattern(P.g, textures(P.W, P.H).paper, 0, 0);

// ── drawing on, stroke by stroke ──
// drawOn(k, f): of the strokes f draws (gline, gfill, dot), only the first k (0..1) are drawn, in f's own order, the one being drawn
// with a bright tip. f runs twice: once to count its strokes, once to draw. Nested calls follow the outermost one.
let REV = null;
export function drawOn(k, f) {
  if (REV || k >= 1) return f();
  if (k <= 0) return;
  REV = { count: true, n: 0 };
  try { f(); } finally { const n = REV.n; REV = { k: k * n, i: 0 }; }
  try { f(); } finally { REV = null; }
}
const slot = () => { if (!REV) return 1; if (REV.count) { REV.n++; return 0; } return clamp(REV.k - REV.i++); };
const counting = () => REV?.count;

// a fine gold line (금니): even, a little thinner where the brush lands and lifts. o: closed, smooth (spline), a (alpha), seed
export function gline(P, pts, w = 3, { closed = false, smooth = true, a = 1, seed = 1 } = {}) {
  const r = slot(); if (r <= 0) return;
  const { g } = P; let S = smooth ? spline(pts, closed, 8) : pts.slice();
  if (closed) S.push(S[0]);
  if (r < 1) S = S.slice(0, Math.max(2, Math.ceil(S.length * r)));
  g.save(); g.globalAlpha *= a; g.fillStyle = goldFill(P);
  g.fill(pathOf(strokePoly(S, w, { t0: .05, t1: .08, jit: .14, min: .45, seed })));
  if (r < 1) { const [x, y] = S[S.length - 1]; g.fillStyle = BRIGHT; g.beginPath(); g.arc(x, y, w * .9, 0, 6.283); g.fill(); }   // the brush tip
  g.restore();
}
// gold wash inside a shape (금니 칠): the leaf pattern at a low alpha, for halos, crowns, the jade box, flames
export function gfill(P, pts, { a = .35, smooth = true } = {}) {
  const r = slot(); if (r <= 0) return;
  const { g } = P, path = pathOf(smooth ? spline(pts, true, 8) : pts), a0 = g.globalAlpha * r;   // a dull gold under-layer, then the leaf: bronze-gold, never grey
  g.save(); g.globalAlpha = a0 * Math.min(1, a * 2.2); g.fillStyle = '#6E5424'; g.fill(path); g.globalAlpha = a0 * a * .6; g.fillStyle = goldFill(P); g.fill(path); g.restore();
}
// a gold dot (eyes, buttons, beads)
export function dot(P, x, y, r = 3) {
  const k = slot(); if (k <= 0) return;
  const { g } = P; g.save(); g.globalAlpha *= k; g.fillStyle = goldFill(P); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); g.restore();
}
// a fine repeated pattern inside a shape, the way sutra paintings fill robes and borders; one stroke for drawOn.
// kind: 'dots' (rings in staggered rows), 'scales' (armour), 'lattice' (diagonal grid), 'cloud' (small scrolls)
export function motif(P, pts, { kind = 'dots', size = 18, w = 1, a = .7, smooth = true } = {}) {
  const r = slot(); if (r <= 0) return;
  const { g } = P, S = smooth ? spline(pts, true, 8) : pts;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of S) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  g.save(); g.clip(pathOf(S)); g.globalAlpha *= a * r; g.strokeStyle = goldFill(P); g.lineWidth = w; g.lineCap = 'round'; g.beginPath();
  const s = size;
  if (kind === 'lattice') for (let d = x0 - (y1 - y0); d < x1 + (y1 - y0); d += s) { g.moveTo(d, y0); g.lineTo(d + (y1 - y0), y1); g.moveTo(d, y1); g.lineTo(d + (y1 - y0), y0); }
  else for (let y = y0, row = 0; y < y1 + s; y += s * (kind === 'scales' ? .6 : .9), row++) for (let x = x0 + (row % 2) * s / 2; x < x1 + s; x += s) {
    if (kind === 'dots') { g.moveTo(x + s * .22, y); g.arc(x, y, s * .22, 0, 6.283); }
    else if (kind === 'scales') { g.moveTo(x - s / 2, y); g.arc(x, y, s / 2, Math.PI, 0, true); }
    else { g.moveTo(x + s * .3, y); g.arc(x, y, s * .3, 0, Math.PI * 1.5); g.arc(x, y - s * .15, s * .15, Math.PI * 1.5, Math.PI * .5, true); }
  }
  g.stroke(); g.restore();
}
// the paper itself inside a shape: what is in front hides what is behind (a figure over the river), with no colour of its own
export function blank(P, pts, { smooth = true } = {}) {
  if (counting()) return;
  const { g } = P; g.save(); g.fillStyle = paperFill(P); g.fill(pathOf(smooth ? spline(pts, true, 8) : pts)); g.restore();
}

// ── the page ──
// the dyed paper, screen-fixed (call first, with any transform)
export function paper(P) { const { g } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(textures(P.W, P.H).paper, 0, 0); g.restore(); }
// the ruling lines of a sutra copy (괘선): faint vertical gold hairlines across the page
export function ruling(P, { a = .13, step = 60 } = {}) {
  const { g, W, H } = P, k = Math.min(W, H) / 1080;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha *= a; g.fillStyle = goldFill(P);
  for (let x = 90 * k; x < W - 60 * k; x += step * k) g.fillRect(Math.round(x), 80 * k, Math.max(1, k), H - 160 * k);
  g.restore();
}
// gold dust sprinkled on the page (금가루): seeded flakes; each twinkles slowly with t (never per frame)
export function dust(P, { n = 30, seed = 5, x0 = 0, y0 = 0, x1 = P.W, y1 = P.H * .7, t = 0, size = 1 } = {}) {
  const { g } = P, R = mulberry(seed);
  g.save(); g.fillStyle = goldFill(P);
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), r = (1.4 + R() * 2.6) * size, ph = R() * 6.283, sp = .6 + R() * .9;
    g.globalAlpha = .45 + .45 * Math.sin(t * sp + ph);
    g.beginPath(); for (let k = 0; k < 5; k++) { const ang = ph + k * 1.2566, rr = r * (.6 + .4 * ((k * 7 + i) % 3) / 2); k ? g.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr) : g.moveTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr); }
    g.closePath(); g.fill();
  }
  g.restore();
}
// the double gold border of a sutra page
export function border(P) {
  const { g, W, H } = P, k = Math.min(W, H) / 1080;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = goldFill(P);
  g.lineWidth = 4 * k; g.strokeRect(42 * k, 42 * k, W - 84 * k, H - 84 * k);
  g.globalAlpha = .75; g.lineWidth = 1.4 * k; g.strokeRect(58 * k, 58 * k, W - 116 * k, H - 116 * k);
  g.restore();
}
// a column of "writing": gold scribble in the even rhythm of a copied sutra seen from afar. Never letters: each sign is one smooth wavy
// stroke on a slant (no straight bars, no corners, no crossings, no closed loops, never upright or level) with a dot at one or both ends. Seeded.
export function script(P, x, y0, y1, { size = 26, seed = 1, w = 2.2 } = {}) {
  const R = mulberry(seed), s = size;
  for (let y = y0; y + s <= y1; y += s * 1.35) {
    const a = (R() < .5 ? -1 : 1) * (.45 + R() * .4), sa = Math.sin(a), ca = Math.cos(a);   // slant off the vertical, 26..49 degrees
    const amp = s * (.06 + R() * .05), ph = R() * 6.283, L = s * (.75 + R() * .2), cx = x + (R() - .5) * s * .15, cy = y + s / 2;
    const at = (u, v) => [cx + u * sa + v * ca, cy + u * ca - v * sa];   // u along the slant, v across it
    gline(P, Array.from({ length: 13 }, (_, i) => at((i / 12 - .5) * L, Math.sin(ph + i * .75) * amp)), w, { seed: y });
    const e = R() < .5 ? -1 : 1, two = R() < .35;   // dots trail the stroke along its slant, never beside it (that would read as ン or ㅏ)
    for (const end of two ? [e, -e] : [e]) dot(P, ...at(end * (L / 2 + s * (.13 + R() * .06)), (R() - .5) * s * .1), w * .8);
  }
}

// ── letters ──
// subtitle on an indigo plaque inside a double gold line; the speaker in gold. Same rules as brush.js P.subtitle: Korean breaks by characters
// (two lines at most), a translation (no hangul) by width at about 46px (three lines at most); throws on too many lines, on text too wide even
// at the smallest size, and (vertical) when the plaque would reach into the Shorts UI. Returns the plaque and its line count.
export function goldSubtitle(P, text, { who, y } = {}) {
  const { g, W } = P;
  const k = Math.min(W, P.H) / 1080, sb = P.safeBox(), x0 = Math.round(W * .06), x1 = P.vertical ? sb.x1 - 12 * k : W - x0, avail = x1 - x0 - 64 * k;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.font = `700 50px ${P.bodyFont}`;
  const whoW = who ? g.measureText(who).width + 22 : 0, foreign = !/[가-힣]/.test(text);
  const lines = foreign ? wrapWidth(g, text, avail * 50 / (46 * k) - whoW) : wrapLines(text), most = foreign ? 3 : 2;
  const fail = m => { g.restore(); throw new Error(m); };
  if (lines.length > most) fail(`subtitle: more than ${most} lines: ${text}`);
  const widest = Math.max(...lines.map(l => g.measureText(l).width)) + whoW;
  const fs = Math.max(30 * k, Math.min(50 * k, 50 * avail / widest)), lh = fs * 1.35, h = Math.round(Math.max(104 * k, lines.length * lh + 40 * k));
  if (widest * fs / 50 > avail + 1) fail(`subtitle: too wide even at the smallest size; shorten the line or the speaker name: ${text}`);
  const top = y ?? (sb.y1 - h - 40 * k);
  if (P.vertical && (top + h > sb.y1 || top < 0)) fail(`subtitle: outside safe area (y ${Math.round(top)}..${Math.round(top + h)}, safe to ${sb.y1})`);
  g.fillStyle = 'rgba(9,12,34,.9)'; g.beginPath(); g.roundRect(x0, top, x1 - x0, h, 6 * k); g.fill();
  g.strokeStyle = goldFill(P); g.lineWidth = 2.6 * k; g.strokeRect(x0 + 6 * k, top + 6 * k, x1 - x0 - 12 * k, h - 12 * k);
  g.lineWidth = 1 * k; g.globalAlpha = .7; g.strokeRect(x0 + 12 * k, top + 12 * k, x1 - x0 - 24 * k, h - 24 * k); g.globalAlpha = 1;
  g.font = `700 ${fs}px ${P.bodyFont}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const total = widest * fs / 50, tx0 = (x0 + x1) / 2 - total / 2;
  lines.forEach((l, i) => {
    const ly = top + h / 2 + (i - (lines.length - 1) / 2) * lh + 2 * k; let tx = tx0;
    if (who && i === 0) { g.fillStyle = GOLD; g.fillText(who, tx, ly); }
    if (who) tx += whoW * fs / 50;
    g.fillStyle = PALE; g.fillText(l, tx, ly);
  });
  g.restore();
  return { x0, y0: top, x1, y1: top + h, lines: lines.length };
}
// a title in gold leaf with a thin dark edge; reveal (0..1) uncovers it from the left as if written
export function goldTitle(P, text, x, y, size, { reveal = 1 } = {}) {
  const { g } = P;
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const w = g.measureText(text).width;
  if (reveal < 1) { g.beginPath(); g.rect(x - w / 2 - size, y - size, (w + 2 * size) * clamp(reveal), 2 * size); g.clip(); }
  g.lineWidth = size * .08; g.strokeStyle = DEEP; g.strokeText(text, x, y);
  g.fillStyle = goldFill(P); g.fillText(text, x, y);
  g.restore();
  return { x0: x - w / 2, y0: y - size * .6, x1: x + w / 2, y1: y + size * .6 };
}
