// shelf.js — chaekgado (bookshelf painting) drawing for hwagong: a wooden bookcase seen straight on, every compartment a little stage
// with its own back panel, one side wall and a floor, each slanting its own way (the "wrong", reverse perspective of the old screens).
// Things on the shelves are flat colour inside a thin ink line, their tops and sides pushed aside by a fixed oblique (ob) per compartment.
// Pieces appear by an ink line running round them and then the colour going in (paintOn); letters are drawn stroke by stroke (jamo).
// The wood grain and the paper grain are seeded and made once per frame size: the same t draws the same picture.
import { pathOf, scaleOf, subtitleLayout, subtitleText, kit, shade } from '../../core/brush.js';
import { mulberry, hash, clamp } from '../../core/lib.js';

export const INK = '#2A1E16', WOOD = '#6A3F22', DARK = '#3A2418', BACK = '#EADCB6', WALL = '#CDB07A', FLOOR = '#DCC28C', PAPER = '#F4ECD6',
  GOLD = '#F2D27A', RED = '#B03A2E', BRASS = '#D8B060';
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// ── drawing on: a group's pieces appear one after another (k 0 → 1): the ink line runs round a piece, then its colour goes in.
// n: about how many pieces the group has (0: a seeded order). The level lives on the painter (kit), so two painters never share it.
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
// a flat piece: colour inside a thin ink line. Under paintOn the line runs round it first (r < .5), then the colour comes up (r .5 → 1)
export function flat(P, S, col, { line = 1.6, ink = INK, a = 1 } = {}) {
  const r = local(P); if (r <= 0) return;
  const { g } = P, a0 = g.globalAlpha;
  if (col && r > .5) { g.globalAlpha = a0 * a * Math.min(1, (r - .5) * 2); g.fillStyle = col; g.fill(pathOf(S, true)); g.globalAlpha = a0; }
  if (line > 0) {
    g.lineWidth = line; g.strokeStyle = ink; g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash([]);
    g.globalAlpha = a0 * a; g.stroke(pathOf(r < .5 ? cut([...S, S[0]], r * 2) : S, r >= .5)); g.globalAlpha = a0;
  }
}
// an ink line (open), drawn on with the group
export function inkLine(P, S, w = 1.6, col = INK) {
  const r = local(P); if (r <= 0) return;
  const { g } = P; g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([]); g.stroke(pathOf(cut(S, Math.min(1, r * 1.4)), false));
}
// a box standing on the shelf at (x, y) (its bottom-left), w × h, with its top and one side showing along the compartment's oblique ob
export function box3(P, x, y, w, h, front, ob, { top = shade(front, .25), side = shade(front, -.2) } = {}) {
  const [ox, oy] = ob, sx = ox > 0 ? x + w : x;
  flat(P, rect(x, y - h, x + w, y), front);
  flat(P, [[x, y - h], [x + ox, y - h + oy], [x + w + ox, y - h + oy], [x + w, y - h]], top);
  flat(P, [[sx, y - h], [sx + ox, y - h + oy], [sx + ox, y + oy], [sx, y]], side);
}

