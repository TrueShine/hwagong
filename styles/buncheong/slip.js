// slip.js — buncheong (분청사기) drawing for hwagong: grey stoneware clay brushed with white slip in wide strokes (귀얄) so the clay shows
// between and inside them, shapes filled with slip and scratched out of it (조화) so the grey clay shows as the line, iron-brown brushwork
// (철화) for stripes, dots and big words, and a thin glaze over it all: a soft green sheen and a fine crackle (빙렬).
// Every grain, bristle, jitter and crack is seeded: the same t draws the same frame.
import { spline, strokePoly, wrapLines, wrapWidth } from '../../core/brush.js';
import { mulberry, clamp } from '../../core/lib.js';

export const CLAY = '#6B6E6A', DEEP = '#3D403E', SLIP = '#E7E2D3', CREAM = '#D5CDB8', IRON = '#5B3A26', RUST = '#8C5A36', GLAZE = '#B7C6AE';
const pathOf = (S, closed = true) => { const p = new Path2D(); S.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const CACHE = new Map(), once = (key, make) => CACHE.has(key) ? CACHE.get(key) : (CACHE.set(key, make()), CACHE.get(key));

// ── carving in: marks appear one after another ──
// Inside carving(s, f) the i-th mark drawn (a slip fill, a scratched line, an iron stroke) shows clamp(s - i) of itself, so a scene is scratched
// in stroke by stroke as s grows with time. The order is the drawing order, the same every frame. Outside carving every mark is whole.
let CARVE = null;
export function carving(s, f) { const prev = CARVE; CARVE = { s, i: 0 }; try { f(); } finally { CARVE = prev; } }
const mark = () => CARVE ? clamp(CARVE.s - CARVE.i++) : 1;
// the first part (k 0..1) of a polyline, by length
function head(S, k) {
  if (k >= 1) return S; if (k <= 0 || S.length < 2) return [];
  const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const want = L[L.length - 1] * k, out = [S[0]];
  for (let i = 1; i < S.length; i++) {
    if (L[i] < want) { out.push(S[i]); continue; }
    const u = (want - L[i - 1]) / ((L[i] - L[i - 1]) || 1); out.push([S[i - 1][0] + (S[i][0] - S[i - 1][0]) * u, S[i - 1][1] + (S[i][1] - S[i - 1][1]) * u]); break;
  }
  return out;
}

// ── the clay and the slip brushing ──
// clay: grey stoneware with dark and light grains and iron specks, made once per frame size
function clayTex(W, H) {
  return once(`clay${W}x${H}`, () => {
    const c = canvas(W, H), t = c.getContext('2d'), R = mulberry(311), a = W * H / (1080 * 1920);
    t.fillStyle = CLAY; t.fillRect(0, 0, W, H);
    for (let i = 0; i < 90 * a; i++) { const x = R() * W, y = R() * H, r = 60 + R() * 260, gr = t.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, R() < .5 ? 'rgba(40,42,40,.10)' : 'rgba(150,150,140,.10)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); t.fillStyle = gr; t.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < 9000 * a; i++) { const r = R(); t.fillStyle = r < .45 ? 'rgba(28,30,28,.20)' : r < .9 ? 'rgba(160,160,150,.16)' : 'rgba(92,58,36,.5)'; t.fillRect(R() * W, R() * H, 1 + R() * 2, 1 + R() * 2); }
    return c;
  });
}
// slip as a fill for shapes: a small tile of white slip with horizontal brush streaks, repeated; it moves with the shape that wears it
function slipTile() {
  return once('sliptile', () => {
    const c = canvas(360, 360), t = c.getContext('2d'), R = mulberry(77);
    t.fillStyle = SLIP; t.fillRect(0, 0, 360, 360);
    for (let i = 0; i < 70; i++) { const y = R() * 360, w = .6 + R() * 2.4; t.fillStyle = R() < .6 ? `rgba(160,156,140,${.10 + R() * .18})` : `rgba(255,253,244,${.3 + R() * .4})`; t.fillRect(0, y, 360, w); }
    for (let i = 0; i < 260; i++) { t.fillStyle = R() < .7 ? 'rgba(90,92,88,.25)' : 'rgba(92,58,36,.35)'; t.fillRect(R() * 360, R() * 360, 1.2, 1.2); }
    return c;
  });
}
const slipPattern = g => g.createPattern(slipTile(), 'repeat');
// the bare clay as a fill fixed to the screen, whatever the transform (scraped-back ground, a doorway): it belongs to the pot, not the figure
export function clayPattern(P) { const { g, W, H } = P, p = g.createPattern(clayTex(W, H), 'no-repeat'); p.setTransform(g.getTransform().inverse()); return p; }

// one gwiyal stroke as an image: a wide band of slip with ragged edges, bristle tracks where the clay shows through, a dry broken tail
function strokeImage(w, h, seed, dry = .25) {
  return once(`stroke${w}x${h}:${seed}:${dry}`, () => {
    const pad = Math.ceil(h * .35), c = canvas(w, h + 2 * pad), t = c.getContext('2d'), R = mulberry(seed), cy = pad + h / 2;
    const pts = []; for (let i = 0; i <= 12; i++) pts.push([w * i / 12, cy + (R() - .5) * h * .18]);
    t.fillStyle = SLIP; t.globalAlpha = .86 + R() * .12; t.fill(pathOf(strokePoly(spline(pts, false, 8), h, { t0: .07, t1: .12 + dry * .3, jit: .35, seed: seed * 3 + 1, min: .55 })));
    t.globalAlpha = 1; t.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < h * .3; i++) {   // bristle tracks: thin lines along the stroke where less slip landed
      const y = cy + (R() - .5) * h * .9, x0 = R() * w * .5, x1 = Math.min(w, x0 + w * (.15 + R() * .5)), a = .08 + R() * .2;
      t.strokeStyle = R() < .7 ? `rgba(107,110,106,${a})` : `rgba(255,252,240,${a})`; t.lineWidth = .6 + R() * 1.8;
      t.beginPath(); t.moveTo(x0, y); t.bezierCurveTo(x0 + (x1 - x0) * .3, y + (R() - .5) * 8, x0 + (x1 - x0) * .7, y + (R() - .5) * 8, x1, y + (R() - .5) * 6); t.stroke();
    }
    t.globalCompositeOperation = 'destination-out';   // the dry tail: the brush runs out, the slip breaks into tapering bristle gaps
    t.lineCap = 'round';
    for (let i = 0; i < h * .9 * dry + 4; i++) {
      const y = cy + (R() - .5) * h * .9, x1 = w + 10, x0 = w * (1 - (.08 + dry * .7) * (.3 + R() * .7));
      t.strokeStyle = `rgba(0,0,0,${.6 + R() * .4})`; t.lineWidth = 1 + R() * 3.5;
      t.beginPath(); t.moveTo(x0, y); t.quadraticCurveTo((x0 + x1) / 2, y + (R() - .5) * 6, x1, y + (R() - .5) * 10); t.stroke();
    }
    t.globalCompositeOperation = 'source-over';
    return { c, pad };
  });
}
// the rows of one brushing: wide strokes from top to bottom, each a little uneven in length, angle and height; coverage < 1 for a sparse,
// hurried brushing that leaves much more clay (night). Same seed, same rows.
function rows(W, H, seed, coverage) {
  return once(`rows${W}x${H}:${seed}:${coverage}`, () => {
    const R = mulberry(seed), n = 15, rh = H / n, out = [];
    for (let i = 0; i < n; i++) {
      const skip = R() > coverage + .25, h = Math.round(rh * (coverage < 1 ? .5 + R() * .5 : 1.05 + R() * .35)), x0 = -60 + R() * 70, len = (W - x0) * (coverage < 1 ? .45 + R() * .5 : .82 + R() * .3);
      const dir = i % 2 ? -1 : 1, img = strokeImage(Math.round(len), h, seed * 100 + i, coverage < 1 ? .5 : .15 + R() * .3);
      out.push({ y: i * rh, rh, cy: i * rh + rh / 2 + (R() - .5) * rh * .3, h, x0: dir > 0 ? x0 : W - x0 - len, len, dir, tilt: (R() - .5) * .025, img, skip, jag: Array.from({ length: 12 }, () => R()) });
    }
    return out;
  });
}
// the ground: clay brushed with slip. k (0..1) sweeps it in row by row, top to bottom, each row brushed along its direction — drawn over
// whatever is on the canvas, so it is also the scene change (귀얄 덮기). Screen space, whatever the transform.
export function ground(P, { seed = 1, k = 1, coverage = 1 } = {}) {
  const { g, W, H } = P, tex = clayTex(W, H), R = rows(W, H, seed, coverage), n = R.length;
  const prog = i => k >= 1 ? 1 : clamp((k - i / n * .55) / .45);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const reveal = (r, p) => {   // the part of a row the brush has passed, with a bristly leading edge
    const e = r.dir > 0 ? -60 + (W + 120) * p : W + 60 - (W + 120) * p, s = r.dir > 0 ? -80 : W + 80, y0 = r.y - r.rh * .5, y1 = r.y + r.rh * 1.5;
    const pts = [[s, y0]]; r.jag.forEach((j, q) => pts.push([e + r.dir * (j - .5) * 40, y0 + (y1 - y0) * q / (r.jag.length - 1)])); pts.push([s, y1]);
    return pathOf(pts);
  };
  for (let i = 0; i < n; i++) {   // first the clay of every row the brush has reached
    const r = R[i], p = prog(i); if (p <= 0) continue;
    g.save(); g.beginPath(); g.rect(0, r.y - .5, W, r.rh + 1); g.clip(); if (p < 1) g.clip(reveal(r, p));
    g.drawImage(tex, 0, 0); g.restore();
  }
  for (let i = 0; i < n; i++) {   // then the strokes, which overlap a little
    const r = R[i], p = prog(i); if (p <= 0 || r.skip) continue;
    g.save(); if (p < 1) g.clip(reveal(r, p));
    g.translate(r.x0 + (r.dir < 0 ? r.len : 0), r.cy); g.rotate(r.tilt); g.scale(r.dir, 1);
    g.drawImage(r.img.c, 0, -r.img.c.height / 2); g.restore();
  }
  g.restore();
}

// ── marks ──
// a shape filled with slip: brushed across from left to right as it carves in; the clay shows faintly along its edge
export function slipFill(P, S, { alpha = 1, edge = .22, halo = 0 } = {}) {
  const m = mark(); if (m <= 0) return;
  const { g } = P, p = pathOf(S);
  g.save();
  if (m < 1) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of S) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } g.beginPath(); g.rect(x0 - 2, y0 - 2, (x1 - x0 + 4) * m, y1 - y0 + 4); g.clip(); }
  if (halo > 0) { g.save(); g.strokeStyle = clayPattern(P); g.lineWidth = halo; g.lineJoin = 'round'; g.stroke(p); g.restore(); }   // 박지: the slip scraped away round the shape
  g.globalAlpha *= alpha; g.fillStyle = slipPattern(g); g.fill(p);
  if (edge > 0) { g.clip(p); g.globalAlpha *= edge; g.strokeStyle = CLAY; g.lineWidth = 9; g.lineJoin = 'round'; g.stroke(p); }
  g.restore();
}
// a scratched line (조화): a groove through the slip, dark at its edges, the grey clay at its bottom; it is drawn along as it carves in.
// Jitter is seeded by the point's place in the line, so a moving figure keeps its hand-made wobble.
export function scratch(P, pts, w = 4, { closed = false, smooth = true, seed = 1, wob = 1.4 } = {}) {
  const m = mark(); if (m <= 0 || pts.length < 2) return;
  const R = mulberry(seed), S0 = (smooth ? spline(pts, closed, 8) : closed ? [...pts, pts[0]] : pts).map(([x, y]) => [x + (R() - .5) * wob, y + (R() - .5) * wob]);
  const S = head(S0, m); if (S.length < 2) return;
  const { g } = P, p = pathOf(S, false);
  g.save(); g.setLineDash([]); g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = DEEP; g.lineWidth = w; g.stroke(p);
  g.strokeStyle = CLAY; g.lineWidth = w * .42; g.globalAlpha *= .9; g.stroke(p);
  g.restore();
}
// a shape: slip fill and its scratched outline (the usual way to draw a thing in this style)
export function piece(P, S, { w = 4.5, seed = 1, alpha = 1, raw = false, n = 8, halo = 0 } = {}) {
  const T = raw ? S : spline(S, true, n);
  slipFill(P, T, { alpha, halo }); scratch(P, T, w, { closed: true, smooth: false, seed });
  return T;
}
// iron-brown brushwork (철화): a tapering stroke, a little uneven, the brown pooling darker in the middle
export function iron(P, pts, w = 14, { seed = 3, t0 = .15, t1 = .35, jit = .4, alpha = .94 } = {}) {
  const m = mark(); if (m <= 0) return;
  const S = head(spline(pts, false, 8), m); if (S.length < 2) return;
  const { g } = P;
  g.save(); g.globalAlpha *= alpha; g.fillStyle = IRON; g.fill(pathOf(strokePoly(S, w, { seed, t0, t1, jit, min: .2 })));
  g.globalAlpha *= .45; g.fillStyle = RUST; g.fill(pathOf(strokePoly(S.map(([x, y]) => [x + w * .08, y - w * .1]), w * .45, { seed: seed + 7, t0, t1, jit: .6, min: .1 })));
  g.restore();
}
// an iron dot or blob (eyes, spots, red-bean porridge): a seeded wobbly round
export function dot(P, x, y, r, { seed = 5, color = IRON, ry = r } = {}) {
  const m = mark(); if (m <= 0) return;
  const R = mulberry(seed), { g } = P, pts = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283, q = 1 + (R() - .5) * .22; return [x + Math.cos(a) * r * q * m, y + Math.sin(a) * ry * q * m]; });
  g.save(); g.fillStyle = color; g.fill(pathOf(spline(pts, true, 4))); g.restore();
}
// a flat fill in iron (hair, wood, dung, porridge): iron with a lighter rust pooling, and its scratched edge if w > 0
export function ironFill(P, S, { w = 0, seed = 2, raw = false } = {}) {
  const m = mark(); if (m <= 0) return;
  const { g } = P, T = raw ? S : spline(S, true, 8), p = pathOf(T);
  g.save(); g.globalAlpha *= m; g.fillStyle = IRON; g.fill(p); g.clip(p);
  const R = mulberry(seed); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of T) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  g.globalAlpha *= .35; g.fillStyle = RUST; for (let i = 0; i < 5; i++) { const cx = x0 + R() * (x1 - x0), cy = y0 + R() * (y1 - y0), r = (x1 - x0 + y1 - y0) * (.08 + R() * .12); g.beginPath(); g.ellipse(cx, cy, r, r * .6, R() * 3, 0, 6.283); g.fill(); }
  g.restore();
  if (w > 0) { const c = CARVE; CARVE = null; scratch(P, T, w, { closed: true, smooth: false, seed }); CARVE = c; }
}

