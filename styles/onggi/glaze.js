// glaze.js — onggi (Korean earthenware) drawing for hwagong: a round jar of reddish clay under a dark brown ash glaze (잿물). Pictures are lines
// a finger wiped through the wet glaze (손가락 그림): the lighter clay shows through, the glaze piles up dark along both edges. Glaze runs and
// drips down from the shoulder, kiln-ash speckles sit in the glaze, and a gloss of light stays where the light is while the jar turns.
// Everything on a jar lives on its curved surface: a point is (u, y), u the distance round the belly from the front, y the height in world
// units; view(J, rot) turns the jar and projects it. Speckles, drips and the foot's glaze edge are seeded per jar: the same t draws the same.
// Lines appear in drawing order (drawOn): a finger runs along each one in turn, its wet tip leading.
import { pathOf, scaleOf, spline, strokePoly, subtitleLayout, subtitleText, kit, mix, rgba } from '../../core/brush.js';
import { mulberry, monotone, vnoise, clamp } from '../../core/lib.js';

export const GLAZE = '#3E1F0E', DEEP = '#120703', CLAY = '#94602F', CLAY_HI = '#D09C66', ASH = '#D8BC84', SHEEN = '#FFF0DC', BARE = '#9A6A42';
const HALF = Math.PI / 2, TILT = .2;   // TILT: the viewer looks down a little, so the jar's circles are ellipses (front points sit lower)

// ── drawing on: the lines of a group appear one after another (k 0 → 1), each wiped by a finger from its start to its end.
// n: about how many lines the group has. The level lives on the painter (kit), so two painters never share it; nested calls restore it.
const rv = P => kit(P, 'drawOn', () => ({ on: 1, order: 0, idx: 0 }));
export function drawOn(P, k, f, { n = 8 } = {}) {
  const R = rv(P), keep = { ...R }; Object.assign(R, { on: clamp(k), order: n, idx: 0 });
  try { f(); } finally { Object.assign(R, keep); }
}
const local = P => { const R = rv(P), i = R.idx++; if (R.on >= 1) return 1; const h = Math.min(1, i / R.order); return clamp((R.on - .7 * h) / .3); };

// ── the jar: a profile of radii from the mouth (f 0) to the foot (f 1), as fractions of the belly radius R ──
export const PROFILES = {
  round: [[0, .52], [.05, .56], [.12, .74], [.27, .94], [.46, 1], [.66, .95], [.86, .78], [1, .62]],
  tall: [[0, .56], [.04, .6], [.13, .82], [.32, 1], [.56, .95], [.8, .8], [1, .66]],
  wide: [[0, .5], [.04, .54], [.11, .77], [.3, .97], [.48, 1], [.7, .93], [.88, .8], [1, .68]],
  squat: [[0, .6], [.05, .64], [.16, .87], [.4, 1], [.7, .93], [1, .72]],
};
// a jar standing with its foot at (x, base), h tall, belly radius R; lid: a domed lid on the mouth; seed: its speckles, drips and glaze edge
export function makeJar({ x, base, h, R, prof = 'round', lid = false, seed = 1, foot = .075 }) {
  const f = monotone(PROFILES[prof]), Rr = mulberry(seed * 31 + 7), top = base - h, area = R * h / (200 * 470);
  const specks = Array.from({ length: Math.round(340 * area) }, () => {
    const q = Rr(); return [Rr() * 6.283, .1 + Rr() * (.88 - foot), .7 + Rr() * Rr() * 3.2, q < .55 ? 0 : q < .85 ? 1 : 2];
  });
  const drips = Array.from({ length: Math.round(16 * area) }, () => [Rr() * 6.283, .1 + Rr() * .1, 30 + Rr() * Rr() * h * .55, 3 + Rr() * 6, Rr() * 9]);
  return { x, base, h, R, top, lid, seed, foot, specks, drips, r: y => R * f(clamp((y - top) / h)) };
}
// the jar turned by rot (radians): what the drawing calls get. proj(u, y) → [x, y, facing]; facing ≤ 0 is round the back.
export const view = (J, rot = 0) => ({ ...J, rot });
export function proj(V, u, y) {
  if (!V) return [u, y, 1];
  const a = u / V.R - V.rot, c = Math.cos(a), b = clamp(a, -HALF, HALF), r = V.r(y);
  return [V.x + r * Math.sin(b), y + r * TILT * Math.cos(b), c];
}
const ringAt = (V, y, a) => { const r = V.r(y); return [V.x + r * Math.sin(a), y + r * TILT * Math.cos(a)]; };   // a point on a level circle, a from the front

