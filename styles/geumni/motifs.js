// geumni motifs: pictures in fine gold line on indigo paper (gold.js). All characters are original designs.
// A figure is a set of pieces: each piece hides what is behind it (blank) and is outlined in gold; parts turn at their joints.
// Feet at (x, y), up is negative. Wrap a call in drawOn(k, …) to draw it on stroke by stroke.
import { ell, spline } from '../../core/brush.js';
import { mulberry, lerp, clamp } from '../../core/lib.js';
import { drawSample, ROOF_STRAW } from '../../core/sample-scene.js';
import { INDIGO, DEEP, GOLD, BRIGHT, DARK, PALE, gline, gfill, dot, blank, motif, paper } from './gold.js';

export const PALETTE = {
  indigo: INDIGO, deep: DEEP, paper: '#28336E', gold: GOLD, bright: BRIGHT, dark: DARK, pale: PALE, rule: '#C9A04A', dust: '#FFF1B8', glow: '#E2C16A',
};
const at = (P, x, y, s, look, f) => { const { g } = P; g.save(); g.translate(x, y); g.scale(s * look, s); f(); g.restore(); };
const part = (P, px, py, ang, f) => { const { g } = P; g.save(); g.translate(px, py); g.rotate(ang); f(); g.restore(); };
const piece = (P, pts, w = 3, o = {}) => { blank(P, pts, o); gline(P, pts, w, { closed: true, ...o }); };   // hides what is behind, gold edge
const circle = (cx, cy, rx, ry = rx, n = 20) => ell(cx, cy, rx, ry, n);

