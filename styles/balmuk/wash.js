// wash.js — 발묵 (splashed ink) drawing for hwagong: ink dropped onto wet hanji blooms and spreads. A bloom grows from where the drop landed:
// a dark core, paler outward, a faint water front ahead of the pigment, fine hairs where the ink runs along the paper's fibres, and, as it
// dries, a darker tide line at its edge. Inside a wet area (a region the painter brushed with water first) the ink stops at the area's
// edge and piles up there. Pale-to-black comes only from layers of translucent ink. At the end a few crisp dry-brush accents (갈필) on dry
// paper, dots, and paper left bare (or lifted) for light. The spreading is a function of its progress only: front shapes,
// hairs, mottling and granules are all seeded, nothing is carried from one frame to the next, so the same t draws the same picture.
import { spline, pathOf, scaleOf, kit, subtitleLayout, subtitleText } from '../../core/brush.js';
import { mulberry, hash, vnoise, clamp } from '../../core/lib.js';

export const PAPER = '#ECE4D2', DAMP = '#DCD3BF', INK = '#1A1816', SEAL = '#A8352B', PEARL = '#D8B25E';

// ── noise round a circle: a bloom's front is a circle pushed in and out by this (a 0..1 round the circle, about ±.9) ──
const pn = (u, M, s) => { const i = Math.floor(u), f = u - i, w = f * f * (3 - 2 * f), h = j => hash((((j % M) + M) % M) * 1.7 + s * 31.1); return h(i) + (h(i + 1) - h(i)) * w; };
const wob = (a, s) => (pn(a * 5, 5, s) - .5) + (pn(a * 13, 13, s + 3) - .5) * .55 + (pn(a * 37, 37, s + 7) - .5) * .3;
// the front of a bloom: radius r round (cx, cy), pushed in and out by rough; sq squashes it (a pool seen from above), rot turns it
export function front(cx, cy, r, rough, seed, { n = 64, sq = 1, rot = 0 } = {}) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return Array.from({ length: n }, (_, i) => { const a = i / n, an = a * 6.2832, rr = r * (1 + rough * wob(a, seed)), x = Math.cos(an) * rr, y = Math.sin(an) * rr * sq; return [cx + x * c - y * s, cy + x * s + y * c]; });
}

