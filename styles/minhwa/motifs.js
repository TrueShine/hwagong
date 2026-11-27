// Minhwa motifs drawn with brush.js. Every function takes a Painter first; the same seed always gives the same strokes.
// Characters take a pose: a name from their POSES table or an object of joint values, so a film can blend poses with keyframes.
import { shade, spline, strokePoly, ell } from '../../core/brush.js';

export const PALETTE = {
  paper: '#EADBBB', ink: '#211B15', red: '#C13A2C', dred: '#8E2A20', blue: '#2E5C8A', indigo: '#25385C', yellow: '#E2A63A',
  ochre: '#D08F2C', white: '#F6F0E2', green: '#3F7E5E', dgreen: '#2C5A40', pink: '#E0838A', lpink: '#F2C4BF', brown: '#7A4A2A',
  skin: '#EBCBA2', beige: '#E3C995', grey: '#6E6A66',
};
const C = PALETTE;

const pose = (table, p) => ({ ...table.sit ?? table.stand, ...(typeof p === 'string' ? table[p] : p) });
// blend two joint objects: mix(a, b, t) → a at t=0, b at t=1 (numbers only)
export const mix = (a, b, t) => Object.fromEntries(Object.keys(a).map(k => [k, typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * t : (t < .5 ? a[k] : b[k])]));

export function sun(P, x, y, r, seed = 11) { P.shape(ell(x, y, r, r, 16), C.red, { seed, w: 4, inkCol: C.dred, dir: .2 }); }
export function moon(P, x, y, r, seed = 12) { P.shape(ell(x, y, r, r, 16), C.white, { seed, w: 4, inkCol: C.grey }); }

// lingzhi cloud: rounded lobes with curled spirals and a trailing wisp
export function cloud(P, x, y, s, seed) {
  const { g } = P; g.save(); g.translate(x, y); g.scale(s, s);
  const lobes = [[-70, 0, 42], [-20, -22, 50], [38, -8, 44], [80, 12, 30], [-110, 14, 26]];
  for (const [lx, ly, lr] of lobes) P.shape(ell(lx, ly, lr, lr * .86, 12), C.white, { seed: seed + lx, w: 3.2, tex: false });
  for (const [lx, ly, lr] of lobes) {
    const pts = []; for (let k = 0; k < 9; k++) { const a = -2.2 + k * .55, rr = lr * (.75 - k * .07); pts.push([lx + Math.cos(a) * rr, ly + Math.sin(a) * rr]); }
    P.brush(pts, 4.5, C.ink, { seed: seed + lr, t0: .1, t1: .4 });
  }
  P.brush([[100, 22], [150, 34], [200, 20], [240, 32]], 7, C.ink, { seed: seed + 9, t0: .05, t1: .6, dry: .4 });
  g.restore();
}

// a rounded peak with nested ridge lines
export function peak(P, x, base, w, h, col, seed) {
  const pts = [[x - w, base], [x - w * .62, base - h * .45], [x - w * .2, base - h * .92], [x, base - h], [x + w * .2, base - h * .92], [x + w * .62, base - h * .45], [x + w, base]];
  const S = spline(pts, false, 10); S.push([x + w, base + 40], [x - w, base + 40]);
  P.shape(S, col, { raw: true, seed, w: 5.5, dir: 1.4 });
  for (let k = 1; k <= 3; k++) {
    const f = 1 - k * .22, q = pts.map(([px, py]) => [x + (px - x) * f, base + (py - base) * f + k * 6]);
    P.brush(q.slice(1, -1), 3.2, shade(col, -.35), { seed: seed + k, t0: .2, t1: .2, a: .8 });
  }
}

