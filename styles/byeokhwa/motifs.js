// byeokhwa motifs: a Goguryeo tomb wall painted in earth pigments (plaster.js). All figures are original designs in the manner of the
// murals (riders in a flying gallop, dotted robes, feathered caps, banded hills, a three-legged crow in the sun). Feet at (x, y), up is negative.
import { ell, spline, strokePoly } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';
import { drawSample } from '../../core/sample-scene.js';
import { PIG, pigment, brush, paint, bands } from './plaster.js';

export const PALETTE = { ...PIG, skin: '#E8C9A0', horse: '#EAE0CC', water: '#6E8F8A', gold: '#C9993A' };
const C = PALETTE;
const at = (P, x, y, s, look, f) => { const { g } = P; g.save(); g.translate(x, y); g.scale(s * look, s); f(); g.restore(); };
const part = (P, px, py, ang, f) => { const { g } = P; g.save(); g.translate(px, py); g.rotate(ang); f(); g.restore(); };
const mixPt = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// the dotted cloth of Goguryeo robes: small dots inside a shape
function dots(P, pts, col, { gap = 18, r = 3.2, seed = 1 } = {}) {
  const { g } = P, S = spline(pts, true, 8); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of S) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const p = new Path2D(); S.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath();
  g.save(); g.clip(p); g.fillStyle = col; g.globalAlpha *= .85;
  for (let y = y0, row = 0; y < y1; y += gap, row++) for (let x = x0 + (row % 2) * gap / 2; x < x1; x += gap) { g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); }
  g.restore();
}

