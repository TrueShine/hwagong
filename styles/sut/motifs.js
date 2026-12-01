// sut motifs: the sets and the people of the demo, drawn with charcoal.js. All characters are original designs.
// People are jointed drawings: each part is lifted out of the rubbed ground, shaded on the side away from the light and drawn round with
// quick loose lines; parts turn only at their joints. Feet at (x, y), up is negative, facing right (look 1) unless look is -1.
import { ell, spline, at, part } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';
import { drawSample, MOON, ROOF_STRAW } from '../../core/sample-scene.js';
import { PAPER, LIFT, CHAR, DEEP, MID, SOFT, HAZE, TOOTH, WARM, EDGE, line, smudge, rub, shadeIn, hatch, erase, lift, glow } from './charcoal.js';

export const PALETTE = { paper: PAPER, lift: LIFT, char: CHAR, deep: DEEP, mid: MID, soft: SOFT, haze: HAZE, tooth: TOOTH, warm: WARM, edge: EDGE };

// a drawn part: lifted out of the ground, rubbed darker on the side away from the light (upper left of the screen), drawn round.
// tone: a light rub over it (skin, straw); dark: rubbed in hard (hair, a figure against the light)
function piece(P, S, { seed = 1, w = 3.4, tone = 0, dark = 0, shade = .45, look = 1, smooth = true, passes = 2 } = {}) {
  const SS = smooth ? spline(S, true, 6) : S;
  lift(P, SS, { a: .9 });
  if (tone) smudge(P, SS, { a: tone, blur: 2, smooth: false });
  if (dark) smudge(P, SS, { a: dark, blur: 1, smooth: false, heavy: true });
  shadeIn(P, SS, { dx: 12 * look, dy: 9, a: shade, blur: 7 });
  line(P, S, w, { seed, closed: true, smooth, passes, wob: 1.3, over: .05 });
}
const mixPts = (A, B, u) => A.map((q, i) => [q[0] + (B[i][0] - q[0]) * u, q[1] + (B[i][1] - q[1]) * u]);

