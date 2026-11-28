// print.js — woodcut drawing for hwagong: black ink blocks with white lines carved by a knife, one spot colour printed from a second
// block a little off register, and paper that took the ink unevenly. Every wobble, speck and offset is seeded: a still scene prints
// the same on every frame.
import { spline, strokePoly, wrapLines, wrapWidth } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';

export const INK = '#15110E', PAPER = '#EEE5CF', SPOT = '#D9542A';
export const OFF = [6, 4];   // the spot-colour block is printed this far off register, the same for the whole film
const pathOf = (S, closed = true) => { const p = new Path2D(); S.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };

// points every `step` px along a closed polygon (straight edges need points to wobble)
export function resample(pts, step = 12) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
}
// a cut block edge: smoothed (or resampled when raw) and roughened. Same seed → same edge on every frame
export function rough(pts, { raw = false, n = 8, amp = 3, seed = 1 } = {}) {
  const S = raw ? resample(pts, 9) : spline(pts, true, n), R = mulberry(seed * 613 + 7);
  return S.map(([x, y]) => [x + (R() - .5) * amp * 2, y + (R() - .5) * amp * 2]);
}

// a solid ink area. holes: carved-out areas (point lists, raw). Returns the path.
export function ink(P, pts, { raw = false, n = 8, amp = 3, seed = 1, col = INK, holes = [] } = {}) {
  const { g } = P, p = pathOf(rough(pts, { raw, n, amp, seed }));
  holes.forEach((h, i) => p.addPath(pathOf(rough(h, { raw: true, amp: amp * .6, seed: seed * 17 + i }))));
  g.fillStyle = col; g.fill(p, holes.length ? 'evenodd' : 'nonzero');
  return p;
}
// paper showing through an ink area: a flat paper-coloured shape with the same rough edge (carved away)
export const clear = (P, pts, o = {}) => ink(P, pts, { ...o, col: PAPER });
// a knife line carved out of the block: tapered at both ends, a little uneven, paper colour (or col)
export function gouge(P, pts, w = 6, { seed = 1, col = PAPER, jit = .45 } = {}) {
  const { g } = P; g.fillStyle = col;
  g.fill(pathOf(strokePoly(spline(pts, false, 8), w, { seed, t0: .2, t1: .25, jit, min: .15 })));
}
// an ink line cut in relief (the wood left standing): the same tapered stroke in ink
export const line = (P, pts, w = 6, o = {}) => gouge(P, pts, w, { col: INK, ...o });
// parallel knife strokes across a shape (sky, water, shading), clipped to it. angle in radians, gap in px
export function hatch(P, pts, { angle = 0, gap = 22, w = 5, raw = false, seed = 1, col = PAPER, len = [.5, 1] } = {}) {
  const { g } = P, S = raw ? pts : spline(pts, true, 8), R = mulberry(seed * 31 + 5);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of S) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, d = Math.hypot(x1 - x0, y1 - y0) / 2, c = Math.cos(angle), s = Math.sin(angle);
  g.save(); g.clip(pathOf(S));
  for (let o = -d; o < d; o += gap) {
    let u = -d + R() * gap * 2;
    while (u < d) {
      const L = gap * 3 * (len[0] + R() * (len[1] - len[0])), u1 = Math.min(d, u + L), ox = o + (R() - .5) * gap * .3;
      const P0 = [cx + c * u - s * ox, cy + s * u + c * ox], P1 = [cx + c * u1 - s * ox, cy + s * u1 + c * ox];
      gouge(P, [P0, [(P0[0] + P1[0]) / 2 + (R() - .5) * 3, (P0[1] + P1[1]) / 2 + (R() - .5) * 3], P1], w * (.6 + R() * .6), { seed: seed * 1000 + ((o * 7 + u) | 0), col });
      u = u1 + gap * (.4 + R() * 1.2);
    }
  }
  g.restore();
}
// broken carved rings around a sun or moon, as on a print block
export function halo(P, x, y, r0, r1, { gap = 30, w = 6, seed = 3, col = PAPER, keep = .65 } = {}) {
  const R = mulberry(seed);
  for (let r = r0; r < r1; r += gap) {
    const n = Math.ceil(r / 18);
    for (let k = 0; k < n; k++) {
      if (R() > keep) continue;
      const a0 = k / n * 6.283 + R() * .1, a1 = a0 + 6.283 / n * (.4 + R() * .45);
      gouge(P, Array.from({ length: 5 }, (_, i) => { const a = a0 + (a1 - a0) * i / 4; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }), w * (.7 + R() * .5), { seed: k + r, col });
    }
  }
}
// the spot colour: printed from its own block, off register by OFF (scaled with the drawing)
// (in screen pixels, scaled with the frame size: the same direction and distance inside a mirrored or scaled figure)
export function spot(P, pts, col = SPOT, { raw = false, n = 8, seed = 1, amp = 2.5 } = {}) {
  const { g } = P; g.save(); offRegister(P); ink(P, pts, { raw, n, seed: seed + 400, amp, col }); g.restore();
}
function offRegister(P) {
  const { g, W, H } = P, k = Math.min(W, H) / 1080, m = g.getTransform();
  g.setTransform(new DOMMatrix([1, 0, 0, 1, OFF[0] * k, OFF[1] * k]).multiply(m));
}

