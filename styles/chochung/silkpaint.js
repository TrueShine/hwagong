// silkpaint.js — chochungdo (grass-and-insect painting) drawing for hwagong: an old silk ground the colour of tea, fine even brown outlines
// (철선묘) and thin, see-through colour washed in over them, darker where the pigment pooled at a shape's edge. A scene is drawn the way the
// painter worked: the fine lines first, one after another, then the colours wash in (paint). Seasons are colours: the silk's tone, the ground
// wash and the plants change with the season, and a new season spreads over the old one like water on silk (bloom).
// The silk's weave, its stains and every wobble are seeded: the same t draws the same picture.
import { spline, subtitleLayout, subtitleText, pathOf, scaleOf, kit, mix, rgba } from '../../core/brush.js';
import { mulberry, hash, clamp } from '../../core/lib.js';

export const LINE = '#4E4030', INK = '#3A2A1E', SILK = '#E4D3A6', MOUNT = '#9AAA96', VERMILION = '#A8402A';
// the silk's tone through the year: spring, summer, autumn, winter (season 0..4, 4 is spring again)
export const SILK_TONE = ['#E8DDB4', '#E4D3A6', '#DFC48F', '#E7E3D7'];
export const toneOf = s => { const i = Math.floor(((s % 4) + 4) % 4), f = s - Math.floor(s); return mix(SILK_TONE[i], SILK_TONE[(i + 1) % 4], f); };

