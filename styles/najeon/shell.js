// shell.js — najeon (mother-of-pearl in lacquer) drawing for hwagong: a deep black-brown lacquer ground, pieces of iridescent shell
// cut and laid into it with hairline cracks between the bits, shell cut into short strips (끊음질), thin gold wire, a red lacquer frame.
// The shell's colours shift a little as the light moves (sheen), but every piece, crack and flake is seeded: the same t draws the same.
import { spline, wrapLines, wrapWidth } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';

export const LACQUER = '#0B0705', RED = '#5A1A10', GOLD = '#C9A04A', PALE = '#E9D9B0';
const pathOf = (S, closed = true) => { const p = new Path2D(); S.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };
const scaleOf = g => { const m = g.getTransform(); return Math.hypot(m.a, m.b); };

// the shell: two seeded textures made once per frame size, a little larger than the frame (PAD on every side) so a shifted shell never shows
// an edge: pearly colours, and the cracks between hand-cut pieces. Both are fixed to the screen, not to the figure drawn with them.
const TEX = new Map(), PAD = 120;
function textures(W, H) {
  const key = `${W}x${H}`; if (TEX.has(key)) return TEX.get(key);
  const w = W + 2 * PAD, h = H + 2 * PAD, R = mulberry(5151), a = w * h / (1080 * 1920);
  const col = document.createElement('canvas'), crk = document.createElement('canvas'); col.width = crk.width = w; col.height = crk.height = h;
  const t = col.getContext('2d'), hues = ['#EAF4F4', '#BCD8EC', '#D9C8EE', '#F3DCD3', '#C9EDDC', '#F1EFD0', '#A9CBE6', '#E8D2F2'];
  t.fillStyle = '#DDE9EE'; t.fillRect(0, 0, w, h);
  for (let i = 0; i < 260 * a; i++) { const x = R() * w, y = R() * h, r = 30 + R() * 160, gr = t.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, hues[i % 8]); gr.addColorStop(1, 'rgba(255,255,255,0)'); t.globalAlpha = .7; t.fillStyle = gr; t.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 50 * a; i++) { t.save(); t.translate(R() * w, R() * h); t.rotate(R() * 3.14); t.globalAlpha = .14; t.fillStyle = hues[i % 8]; t.fillRect(-w, -6, 2 * w, 4 + R() * 14); t.restore(); }
  const c = crk.getContext('2d'); c.strokeStyle = 'rgba(20,12,8,.7)'; c.lineWidth = 1.2;
  for (let i = 0; i < 1100 * a; i++) { const x = R() * w, y = R() * h, ang = R() * 6.283, l = 10 + R() * 34; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l); c.stroke(); }
  const out = { col, crk }; TEX.set(key, out); return out;
}
// a texture as a pattern fixed to the screen, whatever the current transform (a figure's joint, a camera): (dx, dy) in screen pixels
function screenPattern(g, img, dx, dy) {
  const p = g.createPattern(img, 'no-repeat'), m = g.getTransform();
  p.setTransform(m.inverse().multiply(new DOMMatrix([1, 0, 0, 1, dx - PAD, dy - PAD])));
  return p;
}
// the shell's colours as a fill: shift (screen px, keep it within ±PAD) slides them a little, as when the light or the viewer moves
export function shell(P, shift = 0) { const { g, W, H } = P; return screenPattern(g, textures(W, H).col, shift, shift * .6); }
// the cracks between the pieces: they belong to the inlay, so they never move with the light
function cracks(P) { const { g, W, H } = P; return screenPattern(g, textures(W, H).crk, 0, 0); }

