// jasu motifs: an embroidered panel on dark silk (thread.js). All characters are original designs.
// Figures are sewn appliqué pieces: every part is one satin-stitched shape with a couched edge that turns at its joint. Feet at (x, y),
// up is negative, facing right (look -1 faces left). Each part has its own stitch direction, so the light picks them out one by one.
import { ell, spline, strokePoly, at, part } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';
import { drawSample } from '../../core/sample-scene.js';
import { SILK, GOLD, GOLD_DK, CREAM, silk, satin, couch, stem, running, knot } from './thread.js';

export const PALETTE = {
  silk: SILK, sheen: '#A0B4E6', gold: GOLD, goldDark: GOLD_DK, cream: CREAM, skin: '#F1D9B8', rose: '#E8A0A0', red: '#C8402E',
  green: '#7DB07A', indigo: '#46678C', teal: '#2F6E6A', brown: '#8A5A36', olive: '#7A6A3C',
};
const C = PALETTE;
const BROWN_EDGE = { edge: '#7A5238', edk: '#3E2618', ew: 2.4 };   // faces and hands: a fine brown edge instead of gold
const SKIN = { ...BROWN_EDGE, under: '#F0D7B5', gap: 2.4 };   // skin: close tones, finer rows over a skin underlay, so a face at 540 px is a face, not a striped mask
const SKIN_COLS = ['#F1D9B8', '#EDD3AF', '#F4DEC0'];
const HAIR = { edge: '#3A3F50', edk: '#101218', ew: 2.4 };
const lerpN = (a, b, k) => a + (b - a) * k;

