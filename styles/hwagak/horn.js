// horn.js — hwagak (華角, ox-horn) drawing for hwagong: thin translucent panels of ox horn, painted on the BACK in bright red, yellow,
// green, white and blue, laid in a grid on a wooden box with thin dark strips between them. Seen from the front the paint sits under the horn:
// a little amber, a faint lengthwise grain, a glossy sheen that slides over the panels as the camera (the light) moves.
// Pieces appear in drawing order (paintOn): the dark outline runs round a piece, then its colour floods in. Grain, mottling and the wood are
// seeded per panel: the same t draws the same picture.
import { pathOf, scaleOf, spline, subtitleLayout, subtitleText, kit, rgba } from '../../core/brush.js';
import { mulberry, hash, clamp } from '../../core/lib.js';

export const INK = '#1A1410', RED = '#C8282A', YELLOW = '#F2C230', GREEN = '#2E8A4A', WHITE = '#FAF4E2', BLUE = '#2C5AA0',
  WOOD = '#4A1E10', STRIP = '#24150E', BONE = '#D9CBA8', AMBER = '#E8C48A', SKIN = '#F4D2A8', DARK = '#140A06';
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// ── painting on: a group's pieces appear one after another (k 0 → 1). n: about how many pieces the group has (they then come in drawing
// order); 0: a seeded order. The level lives on the painter (kit); a nested paintOn saves and restores the outer one.
const rv = P => kit(P, 'paintOn', () => ({ on: 1, order: 0, idx: 0 }));
export function paintOn(P, k, f, { n = 0 } = {}) {
  const R = rv(P), keep = { ...R }; Object.assign(R, { on: clamp(k), order: n, idx: 0 });
  try { f(); } finally { Object.assign(R, keep); }
}
const local = P => { const R = rv(P), i = R.idx++; if (R.on >= 1) return 1; const h = R.order ? Math.min(1, i / R.order) : hash(i + 1); return clamp((R.on - .7 * h) / .3); };
// the first fraction r of a polyline (by length)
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
// a painted piece: flat colour inside a dark outline. Under paintOn the outline runs round it first (r < .5), then the colour comes in
export function flat(P, S, col, { line = 2.2, ink = INK } = {}) {
  const r = local(P); if (r <= 0) return;
  const { g } = P, a0 = g.globalAlpha;
  if (col && r > .5) { g.globalAlpha = a0 * Math.min(1, (r - .5) * 2); g.fillStyle = col; g.fill(pathOf(S, true)); g.globalAlpha = a0; }
  if (line > 0) { g.lineWidth = line; g.strokeStyle = ink; g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash([]); g.stroke(pathOf(r < .5 ? cut([...S, S[0]], r * 2) : S, r >= .5)); }
}
// a rounded piece from a few control points
export const blob = (P, pts, col, o) => flat(P, spline(pts, true, 8), col, o);
// an open painted line (a whisker, a wave crest, a fold), drawn on with the group
export function inkLine(P, S, w = 2, col = INK) {
  const r = local(P); if (r <= 0) return;
  const { g } = P; g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([]); g.stroke(pathOf(cut(S, Math.min(1, r * 1.4)), false));
}
// a dot of paint (an eye, a petal's heart): no outline
export function dot(P, x, y, r, col = INK) {
  const k = local(P); if (k <= 0) return;
  const { g } = P; g.fillStyle = col; g.beginPath(); g.arc(x, y, r * Math.min(1, k * 1.5), 0, 6.283); g.fill();
}
// light seen through the horn (a magic glow): not paint, so it is not drawn on
export function glow(P, x, y, r, a = 1, col = '255,236,160') {
  if (a <= 0) return;
  const { g } = P, gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${col},${.75 * a})`); gr.addColorStop(.45, `rgba(${col},${.3 * a})`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

// ── the box: a grid of panels on a wooden front ──
// cells in rows (row-major), each [x0, y0, x1, y1] in world (design) coordinates
export function grid({ x0 = 60, y0 = 372, cols = 3, rows = 3, pw = 288, ph = 360, strip = 14, frame = 34 } = {}) {
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = x0 + frame + c * (pw + strip), b = y0 + frame + r * (ph + strip); cells.push([a, b, a + pw, b + ph]);
  }
  return { box: [x0, y0, x0 + 2 * frame + cols * pw + (cols - 1) * strip, y0 + 2 * frame + rows * ph + (rows - 1) * strip], cells, frame, strip };
}
// the room behind the box: a dark warm wall, lighter where the light comes from (fixed to the screen)
export function backdrop(P) {
  const { g, W, H } = P, gr = g.createRadialGradient(W * .3, H * .2, 50, W * .5, H * .45, Math.max(W, H) * .85);
  gr.addColorStop(0, '#3A2416'); gr.addColorStop(.55, '#1E120B'); gr.addColorStop(1, '#0C0604');
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
}
// the wooden front: lacquered dark-red wood with a seeded grain, the dark strips between the panels showing through the gaps
export function boxFront(P, G) {
  const { g } = P, [x0, y0, x1, y1] = G.box, R = mulberry(9191);
  g.save(); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x0 + 10, y0 + 14, x1 - x0, y1 - y0);   // the box's shadow on the wall
  g.fillStyle = WOOD; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  g.lineCap = 'round';
  for (let i = 0; i < 70; i++) {   // grain: long wavy lines across the box
    const y = y0 + R() * (y1 - y0), a = R() * 6, w = .6 + R() * 1.8;
    g.strokeStyle = R() < .6 ? 'rgba(20,6,2,.35)' : 'rgba(150,80,45,.22)'; g.lineWidth = w; g.beginPath();
    for (let s = 0; s <= 30; s++) { const x = x0 + (x1 - x0) * s / 30; g.lineTo(x, y + Math.sin(s * .5 + a) * 4 + Math.sin(s * 1.7 + a) * 1.5); }
    g.stroke();
  }
  // the strips between the panels: bone/wood edging, dark, with a thin pale line where it catches the light
  const [c0] = G.cells, inner = [c0[0], c0[1], G.cells[G.cells.length - 1][2], G.cells[G.cells.length - 1][3]];
  g.fillStyle = STRIP; g.fillRect(inner[0] - 4, inner[1] - 4, inner[2] - inner[0] + 8, inner[3] - inner[1] + 8);
  g.restore();
}
// the light lines on the strips and the brass corners, drawn over the panels' edges
export function strips(P, G) {
  const { g } = P, [x0, y0, x1, y1] = G.box, s = G.strip;
  g.save(); g.lineCap = 'butt';
  const xs = [...new Set(G.cells.map(c => c[2]))].slice(0, -1), ys = [...new Set(G.cells.map(c => c[3]))].slice(0, -1);
  const ix0 = G.cells[0][0], iy0 = G.cells[0][1], ix1 = G.cells[G.cells.length - 1][2], iy1 = G.cells[G.cells.length - 1][3];
  for (const x of xs) { g.fillStyle = STRIP; g.fillRect(x, iy0, s, iy1 - iy0); g.strokeStyle = rgba(BONE, .55); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + s * .35, iy0); g.lineTo(x + s * .35, iy1); g.stroke(); }
  for (const y of ys) { g.fillStyle = STRIP; g.fillRect(ix0, y, ix1 - ix0, s); g.strokeStyle = rgba(BONE, .55); g.lineWidth = 1.4; g.beginPath(); g.moveTo(ix0, y + s * .35); g.lineTo(ix1, y + s * .35); g.stroke(); }
  g.strokeStyle = STRIP; g.lineWidth = 6; g.strokeRect(ix0 - 3, iy0 - 3, ix1 - ix0 + 6, iy1 - iy0 + 6);   // the edging round the whole grid
  g.strokeStyle = rgba(BONE, .4); g.lineWidth = 1.2; g.strokeRect(ix0 - 5, iy0 - 5, ix1 - ix0 + 10, iy1 - iy0 + 10);
  g.strokeStyle = 'rgba(255,220,170,.18)'; g.lineWidth = 2; g.strokeRect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2);   // the box's front edge
  for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {   // brass corner plates with two nails
    const L = 46; g.fillStyle = '#B8893A'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + dx * L, cy); g.lineTo(cx + dx * L, cy + dy * 12); g.lineTo(cx + dx * 12, cy + dy * 12); g.lineTo(cx + dx * 12, cy + dy * L); g.lineTo(cx, cy + dy * L); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(60,30,8,.8)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#5A3A14'; for (const [a, b] of [[dx * 32, dy * 6], [dx * 6, dy * 32]]) { g.beginPath(); g.arc(cx + a, cy + b, 2.6, 0, 6.283); g.fill(); }
  }
  g.restore();
}

// the horn over a panel: amber, cloudy patches, a faint lengthwise grain (seeded, in the panel's own coordinates so it moves with it),
// then the gloss, which belongs to the light and the viewer and so is fixed to the SCREEN: panels slide under it as the camera moves.
function coat(P, [x0, y0, x1, y1], seed, t) {
  const { g, W, H } = P, R = mulberry(seed * 977 + 13), w = x1 - x0, h = y1 - y0;
  g.save(); g.globalCompositeOperation = 'multiply';
  g.fillStyle = rgba(AMBER, .2); g.fillRect(x0, y0, w, h);
  for (let i = 0; i < 4; i++) { const x = x0 + R() * w, y = y0 + R() * h, r = (.25 + R() * .4) * w, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(150,95,40,${.10 + R() * .08})`); gr.addColorStop(1, 'rgba(150,95,40,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.globalCompositeOperation = 'source-over'; g.lineCap = 'round';
  const tilt = (R() - .5) * .25;
  for (let i = 0; i < 60; i++) {   // the grain runs along the horn: fine, a little wavy, broken, now lighter now darker
    const x = x0 + R() * w, ys = y0 + R() * h * .6, len = h * (.25 + R() * .75), ph = R() * 6, amp = 1 + R() * 4; g.lineWidth = .3 + R() * .9;
    g.strokeStyle = R() < .5 ? `rgba(255,240,205,${.03 + R() * .05})` : `rgba(80,42,14,${.03 + R() * .05})`;
    g.beginPath(); for (let s = 0; s <= 10; s++) { const v = s / 10; g.lineTo(x + tilt * len * v + Math.sin(v * 4 + ph) * amp, ys + len * v); } g.stroke();
  }
  // the gloss: two soft diagonal bands and a fine bright streak, in screen space, drifting a little with t
  g.setTransform(1, 0, 0, 1, 0, 0);
  const u = .32 + Math.sin(t * .22) * .06, ax = W * u, ay = 0, bx = W * u + H * .5, by = H;   // the band's axis
  const nx = (by - ay), ny = -(bx - ax), nl = Math.hypot(nx, ny), d = Math.max(W, H) * .07;
  const gl = g.createLinearGradient(ax - nx / nl * d * 2, ay - ny / nl * d * 2, ax + nx / nl * d * 2, ay + ny / nl * d * 2);
  gl.addColorStop(0, 'rgba(255,250,235,0)'); gl.addColorStop(.42, 'rgba(255,250,235,.13)'); gl.addColorStop(.5, 'rgba(255,252,240,.30)'); gl.addColorStop(.58, 'rgba(255,250,235,.13)'); gl.addColorStop(1, 'rgba(255,250,235,0)');
  g.fillStyle = gl; g.fillRect(0, 0, W, H);
  const gl2 = g.createLinearGradient(0, 0, W, H * .3); gl2.addColorStop(0, 'rgba(255,248,230,.14)'); gl2.addColorStop(.3, 'rgba(255,248,230,0)'); g.fillStyle = gl2; g.fillRect(0, 0, W, H);
  g.restore();
  g.save(); g.lineWidth = 3; g.strokeStyle = 'rgba(20,8,2,.45)'; g.strokeRect(x0 + 1.5, y0 + 1.5, w - 3, h - 3);   // the horn's thickness at the edge
  g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,236,200,.35)'; g.beginPath(); g.moveTo(x0 + 3, y1 - 3); g.lineTo(x0 + 3, y0 + 3); g.lineTo(x1 - 3, y0 + 3); g.stroke(); g.restore();
}
// one horn panel: the painted ground, a painted border line, f(local) draws the picture in panel coordinates (0..w, 0..h), clipped to the
// panel; then the horn over it. border: the border line's colour. seed: the panel's own grain. t: the light's drift.
export function panel(P, cell, ground, f, { border = WHITE, seed = 1, t = 0 } = {}) {
  const { g } = P, [x0, y0, x1, y1] = cell;
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  g.fillStyle = ground; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.save(); g.translate(x0, y0); f(x1 - x0, y1 - y0); g.restore();
  g.lineWidth = 2.4; g.strokeStyle = border; g.globalAlpha = .9; g.strokeRect(x0 + 8, y0 + 8, x1 - x0 - 16, y1 - y0 - 16); g.globalAlpha = 1;
  coat(P, cell, seed, t);
  g.restore();
}

