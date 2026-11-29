// inlay.js — Goryeo inlaid celadon (상감청자) drawing for hwagong: a maebyeong vase on a dark ground is the screen. Its body wears a jade-green
// glaze (비색) that pools darker toward the edges and the foot; the picture is cut into the clay and filled with white slip (백토) or black slip
// (자토), then seen through the glaze, so it is soft and a little green. A ruyi band (여의두문) on the shoulder, a lotus-petal band (연판문) at the
// foot, fine crackle (빙렬) and a slow glaze shine. Lines are carved in first (a dark groove) and then fill with slip.
// Everything is in 1080x1920 design coordinates under the current transform; every texture is seeded and made once: the same t draws the same.
import { spline, strokePoly, subtitleLayout, subtitleText, pathOf, scaleOf, kit } from '../../core/brush.js';
import { mulberry, clamp, monotone, vnoise } from '../../core/lib.js';

export const GROUND = '#111415', SPOT = '#2A3231', GLAZE = '#7FA793', JADE = '#B2D3C0', DEEP = '#3B6151', WHITE = '#EDEBDD', BLACK = '#1C2420',
  GROOVE = '#4A6E5E', CLAY = '#98856A', CRACK = '#294235';
const TAU = Math.PI * 2;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const CACHE = new Map(), once = (key, make) => CACHE.has(key) ? CACHE.get(key) : (CACHE.set(key, make()), CACHE.get(key));

// ── the vase (매병): a small dish mouth, a short neck, a broad high shoulder, a long body narrowing to the foot ──
export const CX = 540, TOP = 300, FOOT = 1892, RMAX = 522;
const half = monotone([[300, 84], [324, 86], [336, 68], [372, 62], [404, 74], [432, 170], [470, 318], [520, 424], [580, 484], [660, 514], [760, 522],
  [900, 512], [1100, 480], [1300, 432], [1500, 374], [1660, 332], [1780, 306], [1846, 300], [1880, 312], [1892, 312]]);
export const halfAt = y => half(clamp(y, TOP, FOOT));
// the bands and the picture field between them (y at the front of the pot); the band lines dip a little toward us (the pot is seen from a
// little above), dip(y, θ) gives that line's y at angle θ (0 = the front)
export const BANDS = { neck: 404, shoulder: [470, 566], field: [584, 1606], foot: [1622, 1806] };
const dip = (y, th) => y + .05 * halfAt(y) * (Math.cos(th) - 1);
const vpath = () => once('vpath', () => {
  const R = [], L = [];
  for (let y = TOP; y <= FOOT; y += 6) { const r = halfAt(y); R.push([CX + r, y]); L.push([CX - r, y]); }
  return pathOf([...R, ...L.reverse()], true);
});
// the picture field: the body between the shoulder band and the foot band, its top and bottom following the band lines
export const fieldPath = () => once('field', () => {
  const [y0, y1] = BANDS.field, top = [], bot = [];
  for (let i = 0; i <= 40; i++) { const th = -Math.PI / 2 + i / 40 * Math.PI; top.push([CX + halfAt(y0) * Math.sin(th), dip(y0, th)]); bot.push([CX + halfAt(y1) * Math.sin(th), dip(y1, th)]); }
  const side = (y, s) => { const out = []; for (let yy = y0; yy <= y1; yy += 10) out.push([CX + s * halfAt(yy), yy]); return out; };
  return pathOf([...top, ...side(y0, 1), ...bot.reverse(), ...side(y0, -1).reverse()], true);
});

