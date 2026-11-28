// paint.js — the old hand-painted cinema billboard (극장 간판) for hwagong: thick oil paint laid on in dabs over flat colour, a dramatic
// light from one side (warm rim light on the edge that faces it, a cool violet shadow on the far edge), exaggerated colour, big lettering
// with two outlines and a drop shadow, a starburst badge, a wooden frame with light bulbs that chase slowly round it.
// Every dab, streak and bulb is seeded or a smooth function of t: the same t draws the same picture, and a still picture holds still.
import { spline, strokePoly, wrapLines, wrapWidth } from '../../core/brush.js';
import { mulberry, clamp } from '../../core/lib.js';

export const INK = '#1C0E0A', CREAM = '#FFF0C8', RED = '#C8201A', YELLOW = '#FFD43A', ORANGE = '#F08A1C', WOOD = '#5A3018', BULB = '#FFF4C6';
const pathOf = (S, closed = true) => { const p = new Path2D(); S.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };
const bbox = S => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of S) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
const rgb = c => { const h = c.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
// mix two '#rrggbb' colours (t 0..1)
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b), k = clamp(t); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
export const rgba = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };

// the light of the scene, the billboard way: a warm key light from one side (dir points from the picture toward it, screen space) that
// lifts the dabs on that side toward `key`; a cool `shade` on the far side; and a back light that draws a bright `rim` along the edge that
// faces away from the key, with the darkest band of shadow just inside it. A scene sets it once before drawing.
let L = { dir: [-.6, -.8], key: '#FFC890', rim: '#9FC8FF', shade: '#2A1450', rimA: .9, shadeA: .55 };
export function light(o = {}) { L = { ...L, ...o }; const d = Math.hypot(L.dir[0], L.dir[1]) || 1; L.dir = [L.dir[0] / d, L.dir[1] / d]; return L; }
light();
// the light direction in the current drawing space (a figure's joint may be rotated or flipped), unit length there
function localDir(g) {
  const m = g.getTransform().inverse(), x = m.a * L.dir[0] + m.c * L.dir[1], y = m.b * L.dir[0] + m.d * L.dir[1], d = Math.hypot(x, y) || 1;
  return [x / d, y / d];
}

// the key light's direction in the current drawing space (for placing a highlight or a shadow by hand)
export const toward = P => localDir(P.g);