// ── sky, land and water ──
export function moon(P, x, y, r, { reveal = 1 } = {}) { satin(P, ell(x, y, r, r, 48), [CREAM, '#E6D8B6', '#FBF4E2'], .3, { raw: true, reveal }); }
// stars: French knots; each one swells a little and back, slowly (t), the same for the same t
export function stars(P, { n = 40, seed = 7, x0 = 60, x1 = 1020, y0 = 80, y1 = 900, t = 0, reveal = 1 } = {}) {
  const R = mulberry(seed);
  for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), r = 3 + R() * 3, ph = R() * 6.283, c = R() < .7 ? '#E9DDB8' : GOLD; knot(P, x, y, r * (.85 + .15 * Math.sin(t * .9 + ph)), c, { reveal }); }
}
// a cloud scroll (운문) in couched gold: three curled lobes over a long tail
export function cloud(P, x, y, s = 1, { reveal = 1 } = {}) {
  at(P, x, y, s, 1, () => {
    for (const [cx, cy, r] of [[-60, 0, 40], [0, -22, 52], [62, 4, 38]]) couch(P, Array.from({ length: 22 }, (_, k) => { const a = Math.PI * (.9 + k / 21 * 1.5), rr = r * (1 - k / 21 * .6); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .8]; }), { w: 4, reveal });
    couch(P, [[-120, 30], [-40, 38], [40, 32], [130, 40], [190, 22]], { w: 4, reveal });
  });
}
// a ridge of hills sewn as one satin piece; ang sets the stitch direction (each layer its own)
export function hills(P, y, { seed = 1, cols = ['#3C5A7A', '#47678C', '#33506E'], ang = -.5, x0 = -200, x1 = 1280, amp = 120, n = 7, depth = 900, reveal = 1 } = {}) {
  const R = mulberry(seed), ridge = Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y - R() * amp]);
  satin(P, [...ridge, [x1, y + depth], [x0, y + depth]], cols, ang, { reveal, gap: 3.8, n: 6 });
}
// a rice paddy: still water in satin, rows of rice shoots in stem stitch, slow running-stitch ripples (t)
export function paddy(P, y0, y1, { t = 0, x0 = -100, x1 = 1180, seed = 3, reveal = 1 } = {}) {
  satin(P, [[x0, y0], [x1, y0 - 10], [x1, y1], [x0, y1]], ['#2E5A62', '#33646C', '#29525A'], 0, { raw: true, reveal, gap: 4, couched: false });
  couch(P, [[x0, y0], [x1, y0 - 10]], { w: 6, col: '#8A6A40', dk: '#4A361E', smooth: false, reveal });   // the bund at the far edge
  const R = mulberry(seed);
  for (let r = 0; r < 6; r++) {
    const yy = y0 + 50 + (y1 - y0 - 70) * Math.pow(r / 5, 1.3), sc = .6 + .6 * r / 5;
    running(P, [[x0, yy + 18 * sc], [x1, yy + 18 * sc - 6]], '#7FA8B4', 2.2 * sc, { dash: [14 * sc, 10 * sc], off: t * 12 + r * 9, reveal, a: .7 });
    for (let x = x0 + 40 + R() * 60; x < x1; x += (70 + R() * 30) * sc) for (let k = -1; k <= 1; k++) stem(P, [[x, yy], [x + k * 9 * sc, yy - 22 * sc], [x + k * 16 * sc, yy - 40 * sc]], 3.6 * sc, k ? '#6FA060' : '#8CC070', { reveal });
  }
}
// a river across the frame: blue satin, couched banks, running-stitch ripples drifting with the current (t)
export function river(P, y0, y1, { t = 0, x0 = -200, x1 = 1400, flow = 40, reveal = 1 } = {}) {
  satin(P, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], ['#3F6E9A', '#4A7BA8', '#365F86'], 0, { raw: true, reveal, gap: 4, couched: false });
  for (const yy of [y0, y1]) couch(P, [[x0, yy], [x1, yy]], { w: 5, smooth: false, reveal });
  const R = mulberry(31);
  for (let i = 0; i < 9; i++) { const yy = y0 + (y1 - y0) * (i + .5) / 9, xx = x0 + R() * 200; running(P, [[xx, yy], [x1, yy + (R() - .5) * 6]], '#BFD6EA', 2.6, { dash: [18 + R() * 10, 14 + R() * 12], off: t * flow + i * 13, reveal, a: .75 }); }
}
// a thatched hut (초가) with a lit window and a wooden floor (마루) in front
export function hut(P, x, y, s = 1, { win = 1, reveal = 1 } = {}) {
  at(P, x, y, s, 1, () => {
    satin(P, [[-180, 0], [180, 0], [180, -160], [-180, -160]], ['#E6DAC0', '#DCCFB2'], 0, { raw: true, reveal });
    for (const px of [-178, -60, 60, 178]) satin(P, [[px - 9, 0], [px + 9, 0], [px + 9, -160], [px - 9, -160]], ['#8A5A36', '#7A4E2E'], 1.57, { raw: true, reveal, ew: 2 });
    satin(P, [[-150, -8], [-80, -8], [-80, -130], [-150, -130]], ['#6E4630', '#5E3B28'], 1.57, { raw: true, reveal });
    satin(P, [[20, -40], [140, -40], [140, -125], [20, -125]], win > .5 ? ['#F2C15A', '#E8B04A', '#F6D27A'] : ['#C8B890', '#BCAC84'], .2, { raw: true, reveal });
    for (const lx of [60, 100]) stem(P, [[lx, -42], [lx, -123]], 3, '#8A5A36', { smooth: false, reveal });
    stem(P, [[22, -82], [138, -82]], 3, '#8A5A36', { smooth: false, reveal });
    satin(P, [[-250, -138], [-160, -250], [0, -292], [160, -250], [250, -138], [214, -124], [-214, -124]], ['#C9A060', '#B88F52', '#D8B272'], 1.2, { reveal });
    for (let i = 0; i < 4; i++) running(P, [[-220 + i * 12, -150 - i * 30], [0, -170 - i * 34], [220 - i * 12, -150 - i * 30]], '#7A5A30', 3, { dash: [9, 6], reveal });
    satin(P, [[-200, 0], [200, 0], [212, 26], [-212, 26]], ['#A87444', '#966438'], 0, { raw: true, reveal });
  });
}
// a water jar (물독): onggi sewn round in horizontal lines like a thrown pot, a wave drawn by a finger in running stitch, water at the mouth
export function jar(P, x, y, s = 1, { reveal = 1, water = true } = {}) {
  at(P, x, y, s, 1, () => {
    satin(P, [[-66, 0], [66, 0], [92, -76], [80, -146], [52, -168], [-52, -168], [-80, -146], [-92, -76]], ['#5E3C2A', '#6E4832', '#4E3022'], 0, { reveal, gap: 3.6 });
    running(P, [[-84, -96], [-50, -112], [-16, -94], [18, -112], [52, -94], [84, -108]], '#C8A878', 3, { reveal, dash: [8, 6] });
    satin(P, [[-58, -164], [58, -164], [58, -184], [-58, -184]], ['#4A2C1E', '#563424'], 0, { raw: true, reveal, ew: 3 });
    if (water) satin(P, ell(0, -184, 50, 9, 20), ['#3F6E9A', '#4A7BA8'], 0, { raw: true, reveal, couched: false });
  });
}
// a river snail (우렁이): a tall olive shell with whorl lines, a soft foot and two feelers. glow 0..1: a gold light behind it
export function snail(P, x, y, s = 1, { glow = 0, look = 1, foot = 1, reveal = 1 } = {}) {
  const { g } = P;
  if (glow > 0) at(P, x, y, s, 1, () => { const gr = g.createRadialGradient(0, -40, 0, 0, -40, 170); gr.addColorStop(0, `rgba(240,210,130,${.55 * glow})`); gr.addColorStop(1, 'rgba(240,210,130,0)'); g.fillStyle = gr; g.fillRect(-170, -210, 340, 340); });
  at(P, x, y, s, look, () => {
    if (foot > 0) {
      satin(P, [[-30, 0], [40 + 14 * foot, 0], [56 + 14 * foot, -8], [40 + 10 * foot, -16], [-24, -12]], ['#9AA88E', '#8A987E'], 0, { reveal, ew: 2.4 });
      for (const [bx, tx, ty] of [[44, 58, -36], [50, 76, -28]]) { stem(P, [[bx + 10 * foot, -12], [tx + 12 * foot, ty]], 3, '#8A987E', { reveal }); knot(P, tx + 12 * foot, ty, 3.2, '#5E6A54', { reveal }); }
    }
    satin(P, [[-36, -4], [-40, -34], [-24, -66], [-2, -94], [12, -70], [34, -40], [38, -10], [8, 2]], ['#6E5A34', '#82703F', '#5C4A2A'], .5, { reveal, gap: 3 });
    for (const [a, b, c] of [[[-30, -30], [0, -40], [30, -26]], [[-20, -56], [4, -62], [22, -50]], [[-8, -78], [4, -82], [10, -74]]]) stem(P, [a, b, c], 3, '#3E3018', { reveal });
    satin(P, ell(16, -16, 13, 10, 14), ['#D8C8A0', '#CCBA90'], 0, { raw: true, reveal, ew: 2.4 });
  });
}
// a small round table (소반) with the meal on it: dishes [rice, soup, greens, kimchi] each 0..1 (how far it is sewn). steam > 0 rises (t)
export function soban(P, x, y, s = 1, { dishes = [1, 1, 1, 1], steam = 0, t = 0, reveal = 1 } = {}) {
  at(P, x, y, s, 1, () => {
    for (const lx of [-1, 1]) satin(P, [[lx * 70, -84], [lx * 88, -84], [lx * 96, 0], [lx * 78, 0]], ['#8A5A36', '#7A4E2E'], 1.57, { raw: true, reveal, ew: 2.6 });
    satin(P, ell(0, -92, 128, 30, 40), ['#B07444', '#A06838', '#BC8050'], 0, { raw: true, reveal });
    const [rice, soup, greens, kimchi] = dishes;
    if (greens > 0) { satin(P, ell(-6, -78, 26, 8, 16), [CREAM, '#E6DCC6'], 0, { raw: true, reveal: greens, ew: 2.4 }); for (let i = 0; i < 6; i++) stem(P, [[-24 + i * 8, -80], [-20 + i * 8, -86]], 3, '#6FA060', { reveal: greens }); }
    if (kimchi > 0) { satin(P, ell(72, -84, 24, 8, 16), [CREAM, '#E6DCC6'], 0, { raw: true, reveal: kimchi, ew: 2.4 }); for (let i = 0; i < 5; i++) knot(P, 60 + i * 6, -88 + (i % 2) * 3, 3.4, C.red, { reveal: kimchi }); }
    if (soup > 0) { satin(P, [[-2, -100], [52, -100], [46, -124], [4, -124]], ['#D0A850', '#C09840', '#E0BC68'], 1.57, { raw: true, reveal: soup, ew: 2.6 }); satin(P, ell(25, -124, 22, 5, 14), ['#9A6A3A', '#8A5E32'], 0, { raw: true, reveal: soup, couched: false }); }
    if (rice > 0) {
      satin(P, [[-80, -100], [-28, -100], [-22, -126], [-86, -126]], [CREAM, '#E8E0CC', '#F6F0E0'], 0, { raw: true, reveal: rice, ew: 2.6 });
      running(P, [[-84, -116], [-24, -116]], C.indigo, 2.4, { smooth: false, dash: [5, 4], reveal: rice });
      const R = mulberry(5); for (let i = 0; i < 22; i++) { const a = R() * Math.PI, rr = R(); knot(P, -54 + Math.cos(a) * 28 * rr, -128 - Math.sin(a) * 18 * rr, 3.2, '#FBF6EA', { reveal: rice }); }
    }
    if (steam > 0) for (let i = 0; i < 3; i++) { const ph = t * 1.4 + i * 2.1, sx = -64 + i * 14; stem(P, Array.from({ length: 6 }, (_, k) => [sx + Math.sin(ph + k * .9) * 7, -146 - k * 16]), 3, '#DCE4F0', { a: steam * .55 }); }
  });
}
// a boat: a wooden hull, and for 'farmer' a mast with a sail (sail 0 furled .. 1 full, bulge how far the wind fills it); 'satto' has a red canopy.
// only: 'back' (mast, sail, canopy) or 'hull', to put a person in between
export function boat(P, x, y, s = 1, { kind = 'farmer', sail = 1, bulge = 0, look = 1, reveal = 1, only } = {}) {
  at(P, x, y, s, look, () => {
    if (only !== 'hull' && kind === 'farmer' && sail > 0) {
      couch(P, [[10, -36], [10, -250]], { w: 6, smooth: false, col: '#8A5A36', dk: '#4A2E1A', reveal });
      const top = -244, bot = lerpN(-244, -60, sail), b = 60 * bulge;
      satin(P, [[16, top], [96 + b * .5, top + 10], [110 + b, (top + bot) / 2], [100 + b * .6, bot], [16, bot]], [CREAM, '#E6D8B6', '#FBF4E2'], 1.57, { reveal, n: 6 });
      for (let k = 1; k < 4; k++) { const yy = top + (bot - top) * k / 4; stem(P, [[18, yy], [70 + b * .6, yy - 4], [104 + b * .9, yy]], 2.6, '#B8A880', { reveal }); }
    }
    if (only !== 'hull' && kind === 'satto') {
      for (const px of [-70, 50]) couch(P, [[px, -40], [px, -170]], { w: 5, smooth: false, col: '#6E4630', dk: '#3A2418', reveal });
      satin(P, [[-96, -170], [76, -170], [56, -208], [-76, -208]], ['#B8362A', '#A83026', C.red], 0, { raw: true, reveal });
    }
    if (only === 'back') return;
    satin(P, [[-150, -44], [150, -44], [124, 0], [-118, 0]], ['#8A5A36', '#7A4E2E', '#9A6640'], 0, { raw: true, reveal, gap: 3.6 });
    for (const yy of [-30, -16]) stem(P, [[-134, yy], [134, yy]], 2.6, '#5A3A22', { smooth: false, reveal });
  });
}
// wind out of the shell: three strands of running stitch that curl as they go (reveal draws them out from x0, y0)
export function wind(P, x0, y0, x1, y1, { reveal = 1, t = 0, a = 1 } = {}) {
  for (let s = 0; s < 3; s++) {
    const pts = Array.from({ length: 14 }, (_, k) => { const u = k / 13, curl = (Math.sin(u * 9 + s * 2 + t * 2) * 30 + 90) * Math.sin(Math.PI * u); return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + (s - 1) * 30 * u + curl]; });
    running(P, pts, s === 1 ? CREAM : '#BFD6EA', 4.6, { reveal, dash: [14, 8], off: t * 30, a });
  }
}