// ── the old man (할아버지): white jacket and baggy trousers, a grey topknot under a headband, a white beard ──
// tip: the whole man falling over about his feet; lean: the body about the hips; arms 0 hanging, negative forward; brow -1 worried .. 1 glad;
// eye 1 open (more: wide with fright, 0 shut); mouth 0..1 open; laugh 0..1 (shut happy eyes, a wide open mouth). seated: on the ground, knees
// up; quilt: under a quilt instead; stick: a walking stick in the front hand; shadow: his shadow on the ground (standing).
export const POSE = { tip: 0, lean: .16, head: 0, armF: .08, armB: -.06, step: 0, mouth: 0, brow: 0, eye: 1, laugh: 0 };
// the old man's face, head-local (centre (4, -38)), looking right in three-quarter view: two eyes (the far one smaller), a white beard;
// pc draws a part the way the figure does
function face(P, pc, p, sd) {
  const b = p.brow, u = Math.abs(b), near = mixPts([[-3, -49], [5, -52], [13, -50]], b < 0 ? [[-3, -47], [5, -50], [14, -55]] : [[-3, -52], [5, -58], [13, -54]], u),
    far = mixPts([[19, -51], [25, -53], [31, -51]], b < 0 ? [[19, -55], [25, -51], [31, -48]] : [[19, -54], [25, -59], [31, -55]], u);
  line(P, near, 3.4, { seed: sd, passes: 2, wob: .7 }); line(P, far, 3, { seed: sd + 1, passes: 2, wob: .7 });
  for (const [ex, ey, r] of [[5, -39, 3.8], [25, -40, 3.2]]) {
    if (p.laugh > .5) line(P, [[ex - 5, ey + 1], [ex, ey - 4], [ex + 5, ey + 1]], 2.8, { seed: sd + 2 + ex, passes: 1, wob: .4, over: 0 });
    else if (p.eye > .06) { smudge(P, ell(ex, ey, r, r * Math.min(1.25, p.eye), 8), { a: 1, blur: .3, heavy: true, smooth: false }); if (p.eye > 1.05) line(P, ell(ex, ey, r * 1.9 * p.eye, r * 2 * p.eye, 10), 1.5, { seed: sd + 3 + ex, closed: true, passes: 1 }); }
    else line(P, [[ex - 5, ey], [ex + 5, ey + 1]], 2.6, { seed: sd + 4 + ex, passes: 1 });
  }
  line(P, [[15, -42], [21, -28], [15, -24]], 2.6, { seed: sd + 5, passes: 1 });   // the nose
  line(P, [[-6, -30], [-2, -24]], 1.4, { seed: sd + 6, passes: 1, a: .5 });     // a fold of the cheek
  const m = Math.max(p.mouth, p.laugh * .85);
  pc([[-6, -16], [30, -16], [33, -2], [24, 28], [15, 42], [8, 24], [-4, 2]], { seed: sd + 7, shade: .22, w: 2.2 });
  { line(P, [[8, -6], [12, 26]], 1.4, { seed: sd + 8, passes: 1, a: .6 }); line(P, [[20, -6], [18, 30]], 1.4, { seed: sd + 9, passes: 1, a: .6 }); }
  if (m > .08) { smudge(P, ell(13, -15, 6 + 5 * p.laugh, 1.5 + 9 * m, 12), { a: 1, blur: .4, heavy: true, smooth: false }); if (p.laugh > .3) erase(P, [[8, -18 - 6 * m], [18, -18 - 6 * m]], 3, { seed: sd + 10, a: .8 }); }
  else line(P, b < -.3 ? [[6, -13], [13, -16], [20, -13]] : [[6, -15], [20, -15]], 2.4, { seed: sd + 11, passes: 1 });
  { line(P, [[12, -21], [1, -12]], 2.2, { seed: sd + 12, passes: 1 }); line(P, [[16, -21], [28, -12]], 2.2, { seed: sd + 13, passes: 1 }); }   // the moustache
}
export function halbae(P, x, y, s = 1, pose = {}, { look = 1, seated = false, quilt = false, stick = false, shadow = true } = {}) {
  const p = { ...POSE, ...pose }, pc = (S, o = {}) => piece(P, S, { look, ...o });
  if (shadow && !seated && Math.abs(p.tip) < .2) smudge(P, ell(x + 10 * look * s, y, 70 * s, 12 * s, 14), { a: .45, blur: 6 });
  if (seated) smudge(P, ell(x + 80 * look * s, y, 140 * s, 16 * s, 14), { a: .45, blur: 6 });
  at(P, x, y, s, look, () => {
    const { g } = P; g.rotate(p.tip); if (seated) g.translate(0, 150);
    if (!seated) for (const [lx, a, sd] of [[-9, -p.step * .35, 3], [11, p.step * .35, 7]]) part(P, lx, -148, a, () => {
      pc([[-19, 0], [19, 0], [22, 60], [13, 128], [-12, 128], [-21, 60]], { seed: sd });
      line(P, [[-13, 120], [15, 119]], 2.2, { seed: sd + 1, passes: 1 });
      pc([[-13, 128], [24, 127], [34, 138], [31, 148], [-13, 148]], { seed: sd + 2, tone: .3, smooth: false });
    });
    else if (!quilt) {   // sitting on the ground, knees up
      pc([[-26, -194], [30, -214], [74, -226], [98, -200], [132, -162], [130, -150], [-28, -150]], { seed: 3 });
      pc([[118, -170], [146, -170], [150, -150], [118, -150]], { seed: 5, tone: .3, smooth: false });
    }
    part(P, 0, -150, p.lean, () => {
      g.translate(0, 150);
      const arm = (sx, a, sd, front) => part(P, sx, -206, a, () => {
        pc([[-10, -4], [10, -4], [12, 36], [8, 72], [-8, 72], [-11, 36]], { seed: sd });
        pc(ell(0, 82, 9.5, 10.5, 10), { seed: sd + 1, tone: .18 });
        if (front && stick) part(P, 0, 82, -a - p.lean - p.tip, () => line(P, [[0, -26], [-2, 140 - 88 * Math.cos(a)]], 4.4, { seed: 91, passes: 2, wob: 1 }));
      });
      arm(-26, p.armB, 11, false);
      pc([[-26, -216], [0, -221], [26, -215], [38, -186], [45, -138], [-45, -138], [-38, -186]], { seed: 21 });
      line(P, [[-6, -214], [12, -186], [27, -212]], 2.4, { seed: 23, passes: 1 });   // the crossed collar
      line(P, [[14, -186], [26, -180], [18, -173]], 2.2, { seed: 24, passes: 1 });   // the tie, a loop and two ribbons
      line(P, [[16, -182], [10, -150]], 2, { seed: 25, passes: 1 }); line(P, [[18, -182], [26, -154]], 2, { seed: 26, passes: 1 });
      if (quilt) part(P, 0, -150, -p.lean, () => {   // a padded quilt over his legs, level with the floor whatever his lean
        g.translate(0, 150); const Q = [[-44, -150], [-46, -186], [40, -204], [160, -200], [236, -190], [262, -172], [266, -152], [250, -150]];
        pc(Q, { seed: 27, shade: .45 }); hatch(P, Q, { ang: -.5, gap: 20, w: 2.2, a: .3, seed: 28 });
        for (const k of [1, 2, 3]) line(P, [[-30 + k * 80, -214 + k * 3], [-20 + k * 84, -152]], 1.8, { seed: 29 + k, passes: 1, a: .6 });
      });
      part(P, 2, -214, p.head, () => {
        pc(ell(4, -38, 33, 36, 18), { seed: 31, tone: .12 });
        smudge(P, [[-29, -46], [-26, -64], [-10, -75], [12, -76], [30, -65], [35, -52], [20, -58], [0, -58], [-18, -52]], { a: .5, blur: 2 });   // grey hair
        piece(P, ell(-4, -80, 10, 9, 10), { seed: 33, dark: .8, look });   // the topknot
        line(P, [[-29, -50], [4, -58], [36, -55]], 3, { seed: 34, passes: 2, over: 0 });       // the headband
        line(P, [[-22, -44], [-30, -38], [-28, -29], [-21, -27]], 2, { seed: 35, passes: 1 });   // the ear
        face(P, pc, p, 40);
      });
      arm(28, p.armF, 15, true);
    });
  });
}

