// bojagi motifs: everything is stitched onto the cloth (wrap.js): silk pieces laid on with a couched gold cord, satin-stitched hair, beards,
// water and leaves, stem-stitched lines, french-knot eyes and flowers. All characters are original designs.
// Figures: feet at (x, y), up is negative, facing right (look 1); parts turn only at their joints (hip, knee, shoulder, neck).
import { ell, at, part, shade } from '../../core/brush.js';
import { mulberry, clamp, seg, ss } from '../../core/lib.js';
import { drawSample } from '../../core/sample-scene.js';
import { SILK, LINING, HEM, GOLD, CREAM, THREAD, FLOOR, cloth, applique, satin, stem, knot, cord } from './wrap.js';

export const PALETTE = {
  silk: SILK, lining: LINING, hem: HEM, gold: GOLD, cream: CREAM, thread: THREAD, floor: FLOOR,
  skin: '#F0CFA6', white: '#F4EFE4', black: '#1E1B1B', water: '#8FCBDC', jade: '#8DBE6E', moss: '#3F7D52', ochre: '#C98A3A',
  brown: '#6E4326', vest: '#5E86B4', yellow: '#EDC453', plum: '#7A3A6E', pink: '#E8909C', stone: '#A9A497', sun: '#E8743A',
};
const C = PALETTE, SKIN_EDGE = '#A8724A';

