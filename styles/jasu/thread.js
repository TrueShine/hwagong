// thread.js — jasu (Korean silk embroidery, 자수) drawing for hwagong: a dark silk ground with a fine weave and a diagonal sheen, shapes
// filled with satin stitch (평수: parallel lines of floss, a different direction in every shape, split long-and-short where a span is wide),
// gold thread laid on the outlines and held down by small couching stitches (부금), stem stitch (이음수) for fine lines, running stitch for
// water and wind, and French knots (매듭수) for stars, rice and eyes. Satin stitch catches the light by its direction: as the light drifts,
// shapes sewn one way brighten while the others dim. A shape fills in line by line, the needle going across and back (reveal).
// Every jitter, split and knot is seeded from the shape itself, and the light moves only with t: the same t draws the same picture.
import { spline, subtitleLayout, subtitleText, pathOf, kit, mix } from '../../core/brush.js';
import { mulberry, hash, clamp } from '../../core/lib.js';

export const SILK = '#1C2438', GOLD = '#C9A44C', GOLD_DK = '#6E521C', CREAM = '#F1E5C8';

// ── the ground: silk, made once per frame size and fixed to the screen ──
const GROUNDS = new Map();
function weave(W, H) {
  const key = `${W}x${H}`; if (GROUNDS.has(key)) return GROUNDS.get(key);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const t = c.getContext('2d'), R = mulberry(8181), m = Math.min(W, H) / 1080, a = W * H / (1080 * 1920), M = Math.max(W, H);
  t.fillStyle = SILK; t.fillRect(0, 0, W, H);
  const v = t.createRadialGradient(W * .5, H * .4, M * .15, W * .5, H * .5, M * .75);
  v.addColorStop(0, 'rgba(46,58,92,.35)'); v.addColorStop(1, 'rgba(5,7,15,.5)'); t.fillStyle = v; t.fillRect(0, 0, W, H);
  t.lineWidth = Math.max(.6, .9 * m);   // warp and weft: hairlines a shade lighter or darker, so the cloth has a grain up close
  for (let x = 0; x < W; x += 2.4 * m) { t.strokeStyle = R() < .5 ? 'rgba(255,255,255,.022)' : 'rgba(0,0,8,.06)'; t.beginPath(); t.moveTo(x, 0); t.lineTo(x, H); t.stroke(); }
  for (let y = 0; y < H; y += 2.8 * m) { t.strokeStyle = R() < .5 ? 'rgba(255,255,255,.018)' : 'rgba(0,0,8,.05)'; t.beginPath(); t.moveTo(0, y); t.lineTo(W, y); t.stroke(); }
  t.lineCap = 'round';
  for (let i = 0; i < 26000 * a; i++) {   // the twill: short floats of the satin weave, all on one diagonal, where the sheen runs
    const x = R() * W, y = R() * H, l = (3 + R() * 7) * m; t.lineWidth = (.7 + R() * .6) * m;
    t.strokeStyle = R() < .6 ? `rgba(200,210,240,${.03 + R() * .04})` : `rgba(0,0,10,${.05 + R() * .05})`; t.beginPath(); t.moveTo(x, y); t.lineTo(x + l * .3, y + l); t.stroke();
  }
  for (let i = 0; i < 160 * a; i++) {   // slubs: a thicker thread here and there in the raw silk
    const x = R() * W, y = R() * H, l = (20 + R() * 70) * m; t.lineWidth = (1 + R()) * m; t.strokeStyle = `rgba(190,200,235,${.03 + R() * .04})`;
    t.beginPath(); t.moveTo(x, y); t.lineTo(x + l, y + (R() - .5) * 2 * m); t.stroke();
  }
  GROUNDS.set(key, c); return c;
}

// the light on this painter: its direction (radians) drifts slowly with t; satin shapes read it (kit state, never a module global)
const light = P => kit(P, 'light', () => ({ ang: .5 }));
// how a satin shape sewn at angle ang catches the light: 1 bright, -1 dim. Smooth in t, so it never flickers
export const shine = (P, ang) => Math.cos(2 * (ang - light(P).ang));

