// cobalt.js — cheonghwa (청화백자, blue-and-white porcelain) drawing for hwagong: a white glaze ground, everything painted in one cobalt blue
// that sank into the glaze in the kiln: fine lines with a soft blur round them, see-through washes whose edges dried darker, cobalt pooled
// dark where the brush stopped, a scroll band round the shoulder and a lotus-petal band round the foot, a glaze sheen and a faint blue speckle.
// The jar can turn (turn): the picture slides round its curve and the next side comes into view.
// Every speck, wobble and pool is seeded: the same t draws the same frame.
import { spline, strokePoly, subtitleLayout, subtitleText, pathOf, scaleOf, kit, ell } from '../../core/brush.js';
import { fit } from '../../core/layout.js';
import { mulberry, hash, clamp } from '../../core/lib.js';

export const GLAZE = '#F6F8F5', IVORY = '#FBFCFA', MIST = '#E3E9E8', CO = '#1E3C8A', DEEP = '#14275E', WASH = '#5A7BC2', MID = '#3E63B0', PALE = '#C7D4EA';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const CACHE = new Map(), once = (key, make) => CACHE.has(key) ? CACHE.get(key) : (CACHE.set(key, make()), CACHE.get(key));

// ── the glaze: made once per frame size, fixed to the screen ──
// the ground: white glaze over porcelain, a little grey-blue where the glaze ran thick, darker toward both sides where the jar curves away
function ground(W, H) {
  return once(`ground${W}x${H}`, () => {
    const c = canvas(W, H), t = c.getContext('2d'), m = Math.max(W, H), R = mulberry(611), a = W * H / (1080 * 1920);
    const bg = t.createRadialGradient(W * .35, H * .27, 60, W * .5, H * .5, m * .7); bg.addColorStop(0, IVORY); bg.addColorStop(.6, GLAZE); bg.addColorStop(1, MIST);
    t.fillStyle = bg; t.fillRect(0, 0, W, H);
    const side = t.createLinearGradient(0, 0, W, 0);   // the curve of the jar
    side.addColorStop(0, 'rgba(120,140,150,.16)'); side.addColorStop(.18, 'rgba(120,140,150,0)'); side.addColorStop(.82, 'rgba(120,140,150,0)'); side.addColorStop(1, 'rgba(120,140,150,.2)');
    t.fillStyle = side; t.fillRect(0, 0, W, H);
    for (let i = 0; i < 40 * a; i++) {   // the glaze ran thicker here and there: faint blue-grey pools
      const x = R() * W, y = R() * H, r = (80 + R() * 260) * m / 1920, gr = t.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(150,175,185,${.04 + R() * .05})`); gr.addColorStop(1, 'rgba(150,175,185,0)'); t.fillStyle = gr; t.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    return c;
  });
}
// over the painting: a faint blue speckle in the glaze, a few dark cobalt specks with a halo, tiny pinholes
function speckle(W, H) {
  return once(`speck${W}x${H}`, () => {
    const c = canvas(W, H), t = c.getContext('2d'), R = mulberry(677), a = W * H / (1080 * 1920), m = Math.min(W, H) / 1080;
    for (let i = 0; i < 5200 * a; i++) { t.fillStyle = `rgba(30,60,138,${.03 + R() * .09})`; t.beginPath(); t.arc(R() * W, R() * H, (.4 + R() * 1.3) * m, 0, 6.283); t.fill(); }
    for (let i = 0; i < 16 * a; i++) {
      const x = R() * W, y = R() * H, r = (1.2 + R() * 2.4) * m;
      t.save(); t.filter = `blur(${2 * m}px)`; t.fillStyle = 'rgba(30,60,138,.25)'; t.beginPath(); t.arc(x, y, r * 2.4, 0, 6.283); t.fill(); t.restore();
      t.fillStyle = 'rgba(20,39,94,.7)'; t.beginPath(); t.arc(x, y, r, 0, 6.283); t.fill();
    }
    for (let i = 0; i < 90 * a; i++) { t.strokeStyle = `rgba(255,255,255,${.4 + R() * .4})`; t.lineWidth = .8 * m; t.beginPath(); t.arc(R() * W, R() * H, (.8 + R()) * m, 0, 6.283); t.stroke(); }
    return c;
  });
}
// the white glaze over the whole frame
export function glaze(P) { const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.drawImage(ground(W, H), 0, 0); g.restore(); }
// last of every frame: the speckle, and the glaze sheen, a soft highlight on the curve that drifts slowly with t and slides as the jar turns (rot: px)
export function finish(P, { t = 0, rot = 0 } = {}) {
  const { g, W, H } = P, k = Math.min(W, H) / 1080;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(speckle(W, H), 0, 0);
  const x = W * (.24 + .025 * Math.sin(t * .23)) - rot * k * .35, y = H * (.24 + .015 * Math.sin(t * .17 + 1));
  g.filter = `blur(${44 * k}px)`; g.globalAlpha = .5; g.fillStyle = '#FFFFFF';
  g.beginPath(); g.ellipse(x, y, 150 * k, 70 * k, -.5, 0, 6.283); g.fill();
  g.globalAlpha = .22; g.beginPath(); g.ellipse(x - 40 * k, H * .55, 26 * k, H * .3, 0, 0, 6.283); g.fill();   // the long highlight down the jar's side
  g.restore();
}

// ── bleeding in: the cobalt marks of a scene appear one after another, each first as a soft blot that then settles into its line ──
// bleed(P, k, f, { n }) draws f at level k (0 nothing .. 1 all); inside, the i-th mark shows a local amount that rises with k, in drawing order
// (n: about how many marks f draws; 0: a seeded order). Levels multiply when bleeds nest. The level lives on the painter (kit).
const rv = P => kit(P, 'cobalt', () => ({ on: 1, order: 0, idx: 0 }));
export function bleed(P, k, f, { n = 0 } = {}) {
  const R = rv(P), keep = { ...R }; Object.assign(R, { on: keep.on * clamp(k), order: n, idx: 0 });
  try { f(); } finally { Object.assign(R, keep); }
}
const local = P => { const R = rv(P), i = R.idx++; if (R.on >= 1) return 1; if (R.on <= 0) return 0; const h = R.order ? Math.min(1, i / R.order) : hash(i + 1); return clamp((R.on - .6 * h) / .4); };

// the first part (r 0..1) of a polyline, by length
function head(S, r) {
  if (r >= 1) return S; if (r <= 0 || S.length < 2) return [];
  const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const want = L[L.length - 1] * r, out = [S[0]];
  for (let i = 1; i < S.length; i++) {
    if (L[i] < want) { out.push(S[i]); continue; }
    const u = (want - L[i - 1]) / ((L[i] - L[i - 1]) || 1); out.push([S[i - 1][0] + (S[i][0] - S[i - 1][0]) * u, S[i - 1][1] + (S[i][1] - S[i - 1][1]) * u]); break;
  }
  return out;
}
const many = pts => Array.isArray(pts[0]?.[0]) ? pts : [pts];   // one polyline or a list of them

// cobalt lines through pts (one polyline, or a list drawn as one mark). w: width. o: closed, smooth (false: straight segments), n (samples per
// segment), col, a (alpha), halo (how far the blue bled round the line, 1 normal), pool (dark cobalt where the brush stopped, 1 normal),
// seed, t0/t1 (taper), jit, min. While bleeding in, the brush runs along the line and the halo blooms out after it.
export function line(P, pts, w, o = {}) {
  const r = local(P); if (r <= 0) return;
  const { g } = P, k = scaleOf(g), a0 = g.globalAlpha, sd = o.seed ?? 1, a = o.a ?? 1, halo = o.halo ?? 1, pool = o.pool ?? 1, col = o.col ?? CO;
  const path = new Path2D(), ends = [];
  many(pts).forEach((p, j) => {
    let S = o.smooth === false ? p : spline(p, !!o.closed, o.n || 8); if (o.closed) S = S.concat([S[0]]);
    S = head(S, Math.min(1, r * 1.5)); if (S.length < 2) return;
    path.addPath(pathOf(strokePoly(S, w, { t0: o.t0 ?? (o.closed ? .04 : .12), t1: o.t1 ?? (o.closed ? .04 : .2), jit: o.jit ?? .25, seed: sd * 13 + j, min: o.min ?? .4 })));
    ends.push(S[0], S[S.length - 1]);
  });
  if (halo > 0) { g.save(); g.filter = `blur(${(1.4 + w * .45) * halo * k}px)`; g.globalAlpha = a0 * a * .3 * clamp(r * 1.4 - .3); g.fillStyle = WASH; g.fill(path); g.restore(); }
  g.save(); g.filter = `blur(${.65 * k}px)`; g.globalAlpha = a0 * a * .92; g.fillStyle = col; g.fill(path);
  if (pool > 0 && w >= 2.5) {   // 덩어리: cobalt heaped where the brush landed and lifted
    const R = mulberry(sd * 7 + 3); g.globalAlpha = a0 * a * .55 * clamp(r * 2 - 1); g.fillStyle = DEEP;
    for (const [x, y] of ends) if (R() < .7 * pool) { g.beginPath(); g.ellipse(x, y, w * (.4 + R() * .3), w * (.35 + R() * .25), R() * 3, 0, 6.283); g.fill(); }
  }
  g.restore();
}
// a see-through cobalt wash over pts (closed shape; a list = one mark): soft bleeding edge, the rim dried a little darker. a: strength
// (.1 a breath of blue .. .8 deep); o: raw (no smoothing), n, blur, col, rim (0 none). Bleeding in, it spreads out and deepens.
export function wash(P, pts, a = .35, o = {}) {
  const r = local(P); if (r <= 0) return;
  const { g } = P, k = scaleOf(g), path = new Path2D();
  many(pts).forEach(p => path.addPath(pathOf(o.raw ? p : spline(p, true, o.n || 8), true)));
  g.save(); g.filter = `blur(${(o.blur ?? 5) * k * (1 + 1.6 * (1 - r))}px)`; g.globalAlpha *= a * r; g.fillStyle = o.col ?? WASH; g.fill(path);
  if ((o.rim ?? 1) > 0) { g.filter = `blur(${1.6 * k}px)`; g.globalAlpha = g.globalAlpha * .6 * (o.rim ?? 1); g.strokeStyle = o.col ?? WASH; g.lineWidth = 2.4; g.stroke(path); }
  g.restore();
}
// glaze white laid over the cobalt behind it (a figure's body in front of a washed background): the white of the pot, not paint
export function blank(P, pts, { raw = false, n = 8 } = {}) {
  const r = local(P); if (r <= 0) return;
  const { g } = P; g.save(); g.globalAlpha *= r; g.fillStyle = GLAZE; g.fill(pathOf(raw ? pts : spline(pts, true, n), true)); g.restore();
}
// a small solid dab of cobalt (an eye, a nose, a star) with its halo
export function dot(P, x, y, rx, ry = rx, { col = CO, a = 1 } = {}) {
  const r = local(P); if (r <= 0) return;
  const { g } = P, k = scaleOf(g); g.save();
  g.filter = `blur(${(1 + rx * .5) * k}px)`; g.globalAlpha *= a * .35 * r; g.fillStyle = WASH; g.beginPath(); g.ellipse(x, y, rx * 1.7, ry * 1.7, 0, 0, 6.283); g.fill();
  g.filter = `blur(${.6 * k}px)`; g.globalAlpha = g.globalAlpha / .35; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fill();
  g.restore();
}
// a spiral tendril (the scroll's curl): from (cx, cy), r, turns, dir ±1
export const spiral = (cx, cy, r, turns = 1.5, n = 30, dir = 1, a0 = 0) => Array.from({ length: n }, (_, i) => { const s = i / (n - 1), an = a0 + dir * s * turns * 6.283; return [cx + Math.cos(an) * r * (1 - s * .85), cy + Math.sin(an) * r * (1 - s * .85)]; });

// ── the bands round the shoulder and the foot ──
// drawn once into a strip a few repeats wider than the frame, then slid by rot (design px) mod the repeat: the jar turning, or a slow drift
const PER = 216;   // one repeat, design px (two scroll curls, three lotus petals)
function bandStrip(P, which) {
  const { W, H } = P, L = fit(P), K = L.k;
  return once(`band${which}${W}x${H}`, () => {
    const c = canvas(W + PER * K * 2, 140 * K), t = c.getContext('2d'), Q = { g: t, W: c.width, H: c.height, kit: {} };
    t.scale(K, K);
    const w = c.width / K, R = mulberry(which === 'top' ? 91 : 93);
    line(Q, [[0, 12], [w, 12]], 6, { smooth: false, pool: 0, t0: 0, t1: 0, min: .8 }); line(Q, [[0, 24], [w, 24]], 2.2, { smooth: false, pool: 0, t0: 0, t1: 0, min: .8 });
    line(Q, [[0, 116], [w, 116]], 2.2, { smooth: false, pool: 0, t0: 0, t1: 0, min: .8 }); line(Q, [[0, 128], [w, 128]], 6, { smooth: false, pool: 0, t0: 0, t1: 0, min: .8 });
    if (which === 'top') {   // 당초: a running scroll, curls alternating up and down, small leaves washed in
      const stem = Array.from({ length: Math.ceil(w / 12) + 1 }, (_, i) => [i * 12, 70 + Math.sin(i * 12 / PER * 2 * 6.283) * 18]);
      line(Q, stem, 3.4, { pool: 0, t0: 0, t1: 0, min: .7, seed: 3 });
      for (let x = 0, i = 0; x < w + PER; x += PER / 2, i++) {
        const up = i % 2 ? 1 : -1, cx = x + PER / 4, cy = 70 - up * 20;
        line(Q, spiral(cx, cy, 22, 1.4, 28, up, up > 0 ? 1.6 : -1.6), 3, { seed: 10 + i, pool: .6 });
        wash(Q, ell(cx + 30, cy + up * 18, 13, 7, 10, up * .6), .55, { blur: 1.5, rim: .6 });
        line(Q, [[cx + 18, cy + up * 12], [cx + 42, cy + up * 24]], 1.6, { seed: 30 + i, pool: 0 });
      }
    } else {   // 연판문: a row of lotus petals, each an outline, an inner line and a wash at its tip
      for (let x = 0, i = 0; x < w + PER; x += PER / 3, i++) {
        const cx = x + PER / 6, pet = [[cx - 30, 108], [cx - 32, 70], [cx - 14, 42], [cx, 34], [cx + 14, 42], [cx + 32, 70], [cx + 30, 108]];
        line(Q, pet, 3.2, { seed: 50 + i, pool: .5 }); line(Q, [[cx - 16, 104], [cx - 18, 76], [cx, 54], [cx + 18, 76], [cx + 16, 104]], 1.8, { seed: 70 + i, pool: 0 });
        wash(Q, [[cx - 14, 64], [cx, 50], [cx + 14, 64], [cx, 80]], .5 + R() * .1, { blur: 2, rim: .5 });
      }
    }
    return c;
  });
}
// the shoulder band (top) and the foot band (bottom), at their place in the 1080x1920 design (full width); rot slides them (design px), a fades
export function bands(P, rot = 0, { a = 1, top = 48, bottom = 1700 } = {}) {
  if (a <= 0) return;
  const { g } = P, L = fit(P), K = L.k, per = PER * K, off = ((rot * K) % per + per) % per;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a;
  g.drawImage(bandStrip(P, 'top'), -off, L.at(0, top)[1]);
  g.drawImage(bandStrip(P, 'bottom'), -off, L.at(0, bottom)[1]);
  g.restore();
}

// ── turning the jar: the side you see slides round the curve and the next side comes in from the right (u 0..1) ──
// a(Q) and b(Q) draw the two sides (without the glaze ground) on painters like P; the slices bend with the curve while it moves.
export function turn(P, u, a, b, { slices = 72 } = {}) {
  const { g, W, H } = P, T = kit(P, 'turn', () => ({ A: canvas(W, H), B: canvas(W, H) })), e = Math.sin(Math.PI * clamp(u));
  for (const [cv, f] of [[T.A, a], [T.B, b]]) {
    const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    const keep = P.g; P.g = c; try { c.save(); f(P); c.restore(); } finally { P.g = keep; }
  }
  const surf = x => { const v = x / W * 2 - 1; return W / 2 + (v + (Math.asin(v) * 2 / Math.PI - v) * e) * W / 2 + u * W; };   // screen x → place on the jar
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < slices; i++) {
    const x0 = W * i / slices, x1 = W * (i + 1) / slices, s0 = surf(x0), s1 = surf(x1), parts = s0 < W && s1 > W ? [[s0, W], [W, s1]] : [[s0, s1]];
    for (const [p0, p1] of parts) {
      const X0 = x0 + (x1 - x0) * (p0 - s0) / ((s1 - s0) || 1), X1 = x0 + (x1 - x0) * (p1 - s0) / ((s1 - s0) || 1), src = p0 < W - .01 ? T.A : T.B, o = src === T.A ? 0 : W;
      const a = Math.round(X0), b = Math.round(X1);   // whole pixels, so neighbouring slices meet without overlapping (washes are see-through)
      if (p1 - p0 > .01 && b > a) g.drawImage(src, p0 - o, 0, p1 - p0, H, a, 0, b - a, H);
    }
  }
  const sh = g.createLinearGradient(0, 0, W, 0); sh.addColorStop(0, `rgba(90,110,125,${.3 * e})`); sh.addColorStop(.3, 'rgba(90,110,125,0)'); sh.addColorStop(.7, 'rgba(90,110,125,0)'); sh.addColorStop(1, `rgba(90,110,125,${.3 * e})`);
  g.fillStyle = sh; g.fillRect(0, 0, W, H);
  g.restore();
}

// ── words ──
// the title painted in cobalt (title font): a bled halo and a soft core; reveal bleeds it in (a blot that settles). Returns its box.
export function cobaltTitle(P, text, x, y, size, { reveal = 1 } = {}) {
  const { g } = P, k = scaleOf(g), r = clamp(reveal); if (r <= 0) return null;
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width;
  g.save(); g.filter = `blur(${(3 + size * .03) * k * (1 + 2.5 * (1 - r))}px)`; g.globalAlpha *= .45 * r; g.fillStyle = WASH; g.fillText(text, x, y); g.restore();
  g.filter = `blur(${(.8 + 4 * (1 - r)) * k}px)`; g.globalAlpha *= clamp(r * 1.3 - .2); g.fillStyle = CO; g.fillText(text, x, y);
  g.restore();
  return { x0: x - w / 2, y0: y - size * .62, x1: x + w / 2, y1: y + size * .62 };
}
// subtitle on a white glaze plaque ringed with a cobalt double line; the text in cobalt, the speaker in a lighter blue. Same rules as brush.js
// P.subtitle: Korean breaks by characters (two lines at most), a translation (no hangul) by width at about 46px (three lines at most); throws
// on too many lines, on text too wide even at the smallest size, and (vertical) when the plaque would reach into the Shorts UI.
export function cobaltSubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y, inset: 76, minH: 108, padV: 44, rim: 4 }), { g } = P, { x0, x1, top, h, k } = L;   // the shared layout (core/brush.js); only the plaque is this style's own
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = 'rgba(60,80,95,.12)'; g.beginPath(); g.roundRect(x0 + 4 * k, top + 6 * k, x1 - x0, h, 18 * k); g.fill();
  g.fillStyle = 'rgba(251,252,250,.95)'; g.beginPath(); g.roundRect(x0, top, x1 - x0, h, 18 * k); g.fill();
  g.filter = `blur(${2.4 * k}px)`; g.strokeStyle = 'rgba(90,123,194,.45)'; g.lineWidth = 6 * k; g.beginPath(); g.roundRect(x0 + 7 * k, top + 7 * k, x1 - x0 - 14 * k, h - 14 * k, 13 * k); g.stroke();
  g.filter = `blur(${.6 * k}px)`; g.strokeStyle = CO; g.lineWidth = 3.4 * k; g.stroke();
  g.lineWidth = 1.4 * k; g.beginPath(); g.roundRect(x0 + 14 * k, top + 14 * k, x1 - x0 - 28 * k, h - 28 * k, 9 * k); g.stroke();
  g.restore();
  return subtitleText(P, L, { who, col: CO, whoCol: MID });
}
