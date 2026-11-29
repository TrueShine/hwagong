// banded.js — dancheong (단청) drawing for hwagong: the colour painting of palace beams and eaves. Every shape is laid the way a painter
// lays dancheong: a base coat (가칠, dull verdigris), then graded bands of one hue from the edge inwards (deep at the edge, paler toward the
// heart: 빛넣기), and last the lines (긋기): a white line (분선) with a black line (먹선) down its middle, round every shape.
// Shapes paint in one after another in drawing order (paintOn), so a picture is laid from the outside inwards. Rosette bands (머리초) frame
// the picture at the top and the bottom. The wood grain and pigment speckle are seeded and made once per frame size: the same t draws the same.
// Ornament only: rosettes, bands, clouds and waves. No Buddhist icons, sacred figures, letters or real temple designs.
import { spline, pathOf, subtitleLayout, subtitleText, kit, ell } from '../../core/brush.js';
import { mulberry, clamp, seg, ss } from '../../core/lib.js';

export const GACHIL = '#5E8F78', INK = '#1A1A1A', WHITE = '#F4EFE2';
// each hue's graded steps (빛), deepest first: a shape takes `steps` of them from `from`, the last one fills its heart
export const RAMP = {
  blue: ['#1B3266', '#24418A', '#4F7CC4', '#A9C4EA', '#E4EDF8'],
  green: ['#1F4A38', '#2F7A5C', '#55A57E', '#A6D6B8', '#E0F1E5'],
  red: ['#7E2219', '#B5362A', '#E0644A', '#F2A88C', '#FBE0D3'],
  yellow: ['#9A6518', '#D79A2B', '#EFC25A', '#F7DD98', '#FCF2D6'],
  orange: ['#8F4314', '#C8661F', '#E8913E', '#F4C08A', '#FBE6CF'],
  brick: ['#4E1E16', '#7A3426', '#A65640', '#D08E76', '#EED3C6'],
  pink: ['#9E5446', '#D08470', '#EDB5A2', '#F8D9CC', '#FDF0EA'],
  white: ['#A9A291', '#CFC8B6', '#E8E2D2', '#F6F2E8', '#FFFFFF'],
  purple: ['#3F1D3B', '#6B3360', '#9A5F8E', '#CBA2C1', '#F0DEEA'],
  ink: ['#0E0E0E', '#1A1A1A', '#2E2E2E', '#474747', '#5E5E5E'],
};
const bbox = S => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of S) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
const lengthOf = (S, closed) => { let L = 0; for (let i = 1; i < S.length; i++) L += Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]); if (closed) L += Math.hypot(S[0][0] - S.at(-1)[0], S[0][1] - S.at(-1)[1]); return L; };

// ── painting on: every shape, line and dot is one item; inside paintOn(P, k, f) the items of f are laid one after another as k goes 0 → 1
// (each takes about a third of the way, the first starts at 0 and the last ends at 1). A paintOn inside another counts as one item of the
// outer one. The count comes from a dry pass over f, so f must draw only with this kit (dan, rule, dot, paintOn): no other drawing.
// The level lives on the painter (kit), not in the module.
const rv = P => kit(P, 'paint', () => ({ on: 1, order: 0, idx: 0, dry: false }));
const SPAN = .35;
const take = (P, r = 1) => {
  const R = rv(P), i = R.idx++; if (R.dry) return 0;
  if (R.on >= 1) return r; if (R.on <= 0) return 0;
  const h = R.order > 1 ? Math.min(1, i / (R.order - 1)) : 0; return Math.min(r, clamp((R.on - h * (1 - SPAN)) / SPAN));
};
export function paintOn(P, k, f) {
  const R = rv(P); if (R.dry) { R.idx++; return; }
  const lvl = take(P, 1) * clamp(k), keep = { ...R };
  try {
    if (lvl <= 0) return;   // nothing laid yet: the base coat (ground) shows
    if (lvl >= 1) { Object.assign(R, { on: 1, order: 0, idx: 0 }); f(); return; }
    Object.assign(R, { dry: true, idx: 0, on: lvl }); f(); const n = R.idx;
    Object.assign(R, { dry: false, idx: 0, order: n, on: lvl }); f();
  } finally { Object.assign(R, keep); }
}
// true while the kit is really drawing (false in paintOn's dry counting pass): a motif that must clip or fill by hand asks this first
export const painting = P => !rv(P).dry;