// ── things ──
// a gold halo (광배): rings and short rays
export function halo(P, x, y, r, { rays = 24, t = 0 } = {}) {
  gfill(P, circle(x, y, r * 1.02, r * 1.02, 32), { a: .1 });
  for (const f of [1, .82]) gline(P, circle(x, y, r * f, r * f, 32), f === 1 ? 2.6 : 1.4, { closed: true });
  for (let i = 0; i < rays; i++) { const a = i / rays * 6.283 + t * .05, l = i % 2 ? 1.22 : 1.36; gline(P, [[x + Math.cos(a) * r * 1.08, y + Math.sin(a) * r * 1.08], [x + Math.cos(a) * r * l, y + Math.sin(a) * r * l]], 1.6, { smooth: false }); }
}
// a cloud in the old way: three lobes with curled tails (outline only)
export function cloud(P, x, y, s = 1, { look = 1 } = {}) {
  at(P, x, y, s, look, () => {
    const lobes = [[-56, 0, 40], [0, -22, 52], [58, 2, 38]];
    blank(P, [[-96, 6], [-90, -30], [-40, -60], [10, -76], [60, -40], [96, -10], [90, 30], [-80, 34]]);
    lobes.forEach(([cx, cy, r]) => gline(P, Array.from({ length: 24 }, (_, k) => { const a = Math.PI * (.85 + k / 23 * 1.5), rr = r * (1 - k / 23 * .62); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .8]; }), 2.6));
    gline(P, [[-100, 30], [-30, 38], [40, 32], [110, 40], [180, 22], [210, 34]], 2.2);
  });
}
// far mountains: a ridge in gold with fainter lines following it down (the way sutra paintings shade a slope); hides what is behind
export function mountains(P, ridge, { rows = 4, gap = 24, w = 2.8 } = {}) {
  const S = spline(ridge, false, 8);
  blank(P, [...S, [S[S.length - 1][0], S[S.length - 1][1] + 1200], [S[0][0], S[0][1] + 1200]], { smooth: false });
  for (let k = 0; k < rows; k++) gline(P, ridge.map(([x, y]) => [x, y + k * gap]), k ? w * .5 : w, { a: 1 - k * .16, seed: k });
}
// waves (물결): rows of scalloped lines with curling crests, back to front; flow (px) slides them along. Each row hides the row behind.
export function waves(P, { x0 = -60, x1 = P.W + 60, y0 = 1100, y1 = 1500, rows = 6, amp = 18, len = 120, flow = 0, seed = 3, w = 2.6, curls = true } = {}) {
  const R = mulberry(seed);
  for (let r = 0; r < rows; r++) {
    const y = y0 + (y1 - y0) * r / Math.max(1, rows - 1), ph = R() * len, a = amp * (.7 + .5 * r / rows), L = len * (.8 + .4 * r / rows), sp = flow * (.6 + .6 * r / rows);
    const pts = []; for (let x = x0; x <= x1 + L; x += L / 6) { const u = (x + ph + sp) / L; pts.push([x, y - Math.abs(Math.sin(u * Math.PI)) * a]); }
    blank(P, [...pts, [x1 + L, y1 + 400], [x0, y1 + 400]], { smooth: false });
    gline(P, pts, w * (.8 + .4 * r / rows), { seed: r });
    if (curls) for (let x = x0 - ((ph + sp) % (L * 3)) + L * 1.5; x < x1; x += L * 3) {   // a crest curling over
      const cx = x, cy = y - a; gline(P, Array.from({ length: 12 }, (_, k) => { const an = -Math.PI / 2 + k / 11 * 4.4, rr = a * .9 * (1 - k / 14); return [cx + Math.cos(an) * rr, cy + a * .9 + Math.sin(an) * rr]; }), w * .7);
    }
    gline(P, pts.map(([x, yy]) => [x, yy + a * .55]), w * .4, { a: .6, seed: r + 9 });
  }
}
// the jade box (옥함) the baby was set adrift in, a little face showing under the lid
export function box(P, x, y, s = 1, { tilt = 0 } = {}) {
  at(P, x, y, s, 1, () => part(P, 0, 0, tilt, () => {
    part(P, -112, -92, -.55, () => { piece(P, [[0, 0], [232, 0], [226, -26], [6, -26]], 3, { smooth: false }); motif(P, [[8, -4], [224, -4], [220, -22], [12, -22]], { kind: 'dots', size: 12, smooth: false }); });   // the lid, thrown open
    piece(P, [[-46, -84], [-40, -126], [0, -146], [40, -126], [46, -84]], 2.4);   // the baby, swaddled
    piece(P, circle(4, -114, 20, 19, 16), 2);
    gline(P, [[-4, -118], [4, -116]], 1.4); gline(P, [[10, -118], [18, -116]], 1.4); gline(P, [[4, -105], [10, -105]], 1.4);   // asleep
    piece(P, [[-112, 0], [112, 0], [112, -92], [-112, -92]], 3.2, { smooth: false });
    gfill(P, [[-112, -70], [112, -70], [112, -92], [-112, -92]], { a: .3, smooth: false });
    motif(P, [[-104, -8], [104, -8], [104, -64], [-104, -64]], { kind: 'lattice', size: 20, smooth: false });
    for (const bx of [-60, 60]) { piece(P, circle(bx, -36, 20, 16, 16), 1.8); dot(P, bx, -36, 3); }
  }));
}
// a little boat
export function boat(P, x, y, s = 1, { tilt = 0 } = {}) {
  at(P, x, y, s, 1, () => part(P, 0, 0, tilt, () => {
    piece(P, [[-170, -40], [170, -40], [130, 12], [-130, 12]], 3);
    gline(P, [[-150, -24], [150, -24]], 1.4); gline(P, [[-180, -46], [-170, -40]], 2.4, { smooth: false }); gline(P, [[180, -46], [170, -40]], 2.4, { smooth: false });
  }));
}
// the gourd bottle (호리병) for the water of life
export function bottle(P, x, y, s = 1) {
  at(P, x, y, s, 1, () => {
    piece(P, [[0, 0], [24, -14], [26, -34], [12, -46], [16, -58], [12, -72], [-12, -72], [-16, -58], [-12, -46], [-26, -34], [-24, -14]], 2.2);
    gfill(P, circle(0, -24, 18, 16, 14), { a: .3 }); gline(P, [[-14, -50], [14, -50]], 1.4); piece(P, [[-6, -72], [6, -72], [5, -82], [-5, -82]], 1.6, { smooth: false });
  });
}
// a flower of life (살살이꽃): eight petals around a seeded heart, a stem and two leaves; open 0..1 unfolds it
export function flower(P, x, y, s = 1, { open = 1, stem = true, seed = 1 } = {}) {
  const R = mulberry(seed);
  at(P, x, y, s, 1, () => {
    if (stem) { gline(P, [[0, 0], [-6, 70], [4, 150]], 2.4); for (const sd of [-1, 1]) piece(P, [[0, 80], [sd * 40, 60], [sd * 70, 74], [sd * 38, 92]], 1.8); }
    const o = clamp(open), n = 8;
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + (k - (n - 1) / 2) * lerp(.08, .42, o) * (k % 2 ? 1 : 1.12), l = lerp(26, 62, o) * (k % 2 ? .82 : 1), wd = lerp(8, 20, o);
      const c = Math.cos(a), sn = Math.sin(a), px = -sn, py = c;
      piece(P, [[0, 0], [c * l * .45 + px * wd, sn * l * .45 + py * wd], [c * l, sn * l], [c * l * .45 - px * wd, sn * l * .45 - py * wd]], 2);
      gline(P, [[c * l * .15, sn * l * .15], [c * l * .8, sn * l * .8]], 1, { a: .7 });
    }
    if (o > .4) { piece(P, circle(0, -6, 12, 9, 14), 1.8); for (let k = 0; k < 5; k++) dot(P, (R() - .5) * 14, -8 - R() * 8, 1.6); }
  });
}
// a lotus lantern on the water, a soul's light: a small lotus cup and a flame in gold wash
export function lantern(P, x, y, s = 1, { t = 0, seed = 1 } = {}) {
  at(P, x, y, s, 1, () => {
    const f = Math.sin(t * 3 + seed) * 3;
    gfill(P, [[0, -34], [10 + f * .3, -64], [0 + f, -92], [-10 + f * .3, -64]], { a: .55 }); gline(P, [[0, -34], [10, -62], [f, -90], [-10, -62]], 1.6, { closed: true });
    for (let k = -2; k <= 2; k++) piece(P, [[k * 12, 0], [k * 16 - 10, -26], [k * 16, -40], [k * 16 + 10, -26]], 1.8);
  });
}
// the gate of the underworld: two pillars and a curved roof
export function gate(P, x, y, s = 1) {
  at(P, x, y, s, 1, () => {
    for (const px of [-260, 230]) { piece(P, [[px, 0], [px + 30, 0], [px + 30, -560], [px, -560]], 3, { smooth: false }); for (let k = 1; k < 5; k++) gline(P, [[px, -k * 110], [px + 30, -k * 110]], 1.4, { smooth: false }); }
    piece(P, [[-300, -560], [300, -560], [300, -600], [-300, -600]], 3, { smooth: false });
    piece(P, [[-380, -610], [-300, -650], [0, -680], [300, -650], [380, -610], [330, -628], [0, -650], [-330, -628]], 3);
    for (let k = -4; k <= 4; k++) gline(P, [[k * 70, -604], [k * 76, -640]], 1.2);
  });
}
// a folding screen behind the bed: panels with clouds and a sun drawn in gold
export function screen(P, x, y, s = 1, { n = 6, pw = 150, ph = 520 } = {}) {
  at(P, x, y, s, 1, () => {
    const x0 = -n * pw / 2;
    for (let i = 0; i < n; i++) piece(P, [[x0 + i * pw, 0], [x0 + (i + 1) * pw, 0], [x0 + (i + 1) * pw, -ph], [x0 + i * pw, -ph]], 2.2, { smooth: false });
    for (let i = 0; i < n; i++) gline(P, [[x0 + i * pw + 12, -12], [x0 + (i + 1) * pw - 12, -12], [x0 + (i + 1) * pw - 12, -ph + 12], [x0 + i * pw + 12, -ph + 12]], 1, { closed: true, smooth: false, a: .7 });
    gline(P, circle(x0 + pw * 4.5, -ph * .72, 46, 46, 24), 2, { closed: true }); gfill(P, circle(x0 + pw * 4.5, -ph * .72, 46, 46, 24), { a: .3 });
    for (let k = 0; k < 3; k++) gline(P, Array.from({ length: 9 }, (_, j) => [x0 + 30 + j * pw * .5 + k * 40, -ph * (.3 + k * .12) - Math.sin(j * 1.3 + k) * 22]), 1.6);
  });
}