// ── people ──
export const POSE = { armF: .15, armB: -.1, head: 0, lean: 0, step: 0, mouth: 0, eye: 1, brow: 0, hold: null, holdB: null };
const DRESS = {
  chonggak: { jacket: ['#46678C', '#3C5A7A', '#507399'], legs: ['#E8E0CC', '#DCD2BA'] },
  gaksi: { jacket: ['#7DB07A', '#6FA36C', '#8ABE86'], skirt: ['#C8402E', '#B83828', '#D24A36'] },
  satto: { jacket: ['#2F6E6A', '#28605C', '#377A76'] },
};
// what a hand holds, in the hand's own units (the hand at 2, 102)
function held(P, what) {
  if (what === 'hoe') { couch(P, [[2, 60], [2, 236]], { w: 7, smooth: false, col: '#8A5A36', dk: '#4A2E1A' }); satin(P, [[2, 222], [44, 234], [46, 254], [2, 244]], ['#8C93A2', '#7C8392'], 0, { raw: true, ew: 2.4 }); }
  if (what === 'shell') snail(P, 6, 108, .42, { foot: 0 });
  if (what === 'oar') { couch(P, [[2, 40], [2, 230]], { w: 6, smooth: false, col: '#A07040', dk: '#5A3A20' }); satin(P, [[-12, 220], [16, 220], [14, 300], [-10, 300]], ['#A07040', '#8E6236'], 1.57, { raw: true, ew: 2.4 }); }
  if (what === 'fan') { satin(P, [[2, 104], [-38, 150], [-12, 168], [20, 168], [44, 150]], [CREAM, '#E6D8B6'], 1.2, { raw: true }); for (const ex of [[-34, 152], [-10, 166], [18, 166], [40, 152]]) stem(P, [[2, 104], ex], 2.2, GOLD_DK, { smooth: false }); }
  if (what === 'spoon') couch(P, [[2, 100], [26, 52]], { w: 3.4, smooth: false, col: '#C8CCD8', dk: '#7C8090' });
}
// kind 'chonggak' (총각: the young farmer, an indigo jacket, white trousers, a braid with a red ribbon), 'gaksi' (각시: the snail maiden,
// a green jacket with rainbow cuffs, a red skirt, hair in a knot with a gold pin; bride: true adds the red dots of a bride),
// 'satto' (사또: the magistrate, a long teal robe with an embroidered badge, a wide black hat, a beard; hold 'fan').
// reveal sews the whole figure in at once; up (0..1) sews it from the feet up (the maiden coming out of the shell): the sewing front is at
// y = -SEWN * up in the figure's units (put the needle there)
export const SEWN = 370;
export function person(P, x, y, s = 1, pose = {}, { kind = 'chonggak', look = 1, bride = false, reveal = 1, up = 1 } = {}) {
  const p = { ...POSE, ...pose }, D = DRESS[kind];
  const rv = () => reveal;
  at(P, x, y, s, look, () => {
    const { g } = P;
    if (up < 1) { if (up <= 0) return; g.beginPath(); g.rect(-400, -SEWN * up, 800, SEWN * up + 60); g.clip(); }   // sewn from the feet up to here
    g.translate(0, -140); g.rotate(p.lean); g.translate(0, 140);
    const cuffs = r => { if (kind === 'gaksi') ['#C8402E', '#E8C050', '#4A7BA8'].forEach((c, i) => satin(P, [[-17, 52 + i * 12], [17, 52 + i * 12], [18, 64 + i * 12], [-17, 64 + i * 12]], c, 0, { raw: true, couched: false, reveal: r })); };
    const arm = (px, a, hold, r) => part(P, px, -248, a, () => {
      satin(P, [[-16, -6], [16, -6], [20, 92], [-17, 92]], D.jacket, 1.57, { raw: true, reveal: r });
      cuffs(r);
      satin(P, ell(2, 102, 12, 12, 12), SKIN_COLS, 0, { raw: true, reveal: r, ...SKIN });
      if (hold && r >= 1) held(P, hold);
    });
    arm(-24, p.armB, p.holdB, rv(.7));
    if (kind === 'chonggak') {
      for (const [lx, a] of [[-15, -p.step * .4], [15, p.step * .4]]) part(P, lx, -140, a, () => {
        satin(P, [[-18, 0], [18, 0], [15, 118], [-15, 118]], D.legs, 1.57, { raw: true, reveal: rv(.1) });
        satin(P, [[-14, 116], [26, 116], [30, 134], [-16, 134]], ['#B89060', '#A88050'], 0, { raw: true, reveal: rv(0), ew: 2.4 });
      });
      satin(P, [[-46, -128], [46, -128], [40, -250], [20, -266], [-20, -266], [-40, -250]], D.jacket, .9, { raw: true, reveal: rv(.45) });
      stem(P, [[-14, -262], [6, -228], [24, -204]], 6, CREAM, { reveal: rv(.6) });
      couch(P, [[-46, -150], [46, -150]], { w: 5, smooth: false, col: '#8A5A36', dk: '#4A2E1A', reveal: rv(.4) });
    } else if (kind === 'gaksi') {
      satin(P, [[30, -4], [56, -4], [58, 6], [28, 6]], [CREAM, '#E6DCC6'], 0, { raw: true, reveal: rv(0), ew: 2.4 });
      satin(P, [[-64, 0], [64, 0], [52, -120], [38, -214], [-38, -214], [-52, -120]], D.skirt, 1.5, { raw: true, reveal: rv(.25) });
      satin(P, [[-38, -204], [38, -204], [34, -250], [18, -264], [-18, -264], [-34, -250]], D.jacket, .8, { raw: true, reveal: rv(.6) });
      stem(P, [[-12, -262], [6, -232], [20, -212]], 6, CREAM, { reveal: rv(.65) });
      stem(P, [[10, -222], [20, -184], [14, -150]], 7, C.red, { reveal: rv(.6) }); stem(P, [[10, -222], [30, -192]], 7, C.red, { reveal: rv(.6) });
    } else {
      satin(P, [[-20, -6], [20, -6], [22, 4], [-22, 4]], ['#1A1C24', '#22242E'], 0, { raw: true, reveal: rv(0), ew: 2.4 });
      satin(P, [[-60, 0], [60, 0], [52, -140], [46, -256], [22, -272], [-22, -272], [-46, -256], [-52, -140]], D.jacket, 1.4, { raw: true, reveal: rv(.4) });
      satin(P, [[-50, -164], [50, -164], [50, -148], [-50, -148]], ['#D8B25A', GOLD], 0, { raw: true, reveal: rv(.5), ew: 2.4 });
      satin(P, [[-24, -236], [22, -236], [22, -192], [-24, -192]], ['#22385A', '#1C3050'], 0, { raw: true, reveal: rv(.6) });   // the badge (흉배)
      couch(P, [[-14, -204], [-12, -222], [4, -226], [10, -212], [-2, -206]], { w: 2.4, reveal: rv(.6) }); knot(P, 8, -222, 4, CREAM, { reveal: rv(.6) });
    }
    part(P, 0, -266, p.head, () => {
      const r = rv(1); P.g.scale(1.3, 1.3);   // a big head reads at phone size
      if (kind === 'chonggak') { stem(P, [[-26, -36], [-34, 10], [-30, 60]], 10, '#20232C', { reveal: r }); satin(P, [[-40, 54], [-20, 54], [-24, 84], [-38, 84]], C.red, 1.57, { raw: true, reveal: r, ew: 2 }); }
      satin(P, ell(4, -34, 28, 32, 16), SKIN_COLS, 0, { raw: true, reveal: r, ...SKIN });
      if (kind === 'chonggak') satin(P, [[-30, -36], [-28, -60], [-2, -70], [26, -62], [32, -48], [10, -58], [-12, -50]], ['#20232C', '#2A2E3A'], -.3, { reveal: r, ...HAIR });
      if (kind === 'gaksi') {
        satin(P, ell(-30, -34, 16, 14, 14), ['#20232C', '#2A2E3A'], -.6, { raw: true, reveal: r, ...HAIR });
        satin(P, [[-30, -30], [-28, -60], [-2, -70], [26, -62], [32, -46], [8, -56], [-14, -46]], ['#20232C', '#2A2E3A'], .3, { reveal: r, ...HAIR });
        if (r >= 1) couch(P, [[-50, -44], [-16, -30]], { w: 4, smooth: false });
      }
      if (kind === 'satto') {
        for (let i = 0; i < 5; i++) stem(P, [[4 + i * 6, -4], [i * 7 - 2, 22 + (i % 2) * 8]], 3.4, '#5A5E6A', { reveal: r });
        stem(P, [[10, -12], [30, -14], [40, -6]], 3.4, '#5A5E6A', { reveal: r });
      }
      if (r >= 1) {
        const ey = -36, sb = kind === 'satto' ? 1 : 0;
        if (p.eye > .3) knot(P, 17, ey, 3.6 * Math.min(1.3, p.eye), '#1A1410'); else stem(P, [[11, ey], [23, ey + 1]], 2.6, '#1A1410', { smooth: false });
        stem(P, [[9, ey - 12 - p.brow * 6 - 3 * sb], [24, ey - 12 - p.brow * 4 + 4 * sb]], 3.4, '#1A1C22', { smooth: false });
        stem(P, [[28, -32], [32, -22], [26, -20]], 2.4, '#B88A6A', { smooth: false });
        g.save(); g.globalAlpha *= .65; satin(P, ell(14, -16, 7, 5, 10), C.rose, 0, { raw: true, couched: false }); g.restore();
        if (bride) { knot(P, 14, -17, 4, C.red); knot(P, 8, -56, 3.6, C.red); }
        if (p.mouth > .1) satin(P, ell(22, -9, 6, 1.5 + 5 * p.mouth, 12), ['#7A2A24', '#8A322A'], 0, { raw: true, couched: false });
        else stem(P, [[15, -10], [26, -9 + 2 * sb - (1 - sb)]], 3, '#9A3A30', { smooth: false });
      }
      if (kind === 'satto') {
        satin(P, [[-22, -62], [-20, -108], [28, -108], [30, -62]], ['#15171E', '#1E212A'], 1.57, { raw: true, reveal: r, ...HAIR, edge: '#5A5E6A' });
        satin(P, ell(4, -60, 66, 12, 24), ['#15171E', '#1E212A'], 0, { raw: true, reveal: r, ew: 2.6 });
        if (r >= 1) for (let k = 0; k < 6; k++) knot(P, -22 + k * 2, -46 + k * 11, 3, '#D8B25A');   // the bead strap of the hat, behind the cheek
      }
    });
    arm(24, p.armF, p.hold, rv(.7));
  });
}

