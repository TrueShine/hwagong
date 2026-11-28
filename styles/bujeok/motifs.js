// bujeok motifs: a world drawn only in vermilion brush lines on yellow talisman paper (cinnabar.js). All characters are original designs.
// Figures are line drawings whose parts turn at the joints. Feet at (x, y), up is negative; look -1 faces left.
import { ell } from '../../core/brush.js';
import { mulberry, clamp } from '../../core/lib.js';
import { drawSample, MOON } from '../../core/sample-scene.js';
import { PAPER, PALE, RED, DEEP, SEAL, paper, stroke, ring, dab, wash, fill, glow, border, column, seal } from './cinnabar.js';

export const PALETTE = {
  paper: PAPER, pale: PALE, stain: '#B5801C', fibre: '#7A5210', red: RED, bright: '#E0452A', deep: DEEP, seal: SEAL, shadow: '#A8301E',
  moon: '#F7E7A8',
};
const C = PALETTE;
const at = (P, x, y, s, look, f) => { const { g } = P; g.save(); g.translate(x, y); g.scale(s * look, s); f(); g.restore(); };
const part = (P, px, py, ang, f) => { const { g } = P; g.save(); g.translate(px, py); g.rotate(ang); f(); g.restore(); };
const L = (P, pts, w, o) => stroke(P, pts, w, o);

