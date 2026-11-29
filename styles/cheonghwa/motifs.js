// cheonghwa motifs: everything painted in cobalt on the white glaze (cobalt.js): lines, washes, glaze-white bodies. All characters are original
// designs. Figures are drawn in their own units: feet at (x, y), up is negative, look 1 faces right, -1 left. Joints turn with part().
import { ell, at, part } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';
import { drawSample, ROOF_STRAW } from '../../core/sample-scene.js';
import { GLAZE, IVORY, MIST, CO, DEEP, WASH, MID, PALE, glaze, line, wash, blank, dot, spiral } from './cobalt.js';

export const PALETTE = { glaze: GLAZE, ivory: IVORY, mist: MIST, cobalt: CO, deep: DEEP, wash: WASH, mid: MID, pale: PALE, shadow: '#5A6E7D', sheen: '#FFFFFF' };

// a white shape with a cobalt outline (the usual way a body is painted: the pot shows through)
const body = (P, pts, w = 4, o = {}) => { blank(P, pts, o); line(P, pts, w, { closed: true, smooth: !o.raw, ...o }); };

// ── the sky ──
// the moon: a breath of wash, a firm rim and a fainter inner rim
export function moon(P, x, y, r, { a = 1 } = {}) {
  wash(P, ell(x, y, r, r, 48), .16 * a, { blur: 10, rim: 0 });
  line(P, ell(x, y, r, r, 64), 5.5, { closed: true, seed: 3 });
  line(P, ell(x, y, r * .93, r * .93, 56), 1.6, { closed: true, seed: 4, pool: 0, a: .7 });
}
// stars: small cobalt dots, the larger with four short rays; they twinkle with t (each its own seeded phase)
export function stars(P, { n = 24, seed = 5, x0 = 60, x1 = 1020, y0 = 220, y1 = 1100, t = 0 } = {}) {
  const R = mulberry(seed), { g } = P;
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), r = 2 + R() * 3.2, ph = R() * 6.28, a0 = g.globalAlpha;
    g.globalAlpha = a0 * (.55 + .45 * Math.sin(t * 1.6 + ph) ** 2);
    dot(P, x, y, r);
    if (r > 4) line(P, [[[x - r * 3.2, y], [x + r * 3.2, y]], [[x, y - r * 3.2], [x, y + r * 3.2]]], 1.4, { smooth: false, pool: 0, seed: i });
    g.globalAlpha = a0;
  }
}
// a cloud in the old porcelain way: lobes outlined, a pale wash inside, a curling tail. s scale, look ±1
export function cloud(P, x, y, s = 1, { seed = 1, look = 1, a = .3 } = {}) {
  at(P, x, y, s, look, () => {
    const lobes = [[-58, 4, 34], [-14, -18, 44], [36, -6, 36], [72, 10, 24]];
    wash(P, lobes.map(([cx, cy, r]) => ell(cx, cy, r, r * .8, 14)), a, { blur: 3, rim: 0 });
    line(P, lobes.map(([cx, cy, r]) => Array.from({ length: 16 }, (_, k) => { const an = Math.PI * (.95 + k / 15 * 1.25); return [cx + Math.cos(an) * r, cy + Math.sin(an) * r * .8]; })), 3.4, { seed });
    line(P, [[-96, 30], [-40, 34], [20, 30], [70, 34], [104, 24]], 3, { seed: seed + 1 });
    line(P, spiral(-100, 18, 16, 1.3, 24, -1, 0), 2.6, { seed: seed + 2 });
    line(P, [[100, 24], [140, 16], [180, 22], [210, 10]], 2.2, { seed: seed + 3, pool: .3 });
  });
}