// ── words ──
// subtitle on a white-painted horn plaque in a dark strip frame, the speaker in red. The shared layout and its rules (core/brush.js: Korean
// two lines, translations three, never into the Shorts UI) — only the plaque is this style's own.
export function hornSubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y, rim: 8 }), { g } = P, { x0, x1, top, h, k } = L;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = STRIP; g.fillRect(x0 - 8 * k, top - 8 * k, x1 - x0 + 16 * k, h + 16 * k);
  g.fillStyle = WHITE; g.fillRect(x0, top, x1 - x0, h);
  g.fillStyle = rgba(AMBER, .22); g.fillRect(x0, top, x1 - x0, h);
  g.lineWidth = 2 * k; g.strokeStyle = RED; g.strokeRect(x0 + 6 * k, top + 6 * k, x1 - x0 - 12 * k, h - 12 * k);
  const gl = g.createLinearGradient(x0, top, x0, top + h); gl.addColorStop(0, 'rgba(255,255,255,.35)'); gl.addColorStop(.4, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(x0, top, x1 - x0, h);
  g.strokeStyle = rgba(BONE, .6); g.lineWidth = 1.4 * k; g.strokeRect(x0 - 4 * k, top - 4 * k, x1 - x0 + 8 * k, h + 8 * k);
  g.restore();
  return subtitleText(P, L, { who, col: INK, whoCol: RED });
}
// a title (or a big sound word): yellow letters with a red rim and a dark outline, as painted on a box lid; set down from a little above as
// reveal goes 0 → 1. Returns its box.
export function hornTitle(P, text, x, y, size, { reveal = 1, fill = YELLOW, rim = RED } = {}) {
  if (reveal <= 0) return null;
  const { g } = P, k = scaleOf(g), dy = (1 - reveal) * -size * .3;
  g.save(); g.globalAlpha *= Math.min(1, reveal * 1.4); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = size * .2; g.strokeStyle = INK; g.strokeText(text, x, y + dy);
  g.lineWidth = size * .09; g.strokeStyle = rim; g.strokeText(text, x, y + dy);
  g.fillStyle = fill; g.fillText(text, x, y + dy);
  g.lineWidth = 1.2 * k; g.strokeStyle = INK; g.strokeText(text, x, y + dy);
  const m = g.measureText(text); g.restore();
  return { x0: x - m.width / 2 - size * .1, y0: y - m.actualBoundingBoxAscent - size * .1, x1: x + m.width / 2 + size * .1, y1: y + m.actualBoundingBoxDescent + size * .1 };
}

// the camera on the box: world point (cx, cy) at design point (540, sy), zoom z, through fit(P)'s L. Returns world → canvas.
export function camera(P, L, z, cx, cy, sy = 760) {
  const k = L.k * z, [tx, ty] = L.at(540 - cx * z, sy - cy * z);
  P.g.setTransform(k, 0, 0, k, tx, ty);
  return (x, y) => [tx + x * k, ty + y * k];
}