// a band of blue water with scale pattern from y0 to the bottom; phase (0..1) slides the pattern for motion
export function waves(P, y0, seed, phase = 0) {
  const { g, W, H } = P;
  P.shape([[-20, y0], [W + 20, y0], [W + 20, H + 20], [-20, H + 20]], C.blue, { raw: true, seed, w: 6, dir: 0 });
  g.save(); g.beginPath(); g.rect(0, y0 + 6, W, H); g.clip();
  g.strokeStyle = shade(C.white, -.05); g.lineWidth = 3.2; g.globalAlpha = .75;
  const dx = (phase % 1) * 80;
  for (let r = 0, y = y0 + 40; y < H + 40; r++, y += 34) for (let x = (r % 2) * 40 - 80 + dx; x < W + 80; x += 80) { g.beginPath(); g.arc(x, y, 38, Math.PI, 0); g.stroke(); }
  g.globalAlpha = 1; g.restore();
  const fo = []; for (let x = -20; x <= W + 20; x += 45) fo.push([x, y0 + 4 + Math.sin(x * .03 + seed + phase * 6.283) * 10]);
  P.brush(fo, 12, C.white, { seed, t0: .02, t1: .02, jit: .5, min: .6 });
}

function needles(P, cx, cy, r, ang, seed) {
  const { g } = P, pts = [];
  for (let i = 0; i <= 10; i++) { const a = ang - 1.25 + i * .25, f = i % 2 ? 1 : .9; pts.push([cx + Math.cos(a) * r * f, cy + Math.sin(a) * r * f]); }
  pts.push([cx, cy]);
  P.shape(pts, C.dgreen, { seed, w: 3.5, tex: false });
  g.strokeStyle = shade(C.green, .15); g.lineWidth = 2; g.lineCap = 'round'; g.globalAlpha = .7;
  for (let i = 0; i < 22; i++) { const a = ang - 1.2 + i * 2.4 / 21, f = .82 + ((i * 37) % 13) / 100; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * .15, cy + Math.sin(a) * r * .15); g.lineTo(cx + Math.cos(a) * r * f, cy + Math.sin(a) * r * f); g.stroke(); }
  g.globalAlpha = 1;
}

// pine: trunk (points bottom → top), branches (point lists), needle pads [x, y, r, angle]
export function pine(P, trunk, branches, pads, seed, width = 78) {
  const S = spline(trunk, false, 12), poly = strokePoly(S, width, { t0: .02, t1: .6, jit: .15, seed, min: .3 });
  P.shape(poly, C.brown, { raw: true, seed, w: 5, dir: 1.5 });
  for (let i = 4; i < S.length - 6; i += 4) { // turtle-shell bark: short curved plates across the trunk
    const a = S[i - 1], b = S[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
    const w = width * .3 * (1 - i / S.length), o = ((i * 17) % 7 - 3) / 6 * w;
    P.brush([[S[i][0] + nx * (o - w), S[i][1] + ny * (o - w)], [S[i][0] + nx * o + (b[0] - a[0]) * .3, S[i][1] + ny * o + (b[1] - a[1]) * .3], [S[i][0] + nx * (o + w), S[i][1] + ny * (o + w)]], 3.5, shade(C.brown, -.45), { seed: seed + i, a: .8 });
  }
  for (const b of branches) P.brush(b, 26, C.brown, { seed: seed + b[0][0], t0: .03, t1: .7, dry: .3 });
  for (const [x, y, r, a] of pads) needles(P, x, y, r, a, seed + x);
}

export function peony(P, x, y, s, seed) {
  const { g } = P; g.save(); g.translate(x, y); g.scale(s, s);
  for (const a of [-2.4, -.7, 2.2]) P.shape([[0, 0], [Math.cos(a) * 60, Math.sin(a) * 60 - 20], [Math.cos(a) * 130, Math.sin(a) * 130], [Math.cos(a) * 70, Math.sin(a) * 70 + 20]], C.green, { seed: seed + a * 10, w: 3.5 });
  [[78, C.pink, 7], [56, shade(C.pink, .25), 6], [34, C.lpink, 5]].forEach(([r, col, n], k) => {
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + k * .4; P.shape(ell(Math.cos(a) * r * .45, Math.sin(a) * r * .4 - 10, r * .5, r * .42, 10, a), col, { seed: seed + k * 10 + i, w: 3, inkCol: C.dred }); }
  });
  P.shape(ell(0, -12, 16, 13, 10), C.yellow, { seed: seed + 99, w: 2.5 });
  g.restore();
}