// ── people ──
export const POSE = { armF: .15, armB: -.1, head: 0, lean: 0, step: 0, mouth: 0, eye: 1 };
// Bari (바리): a girl in a long skirt and short jacket, hair in a long braid with a ribbon. kind 'goddess': hair up under a flower crown,
// a halo and a long flowing sash (천의). hold: 'bottle', 'flower' or none, in the front hand; t moves the sash.
export function bari(P, x, y, s = 1, pose = {}, { kind = 'bari', look = 1, hold, t = 0 } = {}) {
  const p = { ...POSE, ...pose }, god = kind === 'goddess';
  at(P, x, y, s, look, () => {
    const { g } = P; g.translate(0, -120); g.rotate(p.lean); g.translate(0, 120);
    if (god) halo(P, 6, -272, 74, { t });
    const arm = (px, a, front) => part(P, px, -226, a, () => {
      piece(P, [[-12, -4], [12, -4], [16, 74], [-14, 76]], 2.4);
      for (const sy of [50, 58, 66]) gline(P, [[-14, sy], [15, sy - 2]], 1.2);   // striped cuffs
      piece(P, circle(1, 86, 9, 10, 12), 1.8);
      if (front && hold) part(P, 2, 92, -a, () => hold === 'bottle' ? bottle(P, 0, 52, .9) : flower(P, 0, -6, .6, { stem: false, seed: 4 }));
    });
    if (god) for (const sd of [-1, 1]) { const w = Math.sin(t * 1.4 + sd) * 14; gline(P, [[sd * 24, -226], [sd * 70 + w, -190], [sd * 58, -110 + w], [sd * 96 + w, -30], [sd * 120, 20 + w]], 2.2); }
    arm(-24, p.armB, false);
    for (const fx of [-18, 18]) gline(P, [[fx + p.step * (fx > 0 ? 8 : -8), -2], [fx + 14 + p.step * (fx > 0 ? 8 : -8), -6]], 2.4);   // shoe tips
    piece(P, [[-58, -4], [58, -4], [42, -120], [30, -178], [-30, -178], [-42, -120]], 3);   // skirt
    for (const fx of [-16, 0, 16]) gline(P, [[fx * .8, -172], [fx * 1.7, -10]], 1.4, { a: .8 });
    gline(P, [[-56, -24], [0, -20], [56, -24]], 1.6); motif(P, [[-57, -6], [57, -6], [55, -24], [-55, -24]], { kind: 'dots', size: 11, smooth: false });
    motif(P, [[-30, -176], [30, -176], [32, -150], [-32, -150]], { kind: 'cloud', size: 16, smooth: false });
    piece(P, [[-34, -176], [34, -176], [36, -226], [16, -240], [-16, -240], [-36, -226]], 2.6, { smooth: false });   // jacket
    motif(P, [[-34, -178], [34, -178], [36, -226], [-36, -226]], { kind: 'lattice', size: 14, a: .45, smooth: false });
    gline(P, [[-14, -238], [6, -206], [16, -190]], 1.8); gline(P, [[6, -206], [14, -168], [10, -148]], 1.8); gline(P, [[6, -206], [24, -178]], 1.8);   // collar and ribbon
    part(P, 0, -240, p.head, () => {
      if (!god) { const sw = Math.sin(t * 1.2) * 3; for (let k = 0; k < 7; k++) piece(P, circle(-24 - k * 1.2 + sw * k / 7, -18 + k * 17, 7, 9, 10), 1.4); piece(P, [[-26 + sw, 104], [-36 + sw, 128], [-26 + sw, 120], [-16 + sw, 130]], 1.6); }   // braid, ribbon
      piece(P, circle(6, -30, 23, 27, 18), 2.4);   // face
      piece(P, [[-22, -14], [-26, -40], [-14, -58], [6, -62], [24, -56], [31, -44], [18, -47], [4, -42], [-4, -30], [-8, -14]], 2.2);   // hair
      gline(P, [[-14, -52], [6, -56], [24, -48]], 1, { a: .7 });
      if (god) { piece(P, [[-16, -56], [-22, -80], [-8, -72], [4, -92], [14, -72], [28, -82], [26, -56]], 2); gfill(P, [[-16, -56], [-22, -80], [-8, -72], [4, -92], [14, -72], [28, -82], [26, -56]], { a: .35 }); dot(P, 4, -74, 3); }
      gline(P, [[12, -42], [24, -42]], 1.6);   // brow
      if (p.eye > .5) dot(P, 18, -34, 2.8); else gline(P, [[13, -34], [23, -33]], 1.6);
      gline(P, [[28, -32], [31, -22], [27, -20]], 1.3);
      if (p.mouth > .1) gline(P, circle(21, -12, 4.5, 1.5 + 5 * p.mouth, 12), 1.4, { closed: true }); else gline(P, [[16, -13], [24, -12]], 1.5);
    });
    arm(24, p.armF, true);
  });
}
// the king and queen in their sickbed: lying (rise 0) or sitting up (rise 1) under one quilt; eyes 0 closed, 1 open
export function sickbed(P, x, y, s = 1, { rise = 0, eyes = 0 } = {}) {
  at(P, x, y, s, 1, () => {
    piece(P, [[-280, -84], [280, -84], [280, -56], [-280, -56]], 3, { smooth: false });   // the bed
    for (const lx of [-260, 240]) piece(P, [[lx, -56], [lx + 20, -56], [lx + 20, 0], [lx, 0]], 2.4, { smooth: false });
    gline(P, [[-260, -30], [260, -30]], 1.4, { smooth: false });
    piece(P, circle(-226, -102, 40, 18, 16), 2);   // pillow
    const body = (kind, dx, dy, sc, lag) => at(P, dx, dy, sc, 1, () => part(P, -60, -92, lerp(-Math.PI / 2 + .12, -.12, clamp(rise * (1 + lag) - lag)), () => {
      piece(P, [[-40, 0], [40, 0], [36, -100], [20, -118], [-20, -118], [-36, -100]], 2.6);   // robe
      motif(P, [[-38, 0], [38, 0], [34, -98], [-34, -98]], { kind: kind === 'king' ? 'cloud' : 'dots', size: 18, a: .5 });
      gline(P, [[-14, -116], [8, -80], [16, -60]], 1.6); gline(P, [[14, -116], [-2, -92]], 1.6);
      if (kind === 'king') { gline(P, circle(0, -60, 18, 18, 16), 1.4, { closed: true }); gfill(P, circle(0, -60, 18, 18, 16), { a: .25 }); }   // a plain roundel
      part(P, 0, -122, 0, () => {
        piece(P, circle(6, -26, 22, 26, 18), 2.2);
        if (kind === 'king') {
          piece(P, [[-20, -40], [-22, -62], [0, -70], [24, -60], [26, -40]], 2.2); piece(P, [[-22, -52], [-34, -82], [-18, -78], [-12, -60]], 1.8);   // the winged cap
          gline(P, [[14, -4], [10, 20], [2, 34]], 1.4); gline(P, [[22, -6], [22, 18]], 1.4);   // beard
        } else {
          piece(P, [[-34, -40], [-46, -58], [-26, -76], [20, -78], [40, -62], [30, -40], [8, -48]], 2.2); gfill(P, [[-34, -40], [-46, -58], [-26, -76], [20, -78], [40, -62], [30, -40], [8, -48]], { a: .2 });
          dot(P, -30, -70, 3); dot(P, 30, -68, 3);   // hairpins
        }
        if (eyes > .5) dot(P, 18, -30, 2.6); else gline(P, [[12, -28], [24, -30]], 1.6);
        gline(P, [[26, -28], [30, -18], [26, -16]], 1.3); gline(P, [[15, -8], [23, -7]], 1.4);
      });
    }));
    body('queen', 40, -26, .92, .25); body('king', 0, 0, 1, 0);
    piece(P, [[-90, -84], [-60, -140], [60, -156], [200, -146], [262, -104], [262, -84]], 3);   // the quilt
    motif(P, [[-90, -84], [-60, -140], [60, -156], [200, -146], [262, -104], [262, -84]], { kind: 'lattice', size: 26, a: .5 });
    gline(P, [[-74, -100], [250, -102]], 1.6);
  });
}
// Mujangseung (무장승), the keeper of the underworld's water: a huge figure in armour with wild hair and a ringed staff.
// pose: staff (tilt of the staff), arm (the staff arm), head, mouth 0..1, brow 0..1 (frown)
export function guardian(P, x, y, s = 1, pose = {}, { look = 1, t = 0 } = {}) {
  const p = { staff: 0, arm: -.3, head: 0, mouth: 0, brow: 1, ...pose };
  const sleeve = () => { piece(P, [[-22, -6], [22, -6], [40, 120], [8, 136], [-34, 128]], 3); gline(P, [[-30, 110], [36, 104]], 1.6); motif(P, [[-20, 0], [20, 0], [34, 100], [-28, 106]], { kind: 'cloud', size: 22 }); };
  at(P, x, y, s, look, () => {
    part(P, -90, -318, .28, () => { sleeve(); piece(P, circle(4, 146, 18, 18, 14), 2.4); });   // back arm
    for (const fx of [-50, 50]) piece(P, [[fx - 30, 0], [fx + 36, 0], [fx + 30, -40], [fx - 26, -40]], 2.6);   // boots
    const robe = [[-118, -36], [118, -36], [92, -210], [74, -330], [-74, -330], [-92, -210]];
    piece(P, robe, 3.4);   // robe and armour
    motif(P, [[-110, -40], [110, -40], [96, -190], [-96, -190]], { kind: 'cloud', size: 34, a: .55 });
    for (const fx of [-46, 0, 46]) gline(P, [[fx, -200], [fx * 1.6, -42]], 1.8);   // the skirt's panels
    motif(P, [[-72, -240], [72, -240], [70, -326], [-70, -326]], { kind: 'scales', size: 22, w: 1.3, a: .85 });   // scale armour
    piece(P, [[-90, -206], [90, -206], [90, -238], [-90, -238]], 2.6, { smooth: false }); gfill(P, [[-90, -206], [90, -206], [90, -238], [-90, -238]], { a: .3, smooth: false });
    piece(P, circle(0, -222, 26, 22, 16), 2.2); gline(P, circle(0, -222, 14, 11, 14), 1.4, { closed: true }); dot(P, 0, -222, 4);   // the belt's face plate
    for (const sd of [-1, 1]) { piece(P, circle(sd * 82, -318, 46, 32, 18), 2.8); motif(P, circle(sd * 82, -318, 40, 26, 18), { kind: 'dots', size: 14 }); }   // shoulder plates
    part(P, 0, -336, p.head, () => {
      for (let k = 0; k < 11; k++) {   // wild hair, curling like flames
        const a = -Math.PI * (.05 + k / 10 * .9), r0 = 44, r1 = 100 + (k % 2) * 30 + Math.sin(t * 2 + k) * 5, b = .35 * (k % 2 ? 1 : -1);
        gline(P, [[6 + Math.cos(a - .14) * r0, -50 + Math.sin(a - .14) * r0], [6 + Math.cos(a + b) * (r0 + r1) / 2, -50 + Math.sin(a + b) * (r0 + r1) / 2], [6 + Math.cos(a) * r1, -50 + Math.sin(a) * r1], [6 + Math.cos(a + .1 - b * .5) * r1 * .82, -50 + Math.sin(a + .1 - b * .5) * r1 * .82]], 2.4);
      }
      piece(P, circle(8, -46, 44, 52, 22), 3);   // face
      piece(P, [[-32, -66], [-38, -102], [0, -106], [42, -98], [54, -74], [20, -86]], 2.6);
      gfill(P, [[-32, -66], [-38, -102], [0, -106], [42, -98], [54, -74], [20, -86]], { a: .2 });
      const b = p.brow * 9;
      gline(P, [[2, -72 + b * .3], [22, -70 - b * .3], [44, -64 - b]], 3.4);   // brow
      piece(P, [[12, -54], [24, -62], [38, -54], [24, -46]], 2); dot(P, 27, -54, 3.6);   // eye
      gline(P, [[50, -50], [60, -28], [48, -24]], 2.2);
      if (p.mouth > .1) { piece(P, circle(34, -10, 13, 3 + 10 * p.mouth, 14), 2.2); gline(P, [[23, -10 - 4 * p.mouth], [45, -10 - 4 * p.mouth]], 1.2); }
      else gline(P, [[22, -10], [46, -12]], 2.6);
      for (let k = 0; k < 6; k++) gline(P, [[-4 + k * 9, 2], [-10 + k * 9, 36], [-4 + k * 10, 60 + (k % 2) * 16]], 1.8);   // beard
    });
    part(P, 90, -318, p.arm, () => {   // the staff arm and the staff, held upright
      sleeve();
      part(P, 6, 146, -p.arm + p.staff, () => {
        gline(P, [[0, -520], [0, 330]], 5, { smooth: false });
        gline(P, circle(0, -556, 30, 36, 20), 3, { closed: true });
        for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) gline(P, circle(sd * (26 + k * 5), -532 + k * 20, 9, 9, 12), 1.6, { closed: true });   // rings
        dot(P, 0, -596, 5);
      });
      piece(P, circle(6, 146, 21, 21, 14), 2.6);
    });
  });
}

