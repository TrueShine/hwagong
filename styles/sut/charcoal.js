// charcoal.js — sut (charcoal drawing) for hwagong: warm grey charcoal paper with a tooth and faint laid lines, quick loose charcoal lines
// that the paper's grain breaks up, tone rubbed in with a finger, and lights lifted back out with an eraser. Figures are lifted out of the
// rubbed ground, then drawn round with two or three quick passes that overshoot their ends.
// Marks appear in drawing order (drawOn: lines run along their length, rubbing darkens in, the eraser drags along), an old drawing can stay
// behind as a smudged ghost (ghost), and every grain, wobble and overshoot is seeded: the same t draws the same picture.
import { spline, strokePoly, pathOf, scaleOf, screenPattern, subtitleLayout, subtitleText, kit } from '../../core/brush.js';
import { mulberry, hash, clamp } from '../../core/lib.js';

export const PAPER = '#CFC7B9', LIFT = '#DED7CA', CHAR = '#1A1816', DEEP = '#2C2824', MID = '#5E574F', SOFT = '#8C847A', HAZE = '#B1A89C',
  TOOTH = '#9E958A', WARM = '#6E6152', EDGE = '#3A342E';

// ── the paper: made once per frame size. sheet: the bare paper (its colour, a soft mottle, a vignette); heavy/light: charcoal as it sits on
// the tooth (black where the paper's peaks take it, holes in the valleys; light pressure leaves more holes), a little larger than the frame
// (pad) so a pattern fixed to the screen never shows an edge; tooth: the grain multiplied over the finished frame.
const TEX = new Map();
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
function textures(W, H) {
  const key = `${W}x${H}`; if (TEX.has(key)) return TEX.get(key);
  const m = Math.min(W, H) / 1080, pad = Math.ceil(80 * m), w = W + 2 * pad, h = H + 2 * pad, R = mulberry(8181);
  const grid = (cell) => { const gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2, a = new Float32Array(gw * gh); for (let i = 0; i < a.length; i++) a[i] = R(); return { a, gw, cell }; };
  const at = ({ a, gw, cell }, x, y) => {   // bilinear: the tooth is round bumps, not square pixels
    const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0, u = fx - ix, v = fy - iy, i = iy * gw + ix;
    return (a[i] * (1 - u) + a[i + 1] * u) * (1 - v) + (a[i + gw] * (1 - u) + a[i + gw + 1] * u) * v;
  };
  const fine = grid(Math.max(1, 2.1 * m)), mid = grid(6 * m), coarse = grid(26 * m);
  const val = new Float32Array(w * h), tv = new Float32Array(w * h), laid = 4.6 * m, chain = 118 * m;
  for (let y = 0; y < h; y++) {
    const ly = .5 + .5 * Math.cos(y / laid * 6.283);   // laid lines: the fine ribs of charcoal paper
    for (let x = 0; x < w; x++) {
      const ch = Math.max(0, 1 - Math.abs((x % chain) - chain / 2) / (2.2 * m)) * .05, f = at(fine, x, y), md = at(mid, x, y);   // and the far-apart chain lines
      val[y * w + x] = .6 * f + .28 * md + .12 * at(coarse, x, y) + .04 * ly - ch; tv[y * w + x] = .85 * f + .15 * md + .03 * ly;
    }
  }
  const mk = (cw, chh) => { const c = document.createElement('canvas'); c.width = cw; c.height = chh; return c; };
  const heavy = mk(w, h), light = mk(w, h), tooth = mk(W, H), sheet = mk(W, H);
  const [cr, cg, cb] = [0x1A, 0x18, 0x16];
  for (const [cv, lo, hi] of [[heavy, .25, .38], [light, .37, .5]]) {
    const t = cv.getContext('2d'), id = t.createImageData(w, h), d = id.data;
    for (let i = 0; i < w * h; i++) { d[i * 4] = cr; d[i * 4 + 1] = cg; d[i * 4 + 2] = cb; d[i * 4 + 3] = 255 * sstep(lo, hi, val[i]); }
    t.putImageData(id, 0, 0);
  }
  { const t = tooth.getContext('2d'), id = t.createImageData(W, H), d = id.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = tv[(y + pad) * w + x + pad], f = 255 * (1 - .08 * sstep(.48, .3, v)), i = (y * W + x) * 4; d[i] = f; d[i + 1] = f * .99; d[i + 2] = f * .97; d[i + 3] = 255; }
    t.putImageData(id, 0, 0); }
  { const t = sheet.getContext('2d'); t.fillStyle = PAPER; t.fillRect(0, 0, W, H);
    for (let i = 0; i < 46 * W * H / (1080 * 1920); i++) {   // the sheet took its tone a little unevenly
      const x = R() * W, y = R() * H, r = (120 + R() * 300) * m, gr = t.createRadialGradient(x, y, 0, x, y, r), lite = R() < .5;
      gr.addColorStop(0, lite ? `rgba(236,230,218,${.10 + R() * .10})` : `rgba(120,108,92,${.05 + R() * .06})`); gr.addColorStop(1, 'rgba(160,150,135,0)');
      t.fillStyle = gr; t.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    const M = Math.max(W, H), v = t.createRadialGradient(W / 2, H * .45, M * .32, W / 2, H / 2, M * .78);
    v.addColorStop(0, 'rgba(90,80,66,0)'); v.addColorStop(1, 'rgba(90,80,66,.24)'); t.fillStyle = v; t.fillRect(0, 0, W, H); }
  const out = { heavy, light, tooth, sheet, pad, m }; TEX.set(key, out); return out;
}
const grainOf = (P, heavy) => { const T = textures(P.W, P.H); return screenPattern(P.g, heavy ? T.heavy : T.light, -T.pad, -T.pad); };
const paperOf = P => screenPattern(P.g, textures(P.W, P.H).sheet, 0, 0);