// ── tiger: sitting, facing left (flip faces right). Joints: head (rad), mouth 0..1, tail (rad), blink 0..1, look (-1..1, pupils)
export const TIGER = {
  sit: { head: 0, mouth: .35, tail: 0, blink: 0, look: 0 },
  roar: { head: -.1, mouth: 1, tail: -.25, blink: 0, look: 0 },
  talk: { head: .04, mouth: .55, tail: .1, blink: 0, look: .3 },
  sly: { head: .08, mouth: .2, tail: .2, blink: .45, look: .6 },
};
export function tiger(P, x, y, s, { seed = 100, flip = false, pose: p = 'sit' } = {}) {
  const j = pose(TIGER, p), { g } = P; g.save(); g.translate(x, y); g.scale(flip ? -s : s, s);
  g.save(); g.translate(230, -60); g.rotate(j.tail); g.translate(-230, 60);   // tail swings around its root
  const tail = spline([[230, -60], [320, -100], [345, -220], [300, -330], [330, -420], [385, -440]], false, 12);
  const tp = P.shape(strokePoly(tail, 46, { t0: .02, t1: .25, jit: .1, seed, min: .55 }), C.ochre, { raw: true, seed: seed + 1, w: 4.5 });
  g.save(); g.clip(tp); for (let i = 1; i < 6; i++) { const q = tail[i * 9]; P.brush([[q[0] - 30, q[1] + 6], [q[0], q[1] - 4], [q[0] + 30, q[1] + 8]], 14, C.ink, { seed: seed + 20 + i }); } g.restore();
  g.restore();
  P.shape([[-110, -190], [-55, -190], [-50, -20], [-112, -20]], shade(C.ochre, -.1), { seed: seed + 2, w: 4.5 });   // far front leg
  const body = P.shape([[-175, -10], [-60, -14], [60, -8], [190, -14], [250, -75], [262, -175], [222, -262], [140, -322], [40, -350], [-60, -360], [-140, -340], [-192, -282], [-204, -180], [-192, -90]], C.ochre, { seed: seed + 3, w: 6, dir: 1.2 });
  P.shape([[-205, -290], [-150, -270], [-140, -150], [-160, -70], [-198, -110]], C.white, { seed: seed + 4, ink: false });
  const haunch = P.shape([[110, -20], [250, -40], [272, -150], [212, -255], [100, -240], [66, -130]], C.ochre, { seed: seed + 5, w: 5 });
  g.save(); g.clip(body);
  [[0, -345, 150], [60, -335, 160], [120, -312, 140], [175, -280, 110], [-50, -355, 120]].forEach(([sx, sy, l], i) => P.brush([[sx, sy], [sx - 18, sy + l * .5], [sx + 6, sy + l]], 20, C.ink, { seed: seed + 30 + i, t0: .1, t1: .6, dry: .3 }));
  g.restore();
  g.save(); g.clip(haunch); [[150, -230], [200, -190], [230, -130]].forEach(([sx, sy], i) => P.brush([[sx, sy], [sx - 40, sy + 30], [sx - 60, sy + 80]], 16, C.ink, { seed: seed + 40 + i, t0: .1, t1: .5 })); g.restore();
  const leg = P.shape([[-195, -210], [-128, -210], [-122, -24], [-198, -24]], C.ochre, { seed: seed + 6, w: 5 });
  g.save(); g.clip(leg); for (let i = 0; i < 3; i++) P.brush([[-200, -170 + i * 45], [-160, -160 + i * 45], [-150, -175 + i * 45]], 12, C.ink, { seed: seed + 50 + i }); g.restore();
  P.shape(ell(-160, -12, 52, 22, 12), C.ochre, { seed: seed + 7, w: 4.5 });
  for (const dx of [-30, -8, 14]) P.brush([[-160 + dx, -22], [-160 + dx, -2]], 3.5, C.ink, { seed: seed + dx });
  // head turns around the neck
  g.save(); g.translate(-150, -330); g.rotate(j.head); g.translate(150, 330);
  for (const [ex, sd] of [[-262, 1], [-40, 2]]) { P.shape([[ex - 42, -500], [ex, -578], [ex + 40, -505]], C.ochre, { seed: seed + 60 + sd, w: 5 }); P.shape([[ex - 20, -512], [ex, -552], [ex + 18, -514]], C.white, { seed: seed + 62 + sd, ink: false }); }
  const hp = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), tuft = Math.abs(c) > .72 && sn > -.2 ? (i % 2 ? 1.14 : .98) : 1; hp.push([-150 + c * 170 * tuft, -430 + sn * 140 * tuft]); }
  const head = P.shape(hp, C.ochre, { seed: seed + 8, w: 6.5, n: 6 });
  g.save(); g.clip(head);
  for (const dx of [-26, 0, 26]) P.brush([[-150 + dx, -570], [-150 + dx * 1.3, -520], [-150 + dx * .8, -490]], 13, C.ink, { seed: seed + 70 + dx });
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) P.brush([[-150 + sd * 175, -460 + i * 34], [-150 + sd * 120, -450 + i * 30], [-150 + sd * 95, -460 + i * 28]], 11, C.ink, { seed: seed + 80 + i + sd * 5 });
  g.restore();
  const mo = j.mouth, mh = 6 + 58 * mo;   // mouth opening in px
  P.shape(ell(-150, -362 + mh * .12, 96, 60 + mh * .25, 14), C.white, { seed: seed + 9, w: 3.5 });
  for (const ex of [-206, -94]) {   // big round minhwa eyes
    P.shape(ell(ex, -448, 37, 35, 14), C.white, { seed: seed + ex, w: 5, tex: false });
    const lid = j.blink;
    if (lid < .95) {
      P.shape(ell(ex + 3, -446, 26, 25 * (1 - lid), 12), C.yellow, { seed: seed + ex + 1, ink: false, tex: false });
      g.fillStyle = C.ink; g.beginPath(); g.ellipse(ex + 5 + j.look * 10, -444 + lid * 6, 13, 13 * (1 - lid * .8), 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 9 + j.look * 10, -450 + lid * 6, 4.5, 0, 7); g.fill();
    }
    if (lid > .05) P.shape([[ex - 38, -450], [ex - 20, -484], [ex + 22, -484], [ex + 38, -450], [ex, -450 - 34 * (1 - lid)]], C.ochre, { seed: seed + ex + 5, w: 4, tex: false });
    P.brush([[ex - 40, -488], [ex - 10, -506], [ex + 26, -498], [ex + 40, -484]], 9, C.white, { seed: seed + ex + 3, t0: .1, t1: .5 });
  }
  P.shape([[-172, -404], [-128, -404], [-150, -382]], C.dred, { seed: seed + 10, w: 3.5 });
  P.shape([[-206, -356], [-150, -350 + mh], [-94, -356], [-150, -346]], C.red, { seed: seed + 11, w: 4, tex: false });
  for (const fx of [-180, -120]) P.shape([[fx - 9, -353], [fx + 9, -353], [fx, -327 + mh * .1]], C.white, { seed: seed + fx, w: 2.5, tex: false });
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) P.brush([[-150 + sd * 70, -372 + i * 10], [-150 + sd * 135, -385 + i * 16], [-150 + sd * 185, -392 + i * 24]], 2.8, C.ink, { seed: seed + 90 + i * sd });
  g.restore();
  g.restore();
}