// ── the glaze ──
// fine crackle: short broken lines that branch, made once per frame size, fixed to the screen
function crackle(W, H) {
  return once(`crk${W}x${H}`, () => {
    const c = canvas(W, H), t = c.getContext('2d'), R = mulberry(909), a = W * H / (1080 * 1920);
    t.lineCap = 'round';
    for (let i = 0; i < 520 * a; i++) {
      let x = R() * W, y = R() * H, ang = R() * 6.283; t.strokeStyle = R() < .8 ? `rgba(48,46,40,${.16 + R() * .16})` : 'rgba(255,250,235,.18)'; t.lineWidth = .7 + R() * .6;
      t.beginPath(); t.moveTo(x, y);
      for (let k = 0; k < 4 + R() * 6; k++) { ang += (R() - .5) * 1.6; const l = 14 + R() * 40; x += Math.cos(ang) * l; y += Math.sin(ang) * l; t.lineTo(x, y); }
      t.stroke();
    }
    return c;
  });
}
// the glaze over everything: a faint green-grey wash, the curve of the pot darkening the edges, a slow soft sheen crossing, the crackle
export function glaze(P, t = 0) {
  const { g, W, H } = P;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(196,212,190,.35)'; g.fillRect(0, 0, W, H);
  const v = g.createRadialGradient(W * .45, H * .42, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .72);
  v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(70,74,66,.38)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  const u = ((t * .05) % 1.5) - .25, gs = g.createLinearGradient(0, 0, W * .8, H), c01 = x => clamp(x);
  gs.addColorStop(c01(u - .12), 'rgba(255,255,250,0)'); gs.addColorStop(c01(u), 'rgba(250,255,245,.13)'); gs.addColorStop(c01(u + .12), 'rgba(255,255,250,0)');
  g.fillStyle = gs; g.fillRect(0, 0, W, H);
  g.drawImage(crackle(W, H), 0, 0);
  g.restore();
}