// ── the land ──
// hills: three rounded hills laid on in greens, a cord along each, a satin sun and stem-stitched cloud scrolls above
export function hills(P, { sun = [820, 470], y = 1080 } = {}) {
  satin(P, ell(sun[0], sun[1], 64, 64, 24), C.sun, { raw: true, ang: -.4, gap: 3.4 });
  for (const [cx, cy, s] of [[230, 380, 1], [700, 300, .8]]) {
    stem(P, [[cx - 90 * s, cy], [cx - 40 * s, cy - 30 * s], [cx + 10 * s, cy - 10 * s], [cx - 10 * s, cy + 12 * s], [cx - 30 * s, cy - 2 * s]], C.cream, 4);
    stem(P, [[cx - 20 * s, cy + 22 * s], [cx + 60 * s, cy + 8 * s], [cx + 110 * s, cy + 26 * s], [cx + 86 * s, cy + 44 * s], [cx + 64 * s, cy + 30 * s]], C.cream, 4);
  }
  applique(P, [[-80, y + 40], [80, y - 330], [300, y - 420], [520, y - 260], [620, y + 40]], C.moss);
  applique(P, [[400, y + 40], [600, y - 280], [820, y - 380], [1010, y - 240], [1160, y + 40]], shade(C.moss, .2));
  applique(P, [[160, y + 60], [380, y - 170], [600, y - 220], [800, y - 140], [960, y + 60]], C.jade);
}
// the meadow along the bottom, with grass tufts and knot flowers (seeded)
export function meadow(P, { y = 1170, seed = 3 } = {}) {
  const R = mulberry(seed);
  applique(P, [[-60, y + 10], [200, y - 26], [460, y + 4], [720, y - 30], [980, y - 4], [1150, y - 20], [1150, 2000], [-60, 2000]], shade(C.moss, -.18));
  for (let i = 0; i < 30; i++) {   // tufts near the top edge, then sparser ones further down the meadow
    const x = 30 + (i % 16) * 66 + R() * 30, yy = i < 16 ? y + 40 + R() * 90 : y + 220 + R() * 520;
    for (const d of [-1, 0, 1]) stem(P, [[x, yy], [x + d * 8, yy - 14], [x + d * 14, yy - 24]], C.jade, 2.6);
    if (i % 3 === 0) for (let k = 0; k < 4; k++) knot(P, x + 22 + Math.cos(k * 1.57) * 6, yy - 30 + Math.sin(k * 1.57) * 6, 4, i % 2 ? C.pink : C.yellow);
  }
}
// a pine: a satin trunk and three clumps of needles in layered satin
export function pine(P, x, y, s = 1) {
  at(P, x, y, s, 1, () => {
    satin(P, [[-16, 0], [16, 0], [12, -120], [26, -230], [6, -320], [-6, -230], [-12, -120]], C.brown, { ang: 1.45, gap: 3 });
    for (const [cx, cy, w] of [[-60, -200, 110], [70, -260, 100], [-10, -340, 90]]) {
      satin(P, [[cx - w, cy + 10], [cx - w * .4, cy - 46], [cx + w * .4, cy - 52], [cx + w, cy + 6], [cx + w * .3, cy + 26], [cx - w * .4, cy + 24]], shade(C.moss, -.25), { ang: -.25, gap: 3.4 });
      for (let k = -2; k <= 2; k++) stem(P, [[cx + k * w * .35, cy + 18], [cx + k * w * .3, cy - 30]], C.jade, 2.2);
    }
  });
}
// a bluebird (파랑새), satin with a knot eye; wing -1..1
export function bird(P, x, y, s = 1, { wing = 0, look = 1 } = {}) {
  at(P, x, y, s, look, () => {
    satin(P, [[-44, 0], [-20, -16], [14, -18], [34, -10], [30, 6], [4, 14], [-30, 10], [-60, 18]], '#4C78C8', { ang: 0, gap: 2.6 });
    part(P, -4, -10, -wing * .8, () => satin(P, [[0, 0], [-16, -30], [-40, -44], [-30, -10]], '#355FA8', { ang: 1.1, gap: 2.4 }));
    knot(P, 22, -8, 3, THREAD); stem(P, [[34, -8], [46, -4], [34, -1]], C.yellow, 2.4, { smooth: false });
  });
}
// a spring among stones: water laid on as a silk piece, satin highlights, a trickle from the rocks, and rings that spread slowly with t
export function spring(P, x, y, s = 1, { t = 0, splash = 0 } = {}) {
  at(P, x, y, s, 1, () => {
    for (const [sx, sy, rx, ry] of [[-210, -30, 60, 40], [-120, -64, 70, 46], [160, -60, 80, 50], [228, -18, 52, 36]]) applique(P, ell(sx, sy, rx, ry, 14), C.stone, { raw: true, edge: shade(C.stone, -.35), w: 2.4 });
    satin(P, [[-12, -92], [12, -96], [16, -30], [-10, -26]], C.water, { ang: 1.5, gap: 2.6 });   // the trickle from the rocks
    applique(P, ell(0, 0, 230, 66, 28), C.water, { raw: true, edge: CREAM, w: 3 });
    satin(P, [[-150, -16], [-60, -34], [40, -30], [120, -14], [40, -22], [-60, -24]], shade(C.water, .25), { ang: 0, gap: 2.4 });
    const { g } = P;
    for (let i = 0; i < 3; i++) {   // rings from where the trickle falls; each grows and fades, then starts again (a function of t only)
      const u = (t * .45 + i / 3) % 1, a = (1 - u) * (.7 + splash * .3);
      g.save(); g.globalAlpha *= a; stem(P, ell(0, -14, 30 + u * 150 * (1 + splash), 8 + u * 40 * (1 + splash), 24), shade(C.water, .4), 2.4, { closed: true, r: 1 }); g.restore();
    }
    for (const [fx, fy] of [[-250, 20], [260, 30]]) for (let k = 0; k < 5; k++) knot(P, fx + Math.cos(k * 1.26) * 9, fy + Math.sin(k * 1.26) * 9, 4.5, C.pink);
  });
}
// a thatched cottage: walls and door laid on, the thatch in satin, a lattice window in stem stitch
export function house(P, x, y, s = 1) {
  at(P, x, y, s, 1, () => {
    applique(P, [[-150, 0], [150, 0], [150, -150], [-150, -150]], C.cream, { raw: true });
    applique(P, [[-70, 0], [-10, 0], [-10, -110], [-70, -110]], C.brown, { raw: true });
    applique(P, [[30, -50], [110, -50], [110, -118], [30, -118]], shade(C.cream, -.06), { raw: true });
    for (const v of [57, 83]) stem(P, [[v, -50], [v, -118]], C.brown, 2.4, { smooth: false });
    stem(P, [[30, -84], [110, -84]], C.brown, 2.4, { smooth: false });
    satin(P, [[-196, -136], [-120, -230], [0, -268], [120, -230], [196, -136], [150, -150], [0, -160], [-150, -150]], C.ochre, { ang: 1.3, gap: 3.4 });
    stem(P, [[-196, -136], [-120, -170], [0, -182], [120, -170], [196, -136]], shade(C.ochre, -.35), 4);
  });
}