// the silk over the whole frame, its sheen band and the light for this moment. seed picks where the slow drift starts
export function silk(P, t = 0, { seed = 3 } = {}) {
  const { g, W, H } = P, R = mulberry(seed), p1 = R() * 6.283, p2 = R() * 6.283;
  light(P).ang = .45 + .6 * Math.sin(t * .17 + p1);
  const u = .5 + .3 * Math.sin(t * .11 + p2);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(weave(W, H), 0, 0);
  const sg = g.createLinearGradient(0, 0, W, H);
  sg.addColorStop(clamp(u - .3), 'rgba(160,180,230,0)'); sg.addColorStop(clamp(u), 'rgba(160,180,230,.11)'); sg.addColorStop(clamp(u + .3), 'rgba(160,180,230,0)');
  g.fillStyle = sg; g.fillRect(0, 0, W, H); g.restore();
}

// ── stitching on and off: a scene's shapes are sewn in (k 0 → 1) or picked out (k 1 → 0), each shape at its own seeded moment ──
const rv = P => kit(P, 'stitch', () => ({ on: 1 }));
export function stitchScene(P, k, f) { const R = rv(P), keep = R.on; R.on = k; try { f(); } finally { R.on = keep; } }
const local = (P, r, seed) => { const on = rv(P).on; if (on >= 1) return r; return Math.min(r, clamp((on - .55 * hash(seed)) / .45)); };
const seedOf = S => Math.round(S[0][0] * 7.3 + S[0][1] * 13.1) + S.length * 3;   // from where the shape starts, so a sail filling or a mouth opening keeps its stitches
const bbox = S => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of S) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
// the first fraction r of a polyline, by length
function cutLen(Q, r) {
  if (r >= 1) return Q; const L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  const goal = L[L.length - 1] * r, out = [Q[0]];
  for (let i = 1; i < Q.length; i++) { if (L[i] < goal) { out.push(Q[i]); continue; } const f = (goal - L[i - 1]) / ((L[i] - L[i - 1]) || 1); out.push([Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * f, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * f]); break; }
  return out;
}
// points every `step` along a polyline
function resample(Q, step) {
  const out = [Q[0]]; let carry = 0;
  for (let i = 1; i < Q.length; i++) {
    const [ax, ay] = Q[i - 1], [bx, by] = Q[i], d = Math.hypot(bx - ax, by - ay); let s = step - carry;
    while (s <= d) { out.push([ax + (bx - ax) * s / d, ay + (by - ay) * s / d]); s += step; }
    carry = d - (s - step);
  }
  return out;
}

// gold thread laid along S and held down by small stitches across it
function couchLine(P, S, closed, w, col, dk, r) {
  if (r <= 0 || S.length < 2) return;
  const { g } = P, p = pathOf(cutLen(closed ? S.concat([S[0]]) : S, r), false), a0 = g.globalAlpha;
  g.save(); g.setLineDash([]); g.lineJoin = 'round'; g.lineCap = 'round';
  g.lineWidth = w * 1.6; g.strokeStyle = 'rgba(4,6,14,.4)'; g.stroke(p);                    // its shadow on the silk
  g.lineWidth = w; g.strokeStyle = col; g.stroke(p);
  g.lineWidth = w * .32; g.strokeStyle = mix(col, '#FFFFFF', .5); g.globalAlpha = a0 * .75; g.stroke(p); g.globalAlpha = a0;
  g.lineCap = 'butt'; g.setLineDash([w * .45, w * 1.9]); g.lineWidth = w * 1.3; g.strokeStyle = dk; g.stroke(p);   // the couching stitches
  g.restore();
}