// ── the wood: posts, shelves and the drawer band, with a seeded grain (made once per frame size, fixed to the bar) ──
export function bar(P, x0, y0, x1, y1, col = WOOD) {
  const { g } = P, R = mulberry(Math.round(x0 * 7 + y0 * 13 + x1 * 3 + y1)), across = x1 - x0 > y1 - y0;
  g.fillStyle = col; g.fill(pathOf(rect(x0, y0, x1, y1)));
  g.save(); g.clip(pathOf(rect(x0, y0, x1, y1))); g.strokeStyle = shade(col, -.25); g.lineWidth = 1.1; g.globalAlpha = .55;
  for (let i = 0; i < 4; i++) {   // grain: a few long wavy lines along the bar
    const u = R(); g.beginPath();
    for (let s = 0; s <= 24; s++) { const v = s / 24, w = Math.sin(v * 9 + R() * .3 + i) * 1.6; across ? g.lineTo(x0 + (x1 - x0) * v, y0 + (y1 - y0) * u + w) : g.lineTo(x0 + (x1 - x0) * u + w, y0 + (y1 - y0) * v); }
    g.stroke();
  }
  g.restore(); g.lineWidth = 1.6; g.strokeStyle = INK; g.stroke(pathOf(rect(x0, y0, x1, y1)));
}
// one compartment: back panel, a side wall on the dir side (1 left, -1 right) and a floor, each compartment slanting its own way; f draws
// what stands inside, clipped to the opening (so things slide in from behind the posts)
export function compartment(P, [x0, y0, x1, y1], dir, f) {
  const { g } = P, sw = 26, d = 30, xs = dir > 0 ? x0 : x1, xi = xs + dir * sw;
  g.save(); g.clip(pathOf(rect(x0, y0, x1, y1)));
  g.fillStyle = BACK; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  const fl = (S, c) => { g.fillStyle = c; g.fill(pathOf(S)); g.lineWidth = 1.6; g.strokeStyle = INK; g.stroke(pathOf(S)); };
  fl([[xs, y0], [xi, y0 + 18], [xi, y1 - d], [xs, y1]], WALL);
  fl([[xs, y1], [xi, y1 - d], [dir > 0 ? x1 + 30 : x0 - 30, y1 - d], [dir > 0 ? x1 : x0, y1]], FLOOR);
  if (f) f();
  g.restore();
}

