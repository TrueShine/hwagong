// ink.js — 문인화·사군자 (literati ink painting) drawing for hwagong: one ink on ivory paper. Brush strokes with pressure (they swell and
// taper), a wet edge where the ink soaks into the paper, flying white (비백) where a dry brush skips; dots (점), washes that bloom in (담묵),
// the moon left as paper with a ring of wash round it (홍운탁월), an inscription column that reads as calligraphy but is only brush marks
// (no letter of any script), and carved red seals with abstract marks, on a nearly clean ivory paper. Every wobble, streak, fibre and speck
// is seeded: the same t draws the same picture.
import { spline, pathOf, scaleOf, kit, subtitleLayout, subtitleText } from '../../core/brush.js';
import { mulberry, hash, vnoise, clamp } from '../../core/lib.js';

export const PAPER = '#F2EDE0', MOUNT = '#F7F3EA', INK = '#1B1916', SEAL = '#B8322A';
const ink = a => `rgba(27,25,22,${a})`;

// ── the paper: ivory, nearly clean (the empty space is the stage), with faint fibres and a soft tone; made once per frame size ──
const SHEETS = new Map();
function sheet(W, H) {
  const key = `${W}x${H}`; if (SHEETS.has(key)) return SHEETS.get(key);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const t = c.getContext('2d'), R = mulberry(1717), a = W * H / (1080 * 1920), m = Math.min(W, H) / 1080;
  t.fillStyle = PAPER; t.fillRect(0, 0, W, H);
  for (let i = 0; i < 40 * a; i++) {   // the sheet took the size unevenly: very soft, very faint clouds
    const x = R() * W, y = R() * H, r = (160 + R() * 380) * m, gr = t.createRadialGradient(x, y, 0, x, y, r), warm = R() < .6;
    gr.addColorStop(0, warm ? `rgba(196,170,120,${.025 + R() * .03})` : `rgba(255,252,242,${.12 + R() * .1})`); gr.addColorStop(1, 'rgba(196,170,120,0)');
    t.fillStyle = gr; t.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  t.lineCap = 'round';
  for (let i = 0; i < 900 * a; i++) {   // fibres: thin, mostly a shade darker, some lighter
    const x = R() * W, y = R() * H, an = R() * 6.283, l = (8 + R() * 46) * m, bend = (R() - .5) * 16 * m;
    t.strokeStyle = R() < .7 ? `rgba(150,128,90,${.05 + R() * .07})` : `rgba(255,255,250,${.35 + R() * .3})`; t.lineWidth = (.4 + R() * .9) * m;
    t.beginPath(); t.moveTo(x, y); t.quadraticCurveTo(x + Math.cos(an) * l / 2 + bend, y + Math.sin(an) * l / 2 - bend, x + Math.cos(an) * l, y + Math.sin(an) * l); t.stroke();
  }
  for (let i = 0; i < 240 * a; i++) { t.fillStyle = `rgba(110,90,60,${.08 + R() * .2})`; t.beginPath(); t.arc(R() * W, R() * H, (.3 + R() * 1.1) * m, 0, 6.283); t.fill(); }
  const v = t.createRadialGradient(W / 2, H / 2, Math.max(W, H) * .4, W / 2, H / 2, Math.max(W, H) * .78);
  v.addColorStop(0, 'rgba(150,120,70,0)'); v.addColorStop(1, 'rgba(150,120,70,.13)'); t.fillStyle = v; t.fillRect(0, 0, W, H);
  SHEETS.set(key, c); return c;
}
// the paper over the whole frame (call first)
export function paper(P) { const { g, W, H } = P; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(sheet(W, H), 0, 0); }
// the fibres again over the ink, lightly, so the ink sits in the paper rather than on it (call after the picture, before the subtitle)
export function sink(P) { const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .35; g.drawImage(sheet(W, H), 0, 0); g.restore(); }

// ── laying strokes down one by one ──
// drawOn(P, k, f): the strokes, dots and washes that f draws appear one after another in drawing order as k goes 0 → 1, each brushed along
// its length; k going 1 → 0 takes them back, the last first. f is run once to count its marks (it must draw only through this kit), then
// for real. The count lives on the painter (kit), so the same k always draws the same marks.
const rv = P => kit(P, 'ink', () => ({ k: 1, n: 0, i: 0, counting: false }));
const OVER = 2.5;   // how many marks are moving at once
export function drawOn(P, k, f) {
  const R = rv(P);
  if (R.counting || R.n) { f(); return; }   // nested: the outer drawOn already counts these marks
  if (k <= 0) return; if (k >= 1) { f(); return; }
  R.counting = true; R.i = 0;
  try { f(); } finally { R.counting = false; }
  Object.assign(R, { k, n: R.i, i: 0 });
  try { f(); } finally { Object.assign(R, { k: 1, n: 0, i: 0 }); }
}
// this mark's share of the reveal (0..1); 0 while counting
function local(P) { const R = rv(P); if (R.counting) { R.i++; return 0; } if (!R.n) return 1; const i = R.i++; return clamp((R.k * (R.n + OVER) - i) / OVER); }

// a stroke's outline: widths from pressure along the whole line (swell and taper), then cut at r of its length, so a stroke being drawn
// keeps its full width up to the moving brush tip
function poly(S, w, { t0 = .18, t1 = .3, jit = .3, seed = 1, min = .12, press = 0 } = {}, r = 1) {
  const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const tot = L[L.length - 1] || 1, ph = hash(seed) * 50, A = [], B = [], end = r * tot;
  for (let i = 0; i < S.length; i++) {
    if (L[i] > end + 1e-6 && i > 1) break;
    const s = L[i] / tot; let tp = clamp(Math.min(s / t0, (1 - s) / t1)); tp = min + (1 - min) * Math.sin(tp * Math.PI / 2);
    const bulb = press * Math.exp(-((s - .04) ** 2) / .002);   // the brush pressed down where it lands (起筆)
    const ww = w * (tp + bulb) * (1 + jit * (vnoise(s * 7 + ph) * 2 - 1)) / 2;
    const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    A.push([S[i][0] - dy / d * ww, S[i][1] + dx / d * ww]); B.push([S[i][0] + dy / d * ww, S[i][1] - dx / d * ww]);
  }
  return A.concat(B.reverse());
}

// one brush stroke through pts. w width; o: tone (ink density 0..1: 1 jet, .35 pale), dry (flying white 0..1), wet (the soak at the edge,
// 0..1), seed, t0/t1 (taper at the start/end), min (thinnest), jit (pressure wobble), press (a pressed start), n (samples per segment),
// smooth (false: straight segments), reveal (0..1, multiplied with the drawOn level)
export function stroke(P, pts, w, o = {}) {
  const r = Math.min(local(P), o.reveal ?? 1); if (r <= 0) return;
  const { g } = P, a0 = g.globalAlpha, tone = o.tone ?? .92, seed = o.seed ?? 1, wet = o.wet ?? .6;
  const S = o.smooth === false ? densify(pts) : spline(pts, false, o.n || 10);
  const path = pathOf(poly(S, w, o, r));
  if (wet > 0) { g.globalAlpha = a0 * tone * .16 * wet; g.fillStyle = INK; g.fill(pathOf(poly(S, w * 1.3 + 2.4, { ...o, jit: (o.jit ?? .3) * 1.4 }, r))); }
  g.globalAlpha = a0 * tone; g.fillStyle = INK; g.fill(path);
  if (o.dry > 0 && S.length > 4) {   // flying white: the paper shows through in streaks toward the end of the stroke, where the brush ran dry
    const R = mulberry(seed * 7 + 3), cut = Math.max(2, Math.ceil(S.length * r)); g.save(); g.clip(path); g.strokeStyle = PAPER; g.lineCap = 'round';
    for (let s = 0; s < 7; s++) {
      const off = (R() - .5) * w * .85, st = Math.floor(S.length * (1 - o.dry * (.35 + R() * .65))), en = Math.min(cut, st + Math.floor(S.length * (.25 + R() * .6)));
      if (en - st < 2) continue;
      g.lineWidth = Math.max(.7, w * (.03 + R() * .09)); g.globalAlpha = a0 * (.5 + R() * .45); g.beginPath();
      for (let i = st; i < en; i++) { const p = S[Math.max(0, i - 1)], q = S[Math.min(S.length - 1, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = S[i][0] - (q[1] - p[1]) / d * off, y = S[i][1] + (q[0] - p[0]) / d * off; i === st ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
    }
    g.restore();
  }
  g.globalAlpha = a0;
}
function densify(pts, step = 12) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  out.push(pts[pts.length - 1]); return out;
}
// a ring (an eye, a door knocker, a plum petal): one stroke round an ellipse from angle a0
export function ring(P, cx, cy, rx, ry, w, { a0 = -1.9, n = 20, ...o } = {}) {
  stroke(P, Array.from({ length: n + 1 }, (_, i) => { const an = a0 + i / n * 6.283 * 1.03; return [cx + Math.cos(an) * rx, cy + Math.sin(an) * ry]; }), w, { t0: .1, t1: .15, min: .35, jit: .2, wet: .3, ...o });
}
// a dot (점): a bud, a moss dot (태점), a pupil. It drops in: a little larger and paler, then settles
export function dot(P, x, y, r, { tone = .95, seed = 1, rot = 0, sq = .8 } = {}) {
  const k = local(P); if (k <= 0) return;
  const { g } = P, a0 = g.globalAlpha, R = mulberry(seed * 13 + 5), z = 1 + .3 * (1 - k), pts = Array.from({ length: 9 }, (_, i) => { const an = i / 9 * 6.283, rr = r * z * (.82 + R() * .3); return [x + Math.cos(an + rot) * rr, y + Math.sin(an + rot) * rr * sq]; });
  const p = pathOf(spline(pts, true, 4));
  g.globalAlpha = a0 * tone * .18 * k; g.fillStyle = INK; g.save(); g.translate(x, y); g.scale(1.3, 1.3); g.translate(-x, -y); g.fill(p); g.restore();
  g.globalAlpha = a0 * tone * k; g.fill(p); g.globalAlpha = a0;
}
// a solid area of ink (a black horsehair hat, the dark gap of an opening door): filled with a soaked edge; it comes in with the marks around it
export function mass(P, pts, { tone = .9, smooth = true, col = INK } = {}) {
  const k = local(P); if (k <= 0) return;
  const { g } = P, a0 = g.globalAlpha, p = pathOf(smooth ? spline(pts, true, 6) : pts, true);
  g.globalAlpha = a0 * tone * .2 * k; g.strokeStyle = col; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(p);
  g.globalAlpha = a0 * tone * k; g.fillStyle = col; g.fill(p); g.globalAlpha = a0;
}
// a closed shape drawn as two or three brush strokes that do not quite meet (the way a painter outlines in a few moves)
export function outline(P, pts, w, { seed = 1, parts = 2, ...o } = {}) {
  const S = pts.concat([pts[0]]), n = S.length, st = Math.floor(hash(seed) * n);
  for (let c = 0; c < parts; c++) {
    const a = st + Math.floor((n - 1) * c / parts), b = st + Math.floor((n - 1) * (c + 1) / parts) - 1, seg = [];
    for (let i = a; i <= b; i++) seg.push(S[i % (n - 1)]);
    if (seg.length > 1) stroke(P, seg, w, { t0: .08, t1: .15, min: .3, n: 4, seed: seed * 7 + c, ...o });
  }
}
// a wash (담묵): pale ink with soft edges and a faint tide line where the water stopped. It blooms in from its middle as it is revealed
export function wash(P, pts, { tone = .18, blur = 10, smooth = true, tide = .5, reveal = 1, col = INK } = {}) {
  const r = Math.min(local(P), reveal); if (r <= 0) return;
  const { g } = P, k = scaleOf(g), S = smooth ? spline(pts, true, 8) : pts, c = S.reduce((a, q) => [a[0] + q[0] / S.length, a[1] + q[1] / S.length], [0, 0]), z = .55 + .45 * Math.sqrt(r);
  const p = pathOf(S.map(([x, y]) => [c[0] + (x - c[0]) * z, c[1] + (y - c[1]) * z]), true);
  g.save(); g.filter = `blur(${blur * k}px)`; g.globalAlpha *= tone * Math.min(1, r * 1.6); g.fillStyle = col; g.fill(p);
  if (tide > 0) { g.filter = `blur(${1.5 * k}px)`; g.globalAlpha *= tide * .6; g.strokeStyle = col; g.lineWidth = 2.5; g.stroke(p); }
  g.restore();
}
// the moon (or the setting sun) left as bare paper: a ring of wash round it fading out (홍운탁월). r the disc, R the outer edge
export function moonWash(P, x, y, r, R, { tone = .22, reveal = 1 } = {}) {
  const k = Math.min(local(P), reveal); if (k <= 0) return;
  const { g } = P, rr = r + (R - r) * (.4 + .6 * k), gr = g.createRadialGradient(x, y, r, x, y, rr);
  gr.addColorStop(0, ink(tone * k)); gr.addColorStop(.25, ink(tone * .6 * k)); gr.addColorStop(1, ink(0));
  g.save(); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 2 * Math.PI); g.moveTo(x + r, y); g.arc(x, y, r, 2 * Math.PI, 0, true); g.fill(); g.restore();
}

// ── the sheet's own parts (drawn where the caller puts them; not part of drawOn) ──
// the inscription (화제): a column written in a running hand, one cell after another: each cell is one or two flowing strokes that turn and
// loop (as cursive script does), a dot or two, and a thin hairline joining it to the next. The ink is fresh at the top of each brush load
// and drier further down. It reads as a written column from afar but holds no letter of any script. (x, y) the top of the column, n cells
// of `cell` px; reveal writes it from the top.
export function inscription(P, x, y, n, { cell = 52, seed = 1, reveal = 1, tone = .9 } = {}) {
  if (reveal <= 0) return;
  const R = mulberry(seed * 41 + 7), s = cell, marks = [];
  let prev = null;
  for (let c = 0; c < n; c++) {
    const cy = y + c * s * 1.1 + s / 2, load = 1 - (c % 4) * .17, k = 1 + (R() < .45 ? 1 : 0);
    for (let j = 0; j < k; j++) {
      const m = 4 + Math.floor(R() * 3), pts = [];
      for (let q = 0; q < m; q++) { const an = R() * 6.283, rr = s * (.12 + R() * .3); pts.push([x + Math.cos(an) * rr * 1.1, cy + (q / (m - 1) - .5) * s * .62 * (k > 1 ? .55 : 1) + (k > 1 ? (j - .5) * s * .38 : 0) + Math.sin(an) * rr * .35]); }
      if (prev && j === 0) marks.push([[prev, [prev[0] + (pts[0][0] - prev[0]) * .5 + s * .08, (prev[1] + pts[0][1]) / 2], pts[0]], s * .025, { tone: tone * .6, wet: 0, t0: .2, t1: .2, min: .3, seed: seed * 100 + marks.length }]);
      marks.push([pts, s * (.13 + R() * .06), { tone: tone * (.6 + .4 * load), dry: 1.1 - load, seed: seed * 100 + marks.length, t0: .12, t1: .4, min: .18, jit: .45, wet: .35, press: .5, n: 6 }]);
      prev = pts[pts.length - 1];
    }
    if (R() < .6) { const dx = (R() < .5 ? -1 : 1) * s * (.28 + R() * .1), dy = (R() - .5) * s * .5; marks.push([[[x + dx, cy + dy], [x + dx + s * .05, cy + dy + s * .07]], s * .14, { tone, seed: seed * 100 + marks.length, t0: .4, t1: .4, min: .3, wet: .3 }]); }
  }
  const R0 = rv(P), keep = { ...R0 }; Object.assign(R0, { k: 1, n: 0, i: 0, counting: false });
  marks.forEach(([pts, w, o], i) => { const r = clamp(reveal * (marks.length + 2) - i, 0, 1); if (r > 0) stroke(P, pts, w, { ...o, reveal: r }); });
  Object.assign(R0, keep);
}
// a carved red seal (낙관) with an abstract mark, never letters: 'white' (백문: the mark cut into a red square) or 'red' (주문: red lines in a
// red frame on the paper). press 0..1 stamps it: it comes down from a little larger and settles. (x, y) its top-left, size in px.
export function seal(P, x, y, size, { press = 1, seed = 5, kind = 'white', rot = -.02 } = {}) {
  if (press <= 0) return;
  const { g } = P, R = mulberry(seed), s = size, z = 1 + .3 * (1 - Math.min(1, press * 1.5)), a = Math.min(1, press * 2);
  g.save(); g.translate(x + s / 2, y + s / 2); g.rotate(rot); g.scale(z, z); g.globalAlpha *= a;
  const edge = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = c[i], q = c[(i + 1) % 4], u = j / 9; edge.push([(p[0] + (q[0] - p[0]) * u) * s / 2 + (R() - .5) * s * .03, (p[1] + (q[1] - p[1]) * u) * s / 2 + (R() - .5) * s * .03]); }
  const box = pathOf(edge, true), carve = (col, lw) => {   // the abstract mark: two curls turning into each other (like water or cloud) and three dots
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = s * lw; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const sd of [-1, 1]) {
      g.beginPath();
      for (let i = 0; i <= 40; i++) { const u = i / 40, an = sd * (u * 9.5) + (sd > 0 ? 0 : Math.PI), rr = s * .3 * (1 - u * .82); const px = sd * s * .06 + Math.cos(an) * rr, py = -sd * s * .08 + Math.sin(an) * rr * .85; i ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.stroke();
    }
    for (const [dx, dy] of [[-.3, .32], [.3, -.33], [.33, .3]]) { g.beginPath(); g.arc(dx * s, dy * s, s * .04, 0, 6.283); g.fill(); }
  };
  if (kind === 'white') {
    g.fillStyle = SEAL; g.fill(box); g.save(); g.clip(box); carve(PAPER, .065);
    g.fillStyle = PAPER; for (let i = 0; i < 30; i++) { g.globalAlpha = a * (.25 + R() * .5); g.beginPath(); g.arc((R() - .5) * s, (R() - .5) * s, s * (.004 + R() * .014), 0, 6.283); g.fill(); }   // where the paste did not take
    g.restore();
  } else {
    g.strokeStyle = SEAL; g.lineWidth = s * .07; g.stroke(box); carve(SEAL, .06);
  }
  g.restore();
}
// the title brushed in ink (the title font): a soaked edge, then the letters; reveal brings it on from the top like one brush going down.
// Returns the box it covers.
export function inkTitle(P, text, x, y, size, { reveal = 1 } = {}) {
  const { g } = P, k = scaleOf(g); g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width, box = { x0: x - w / 2, y0: y - size * .6, x1: x + w / 2, y1: y + size * .6 };
  if (reveal > 0) {
    if (reveal < 1) { g.beginPath(); g.rect(box.x0 - size, box.y0 - size * .2, w + 2 * size, (box.y1 - box.y0 + size * .4) * reveal); g.clip(); }
    g.save(); g.filter = `blur(${2.2 * k}px)`; g.globalAlpha *= .35; g.fillStyle = INK; g.fillText(text, x, y); g.restore();
    g.fillStyle = INK; g.globalAlpha *= .94; g.fillText(text, x, y);
  }
  g.restore(); return box;
}
// subtitle on a strip of paler mounting paper (표구) with a dry ink line above and below; text in ink, the speaker in seal red. Same rules
// as brush.js P.subtitle (the shared layout): Korean two lines, a translation three; throws when it would not fit or reach into the Shorts UI.
export function inkSubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y, minH: 108, padV: 44 }), { g } = P, { x0, x1, top, h, k } = L;   // the shared layout (core/brush.js); only the panel is this style's own
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = 'rgba(80,60,30,.10)'; g.fillRect(x0 + 4 * k, top + 6 * k, x1 - x0, h);
  g.fillStyle = MOUNT; g.globalAlpha = .96; g.fillRect(x0, top, x1 - x0, h); g.globalAlpha = 1;
  const R0 = rv(P), keep = { ...R0 }; Object.assign(R0, { k: 1, n: 0, i: 0, counting: false });
  stroke(P, [[x0 + 10 * k, top + 7 * k], [x1 - 10 * k, top + 5 * k]], 4 * k, { seed: 961, t0: .05, t1: .2, min: .4, jit: .2, dry: .7, wet: .2, tone: .8, smooth: false });
  stroke(P, [[x0 + 14 * k, top + h - 6 * k], [x1 - 12 * k, top + h - 8 * k]], 3 * k, { seed: 962, t0: .1, t1: .3, min: .35, jit: .2, dry: .9, wet: .2, tone: .7, smooth: false });
  Object.assign(R0, keep);
  g.restore();
  return subtitleText(P, L, { who, col: INK, whoCol: SEAL });
}
