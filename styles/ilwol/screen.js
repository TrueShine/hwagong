// screen.js — ilwol (일월오봉도, the royal screen of the sun, the moon and five peaks) drawing for hwagong: flat, clear mineral pigments
// (석채: malachite green, azurite blue, cinnabar red, shell white) laid on silk inside fine dark outlines, a red lacquer folding-screen frame
// with gold lines and gold fittings, panel seams. The screen is a real object: it unfolds from a zig-zag stack (unfold), and its panels turn
// over one by one to show the next picture on their backs (turn). The silk weave and the pigment grain are seeded and made once per frame
// size, waves and waterfalls move only with t: the same t draws the same picture.
import { spline, subtitleLayout, subtitleText, pathOf, kit } from '../../core/brush.js';
import { mulberry, hash, clamp, lerp, ss } from '../../core/lib.js';

export const LINE = '#12302A', LACQUER = '#4A1410', GOLD = '#D8B060', SILK = '#F2E8CE', HALL = '#140C0A', SEA = '#245488', FOAM = '#F2F6F4';

// ── the surface: silk weave, the age of the silk and the grain of ground mineral pigment, mid-grey based so it is laid on in soft-light ──
const TEX = new Map();
function texture(W, H) {
  const key = `${W}x${H}`; if (TEX.has(key)) return TEX.get(key);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const t = c.getContext('2d'), R = mulberry(3131), a = W * H / (1080 * 1920), m = Math.min(W, H) / 1080;
  t.fillStyle = 'rgb(128,128,128)'; t.fillRect(0, 0, W, H);
  for (let i = 0; i < 60 * a; i++) {   // the silk has aged unevenly
    const x = R() * W, y = R() * H, r = (80 + R() * 260) * m, dark = R() < .65, gr = t.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, dark ? `rgba(70,55,30,${.10 + R() * .10})` : `rgba(200,190,170,${.08 + R() * .08})`); gr.addColorStop(1, 'rgba(128,128,128,0)');
    t.fillStyle = gr; t.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const step = Math.max(2, 3 * m);   // the weave: warp and weft threads, each a little lighter or darker
  for (let y = 0; y < H; y += step) { t.fillStyle = R() < .5 ? `rgba(90,90,90,${.06 + R() * .08})` : `rgba(175,175,175,${.05 + R() * .07})`; t.fillRect(0, y, W, Math.max(1, m)); }
  for (let x = 0; x < W; x += step) { t.fillStyle = R() < .5 ? `rgba(90,90,90,${.05 + R() * .06})` : `rgba(175,175,175,${.04 + R() * .05})`; t.fillRect(x, 0, Math.max(1, m), H); }
  for (let i = 0; i < 14000 * a; i++) {   // the grain of the ground pigment: dark and bright specks
    const s = (.8 + R() * 1.6) * m; t.fillStyle = R() < .55 ? `rgba(40,40,40,${.12 + R() * .25})` : `rgba(230,230,230,${.12 + R() * .3})`; t.fillRect(R() * W, R() * H, s, s);
  }
  TEX.set(key, c); return c;
}
// the silk and the grain over everything drawn so far (one face of the screen)
export function finish(P) { const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .8; g.drawImage(texture(W, H), 0, 0); g.restore(); }

// ── pigment ──
// one flat area of mineral pigment inside a fine dark line. pts: a closed outline (smoothed unless raw); col a colour or a gradient
export function pig(P, pts, col, { raw = false, n = 8, lw = 3, line = LINE, a = 1 } = {}) {
  const { g } = P, p = pathOf(raw ? pts : spline(pts, true, n));
  g.save(); g.globalAlpha *= a; g.fillStyle = col; g.fill(p);
  if (lw > 0) { g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = line; g.stroke(p); }
  g.restore(); return p;
}
// pigment laid in bands from top to bottom (바림): cols spread evenly between y0 and y1
export function layered(P, pts, cols, y0, y1, o = {}) {
  const gr = P.g.createLinearGradient(0, y0, 0, y1); cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c));
  return pig(P, pts, gr, o);
}
// a fine line (세필): open unless closed, smoothed unless smooth is false
export function line(P, pts, w = 2, { col = LINE, closed = false, smooth = true, a = 1 } = {}) {
  const { g } = P; g.save(); g.globalAlpha *= a; g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = col;
  g.stroke(pathOf(smooth ? spline(pts, closed, 8) : pts, closed)); g.restore();
}

