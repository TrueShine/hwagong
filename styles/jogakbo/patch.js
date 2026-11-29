// patch.js — jogakbo (patchwork wrapping cloth) drawing for hwagong: a ground of ramie patches sewn edge to edge, with darker seam
// allowances where two layers overlap and tiny whip-stitches along every seam; indigo dye that soaks into the sky patches at night;
// scene pieces cut from cloth and appliquéd on top (a seam shadow under each, a turned-under hem, a running stitch just inside the edge);
// a fine weave over every fabric. Pieces arrive the way they are sewn: each slides in and lands, then a needle runs the stitches round it.
// The cloth can be folded up into a bundle (보자기 싸기) and opened again. Every patch, thread, slub and stitch is seeded: the same t draws the same.
import { spline, pathOf, scaleOf, kit, shade, subtitleLayout, subtitleText } from '../../core/brush.js';
import { mulberry, clamp, eo, lerp } from '../../core/lib.js';

export const RAMIE = '#E9DFC8', INDIGO = '#2F3E73', SEAM = '#5A4A36', THREAD = '#F6EEDC', KNOT = '#3B2E2A', RED = '#B5402F', TABLE = '#2A211B';
export const HORIZON = 880;   // design y where the sky patches meet the field patches

// ── geometry helpers ──
const area = S => S.reduce((a, p, i) => { const q = S[(i + 1) % S.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const centre = S => { let x = 0, y = 0; for (const p of S) { x += p[0]; y += p[1]; } return [x / S.length, y / S.length]; };
function dense(S, step = 6) {   // a closed polygon with a point every `step` units
  const out = [];
  S.forEach((a, i) => { const b = S[(i + 1) % S.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
  return out;
}
// the line a running stitch follows: the outline moved d units inwards along its normals
function inset(S, d) {
  const sg = Math.sign(area(S)) || 1, n = S.length;
  return S.map((p, i) => {
    const a = S[(i - 1 + n) % n], b = S[(i + 1) % n], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
    return [p[0] - ty / l * d * sg, p[1] + tx / l * d * sg];
  });
}
const lengths = S => { const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1])); return L; };
function pointAt(S, L, s) {   // the point and direction s units along an open polyline with cumulative lengths L
  let i = 1; while (i < S.length - 1 && L[i] < s) i++;
  const a = S[i - 1], b = S[i], u = clamp((s - L[i - 1]) / ((L[i] - L[i - 1]) || 1));
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0])];
}

// ── the weave: one seeded tile of warp and weft threads with a few slubs, repeated in the fabric's own coordinates ──
const TILES = new Map();
function tile() {
  if (TILES.has('w')) return TILES.get('w');
  const c = document.createElement('canvas'), Z = 2, N = 96; c.width = c.height = N * Z;   // drawn at 2x, shown at half: crisp threads 3 units apart
  const t = c.getContext('2d'), R = mulberry(4040); t.scale(Z, Z); t.lineCap = 'butt';
  for (let i = 0; i < N / 3; i++) {
    const y = i * 3 + 1.5, dark = R() < .55;
    t.strokeStyle = dark ? `rgba(70,52,30,${.07 + R() * .12})` : `rgba(255,252,240,${.10 + R() * .16})`; t.lineWidth = .9 + R() * .5;
    t.beginPath(); t.moveTo(0, y); t.lineTo(N, y); t.stroke();
  }
  for (let i = 0; i < N / 3; i++) {
    const x = i * 3 + 1.5, dark = R() < .5;
    t.strokeStyle = dark ? `rgba(70,52,30,${.05 + R() * .08})` : `rgba(255,252,240,${.08 + R() * .12})`; t.lineWidth = .8 + R() * .4;
    t.beginPath(); t.moveTo(x, 0); t.lineTo(x, N); t.stroke();
  }
  for (let i = 0; i < 7; i++) {   // slubs: a thread thicker for a short run, as ramie is spun by hand
    const y = Math.floor(R() * N / 3) * 3 + 1.5, x = R() * N * .6, l = 12 + R() * 26;
    t.strokeStyle = `rgba(90,70,40,${.10 + R() * .1})`; t.lineWidth = 1.8 + R(); t.beginPath(); t.moveTo(x, y); t.lineTo(x + l, y); t.stroke();
  }
  TILES.set('w', c); return c;
}
const weave = P => kit(P, 'weave', () => { const p = P.g.createPattern(tile(), 'repeat'); p.setTransform(new DOMMatrix().scale(.5)); return p; });