// ── the moon's garden ──
// the cassia tree (계수나무): a gnarled trunk that splits into three limbs, branches to a dome of leaf clusters, each cluster a wash with a
// scalloped top edge and darker leaves painted in. Roots at (x, y), about 520 tall at s = 1. sway (0..1) moves the clusters a little.
export function cassia(P, x, y, s = 1, { seed = 7, sway = 0 } = {}) {
  at(P, x, y, s, 1, () => {
    const R = mulberry(seed), sw = i => sway * Math.sin(i * 1.7) * 5;
    const C = [[-200, -330, 66], [-130, -410, 74], [-40, -455, 78], [60, -455, 76], [145, -405, 72], [205, -330, 62], [-95, -330, 64], [95, -335, 64], [0, -375, 70]]
      .map(([cx, cy, r]) => [cx + (R() - .5) * 16, cy + (R() - .5) * 14, r * (.92 + R() * .16)]);
    wash(P, [[-36, 0], [-22, -90], [-30, -170], [-16, -240], [0, -262], [18, -240], [28, -170], [22, -90], [40, 0]], .24, { blur: 3 });
    line(P, [[[-44, 4], [-22, -90], [-30, -170], [-14, -244], [-60, -300], [-150, -330]], [[46, 4], [22, -90], [28, -170], [16, -240], [70, -300], [150, -340]], [[-4, -256], [4, -320], [0, -390]]], 4.6, { seed });
    line(P, [spiral(-6, -110, 10, 1.2, 18, 1), spiral(8, -190, 8, 1.1, 16, -1)], 2, { seed: seed + 1, pool: 0 });
    line(P, C.map(([cx, cy], i) => { const sx = cx > 0 ? 40 : cx < 0 ? -40 : 0; return [[sx * (i % 2 ? 1.4 : 2), -280 - (i % 3) * 14], [cx * .6 + sx * .2, (cy - 300) / 2 - 6], [cx + sw(i), cy + 16]]; }), 3, { seed: seed + 2 });
    C.forEach(([cx, cy, r], i) => wash(P, ell(cx + sw(i), cy, r, r * .74, 18, R()), .34 + R() * .12, { blur: 7 }));
    line(P, C.map(([cx, cy, r], i) => Array.from({ length: 14 }, (_, k) => { const an = Math.PI * (1.08 + k / 13 * .84); return [cx + sw(i) + Math.cos(an) * r * (1 + .06 * Math.sin(k * 2.4)), cy + Math.sin(an) * r * .74]; })), 2.6, { seed: seed + 3, pool: .4 });
    const leaves = [];
    C.forEach(([cx, cy, r], i) => { for (let j = 0; j < 6; j++) { const an = R() * 6.283, d = (.2 + R() * .6) * r, lx = cx + sw(i) + Math.cos(an) * d, ly = cy + Math.sin(an) * d * .7, la = R() * 3.14; leaves.push(ell(lx, ly, 11 + R() * 4, 4.5, 8, la)); } });
    wash(P, leaves, .75, { raw: true, blur: 1, rim: 0 });
  });
}
// the moon's ground: a soft washed rise with small craters drawn in
export function moonGround(P, y = 1250, { x0 = -200, x1 = 1280, seed = 9 } = {}) {
  const R = mulberry(seed), top = Array.from({ length: 12 }, (_, i) => [x0 + (x1 - x0) * i / 11, y - Math.sin(i / 11 * Math.PI) * 40 + (R() - .5) * 14]);
  wash(P, [...top, [x1, y + 160], [x0, y + 160]], .2, { blur: 10, rim: 0 });
  line(P, top, 4, { seed });
  line(P, Array.from({ length: 5 }, () => { const cx = x0 + 160 + R() * (x1 - x0 - 320), cy = y + 40 + R() * 80, r = 14 + R() * 22; return ell(cx, cy, r, r * .4, 14); }), 2, { closed: true, seed: seed + 1, pool: 0 });
}
// a round rice cake (떡): white, outlined, a little flower pressed on top; r its radius
export function cake(P, x, y, r = 20) {
  blank(P, ell(x, y, r, r * .62, 16)); line(P, ell(x, y, r, r * .62, 20), 2.6, { closed: true, seed: 5, pool: .2 });
  line(P, [[x - r, y + 2], [x - r * .9, y + r * .7], [x + r * .9, y + r * .7], [x + r, y + 2]], 2, { seed: 7, pool: 0 });
  line(P, [0, 1, 2, 3].map(i => ell(x + Math.cos(i * 1.571) * r * .22, y + Math.sin(i * 1.571) * r * .14, r * .16, r * .1, 8, i * 1.571)), 1.2, { closed: true, pool: 0, halo: .5 });
}
// a plate with cakes on it (k: how many of the three are on it)
export function plate(P, x, y, s = 1, { k = 3 } = {}) {
  at(P, x, y, s, 1, () => {
    body(P, ell(0, 0, 62, 14, 24), 3);
    [[-24, -12], [24, -12], [0, -28]].slice(0, k).forEach(([cx, cy]) => cake(P, cx, cy, 22));
  });
}