// impasto: a flat coat of col, a soft turn from light to shade across the shape, then seeded dabs of paint (warmer toward the key, cooler
// away from it, a ridge on some catching the light), the core shadow and the back light's rim on the far edge, and a soft dark contour.
// pts are smoothed unless raw. sz the dab size (never under 3.5 screen px), n the dab count (auto), dir the dabs' angle, form how strongly
// the shape is modelled (0 flat .. 1 strong), rim/shadow 0..1, rimW the rim's width, line the contour width (0: none).
export function daub(P, pts, col, { raw = false, seed = 1, sz, n, dir, form = .6, jit = .2, rim = 1, shadow = 1, rimW, line, alpha = .85 } = {}) {
  const { g } = P, S = raw ? pts : spline(pts, true, 8), p = pathOf(S), [x0, y0, x1, y1] = bbox(S), w = x1 - x0, h = y1 - y0;
  if (w < .5 || h < .5) return p;
  const T = g.getTransform(), ks = Math.hypot(T.a, T.b) || 1, [lx, ly] = localDir(g), m = Math.min(w, h);
  const s = Math.max(sz ?? clamp(m / 4.5, 3, 28), 3.5 / ks), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = mulberry(seed * 7919 + 101);
  g.save();
  g.fillStyle = col; g.fill(p); g.clip(p);
  const half = Math.max(w, h) / 2, gr = g.createLinearGradient(cx - lx * half, cy - ly * half, cx + lx * half, cy + ly * half);
  gr.addColorStop(0, rgba(L.shade, .55 * form)); gr.addColorStop(.42, rgba(L.shade, .12 * form)); gr.addColorStop(.6, rgba(L.key, 0)); gr.addColorStop(1, rgba(L.key, .38 * form));
  g.fillStyle = gr; g.fillRect(x0, y0, w, h);
  const count = n ?? Math.min(360, Math.round(w * h / (s * s) * .9)), ang = dir ?? Math.atan2(ly, lx) + Math.PI / 2, a0 = g.globalAlpha;
  for (let i = 0; i < count; i++) {
    const x = x0 + R() * w, y = y0 + R() * h, lit = ((x - cx) * lx + (y - cy) * ly) / half, k = lit * form * .5 + (R() - .5) * jit * 2;
    const c = k > 0 ? mix(col, L.key, k) : mix(col, L.shade, -k * .9), a = ang + (R() - .5) * .8, rx = s * (.8 + R() * .9), ry = s * (.34 + R() * .22);
    g.globalAlpha = a0 * alpha; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 6.283); g.fill();
    if (i % 3 === 0) { g.globalAlpha = a0 * .3; g.fillStyle = mix(c, '#FFFFFF', .4); g.beginPath(); g.ellipse(x + lx * ry * .5, y + ly * ry * .5, rx * .75, ry * .28, a, 0, 6.283); g.fill(); }   // the ridge of the dab catches the light
  }
  g.globalAlpha = a0;
  const rw = rimW ?? clamp(m * .06, 2, 14), pad = rw * 5 + 20;
  const crescent = (d, c, a) => {   // the part of the shape that a copy shifted d toward the key does not cover: the far edge
    const q = new Path2D(); q.rect(x0 - pad, y0 - pad, w + 2 * pad, h + 2 * pad); q.addPath(p, new DOMMatrix([1, 0, 0, 1, lx * d, ly * d]));
    g.save(); g.clip(q, 'evenodd'); g.globalAlpha = a0 * a; g.fillStyle = c; g.fill(p); g.restore();
  };
  if (shadow > 0) crescent(rw * 3.4, L.shade, L.shadeA * shadow);
  if (rim > 0) crescent(rw, L.rim, L.rimA * rim);
  g.restore();
  const lw = line ?? clamp(m * .02, 1.2, 4);
  if (lw > 0) { g.save(); g.globalAlpha *= .5; g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(p); g.restore(); }
  return p;
}
// a loaded brush stroke: a tapered body of paint (strokePoly) with a light ridge along it; hair, brows, folds, beards
export function smear(P, pts, w, col, { seed = 1, ridge = .35, t0 = .2, t1 = .35, min = .15, n = 10 } = {}) {
  const { g } = P, S = spline(pts, false, n), body = pathOf(strokePoly(S, w, { seed, t0, t1, min, jit: .25 }));
  g.save(); g.fillStyle = col; g.fill(body);
  if (ridge > 0) {
    const [lx, ly] = localDir(g), o = w * .18;
    g.globalAlpha *= ridge; g.fillStyle = mix(col, L.key, .55); g.fill(pathOf(strokePoly(S.map(([x, y]) => [x + lx * o, y + ly * o]), w * .35, { seed: seed + 1, t0: .3, t1: .45, min: .05, jit: .4 })));
  }
  g.restore();
}
// a soft round glow (moon, sun, lamp, bulb)
export function glow(P, x, y, r, col, a = 1) {
  const { g } = P, gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(col, a)); gr.addColorStop(.35, rgba(col, a * .45)); gr.addColorStop(1, rgba(col, 0));
  g.save(); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
}
// a painted sky: bands of colour top to bottom (stops [[0, '#2A1450'], [.6, '#C83A3A'], [1, '#F6B040']]) laid in long horizontal dabs
export function sky(P, x0, y0, x1, y1, stops, { seed = 3, n = 520, sz = 30 } = {}) {
  const { g } = P, gr = g.createLinearGradient(0, y0, 0, y1), R = mulberry(seed), at = v => {
    let i = 0; while (i < stops.length - 2 && v > stops[i + 1][0]) i++;
    const [a, ca] = stops[i], [b, cb] = stops[i + 1]; return mix(ca, cb, (v - a) / (b - a || 1));
  };
  stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.save(); g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  const a0 = g.globalAlpha;
  for (let i = 0; i < n; i++) {
    const v = R(), x = x0 + R() * (x1 - x0), y = y0 + v * (y1 - y0), c = mix(at(clamp(v + (R() - .5) * .08)), R() < .5 ? '#FFFFFF' : '#000000', R() * .12);
    g.globalAlpha = a0 * (.45 + R() * .4); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, sz * (1.5 + R() * 3), sz * (.25 + R() * .2), (R() - .5) * .12, 0, 6.283); g.fill();
  }
  g.restore();
}

