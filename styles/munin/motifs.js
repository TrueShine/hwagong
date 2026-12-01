// 문인화·사군자 motifs, all in one ink (ink.js): the Four Gentlemen's plum, bamboo and orchid, a rock, a tiger in a few strokes, distant hills,
// a tiled gate, and the demo's people (a wandering poet under a bamboo hat, a stingy host in a horsehair hat). All are original designs.
// Figures stand with their feet at (x, y), up is negative; a part turns only at its joint. Every mark goes through ink.js, so a figure
// inside drawOn is laid down stroke by stroke in the order written here.
import { ell, at, part } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';
import { drawSample, MOON, ROOF_STRAW } from '../../core/sample-scene.js';
import { PAPER, MOUNT, INK, SEAL, stroke, ring, dot, mass, outline, wash, moonWash, inscription, seal } from './ink.js';

export const PALETTE = {
  paper: PAPER, mount: MOUNT, ink: INK, jet: '#0D0C0B', dark: '#38342F', mid: '#6B655C', pale: '#9E978B', mist: '#CBC4B6', seal: SEAL, flush: '#C8574A',
};
const C = PALETTE;

// ── the Four Gentlemen and the land ──
// an old plum branch (매화) reaching in from (x, y) toward the right and down: a heavy dry trunk, younger shoots, blossoms drawn as five
// petal rings round a few stamens, buds as dots, moss dots on the old wood. bloom 0..1 how many blossoms are open (the rest are buds)
export function plum(P, x, y, s = 1, { seed = 51, bloom = 1, look = 1 } = {}) {
  at(P, x, y, s, look, () => {
    const R = mulberry(seed);
    stroke(P, [[-40, -30], [80, 10], [190, 0], [290, 70], [380, 92]], 34, { seed, dry: .75, press: .4, jit: .55, min: .3, t1: .5, tone: .95 });
    stroke(P, [[80, 10], [120, 120], [96, 250]], 15, { seed: seed + 1, dry: .6, jit: .5, t1: .6 });
    stroke(P, [[190, 0], [250, -70], [350, -84]], 11, { seed: seed + 2, dry: .5, jit: .4 });
    stroke(P, [[290, 70], [330, 150], [320, 220]], 8, { seed: seed + 3, dry: .4, tone: .8 });
    for (const [a, b] of [[[350, -84], [420, -120]], [[96, 250], [70, 330]], [[380, 92], [470, 110]], [[320, 220], [360, 290]]]) stroke(P, [a, b], 4, { seed: seed + 9 + a[0], t0: .05, t1: .7, tone: .85, wet: .3 });
    for (let i = 0; i < 7; i++) { const t = .1 + R() * .8, px = -40 + t * 420, py = -30 + t * 110 + (R() - .5) * 24; dot(P, px, py - 18, 3.5 + R() * 3, { seed: seed + 30 + i, tone: .9 }); }
    const spots = [[420, -120], [70, 330], [470, 110], [360, 290], [262, -48], [130, 150], [300, 140], [205, 16], [340, 82]];
    spots.forEach(([bx, by], k) => {
      if (k / spots.length >= bloom) { dot(P, bx, by, 7, { seed: seed + 60 + k }); return; }
      for (let i = 0; i < 5; i++) { const an = i / 5 * 6.283 + k; ring(P, bx + Math.cos(an) * 12, by + Math.sin(an) * 12, 10, 10, 2.2, { seed: seed + 70 + k * 5 + i, tone: .85, a0: an }); }
      for (let i = 0; i < 4; i++) { const an = i / 4 * 6.283 + k * .7; stroke(P, [[bx, by], [bx + Math.cos(an) * 10, by + Math.sin(an) * 10]], 1.6, { seed: seed + 120 + k * 4 + i, tone: .9, wet: 0 }); }
      dot(P, bx, by, 2.4, { seed: seed + 140 + k });
    });
  });
}
// bamboo (대): a stem of segments each brushed in one press with blunt ends, a node mark between them, thin twigs and clusters of
// knife-shaped leaves, front leaves dark and back leaves pale. (x, y) the foot of the stem, h its height; sway (radians) bends the leaves
export function bamboo(P, x, y, h, { lean = .06, seed = 70, sway = 0, w = 15, leaves = 3, tone = .9 } = {}) {
  const R = mulberry(seed), segs = Math.round(h / 92), dx = Math.sin(lean) * 92, dy = Math.cos(lean) * 92;
  for (let i = 0; i < segs; i++) {
    const x0 = x + dx * i, y0 = y - dy * i;
    stroke(P, [[x0, y0 - 4], [x0 + dx * .5 + (R() - .5) * 2, y0 - dy * .5], [x0 + dx - 1, y0 - dy + 5]], w * (1 - i * .04), { seed: seed + i, t0: .05, t1: .05, min: .78, jit: .12, press: .3, tone: tone * (.85 + R() * .15), dry: .3, wet: .4 });
    if (i > 0) stroke(P, [[x0 - w * .7, y0 + 2], [x0, y0 - 3], [x0 + w * .7, y0 + 3]], 3.6, { seed: seed + 40 + i, t0: .3, t1: .3, tone, wet: .2 });
  }
  for (let c = 0; c < leaves; c++) {
    const i = segs - 1 - c * 2; if (i < 1) break;
    const side = c % 2 ? -1 : 1, nx = x + dx * i, ny = y - dy * i, tx = nx + side * (60 + R() * 40), ty = ny - 50 - R() * 30;
    stroke(P, [[nx, ny], [nx + side * 30, ny - 30], [tx, ty]], 3, { seed: seed + 60 + c, t0: .05, t1: .5, tone: tone * .9, wet: .2 });
    const back = c % 3 === 2, n = 3 + Math.floor(R() * 2);
    for (let l = 0; l < n; l++) {
      const down = .35 + (l / Math.max(1, n - 1)) * .95 + (R() - .5) * .25, an = (side > 0 ? down : Math.PI - down) + sway * (1 + l * .3), len = 120 + R() * 60;   // leaves hang: 個 and 介 shapes
      stroke(P, [[tx, ty], [tx + Math.cos(an) * len * .5, ty + Math.sin(an) * len * .5 + 8], [tx + Math.cos(an + .12 * side) * len, ty + Math.sin(an + .12 * side) * len + 10]], 19 + R() * 5,
        { seed: seed + 80 + c * 7 + l, t0: .12, t1: .85, min: .04, jit: .2, press: .2, tone: back ? .38 : tone, wet: .5 });
    }
  }
}
// orchid (난): long leaves sweeping out of one root clump, thick and thin along their length, one crossing another (봉안), two flowers
export function orchid(P, x, y, s = 1, { seed = 90, sway = 0, look = 1 } = {}) {
  at(P, x, y, s, look, () => {
    const leaves = [[[0, 0], [40, -150], [180, -250], [320, -240]], [[6, 0], [-20, -130], [40, -240]], [[10, 0], [110, -100], [300, -110]], [[-4, 0], [-60, -90], [-80, -190]], [[4, 0], [70, -60], [140, -40]]];
    leaves.forEach((p, i) => stroke(P, p.map(([px, py], j) => [px + sway * j * j * 8, py]), 11 - i * .8, { seed: seed + i, t0: .1, t1: .75, min: .06, jit: .65, press: .3, tone: i === 4 ? .5 : .92, wet: .4 }));
    for (const [fx, fy, k] of [[110, -150, 0], [150, -175, 1]]) {
      for (let i = 0; i < 4; i++) { const an = -2.2 + i * .9; stroke(P, [[fx, fy], [fx + Math.cos(an) * 16, fy + Math.sin(an) * 16 - 4], [fx + Math.cos(an) * 30, fy + Math.sin(an) * 30]], 7, { seed: seed + 20 + k * 4 + i, t0: .3, t1: .6, min: .2, tone: .55, wet: .4 }); }
      dot(P, fx + 4, fy - 4, 3.2, { seed: seed + 40 + k }); dot(P, fx - 4, fy, 2.6, { seed: seed + 42 + k });
    }
  });
}
// a rock: a lumpy outline in a few dry strokes, pale texture strokes inside (준), moss dots on top, a little wash
export function rock(P, x, y, s = 1, { seed = 30 } = {}) {
  at(P, x, y, s, 1, () => {
    wash(P, [[-150, 0], [-120, -110], [-20, -150], [100, -120], [160, -40], [150, 0]], { tone: .1, blur: 8 });
    stroke(P, [[-160, 2], [-140, -80], [-80, -140], [10, -152], [90, -126]], 9, { seed, dry: .8, press: .5, jit: .5, tone: .9 });
    stroke(P, [[90, -126], [150, -70], [168, 4]], 8, { seed: seed + 1, dry: .7, tone: .85 });
    for (let i = 0; i < 4; i++) stroke(P, [[-110 + i * 60, -110 + i * 12], [-90 + i * 58, -60 + i * 8], [-100 + i * 60, -14]], 4, { seed: seed + 10 + i, dry: .9, tone: .4, wet: .1 });
    for (let i = 0; i < 6; i++) dot(P, -110 + i * 42, -138 + Math.abs(i - 2.5) * 10, 4 + (i % 3), { seed: seed + 20 + i });
  });
}
// distant hills as pale wash with a dry ridge line and rice dots (미점); y the foot, top the peak height
export function hills(P, x0, x1, y, { top = 260, seed = 12, tone = .12 } = {}) {
  const R = mulberry(seed), n = 6, pts = Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y - top * (.35 + R() * .65) * Math.sin(Math.PI * i / n) ** .6]);
  wash(P, [[x0, y], ...pts, [x1, y]], { tone, blur: 16, tide: .2 });
  stroke(P, pts, 5, { seed, dry: .9, tone: .35, jit: .5, wet: .2 });
  for (let i = 0; i < 9; i++) { const q = pts[1 + Math.floor(R() * (n - 1))]; dot(P, q[0] + (R() - .5) * 90, q[1] + 10 + R() * 30, 5 + R() * 4, { seed: seed + i, tone: .3, rot: .3, sq: .5 }); }
}
// the ground: one long dry stroke and a few grass tufts
export function ground(P, x0, x1, y, { seed = 5, tone = .6 } = {}) {
  const R = mulberry(seed), n = Math.max(2, Math.round((x1 - x0) / 300)), pts = Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y + (R() - .5) * 10]);
  stroke(P, pts, 6, { seed, dry: .9, tone, jit: .5, t0: .05, t1: .1, min: .3, n: 6 });
  for (let i = 0; i < n; i++) { const gx = x0 + (x1 - x0) * (i + R()) / n; for (let j = 0; j < 3; j++) stroke(P, [[gx + j * 8, y + 2], [gx + j * 10 + (j - 1) * 8, y - 24 - R() * 16]], 3, { seed: seed + i * 3 + j, t0: .05, t1: .8, tone: .55, wet: .1 }); }
}
// a tiger in a few strokes, lying down (it looks to the right; look -1 to the left): the back in one dry line, belly, paws, a curling
// tail, a round head with ears, a handful of stripes. yawn 0..1 lifts the head and opens the jaw, eyes shut; wag swings the tail tip
export function tiger(P, x, y, s = 1, { yawn = 0, wag = 0, look = 1, seed = 300 } = {}) {
  at(P, x, y, s, look, () => {
    stroke(P, [[-160, -36], [-90, -76], [0, -84], [80, -70], [118, -48]], 11, { seed, dry: .6, press: .5, jit: .4 });
    stroke(P, [[-170, -30], [-176, -10], [-150, -2], [-40, 4], [96, 2]], 7, { seed: seed + 1, tone: .8, dry: .5 });
    stroke(P, [[96, -6], [150, -2], [186, 2]], 8, { seed: seed + 2, t0: .1, t1: .2, min: .4 }); dot(P, 190, 0, 6, { seed: seed + 3 });
    stroke(P, [[60, -4], [110, 4], [140, 6]], 7, { seed: seed + 4, tone: .7 });
    for (let i = 0; i < 5; i++) { const sx = -120 + i * 44; stroke(P, [[sx, -76 + Math.abs(i - 2) * 4], [sx + 10, -50], [sx + 2, -24]], 9 - i * .6, { seed: seed + 10 + i, dry: .8, t0: .2, t1: .7, min: .1, tone: .95 }); }
    stroke(P, [[-168, -30], [-226, -20], [-254, -54], [-238 + wag * 20, -96 - wag * 6]], 8, { seed: seed + 20, dry: .5, t0: .05, t1: .6, min: .2 });
    wash(P, [[-160, -36], [-90, -74], [0, -80], [90, -60], [96, 0], [-150, -2]], { tone: .08, blur: 5, tide: 0 });
    part(P, 120, -58, -.45 * yawn, () => { P.g.scale(1.25, 1.25);
      stroke(P, [[-6, -10], [10, -46], [50, -56], [84, -34]], 8, { seed: seed + 30, press: .4 });
      stroke(P, [[84, -34], [92, -12], [80, 4]], 7, { seed: seed + 31 });
      stroke(P, [[16, -40], [20, -62], [34, -48]], 5, { seed: seed + 32, tone: .9 }); stroke(P, [[44, -54], [56, -72], [62, -50]], 5, { seed: seed + 33, tone: .9 });
      if (yawn > .4) { stroke(P, [[40, -30], [52, -34], [60, -30]], 3, { seed: seed + 34 }); }
      else { dot(P, 54, -32, 4.5, { seed: seed + 35, tone: 1 }); }
      dot(P, 86, -24, 4, { seed: seed + 36 });
      stroke(P, [[30, -16], [44, -26], [48, -36]], 4, { seed: seed + 37, tone: .7, dry: .6 });
      part(P, 70, 0, .6 * yawn, () => {
        stroke(P, [[16, 0], [-14, 10], [-46, 4]], 6, { seed: seed + 38 });
        if (yawn > .2) mass(P, [[14, -4], [-12, 6], [-40, 0], [-14, -10]], { tone: .55 * yawn });
      });
    });
  });
}