// ── the screen's own motifs ──
// one blue-green peak: a tall rounded cone in bands of malachite to azurite, lighter ridge lines stacked inside, moss dots (태점) on them
export function peak(P, cx, top, hw, base, { seed = 1, cols = ['#9AD8B4', '#4FAE90', '#2A7A78', '#1E4E6A'] } = {}) {
  const outline = (tp, w) => spline([[cx - w, base], [cx - w * .64, tp + w * .62], [cx - w * .3, tp + w * .1], [cx, tp], [cx + w * .3, tp + w * .1], [cx + w * .64, tp + w * .62], [cx + w, base]], false, 10);
  layered(P, outline(top, hw).concat([[cx + hw, base + 4], [cx - hw, base + 4]]), cols, top, base, { raw: true });
  const R = mulberry(seed);
  for (let k = 1; k < 5; k++) {
    const S = outline(top + k * hw * .34, hw * (1 - k * .15)).slice(1, -1);
    line(P, S, 2.2, { col: '#D2F0DC', a: .45, smooth: false });
    for (let d = 0; d < 5; d++) { const q = S[Math.floor(R() * S.length)]; pig(P, [[q[0] - 7, q[1]], [q[0], q[1] - 5], [q[0] + 7, q[1]], [q[0], q[1] + 4]], '#163A2E', { raw: true, lw: 0, a: .85 }); }
  }
}
// the five peaks, mirror-symmetric about cx: the tallest in the middle and in front, two pairs stepping down to the sides
export function peaks(P, { cx = 540, base = 1250, top = 600, s = 1 } = {}) {
  [[430, 250, 150], [240, 150, 168], [0, 0, 196]].forEach(([dx, dt, hw], i) => {
    for (const side of dx ? [-1, 1] : [1]) peak(P, cx + side * dx * s, top + dt * s, hw * s, base, { seed: 11 + i * 7 + (side > 0 ? 1 : 0) });
  });
}
// the sun (red) or the moon (white): a flat disc with a darker rim
export function disc(P, x, y, r, kind = 'sun') {
  const [col, rim] = kind === 'sun' ? ['#D8301E', '#7A1A10'] : ['#F4F1E4', '#9A968A'];
  pig(P, Array.from({ length: 48 }, (_, i) => [x + Math.cos(i / 48 * 6.283) * r, y + Math.sin(i / 48 * 6.283) * r]), col, { raw: true, lw: 2.5, line: rim });
}
// a waterfall from y0 to y1 at x: a white sheet, streaks running down with t
export function falls(P, x, y0, y1, w, t = 0) {
  const { g } = P, S = [[x - w / 2, y0], [x + w / 2, y0], [x + w * .65, y1], [x - w * .65, y1]], p = pig(P, S, '#EAF4F0', { raw: true, lw: 2, line: '#5E8E88', a: .92 });
  g.save(); g.clip(p); const L = y1 - y0;
  for (let i = 0; i < 9; i++) { const u = ((i / 9 + t * .35) % 1), y = y0 + u * L, xx = x + (hash(i + 3) - .5) * w * .6 * (1 + u * .3); line(P, [[xx, y - 30], [xx + 1, y + 30]], 2, { col: '#8CBCB8', smooth: false }); }
  g.restore();
}
// a pine with a red trunk and flat umbrella clusters of needles; base at (x, y), dir 1 leans right, -1 left; sway (radians) from wind
export function pine(P, x, y, s = 1, { dir = 1, seed = 1, sway = 0 } = {}) {
  const { g } = P, R = mulberry(seed);
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(sway * .3);
  const T = [[0, 0], [dir * 12, -170], [-dir * 18, -330], [dir * 10, -470], [dir * 30, -560]];
  const trunk = spline(T, false, 8), Wd = i => 30 * (1 - i / trunk.length * .55);
  const L = trunk.map((q, i) => [q[0] - Wd(i) / 2, q[1]]), Rr = trunk.map((q, i) => [q[0] + Wd(i) / 2, q[1]]).reverse();
  pig(P, L.concat(Rr), '#A2402A', { raw: true, lw: 2.5, line: '#3A120A' });
  for (let i = 0; i < 9; i++) { const q = trunk[2 + Math.floor(R() * (trunk.length - 4))]; line(P, [[q[0] - 9, q[1] + 6], [q[0], q[1]], [q[0] + 9, q[1] + 5]], 1.8, { col: '#5A1A10', a: .8 }); }
  const cl = [[0, -560, 92], [dir * 96, -450, 82], [-dir * 70, -380, 74], [dir * 64, -290, 66], [-dir * 40, -220, 54]];
  for (const [dx, dy, r] of cl) {
    const q = trunk[Math.min(trunk.length - 1, Math.round(-dy / 560 * (trunk.length - 1)))];
    line(P, [[q[0], q[1]], [(q[0] + dx) / 2, dy + 10], [dx, dy + 6]], 7, { col: '#7A2A18' });
    g.save(); g.translate(dx, dy); g.rotate(sway * (1 + R()));
    const disc_ = Array.from({ length: 21 }, (_, i) => { const an = Math.PI + i / 20 * Math.PI; return [Math.cos(an) * r, Math.sin(an) * r * .42]; }).concat([[r * .8, r * .14], [-r * .8, r * .14]]);
    pig(P, disc_, '#1F4A2E', { raw: true, lw: 2.2, line: '#0E2A18' });
    for (let k = -4; k <= 4; k++) line(P, [[0, r * .1], [k * r * .22, -r * .34 + Math.abs(k) * r * .03]], 1.6, { col: '#5E9A5E', smooth: false, a: .85 });
    g.restore();
  }
  g.restore();
}
// a hill of earth with a green crown: pts its top edge from left to right, closed down to y1
export function hill(P, pts, y1 = 1500, { top = '#6E9A4E', base = '#4E7A3E', earth = '#B79A5A' } = {}) {
  const S = spline(pts, false, 8).concat([[pts.at(-1)[0], y1], [pts[0][0], y1]]), y0 = Math.min(...pts.map(p => p[1]));
  layered(P, S, [top, base, earth], y0, y1, { raw: true });
  line(P, spline(pts, false, 8).map(([x, y]) => [x, y + 14]), 2, { col: '#C8E0A8', a: .4, smooth: false });
}
// rocks in the blue-green manner (청록): malachite tops, azurite flanks, a few ridge lines; pts the outline
export function rock(P, pts, { seed = 3 } = {}) {
  const ys = pts.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), R = mulberry(seed);
  const p = layered(P, pts, ['#8ACCA8', '#3FA08A', '#24607A'], y0, y1);
  const { g } = P; g.save(); g.clip(p);
  for (let i = 0; i < 7; i++) { const x = lerp(Math.min(...pts.map(q => q[0])), Math.max(...pts.map(q => q[0])), R()), y = y0 + (y1 - y0) * (.15 + R() * .7); line(P, [[x - 40, y + 20], [x - 10, y - 6], [x + 30, y - 10], [x + 50, y + 14]], 2, { col: '#D2F0DC', a: .45 }); }
  g.restore();
}
// a cloud (채운): white lobes with blue-green outlines and a curl at each end
export function cloud(P, x, y, s = 1, { t = 0, seed = 1 } = {}) {
  const { g } = P; g.save(); g.translate(x, y); g.scale(s, s);
  const lobes = [[-110, 10, 46], [-50, -18, 60], [20, -26, 66], [92, -6, 54], [140, 16, 36]];
  lobes.forEach(([cx, cy, r], i) => { const b = Math.sin(t * 1.3 + i + seed) * 3; pig(P, Array.from({ length: 20 }, (_, k) => [cx + Math.cos(k / 20 * 6.283) * r, cy + b + Math.sin(k / 20 * 6.283) * r * .72]), '#F6F8F2', { raw: true, lw: 2.4, line: '#5E9AA0' }); });
  pig(P, [[-150, 24], [170, 24], [150, 40], [-130, 40]], '#F6F8F2', { raw: true, lw: 0 });
  lobes.forEach(([cx, cy, r]) => line(P, Array.from({ length: 14 }, (_, k) => { const an = Math.PI * (.95 + k / 13 * 1.3), rr = r * (.7 - k / 13 * .45); return [cx + Math.cos(an) * rr, cy + Math.sin(an) * rr * .72]; }), 2, { col: '#8CC0C0' }));
  line(P, [[-150, 24], [-186, 4], [-176, -22], [-154, -14]], 2.4, { col: '#5E9AA0' }); line(P, [[170, 24], [206, 8], [198, -16], [178, -10]], 2.4, { col: '#5E9AA0' });
  g.restore();
}
// the sea in scale-shaped waves (비늘 물결): rows of arches with white crests between x0..x1, y0..y1; each row rolls sideways with t,
// one way and the next the other, at a steady speed, and a little foam curls up on some crests. A wave keeps its own seed as it rolls.
// j0: the first row's number, so a band redrawn lower down (over something standing in the sea) matches the rows under it.
export function waves(P, x0, x1, y0, y1, t = 0, { r = 46, speed = 26, j0 = 0 } = {}) {
  const step = r * 1.96;
  pig(P, [[x0, y0 + r * .3], [x1, y0 + r * .3], [x1, y1], [x0, y1]], SEA, { raw: true, lw: 0 });
  for (let j = j0, y = y0; y < y1 + r; j++, y += r * .9) {
    const dir = j % 2 ? -1 : 1, off = t * speed * dir + (j % 2) * step / 2, bob = Math.sin(t * 1.1 + j * .9) * 3;
    for (let i = Math.floor((x0 - off) / step) - 1; i * step + off < x1 + step; i++) {
      const cx = i * step + off, cy = y + bob, arc = rr => Array.from({ length: 17 }, (_, q) => { const an = Math.PI + q / 16 * Math.PI; return [cx + Math.cos(an) * rr, cy + Math.sin(an) * rr * .8]; });
      pig(P, [...arc(r), [cx + r, cy + r * .9], [cx - r, cy + r * .9]], j % 2 ? '#2A5E92' : '#1F5086', { raw: true, lw: 0 });
      line(P, arc(r), 3, { col: FOAM, smooth: false });
      line(P, arc(r * .66), 2, { col: '#BFD8E8', smooth: false, a: .9 });
      line(P, arc(r * .34), 1.6, { col: '#9CC0DC', smooth: false, a: .8 });
      if (hash(i * 31.7 + j * 7.3) > .72) { const fx = cx + (hash(i + j * 5) - .5) * r; line(P, [[fx - 12, cy - r * .74], [fx - 4, cy - r * 1.02], [fx + 10, cy - r * 1.0], [fx + 8, cy - r * .86]], 2.6, { col: FOAM }); }
    }
  }
}