// ── the wall's world ──
// hills in the hunting-scene manner: a row of rounded humps, each outlined in coloured bands; wide enough to slide sideways
export function hills(P, y, { seed = 1, x0 = -300, x1 = P.W + 300, h = 150, wd = 230 } = {}) {
  const R = mulberry(seed);
  for (let x = x0; x < x1; x += wd * (.7 + R() * .5)) {
    const hh = h * (.6 + R() * .6), w = wd * (.8 + R() * .5), pts = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [x + w / 2 - Math.cos(a) * w / 2, y - Math.sin(a) * hh]; });
    pigment(P, [...pts, [x + w, y + 10], [x, y + 10]], R() < .5 ? C.green : C.ochre, { alpha: .35, seed: seed + x | 0 });
    bands(P, pts, { gap: 16, w: 10, seed: seed + (x | 0) });
  }
}
// a river: a band of green-blue water with brushed wave lines that travel with t
export function river(P, y0, y1, { t = 0, x0 = -100, x1 = P.W + 100, seed = 5 } = {}) {
  pigment(P, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], C.water, { raw: true, alpha: .75, seed });
  const R = mulberry(seed);
  for (let row = 0; row < 4; row++) {
    const yy = y0 + (y1 - y0) * (row + .6) / 4.4, ph = R() * 6 + t * (1.2 + row * .3);
    brush(P, Array.from({ length: 30 }, (_, i) => { const x = x0 + (x1 - x0) * i / 29; return [x, yy + Math.sin(x / 46 + ph) * 9]; }), 4, { col: row % 2 ? C.black : C.white, seed: seed + row, alpha: .7 });
  }
}
// the sun with the three-legged crow (삼족오) inside, a yellow ring around it
export function sun(P, x, y, r) {
  paint(P, ell(x, y, r * 1.15, r * 1.15, 30), C.ochre, { raw: true, w: 3, seed: 60 });
  paint(P, ell(x, y, r, r, 30), C.red, { raw: true, w: 4, seed: 61 });
  const k = r / 100;
  pigment(P, [[x - 50 * k, y + 5 * k], [x - 20 * k, y - 30 * k], [x + 25 * k, y - 35 * k], [x + 55 * k, y - 50 * k], [x + 45 * k, y - 25 * k], [x + 30 * k, y + 10 * k], [x - 10 * k, y + 20 * k]], C.black, { alpha: .95, seed: 62 });
  for (const lx of [-8, 6, 20]) brush(P, [[x + lx * k, y + 14 * k], [x + (lx - 4) * k, y + 48 * k]], 4 * k, { seed: 63 + lx });   // three legs
  pigment(P, [[x - 50 * k, y + 5 * k], [x - 85 * k, y - 10 * k], [x - 60 * k, y + 20 * k]], C.black, { raw: true, seed: 64 });
}
// a tree in the mural manner: a red-brown trunk and round clusters of leaf strokes
export function tree(P, x, y, s = 1, { seed = 70 } = {}) {
  at(P, x, y, s, 1, () => {
    brush(P, [[0, 0], [6, -120], [-4, -220]], 16, { col: C.red, seed });
    for (const [cx, cy, r] of [[-50, -230, 60], [40, -260, 70], [0, -320, 60]]) {
      pigment(P, ell(cx, cy, r, r * .8, 14), C.green, { raw: true, alpha: .7, seed: seed + cx });
      brush(P, ell(cx, cy, r, r * .8, 14), 3, { closed: true, raw: true, seed: seed + cy });
    }
  });
}
// a straw target with arrows in it (hits)
export function target(P, x, y, r, { hits = 0, seed = 80 } = {}) {
  [[1, C.white], [.7, C.red], [.4, C.ochre], [.15, C.black]].forEach(([k, c], i) => paint(P, ell(x, y, r * k, r * k, 24), c, { raw: true, w: 3, seed: seed + i }));
  const R = mulberry(seed);
  for (let i = 0; i < hits; i++) { const a = R() * 6.28, d = R() * r * .3, hx = x + Math.cos(a) * d, hy = y + Math.sin(a) * d; arrow(P, hx - 90, hy - 6 + R() * 12, hx, hy, { seed: seed + 10 + i }); }
}
// an arrow from (x0, y0) to its point at (x1, y1)
export function arrow(P, x0, y0, x1, y1, { seed = 90 } = {}) {
  brush(P, [[x0, y0], [x1, y1]], 3.5, { raw: true, seed });
  const a = Math.atan2(y1 - y0, x1 - x0), c = Math.cos(a), s = Math.sin(a);
  pigment(P, [[x1, y1], [x1 - c * 16 + s * 6, y1 - s * 16 - c * 6], [x1 - c * 16 - s * 6, y1 - s * 16 + c * 6]], C.black, { raw: true, seed });
  for (const side of [-1, 1]) brush(P, [[x0 + c * 4, y0 + s * 4], [x0 - c * 10 + side * s * 12, y0 - s * 10 - side * c * 12]], 3, { col: C.red, raw: true, seed: seed + side });
}
// a fish and a soft-shelled turtle (자라) rising from the water
export function fish(P, x, y, s = 1, { look = 1, wiggle = 0, seed = 100 } = {}) {
  at(P, x, y, s, look, () => {
    part(P, -40, 0, wiggle * .4, () => paint(P, [[0, 0], [-40, -26], [-34, 0], [-40, 26]], C.ochre, { raw: true, w: 3, seed: seed + 1 }));
    paint(P, [[-44, 0], [-10, -24], [36, -14], [54, 0], [36, 14], [-10, 22]], C.white, { w: 4, seed });
    pigment(P, ell(34, -4, 4, 4, 8), C.black, { raw: true, seed: seed + 2 });
  });
}
export function turtle(P, x, y, s = 1, { look = 1, paddle = 0, seed = 110 } = {}) {
  at(P, x, y, s, look, () => {
    for (const [lx, ly, a] of [[-40, 16, -1], [40, 16, 1], [-40, -16, -1], [40, -16, 1]]) part(P, lx, ly, a * (.4 + paddle * .3), () => paint(P, [[0, -6], [26, -8], [30, 6], [0, 6]], C.green, { raw: true, w: 3, seed: seed + lx + ly }));
    paint(P, [[54, -10], [76, -6], [76, 6], [54, 10]], C.green, { raw: true, w: 3, seed: seed + 5 });
    paint(P, ell(0, 0, 56, 36, 18), C.ochre, { raw: true, w: 4, seed });
    for (const d of [-20, 0, 20]) brush(P, [[d, -30], [d * 1.2, 30]], 2.5, { seed: seed + d });
  });
}
// a palace hall: a black tiled roof with upswept eaves, red pillars, ochre walls, a banner
export function palace(P, x, y, s = 1, { seed = 120, wave = 0 } = {}) {
  at(P, x, y, s, 1, () => {
    paint(P, [[-200, -10], [200, -10], [200, 0], [-200, 0]], C.black, { raw: true, w: 0, seed });
    paint(P, [[-180, -160], [180, -160], [180, -10], [-180, -10]], C.ochre, { raw: true, w: 4, seed: seed + 1 });
    for (const px of [-160, -60, 60, 160]) paint(P, [[px - 9, -160], [px + 9, -160], [px + 9, -10], [px - 9, -10]], C.red, { raw: true, w: 3, seed: seed + px });
    paint(P, [[-270, -150], [-240, -166], [240, -166], [270, -150], [286, -172], [230, -218], [120, -246], [0, -256], [-120, -246], [-230, -218], [-286, -172]], C.black, { w: 3, seed: seed + 3 });   // a heavy roof with upswept eaves
    for (let i = -5; i <= 5; i++) brush(P, [[i * 42, -170], [i * 38, -246 + Math.abs(i) * 6]], 3, { col: C.plaster, seed: seed + 30 + i, alpha: .6 });
    brush(P, [[150, -260], [150, -420]], 6, { col: C.black, seed: seed + 4 });
    pigment(P, [[150, -420], [240, -410 + wave * 10], [230, -370 + wave * 8], [150, -380]], C.red, { seed: seed + 5 });
  });
}