// the bare sheet over the whole frame (start every frame with it), and the tooth multiplied over everything (call last, before the words)
export function paper(P) { const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.globalCompositeOperation = 'source-over'; g.drawImage(textures(W, H).sheet, 0, 0); g.restore(); }
export function finish(P) { const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .8; g.drawImage(textures(W, H).tooth, 0, 0); g.restore(); }

// ── drawing on, and ghosts. The level lives on the painter (kit), never in a module variable.
// drawOn(P, k, f, { n }): the marks f makes appear one after another as k goes 0 → 1 (n: about how many marks; 0: a seeded order). Nested,
// the inner level is k times the outer one, and the outer count carries on after it. ghost(P, a, f): f's marks drawn as the smudged trace an
// erased drawing leaves (alpha a, blurred); a ghost lifts nothing with the eraser.
const rv = P => kit(P, 'sut', () => ({ on: 1, order: 0, idx: 0, ga: 1, gb: 0 }));
export function drawOn(P, k, f, { n = 0 } = {}) {
  const R = rv(P), keep = { on: R.on, order: R.order, idx: R.idx }; Object.assign(R, { on: clamp(k) * keep.on, order: n, idx: 0 });
  try { f(); } finally { Object.assign(R, keep); }
}
export function ghost(P, a, f, blur = 3) {
  const R = rv(P), keep = { ga: R.ga, gb: R.gb }; Object.assign(R, { ga: keep.ga * clamp(a), gb: keep.gb + blur });
  try { if (R.ga > .004) f(); } finally { Object.assign(R, keep); }
}
const local = P => { const R = rv(P), i = R.idx++; if (R.on >= 1) return 1; const h = R.order ? Math.min(1, i / R.order) : hash(i + 1); return clamp((R.on - .72 * h) / .28); };
// redraw(P, u, A, B, v): the hand rubs drawing A out and draws B in its place (u 0 → 1); A stays as a ghost, which v (0 → 1) fades away
export function redraw(P, u, A, B, v = 0) {
  if (u <= 0) return A();
  if (u < 1) ghost(P, (1 - .78 * Math.min(1, u * 1.5)) * (1 - v), A, 4 * u); else ghost(P, .22 * (1 - v), A, 4);
  drawOn(P, clamp(u * 1.25 - .1), B, { n: 40 });
}