// satin stitch: the shape filled with parallel lines of floss at angle ang (radians; 0 runs left-right). cols: one colour or a list the
// lines cycle through. reveal (0..1): how much is sewn, line by line, the needle going across and back; dir -1 sews from the other side.
// gap: thread width. long: spans wider than this are split long-and-short. edge/ew: the couched outline (couched: false for none).
// under: a colour laid under the floss (skin), so the silk does not show between the rows and a small face does not read as stripes.
// Returns the shape's Path2D (null when nothing is sewn yet).
export function satin(P, pts, cols, ang = 0, { raw = false, n = 8, gap = 3.4, reveal = 1, dir = 1, edge = GOLD, edk = GOLD_DK, ew = 3.5, couched = true, long = 150, seed, under } = {}) {
  const S = raw ? pts : spline(pts, true, n), sd = seed ?? seedOf(S), r = local(P, reveal, sd); if (r <= 0) return null;
  const { g } = P, p = pathOf(S), [x0, y0, x1, y1] = bbox(S), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, d = Math.hypot(x1 - x0, y1 - y0) / 2 + 2;
  const C = Array.isArray(cols) ? cols : [cols, mix(cols, '#000000', .14), mix(cols, '#FFFFFF', .1)];
  const cnt = Math.ceil(2 * d / gap), lines = r * cnt, R = mulberry(sd * 977 + 13), paths = C.map(() => new Path2D()), hi = new Path2D();
  for (let k = 0; k < cnt && k < lines; k++) {
    const y = (dir > 0 ? -d + (k + .5) * gap : d - (k + .5) * gap) + (R() - .5) * gap * .22, off = R() * long, f = Math.min(1, lines - k), back = k % 2;
    const xa = back ? d - 2 * d * f : -d, xb = back ? d : -d + 2 * d * f, pa = paths[k % C.length];
    let x = xa, cut = -d + off; while (cut <= xa) cut += long;
    while (x < xb - .5) {
      const e = Math.min(xb, cut), e2 = e < xb ? e - 1.3 : e;
      if (e2 - x > .5) { pa.moveTo(x, y); pa.lineTo(e2, y); hi.moveTo(x + 1, y - gap * .2); hi.lineTo(e2 - 1, y - gap * .2); }
      x = e; cut += long;
    }
  }
  const a0 = g.globalAlpha, s = shine(P, ang), rows = Math.min(lines, cnt) * gap;
  g.save(); g.clip(p); g.translate(cx, cy); g.rotate(ang); g.lineCap = 'butt'; g.setLineDash([]);
  if (under) { g.fillStyle = under; g.fillRect(-d, dir > 0 ? -d : d - rows, 2 * d, rows); }
  g.lineWidth = gap * .84; C.forEach((c, i) => { g.strokeStyle = c; g.stroke(paths[i]); });
  g.lineWidth = gap * .22; g.strokeStyle = mix(C[0], '#FFFFFF', .5); g.globalAlpha = a0 * (.22 + .2 * Math.max(0, s)); g.stroke(hi);
  g.globalAlpha = a0; g.fillStyle = s > 0 ? `rgba(255,246,225,${.13 * s})` : `rgba(6,8,22,${-.17 * s})`;   // the light on the floss
  g.fillRect(-d, dir > 0 ? -d : d - rows, 2 * d, rows);
  g.restore();
  if (couched) couchLine(P, S, true, ew, edge, edk, clamp((r - .6) / .4));
  return p;
}
// a couched gold line (or any colour) on its own: a rim, a cloud scroll, a horn. smooth: false keeps straight segments
export function couch(P, pts, { w = 3.5, closed = false, smooth = true, n = 8, col = GOLD, dk = GOLD_DK, reveal = 1 } = {}) {
  const S = smooth ? spline(pts, closed, n) : pts, r = local(P, reveal, seedOf(S));
  couchLine(P, S, closed, w, col, dk, r);
}
// stem stitch (이음수): a line of short slanted stitches, each overlapping the one before; hair, grass, a mouth, steam
export function stem(P, pts, w, col, { smooth = true, n = 8, reveal = 1, a = 1 } = {}) {
  const S = smooth ? spline(pts, false, n) : pts, r = local(P, reveal, seedOf(S) + 5); if (r <= 0) return;
  const Q = resample(cutLen(S, r), w * 1.3); if (Q.length < 2) return;
  const { g } = P, p = new Path2D(), h = new Path2D();
  for (let i = 0; i < Q.length - 1; i++) {
    const A = Q[i], B = Q[Math.min(i + 2, Q.length - 1)], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w * .32, ny = dx / L * w * .32;
    p.moveTo(A[0] + nx, A[1] + ny); p.lineTo(B[0] - nx, B[1] - ny); h.moveTo(A[0] + nx * .6, A[1] + ny * .6 - w * .12); h.lineTo((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - w * .12);
  }
  const a0 = g.globalAlpha; g.save(); g.setLineDash([]); g.lineCap = 'round'; g.globalAlpha = a0 * a;
  g.lineWidth = w * .8; g.strokeStyle = col; g.stroke(p);
  g.lineWidth = w * .22; g.strokeStyle = mix(col, '#FFFFFF', .45); g.globalAlpha = a0 * a * .45; g.stroke(h); g.restore();
}
// running stitch: even dashes of thread with silk between (water, wind, a seam). off slides the dashes along (moving water), in t only
export function running(P, pts, col, w = 3, { smooth = true, closed = false, n = 8, dash = [10, 7], off = 0, reveal = 1, a = 1 } = {}) {
  const S = smooth ? spline(pts, closed, n) : pts, r = local(P, reveal, seedOf(S) + 9); if (r <= 0) return;
  const { g } = P; g.save(); g.globalAlpha *= a; g.setLineDash(dash); g.lineDashOffset = -off; g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = col;
  g.stroke(pathOf(cutLen(closed ? S.concat([S[0]]) : S, r), false)); g.restore();
}
// a French knot (매듭수): a tight little bead of thread with a highlight; stars, rice, eyes, buttons
export function knot(P, x, y, rad, col, { reveal = 1, a = 1 } = {}) {
  const sd = Math.round(x * 3.1 + y * 5.7), rr = local(P, reveal, sd); if (rr <= 0) return;
  const { g } = P, R = mulberry(sd), r = rad * (rr < 1 ? .4 + .6 * rr : 1), a0 = g.globalAlpha;
  g.save(); g.setLineDash([]); g.globalAlpha = a0 * a;
  g.fillStyle = 'rgba(4,6,14,.45)'; g.beginPath(); g.arc(x + r * .2, y + r * .25, r * 1.08, 0, 6.283); g.fill();
  g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  g.strokeStyle = mix(col, '#000000', .3); g.lineWidth = Math.max(.5, r * .22); g.beginPath(); g.arc(x, y, r * .55, R() * 6.283, R() * 6.283 + 4.2); g.stroke();   // the wrap of thread
  g.fillStyle = mix(col, '#FFFFFF', .6); g.beginPath(); g.arc(x - r * .35, y - r * .38, r * .3, 0, 6.283); g.fill();
  g.restore();
}
// the needle with its tail of thread: drawn where a shape is being sewn (x, y the point, ang the way it moves)
export function needle(P, x, y, ang = 0, { col = CREAM, s = 1 } = {}) {
  const { g } = P; g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s); g.setLineDash([]); g.lineCap = 'round';
  g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-58, -2); g.bezierCurveTo(-90, -30, -120, 10, -150, -16); g.stroke();
  g.strokeStyle = '#C8CCD8'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(4, 0); g.lineTo(-60, 0); g.stroke();
  g.strokeStyle = '#F4F6FA'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -.8); g.lineTo(-48, -.8); g.stroke();
  g.strokeStyle = '#6E7486'; g.lineWidth = 1; g.beginPath(); g.ellipse(-54, 0, 3.2, 1.1, 0, 0, 6.283); g.stroke();
  g.restore();
}