// ── magpie: perched, facing left. Joints: beak 0..1, head (rad), tail (rad), wing 0..1, hop (px up)
export const MAGPIE = {
  sit: { beak: 0, head: 0, tail: 0, wing: 0, hop: 0 },
  talk: { beak: .8, head: -.12, tail: .1, wing: .15, hop: 0 },
  flap: { beak: .3, head: -.05, tail: -.2, wing: 1, hop: 30 },
};
export function magpie(P, x, y, s, { seed = 500, flip = false, pose: p = 'sit' } = {}) {
  const j = pose(MAGPIE, p), { g } = P; g.save(); g.translate(x, y - j.hop * s); g.scale(flip ? -s : s, s);
  g.save(); g.translate(50, -42); g.rotate(j.tail); g.translate(-50, 42);
  P.shape(strokePoly(spline([[50, -42], [130, -10], [215, 34]], false, 8), 34, { t0: .01, t1: .1, jit: .05, seed, min: .7 }), C.indigo, { raw: true, seed, w: 3.5 });
  g.restore();
  P.shape([[-60, -62], [0, -96], [72, -82], [104, -40], [72, 0], [0, 10], [-50, -20]], '#1C1C26', { seed: seed + 1, w: 4 });
  P.shape([[-38, -32], [22, -44], [58, -12], [10, 4], [-30, -6]], C.white, { seed: seed + 2, w: 2.5, tex: false });
  g.save(); g.translate(8, -60); g.rotate(-j.wing * .9); g.translate(-8, 60);
  P.shape([[0, -76], [82, -72], [114, -36], [60, -26], [8, -42]], '#2A4472', { seed: seed + 3, w: 3.5 });
  P.brush([[26, -50], [70, -44]], 7, C.white, { seed: seed + 4 });
  g.restore();
  g.save(); g.translate(-50, -80); g.rotate(j.head); g.translate(50, 80);
  P.shape(ell(-70, -96, 38, 36, 12), '#1C1C26', { seed: seed + 5, w: 4, tex: false });
  const op = j.beak * 14;
  P.shape([[-104, -104], [-150, -98 - op * .3], [-104, -90]], '#3A3A40', { seed: seed + 6, w: 2.5, tex: false });
  P.shape([[-103, -86], [-140, -74 + op], [-101, -78]], '#3A3A40', { seed: seed + 7, w: 2.5, tex: false });
  g.fillStyle = C.white; g.beginPath(); g.arc(-80, -104, 9, 0, 7); g.fill(); g.fillStyle = C.ink; g.beginPath(); g.arc(-82, -104, 5, 0, 7); g.fill();
  g.restore();
  for (const lx of [-10, 20]) P.brush([[lx, 6], [lx - 4, 26 + j.hop]], 4, C.ink, { seed: seed + lx });
  g.restore();
}