// ── the ground: ramie patches sewn edge to edge, made once per frame size in design units (1080 x 1920) ──
const SKY = ['#EDE5D0', '#E3D9BF', '#D9E1E4', '#E9D8CF', '#DCE3D2', '#F0E7D4', '#D5DCE6', '#E6DCC4'];
const FIELD = ['#D8C08A', '#CDB47A', '#C9B98E', '#BFA978', '#D9C79C', '#C4B27E', '#D2BC86'];
function layout() {
  const R = mulberry(71), out = [];
  const split = (x, y, w, h, d, cols, zone) => {
    if (d > 4 || (w < 170 && h < 170) || (d > 1 && R() < .22)) {
      const col = cols[Math.floor(R() * cols.length)];
      if (w > 120 && h > 120 && R() < .18) {   // now and then a square cut corner to corner into two triangles
        const flip = R() < .5, A = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], [a, b, c, e] = flip ? [A[1], A[2], A[3], A[0]] : A;
        out.push({ pts: [a, b, c], col, zone }, { pts: [a, c, e], col: cols[Math.floor(R() * cols.length)], zone });
      } else out.push({ pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], col, zone });
      return;
    }
    if (w > h) { const s = Math.round(w * (.3 + R() * .4)); split(x, y, s, h, d + 1, cols, zone); split(x + s, y, w - s, h, d + 1, cols, zone); }
    else { const s = Math.round(h * (.3 + R() * .4)); split(x, y, w, s, d + 1, cols, zone); split(x, y + s, w, h - s, d + 1, cols, zone); }
  };
  split(0, 0, 1080, HORIZON, 0, SKY, 'sky'); split(0, HORIZON, 540, 1920 - HORIZON, 1, FIELD, 'field'); split(540, HORIZON, 540, 1920 - HORIZON, 1, FIELD, 'field');
  return out;
}
export const PATCHES = layout();
// one ground patch, as it is sewn: the colour, the weave, the seam allowance showing through the ramie, the seam, the whip-stitches
function sewPatch(t, pts, col, pattern) {
  const p = pathOf(pts);
  t.fillStyle = col; t.fill(p); t.fillStyle = pattern; t.fill(p);
  t.save(); t.clip(p); t.lineWidth = 14; t.strokeStyle = 'rgba(90,70,45,.13)'; t.stroke(p); t.lineWidth = 4; t.strokeStyle = 'rgba(90,70,45,.18)'; t.stroke(p); t.restore();
  t.lineWidth = 2.2; t.strokeStyle = 'rgba(90,74,54,.6)'; t.stroke(p);
  t.strokeStyle = 'rgba(250,244,230,.72)'; t.lineWidth = 1.3; t.beginPath();
  const S = inset(dense(pts, 4), 3.2);
  for (let i = 0; i < S.length; i += 2) { const [x, y] = S[i]; t.moveTo(x - 2, y - 2.4); t.lineTo(x + 2, y + 2.4); }   // 감침질: small slanted whip-stitches
  t.stroke();
}
const GROUNDS = new Map();
function groundCanvas(P) {
  const s = P.W / 1080 * 1.5, key = `${P.W}x${P.H}`; if (GROUNDS.has(key)) return GROUNDS.get(key);
  const c = document.createElement('canvas'); c.width = Math.round(1080 * s); c.height = Math.round(1920 * s);
  const t = c.getContext('2d'), pat = t.createPattern(tile(), 'repeat'); pat.setTransform(new DOMMatrix().scale(.5));
  t.scale(s, s); for (const q of PATCHES) sewPatch(t, q.pts, q.col, pat);
  GROUNDS.set(key, c); return c;
}
// the table under the cloth (screen pixels), then the cloth in the current (design) transform
export function cloth(P) {
  const { g, W, H } = P;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const tg = g.createLinearGradient(0, 0, W, H); tg.addColorStop(0, '#3A2D22'); tg.addColorStop(1, TABLE); g.fillStyle = tg; g.fillRect(0, 0, W, H); g.restore();
  g.drawImage(groundCanvas(P), 0, 0, 1080, 1920);
}
// indigo dye soaking into the sky patches from the top (k 0 → 1), or washing out (k 1 → 0); each patch takes the dye a little differently
export function dye(P, k) {
  if (k <= 0) return;
  const { g } = P, R = mulberry(909), INK = ['#2F3E73', '#26325E', '#3A4F86', '#2B386A'];
  PATCHES.forEach(q => {
    const deep = INK[Math.floor(R() * 4)], late = R() * .12; if (q.zone !== 'sky') return;
    const ys = q.pts.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), d = clamp(k * 1.55 - y0 / HORIZON * .45 - late);
    if (d <= 0) return;
    const front = y0 + (y1 - y0 + 40) * d, gr = g.createLinearGradient(0, front - 40, 0, front);
    gr.addColorStop(0, deep); gr.addColorStop(1, 'rgba(47,62,115,0)');
    g.save(); g.clip(pathOf(q.pts)); g.globalCompositeOperation = 'multiply'; g.fillStyle = gr; g.fillRect(0, y0 - 2, 1080, front - y0 + 2); g.restore();
  });
}
// the night over everything below: moonlight blue multiplied in (k 0..1). The moon, stars and lit windows are drawn after it.
export function night(P, k) {
  if (k <= 0) return;
  const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = k * .62; g.fillStyle = '#56649A'; g.fillRect(0, 0, W, H); g.restore();
}