// ── people ──
export const POSE = { lean: 0, head: 0, armF: .2, armB: -.15, step: 0, kneel: 0, mouth: 0, eye: 1 };
// kind 'man' (the kind old man: cream jacket and trousers, a blue vest, a topknot), 'wife' (yellow jacket with red cuffs, red skirt, a bun with
// a gold pin), 'greedy' (the greedy neighbour: a long plum robe over a big belly, a black gat, a short grey beard, slanting brows).
// age 1 → 0 for the man and the wife: white hair and beard unpicked thread by thread (1 → .5), black hair stitched in (.5 → 0), the back
// straightens. load: the man carries an A-frame (지게) of firewood.
export function person(P, x, y, s = 1, pose = {}, { kind = 'man', age = 0, look = 1, load = false } = {}) {
  const p = { ...POSE, ...pose }, white = seg(age, .5, 1), black = 1 - seg(age, .1, .62), lean = p.lean + .42 * ss(seg(age, .25, .9));
  const ka = p.kneel * Math.PI / 2, hipH = 72 + 62 * Math.cos(ka) + 16 * (1 - p.kneel) + 14 * p.kneel, trousers = kind === 'greedy' ? shade(C.plum, -.2) : CREAM;
  at(P, x, y, s, look, () => {
    const { g } = P; g.translate(0, 150 - hipH);
    const leg = (lx, a) => part(P, lx, -150, a - p.kneel * .1, () => {
      applique(P, [[-26, 0], [24, 0], [22, 74], [-20, 74]], trousers, { raw: true, w: 2.4 });
      part(P, 0, 70, ka, () => {
        applique(P, [[-21, 0], [21, 0], [16, 60], [-16, 60]], trousers, { raw: true, w: 2.4 });
        cord(P, [[-16, 56], [16, 56]], { col: kind === 'greedy' ? GOLD : C.vest, w: 4 });
        applique(P, ell(8, 66, 22, 9, 12), C.white, { raw: true, edge: shade(C.white, -.3), w: 2 });
      });
    });
    if (kind !== 'wife') { leg(-10, -p.step * .35); leg(12, p.step * .35); }
    part(P, 0, -150, lean, () => {
      if (load) {   // the A-frame and its firewood, behind the back
        stem(P, [[-34, 20], [-52, -150]], C.brown, 7, { smooth: false }); stem(P, [[-58, 18], [-80, -140]], C.brown, 7, { smooth: false });
        for (const v of [-30, -80]) stem(P, [[-36, v], [-70, v + 4]], C.brown, 5, { smooth: false });
        for (let i = 0; i < 6; i++) { const yy = -150 - i * 13; applique(P, [[-120, yy], [-10, yy - 6], [-8, yy - 18], [-122, yy - 12]], shade(C.ochre, (i % 2) * .12 - .06), { raw: true, edge: shade(C.ochre, -.4), w: 2 }); knot(P, -12, yy - 9, 6, shade(C.ochre, .3)); }
      }
      const arm = (px, a) => part(P, px, -104, a, () => {
        applique(P, [[-15, 0], [15, 0], [22, 64], [6, 82], [-17, 70]], kind === 'greedy' ? C.plum : kind === 'wife' ? C.yellow : CREAM, { raw: true, w: 2.4 });
        if (kind === 'wife') applique(P, [[-1, 70], [21, 60], [24, 72], [8, 86]], LINING, { raw: true, edge: false });
        applique(P, ell(8, 90, 11, 12, 10), C.skin, { raw: true, edge: SKIN_EDGE, w: 1.6 });
      });
      arm(-10, p.armB);
      if (kind === 'wife') {   // the skirt: it folds under when she kneels
        g.save(); g.scale(1 + .14 * p.kneel, 1 - .45 * p.kneel);
        applique(P, [[-34, -70], [34, -70], [66, 150], [-62, 150]], LINING, { raw: true });
        for (const v of [-20, 10, 38]) stem(P, [[v * .6, -60], [v * 1.3, 140]], shade(LINING, -.25), 2.2, { smooth: false });
        g.restore();
        applique(P, [[-36, -112], [36, -112], [40, -66], [-38, -66]], C.yellow, { raw: true });
        applique(P, [[4, -100], [16, -100], [22, -40], [8, -44]], LINING, { raw: true, edge: false });   // the long ribbon (고름)
      } else if (kind === 'greedy') {
        applique(P, [[-42, -112], [36, -112], [62, -40], [68, 40], [56, 112], [-46, 112], [-48, 40], [-44, -40]], C.plum);
        stem(P, [[0, -110], [22, -40], [28, 40]], shade(C.plum, -.35), 3);
        cord(P, [[-46, -30], [58, -30]], { col: LINING, w: 6 });
      } else {
        applique(P, [[-38, -112], [38, -112], [44, -16], [-42, -16]], CREAM);
        applique(P, [[-30, -106], [26, -106], [30, -20], [-32, -20]], C.vest, { raw: true });
        for (const v of [-80, -56]) knot(P, 14, v, 4.5, GOLD);
      }
      part(P, 2, -122, p.head, () => head(P, kind, p, { white, black, age }));
      arm(14, p.armF);
    });
  });
}
function head(P, kind, p, { white, black, age }) {
  const hair = (col, r) => {
    if (r <= 0) return;
    satin(P, [[-34, -38], [-30, -62], [-10, -76], [16, -76], [34, -62], [37, -46], [22, -56], [-8, -58], [-24, -44]], col, { ang: .3, gap: 2.6, r });
    if (kind === 'wife') { satin(P, ell(-32, -30, 16, 14, 14), col, { raw: true, ang: 1.2, gap: 2.4, r }); if (r >= 1) stem(P, [[-58, -34], [-6, -26]], GOLD, 3.4, { smooth: false }); }
    else satin(P, ell(0, -84, 12, 13, 12), col, { raw: true, ang: 1.2, gap: 2.4, r });
  };
  applique(P, ell(4, -36, 32, 37, 18), C.skin, { raw: true, edge: SKIN_EDGE, w: 1.8 });
  satin(P, ell(23, -20, 7, 5, 10), C.pink, { raw: true, ang: 0, gap: 2, edge: false });
  if (kind === 'greedy') {
    satin(P, [[-60, -58], [66, -58], [70, -52], [-64, -52]], C.black, { raw: true, ang: 0, gap: 2.2 });
    satin(P, [[-22, -58], [26, -58], [22, -98], [-18, -98]], C.black, { raw: true, ang: 1.57, gap: 2.4 });
    stem(P, [[-20, -54], [-14, -8], [0, 14]], THREAD, 1.8);
    satin(P, [[8, -12], [30, -10], [26, 18], [14, 32]], '#B8B4AC', { ang: 1.3, gap: 2.2 });
    stem(P, [[4, -46], [22, -40]], THREAD, 4, { smooth: false }); stem(P, [[22, -46], [36, -42]], THREAD, 4, { smooth: false });
  } else {
    hair(C.white, white); hair(C.black, black);
    if (kind === 'man') {
      satin(P, [[8, -12], [30, -12], [36, 12], [28, 50], [16, 66], [10, 40], [2, 8]], C.white, { ang: 1.4, gap: 2.4, r: seg(age, .45, 1) });
      stem(P, [[8, -16], [24, -20], [38, -14]], C.white, 3.4, { r: seg(age, .45, 1) });
    }
    const brow = age > .5 ? C.white : C.black; stem(P, [[2, -48], [16, -50]], brow, 3); stem(P, [[22, -50], [34, -48]], brow, 3);
    for (const v of [-58, -54]) stem(P, [[-4, v], [24, v - 1]], shade(C.skin, -.25), 1.6, { r: seg(age, .6, 1) });
  }
  if (p.eye > .25) { knot(P, 10, -38, 3.6); knot(P, 28, -37, 3.6); } else { stem(P, [[5, -38], [15, -36]], THREAD, 2.2); stem(P, [[23, -37], [33, -36]], THREAD, 2.2); }
  stem(P, [[34, -30], [38, -22], [33, -20]], SKIN_EDGE, 2, { smooth: false });
  if (p.mouth > .1) satin(P, ell(22, -8, 6, 2 + 6 * p.mouth, 10), '#9A2A2A', { raw: true, ang: 0, gap: 1.8, edge: false });
  else if (kind !== 'man' || age < .45) stem(P, [[16, -10], [22, -8], [28, -10]], '#9A3A3A', 2.2);
}
// the greedy neighbour turned baby, sitting in his own robe: the robe in a heap, the gat fallen beside it, a big round head. cry 0..1
export function baby(P, x, y, s = 1, { cry = 0, look = 1, robe = true } = {}) {
  at(P, x, y, s, look, () => {
    if (robe) {
      applique(P, [[-150, 0], [-120, -60], [-40, -84], [60, -78], [140, -50], [160, 0]], C.plum);
      stem(P, [[-80, -20], [-20, -60], [40, -30]], shade(C.plum, -.35), 3);
      satin(P, ell(200, -12, 62, 10, 16), C.black, { raw: true, ang: 0, gap: 2.2 }); satin(P, [[178, -16], [222, -16], [218, -50], [182, -50]], C.black, { raw: true, ang: 1.57, gap: 2.2 });
    }
    applique(P, [[-34, -60], [34, -60], [40, -120], [-40, -120]], CREAM, { raw: true, w: 2.4 });
    for (const d of [-1, 1]) applique(P, ell(d * 44, -112, 13, 12, 10), C.skin, { raw: true, edge: SKIN_EDGE, w: 1.6 });
    applique(P, ell(0, -170, 56, 54, 20), C.skin, { raw: true, edge: SKIN_EDGE, w: 2 });
    satin(P, [[-10, -222], [6, -234], [18, -222], [8, -214]], C.black, { ang: .6, gap: 2 });
    for (const d of [-1, 1]) satin(P, ell(d * 30, -152, 9, 6, 10), C.pink, { raw: true, ang: 0, gap: 2, edge: false });
    if (cry > .2) { for (const d of [-1, 1]) stem(P, [[d * 26 - 9, -178], [d * 26, -172], [d * 26 + 9, -178]], THREAD, 3); satin(P, ell(0, -146, 12 + 3 * cry, 6 + 8 * cry, 12), '#9A2A2A', { raw: true, ang: 0, gap: 1.8, edge: false }); }
    else { knot(P, -18, -176, 4.4); knot(P, 18, -176, 4.4); stem(P, [[-8, -146], [0, -142], [8, -146]], '#9A3A3A', 2.4); }
  });
}
// a small bojagi round the baby: the cloth spread as a diamond under him (yellow silk, red cord), its four corners folding in over him
// (wrap 0 → 1), then two corners tied in a knot on top (tied 0 → 1). Centred on (x, y).
export function bundle(P, x, y, s = 1, { wrap = 0, tied = 0, cry = 0 } = {}) {
  at(P, x, y, s, 1, () => {
    const R = 170, D = [[0, -R], [R, 0], [0, R], [-R, 0]];
    applique(P, D, C.yellow, { raw: true, edge: LINING, w: 3 });
    const { g } = P;
    if (wrap < .6) { g.save(); g.translate(0, 120); baby(P, 0, 0, .7, { cry, robe: false }); g.restore(); }
    D.forEach(([cx, cy], i) => {   // the corners, folding in one after another toward the middle
      const f = ss(seg(wrap, i * .2, i * .2 + .4)); if (f <= 0) return;
      const tip = [cx * (1 - f * .92), cy * (1 - f * .92)], side = [[-cy * .55 + cx * .45, cx * .55 + cy * .45], [cy * .55 + cx * .45, -cx * .55 + cy * .45]];
      applique(P, [side[0], tip, side[1]], i % 2 ? shade(C.yellow, -.08) : C.yellow, { raw: true, edge: LINING, w: 3, lift: 6 });
    });
    if (tied > 0) {
      const a = ss(tied);
      g.save(); g.translate(0, -20 * (1 - a)); g.globalAlpha *= clamp(tied * 3);
      for (const d of [-1, 1]) applique(P, [[0, -10], [d * 34, -70], [d * 92, -84], [d * 76, -30], [d * 20, 8]], C.yellow, { raw: true, edge: LINING, w: 3, lift: 8 });
      applique(P, ell(0, -6, 30, 24, 14), shade(C.yellow, -.12), { raw: true, edge: LINING, w: 3, lift: 10 });
      g.restore();
    }
  });
}