// ── the jade rabbit (옥토끼) ──
// The rabbit stands on its hind legs, a white body with a cobalt outline, long ears washed inside. About 410 tall at s = 1, facing right.
// pose: lift 0..1 (the pestle raised), ear (ears tip back), head (tilt), eye 1 open .. 0 shut, mouth 0..1, lean, hold 'pestle' | 'plate' | null,
// cakes (on the plate, 0..3). With hold 'pestle' the mortar (절구) stands in front of it.
export const RABBIT = { lift: 0, ear: 0, head: 0, eye: 1, mouth: 0, lean: 0, hold: 'pestle', cakes: 3 };
export function rabbit(P, x, y, s = 1, pose = {}, { look = 1 } = {}) {
  const p = { ...RABBIT, ...pose };
  at(P, x, y, s, look, () => {
    const { g } = P; g.translate(0, -100); g.rotate(p.lean); g.translate(0, 100);
    const pawY = -170 - p.lift * 75, hand = p.hold === 'pestle' ? [[118, pawY - 26], [112, pawY + 12]] : p.hold === 'plate' ? [[96, -176], [110, -158]] : [[40, -120], [52, -104]];
    const arm = ([hx, hy], sx, sy) => { const dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 1, nx = -dy / d * 13, ny = dx / d * 13; body(P, [[sx + nx, sy + ny], [hx + nx * .8, hy + ny * .8], [hx - nx * .8, hy - ny * .8], [sx - nx, sy - ny]], 3.2); body(P, ell(hx, hy, 14, 12, 12), 3); };
    part(P, -2, -268, -p.ear * .5 - .08, () => { body(P, [[-10, 0], [-30, -60], [-36, -118], [-22, -138], [-6, -118], [6, -50]], 3.4); wash(P, [[-14, -10], [-26, -60], [-28, -110], [-18, -116], [-8, -60]], .3, { blur: 2.5, rim: 0 }); });
    arm(hand[0], 20, -176);
    if (p.hold === 'pestle') {
      body(P, [[72, -88], [178, -88], [166, -34], [150, 0], [100, 0], [84, -34]], 3.8, { raw: true });
      wash(P, [[84, -64], [166, -64], [162, -50], [88, -50]], .55, { raw: true, blur: 1.5 });
      line(P, [[[86, -40], [164, -40]], [[100, 0], [96, 10], [154, 10], [150, 0]]], 2.4, { seed: 31, pool: 0 });
      body(P, ell(125, -90, 40, 10, 16), 2.4);
      body(P, [[116, pawY - 126], [134, pawY - 126], [133, pawY + 84], [117, pawY + 84]], 3.4, { raw: true });
      wash(P, [[116, pawY - 120], [134, pawY - 120], [134, pawY - 96], [116, pawY - 96]], .5, { raw: true, blur: 1.5 });
      line(P, ell(125, -88, 54, 12, 22), 3.4, { closed: true, seed: 33 });
    }
    body(P, [[-30, -14], [-62, -60], [-66, -128], [-46, -186], [-4, -206], [38, -186], [58, -126], [52, -62], [26, -20]], 4.2);
    wash(P, [[-58, -70], [-62, -128], [-44, -178], [-26, -150], [-34, -86]], .2, { blur: 5, rim: 0 });
    line(P, [[30, -176], [46, -120], [34, -50]], 2, { seed: 21, pool: 0, a: .7 });
    body(P, ell(-66, -58, 20, 18, 12), 2.6); line(P, spiral(-68, -58, 11, 1.2, 18, 1), 1.6, { seed: 22, pool: 0 });
    body(P, [[-54, -4], [-62, -40], [-36, -66], [-6, -46], [0, -18], [62, -10], [70, 0], [-50, 2]], 3.8);
    part(P, 18, -200, p.head, () => {
      body(P, ell(8, -34, 56, 48, 18), 4.2);
      wash(P, ell(30, -20, 14, 9, 10), .18, { blur: 3, rim: 0 });
      if (p.eye > .3) dot(P, 30, -42, 6.5, 7.5 * p.eye, { col: DEEP });
      else line(P, [[22, -40], [30, -36], [38, -40]], 2.6, { seed: 41, pool: 0 });
      dot(P, 62, -30, 4, 3.2);
      if (p.mouth > .1) line(P, ell(56, -16, 5, 2 + 5 * p.mouth, 10), 2, { closed: true, seed: 42, pool: 0 });
      else line(P, [[48, -18], [54, -14], [60, -18]], 2, { seed: 43, pool: 0 });
      line(P, [[[58, -26], [86, -32]], [[58, -22], [88, -20]], [[56, -18], [84, -8]]], 1.2, { seed: 44, pool: 0, halo: .5 });
      part(P, -6, -74, -p.ear * .45, () => { body(P, [[-12, 4], [-26, -60], [-24, -120], [-8, -142], [8, -122], [12, -56], [8, 4]], 3.6); wash(P, [[-6, -6], [-16, -60], [-14, -110], [-6, -118], [2, -60]], .42, { blur: 2.5, rim: 0 }); });
    });
    arm(hand[1], 30, -164);
    if (p.hold === 'plate') plate(P, 108, -184, .9, { k: p.cakes });
  });
}

