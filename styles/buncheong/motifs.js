// 분청사기 motifs: grey clay brushed with slip, shapes filled with slip and scratched out (조화), iron-brown brushwork (철화), under a glaze
// (slip.js). All characters are original designs. Figures are flat slip cut-outs that turn at their joints; feet at (x, y), up is negative,
// look 1 faces right, -1 left. Marks go through slip.js, so a figure inside carving() is scratched in stroke by stroke.
import { ell, spline, strokePoly } from '../../core/brush.js';
import { mulberry, clamp } from '../../core/lib.js';
import { drawSample, MOON, ROOF_STRAW } from '../../core/sample-scene.js';
import { CLAY, DEEP, SLIP, CREAM, IRON, RUST, GLAZE, ground, glaze, slipFill, scratch, piece, iron, dot, ironFill, clayPattern } from './slip.js';

export const PALETTE = {
  clay: CLAY, deep: DEEP, slip: SLIP, cream: CREAM, iron: IRON, rust: RUST, glaze: GLAZE, ash: '#9A9C95', char: '#2E302E', bean: '#6E2F22',
};
const C = PALETTE;
const at = (P, x, y, s, look, f) => { const { g } = P; g.save(); g.translate(x, y); g.scale(s * look, s); f(); g.restore(); };
const part = (P, px, py, ang, f) => { const { g } = P; g.save(); g.translate(px, py); g.rotate(ang); f(); g.restore(); };

// ── faces ──
// one eye at (x, y): plain/mean (iron dot), shock (a big slip round with a small pupil), happy (∩), cry (squeezed >), dizzy (a spiral), pain (×)
function eye(P, x, y, kind = 'plain', r = 6, { onIron = false, seed = 1 } = {}) {
  if (kind === 'shock') { piece(P, ell(x, y, r * 2, r * 2.2, 12), { raw: true, w: 2.6, seed }); dot(P, x + r * .4, y, r * .7, { seed }); return; }
  if (kind === 'happy') { scratch(P, [[x - r * 1.6, y + r * .6], [x, y - r * .9], [x + r * 1.6, y + r * .6]], r * .7, { seed }); return; }
  if (kind === 'cry') { scratch(P, [[x - r * 1.5, y - r], [x + r * .6, y], [x - r * 1.5, y + r]], r * .65, { smooth: false, seed }); return; }
  if (kind === 'pain') { scratch(P, [[x - r, y - r], [x + r, y + r]], r * .6, { smooth: false, seed }); scratch(P, [[x + r, y - r], [x - r, y + r]], r * .6, { smooth: false, seed: seed + 1 }); return; }
  if (kind === 'dizzy') { scratch(P, Array.from({ length: 16 }, (_, k) => { const a = k * .9, rr = r * 1.8 * k / 15; return [x + Math.cos(a) * rr, y + Math.sin(a) * rr]; }), r * .5, { seed }); return; }
  dot(P, x, y, r, { color: onIron ? SLIP : IRON, seed });
}