// ── the boy (소년): short jacket and trousers, hair in one long plait with a ribbon ── sil 0..1: dark against a bright doorway
export const BOY = { lean: 0, head: 0, armF: .08, armB: -.06, step: 0, mouth: 0, brow: .5, eye: 1 };
export function boy(P, x, y, s = 1, pose = {}, { look = 1, sil = 0, shadow = true } = {}) {
  const p = { ...BOY, ...pose }, pc = (S, o = {}) => piece(P, S, { look, dark: sil * .9, ...o });
  if (shadow) smudge(P, ell(x + 8 * look * s, y, 54 * s, 10 * s, 14), { a: .45, blur: 6 });
  at(P, x, y, s, look, () => {
    const { g } = P;
    for (const [lx, a, sd] of [[-8, -p.step * .4, 103], [9, p.step * .4, 107]]) part(P, lx, -112, a, () => {
      pc([[-15, 0], [15, 0], [16, 50], [10, 96], [-9, 96], [-16, 50]], { seed: sd });
      pc([[-10, 96], [19, 95], [27, 104], [24, 112], [-10, 112]], { seed: sd + 2, tone: .3, smooth: false });
    });
    part(P, 0, -112, p.lean, () => {
      g.translate(0, 112);
      const arm = (sx, a, sd) => part(P, sx, -168, a, () => { pc([[-9, -4], [9, -4], [11, 34], [8, 58], [-8, 58], [-11, 34]], { seed: sd }); pc(ell(0, 66, 8, 9, 10), { seed: sd + 1, tone: .18 }); });
      arm(-22, p.armB, 111);
      pc([[-24, -178], [22, -180], [30, -150], [34, -108], [-34, -108], [-30, -150]], { seed: 121 });
      line(P, [[-4, -178], [10, -156], [22, -176]], 2.2, { seed: 124, passes: 1 });
      part(P, 2, -178, p.head, () => {
        pc([[-24, -50], [-32, -10], [-26, 40], [-18, 86], [-28, 88], [-38, 40], [-42, -8]], { seed: 131, dark: .75 });   // the plait down the back
        hatch(P, [[-40, -10], [-26, -10], [-18, 88], [-30, 88]], { ang: .9, gap: 9, w: 1.6, a: .5, seed: 132 });
        pc([[-32, 82], [-14, 80], [-8, 98], [-20, 92], [-34, 100]], { seed: 133, dark: .6, smooth: false });   // the ribbon
        pc(ell(4, -40, 34, 37, 18), { seed: 134, tone: .1 });
        piece(P, [[-32, -42], [-30, -64], [-10, -80], [16, -80], [36, -64], [38, -52], [14, -64], [-6, -60], [-22, -48]], { seed: 135, dark: .85, look });   // hair, parted
        line(P, [[-20, -46], [-28, -40], [-27, -31], [-20, -29]], 2, { seed: 136, passes: 1 });
        const br = Math.max(0, p.brow);
        line(P, mixPts([[-2, -52], [5, -54], [13, -52]], [[-2, -55], [5, -61], [13, -56]], br), 3.2, { seed: 137, passes: 2, wob: .7 });
        line(P, mixPts([[19, -53], [25, -55], [31, -53]], [[19, -57], [25, -62], [31, -57]], br), 2.8, { seed: 138, passes: 2, wob: .7 });
        for (const [ex, ey, r] of [[5, -40, 4.6], [25, -41, 3.8]]) if (p.eye > .05) { smudge(P, ell(ex, ey, r, r * 1.15 * p.eye, 8), { a: 1, blur: .3, heavy: true, smooth: false }); erase(P, [[ex - 1.5, ey - 2.2], [ex - .4, ey - 2.6]], 2.2, { seed: 139 + ex }); }
        line(P, [[16, -40], [21, -29], [15, -26]], 2.4, { seed: 145, passes: 1 });
        if (p.mouth > .08) smudge(P, ell(13, -16, 6, 1.5 + 7 * p.mouth, 10), { a: 1, blur: .4, heavy: true, smooth: false });
        else line(P, [[5, -18], [13, -14], [21, -18]], 2.4, { seed: 146, passes: 1 });
      });
      arm(24, p.armF, 115);
    });
  });
}