// ── sewing on: inside sew(P, k, f), the pieces f draws arrive one after another as k goes 0 → 1 (each slides in, lands, is stitched).
// n: about how many pieces f draws. The order is the drawing order, so it is the same every frame. Outside sew a piece is simply there.
const rv = P => kit(P, 'sew', () => ({ on: 1, n: 0, idx: 0 }));
export function sew(P, k, f, { n = 12 } = {}) {
  const R = rv(P), keep = { ...R }; Object.assign(R, { on: keep.on * clamp(k), n, idx: 0 });   // nested: within the outer stage's amount
  try { f(); } finally { Object.assign(R, keep); }
}
const local = P => {
  const R = rv(P), i = R.idx++; if (R.on >= 1) return 1; if (R.on <= 0) return 0;
  const o = .4, w = 1 / (R.n * (1 - o) + o); return clamp((R.on - Math.min(i, R.n - 1) * w * (1 - o)) / w);
};

// the needle at the head of a running stitch: point forward along the stitch, the eye behind, a loose thread trailing from it
export function needle(P, x, y, ang, { s = 1, thread = THREAD } = {}) {
  const { g } = P, c = Math.cos(ang), sn = Math.sin(ang), k = scaleOf(g);
  const tip = [x + c * 14 * s, y + sn * 14 * s], eye = [x - c * 36 * s - sn * 10 * s, y - sn * 36 * s + c * 10 * s - 8 * s];
  g.save(); g.lineCap = 'round';
  g.strokeStyle = thread; g.lineWidth = 1.8 * s; g.beginPath(); g.moveTo(...eye); g.quadraticCurveTo(eye[0] - c * 50 * s, eye[1] - 60 * s, eye[0] - c * 90 * s + 20 * s, eye[1] - 40 * s); g.stroke();
  g.shadowColor = 'rgba(30,20,10,.45)'; g.shadowBlur = 4 * k; g.shadowOffsetY = 3 * k;
  g.strokeStyle = '#8D9298'; g.lineWidth = 4.2 * s; g.beginPath(); g.moveTo(...tip); g.lineTo(...eye); g.stroke();
  g.shadowColor = 'transparent'; g.strokeStyle = '#E8ECEF'; g.lineWidth = 1.6 * s; g.beginPath(); g.moveTo(tip[0] - c * 3 * s, tip[1] - sn * 3 * s); g.lineTo(eye[0] + c * 6 * s, eye[1] + sn * 6 * s); g.stroke();
  g.fillStyle = '#2A2622'; g.beginPath(); g.ellipse(eye[0] + c * 4 * s, eye[1] + sn * 4 * s, 2.6 * s, 1 * s, ang, 0, 6.283); g.fill();
  g.restore();
}
// a running stitch along S (open polyline), drawn up to fraction r with the needle at its head while it is being sewn
export function stitches(P, S, { r = 1, col = THREAD, dash = 9, gap = 6, w = 2.2, needleAt = true, s = 1 } = {}) {
  if (r <= 0 || S.length < 2) return;
  const { g } = P, L = lengths(S), end = L[L.length - 1] * r;
  g.save(); g.lineCap = 'round'; g.lineWidth = w;
  for (const [c, dx, dy] of [['rgba(40,28,16,.35)', .8, 1.2], [col, 0, 0]]) {
    g.strokeStyle = c; g.beginPath();
    for (let a = gap / 2; a < end; a += dash + gap) {
      const [x0, y0] = pointAt(S, L, a), [x1, y1] = pointAt(S, L, Math.min(a + dash, end));
      g.moveTo(x0 + dx, y0 + dy); g.lineTo(x1 + dx, y1 + dy);
    }
    g.stroke();
  }
  g.restore();
  if (needleAt && r < 1) { const [x, y, a] = pointAt(S, L, end); needle(P, x, y, a, { s, thread: col }); }
}