// ── people ──
export const GRANNY = { lean: .25, head: 0, armF: .2, armB: -.1, mood: 'plain', mouth: 0, ladle: false, bowl: false, step: 0 };
// the porridge granny (팥죽할멈): small and bent, a slip jacket and skirt, an iron-brown bun with a pin, a lined face.
// mood plain | cry (squeezed eyes, tears) | happy | scared; mouth 0..1; ladle: a wooden paddle in the front hand; bowl: a bowl of porridge.
// About 330 tall at s = 1. t makes the tears run.
export function granny(P, x, y, s = 1, pose = {}, { look = 1, t = 0 } = {}) {
  const p = { ...GRANNY, ...pose }, { g } = P;
  at(P, x, y, s, look, () => {
    const arm = (px, a, front) => part(P, px, -212, a, () => {
      piece(P, [[-15, -6], [15, -8], [24, 72], [-16, 76]], { w: 3.6, seed: 11, halo: 10, n: 4 });
      piece(P, ell(1, 88, 12, 11, 10), { raw: true, w: 3, seed: 12 });
      if (front && p.ladle) { ironFill(P, [[-4, 90], [4, 90], [5, 190], [-5, 190]], { raw: true, seed: 13 }); ironFill(P, ell(0, 206, 13, 24, 12), { w: 3, raw: true, seed: 14 }); }
      if (front && p.bowl) part(P, 0, 92, -a, () => bowl(P, 0, 0, .9));
    });
    arm(-18, p.armB, false);
    for (const [lx, a] of [[-22, p.step * .3], [22, -p.step * .3]]) part(P, lx, -24, a, () => ironFill(P, ell(0, 18, 20, 9, 10), { raw: true, seed: 15 }));   // shoes peeping out
    piece(P, [[-78, -4], [-60, -64], [-48, -122], [-32, -150], [32, -150], [48, -122], [60, -64], [78, -4]], { w: 4.6, seed: 16, halo: 16 });
    for (const [a, b] of [[[-28, -140], [-50, -14]], [[0, -146], [0, -12]], [[28, -140], [50, -14]]]) scratch(P, [a, b], 2.6, { seed: 17 });
    g.save(); g.translate(0, -150); g.rotate(p.lean); g.translate(0, 150);
    piece(P, [[-46, -144], [46, -144], [50, -190], [28, -228], [-26, -230], [-48, -196]], { w: 4.2, seed: 18, halo: 16, n: 5 });
    iron(P, [[8, -206], [16, -186], [22, -164]], 9, { seed: 19 });   // the jacket's ribbon (고름)
    part(P, 4, -226, p.head, () => {
      piece(P, ell(8, -40, 40, 44, 16), { raw: true, w: 4, seed: 20, halo: 16 });
      ironFill(P, [[-30, -48], [-28, -70], [-4, -82], [26, -78], [44, -60], [30, -64], [4, -66], [-14, -58]], { seed: 21 });
      ironFill(P, ell(-32, -50, 19, 16, 12), { raw: true, w: 2.6, seed: 22 }); scratch(P, [[-58, -58], [-8, -44]], 3.2, { seed: 23 });   // bun and pin
      for (const [a, b] of [[[6, -58], [30, -60]], [[10, -52], [28, -53]]]) scratch(P, [a, b], 2, { seed: 24 });   // forehead lines
      scratch(P, [[34, -36], [40, -26], [34, -22]], 2.6, { seed: 25 });   // nose
      dot(P, 10, -22, 8, { color: 'rgba(140,90,54,.45)', seed: 26 });     // a rusty cheek
      const kind = { cry: 'cry', happy: 'happy', scared: 'shock' }[p.mood] || 'plain';
      eye(P, 24, -40, kind, kind === 'shock' ? 4 : 4.6, { seed: 27 });
      if (p.mood === 'cry') for (let i = 0; i < 2; i++) {   // tears run down in drops, the same at the same t
        const u = ((t * 1.6 + i * .5) % 1), ty = -30 + u * 40;
        piece(P, [[18, ty - 8], [23, ty + 4], [18, ty + 8], [13, ty + 4]], { raw: true, w: 2, seed: 28 + i });
      }
      if (p.mouth > .1 || p.mood === 'cry' || p.mood === 'scared') ironFill(P, ell(26, -14, 8, 3 + 7 * Math.max(p.mouth, p.mood === 'cry' ? .6 : .4), 12), { raw: true, seed: 30 });
      else if (p.mood === 'happy') ironFill(P, [[14, -18], [36, -18], [26, -6]], { seed: 31 });
      else scratch(P, [[16, -16], [26, -13], [34, -16]], 2.6, { seed: 32 });
    });
    arm(26, p.armF, true);
    g.restore();
  });
}
// a slip bowl of red-bean porridge with an iron rim line; s scales it
export function bowl(P, x, y, s = 1) {
  at(P, x, y, s, 1, () => {
    piece(P, [[-32, -22], [32, -22], [24, -4], [12, 2], [-12, 2], [-24, -4]], { raw: true, w: 3, seed: 40 });
    dot(P, 0, -22, 30, { ry: 8, color: C.bean, seed: 41 });
    iron(P, [[-26, -14], [0, -11], [26, -14]], 4, { seed: 42 });
  });
}