// ── the night ──
// the moon: a disc of paler paper inside two rings
export function moon(P, x, y, r, { seed = 3 } = {}) {
  fill(P, ell(x, y, r, r, 48), C.moon, { a: .8 });
  ring(P, x, y, r, r, 9, { seed, dry: .4 }); ring(P, x, y, r * 1.14, r * 1.14, 3, { seed: seed + 1, a0: .6 });
}
// stars: little crosses of cinnabar
export function stars(P, { n = 26, seed = 7, x0 = 110, x1 = P.W - 110, y0 = 140, y1 = 760 } = {}) {
  const R = mulberry(seed);
  for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), r = 5 + R() * 6; L(P, [[x - r, y], [x + r, y]], 2.6, { seed: i, smooth: false, bleed: .6 }); L(P, [[x, y - r], [x, y + r]], 2.6, { seed: i + 50, smooth: false, bleed: .6 }); }
}
// mountain ridges: two or three brush lines, the back ones thinner
export function ridges(P, y, { seed = 1, amp = 150, step = 180, x0 = -200, x1 = P.W + 200, lines = 2 } = {}) {
  const R = mulberry(seed), top = []; for (let x = x0; x <= x1; x += step) top.push([x, y - R() * amp]);
  for (let k = 0; k < lines; k++) L(P, top.map(([x, yy], i) => [x + k * 40, yy + k * 70 + (i % 2) * k * 12]), 9 - k * 3, { seed: seed + k, dry: .4, n: 8 });
}
// a winding path up the pass: two edges
export function path(P, pts, { w = 60, seed = 9 } = {}) {
  L(P, pts.map(([x, y]) => [x, y - w / 2]), 4, { seed }); L(P, pts.map(([x, y]) => [x, y + w / 2]), 5, { seed: seed + 1, dry: .3 });
}
// a pine: a bent trunk and layers of needles (short fans)
export function pine(P, x, y, s = 1, { seed = 4, look = 1 } = {}) {
  const R = mulberry(seed);
  at(P, x, y, s, look, () => {
    L(P, [[0, 0], [-10, -90], [12, -190], [-4, -300]], 12, { seed, dry: .6 }); L(P, [[14, 0], [8, -80], [26, -180]], 5, { seed: seed + 1 });
    for (const [bx, by, bw] of [[-40, -300, 90], [50, -250, 110], [-60, -190, 100], [40, -140, 80]]) {
      L(P, [[0, by + 20], [bx * .5, by + 6], [bx, by]], 5, { seed: seed + bx });
      for (let i = 0; i < 7; i++) { const u = i / 6 - .5, nx = bx + u * bw; L(P, [[nx, by - 4], [nx + 10, by - 26 - R() * 8]], 3, { seed: seed + i + by, t0: .3, smooth: false }); L(P, [[nx, by - 4], [nx - 14 * u - 4, by + 12]], 2.4, { seed: seed + i * 3 + by, smooth: false }); }
    }
  });
}
// a thatched house: a round roof, walls, a paper door with its lattice. talisman 0..1 pastes a talisman on the door; win 0..1 lights the window
export function house(P, x, y, s = 1, { seed = 6, talisman = 0, look = 1, win = 0 } = {}) {
  at(P, x, y, s, look, () => {
    L(P, [[-190, -150], [-150, -230], [-40, -262], [90, -258], [190, -214], [214, -150]], 11, { seed, dry: .5 });
    L(P, [[-206, -150], [0, -142], [222, -150]], 6, { seed: seed + 1 });
    for (let i = 0; i < 7; i++) L(P, [[-150 + i * 52, -150], [-130 + i * 44, -200], [-110 + i * 38, -240]], 2.4, { seed: seed + 10 + i, bleed: .5 });
    L(P, [[-170, -146], [-170, 0]], 6, { seed: seed + 2, smooth: false }); L(P, [[190, -146], [190, 0]], 6, { seed: seed + 3, smooth: false });
    L(P, [[-200, 2], [220, 0]], 7, { seed: seed + 4, smooth: false, dry: .4 });
    L(P, [[-110, -120], [-110, -4], [-10, -4], [-10, -120], [-110, -120]], 4.5, { seed: seed + 5, smooth: false });   // the door
    for (const v of [-80, -40]) L(P, [[v + .5, -118], [v, -6]], 2, { seed: seed + v, smooth: false, bleed: .4 });
    for (const v of [-90, -60, -30]) L(P, [[-108, v], [-12, v]], 2, { seed: seed - v, smooth: false, bleed: .4 });
    L(P, [[40, -110], [150, -110], [150, -40], [40, -40], [40, -110]], 4, { seed: seed + 6, smooth: false });   // a window
    L(P, [[95, -108], [95, -42]], 2, { seed: seed + 7, smooth: false, bleed: .4 }); L(P, [[42, -75], [148, -75]], 2, { seed: seed + 8, smooth: false, bleed: .4 });
    if (win > 0) glow(P, 95, -75, 80, .25 * win);
    if (talisman > 0) charm(P, -60, -62, .55, { reveal: talisman, seed: seed + 9 });
  });
}
// a small talisman on paler paper with its own double border, decorative column and seal mark; centred at (x, y), 100x200 at s = 1
export function charm(P, x, y, s = 1, { reveal = 1, seed = 3, tilt = 0 } = {}) {
  const { g } = P; if (reveal <= 0) return;
  g.save(); g.translate(x, y); g.rotate(tilt); g.scale(s, s);
  fill(P, [[-50, -100], [50, -100], [50, 100], [-50, 100]], C.pale, { a: Math.min(1, reveal * 3) });
  const r = Math.min(1, reveal * 1.5);
  L(P, [[-44, -94], [44, -94], [44, 94], [-44, 94], [-44, -94]], 4, { seed, smooth: false, reveal: r, bleed: .5 });
  L(P, [[-36, -86], [36, -86], [36, 86], [-36, 86], [-36, -86]], 1.6, { seed: seed + 1, smooth: false, reveal: r, bleed: .4 });
  column(P, 0, -78, 140, { seed, w: 4.6, screen: false, reveal: Math.max(0, reveal * 1.5 - .4) });
  if (reveal > .8) { g.save(); g.globalAlpha *= (reveal - .8) / .2; g.fillStyle = C.seal; g.fillRect(-14, 62, 28, 24); g.strokeStyle = C.pale; g.lineWidth = 2; g.beginPath(); g.arc(0, 74, 6, 0, 6.283); g.stroke(); g.restore(); }
  g.restore();
}
// wind: long thin strokes drifting across with t (always the same for the same t)
export function wind(P, t, { n = 6, seed = 12, y0 = 300, y1 = 1300, a = .8 } = {}) {
  const R = mulberry(seed), { W } = P;
  for (let i = 0; i < n; i++) {
    const y = y0 + R() * (y1 - y0), sp = 60 + R() * 80, ph = R(), x = ((ph + t * sp / (W + 600)) % 1) * (W + 600) - 300, l = 160 + R() * 160;
    L(P, [[x, y], [x + l * .4, y - 18], [x + l * .8, y - 6], [x + l, y - 26], [x + l * 1.06, y - 44]], 3, { seed: seed + i, a: a * .7, dry: .6, bleed: .5 });
  }
}