// the shared sample scene (core/sample-scene.js) in gold line on indigo, for comparing styles side by side
export function sample(P) {
  const rows = (S, n, d, w) => { for (let k = 0; k < n; k++) gline(P, S.map(([x, y]) => [x, y + k * d]), k ? w * .55 : w, { a: 1 - k * .14 }); };
  drawSample(P, {
    sky: () => paper(P),
    moon: S => { gline(P, S, 4, { closed: true }); for (let r = 125; r > 20; r -= 14) gline(P, ell(770, 600, r, r, 48), 1.3, { closed: true, a: .55 }); },
    mountain: (S, ridge) => rows(ridge, 5, 26, 3.2),
    hill: (S, ridge) => { blank(P, S); rows(ridge, 3, 22, 2.6); },
    ground: () => { for (let k = 0; k < 4; k++) gline(P, [[-60, 1374 + k * 18], [500, 1366 + k * 18], [1140, 1370 + k * 18]], 1.2, { a: .6 }); },
    house: (pt, S) => { piece(P, S, pt === 'roof' ? 3 : 2.4, { smooth: false }); if (pt === 'roof') ROOF_STRAW.forEach(q => gline(P, q, 1.2, { a: .8 })); if (pt === 'win') { gline(P, [[880, 1245], [880, 1325]], 1.6); gline(P, [[815, 1285], [945, 1285]], 1.6); } },
    gotgam: (x, y) => { gline(P, ell(x, y, 14, 16, 14), 2, { closed: true }); gfill(P, ell(x, y, 7, 8, 10), { a: .5 }); },
    tiger: (S, role) => { blank(P, S, { smooth: false }); gline(P, S, role === 'belly' ? 1.6 : 3, { closed: true, smooth: false }); },
    tail: S => { blank(P, S, { smooth: false }); gline(P, S, 2.6, { closed: true, smooth: false }); },
    stripe: (q, w) => gline(P, q, w * .45),
    dot: ([x, y], r) => dot(P, x, y, r * .6),
  });
}
