// paper.js — cut-hanji drawing for hwagong: sheets of coloured hanji cut with a knife, stacked in layers and lit from behind
// like a shadow-puppet stage. Every edge wobble and fibre is seeded, so a still scene draws the same on every frame.
import { spline, wrapLines, wrapWidth, shade } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';

export const DARK = '#141A33';   // the stage behind the paper, seen through every cut and hole
export const CREAM = '#F4E3C1';   // = PALETTE.cream
const pathOf = (S, closed = true) => { const p = new Path2D(); S.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };
const scaleOf = g => { const m = g.getTransform(); return Math.hypot(m.a, m.b); };   // shadows and filters ignore the transform

// points every `step` px along a closed polygon (straight edges need points to wobble)
export function resample(pts, step = 12) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
}
// a knife-cut outline: smoothed (or resampled when raw) and pushed in and out a little. Same seed → same wobble on every frame
export function edge(pts, { raw = false, n = 8, amp = 2.2, seed = 1 } = {}) {
  const S = raw ? resample(pts, 10) : spline(pts, true, n), R = mulberry(seed * 977 + 13);
  return S.map(([x, y]) => [x + (R() - .5) * amp * 2, y + (R() - .5) * amp * 2]);
}

// hanji fibres as a repeating tile (made once): pale long fibres and a few dark specks on transparent
let FIBRE = null;
function fibre(g) {
  if (FIBRE) return g.createPattern(FIBRE, 'repeat');
  const c = document.createElement('canvas'); c.width = c.height = 384; const t = c.getContext('2d'), R = mulberry(4242);
  t.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const x = R() * 384, y = R() * 384, a = R() * 6.283, l = 8 + R() * 42, b = (R() - .5) * 16;
    t.strokeStyle = R() < .75 ? `rgba(255,248,230,${.25 + R() * .35})` : `rgba(60,40,20,${.15 + R() * .2})`; t.lineWidth = .6 + R() * 1.2;
    t.beginPath(); t.moveTo(x, y); t.quadraticCurveTo(x + Math.cos(a) * l / 2 + b, y + Math.sin(a) * l / 2 - b, x + Math.cos(a) * l, y + Math.sin(a) * l); t.stroke();
  }
  for (let i = 0; i < 90; i++) { t.fillStyle = `rgba(70,50,30,${.15 + R() * .25})`; t.fillRect(R() * 384, R() * 384, 1.4, 1.4); }
  FIBRE = c; return g.createPattern(c, 'repeat');
}

// one sheet of cut paper. depth: how far it stands off the backdrop (bigger shadow). holes: cut-outs, each a point list
// ({ pts, raw } for a smooth hole). fiber: strength of the fibre texture. scale: extra size factor for shadow and edge when drawing
// at the identity transform on a frame bigger or smaller than 1080 (subtitles, wipes). Returns the path.
export function layer(P, pts, col, { raw = false, n = 8, depth = 1, holes = [], seed = 1, amp = 2.2, fiber = .3, shadow = true, scale = 1 } = {}) {
  const { g } = P, p = pathOf(edge(pts, { raw, n, amp, seed }));
  holes.forEach((h, i) => { const hp = Array.isArray(h) ? { pts: h, raw: true } : h; p.addPath(pathOf(edge(hp.pts, { raw: hp.raw ?? true, amp: amp * .5, seed: seed * 31 + i }))); });
  const rule = holes.length ? 'evenodd' : 'nonzero', k = scaleOf(g) * scale;
  g.save();
  if (shadow && depth > 0) { g.shadowColor = 'rgba(4,4,14,.5)'; g.shadowBlur = (5 + depth * 8) * k; g.shadowOffsetX = depth * 3 * k; g.shadowOffsetY = depth * 6 * k; }
  g.fillStyle = col; g.fill(p, rule); g.restore();
  g.save(); g.clip(p, rule);
  if (fiber > 0) { g.globalAlpha *= fiber; g.fillStyle = fibre(g); g.fill(p, rule); g.globalAlpha /= fiber; }
  g.setLineDash([]); g.strokeStyle = shade(col, .22); g.lineWidth = 2.2 * scale; g.globalAlpha *= .6; g.stroke(p);   // the thin cut edge lets a little light through
  g.restore();
  return p;
}
// light from behind the paper: a soft round glow
export function glow(P, x, y, r, col = '#FFD98A', alpha = .6) {
  const { g } = P, gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.globalAlpha *= alpha; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
}
// a knife slit through the paper (stripes, folds, eyelids): a thin tapered sliver of the stage colour
export function cut(P, pts, w = 8, col = DARK) {
  const S = spline(pts, false, 8), A = [], B = [], { g } = P;
  S.forEach((q, i) => {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    const s = i / (S.length - 1), ww = w / 2 * Math.sin(Math.PI * Math.min(1, s * 1.15 + .05));
    A.push([q[0] - dy / d * ww, q[1] + dx / d * ww]); B.push([q[0] + dy / d * ww, q[1] - dx / d * ww]);
  });
  g.fillStyle = col; g.fill(pathOf(A.concat(B.reverse())));
}
// a punched hole with light coming through (stars, sparks)
export function punch(P, x, y, r, col = '#FBE9C0') {
  const { g } = P; glow(P, x, y, r * 4, col, .35); g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
}

