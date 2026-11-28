// plaster.js — Goguryeo tomb-mural drawing for hwagong: a lime-plaster wall, earth pigments laid on flat and a little uneven, lines
// drawn with a brush in black or red ochre, banded mountains, and a wall that has lost paint and cracked over 1,500 years. The tomb is
// dark: a torch shows part of the wall. Every blotch, flake and crack is seeded and fixed to the wall: the same t draws the same.
import { spline, strokePoly, wrapLines, wrapWidth } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';

export const PIG = { plaster: '#D8C5A2', red: '#8E3422', ochre: '#B5872F', black: '#2A1E16', green: '#5E7F6C', white: '#ECE1C6', blue: '#4E6A7A' };
const pathOf = (S, closed = true) => { const p = new Path2D(); S.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };

// the wall: plaster with mottling and grain, made once per frame size
const WALL = new Map();
function wallTex(W, H) {
  const key = `${W}x${H}`; if (WALL.has(key)) return WALL.get(key);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const t = c.getContext('2d'), R = mulberry(1500), a = W * H / (1080 * 1920);
  t.fillStyle = PIG.plaster; t.fillRect(0, 0, W, H);
  for (let i = 0; i < 90 * a; i++) {
    const x = R() * W, y = R() * H, r = 60 + R() * 240, gr = t.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, ['rgba(205,184,148,.5)', 'rgba(227,212,180,.5)', 'rgba(199,174,136,.45)'][i % 3]); gr.addColorStop(1, 'rgba(216,197,162,0)');
    t.fillStyle = gr; t.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 16000 * a; i++) { t.fillStyle = i % 2 ? 'rgba(60,40,20,.12)' : 'rgba(255,250,235,.12)'; t.fillRect(R() * W, R() * H, 2, 2); }
  WALL.set(key, c); return c;
}
export function wall(P) { const { g } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(wallTex(P.W, P.H), 0, 0); g.restore(); }

// a field of earth pigment: flat, a little uneven (lighter and darker blotches inside, seeded), no outline
export function pigment(P, pts, col, { raw = false, n = 8, alpha = .85, seed = 1 } = {}) {
  const { g } = P, S = raw ? pts : spline(pts, true, n), p = pathOf(S), R = mulberry(seed * 131 + 9);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of S) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  g.save(); g.globalAlpha *= alpha; const a0 = g.globalAlpha; g.fillStyle = col; g.fill(p);
  g.clip(p); for (let i = 0; i < 6; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), r = 10 + R() * Math.max(20, (x1 - x0) * .35); g.globalAlpha = a0 * .18; g.fillStyle = R() < .5 ? '#FFF6E0' : '#2A1E16'; g.beginPath(); g.ellipse(x, y, r, r * (.5 + R() * .5), R() * 3, 0, 6.283); g.fill(); }
  g.restore(); return p;
}
// a brushed line (black or red ochre): tapered ends, a little uneven, along an open or closed path
export function brush(P, pts, w = 5, { col = PIG.black, closed = false, seed = 1, raw = false, alpha = .9 } = {}) {
  const { g } = P; let S = raw ? pts : spline(pts, closed, 8); if (closed) S = [...S, S[0]];
  g.save(); g.globalAlpha *= alpha; g.fillStyle = col; g.fill(pathOf(strokePoly(S, w, { seed, t0: .08, t1: .12, jit: .35, min: .35 }))); g.restore();
}
// a painted shape: a pigment field and its brushed outline
export function paint(P, pts, col, { raw = false, w = 4.5, line = PIG.black, seed = 1 } = {}) {
  pigment(P, pts, col, { raw, seed }); if (w > 0) brush(P, pts, w, { col: line, closed: true, seed: seed + 1, raw });
}
// the 수렵도 mountains: rounded humps outlined in stripes of red, black, ochre and green
export function bands(P, pts, { cols = [PIG.red, PIG.black, PIG.ochre, PIG.green], gap = 26, w = 12, seed = 3 } = {}) {
  cols.forEach((c, k) => brush(P, pts.map(([x, y]) => [x, y + k * gap]), w - k * 2, { col: c, seed: seed + k, alpha: .8 }));
}
// 1,500 years: flakes where the paint fell off (plaster showing), cracks, dust. Fixed to the wall (screen), drawn over everything
export function decay(P, { seed = 7, flakes = 55, cracks = 16 } = {}) {
  const { g, W, H } = P, R = mulberry(seed), k = Math.min(W, H) / 1080;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < flakes; i++) {
    const x = R() * W, y = R() * H, r = (8 + R() * 47) * k, pts = Array.from({ length: 9 }, (_, j) => { const a = j / 9 * 6.283 + R() * .5, rr = r * (.6 + R() * .6); return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * (.5 + R() * .5)]; });
    g.globalAlpha = .78; g.fillStyle = i % 2 ? PIG.plaster : '#DECDAB'; g.fill(pathOf(spline(pts, true, 6)));
  }
  g.globalAlpha = 1; g.strokeStyle = 'rgba(70,45,25,.55)'; g.lineWidth = 1.6 * k;
  for (let i = 0; i < cracks; i++) { let x = R() * W, y = R() * H; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 9; j++) { x += (R() - .5) * 140 * k; y += (30 + R() * 90) * k; g.lineTo(x, y); } g.stroke(); }
  g.restore();
}
// the tomb is dark: a torch lights part of the wall (warm, soft edge). Steady light: it moves, it does not flicker
export function torch(P, x, y, r, { dark = .82 } = {}) {
  const { g, W, H } = P;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const gr = g.createRadialGradient(x, y, r * .35, x, y, r);
  gr.addColorStop(0, 'rgba(18,10,4,0)'); gr.addColorStop(1, `rgba(18,10,4,${dark})`);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);   // beyond r the gradient keeps its last colour: the dark tomb
  g.globalCompositeOperation = 'soft-light'; const warm = g.createRadialGradient(x, y, 0, x, y, r); warm.addColorStop(0, 'rgba(255,170,80,.35)'); warm.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = warm; g.fillRect(0, 0, W, H);
  g.restore();
}

