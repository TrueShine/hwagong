// dancheong motifs: the sets and characters of the demo, every one laid as dancheong shapes (banded.js: base coat, graded bands from the edge
// inwards, white and black lines). All characters are original designs. Figures are jointed: each part turns at its joint (core/brush.js at,
// part). Feet at (x, y), up is negative. Motifs draw only with banded.js (dan, rule, dot, paintOn) so they can be painted on in order.
import { ell, at, part, strokePoly, spline } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';
import { drawSample } from '../../core/sample-scene.js';
import { GACHIL, INK, WHITE, RAMP, dan, rule, dot, rosette, leaf, stripe, cloud, waves, painting, paintOn } from './banded.js';

export const PALETTE = {
  gachil: GACHIL, ink: INK, white: WHITE, red: '#B5362A', ultra: '#24418A', sky: '#4F7CC4', green: '#2F7A5C', leaf: '#1F4A38',
  yellow: '#D79A2B', brick: '#7A3426', pink: '#D08470', purple: '#6B3360',
};
const E = (cx, cy, rx, ry, n = 16, rot = 0) => ell(cx, cy, rx, ry, n, rot);
const R0 = { raw: true };

// ── people and animals ──
// the rabbit (토끼): white with pink ears and cheeks, faces right. pose: ear 0 up → 1 drooping, eye 1 open → 0 shut, big 0..1 (shock: wide
// eyes, ears straight up), mouth 0..1, armF/armB (rad), head (rad), lean (rad), squash (+ squashed, − stretched for a jump)
export const BUNNY = { ear: 0, eye: 1, big: 0, mouth: 0, armF: 0, armB: 0, head: 0, lean: 0, squash: 0 };
export function rabbit(P, x, y, s = 1, pose = {}, { look = 1 } = {}) {
  const p = { ...BUNNY, ...pose }, W = { ...R0, from: 1, bw: 8 };
  at(P, x, y, s, look, () => {
    const { g } = P; g.scale(1 + p.squash * .14, 1 - p.squash * .14); g.rotate(p.lean);
    const arm = (px, a) => part(P, px, -160, a, () => dan(P, E(0, 42, 17, 46, 14), 'white', { ...W, bw: 6 }));
    arm(-16, p.armB);
    dan(P, E(-40, -14, 48, 18, 14), 'white', { ...W, bw: 6 });   // the far foot
    dan(P, E(-80, -86, 28, 26, 12), 'white', { ...W, from: 2, bw: 6 });   // tail
    dan(P, E(-6, -98, 74, 94, 24), 'white', { ...W, bw: 10 });   // body
    dan(P, E(22, -86, 38, 58, 16), 'white', { ...W, from: 3, steps: 2, bw: 5, lw: .6 });   // belly
    dan(P, E(40, -12, 46, 17, 14), 'white', { ...W, bw: 6 });   // the near foot
    part(P, 6, -176, p.head, () => {
      const up = -.22 + p.big * .2 - p.ear * 1.9;
      for (const [ex, ey, k] of [[-26, -84, -.28], [8, -92, 0]]) part(P, ex, ey, up + k, () => {
        dan(P, E(0, -74, 25, 82, 20), 'white', { ...W, bw: 7 }); dan(P, E(3, -68, 11, 58, 14), 'pink', { ...R0, from: 2, steps: 2, bw: 4, lw: .6 });
      });
      dan(P, E(16, -46, 68, 60, 24), 'white', { ...W, bw: 9 });   // head
      dan(P, E(50, -22, 16, 10, 10), 'pink', { ...R0, from: 2, steps: 2, bw: 3, lw: .5 });   // cheek
      if (p.eye > .25) dot(P, 42, -60, 9 * (1 + p.big * .5) * Math.min(1, p.eye * 1.3), { rim: 3 + p.big * 7 });
      else rule(P, [[30, -58], [42, -54], [54, -58]], { lw: .7 });
      dot(P, 82, -44, 7, { col: RAMP.pink[0] });   // nose
      if (p.mouth > .08) dan(P, E(68, -22, 9, 3 + 11 * p.mouth, 12), 'red', { ...R0, steps: 2, bw: 3, lw: .6 });
      else rule(P, [[60, -26], [68, -20], [76, -26]], { lw: .6 });
    });
    arm(28, p.armF);
  });
}
// the terrapin (자라): a green shell with plates, an ochre head on a long neck that stretches, faces right. pose: neck 0..1 (stretched out),
// head (rad), paddle −1..1 (flippers), eye 1 open → 0 shut, mouth 0..1, droop 0..1 (neck and head sag: let down)
export const TERRAPIN = { neck: 0, head: 0, paddle: 0, eye: 1, mouth: 0, droop: 0 };
export function terrapin(P, x, y, s = 1, pose = {}, { look = 1 } = {}) {
  const p = { ...TERRAPIN, ...pose }, Y = { from: 1, bw: 6 };
  at(P, x, y, s, look, () => {
    const flip = (px, py, a, big) => part(P, px, py, a, () => dan(P, [[0, -8], [-40 * big, 14], [-78 * big, 44], [-60 * big, 58], [-14, 26]], 'yellow', Y));
    flip(-110, -34, .25 + p.paddle * .45, 1); flip(110, -40, -.9 - p.paddle * .45, .9);   // far flippers
    const hx = 176 + p.neck * 96 - p.droop * 20, hy = -74 - p.neck * 70 + p.droop * 26;
    dan(P, [[-178, -40], [-208, -28], [-176, -20]], 'yellow', { ...Y, raw: true });   // tail
    dan(P, [[100, -40], [110, -104], [hx - 6, hy - 26], [hx + 6, hy + 24]], 'yellow', { ...Y, n: 4 });   // neck
    part(P, hx, hy, p.head + p.droop * .55, () => {
      dan(P, E(30, 0, 48, 32, 18), 'yellow', { ...R0, from: 1, bw: 7 });
      if (p.eye > .3) dot(P, 44, -12, 7, { rim: 3 }); else rule(P, [[36, -10], [52, -10]], { lw: .6 });
      rule(P, [[36, -20], [54, -24]], { lw: .5 });   // a heavy lid: it always looks a little sleepy
      dot(P, 74, -6, 3);
      if (p.mouth > .08) dan(P, E(58, 12, 14, 2 + 7 * p.mouth, 10), 'red', { ...R0, steps: 2, bw: 3, lw: .5 }); else rule(P, [[44, 12], [72, 10]], { lw: .55 });
    });
    const dome = Array.from({ length: 25 }, (_, i) => { const a = Math.PI + i / 24 * Math.PI; return [Math.cos(a) * 178, -42 + Math.sin(a) * 116]; });
    dan(P, dome, 'green', { raw: true, bw: 12 });   // the shell
    dan(P, E(0, -104, 50, 40, 6), 'green', { ...R0, from: 2, steps: 2, bw: 6, lw: .8 });   // plates (귀갑)
    for (const sd of [-1, 1]) dan(P, [[sd * 62, -128], [sd * 120, -110], [sd * 150, -64], [sd * 70, -60], [sd * 52, -92]], 'green', { ...R0, from: 2, steps: 2, bw: 6, lw: .8 });
    dan(P, [[-182, -50], [182, -50], [166, -22], [-166, -22]], 'yellow', { raw: true, steps: 2, bw: 6 });   // the rim
    flip(-96, -26, .1 - p.paddle * .45, 1.05); flip(120, -30, -.5 + p.paddle * .45, 1);   // near flippers
  });
}
// the Dragon King (용왕): a red robe with a gold roundel and a jade belt, a long white beard, whiskers, two small horns and a black winged cap,
// faces right. pose: armF/armB (rad), head (rad), lean (rad), mouth 0..1, eye 1 open → 0 shut (0.5: sick and sleepy), brow −1 (worried) .. 1 (angry).
// t moves the whiskers.
export const KING = { armF: 0, armB: 0, head: 0, lean: 0, mouth: 0, eye: 1, brow: 0 };
export function king(P, x, y, s = 1, pose = {}, { look = 1, t = 0 } = {}) {
  const p = { ...KING, ...pose };
  at(P, x, y, s, look, () => {
    const { g } = P; g.translate(0, -200); g.rotate(p.lean); g.translate(0, 200);
    const sleeve = (px, a) => part(P, px, -356, a, () => { dan(P, E(8, 184, 24, 20, 14), 'pink', { ...R0, from: 1, bw: 6 }); dan(P, [[-30, -4], [34, -8], [50, 110], [70, 160], [8, 172], [-52, 166], [-40, 110]], 'red', { from: 1, bw: 10, n: 5 }); dan(P, [[-52, 150], [70, 144], [72, 166], [-54, 172]], 'blue', { raw: true, from: 1, steps: 2, bw: 5, lw: .8 }); });   // a wide sleeve with a blue cuff
    sleeve(-64, p.armB);
    dan(P, [[-128, 0], [128, 0], [100, -250], [72, -384], [-72, -384], [-100, -250]], 'red', { bw: 14, n: 4 });   // robe
    dan(P, [[-126, -4], [126, -4], [120, -62], [-120, -62]], 'blue', { raw: true, from: 1, steps: 2, bw: 8 });   // hem
    dan(P, [[-96, -232], [96, -232], [93, -264], [-93, -264]], 'green', { raw: true, from: 1, steps: 2, bw: 6 });   // jade belt
    rosette(P, 4, -322, 40, { hues: ['yellow', 'yellow', 'red', 'yellow'], petals: 8, lw: .7 });   // gold roundel (a flower, not a dragon)
    part(P, 0, -384, p.head, () => {
      const wob = Math.sin(t * 3.1) * 8, wob2 = Math.sin(t * 2.4 + 1) * 8;
      dan(P, [[-30, -40], [44, -40], [40, 30], [10, 96], [-14, 40]], 'white', { from: 1, bw: 8 });   // beard
      for (const sd of [-1, 1]) dan(P, [[-12 + sd * 22, -120], [-30 + sd * 34, -186], [-16 + sd * 32, -190], [-2 + sd * 22, -124]], 'yellow', { raw: true, from: 1, steps: 2, bw: 5, lw: .8 });   // horns
      dan(P, E(8, -66, 68, 66, 24), 'pink', { ...R0, from: 1, bw: 9 });   // face
      dan(P, [[-66, -104], [70, -104], [62, -148], [30, -170], [-24, -170], [-56, -150]], 'ink', { lw: .8, n: 4 });   // cap (익선관)
      for (const sd of [-1, 1]) dan(P, E(-52 + sd * 10, -150, 16, 24, 12, sd * .4), 'ink', { ...R0, lw: .7 });
      const bh = 10 * p.brow;
      rule(P, [[16, -100 + bh], [36, -98 - bh * .4], [56, -102 - bh]], { lw: 1.4 });   // brow
      if (p.eye > .3) dot(P, 40, -80, 10 * Math.min(1, p.eye), { rim: 5 }); else rule(P, [[30, -78], [42, -74], [54, -78]], { lw: .8 });
      dan(P, E(62, -54, 18, 13, 12), 'pink', { ...R0, steps: 2, bw: 4, lw: .8 });   // nose
      rule(P, [[66, -48], [110, -66 + wob], [150, -40 + wob], [176, -70 + wob]], { lw: .9 });   // whiskers
      rule(P, [[62, -42], [100, -24 + wob2], [128, -2 + wob2], [160, -14 + wob2]], { lw: .9 });
      if (p.mouth > .08) dan(P, E(46, -24, 18, 4 + 16 * p.mouth, 14), 'red', { ...R0, steps: 2, bw: 4, lw: .8 }); else rule(P, [[30, -26], [46, -22], [60, -26]], { lw: .8 });
    });
    sleeve(60, p.armF);
  });
}
// a fish (물고기) of the palace: a small banded body and tail, faces right; t flicks the tail
export function fish(P, x, y, s = 1, { hue = 'yellow', look = 1, t = 0 } = {}) {
  at(P, x, y, s, look, () => {
    part(P, -46, 0, Math.sin(t * 9) * .3, () => dan(P, [[4, 0], [-40, -30], [-30, 0], [-40, 30]], hue, { raw: true, from: 1, steps: 2, bw: 5 }));
    dan(P, E(0, 0, 54, 30, 18), hue, { ...R0, bw: 7 }); dot(P, 28, -6, 5, { rim: 2 });
    rule(P, [[-4, -24], [6, 0], [-4, 24]], { lw: .6 });
  });
}
// the liver the rabbit tells about, drying on a rock
export function liver(P, x, y, s = 1) {
  at(P, x, y, s, 1, () => {
    dan(P, [[-62, 0], [-52, -32], [-12, -42], [30, -36], [64, -14], [58, 12], [18, 18], [-22, 14]], 'brick', { from: 1, bw: 9 });
    rule(P, [[-30, -22], [0, -28], [24, -24]], { lw: .6 });
  });
}

