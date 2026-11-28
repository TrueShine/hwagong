// panhwa motifs: a woodcut world printed in ink, paper and one spot colour (print.js). All characters are original designs.
// Figures are cut as separate blocks pinned at the joints: parts only rotate there. Feet at (x, y), up is negative.
import { ell } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';
import { INK, PAPER, SPOT, ink, clear, gouge, line, hatch, halo, spot, rough } from './print.js';

export const PALETTE = {
  ink: INK, paper: PAPER, spot: SPOT, sky: PAPER, night: INK, ground: INK, gold: SPOT, petal: SPOT, patch: SPOT,
  gourd: PAPER, skin: PAPER, mud: INK,
};
const at = (P, x, y, s, look, f) => { const { g } = P; g.save(); g.translate(x, y); g.scale(s * look, s); f(); g.restore(); };
const part = (P, px, py, ang, f) => { const { g } = P; g.save(); g.translate(px, py); g.rotate(ang); f(); g.restore(); };
const pathOf = S => { const p = new Path2D(); S.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };
// a paper shape with a rough ink outline (the wood left standing around it)
export function outlined(P, pts, { w = 7, raw = false, seed = 1, fill = PAPER } = {}) {
  const { g } = P, p = pathOf(rough(pts, { raw, seed, amp: 2 }));
  g.save(); g.fillStyle = fill; g.fill(p); g.lineWidth = w; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(p); g.restore(); return p;
}