// textures in design space at the frame's scale (×1.3 so a push-in stays sharp), made once per frame size
const texScale = P => Math.min(P.W / 1080, P.H / 1920) * 1.3;
// a gradient across the pot on every pixel row of a texture (one device pixel high, so rows never overlap into bands): stops from left
// edge (0) to right edge (1) at that row's width
function rows(t, q, stops) {
  t.save(); t.setTransform(1, 0, 0, 1, 0, 0);
  for (let py = Math.floor(TOP * q); py <= Math.ceil(FOOT * q); py++) {
    const r = halfAt(py / q) * q, x0 = CX * q - r, gr = t.createLinearGradient(x0, 0, x0 + 2 * r, 0);
    for (const [o, c] of stops) gr.addColorStop(o, c);
    t.fillStyle = gr; t.fillRect(Math.floor(x0) - 1, py, Math.ceil(2 * r) + 3, 1);
  }
  t.restore();
}
// the body's glaze: lighter in the middle, pooled darker toward the edges and the foot, soft mottling and tiny bubbles. Opaque inside the vase.
function bodyTex(P) {
  const q = texScale(P);
  return once(`body${q}`, () => {
    const c = canvas(1080 * q, 1920 * q), t = c.getContext('2d'), R = mulberry(4141);
    t.scale(q, q); t.save(); t.clip(vpath());
    t.fillStyle = GLAZE; t.fillRect(0, 0, 1080, 1920);
    rows(t, q, [[0, '#41695A'], [.18, '#6E9A86'], [.4, '#9DC3AE'], [.6, '#8BB49F'], [.84, '#6A9581'], [1, '#3E6556']]);   // the curve of the pot: a light middle, darker pooled edges
    const v = t.createLinearGradient(0, TOP, 0, FOOT);   // glaze runs down: thicker and greener low on the body, thin on the shoulder's top
    v.addColorStop(0, 'rgba(210,236,222,.16)'); v.addColorStop(.25, 'rgba(0,0,0,0)'); v.addColorStop(.8, 'rgba(30,72,56,.12)'); v.addColorStop(1, 'rgba(28,66,52,.32)');
    t.fillStyle = v; t.fillRect(0, 0, 1080, 1920);
    for (let i = 0; i < 120; i++) {   // mottling: the glaze lies a little thicker here and thinner there
      const x = CX + (R() - .5) * 1040, y = TOP + R() * (FOOT - TOP), r = 40 + R() * 160, gr = t.createRadialGradient(x, y, 0, x, y, r), dark = R() < .55;
      gr.addColorStop(0, dark ? `rgba(40,86,66,${.06 + R() * .07})` : `rgba(200,232,214,${.05 + R() * .07})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      t.fillStyle = gr; t.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    t.restore(); return c;
  });
}
// over the picture: the glaze seen from outside — the curve shading again (lighter), crackle and bubbles. Transparent between the lines.
function glazeTex(P) {
  const q = texScale(P);
  return once(`glaze${q}`, () => {
    const c = canvas(1080 * q, 1920 * q), t = c.getContext('2d'), R = mulberry(5252);
    t.scale(q, q); t.save(); t.clip(vpath());
    rows(t, q, [[0, 'rgba(10,34,26,.62)'], [.1, 'rgba(10,34,26,.3)'], [.28, 'rgba(10,34,26,0)'], [.74, 'rgba(10,34,26,0)'], [.9, 'rgba(10,34,26,.32)'], [1, 'rgba(10,34,26,.66)']]);
    t.lineCap = 'round'; t.lineJoin = 'round';
    for (let i = 0; i < 1500; i++) {   // crackle: short wandering cracks that branch, dark mostly, a few catching the light
      let x = CX + (R() - .5) * 1060, y = TOP + R() * (FOOT - TOP), a = R() * TAU;
      t.strokeStyle = R() < .82 ? `rgba(32,62,48,${.16 + R() * .2})` : `rgba(235,250,240,${.12 + R() * .12})`; t.lineWidth = .5 + R() * .7;
      t.beginPath(); t.moveTo(x, y);
      for (let k = 0, n = 2 + R() * 5; k < n; k++) { a += (R() - .5) * 2.2; const l = 8 + R() * 26; x += Math.cos(a) * l; y += Math.sin(a) * l; t.lineTo(x, y); }
      t.stroke();
    }
    for (let i = 0; i < 700; i++) { t.fillStyle = `rgba(235,250,242,${.08 + R() * .18})`; t.beginPath(); t.arc(CX + (R() - .5) * 1040, TOP + R() * (FOOT - TOP), .5 + R() * 1.6, 0, TAU); t.fill(); }
    t.restore(); return c;
  });
}

// ── carving in: marks are carved (a dark groove) and then filled with slip, one after another ──
// Inside carving(P, s, f) the i-th mark drawn (a line, a patch, a dot) shows clamp(s − i) of itself: the first half of that cuts the groove
// along it, the second half fills it with slip. So a scene is carved in mark by mark as s grows with time, and s falling takes the last marks
// back first (a line emptying). The order is the drawing order, the same every frame. Outside carving every mark is whole.
const carve = P => kit(P, 'carve', () => ({ c: null }));
export function carving(P, s, f) { const R = carve(P), prev = R.c; R.c = { s, i: 0 }; try { f(); } finally { R.c = prev; } }
const mark = P => { const c = carve(P).c; return c ? clamp(c.s - c.i++) : 1; };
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
const SLIP = { white: [WHITE, 'rgba(255,255,250,.5)'], black: [BLACK, 'rgba(70,92,80,.5)'] };
// an inlaid line: the groove cut along it, then the slip filling it from its start. A hand-cut line: its width wobbles a little (seeded).
// col 'white' or 'black'; pts are smoothed unless smooth is false; closed for a ring
export function line(P, pts, w = 5, { col = 'black', closed = false, smooth = true, n = 8, seed = 1, a = 1 } = {}) {
  const r = mark(P); if (r <= 0 || pts.length < 2) return;
  const { g } = P, S0 = smooth ? spline(pts, closed, n) : pts, S = closed ? S0.concat([S0[0]]) : S0, cut = clamp(r * 2), fill = clamp(r * 2 - 1);
  g.save(); g.globalAlpha *= a; g.lineCap = 'round'; g.lineJoin = 'round';
  if (fill < 1) { const G = head(S, cut); if (G.length > 1) { g.strokeStyle = GROOVE; g.lineWidth = w * 1.05; g.stroke(pathOf(G, false)); g.strokeStyle = 'rgba(20,44,34,.55)'; g.lineWidth = w * .45; g.stroke(pathOf(G, false)); } }
  if (fill > 0) {
    const F = head(S, fill); if (F.length > 1) {
      const [c0, c1] = SLIP[col] || SLIP.black;
      g.fillStyle = c0; g.fill(pathOf(strokePoly(F, w, { t0: .02, t1: .02, jit: .14, seed, min: .7 }), true));
      g.strokeStyle = c1; g.lineWidth = w * .3; g.stroke(pathOf(F, false));
    }
  }
  g.restore();
}
// an inlaid area (a crane's body, a magpie's back): its outline is cut first, then slip fills it, wiped in from its left edge.
// edge: an inlaid line of the other colour around it (w its width, 0 for none)
export function patch(P, pts, { col = 'white', edge = col === 'white' ? 'black' : 'white', w = 3, smooth = true, n = 8, a = 1 } = {}) {
  const r = mark(P); if (r <= 0 || pts.length < 3) return;
  const { g } = P, S = smooth ? spline(pts, true, n) : pts, p = pathOf(S, true), cut = clamp(r * 2), fill = clamp(r * 2 - 1);
  g.save(); g.globalAlpha *= a; g.lineJoin = 'round'; g.lineCap = 'round';
  if (fill < 1) { const G = head(S.concat([S[0]]), cut); if (G.length > 1) { g.strokeStyle = GROOVE; g.lineWidth = Math.max(2.5, w * 1.1); g.stroke(pathOf(G, false)); } }
  if (fill > 0) {
    let x0 = 1e9, x1 = -1e9; for (const [x] of S) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    g.save(); if (fill < 1) { g.beginPath(); g.rect(x0 - 2, -1e5, (x1 - x0 + 4) * fill, 2e5); g.clip(); }
    const [c0, c1] = SLIP[col] || SLIP.white; g.fillStyle = c0; g.fill(p);
    if (col === 'white') { g.globalAlpha *= .5; g.strokeStyle = c1; g.lineWidth = 6; g.save(); g.clip(p); g.translate(-2, -3); g.stroke(p); g.restore(); }
    g.restore();
    if (edge && w > 0 && fill >= 1) { g.strokeStyle = SLIP[edge][0]; g.lineWidth = w; g.stroke(p); }
  }
  g.restore();
}
// a small inlaid dot (an eye, a scale, a star)
export function dot(P, x, y, r, { col = 'black', ry = r } = {}) {
  const k = mark(P); if (k <= 0) return;
  const { g } = P; g.save(); g.fillStyle = k < .5 ? GROOVE : SLIP[col][0]; g.beginPath(); g.ellipse(x, y, r * Math.min(1, .4 + k), ry * Math.min(1, .4 + k), 0, 0, TAU); g.fill(); g.restore();
}

// ── the bands, laid round the pot: a motif at angle θ sits at x = CX + r·sin θ and is squeezed by cos θ toward the sides; phi turns the pot ──
const around = (P, y, n, phi, f) => {
  for (let i = 0; i < n; i++) {
    let th = (i / n) * TAU - phi; th = Math.atan2(Math.sin(th), Math.cos(th));
    const c = Math.cos(th); if (c <= .06) continue;
    const { g } = P; g.save(); g.translate(CX + halfAt(y) * Math.sin(th), dip(y, th)); g.scale(c, 1); f(i, th); g.restore();
  }
};
const ringLine = (P, y, col, w) => line(P, Array.from({ length: 33 }, (_, i) => { const th = -Math.PI / 2 + i / 32 * Math.PI; return [CX + halfAt(y) * Math.sin(th), dip(y, th)]; }), w, { col, smooth: false });
// the shoulder: double lines, and ruyi heads (여의두: three lobes and a point) hanging down, black with a white echo inside
// the foot: double lines, and lotus petals standing up, white outlines with a black vein
export function bands(P, phi = 0) {
  const [s0, s1] = BANDS.shoulder, [f0, f1] = BANDS.foot;
  ringLine(P, BANDS.neck, 'white', 3); ringLine(P, BANDS.neck + 9, 'black', 2.4);
  ringLine(P, s0, 'black', 3.4); ringLine(P, s0 + 9, 'white', 2.6);
  around(P, s0 + 14, 14, phi, () => {
    const w = 50, h = (s1 - s0) - 30, R = [[0, h * .04], [-w * .55, -h * .02], [-w * .98, h * .22], [-w * .9, h * .56], [-w * .52, h * .6], [-w * .34, h * .78], [0, h], [w * .34, h * .78], [w * .52, h * .6], [w * .9, h * .56], [w * .98, h * .22], [w * .55, -h * .02]];
    line(P, R, 3.2, { col: 'black', closed: true });
    line(P, [[-w * .5, h * .5], [-w * .52, h * .2], [-w * .18, h * .16], [0, h * .4], [w * .18, h * .16], [w * .52, h * .2], [w * .5, h * .5]], 2.4, { col: 'white' });
    dot(P, 0, h * .64, 4, { col: 'black' });
  });
  ringLine(P, s1 - 6, 'white', 2.6); ringLine(P, s1 + 3, 'black', 3.4);
  ringLine(P, f0, 'black', 3.4); ringLine(P, f0 + 9, 'white', 2.6);
  around(P, f1 - 4, 22, phi + .14, () => {
    const w = 34, h = (f1 - f0) - 30, S = [[-w, 0], [-w * 1.05, -h * .45], [-w * .7, -h * .8], [0, -h], [w * .7, -h * .8], [w * 1.05, -h * .45], [w, 0]];
    line(P, S, 3, { col: 'white' }); line(P, [[0, -6], [0, -h * .78]], 2.2, { col: 'black', smooth: false });
  });
  ringLine(P, f1, 'white', 2.6); ringLine(P, f1 + 8, 'black', 3);
}

// ── the pot as the screen ──
// the dark ground with a soft light behind the pot and its shadow on the shelf. Full frame, screen space. light 0..1 dims the room (night).
export function ground(P, { light = 1 } = {}) {
  const { g, W, H } = P, k = Math.min(W / 1080, H / 1920), cx = W / 2, cy = H / 2 + 40 * k;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = GROUND; g.fillRect(0, 0, W, H);
  const sp = g.createRadialGradient(cx - 60 * k, cy - 300 * k, 60 * k, cx, cy, 1150 * k);
  sp.addColorStop(0, `rgba(58,70,66,${.9 * light})`); sp.addColorStop(.5, `rgba(38,46,44,${.7 * light})`); sp.addColorStop(1, 'rgba(17,20,21,0)');
  g.fillStyle = sp; g.fillRect(0, 0, W, H); g.restore();
}
// the shine on the glaze: a soft upright highlight left of the middle that follows the pot's curve, and a smaller one on the shoulder.
// It drifts slowly with t (seeded smooth noise), never jumps.
function sheen(P, t) {
  const { g } = P, k = scaleOf(g), th = -.52 + .16 * (2 * vnoise(t * .11 + 7.3) - 1), wob = .05 * (2 * vnoise(t * .07 + 2.1) - 1);
  const strip = (a, w, y0, y1) => { const L = [], R = []; for (let y = y0; y <= y1; y += 12) { const r = halfAt(y); L.push([CX + r * Math.sin(a - w), y]); R.push([CX + r * Math.sin(a + w), y]); } return pathOf([...L, ...R.reverse()], true); };
  g.save(); g.clip(vpath());
  g.filter = `blur(${26 * k}px)`; g.fillStyle = 'rgba(236,250,242,.13)'; g.fill(strip(th, .16 + wob, TOP + 90, FOOT - 120));
  g.filter = `blur(${7 * k}px)`; g.fillStyle = 'rgba(248,255,252,.22)'; g.fill(strip(th + .02, .035, TOP + 150, FOOT - 260));
  g.filter = `blur(${10 * k}px)`; g.fillStyle = 'rgba(248,255,252,.18)'; g.beginPath(); g.ellipse(CX + 300 * Math.sin(th + .9), 470, 70, 18, -.35, 0, TAU); g.fill();
  g.restore();
}
// the pot. picture(Q) draws the scene on the field in design coordinates (Q is a painter: the screen one, or one drawing off screen while the
// pot turns). phi turns the pot: 0 shows picture's side, π shows back's side (back must be given for a turn). bandsK (0..1) carves the bands
// in. t moves the shine. Returns nothing; draws under the current transform.
export function vessel(P, { t = 0, phi = 0, picture, back, bandsK = 1 } = {}) {
  const { g } = P, vp = vpath();
  g.save();
  g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(CX + 30, FOOT + 4, 360, 26, 0, 0, TAU); g.fill();   // the shadow on the shelf
  g.save(); g.clip(vp); g.drawImage(bodyTex(P), 0, 0, 1080, 1920);
  g.save(); g.clip(fieldPath());
  const turned = Math.abs(Math.sin(phi / 2)) > 1e-3 && Math.abs(Math.cos(phi / 2)) > 1e-3;
  if (back && turned) turning(P, phi, picture, back);
  else if (Math.cos(phi / 2) ** 2 >= .5 || !back) picture?.(P); else back(P);
  g.restore();
  carving(P, bandsK * 200, () => bands(P, phi));
  g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgb(216,236,224)'; g.fillRect(0, 0, 1080, 1920); g.globalCompositeOperation = 'source-over';   // the slip seen through green glaze
  g.drawImage(glazeTex(P), 0, 0, 1080, 1920);
  g.fillStyle = CLAY; g.fillRect(0, FOOT - 14, 1080, 20);   // the unglazed foot ring shows the clay
  g.restore();
  sheen(P, t);
  g.lineWidth = 3; g.strokeStyle = 'rgba(8,22,16,.85)'; g.stroke(vp);
  g.lineWidth = 1.6; g.strokeStyle = 'rgba(210,240,224,.28)'; g.save(); g.clip(vp); g.translate(3, 0); g.stroke(vp); g.restore();
  g.restore();
}
// turning the pot: both sides are drawn flat (as when each faces us) into two canvases, then laid back on the cylinder in thin columns.
// The column at u = (x − cx) / R shows the surface at angle asin(u) + phi; |angle| < π/2 is the front side, the rest the back.
function turning(P, phi, a, b) {
  const { g, W, H } = P, m = g.getTransform(), bufs = [once(`turnA${W}x${H}`, () => canvas(W, H)), once(`turnB${W}x${H}`, () => canvas(W, H))];
  [a, b].forEach((f, i) => { const c = bufs[i].getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.setTransform(m); c.save(); f(Object.create(P, { g: { value: c } })); c.restore(); });
  const cx = m.a * CX + m.e, R = RMAX * m.a, step = Math.max(1, Math.round(2 * m.a)), wrap = v => Math.atan2(Math.sin(v), Math.cos(v));
  const src = x => { const th = wrap(Math.asin(clamp((x - cx) / R, -1, 1)) + phi), front = Math.abs(th) < Math.PI / 2; return [front ? 0 : 1, cx + R * Math.sin(front ? th : wrap(th - Math.PI))]; };
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  for (let x = Math.floor(cx - R); x < cx + R; x += step) {
    const [i, s0] = src(x), [j, s1] = src(x + step);
    const sw = i === j ? Math.max(.5, Math.abs(s1 - s0)) : .5;
    g.drawImage(bufs[i], Math.min(s0, i === j ? s1 : s0), 0, sw, H, x, 0, step, H);
  }
  g.restore();
}

// ── words ──
// letters inlaid in white slip: the groove cut first (k 0..0.5, wiped from the left), then filled (k 0.5..1); a thin black line inside the
// edge and a celadon rim round the letter so it reads on the dark ground and on the glaze. Draws where the transform puts it, centred on x,
// middle at y. Returns the letters' box.
export function inlayTitle(P, text, x, y, size, { k = 1 } = {}) {
  const { g } = P; if (k <= 0) return null;
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const w = g.measureText(text).width, x0 = x - w / 2, cut = clamp(k * 2), fill = clamp(k * 2 - 1);
  const wipe = (f, draw) => { if (f <= 0) return; g.save(); if (f < 1) { g.beginPath(); g.rect(x0 - size * .3, y - size, (w + size * .6) * f, size * 2); g.clip(); } draw(); g.restore(); };
  wipe(cut, () => { g.lineWidth = size * .13; g.strokeStyle = 'rgba(178,211,192,.9)'; g.strokeText(text, x, y); g.fillStyle = GROOVE; g.fillText(text, x, y); });
  wipe(fill, () => { g.fillStyle = WHITE; g.fillText(text, x, y); g.lineWidth = Math.max(1.2, size * .022); g.strokeStyle = BLACK; g.strokeText(text, x, y); });
  g.restore();
  return { x0, y0: y - size * .62, x1: x0 + w, y1: y + size * .62 };
}
// subtitle on a tile of white slip with an inlaid black double line and a celadon rim; text in black slip, the speaker in deep celadon.
// Same rules as brush.js P.subtitle (core/brush.js subtitleLayout): Korean breaks by characters (two lines at most), a translation by width
// (three lines at most); throws on too many lines, on text too wide even at the smallest size, and (vertical) when the tile would reach into
// the Shorts UI. Returns the tile's box and its line count.
export function inlaySubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y, inset: 76, minH: 108, padV: 44 }), { g } = P, { x0, x1, top, h, k } = L;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect(x0 + 4 * k, top + 8 * k, x1 - x0, h, 16 * k); g.fill();
  g.fillStyle = '#7FA793'; g.beginPath(); g.roundRect(x0, top, x1 - x0, h, 16 * k); g.fill();
  g.fillStyle = '#E9E8DC'; g.beginPath(); g.roundRect(x0 + 7 * k, top + 7 * k, x1 - x0 - 14 * k, h - 14 * k, 11 * k); g.fill();
  g.strokeStyle = BLACK; g.lineWidth = 2.6 * k; g.beginPath(); g.roundRect(x0 + 15 * k, top + 15 * k, x1 - x0 - 30 * k, h - 30 * k, 7 * k); g.stroke();
  g.lineWidth = 1.4 * k; g.beginPath(); g.roundRect(x0 + 21 * k, top + 21 * k, x1 - x0 - 42 * k, h - 42 * k, 5 * k); g.stroke();
  g.restore();
  return subtitleText(P, L, { who, col: '#1E2622', whoCol: '#2F6A55' });
}