// ── people and horses ──
export const RIDER = { kind: 'jumong', back: false, draw: 0, mouth: 0 };
// a horse in the flying gallop (gait 0: legs stretched fore and aft, 1: gathered under), with an optional rider
export function horse(P, x, y, s = 1, { gait = 0, col = C.horse, look = 1, rider, seed = 200 } = {}) {
  at(P, x, y, s, look, () => {
    const L = (a, b) => mixPt(a, b, gait);
    for (const [hip, out, gat] of [[[-90, -118], [-195, -75], [-110, -18]], [[-70, -118], [-180, -62], [-80, -14]], [[90, -118], [195, -82], [120, -18]], [[110, -118], [185, -66], [140, -14]]]) {
      const foot = L(out, gat), knee = [(hip[0] + foot[0]) / 2 + (foot[0] - hip[0]) * .05, (hip[1] + foot[1]) / 2 - 6];
      brush(P, [hip, knee, foot], 16, { col: C.black, seed: seed + hip[0] });
      brush(P, [hip, knee, foot], 10, { col, seed: seed + hip[0] + 1, alpha: 1 });
    }
    brush(P, [[-120, -140], [-185, -168], [-232, -148]], 14, { col: C.black, seed: seed + 3 });   // the tail flies out behind
    paint(P, [[-125, -128], [-80, -172], [40, -182], [110, -165], [135, -132], [95, -104], [-70, -102], [-128, -110]], col, { w: 5, seed: seed + 4 });
    paint(P, [[95, -158], [140, -222], [176, -238], [205, -220], [198, -200], [168, -198], [138, -146]], col, { w: 5, seed: seed + 5 });
    brush(P, [[150, -228], [140, -252]], 6, { seed: seed + 6 });
    pigment(P, ell(178, -222, 4, 4, 8), C.black, { raw: true, seed: seed + 7 });
    brush(P, [[100, -180], [150, -222]], 7, { col: C.red, seed: seed + 8 });   // the mane in red
    pigment(P, [[-40, -182], [40, -186], [46, -170], [-44, -166]], C.red, { raw: true, seed: seed + 9 });   // saddle cloth
    if (rider) at(P, 0, -178, 1, rider.back ? -1 : 1, () => person(P, 0, 0, .95, { seated: true, ...rider }));
  });
}
// a person: kind 'jumong' (feathered cap, dotted red robe, a bow), 'soldier' (helmet, ochre robe, a spear), 'prince' (black dotted robe, a gold cap)
// pose: draw 0..1 (the bow pulled), arm (a pointing arm, radians), mouth, seated (riding: no legs), walk (-1..1)
export function person(P, x, y, s = 1, { kind = 'jumong', draw = 0, arm = 0, mouth = 0, seated = false, walk = 0, seed = 300 } = {}) {
  const robe = { jumong: C.red, soldier: C.ochre, prince: C.black }[kind], dot = { jumong: C.black, soldier: C.red, prince: C.white }[kind];
  at(P, x, y, s, 1, () => {
    if (!seated) for (const [lx, a] of [[-14, walk * .35], [14, -walk * .35]]) part(P, lx, -120, a, () => paint(P, [[-12, 0], [12, 0], [11, 116], [26, 122], [-10, 122]], C.white, { raw: true, w: 3, seed: seed + lx }));
    const torso = seated ? [[-34, 0], [34, 0], [30, -100], [14, -116], [-14, -116], [-30, -100]] : [[-48, -110], [48, -110], [36, -220], [14, -236], [-14, -236], [-36, -220]];
    paint(P, torso, robe, { raw: true, w: 4, seed: seed + 2 }); dots(P, torso, dot, { seed });
    const top = seated ? -116 : -236;
    at(P, 0, top, 1, 1, () => {
      paint(P, ell(4, -30, 24, 28, 14), C.skin, { raw: true, w: 3.5, seed: seed + 3 });
      if (kind === 'jumong') { paint(P, [[-20, -52], [24, -52], [18, -66], [-14, -66]], C.black, { raw: true, w: 0, seed: seed + 4 }); for (const fx of [-8, 8]) brush(P, [[fx, -64], [fx - 6, -112], [fx + 4, -128]], 6, { col: C.ochre, seed: seed + fx }); }   // the feathered cap (조우관)
      if (kind === 'soldier') paint(P, [[-26, -40], [-20, -66], [0, -76], [22, -66], [28, -40]], C.blue, { w: 3, seed: seed + 4 });
      if (kind === 'prince') paint(P, [[-22, -50], [24, -50], [20, -76], [-18, -76]], C.gold, { raw: true, w: 3, seed: seed + 4 });
      pigment(P, ell(14, -32, 3, 3.6, 8), C.black, { raw: true, seed: seed + 5 });
      if (mouth > .1) pigment(P, ell(18, -12, 5, 1.5 + 5 * mouth, 8), C.black, { raw: true, seed: seed + 6 }); else brush(P, [[10, -12], [22, -11]], 2.4, { raw: true, seed: seed + 7 });
    });
    const sh = top + 10;
    if (kind === 'jumong') {   // the bow held out in front, the string pulled back to the chest
      const bx = 70, pull = 20 + draw * 40;
      brush(P, [[bx, sh - 80], [bx + 26, sh], [bx, sh + 80]], 6, { col: C.red, seed: seed + 8 });
      brush(P, [[bx, sh - 80], [bx - pull, sh], [bx, sh + 80]], 1.6, { raw: true, seed: seed + 9 });
      brush(P, [[10, sh], [bx + 20, sh]], 11, { col: robe, seed: seed + 10 }); brush(P, [[0, sh + 6], [bx - pull, sh]], 11, { col: robe, seed: seed + 11 });
      if (draw > .2) arrow(P, bx - pull - 6, sh, bx + 40, sh, { seed: seed + 12 });
    } else if (kind === 'soldier') {
      brush(P, [[30, sh + 120], [40, sh - 160]], 4, { col: C.black, seed: seed + 8 }); pigment(P, [[34, sh - 160], [46, sh - 160], [40, sh - 196]], C.blue, { raw: true, seed: seed + 9 });
      brush(P, [[10, sh], [36, sh + 20]], 11, { col: robe, seed: seed + 10 });
    } else part(P, 20, sh, -1.2 + arm, () => brush(P, [[0, 0], [0, 100]], 12, { col: robe, seed: seed + 8 }));
  });
}