// ── sets ──
export function sun(P, x, y, r, { night = false, seed = 3 } = {}) {
  if (night) { halo(P, x, y, r + 30, r + 900, { seed }); clear(P, ell(x, y, r, r, 40), { seed: seed + 1 }); }
  else { spot(P, ell(x, y, r, r, 40), SPOT, { seed }); outlined(P, ell(x, y, r, r, 40), { seed: seed + 1, fill: 'rgba(0,0,0,0)', w: 6 }); halo(P, x, y, r + 34, r + 190, { seed, col: INK, w: 5, keep: .45 }); }
}
// rolling hills, wide enough to move sideways. solid: one ink block with carved lines along the slopes (night);
// otherwise ridge lines left standing in ink on the paper, with short strokes under them (day: figures stay readable in front)
export function hills(P, y, { seed = 1, amp = 140, step = 200, x0 = -400, x1 = P.W + 400, lines = 3, solid = false } = {}) {
  const R = mulberry(seed), top = []; for (let x = x0; x <= x1; x += step) top.push([x, y - R() * amp]);
  if (solid) {
    ink(P, [...top, [x1, y + 1400], [x0, y + 1400]], { seed });
    for (let k = 0; k < lines; k++) gouge(P, top.map(([a, b]) => [a, b + 22 + k * 30]), 7 - k * 1.5, { seed: seed * 10 + k, jit: .6 });
    return;
  }
  for (let k = 0; k < lines; k++) line(P, top.map(([a, b]) => [a, b + k * 28]), 10 - k * 2.6, { seed: seed * 10 + k, jit: .5 });
  for (let i = 0; i < top.length - 1; i++) for (let j = 0; j < 3; j++) {
    const u = R(), [a, b] = top[i], [c, d] = top[i + 1], px = a + (c - a) * u, py = b + (d - b) * u + 30 + lines * 28;
    line(P, [[px, py], [px - 10, py + 26 + R() * 20]], 4, { seed: seed * 100 + i * 3 + j });
  }
}
// the ground from y down. solid: an ink band with carved furrows; otherwise paper with furrows in ink and an ink edge
export function ground(P, y, { seed = 2, solid = false } = {}) {
  const pts = [[-200, y], [P.W + 200, y], [P.W + 200, P.H + 200], [-200, P.H + 200]];
  if (solid) { ink(P, pts, { raw: true, seed }); hatch(P, pts, { raw: true, angle: 0, gap: 34, w: 5, seed, len: [.3, .9] }); return; }
  line(P, [[-200, y], [P.W / 2, y + 6], [P.W + 200, y - 4]], 10, { seed, jit: .3 });
  hatch(P, pts, { raw: true, angle: 0, gap: 44, w: 4, seed, len: [.2, .55], col: INK });
}
// a house with a tiled roof (놀부's): curved eaves, carved tiles, paper walls with ink posts, a gate
export function giwa(P, x, y, s = 1, { seed = 30 } = {}) {
  at(P, x, y, s, 1, () => {
    outlined(P, [[-260, -230], [260, -230], [260, 0], [-260, 0]], { raw: true, seed });
    for (const px of [-260, -130, 0, 130, 260]) line(P, [[px, -232], [px, 0]], 14, { seed: seed + px });
    ink(P, [[-80, -170], [80, -170], [80, 0], [-80, 0]], { raw: true, seed: seed + 2 });   // the gate
    gouge(P, [[0, -165], [0, -5]], 5, { seed: seed + 3 });
    const roof = [[-330, -215], [-300, -260], [-200, -300], [0, -330], [200, -300], [300, -260], [330, -215], [360, -235], [300, -300], [180, -360], [0, -385], [-180, -360], [-300, -300], [-360, -235]];
    ink(P, roof, { seed: seed + 4 });
    for (let i = 0; i < 15; i++) { const u = -300 + i * 43; gouge(P, [[u, -258 - (1 - (u / 330) ** 2) * 60], [u * 1.06, -222 - (1 - (u / 330) ** 2) * 40]], 6, { seed: seed + 10 + i }); }
  });
}
// a thatched hut (흥부's): carved straw on the roof, paper walls; gourds (0..1 = their size) on the roof
export function choga(P, x, y, s = 1, { gourds = [], seed = 50 } = {}) {
  at(P, x, y, s, 1, () => {
    outlined(P, [[-200, -170], [200, -170], [200, 0], [-200, 0]], { raw: true, seed });
    ink(P, [[-60, -130], [30, -130], [30, 0], [-60, 0]], { raw: true, seed: seed + 1 });
    const roof = [[-250, -150], [-170, -260], [0, -300], [170, -260], [250, -150], [220, -130], [-220, -130]];
    ink(P, roof, { seed: seed + 2 });
    for (let i = 0; i < 9; i++) gouge(P, [[-205 + i * 50, -142], [-150 + i * 37, -220], [-95 + i * 24, -280]], 5, { seed: seed + 10 + i });
    gourds.forEach(([gx, k], i) => { if (k > 0) gourd(P, gx, -255, 70 * k, { seed: seed + 30 + i }); });
  });
}
// a gourd (박): paper, ink outline, carved ridges and a stem. split 0..1 opens it in two halves from the top
export function gourd(P, x, y, r, { split = 0, seed = 70, inside } = {}) {
  const half = side => {
    const pts = Array.from({ length: 12 }, (_, i) => { const a = Math.PI / 2 + side * (i / 11) * Math.PI; return [Math.cos(a) * r, -r + Math.sin(a) * r * .92]; });
    return side > 0 ? [[0, -r * 2.02], ...pts] : [[0, -r * 2.02], ...pts];
  };
  at(P, x, y, 1, 1, () => {
    if (split <= 0) {
      outlined(P, ell(0, -r, r, r * .92, 24), { seed, w: 7 });
      [-.5, 0, .5].forEach((u, i) => line(P, [[u * r, -r * 1.85], [u * r * 1.25, -r], [u * r, -r * .12]], 4, { seed: seed + i }));
      line(P, [[0, -r * 1.85], [-6, -r * 2.15], [12, -r * 2.3]], 8, { seed: seed + 5 });
      return;
    }
    if (inside) inside(r);
    for (const side of [-1, 1]) part(P, side * r * .05, 0, side * split * .6, () => {
      outlined(P, half(side), { seed: seed + (side > 0 ? 7 : 8), w: 7 });
      line(P, [[side * r * .5, -r * 1.7], [side * r * .62, -r], [side * r * .5, -r * .2]], 4, { seed: seed + 9 });
    });
  });
}
// coins and treasure bursting out: spot-colour coins with square holes, flying on seeded arcs. k 0..1 since the burst
export function treasure(P, x, y, k, { n = 26, seed = 80, spread = 1 } = {}) {
  if (k <= 0) return; const R = mulberry(seed);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (R() - .5) * 2.2 * spread, v = 380 + R() * 520, r = 13 + R() * 12, kk = Math.min(1, k * (1 + R() * .3));
    const px = x + Math.cos(a) * v * kk, py = y + Math.sin(a) * v * kk + 600 * kk * kk;
    spot(P, ell(px, py, r, r, 12), SPOT, { seed: seed + i, amp: 1.2 });
    outlined(P, ell(px, py, r, r, 12), { seed: seed + i + 50, fill: 'rgba(0,0,0,0)', w: 3.5 });
    ink(P, [[px - r * .28, py - r * .28], [px + r * .28, py - r * .28], [px + r * .28, py + r * .28], [px - r * .28, py + r * .28]], { raw: true, amp: .8, seed: seed + i + 90 });
  }
}
// ink splashing out (mud from 놀부's gourd)
export function splat(P, x, y, k, { n = 30, seed = 90 } = {}) {
  if (k <= 0) return; const R = mulberry(seed);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (R() - .5) * 2.6, v = 300 + R() * 600, r = 8 + R() * 26, px = x + Math.cos(a) * v * k, py = y + Math.sin(a) * v * k + 700 * k * k;
    ink(P, ell(px, py, r, r * (.7 + R() * .5), 9, R() * 3), { seed: seed + i, amp: r * .25 });
  }
}
// spring petals in the spot colour
export function petals(P, { n = 14, seed = 60, y0 = 300, y1 = 1300, t = 0 } = {}) {
  const R = mulberry(seed);
  for (let i = 0; i < n; i++) {
    const x = R() * P.W, y = y0 + R() * (y1 - y0) + Math.sin(t * 1.3 + i) * 18, r = 14 + R() * 10, rot = R() * 6.28 + t * .4;
    spot(P, Array.from({ length: 10 }, (_, j) => { const a = rot + j / 10 * 6.283, rr = j % 2 ? r * .45 : r; return [x + Math.cos(a) * rr, y + Math.sin(a) * rr]; }), SPOT, { raw: true, seed: seed + i });
    ink(P, ell(x, y, r * .22, r * .22, 8), { seed: seed + i + 40, amp: 1 });
  }
}