// ── books, paper, letters ──
// a stack of closed books lying flat (from the bottom up): [w, h, cover colour]; their page edges show on the ob side, a blank label on each
export function books(P, x, y, list, ob) {
  let yy = y;
  list.forEach(([w, h, col], i) => {
    const bx = x + (i % 2) * 6; box3(P, bx, yy, w, h, col, ob, { side: '#F4EAD0' });
    flat(P, rect(bx + w * .3, yy - h * .72, bx + w * .48, yy - h * .28), PAPER, { line: 1 }); yy -= h;
  });
  return yy;
}
// an open book standing on a reading stand, centre (cx, cy), w × h when open; k 0..1 the cover swinging open (right to left).
// left(page box) and right(page box) draw on the pages, clipped to them. The pages lean back a little: their top edge is shorter (tilt).
export function openBook(P, cx, cy, w, h, k, { cover = '#2E4E8A', tilt = .06, left, right } = {}) {
  const { g } = P, hw = w / 2, top = cy - h / 2, bot = cy + h / 2, lean = hw * tilt;
  g.save(); g.translate(-hw / 2 * (1 - clamp(2 * k)), 0);   // a closed book stands in the middle of the stand; it slides over as it opens
  const page = side => side < 0 ? [[cx - hw + lean, top], [cx, top + 6], [cx, bot], [cx - hw, bot]] : [[cx, top + 6], [cx + hw - lean, top], [cx + hw, bot], [cx, bot]];
  flat(P, [[cx - hw - 10, bot + 4], [cx + hw + 10, bot + 4], [cx + hw - 20, bot + 26], [cx - hw + 20, bot + 26]], '#7A4A28');   // the stand's ledge
  const leaf = (u, col) => {   // the turning leaf: a page-shaped piece hinged at the spine, u 1 (lying right) .. 0 (edge-on) .. -1 (lying left)
    const e = cx + hw * u, el = cx + (hw - lean) * u; flat(P, [[cx, top + 6], [el, top - Math.abs(u) * 2], [e, bot], [cx, bot]], col);
  };
  for (const s of [-1, 1]) {
    const pg = page(s); if (s < 0 && k < .5) continue;   // the left page is under the cover until it opens
    flat(P, pg, PAPER);
    const fn = s < 0 ? left : right; if (fn) { g.save(); g.clip(pathOf(pg)); fn({ x0: s < 0 ? cx - hw : cx, x1: s < 0 ? cx : cx + hw, y0: top, y1: bot }); g.restore(); }
  }
  if (k < 1) leaf(1 - 2 * k, k < .5 ? cover : PAPER);
  if (k < .25) {   // the closed cover: a blank title slip and the stitching along the spine
    const u = 1 - 2 * k, sx = x => cx + (x - cx) * u;
    flat(P, [[sx(cx + hw * .62), top + h * .1], [sx(cx + hw * .82), top + h * .1], [sx(cx + hw * .82), top + h * .62], [sx(cx + hw * .62), top + h * .62]], PAPER, { line: 1 });
    for (let i = 1; i <= 4; i++) inkLine(P, [[sx(cx + 6), top + h * i / 5], [sx(cx + 22), top + h * i / 5]], 1.4, '#C9B98A');
  }
  else flat(P, [[cx - hw - 6, top - 4], [cx - hw, top - 4], [cx - hw, bot + 4], [cx - hw - 6, bot + 4]], cover, { line: 1 });   // the cover's edge behind
  inkLine(P, [[cx, top + 6], [cx, bot]], 1.4);
  for (const s of [-1, 1]) for (let i = 1; i <= 4; i++) { const yy = top + h * i / 5; inkLine(P, [[cx + s * 4, yy], [cx + s * 9, yy]], 1); }   // binding thread
  g.restore();
}
// the basic letters, drawn as the oldest printed hangul drew them: even, straight strokes, a perfect circle and round dots.
// Unit box -0.5..0.5; each stroke a polyline, a circle ['o', r], or a dot ['.', x, y].
const JAMO = {
  'ㄱ': [[[-.36, -.34], [.34, -.34], [.34, .42]]], 'ㄴ': [[[-.34, -.42], [-.34, .34], [.38, .34]]],
  'ㅁ': [[[-.34, -.34], [-.34, .38]], [[-.34, -.34], [.34, -.34], [.34, .38]], [[-.34, .38], [.34, .38]]],
  'ㅅ': [[[.02, -.42], [-.38, .4]], [[-.04, -.18], [.38, .4]]], 'ㅇ': [['o', .36]],
  '·': [['.', 0, 0]], 'ㅡ': [[[-.44, 0], [.44, 0]]], 'ㅣ': [[[0, -.46], [0, .46]]],
  'ㅏ': [[[-.12, -.46], [-.12, .46]], ['.', .24, 0]], 'ㅓ': [[[.12, -.46], [.12, .46]], ['.', -.24, 0]],   // the line first, then the dot
  'ㅗ': [[[-.44, .14], [.44, .14]], ['.', 0, -.22]], 'ㅜ': [[[-.44, -.14], [.44, -.14]], ['.', 0, .22]],
};
export const JAMO_SET = Object.keys(JAMO);
// one letter at (x, y), size s (its box), drawn stroke by stroke as reveal goes 0 → 1. dot: the dots' size (·, ㅏ …), a fraction of s
export function jamo(P, ch, x, y, s, { reveal = 1, col = '#1E1812', w = .13, dot = .1 } = {}) {
  const strokes = JAMO[ch]; if (!strokes || reveal <= 0) return;
  const { g } = P, n = strokes.length; g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = s * w; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.setLineDash([]);
  strokes.forEach((st, i) => {
    const r = clamp(reveal * n - i); if (r <= 0) return;
    if (st[0] === '.') { g.beginPath(); g.arc(x + st[1] * s, y + st[2] * s, s * dot * Math.min(1, r * 1.6), 0, 6.283); g.fill(); return; }
    if (st[0] === 'o') { g.beginPath(); g.arc(x, y, st[1] * s, -1.57, -1.57 + 6.283 * r); g.stroke(); return; }
    g.stroke(pathOf(cut(st.map(([u, v]) => [x + u * s, y + v * s]), r), false));
  });
  g.restore();
}