// a piece of cloth appliquéd on: seam shadow, the colour, the weave, the turned-under hem, the running stitch just inside the edge.
// pts: the outline (smoothed unless raw). opts: raw, n, seed (how it flies in), stitch (thread colour, null: none), inset, dash, lift (px of
// extra shadow, a piece held above the cloth), r (force the reveal 0..1 instead of taking it from sew). Returns the outline path.
export function piece(P, pts, col, { raw = false, n = 8, seed = 1, stitch = THREAD, inset: d = 6, dash = 9, lift = 0, r: force, weaveOn = true } = {}) {
  const r = force ?? local(P); if (r <= 0) return null;
  const { g } = P, k = scaleOf(g), S = raw ? dense(pts, 6) : spline(pts, true, n), path = pathOf(S);
  const fly = 1 - eo(clamp(r / .45)), st = clamp((r - .45) / .55), R = mulberry(seed * 977 + 13);
  const dx = (R() - .5) * 140 * fly, dy = -(70 + R() * 70) * fly, rot = (R() - .5) * .5 * fly;
  g.save();
  if (fly > 0) { const [cx, cy] = centre(S); g.translate(cx + dx, cy + dy); g.rotate(rot); g.translate(-cx, -cy); g.globalAlpha *= clamp(r / .12); }
  g.save(); g.shadowColor = 'rgba(40,26,14,.36)'; g.shadowBlur = (5 + 16 * fly + lift * .6) * k; g.shadowOffsetX = (1.5 + 5 * fly + lift * .2) * k; g.shadowOffsetY = (3 + 16 * fly + lift) * k;
  g.fillStyle = col; g.fill(path); g.restore();
  if (weaveOn) { g.fillStyle = weave(P); g.fill(path); }
  g.save(); g.clip(path); g.lineWidth = 7; g.strokeStyle = shade(col, -.28); g.globalAlpha *= .4; g.stroke(path); g.restore();   // the hem turned under
  if (stitch && st > 0) { const I = inset(S, d); stitches(P, I.concat([I[0]]), { r: st, col: stitch, dash, gap: dash * .65, w: 2 }); }
  g.restore();
  return path;
}
// a few stitches as a line (a seam drawn on a piece: a sleeve fold, straw, a beard), or a single French knot (an eye, a star)
export function line(P, pts, { col = KNOT, w = 2.2, dash = 7, gap = 4, smooth = true } = {}) {
  const r = local(P); if (r <= 0) return;
  stitches(P, smooth ? spline(pts, false, 8) : pts, { r: clamp((r - .45) / .55), col, dash, gap, w, needleAt: false });
}
export function knot(P, x, y, rad = 4, col = KNOT) {
  const r = local(P); if (r < .5) return;
  const { g } = P; g.save(); g.fillStyle = 'rgba(40,28,16,.35)'; g.beginPath(); g.arc(x + .8, y + 1.2, rad, 0, 6.283); g.fill();
  g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, 6.283); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = rad * .35; g.beginPath(); g.arc(x, y, rad * .55, 3.6, 5.2); g.stroke(); g.restore();
}
// a star: a little cross-stitch in white thread
export function star(P, x, y, s = 1, a = 1) {
  if (a <= 0) return;
  const { g } = P; g.save(); g.globalAlpha *= a; g.lineCap = 'round';
  for (const [c, o] of [['rgba(20,24,50,.5)', 1], [THREAD, 0]]) { g.strokeStyle = c; g.lineWidth = 2.6 * s; g.beginPath(); g.moveTo(x - 7 * s + o, y - 7 * s + o); g.lineTo(x + 7 * s + o, y + 7 * s + o); g.moveTo(x + 7 * s + o, y - 7 * s + o); g.lineTo(x - 7 * s + o, y + 7 * s + o); g.stroke(); }
  g.restore();
}