// ── the old man rolling, curled up round his knees, laughing: centre (x, y), radius about 82 (times s); ang turns him ──
export function tumble(P, x, y, s = 1, ang = 0, { look = 1 } = {}) {
  const pc = (S, o = {}) => piece(P, S, { look, ...o });
  at(P, x, y, s, look, () => {
    P.g.rotate(ang);
    pc([[-66, -4], [-52, -44], [-14, -66], [26, -58], [30, -20], [14, 30], [-22, 56], [-58, 36]], { seed: 201 });   // the curled back
    line(P, [[-38, -34], [-52, 4], [-36, 34]], 1.8, { seed: 202, passes: 1, a: .6 });
    pc([[-10, 10], [40, -8], [70, 4], [74, 34], [52, 58], [0, 62], [-24, 44]], { seed: 203 });   // the knees
    pc([[60, 44], [90, 44], [94, 62], [62, 66]], { seed: 204, tone: .3, smooth: false });
    part(P, 34, -34, .2, () => {
      P.g.scale(1.15, 1.15);
      pc(ell(4, -38, 33, 36, 18), { seed: 211, tone: .12 });
      smudge(P, [[-29, -46], [-26, -64], [-10, -75], [12, -76], [30, -65], [35, -52], [20, -58], [0, -58], [-18, -52]], { a: .5, blur: 2 });
      piece(P, ell(-4, -80, 10, 9, 10), { seed: 212, dark: .8, look });
      line(P, [[-29, -50], [4, -58], [36, -55]], 3, { seed: 213, passes: 2, over: 0 });
      face(P, pc, { ...POSE, laugh: 1, brow: 1 }, 220);
    });
    pc(ell(58, 22, 10, 11, 10), { seed: 242, tone: .18 });   // his hands round his knees
    pc(ell(40, 30, 10, 11, 10), { seed: 243, tone: .18 });
  });
}

// ── the hill (삼년고개): a long slope down from a crest on the right to a flat valley on the left, world coordinates ──
export const SLOPE = [[1760, 624], [1380, 604], [1160, 590], [990, 600], [870, 640], [750, 722], [630, 852], [515, 1032], [410, 1252], [315, 1490],
  [226, 1720], [138, 1904], [34, 2050], [-120, 2142], [-380, 2196], [-1000, 2214]];
