// 고려청자 상감 motifs: everything is inlaid into the vase's body with white and black slip (inlay.js line, patch, dot), so it carves in under
// carving(P, s, f). All characters are original designs. Figures are inlaid pieces that turn at their joints; feet at (x, y), up is negative.
import { ell, at, part } from '../../core/brush.js';
import { mulberry, clamp, lerp } from '../../core/lib.js';
import { drawSample, MOON, ROOF_STRAW } from '../../core/sample-scene.js';
import { GROUND, SPOT, GLAZE, JADE, DEEP, WHITE, BLACK, GROOVE, CLAY, CRACK, line, patch, dot, ground, vessel } from './inlay.js';

export const PALETTE = { ground: GROUND, spot: SPOT, glaze: GLAZE, jade: JADE, deep: DEEP, white: WHITE, black: BLACK, groove: GROOVE, clay: CLAY, crack: CRACK, pale: '#E9E8DC' };
const TAU = Math.PI * 2;

// ── sky and land ──
// a sun or moon: a white disc with a black ring and a white ring outside it; crescent (0..1) bites it into a moon
export function orb(P, x, y, r, { crescent = 0 } = {}) {
  patch(P, ell(x, y, r, r, 40), { col: 'white', w: 3.2, smooth: false });
  if (crescent > 0) patch(P, ell(x + r * .55 * crescent, y - r * .3 * crescent, r * .86, r * .86, 40), { col: 'black', edge: null, smooth: false, a: .9 });
  line(P, ell(x, y, r + 14, r + 14, 48), 2.4, { col: 'white', closed: true, smooth: false });
}
// small stars: white dots
export function stars(P, { n = 14, x0 = 120, x1 = 960, y0 = 620, y1 = 900, seed = 3 } = {}) {
  const R = mulberry(seed); for (let i = 0; i < n; i++) dot(P, lerp(x0, x1, R()), lerp(y0, y1, R()), 3 + R() * 3, { col: 'white' });
}
// a cloud (운문): a curling head with two smaller lobes and a trailing tail, white with a black line inside it
export function cloud(P, x, y, s = 1, { flip = 1 } = {}) {
  at(P, x, y, s, flip, () => {
    const curl = (cx, cy, r, turns = 1.5) => Array.from({ length: 26 }, (_, i) => { const a = Math.PI * .9 + i / 25 * TAU * turns * .62, rr = r * (1 - i / 34); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .82]; });
    line(P, curl(0, 0, 26), 4.2, { col: 'white' }); line(P, curl(30, 6, 18), 3.6, { col: 'white' }); line(P, curl(-26, 8, 14), 3.2, { col: 'white' });
    line(P, [[-30, 22], [-70, 30], [-120, 22], [-160, 30]], 4, { col: 'white' });
    line(P, [[-24, 30], [-64, 38], [-108, 32]], 2, { col: 'black' });
  });
}
// a flying crane (학): a white body, long swept wings with black flight feathers, the neck stretched forward, the legs trailing.
// wing -1..1 flaps; the far wing is drawn first and a little higher
export function crane(P, x, y, s = 1, { wing = 0, look = 1, rot = 0 } = {}) {
  at(P, x, y, s, look, () => {
    P.g.rotate(rot);
    const W = [[6, -4], [-18, -34], [-62, -64], [-118, -82], [-150, -84], [-122, -60], [-80, -30], [-36, -4]];
    const wingAt = (px, py, a) => part(P, px, py, a, () => {
      patch(P, W, { col: 'white', w: 2.4 });
      for (let k = 0; k < 5; k++) { const u = .55 + k * .1; line(P, [[-150 * u + 6, -84 * u + 2], [-150 * u - 18, -84 * u + 22]], 3.2, { col: 'black', smooth: false }); }
    });
    wingAt(-4, -8, .18 - wing * .55);
    line(P, [[-34, 2], [-120, 18]], 2.6, { col: 'black', smooth: false }); line(P, [[-34, 6], [-116, 28]], 2.6, { col: 'black', smooth: false });
    patch(P, [[-40, 0], [-20, -12], [16, -14], [34, -6], [20, 8], [-24, 10]], { col: 'white', w: 2.4 });
    patch(P, [[-40, 0], [-56, -6], [-50, 6], [-28, 8]], { col: 'black', edge: null });
    line(P, [[30, -6], [52, -16], [72, -30], [86, -34]], 5.4, { col: 'white' });
    line(P, [[54, -16], [72, -30]], 2.2, { col: 'black' });
    patch(P, ell(92, -36, 9, 7, 12), { col: 'white', w: 1.8, smooth: false });
    dot(P, 90, -42, 3.4, { col: 'black' }); dot(P, 95, -37, 1.8, { col: 'black' });
    line(P, [[100, -36], [130, -30]], 2.8, { col: 'black', smooth: false });
    wingAt(4, -6, -.1 - wing * .7);
  });
}
// a mountain ridge: a white line with a black line under it (pts left to right)
export function ridge(P, pts, { gap = 14, w = 3.4 } = {}) {
  line(P, pts, w, { col: 'white' }); line(P, pts.map(([x, y]) => [x, y + gap]), w * .6, { col: 'black' });
}
// the ground: a white line with small inlaid tufts of grass on it
export function earth(P, y, { x0 = 60, x1 = 1020, n = 9, seed = 5 } = {}) {
  line(P, [[x0, y], [x1, y - 4]], 3.4, { col: 'white', smooth: false }); line(P, [[x0, y + 10], [x1, y + 6]], 2.2, { col: 'black', smooth: false });
  const R = mulberry(seed);
  for (let i = 0; i < n; i++) { const x = lerp(x0 + 40, x1 - 40, (i + R() * .6) / n); line(P, [[x - 16, y - 2], [x - 4, y - 24 - R() * 10], [x, y - 3], [x + 6, y - 20 - R() * 8], [x + 16, y - 2]], 2.4, { col: 'black', smooth: false }); }
}