// ── grandmother in hanbok, facing right. Joints: arms 0 (down) .. 1 (up, holding a basket on the head), basket 0/1,
//    head (rad), worry 0..1 (brows), step (-1..1, walking phase), cakes 0..6 (rice cakes left in the basket)
export const GRANDMA = {
  stand: { arms: 0, basket: 0, head: 0, worry: 0, step: 0, cakes: 6 },
  carry: { arms: 1, basket: 1, head: 0, worry: .2, step: 0, cakes: 6 },
  afraid: { arms: 1, basket: 1, head: -.1, worry: 1, step: 0, cakes: 6 },
};
export function grandma(P, x, y, s, { seed = 300, pose: p = 'stand' } = {}) {
  const j = pose(GRANDMA, p), { g } = P; g.save(); g.translate(x, y); g.scale(s, s);
  const st = j.step * 14;
  P.shape(ell(-26 - st, 2, 22, 9, 10), C.white, { seed, w: 3 }); P.shape(ell(40 + st, 2, 22, 9, 10), C.white, { seed: seed + 1, w: 3 });
  P.shape([[-76, 0], [84, 0], [66, -110], [40, -196], [-28, -196], [-56, -110]], C.indigo, { seed: seed + 2, w: 5, dir: 1.5 });
  for (const fx of [-30, 6, 42]) P.brush([[fx * .55, -190], [fx * .8, -100], [fx, -8]], 3, shade(C.indigo, -.45), { seed: seed + fx, a: .7 });   // chima folds
  // sleeves: shoulder → elbow → hand, between hanging (arms 0) and holding the basket (arms 1)
  const arm = (sx, side) => {
    const ex = sx + side * (10 + 30 * j.arms), ey = -250 - 60 * j.arms, hx = sx + side * (6 + 44 * j.arms), hy = -200 - 172 * j.arms;
    P.shape(strokePoly(spline([[sx, -272], [ex, ey], [hx, hy]], false, 8), 24, { t0: .01, t1: .05, jit: .05, seed: seed + sx, min: .85 }), C.white, { raw: true, seed: seed + sx, w: 3.5 });
    P.shape(ell(hx, hy + (j.arms > .5 ? -2 : 6), 10, 9, 10), C.skin, { seed: seed + sx + 1, w: 3, tex: false });
  };
  arm(-34, -1);
  P.shape([[-40, -196], [44, -196], [52, -264], [24, -292], [-26, -292], [-48, -264]], C.white, { seed: seed + 5, w: 4.5 });
  P.brush([[0, -290], [14, -262], [30, -246]], 3, C.ink, { seed: seed + 13, a: .8 });   // collar line
  P.brush([[14, -256], [22, -224], [16, -194]], 7, C.red, { seed: seed + 6 }); P.brush([[14, -256], [32, -228]], 6, C.red, { seed: seed + 7 });   // goreum ribbon
  arm(36, 1);
  g.save(); g.translate(6, -300); g.rotate(j.head); g.translate(-6, 300);
  P.shape(ell(6, -322, 33, 34, 14), C.skin, { seed: seed + 8, w: 4, tex: false });
  P.shape([[-28, -330], [-22, -358], [8, -364], [36, -350], [32, -340], [0, -347], [-14, -330]], C.grey, { seed: seed + 9, w: 3.5 });
  P.shape(ell(-30, -326, 14, 13, 10), C.grey, { seed: seed + 10, w: 3 });   // bun
  P.brush([[-38, -326], [-20, -324]], 3, C.yellow, { seed: seed + 14 });     // binyeo hairpin
  g.fillStyle = C.ink; g.beginPath(); g.arc(23, -324, 3.6, 0, 7); g.fill();
  P.brush([[14, -337 - j.worry * 3], [26, -340 + j.worry * 2], [33, -334 + j.worry * 4]], 2.6, C.ink, { seed: seed + 11 });
  g.beginPath(); g.ellipse(27, -305, 3.5 + j.worry * 2, 3 + j.worry * 3, 0, 0, 7); g.fill();
  P.brush([[30, -316], [40, -312], [34, -306]], 2.5, shade(C.skin, -.35), { seed: seed + 15 });   // nose
  g.restore();
  if (j.basket > .5) {
    const by = -386 - 172 * (j.arms - 1);
    for (const [dx, col] of [[-48, C.white], [-18, C.lpink], [12, C.white], [42, '#9DBF8A'], [-32, C.white], [28, C.lpink]].slice(0, Math.round(j.cakes))) P.shape(ell(dx, by - 12 - (Math.abs(dx) < 35 ? 14 : 0), 21, 15, 10), col, { seed: seed + 20 + dx, w: 3, tex: false });
    P.shape([[-90, by - 6], [90, by - 6], [76, by + 22], [-76, by + 22]], '#A9763E', { seed: seed + 12, w: 4.5, dir: 0 });
    for (let i = 0; i < 6; i++) P.brush([[-76 + i * 30, by - 4], [-72 + i * 30, by + 20]], 2.5, C.ink, { seed: seed + 30 + i, a: .7 });
  }
  g.restore();
}