// ── the tiger ──
export const TIGER = { head: 0, mouth: 0, eye: 'mean', step: 0, tail: 0, lean: 0, squash: 0, splat: 0 };
// a big, silly slip tiger with bold iron stripes. eye mean | shock | pain | dizzy; mouth 0..1 (fangs show); squash 0..1 (flattened by a blow);
// splat 0..1 (egg on his face); lean turns him about his middle. About 460 wide and 360 tall at s = 1.
export function tiger(P, x, y, s = 1, pose = {}, { look = 1, t = 0 } = {}) {
  const p = { ...TIGER, ...pose }, { g } = P;
  at(P, x, y, s, look, () => {
    g.scale(1 + p.squash * .25, 1 - p.squash * .35);
    g.translate(0, -100); g.rotate(p.lean); g.translate(0, 100);
    const leg = (lx, a, back) => part(P, lx, -112, a, () => {
      piece(P, [[-24, -4], [22, -4], [22, 88], [38, 100], [36, 112], [-22, 112], [-26, 60]], { raw: true, w: 4.2, seed: back ? 50 : 51, halo: 12 });
      for (const tx of [6, 18]) scratch(P, [[tx, 102], [tx + 2, 112]], 2.4, { seed: 52 });
      iron(P, [[-18, 20], [6, 30]], 11, { seed: 53 }); iron(P, [[-18, 52], [8, 60]], 10, { seed: 54 });
    });
    leg(-150, p.step * .35, true); leg(110, -p.step * .35, true);
    const w = Math.sin(t * 3) * .15 + p.tail;   // the tail sways
    const tail = strokePoly(spline([[-200, -175], [-262, -205 - w * 30], [-290, -270], [-262 + w * 40, -330]], false, 10), 34, { t0: .05, t1: .35, jit: .1, seed: 55, min: .45 });
    piece(P, tail, { raw: true, w: 4, seed: 56, halo: 16 });
    for (const [a, b] of [[[-238, -186], [-232, -212]], [[-272, -238], [-250, -244]], [[-276, -290], [-256, -284]]]) iron(P, [a, b], 14, { seed: 57 });
    piece(P, [[-214, -196], [-120, -252], [40, -258], [170, -232], [214, -170], [192, -108], [96, -92], [-120, -92], [-206, -118]], { w: 5.2, seed: 58, halo: 16 });
    scratch(P, [[-150, -112], [0, -100], [150, -110]], 2.6, { seed: 59 });   // belly line
    [-170, -116, -62, -8, 46, 100].forEach((sx, i) => iron(P, [[sx + 14, -246 + Math.abs(sx) * .04], [sx - 4, -200], [sx + 10, -150]], 20 - i % 2 * 4, { seed: 60 + i }));
    leg(-110, -p.step * .35, false); leg(150, p.step * .35, false);
    part(P, 188, -206, p.head, () => {
      for (const ex of [14, 118]) { piece(P, [[ex - 30, -84], [ex - 4, -140], [ex + 28, -86]], { raw: true, w: 4, seed: 70 }); ironFill(P, [[ex - 16, -92], [ex - 4, -122], [ex + 12, -94]], { raw: true, seed: 71 }); }
      piece(P, ell(66, -14, 102, 90, 20), { raw: true, w: 5, seed: 72, halo: 16 });
      for (const [a, b, c2] of [[[16, -96], [28, -74], [20, -56]], [[64, -104], [66, -80], [60, -62]], [[112, -96], [104, -74], [112, -58]]]) iron(P, [a, b, c2], 13, { seed: 73 });
      for (const side of [-1, 1]) iron(P, [[66 + side * 96, -30], [66 + side * 70, -18]], 12, { seed: 74 });
      piece(P, ell(120, 34, 54, 38, 16), { raw: true, w: 4, seed: 75 });   // the muzzle
      ironFill(P, [[136, 6], [164, 4], [152, 22]], { seed: 76 });
      for (const [yy, d] of [[30, -8], [42, 0], [54, 8]]) scratch(P, [[150, yy], [214, yy + d]], 2.2, { seed: 77 + yy });
      const ek = p.eye, er = 9;
      eye(P, 36, -30, ek, er, { seed: 80 }); eye(P, 106, -34, ek, er, { seed: 82 });
      if (ek === 'mean' || ek === 'shock') { scratch(P, [[14, -62], [54, -50]], 5, { seed: 84 }); scratch(P, [[86, -52], [128, -66]], 5, { seed: 85 }); }   // brows slant down to the nose
      if (p.mouth > .08) {
        const o = 8 + 46 * p.mouth;
        ironFill(P, [[84, 56], [168, 52], [160, 56 + o], [120, 62 + o * 1.1], [90, 58 + o]], { raw: true, w: 3, seed: 86 });
        piece(P, [[100, 56], [110, 56], [105, 72]], { raw: true, w: 2, seed: 87 }); piece(P, [[146, 54], [156, 54], [151, 70]], { raw: true, w: 2, seed: 88 });
      } else scratch(P, [[92, 60], [124, 66], [160, 58]], 3.2, { seed: 89 });
      if (p.splat > 0) {   // egg on his face: slip white with a rust yolk, over the eyes
        const k = clamp(p.splat); piece(P, ell(70, -32, 70 * k, 34 * k, 14).map(([px, py], i) => [px + Math.sin(i * 2.1) * 8 * k, py + Math.cos(i * 1.7) * 6 * k]), { raw: true, w: 3, seed: 90 });
        dot(P, 74, -32, 18 * k, { color: RUST, seed: 91 });
      }
    });
  });
}

