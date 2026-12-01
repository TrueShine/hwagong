// procession.js — 의궤 반차도 (Uigwe procession painting) drawing for hwagong: a long sheet of white paper seen from above, thin even ink
// lines (세필) filled with light, flat colours, small name slips with a red rule, the paper mounted on blue-grey silk and rolled on wooden rods.
// Drawing comes on line first, colour after (drawOn), the way a record painter outlined and then coloured. The paper's fibres are a seeded
// tile laid in world space, so the paper moves with the scroll and the same t draws the same picture.
import { spline, pathOf, kit, subtitleLayout, subtitleText } from '../../core/brush.js';
import { mulberry, hash, clamp } from '../../core/lib.js';

export const PAPER = '#F5F1E6', INK = '#2A2622', VERM = '#A0302A', WHITE = '#FBF8F0', SILK = '#56707A', ROLLER = '#5A3A22';

// ── paper and mount: seeded tiles, made once ──
const TILES = new Map();
function fibreTile() {
  if (TILES.has('fibre')) return TILES.get('fibre');
  const n = 600, c = document.createElement('canvas'); c.width = c.height = n;
  const t = c.getContext('2d'), R = mulberry(1795), OFFS = [-n, 0, n].flatMap(ox => [-n, 0, n].map(oy => [ox, oy])); t.lineCap = 'round';
  for (let i = 0; i < 22; i++) {   // faint mottling where the sizing took unevenly
    const x = R() * n, y = R() * n, r = 40 + R() * 120;
    for (const [ox, oy] of OFFS) { const gr = t.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, 'rgba(170,150,110,.07)'); gr.addColorStop(1, 'rgba(170,150,110,0)'); t.fillStyle = gr; t.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r); }
  }
  for (let i = 0; i < 900; i++) {   // fibres, drawn again across the edges so the tile repeats without a seam
    const x = R() * n, y = R() * n, a = R() * 6.283, l = 5 + R() * 22, w = .5 + R() * .8, col = R() < .8 ? `rgba(150,130,100,${.07 + R() * .08})` : 'rgba(255,255,255,.5)';
    for (const [ox, oy] of OFFS) { t.strokeStyle = col; t.lineWidth = w; t.beginPath(); t.moveTo(x + ox, y + oy); t.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); t.stroke(); }
  }
  for (let i = 0; i < 160; i++) { t.fillStyle = `rgba(110,90,60,${.1 + R() * .2})`; t.beginPath(); t.arc(R() * n, R() * n, .4 + R() * .9, 0, 6.283); t.fill(); }
  TILES.set('fibre', c); return c;
}
function weaveTile() {
  if (TILES.has('weave')) return TILES.get('weave');
  const n = 64, c = document.createElement('canvas'); c.width = c.height = n;
  const t = c.getContext('2d'), R = mulberry(77);
  t.fillStyle = SILK; t.fillRect(0, 0, n, n);
  for (let i = 0; i < n; i += 2) { t.fillStyle = `rgba(255,255,255,${.03 + R() * .04})`; t.fillRect(0, i, n, 1); t.fillStyle = `rgba(0,0,0,${.03 + R() * .04})`; t.fillRect(i, 0, 1, n); }
  TILES.set('weave', c); return c;
}