// ── child in hanbok, facing right. girl: red chima, yellow jeogori, braid with a red daenggi; boy: grey baji, white jeogori.
//    Joints: arms 0 (down) .. 1 (raised), head (rad), mouth 0..1, kneel 0..1
export const CHILD = {
  stand: { arms: 0, head: 0, mouth: 0, kneel: 0 },
  pray: { arms: .55, head: -.15, mouth: .6, kneel: .6 },
  reach: { arms: 1, head: -.25, mouth: .2, kneel: 0 },
};
export function child(P, x, y, s, { seed = 700, girl = true, pose: p = 'stand' } = {}) {
  const j = pose(CHILD, p), { g } = P; g.save(); g.translate(x, y); g.scale(s, s);
  const k = j.kneel * 40;
  if (girl) P.shape([[-48, 0], [52, 0], [36, -90 + k * .4], [20, -130 + k], [-18, -130 + k], [-34, -90 + k * .4]], C.red, { seed, w: 4.5, dir: 1.5 });
  else { P.shape([[-36, 0], [-4, 0], [-2, -120 + k], [-30, -120 + k]], '#8C8A86', { seed, w: 4 }); P.shape([[6, 0], [38, 0], [30, -120 + k], [2, -120 + k]], '#8C8A86', { seed: seed + 1, w: 4 }); }
  const top = -128 + k;
  for (const side of [-1, 1]) {
    const sx = side * 22, hx = sx + side * (10 + 24 * j.arms), hy = top + 40 - 110 * j.arms;
    P.shape(strokePoly(spline([[sx, top - 40], [sx + side * (8 + 16 * j.arms), top - 10 - 40 * j.arms], [hx, hy]], false, 8), 18, { t0: .01, t1: .05, jit: .05, seed: seed + side, min: .85 }), girl ? C.yellow : C.white, { raw: true, seed: seed + side + 3, w: 3 });
    P.shape(ell(hx, hy, 7, 7, 8), C.skin, { seed: seed + side + 5, w: 2.5, tex: false });
  }
  P.shape([[-26, top], [28, top], [32, top - 46], [14, top - 62], [-14, top - 62], [-30, top - 46]], girl ? C.yellow : C.white, { seed: seed + 6, w: 4 });
  P.brush([[6, top - 50], [12, top - 30], [8, top - 6]], 5, girl ? C.red : C.blue, { seed: seed + 7 });
  g.save(); g.translate(0, top - 66); g.rotate(j.head); g.translate(0, -(top - 66));
  P.shape(ell(4, top - 92, 27, 28, 14), C.skin, { seed: seed + 8, w: 3.5, tex: false });
  P.shape([[-24, top - 96], [-20, top - 120], [10, top - 126], [32, top - 108], [26, top - 100], [-2, top - 110], [-12, top - 94]], C.ink, { seed: seed + 9, w: 3 });
  if (girl) { P.brush([[-22, top - 100], [-34, top - 70], [-30, top - 40]], 9, C.ink, { seed: seed + 10 }); P.brush([[-32, top - 44], [-26, top - 30]], 7, C.red, { seed: seed + 11 }); }
  else P.shape(ell(-4, top - 128, 10, 9, 8), C.ink, { seed: seed + 12, w: 2.5 });
  g.fillStyle = C.ink; g.beginPath(); g.arc(18, top - 94, 3, 0, 7); g.fill();
  g.beginPath(); g.ellipse(20, top - 78, 3 + j.mouth * 2, 1.5 + j.mouth * 4, 0, 0, 7); g.fill();
  g.fillStyle = shade(C.red, .45); g.globalAlpha = .45; g.beginPath(); g.arc(10, top - 84, 6, 0, 7); g.fill(); g.globalAlpha = 1;
  g.restore();
  g.restore();
}