// the seam down the middle of the cloth (x = 540, from the horizon down): open k = 0 (a dark slit held by loose basting), sewn shut from the
// top as k goes to 1 with red thread, the needle at the head. Design units.
export function middleSeam(P, k, { x = 540, y0 = HORIZON, y1 = 1920 } = {}) {
  const { g } = P, yk = lerp(y0, y1, clamp(k));
  g.save();
  if (yk < y1) {   // the open part: the backing shows through a slit, loose long basting stitches across it
    g.fillStyle = 'rgba(42,30,20,.75)'; g.fillRect(x - 4, yk, 8, y1 - yk);
    g.strokeStyle = 'rgba(246,238,220,.8)'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath();
    for (let y = y0 + 20; y < y1; y += 46) if (y > yk) { g.moveTo(x - 14, y); g.lineTo(x + 14, y + 22); }
    g.stroke();
  }
  if (k > 0) {   // the sewn part: a raised seam with tight slanted red whip-stitches
    g.fillStyle = 'rgba(90,70,45,.35)'; g.fillRect(x - 6, y0, 12, yk - y0);
    g.strokeStyle = 'rgba(40,20,10,.4)'; g.lineWidth = 3.4; g.beginPath(); for (let y = y0 + 4; y < yk; y += 11) { g.moveTo(x - 7 + 1, y + 1); g.lineTo(x + 7 + 1, y - 6 + 1); } g.stroke();
    g.strokeStyle = RED; g.lineWidth = 3; g.beginPath(); for (let y = y0 + 4; y < yk; y += 11) { g.moveTo(x - 7, y); g.lineTo(x + 7, y - 6); } g.stroke();
  }
  g.restore();
  if (k > 0 && k < 1) needle(P, x, yk, Math.PI / 2, { s: 1.3, thread: RED });
}