// ── helpers ──
function densify(pts, step = 8) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  out.push(pts[pts.length - 1]); return out;
}
// the first fraction r of a polyline, by length
export function cut(S, r) {
  if (r >= 1) return S; if (r <= 0) return [];
  const d = [0]; for (let i = 1; i < S.length; i++) d.push(d[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const L = d[d.length - 1] * r, out = [S[0]];
  for (let i = 1; i < S.length; i++) {
    if (d[i] <= L) { out.push(S[i]); continue; }
    const u = (L - d[i - 1]) / (d[i] - d[i - 1] || 1); out.push([S[i - 1][0] + (S[i][0] - S[i - 1][0]) * u, S[i - 1][1] + (S[i][1] - S[i - 1][1]) * u]); break;
  }
  return out;
}
// charcoal on the tooth: fill a path with the grain (heavy or light pressure), softened by blur (local units) and by a ghost's blur
function rubIn(P, path, { a = 1, heavy = true, blur = 0, rule = 'nonzero' } = {}) {
  const { g } = P, R = rv(P), b = blur * scaleOf(g) + R.gb * textures(P.W, P.H).m;
  g.save(); g.filter = b > .3 ? `blur(${b.toFixed(2)}px)` : 'none'; g.globalAlpha *= a * R.ga; g.fillStyle = grainOf(P, heavy); g.fill(path, rule); g.restore();
}
// the eraser: the bare paper drawn back over a path (a little of the charcoal always stays: a < 1)
function lifted(P, path, { a = .9, blur = 0 } = {}) {
  const { g } = P; if (rv(P).ga < 1) return;
  g.save(); const b = blur * scaleOf(g); g.filter = b > .3 ? `blur(${b.toFixed(2)}px)` : 'none'; g.globalAlpha *= a; g.fillStyle = paperOf(P); g.fill(path); g.restore();
}

// ── marks ──
// a quick charcoal line through pts: passes overlapping strokes (the first firm, the rest lighter and a little off), each running a little
// past its ends (over); closed shapes are drawn round and past the start. wob: how far the passes wander (local units). The first pass is
// pressed hard (heavy grain), the others are light and break up on the tooth (heavy: all of them hard). Drawn on along its length.
export function line(P, pts, w = 3, o = {}) {
  const r = local(P); if (r <= 0) return;
  const { seed = 1, passes = 3, wob = 2.2, over = .1, a = 1, smooth = true, closed = false, heavy = false, t0 = .08, t1 = .3, blur = 0 } = o;
  const R = mulberry(seed * 977 + 13), n = pts.length;
  const base = closed ? [...pts, pts[0], [pts[0][0] + (pts[1 % n][0] - pts[0][0]) * .3, pts[0][1] + (pts[1 % n][1] - pts[0][1]) * .3]] : pts;
  for (let p = 0; p < passes; p++) {
    const q = base.map(([x, y]) => [x + (R() - .5) * 2 * wob * (p ? 1.4 : .6), y + (R() - .5) * 2 * wob * (p ? 1.4 : .6)]);
    const f0 = over * (.4 + R()), f1 = over * (.4 + R()), ww = w * (p ? .4 + R() * .4 : 1), aa = a * (p ? .32 + R() * .3 : .92);
    const ext = (u, v, f) => [u[0] + (u[0] - v[0]) * f, u[1] + (u[1] - v[1]) * f];
    if (q.length > 1) { q[0] = ext(q[0], q[1], f0); q[q.length - 1] = ext(q[q.length - 1], q[q.length - 2], f1); }
    const S = cut(smooth && q.length > 2 ? spline(q, false, 8) : densify(q), r);
    if (S.length < 2) continue;
    rubIn(P, pathOf(strokePoly(S, ww, { t0, t1, jit: .5, seed: seed + p * 17, min: .18 })), { a: aa, heavy: heavy || !p, blur: blur + .35 });
  }
}
// tone rubbed in with a finger: the shape filled with the grain, softened; heavy: pressed in hard (fewer holes)
export function smudge(P, S, { a = .35, blur = 8, smooth = true, heavy = false, rule } = {}) {
  const r = local(P); if (r <= 0) return;
  rubIn(P, S instanceof Path2D ? S : pathOf(smooth ? spline(S, true, 6) : S), { a: a * r, heavy, blur, rule });
}
// a wide area rubbed in (sky, a wall, a hillside): alpha a at y0 fading to a1 at y1 (local units), with the finger's streaks along ang
export function rub(P, S, { a = .5, a1 = a, y0 = 0, y1 = 1000, blur = 14, seed = 1, streaks = 14, ang = 0, smooth = false } = {}) {
  const r = local(P); if (r <= 0) return;
  const { g } = P, path = S instanceof Path2D ? S : pathOf(smooth ? spline(S, true, 6) : S), R = mulberry(seed * 31 + 7), N = 26;
  g.save(); g.clip(path);
  for (let i = 0; i < N; i++) {   // thin bands of tone, blurred together into one even gradient
    const u = i / (N - 1), ya = y0 + (y1 - y0) * (i - .5) / (N - 1), yb = y0 + (y1 - y0) * (i + .5) / (N - 1), p = new Path2D();
    const top = Math.min(ya, yb) - (i === 0 ? 5000 : 0), bot = Math.max(ya, yb) + (i === N - 1 ? 5000 : 0); p.rect(-5000, top, 10000, bot - top);
    rubIn(P, p, { a: r * (a + (a1 - a) * u) * .8, heavy: true, blur });
  }
  const c = Math.cos(ang), s = Math.sin(ang);
  for (let i = 0; i < streaks * 3; i++) {   // where the finger dragged: short soft strokes, darker and lighter
    const cx = R() * 1800 - 300, cy = y0 + R() * (y1 - y0), Ls = 60 + R() * 170, wd = 8 + R() * 18, wv = (R() - .5) * 16, dark = R() < .6;
    const pts = [[cx - c * Ls, cy - s * Ls], [cx + s * wv, cy - c * wv], [cx + c * Ls, cy + s * Ls]], poly = pathOf(strokePoly(spline(pts, false, 6), wd, { t0: .35, t1: .35, seed: i + seed, jit: .4, min: .1 }));
    if (dark) rubIn(P, poly, { a: r * (a + a1) * .5 * (.12 + R() * .14), heavy: false, blur: blur * .35 }); else lifted(P, poly, { a: r * (.1 + R() * .12), blur: blur * .35 });
  }
  g.restore();
}
// the side of a shape away from the light rubbed darker: the shape less itself moved toward the light (dx, dy: the light is at -dx, -dy)
export function shadeIn(P, S, { dx = 12, dy = 9, a = .35, blur = 6 } = {}) {
  const r = local(P); if (r <= 0) return;
  const { g } = P, p = pathOf(S), q = new Path2D(); q.rect(-1e4, -1e4, 2e4, 2e4); q.addPath(p, new DOMMatrix([1, 0, 0, 1, -dx, -dy]));
  g.save(); g.clip(p); rubIn(P, q, { a: a * r, heavy: false, blur, rule: 'evenodd' }); g.restore();
}
// quick hatching inside a shape: strokes at angle ang, gap apart, each flicked from one end (drawn on in order)
export function hatch(P, S, { ang = .8, gap = 14, w = 2, a = .5, seed = 1, len = 1, smooth = false } = {}) {
  const r = local(P); if (r <= 0) return;
  const { g } = P, SS = smooth ? spline(S, true, 6) : S, R = mulberry(seed * 13 + 5);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of SS) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, D = Math.hypot(x1 - x0, y1 - y0) / 2, c = Math.cos(ang), s = Math.sin(ang), list = [];
  for (let v = -D; v < D; v += gap * (.7 + R() * .6)) { const l = D * len * (.6 + R() * .5), off = (R() - .5) * D * .5, bend = (R() - .5) * gap * .8; list.push([v, l, off, bend, .5 + R() * .7, R()]); }
  g.save(); g.clip(pathOf(SS));
  const shown = Math.ceil(list.length * r);
  list.slice(0, shown).forEach(([v, l, off, bend, ww, aa], i) => {
    const px = cx - s * v + c * off, py = cy + c * v + s * off, pts = [[px - c * l, py - s * l], [px - s * bend, py + c * bend], [px + c * l, py + s * l]];
    rubIn(P, pathOf(strokePoly(spline(pts, false, 5), w * ww, { t0: .05, t1: .6, seed: seed + i, jit: .4, min: .1 })), { a: a * (.5 + aa * .5), heavy: false });
  });
  g.restore();
}
// the eraser dragged through pts (w wide): the paper comes back, softly edged, a little charcoal left in it
export function erase(P, pts, w, { seed = 1, a = .88, soft = 1.2, smooth = true } = {}) {
  const r = local(P); if (r <= 0) return;
  const S = cut(smooth && pts.length > 2 ? spline(pts, false, 8) : densify(pts), r); if (S.length < 2) return;
  lifted(P, pathOf(strokePoly(S, w, { t0: .12, t1: .18, jit: .25, seed, min: .55 })), { a, blur: soft });
}
// a whole shape lifted back to paper (a figure taken out of the rubbed ground before it is drawn round, a lit window)
export function lift(P, S, { a = .93, blur = 0, smooth = false } = {}) {
  const r = local(P); if (r <= 0) return;
  lifted(P, S instanceof Path2D ? S : pathOf(smooth ? spline(S, true, 6) : S), { a: a * r, blur });
}
// a soft round light lifted out (the sun, a lamp): rings of eraser, strongest in the middle
export function glow(P, x, y, rad, { a = .8, rings = 4 } = {}) {
  const r = local(P); if (r <= 0) return;
  for (let i = rings; i >= 1; i--) { const p = new Path2D(); p.ellipse(x, y, rad * i / rings * 1.6, rad * i / rings * 1.6, 0, 0, 6.283); lifted(P, p, { a: a * r * (1 - (i - 1) / rings) * .55, blur: rad * .35 * i / rings }); }
}

// ── the eraser wipe between scenes: a band sweeping left to right on a slant, pushing a smear of dust ahead and leaving clean paper streaks.
// c: where the band's centre crosses the top of the frame (screen px); returns the edge's x at a screen y, for clipping the two scenes.
export function wipeEdge(P, c) { const sl = .32 * P.W; return y => c - sl * (y / P.H); }
export function wipeBand(P, c) {
  const { g, W, H } = P, m = Math.min(W, H) / 1080, e = wipeEdge(P, c), R = mulberry(606);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const band = (dx0, dx1) => { const p = new Path2D(); p.moveTo(e(0) + dx0, 0); p.lineTo(e(0) + dx1, 0); p.lineTo(e(H) + dx1, H); p.lineTo(e(H) + dx0, H); p.closePath(); return p; };
  rubIn(P, band(0, 70 * m), { a: .45, heavy: false, blur: 20 });   // the dust pushed ahead of the eraser
  lifted(P, band(-140 * m, 0), { a: .55, blur: 6 });
  for (let i = 0; i < 9; i++) {   // the eraser's own streaks
    const y = R() * H, l = (60 + R() * 140) * m, x = e(y) - R() * 120 * m, p = new Path2D();
    p.rect(x - l, y, l, (3 + R() * 8) * m); lifted(P, p, { a: .45, blur: 1.5 });
  }
  g.restore();
}

// ── words: an erased patch with charcoal letters on it ──
// the subtitle: a patch rubbed clean with the eraser, a quick loose charcoal frame, letters in charcoal and the speaker in grey. The shared
// layout and its rules (core/brush.js: Korean two lines, translations three, never into the Shorts UI); only the panel is this style's own.
export function sutSubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y, rim: 10 }), { g } = P, { x0, x1, top, h, k } = L, R = mulberry(Math.round(h) * 7 + 3);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const jag = (xa, ya, xb, yb, n) => Array.from({ length: n + 1 }, (_, i) => [xa + (xb - xa) * i / n + (R() - .5) * 4 * k, ya + (yb - ya) * i / n + (R() - .5) * 4 * k]);
  const S = [...jag(x0, top, x1, top, 12), ...jag(x1, top, x1, top + h, 3).slice(1), ...jag(x1, top + h, x0, top + h, 12).slice(1), ...jag(x0, top + h, x0, top, 3).slice(1)];
  lifted(P, pathOf(S), { a: .97, blur: 2 });
  g.fillStyle = LIFT; g.globalAlpha = .5; g.fill(pathOf(S)); g.globalAlpha = 1;
  const pad = 5 * k;
  line(P, [[x0 - pad, top + 3 * k], [x1 + pad, top - 2 * k]], 2.6 * k, { seed: 1, passes: 2, wob: 1.2 * k, smooth: false });
  line(P, [[x0 - pad, top + h + 1 * k], [x1 + pad, top + h - 3 * k]], 2.6 * k, { seed: 2, passes: 2, wob: 1.2 * k, smooth: false });
  line(P, [[x0 + 2 * k, top - pad], [x0 - 1 * k, top + h + pad]], 2.2 * k, { seed: 3, passes: 2, wob: 1.2 * k, smooth: false });
  line(P, [[x1 - 1 * k, top - pad], [x1 + 2 * k, top + h + pad]], 2.2 * k, { seed: 4, passes: 2, wob: 1.2 * k, smooth: false });
  g.restore();
  return subtitleText(P, L, { who, col: CHAR, whoCol: MID });
}
// a title: an eraser patch rubbed across first, then the letters drawn in charcoal (they come in left to right as reveal goes 0 → 1) with
// a finger-smudged shadow. Returns its box (the patch); titleBox gives the same box without drawing (for TEXTS).
export function titleBox(P, text, x, y, size) {
  const { g } = P; g.save(); g.font = `${size}px ${P.titleFont}`; const w = g.measureText(text).width; g.restore();
  return { x0: x - w / 2 - size * .32, y0: y - size * .81, x1: x + w / 2 + size * .32, y1: y + size * .81 };
}
export function sutTitle(P, text, x, y, size, { reveal = 1 } = {}) {
  if (reveal <= 0) return null;
  const { g } = P, R = mulberry(text.length * 131 + Math.round(size)), box = titleBox(P, text, x, y, size);
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width, hh = size * .62, bx0 = box.x0, bx1 = box.x1;
  const ep = clamp(reveal * 1.8), lt = clamp(reveal * 1.8 - .5);
  for (let i = 0; i < 4; i++) {   // the patch: four eraser drags, left to right
    const yy = y - hh * .95 + i * hh * .62 + (R() - .5) * size * .06, xs = bx0 + (R() - .3) * size * .2, xe = bx1 - (R() - .3) * size * .2;
    const S = cut(densify([[xs, yy + (R() - .5) * 6], [xe, yy + (R() - .5) * 10]], 20), ep);
    if (S.length > 1) lifted(P, pathOf(strokePoly(S, size * .58, { t0: .06, t1: .1, jit: .2, seed: i + 3, min: .6 })), { a: .9, blur: 3 });
  }
  if (lt > 0) {
    g.save(); const cl = new Path2D(); cl.rect(x - w / 2 - size, y - size, (w + size) * lt + size * .5, size * 2); g.clip(cl);
    g.save(); g.filter = `blur(${(size * .05).toFixed(1)}px)`; g.globalAlpha = .4; g.fillStyle = grainOf(P, false); g.fillText(text, x + size * .05, y + size * .07); g.restore();
    g.fillStyle = grainOf(P, true); g.globalAlpha = .96; g.fillText(text, x, y);
    g.globalAlpha = .5; g.fillText(text, x + size * .012, y - size * .01);
    g.restore();
  }
  g.restore();
  return box;
}

// the camera over the drawing: world point (cx, cy) (design coordinates) at design point (sx, sy), zoom z, through fit(P)'s L. Sets the
// transform; returns where a world point lands on the canvas.
export function camera(P, L, z, cx, cy, sx = 540, sy = 960) {
  const k = L.k * z, [tx, ty] = L.at(sx - cx * z, sy - cy * z);
  P.g.setTransform(k, 0, 0, k, tx, ty);
  return (x, y) => [tx + x * k, ty + y * k];
}
