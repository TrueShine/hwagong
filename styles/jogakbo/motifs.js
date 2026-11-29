// jogakbo motifs: everything is a piece of cloth appliquéd on the patchwork (patch.js). All characters are original designs.
// Figures are cut-cloth puppets: each part is one piece that turns at its joint. Feet at (x, y), up is negative, facing right (look 1).
import { ell, at, part, strokePoly, spline } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';
import { drawSample } from '../../core/sample-scene.js';
import { RAMIE, INDIGO, SEAM, THREAD, KNOT, RED, TABLE, HORIZON, piece, line, knot, star, sew, cloth, dye } from './patch.js';

export const PALETTE = {
  ramie: RAMIE, indigo: INDIGO, seam: SEAM, thread: THREAD, knot: KNOT, red: RED, straw: '#D9B25A', mugwort: '#7A8F5A',
  safflower: '#C8604A', skin: '#EBC9A2', moon: '#F3E7C4', table: TABLE,
};
const C = PALETTE, WHITE = '#EFE6D2', HAIR = '#2E2722', BROWN = '#7A4B3A', DARKSTRAW = '#A97E34';

// ── people ──
export const POSE = { armF: .1, armB: -.1, legF: 0, legB: 0, head: 0, lean: 0, mouth: 0, eye: 1, carry: 0, brow: 0 };
// a sheaf of rice (볏단): straw tied at the waist, the ears drooping at the top; bottom centre at (0, 0)
export function sheaf(P, x = 0, y = 0, s = 1, { rot = 0, seed = 1 } = {}) {
  at(P, x, y, s, 1, () => {
    P.g.rotate(rot);
    piece(P, [[-30, -112], [30, -112], [16, -62], [36, 0], [-36, 0], [-16, -62]], C.straw, { seed, dash: 8 });
    for (const sx of [-18, -6, 6, 18]) line(P, [[sx * .9, -104], [sx * .45, -64], [sx * 1.1, -8]], { col: DARKSTRAW, w: 2, dash: 9, gap: 5 });
    piece(P, [[-20, -74], [20, -74], [21, -58], [-21, -58]], DARKSTRAW, { raw: true, seed: seed + 1, dash: 6, inset: 4 });
    piece(P, [[-34, -110], [-20, -138], [0, -146], [22, -140], [36, -116], [12, -122], [-10, -120]], '#C99A3C', { seed: seed + 2, dash: 7, inset: 5 });
  });
}
// kind 'elder' (형: mugwort-green jacket, a dark headband and a stitched beard), 'younger' (아우: safflower-red jacket, a white towel round
// his head, rosy cheeks). layer: 'all', 'back' (all but the front arm), 'front' (only the front arm: drawn last, over someone he hugs).
export function brother(P, x, y, s = 1, pose = {}, { kind = 'elder', look = 1, layer = 'all' } = {}) {
  const p = { ...POSE, ...pose }, jacket = kind === 'elder' ? C.mugwort : C.safflower, sc = s * (kind === 'elder' ? 1.06 : 1);
  at(P, x, y, sc, look, () => {
    const { g } = P;
    g.translate(0, -150); g.rotate(p.lean); g.translate(0, 150);
    const arm = (px, a) => part(P, px, -284, a, () => {
      piece(P, [[-16, -6], [16, -6], [20, 100], [-18, 100]], jacket, { raw: true, seed: 11, dash: 8 });
      piece(P, [[-18, 92], [20, 92], [20, 106], [-18, 106]], WHITE, { raw: true, seed: 12, dash: 5, inset: 4 });
      piece(P, ell(1, 118, 13, 14, 12), C.skin, { raw: true, seed: 13, stitch: null });
    });
    if (layer === 'front') { arm(22, p.armF); return; }
    arm(-22, p.armB);
    for (const [lx, a] of [[-15, p.legB], [15, p.legF]]) part(P, lx, -150, a, () => {
      piece(P, [[-21, 0], [21, 0], [18, 118], [-18, 118]], WHITE, { raw: true, seed: 21, dash: 9 });
      piece(P, [[-19, 104], [19, 104], [19, 116], [-19, 116]], '#4A4A5A', { raw: true, seed: 22, dash: 5, inset: 3 });
      piece(P, ell(8, 128, 26, 11, 12), DARKSTRAW, { raw: true, seed: 23, stitch: null });
    });
    piece(P, [[-54, -138], [54, -138], [46, -292], [26, -310], [-26, -310], [-46, -292]], jacket, { raw: true, seed: 31 });
    piece(P, [[-26, -310], [-12, -310], [18, -232], [8, -226]], WHITE, { raw: true, seed: 32, dash: 6, inset: 4 });   // the collar (동정)
    piece(P, [[10, -236], [34, -222], [30, -214], [8, -228], [16, -196], [8, -194], [2, -226]], kind === 'elder' ? RED : INDIGO, { raw: true, seed: 33, stitch: null });   // the jacket's ribbon (고름)
    line(P, [[-50, -150], [50, -150]], { col: kind === 'elder' ? '#C9D3A8' : '#F0C2B0', w: 2, dash: 8, gap: 5, smooth: false });
    if (p.carry > 0) sheaf(P, 34, -150, .92, { rot: .12, seed: 40 });   // a sheaf held in his arms, in front of him
    part(P, 6, -306, p.head, () => {
      piece(P, ell(6, -44, 37, 41, 16), C.skin, { raw: true, seed: 41, stitch: null });
      piece(P, ell(-22, -42, 9, 11, 10), C.skin, { raw: true, seed: 42, stitch: null });
      piece(P, [[-36, -40], [-34, -70], [-12, -88], [20, -88], [42, -70], [43, -58], [14, -66], [-16, -60], [-24, -38]], HAIR, { seed: 43, stitch: '#6E6258', dash: 6, inset: 5 });
      piece(P, ell(-6, -98, 11, 12, 10), HAIR, { raw: true, seed: 44, stitch: null });   // the topknot (상투)
      if (kind === 'elder') {
        piece(P, [[-34, -70], [42, -72], [43, -62], [-34, -58]], '#1E1A16', { raw: true, seed: 45, stitch: null });   // the headband (망건)
        piece(P, [[8, -12], [40, -16], [36, 4], [24, 14], [12, 6]], HAIR, { seed: 48, stitch: '#6E6258', dash: 5, inset: 4 });   // the beard
        line(P, [[16, -24], [42, -27]], { col: HAIR, w: 3, dash: 6, gap: 1, smooth: false });
      } else {
        piece(P, [[-36, -64], [42, -72], [44, -58], [-36, -50]], WHITE, { raw: true, seed: 46, dash: 6, inset: 3 });   // a towel round his head
        piece(P, [[-36, -60], [-56, -46], [-60, -30], [-44, -44]], WHITE, { raw: true, seed: 47, stitch: null });
        g.save(); g.globalAlpha *= .45; g.fillStyle = '#E68A80'; g.beginPath(); g.ellipse(28, -28, 8, 6, 0, 0, 6.283); g.fill(); g.restore();
      }
      line(P, [[16, -60 - p.brow * 4], [32, -62 + p.brow * 4]], { col: HAIR, w: 2.6, dash: 6, gap: 2, smooth: false });   // brow (brow > 0: worried)
      if (p.eye > .3) knot(P, 24, -48, 4.2, KNOT); else line(P, [[18, -48], [30, -47]], { col: KNOT, w: 2.4, dash: 6, gap: 1, smooth: false });
      if (p.mouth > .1) { g.save(); g.fillStyle = '#5A2A22'; g.beginPath(); g.ellipse(30, -24, 6, 1.5 + 6 * p.mouth, 0, 0, 6.283); g.fill(); g.restore(); }
      else if (kind !== 'elder') line(P, [[22, -24], [34, -23]], { col: '#8A3A2C', w: 2.4, dash: 6, gap: 1, smooth: false });
    });
    if (layer === 'all') arm(22, p.armF);
  });
}