// subtitle on a plaster panel framed in red ochre bands. Same rules as brush.js P.subtitle: Korean breaks by characters (two lines at most),
// a translation (no hangul) by width at about 46px (three lines at most); throws on too many lines, on text too wide even at the smallest
// size, and (vertical) when the panel would reach into the Shorts UI. Returns the panel, its line count and where the text ends.
export function muralSubtitle(P, text, { who, y } = {}) {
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
  g.fillStyle = '#E3D4B4'; g.fillRect(x0, top, x1 - x0, h);
  g.strokeStyle = PIG.red; g.lineWidth = 7 * k; g.strokeRect(x0 + 4 * k, top + 4 * k, x1 - x0 - 8 * k, h - 8 * k);
  g.strokeStyle = PIG.black; g.lineWidth = 2 * k; g.strokeRect(x0 + 13 * k, top + 13 * k, x1 - x0 - 26 * k, h - 26 * k);
  g.font = `700 ${fs}px ${P.bodyFont}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const total = widest * fs / 50, tx0 = (x0 + x1) / 2 - total / 2;
  lines.forEach((l, i) => {
    const ly = top + h / 2 + (i - (lines.length - 1) / 2) * lh + 2 * k; let tx = tx0;
    if (who && i === 0) { g.fillStyle = PIG.red; g.fillText(who, tx, ly); }
    if (who) tx += whoW * fs / 50;
    g.fillStyle = PIG.black; g.fillText(l, tx, ly);
  });
  g.restore();
  return { x0, y0: top, x1, y1: top + h, lines: lines.length, textX1: tx0 + total };
}
// a title painted on the wall in red ochre with a thin black edge
export function muralTitle(P, text, x, y, size) {
  const { g } = P;
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.globalAlpha *= .92; g.lineWidth = size * .06; g.strokeStyle = PIG.black; g.strokeText(text, x, y); g.fillStyle = PIG.red; g.fillText(text, x, y);
  const w = g.measureText(text).width; g.restore();
  return { x0: x - w / 2, y0: y - size * .6, x1: x + w / 2, y1: y + size * .6 };
}
// the mural's own beat: figures move at 12 drawings a second
export const step12 = t => Math.floor(t * 12) / 12;