// ── 보자기 싸기: the whole cloth folded into a bundle (k 0 open → 1 wrapped), the knot tied on top once it is closed (knotK 0..1).
// Screen pixels. Each corner folds in toward the centre along the line between two edge midpoints; where it was, the table shows; the flap
// shows the back of the cloth (the same patches, mirrored, paler), with a creased fold and a hem stitched along its edges.
export function wrap(P, k, { knotK = 0 } = {}) {
  if (k <= 0) return;
  const { g, W, H } = P, m = Math.min(W, H) / 1080, C = [W / 2, H / 2], img = groundCanvas(P), f = eo(clamp(k));
  const corners = [[[0, 0], [W / 2, 0], [0, H / 2]], [[W, 0], [W, H / 2], [W / 2, 0]], [[W, H], [W / 2, H], [W, H / 2]], [[0, H], [0, H / 2], [W / 2, H]]];
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  for (const [c, a, b] of corners) {   // where the corner was, the table shows
    const A = [lerp(c[0], a[0], f), lerp(c[1], a[1], f)], B = [lerp(c[0], b[0], f), lerp(c[1], b[1], f)];
    g.fillStyle = TABLE; g.fill(pathOf([c, A, B]));
  }
  for (const [c, a, b] of corners) {
    const A = [lerp(c[0], a[0], f), lerp(c[1], a[1], f)], B = [lerp(c[0], b[0], f), lerp(c[1], b[1], f)], T = [lerp(c[0], C[0], f), lerp(c[1], C[1], f)];
    const tri = pathOf([A, T, B]);
    g.save(); g.shadowColor = 'rgba(20,12,6,.5)'; g.shadowBlur = 22 * m; g.shadowOffsetY = 10 * m; g.fillStyle = RAMIE; g.fill(tri); g.restore();
    g.save(); g.clip(tri);
    const ux = B[0] - A[0], uy = B[1] - A[1], l = Math.hypot(ux, uy) || 1, x = ux / l, y = uy / l, a11 = x * x - y * y, a12 = 2 * x * y;
    g.setTransform(a11, a12, a12, -a11, A[0] - (a11 * A[0] + a12 * A[1]), A[1] - (a12 * A[0] - a11 * A[1]));   // mirrored about the fold
    g.drawImage(img, 0, 0, W, H);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(246,240,226,.38)'; g.fill(tri);
    const sh = g.createLinearGradient(A[0], A[1], A[0] - uy / l * 60 * m, A[1] + ux / l * 60 * m);   // the crease: a soft shade along the fold
    sh.addColorStop(0, 'rgba(60,40,20,.28)'); sh.addColorStop(1, 'rgba(60,40,20,0)'); g.fillStyle = sh; g.fill(tri);
    g.restore();
    g.lineWidth = 2.4 * m; g.strokeStyle = 'rgba(90,74,54,.7)'; g.stroke(tri);
    const [ox, oy] = centre([A, T, B]), toward = ([px, py], d) => { const l = Math.hypot(ox - px, oy - py) || 1; return [px + (ox - px) / l * d, py + (oy - py) / l * d]; };
    stitches(P, [toward(A, 16 * m), toward(T, 22 * m), toward(B, 16 * m)], { col: RED, dash: 11 * m, gap: 7 * m, w: 2.4 * m, needleAt: false });   // the hem along the cloth's own edges
  }
  if (knotK > 0) {   // the knot: two corners tied, their ears standing up
    const a = eo(knotK), s = 1.7 * m, [cx, cy] = C;
    g.save(); g.translate(cx, cy - (1 - a) * 40 * m); g.globalAlpha = clamp(knotK * 3); g.scale(s, s);
    const ear = (dir, col) => piece(P, [[0, 0], [dir * 40, -70], [dir * 110, -96], [dir * 96, -40], [dir * 30, 12]], col, { r: 1, seed: 3, stitch: THREAD, dash: 8 });
    ear(-1, RED); ear(1, '#2F3E73');
    piece(P, [[-44, -6], [-30, -40], [30, -40], [44, -6], [26, 22], [-26, 22]], '#C8604A', { r: 1, seed: 4, stitch: THREAD, dash: 7 });
    g.restore();
  }
  g.restore();
}