// ── thatched house (choga), front view, base centre at (x, y). door: 0 closed .. 1 torn paper (a paw came through)
export function house(P, x, y, s, { seed = 800, door = 0, night = false } = {}) {
  const { g } = P; g.save(); g.translate(x, y); g.scale(s, s);
  P.shape([[-250, 0], [250, 0], [240, -40], [-240, -40]], shade(C.beige, -.15), { seed, w: 4.5, dir: 0 });          // stone base
  P.shape([[-210, -40], [210, -40], [210, -230], [-210, -230]], night ? shade(C.white, -.25) : C.white, { seed: seed + 1, w: 4.5 });
  for (const px of [-210, -70, 70, 210]) P.shape([[px - 12, -40], [px + 12, -40], [px + 12, -232], [px - 12, -232]], C.brown, { seed: seed + px, w: 3.5 });
  // paper door with lattice
  const dl = -55, dr = 55, dt = -205, db = -55;
  P.shape([[dl, db], [dr, db], [dr, dt], [dl, dt]], night ? '#F3E3A8' : '#F4EAD2', { seed: seed + 2, w: 4, tex: false });
  g.strokeStyle = C.brown; g.lineWidth = 3;
  for (let i = 1; i < 4; i++) { const xx = dl + (dr - dl) * i / 4; g.beginPath(); g.moveTo(xx, dt); g.lineTo(xx, db); g.stroke(); }
  for (let i = 1; i < 5; i++) { const yy = dt + (db - dt) * i / 5; g.beginPath(); g.moveTo(dl, yy); g.lineTo(dr, yy); g.stroke(); }
  if (door > 0) P.shape(ell(10, -120, 26 * door, 22 * door, 10), C.ink, { seed: seed + 3, w: 3, inkCol: C.ink, tex: false });
  // thatched roof: a soft mound with straw lines and a rope net
  const roof = P.shape([[-300, -210], [-250, -300], [-120, -350], [0, -362], [120, -350], [250, -300], [300, -210], [0, -228]], '#C9A86A', { seed: seed + 4, w: 5.5, dir: 1.2 });
  g.save(); g.clip(roof);
  for (let i = 0; i < 9; i++) P.brush([[-300 + i * 75, -372], [-280 + i * 72, -280], [-270 + i * 68, -200]], 3, shade('#C9A86A', -.4), { seed: seed + 20 + i, a: .7 });
  for (let i = 0; i < 4; i++) P.brush([[-300, -250 - i * 28], [0, -270 - i * 30], [300, -250 - i * 28]], 2.5, shade('#C9A86A', -.4), { seed: seed + 40 + i, a: .7 });
  g.restore();
  g.restore();
}