// the jar's outline (screen side of the body): left side down, the front of the foot, right side up, the back of the mouth
function outline(V) {
  const S = [], n = 40, rb = V.r(V.base), r0 = V.r(V.top);
  for (let i = 0; i <= n; i++) { const y = V.top + V.h * i / n; S.push([V.x - V.r(y), y]); }
  for (let i = 1; i < 16; i++) { const a = -HALF + Math.PI * i / 16; S.push([V.x + rb * Math.sin(a), V.base + rb * TILT * Math.cos(a)]); }
  for (let i = n; i >= 0; i--) { const y = V.top + V.h * i / n; S.push([V.x + V.r(y), y]); }
  for (let i = 1; i < 16; i++) { const a = HALF + Math.PI * i / 16; S.push([V.x + r0 * Math.sin(a), V.top + r0 * TILT * Math.cos(a)]); }
  return S;
}
// fill the polygon given by its two sides A and B (surface points), only the runs that face us, up to index m. Points just round the edge
// land on the silhouette, so a line that goes round the back stops at the edge instead of folding back.
function fillSides(P, V, A, B, m = A.length - 1) {
  const { g } = P;
  if (!V) { g.fill(pathOf([...A.slice(0, m + 1), ...B.slice(0, m + 1).reverse()])); return; }
  const PA = A.map(p => proj(V, p[0], p[1])), PB = B.map(p => proj(V, p[0], p[1])), vis = i => PA[i][2] > .02 || PB[i][2] > .02;
  let i = 0;
  while (i <= m) {
    if (!vis(i)) { i++; continue; }
    let j = i; while (j + 1 <= m && vis(j + 1)) j++;
    const a = Math.max(0, i - 1), b = Math.min(m, j + 1);
    g.fill(pathOf([...PA.slice(a, b + 1), ...PB.slice(a, b + 1).reverse()]));
    i = j + 1;
  }
}
const sides = (S, w, o) => { const p = strokePoly(S, w, o), N = S.length; return [p.slice(0, N), p.slice(N).reverse()]; };
const dense = (pts, step = 6) => pts.flatMap((a, i) => {
  if (i === pts.length - 1) return [a];
  const b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
  return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
});

// ── the finger line: the glaze pushed aside into a dark ridge, the clay in the middle, a lighter streak where the finger pressed hardest.
// pts are surface points (V a turned jar) or plain points (V null: a flat glazed surface). Under drawOn the line grows from its start.
export function finger(P, V, pts, w, { seed = 1, smooth = true, closed = false, a = 1 } = {}) {
  const r = local(P); if (r <= 0 || pts.length < 2) return;
  const src = closed ? [...pts, pts[0]] : pts, S = smooth ? spline(src, false, 8) : dense(src, 5), m = Math.max(1, Math.round(r * (S.length - 1)));
  const { g } = P, a0 = g.globalAlpha, o = { t0: .06, t1: .22, jit: .25, min: .28, seed };
  const layers = [[1.34, DEEP, .6, o], [1, CLAY, 1, o], [.42, CLAY_HI, .6, { t0: .1, t1: .3, jit: .4, min: .2, seed: seed + 1 }]];
  for (const [k, col, al, oo] of layers) { g.globalAlpha = a0 * a * al; g.fillStyle = col; const [A, B] = sides(S, w * k, oo); fillSides(P, V, A, B, m); }
  if (r < 1) {   // the wet tip where the finger is now
    const [x, y, c] = proj(V, ...S[m]); if (c > .02) {
      const s = V ? Math.max(.2, c) : 1;
      g.globalAlpha = a0 * a * .6; g.fillStyle = DEEP; g.beginPath(); g.ellipse(x, y, w * .7 * s, w * .7, 0, 0, 6.283); g.fill();
      g.globalAlpha = a0 * a; g.fillStyle = CLAY; g.beginPath(); g.ellipse(x, y, w * .5 * s, w * .5, 0, 0, 6.283); g.fill();
    }
  }
  g.globalAlpha = a0;
}
// a fingertip pressed into the glaze (rice, salt, eyes): a round dab with its own dark rim and a light spot
export function dab(P, V, u, y, r, { a = 1, light = false } = {}) {
  if (local(P) <= .5) return;
  const [x, yy, c] = proj(V, u, y); if (c <= .05) return;
  const { g } = P, a0 = g.globalAlpha, s = V ? c : 1;
  g.globalAlpha = a0 * a * .6; g.fillStyle = DEEP; g.beginPath(); g.ellipse(x, yy, r * 1.3 * s, r * 1.3, 0, 0, 6.283); g.fill();
  g.globalAlpha = a0 * a; g.fillStyle = light ? CLAY_HI : CLAY; g.beginPath(); g.ellipse(x, yy, r * s, r, 0, 0, 6.283); g.fill();
  g.globalAlpha = a0 * a * .55; g.fillStyle = light ? SHEEN : CLAY_HI; g.beginPath(); g.ellipse(x - r * .25 * s, yy - r * .25, r * .4 * s, r * .4, 0, 0, 6.283); g.fill();
  g.globalAlpha = a0;
}