// ── sets ──
// stubble (볏그루) left in the harvested fields: rows of small stitched tufts, smaller toward the horizon; seeded, the same every frame
export function stubble(P, { y0 = HORIZON + 40, seed = 17 } = {}) {
  const { g } = P;
  g.save(); g.lineCap = 'round';
  for (const [col, o] of [['rgba(60,40,15,.35)', 1.2], ['#9A7434', 0]]) {
    const Q = mulberry(seed); g.strokeStyle = col; g.lineWidth = 2.4; g.beginPath();
    for (let y = y0, row = 0; y < 1920; row++, y += 38 + row * 12) {
      const k = .5 + (y - y0) / 1000, step = 70 + 30 * k;
      for (let x = (Q() - .5) * step; x < 1080; x += step * (.8 + Q() * .4)) {
        const h = 16 * k, cx = x + o, cy = y + (Q() - .5) * 10 + o;
        g.moveTo(cx - 5 * k, cy); g.lineTo(cx - 8 * k, cy - h * .8); g.moveTo(cx, cy); g.lineTo(cx, cy - h); g.moveTo(cx + 5 * k, cy); g.lineTo(cx + 8 * k, cy - h * .8);
      }
    }
    g.stroke();
  }
  g.restore();
}
// a stack of sheaves (볏가리): n sheaves (the 7th leans on the left). last (0..1): the top sheaf is being sewn in
const SPOTS = [[-74, 0, 0], [0, 0, 0], [74, 0, 0], [-37, -102, 0], [37, -102, 0], [0, -204, 0], [-118, -4, -.22]];
export function stack(P, x, y, n, { s = .82, last = 1 } = {}) {
  at(P, x, y, s, 1, () => {
    for (let i = 0; i < Math.min(n, SPOTS.length); i++) {
      const [sx, sy, rot] = SPOTS[i], draw = () => sheaf(P, sx, sy, 1, { rot, seed: 60 + i * 5 });
      if (i === n - 1 && last < 1) sew(P, last, draw, { n: 4 }); else draw();
    }
  });
}
// a thatched hut (초가): ramie walls, a door, a paper window with a stitched lattice, a straw roof held by a stitched rope net
export function house(P, x, y, s = 1, { look = 1 } = {}) {
  at(P, x, y, s, look, () => {
    piece(P, [[-112, -152], [112, -152], [112, 0], [-112, 0]], WHITE, { raw: true, seed: 81 });
    piece(P, [[-34, -122], [28, -122], [28, 0], [-34, 0]], BROWN, { raw: true, seed: 82, dash: 7 });
    piece(P, [[48, -112], [96, -112], [96, -62], [48, -62]], '#E9D8B0', { raw: true, seed: 83, stitch: KNOT, dash: 5, inset: 4 });
    line(P, [[72, -110], [72, -64]], { col: BROWN, w: 2, dash: 5, gap: 2, smooth: false }); line(P, [[50, -87], [94, -87]], { col: BROWN, w: 2, dash: 5, gap: 2, smooth: false });
    piece(P, [[-150, -138], [-128, -204], [-50, -246], [46, -248], [128, -206], [152, -138]], '#C9A35E', { seed: 84, dash: 9 });
    for (const rx of [-90, -30, 30, 90]) line(P, [[rx * 1.05, -230 + Math.abs(rx) * .3], [rx * 1.2, -140]], { col: '#7C5A2A', w: 2.2, dash: 8, gap: 5 });
    line(P, [[-136, -170], [-60, -200], [60, -200], [136, -170]], { col: '#7C5A2A', w: 2.2, dash: 8, gap: 5 });
  });
}
// the lit window of a hut at night (drawn after night()): a warm glow and the bright paper
export function houseGlow(P, x, y, s = 1, a = 1, { look = 1 } = {}) {
  if (a <= 0) return;
  at(P, x, y, s, look, () => {
    const { g } = P, gr = g.createRadialGradient(72, -87, 4, 72, -87, 70);
    gr.addColorStop(0, `rgba(255,214,120,${.45 * a})`); gr.addColorStop(1, 'rgba(255,214,120,0)');
    g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = gr; g.fillRect(0, -160, 145, 146); g.restore();
    g.save(); g.globalAlpha *= a; g.fillStyle = '#F7D98A'; g.fillRect(50, -110, 44, 46); g.strokeStyle = BROWN; g.lineWidth = 3; g.strokeRect(50, -110, 44, 46);
    g.beginPath(); g.moveTo(72, -110); g.lineTo(72, -64); g.moveTo(50, -87); g.lineTo(94, -87); g.stroke(); g.restore();
  });
}
// the moon: full (a disc with a paler patch inside) or a crescent; r forces its reveal (it slides in and is stitched)
export function moon(P, x, y, rad, { phase = 'full', r } = {}) {
  if (phase === 'full') {
    piece(P, ell(x, y, rad, rad, 40), C.moon, { raw: true, seed: 91, r, lift: 6, dash: 11 });
    piece(P, ell(x - rad * .25, y - rad * .2, rad * .42, rad * .38, 24), '#EADBB0', { raw: true, seed: 92, r, dash: 8 });
  } else {
    const pts = [];
    for (let i = 0; i <= 16; i++) { const a = -1.75 + i / 16 * 3.5; pts.push([x + Math.cos(a) * rad, y + Math.sin(a) * rad]); }
    for (let i = 16; i >= 0; i--) { const a = -1.5 + i / 16 * 3.0; pts.push([x - rad * .42 + Math.cos(a) * rad * .82, y + Math.sin(a) * rad * .9]); }
    piece(P, pts, C.moon, { raw: true, seed: 93, r, lift: 6, dash: 9 });
  }
}
// the morning sun: a safflower disc with stitched rays
export function sun(P, x, y, rad, { r } = {}) {
  piece(P, ell(x, y, rad, rad, 32), '#E07A3E', { raw: true, seed: 95, r, lift: 4 });
  if ((r ?? 1) >= 1) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; line(P, [[x + Math.cos(a) * rad * 1.2, y + Math.sin(a) * rad * 1.2], [x + Math.cos(a) * rad * 1.5, y + Math.sin(a) * rad * 1.5]], { col: '#E07A3E', w: 3, dash: 8, gap: 3, smooth: false }); }
}
// stars: cross-stitches scattered on the dyed sky, fading in with the dye (a 0..1); seeded, the same every frame
export function stars(P, a = 1, { n = 26, seed = 5 } = {}) {
  const R = mulberry(seed);
  for (let i = 0; i < n; i++) { const x = 40 + R() * 1000, y = 60 + R() * (HORIZON - 160), s = .6 + R() * .6, tw = R(); star(P, x, y, s, a * (.6 + .4 * tw)); }
}