// ── the painted surface: a fine paper grain over everything (seeded, made once per frame size, fixed to the screen) ──
const GRAIN = new Map();
function grain(W, H) {
  const key = `${W}x${H}`; if (GRAIN.has(key)) return GRAIN.get(key);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const t = c.getContext('2d'), R = mulberry(4747), a = W * H / (1080 * 1920), m = Math.min(W, H) / 1080;
  t.fillStyle = '#fff'; t.fillRect(0, 0, W, H);
  for (let i = 0; i < 60 * a; i++) { const x = R() * W, y = R() * H, r = (90 + R() * 240) * m, gr = t.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(150,115,70,${.04 + R() * .05})`); gr.addColorStop(1, 'rgba(150,115,70,0)'); t.fillStyle = gr; t.fillRect(x - r, y - r, 2 * r, 2 * r); }
  t.lineCap = 'round';
  for (let i = 0; i < 1400 * a; i++) { const x = R() * W, y = R() * H, an = R() * 6.283, l = (5 + R() * 18) * m; t.strokeStyle = `rgba(110,80,40,${.06 + R() * .08})`; t.lineWidth = (.5 + R() * .8) * m; t.beginPath(); t.moveTo(x, y); t.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); t.stroke(); }
  const v = t.createRadialGradient(W / 2, H / 2, Math.max(W, H) * .4, W / 2, H / 2, Math.max(W, H) * .78); v.addColorStop(0, 'rgba(90,60,30,0)'); v.addColorStop(1, 'rgba(90,60,30,.22)'); t.fillStyle = v; t.fillRect(0, 0, W, H);
  GRAIN.set(key, c); return c;
}
// the dark wall behind the bookcase
export function backdrop(P) { const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = DARK; g.fillRect(0, 0, W, H); g.restore(); }
// the paper grain multiplied over the whole frame: call last, before the subtitle
export function finish(P) { const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .7; g.drawImage(grain(W, H), 0, 0); g.restore(); }

// ── words ──
// subtitle on a paper label in a wooden frame (a book's title slip, 제첨), the speaker in red. The shared layout and its rules (core/brush.js:
// Korean two lines, translations three, never into the Shorts UI) — only the panel is this style's own.
export function shelfSubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y, rim: 8 }), { g } = P, { x0, x1, top, h, k } = L;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = WOOD; g.fillRect(x0 - 8 * k, top - 8 * k, x1 - x0 + 16 * k, h + 16 * k);
  g.lineWidth = 2 * k; g.strokeStyle = INK; g.strokeRect(x0 - 8 * k, top - 8 * k, x1 - x0 + 16 * k, h + 16 * k);
  g.fillStyle = PAPER; g.fillRect(x0, top, x1 - x0, h); g.strokeRect(x0, top, x1 - x0, h);
  g.fillStyle = RED; for (const cx of [x0 + 14 * k, x1 - 14 * k]) { g.beginPath(); g.arc(cx, top + h / 2, 4 * k, 0, 6.283); g.fill(); }   // two red studs
  g.restore();
  return subtitleText(P, L, { who, col: INK, whoCol: RED });
}
// the title: gold letters with a dark red edge, set down from a little above (as things slide onto the shelf). Returns its box.
export function shelfTitle(P, text, x, y, size, { reveal = 1 } = {}) {
  if (reveal <= 0) return null;
  const { g } = P, k = scaleOf(g), dy = (1 - reveal) * -size * .35;
  g.save(); g.globalAlpha *= Math.min(1, reveal * 1.4); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = size * .14; g.strokeStyle = '#6A1A10'; g.strokeText(text, x, y + dy);
  g.fillStyle = GOLD; g.fillText(text, x, y + dy); g.lineWidth = 1.2 * k; g.strokeStyle = INK; g.strokeText(text, x, y + dy);
  const m = g.measureText(text); g.restore();
  return { x0: x - m.width / 2 - size * .07, y0: y - m.actualBoundingBoxAscent - size * .07, x1: x + m.width / 2 + size * .07, y1: y + m.actualBoundingBoxDescent + size * .07 };
}

// the camera on the bookcase: world point (cx, cy) (design coordinates) at design point (540, sy), zoom z, through fit(P)'s L.
// Sets the transform and returns where a world point lands on the canvas (for the boxes of on-screen words).
export function camera(P, L, z, cx, cy, sy = 780) {
  const k = L.k * z, [tx, ty] = L.at(540 - cx * z, sy - cy * z);
  P.g.setTransform(k, 0, 0, k, tx, ty);
  return (x, y) => [tx + x * k, ty + y * k];
}
