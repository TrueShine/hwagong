// najeon motifs: a lacquer box lid inlaid with shell, gold wire and cut shell strips (shell.js). All characters are original designs.
// Figures are inlaid pieces: each part is one cut piece that turns at its joint. Feet at (x, y), up is negative.
import { ell, strokePoly, spline } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';
import { drawSample } from '../../core/sample-scene.js';
import { LACQUER, GOLD, inlay, strip, wire, engrave, lacquer } from './shell.js';

export const PALETTE = {
  lacquer: LACQUER, red: '#5A1A10', gold: GOLD, pale: '#E9D9B0', warm: '#F0D3A8', rose: '#F2C4CC', sky: '#C8D8F0', jade: '#BFE3D0',
  amber: '#E8B878', dusk: '#2B1A12',
};
const C = PALETTE;
const at = (P, x, y, s, look, f) => { const { g } = P; g.save(); g.translate(x, y); g.scale(s * look, s); f(); g.restore(); };
const part = (P, px, py, ang, f) => { const { g } = P; g.save(); g.translate(px, py); g.rotate(ang); f(); g.restore(); };

// ── the sky ──
// stars: small shell dots; their colour shifts slowly with t (the light moving over the lid), the same for the same t
export function stars(P, { n = 70, seed = 7, y1 = P.H * .62, t = 0 } = {}) {
  const R = mulberry(seed);
  for (let i = 0; i < n; i++) {
    const x = R() * P.W, y = R() * y1, r = 2 + R() * 4, ph = R() * 6.28;
    inlay(P, ell(x, y, r, r, 8), { raw: true, rim: 0, shift: Math.sin(t * .5 + ph) * 40 });
  }
}
// the Milky Way: a river of shell flakes across the sky, drifting slowly along its course with t
export function milkyWay(P, { x0 = -100, y0 = 1250, x1 = 1180, y1 = 250, width = 220, n = 260, seed = 21, t = 0 } = {}) {
  const R = mulberry(seed), dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  for (let i = 0; i < n; i++) {
    const u = (R() + t * .004 * (.5 + R())) % 1, v = (R() + R() + R() - 1.5) / 1.5 * width / 2, r = 4 + R() * 12;
    const cx = x0 + dx * u - uy * v, cy = y0 + dy * u + ux * v, a = R() * 6.28, f = [R(), R(), R(), R(), R()], end = Math.min(1, Math.min(u, 1 - u) * 12);   // flakes shrink away at both ends, so one wrapping round never jumps
    if (end <= .05) continue;
    inlay(P, f.map((q, k) => [cx + Math.cos(a + k * 1.26) * r * end * (.6 + q * .5), cy + Math.sin(a + k * 1.26) * r * end * (.6 + q * .5)]), { raw: true, rim: 1.2, shift: t * 6 });
  }
  for (const side of [-1, 1]) strip(P, [[x0 - uy * side * width * .6, y0 + ux * side * width * .6], [(x0 + x1) / 2 - uy * side * width * .55, (y0 + y1) / 2 + ux * side * width * .55], [x1 - uy * side * width * .6, y1 + ux * side * width * .6]], 4, { shift: t * 6 });
}
// a cloud in the old box-lid way (운문): three lobes with curled ends, shell inside a gold wire
export function cloud(P, x, y, s = 1, { shift = 0, tint } = {}) {
  at(P, x, y, s, 1, () => {
    const lobes = [[-60, 0, 46], [0, -24, 58], [64, 4, 42]];
    lobes.forEach(([cx, cy, r]) => inlay(P, ell(cx, cy, r, r * .8, 18), { raw: true, shift, tint, rim: 0 }));
    lobes.forEach(([cx, cy, r]) => wire(P, Array.from({ length: 22 }, (_, k) => { const a = Math.PI * (.9 + k / 21 * 1.4), rr = r * (1 - k / 21 * .55); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .8]; }), 2.4));
    wire(P, [[-110, 26], [-40, 34], [40, 30], [120, 36], [170, 20]], 2.4);
  });
}
// rain: falling streaks of shell (the lovers' tears)
export function rain(P, t, { n = 60, seed = 40, alpha = 1 } = {}) {
  const { g, W, H } = P, R = mulberry(seed);
  g.save(); g.globalAlpha *= alpha;
  for (let i = 0; i < n; i++) { const x = R() * W, sp = 700 + R() * 500, y = (R() * H + t * sp) % (H + 200) - 100, l = 40 + R() * 50; strip(P, [[x, y], [x - 8, y + l]], 3, { smooth: false, cut: [l, 0], shift: i * 7 }); }
  g.restore();
}