export const SURF = spline(SLOPE, false, 12);
// the ground's height at x
export function groundAt(x) {
  for (let i = 1; i < SURF.length; i++) { const a = SURF[i - 1], b = SURF[i]; if (x <= a[0] && x >= b[0]) return a[1] + (b[1] - a[1]) * (a[0] - x) / (a[0] - b[0] || 1); }
  return x > SURF[0][0] ? SURF[0][1] : SURF[SURF.length - 1][1];
}
// the point d along the surface from x0 (going down the hill), with the surface's outward normal there
export function along(d, x0 = 985) {
  let i = SURF.findIndex(q => q[0] <= x0); if (i < 1) i = 1;
  let a = [x0, groundAt(x0)], left = d;
  for (; i < SURF.length; i++) {
    const b = SURF[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= L || i === SURF.length - 1) { const u = Math.min(1, left / (L || 1)), tx = (b[0] - a[0]) / (L || 1), ty = (b[1] - a[1]) / (L || 1); return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, nx: -ty, ny: tx }; }
    left -= L; a = b;
  }
}
// the sky: rubbed in (dusk: dark above, with the low sun lifted out; day: a light rub, the sun and a few clouds taken out with the eraser)
export function sky(P, { dusk = false, sun = [260, 360] } = {}) {
  const S = [[-2000, -2000], [3200, -2000], [3200, 2600], [-2000, 2600]];
  rub(P, S, dusk ? { a: .78, a1: .3, y0: -400, y1: 760, blur: 22, seed: 3, ang: -.08, streaks: 18 } : { a: .34, a1: .12, y0: -600, y1: 900, blur: 22, seed: 4, ang: -.05, streaks: 12 });
  glow(P, sun[0], sun[1], dusk ? 70 : 54, { a: dusk ? .9 : .7 });
  line(P, ell(sun[0], sun[1], dusk ? 52 : 40, dusk ? 52 : 40, 18), 2, { seed: 5, closed: true, passes: 2, a: .55 });
  const R = mulberry(dusk ? 15 : 16);
  for (let i = 0; i < 9; i++) { const an = -2.6 + i * .5 + R() * .2, r0 = dusk ? 90 : 72; erase(P, [[sun[0] + Math.cos(an) * r0, sun[1] + Math.sin(an) * r0], [sun[0] + Math.cos(an) * (r0 + 90 + R() * 80), sun[1] + Math.sin(an) * (r0 + 90 + R() * 80)]], 9, { seed: 20 + i, a: .6 }); }
  if (!dusk) for (const [cx, cy, sc] of [[700, 180, 1], [1250, 330, .8], [-120, 620, .9]]) {   // clouds: three eraser drags and a soft grey belly
    for (let i = 0; i < 3; i++) erase(P, [[cx - 150 * sc + i * 30, cy + i * 18 * sc], [cx + 20 * i, cy - 26 * sc + i * 16 * sc], [cx + 160 * sc - i * 20, cy + i * 18 * sc]], 34 * sc, { seed: 40 + i + cx, a: .8 });
    smudge(P, ell(cx, cy + 46 * sc, 140 * sc, 18 * sc, 12), { a: .22, blur: 10 });
  }
}
// far hills and the valley village (seen when the camera pulls back), lighter: farther things get less charcoal
export function valley(P) {
  const far = [[-1200, 1980], [-700, 1820], [-300, 1900], [100, 1760], [500, 1880], [900, 1800], [1500, 1960], [1800, 1940]];
  smudge(P, [...far, [1800, 2600], [-1200, 2600]], { a: .2, blur: 14 });
  line(P, far, 3, { seed: 61, passes: 2, a: .45, heavy: false });
  for (const [hx, hy, s] of [[-620, 2196], [-430, 2210], [-260, 2200]].map(([a, b], i) => [a, b, .9 - i * .1])) {   // thatched houses
    const roof = [[hx - 70 * s, hy - 40 * s], [hx - 40 * s, hy - 78 * s], [hx + 44 * s, hy - 80 * s], [hx + 76 * s, hy - 40 * s]];
    lift(P, [[hx - 56 * s, hy - 44 * s], [hx + 60 * s, hy - 44 * s], [hx + 60 * s, hy], [hx - 56 * s, hy]]);
    line(P, [[hx - 56 * s, hy - 40 * s], [hx - 56 * s, hy], [hx + 60 * s, hy], [hx + 60 * s, hy - 40 * s]], 2.4, { seed: hx, passes: 2, smooth: false });
    smudge(P, roof, { a: .55, blur: 3 }); line(P, roof, 2.6, { seed: hx + 1, closed: true, passes: 2 });
    smudge(P, [[hx - 12 * s, hy - 30 * s], [hx + 8 * s, hy - 30 * s], [hx + 8 * s, hy], [hx - 12 * s, hy]], { a: .8, blur: 1, heavy: true, smooth: false });
  }
}
// the hill itself: the body rubbed in and hatched, the lit rim along the top taken out with the eraser, the slope drawn in one long line,
// grass flicked along the surface, a pine on the crest and the stone he trips on
export function hill(P, { day = false } = {}) {
  const body = [...SURF, [-1000, 4200], [1760, 4200]];
  rub(P, body, { a: day ? .42 : .55, a1: day ? .62 : .72, y0: 600, y1: 2300, blur: 12, seed: 7, ang: 1.1, streaks: 10 });
  hatch(P, body, { ang: -.62, gap: 18, w: 2, a: .32, seed: 8, len: .22 });
  erase(P, SURF.slice(4, 100).map(([x, y]) => [x + 10, y + 16]), 22, { seed: 9, a: .55 });
  line(P, SLOPE.slice(0, 15), 4.5, { seed: 10, passes: 3, wob: 3 });
  const R = mulberry(12);
  for (let i = 2; i < SURF.length - 2; i += 2) {   // grass along the surface
    const [x, y] = SURF[i], tl = 14 + R() * 22, an = -1.9 + R() * .9;
    line(P, [[x, y + 2], [x + Math.cos(an) * tl, y + Math.sin(an) * tl]], 2, { seed: 300 + i, passes: 1, smooth: false, over: 0, a: .8 });
  }
  pine(P, 1250, 596, 1);
  // the stone in the path
  const st = [[918, 604], [930, 586], [956, 582], [972, 596], [966, 606]];
  piece(P, st, { seed: 13, tone: .25, shade: .5, w: 2.6 });
}
// a pine on the crest: a crooked trunk and clumps of needles rubbed in, their tops caught by the eraser
export function pine(P, x, y, s = 1) {
  at(P, x, y, s, 1, () => {
    const trunk = [[-14, 0], [-6, -80], [-22, -170], [-4, -250], [14, -246], [0, -170], [16, -84], [16, 0]];
    piece(P, trunk, { seed: 51, tone: .35, shade: .5, w: 3 });
    hatch(P, trunk, { ang: 1.5, gap: 9, w: 1.4, a: .4, seed: 52 });
    for (const [cx, cy, rx, ry, sd] of [[-60, -230, 90, 34, 1], [50, -280, 100, 38, 2], [-20, -330, 80, 32, 3], [70, -180, 70, 26, 4]]) {
      const C = ell(cx, cy, rx, ry, 14).map(([px, py], i) => [px, py + (i % 2 ? 6 : -6)]);
      smudge(P, C, { a: .7, blur: 3 }); hatch(P, C, { ang: .4, gap: 7, w: 1.6, a: .6, seed: 53 + sd });
      line(P, C.slice(7, 14), 2.4, { seed: 60 + sd, passes: 2 });
      erase(P, [[cx - rx * .6, cy - ry * .55], [cx, cy - ry * .8], [cx + rx * .5, cy - ry * .6]], 8, { seed: 70 + sd, a: .55 });
    }
  });
}