// ── the fox ──
// nine tails: long flowing brush strokes from one root, fanned (spread, radians, around base), waving with t; reveal draws them on one by one;
// whirl 0..1 winds them round the root (the turning into a woman)
export function tails(P, x, y, s = 1, { n = 9, t = 0, spread = 2.5, base = -2.3, len = 260, w = 24, wave = 1, reveal = 1, whirl = 0, look = 1, seed = 30, a = 1, col = RED, bleed = 1, dry = .2 } = {}) {
  at(P, x, y, s, look, () => {
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) - .5 : 0, sd = i % 2 ? -1 : 1, a0 = base + spread * u + whirl * 3.2, ln = len * (.8 + .3 * Math.cos(u * 2.6)) * (1 - whirl * .45), r = clamp((reveal * (n + 2) - i) / 3);
      const pts = Array.from({ length: 8 }, (_, k) => {   // an S: out one way, back the other, a flick at the tip
        const v = k / 7, an = a0 + sd * .35 * Math.sin(v * Math.PI * 1.3) + whirl * 1.8 * v * v + wave * .18 * Math.sin(t * 1.7 + i * .9 + v * 2.6) * v + (k === 7 ? -.5 * sd : 0);
        return [Math.cos(a0) * 10 + Math.cos(an) * ln * v, Math.sin(a0) * 10 + Math.sin(an) * ln * v];
      });
      L(P, pts, w, { seed: seed + i, reveal: r, t0: .35, t1: .45, min: .04, dry, a, col, bleed });
    }
  });
}
// the fox: a slim body in a few lines, pointed ears, a long snout. pose: head (radians), step (-1..1), crouch (0..1), leap (0..1 stretches it),
// eye (0..1 open), glint (0..1 the eye flashes). The tails are drawn first, behind the body, with tails(...) options in tl.
export const FOX = { head: 0, step: 0, crouch: 0, leap: 0, eye: 1, glint: 0 };
export function fox(P, x, y, s = 1, pose = {}, { look = 1, t = 0, tl = {}, seed = 40 } = {}) {
  const p = { ...FOX, ...pose };
  at(P, x, y, s, look, () => {
    const { g } = P; g.translate(0, p.crouch * 24); g.rotate(-p.leap * .35);
    tails(P, -96, -86, 1, { t, seed: seed + 50, ...tl });
    const leg = (lx, a, pts) => part(P, lx, -60, a, () => L(P, pts, 5, { seed: seed + lx }));
    leg(-70, p.step * .4 - p.leap * .6, [[0, 0], [-10, 30], [-4, 60], [10, 60]]); leg(-46, -p.step * .4 - p.leap * .4, [[0, 0], [-6, 30], [0, 60], [14, 60]]);
    leg(80, -p.step * .4 + p.leap * .9, [[0, 0], [4, 32], [6, 60], [20, 60]]); leg(60, p.step * .4 + p.leap * .7, [[0, 0], [-2, 30], [2, 60], [16, 60]]);
    L(P, [[-104, -88], [-50, -116], [20, -118], [72, -110]], 7, { seed, dry: .4 });   // the back
    L(P, [[-100, -84], [-110, -68], [-94, -56]], 5, { seed: seed + 1 });
    L(P, [[90, -96], [86, -60], [20, -52], [-60, -56], [-96, -66]], 5, { seed: seed + 2 });   // chest and belly
    part(P, 82, -112, p.head, () => {
      L(P, [[-8, 4], [8, -30], [32, -46], [62, -42], [86, -30], [104, -24]], 6, { seed: seed + 3 });   // brow to snout
      L(P, [[104, -24], [80, -12], [46, -8], [10, 12]], 5, { seed: seed + 4 });   // the jaw
      L(P, [[16, -38], [10, -84], [38, -46]], 4.5, { seed: seed + 5, smooth: false });
      L(P, [[42, -46], [52, -90], [64, -42]], 4.5, { seed: seed + 6, smooth: false });
      L(P, [[50, -30], [60, -32 + (1 - p.eye) * 2], [70, -36]], 3.2 + p.glint * 2, { seed: seed + 7, smooth: false });
      if (p.glint > 0) dab(P, 60, -32, 4 + p.glint * 5);
      dab(P, 104, -24, 5);
    });
  });
}
// the fox's shadow on the ground under the moon, falling to the right: diluted cinnabar, the woman's shape with tails growing out (k 0..1)
export function shadow(P, x, y, s = 1, { k = 0, t = 0, look = 1 } = {}) {
  const { g } = P; g.save(); g.translate(x, y); g.scale(s, s); g.transform(1, 0, .9 * look, .3, 0, 0);
  wash(P, [[-64, 0], [64, 0], [36, 180], [30, 240], [-30, 240], [-36, 180]], { a: .45, blur: 7, col: C.shadow });
  wash(P, ell(2, 272, 26, 30, 12), { a: .45, blur: 7, col: C.shadow });
  if (k > 0) tails(P, 0, 110, 1, { base: Math.PI / 2, spread: 2.7, len: 300 * k, w: 44, t, wave: 1, reveal: Math.min(1, k * 1.4), a: .6, col: C.shadow, bleed: 2.2, seed: 80 });
  g.restore();
}
// ── people ──
export const POSE = { armF: .15, armB: -.1, head: 0, lean: 0, step: 0, mouth: 0, eye: 1, smile: 0, glint: 0 };
const face = (P, p, seed, { slant = 0 } = {}) => {
  ring(P, 4, -30, 23, 28, 4.5, { seed, a0: -1.2 });
  if (p.eye > 1.3) { ring(P, 16, -34, 4.5, 5.5, 2.6, { seed: seed + 1 }); dab(P, 16, -34, 2); }   // wide with fright
  else L(P, [[10, -33 + slant * 2], [17, -34 - slant * 2 + (1 - p.eye) * 3], [23, -36 - slant * 4]], 3.2, { seed: seed + 1, smooth: false });
  if (p.glint > 0) dab(P, 17, -34, 2 + p.glint * 5);   // a fox's eye catching the moon
  if (p.mouth > .1) ring(P, 18, -14, 4, 2 + p.mouth * 5, 2.4, { seed: seed + 2 });
  else L(P, [[12, -14 + p.smile], [18, -12 - p.smile * 1.5], [23, -14 + p.smile]], 2.4, { seed: seed + 2 });
};
// kind 'agassi' (the fox as a young woman: long skirt, short jacket with a ribbon, hair in a bun with a pin; ears and tl give her away)
// or 'chonggak' (the young man: jacket and trousers, a long braid with a ribbon). hold: 'lantern' or 'charm' in the front hand, holdK 0..1
export function person(P, x, y, s = 1, pose = {}, { kind = 'chonggak', look = 1, t = 0, hold = null, holdK = 1, ears = 0, tl = null, seed = 100 } = {}) {
  const p = { ...POSE, ...pose };
  at(P, x, y, s, look, () => {
    const { g } = P; g.translate(0, -150); g.rotate(p.lean); g.translate(0, 150);
    if (tl) tails(P, -24, -140, .8, { t, seed: seed + 70, base: -2.3, spread: 2.2, len: 250, ...tl });
    const arm = (px, a, front) => part(P, px, -232, a, () => {
      L(P, [[-8, 0], [-12, 44], [-14, 80]], 4.5, { seed: seed + px + 1 }); L(P, [[10, 0], [12, 44], [12, 80]], 4.5, { seed: seed + px + 2 });
      L(P, [[-18, 80], [16, 82]], 4, { seed: seed + px + 3, smooth: false }); ring(P, -1, 92, 8, 8, 3, { seed: seed + px + 4 });
      if (front && hold === 'lantern') part(P, -1, 92, -a - p.lean, () => {   // it hangs straight down whatever the arm does
        L(P, [[0, 0], [1, 28]], 2.4, { seed: seed + 5, smooth: false });
        L(P, [[-20, 30], [22, 30]], 4, { seed: seed + 6, smooth: false }); ring(P, 1, 58, 20, 28, 4, { seed: seed + 7 }); L(P, [[-14, 86], [16, 86]], 4, { seed: seed + 8, smooth: false });
        dab(P, 1, 60, 5, 8); glow(P, 1, 58, 110, .22 * holdK);
      });
      if (front && hold === 'charm') part(P, -1, 92, -a - p.lean, () => charm(P, 0, -52, .55, { reveal: holdK, seed: seed + 9 }));   // held up by its foot
    });
    arm(-28, p.armB, false);
    if (kind === 'agassi') {
      L(P, [[-26, -184], [-44, -92], [-70, -4]], 5, { seed: seed + 10 }); L(P, [[26, -184], [42, -92], [66, -4]], 5, { seed: seed + 11 });
      L(P, [[-72, -4], [-24, 4], [22, -2], [68, -4]], 5.5, { seed: seed + 12, dry: .4 });
      L(P, [[-6, -176], [-14, -70], [-20, -8]], 2.6, { seed: seed + 13 }); L(P, [[12, -176], [18, -70], [26, -8]], 2.6, { seed: seed + 14 });
      L(P, [[-32, -236], [0, -246], [32, -236]], 5, { seed: seed + 15 }); L(P, [[-32, -234], [-36, -192]], 4.5, { seed: seed + 16 }); L(P, [[32, -234], [36, -192]], 4.5, { seed: seed + 17 });
      L(P, [[-40, -190], [0, -182], [40, -192]], 5, { seed: seed + 18 }); L(P, [[-6, -244], [8, -220], [22, -196]], 3.4, { seed: seed + 19 });
      L(P, [[10, -214], [18, -180], [12, -150]], 3.6, { seed: seed + 20, dry: .5 }); L(P, [[12, -214], [28, -186], [30, -160]], 3.6, { seed: seed + 21, dry: .5 });
    } else {
      for (const [lx, a] of [[-14, -p.step * .35], [14, p.step * .35]]) part(P, lx, -132, a, () => {
        L(P, [[-14, 0], [-20, 62], [-12, 116]], 4.5, { seed: seed + lx + 30 }); L(P, [[14, 0], [18, 62], [12, 116]], 4.5, { seed: seed + lx + 31 });
        L(P, [[-16, 112], [14, 112]], 3.5, { seed: seed + lx + 32, smooth: false }); L(P, [[-16, 126], [16, 124], [32, 130]], 5, { seed: seed + lx + 33 });
      });
      L(P, [[-34, -244], [0, -252], [34, -244]], 5, { seed: seed + 40 }); L(P, [[-36, -242], [-40, -136]], 5, { seed: seed + 41 }); L(P, [[36, -242], [40, -136]], 5, { seed: seed + 42 });
      L(P, [[-42, -134], [0, -128], [42, -136]], 5, { seed: seed + 43, dry: .3 }); L(P, [[-4, -250], [10, -222], [24, -190]], 3.6, { seed: seed + 44 });
      L(P, [[14, -206], [22, -176]], 3, { seed: seed + 45, smooth: false });
    }
    part(P, 0, -250, p.head, () => {
      face(P, p, seed + 50, { slant: kind === 'agassi' ? 1 : 0 });
      if (kind === 'agassi') {
        L(P, [[-20, -38], [-6, -58], [16, -60], [28, -44]], 10, { seed: seed + 55, t0: .2, t1: .2 });
        ring(P, -26, -30, 11, 10, 6, { seed: seed + 56 }); L(P, [[-46, -32], [-6, -30]], 3, { seed: seed + 57, smooth: false });
        if (ears > 0) { L(P, [[-6, -54], [-14, -54 - 34 * ears], [8, -60]], 4.5, { seed: seed + 58, smooth: false }); L(P, [[12, -60], [22, -60 - 34 * ears], [28, -50]], 4.5, { seed: seed + 59, smooth: false }); }
      } else {
        L(P, [[-22, -40], [-6, -60], [20, -58], [28, -40]], 9, { seed: seed + 55, t0: .2, t1: .2 });
        L(P, [[-22, -26], [-34, 10], [-38, 60], [-36, 104]], 6, { seed: seed + 56 });
        for (let i = 0; i < 6; i++) { const v = 8 + i * 16; L(P, [[-40, v], [-30, v + 8]], 2.6, { seed: seed + 60 + i, smooth: false, bleed: .5 }); }
        L(P, [[-36, 104], [-46, 128]], 4, { seed: seed + 67 }); L(P, [[-36, 104], [-24, 126]], 4, { seed: seed + 68 });
      }
    });
    arm(28, p.armF, true);
  });
}

