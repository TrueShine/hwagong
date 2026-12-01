// 발묵 motifs: everything is ink spreading on wet paper (wash.js) — a pool, distant hills, a few houses, storm clouds, the cintamani pearl,
// and the great serpent (이무기) that becomes a dragon: its body is a run of blooms along one long spine, and it gets its horns, whiskers
// and claws only at the end, as crisp dry-brush accents. All designs are original. World coordinates are for a 1080x1920 sheet; the sky goes
// on above it (y < 0).
import { spline, ell } from '../../core/brush.js';
import { mulberry, hash, clamp, lerp } from '../../core/lib.js';
import { drawSample } from '../../core/sample-scene.js';
import { PAPER, DAMP, INK, SEAL, PEARL, bloom, blot, front, ribbon, damp, lift, accent, dot, spreadOn } from './wash.js';

export const PALETTE = {
  paper: PAPER, damp: DAMP, ink: INK, jet: '#0C0B0A', dark: '#3A3631', mid: '#6E685F', pale: '#A39C90', mist: '#CCC5B7', seal: SEAL, pearl: PEARL,
};

// ── the pool ──
export const POOL = { x: 520, y: 1060, rx: 320, ry: 170 };
export const poolShape = () => front(POOL.x, POOL.y, POOL.rx, .06, 11, { n: 72, sq: POOL.ry / POOL.rx });
// the water: the wet area (damp first), then a mid-grey wash spreading out from where the drop fell to the pool's edge (k 0..1)
export function pool(P, k = 1, { dry = 1, wet = 1 } = {}) {
  const S = poolShape();
  damp(P, S, wet);
  const R = mulberry(5), drops = [[POOL.x, POOL.y, POOL.rx * 1.05, k, POOL.ry / POOL.rx]];
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + R(), d = .45 + R() * .2; drops.push([POOL.x + Math.cos(a) * POOL.rx * d, POOL.y + Math.sin(a) * POOL.ry * d, POOL.rx * (.45 + R() * .2), clamp((k - .25 - d * .3) / .5), .6]); }
  bloom(P, drops, { region: S, tone: .55, rough: .18, tide: .7, dry, seed: 21 });
}
// the years drying round the pool: n (0..10, fractional) tide rings, one after another outward, each a faint ring of stain
export function rings(P, n) {
  if (n <= 0) return;
  const { g } = P, sq = POOL.ry / POOL.rx, m = g.getTransform(), sc = Math.hypot(m.a, m.b);
  g.save(); g.strokeStyle = INK; g.fillStyle = INK; g.lineJoin = 'round';
  for (let i = 0; i < Math.ceil(n); i++) {
    const a = clamp(n - i), S = front(POOL.x, POOL.y, POOL.rx * (1.07 + i * .06 + (i % 3) * .012) * (1 - .02 * (1 - a)), .07, 40 + i, { n: 72, sq });
    const p = new Path2D(); S.forEach((q, j) => j ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath();
    g.filter = `blur(${3 * sc}px)`; g.globalAlpha = .025 * a; g.fill(p);
    const R = mulberry(60 + i); g.setLineDash([200 + R() * 500, 20 + R() * 90, 80 + R() * 300, 10 + R() * 40]); g.lineDashOffset = R() * 600;   // a tide line dries unevenly: broken
    g.filter = `blur(${.7 * sc}px)`; g.globalAlpha = .3 * a * (1 - i * .05); g.lineWidth = 1.6; g.stroke(p); g.setLineDash([]);
  }
  g.restore();
}

// ── land ──
const FAR = [[-160, 905], [40, 812], [230, 846], [400, 776], [590, 852], [790, 792], [990, 858], [1240, 812], [1240, 1400], [-160, 1400]];   // open at the bottom:
const NEAR = [[-160, 965], [30, 868], [190, 878], [340, 925], [470, 1010], [-160, 1400]];                                                      // the wash fades into mist
// distant hills behind the pool: a pale wash spread along each ridge, the near hill (where the houses are) darker (k 0..1)
export function hills(P, k = 1) {
  spreadOn(P, k, () => {
    for (const [pts, tone, sd] of [[FAR, .26, 3], [NEAR, .42, 4]]) {
      const ridge = pts.slice(0, -2), S = spline(ridge, false, 8).concat(pts.slice(-2));
      bloom(P, ridge.map(([x, y]) => [x, y + 40, 150, 1, .55]).concat(ridge.map(([x, y]) => [x, y + 120, 130, 1, .5])), { region: S, tone, rough: .25, tide: .3, seed: sd });
    }
  });
}
export const HOUSES = [[92, 904], [196, 896], [300, 918]];
// a few houses on the near hill: pale walls, dark roofs with one crisp ridge line, windows left bare where a lamp is lit.
// lit 1 → 0: the windows go dark one after another (the ink spreads into them)
export function village(P, { lit = 1, k = 1 } = {}) {
  spreadOn(P, k, () => HOUSES.forEach(([x, y], i) => {
    const s = 1 - i * .06, wall = [[x - 34 * s, y - 38 * s], [x + 34 * s, y - 38 * s], [x + 34 * s, y], [x - 34 * s, y]];
    const roof = [[x - 50 * s, y - 34 * s], [x - 22 * s, y - 64 * s], [x + 24 * s, y - 64 * s], [x + 52 * s, y - 34 * s]];
    bloom(P, [[x, y - 18 * s, 44 * s, 1, .6]], { region: wall, tone: .3, rough: .2, tide: .5, seed: 70 + i, hair: .5 });
    bloom(P, [[x - 14 * s, y - 50 * s, 36 * s], [x + 18 * s, y - 48 * s, 36 * s]], { region: roof, tone: .95, rough: .25, tide: .6, seed: 80 + i });
    accent(P, [[x - 54 * s, y - 33 * s], [x - 20 * s, y - 64 * s], [x + 26 * s, y - 65 * s], [x + 56 * s, y - 31 * s]], 5 * s, 1, { seed: 90 + i, dry: .55, smooth: false });
    const win = [[x - 11 * s, y - 28 * s], [x + 11 * s, y - 28 * s], [x + 11 * s, y - 11 * s], [x - 11 * s, y - 11 * s]], on = clamp(lit * 3 - i);
    lift(P, win, 1, { blur: 1.5, col: '#F7EBC4' });
    if (on < 1) bloom(P, [[x, y - 19 * s, 15 * s, 1 - on]], { region: win, tone: 1.1, rough: .3, tide: .3, seed: 95 + i, hair: 0, mottle: .5 });
  }));
}

// ── the sky ──
const CLOUDS = (() => { const R = mulberry(808); return Array.from({ length: 12 }, (_, i) => { const y = -1250 + i / 12 * 1780 + R() * 90, s = 160 + R() * 200; return { x: (i % 2 ? 620 : -80) + R() * 560, y, s, tone: .42 + R() * .4, lobes: Array.from({ length: 2 + (i % 3) }, (_, j) => [(j - 1) * s * (.7 + R() * .6), (R() - .5) * .5 * s, s * (.4 + R() * .65)]) }; }); })();
// storm clouds blooming in from the top (k 0..1: the higher ones first), over a pale wash that darkens the whole sky; t drifts them slowly
export function clouds(P, k, { t = 0, dry = 1 } = {}) {
  if (k <= 0) return;
  const R = mulberry(31), sky = [];
  for (const y of [-1150, -650, -150, 330]) for (const x of [-40, 540, 1120]) sky.push([x + (R() - .5) * 120, y, 460 + R() * 80, clamp((k - (y + 1300) / 1900 * .6) / .35), .8]);
  bloom(P, sky, { edge: 'soft', tone: .38, rough: .3, tide: .25, dry, hair: 0, seed: 7 });
  CLOUDS.forEach((c, i) => {
    const u = clamp((k - (c.y + 1300) / 1900 * .65) / .3), dx = Math.sin(t * .15 + i) * 8 + t * 4;
    if (u > 0) bloom(P, c.lobes.map(([x, y, r], j) => [c.x + x + dx, c.y + y, r, clamp(u * 1.3 - j * .1), .45 + j * .05]), { edge: 'soft', tone: c.tone, rough: .38, tide: .35, dry, seed: 200 + i, hair: .6, halo: 1.6 });
  });
}
// lightning: a jagged line of paper lifted out of the clouds, with a soft glow; a 0..1
export function lightning(P, pts, a) {
  if (a <= 0) return;
  lift(P, ribbon(pts, u => 26 * (1 - u * .6)), a * .45, { blur: 16 });
  lift(P, ribbon(pts, u => 9 * (1 - u * .7)), a, { blur: 1.2, col: '#FBF7EC' });
}
// the cintamani pearl (여의주): a disc of bare paper with a warm glow round it, a thin ink rim and flame-like flicks above (k 0..1 as it appears)
export function pearl(P, x, y, r, { k = 1, t = 0 } = {}) {
  if (k <= 0) return;
  const { g } = P, gl = .75 + .25 * Math.sin(t * 3), rg = g.createRadialGradient(x, y, r * .8, x, y, r * 3.2), z = .7 + .3 * k;
  rg.addColorStop(0, `rgba(216,178,94,${.55 * k * gl})`); rg.addColorStop(1, 'rgba(216,178,94,0)');
  g.save(); g.fillStyle = rg; g.beginPath(); g.arc(x, y, r * 3.2, 0, 6.283); g.fill(); g.restore();
  lift(P, ell(x, y, r * z, r * z, 28), k, { blur: 1.2, col: '#FBF4E0' });
  blot(P, x + r * .3, y + r * .35, r * .55, k, { tone: .14, hair: 0, halo: 0, tide: 0, mottle: .3, seed: 5 });
  g.save(); g.globalAlpha *= .55 * k; g.strokeStyle = INK; g.lineWidth = Math.max(1.2, r * .05); g.beginPath(); g.arc(x, y, r * z, 0, 6.283); g.stroke(); g.restore();
  for (let i = 0; i < 3; i++) { const a = -2.1 + i * .6; accent(P, [[x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05], [x + Math.cos(a + .25) * r * 1.55, y + Math.sin(a + .25) * r * 1.5], [x + Math.cos(a + .05) * r * 1.95, y + Math.sin(a + .05) * r * 2.0]], r * .16, k, { seed: 300 + i, dry: .6, tone: .75 }); }
}

// ── the serpent ──
// one long spine: the coil lying in the pool (tail at the middle, head at the upper right), then the way up through the sky. The body is the
// stretch [h - BODY, h] of it, h the head's place along the spine in world units; as h grows the coil unwinds and the body climbs.
const COIL = (() => { const t1 = -.55, t0 = t1 + 1.15 * 6.2832; return Array.from({ length: 48 }, (_, i) => { const u = i / 47, th = lerp(t0, t1, u), r = lerp(.18, .8, u); return [POOL.x + Math.cos(th) * POOL.rx * r, POOL.y + Math.sin(th) * POOL.ry * r]; }); })();
const UP = [[700, 880], [610, 760], [560, 610], [630, 450], [720, 300], [650, 140], [500, 20], [430, -150], [520, -320], [640, -470], [610, -640], [500, -770]];
const SPINE = spline(COIL.concat(UP), false, 6), LEN = [0];
for (let i = 1; i < SPINE.length; i++) LEN.push(LEN[i - 1] + Math.hypot(SPINE[i][0] - SPINE[i - 1][0], SPINE[i][1] - SPINE[i - 1][1]));
export const W0 = 66, BODY = LEN[(COIL.length - 1) * 6], TOP = LEN[LEN.length - 1];
// the point and the direction of travel at s along the spine
export function along(s) {
  s = clamp(s, 0, TOP); let i = 1; while (i < LEN.length - 1 && LEN[i] < s) i++;
  const a = SPINE[i - 1], b = SPINE[i], u = (s - LEN[i - 1]) / (LEN[i] - LEN[i - 1] || 1), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, tx: (b[0] - a[0]) / d, ty: (b[1] - a[1]) / d };
}
const span = (a, b) => { const out = [along(a)]; for (let i = 0; i < SPINE.length; i++) if (LEN[i] > a && LEN[i] < b) out.push({ x: SPINE[i][0], y: SPINE[i][1] }); out.push(along(b)); return out.map(p => [p.x, p.y]); };
const width = u => W0 * (.14 + .86 * Math.sin(Math.min(1, u * 1.35) * Math.PI / 2)) * (u > .93 ? 1 - (u - .93) * 3 : 1);
// head-local coordinates (x along the way it travels, y across: negative is the side its horns grow on) to world
const frame = h => { const p = along(h); return (lx, ly) => [p.x + p.tx * lx * W0 + p.ty * ly * W0, p.y + p.ty * lx * W0 - p.tx * ly * W0]; };
const HEAD = spline([[-.55, -.42], [.3, -.55], [.95, -.32], [1.28, 0], [.95, .3], [.3, .48], [-.55, .4]], true, 6);
// the pearl's place in the mouth at head position h
export const mouth = h => frame(h)(1.75, .05);