// ── the sick room: a paper window, a sliding door that opens on daylight (door 0..1), the floor; the light that comes in (shaft 0..1) ──
export function room(P, { door = 0, shaft = 0 } = {}) {
  rub(P, [[-400, -400], [1480, -400], [1480, 1190], [-400, 1190]], { a: .72, a1: .58, y0: 0, y1: 1190, blur: 16, seed: 81, ang: 1.45, streaks: 12 });
  rub(P, [[-400, 1180], [1480, 1180], [1480, 2400], [-400, 2400]], { a: .32, a1: .5, y0: 1180, y1: 2000, blur: 12, seed: 82, ang: .05, streaks: 8 });
  line(P, [[-60, 1184], [1140, 1178]], 4, { seed: 83, passes: 3 });
  for (const [a, b] of [[[60, 1340], [1020, 1330]], [[-20, 1560], [1100, 1548]], [[300, 1184], [120, 1920]], [[760, 1182], [900, 1920]]]) line(P, [a, b], 1.8, { seed: a[0] + b[1], passes: 1, a: .45, smooth: false });
  // the window: paper panes glowing a little, a lattice
  const wx0 = 150, wy0 = 430, wx1 = 470, wy1 = 760;
  lift(P, [[wx0, wy0], [wx1, wy0], [wx1, wy1], [wx0, wy1]], { a: .5, blur: 6 });
  line(P, [[wx0, wy0], [wx1, wy0], [wx1, wy1], [wx0, wy1]], 4, { seed: 85, closed: true, passes: 2, smooth: false });
  for (let i = 1; i < 4; i++) line(P, [[wx0 + (wx1 - wx0) * i / 4, wy0], [wx0 + (wx1 - wx0) * i / 4, wy1]], 2.4, { seed: 86 + i, passes: 1, smooth: false });
  for (let i = 1; i < 4; i++) line(P, [[wx0, wy0 + (wy1 - wy0) * i / 4], [wx1, wy0 + (wy1 - wy0) * i / 4]], 2.4, { seed: 90 + i, passes: 1, smooth: false });
  // the doorway: daylight behind the door (lifted, a yard wall line far off), then the door panel slid left by door
  const dx0 = 700, dx1 = 920, dy0 = 560, dy1 = 1182, open = dx1 - (dx1 - dx0) * door;
  if (door > 0) {
    lift(P, [[open, dy0], [dx1, dy0], [dx1, dy1], [open, dy1]], { a: .97 });
    line(P, [[open, 940], [dx1, 930]], 1.8, { seed: 95, passes: 1, a: .4, smooth: false });
  }
  const px = -(dx1 - dx0) * door;
  smudge(P, [[dx0 + px, dy0], [dx1 + px, dy0], [dx1 + px, dy1], [dx0 + px, dy1]], { a: .25, blur: 2, smooth: false });
  line(P, [[dx0 + px, dy0], [dx1 + px, dy0], [dx1 + px, dy1], [dx0 + px, dy1]], 3.4, { seed: 96, closed: true, passes: 2, smooth: false });
  for (let i = 1; i < 3; i++) line(P, [[dx0 + px + (dx1 - dx0) * i / 3, dy0], [dx0 + px + (dx1 - dx0) * i / 3, dy1]], 2, { seed: 97 + i, passes: 1, smooth: false, a: .8 });
  for (let i = 1; i < 6; i++) line(P, [[dx0 + px, dy0 + (dy1 - dy0) * i / 6], [dx1 + px, dy0 + (dy1 - dy0) * i / 6]], 2, { seed: 100 + i, passes: 1, smooth: false, a: .8 });
  line(P, [[dx0 - 20, dy0 - 14], [dx1 + 20, dy0 - 16]], 5, { seed: 108, passes: 2, smooth: false });
  if (shaft > 0) lift(P, [[open + 10, dy1], [dx1, dy1], [760, 1920], [open - 520, 1920]], { a: .5 * shaft, blur: 24 });   // daylight on the floor
  // a medicine bowl on a little tray
  piece(P, [[90, 1330], [210, 1330], [196, 1350], [104, 1350]], { seed: 110, tone: .3, smooth: false });
  piece(P, [[112, 1296], [188, 1296], [176, 1330], [124, 1330]], { seed: 111, tone: .2 });
  smudge(P, ell(150, 1298, 36, 7, 12), { a: .8, blur: 1, heavy: true, smooth: false });
}
// the light from the open door laid over everything in its path, people too, as a light pass of the eraser
export function daylight(P, k) {
  if (k > 0) lift(P, [[700, 560], [920, 560], [920, 1182], [760, 1920], [180, 1920]], { a: .26 * k, blur: 30 });
}