// ── people ──
export const POSE = { armF: .15, armB: -.1, head: 0, mouth: 0, lean: 0, eye: 1, step: 0 };
// kind 'gyeonu' (견우: herdsman, short jacket and trousers, a topknot), 'jiknyeo' (직녀: weaver, long skirt, hair up with a gold pin),
// 'king' (옥황상제: the Jade Emperor, a long robe, a flat-topped crown with hanging beads)
export function person(P, x, y, s = 1, pose = {}, { kind = 'gyeonu', look = 1, shift = 0 } = {}) {
  const p = { ...POSE, ...pose }, tint = { gyeonu: C.sky, jiknyeo: C.rose, king: C.amber }[kind];
  at(P, x, y, s, look, () => {
    const { g } = P; g.translate(0, -150); g.rotate(p.lean); g.translate(0, 150);
    const arm = (px, a) => part(P, px, -250, a, () => { inlay(P, [[-13, -6], [13, -6], [16, 96], [-14, 96]], { raw: true, tint, shift }); inlay(P, ell(0, 104, 11, 11, 10), { raw: true, tint: C.warm, shift }); });
    arm(-26, p.armB);
    if (kind === 'gyeonu') {
      for (const [lx, a] of [[-14, -p.step * .4], [14, p.step * .4]]) part(P, lx, -140, a, () => inlay(P, [[-14, 0], [14, 0], [13, 132], [30, 140], [-12, 140], [-15, 100]], { raw: true, tint: C.jade, shift }));
      inlay(P, [[-44, -130], [44, -130], [40, -255], [20, -270], [-20, -270], [-40, -255]], { raw: true, tint, shift });
      engrave(P, [[-30, -170], [30, -168]]); engrave(P, [[0, -262], [10, -200], [0, -134]], 2.4);
    } else {
      inlay(P, [[-62, 0], [62, 0], [42, -170], [36, -258], [18, -272], [-18, -272], [-36, -258], [-42, -170]], { raw: true, tint, shift });
      for (let i = -2; i <= 2; i++) engrave(P, [[i * 10, -150], [i * 22, -6]], 2);
      if (kind === 'king') { wire(P, [[-40, -200], [40, -200]], 3); wire(P, [[-60, -6], [-44, -170]], 2); wire(P, [[60, -6], [44, -170]], 2); }
      else wire(P, [[-34, -200], [34, -204]], 2.4);
    }
    part(P, 0, -272, p.head, () => {
      inlay(P, ell(4, -32, 27, 31, 14), { raw: true, tint: C.warm, shift });
      if (kind === 'gyeonu') { inlay(P, ell(-2, -68, 9, 9, 10), { raw: true, tint: C.dusk, shift }); engrave(P, [[-24, -50], [30, -52]], 5); }
      if (kind === 'jiknyeo') { inlay(P, [[-28, -36], [-24, -60], [0, -72], [28, -60], [30, -46], [4, -54]], { raw: true, tint: C.dusk, shift }); inlay(P, ell(-26, -70, 16, 13, 12), { raw: true, tint: C.dusk, shift }); wire(P, [[-46, -74], [-6, -68]], 2.6); }
      if (kind === 'king') {
        inlay(P, [[-26, -58], [32, -58], [30, -78], [-24, -78]], { raw: true, tint: C.amber, shift });
        inlay(P, [[-40, -82], [46, -82], [46, -90], [-40, -90]], { raw: true, tint: C.amber, shift });
        for (const bx of [-36, -22, 30, 42]) for (let b = 0; b < 3; b++) inlay(P, ell(bx, -76 + b * 10, 3, 3, 6), { raw: true, rim: 0, shift });
        engrave(P, [[10, -14], [2, 6], [16, 14]], 3);
      }
      g.fillStyle = LACQUER; g.beginPath(); g.ellipse(16, -34, 3, 3.8 * p.eye + .4, 0, 0, 6.283); g.fill();
      if (p.mouth > .1) { g.beginPath(); g.ellipse(20, -12, 6, 1.5 + 6 * p.mouth, 0, 0, 6.283); g.fill(); } else engrave(P, [[12, -13], [24, -11]], 2.4);
    });
    arm(26, p.armF);
  });
}
// the ox: a heavy shell body with gold-wire horns
export function ox(P, x, y, s = 1, { head = 0, step = 0, look = 1, shift = 0 } = {}) {
  at(P, x, y, s, look, () => {
    for (const [lx, a] of [[-100, step * .3], [-70, -step * .3], [80, -step * .3], [110, step * .3]]) part(P, lx, -80, a, () => inlay(P, [[-12, 0], [12, 0], [10, 80], [-10, 80]], { raw: true, tint: C.amber, shift }));
    inlay(P, [[-140, -110], [-120, -170], [60, -180], [140, -150], [150, -90], [120, -70], [-120, -70]], { tint: C.amber, shift });
    wire(P, [[-150, -150], [-180, -110], [-172, -84]], 2.6);
    part(P, 140, -150, head, () => {
      inlay(P, [[0, -20], [70, -10], [86, 30], [60, 50], [10, 30]], { tint: C.warm, shift });
      wire(P, [[10, -18], [-4, -56], [24, -64]], 3); wire(P, [[40, -16], [52, -54], [80, -52]], 3);
      const { g } = P; g.fillStyle = LACQUER; g.beginPath(); g.arc(48, 4, 4, 0, 6.283); g.fill();
    });
  });
}
// the loom: gold-wire frame, shell warp threads, a shuttle that moves (0..1)
export function loom(P, x, y, s = 1, { shuttle = .5, shift = 0 } = {}) {
  at(P, x, y, s, 1, () => {
    wire(P, [[-110, 0], [-110, -220], [110, -220], [110, 0]], 4, { smooth: false });
    wire(P, [[-130, -120], [130, -120]], 3, { smooth: false });
    for (let i = 0; i < 11; i++) strip(P, [[-90 + i * 18, -210], [-90 + i * 18, -40]], 2.5, { smooth: false, cut: [8, 2], shift });
    inlay(P, [[-100, -60], [100, -60], [100, -30], [-100, -30]], { raw: true, tint: C.rose, shift });
    inlay(P, ell(-80 + shuttle * 160, -130, 22, 8, 10), { raw: true, tint: C.amber, shift });
  });
}
// a magpie (shell with a sky tint) or a crow (lacquer with a gold outline). wing -1..1
export function bird(P, x, y, s = 1, { wing = 0, kind = 'magpie', look = 1, shift = 0 } = {}) {
  at(P, x, y, s, look, () => {
    const body = [[-60, -6], [-100, -24], [-70, 0], [-96, 14], [-50, 8], [0, 14], [36, 6], [50, -8], [30, -22], [-20, -20]], { g } = P;
    if (kind === 'crow') { g.fillStyle = '#18100C'; g.beginPath(); spline(body, true, 8).forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); wire(P, body, 2, { closed: true }); }
    else { inlay(P, body, { tint: C.sky, shift }); inlay(P, [[-24, 0], [22, 2], [10, 12], [-20, 10]], { raw: true, shift, rim: 1.5 }); }
    const W = [[0, 0], [-40, -64], [-100, -88], [-56, -36], [-26, -4]];
    part(P, -10, -16, -wing * .9, () => kind === 'crow' ? wire(P, W, 2, { closed: true }) : inlay(P, W, { raw: true, tint: C.sky, shift }));
    inlay(P, ell(36, -12, 4, 4, 8), { raw: true, rim: 0, shift });
    wire(P, [[50, -10], [66, -6], [50, -2]], 1.8, { smooth: false });
  });
}
// the bridge of crows and magpies (오작교): birds fly into an arch from both sides; k 0..1 how many have arrived
export function bridge(P, k, { x0 = 140, x1 = 940, y = 900, rise = 260, n = 14, t = 0, shift = 0 } = {}) {
  const R = mulberry(77);
  for (let i = 0; i < n; i++) {
    const u = (i + .5) / n, bx = x0 + (x1 - x0) * u, by = y - Math.sin(Math.PI * u) * rise, late = R() * .15;
    const arrive = Math.min(1, Math.max(0, (k - i / n * .6 * (1 - .4 / n) - late) / (.4 - late)));   // the last bird lands by k = 1
    if (arrive <= 0) continue;
    const from = i % 2 ? 1 : -1, sx = bx + from * (1 - arrive) * 700, sy = by - (1 - arrive) * 400;
    bird(P, sx, sy, .62, { wing: arrive < 1 ? Math.sin(t * 14 + i) : Math.sin(t * 3 + i) * .25, kind: i % 3 ? 'magpie' : 'crow', look: from > 0 ? -1 : 1, shift });
  }
}