// the serpent at head position h. open (0..1): the ink running along the body from the tail to the head (first shot); eye (0..1: shut →
// open); dragon (0..1): its horns, mane, whiskers, claws, fin and scales flicked on one after another with a dry brush; dry: tide lines;
// wet: the water brushed in just ahead of the head
export function serpent(P, h = BODY, { open = 1, eye = 1, dragon = 0, dry = 1, wet = 0 } = {}) {
  const t0 = Math.max(0, h - BODY), S = span(t0, h), f = frame(h), dir = along(h), ang = Math.atan2(dir.ty, dir.tx);
  const reach = s => clamp((h - s) / (W0 * 2.2) + .25), flow = s => open >= 1 ? 1 : clamp((open * 1.35 - (s - t0) / (h - t0 || 1)) / .35);
  if (t0 > 0) {   // the wake: where the body has been, a pale stain drying behind it
    const wake = []; for (let s = 0; s < t0; s += W0 * .9) { const p = along(s); wake.push([p.x, p.y, W0 * .55, 1, 1, 0, .22 * clamp(1 - (t0 - s) / 2600)]); }
    bloom(P, wake, { edge: 'soft', tone: .9, rough: .3, tide: .4, hair: 0, seed: 400 });
  }
  if (wet > 0 && h < TOP) damp(P, ribbon(span(h, Math.min(TOP, h + W0 * 1.6)), u => W0 * (1.1 - u * .6)), wet * .6);
  const drops = [];
  for (let s = t0; s <= h; s += W0 * .5) { const p = along(s), u = (s - t0) / (h - t0 || 1); drops.push([p.x, p.y, Math.max(W0 * .32, width(u) * .8), Math.min(reach(s), flow(s)), 1, 0, .75 + .45 * hash(Math.round(s / W0 * 2))]); }
  const hp = f(.4, 0); drops.push([hp[0], hp[1], W0 * .95, Math.min(reach(h - W0 * .2), flow(h)), .8, ang]);
  bloom(P, drops.map(d => [d[0], d[1], d[2] * 1.7, d[3] * .9, d[4], d[5]]), { edge: 'soft', tone: .32, rough: .4, tide: .35, dry, seed: 520, halo: 1.5 });   // the ink feathering out past the body
  bloom(P, drops, { region: [ribbon(S, width), HEAD.map(([x, y]) => f(x, y))], tone: 1.1, rough: .34, tide: .45, dry, seed: 500, mottle: 1.4 });
  const [ex, ey] = f(.62, -.2), op = Math.min(eye, flow(h));
  if (op > 0) { dot(P, ex, ey, W0 * .11, 1, { open: op, rot: ang, seed: 7 }); lift(P, ell(ex + W0 * .03, ey - W0 * .03, W0 * .035, W0 * .035 * op, 8), op, { blur: .3 }); }
  if (dragon > 0) spreadOn(P, dragon, () => dragonParts(P, h, f), { over: 3 });
}
// the dry-brush accents that make the serpent a dragon, in the order they are flicked on
function dragonParts(P, h, f) {
  const A = (pts, w, o = {}) => accent(P, pts.map(([x, y]) => f(x * 1.3, y * 1.3)), W0 * w * 1.25, 1, o);
  A([[.25, -.42], [-.1, -.78], [-.55, -1.0], [-.95, -.95]], .15, { seed: 1, dry: .5 });   // horns
  A([[-.3, -.86], [-.32, -1.22]], .09, { seed: 2, dry: .4 });
  A([[.08, -.3], [-.28, -.62], [-.75, -.72]], .12, { seed: 3, dry: .55 });
  A([[.34, -.36], [.6, -.43], [.82, -.33]], .1, { seed: 4, dry: .3 });   // brow
  A([[-.15, -.45], [-.8, -.75], [-1.5, -.6], [-2.05, -.82]], .13, { seed: 5, dry: .7 });   // mane
  A([[-.3, -.15], [-1.0, -.32], [-1.75, -.12]], .11, { seed: 6, dry: .7 });
  A([[1.15, -.08], [1.6, -.35], [2.0, -.2], [2.45, -.55]], .055, { seed: 7, dry: .65, t1: .6 });   // whiskers
  A([[1.1, .14], [1.55, .45], [1.9, .36], [2.35, .74]], .055, { seed: 8, dry: .65, t1: .6 });
  A([[1.2, .06], [.85, .2], [.45, .22]], .07, { seed: 9, dry: .2 });   // mouth
  const t0 = Math.max(0, h - BODY), at = u => along(t0 + (h - t0) * u);
  [[.8, 1], [.72, -1], [.36, 1], [.28, -1]].forEach(([u, side], i) => {   // four legs, each ending in three claws
    const p = at(u), nx = p.ty * side, ny = -p.tx * side, w = width(u) / 2, b = [p.x + nx * w * .5, p.y + ny * w * .5];
    const knee = [b[0] + nx * W0 * .75 - p.tx * W0 * .45, b[1] + ny * W0 * .75 - p.ty * W0 * .45], foot = [knee[0] + nx * W0 * .4 + p.tx * W0 * .55, knee[1] + ny * W0 * .4 + p.ty * W0 * .55];
    accent(P, [[p.x, p.y], b, knee], W0 * .42, 1, { seed: 20 + i, dry: .45, t0: .05, t1: .4 });   // the thigh, thick from the body
    accent(P, [knee, foot], W0 * .2, 1, { seed: 24 + i, dry: .5, t0: .2, t1: .3 });
    for (let c = -1; c <= 1; c++) { const a = Math.atan2(foot[1] - knee[1], foot[0] - knee[0]) + c * .6; accent(P, [foot, [foot[0] + Math.cos(a) * W0 * .38, foot[1] + Math.sin(a) * W0 * .38], [foot[0] + Math.cos(a + .6) * W0 * .55, foot[1] + Math.sin(a + .6) * W0 * .55]], W0 * .1, 1, { seed: 30 + i * 3 + c, dry: .3, t0: .2, t1: .7 }); }
  });
  for (let u = .1; u < .9; u += .055) {   // the fin along the back
    const p = at(u), w = width(u) / 2, b = [p.x + p.ty * w * .9, p.y - p.tx * w * .9];
    accent(P, [b, [b[0] + p.ty * W0 * .28 - p.tx * W0 * .22, b[1] - p.tx * W0 * .28 - p.ty * W0 * .22]], W0 * .09, 1, { seed: 60 + u * 100, dry: .4, t0: .15, t1: .8 });
  }
  for (let u = .12; u < .92; u += .045) {   // scales: small arcs across the body
    const p = at(u), w = width(u) / 2 * .55;
    accent(P, [[p.x + p.ty * w, p.y - p.tx * w], [p.x + p.tx * W0 * .14, p.y + p.ty * W0 * .14], [p.x - p.ty * w, p.y + p.tx * w]], W0 * .045, 1, { seed: 100 + u * 100, dry: .6, tone: .7, t0: .2, t1: .4 });
  }
}