// ── the glaze itself ──
// the bare glaze colour with its kiln-ash speckles, inside the current clip (the jar's body, or a region being glazed over again)
function glazeCoat(P, V) {
  const { g } = P, a0 = g.globalAlpha;
  g.fillStyle = GLAZE; g.fillRect(V.x - V.R * 1.2, V.top - V.R, V.R * 2.4, V.h + V.R * 1.4);
  for (const [th, f, r, kind] of V.specks) {
    const [x, y, c] = proj(V, th * V.R, V.top + f * V.h); if (c <= .05) continue;
    g.globalAlpha = a0 * [.55, .6, .4][kind]; g.fillStyle = [ASH, DEEP, '#8E8A4E'][kind];
    g.beginPath(); g.ellipse(x, y, r * c, r, 0, 0, 6.283); g.fill();
  }
  g.globalAlpha = a0;
}
// glaze a region of the surface over again (the sea closing over a picture): pts a closed polygon of surface points
export function reglaze(P, V, pts) {
  const { g } = P; g.save(); surfClip(P, V, pts); glazeCoat(P, V); g.restore();
}
// clip what follows to a region of the surface (pts: a closed polygon of surface points); the caller saves and restores
export function surfClip(P, V, pts) { P.g.clip(pathOf(dense([...pts, pts[0]], 8).map(([u, y]) => proj(V, u, y)))); }
// the drips: thick glaze that ran down from the shoulder in the kiln, darker and glossy, a bead at the end. On top of the pictures.
function drips(P, V) {
  const { g } = P, a0 = g.globalAlpha;
  for (const [th, f0, len, w, ph] of V.drips) {
    const y0 = V.top + f0 * V.h, u0 = th * V.R, S = Array.from({ length: 14 }, (_, i) => [u0 + Math.sin(i * .7 + ph) * 2, y0 + len * i / 13]);
    const [A, B] = sides(S, w, { t0: .05, t1: .02, jit: .2, min: .5, seed: Math.round(ph * 10) });
    g.globalAlpha = a0 * .62; g.fillStyle = '#160803'; fillSides(P, V, A, B);
    const [A2, B2] = sides(S.map(([u, y]) => [u - w * .28, y]), w * .22, { t0: .1, t1: .2, jit: .2, min: .3, seed: 3 }); g.globalAlpha = a0 * .3; g.fillStyle = '#C89A6A'; fillSides(P, V, A2, B2); g.globalAlpha = a0 * .62; g.fillStyle = '#160803';
    const [x, y, c] = proj(V, u0, y0 + len); if (c > .05) { g.globalAlpha = a0 * .62; g.beginPath(); g.ellipse(x, y + w * .3, w * .75 * c, w * .9, 0, 0, 6.283); g.fill(); g.globalAlpha = a0 * .35; g.fillStyle = '#C89A6A'; g.beginPath(); g.ellipse(x - w * .2 * c, y, w * .22 * c, w * .3, 0, 0, 6.283); g.fill(); }
  }
  g.globalAlpha = a0;
}
// the foot: a band of bare clay below a wavy glaze edge with little tongues of glaze hanging into it
function foot(P, V) {
  const { g } = P, n = 48, edge = a => { const th = a + V.rot; return V.base - V.foot * V.h + 6 * Math.sin(th * 3 + V.seed) + 10 * Math.max(0, vnoise(th * 5 + V.seed * 3) - .55) * 3; };
  const top = Array.from({ length: n + 1 }, (_, i) => { const a = -HALF + Math.PI * i / n; return ringAt(V, edge(a), a); });
  const bot = Array.from({ length: n + 1 }, (_, i) => { const a = HALF - Math.PI * i / n; return ringAt(V, V.base + 4, a); });
  g.fillStyle = BARE; g.fill(pathOf([...top, ...bot]));
  g.lineWidth = 2.2; g.strokeStyle = rgba(DEEP, .7); g.stroke(pathOf(top, false));
}
// the coil and paddle ridges (테) round the neck and shoulder: a light line over a dark one
function ridges(P, V) {
  const { g } = P;
  for (const f of [.07, .19, .36]) {
    const y = V.top + f * V.h, S = Array.from({ length: 33 }, (_, i) => ringAt(V, y, -HALF + Math.PI * i / 32));
    g.lineWidth = 3; g.strokeStyle = rgba(DEEP, .55); g.stroke(pathOf(S.map(([x, yy]) => [x, yy + 2.5]), false));
    g.lineWidth = 1.6; g.strokeStyle = rgba('#B07A4A', .35); g.stroke(pathOf(S, false));
  }
}
// light on the round body: dark at both edges, lit from the left; then the gloss, which stays where the light is however the jar turns
function light(P, V) {
  const { g } = P, x0 = V.x - V.R, x1 = V.x + V.R;
  g.save(); g.globalCompositeOperation = 'multiply';
  const hz = g.createLinearGradient(x0, 0, x1, 0);
  [[0, '#2A221C'], [.1, '#6E5E50'], [.3, '#FFFFFF'], [.52, '#E2D8CC'], [.8, '#7A6A5C'], [.96, '#3A2E26'], [1, '#2A221C']].forEach(([s, c]) => hz.addColorStop(s, c));
  g.fillStyle = hz; g.fillRect(x0 - 20, V.top - V.R, x1 - x0 + 40, V.h + V.R * 1.5);
  const vt = g.createLinearGradient(0, V.top, 0, V.base);
  [[0, '#8A7A6C'], [.18, '#FFFFFF'], [.62, '#F2EAE0'], [1, '#5A4A3E']].forEach(([s, c]) => vt.addColorStop(s, c));
  g.fillStyle = vt; g.fillRect(x0 - 20, V.top - V.R, x1 - x0 + 40, V.h + V.R * 1.5);
  g.restore();
  const band = (a0, a1, f0, f1, al) => {
    const n = 24, L = [], R = [];
    for (let i = 0; i <= n; i++) { const y = V.top + V.h * (f0 + (f1 - f0) * i / n), s = Math.sin(Math.PI * i / n); L.push(ringAt(V, y, a0 + (a1 - a0) * (1 - s) * .5)); R.push(ringAt(V, y, a1 - (a1 - a0) * (1 - s) * .5)); }
    g.globalAlpha = al; g.fillStyle = SHEEN; g.fill(pathOf([...L, ...R.reverse()])); g.globalAlpha = 1;
  };
  band(-.86, -.42, .1, .82, .08); band(-.7, -.56, .16, .6, .13);
  const [hx, hy] = ringAt(V, V.top + .22 * V.h, -.62), rg = g.createRadialGradient(hx, hy, 0, hx, hy, V.R * .16);
  rg.addColorStop(0, 'rgba(255,240,220,.42)'); rg.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = rg; g.fillRect(hx - V.R * .2, hy - V.R * .2, V.R * .4, V.R * .4);
  band(1.3, 1.5, .2, .8, .06);
}
// the mouth: a rolled lip and the dark inside; or a domed lid with a knob
function mouth(P, V) {
  const { g } = P, r0 = V.r(V.top), y = V.top, e = (rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(V.x, y, rx, ry, 0, 0, 6.283); g.fill(); };
  if (V.lid) {
    const rl = r0 * 1.16, dome = r0 * .42, lg = g.createLinearGradient(V.x - rl, 0, V.x + rl, 0);
    lg.addColorStop(0, '#140803'); lg.addColorStop(.3, '#5C3018'); lg.addColorStop(.6, '#341A0B'); lg.addColorStop(1, '#0E0502');
    g.fillStyle = lg; g.beginPath(); g.ellipse(V.x, y + 4, rl, rl * TILT, 0, 0, Math.PI); g.bezierCurveTo(V.x - rl * .9, y - dome, V.x + rl * .9, y - dome, V.x + rl, y + 4); g.fill();
    g.lineWidth = 2; g.strokeStyle = rgba(DEEP, .8); g.beginPath(); g.ellipse(V.x, y + 4, rl, rl * TILT, 0, 0, Math.PI); g.stroke();
    g.fillStyle = '#2C160A'; g.beginPath(); g.ellipse(V.x, y - dome * .74, r0 * .2, r0 * .09, 0, 0, 6.283); g.fill();
    g.globalAlpha = .18; g.fillStyle = SHEEN; g.beginPath(); g.ellipse(V.x - rl * .38, y - dome * .45, rl * .2, dome * .16, -.3, 0, 6.283); g.fill(); g.globalAlpha = 1;
    return;
  }
  e(r0 * 1.08, r0 * 1.08 * TILT, '#4A2612'); e(r0 * .9, r0 * .9 * TILT, '#070302');
  g.lineWidth = 2.5; g.strokeStyle = rgba('#C08A58', .4); g.beginPath(); g.ellipse(V.x, y, r0 * 1.06, r0 * 1.06 * TILT, 0, Math.PI * .95, Math.PI * 1.5); g.stroke();
}
// a whole jar: shadow, glazed body (coat, foot, ridges), the pictures (f(V) draws on the surface), the drips, the light, the mouth or lid
export function jar(P, V, f) {
  const { g } = P, rb = V.r(V.base), body = pathOf(outline(V));
  const sg = g.createRadialGradient(V.x, V.base + 6, 0, V.x, V.base + 6, rb * 1.5);
  sg.addColorStop(0, 'rgba(0,0,0,.6)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.translate(V.x, V.base + 6); g.scale(1, .26); g.translate(-V.x, -V.base - 6); g.fillStyle = sg; g.fillRect(V.x - rb * 1.6, V.base - rb * 1.6, rb * 3.2, rb * 3.2); g.restore();
  g.save(); g.clip(body);
  glazeCoat(P, V); foot(P, V); ridges(P, V);
  if (f) f(V);
  drips(P, V); light(P, V);
  g.restore();
  g.lineWidth = 2; g.strokeStyle = rgba(DEEP, .9); g.stroke(body);
  mouth(P, V);
}

// ── a flat glazed surface filling the frame (a jar so close that its curve is only the light): for the sample scene and stills.
// The speckles and the runs from the top are seeded and made once per frame size, fixed to the screen.
const FLAT = new Map();
function flatTex(W, H) {
  const key = `${W}x${H}`; if (FLAT.has(key)) return FLAT.get(key);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const t = c.getContext('2d'), R = mulberry(4141), m = Math.min(W, H) / 1080, area = W * H / (1080 * 1920);
  t.fillStyle = GLAZE; t.fillRect(0, 0, W, H);
  for (let i = 0; i < 40 * area; i++) { const x = R() * W, y = R() * H, r = (120 + R() * 300) * m, gr = t.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${R() < .5 ? '90,50,24' : '20,8,3'},${.25 + R() * .2})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); t.fillStyle = gr; t.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 2600 * area; i++) { const q = R(), r = (.6 + R() * R() * 3) * m; t.globalAlpha = q < .55 ? .5 : .55; t.fillStyle = q < .55 ? ASH : q < .85 ? DEEP : '#8E8A4E'; t.beginPath(); t.arc(R() * W, R() * H, r, 0, 6.283); t.fill(); }
  t.globalAlpha = 1;
  const top = 100 * m; t.fillStyle = 'rgba(14,6,2,.75)'; t.beginPath(); t.moveTo(0, 0); t.lineTo(W, 0); for (let i = 0; i <= 28; i++) t.lineTo(W - i * W / 28, top + Math.sin(i * 1.7) * 14 * m); t.closePath(); t.fill();
  for (let i = 0; i < 16 * W / 1080; i++) {
    const x = (30 + i * 70 + R() * 40) * m, w = (14 + R() * 20) * m, len = (30 + R() * R() * 340) * m, S = Array.from({ length: 12 }, (_, k) => [x + Math.sin(k + i) * 2 * m, top - 6 * m + len * k / 11]);
    t.fillStyle = 'rgba(12,5,2,.88)'; t.fill(pathOf(strokePoly(S, w, { t0: .02, t1: .05, jit: .2, min: .55, seed: i + 3 })));
    t.beginPath(); t.ellipse(x, top + len, w * .45, w * .55, 0, 0, 6.283); t.fill();
    t.fillStyle = 'rgba(255,230,200,.55)'; t.beginPath(); t.ellipse(x - w * .15, top + len - 2 * m, 2.6 * m, 5 * m, 0, 0, 6.283); t.fill();
  }
  FLAT.set(key, c); return c;
}
export function flatGlaze(P) { const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(flatTex(W, H), 0, 0); g.restore(); }
// the light on a flat close-up: a soft vertical gloss on the left and darker edges (the jar's curve). Call after the pictures.
export function flatLight(P) {
  const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'multiply'; const hz = g.createLinearGradient(0, 0, W, 0);
  [[0, '#5A4A40'], [.25, '#FFFFFF'], [.6, '#E6DCD0'], [1, '#4A3C32']].forEach(([s, c]) => hz.addColorStop(s, c)); g.fillStyle = hz; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over'; const sh = g.createLinearGradient(W * .17, 0, W * .37, 0);
  sh.addColorStop(0, 'rgba(255,230,200,0)'); sh.addColorStop(.5, 'rgba(255,230,200,.12)'); sh.addColorStop(1, 'rgba(255,230,200,0)'); g.fillStyle = sh; g.fillRect(W * .17, 0, W * .2, H);
  g.restore();
}