// ── the paper's own unevenness, made once per frame size and fixed to the screen: where the ink takes less (mottle: soft patches and fibres
// that lift it) and pigment granules caught in the fibres (grain) ──
const TEX = new Map();
function textures(W, H) {
  const key = `${W}x${H}`; if (TEX.has(key)) return TEX.get(key);
  const R = mulberry(2323), m = Math.min(W, H) / 1080, a = W * H / (1080 * 1920), mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const mot = mk(), gr = mk(), t = mot.getContext('2d'), u = gr.getContext('2d');
  for (let i = 0; i < 260 * a; i++) { const x = R() * W, y = R() * H, r = (12 + R() * 70) * m, rg = t.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(255,255,255,${.06 + R() * .2})`); rg.addColorStop(1, 'rgba(255,255,255,0)'); t.fillStyle = rg; t.fillRect(x - r, y - r, 2 * r, 2 * r); }
  t.lineCap = u.lineCap = 'round';
  for (let i = 0; i < 500 * a; i++) {   // fibres the ink runs round
    const x = R() * W, y = R() * H, an = R() * 6.283, l = (8 + R() * 30) * m, bend = (R() - .5) * 5 * m;
    t.strokeStyle = `rgba(255,255,255,${.1 + R() * .2})`; t.lineWidth = (.5 + R() * 1.4) * m;
    t.beginPath(); t.moveTo(x, y); t.quadraticCurveTo(x + Math.cos(an) * l / 2 + bend, y + Math.sin(an) * l / 2 - bend, x + Math.cos(an) * l, y + Math.sin(an) * l); t.stroke();
  }
  for (let i = 0; i < 2600 * a; i++) { u.fillStyle = `rgba(8,7,6,${.25 + R() * .5})`; u.beginPath(); u.arc(R() * W, R() * H, (.35 + R() * 1.2) * m, 0, 6.283); u.fill(); }
  for (let i = 0; i < 200 * a; i++) { const x = R() * W, y = R() * H, an = R() * 6.283, l = (5 + R() * 18) * m; u.strokeStyle = `rgba(8,7,6,${.04 + R() * .07})`; u.lineWidth = (.4 + R() * .8) * m; u.beginPath(); u.moveTo(x, y); u.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); u.stroke(); }
  const out = { mot, gr }; TEX.set(key, out); return out;
}
// a blank layer the size of the frame, on the painter (kit): each bloom is laid out on it, then put on the picture in one go
const layer = P => kit(P, 'wash', () => { const c = document.createElement('canvas'); c.width = P.W; c.height = P.H; return { c, x: c.getContext('2d') }; });

// ── laying blooms down one after another: spreadOn(P, k, f) — the blooms, accents and dots f draws spread in the order f draws them as k
// goes 0 → 1, a few at once. f runs once to count its marks (it must draw only through this kit), then for real; the count lives on the
// painter (kit), so the same k always draws the same thing. Nested calls count with the outer one, and their k multiplies the outer's progress.
const rv = P => kit(P, 'spreadOn', () => ({ k: 1, n: 0, i: 0, m: 1, counting: false }));
export function spreadOn(P, k, f, { over = 2.5 } = {}) {
  const R = rv(P);
  if (R.counting) { f(); return; }
  if (R.n) { const keep = R.m; R.m = keep * clamp(k); try { f(); } finally { R.m = keep; } return; }   // nested: counted already, only scaled here
  if (k <= 0) return; if (k >= 1) { f(); return; }
  R.counting = true; R.i = 0;
  try { f(); } finally { R.counting = false; }
  Object.assign(R, { k, n: R.i, i: 0, over });
  try { f(); } finally { Object.assign(R, { k: 1, n: 0, i: 0 }); }
}
function local(P) { const R = rv(P); if (R.counting) { R.i++; return 0; } if (!R.n) return 1; const i = R.i++; return clamp((R.k * (R.n + R.over) - i) / R.over) * R.m; }

// ── one bloom ──
// drops: [[x, y, R, u, sq, rot, dt], …], each spreading to radius R as its own u goes 0 → 1 (it slows as it goes), sq/rot its squash and
// turn, dt its own darkness (1; less for a wake drying pale). o: region (a polygon: the wet area; the ink stops at its edge and piles up there
// in a tide line), edge ('tide' stops at the region, 'soft' only uses it for nothing and lets the ink feather out), tone (darkness, ~.2 pale
// to 1.3 jet), rough (how ragged the front is), tide (the tide lines once it dries), dry (0..1, how dry it is: tide lines show as it dries),
// region may also be a list of polygons (one wet area in several pieces). hair (the fibre hairs at the front), halo (the water front ahead), mottle (paper unevenness), col, seed
export function bloom(P, drops, { region, edge = 'tide', tone = .85, rough = .22, tide = .55, dry = 1, seed = 1, hair = 1, halo = 1, mottle = 1, col = INK } = {}) {
  const share = local(P); if (share <= 0) return;
  const live = drops.map(d => { const e = d.slice(); e[3] = (d[3] ?? 1) * share; return e; }).filter(d => d[3] > 0); if (!live.length) return;
  const { g, W, H } = P, m = g.getTransform(), sc = Math.hypot(m.a, m.b), L = layer(P), x = L.x, bound = region && edge !== 'soft';
  const polys = region ? (Array.isArray(region[0][0]) ? region : [region]).map(orient) : null;   // one wet area or several (a body and its head)
  const pts = bound ? polys.flat() : live.flatMap(([cx, cy, R]) => { const r = R * 1.5; return [[cx - r, cy - r], [cx + r, cy + r], [cx - r, cy + r], [cx + r, cy - r]]; });
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [px, py] of pts) { const X = m.a * px + m.c * py + m.e, Y = m.b * px + m.d * py + m.f; x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); }
  x0 = Math.max(0, Math.floor(x0 - 8)); y0 = Math.max(0, Math.floor(y0 - 8)); x1 = Math.min(W, Math.ceil(x1 + 8)); y1 = Math.min(H, Math.ceil(y1 + 8));
  const bw = x1 - x0, bh = y1 - y0; if (bw <= 0 || bh <= 0) return;
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(x0, y0, bw, bh); x.beginPath(); x.rect(x0, y0, bw, bh); x.clip();
  x.setTransform(m); x.fillStyle = col; x.strokeStyle = col; x.lineJoin = 'round'; x.lineCap = 'round';
  const rp = polys ? polys.reduce((p, q) => (p.addPath(pathOf(q)), p), new Path2D()) : null;
  if (bound) x.clip(rp);
  live.forEach((d, i) => spot(x, d, { tone, rough, tide: tide * dry, seed: seed * 17 + i * 7, hair, halo, sc }));
  x.filter = 'none';
  if (bound && tide * dry > 0) {   // the pigment gathers where the wet area stops: a darker line, only where the ink has got to
    x.globalCompositeOperation = 'source-atop'; x.globalAlpha = Math.min(1, tone * tide * dry * .9); x.lineWidth = 2.6; x.filter = `blur(${.7 * sc}px)`; x.stroke(rp); x.filter = 'none';
  }
  x.setTransform(1, 0, 0, 1, 0, 0);
  if (mottle > 0) {
    const T = textures(W, H);
    x.globalCompositeOperation = 'destination-out'; x.globalAlpha = .6 * mottle; x.drawImage(T.mot, x0, y0, bw, bh, x0, y0, bw, bh);
    x.globalCompositeOperation = 'source-atop'; x.globalAlpha = Math.min(1, .45 * mottle * tone); x.drawImage(T.gr, x0, y0, bw, bh, x0, y0, bw, bh);
  }
  x.restore();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(L.c, x0, y0, bw, bh, x0, y0, bw, bh); g.restore();
}
// every polygon the same way round, so overlapping wet areas add up (nonzero) instead of cutting holes in each other
const orient = S => { let a = 0; for (let i = 0; i < S.length; i++) { const p = S[i], q = S[(i + 1) % S.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? S.slice().reverse() : S; };
// one drop's stain on the layer: water front, pale body, middle, dark core; the fibre hairs; the tide line as it dries
function spot(x, [cx, cy, R, u = 1, sq = 1, rot = 0, dt = 1], { tone, rough, tide, seed, hair, halo, sc }) {
  u = clamp(u); const r = R * (1 - Math.pow(1 - u, 2.2)); if (r * sc < .8) return;
  const rr = rough * (.4 + .6 * u), T = tone * dt;
  const F = (k, s = seed, rg = rr, n = 64) => pathOf(front(cx, cy, r * k, rg, s, { n, sq, rot }));
  const fill = (p, a, b) => { x.filter = b * sc > .4 ? `blur(${b * sc}px)` : 'none'; x.globalAlpha = Math.min(1, a); x.fill(p); };
  if (halo > 0) fill(F(1.22, seed, rr * 1.2, 40), T * .07 * halo, r * .1);
  fill(F(1), T * .26, r * .03 + .8);
  fill(F(.72, seed + 5, rr * 1.3, 48), T * .26, r * .06);
  fill(F(.42, seed + 9, rr, 36), T * .42 * (1 - .3 * u), r * .1);
  if (hair > 0) {   // the ink runs on along the paper's fibres in fine hairs past the front
    const Rn = mulberry(seed * 3 + 1), n = Math.min(110, Math.max(6, Math.round(r / 3))), p = new Path2D(), c = Math.cos(rot), s = Math.sin(rot);
    const put = (px, py, f) => f(cx + px * c - py * s, cy + px * s + py * c);
    for (let i = 0; i < n; i++) {
      const a = Rn(), an = a * 6.2832, base = r * (1 + rr * wob(a, seed)), l = base * (.04 + Rn() * .16) * (.3 + .7 * u), j = (Rn() - .5) * .12;
      put(Math.cos(an) * base * .95, Math.sin(an) * base * .95 * sq, (X, Y) => p.moveTo(X, Y)); put(Math.cos(an + j) * (base + l), Math.sin(an + j) * (base + l) * sq, (X, Y) => p.lineTo(X, Y));
    }
    x.filter = `blur(${.45 * sc}px)`; x.lineWidth = .9 + r * .004; x.globalAlpha = Math.min(1, T * .2 * hair); x.stroke(p);
  }
  if (tide > 0 && u > .55) { x.filter = `blur(${.5 * sc}px)`; x.lineWidth = 1.4 + r * .004; x.globalAlpha = Math.min(1, T * tide * .55 * (u - .55) / .45); x.stroke(F(1)); }
}
// a single drop spreading (k 0..1)
export const blot = (P, x, y, R, k, o = {}) => bloom(P, [[x, y, R, k, o.sq ?? 1, o.rot ?? 0]], o);

// ── a body along a line: the polygon round a spine S, w(u) its width at u (0 at the first point, 1 at the last, by length) ──
export function ribbon(S, w) {
  const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const tot = L[L.length - 1] || 1, A = [], B = [];
  S.forEach((q, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, h = w(L[i] / tot) / 2; A.push([q[0] - dy / d * h, q[1] + dx / d * h]); B.push([q[0] + dy / d * h, q[1] - dx / d * h]); });
  return A.concat(B.reverse());
}

// ── the water brushed in first: the damp paper a shade darker with a faint sheen, before any ink. a 0..1 ──
export function damp(P, pts, a = 1, { blur = 6 } = {}) {
  if (a <= 0) return;
  const { g } = P, k = scaleOf(g), p = pathOf(pts);
  const a0 = g.globalAlpha;
  g.save(); g.filter = `blur(${blur * k}px)`; g.globalCompositeOperation = 'multiply'; g.globalAlpha = a0 * .42 * a; g.fillStyle = DAMP; g.fill(p);
  g.globalCompositeOperation = 'source-over'; g.filter = `blur(${1.2 * k}px)`; g.globalAlpha = a0 * .22 * a; g.strokeStyle = '#FFFFFF'; g.lineWidth = 2; g.stroke(p); g.restore();
}
// paper left bare, or ink lifted off with a damp cloth: the paper's colour over what is there, soft at the edge (light, a pearl, lightning)
export function lift(P, pts, a = 1, { blur = 3, col = PAPER } = {}) {
  if (a <= 0) return;
  const { g } = P, k = scaleOf(g);
  g.save(); g.filter = blur * k > .4 ? `blur(${blur * k}px)` : 'none'; g.globalAlpha *= a; g.fillStyle = col; g.fill(pathOf(pts)); g.restore();
}

// ── dry brush on dry paper (갈필): the crisp accents at the end ──
// a stroke through pts, w wide, brushed on along its length as k goes 0 → 1: a firm thin core and a bundle of bristles round it that break
// up toward the end where the brush runs dry. o: dry (0..1, how much the bristles break), tone, seed, n (bristles), t0/t1 (taper), bleed
// (0..1: the paper still a little damp, a faint soft edge)
export function accent(P, pts, w, k = 1, { seed = 1, dry = .5, tone = .95, n = 9, t0 = .12, t1 = .35, bleed = 0, col = INK, smooth = true } = {}) {
  k = Math.min(k, local(P)); if (k <= 0) return;
  const { g } = P, S = smooth ? spline(pts, false, 10) : pts, Ls = [0];
  for (let i = 1; i < S.length; i++) Ls.push(Ls[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const tot = Ls[Ls.length - 1] || 1, ph = hash(seed) * 40, end = k * tot;
  const prof = s => { const tp = clamp(Math.min(s / t0, (1 - s) / t1)); return (.12 + .88 * Math.sin(tp * Math.PI / 2)) * (1 + .25 * (vnoise(s * 6 + ph) * 2 - 1)); };
  const N = S.map((q, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [-dy / d, dx / d]; });
  let last = S.length - 1; while (last > 1 && Ls[last] > end) last--;
  const a0 = g.globalAlpha, A = [], B = [];
  for (let i = 0; i <= last; i++) { const h = w * .3 * prof(Ls[i] / tot); A.push([S[i][0] + N[i][0] * h, S[i][1] + N[i][1] * h]); B.push([S[i][0] - N[i][0] * h, S[i][1] - N[i][1] * h]); }
  g.save(); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'butt'; g.lineJoin = 'round';
  if (bleed > 0) { const kk = scaleOf(g); g.filter = `blur(${w * .5 * kk}px)`; g.globalAlpha = a0 * tone * .25 * bleed; g.fill(pathOf(A.concat(B.slice().reverse()))); g.filter = 'none'; }
  g.globalAlpha = a0 * tone; g.fill(pathOf(A.concat(B.slice().reverse())));
  g.lineWidth = Math.max(.6, w / n * 1.5);
  for (let b = 0; b < n; b++) {
    const o = (b + .5) / n - .5, edge = Math.abs(o) * 2, p = new Path2D(); let on = false;
    for (let i = 0; i <= last; i++) {
      const s = Ls[i] / tot, gap = hash(seed * 31 + b * 7.3 + Math.floor(Ls[i] / Math.max(2, w * .35)) * .91) < dry * (Math.pow(s, 1.3) * .9 + edge * .35);
      if (gap) { on = false; continue; }
      const h = w * prof(s) * o, X = S[i][0] + N[i][0] * h, Y = S[i][1] + N[i][1] * h;
      if (on) p.lineTo(X, Y); else { p.moveTo(X, Y); on = true; }
    }
    g.globalAlpha = a0 * tone * (.75 + .25 * hash(seed + b)); g.stroke(p);
  }
  g.restore();
}
// a dot (an eye, a granule of ink): it drops in a little large and settles; o.open 0..1 squashes it shut (an eye opening)
export function dot(P, x, y, r, k = 1, { tone = 1, seed = 1, open = 1, rot = 0 } = {}) {
  k = Math.min(k, local(P)); if (k <= 0) return;
  const { g } = P, R = mulberry(seed * 13 + 5), z = 1 + .35 * (1 - k), pts = Array.from({ length: 9 }, (_, i) => { const an = i / 9 * 6.283, rr = r * z * (.85 + R() * .25); return [Math.cos(an) * rr, Math.sin(an) * rr * Math.max(.06, open)]; });
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = INK; const p = pathOf(spline(pts, true, 4));
  g.globalAlpha *= tone * k; g.fill(p); g.restore();
}
// rain: thin pale strokes slanting down the screen, moving with t only (screen pixels; call at the identity transform)
export function rain(P, t, { a = 1, n = 70, seed = 61, slant = .22 } = {}) {
  if (a <= 0) return;
  const { g, W, H } = P, Rn = mulberry(seed), k = Math.min(W, H) / 1080, p = new Path2D();
  for (let i = 0; i < n; i++) { const sp = (1500 + Rn() * 900) * k, l = (60 + Rn() * 90) * k, x = Rn() * (W + 400 * k), y = ((Rn() * H + t * sp) % (H + 300 * k)) - 150 * k; p.moveTo(x - y * slant, y); p.lineTo(x - (y + l) * slant, y + l); }
  g.save(); g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 1.6 * k; g.globalAlpha *= .28 * a; g.stroke(p); g.restore();
}

// ── words ──
// subtitle on a pale panel sitting in a soft grey wash, a tide line just inside its edge; the speaker in seal red. Same rules as P.subtitle
// (core/brush.js subtitleLayout): Korean two lines, a translation three; throws when it does not fit or would reach into the Shorts UI.
export function washSubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y, rim: 14 }), { g } = P, { x0, x1, top, h, k } = L;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.filter = `blur(${10 * k}px)`; g.globalAlpha = .3; g.fillStyle = INK; g.beginPath(); g.roundRect(x0 - 4 * k, top - 2 * k, x1 - x0 + 8 * k, h + 6 * k, 18 * k); g.fill();
  g.filter = 'none'; g.globalAlpha = .95; g.fillStyle = '#F4EEE1'; g.beginPath(); g.roundRect(x0, top, x1 - x0, h, 12 * k); g.fill();
  g.globalAlpha = .4; g.strokeStyle = INK; g.lineWidth = 1.6 * k; g.beginPath(); g.roundRect(x0 + 8 * k, top + 8 * k, x1 - x0 - 16 * k, h - 16 * k, 8 * k); g.stroke();
  g.restore();
  return subtitleText(P, L, { who, col: INK, whoCol: SEAL });
}
// a title that blooms out of a blot: a soft halo of ink spreads, then the letters come up sharp in it (k 0..1). Returns its box.
export function washTitle(P, text, x, y, size, k = 1) {
  const { g } = P, s = scaleOf(g), a0 = g.globalAlpha;
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK;
  g.filter = `blur(${size * (.06 + .3 * (1 - k)) * s}px)`; g.globalAlpha = a0 * .42 * clamp(k * 2.5); g.fillText(text, x, y);
  g.filter = 'none'; g.globalAlpha = a0 * clamp((k - .3) / .5); g.fillText(text, x, y);
  const m = g.measureText(text); g.restore();
  return { x0: x - m.width / 2, y0: y - m.actualBoundingBoxAscent, x1: x + m.width / 2, y1: y + m.actualBoundingBoxDescent };
}