// the shared sample scene (core/sample-scene.js) in splashed ink, for comparing styles side by side
const box = S => { const xs = S.map(q => q[0]), ys = S.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }; };
export function sample(P) {
  drawSample(P, {
    sky: () => { const R = mulberry(3); bloom(P, Array.from({ length: 8 }, () => [R() * 1080, 300 + R() * 700, 260 + R() * 160, 1, .5]), { edge: 'soft', tone: .3, hair: 0, seed: 1 }); },
    moon: S => lift(P, S, 1, { blur: 10 }),
    mountain: (S, ridge) => { bloom(P, ridge.map(([x, y]) => [x, y + 90, 200, 1, .7]), { region: S, tone: .6, seed: 2 }); accent(P, ridge.slice(1, 5), 9, 1, { seed: 3, dry: .7 }); },
    hill: (S, ridge) => bloom(P, ridge.map(([x, y]) => [x, y + 60, 150, 1, .6]), { region: S, tone: .35, seed: 4 }),
    ground: () => {},
    house: (part, S) => {
      const b = box(S);
      if (part === 'win') lift(P, S, 1, { blur: 1.5, col: '#F7EBC4' });
      else bloom(P, [[b.cx - b.w * .2, b.cy, b.w * .45], [b.cx + b.w * .2, b.cy, b.w * .45]], { region: S, tone: { wall: .22, door: .9, roof: .8 }[part], seed: part.length + 9 });
      if (part === 'roof') accent(P, [[548, 1205], [800, 1214], [1058, 1180]], 9, 1, { seed: 33, dry: .6 });
    },
    gotgam: (x, y) => blot(P, x, y, 15, 1, { tone: .9, hair: .4, seed: x + y }),
    tiger: (S, role) => { const b = box(S); if (role === 'belly') lift(P, S, .85, { blur: 4 }); else bloom(P, [[b.cx, b.cy, Math.max(b.w, b.h) * .6, 1, b.h / Math.max(b.w, b.h)]], { region: S, tone: role === 'legBack' ? .7 : .45, seed: S.length }); },
    tail: S => bloom(P, [0, .3, .6].map(u => { const q = S[Math.floor(S.length / 2 * u)]; return [q[0], q[1], 40]; }), { region: S, tone: .5, seed: 8 }),
    stripe: (pts, w) => accent(P, pts, w * 1.1, 1, { seed: pts[0][0], dry: .5 }),
    dot: ([x, y], r, role) => { if (role === 'eye') lift(P, ell(x, y, r * 1.2, r * .9, 12), 1, { blur: .5 }); dot(P, x + (role === 'eye' ? 2 : 0), y, r * (role === 'eye' ? .55 : 1)); },
  });
}