// the shared sample scene (core/sample-scene.js) inlaid in shell on lacquer, for comparing styles side by side
export function sample(P) {
  const { g } = P, fillPts = (S, col) => { g.fillStyle = col; g.beginPath(); S.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); };
  drawSample(P, {
    sky: () => lacquer(P),
    moon: pts => inlay(P, pts),
    mountain: (S, ridge) => [0, 1, 2].forEach(k => strip(P, ridge.map(([x, y]) => [x, y + k * 22]), 9 - k * 2)),
    hill: (S, ridge) => strip(P, ridge, 7),
    ground: () => {},
    house: (pt, S) => pt === 'roof' ? inlay(P, S, { raw: true }) : pt === 'win' ? fillPts(S, GOLD) : strip(P, S, 5, { closed: true, smooth: false }),
    gotgam: (x, y) => inlay(P, ell(x, y, 15, 17, 14), { raw: true, tint: '#E58A55' }),
    tiger: (S, role) => inlay(P, S, { raw: true, tint: role === 'belly' ? null : role === 'legBack' ? '#C9B79A' : C.warm }),
    tail: S => inlay(P, S, { raw: true, tint: C.warm }),
    stripe: (pts, w) => fillPts(strokePoly(spline(pts, false, 8), w, { seed: 9 }), LACQUER),
    dot: ([x, y], r, role) => { g.fillStyle = role === 'eye' ? GOLD : LACQUER; g.beginPath(); g.ellipse(x, y, r, r * .75, 0, 0, 6.283); g.fill(); },
  });
}
