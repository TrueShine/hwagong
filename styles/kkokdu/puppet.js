// puppet.js — kkokdu (꼭두각시놀음, string puppets) drawing for hwagong: a small puppet stage seen from the front. Puppets are carved wood in
// parts, painted and lacquered, turning on brass pins; their control strings run from the head, hands and knees up to a wooden control bar
// hidden behind the valance. A painted cloth backdrop hangs from a batten over a plank floor, red side curtains close as the transition, a
// scalloped valance tops the stage, a warm spotlight picks out the player. Every grain line, knot and fold is seeded and everything that moves
// is a function of t, so the same t always draws the same frame.
import { spline, shade, wrapLines, wrapWidth } from '../../core/brush.js';
import { mulberry, clamp } from '../../core/lib.js';

export const NIGHT = '#1A1210', RED = '#A8222C', DEEP = '#6E1018', GOLD = '#D9AE4E', DARK = '#3A2214', CREAM = '#F4EAD2', BOARD = '#E2C08A';
export const STRING = 'rgba(240,232,212,.78)';
// the stage in a 1080x1920 frame: the backdrop's batten (top) and the line where it meets the floor, the front lip, where puppets stand
export const STAGE = { x0: 70, x1: 1010, top: 210, floor: 1250, lip: 1640, feet: 1330 };

const pathOf = (S, closed = true) => { const p = new Path2D(); S.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };
const scaleOf = g => { const m = g.getTransform(); return Math.hypot(m.a, m.b); };
const bbox = S => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of S) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
// mix two '#rrggbb' colours
export function blend(a, b, k) {
  const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b), u = clamp(k);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join('');
}

// ── wood ──
// a carved, painted part: the colour, grain that belongs to the part (it is drawn in the part's own coordinates, so it turns with it and never
// crawls), now and then a knot, a lacquer shine on the upper left and a shade on the lower right, a dark edge.
export function wood(P, pts, col, { seed = 1, smooth = true, grain = 1, edge = 2.4, n = 6, shine = 1 } = {}) {
  const { g } = P, S = smooth ? spline(pts, true, n) : pts, p = pathOf(S), [x0, y0, x1, y1] = bbox(S), w = x1 - x0, h = y1 - y0;
  g.save(); g.fillStyle = col; g.fill(p); g.clip(p);
  const R = mulberry(seed * 7919 + 3), long = h >= w, N = Math.round((long ? w : h) / 8 * grain) + 2;   // grain runs along the longer side
  g.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    const u = R(), wob = 1.5 + R() * 4, ph = R() * 6.28, f = .02 + R() * .03;
    g.strokeStyle = shade(col, -.16 - R() * .16); g.globalAlpha = .22 + R() * .3; g.lineWidth = .7 + R() * 1.5;
    g.beginPath();
    for (let k = 0; k <= 10; k++) {
      const v = k / 10, x = long ? x0 + u * w + Math.sin((y0 + v * h) * f + ph) * wob : x0 + v * w, y = long ? y0 + v * h : y0 + u * h + Math.sin((x0 + v * w) * f + ph) * wob;
      k ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
  if (grain > 0 && R() < .45 && w > 40 && h > 40) {   // a knot, with the grain rings round it
    const kx = x0 + w * (.3 + R() * .4), ky = y0 + h * (.3 + R() * .4);
    g.strokeStyle = shade(col, -.3); g.globalAlpha = .35;
    for (let r = 3; r < 13; r += 4) { g.lineWidth = 1; g.beginPath(); g.ellipse(kx, ky, r * (long ? .6 : 1.4), r * (long ? 1.4 : .6), 0, 0, 6.283); g.stroke(); }
  }
  g.globalAlpha = 1;
  if (shine) {
    const lg = g.createLinearGradient(x0, y0, x1, y1);
    lg.addColorStop(0, 'rgba(255,248,230,0)'); lg.addColorStop(.2, `rgba(255,248,230,${.34 * shine})`); lg.addColorStop(.34, 'rgba(255,248,230,0)');
    lg.addColorStop(.7, 'rgba(40,20,5,0)'); lg.addColorStop(1, `rgba(40,20,5,${.3 * shine})`);
    g.fillStyle = lg; g.fillRect(x0, y0, w, h);
  }
  g.restore();
  if (edge) { g.strokeStyle = DARK; g.lineWidth = edge; g.lineJoin = 'round'; g.stroke(p); }
  return p;
}
// paint on wood (eyes, cheeks, a pattern): flat colour, no grain
export function paint(P, pts, col, { smooth = true, n = 6, line = 0 } = {}) {
  const { g } = P, p = pathOf(smooth ? spline(pts, true, n) : pts); g.fillStyle = col; g.fill(p);
  if (line) { g.strokeStyle = DARK; g.lineWidth = line; g.stroke(p); }
  return p;
}
// a painted line (brows, a mouth, a seam)
export function stroke(P, pts, col, w = 3, smooth = true) {
  const { g } = P; g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(pathOf(smooth ? spline(pts, false, 6) : pts, false)); g.restore();
}
// a brass pin: the joint every part turns on
export function pin(P, x, y, r = 5) {
  const { g } = P, gr = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r);
  gr.addColorStop(0, '#FFF2C4'); gr.addColorStop(.45, GOLD); gr.addColorStop(1, '#7A5418');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); g.strokeStyle = DARK; g.lineWidth = 1.2; g.stroke();
}
// a part hung on a pin at (x, y), turned by ang (0 = hanging as drawn); f draws it in its own coordinates. The pin goes on top.
export function joint(P, x, y, ang, f, r = 5) {
  const { g } = P; g.save(); g.translate(x, y); g.rotate(ang); f(); g.restore(); if (r) pin(P, x, y, r);
}