// ── the people ──
export const POSE = { step: 0, armF: 0, head: 0, lift: 0, laugh: 0, mouth: 0, lean: 0 };
// the wandering poet under a wide bamboo hat (삿갓): a cone that hides his eyes, strings to the chin, a grey beard, a long robe drawn in
// four lines, a bundle on his back and a walking staff. step swings the legs, armF the staff arm, head nods, lift raises the hat off his
// eyes (smiling eyes show), laugh tips his head back, mouth opens it
export function kim(P, x, y, s = 1, pose = {}, { look = 1, seed = 400, staff = true, parts = 'all' } = {}) {
  const p = { ...POSE, ...pose }, body = parts !== 'hat', hat = parts !== 'body';
  at(P, x, y, s, look, () => {
    const { g } = P; g.translate(0, -150); g.rotate(p.lean); g.translate(0, 150);
    if (body) {
    for (const [lx, a, k] of [[-16, p.step * .4, 0], [16, -p.step * .4, 1]]) part(P, lx, -40, a, () => { stroke(P, [[0, 0], [1, 36]], 7, { seed: seed + k, t0: .1, t1: .2, min: .5, tone: .85 }); stroke(P, [[-6, 38], [16, 40]], 8, { seed: seed + 2 + k, t0: .3, t1: .3, min: .5 }); });
    stroke(P, [[-30, -244], [-66, -238], [-80, -212], [-72, -184], [-36, -182]], 6, { seed: seed + 5, tone: .85, dry: .6, t0: .1, t1: .3, smooth: false });
    stroke(P, [[-52, -240], [-60, -258], [-44, -254]], 4, { seed: seed + 3, tone: .9 }); stroke(P, [[-52, -240], [-40, -256], [-30, -250]], 3.5, { seed: seed + 4, tone: .9 });
    stroke(P, [[-34, -240], [0, -214], [26, -196]], 3, { seed: seed + 49, tone: .6, wet: 0 });
    stroke(P, [[-26, -252], [-42, -180], [-56, -104], [-68, -28]], 12, { seed: seed + 6, dry: .6, press: .6, jit: .4 });
    stroke(P, [[24, -250], [40, -200], [46, -130], [62, -26]], 8, { seed: seed + 7, dry: .45, press: .5 });
    stroke(P, [[-12, -250], [2, -230], [16, -248]], 3.5, { seed: seed + 48, tone: .8 });
    stroke(P, [[-72, -26], [-30, -20], [20, -24], [66, -22]], 7, { seed: seed + 8, dry: .7, tone: .8 });
    for (const [fx, sd] of [[-14, 0], [12, 1]]) stroke(P, [[fx, -150], [fx - 6 + sd * 10, -90], [fx - 10 + sd * 16, -30]], 2.6, { seed: seed + 50 + sd, tone: .35, dry: .7, wet: 0 });
    stroke(P, [[-38, -156], [0, -150], [40, -158]], 5, { seed: seed + 9, tone: .75, dry: .5 });
    wash(P, [[-24, -252], [24, -250], [40, -160], [52, -80], [62, -26], [-68, -26], [-58, -110], [-42, -180]], { tone: .09, blur: 4, tide: .2 });   // the wash goes in after the lines
    wash(P, [[-30, -244], [-66, -238], [-80, -212], [-72, -184], [-38, -182]], { tone: .3, blur: 3, smooth: false, tide: .4 });
    }
    part(P, 0, -250, p.head - .22 * p.laugh, () => {
      if (body) {
      stroke(P, [[-4, -34], [8, -26], [20, -32]], 4, { seed: seed + 11, tone: .85 });
      for (let i = 0; i < 3; i++) stroke(P, [[2 + i * 6, -14], [3 + i * 7, 6], [-2 + i * 8, 26 + i * 4]], 2.6, { seed: seed + 12 + i, tone: .6, dry: .6, t0: .1, t1: .8 });
      if (p.mouth + p.laugh > .1) dot(P, 10, -26, 3 + 5 * Math.min(1, p.mouth + p.laugh), { seed: seed + 15, tone: .9, sq: .6 });
      if (p.lift > .3) { stroke(P, [[-12, -48], [-4, -52], [4, -48]], 3, { seed: seed + 16 }); stroke(P, [[14, -48], [22, -52], [30, -48]], 3, { seed: seed + 17 }); }
      }
      if (hat) part(P, 6, -40, -.3 * p.lift, () => {
        g.translate(0, -26 * p.lift);
        stroke(P, [[-2, -78], [-60, -32], [-116, 6]], 7, { seed: seed + 20, press: .5, dry: .3, t1: .2 });
        stroke(P, [[-2, -78], [62, -34], [122, 4]], 7, { seed: seed + 21, press: .5, dry: .3, t1: .2 });
        stroke(P, [[-120, 6], [-50, 18], [10, 20], [70, 16], [124, 4]], 6, { seed: seed + 22, dry: .6, t0: .1, t1: .1, min: .4 });
        for (let i = 0; i < 6; i++) { const u = (i + .5) / 6; stroke(P, [[-2, -74], [-116 + 240 * u, 8 + Math.sin(Math.PI * u) * 12]], 1.8, { seed: seed + 23 + i, tone: .4, dry: .7, wet: 0 }); }
        for (const sx of [-30, 34]) stroke(P, [[sx, 16], [sx * .4, 34], [6, 48]], 2, { seed: seed + 30 + sx, tone: .6, wet: 0 });
        wash(P, [[-2, -78], [-114, 6], [0, 18], [120, 4]], { tone: .12, blur: 3, smooth: false, tide: .3 });
      });
    });
    if (body) part(P, 22, -240, p.armF, () => {
      if (staff) stroke(P, [[46, 10], [47, 130], [46, 244]], 6, { seed: seed + 43, t0: .04, t1: .04, min: .6, dry: .6, jit: .2 });
      stroke(P, [[0, 0], [30, 38], [46, 92], [36, 110]], 8, { seed: seed + 40, dry: .4, press: .4 });
      stroke(P, [[36, 110], [12, 112], [-4, 94]], 5, { seed: seed + 41, tone: .8 });
      dot(P, 46, 100, 6.5, { seed: seed + 42, tone: .8 });
      wash(P, [[0, 0], [30, 40], [46, 96], [30, 112], [-2, 96], [-6, 40]], { tone: .1, blur: 3, tide: .2 });
    });
  });
}
// the stingy host, head and shoulders (he peeks out of the gate and over the wall): a horsehair hat (갓) in solid ink, a round face,
// brows pulled down, a thin drooping moustache. mouth opens it, flush 0..1 reddens his face, brow 0..1 how cross (0 sheepish)
export function host(P, x, y, s = 1, { mouth = 0, flush = 0, brow = 1, look = 1, seed = 500 } = {}) {
  at(P, x, y, s, look, () => {
    stroke(P, [[-34, 4], [-62, 22], [-80, 48]], 8, { seed, dry: .5 }); stroke(P, [[34, 4], [62, 22], [80, 48]], 8, { seed: seed + 1, dry: .5 });
    stroke(P, [[-12, 2], [0, 22], [12, 2]], 4, { seed: seed + 2, tone: .8 });
    mass(P, ell(0, -46, 34, 40, 16), { col: PAPER, tone: 1 });   // the face is bare paper, even in a dark doorway
    if (flush > 0) wash(P, ell(0, -46, 36, 40, 12), { tone: .45 * flush, blur: 6, tide: 0, col: C.flush });
    outline(P, ell(0, -46, 34, 40, 16), 5, { seed: seed + 3, tone: .9 });
    const b = 8 * brow - 3;
    stroke(P, [[-24, -66 + b * .3], [-6, -58]], 4.5, { seed: seed + 4, t0: .3, t1: .3 }); stroke(P, [[6, -58], [24, -66 + b * .3]], 4.5, { seed: seed + 5, t0: .3, t1: .3 });
    dot(P, -12, -50, 3.2, { seed: seed + 6 }); dot(P, 12, -50, 3.2, { seed: seed + 7 });
    stroke(P, [[-2, -32], [-14, -30], [-26, -18]], 3, { seed: seed + 8, t0: .1, t1: .8 }); stroke(P, [[2, -32], [14, -30], [26, -18]], 3, { seed: seed + 9, t0: .1, t1: .8 });
    if (mouth > .1) mass(P, ell(0, -20, 8, 3 + 7 * mouth, 10), { tone: .85 }); else stroke(P, [[-7, -20], [7, -21]], 3, { seed: seed + 10 });
    mass(P, [[-26, -80], [-22, -126], [22, -126], [26, -80]], { tone: .92, smooth: false });
    stroke(P, [[-76, -78], [-30, -84], [30, -84], [78, -76]], 9, { seed: seed + 11, t0: .1, t1: .1, min: .5, tone: .95 });
    for (const sx of [-26, 26]) stroke(P, [[sx, -80], [sx * .8, -40], [sx * .3, 0]], 1.6, { seed: seed + 12 + sx, tone: .55, wet: 0 });
  });
}
// a tiled gate (솟을대문) with low walls running off to both sides. open 0..1: the right leaf swings in and a dark gap shows; inside(gap)
// draws whoever is in the doorway (gate coordinates, gap = its width)
export function gate(P, x, y, s = 1, { open = 0, seed = 600, wall = 700, inside } = {}) {
  at(P, x, y, s, 1, () => {
    for (const sd of [-1, 1]) {
      wash(P, [[sd * 170, -246], [sd * wall, -244], [sd * wall, -4], [sd * 170, -4]], { tone: .05, blur: 14, smooth: false, tide: 0 });
      stroke(P, [[sd * 170, -6], [sd * wall, -2]], 6, { seed: seed + sd, dry: .8, tone: .6, t0: .02, t1: .1 });
      stroke(P, [[sd * 170, -250], [sd * (wall * .55), -254], [sd * wall, -248]], 8, { seed: seed + 3 + sd, dry: .5, tone: .85, t0: .02, t1: .2 });
      for (let i = 0; i < 9; i++) { const wx = sd * (190 + i * (wall - 200) / 9); stroke(P, [[wx, -266], [wx - sd * 6, -248]], 3, { seed: seed + 10 + i + (sd > 0 ? 20 : 0), tone: .5, wet: 0 }); }
    }
    for (const sd of [-1, 1]) stroke(P, [[sd * 150, 0], [sd * 150, -380]], 14, { seed: seed + 40 + sd, t0: .03, t1: .03, min: .8, jit: .1, press: .3, dry: .3 });
    stroke(P, [[-176, -382], [0, -386], [176, -380]], 12, { seed: seed + 43, t0: .03, t1: .03, min: .7, dry: .4 });
    const gap = 86 * open;   // the right leaf swings in: its near edge moves right and the dark inside shows
    if (open > 0) mass(P, [[0, -372], [gap, -372], [gap, -6], [0, -6]], { tone: .6, smooth: false });
    if (inside) inside(gap);   // whoever stands in the doorway, drawn before the leaves
    stroke(P, [[-136, -372], [-136, -8], [-2, -8], [-2, -372], [-136, -372]], 4, { seed: seed + 44, smooth: false, tone: .8, t0: .02, t1: .02, min: .7 });
    stroke(P, [[2 + gap, -372], [2 + gap, -8], [138, -8], [138, -372], [2 + gap, -372]], 4, { seed: seed + 45, smooth: false, tone: .8, t0: .02, t1: .02, min: .7 });
    ring(P, -20, -200, 9, 9, 3, { seed: seed + 46 }); ring(P, 20 + gap, -200, 9 * (1 - open * .5), 9, 3, { seed: seed + 47 });
    wash(P, [[-320, -398], [-190, -500], [190, -500], [320, -398], [0, -414]], { tone: .14, blur: 6, smooth: false, tide: .4 });
    stroke(P, [[-200, -500], [0, -508], [200, -500]], 13, { seed: seed + 50, t0: .04, t1: .04, min: .7, press: .4 });
    for (const sd of [-1, 1]) stroke(P, [[sd * 200, -500], [sd * 226, -516], [sd * 240, -538]], 9, { seed: seed + 51 + sd, t0: .05, t1: .5 });
    for (const sd of [-1, 1]) stroke(P, [[sd * 196, -496], [sd * 280, -420], [sd * 340, -416], [sd * 362, -440]], 10, { seed: seed + 54 + sd, dry: .4, t0: .05, t1: .5, press: .4 });
    stroke(P, [[-336, -414], [-200, -402], [0, -398], [200, -402], [336, -414]], 7, { seed: seed + 57, dry: .6, tone: .85 });
    for (let i = 0; i < 15; i++) { const tx = -280 + i * 40; stroke(P, [[tx, -486 + Math.abs(tx) * .26], [tx + tx * .04, -408]], 2.4, { seed: seed + 60 + i, tone: .45, dry: .6, wet: 0 }); }
  });
}