// ── the screen as an object ──
// the hall behind the screen: dark wood, a floor in shadow (seen only while the screen is folded or a panel is turning)
export function hall(P) {
  const { g, W, H } = P, gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#1E1310'); gr.addColorStop(.72, HALL); gr.addColorStop(.74, '#2A1A12'); gr.addColorStop(1, '#0E0806');
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
}
// the frame: a red lacquer border, a lacquer strip down every seam, a gold line round each panel and a finer one inside it, gold plates at
// the corners and the hinges. Screen pixels, full frame.
export function frame(P, { panels = 4 } = {}) {
  const { g, W, H } = P, k = Math.min(W, H) / 1080, b = 40 * k, pw = W / panels, s = 7 * k;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = LACQUER;
  g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b); g.fillRect(0, 0, b, H); g.fillRect(W - b, 0, b, H);
  for (let i = 1; i < panels; i++) g.fillRect(i * pw - s, 0, 2 * s, H);
  g.strokeStyle = 'rgba(255,200,170,.16)'; g.lineWidth = 2 * k; g.strokeRect(b * .35, b * .35, W - b * .7, H - b * .7);   // the lacquer's shine
  for (let i = 0; i < panels; i++) {
    const x0 = i ? i * pw + s : b, x1 = i < panels - 1 ? (i + 1) * pw - s : W - b;
    g.strokeStyle = GOLD; g.lineWidth = 3.5 * k; g.strokeRect(x0, b, x1 - x0, H - 2 * b);
    g.globalAlpha = .7; g.lineWidth = 1.4 * k; g.strokeRect(x0 + 10 * k, b + 10 * k, x1 - x0 - 20 * k, H - 2 * b - 20 * k); g.globalAlpha = 1;
  }
  g.fillStyle = '#0A0403'; for (let i = 1; i < panels; i++) g.fillRect(i * pw - k, 0, 2 * k, H);   // the gap between two panels
  const plate = (x, y, r) => { g.fillStyle = GOLD; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); g.fillStyle = '#8A6A2A'; g.beginPath(); g.arc(x, y, r * .35, 0, 6.283); g.fill(); };
  for (const [x, y] of [[b / 2, b / 2], [W - b / 2, b / 2], [b / 2, H - b / 2], [W - b / 2, H - b / 2]]) plate(x, y, 13 * k);
  for (let i = 1; i < panels; i++) for (const y of [H * .2, H * .8]) { g.fillStyle = GOLD; g.fillRect(i * pw - 11 * k, y - 22 * k, 22 * k, 44 * k); plate(i * pw, y, 5 * k); }
  g.restore();
}
// one face of the screen: the picture f, then the frame and the silk over it
export function face(P, f, { panels = 4 } = {}) {
  const { g } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.restore();
  g.save(); f(); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
  frame(P, { panels }); finish(P);
}
// a face drawn off screen (for unfold and turn): the painter draws on a layer of its own while f runs. Layers live on the painter (kit).
function layer(P, i, f, o) {
  const S = kit(P, 'screen', () => ({ layers: [] }));
  let c = S.layers[i]; if (!c || c.width !== P.W || c.height !== P.H) { c = document.createElement('canvas'); c.width = P.W; c.height = P.H; S.layers[i] = c; }
  const keep = P.g; P.g = c.getContext('2d');
  try { P.g.setTransform(1, 0, 0, 1, 0, 0); P.g.clearRect(0, 0, P.W, P.H); face(P, f, o); } finally { P.g = keep; }
  return c;
}
// one panel of a source face (its slice sx..sx+sw) drawn between two upright edges: screen x xa at depth za, xb at depth zb (depth in px,
// away from the viewer). Strips with a perspective scale; dark 0..1 shades it (a panel turned from the light).
const FOCAL = 2.4;
function panel(P, src, sx, sw, xa, za, xb, zb, dark = 0) {
  const { g, W, H } = P, f = FOCAL * H, pr = (x, z) => { const s = f / (f + z); return [W / 2 + (x - W / 2) * s, s]; }, m = 16, cy = H * .5;
  const A = pr(xa, za), B = pr(xb, zb); if (Math.abs(B[0] - A[0]) < 1) return;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  for (let j = 0; j < m; j++) {
    const u0 = j / m, u1 = (j + 1) / m, a = pr(lerp(xa, xb, u0), lerp(za, zb, u0)), b = pr(lerp(xa, xb, u1), lerp(za, zb, u1)), h = H * (a[1] + b[1]) / 2;
    g.drawImage(src, sx + sw * u0, 0, sw / m, H, a[0], cy - h / 2, b[0] - a[0] + (j < m - 1 ? .8 : 0), h);
  }
  const poly = [[A[0], cy - H * A[1] / 2], [B[0], cy - H * B[1] / 2], [B[0], cy + H * B[1] / 2], [A[0], cy + H * A[1] / 2]];
  if (dark > 0) { g.fillStyle = `rgba(10,4,2,${dark})`; g.fill(pathOf(poly)); }
  g.strokeStyle = 'rgba(10,4,2,.8)'; g.lineWidth = 1.5; g.stroke(pathOf(poly));
  g.restore();
}
// the screen unfolding (k 0 → 1): from a zig-zag stack standing in the hall to the flat screen filling the frame. f draws the picture.
export function unfold(P, k, f, { panels = 4 } = {}) {
  if (k >= 1) return face(P, f, { panels });
  const src = layer(P, 0, f, { panels }), { W } = P, pw = W / panels, th = (1 - ss(k)) * 1.38, c = Math.cos(th), s = Math.sin(th);
  hall(P);
  for (let i = 0; i < panels; i++) {
    const xe = j => W / 2 + (j - panels / 2) * pw * c, ze = j => (j % 2) * pw * s;
    panel(P, src, i * pw, pw, xe(i), ze(i), xe(i + 1), ze(i + 1), (i % 2 ? .5 : .12) * s);
  }
}
// the panels turn over one after another, left to right (k 0 → 1): each shows the picture fa on its front and fb on its back.
// lag: how far behind its left neighbour each panel starts (a share of the whole turn)
export function turn(P, k, fa, fb, { panels = 4, lag = .16 } = {}) {
  if (k <= 0) return face(P, fa, { panels }); if (k >= 1) return face(P, fb, { panels });
  const A = layer(P, 0, fa, { panels }), B = layer(P, 1, fb, { panels }), { W } = P, pw = W / panels, span = 1 - lag * (panels - 1);
  hall(P);
  for (let i = 0; i < panels; i++) {
    const p = ss(clamp((k - i * lag) / span)), ph = Math.PI * p, c = Math.cos(ph), s = Math.sin(ph), xc = (i + .5) * pw, hw = pw / 2;
    if (c >= 0) panel(P, A, i * pw, pw, xc - hw * c, hw * s, xc + hw * c, -hw * s, .55 * s);
    else panel(P, B, i * pw, pw, xc + hw * c, -hw * s, xc - hw * c, hw * s, .55 * s);
  }
}