// ── people ──
export const POSE = { armF: .15, armB: -.15, legF: 0, legB: 0, head: 0, mouth: 0, lean: 0, eye: 1 };
const M = {
  leg: [[-14, -4], [14, -4], [13, 118], [32, 126], [32, 140], [-12, 140], [-15, 110]],
  thin: [[-36, -140], [36, -140], [40, -240], [18, -262], [-18, -262], [-40, -240]],
  fat: [[-58, -140], [58, -140], [72, -200], [52, -255], [-48, -258], [-68, -200]],
  skirt: [[-58, 0], [58, 0], [40, -150], [-40, -150]],
  arm: [[-10, -4], [10, -4], [9, 98], [-9, 98]],
};
// kind: 'heung' (흥부: thin, white clothes with spot-colour patches), 'nol' (놀부: fat, black clothes, a gat hat, a moustache),
// 'wife' (흥부's wife: a black skirt, her hair in a bun)
export function person(P, x, y, s = 1, pose = {}, { kind = 'heung', look = 1, seed = 100 } = {}) {
  const p = { ...POSE, ...pose }, dark = kind === 'nol', torso = kind === 'nol' ? M.fat : M.thin, sh = kind === 'nol' ? 46 : 30;
  const cloth = (pts, i) => dark ? ink(P, pts, { raw: true, seed: seed + i }) : outlined(P, pts, { raw: true, seed: seed + i });
  at(P, x, y, s, look, () => {
    const { g } = P; g.translate(0, -140); g.rotate(p.lean); g.translate(0, 140);
    const limb = (px, py, a, pts, i, hand) => part(P, px, py, a, () => {
      cloth(pts, i);
      if (hand) outlined(P, ell(0, 104, 12, 12, 10), { seed: seed + i + 20, w: 5 });
    });
    limb(-sh + 6, -250, p.armB, M.arm, 1, true);
    if (kind === 'wife') ink(P, M.skirt, { raw: true, seed: seed + 2 });
    else { limb(0, -140, p.legB, M.leg, 2); limb(0, -140, p.legF, M.leg, 3); }
    cloth(torso, 4);
    if (dark) { gouge(P, [[-30, -150], [-10, -200], [-20, -245]], 5, { seed: seed + 5 }); gouge(P, [[24, -150], [36, -200]], 5, { seed: seed + 6 }); gouge(P, [[-56, -170], [56, -170]], 6, { seed: seed + 7 }); }
    else { line(P, [[-30, -170], [32, -172]], 6, { seed: seed + 5 }); if (kind === 'heung') { spot(P, [[-26, -230], [-6, -232], [-8, -210], [-28, -208]], SPOT, { raw: true, seed: seed + 8 }); spot(P, [[12, -160], [30, -158], [28, -142], [10, -144]], SPOT, { raw: true, seed: seed + 9 }); } }
    part(P, 0, -262, p.head, () => {
      outlined(P, ell(4, -34, 28, 32, 14), { seed: seed + 10, w: 6 });
      if (kind === 'nol') { ink(P, [[-20, -56], [22, -56], [16, -100], [-14, -100]], { raw: true, seed: seed + 11 }); ink(P, ell(2, -56, 54, 9, 16), { seed: seed + 12 }); line(P, [[6, -18], [30, -22], [42, -14]], 5, { seed: seed + 13 }); line(P, [[8, -46], [30, -40]], 5, { seed: seed + 14 }); }
      else if (kind === 'wife') { ink(P, [[-26, -40], [-22, -62], [4, -70], [30, -58], [32, -46], [6, -54]], { seed: seed + 11 }); ink(P, ell(-30, -38, 14, 14, 12), { seed: seed + 12 }); }
      else { ink(P, ell(-2, -72, 9, 9, 10), { seed: seed + 11 }); ink(P, [[-24, -58], [32, -58], [32, -50], [-24, -50]], { raw: true, seed: seed + 12 }); }
      ink(P, ell(18, -36, 3.5, 4.5 * p.eye + .5, 8), { seed: seed + 15, amp: .4 });
      if (p.mouth > .1) ink(P, ell(22, -12, 7, 2 + 7 * p.mouth, 10), { seed: seed + 16, amp: .6 });
      else line(P, [[12, -14], [26, -12]], 3.5, { seed: seed + 17 });
    });
    limb(sh - 6, -250, p.armF, M.arm, 18, true);
  });
}
// the swallow: ink body, white belly, forked tail, a spot-colour throat. wing -1..1, bandage: a white strip on its leg
export function swallow(P, x, y, s = 1, { wing = 0, look = 1, bandage = false, seed = 120 } = {}) {
  at(P, x, y, s, look, () => {
    ink(P, [[-90, -10], [-150, -40], [-110, -8], [-160, 10], [-90, 6], [-30, 14], [30, 8], [52, -6], [30, -22], [-30, -20]], { seed });
    clear(P, [[-30, 2], [24, 4], [10, 14], [-26, 12]], { seed: seed + 1 });
    spot(P, ell(40, -8, 11, 9, 10), SPOT, { seed: seed + 2 });
    ink(P, [[52, -10], [74, -6], [52, -2]], { raw: true, seed: seed + 3, amp: .8 });
    clear(P, ell(36, -14, 4, 4, 8), { seed: seed + 4, amp: .3 }); ink(P, ell(37, -14, 2, 2, 6), { seed: seed + 5, amp: .2 });
    part(P, -10, -16, -wing * .9, () => ink(P, [[0, 0], [-40, -70], [-110, -96], [-60, -40], [-30, -4]], { seed: seed + 6 }));
    line(P, [[0, 12], [4, 34]], 4, { seed: seed + 7 });
    if (bandage) clear(P, [[-6, 22], [12, 22], [12, 30], [-6, 30]], { raw: true, seed: seed + 8, amp: .6 });
  });
}
// a dokkaebi bursting from the gourd: an ink figure with carved eyes and teeth, one horn, a studded club. arm: club swing 0..1
export function dokkaebi(P, x, y, s = 1, { arm = 0, mouth = 1, look = 1, seed = 140 } = {}) {
  at(P, x, y, s, look, () => {
    ink(P, [[-70, 0], [70, 0], [80, -150], [50, -220], [-50, -220], [-80, -150]], { raw: true, seed });
    ink(P, ell(0, -270, 62, 58, 16), { seed: seed + 1 });
    ink(P, [[-12, -320], [6, -380], [18, -318]], { raw: true, seed: seed + 2 });
    for (const ex of [-24, 22]) { clear(P, ell(ex, -282, 14, 11, 10), { seed: seed + 3 + ex, amp: .8 }); ink(P, ell(ex + 3, -282, 5, 6, 8), { seed: seed + 5 + ex, amp: .4 }); }
    clear(P, [[-30, -250], [30, -250], [24, -236 + 16 * mouth], [-24, -236 + 16 * mouth]], { raw: true, seed: seed + 7 });
    for (let i = -2; i <= 2; i++) ink(P, [[i * 11 - 5, -250], [i * 11 + 5, -250], [i * 11, -240]], { raw: true, seed: seed + 8 + i, amp: .5 });
    hatch(P, [[-70, 0], [70, 0], [80, -150], [50, -220], [-50, -220], [-80, -150]], { raw: true, angle: 1.2, gap: 26, w: 4, seed: seed + 9 });
    part(P, 70, -190, -1.2 + arm * 2.2, () => {
      ink(P, [[-10, 0], [10, 0], [8, 90], [-8, 90]], { raw: true, seed: seed + 10 });
      ink(P, [[-14, 80], [14, 80], [30, 230], [-30, 230]], { raw: true, seed: seed + 11 });
      for (let i = 0; i < 4; i++) spot(P, ell(i % 2 ? 14 : -14, 120 + i * 30, 7, 7, 8), SPOT, { seed: seed + 12 + i, amp: .6 });
    });
  });
}
// lines bursting out from a point (a pop, a blow): ink strokes on paper, or carved on ink with col PAPER
export function burst(P, x, y, r0, r1, { n = 22, seed = 150, col = INK, w = 9 } = {}) {
  const R = mulberry(seed);
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + (R() - .5) * .2, a0 = r0 * (.9 + R() * .3), a1 = r1 * (.6 + R() * .5);
    gouge(P, [[x + Math.cos(a) * a0, y + Math.sin(a) * a0], [x + Math.cos(a) * (a0 + a1) / 2, y + Math.sin(a) * (a0 + a1) / 2], [x + Math.cos(a) * a1, y + Math.sin(a) * a1]], w * (.6 + R() * .7), { seed: seed + i, col });
  }
}