// ── the helpers: an egg, an awl, a dog dropping, a millstone, a straw mat and an A-frame carrier, each with a face and stick arms ──
export const HELPER = { eye: 'plain', mouth: 0, arms: .3, squash: 0, step: 0 };
const limbs = (P, l, r, a, w = 3.6) => {   // two stick arms from shoulders l and r, raised by a (0 down .. 1 up)
  scratch(P, [l, [l[0] - 24, l[1] + 24 - a * 60], [l[0] - 34, l[1] + 10 - a * 90]], w, { seed: 101 });
  scratch(P, [r, [r[0] + 24, r[1] + 24 - a * 60], [r[0] + 34, r[1] + 10 - a * 90]], w, { seed: 102 });
};
const feet = (P, xs, step) => xs.forEach((fx, i) => scratch(P, [[fx, -14], [fx + (i ? 1 : -1) * step * 8, 0], [fx + (i ? 12 : -12), 0]], 3.6, { smooth: false, seed: 103 + i }));
function face(P, x, y, p, { r = 5, gap = 22, onIron = false, seed = 110 } = {}) {
  eye(P, x - gap / 2, y, p.eye, r, { onIron, seed }); eye(P, x + gap / 2, y, p.eye, r, { onIron, seed: seed + 2 });
  if (p.mouth > .1) dot(P, x + 2, y + 18, 7, { ry: 3 + 7 * p.mouth, color: onIron ? SLIP : IRON, seed: seed + 4 });
  else if (onIron) dot(P, x + 1, y + 17, 6, { ry: 2.2, color: SLIP, seed: seed + 5 });
  else scratch(P, [[x - 9, y + 15], [x + 2, y + 21], [x + 12, y + 15]], 3, { seed: seed + 5 });
}
// kind: egg | awl | dung | millstone | mat | jige. About 130–230 tall at s = 1. squash 0..1 flattens it (a landing hop).
export function helper(P, kind, x, y, s = 1, pose = {}, { look = 1 } = {}) {
  const p = { ...HELPER, ...pose }, { g } = P;
  at(P, x, y, s, look, () => {
    g.scale(1 + p.squash * .2, 1 - p.squash * .25);
    if (kind === 'egg') {
      feet(P, [-14, 14], p.step); limbs(P, [-44, -64], [44, -64], p.arms);
      piece(P, ell(0, -72, 48, 62, 18), { raw: true, w: 4.4, seed: 120, halo: 16 }); face(P, 4, -84, p, { seed: 121 });
    } else if (kind === 'awl') {
      feet(P, [-12, 12], p.step);
      piece(P, [[-7, -92], [7, -92], [1, -8], [-1, -8]], { raw: true, w: 3, seed: 130 });
      limbs(P, [-24, -126], [24, -126], p.arms);
      piece(P, [[-24, -178], [24, -178], [26, -100], [-26, -100]], { raw: true, w: 3.6, seed: 131, halo: 12 });
      for (const yy of [-168, -108]) iron(P, [[-22, yy], [22, yy]], 9, { seed: 132 });
      face(P, 0, -142, p, { r: 4.5, gap: 20, seed: 133 });
    } else if (kind === 'dung') {
      ironFill(P, ell(0, -22, 50, 24, 16), { raw: true, w: 3, seed: 140 }); ironFill(P, ell(2, -56, 38, 20, 14), { raw: true, w: 3, seed: 141 });
      ironFill(P, ell(6, -86, 24, 15, 12), { raw: true, w: 3, seed: 142 }); iron(P, [[10, -98], [20, -114], [8, -122]], 10, { seed: 143 });
      face(P, 2, -58, p, { r: 4.5, gap: 22, onIron: true, seed: 144 });
      for (const sx of [-34, 0, 36]) scratch(P, Array.from({ length: 6 }, (_, k) => [sx + Math.sin(k * 1.4) * 7, -134 - k * 12]), 2.4, { seed: 145 });   // the smell
    } else if (kind === 'millstone') {
      feet(P, [-30, 30], p.step); limbs(P, [-72, -70], [72, -70], p.arms);
      piece(P, [[-74, -52], [74, -52], [76, -6], [-76, -6]], { raw: true, w: 4.4, seed: 150, halo: 16 });
      piece(P, [[-66, -106], [66, -106], [70, -56], [-70, -56]], { raw: true, w: 4.4, seed: 151, halo: 16 });
      ironFill(P, ell(0, -106, 12, 5, 10), { raw: true, seed: 152 });
      iron(P, [[68, -84], [104, -86], [108, -130]], 11, { seed: 153 });
      const R = mulberry(154); for (let i = 0; i < 14; i++) dot(P, -60 + R() * 120, -12 - R() * 34, 2.2, { color: DEEP, seed: 155 + i });
      face(P, 0, -86, p, { r: 5, gap: 34, seed: 170 });
    } else if (kind === 'mat') {
      feet(P, [-20, 20], p.step); limbs(P, [-42, -110], [42, -110], p.arms);
      piece(P, [[-42, -214], [42, -214], [42, -10], [-42, -10]], { raw: true, w: 4.4, seed: 180, halo: 16 });
      for (let yy = -200; yy < -16; yy += 18) scratch(P, [[-40, yy], [40, yy + 6]], 2, { seed: 181 + yy });
      for (const xx of [-20, 0, 20]) scratch(P, [[xx, -212], [xx, -12]], 1.6, { seed: 182 });
      piece(P, ell(0, -214, 42, 12, 16), { raw: true, w: 3.2, seed: 183 });
      scratch(P, Array.from({ length: 18 }, (_, k) => { const a = k * .8, rr = 38 * k / 17; return [Math.cos(a) * rr, -214 + Math.sin(a) * rr * .28]; }), 2.4, { seed: 184 });
      slipFill(P, ell(0, -128, 30, 26, 12), { edge: 0 }); face(P, 0, -132, p, { r: 5, gap: 24, seed: 185 });
    } else if (kind === 'jige') {
      const sw = p.step * 10;
      ironFill(P, [[-46 + sw, 0], [-34 + sw, 0], [-12, -250], [-22, -250]], { raw: true, w: 2.6, seed: 190 });
      ironFill(P, [[34 - sw, 0], [46 - sw, 0], [22, -250], [12, -250]], { raw: true, w: 2.6, seed: 191 });
      for (const [yy, hw] of [[-60, 38], [-120, 32]]) iron(P, [[-hw, yy], [hw, yy - 2]], 10, { seed: 192 + yy });
      iron(P, [[-30, -96], [-70, -116]], 9, { seed: 193 }); iron(P, [[30, -96], [70, -116]], 9, { seed: 194 });   // the prongs that hold a load
      limbs(P, [-30, -150], [30, -150], p.arms);
      piece(P, [[-34, -210], [34, -210], [32, -170], [-32, -170]], { raw: true, w: 3.6, seed: 195, halo: 16 });
      face(P, 0, -196, p, { r: 4.5, gap: 22, seed: 196 });
    }
  });
}
// the egg bursting (k 0..1): shell bits flying from (x, y), a rust yolk splat
export function eggPop(P, x, y, k, { seed = 200 } = {}) {
  if (k <= 0 || k >= 1) return;
  const R = mulberry(seed);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (.1 + R() * .8), v = 160 + R() * 260, d = v * k, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d + 300 * k * k;
    piece(P, [[0, 0], [16, -6], [22, 10], [6, 16]].map(([u, w]) => [px + u * (1 - k * .4), py + w * (1 - k * .4)]), { raw: true, w: 2.4, seed: seed + i });
  }
  dot(P, x, y, 30 * Math.sin(k * Math.PI), { color: RUST, seed: seed + 20 });
}
// little slip stars circling a dazed head
export function stars(P, x, y, t, { n = 4, r = 90 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = t * 4 + i * 6.283 / n, sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r * .3;
    piece(P, Array.from({ length: 10 }, (_, k) => { const q = k % 2 ? 7 : 17, b = k / 10 * 6.283 - 1.57; return [sx + Math.cos(b) * q, sy + Math.sin(b) * q]; }), { raw: true, w: 2.4, seed: 210 + i });
  }
}
// the mat rolled round the tiger: a long straw roll on its side, his dazed head out of one end, his tail out of the other; spin turns the spiral
export function wrapped(P, x, y, s = 1, { spin = 0, t = 0, look = 1 } = {}) {
  at(P, x, y, s, look, () => {
    const tail = strokePoly(spline([[150, -60], [200, -80], [214, -130], [196, -160]], false, 10), 24, { t0: .05, t1: .3, seed: 220, min: .4 });
    piece(P, tail, { raw: true, w: 3.6, seed: 221 }); iron(P, [[190, -92], [204, -110]], 12, { seed: 222 });
    piece(P, [[-150, -124], [150, -124], [150, -4], [-150, -4]], { raw: true, w: 4.4, seed: 223, halo: 16 });
    for (let xx = -136; xx < 150; xx += 20) scratch(P, [[xx, -122], [xx + 6, -6]], 1.8, { seed: 224 + xx });
    scratch(P, [[-148, -64], [148, -60]], 2, { seed: 225 });
    piece(P, ell(-150, -64, 22, 60, 16), { raw: true, w: 3.6, seed: 226 });
    scratch(P, Array.from({ length: 20 }, (_, k) => { const a = k * .8 + spin, rr = 20 * k / 19; return [-150 + Math.cos(a) * rr * .36, -64 + Math.sin(a) * rr * 2.6]; }), 2.2, { seed: 227 });
    part(P, -170, -70, Math.sin(t * 5) * .08, () => {
      piece(P, ell(-50, 0, 66, 58, 18), { raw: true, w: 4.4, seed: 228, halo: 16 });
      for (const ex of [-90, -20]) piece(P, [[ex - 18, -42], [ex, -82], [ex + 18, -44]], { raw: true, w: 3.4, seed: 229 });
      iron(P, [[-74, -46], [-70, -24]], 10, { seed: 230 }); iron(P, [[-30, -48], [-34, -26]], 10, { seed: 231 });
      eye(P, -76, -6, 'dizzy', 8, { seed: 232 }); eye(P, -30, -8, 'dizzy', 8, { seed: 234 });
      piece(P, ell(-96, 26, 30, 20, 12), { raw: true, w: 3, seed: 236 }); ironFill(P, ell(-118, 18, 8, 6, 8), { raw: true, seed: 237 });
      ironFill(P, ell(-94, 44, 10, 6, 8), { raw: true, seed: 238 });
    });
  });
}