// the shared sample scene (core/sample-scene.js) sewn on silk, for comparing styles side by side
export function sample(P) {
  drawSample(P, {
    sky: () => { silk(P, 0); stars(P, { n: 40, seed: 81, y1: 900 }); },
    moon: pts => satin(P, pts, [CREAM, '#E6D8B6', '#FBF4E2'], .3, { raw: true }),
    mountain: S => satin(P, S, ['#3C5A7A', '#47678C', '#33506E'], -.5, { raw: true, gap: 3.8 }),
    hill: S => satin(P, S, ['#3F6B55', '#4B7A61', '#365E4A'], .4, { raw: true }),
    ground: () => { const R = mulberry(12); for (let i = 0; i < 60; i++) { const x = R() * P.W, yy = R() < .4 ? 1395 + R() * 40 : 1545 + R() * 340; stem(P, [[x, yy], [x + 20 + R() * 40, yy + (R() - .5) * 4]], 3, '#E8E4DA', { smooth: false }); } },
    house: (pt, S) => satin(P, S, { roof: ['#C9A060', '#B88F52', '#D8B272'], wall: ['#EDE3CC', '#E2D6BA'], door: ['#6E4630', '#5E3B28'], win: ['#F2C15A', '#E8B04A'] }[pt], { roof: 1.2, wall: 0, door: 1.57, win: .2 }[pt], { raw: true }),
    gotgam: (x, y) => satin(P, ell(x, y, 15, 17, 12), ['#E57A35', '#D46A2A'], .8, { raw: true, gap: 2.6, ew: 2.4 }),
    tiger: (S, role) => satin(P, S, { body: ['#E48A3A', '#D47A30', '#EE9A48'], legBack: ['#B96A2C', '#A85E26'], belly: ['#F1E5C8', '#E6D8B6'] }[role], role === 'belly' ? 0 : .25, { raw: true }),
    tail: S => satin(P, S, ['#E48A3A', '#D47A30', '#EE9A48'], 1.1, { raw: true }),
    stripe: (pts, w) => satin(P, strokePoly(spline(pts, false, 8), w, { seed: 9 }), ['#241A14', '#30241C'], .2, { raw: true, couched: false }),
    dot: ([x, y], r, role) => knot(P, x, y, r, role === 'eye' ? '#D8B25A' : '#241A14'),
  });
}