// the shared sample scene (core/sample-scene.js) in one ink: the moon left as paper, a pale mountain wash, a few strokes for the hut and the
// tiger, an old plum branch, bamboo, orchid, an inscription column (brush marks, no letters) and two seals
export function sample(P) {
  drawSample(P, {
    sky: () => {},
    moon: () => moonWash(P, MOON.x, MOON.y, MOON.r, 330, { tone: .2 }),
    mountain: (S, ridge) => { wash(P, S.filter(([, y]) => y < 1150), { tone: .1, blur: 18, tide: .2 }); stroke(P, ridge.slice(3), 5, { seed: 3, dry: .8, tone: .4 }); },
    hill: (S, ridge) => { stroke(P, ridge, 9, { seed: 4, dry: .6, tone: .75, jit: .6 }); ridge.slice(1, 4).forEach(([x, y], i) => dot(P, x, y - 8, 5, { seed: 20 + i })); },
    ground: () => ground(P, 20, 640, 1452),
    house: (pt, S) => {
      if (pt === 'roof') { wash(P, S, { tone: .1, blur: 5 }); ROOF_STRAW.forEach((q, i) => i % 2 || stroke(P, q, 3, { seed: 20 + i, tone: .55 })); outline(P, S, 8, { seed: 9 }); }
      else if (pt === 'wall') { stroke(P, [[600, 1212], [598, 1395]], 6, { seed: 31 }); stroke(P, [[1000, 1212], [1003, 1395]], 6, { seed: 32 }); }
      else if (pt === 'door') outline(P, S, 4, { seed: 12, smooth: false });
      else outline(P, S, 2.2, { seed: 13, tone: .6, smooth: false });
    },
    gotgam: (x, y) => { dot(P, x, y, 12, { tone: .5, seed: x + y }); dot(P, x, y - 13, 3, { seed: x + y + 1 }); },
    tiger: (S, role) => { if (role === 'body') outline(P, S, 8, { seed: S.length, dry: .5 }); else if (role === 'legBack') wash(P, S, { tone: .2, blur: 3, smooth: false }); },
    tail: S => mass(P, S, { tone: .85, smooth: false }),
    stripe: (q, w) => stroke(P, q, w * .9, { seed: Math.round(q[0][0]), t0: .1, t1: .6, dry: .5 }),
    dot: ([x, y], r) => dot(P, x, y, r * .7, { seed: x }),
  });
  plum(P, -20, 470, 1, { seed: 51 });
  bamboo(P, 930, 1900, 380, { lean: .08, seed: 70 }); bamboo(P, 1000, 1900, 320, { lean: -.06, seed: 75, leaves: 2 });
  orchid(P, 100, 1900, 1, { seed: 90 });
  inscription(P, 1000, 420, 8, { seed: 3 });
  seal(P, 976, 880, 54, { seed: 7 }); seal(P, 440, 1640, 66, { seed: 8, kind: 'red' });
}