// the lines (긋기): a white line (분선) with a black line (먹선) down its middle; p 0..1 draws them along the outline
function outline(P, S, closed, lw, p) {
  if (p <= 0 || lw <= 0) return;
  const { g } = P, path = pathOf(S, closed), L = lengthOf(S, closed);
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; if (p < 1) g.setLineDash([L * p, L + 10]);
  g.lineWidth = 9 * lw; g.strokeStyle = WHITE; g.stroke(path);
  g.lineWidth = 3 * lw; g.strokeStyle = INK; g.stroke(path);
  g.restore();
}
// one dancheong shape: base coat → graded bands from the edge inwards → lines. pts: a closed outline (smoothed unless raw).
// hue: a RAMP name (steps colours from `from`) or an array of colours, edge first, the last fills the heart. bw: band width.
// lw: line weight (0: no lines). reveal: 0..1 on top of paintOn. Returns the outline's Path2D (null while it is not laid yet).
export function dan(P, pts, hue, { raw = false, n = 8, bw = 12, from = 0, steps = 3, lw = 1, reveal = 1 } = {}) {
  const r = take(P, reveal); if (r <= 0) return null;
  const { g } = P, S = raw ? pts : spline(pts, true, n), p = pathOf(S), C = Array.isArray(hue) ? hue : RAMP[hue].slice(from, from + steps);
  const [x0, y0, x1, y1] = bbox(S), D = Math.max((C.length - 1) * bw, Math.min(x1 - x0, y1 - y0) / 2 + 2), cur = D * ss(seg(r, .15, .8));
  g.save(); g.clip(p); g.lineJoin = 'round';
  if (cur < D) { g.fillStyle = GACHIL; g.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, (y1 - y0 + 4) * ss(seg(r, 0, .2))); }   // 가칠, brushed down
  for (let i = C.length - 1; i >= 0; i--) {   // the heart first (widest), each band nearer the edge over it
    const w = Math.min(i === C.length - 1 ? D : (i + 1) * bw, cur); if (w <= 0) continue;
    g.strokeStyle = C[i]; g.lineWidth = 2 * w; g.stroke(p);
  }
  g.restore();
  outline(P, S, true, lw, seg(r, .75, 1));
  return p;
}
// a line on its own (a whisker, a brow, a mouth, a crack): white under, black over; reveal draws it along
export function rule(P, pts, { lw = 1, closed = false, smooth = true, reveal = 1 } = {}) {
  const r = take(P, reveal); if (r <= 0) return;
  outline(P, smooth ? spline(pts, closed, 8) : pts, closed, lw, r);
}
// a solid dot (a pupil, a nostril, a seed): ink, or any colour, with a white rim when rim > 0
export function dot(P, x, y, r, { col = INK, rim = 0, reveal = 1 } = {}) {
  const k = take(P, reveal); if (k <= 0) return;
  const { g } = P; g.save();
  if (rim > 0) { g.fillStyle = WHITE; g.beginPath(); g.arc(x, y, (r + rim) * Math.min(1, k * 2), 0, 6.283); g.fill(); }
  g.fillStyle = col; g.beginPath(); g.arc(x, y, r * clamp(k * 2 - .5), 0, 6.283); g.fill(); g.restore();
}