// ── strings ──
// a string tied to the part being drawn, at (x, y) in its coordinates; slot −1..1 says where along the control bar it goes (a mirrored
// puppet mirrors its slots, so strings never cross over)
export function hook(P, x, y, slot = 0) {
  if (!P.hooks) return;
  const m = P.g.getTransform(), q = m.transformPoint(new DOMPoint(x, y));
  P.hooks.push([q.x, q.y, slot * Math.sign(m.a * m.d - m.b * m.c)]);
}
// a puppet on its strings: f() draws it, collecting its hooks; then every string runs straight up to the control bar at `bar` (in the
// coordinates in force when rig is called — the stage), which is drawn too, tilted by `tilt`. The valance, drawn later, hides the bar.
export function rig(P, bar, f, { spread = 70, tilt = 0 } = {}) {
  const { g } = P, B = g.getTransform().transformPoint(new DOMPoint(bar[0], bar[1])), k = scaleOf(g);
  const outer = P.hooks; P.hooks = []; f(); const hs = P.hooks; P.hooks = outer;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.lineCap = 'round';
  const end = s => [B.x + Math.cos(tilt) * s * spread * k, B.y + Math.sin(tilt) * s * spread * k];
  g.strokeStyle = STRING; g.lineWidth = Math.max(1, 1.5 * k);
  for (const [x, y, s] of hs) { const [bx, by] = end(s); g.beginPath(); g.moveTo(x, y); g.lineTo(bx, by); g.stroke(); }
  const [ax, ay] = end(-1.2), [cx, cy] = end(1.2), nx = -Math.sin(tilt) * 7 * k, ny = Math.cos(tilt) * 7 * k;
  wood(P, [[ax - nx, ay - ny], [cx - nx, cy - ny], [cx + nx, cy + ny], [ax + nx, ay + ny]], '#8A5A32', { smooth: false, seed: 77, edge: 1.5 * k, grain: .6 });
  g.restore();
}
// the dangle: a puppet hangs from its bar, so it follows the bar late and swings past it. target(t) → [x, y], where the bar would put it.
// Stepped from t0 in fixed steps: the same t gives the same answer on every frame and in every render worker.
export function hang(target, t, { t0 = 0, k = 90, c = 9, dt = 1 / 240 } = {}) {
  let [x, y] = target(t0), vx = 0, vy = 0, s = t0;
  while (s < t - 1e-9) {
    const h = Math.min(dt, t - s), [tx, ty] = target(s);
    vx += (k * (tx - x) - c * vx) * h; vy += (k * (ty - y) - c * vy) * h; x += vx * h; y += vy * h; s += h;
  }
  return { x, y, vx, vy };
}
// the small breathing bob every puppet on strings has, never quite still: [dy px, tilt rad]
export const bob = (t, ph = 0, a = 1) => [Math.sin(t * 2.3 + ph) * 5 * a, Math.sin(t * 1.6 + ph * 1.7) * .025 * a];