// the blue-grey silk the scroll is mounted on, over the whole frame (fixed to the screen: it is the table, not the scroll)
export function silk(P) {
  const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = g.createPattern(weaveTile(), 'repeat'); g.fillRect(0, 0, W, H);
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,20,25,.35)');
  g.fillStyle = v; g.fillRect(0, 0, W, H); g.restore();
}
// the sheet from (x0, y0) to (x1, y1) in world units: paper colour, fibres that move with it, a double ruled border like a bound record
export function page(P, x0, y0, x1, y1) {
  const { g } = P; g.save();
  g.fillStyle = PAPER; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.fillStyle = g.createPattern(fibreTile(), 'repeat'); g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.strokeStyle = INK; g.globalAlpha = .85; g.lineWidth = 1.8; g.strokeRect(x0 + 14, y0 + 14, x1 - x0 - 28, y1 - y0 - 28);
  g.globalAlpha = .45; g.lineWidth = .9; g.strokeRect(x0 + 26, y0 + 26, x1 - x0 - 52, y1 - y0 - 52);
  g.restore();
}
// a wooden rod the scroll is rolled on (축), ivory knobs at both ends; r is its half thickness. A rolled bundle is a thick rod.
export function roller(P, x0, x1, y, r = 14) {
  const { g } = P; g.save();
  g.fillStyle = ROLLER; g.fillRect(x0, y - r, x1 - x0, 2 * r);
  g.fillStyle = 'rgba(255,230,190,.22)'; g.fillRect(x0, y - r * .55, x1 - x0, r * .3);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x0, y + r * .5, x1 - x0, r * .5);
  for (const x of [x0 - 26, x1]) { g.fillStyle = '#E9DFC8'; g.beginPath(); g.roundRect(x, y - r * 1.2, 26, r * 2.4, 6); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(); }
  g.restore();
}

// ── drawing on: a scene's lines come first, then its colours, piece after piece in a seeded order (k 0 → 1) ──
// drawOn(P, k, f) draws f at level k; the level lives on the painter (kit), not in this module. Outside drawOn everything is fully drawn.
const rv = P => kit(P, 'reveal', () => ({ on: 1, idx: 0 }));
export function drawOn(P, k, f) { const R = rv(P), keep = { ...R }; R.on = Math.min(keep.on, k); R.idx = 0; try { f(); } finally { Object.assign(R, keep); } }
const local = P => { const R = rv(P), i = R.idx++; if (R.on >= 1) return 1; return clamp((R.on - .45 * hash(i + 1)) / .55); };
const cut = (S, r) => r < 1 ? S.slice(0, Math.max(2, Math.ceil(S.length * r))) : S;

// a fine, even ink line through pts (world units). opts: closed, smooth (a curve through the points), col, a (alpha)
export function line(P, pts, w = 1.2, { closed = false, smooth = false, col = INK, a = .9 } = {}) {
  const r = local(P); if (r <= 0) return;
  let S = smooth ? spline(pts, closed, 8) : pts; if (closed) S = S.concat([S[0]]);
  const { g } = P; g.save(); g.globalAlpha *= a; g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round';
  g.stroke(pathOf(cut(S, clamp(r / .6)), false)); g.restore();
}
// a light flat colour inside a fine outline: the outline draws on first, the colour comes in after. opts: a (colour alpha), w (line width, 0 none), smooth
export function fill(P, pts, col, { a = .92, w = 1.1, smooth = false, lineCol = INK } = {}) {
  const r = local(P); if (r <= 0) return;
  const { g } = P, S = smooth ? spline(pts, true, 8) : pts, ca = clamp((r - .45) / .55);
  g.save();
  if (ca > 0 && col) { g.globalAlpha *= a * ca; g.fillStyle = col; g.fill(pathOf(S)); g.globalAlpha /= a * ca; }
  if (w > 0) { g.globalAlpha *= .9; g.strokeStyle = lineCol; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(pathOf(cut(S.concat([S[0]]), clamp(r / .55)), false)); }
  g.restore();
}
// a small solid dot (a hat, an eye, a knob): it appears with the colours
export function dot(P, x, y, rx, ry = rx, col = INK) {
  const r = local(P); if (r <= .4) return;
  const { g } = P; g.save(); g.globalAlpha *= clamp((r - .4) / .4); g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fill(); g.restore();
}
// a name slip (표지): a narrow white slip with a red rule, a few tiny ink marks inside. The marks are ornament, never readable writing.
export function tag(P, x, y, n = 3, seed = 1) {
  const h = 10 + n * 9, R = mulberry(seed);
  fill(P, [[x - 7, y - h / 2], [x + 7, y - h / 2], [x + 7, y + h / 2], [x - 7, y + h / 2]], WHITE, { a: .95, w: 1, lineCol: VERM });
  for (let i = 0; i < n; i++) { const cy = y - h / 2 + 9 + i * 9; line(P, [[x - 2 + R() * 2, cy - 2.5], [x + R() * 2 - 1, cy + 2.5]], 1.1, { a: .7 }); if (R() < .5) dot(P, x + 2.5, cy, .8, .8); }
}