// ── titles, subtitles and the frame ──
const PATS = new Map();
function goldFloss() {   // a tile of diagonal gold floss for the title letters
  if (PATS.has('gold')) return PATS.get('gold');
  const c = document.createElement('canvas'); c.width = c.height = 48; const t = c.getContext('2d'), cols = ['#E4C47C', '#C9A44C', '#F2DDA4', '#B8903E'];
  t.fillStyle = '#9C7A32'; t.fillRect(0, 0, 48, 48); t.lineWidth = 3; t.lineCap = 'butt';
  for (let i = -24; i < 24; i++) { t.strokeStyle = cols[(i + 24) % 4]; t.beginPath(); t.moveTo(i * 4 - 48, 48 + 4); t.lineTo(i * 4 + 48 + 4, -48); t.stroke(); }
  t.globalAlpha = .45; t.strokeStyle = '#FFF3CC'; t.lineWidth = .8;
  for (let i = -24; i < 24; i++) { t.beginPath(); t.moveTo(i * 4 - 48 - 1, 48 + 4); t.lineTo(i * 4 + 48 + 3, -48); t.stroke(); }
  PATS.set('gold', c); return c;
}
// the title sewn in gold floss with a couched gold edge; reveal sews it left to right with the needle at the front. Returns its box
export function threadTitle(P, text, x, y, size, { reveal = 1 } = {}) {
  const { g } = P; if (reveal <= 0) return null;
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const w = g.measureText(text).width, pad = size * .2, fx = x - w / 2 - pad + (w + 2 * pad) * reveal;
  if (reveal < 1) { g.beginPath(); g.rect(x - w / 2 - pad, y - size, fx - (x - w / 2 - pad), size * 2); g.clip(); }
  g.lineWidth = size * .16; g.strokeStyle = 'rgba(6,8,18,.85)'; g.strokeText(text, x, y);
  const pt = g.createPattern(goldFloss(), 'repeat'); pt.setTransform(new DOMMatrix().scale(size / 140)); g.fillStyle = pt; g.fillText(text, x, y);
  g.lineWidth = size * .032; g.strokeStyle = GOLD; g.strokeText(text, x, y);
  g.setLineDash([size * .014, size * .06]); g.lineWidth = size * .042; g.strokeStyle = GOLD_DK; g.strokeText(text, x, y);
  g.restore();
  if (reveal < 1) needle(P, fx, y + size * .1, -.5, { s: size / 160 });
  return { x0: x - w / 2, y0: y - size * .6, x1: x + w / 2, y1: y + size * .6 };
}
// subtitle on a band of dark silk edged with a running stitch of gold and a knot at each corner; the speaker in gold. Same rules as
// brush.js P.subtitle (core/brush.js subtitleLayout: Korean two lines, a translation three lines by width, never in the Shorts UI)
export function threadSubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y }), { g } = P, { x0, x1, top, h, k } = L;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = 'rgba(12,15,28,.93)'; g.beginPath(); g.roundRect(x0, top, x1 - x0, h, 12 * k); g.fill();
  g.setLineDash([11 * k, 6 * k]); g.lineWidth = 3 * k; g.strokeStyle = GOLD; g.beginPath(); g.roundRect(x0 + 9 * k, top + 9 * k, x1 - x0 - 18 * k, h - 18 * k, 8 * k); g.stroke();
  g.restore();
  for (const [cx, cy] of [[x0 + 9 * k, top + 9 * k], [x1 - 9 * k, top + 9 * k], [x0 + 9 * k, top + h - 9 * k], [x1 - 9 * k, top + h - 9 * k]]) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); knot(P, cx, cy, 5 * k, '#D97A6A'); g.restore(); }
  return subtitleText(P, L, { who, col: CREAM, whoCol: GOLD });
}
// the frame of the embroidered panel: a double couched gold line round the edge with a knot at each corner; reveal sews it round
export function frame(P, { reveal = 1 } = {}) {
  const { g, W, H } = P, k = Math.min(W, H) / 1080; if (reveal <= 0) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  for (const [m, w] of [[26 * k, 5 * k], [42 * k, 2.6 * k]]) couchLine(P, [[m, m], [W - m, m], [W - m, H - m], [m, H - m]], true, w, GOLD, GOLD_DK, reveal);
  if (reveal >= 1) for (const [x, y] of [[34, 34], [W / k - 34, 34], [34, H / k - 34], [W / k - 34, H / k - 34]]) knot(P, x * k, y * k, 7 * k, '#D97A6A');
  g.restore();
}