// ── the stage ──
const CACHE = new Map();
function cached(key, w, h, draw, R = 1.5) {
  if (CACHE.has(key)) return CACHE.get(key);
  const c = document.createElement('canvas'); c.width = Math.ceil(w * R); c.height = Math.ceil(h * R);
  const x = c.getContext('2d'); x.scale(R, R); draw(x, w, h); CACHE.set(key, c); return c;
}
// the painted cloth: paint(ctx, w, h) paints it once (cached by key); it hangs from the batten in narrow strips so its hem can wave and its
// folds can move with wind 0..1 (a gust). Folds are light and shade bands across the strips.
export function backdrop(P, key, paintFn, { t = 0, wind = 0 } = {}) {
  const { g } = P, { x0, x1, top, floor } = STAGE, w = x1 - x0, h = floor - top + 40, R = 1.5;
  const c = cached('cloth:' + key, w, h, paintFn, R), sw = 6;
  g.fillStyle = NIGHT; g.fillRect(x0 - 40, top - 40, w + 80, h + 80);
  for (let x = 0; x < w; x += sw) {
    const wav = Math.sin(x * .011 - t * 1.1) * (2 + wind * 22) + Math.sin(x * .029 + t * 2.6) * wind * 8;
    g.drawImage(c, x * R, 0, sw * R, h * R, x0 + x, top, sw + .7, h + wav);
    const f = Math.sin(x * Math.PI / 34 + Math.sin(t * .8 + x * .008) * (.25 + wind * 2.4));
    g.fillStyle = f > 0 ? `rgba(255,246,222,${f * .06})` : `rgba(25,12,0,${-f * .1})`; g.fillRect(x0 + x, top, sw + .7, h + wav);
  }
  wood(P, [[x0 - 24, top - 16], [x1 + 24, top - 16], [x1 + 24, top + 10], [x0 - 24, top + 10]], '#7A4A28', { smooth: false, seed: 401 });
}
// the plank floor, the front lip with its gold edge, and the red apron below
export function floor(P) {
  const { g, W, H } = P, { floor: y0, lip } = STAGE;
  const c = cached('floor', W, H - y0, (x, w, h) => {
    const fg = x.createLinearGradient(0, 0, 0, lip - y0); fg.addColorStop(0, '#4A2C18'); fg.addColorStop(1, '#8A5A34');
    x.fillStyle = fg; x.fillRect(0, 0, w, lip - y0);
    const R = mulberry(911); let y = 0, gap = 16;
    while (y < lip - y0) {   // planks run across; nearer planks look wider
      const y2 = Math.min(lip - y0, y + gap);
      for (let k = 0; k < 6; k++) { x.strokeStyle = `rgba(40,20,8,${.15 + R() * .2})`; x.lineWidth = .8 + R(); const yy = y + R() * (y2 - y); x.beginPath(); x.moveTo(0, yy); x.bezierCurveTo(w * .3, yy + (R() - .5) * 4, w * .7, yy + (R() - .5) * 4, w, yy + (R() - .5) * 3); x.stroke(); }
      let jx = R() * 200; while (jx < w) { x.fillStyle = 'rgba(30,14,4,.55)'; x.fillRect(jx, y, 2, y2 - y); jx += 180 + R() * 260; }
      x.fillStyle = 'rgba(25,12,4,.7)'; x.fillRect(0, y2 - 1.5, w, 2.5); x.fillStyle = 'rgba(255,220,170,.12)'; x.fillRect(0, y2 + 1, w, 2);
      y = y2; gap *= 1.24;
    }
    const L = lip - y0;
    x.fillStyle = '#5A3418'; x.fillRect(0, L, w, 34); x.fillStyle = GOLD; x.fillRect(0, L, w, 5); x.fillRect(0, L + 30, w, 3);
    const ag = x.createLinearGradient(0, L + 34, 0, h); ag.addColorStop(0, DEEP); ag.addColorStop(1, '#3A080C');
    x.fillStyle = ag; x.fillRect(0, L + 34, w, h - L - 34);
    for (let fx = 0; fx < w; fx += 48) { const fg2 = x.createLinearGradient(fx, 0, fx + 48, 0); fg2.addColorStop(0, 'rgba(0,0,0,.25)'); fg2.addColorStop(.5, 'rgba(255,200,180,.08)'); fg2.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = fg2; x.fillRect(fx, L + 34, 48, h - L - 34); }
  }, 1);
  g.drawImage(c, 0, y0, W, H - y0);
}
// a pool of warm light on the floor and the dark round it; (x, y) is where the light falls (a puppet's feet), a 0..1 how strong
export function spotlight(P, x, y, { r = 560, a = 1 } = {}) {
  const { g, W, H } = P;
  g.save();
  const dk = g.createRadialGradient(x, y - 420, r * .3, x, y - 420, r * 1.35);
  dk.addColorStop(0, 'rgba(0,0,0,0)'); dk.addColorStop(.6, `rgba(12,6,2,${.1 * a})`); dk.addColorStop(1, `rgba(12,6,2,${.36 * a})`);
  g.fillStyle = dk; g.fillRect(-600, -600, W + 1200, H + 1200);
  g.globalCompositeOperation = 'screen';
  const wl = g.createRadialGradient(x, y - 320, 0, x, y - 320, r * .9); wl.addColorStop(0, `rgba(255,214,150,${.16 * a})`); wl.addColorStop(1, 'rgba(255,214,150,0)');
  g.fillStyle = wl; g.fillRect(x - r, y - 320 - r, 2 * r, 2 * r);
  g.translate(x, y); g.scale(1, .22);
  const pool = g.createRadialGradient(0, 0, 0, 0, 0, r * .55); pool.addColorStop(0, `rgba(255,220,160,${.32 * a})`); pool.addColorStop(1, 'rgba(255,220,160,0)');
  g.fillStyle = pool; g.fillRect(-r, -r, 2 * r, 2 * r);
  g.restore();
}
// a puppet's shadow on the floor under its feet (lifted puppets cast a smaller, fainter one)
export function shadow(P, x, lift = 0, s = 1) {
  const { g } = P, k = clamp(1 - lift / 500), y = STAGE.feet + 4;
  g.save(); g.globalAlpha = .35 * k; g.fillStyle = '#140A04'; g.beginPath(); g.ellipse(x, y, 90 * s * (.6 + .4 * k), 14 * s, 0, 0, 6.283); g.fill(); g.restore();
}