// ── the village and the room ──
// a house with a tiled roof (기와): upturned eaves, tile lines, a window lit (glaze white) or dark (washed). s scale
export function house(P, x, y, s = 1, { lit = 0, seed = 1 } = {}) {
  at(P, x, y, s, 1, () => {
    wash(P, [[-90, -100], [90, -100], [90, 0], [-90, 0]], .12, { raw: true, blur: 3, rim: 0 });
    line(P, [[[-90, -100], [-90, 0]], [[90, -100], [90, 0]], [[-110, 0], [110, 0]]], 3.2, { smooth: false, seed });
    const roof = [[-150, -96], [-130, -118], [-70, -146], [0, -156], [70, -146], [130, -118], [150, -96], [120, -104], [0, -118], [-120, -104]];
    wash(P, roof, .55, { blur: 2 }); line(P, roof, 3.6, { closed: true, seed: seed + 1 });
    line(P, Array.from({ length: 9 }, (_, i) => { const u = -100 + i * 25; return [[u, -110 - Math.cos(u / 130) * 30], [u * 1.05, -104 - Math.cos(u / 130) * 8]]; }), 1.6, { seed: seed + 2, pool: 0 });
    wash(P, [[-34, -78], [34, -78], [34, -20], [-34, -20]], lit ? .06 : .5, { raw: true, blur: 1.5 });
    line(P, [[[-34, -78], [34, -78], [34, -20], [-34, -20], [-34, -78]], [[0, -78], [0, -20]], [[-34, -49], [34, -49]]], 2.4, { smooth: false, seed: seed + 3 });
  });
}
// far hills: two washed ridges
export function hills(P, y, { x0 = -200, x1 = 1280, seed = 11 } = {}) {
  const R = mulberry(seed);
  [0, 1].forEach(j => {
    const top = Array.from({ length: 9 }, (_, i) => [x0 + (x1 - x0) * i / 8, y + j * 70 - 60 - R() * 110]);
    wash(P, [...top, [x1, y + 700], [x0, y + 700]], .2 + j * .08, { blur: 8, rim: 0 }); line(P, top, 3.4 - j, { seed: seed + j });
  });
}
// a round moon window (만월창): a frame ring with lattice spokes; inside() draws what is seen through it (clipped to the opening)
export function roundWindow(P, x, y, r, inside) {
  const { g } = P, o = r * .88;
  g.save(); g.beginPath(); g.arc(x, y, o, 0, 6.283); g.clip(); inside(); g.restore();
  wash(P, [ell(x, y, r, r, 48), ell(x, y, o, o, 48).reverse()], .16, { raw: true, blur: 2, rim: 0 });
  line(P, ell(x, y, r, r, 64), 7, { closed: true, seed: 61 }); line(P, ell(x, y, o, o, 64), 3.4, { closed: true, seed: 62, pool: 0 });
  line(P, Array.from({ length: 16 }, (_, i) => { const an = i / 16 * 6.283; return [[x + Math.cos(an) * o, y + Math.sin(an) * o], [x + Math.cos(an) * r, y + Math.sin(an) * r]]; }), 2.2, { smooth: false, seed: 63, pool: 0 });
}
// the room: a washed wall, a floor line and the floor squares (장판) going back
export function room(P, { floor = 1180 } = {}) {
  wash(P, [[-300, -400], [1380, -400], [1380, floor], [-300, floor]], .14, { raw: true, blur: 6, rim: 0 });
  line(P, [[-300, floor], [1380, floor]], 4, { smooth: false, seed: 71 });
  line(P, Array.from({ length: 8 }, (_, i) => [[-280 + i * 240, floor + 6], [-520 + i * 300, floor + 520]]), 1.6, { smooth: false, seed: 72, pool: 0, a: .7 });
}
// a child asleep, lying with the head to the left on a pillow, under a quilt with a scroll border. breath 0..1 lifts the quilt, smile 0..1
export function child(P, x, y, s = 1, { breath = 0, smile = 0, seed = 81 } = {}) {
  at(P, x, y, s, 1, () => {
    body(P, [[-214, -10], [-218, -70], [-90, -76], [-84, -12]], 3.4, { raw: true });
    line(P, ell(-210, -42, 14, 30, 18), 2.4, { closed: true, seed, pool: 0 }); line(P, spiral(-210, -42, 11, 1.4, 18, 1), 1.6, { seed: seed + 1, pool: 0 });
    body(P, ell(-150, -112, 58, 52, 20), 4);
    wash(P, [[-206, -120], [-196, -160], [-150, -172], [-104, -150], [-96, -124], [-126, -140], [-176, -134]], .62, { blur: 2 });
    line(P, [[-206, -120], [-196, -160], [-150, -172], [-104, -150], [-96, -124]], 3, { seed: seed + 2 });
    line(P, [[[-170, -108], [-160, -102], [-148, -108]], [[-134, -110], [-124, -104], [-112, -110]]], 2.6, { seed: seed + 3, pool: 0 });
    line(P, [[-148, -84 + smile], [-138, -80 + smile * 4], [-128, -84 + smile]], 2.2, { seed: seed + 4, pool: 0 });
    wash(P, ell(-112, -92, 12, 8, 10), .16, { blur: 3, rim: 0 });
    const top = Array.from({ length: 9 }, (_, i) => [-100 + i * 62, -118 - Math.sin(i / 8 * Math.PI) * (40 + breath * 8)]);
    body(P, [...top, [404, -8], [-104, -8]], 4.2);
    line(P, top.map(([qx, qy]) => [qx, qy + 26]).slice(1, -1), 2.4, { seed: seed + 5, pool: 0 });
    line(P, [0, 1, 2, 3, 4].map(i => spiral(-10 + i * 90, -60 - Math.sin((i + .5) / 5 * Math.PI) * 18, 18, 1.4, 22, i % 2 ? 1 : -1)), 2.4, { seed: seed + 6, pool: .5 });
    wash(P, [0, 1, 2, 3, 4].map(i => ell(30 + i * 90, -36, 12, 7, 10)), .5, { blur: 1.5, rim: 0 });
  });
}