// ── the silk: made once per frame size, fixed to the screen ──
// ground: old stains and an even darkening toward the edges; weave: fine warp and weft lines, multiplied over the finished picture
const TEX = new Map();
function textures(W, H) {
  const key = `${W}x${H}`; if (TEX.has(key)) return TEX.get(key);
  const R = mulberry(3131), m = Math.min(W, H) / 1080, a = W * H / (1080 * 1920);
  const stain = document.createElement('canvas'), weave = document.createElement('canvas'); stain.width = weave.width = W; stain.height = weave.height = H;
  const s = stain.getContext('2d');
  for (let i = 0; i < 22 * a; i++) {   // tea-coloured blotches where the silk aged unevenly
    const x = R() * W, y = R() * H, r = (90 + R() * 260) * m, gr = s.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(140,100,50,${.05 + R() * .07})`); gr.addColorStop(1, 'rgba(140,100,50,0)'); s.fillStyle = gr; s.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 5 * a; i++) {   // a few foxing spots
    const x = R() * W, y = R() * H, r = (3 + R() * 8) * m; s.fillStyle = `rgba(120,80,40,${.08 + R() * .1})`; s.beginPath(); s.ellipse(x, y, r, r * (.6 + R() * .5), R() * 3, 0, 6.283); s.fill();
  }
  const v = s.createRadialGradient(W / 2, H / 2, Math.max(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .72);
  v.addColorStop(0, 'rgba(110,80,40,0)'); v.addColorStop(1, 'rgba(110,80,40,.22)'); s.fillStyle = v; s.fillRect(0, 0, W, H);
  const w = weave.getContext('2d'); w.fillStyle = '#fff'; w.fillRect(0, 0, W, H);
  const step = Math.max(2, Math.round(3 * m));
  for (let y = 0; y < H; y += step) { w.fillStyle = `rgba(120,96,60,${.05 + R() * .05})`; w.fillRect(0, y, W, Math.max(1, m)); }   // weft
  for (let x = 0; x < W; x += step + 1) { w.fillStyle = `rgba(120,96,60,${.025 + R() * .03})`; w.fillRect(x, 0, Math.max(1, m), H); }   // warp
  for (let i = 0; i < 40 * a; i++) { const y = R() * H; w.fillStyle = 'rgba(120,96,60,.07)'; w.fillRect(0, y, W, (1 + R() * 2) * m); }   // thicker slubs in the weft
  const out = { stain, weave }; TEX.set(key, out); return out;
}
// the silk ground over the whole frame in the tone of season s (0 spring … 3 winter, fractions mix), with its stains
export function silk(P, season = 1) {
  if (rv(P).dry) return;
  const { g, W, H } = P, T = textures(W, H);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = toneOf(season); g.fillRect(0, 0, W, H); g.drawImage(T.stain, 0, 0); g.restore();
}
// the weave multiplied over everything painted: the colours sit in the silk, not on top of it. Call once, after the scene, before words.
export function weave(P) { const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(textures(W, H).weave, 0, 0); g.restore(); }
// dusk: a cool, see-through wash over the top of the picture (an autumn evening); a 0..1
export function dusk(P, a) {
  if (a <= 0) return;
  const { g, W, H } = P, gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, `rgba(86,96,136,${.36 * a})`); gr.addColorStop(.6, `rgba(86,96,136,${.14 * a})`); gr.addColorStop(1, 'rgba(86,96,136,0)');
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
}

// ── painting a scene on: the outlines first, then the washes (k 0 → 1) ──
// paint(P, k, f, { n }) draws f at level k: every outline and wash inside f takes its turn in drawing order (n: about how many shapes f has;
// 0 a seeded order). Lines are all down by k = .6, washes come in from k = .4 and are full at k = 1. The level lives on the painter (kit).
const rv = P => kit(P, 'paint', () => ({ k: 1, n: 0, idx: 0, dry: false }));
// n 'auto': a dry pass first counts f's shapes, so they come in exactly in drawing order.
export function paint(P, k, f, { n = 0 } = {}) {
  const R = rv(P), keep = { ...R };
  try {
    if (k <= 0) return;
    if (n === 'auto' && k < 1) { Object.assign(R, { k: 1, n: 0, idx: 0, dry: true }); f(); n = R.idx; }
    Object.assign(R, { k: clamp(k), n: n === 'auto' ? 0 : n, idx: 0, dry: false }); f();
  } finally { Object.assign(R, keep); }
}
const turn = P => { const R = rv(P), i = R.idx++; return { k: R.k, h: R.n ? Math.min(1, i / R.n) : hash(i + 1) }; };
const lineLevel = ({ k, h }) => k >= 1 ? 1 : clamp((k / .6 - .7 * h) / .3);
const washLevel = ({ k, h }) => k >= 1 ? 1 : clamp(((k - .4) / .6 - .6 * h) / .4);
// line widths grow with the square root of a figure's scale: a big insect keeps a fine line, a small one does not vanish
const lw = (g, w) => w / Math.sqrt(Math.max(.05, scaleOf(g)));
const sample = (pts, closed, n) => n ? (closed ? (S => S.concat([S[0]]))(spline(pts, true, n)) : spline(pts, false, n)) : (closed ? pts.concat([pts[0]]) : pts);

function drawLine(P, S, w, r, { col = LINE, a = .9 } = {}) {
  if (r <= 0 || rv(P).dry) return;
  const { g } = P, C = r < 1 ? S.slice(0, Math.max(2, Math.ceil(S.length * r))) : S;
  g.save(); g.globalAlpha *= a; g.strokeStyle = col; g.lineWidth = lw(g, w); g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(pathOf(C, false)); g.restore();
}
function drawWash(P, path, col, a, { edge = .3, fade } = {}) {
  if (a <= 0 || rv(P).dry) return;
  const { g } = P; g.save(); g.globalAlpha *= a * .9;
  if (fade) { const gr = g.createLinearGradient(0, fade[0], 0, fade[1]); gr.addColorStop(0, col); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; } else g.fillStyle = col;   // fade [y0, y1]: the wash thins out downward
  g.fill(path);
  if (edge > 0) { g.clip(path); g.globalAlpha = g.globalAlpha / .9 * edge; g.strokeStyle = mix(col, '#2A1E10', .35); g.lineWidth = lw(g, 7); g.stroke(path); }   // pigment pooled at the edge
  g.restore();
}
// a fine outline along pts. o: closed, n (spline samples per point, 0 straight), col, a
export function outline(P, pts, w = 1.8, o = {}) { const T = turn(P); drawLine(P, sample(pts, o.closed, o.n ?? 8), w, lineLevel(T), o); }
// a wash of colour inside pts (no line). o: a (strength), n, edge (how much darker the edge is), fade ([y0, y1]: thinning out downward)
export function wash(P, pts, col, o = {}) { const T = turn(P); drawWash(P, pathOf(sample(pts, true, o.n ?? 8), true), col, (o.a ?? .85) * washLevel(T), o); }
// a shape: the colour washed in under a fine outline, both taking their turn as one. o: w (line width), a, n, line (false: no outline), edge
export function shape(P, pts, col, o = {}) {
  const T = turn(P), S = sample(pts, true, o.n ?? 8);
  drawWash(P, pathOf(S, true), col, (o.a ?? .85) * washLevel(T), o);
  if (o.line !== false) drawLine(P, S, o.w ?? 1.8, lineLevel(T), { col: o.col, a: o.la ?? .9 });
}
// a dot of thick pigment (an eye, a spot on a wing, a seed): it comes with the washes
export function dot(P, x, y, rx, ry = rx, col = INK, a = .9) {
  const T = turn(P), r = washLevel(T); if (r <= 0 || rv(P).dry) return;
  const { g } = P; g.save(); g.globalAlpha *= a * r; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fill(); g.restore();
}

// ── a new season spreading over the old one like water soaking into silk ──
// k 0..1; (cx, cy) where the water lands, in screen px. drawOld and drawNew each paint a whole frame. The edge of the wet patch is a darker
// ring of pigment (the bloom a wash leaves when it dries), fading as the patch covers the frame. The patch's wobble is seeded.
export function bloom(P, k, cx, cy, drawOld, drawNew, { seed = 7 } = {}) {
  const { g, W, H } = P;
  if (k <= 0) return drawOld();
  if (k >= 1) return drawNew();
  drawOld();
  const far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.hypot(x - cx, y - cy))) * 1.18, R = mulberry(seed);
  const ph = Array.from({ length: 5 }, () => [R() * 6.283, 2 + Math.floor(R() * 5), .04 + R() * .06]);
  const r0 = far * k, pts = Array.from({ length: 96 }, (_, i) => { const an = i / 96 * 6.283, w = 1 + ph.reduce((s, [p, f, a]) => s + a * Math.sin(an * f + p + k * 2), 0); return [cx + Math.cos(an) * r0 * w, cy + Math.sin(an) * r0 * w]; });
  const path = pathOf(pts, true);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clip(path); drawNew(); g.restore();
  const m = Math.min(W, H) / 1080, fade = 1 - k;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = 'round';
  g.strokeStyle = `rgba(120,90,50,${.35 * fade})`; g.lineWidth = 10 * m; g.stroke(path);
  g.strokeStyle = `rgba(90,64,34,${.55 * fade})`; g.lineWidth = 2.4 * m; g.stroke(path);
  g.restore();
}

// ── the album leaf's mount and seal (screen pixels) ──
// a narrow band of pale celadon silk round the leaf, a fine brown line inside it
export function mount(P) {
  const { g, W, H } = P, k = Math.min(W, H) / 1080;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.lineWidth = 26 * k; g.strokeStyle = MOUNT; g.strokeRect(13 * k, 13 * k, W - 26 * k, H - 26 * k);
  g.lineWidth = 2 * k; g.strokeStyle = rgba(LINE, .7); g.strokeRect(30 * k, 30 * k, W - 60 * k, H - 60 * k);
  g.restore();
}
// a small square seal in vermilion with an abstract carved mark (a leaf and a dot, no letters); press 0..1 stamps it on. Current transform.
export function seal(P, x, y, size, { press = 1, seed = 11 } = {}) {
  if (press <= 0) return;
  const { g } = P, R = mulberry(seed), s = size, z = 1 + .2 * (1 - Math.min(1, press * 1.5));
  g.save(); g.translate(x + s / 2, y + s / 2); g.rotate(-.04); g.scale(z, z); g.globalAlpha *= Math.min(1, press * 2);
  const edge = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = c[i], q = c[(i + 1) % 4], u = j / 8; edge.push([(p[0] + (q[0] - p[0]) * u) * s / 2 + (R() - .5) * s * .03, (p[1] + (q[1] - p[1]) * u) * s / 2 + (R() - .5) * s * .03]); }
  const path = pathOf(edge, true); g.fillStyle = VERMILION; g.globalAlpha *= .9; g.fill(path);
  g.clip(path); g.strokeStyle = SILK; g.fillStyle = SILK; g.lineCap = 'round'; g.lineWidth = s * .06;
  g.strokeRect(-s * .36, -s * .36, s * .72, s * .72);
  g.beginPath(); g.moveTo(-s * .2, s * .2); g.quadraticCurveTo(-s * .2, -s * .22, s * .22, -s * .2); g.quadraticCurveTo(s * .18, s * .16, -s * .2, s * .2); g.stroke();   // a leaf
  g.beginPath(); g.moveTo(-s * .2, s * .2); g.lineTo(s * .06, -s * .04); g.lineWidth = s * .035; g.stroke();
  g.beginPath(); g.arc(s * .16, s * .16, s * .06, 0, 6.283); g.fill();
  for (let i = 0; i < 16; i++) { g.globalAlpha = .4 + R() * .4; g.beginPath(); g.arc((R() - .5) * s, (R() - .5) * s, s * (.006 + R() * .014), 0, 6.283); g.fill(); }   // where the paste did not take
  g.restore();
}

// ── words ──
// the title: a fine brown outline drawn first, then a wash of ink-brown (with a little green) filling the letters. reveal 0..1. Current transform.
// Returns its box.
export function silkTitle(P, text, x, y, size, { reveal = 1, col = '#3C3A22' } = {}) {
  const { g } = P, k = scaleOf(g); if (reveal <= 0) return null;
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const m = g.measureText(text), w = m.width, box = { x0: x - w / 2, y0: y - m.actualBoundingBoxAscent, x1: x + w / 2, y1: y + m.actualBoundingBoxDescent };
  const ln = clamp(reveal / .5), fl = clamp((reveal - .35) / .65);
  if (ln < 1) { g.beginPath(); g.rect(box.x0 - size * .2, box.y0 - size * .3, (w + size * .4) * ln, box.y1 - box.y0 + size * .6); g.clip(); }
  g.globalAlpha *= .92; g.lineWidth = 2.6 / k * Math.sqrt(k); g.strokeStyle = LINE; g.strokeText(text, x, y);
  if (fl > 0) { g.globalAlpha = .95 * fl; g.fillStyle = col; g.fillText(text, x, y); g.globalAlpha = .9; g.strokeText(text, x, y); }
  g.restore(); return box;
}
// subtitle on a strip of pale silk mounted in celadon, a fine brown line inside; text in dark ink, the speaker in vermilion. Same rules as
// brush.js P.subtitle: Korean breaks by characters (two lines at most), a translation (no hangul) by width at about 46px (three lines at most);
// throws on too many lines, on text too wide even at the smallest size, and (vertical) when the strip would reach into the Shorts UI.
export function silkSubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y, rim: 2 }), { g } = P, { x0, x1, top, h, k } = L;   // the shared layout (core/brush.js); only the panel is this style's own
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = 'rgba(80,60,30,.16)'; g.fillRect(x0 + 4 * k, top + 6 * k, x1 - x0, h);   // the strip lifts a little off the leaf
  g.fillStyle = MOUNT; g.fillRect(x0 - 2 * k, top - 2 * k, x1 - x0 + 4 * k, h + 4 * k);
  g.fillStyle = '#F3EAD0'; g.fillRect(x0 + 8 * k, top + 8 * k, x1 - x0 - 16 * k, h - 16 * k);
  g.lineWidth = 1.6 * k; g.strokeStyle = rgba(LINE, .75); g.strokeRect(x0 + 13 * k, top + 13 * k, x1 - x0 - 26 * k, h - 26 * k);
  g.restore();
  return subtitleText(P, L, { who, col: INK, whoCol: VERMILION });
}