// the shared sample scene (core/sample-scene.js) as appliqué on the patchwork, for comparing styles side by side
export function sample(P) {
  drawSample(P, {
    sky: () => { cloth(P); dye(P, 1); stars(P, 1); },
    moon: S => piece(P, S, C.moon, { raw: true, lift: 6 }),
    mountain: S => piece(P, S, '#5E7FA8', { raw: true, seed: 2 }),
    hill: S => piece(P, S, '#4D6B8E', { raw: true, seed: 3 }),
    ground: () => {},
    house: (pt, S) => piece(P, S, { wall: WHITE, door: BROWN, win: '#E9B74F', roof: '#C9A35E' }[pt], { raw: true, seed: 4 }),
    gotgam: (x, y) => piece(P, ell(x, y, 15, 17, 12), '#D9692E', { raw: true, stitch: null }),
    tiger: (S, role) => piece(P, S, { body: '#E08A3E', legBack: '#B96A2C', belly: '#F3E7CC' }[role], { raw: true, seed: 6 }),
    tail: S => piece(P, S, '#E08A3E', { raw: true, seed: 7 }),
    stripe: (pts, w) => piece(P, strokePoly(spline(pts, false, 8), w, { seed: 9 }), KNOT, { raw: true, stitch: null }),
    dot: ([x, y], r, role) => knot(P, x, y, r * .8, role === 'eye' ? '#D8B25A' : KNOT),
  });
}