// a willow (버드나무): a black trunk with white bark lines, arching branches, long strands of leaves that sway with t, a woven nest in the
// fork with chicks. cry (0..1) opens the chicks' beaks; chicks: how many (0 none); nest false: no nest
export function willow(P, x, y, s = 1, { t = 0, nest = true, chicks = 3, cry = 0 } = {}) {
  at(P, x, y, s, 1, () => {
    const R = mulberry(61);
    const branches = [[[-8, -404], [-70, -520], [-170, -580], [-280, -578]], [[-2, -412], [64, -540], [170, -600], [270, -590]], [[-12, -424], [-26, -560], [-6, -660], [40, -690]]];
    for (const b of branches) line(P, b, 9, { col: 'black' });
    patch(P, [[-40, 0], [36, 0], [18, -120], [24, -262], [8, -404], [-14, -436], [-30, -400], [-22, -252], [-30, -112]], { col: 'black', edge: 'white', w: 2 });
    for (const [bx, by, l] of [[-8, -60, 50], [6, -160, 44], [-10, -250, 54], [4, -330, 40]]) line(P, [[bx - 8, by], [bx, by - l / 2], [bx - 6, by - l]], 2.4, { col: 'white' });
    for (const b of branches) {
      const S = b.length;
      for (const u of [.45, .7, .92]) {
        const f = u * (S - 1), i = Math.min(S - 2, Math.floor(f)), v = f - i, bx = lerp(b[i][0], b[i + 1][0], v), by = lerp(b[i][1], b[i + 1][1], v);
        const L = 230 + R() * 130, ph = R() * TAU, out = Math.sign(bx) * (10 + R() * 18), sw = Math.sin(t * .9 + ph) * 12 + out;
        const st = [[bx, by], [bx + out * .8, by + L * .25], [bx + sw * .9, by + L * .62], [bx + sw, by + L]];
        line(P, st, 2.2, { col: 'black' });
        for (let j = 1; j < 9; j++) { const q = j / 9, px = lerp(bx, bx + sw, q) + out * .6 * Math.sin(q * Math.PI), py = by + L * q, side = j % 2 ? 1 : -1; line(P, [[px, py], [px + side * 8, py + 8], [px + side * 7, py + 18]], 3.6, { col: j % 3 ? 'white' : 'black' }); }
      }
    }
    if (!nest) return;
    for (let i = 0; i < chicks; i++) chick(P, -34 + i * 32, -440 - (i % 2) * 8, 1, { mouth: cry * (.5 + .5 * Math.abs(Math.sin(t * 9 + i * 2))), look: i === 0 ? -1 : 1 });
    patch(P, [[-62, -442], [58, -442], [46, -408], [0, -394], [-48, -408]], { col: 'white', w: 3 });
    for (let i = 0; i < 7; i++) { const u = -52 + i * 16; line(P, [[u, -440], [u + 18, -404]], 2.2, { col: 'black', smooth: false }); }
    line(P, [[-56, -428], [54, -428]], 2.2, { col: 'black', smooth: false });
  });
}
// a chick: a round white head peeping out, beak opening with mouth (0..1)
export function chick(P, x, y, s = 1, { mouth = 0, look = 1 } = {}) {
  at(P, x, y, s, look, () => {
    patch(P, ell(0, 0, 17, 16, 16), { col: 'white', w: 2.6, smooth: false });
    dot(P, 6, -5, 2.8, { col: 'black' });
    const o = 2 + 10 * mouth;
    patch(P, [[12, -3], [32, -4 - o * .6], [14, 2]], { col: 'black', edge: null, smooth: false });
    patch(P, [[12, 3], [30, 4 + o * .5], [12, 7]], { col: 'black', edge: null, smooth: false });
  });
}