// ── little effects ──
// the thud of a fall: dust rubbed up and spreading (k 0..1), and a few quick strokes flicked out from the spot
export function thud(P, x, y, k, s = 1) {
  if (k <= 0 || k >= 1) return;
  const R = mulberry(7), e = 1 - (1 - k) * (1 - k);
  for (let i = 0; i < 6; i++) { const dx = (R() - .5) * 220 * s * e, dy = -R() * 60 * s * e; smudge(P, ell(x + dx, y + dy - 10 * s, (30 + R() * 30) * s * (.5 + e), (14 + R() * 12) * s * (.5 + e), 10), { a: .32 * (1 - k), blur: 8 }); }
  if (k < .55) for (let i = 0; i < 5; i++) { const an = -Math.PI + .3 + i * .6, r0 = 60 * s, r1 = r0 + 50 * s * (.6 + k); line(P, [[x + Math.cos(an) * r0, y - 20 * s + Math.sin(an) * r0], [x + Math.cos(an) * r1, y - 20 * s + Math.sin(an) * r1]], 3.2, { seed: 400 + i, passes: 1, smooth: false, a: 1 - k }); }
}
// the trail a rolling body smears down a slope: the smear along the surface (from 0 to d)
export function smear(P, d, R0, x0 = 985) {
  if (d <= 0) return;
  const pts = []; for (let u = 0; u <= d; u += 30) { const q = along(u, x0); pts.push([q.x + q.nx * R0 * .35, q.y + q.ny * R0 * .35]); }
  const q = along(d, x0); pts.push([q.x + q.nx * R0 * .35, q.y + q.ny * R0 * .35]);
  if (pts.length > 1) line(P, pts, R0 * 1.2, { seed: 501, passes: 2, wob: 6, over: 0, a: .4, heavy: false, blur: 8, t0: .02, t1: .1 });
}