// ── water: a light wash with rows of small ink wave arcs drifting with the current (t only) ──
export function water(P, x0, y0, x1, y1, t, { col = '#BFD4D6', flow = 14 } = {}) {
  const { g } = P, R = mulberry(31);
  fill(P, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], col, { a: .75, w: 0 });
  const r = local(P); if (r <= .3) return;
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.globalAlpha *= .45 * clamp((r - .3) / .5); g.strokeStyle = INK; g.lineWidth = 1; g.lineCap = 'round';
  for (let y = y0 + 14, row = 0; y < y1 - 6; y += 24, row++) {
    const sp = 36 + R() * 10, off = (R() * sp + t * flow * (.8 + R() * .4)) % sp; g.beginPath();
    for (let x = x0 - sp + off; x < x1 + sp; x += sp) { g.moveTo(x, y); g.quadraticCurveTo(x + 7, y - 5, x + 14, y); }
    g.stroke();
  }
  g.restore();
}

// ── words ──
// subtitle on a white slip with a double red rule, like the labels in a record painting; the speaker in red. Same rules as brush.js
// P.subtitle (core subtitleLayout): Korean two lines, a translation three, an error when it would reach into the Shorts UI.
export function slipSubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y }), { g } = P, { x0, x1, top, h, k } = L;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = 'rgba(251,248,240,.95)'; g.fillRect(x0, top, x1 - x0, h);
  g.strokeStyle = VERM; g.lineWidth = 2.4 * k; g.strokeRect(x0, top, x1 - x0, h);
  g.lineWidth = 1 * k; g.strokeRect(x0 + 7 * k, top + 7 * k, x1 - x0 - 14 * k, h - 14 * k);
  g.restore();
  return subtitleText(P, L, { who, col: INK, whoCol: VERM });
}
// a title on a pasted title slip (제첨): white paper, a fine double ink border, the title in dark ink. (x, y) is its centre. Returns the slip's box.
// slipBox: where slipTitle will put the slip (for TEXTS), without drawing
export function slipBox(P, text, x, y, size) {
  const { g } = P; g.save(); g.font = `${size}px ${P.titleFont}`; const w = g.measureText(text).width + size * 1.1, h = size * 1.7; g.restore();
  return { x0: x - w / 2, y0: y - h / 2, x1: x + w / 2 + 5, y1: y + h / 2 + 6 };
}
export function slipTitle(P, text, x, y, size) {
  const { g } = P, { x0, y0 } = slipBox(P, text, x, y, size), w = 2 * (x - x0), h = 2 * (y - y0);
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(30,25,20,.18)'; g.fillRect(x0 + 5, y0 + 6, w, h);
  g.fillStyle = WHITE; g.fillRect(x0, y0, w, h); g.drawImage(fibreTile(), 0, 0, 300, 300 * h / w, x0, y0, w, h);
  g.strokeStyle = INK; g.lineWidth = 2.2; g.strokeRect(x0 + size * .12, y0 + size * .12, w - size * .24, h - size * .24);
  g.lineWidth = 1; g.strokeRect(x0 + size * .2, y0 + size * .2, w - size * .4, h - size * .4);
  g.fillStyle = INK; g.fillText(text, x, y + size * .04);
  g.restore();
  return { x0, y0, x1: x0 + w + 5, y1: y0 + h + 6 };
}