// ── words ──
// a title in gold leaf on a lacquer edge: the gold is laid from the left (reveal 0..1). Returns the letters' box.
export function screenTitle(P, text, x, y, size, { reveal = 1 } = {}) {
  const { g } = P; if (reveal <= 0) return null;
  g.save(); g.font = `900 ${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const w = g.measureText(text).width, box = { x0: x - w / 2 - size * .1, y0: y - size * .66, x1: x + w / 2 + size * .1, y1: y + size * .66 };
  g.globalAlpha *= ss(clamp(reveal * 4));
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = size * .12; g.shadowOffsetY = size * .04;
  g.lineWidth = size * .16; g.strokeStyle = LACQUER; g.strokeText(text, x, y); g.restore();
  g.lineWidth = size * .05; g.strokeStyle = '#2A0A06'; g.strokeText(text, x, y);
  const lit = clamp(reveal * 1.25 - .1), gr = g.createLinearGradient(0, y - size * .5, 0, y + size * .5);
  gr.addColorStop(0, '#FBEBB0'); gr.addColorStop(.45, '#E2B85A'); gr.addColorStop(.55, '#C8963A'); gr.addColorStop(1, '#8E6420');
  g.save(); g.beginPath(); g.rect(box.x0 - size, y - size * 2, (box.x1 - box.x0 + size) * lit + size, size * 4); g.clip(); g.fillStyle = gr; g.fillText(text, x, y); g.restore();
  if (lit < 1) { g.fillStyle = 'rgba(120,40,20,.9)'; g.save(); g.beginPath(); g.rect(box.x0 - size + (box.x1 - box.x0 + size) * lit + size, y - size * 2, size * 20, size * 4); g.clip(); g.fillText(text, x, y); g.restore(); }
  g.restore(); return box;
}
// subtitle on a silk panel framed like the screen: a red lacquer border, a gold line inside it, gold corner plates; text in dark ink, the
// speaker in lacquer red. Same rules as brush.js P.subtitle: Korean breaks by characters (two lines at most), a translation (no hangul) by
// width at about 46px (three lines at most); throws on too many lines, on text too wide even at the smallest size, and (vertical) when the
// panel would reach into the Shorts UI. Returns the panel, its line count and where the text ends.
export function screenSubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y, inset: 84, minH: 116, padV: 52 }), { g } = P, { x0, x1, top, h, k } = L;   // the shared layout (core/brush.js); only the panel is this style's own
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x0 + 4 * k, top + 6 * k, x1 - x0, h);
  g.fillStyle = LACQUER; g.fillRect(x0, top, x1 - x0, h);
  g.fillStyle = SILK; g.fillRect(x0 + 12 * k, top + 12 * k, x1 - x0 - 24 * k, h - 24 * k);
  g.strokeStyle = GOLD; g.lineWidth = 2.5 * k; g.strokeRect(x0 + 6 * k, top + 6 * k, x1 - x0 - 12 * k, h - 12 * k);
  g.globalAlpha = .6; g.lineWidth = 1.2 * k; g.strokeRect(x0 + 18 * k, top + 18 * k, x1 - x0 - 36 * k, h - 36 * k); g.globalAlpha = 1;
  for (const [cx, cy] of [[x0, top], [x1, top], [x0, top + h], [x1, top + h]]) { g.fillStyle = GOLD; g.beginPath(); g.arc(cx + (cx === x0 ? 6 : -6) * k, cy + (cy === top ? 6 : -6) * k, 9 * k, 0, 6.283); g.fill(); }
  g.restore();
  return subtitleText(P, L, { who, col: '#2A1A10', whoCol: '#9A2A1E' });
}