// the shared sample scene (core/sample-scene.js) painted on the tomb wall, for comparing styles side by side
export function sample(P) {
  const { g } = P;
  drawSample(P, {
    sky: () => {},
    moon: pts => { pigment(P, pts, C.white, { raw: true }); brush(P, pts, 8, { col: C.red, closed: true, raw: true }); },
    mountain: (S, ridge) => { pigment(P, S, C.ochre, { raw: true, alpha: .22 }); bands(P, ridge); },
    hill: (S, ridge) => { pigment(P, S, C.green, { raw: true, alpha: .3 }); brush(P, ridge, 7); },
    ground: () => {},
    house: (pt, S) => paint(P, S, { wall: '#E6D6B4', door: C.red, win: '#D9A63E', roof: C.ochre }[pt], { raw: true }),
    gotgam: (x, y) => paint(P, ell(x, y, 15, 17, 12), '#B4442A', { raw: true, w: 2.5 }),
    tiger: (S, role) => paint(P, S, { body: '#C4923C', legBack: '#A97A30', belly: '#EADCBD' }[role], { raw: true }),
    tail: S => paint(P, S, '#C4923C', { raw: true }),
    stripe: (pts, w) => brush(P, pts, w),
    dot: ([x, y], r, role) => pigment(P, ell(x, y, r, r * .8, 10), role === 'eye' ? '#F1E6C9' : C.black, { raw: true }),
  });
  void g;
}