// subtitle on a strip of cream hanji with a shadow under it. Same rules as brush.js P.subtitle: Korean breaks by characters (two lines at
// most), a translation (no hangul) by width at about 46px (three lines at most); throws on too many lines, on text too wide even at the
// smallest size, and (vertical) when the strip would reach into the Shorts UI. Returns the strip's box, its line count and where the text ends.
export function paperSubtitle(P, text, { who, y } = {}) {
  const { g, W, H } = P;
  const k = Math.min(W, H) / 1080, sb = P.safeBox(), x0 = Math.round(W * .06), x1 = P.vertical ? sb.x1 - 12 * k : W - x0, avail = x1 - x0 - 64 * k;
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
  layer(P, [[x0, top], [x1, top + 2 * k], [x1 - 3 * k, top + h], [x0 + 2 * k, top + h - 2 * k]], CREAM, { raw: true, depth: 1.2, seed: 950, amp: 1.6 * k, scale: k });
  g.font = `700 ${fs}px ${P.bodyFont}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const total = widest * fs / 50, tx0 = (x0 + x1) / 2 - total / 2;
  lines.forEach((l, i) => {
    const ly = top + h / 2 + (i - (lines.length - 1) / 2) * lh + 2 * k; let tx = tx0;
    if (who && i === 0) { g.fillStyle = '#B5481E'; g.fillText(who, tx, ly); }
    if (who) tx += whoW * fs / 50;
    g.fillStyle = '#1D2244'; g.fillText(l, tx, ly);
  });
  g.restore();
  return { x0, y0: top, x1, y1: top + h, lines: lines.length, textX1: tx0 + total };
}

// a title cut out of paper: cream letters with the stage's shadow, optionally lit from behind
export function paperTitle(P, text, x, y, size, { col = '#F6E7BE', font = P.titleFont, lit = true } = {}) {
  const { g } = P, k = scaleOf(g);
  g.save(); g.font = `${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (lit) { g.shadowColor = 'rgba(255,210,130,.55)'; g.shadowBlur = 40 * k; g.fillStyle = col; g.fillText(text, x, y); }
  g.shadowColor = 'rgba(4,4,14,.6)'; g.shadowBlur = 14 * k; g.shadowOffsetX = 4 * k; g.shadowOffsetY = 8 * k; g.fillStyle = col; g.fillText(text, x, y);
  g.restore();
}

// the whole frame: the dark stage with backlight, then (at the end) fibres over everything and a slight vignette
export function stage(P, { top = '#141B36', mid = '#2D2C55', bottom = '#1A1A33' } = {}) {
  const { g, W, H } = P, gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, top); gr.addColorStop(.6, mid); gr.addColorStop(1, bottom);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
}
export function finishPaper(P) {
  const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = .07; g.fillStyle = fibre(g); g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  const m = Math.max(W, H), v = g.createRadialGradient(W / 2, H / 2, m * .35, W / 2, H / 2, m * .75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,4,14,.45)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.restore();
}