// ── words ──
// subtitle on a ramie patch with a running stitch round it and a seam shadow; text in dark thread brown, the speaker in red.
// Same rules as brush.js P.subtitle: Korean breaks by characters (two lines at most), a translation (no hangul) by width at about 46px
// (three lines at most); throws on too many lines, on text too wide even at the smallest size, and (vertical) when the patch would reach
// into the Shorts UI. Returns the patch, its line count and where the text ends.
export function patchSubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y, inset: 72, minH: 108, padV: 44, rim: 8 }), { g } = P, { x0, x1, top, h, k } = L;   // the shared layout (core/brush.js); only the patch is this style's own
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const box = [[x0, top], [x1, top], [x1, top + h], [x0, top + h]], p = pathOf(box);
  g.save(); g.shadowColor = 'rgba(30,20,10,.45)'; g.shadowBlur = 10 * k; g.shadowOffsetX = 2 * k; g.shadowOffsetY = 5 * k; g.fillStyle = '#F3EAD6'; g.fill(p); g.restore();
  g.save(); g.scale(k, k); g.fillStyle = weave(P); g.fill(pathOf(box.map(([x, y]) => [x / k, y / k]))); g.restore();
  g.save(); g.clip(p); g.lineWidth = 14 * k; g.strokeStyle = 'rgba(138,106,50,.22)'; g.stroke(p); g.restore();
  g.lineWidth = 2 * k; g.strokeStyle = 'rgba(138,106,50,.75)'; g.stroke(p);
  const I = inset(dense(box, 6 * k), 10 * k);
  stitches(P, I.concat([I[0]]), { col: RED, dash: 10 * k, gap: 7 * k, w: 2.2 * k, needleAt: false });
  g.restore();
  return subtitleText(P, L, { who, col: KNOT, whoCol: RED });
}
// the title as appliqué letters: each letter cut from cloth flies in and lands (reveal 0 → 1 across the letters), with a seam shadow, the
// weave, and a dashed running stitch round its edge. Returns the final box (where the letters rest), or null before any letter shows.
export function patchTitle(P, text, x, y, size, { reveal = 1, col = RED, stitch = THREAD, edge = KNOT } = {}) {
  if (reveal <= 0) return null;
  const { g } = P, k = scaleOf(g), ch = [...text], n = ch.length;
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const w = g.measureText(text).width, x0 = x - w / 2;
  ch.forEach((c, i) => {
    const r = clamp((reveal * (n * .5 + .5) - i * .5) / .5), lx = x0 + g.measureText(ch.slice(0, i).join('')).width;
    if (r <= 0 || !c.trim()) return;
    const fly = 1 - eo(r), R = mulberry(i * 31 + 7);
    g.save(); g.translate(lx + (R() - .5) * 80 * fly, y - (60 + R() * 60) * fly); g.rotate((R() - .5) * .4 * fly); g.globalAlpha *= clamp(r * 5);
    g.save(); g.shadowColor = 'rgba(30,20,10,.45)'; g.shadowBlur = (6 + 14 * fly) * k; g.shadowOffsetX = 2 * k; g.shadowOffsetY = (4 + 14 * fly) * k;
    g.lineWidth = size * .07; g.strokeStyle = edge; g.strokeText(c, 0, 0); g.fillStyle = col; g.fillText(c, 0, 0); g.restore();
    g.fillStyle = weave(P); g.fillText(c, 0, 0);
    g.setLineDash([size * .07, size * .05]); g.lineWidth = size * .022; g.strokeStyle = stitch; g.globalAlpha *= clamp((r - .5) * 2); g.strokeText(c, 0, 0);
    g.restore();
  });
  g.restore();
  return { x0: x - w / 2, y0: y - size * .62, x1: x + w / 2, y1: y + size * .62 };
}