// one half of the red curtain: side −1 left, 1 right; shut 0 (gathered at the side) .. 1 (meeting in the middle); folds bunch up when gathered
function drape(P, side, shut, t, wind) {
  const { g, W } = P, H = STAGE.lip + 10, w = 120 + (W / 2 + 24 - 120) * shut, x0 = side < 0 ? 0 : W - w, edge = side < 0 ? w : W - w;
  const move = Math.sin(shut * Math.PI), pts = [];
  for (let k = 0; k <= 24; k++) { const y = k / 24 * H, sway = (Math.sin(y * .006 + t * 2.2) * (6 * move + wind * 24)) * (y / H); pts.push([edge + sway - side * (y > H - 160 ? 0 : 0), y]); }
  const outer = side < 0 ? 0 : W, S = [[outer, 0], ...pts, [outer, H]], p = pathOf(S);
  g.save(); g.clip(p);
  const lg = g.createLinearGradient(x0, 0, x0 + w, 0), folds = 9;
  for (let i = 0; i <= folds * 4; i++) { const u = i / (folds * 4), c = Math.cos(u * folds * 2 * Math.PI); lg.addColorStop(u, c > 0 ? blend(RED, '#D84A50', c * .35) : blend(RED, '#3E060A', -c * .7)); }
  g.fillStyle = lg; g.fillRect(x0 - 40, 0, w + 80, H);
  g.restore();
  g.strokeStyle = 'rgba(30,4,6,.8)'; g.lineWidth = 2; g.stroke(pathOf(pts, false));
  g.fillStyle = GOLD; for (let x = x0; x < x0 + w; x += 14) g.fillRect(x, H - 30, 4, 26);   // fringe
  g.fillRect(x0, H - 34, w, 6);
}
// the proscenium: the red curtains (shut 0..1), the scalloped valance with its gold trim, swaying a little in a gust (wind 0..1)
export function proscenium(P, { t = 0, wind = 0, shut = 0 } = {}) {
  const { g, W } = P;
  drape(P, -1, shut, t, wind); drape(P, 1, shut, t + 1.3, wind);
  g.fillStyle = NIGHT; g.fillRect(-400, -600, W + 800, 640);
  const sw = 108, n = Math.ceil(W / sw), base = 150;
  for (let i = 0; i < n; i++) {   // swags
    const x = i * sw, dip = 78 + Math.sin(t * 1.7 + i) * wind * 18;
    const S = [[x, 0], [x + sw, 0], [x + sw, base], ...Array.from({ length: 11 }, (_, k) => { const u = 1 - k / 10; return [x + sw * u, base + Math.sin(u * Math.PI) * dip]; })];
    const gr = g.createLinearGradient(0, base - 40, 0, base + dip);
    gr.addColorStop(0, i % 2 ? '#8E1A22' : RED); gr.addColorStop(.7, '#C83A40'); gr.addColorStop(1, DEEP);
    g.fillStyle = gr; g.fill(pathOf(S));
    g.strokeStyle = GOLD; g.lineWidth = 6; g.stroke(pathOf(S.slice(3), false));
    g.fillStyle = GOLD; g.beginPath(); g.moveTo(x + sw - 7, base - 4); g.lineTo(x + sw + 7, base - 4); g.lineTo(x + sw + 4, base + 54); g.lineTo(x + sw - 4, base + 54); g.closePath(); g.fill();   // a tassel
    g.beginPath(); g.arc(x + sw, base - 4, 9, 0, 6.283); g.fill();
  }
  const top = g.createLinearGradient(0, 0, 0, base); top.addColorStop(0, '#5A0C12'); top.addColorStop(1, RED);
  g.fillStyle = top; g.fillRect(-400, -600, W + 800, 600 + base - 20);
  g.fillStyle = GOLD; g.fillRect(-400, base - 24, W + 800, 7); g.fillRect(-400, base - 12, W + 800, 3);
  g.fillStyle = NIGHT; g.fillRect(-800, -600, 800, P.H + 1200); g.fillRect(W, -600, 800, P.H + 1200);   // nothing shows outside the stage
}