// ── words ──
// a band of slip brushed once across, for subtitles and titles to sit on
function band(P, x0, y0, w, h, seed) {
  const { g } = P, img = strokeImage(Math.round(w + 40), Math.round(h), seed, .12);
  g.drawImage(img.c, x0 - 20, y0 - img.pad);
}
// subtitle on a brushed slip band, the words scratched (dark clay), the speaker in iron. Same rules as brush.js P.subtitle: Korean breaks by
// characters (two lines at most), a translation (no hangul) by width at about 46px (three lines at most); throws on too many lines, on text too
// wide even at the smallest size, and (vertical) when the band would reach into the Shorts UI. Returns the band and its line count.
export function slipSubtitle(P, text, { who, y } = {}) {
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
  g.fillStyle = 'rgba(61,64,62,.55)'; g.beginPath(); g.roundRect(x0, top, x1 - x0, h, 14 * k); g.fill();   // a darker clay bed so the band reads on any ground
  g.globalAlpha = .97; band(P, x0, top, x1 - x0, h, 4000 + lines.length * 17 + Math.round(h)); g.globalAlpha = 1;
  g.font = `700 ${fs}px ${P.bodyFont}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const total = widest * fs / 50, tx0 = (x0 + x1) / 2 - total / 2;
  lines.forEach((l, i) => {
    const ly = top + h / 2 + (i - (lines.length - 1) / 2) * lh + 2 * k; let tx = tx0;
    if (who && i === 0) { g.fillStyle = IRON; g.fillText(who, tx, ly); }
    if (who) tx += whoW * fs / 50;
    g.fillStyle = '#2E302E'; g.fillText(l, tx, ly);
  });
  g.restore();
  return { x0, y0: top, x1, y1: top + h, lines: lines.length, textX1: tx0 + total };
}
// letters scratched out of the slip: a slip band behind, the letters in dark clay with a lighter clay floor; k (0..1) scratches them in from
// the left. Draws where the transform puts it. Returns the box of the letters.
export function scratchTitle(P, text, x, y, size, { k = 1, bandSeed = 61, backing = true } = {}) {
  const { g } = P;
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const w = g.measureText(text).width, x0 = x - w / 2;
  if (backing) band(P, x0 - size * .5, y - size * .78, w + size, size * 1.5, bandSeed);
  if (k < 1) { g.beginPath(); g.rect(x0 - size, y - size, (w + size * 2) * clamp(k), size * 2); g.clip(); }
  g.lineWidth = size * .09; g.strokeStyle = DEEP; g.strokeText(text, x, y); g.fillStyle = DEEP; g.fillText(text, x, y);
  g.fillStyle = CLAY; g.fillText(text, x + size * .018, y + size * .022);   // the floor of the groove
  g.restore();
  return { x0, y0: y - size * .6, x1: x0 + w, y1: y + size * .6 };
}
// a big word painted in iron (의성어): brown letters with the brush's lighter pooling, on a quick dab of slip; s is a pop scale (0..1.2)
export function ironWord(P, text, x, y, size, { s = 1, rot = 0, backing = true, seed = 71 } = {}) {
  if (s <= 0) return null;
  const { g } = P;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const w = g.measureText(text).width;
  if (backing) band(P, -w / 2 - size * .4, -size * .7, w + size * .8, size * 1.4, seed);
  g.lineWidth = size * .06; g.strokeStyle = IRON; g.strokeText(text, 0, 0); g.fillStyle = IRON; g.fillText(text, 0, 0);
  g.globalAlpha = .4; g.fillStyle = RUST; g.fillText(text, -size * .03, -size * .04); g.globalAlpha = 1;
  g.fillStyle = IRON; g.fillText(text, size * .02, size * .02);
  g.restore();
  // the box of what is painted: the slip band (20px brush overrun each side, the stroke wanders ±.09 of its height) turned by rot, or the bare glyphs
  const hw = (backing ? w / 2 + size * .4 + 20 : w / 2) * s, hh = (backing ? size * .85 : size * .6) * s, c = Math.abs(Math.cos(rot)), n = Math.abs(Math.sin(rot));
  const ex = hw * c + hh * n, ey = hw * n + hh * c;
  return { x0: x - ex, y0: y - ey, x1: x + ex, y1: y + ey };
}