// ── a rope hanging from the sky to (x, y). gold: new rope; else an old frayed one. reveal 0..1 lowers it, snap 0..1 breaks it
export function rope(P, x, y, { seed = 900, gold = true, reveal = 1, snap = 0, sway = 0 } = {}) {
  const pts = []; for (let i = 0; i <= 8; i++) pts.push([x + Math.sin(i * .7 + sway) * 6 * (i / 8), -40 + (y + 40) * i / 8]);
  const col = gold ? C.yellow : C.brown, w = gold ? 14 : 11;
  if (snap <= 0) { P.brush(pts, w, col, { seed, t0: .01, t1: .03, jit: .1, min: .7, reveal });
    for (let i = 1; i < 8 * reveal; i++) P.brush([[pts[i][0] - 6, pts[i][1] - 6], [pts[i][0] + 6, pts[i][1] + 6]], 2.2, shade(col, -.45), { seed: seed + i }); return; }
  const cut = 5; // breaks between the 5th and 6th segment; the lower part falls
  P.brush(pts.slice(0, cut + 1), w, col, { seed, t0: .01, t1: .2, jit: .1, min: .5 });
  const fall = snap * snap * 900;
  P.brush(pts.slice(cut).map(([a, b]) => [a + snap * 30, b + fall]), w, col, { seed: seed + 1, t0: .2, t1: .03, jit: .1, min: .5 });
}