// ── the sets ──
// the kitchen: earth walls with scratched beams, a shelf of bowls, the doorway with its lintel, the hearth (부뚜막) with its fire mouth (아궁이)
// and the cauldron of red-bean porridge. fire 0..1 (flame height); steam; door 'open' (the bright yard) or 'night'. Fixed layout for 1080x1920.
export const KITCHEN = { hearth: [70, 890, 560, 1160], fire: [300, 1160], pot: [300, 890], door: [700, 900, 520], shelf: [610, 960, 440], floor: 1160 };
export function kitchen(P, t, { fire = 1, steam = true, door = 'open' } = {}) {
  const K = KITCHEN;
  for (const bx of [86, 1010]) scratch(P, [[bx, 150], [bx + 4, K.floor]], 6, { seed: 300 + bx });
  scratch(P, [[40, 210], [1040, 202]], 6, { seed: 302 });
  scratch(P, [[30, K.floor], [1050, K.floor + 6]], 5, { seed: 303 });
  const [d0, d1, dt] = K.door, dp = [[d0, K.floor], [d0, dt], [d1, dt], [d1, K.floor]];
  { const { g } = P; g.save(); g.fillStyle = clayPattern(P); g.fill(new Path2D(`M${dp.map(q => q.join(' ')).join('L')}Z`)); g.restore(); scratch(P, dp, 4, { smooth: false, seed: 304 }); }   // the doorway: slip scraped back to the clay
  if (door === 'night') { piece(P, ell(d1 - 60, dt + 90, 34, 34, 20), { raw: true, w: 3, seed: 306 }); for (let i = 0; i < 4; i++) dot(P, d0 + 40 + i * 40, dt + 200 + (i % 2) * 90, 4, { color: SLIP, seed: 307 + i }); }
  else { for (let i = 0; i < 5; i++) iron(P, [[d0 + 30 + i * 36, K.floor - 4], [d0 + 26 + i * 36, K.floor - 30 - (i % 2) * 14]], 7, { seed: 305 + i }); }
  piece(P, [[d0 - 26, dt - 30], [d1 + 26, dt - 30], [d1 + 26, dt], [d0 - 26, dt]], { raw: true, w: 4, seed: 310 });   // the lintel
  const [s0, s1, sy] = K.shelf;
  piece(P, [[s0, sy], [s1, sy], [s1, sy + 20], [s0, sy + 20]], { raw: true, w: 3.6, seed: 311 });
  for (const bx of [650, 740]) at(P, bx, sy, 1, 1, () => piece(P, [[-30, -26], [30, -26], [22, -4], [-22, -4]], { raw: true, w: 3, seed: 312 + bx }));
  const [h0, hy, h1, hb] = K.hearth;
  piece(P, [[h0, hb], [h0 + 6, hy], [h1 - 6, hy], [h1, hb]], { raw: true, w: 5, seed: 313, halo: 16 });
  const R = mulberry(314);
  for (let i = 0; i < 9; i++) { const sx = h0 + 30 + R() * (h1 - h0 - 60), sy2 = hy + 30 + R() * (hb - hy - 60), rx = 30 + R() * 18, ry = 16 + R() * 8; if (Math.abs(sx - K.fire[0]) < 130 && sy2 > hb - 180) continue; scratch(P, ell(sx, sy2, rx, ry, 10), 2.4, { closed: true, seed: 315 + i }); }
  const [fx, fb] = K.fire;
  const mouthP = [[fx - 90, fb], [fx - 90, fb - 90], [fx - 50, fb - 140], [fx + 50, fb - 140], [fx + 90, fb - 90], [fx + 90, fb]];   // the fire mouth: scraped back to the clay
  { const { g } = P; g.save(); g.fillStyle = clayPattern(P); g.fill(new Path2D(`M${mouthP.map(q => q.join(' ')).join('L')}Z`)); g.restore(); scratch(P, mouthP, 4.6, { closed: true, smooth: false, seed: 330 }); }
  if (fire > 0) for (let i = 0; i < 5; i++) {   // flames flicker with t, the same at the same t
    const fxi = fx - 56 + i * 28, hgt = (40 + 30 * Math.abs(Math.sin(t * 7 + i * 1.9))) * fire;
    piece(P, [[fxi - 14, fb - 6], [fxi + 14, fb - 6], [fxi + 4 + Math.sin(t * 9 + i) * 6, fb - 6 - hgt]], { raw: true, w: 2.4, seed: 331 + i });
    dot(P, fxi, fb - 14, 9 * fire, { color: RUST, seed: 336 + i });
  }
  const [px, py] = K.pot;
  ironFill(P, [[px - 170, py - 20], [px + 170, py - 20], [px + 150, py + 40], [px + 90, py + 70], [px - 90, py + 70], [px - 150, py + 40]], { w: 4.6, seed: 340 });
  iron(P, [[px - 200, py - 2], [px - 166, py - 4]], 14, { seed: 341 }); iron(P, [[px + 166, py - 4], [px + 200, py - 2]], 14, { seed: 342 });
  piece(P, ell(px, py - 22, 176, 30, 24), { raw: true, w: 4.4, seed: 343, halo: 16 });
  dot(P, px, py - 22, 154, { ry: 21, color: C.bean, seed: 344 });
  for (let i = 0; i < 7; i++) dot(P, px - 110 + i * 36, py - 24 + (i % 2) * 6, 5, { color: RUST, seed: 345 + i });   // the beans
  if (steam) for (let i = 0; i < 3; i++) {
    const u = (t * .35 + i / 3) % 1, sx = px - 80 + i * 80, sy0 = py - 60 - u * 200;
    scratch(P, Array.from({ length: 7 }, (_, k) => [sx + Math.sin(k * 1.1 + t * 2 + i) * 16, sy0 - k * 18]), 3, { seed: 350 + i });
  }
}
// the yard at night: a slip moon with scratched rings, a thatched house with its lit kitchen door, iron grass; x0 shifts it (for pans)
export function yard(P, t, { x0 = 0 } = {}) {
  piece(P, ell(820 + x0 * .3, 420, 110, 110, 40), { raw: true, w: 4.4, seed: 400 });
  for (let r = 84; r > 20; r -= 22) scratch(P, ell(820 + x0 * .3, 420, r, r, 36), 2, { closed: true, seed: 401 + r });
  const hx = 900 + x0, wall = [[hx - 250, 1240], [hx - 250, 850], [hx + 320, 850], [hx + 320, 1240]];
  slipFill(P, wall); scratch(P, wall, 4.6, { smooth: false, seed: 420 });
  piece(P, [[hx - 300, 820], [hx - 200, 660], [hx + 60, 620], [hx + 300, 700], [hx + 360, 840], [hx - 280, 870]], { w: 5, seed: 410 });
  for (let i = 0; i < 9; i++) scratch(P, [[hx - 260 + i * 66, 850], [hx - 200 + i * 52, 760], [hx - 150 + i * 40, 680]], 2.4, { seed: 411 + i });
  piece(P, [[hx - 170, 1240], [hx - 170, 940], [hx - 20, 940], [hx - 20, 1240]], { raw: true, w: 4, seed: 421, halo: 16 });
  for (let i = 0; i < 3; i++) dot(P, hx - 95, 1000 + i * 70, 10, { color: 'rgba(140,90,54,.5)', seed: 422 + i });
  scratch(P, [[-200, 1250], [1300, 1240]], 5, { seed: 430 });
  for (let i = 0; i < 12; i++) tuft(P, -150 + i * 120 + x0 * .2, 1250, .8, 431 + i * 3);
}
// the river: a bank at the left, scratched waves that slide with t, a jumping fish
export function river(P, t, { top = 900 } = {}) {
  piece(P, [[-60, top - 60], [300, top - 80], [470, top + 10], [430, top + 80], [-60, top + 90]], { w: 5, seed: 500, halo: 16 });
  for (let i = 0; i < 6; i++) tuft(P, 30 + i * 60, top - 60, .7, 501 + i * 3);
  for (let r = 0; r < 9; r++) {
    const y = top + 120 + r * 72, ph = t * 1.1 + r * .9, pts = [];
    for (let x = -80; x <= 1160; x += 30) pts.push([x, y + Math.sin(x * .02 + ph) * 12]);
    scratch(P, pts, 5, { seed: 510 + r });
  }
  const u = (t * .5) % 1;
  fish(P, 760 + u * 120, top + 420 - Math.sin(u * Math.PI) * 220, .9, { tilt: (u - .5) * 1.6 });
}
// a fish (a favourite of the old potters, drawn new here): slip body, scratched scales and fin, an iron eye
export function fish(P, x, y, s = 1, { tilt = 0 } = {}) {
  const { g } = P;
  g.save(); g.translate(x, y); g.rotate(tilt); g.scale(s, s);
  piece(P, [[-120, 0], [-150, -36], [-140, 0], [-150, 36]], { raw: true, w: 3.6, seed: 520 });
  piece(P, [[-128, 0], [-60, -36], [40, -40], [100, -8], [104, 4], [40, 34], [-60, 32]], { w: 4.4, seed: 521, halo: 16 });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) scratch(P, [[-60 + i * 30, -18 + j * 22], [-48 + i * 30, -8 + j * 22], [-60 + i * 30, 2 + j * 22]], 2, { seed: 522 + i * 2 + j });
  scratch(P, [[-20, -38], [10, -64], [36, -40]], 3, { seed: 530 });
  dot(P, 70, -8, 6, { seed: 531 });
  g.restore();
}
// a tuft of grass in iron
export function tuft(P, x, y, s = 1, seed = 1) { at(P, x, y, s, 1, () => { iron(P, [[0, 0], [-14, -50]], 9, { seed }); iron(P, [[6, 0], [10, -64]], 9, { seed: seed + 1 }); iron(P, [[12, 0], [34, -40]], 8, { seed: seed + 2 }); }); }
// a splash (k 0..1): slip drops thrown up and falling, scratched rings spreading on the water
export function splash(P, x, y, k, { seed = 600 } = {}) {
  if (k <= 0 || k >= 1) return;
  const R = mulberry(seed);
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI * (.15 + R() * .7), v = 300 + R() * 400, px = x + Math.cos(a) * v * k, py = y + Math.sin(a) * v * k + 700 * k * k, r = (10 + R() * 14) * (1 - k * .5);
    piece(P, [[px, py - r * 1.4], [px + r, py], [px, py + r], [px - r, py]], { raw: true, w: 2.4, seed: seed + i });
  }
  for (let i = 0; i < 3; i++) { const q = clamp(k * 1.6 - i * .25); if (q > 0) scratch(P, ell(x, y + 20, 60 + q * 260, 14 + q * 50, 30), 3.4 * (1 - q * .6), { closed: true, seed: seed + 30 + i }); }
}