// ── the ground: dull verdigris base coat over the whole frame, and the wood and pigment texture multiplied over everything at the end ──
const GRAIN = new Map();
function grain(W, H) {
  const key = `${W}x${H}`; if (GRAIN.has(key)) return GRAIN.get(key);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const t = c.getContext('2d'), R = mulberry(9191), a = W * H / (1080 * 1920), m = Math.min(W, H) / 1080;
  t.fillStyle = '#fff'; t.fillRect(0, 0, W, H);
  for (let i = 0; i < 40 * a; i++) {   // the mineral pigment lies a little unevenly
    const x = R() * W, y = R() * H, r = (80 + R() * 260) * m, gr = t.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(120,100,80,${.03 + R() * .05})`); gr.addColorStop(1, 'rgba(120,100,80,0)'); t.fillStyle = gr; t.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  t.lineCap = 'round';
  for (let i = 0; i < 260 * a; i++) {   // the wood's grain under the paint, running along the beam
    const y = R() * H, x = R() * W, l = (120 + R() * 520) * m, amp = (2 + R() * 6) * m, ph = R() * 6;
    t.strokeStyle = `rgba(70,50,30,${.035 + R() * .05})`; t.lineWidth = (.8 + R() * 1.6) * m; t.beginPath();
    for (let s = 0; s <= 16; s++) { const u = s / 16, px = x + l * u, py = y + Math.sin(ph + u * 5) * amp; s ? t.lineTo(px, py) : t.moveTo(px, py); }
    t.stroke();
  }
  for (let i = 0; i < 2600 * a; i++) { t.fillStyle = `rgba(60,50,40,${.06 + R() * .14})`; t.fillRect(R() * W, R() * H, (.6 + R() * 1.4) * m, (.6 + R() * 1.4) * m); }   // pigment grit
  for (let i = 0; i < 500 * a; i++) { t.fillStyle = `rgba(255,255,255,${.3 + R() * .4})`; t.fillRect(R() * W, R() * H, (.8 + R()) * m, (.8 + R()) * m); }   // where the paint flaked
  const v = t.createRadialGradient(W / 2, H / 2, Math.max(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .78);
  v.addColorStop(0, 'rgba(60,40,20,0)'); v.addColorStop(1, 'rgba(60,40,20,.16)'); t.fillStyle = v; t.fillRect(0, 0, W, H);
  GRAIN.set(key, c); return c;
}
export function ground(P, col = GACHIL) { const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); }
export function finish(P) { const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(grain(W, H), 0, 0); g.restore(); }
// the medium's own scene change: a fresh base coat brushed down over the old picture (p 0..1), its lower edge ragged with bristle streaks
export function recoat(P, p) {
  if (p <= 0) return;
  const { g, W, H } = P, R = mulberry(4242), m = Math.min(W, H) / 1080, y = (H + 160 * m) * ss(p);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = GACHIL; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0);
  for (let x = W; x >= -1; x -= 14 * m) g.lineTo(x, y - (R() * 120 + 20) * m);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(0, y - 190 * m, W, 34 * m);   // the wet edge of the brush
  g.restore();
}

// ── ornament ──
// a rosette (머리초 꽃): outer petals, petals between them, a disc, a white ring, a yellow heart and four seeds, laid from the outside in
export function rosette(P, x, y, r, { hues = ['green', 'red', 'blue', 'yellow'], petals = 8, rot = 0, lw = 1 } = {}) {
  const petal = (a, r0, r1, wd) => { const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [x + c * u - s * v, y + s * u + c * v]; return [q(r0, 0), q(r0 + (r1 - r0) * .35, -wd), q(r1 - (r1 - r0) * .12, -wd * .55), q(r1, 0), q(r1 - (r1 - r0) * .12, wd * .55), q(r0 + (r1 - r0) * .35, wd)]; };
  const wd = Math.PI * r / petals * .62, bw = Math.max(3, r * .08);
  for (let i = 0; i < petals; i++) dan(P, petal(rot + i / petals * 6.283, r * .42, r, wd), hues[0], { bw, lw });
  for (let i = 0; i < petals; i++) dan(P, petal(rot + (i + .5) / petals * 6.283, r * .4, r * .8, wd * .7), hues[1], { bw, lw });
  dan(P, ell(x, y, r * .56, r * .56, 28), hues[2], { raw: true, bw, lw });
  dan(P, ell(x, y, r * .38, r * .38, 24), 'white', { raw: true, from: 1, bw: bw * .7, lw });
  dan(P, ell(x, y, r * .27, r * .27, 22), hues[3], { raw: true, bw: bw * .7, lw });
  for (let i = 0; i < 4; i++) { const a = rot + i * 1.571 + .785; dot(P, x + Math.cos(a) * r * .12, y + Math.sin(a) * r * .12, r * .05, { col: RAMP.red[1] }); }
}
// a leaf-shaped band (휘) between rosettes, pointing along ang
export function leaf(P, x, y, len, wid, ang, hue, o = {}) {
  const c = Math.cos(ang), s = Math.sin(ang), q = (u, v) => [x + c * u - s * v, y + s * u + c * v];
  return dan(P, [q(-len / 2, 0), q(-len * .1, -wid / 2), q(len / 2, 0), q(-len * .1, wid / 2)], hue, { bw: Math.max(3, wid * .14), ...o });
}
// a straight stripe (직휘) from x0 to x1 at y, h tall
export const stripe = (P, x0, x1, y, h, hue, o = {}) => dan(P, [[x0, y], [x1, y], [x1, y + h], [x0, y + h]], hue, { raw: true, bw: Math.max(2, h * .22), ...o });
// a cloud (운문) in the dancheong way: the same scalloped cloud three times, smaller each time, a different hue each band
export function cloud(P, x, y, s = 1, { hues = ['blue', 'green', 'red'], lw = 1 } = {}) {
  const lobes = [[-92, 0, 30], [-54, -26, 38], [0, -40, 46], [54, -24, 38], [94, 2, 28]];
  const shape = k => {
    const pts = [], q = (u, v) => [x + u * s * k, y + (v + 10) * s * k - 10 * s];
    lobes.forEach(([cx, cy, rr], i) => { const a0 = i ? Math.PI * 1.05 : Math.PI * .6, a1 = i < lobes.length - 1 ? Math.PI * 1.95 : Math.PI * 2.4; for (let j = 0; j <= 6; j++) { const a = a0 + (a1 - a0) * j / 6; pts.push(q(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr)); } });
    pts.push(q(70, 30), q(-70, 30)); return pts;
  };
  hues.forEach((h, i) => dan(P, shape(1 - i * .28), h, { bw: 7 * s, lw, n: 3 }));
  rule(P, [[x + 96 * s, y + 24 * s], [x + 140 * s, y + 30 * s], [x + 156 * s, y + 6 * s], [x + 136 * s, y - 6 * s], [x + 128 * s, y + 10 * s]], { lw });   // the curled tail
}
// a row of waves (청해파): rows of nested arches, blue and white bands; t slides them along the row
export function waves(P, x0, x1, y, r, { rows = 3, t = 0, speed = 30, hue = 'blue', lw = 1 } = {}) {
  const step = r * 1.6;
  dan(P, [[x0 - step, y + r * .4], [x1 + step, y + r * .4], [x1 + step, y + 2000], [x0 - step, y + 2000]], hue, { raw: true, from: 2, steps: 1, lw: 0 });   // the water under the rows
  for (let row = 0; row < rows; row++) {
    const yy = y + row * r * .72, off = ((t * speed * (row % 2 ? -1 : 1) + row * step / 2) % step + step) % step;
    for (let x = x0 - step + off; x < x1 + step; x += step) {
      for (let k = 0; k < 3; k++) {
        const rr = r * (1 - k * .3), arch = Array.from({ length: 19 }, (_, j) => [x + Math.cos(Math.PI + j / 18 * Math.PI) * rr, yy + Math.sin(Math.PI + j / 18 * Math.PI) * rr]);
        dan(P, k ? arch : [...arch, [x + rr, yy + r * .75], [x - rr, yy + r * .75]], k % 2 ? 'white' : hue, { raw: true, from: k % 2 ? 2 : 1 + row % 2, steps: 2, bw: r * .08, lw: lw * .8 });
      }
    }
  }
}

// ── the frame: rosette bands (머리초) at the top and the bottom of the picture, in design coordinates (core/layout.js fit) ──
export const TOP = 176, BOT = 1536;
function bands(P, x0, x1) {
  // the top band: ultramarine field, rosettes, leaf bands between them, striped lower edge
  stripe(P, x0, x1, 0, TOP, 'blue', { from: 0, steps: 2, bw: 10 });
  for (let x = 0; x <= 1080; x += 270) rosette(P, x, 84, 64, { hues: ['green', 'red', 'blue', 'yellow'] });
  for (let x = 135; x < 1080; x += 270) { leaf(P, x - 40, 84, 66, 30, 0, 'red', { from: 1 }); leaf(P, x + 40, 84, 66, 30, Math.PI, 'red', { from: 1 }); dot(P, x, 84, 9, { col: RAMP.yellow[1], rim: 3 }); }
  stripe(P, x0, x1, 148, 14, 'red', { steps: 2 }); stripe(P, x0, x1, 162, 14, 'green', { steps: 2 });
  // the bottom band: striped upper edge, big rosettes, a red stripe at the foot
  stripe(P, x0, x1, BOT, 384, 'blue', { from: 0, steps: 2, bw: 10 });
  stripe(P, x0, x1, BOT, 16, 'green', { steps: 2 }); stripe(P, x0, x1, BOT + 16, 16, 'red', { steps: 2 });
  for (let x = 0; x <= 1080; x += 270) rosette(P, x + 135, 1712, 110, { hues: ['green', 'red', 'blue', 'yellow'], rot: .39 });
  for (let x = 0; x <= 1080; x += 270) { leaf(P, x, 1660, 120, 44, -1.57, 'yellow', { from: 1 }); leaf(P, x, 1770, 120, 44, 1.57, 'green', { from: 1 }); }
  stripe(P, x0, x1, 1872, 16, 'red', { steps: 2 }); stripe(P, x0, x1, 1888, 40, 'green', { steps: 2 });
}
const FRAMES = new Map();
// the frame over the picture (screen coordinates via fit: pass L = fit(P)); reveal 0..1 lays it from the outside in
export function frame(P, L, { reveal = 1 } = {}) {
  const { g, W, H } = P, [ox, oy] = L.at(0, 0), x0 = -ox / L.k - 4, x1 = (W - ox) / L.k + 4, draw = Q => { Q.g.save(); Q.g.setTransform(L.k, 0, 0, L.k, ox, oy); bands(Q, x0, x1); Q.g.restore(); };
  if (reveal >= 1) {
    const key = `${W}x${H}`;
    if (!FRAMES.has(key)) { const c = document.createElement('canvas'); c.width = W; c.height = H; draw({ g: c.getContext('2d'), W, H }); FRAMES.set(key, c); }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(FRAMES.get(key), 0, 0); g.restore(); return;
  }
  paintOn(P, reveal, () => draw(P));
}

// ── words ──
// a title in the title font: an ink edge, a white 분선, a thin 먹선, and bands inside the letters (deep at top and bottom, pale through
// the middle). reveal lays the edge, then the line, then the bands from top and bottom toward the middle. Returns the letters' box.
export function danTitle(P, text, x, y, size, { hue = 'red', reveal = 1 } = {}) {
  const { g } = P; if (reveal <= 0) return null;
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const w = g.measureText(text).width, y0 = y - size * .55, y1 = y + size * .55, C = RAMP[hue];
  g.globalAlpha = ss(seg(reveal, 0, .25)); g.lineWidth = size * .2; g.strokeStyle = INK; g.strokeText(text, x, y);
  g.globalAlpha = ss(seg(reveal, .12, .4)); g.lineWidth = size * .12; g.strokeStyle = WHITE; g.strokeText(text, x, y);
  g.globalAlpha = 1; const f = ss(seg(reveal, .3, 1));
  if (f > 0) {
    const gr = g.createLinearGradient(0, y0, 0, y1), st = [[0, C[0]], [.2, C[1]], [.38, C[2]], [.62, C[3]], [.8, C[2]], [.92, C[1]]];
    st.forEach(([u, c], i) => { gr.addColorStop(u, c); gr.addColorStop(Math.min(1, (st[i + 1]?.[0] ?? 1) - .001), c); });
    g.save(); g.beginPath(); g.rect(x - w, y0 - size, 2 * w, size + (y1 - y0) / 2 * f); g.rect(x - w, y1 - (y1 - y0) / 2 * f, 2 * w, size); g.clip();
    g.fillStyle = gr; g.fillText(text, x, y); g.restore();
    g.globalAlpha = f; g.lineWidth = size * .025; g.strokeStyle = INK; g.strokeText(text, x, y);
  }
  g.restore();
  return { x0: x - w / 2 - size * .1, y0: y0 - size * .1, x1: x + w / 2 + size * .1, y1: y1 + size * .1 };
}
// subtitle on a cream panel framed like a dancheong cartouche: an ink edge, three red bands deepening outward, a white 분선 and a 먹선;
// text in ink, the speaker in vermilion. Same rules as brush.js P.subtitle: Korean breaks by characters (two lines at most), a translation
// (no hangul) by width at about 46px (three lines at most); throws on too many lines, on text too wide even at the smallest size, and
// (vertical) when the panel would reach into the Shorts UI. Returns the panel, its line count and where the text ends.
export function danSubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y, inset: 96, minH: 128, padV: 64 }), { g } = P, { x0, x1, top, h, k } = L;   // the shared layout (core/brush.js); only the panel is this style's own
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const box = (m, col) => { g.fillStyle = col; g.fillRect(x0 + m * k, top + m * k, x1 - x0 - 2 * m * k, h - 2 * m * k); };
  [[0, INK], [3, RAMP.red[0]], [8, RAMP.red[1]], [13, RAMP.red[2]], [18, WHITE], [23, INK], [25.5, '#FBF7EE']].forEach(([m, c]) => box(m, c));
  for (const [cx, cy] of [[x0, top], [x1, top], [x0, top + h], [x1, top + h]]) {   // a small rosette knot at each corner
    [[15, RAMP.blue[1]], [10, WHITE], [6, RAMP.yellow[1]]].forEach(([r, c]) => { g.fillStyle = c; g.beginPath(); g.arc(cx + (cx === x0 ? 13 : -13) * k, cy + (cy === top ? 13 : -13) * k, r * k, 0, 6.283); g.fill(); });
  }
  g.restore();
  return subtitleText(P, L, { who, col: INK, whoCol: RAMP.red[1] });
}