// the shared sample scene (core/sample-scene.js) in cinnabar on talisman paper, for comparing styles side by side
export function sample(P) {
  const rb = (S, w, closed = true) => stroke(P, closed ? S.concat([S[0]]) : S, w, { smooth: false, seed: S.length, t0: .04, t1: .06, min: .5, jit: .2 });
  paper(P);
  drawSample(P, {
    sky: () => {},
    moon: S => { rb(S, 8); ring(P, MOON.x, MOON.y, 160, 160, 3, { seed: 2 }); },
    mountain: (S, ridge) => stroke(P, ridge, 8, { seed: 3, dry: .5 }), hill: (S, ridge) => stroke(P, ridge, 6, { seed: 4, dry: .4 }),
    ground: () => stroke(P, [[100, 1380], [540, 1372], [980, 1384]], 9, { seed: 5, dry: .5 }),
    house: (pt, S) => rb(S, pt === 'roof' ? 8 : 5),
    gotgam: (x, y) => dab(P, x, y, 13, 15),
    tiger: (S, role) => rb(S, role === 'belly' ? 4 : 7), tail: S => rb(S, 6),
    stripe: (pts, w) => stroke(P, pts, w * 1.1, { seed: 70, dry: .5 }),
    dot: ([x, y], r) => dab(P, x, y, r, r * .75),
  });
  column(P, 255, 400, 620, { seed: 2 });
  seal(P, 205, 1050, 100);
  border(P);
}