// ── sets (design coordinates, a 1080x1920 frame; they reach beyond it so the camera can move) ──
const field = (P, hue, o) => stripe(P, -600, 1680, 0, 1920, hue, { bw: 16, ...o });
// bubbles rising: seeded, the same for the same t
export function bubbles(P, t, { x0 = 0, x1 = 1080, y0 = 200, y1 = 1500, n = 14, seed = 3, speed = 90 } = {}) {
  const R = mulberry(seed);
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * (x1 - x0), sp = speed * (.6 + R() * .8), r = 8 + R() * 14, h = y1 - y0, y = y1 - ((R() * h + t * sp) % h);
    dan(P, E(x + Math.sin(t * 2 + i) * 10, y, r, r, 12), 'white', { ...R0, from: 3, steps: 2, bw: 3, lw: .5 });
  }
}
// the Dragon Palace under the sea: water seen behind, eaves of rafter ends, a painted beam, two red pillars, a stone floor
export function palace(P, t, { pillars = [130, 950] } = {}) {
  field(P, 'blue', { from: 1, steps: 2 });
  cloud(P, 300, 640, 1.1); cloud(P, 820, 820, .8, { hues: ['green', 'red', 'yellow'] });
  bubbles(P, t, { y0: 440, y1: 1300 });
  stripe(P, -600, 1680, 176, 70, 'green', { steps: 2 });   // under the eaves
  for (let x = -40; x <= 1120; x += 64) { dan(P, [[x - 24, 190], [x + 24, 190], [x + 24, 236], [x - 24, 236]], 'green', { raw: true, from: 1, steps: 2, bw: 6, lw: .7 }); dot(P, x, 213, 7, { col: RAMP.yellow[1], rim: 2 }); }   // square rafter ends (부연)
  for (let x = -8; x <= 1120; x += 64) for (const [r, h, o] of [[30, 'blue', {}], [21, 'white', { from: 2 }], [13, 'red', {}]]) dan(P, E(x, 282, r, r, 18), h, { ...R0, steps: 2, bw: 4, lw: .7, ...o });   // round rafter ends (연목)
  stripe(P, -600, 1680, 322, 96, 'green', { steps: 3, bw: 10 });   // the beam (창방)
  for (const px of pillars) { rosette(P, px, 370, 40, { hues: ['red', 'yellow', 'blue', 'yellow'], petals: 6 }); leaf(P, px - 100, 370, 90, 34, 0, 'blue', { from: 1 }); leaf(P, px + 100, 370, 90, 34, Math.PI, 'blue', { from: 1 }); }
  dan(P, [[300, 344], [780, 344], [780, 396], [300, 396]], 'blue', { raw: true, from: 1, bw: 8 });   // the beam's middle (계풍)
  for (const px of pillars) { dan(P, [[px - 44, 418], [px + 44, 418], [px + 44, 1360], [px - 44, 1360]], 'brick', { raw: true, bw: 12 }); dan(P, [[px - 60, 418], [px + 60, 418], [px + 44, 470], [px - 44, 470]], 'green', { raw: true, steps: 2, bw: 6 }); }
  dan(P, [[-600, 1330], [1680, 1330], [1680, 1920], [-600, 1920]], 'white', { raw: true, from: 1, bw: 12 });   // stone floor
  for (const y of [1400, 1470]) rule(P, [[-600, y], [1680, y]], { smooth: false, lw: .6 });
}
// the shore: pale sky, a sun rosette, clouds, waves of the sea on the right, a green hill on the left with a flat rock and flowers
export function shore(P, t) {
  field(P, 'blue', { from: 2, steps: 3, bw: 40 });
  rosette(P, 860, 400, 84, { hues: ['red', 'yellow', 'red', 'yellow'], petals: 12, rot: t * .2 });
  cloud(P, 260, 420, 1.4); cloud(P, 690, 640, 1.0, { hues: ['green', 'red', 'yellow'] }); cloud(P, 180, 760, .8, { hues: ['red', 'yellow', 'green'] });
  waves(P, 200, 1300, 1060, 62, { rows: 7, t, speed: 26 });
  dan(P, [[-300, 980], [60, 880], [300, 900], [500, 1010], [620, 1220], [640, 1600], [-300, 1600]], 'green', { bw: 16, n: 6 });   // hill
  dan(P, [[160, 1010], [210, 968], [380, 960], [440, 1000], [420, 1034], [180, 1040]], 'white', { from: 1, bw: 8, n: 4 });   // the flat rock
  rule(P, [[260, 978], [290, 1000], [282, 1026]], { lw: .6 });
  for (const [fx, fy, r] of [[70, 1120, 20], [520, 1180, 18], [120, 1300, 24], [440, 1340, 20]]) rosette(P, fx, fy, r, { hues: ['red', 'yellow', 'pink', 'yellow'], petals: 6, lw: .6 });
}
// under the sea: deep water, a band of surface waves high up, seaweed swaying, stones on the floor; a wide world (x 0..2400) for a pan
export function seabed(P, t) {
  stripe(P, -600, 3000, 0, 1920, 'blue', { from: 0, steps: 3, bw: 20 });
  waves(P, -600, 3000, 300, 70, { rows: 2, t, speed: 20 });
  bubbles(P, t, { x0: 0, x1: 2400, y0: 500, y1: 1500, n: 26, seed: 9 });
  const R = mulberry(31);
  for (let i = 0; i < 14; i++) {
    const x = i * 180 + R() * 80, h = 260 + R() * 260, sw = Math.sin(t * 1.6 + i) * 30, hue = i % 3 ? 'green' : 'purple';
    dan(P, [[x - 16, 1540], [x - 30 + sw * .4, 1540 - h * .5], [x + sw - 6, 1540 - h], [x + 12 + sw * .5, 1540 - h * .5], [x + 16, 1540]], hue, { from: 1, bw: 6, n: 5 });
  }
  for (let i = 0; i < 7; i++) { const x = 160 + i * 360 + R() * 60, r = 50 + R() * 40; dan(P, E(x, 1520, r * 1.6, r, 14), i % 2 ? 'brick' : 'white', { ...R0, from: 1, bw: 8 }); }
}
// a round picture (the rabbit's tale): a ring of petals and a disc, and inside it the shore with the liver drying on the rock. k 0..1 paints it
// on from the outside in; out 0..1 closes it (it shrinks away to its centre)
export function medallion(P, x, y, r, k, { t = 0, out = 0 } = {}) {
  const z = 1 - out * out, { g: g0 } = P; if (z <= 0) return;
  g0.save(); g0.translate(x, y); g0.scale(z, z); g0.translate(-x, -y);
  paintOn(P, k, () => {
    const n = 18, petal = a => { const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [x + c * u - s * v, y + s * u + c * v], w = Math.PI * r / n * .9; return [q(r * .92, 0), q(r * 1.04, -w), q(r * 1.2, 0), q(r * 1.04, w)]; };
    for (let i = 0; i < n; i++) dan(P, petal(i / n * 6.283), i % 2 ? 'red' : 'green', { bw: 5, lw: .8 });
    const disc = dan(P, E(x, y, r, r, 48), 'blue', { ...R0, from: 2, steps: 3, bw: 10 });
    const { g } = P; g.save(); if (disc && painting(P)) g.clip(disc);
    rosette(P, x + r * .45, y - r * .45, r * .22, { hues: ['red', 'yellow', 'red', 'yellow'], petals: 10, rot: t * .3, lw: .7 });
    dan(P, [[x - r * 1.2, y + r * .15], [x - r * .3, y - r * .05], [x + r * .5, y + r * .2], [x + r * 1.2, y + r * .1], [x + r * 1.2, y + r * 1.2], [x - r * 1.2, y + r * 1.2]], 'green', { bw: 10, n: 5 });
    dan(P, [[x - r * .6, y + r * .32], [x - r * .45, y + r * .12], [x + r * .5, y + r * .1], [x + r * .62, y + r * .3], [x + r * .52, y + r * .44], [x - r * .5, y + r * .46]], 'white', { from: 1, bw: 8, n: 4 });
    liver(P, x - r * .02, y + r * .14, r / 220);
    for (const dx of [-.22, 0, .22]) rule(P, [[x + r * dx, y - r * .1], [x + r * (dx + .05), y - r * .22], [x + r * dx, y - r * .34]], { lw: .6 });   // drying in the sun
    g.restore();
  });
  g0.restore();
}