// ── the magpie (까치): black and white, made for inlay ──
// wing -1..1 flaps (fly 1: wings open, 0: folded); eye 0 closed; tail -1..1; rot tilts the whole bird; white: all in white slip (a memory)
export function magpie(P, x, y, s = 1, { wing = 0, fly = 0, look = 1, eye = 1, tail = 0, rot = 0, legs = true, white = false } = {}) {
  at(P, x, y, s, look, () => {
    P.g.rotate(rot);
    const dark = white ? 'white' : 'black', light = white ? 'black' : 'white', edge = white ? 'black' : 'white';
    const wingOpen = [[0, 0], [-24, -46], [-88, -76], [-74, -46], [-30, -8]];
    if (fly) part(P, 4, -18, .15 - wing * .8, () => patch(P, wingOpen, { col: dark, edge, w: 1.8 }));
    part(P, -40, -2, tail * .3, () => patch(P, [[0, -7], [-86, -4], [-98, 8], [-82, 14], [0, 6]], { col: dark, edge, w: 1.8, smooth: false }));
    patch(P, [[-46, -4], [-10, -26], [26, -28], [46, -14], [40, 6], [10, 18], [-30, 14]], { col: dark, edge, w: 1.8 });
    patch(P, [[-22, 4], [10, -2], [34, 2], [30, 12], [6, 18], [-26, 14]], { col: light, edge: null });
    patch(P, ell(46, -26, 17, 15, 14), { col: dark, edge, w: 1.6, smooth: false });
    patch(P, [[58, -32], [82, -25], [58, -20]], { col: dark, edge: null, smooth: false });
    if (eye > .5) { dot(P, 50, -29, 4, { col: light }); dot(P, 51, -29, 2, { col: dark }); }
    else line(P, [[44, -28], [50, -25], [56, -28]], 2.2, { col: light });
    if (fly) part(P, 0, -16, -.1 - wing * .9, () => { patch(P, wingOpen, { col: dark, edge, w: 1.8 }); line(P, [[-30, -40], [-72, -64]], 6, { col: light }); });
    else { patch(P, [[-36, -14], [12, -24], [28, -12], [-6, 2], [-46, 0]], { col: dark, edge, w: 1.8 }); line(P, [[-18, -12], [14, -16]], 5, { col: light }); }
    if (!fly && legs) { line(P, [[2, 16], [-2, 36]], 3, { col: dark, smooth: false }); line(P, [[12, 16], [14, 36]], 3, { col: dark, smooth: false }); }
  });
}
// a feather drifting down
export function feather(P, x, y, rot = 0, s = 1, { col = 'black' } = {}) {
  at(P, x, y, s, 1, () => { P.g.rotate(rot); patch(P, [[0, -22], [7, -6], [5, 14], [0, 20], [-5, 14], [-7, -6]], { col, edge: col === 'black' ? 'white' : 'black', w: 1.4 }); line(P, [[0, -18], [0, 26]], 1.6, { col: col === 'black' ? 'white' : 'black', smooth: false }); });
}