// the shared sample scene (core/sample-scene.js) in slip and scratched clay, for comparing styles side by side
export function sample(P) {
  drawSample(P, {
    sky: () => ground(P, { seed: 9 }),
    moon: S => { piece(P, S, { raw: true }); for (let r = 100; r > 20; r -= 22) scratch(P, ell(MOON.x, MOON.y, r, r, 40), 2, { closed: true, seed: r }); },
    mountain: (S, ridge) => { scratch(P, ridge, 5, { seed: 2 }); scratch(P, ridge.map(([x, y]) => [x, y + 30]), 2.4, { seed: 3 }); },
    hill: (S, ridge) => scratch(P, ridge, 4, { seed: 4 }),
    ground: () => { for (let i = 0; i < 12; i++) tuft(P, 40 + i * 90, 1410, .7, 10 + i); },
    house: (pt, S) => { if (pt === 'win') return slipFill(P, S); if (pt === 'door') ironFill(P, S, { raw: true, w: 4 }); else piece(P, S, { raw: true }); if (pt === 'roof') ROOF_STRAW.forEach((q, i) => scratch(P, q, 2, { seed: 20 + i })); },
    gotgam: (x, y) => dot(P, x, y, 15, { ry: 17, color: RUST }),
    tiger: S => piece(P, S, { raw: true, w: 4.5 }),
    tail: S => piece(P, S, { raw: true, w: 4 }),
    stripe: (pts, w) => iron(P, pts, w * .9),
    dot: ([x, y], r) => dot(P, x, y, r, { ry: r * .75 }),
  });
  glaze(P, 0);
}