// the shared sample scene (core/sample-scene.js) laid in dancheong, for comparing styles side by side
export function sample(P) {
  drawSample(P, {
    sky: () => field(P, 'blue', { from: 0, steps: 2 }),
    moon: pts => dan(P, pts, 'yellow', { raw: true, from: 2, bw: 14 }),
    mountain: S => dan(P, S, 'green', { raw: true, bw: 16 }),
    hill: S => dan(P, S, 'green', { raw: true, from: 1, bw: 12 }),
    ground: S => dan(P, S, 'white', { raw: true, from: 2, bw: 14 }),
    house: (pt, S) => dan(P, S, { wall: 'white', door: 'brick', win: 'yellow', roof: 'yellow' }[pt], { raw: true, from: pt === 'wall' ? 1 : 0, bw: 8 }),
    gotgam: (x, y) => dan(P, E(x, y, 15, 17, 14), 'orange', { ...R0, from: 1, steps: 2, bw: 4, lw: .6 }),
    tiger: (S, role) => dan(P, S, role === 'belly' ? 'white' : 'orange', { raw: true, from: role === 'belly' ? 2 : role === 'legBack' ? 0 : 1, bw: 8 }),
    tail: S => dan(P, S, 'orange', { raw: true, from: 1, bw: 6 }),
    stripe: (pts, w) => dan(P, strokePoly(spline(pts, false, 8), w, { seed: 9 }), [INK], { raw: true, lw: .4 }),
    dot: ([x, y], r, role) => dot(P, x, y, r, { rim: role === 'eye' ? 4 : 0 }),
  });
}