// ── the snake (구렁이): a band of black slip with white scales, along a path ──
// S: the path (design coordinates, densely sampled); the body is the part from fraction u0 to u1, the head at u1. w its width.
// t flicks the tongue; eye 1 open. The scales are placed back from the head, so they slide along with it.
export function snake(P, S, { u0 = 0, u1 = 1, w = 26, t = 0, tongue = true } = {}) {
  const L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const tot = L[L.length - 1], pos = d => { d = clamp(d, 0, tot); let i = 1; while (i < L.length - 1 && L[i] < d) i++; const u = (d - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return [S[i - 1][0] + (S[i][0] - S[i - 1][0]) * u, S[i - 1][1] + (S[i][1] - S[i - 1][1]) * u]; };
  const d0 = tot * u0, d1 = tot * u1; if (d1 - d0 < 4) return;
  const body = []; for (let d = d0; d < d1; d += 8) body.push(pos(d)); body.push(pos(d1));
  line(P, body, w + 7, { col: 'white', smooth: false, seed: 6 });
  line(P, body, w, { col: 'black', smooth: false, seed: 7 });
  for (let d = d1 - w * 1.4, k = 0; d > d0 + w * .5; d -= 24, k++) {
    const [ax, ay] = pos(d), [bx, by] = pos(d + 4), n = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / n, ny = (bx - ax) / n, side = k % 2 ? 1 : -1, r = Math.min(1, (d - d0) / (tot * .12 + 1));
    dot(P, ax + nx * side * w * .2, ay + ny * side * w * .2, 3.6 * r + 1, { col: 'white', ry: 2.6 * r + .8 });
  }
  const [hx, hy] = pos(d1), [px, py] = pos(d1 - 10), a = Math.atan2(hy - py, hx - px);
  P.g.save(); P.g.translate(hx, hy); P.g.rotate(a);
  patch(P, [[-w * .3, -w * .56], [w * .8, -w * .5], [w * 1.45, -w * .12], [w * 1.5, w * .1], [w * .8, w * .48], [-w * .3, w * .56]], { col: 'black', edge: 'white', w: 2 });
  dot(P, w * .72, -w * .24, 5, { col: 'white' }); dot(P, w * .76, -w * .24, 2.4, { col: 'black' });
  if (tongue && Math.sin(t * 9) > .2) line(P, [[w * 1.5, 0], [w * 2.1, 0], [w * 2.4, -6]], 2, { col: 'black', smooth: false }), line(P, [[w * 2.1, 0], [w * 2.4, 6]], 2, { col: 'black', smooth: false });
  P.g.restore();
}

// ── the scholar (선비) ──
export const POSE = { step: 0, armF: -.3, armB: .12, head: 0, eye: 1, mouth: 0, lean: 0, kneel: 0, stick: 1 };
const STAND = [[0, -232], [32, -224], [40, -160], [44, -60], [52, -4], [-48, -4], [-40, -80], [-32, -170], [-30, -224]];
const KNEEL = [[0, -137], [32, -129], [38, -80], [84, -44], [90, -4], [-46, -4], [-50, -34], [-36, -84], [-30, -129]];
// a young scholar on his way to the exam: a white robe (도포) with a black sash, a black gat, a walking stick in the front hand.
// kneel 0..1 lowers him onto his knees; step -1..1 swings the feet under the hem
export function scholar(P, x, y, s = 1, pose = {}, { look = 1 } = {}) {
  const p = { ...POSE, ...pose }, kn = clamp(p.kneel), dy = 95 * kn, lp = (A, B) => A.map(([ax, ay], i) => [lerp(ax, B[i][0], kn), lerp(ay, B[i][1], kn)]);
  at(P, x, y, s, look, () => {
    P.g.rotate(p.lean);
    if (kn < .6) for (const [fx, ph] of [[-14, 1], [16, -1]]) { const o = p.step * ph * 16; patch(P, [[fx - 16 + o, -1], [fx + 14 + o, -5], [fx + 18 + o, 3], [fx - 18 + o, 4]], { col: 'black', edge: null, smooth: false }); }
    const sleeve = (a, front) => part(P, front ? 10 : 0, -214 + dy, a, () => {
      if (front && p.stick) line(P, [[10, 40], [10, 236]], 7, { col: 'black', smooth: false });
      patch(P, [[-13, 0], [13, -2], [26, 80], [8, 94], [-18, 88]], { col: 'white', w: 3 });
      patch(P, ell(12, 98, 10, 9, 12), { col: 'white', w: 2.4, smooth: false });
    });
    sleeve(p.armB, false);
    patch(P, lp(STAND, KNEEL), { col: 'white', w: 3.4, smooth: false });
    const sy = lerp(-178, -88, kn);
    line(P, [[-32, sy], [38, sy - 2]], 4, { col: 'black', smooth: false });
    line(P, [[34, sy], [40, sy + 48]], 2.6, { col: 'black', smooth: false }); line(P, [[30, sy], [30, sy + 40]], 2.6, { col: 'black', smooth: false });
    sleeve(p.armF, true);
    part(P, 2, -230 + dy, p.head, () => {
      patch(P, [[-18, -2], [-24, -28], [-14, -52], [8, -56], [22, -46], [24, -34], [31, -26], [24, -20], [22, -8], [6, 0]], { col: 'white', w: 2.6, smooth: false });
      if (p.eye > .5) dot(P, 14, -35, 3.2, { col: 'black' }); else line(P, [[8, -34], [14, -31], [20, -34]], 2.2, { col: 'black' });
      line(P, [[6, -42], [20, -43]], 2.2, { col: 'black', smooth: false });
      if (p.mouth > .1) dot(P, 19, -12, 4, { col: 'black', ry: 1.5 + 4 * p.mouth }); else line(P, [[14, -12], [22, -13]], 2, { col: 'black', smooth: false });
      patch(P, [[-22, -30], [-18, -50], [-4, -56], [-12, -40]], { col: 'black', edge: null });
      patch(P, [[-20, -56], [-17, -94], [19, -94], [22, -56]], { col: 'black', edge: null, smooth: false });
      patch(P, ell(2, -56, 52, 7, 20), { col: 'black', edge: 'white', w: 1.6, smooth: false });
      line(P, [[-18, -64], [20, -64]], 2.6, { col: 'white', smooth: false });
      line(P, [[-10, -52], [-6, -20], [6, 2]], 1.6, { col: 'black' });
    });
  });
}

// a temple hall (법당): a heavy tiled roof with upturned eaves and a ridge, pillars, a stone base
export function temple(P, x, y, s = 1) {
  at(P, x, y, s, 1, () => {
    patch(P, [[-210, 0], [210, 0], [200, -30], [-200, -30]], { col: 'white', w: 2.6, smooth: false });
    for (const px of [-160, -60, 60, 160]) { line(P, [[px, -32], [px, -372]], 6, { col: 'black', smooth: false }); line(P, [[px + 9, -40], [px + 9, -366]], 2, { col: 'white', smooth: false }); }
    line(P, [[-196, -378], [196, -378]], 7, { col: 'black', smooth: false });
    line(P, [[-188, -394], [188, -394]], 3, { col: 'white', smooth: false });
    const roof = [[-286, -398], [-240, -408], [-180, -424], [0, -430], [180, -424], [240, -408], [286, -398], [262, -428], [214, -470], [150, -526], [-150, -526], [-214, -470], [-262, -428]];
    patch(P, roof, { col: 'white', w: 3.6 });
    for (let i = 0; i < 15; i++) { const u = -126 + i * 18; line(P, [[u, -516], [u * 1.6, -432]], 2.2, { col: 'black', smooth: false }); }
    line(P, [[-170, -530], [170, -530]], 9, { col: 'black', smooth: false });
    line(P, [[-178, -540], [-196, -556]], 6, { col: 'black', smooth: false }); line(P, [[178, -540], [196, -556]], 6, { col: 'black', smooth: false });
  });
}
// the bell pavilion (종각): a small roof on two pillars with a beam; the bell hangs from the beam (bell() draws it)
export function pavilion(P, x, y, s = 1) {
  at(P, x, y, s, 1, () => {
    for (const px of [-150, 150]) { line(P, [[px, -4], [px, -500]], 7, { col: 'black', smooth: false }); line(P, [[px + 10, -12], [px + 10, -490]], 2, { col: 'white', smooth: false }); }
    line(P, [[-172, -474], [172, -474]], 8, { col: 'black', smooth: false });
    const roof = [[-224, -508], [-180, -516], [0, -522], [180, -516], [224, -508], [200, -536], [150, -574], [104, -606], [-104, -606], [-150, -574], [-200, -536]];
    patch(P, roof, { col: 'white', w: 3.4 });
    for (let i = 0; i < 11; i++) { const u = -90 + i * 18; line(P, [[u, -598], [u * 1.7, -520]], 2.2, { col: 'black', smooth: false }); }
    line(P, [[-112, -610], [112, -610]], 8, { col: 'black', smooth: false });
    patch(P, [[-190, 0], [190, 0], [180, -22], [-180, -22]], { col: 'white', w: 2.4, smooth: false });
  });
}
// a temple bell (범종): a hook, a tall body that widens a little to the lip, a band at the shoulder with nine bosses on each side, a lotus
// striking-place (당좌) low on the body, a band at the lip. Hangs from (x, y); swing (radians) rocks it about the hook.
// Returns the striking place in design coordinates (for the strikes and the rings).
export function bell(P, x, y, s = 1, { swing = 0 } = {}) {
  const BY = 196;
  at(P, x, y, s, 1, () => {
    P.g.rotate(swing);
    line(P, [[0, 0], [0, 26]], 6, { col: 'black', smooth: false });
    patch(P, [[-16, 30], [-28, 14], [-14, 2], [0, 12], [14, 2], [28, 14], [16, 30]], { col: 'black', edge: 'white', w: 1.6 });
    patch(P, [[-54, 30], [54, 30], [70, 44], [76, 120], [82, 210], [92, 262], [-92, 262], [-82, 210], [-76, 120], [-70, 44]], { col: 'white', w: 3.6, smooth: false });
    line(P, [[-70, 58], [70, 58]], 2.8, { col: 'black', smooth: false }); line(P, [[-74, 100], [74, 100]], 2.8, { col: 'black', smooth: false });
    for (const ox of [-52, 22]) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) dot(P, ox + c * 15, 68 + r * 11, 3.2, { col: 'black' });
    line(P, [[-88, 236], [88, 236]], 2.8, { col: 'black', smooth: false }); line(P, [[-90, 248], [90, 248]], 2, { col: 'black', smooth: false });
    line(P, ell(0, BY, 20, 20, 24), 3, { col: 'black', closed: true, smooth: false });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(P, [[Math.cos(a) * 7, BY + Math.sin(a) * 7], [Math.cos(a) * 17, BY + Math.sin(a) * 17]], 2.2, { col: 'black', smooth: false }); }
  });
  return [x - Math.sin(swing) * BY * s, y + Math.cos(swing) * BY * s];
}
// the sound of the bell as inlaid rings spreading from (x, y): age in seconds since the strike; they grow and thin out
export function rings(P, x, y, age, { n = 3 } = {}) {
  if (age < 0 || age > 2.6) return;
  for (let i = 0; i < n; i++) {
    const a = age - i * .24; if (a <= 0) continue;
    const r = 70 + a * 280, fade = clamp(1.25 - a / 2);
    line(P, ell(x, y, r, r * .92, 72), 6 * fade + 1, { col: 'white', closed: true, smooth: false, a: clamp(fade) });
    line(P, ell(x, y, r + 11, r * .92 + 10, 72), 2.6 * fade + .6, { col: 'black', closed: true, smooth: false, a: clamp(fade) * .85 });
  }
}