// ── words ──
// a wooden signboard for subtitles: light board with seeded grain, a red lacquer frame and two brass nails; the speaker in red.
// Same rules as brush.js P.subtitle: Korean by characters (two lines), a translation (no hangul) by width at about 46px (three lines); throws
// on too many lines, on text too wide even at the smallest size, and (vertical) when the board would reach into the Shorts UI.
export function boardSubtitle(P, text, { who, y } = {}) {
  const { g, W } = P;
  const k = Math.min(W, P.H) / 1080, sb = P.safeBox(), x0 = Math.round(W * .06), x1 = P.vertical ? sb.x1 - 12 * k : W - x0, avail = x1 - x0 - 72 * k;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.font = `700 50px ${P.bodyFont}`;
  const whoW = who ? g.measureText(who).width + 22 : 0, foreign = !/[가-힣]/.test(text);
  const lines = foreign ? wrapWidth(g, text, avail * 50 / (46 * k) - whoW) : wrapLines(text), most = foreign ? 3 : 2;
  const fail = m => { g.restore(); throw new Error(m); };
  if (lines.length > most) fail(`subtitle: more than ${most} lines: ${text}`);
  const widest = Math.max(...lines.map(l => g.measureText(l).width)) + whoW;
  const fs = Math.max(30 * k, Math.min(50 * k, 50 * avail / widest)), lh = fs * 1.35, h = Math.round(Math.max(106 * k, lines.length * lh + 42 * k));
  if (widest * fs / 50 > avail + 1) fail(`subtitle: too wide even at the smallest size; shorten the line or the speaker name: ${text}`);
  const top = y ?? (sb.y1 - h - 40 * k);
  if (P.vertical && (top + h > sb.y1 || top < 0)) fail(`subtitle: outside safe area (y ${Math.round(top)}..${Math.round(top + h)}, safe to ${sb.y1})`);
  g.fillStyle = 'rgba(10,5,2,.45)'; g.beginPath(); g.roundRect(x0 + 6 * k, top + 8 * k, x1 - x0, h, 8 * k); g.fill();
  const S = [[x0, top], [x1, top], [x1, top + h], [x0, top + h]];
  wood(P, S, BOARD, { smooth: false, seed: 1201, edge: 0, grain: .5, shine: .5 });
  g.lineWidth = 7 * k; g.strokeStyle = RED; g.strokeRect(x0 + 3.5 * k, top + 3.5 * k, x1 - x0 - 7 * k, h - 7 * k);
  g.lineWidth = 1.5 * k; g.strokeStyle = GOLD; g.strokeRect(x0 + 10 * k, top + 10 * k, x1 - x0 - 20 * k, h - 20 * k);
  pin(P, x0 + 22 * k, top + h / 2, 6 * k); pin(P, x1 - 22 * k, top + h / 2, 6 * k);
  g.font = `700 ${fs}px ${P.bodyFont}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const total = widest * fs / 50, tx0 = (x0 + x1) / 2 - total / 2;
  lines.forEach((l, i) => {
    const ly = top + h / 2 + (i - (lines.length - 1) / 2) * lh + 2 * k; let tx = tx0;
    if (who && i === 0) { g.fillStyle = DEEP; g.fillText(who, tx, ly); }
    if (who) tx += whoW * fs / 50;
    g.fillStyle = '#2A1A10'; g.fillText(l, tx, ly);
  });
  g.restore();
  return { x0, y0: top, x1, y1: top + h, lines: lines.length, textX1: tx0 + total };
}
// a painted title: gold letters with a deep red edge and a drop shadow; rot and pop (scale) for sound words that burst onto the stage
export function stageTitle(P, text, x, y, size, { fill = '#F6D77E', edge = DEEP, rot = 0, pop = 1 } = {}) {
  const { g } = P;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(pop, pop);
  g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.fillStyle = 'rgba(20,8,4,.55)'; g.fillText(text, size * .05, size * .07);
  g.lineWidth = size * .16; g.strokeStyle = edge; g.strokeText(text, 0, 0);
  g.fillStyle = fill; g.fillText(text, 0, 0);
  const w = g.measureText(text).width; g.restore();
  // screen box of what was drawn: stroke and drop shadow included, turned by rot
  const hw = (w / 2 + size * .13) * pop, hh = size * .7 * pop, c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot));
  const bw = hw * c + hh * s, bh = hw * s + hh * c;
  return { x0: x - bw, y0: y - bh, x1: x + bw, y1: y + bh };
}