// the ground: black-brown lacquer with a soft depth (lacquer is the material here, so this gradient belongs to it)
export function lacquer(P) {
  const { g, W, H } = P, m = Math.max(W, H), lg = g.createRadialGradient(W * .28, H * .16, 50, W / 2, H / 2, m * .7);
  lg.addColorStop(0, '#2B1A12'); lg.addColorStop(.5, '#120B08'); lg.addColorStop(1, '#060403');
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = lg; g.fillRect(0, 0, W, H); g.restore();
}
// a piece of shell laid into the lacquer: the pattern, an optional tint multiplied in (warm, rosy, gold shell), a lacquer rim
export function inlay(P, pts, { raw = false, n = 8, tint, shift = 0, rim = 3 } = {}) {
  const { g } = P, p = pathOf(raw ? pts : spline(pts, true, n));
  g.save(); g.fillStyle = shell(P, shift); g.fill(p); g.fillStyle = cracks(P); g.fill(p);
  if (tint) { g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fill(p); }
  g.globalCompositeOperation = 'source-over';
  if (rim > 0) { g.setLineDash([]); g.strokeStyle = LACQUER; g.lineWidth = rim; g.lineJoin = 'round'; g.stroke(p); }
  g.restore(); return p;
}
// shell cut into short strips (끊음질): a line of shell broken into short pieces with tiny gaps
export function strip(P, pts, w = 6, { closed = false, shift = 0, cut = [14, 3], smooth = true } = {}) {
  const { g } = P, S = smooth ? spline(pts, closed, 8) : pts;
  g.save(); g.strokeStyle = shell(P, shift); g.lineWidth = w; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.setLineDash(cut); g.stroke(pathOf(S, closed)); g.restore();
}
// thin gold wire (금선) along a line: a little bright, a little dark, never blurred
export function wire(P, pts, w = 2.5, { closed = false, smooth = true } = {}) {
  const { g } = P, S = smooth ? spline(pts, closed, 8) : pts;
  g.save(); g.setLineDash([]); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = GOLD; g.stroke(pathOf(S, closed));
  g.lineWidth = w * .4; g.strokeStyle = '#F0D58A'; g.stroke(pathOf(S, closed)); g.restore();
}
// an engraved line on the shell (모조법): a fine lacquer line
export function engrave(P, pts, w = 3) {
  const { g } = P; g.save(); g.setLineDash([]); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = LACQUER; g.stroke(pathOf(spline(pts, false, 8), false)); g.restore();
}
// the box itself: a red lacquer border with a gold line inside, and a slow glint of light across the lacquer at the end
export function finishBox(P, t = 0) {
  const { g, W, H } = P, k = Math.min(W, H) / 1080;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const u = ((t * .06) % 1.6) - .3, gs = g.createLinearGradient(0, 0, W, H * .6);
  const c01 = v => Math.min(1, Math.max(0, v));   // colour stops must stay in 0..1
  gs.addColorStop(c01(u - .08), 'rgba(255,255,255,0)'); gs.addColorStop(c01(u), 'rgba(255,255,255,.07)'); gs.addColorStop(c01(u + .08), 'rgba(255,255,255,0)');
  g.fillStyle = gs; g.fillRect(0, 0, W, H);
  g.lineWidth = 36 * k; g.strokeStyle = RED; g.strokeRect(18 * k, 18 * k, W - 36 * k, H - 36 * k);
  g.lineWidth = 3 * k; g.strokeStyle = GOLD; g.strokeRect(44 * k, 44 * k, W - 88 * k, H - 88 * k);
  g.restore();
}

// subtitle on a lacquer plaque with a gold wire border; the speaker in gold. Same rules as brush.js P.subtitle: Korean breaks by characters
// (two lines at most), a translation (no hangul) by width at about 46px (three lines at most); throws on too many lines, on text too wide even
// at the smallest size, and (vertical) when the plaque would reach into the Shorts UI. Returns the plaque, its line count and where the text ends.
export function shellSubtitle(P, text, { who, y } = {}) {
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
  g.fillStyle = 'rgba(8,5,3,.92)'; g.beginPath(); g.roundRect(x0, top, x1 - x0, h, 10 * k); g.fill();
  g.lineWidth = 3 * k; g.strokeStyle = GOLD; g.beginPath(); g.roundRect(x0 + 6 * k, top + 6 * k, x1 - x0 - 12 * k, h - 12 * k, 7 * k); g.stroke();
  g.font = `700 ${fs}px ${P.bodyFont}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const total = widest * fs / 50, tx0 = (x0 + x1) / 2 - total / 2;
  lines.forEach((l, i) => {
    const ly = top + h / 2 + (i - (lines.length - 1) / 2) * lh + 2 * k; let tx = tx0;
    if (who && i === 0) { g.fillStyle = GOLD; g.fillText(who, tx, ly); }
    if (who) tx += whoW * fs / 50;
    g.fillStyle = PALE; g.fillText(l, tx, ly);
  });
  g.restore();
  return { x0, y0: top, x1, y1: top + h, lines: lines.length, textX1: tx0 + total };
}
// a title in shell letters with a lacquer edge and a gold wire outline
export function shellTitle(P, text, x, y, size, { shift = 0 } = {}) {
  const { g } = P, k = scaleOf(g);
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = size * .14; g.strokeStyle = LACQUER; g.strokeText(text, x, y);
  g.fillStyle = shell(P, shift); g.fillText(text, x, y);
  g.lineWidth = 1.6 * k; g.strokeStyle = GOLD; g.strokeText(text, x, y);
  const w = g.measureText(text).width; g.restore();
  return { x0: x - w / 2, y0: y - size * .6, x1: x + w / 2, y1: y + size * .6 };
}