// the shared sample scene (core/sample-scene.js) stitched on silk, for comparing styles side by side
export function sample(P) {
  drawSample(P, {
    sky: () => cloth(P, '#22305A'),
    moon: pts => satin(P, pts, C.cream, { raw: true, ang: .3, gap: 3 }),
    mountain: S => applique(P, S, shade(C.moss, -.1), { raw: true }),
    hill: S => applique(P, S, C.moss, { raw: true }),
    ground: S => applique(P, S, shade(C.jade, -.25), { raw: true }),
    house: (pt, S) => pt === 'roof' ? satin(P, S, C.ochre, { raw: true, ang: 1.3, gap: 3.2 }) : applique(P, S, { wall: CREAM, door: C.brown, win: C.yellow }[pt], { raw: true }),
    gotgam: (x, y) => knot(P, x, y, 15, C.sun),
    tiger: (S, role) => applique(P, S, role === 'belly' ? CREAM : role === 'legBack' ? shade(C.ochre, -.15) : '#E0862E', { raw: true }),
    tail: S => applique(P, S, '#E0862E', { raw: true }),
    stripe: pts => stem(P, pts, C.black, 9),
    dot: ([x, y], r, role) => knot(P, x, y, r, role === 'eye' ? C.yellow : THREAD),
  });
}