// the sheet: paper with fibres and a faint plate mark
let GRAIN = null;
function grainTile() {
  if (GRAIN) return GRAIN;
  const c = document.createElement('canvas'); c.width = c.height = 320; const t = c.getContext('2d'), R = mulberry(911);
  for (let i = 0; i < 900; i++) { t.fillStyle = R() < .7 ? `rgba(90,70,40,${.05 + R() * .08})` : `rgba(255,255,250,${.2 + R() * .3})`; t.fillRect(R() * 320, R() * 320, 1 + R() * 1.6, 1 + R() * 1.6); }
  for (let i = 0; i < 70; i++) { const x = R() * 320, y = R() * 320, a = R() * 6.283, l = 6 + R() * 26; t.strokeStyle = `rgba(110,85,50,${.08 + R() * .1})`; t.lineWidth = .7; t.beginPath(); t.moveTo(x, y); t.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); t.stroke(); }
  GRAIN = c; return c;
}
export function paper(P, col = PAPER) { const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); }
// at the end: specks where the ink didn't take, paper grain over everything, a slightly darker plate edge
export function finishPrint(P, { seed = 5 } = {}) {
  const { g, W, H } = P, R = mulberry(seed), k = Math.min(W, H) / 1080;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = 'rgba(238,229,207,.28)'; for (let i = 0; i < 2600 * W * H / (1080 * 1920); i++) g.fillRect(R() * W, R() * H, (1 + R() * 2) * k, (1 + R() * 2) * k);
  g.globalAlpha = .55; g.fillStyle = g.createPattern(grainTile(), 'repeat'); g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  const m = Math.max(W, H), v = g.createRadialGradient(W / 2, H / 2, m * .4, W / 2, H / 2, m * .78);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,40,20,.18)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.restore();
}

// subtitle in a paper box with a thick, rough ink border; the speaker in the spot colour. Same rules as brush.js P.subtitle: Korean
// breaks by characters (two lines at most), a translation (no hangul) by width at about 46px (three lines at most); throws on too many
// lines, on text too wide even at the smallest size, and (vertical) when the box would reach into the Shorts UI.
// Returns the box, its line count and where the text ends.
export function printSubtitle(P, text, { who, y } = {}) {
  const { g, W, H } = P;
  const k = Math.min(W, H) / 1080, sb = P.safeBox(), x0 = Math.round(W * .06), x1 = P.vertical ? sb.x1 - 12 * k : W - x0, avail = x1 - x0 - 64 * k;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.font = `50px ${P.bodyFont}`;
  const whoW = who ? g.measureText(who).width + 22 : 0, foreign = !/[가-힣]/.test(text);
  const lines = foreign ? wrapWidth(g, text, avail * 50 / (46 * k) - whoW) : wrapLines(text), most = foreign ? 3 : 2;
  const fail = m => { g.restore(); throw new Error(m); };
  if (lines.length > most) fail(`subtitle: more than ${most} lines: ${text}`);
  const widest = Math.max(...lines.map(l => g.measureText(l).width)) + whoW;
  const fs = Math.max(30 * k, Math.min(50 * k, 50 * avail / widest)), lh = fs * 1.35, h = Math.round(Math.max(104 * k, lines.length * lh + 40 * k));
  if (widest * fs / 50 > avail + 1) fail(`subtitle: too wide even at the smallest size; shorten the line or the speaker name: ${text}`);
  const top = y ?? (sb.y1 - h - 40 * k);
  const rim = 10 * k;   // the ink border is drawn this far outside the box
  if (P.vertical && (top + h + rim > sb.y1 || top - rim < 0)) fail(`subtitle: outside safe area (y ${Math.round(top - rim)}..${Math.round(top + h + rim)}, safe to ${sb.y1})`);
  const box = [[x0, top], [x1, top], [x1, top + h], [x0, top + h]];
  ink(P, box.map(([a, b], i) => [a + [-1, 1, 1, -1][i] * 7 * k, b + [-1, -1, 1, 1][i] * 7 * k]), { raw: true, seed: 950, amp: 2.5 * k });
  clear(P, box, { raw: true, seed: 951, amp: 1.5 * k });
  g.font = `${fs}px ${P.bodyFont}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const total = widest * fs / 50, tx0 = (x0 + x1) / 2 - total / 2;
  lines.forEach((l, i) => {
    const ly = top + h / 2 + (i - (lines.length - 1) / 2) * lh + 2 * k; let tx = tx0;
    if (who && i === 0) { g.fillStyle = SPOT; g.fillText(who, tx, ly); }
    if (who) tx += whoW * fs / 50;
    g.fillStyle = INK; g.fillText(l, tx, ly);
  });
  g.restore();
  return { x0, y0: top, x1, y1: top + h, lines: lines.length, textX1: tx0 + total };
}
// a title: carved letters (paper on an ink block) or printed letters (ink on paper), with a spot-colour echo off register
export function printTitle(P, text, x, y, size, { carved = true, echo = true } = {}) {
  const { g } = P;
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width;
  if (carved) ink(P, [[x - w / 2 - size * .35, y - size * .75], [x + w / 2 + size * .35, y - size * .75], [x + w / 2 + size * .35, y + size * .75], [x - w / 2 - size * .35, y + size * .75]], { raw: true, seed: 960, amp: 4 });
  if (echo) { g.save(); offRegister(P); g.fillStyle = SPOT; g.fillText(text, x, y); g.restore(); }
  g.fillStyle = carved ? PAPER : INK; g.fillText(text, x, y);
  g.restore();
  return { x0: x - w / 2 - size * .35, y0: y - size * .75, x1: x + w / 2 + size * .35, y1: y + size * .75 };
}
// a page step: print-by-print motion, 8 prints a second
export const step8 = t => Math.floor(t * 8) / 8;