// the shared sample scene (core/sample-scene.js) inlaid on the vase, for comparing styles side by side
export function sample(P, { t = 0 } = {}) {
  ground(P);
  const { g, W, H } = P, k = Math.min(W / 1080, H / 1920);
  g.save(); g.setTransform(k, 0, 0, k, (W - 1080 * k) / 2, (H - 1920 * k) / 2);
  vessel(P, {
    t, picture: Q => {
      const q = Q.g; q.save(); q.translate(540, 1110); q.scale(.86, .86); q.translate(-540, -1110);
      drawSample(Q, {
        sky: () => {},
        moon: () => orb(Q, MOON.x, MOON.y, MOON.r),
        mountain: (S, rd) => ridge(Q, rd, { gap: 26 }),
        hill: (S, rd) => ridge(Q, rd, { gap: 16, w: 3 }),
        ground: () => earth(Q, 1400, { x0: 0, x1: 1080 }),
        house: (pt, S) => pt === 'roof' ? (patch(Q, S, { col: 'white', w: 3, smooth: false }), ROOF_STRAW.forEach(p => line(Q, p, 1.8, { col: 'black' }))) : pt === 'wall' ? patch(Q, S, { col: 'white', w: 3, smooth: false, a: .55 }) : patch(Q, S, { col: 'black', edge: 'white', w: 2, smooth: false }),
        gotgam: (x, y) => patch(Q, ell(x, y, 13, 15, 12), { col: 'black', edge: 'white', w: 1.6, smooth: false }),
        tiger: (S, role) => patch(Q, S, { col: 'white', w: 3.4, smooth: false, a: role === 'legBack' ? .7 : 1 }),
        tail: S => patch(Q, S, { col: 'white', w: 3, smooth: false }),
        stripe: pts => line(Q, pts, 9, { col: 'black' }),
        dot: ([x, y], r) => dot(Q, x, y, r * .7, { col: 'black' }),
      });
      cloud(Q, 250, 760, .9); cloud(Q, 560, 900, .7, { flip: -1 }); crane(Q, 330, 880, .9, { wing: .3, rot: -.15 });
      q.restore();
    },
  });
  g.restore();
}