// the board itself: a coarse ground with brush ridges, the same for every frame, laid over the picture in the space it is drawn in
// (it moves with the camera, as the camera moves over a painted board). Made once per size, tiled seamlessly.
const TEX = new Map();
function boardTexture(W, H) {
  const key = `${W}x${H}`; if (TEX.has(key)) return TEX.get(key);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const t = c.getContext('2d'), R = mulberry(4242), a = W * H / (1080 * 1920);
  t.fillStyle = '#808080'; t.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 4) { t.fillStyle = 'rgba(255,255,255,.05)'; t.fillRect(0, y, W, 2); }   // the weave of the canvas
  for (let x = 0; x < W; x += 4) { t.fillStyle = 'rgba(0,0,0,.04)'; t.fillRect(x, 0, 2, H); }
  for (let i = 0; i < 1400 * a; i++) {   // ridges of dried paint: short, mostly level, a light top edge and a dark lower edge
    const x = R() * W, y = R() * H, ang = (R() - .5) * .5, l = 10 + R() * 34, w = 3 + R() * 6;
    for (const [ox, oy] of [[0, 0], [-W, 0], [0, -H], [-W, -H]]) {   // wrap round so the tile has no seam
      t.save(); t.translate(x + ox, y + oy); t.rotate(ang);
      t.fillStyle = 'rgba(255,255,255,.13)'; t.beginPath(); t.ellipse(0, -w * .2, l, w * .3, 0, 0, 6.283); t.fill();
      t.fillStyle = 'rgba(0,0,0,.13)'; t.beginPath(); t.ellipse(0, w * .3, l * .9, w * .25, 0, 0, 6.283); t.fill();
      t.restore();
    }
  }
  TEX.set(key, c); return c;
}
// lay the board's grain (overlay) over [x0, y0, x1, y1] of the current drawing space
export function grain(P, x0 = 0, y0 = 0, x1 = P.W, y1 = P.H, a = .5) {
  const { g, W, H } = P, pat = g.createPattern(boardTexture(W, H), 'repeat');
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha *= a; g.fillStyle = pat; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.restore();
}
// the edge of the frame darkens a little, as the painted board is lit from the front by lamps
export function vignette(P, a = .45) {
  const { g, W, H } = P, m = Math.max(W, H), v = g.createRadialGradient(W / 2, H * .45, m * .3, W / 2, H / 2, m * .72);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(20,6,2,${a})`);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = v; g.fillRect(0, 0, W, H); g.restore();
}

// hand-painted lettering: every letter a little tilted and lifted (seeded), a drop shadow, a dark outer outline, a red inner outline and a
// yellow→orange fill with a pale gloss at the top. Returns the box. size in the current drawing space.
export function letter(P, text, x, y, size, { fill = [YELLOW, ORANGE], edge = RED, outer = INK, seed = 5, rot = 0, track = 0, font = P.titleFont, shadow = .55 } = {}) {
  const { g } = P, R = mulberry(seed), chars = [...text];
  g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const ws = chars.map(c => g.measureText(c).width), tw = ws.reduce((a, b) => a + b, 0) + track * size * (chars.length - 1);
  const jit = chars.map(() => [(R() - .5) * .1, (R() - .5) * size * .06]);
  const each = f => { let cx = -tw / 2; chars.forEach((c, i) => { const [a, dy] = jit[i]; g.save(); g.translate(cx + ws[i] / 2, dy); g.rotate(a); f(c); g.restore(); cx += ws[i] + track * size; }); };
  const gr = g.createLinearGradient(0, -size * .5, 0, size * .5);
  gr.addColorStop(0, mix(fill[0], '#FFFFFF', .55)); gr.addColorStop(.22, fill[0]); gr.addColorStop(.62, fill[1]); gr.addColorStop(1, mix(fill[1], RED, .35));
  if (shadow) { g.save(); g.globalAlpha *= shadow; g.fillStyle = INK; g.translate(size * .07, size * .09); each(c => { g.lineWidth = size * .24; g.strokeStyle = INK; g.strokeText(c, 0, 0); }); g.restore(); }
  each(c => { g.lineWidth = size * .24; g.strokeStyle = outer; g.strokeText(c, 0, 0); });
  each(c => { g.lineWidth = size * .12; g.strokeStyle = edge; g.strokeText(c, 0, 0); });
  each(c => { g.fillStyle = gr; g.fillText(c, 0, 0); });
  g.restore();
  const hw = tw / 2 + size * .14, hh = size * .62;
  return { x0: x - hw, y0: y - hh, x1: x + hw, y1: y + hh };
}
// the starburst badge (절찬 상영중!): a red star with a yellow edge and white lettering, r its radius
export function badge(P, text, x, y, r, { rot = -.12, seed = 7, col = RED } = {}) {
  const { g } = P, n = 18, pts = Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * 6.283, rr = i % 2 ? r * .8 : r; return [Math.cos(a) * rr * 1.5, Math.sin(a) * rr]; });
  g.save(); g.translate(x, y); g.rotate(rot);
  g.save(); g.globalAlpha *= .5; g.translate(r * .06, r * .1); g.fillStyle = INK; g.fill(pathOf(pts)); g.restore();
  daub(P, pts, col, { raw: true, seed, form: .3, rim: .4, shadow: .5 });
  g.lineWidth = r * .07; g.strokeStyle = YELLOW; g.lineJoin = 'round'; g.stroke(pathOf(pts.map(([px, py]) => [px * .9, py * .9])));
  g.font = `${r * .44}px ${P.titleFont}`; const k = Math.min(1, r * 2.35 / g.measureText(text).width);
  letter(P, text, 0, r * .03, r * .44 * k, { fill: ['#FFFFFF', '#FFE8A0'], edge: '#7A0C08', outer: INK, seed: seed + 3, shadow: .3 });
  g.restore();
}

// the wooden frame with light bulbs round [x0, y0, x1, y1] (current drawing space). The bulbs chase slowly: each one's brightness is a smooth
// wave travelling round the frame (one bulb in four brightest at a time, one round of the wave every 1/speed seconds). The number of bulbs is
// a multiple of four, so the frame's total brightness stays the same at every t: the bulbs move, the frame never flickers.
export function marquee(P, x0, y0, x1, y1, t, { gap = 64, bw = 54, r = 11, speed = .8, wood = WOOD } = {}) {
  const { g } = P, w = x1 - x0, h = y1 - y0;
  const plank = (S, sd) => daub(P, S, wood, { raw: true, seed: sd, form: .5, sz: 9, dir: 0 });
  plank([[x0 - bw, y0 - bw], [x1 + bw, y0 - bw], [x1, y0], [x0, y0]], 91); plank([[x0 - bw, y1 + bw], [x1 + bw, y1 + bw], [x1, y1], [x0, y1]], 92);
  plank([[x0 - bw, y0 - bw], [x0, y0], [x0, y1], [x0 - bw, y1 + bw]], 93); plank([[x1 + bw, y0 - bw], [x1, y0], [x1, y1], [x1 + bw, y1 + bw]], 94);
  g.save(); g.strokeStyle = '#E8B040'; g.lineWidth = 4; g.strokeRect(x0 - 3, y0 - 3, w + 6, h + 6); g.restore();   // a gilt edge round the picture
  const per = 2 * (w + h + 2 * bw), cnt = Math.max(4, Math.round(per / gap / 4) * 4), m = bw / 2;
  const along = u => {   // a point at distance u round the middle of the frame, clockwise from the top-left corner
    const W2 = w + bw, H2 = h + bw; u = ((u % (2 * (W2 + H2))) + 2 * (W2 + H2)) % (2 * (W2 + H2));
    if (u < W2) return [x0 - m + u, y0 - m]; u -= W2; if (u < H2) return [x1 + m, y0 - m + u]; u -= H2; if (u < W2) return [x1 + m - u, y1 + m]; u -= W2; return [x0 - m, y1 + m - u];
  };
  const total = 2 * (w + h + 2 * bw);
  for (let i = 0; i < cnt; i++) {
    const [bx, by] = along(i / cnt * total), b = .5 + .5 * Math.cos(6.283 * (i / 4 - t * speed));
    g.save(); g.fillStyle = '#2A1408'; g.beginPath(); g.arc(bx, by, r * 1.35, 0, 6.283); g.fill(); g.restore();
    glow(P, bx, by, r * 4.2, '#FFD27A', .2 + .5 * b);
    g.save(); g.fillStyle = mix('#9A6A30', BULB, .35 + .65 * b); g.beginPath(); g.arc(bx, by, r, 0, 6.283); g.fill();
    g.fillStyle = `rgba(255,255,255,${.35 + .55 * b})`; g.beginPath(); g.arc(bx - r * .3, by - r * .35, r * .32, 0, 6.283); g.fill(); g.restore();
  }
}

// a trailer title card: a deep red painted board, a spotlight, the marquee round it and the lettering dropping in (k 0..1, back-eased by the
// caller). Returns the lettering's box at its resting size.
export function card(P, text, t, k, { seed = 11, sub } = {}) {
  const { g, W, H } = P;
  light({ dir: [0, -1], key: '#FF8A3A', rim: '#FFC070', shade: '#20060A' });
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  sky(P, 0, 0, W, H, [[0, '#2A0608'], [.45, '#7A1012'], [1, '#2A0608']], { seed, n: 420, sz: 34 });
  glow(P, W / 2, H * .4, W * .75, '#FF7A30', .35);
  const s = 1 + (1 - k) * 1.4, size = Math.min(210, W * .86 / Math.max(1, [...text].length) * 1.05);
  g.save(); g.globalAlpha *= clamp(k * 3); g.translate(W / 2, H * .4); g.scale(s, s);
  letter(P, text, 0, 0, size, { seed: seed + 1, rot: -.04 });
  g.restore();
  if (sub) letter(P, sub, W / 2, H * .4 + size * .95, size * .36, { seed: seed + 2, fill: [CREAM, '#FFD890'], shadow: .4 });
  grain(P, 0, 0, W, H, .4);
  const inset = Math.round(W * .085);
  marquee(P, inset, inset, W - inset, Math.round(H * .78), t, { bw: 46, gap: 60, r: 10 });
  g.restore();
  const hw = W * .43, hh = size * .62; return { x0: W / 2 - hw, y0: H * .4 - hh, x1: W / 2 + hw, y1: H * .4 + hh };
}

// the painter's wipe between scenes: a broad stroke of paint sweeps across on a slant (k 0..1); behind its leading edge the next scene is
// already painted. drawOld and drawNew paint the two scenes; col is the paint of the stroke.
export function paintWipe(P, k, drawOld, drawNew, { col = '#C8201A', seed = 31 } = {}) {
  const { g, W, H } = P, band = W * .34, slant = .45 * H, c = -band - slant + k * (W + 2 * band + 2 * slant);
  const edge = off => { const R = mulberry(seed + off), pts = []; for (let i = 0; i <= 16; i++) { const v = i / 16; pts.push([c + off - v * slant + (R() - .5) * 46, -40 + v * (H + 80)]); } return pts; };
  const lead = edge(band / 2), trail = edge(-band / 2);
  drawNew();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.beginPath(); lead.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineTo(W + H + band * 2, H + 40); g.lineTo(W + H + band * 2, -40); g.closePath(); g.clip();
  drawOld(); g.restore();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); light({ dir: [-.7, -.7], key: '#FFC070', rim: '#FFE0A0', shade: '#3A0A10' });
  daub(P, [...lead, ...trail.reverse()], col, { raw: true, seed, sz: 22, form: .5, dir: Math.atan2(H, -slant), rim: .6, shadow: .5, line: 0 });
  g.restore();
}

// subtitle on a cream board with a red border and a dark edge, like the notice board under the billboard; the speaker in red. Same rules as
// brush.js P.subtitle: Korean breaks by characters (two lines at most), a translation (no hangul) by width at about 46px (three lines at most);
// throws on too many lines, on text too wide even at the smallest size, and (vertical) when the board would reach into the Shorts UI.
export function boardSubtitle(P, text, { who, y } = {}) {
  const { g, W, H } = P;
  const k = Math.min(W, H) / 1080, sb = P.safeBox(), x0 = Math.round(W * .06), x1 = P.vertical ? sb.x1 - 12 * k : W - x0, avail = x1 - x0 - 72 * k;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.font = `700 50px ${P.bodyFont}`;
  const whoW = who ? g.measureText(who).width + 22 : 0, foreign = !/[가-힣]/.test(text);
  const lines = foreign ? wrapWidth(g, text, avail * 50 / (46 * k) - whoW) : wrapLines(text), most = foreign ? 3 : 2;
  const fail = m => { g.restore(); throw new Error(m); };
  if (lines.length > most) fail(`subtitle: more than ${most} lines: ${text}`);
  const widest = Math.max(...lines.map(l => g.measureText(l).width)) + whoW;
  const fs = Math.max(30 * k, Math.min(52 * k, 50 * avail / widest)), lh = fs * 1.3, h = Math.round(Math.max(108 * k, lines.length * lh + 44 * k));
  if (widest * fs / 50 > avail + 1) fail(`subtitle: too wide even at the smallest size; shorten the line or the speaker name: ${text}`);
  const top = y ?? (sb.y1 - h - 40 * k);
  if (P.vertical && (top + h > sb.y1 || top < 0)) fail(`subtitle: outside safe area (y ${Math.round(top)}..${Math.round(top + h)}, safe to ${sb.y1})`);
  g.fillStyle = 'rgba(28,14,10,.55)'; g.beginPath(); g.roundRect(x0 + 6 * k, top + 9 * k, x1 - x0, h, 8 * k); g.fill();   // its shadow on the wall
  g.fillStyle = INK; g.beginPath(); g.roundRect(x0, top, x1 - x0, h, 8 * k); g.fill();
  g.fillStyle = RED; g.beginPath(); g.roundRect(x0 + 5 * k, top + 5 * k, x1 - x0 - 10 * k, h - 10 * k, 6 * k); g.fill();
  const gr = g.createLinearGradient(0, top, 0, top + h); gr.addColorStop(0, '#FFF7DC'); gr.addColorStop(1, '#F2DDA6');
  g.fillStyle = gr; g.beginPath(); g.roundRect(x0 + 13 * k, top + 13 * k, x1 - x0 - 26 * k, h - 26 * k, 4 * k); g.fill();
  g.font = `700 ${fs}px ${P.bodyFont}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const total = widest * fs / 50, tx0 = (x0 + x1) / 2 - total / 2;
  lines.forEach((l, i) => {
    const ly = top + h / 2 + (i - (lines.length - 1) / 2) * lh + 2 * k; let tx = tx0;
    if (who && i === 0) { g.fillStyle = RED; g.fillText(who, tx, ly); }
    if (who) tx += whoW * fs / 50;
    g.fillStyle = INK; g.fillText(l, tx, ly);
  });
  g.restore();
  return { x0, y0: top, x1, y1: top + h, lines: lines.length, textX1: tx0 + total };
}