// the shared sample scene (core/sample-scene.js) in cobalt on white glaze, for comparing styles side by side
export function sample(P) {
  const ln = (S, w) => line(P, S, w, { closed: true, smooth: false });
  drawSample(P, {
    sky: () => glaze(P),
    moon: S => { wash(P, S, .18, { raw: true, blur: 4, rim: 0 }); ln(S, 6); },
    mountain: (S, ridge) => { wash(P, S, .32, { raw: true, blur: 4 }); line(P, ridge, 5); line(P, ridge.map(([x, y]) => [x, y + 40]), 2.5, { pool: 0 }); },
    hill: (S, ridge) => { wash(P, S, .5, { raw: true, blur: 4 }); line(P, ridge, 4); },
    ground: () => line(P, [[-60, 1372], [400, 1366], [800, 1378], [1140, 1364]], 4),
    house: (pt, S) => {
      wash(P, S, { roof: .42, wall: .08, door: .75, win: .2 }[pt], { raw: true, blur: 3 }); ln(S, pt === 'roof' || pt === 'wall' ? 4 : 3);
      if (pt === 'roof') line(P, ROOF_STRAW, 2.6, { pool: 0 });
      if (pt === 'win') line(P, [[[880, 1245], [880, 1325]], [[815, 1285], [945, 1285]], [[962, 1205], [962, 1360]], [[1025, 1205], [1025, 1360]]], 2.6, { smooth: false });
    },
    gotgam: (x, y) => { wash(P, ell(x, y, 15, 17, 12), .6, { raw: true, blur: 2 }); line(P, ell(x, y, 15, 17, 12), 2.5, { closed: true, smooth: false }); },
    tiger: (S, role) => { blank(P, S, { raw: true }); const a = { body: .42, legBack: .62, belly: 0 }[role]; if (a) wash(P, S, a, { raw: true, blur: 3 }); ln(S, 4); },
    tail: S => { wash(P, S, .42, { raw: true, blur: 3 }); ln(S, 4); },
    stripe: (pts, w) => line(P, pts, w * .8, { seed: 5 }),
    dot: ([x, y], r, role) => { if (role === 'eye') { line(P, ell(x, y, r, r * .75, 12), 2.5, { closed: true, smooth: false }); dot(P, x + 2, y, r * .4, r * .6); } else dot(P, x, y, r, r * .7); },
  });
}