// ── words ──
// subtitle on a glazed tile with a border wiped by a finger; the speaker in light clay. The shared layout and its rules (core/brush.js:
// Korean two lines, translations three, never into the Shorts UI); only the tile is this style's own.
export function glazeSubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y, rim: 6 }), { g } = P, { x0, x1, top, h, k } = L;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = rgba('#1C0D05', .93); g.beginPath(); g.roundRect(x0, top, x1 - x0, h, 14 * k); g.fill();
  const i = 11 * k, S = [[x0 + i, top + i], [x1 - i, top + i], [x1 - i, top + h - i], [x0 + i, top + h - i], [x0 + i, top + i * 1.4]];
  const line = (w, col, al, sd) => { g.globalAlpha = al; g.fillStyle = col; g.fill(pathOf(strokePoly(dense(S, 4), w, { t0: .01, t1: .02, jit: .35, min: .6, seed: sd }))); };
  line(7 * k, DEEP, .7, 61); line(5 * k, CLAY, .9, 61); line(2 * k, CLAY_HI, .5, 62); g.globalAlpha = 1;
  g.restore();
  return subtitleText(P, L, { who, col: '#F4DEC2', whoCol: CLAY_HI });
}
// the title: letters wiped through the glaze (clay inside a dark ridge of pushed glaze), written left to right as reveal goes 0 → 1.
// Returns its box.
export function glazeTitle(P, text, x, y, size, { reveal = 1 } = {}) {
  if (reveal <= 0) return null;
  const { g } = P, k = scaleOf(g);
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const m = g.measureText(text), w = m.width, box = { x0: x - w / 2 - size * .1, y0: y - m.actualBoundingBoxAscent - size * .1, x1: x + w / 2 + size * .1, y1: y + m.actualBoundingBoxDescent + size * .1 };
  if (reveal < 1) { g.beginPath(); g.rect(box.x0, box.y0 - size, (box.x1 - box.x0) * reveal, box.y1 - box.y0 + 2 * size); g.clip(); }
  g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18 * k; g.shadowOffsetY = 5 * k;
  g.lineWidth = size * .17; g.strokeStyle = DEEP; g.strokeText(text, x, y); g.shadowColor = 'transparent';
  const fg = g.createLinearGradient(0, y - size * .5, 0, y + size * .5); fg.addColorStop(0, '#E6B47E'); fg.addColorStop(1, '#A0663A');
  g.fillStyle = fg; g.fillText(text, x, y);
  g.lineWidth = size * .025; g.strokeStyle = rgba(mix(CLAY_HI, SHEEN, .4), .45); g.strokeText(text, x - size * .012, y - size * .012);
  g.restore();
  return box;
}