// the shared sample scene (core/sample-scene.js) in charcoal on warm grey paper, for comparing styles side by side
export function sample(P) {
  let sd = 700;
  drawSample(P, {
    sky: () => rub(P, [[0, 0], [P.W, 0], [P.W, P.H], [0, P.H]], { a: .62, a1: .22, y0: 0, y1: 1250, blur: 18, seed: 1, ang: -.1, streaks: 16 }),
    moon: S => { glow(P, MOON.x, MOON.y, 150, { a: .9 }); lift(P, S, { a: .95 }); line(P, S, 3, { seed: 2, closed: true, passes: 2 }); for (let i = 0; i < 7; i++) { const a = -.9 + i * .3; erase(P, [[MOON.x + Math.cos(a) * 175, MOON.y + Math.sin(a) * 175], [MOON.x + Math.cos(a) * 290, MOON.y + Math.sin(a) * 290]], 9, { seed: 50 + i, a: .6 }); } },
    mountain: (S, ridge) => { smudge(P, S, { a: .5, blur: 12, smooth: false }); hatch(P, S, { ang: .9, gap: 13, w: 2, a: .45, seed: 4 }); line(P, ridge, 5, { seed: 5, passes: 3, wob: 3 }); },
    hill: (S, ridge) => { smudge(P, S, { a: .55, blur: 10, smooth: false }); hatch(P, S, { ang: -.4, gap: 11, w: 2, a: .5, seed: 6 }); line(P, ridge, 4.5, { seed: 7, passes: 3, wob: 3 }); },
    ground: S => { lift(P, S, { a: .5, blur: 4 }); const R = mulberry(9); for (let i = 0; i < 12; i++) { const y = 1400 + i * 40 + R() * 20, x = R() * 500; line(P, [[x, y], [x + 300 + R() * 400, y + (R() - .5) * 10]], 2.2, { seed: 70 + i, passes: 1, a: .55 }); } smudge(P, ell(300, 1450, 360, 40, 16), { a: .35, blur: 16 }); },
    house: (pt, S) => {
      if (pt === 'win') { glow(P, 880, 1285, 60, { a: .9 }); lift(P, S, { a: .95 }); }
      else if (pt === 'door') smudge(P, S, { a: .8, blur: 3, heavy: true, smooth: false });
      else if (pt === 'roof') { smudge(P, S, { a: .42, blur: 6, smooth: false }); ROOF_STRAW.forEach((p, i) => line(P, p, 2.2, { seed: 80 + i, passes: 1, a: .7 })); }
      else { lift(P, S, { a: .8 }); shadeIn(P, S, { dx: 16, dy: 10, a: .3, blur: 8 }); }
      line(P, S, pt === 'roof' ? 4 : 3, { seed: sd++, closed: true, passes: 2, smooth: false });
    },
    gotgam: (x, y) => { smudge(P, ell(x, y, 14, 16, 12), { a: .8, blur: 1.5, smooth: false }); line(P, ell(x, y, 14, 16, 12), 2, { seed: sd++, closed: true, passes: 1 }); erase(P, [[x - 6, y - 7], [x - 3, y - 9]], 4, { seed: sd++ }); },
    tiger: (S, role) => { lift(P, S); if (role !== 'belly') smudge(P, S, { a: role === 'legBack' ? .45 : .22, blur: 4, smooth: false }); shadeIn(P, S, { dx: 12, dy: 9, a: .35, blur: 6 }); line(P, S, role === 'belly' ? 2.4 : 3.6, { seed: sd++, closed: true, passes: 2, smooth: false }); },
    tail: S => { lift(P, S); smudge(P, S, { a: .25, blur: 3, smooth: false }); line(P, S, 3, { seed: sd++, closed: true, passes: 2, smooth: false }); },
    stripe: (pts, w) => line(P, pts, w * 1.1, { seed: sd++, passes: 2, wob: 1.5 }),
    dot: ([x, y], r, role) => { if (role === 'eye') { lift(P, ell(x, y, r * 1.2, r * .9, 12)); smudge(P, ell(x + 2, y, r * .5, r * .75, 10), { a: 1, heavy: true, blur: .5, smooth: false }); } else smudge(P, ell(x, y, r, r * .75, 10), { a: .9, heavy: true, blur: .5, smooth: false }); },
  });
  erase(P, [[100, 1236], [250, 1196], [370, 1206]], 12, { seed: 90, a: .7 });   // a light caught along the tiger's back
}
