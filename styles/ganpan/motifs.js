// 옛 극장 간판 그림 motifs: big painted faces, posed figures and the sets of the old cinema billboard, all in thick paint (paint.js).
// All characters are original designs (no actor, film or poster is copied). Faces: origin between the eyes, about 300 wide and 420 high.
// Figures: feet at (x, y), up is negative, about 720 high; each part turns at its joint, so a pose is a set of angles.
import { ell } from '../../core/brush.js';
import { mulberry, clamp } from '../../core/lib.js';
import { drawSample } from '../../core/sample-scene.js';
import { INK, CREAM, RED, YELLOW, ORANGE, WOOD, daub, smear, glow, sky, light, mix, marquee, grain, toward } from './paint.js';

export const PALETTE = {
  ink: INK, cream: CREAM, red: RED, yellow: YELLOW, orange: ORANGE, wood: WOOD, dusk: '#2A1450', sunset: '#C83A3A', night: '#141A3A',
  indigo: '#22306A', jade: '#BFD6C6', robe: '#B0201A', skin: '#E6A276', gold: '#D8A840', straw: '#C8A060',
};
const C = PALETTE;
const SKIN = { gildong: C.skin, father: '#D69470', villain: '#E39A7E', old: '#C98A62', woman: '#F0B892' };
const at = (P, x, y, s, look, f) => { const { g } = P; g.save(); g.translate(x, y); g.scale(s * look, s); f(); g.restore(); };
const part = (P, px, py, ang, f) => { const { g } = P; g.save(); g.translate(px, py); g.rotate(ang); f(); g.restore(); };
const sc = (pts, kx, ky = kx, dx = 0, dy = 0) => pts.map(([x, y]) => [x * kx + dx, y * ky + dy]);

// ── faces ──
// e: brow (-1 sad .. 1 angry), mouth (open 0..1), smile (-1 .. 1), eye (open 0..1), look (pupils -1..1 sideways), tear (-1 none, 0..1 how far
// the tear has run), turn (-1..1: the face turns that way), wind (the headband tails, a smooth function of t from the caller)
export const EXPR = { brow: 0, mouth: 0, smile: 0, eye: 1, look: 0, tear: -1, turn: 0, wind: 0 };
const FACE = [[-148, -100], [-140, -172], [-96, -216], [0, -234], [96, -216], [140, -172], [148, -100], [152, -30], [142, 40], [120, 104], [80, 158], [32, 186], [0, 190], [-32, 186], [-80, 158], [-120, 104], [-142, 40], [-152, -30]];
const BUST = [[-380, 640], [-360, 330], [-210, 258], [-74, 222], [74, 222], [210, 258], [360, 330], [380, 640]];
const COAT = { gildong: C.indigo, father: C.jade, villain: C.robe, old: '#B89A70', woman: '#E8D4B0' };

// a big painted face (kind gildong, father, villain, old, woman); bust adds the shoulders and the clothes
export function face(P, x, y, s, e = {}, { kind = 'gildong', look = 1, bust = false, rot = 0 } = {}) {
  const E = { ...EXPR, ...e }, sk = SKIN[kind], tn = E.turn * 34, hairC = kind === 'old' ? '#D8D2C8' : '#1A1422';
  at(P, x, y, s, look, () => {
    const { g } = P; g.rotate(rot);
    const fshape = kind === 'villain' ? FACE.map(([px, py]) => [px * (1.1 + .22 * clamp(py / 190)), py]) : FACE;
    if (kind !== 'father' && kind !== 'villain') daub(P, ell(0, -86, 166, 168, 18), hairC, { raw: true, seed: 11, form: .4, rim: .9 });   // hair behind
    if (kind === 'woman') daub(P, ell(-120, -40, 74, 70, 14), hairC, { raw: true, seed: 12 });   // the bun at the nape
    daub(P, [[-70, 100], [70, 100], [84, 300], [-84, 300]], mix(sk, '#5A2A30', .25), { raw: true, seed: 13, rim: .3 });   // neck
    g.save(); g.globalAlpha *= .55; smear(P, [[-70, 196], [0, 222], [70, 196]], 44, mix(sk, '#2A1040', .6), { seed: 10, ridge: 0, t0: .3, t1: .3 }); g.restore();   // the jaw's shadow on the neck
    if (bust) bustOf(P, kind);
    for (const sx of [-1, 1]) daub(P, ell(sx * 148 * (kind === 'villain' ? 1.12 : 1), 4, 26, 44, 12), sk, { raw: true, seed: 14 + sx });   // ears
    daub(P, fshape, sk, { seed: 16, sz: 15, form: .9, jit: .28 });
    const [lx] = toward(P), ks = lx >= 0 ? 1 : -1, far = -ks, shd = mix(sk, '#3A1A48', .5);   // ks: the side the key light comes from
    glow(P, -82 + tn, 64, 64, '#E0503A', .2); glow(P, 82 + tn, 64, 64, '#E0503A', .2);   // warm cheeks
    g.save(); g.globalAlpha *= .45;
    smear(P, [[far * 138, -150], [far * 128, -60], [far * 112, 40], [far * 88, 120], [far * 40, 172]], 46, shd, { seed: 18, ridge: 0, t0: .3, t1: .3 });   // the far side of the face turns into shadow
    smear(P, [[far * 120, 60], [far * 86, 92], [far * 50, 104]], 26, shd, { seed: 19, ridge: 0 });   // under the cheekbone
    g.restore();
    g.save(); g.globalAlpha *= .5;
    smear(P, [[ks * 60, -150], [ks * 20, -170], [-ks * 30, -160]], 40, mix(sk, '#FFE6C0', .55), { seed: 15, ridge: 0 });   // the brow bone and forehead catch the key
    smear(P, [[ks * 112, 10], [ks * 92, 40], [ks * 66, 52]], 26, mix(sk, '#FFE6C0', .5), { seed: 9, ridge: 0 });   // the cheekbone
    smear(P, [[-14, 172], [0, 176], [16, 172]], 22, mix(sk, '#FFE6C0', .45), { seed: 8, ridge: 0 });   // the chin
    g.restore();
    if (kind === 'villain') smear(P, [[-110, 150], [0, 206], [110, 150]], 16, mix(sk, '#5A2A30', .3), { seed: 17 });   // double chin
    hairOf(P, kind, E);
    for (const sx of [-1, 1]) {
      const cx = sx * 62 + tn * (sx === Math.sign(E.turn) ? 1.1 : .8), cy = -16, k = 1 - .14 * Math.max(0, -sx * E.turn), narrow = kind === 'villain' ? .7 : 1;
      at(P, cx, cy, k, sx, () => {
        daub(P, ell(4, -4, 50, 28, 14), mix(sk, '#4A2440', .28), { raw: true, seed: 20, form: .2, rim: 0, shadow: .3, line: 0 });   // the socket's shade
        const white = sc([[-40, 2], [-22, -15], [10, -17], [40, -3], [22, 12], [-14, 13]], 1, narrow), wp = daub(P, white, '#EADFCB', { seed: 21, form: .4, rim: 0, shadow: .5, line: 1.2 });
        g.save(); g.clip(wp);
        const ix = E.look * sx * 12; daub(P, ell(ix, 0, 17, 17, 14), '#5A3018', { raw: true, seed: 22, form: .5, rim: 0, shadow: .6, line: 2 });
        g.fillStyle = INK; g.beginPath(); g.arc(ix, 0, 8, 0, 6.283); g.fill();
        g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(ix - 5, -6, 4, 0, 6.283); g.fill();
        if (E.eye < 1) { g.fillStyle = mix(sk, '#4A2440', .15); g.fillRect(-50, -30, 100, 14 + (1 - E.eye) * 30); }   // the lid comes down
        g.restore();
        const lid = -17 + (1 - E.eye) * 26 * narrow;
        smear(P, [[-44, 3], [-22, lid + 2], [12, lid], [42, -3]], 9, INK, { seed: 23, ridge: 0, t0: .1, t1: .2 });
        smear(P, [[-30, 12], [0, 15], [26, 11]], 3, mix(sk, INK, .4), { seed: 24, ridge: 0 });
        smear(P, [[-34, -24 + (1 - E.eye) * 10], [0, -31 + (1 - E.eye) * 10], [34, -22]], 4, mix(sk, INK, .45), { seed: 29, ridge: 0 });   // the crease of the lid
      });
      if (sx === -1 && E.tear >= 0) {   // a tear runs down the cheek, the trail left wet behind it
        const ty = cy + 16 + E.tear * 130, tx = cx + 14 - E.tear * 12;
        smear(P, [[cx + 16, cy + 14], [(cx + 16 + tx) / 2, (cy + 14 + ty) / 2], [tx, ty]], 6, '#CFE4FF', { seed: 25, ridge: .6 });
        daub(P, [[tx, ty - 16], [tx + 9, ty + 2], [tx, ty + 12], [tx - 9, ty + 2]], '#DDEEFF', { seed: 26, form: .4, rim: 1, shadow: .3, line: 1 });
        g.save(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(tx - 3, ty, 2.6, 0, 6.283); g.fill(); g.restore();
      }
      // the brow: angry brows come down at the nose, sad ones go up
      const bc = kind === 'old' ? '#E8E2D8' : kind === 'father' ? '#2A2422' : INK, bw = kind === 'father' ? 24 : kind === 'villain' ? 28 : 20;
      smear(P, [[cx - sx * 42, -60 + E.brow * 20], [cx + sx * 2, -80 - E.brow * 3], [cx + sx * 46, -70 - E.brow * 12]], bw, bc, { seed: 27 + sx, t0: .05, t1: .7, min: .25 });
    }
    // the nose: its far side in shade, a highlight down the bridge on the key side, the wings and nostrils, the shadow it throws on the lip
    const nx = tn * 1.15;
    g.save(); g.globalAlpha *= .7; daub(P, [[nx + far * 4, -34], [nx + far * 22, 34], [nx + far * 36, 66], [nx + far * 8, 76], [nx, 40]], shd, { raw: true, seed: 30, form: 0, rim: 0, shadow: 0, line: 0, jit: .1 }); g.restore();
    smear(P, [[nx + ks * 6, -30], [nx + ks * 8, 20], [nx + ks * 6, 54]], 10, mix(sk, '#FFE6C0', .6), { seed: 33, ridge: 0 });
    daub(P, ell(nx + ks * 3, 60, 20, 15, 12), mix(sk, '#FFE6C0', .22), { raw: true, seed: 31, form: .5, rim: 0, shadow: 0, line: 0 });
    for (const sx of [-1, 1]) smear(P, [[nx + sx * 14, 52], [nx + sx * 30, 64], [nx + sx * 22, 78]], 7, mix(sk, '#5A2440', .4), { seed: 35 + sx, ridge: 0 });
    for (const sx of [-1, 1]) daub(P, ell(nx + sx * 13, 76, 7, 3.5, 10), '#4A1A14', { raw: true, seed: 32, rim: 0, shadow: 0, line: 0, form: 0 });
    g.save(); g.globalAlpha *= .4; smear(P, [[nx - 26, 92], [nx + far * 8, 96], [nx + 26, 92]], 14, shd, { seed: 37, ridge: 0 }); g.restore();
    if (kind === 'father' || kind === 'old' || kind === 'villain') for (const sx of [-1, 1]) smear(P, [[sx * 40 + tn, 66], [sx * 58 + tn, 102], [sx * 62 + tn, 130]], 5, mix(sk, '#5A2440', .45), { seed: 34 + sx, ridge: 0 });   // the lines of age
    mouthOf(P, kind, E, tn, sk);
    beardOf(P, kind, E, tn);
    hatOf(P, kind);
  });
}
function mouthOf(P, kind, E, tn, sk) {
  const { g } = P, mx = tn * 1.1, my = 120, cw = kind === 'villain' ? 52 : 48, up = E.smile * 14;
  const upL = kind === 'villain' ? up * 1.6 : up, upR = kind === 'villain' ? -up * .3 : up;   // the villain smirks: one corner up, the other down
  if (E.mouth > .05) {
    const oh = 8 + 44 * E.mouth, S = [[mx - cw, my - upL], [mx - cw * .5, my - 6 - upL * .3], [mx + cw * .5, my - 6 - upR * .3], [mx + cw, my - upR], [mx + cw * .6, my + oh], [mx, my + oh * 1.15], [mx - cw * .6, my + oh]];
    const mp = daub(P, S, '#3A0C0A', { seed: 40, form: .2, rim: 0, shadow: 0, line: 2 });
    g.save(); g.clip(mp); daub(P, [[mx - cw, my - 14], [mx + cw, my - 14], [mx + cw, my + 7], [mx - cw, my + 7]], '#F4ECDC', { raw: true, seed: 41, form: .2, rim: 0, shadow: .5, line: 0 });
    daub(P, ell(mx, my + oh * 1.1, cw * .55, oh * .45, 12), '#B03838', { raw: true, seed: 42, rim: 0, line: 0 });
    if (kind === 'villain') daub(P, [[mx - 30, my - 12], [mx - 14, my - 12], [mx - 15, my + 6], [mx - 29, my + 6]], C.gold, { raw: true, seed: 48, form: .5, rim: 0, shadow: .3, line: 1 });   // a gold tooth
    g.restore();
    smear(P, [[mx - cw - 4, my - upL], [mx, my - 10], [mx + cw + 4, my - upR]], 9, '#8A3028', { seed: 43, ridge: .3 });
  } else {
    daub(P, [[mx - cw, my - upL], [mx - 18, my - 9], [mx, my - 5], [mx + 18, my - 9], [mx + cw, my - upR], [mx, my + 3]], mix(sk, '#7A2420', .55), { raw: true, seed: 46, form: .3, rim: 0, shadow: 0, line: 0 });
    daub(P, [[mx - cw * .7, my + 1 - up * .5], [mx + cw * .7, my + 1 - up * .5], [mx + 20, my + 17], [mx - 20, my + 17]], mix(sk, '#C0503C', .5), { seed: 47, form: .5, rim: 0, shadow: 0, line: 0 });
    smear(P, [[mx - cw, my - upL], [mx, my + 3], [mx + cw, my - upR]], 6, '#4A1410', { seed: 44, ridge: 0, t0: .1, t1: .1 });
    g.save(); g.globalAlpha *= .4; smear(P, [[mx - 22, my + 30], [mx, my + 34], [mx + 22, my + 30]], 14, mix(sk, '#3A1A48', .5), { seed: 45, ridge: 0 }); g.restore();   // the shadow under the lip
  }
}
function hairOf(P, kind, E) {
  const { g } = P;
  if (kind === 'villain' || kind === 'father') {   // the hat covers the hair; a dark band of it shows above the brow
    daub(P, [[-150, -96], [-140, -170], [0, -196], [140, -170], [150, -96], [100, -128], [0, -142], [-100, -128]], '#1A1422', { seed: 50, form: .3 });
    return;
  }
  const hc = kind === 'old' ? '#D8D2C8' : '#1A1422';
  const front = kind === 'woman' ? [[-152, -40], [-146, -160], [-80, -224], [0, -238], [80, -224], [146, -160], [152, -40], [120, -120], [40, -168], [0, -150], [-40, -168], [-120, -120]]
    : [[-154, -60], [-150, -152], [-100, -216], [0, -240], [100, -216], [150, -152], [154, -60], [128, -118], [60, -150], [0, -160], [-60, -150], [-128, -118]];
  daub(P, front, hc, { seed: 51, form: .5, sz: 9, dir: Math.PI / 2 });
  for (let i = 0; i < 9; i++) { const hx = -128 + i * 32; smear(P, [[hx, -166 + (hx / 150) ** 2 * 80], [hx * .8, -206], [hx * .3, -234]], 4, mix(hc, '#5A5A8A', .45), { seed: 52 + i, ridge: 0 }); }
  g.save(); g.globalAlpha *= .6; smear(P, [[-90, -210], [-30, -232], [40, -230]], 14, mix(hc, '#B8C8FF', .5), { seed: 49, ridge: 0 }); g.restore();   // the shine on the hair
  if (kind === 'gildong' || kind === 'old') daub(P, ell(0, -262, kind === 'old' ? 30 : 42, kind === 'old' ? 26 : 36, 12), hc, { raw: true, seed: 58 });   // the topknot
  if (kind === 'gildong') {   // the red headband, its tails flying
    daub(P, [[-158, -124], [158, -124], [156, -92], [-156, -92]], RED, { raw: true, seed: 60, form: .5, sz: 8, dir: 0 });
    const w = E.wind;
    smear(P, [[150, -108], [214, -86 + w * 20], [268, -50 + w * 34], [318, -26 + w * 50]], 26, RED, { seed: 61, t0: .05, t1: .6, min: .25 });
    smear(P, [[150, -100], [204, -50 + w * 16], [244, 4 + w * 28], [270, 40 + w * 44]], 20, mix(RED, INK, .25), { seed: 62, t0: .05, t1: .6, min: .25 });
  }
  if (kind === 'old') daub(P, [[-158, -118], [158, -118], [156, -86], [-156, -86]], '#EDE6D4', { raw: true, seed: 63, form: .5 });   // a cloth tied round the head
  if (kind === 'woman') daub(P, [[-6, -238], [6, -238], [4, -150], [-4, -150]], mix(hc, '#FFFFFF', .2), { raw: true, seed: 64, rim: 0, shadow: 0, line: 0 });   // the parting
}
function beardOf(P, kind, E, tn) {
  if (kind === 'father' || kind === 'old') {
    const bc = kind === 'old' ? '#E4DED4' : '#2A2420', o = E.mouth * 30, end = kind === 'old' ? 330 : 270;
    daub(P, [[-44 + tn, 150 + o], [44 + tn, 150 + o], [36 + tn, end], [tn, end + 46], [-34 + tn, end]], bc, { seed: 70, form: .4, sz: 8, dir: Math.PI / 2 });
    for (let i = -2; i <= 2; i++) smear(P, [[tn + i * 14, 160 + o], [tn + i * 12, 240 + o], [tn + i * 8, end + 20]], 5, mix(bc, '#FFFFFF', .25), { seed: 71 + i, ridge: 0 });
    for (const sx of [-1, 1]) smear(P, [[tn + sx * 6, 92], [tn + sx * 40, 100], [tn + sx * 60, 134], [tn + sx * 58, 170]], 12, bc, { seed: 76 + sx });
  }
  if (kind === 'villain') {   // a short bushy mustache drooping over the mouth corners, no beard, and a hairy mole on the cheek
    const mc = '#2A1E24';
    for (const sx of [-1, 1]) {
      daub(P, [[tn + sx * 4, 88], [tn + sx * 40, 86], [tn + sx * 66, 104], [tn + sx * 74, 142], [tn + sx * 60, 150], [tn + sx * 46, 120], [tn + sx * 8, 110]], mc, { seed: 78 + sx, form: .4, sz: 7, dir: Math.PI / 2 });
      for (let i = 0; i < 4; i++) smear(P, [[tn + sx * (10 + i * 14), 92 + i * 2], [tn + sx * (30 + i * 12), 108 + i * 4], [tn + sx * (40 + i * 10), 128 + i * 6]], 4, mix(mc, '#8A7A90', .5), { seed: 81 + i + sx * 5, ridge: 0 });
    }
    const ox = tn - 96, oy = 70;   // the mole and its one long hair
    daub(P, ell(ox, oy, 11, 10, 10), '#3A2018', { raw: true, seed: 87, form: .5, rim: 0, shadow: .3, line: 1 });
    smear(P, [[ox, oy], [ox - 10, oy + 16], [ox - 6, oy + 34]], 2.5, INK, { seed: 88, ridge: 0 });
  }
}
function hatOf(P, kind) {
  const { g } = P;
  if (kind === 'father') {   // the gat: a tall black crown and a wide brim of fine horsehair, the face seen dimly through it
    daub(P, [[-96, -196], [-84, -338], [-60, -350], [60, -350], [84, -338], [96, -196]], '#14101A', { raw: true, seed: 90, form: .5, sz: 9 });
    g.save(); g.globalAlpha *= .82; daub(P, ell(0, -196, 290, 50, 30), '#14101A', { raw: true, seed: 91, form: .6, sz: 12, dir: 0 }); g.restore();
    for (const sx of [-1, 1]) for (let i = 0; i < 12; i++) { const u = i / 11; g.save(); g.fillStyle = i % 2 ? '#B83028' : '#E8C070'; g.beginPath(); g.arc(sx * (176 - u * 70), -180 + u * 420, 5, 0, 6.283); g.fill(); g.restore(); }   // the hat's bead string, down past the cheeks to the chest
  }
  if (kind === 'villain') {   // the official's black hat with two wings
    for (const sx of [-1, 1]) daub(P, ell(sx * 216, -214, 92, 26, 16, sx * -.12), '#14101A', { raw: true, seed: 92 + sx, form: .6 });
    daub(P, [[-128, -150], [-120, -230], [-70, -262], [70, -262], [120, -230], [128, -150]], '#14101A', { raw: true, seed: 95, form: .6 });
    daub(P, ell(0, -280, 86, 52, 16), '#14101A', { raw: true, seed: 96, form: .6 });
  }
}
function bustOf(P, kind) {
  daub(P, BUST, COAT[kind], { seed: 100, sz: 22, form: .7 });
  if (kind === 'villain') {   // a round-collared red robe with a gold breast badge
    smear(P, [[-160, 280], [0, 330], [160, 280]], 40, mix(C.robe, INK, .35), { seed: 101 });
    daub(P, [[-110, 420], [110, 420], [110, 600], [-110, 600]], C.gold, { raw: true, seed: 102, form: .5 });
    for (let i = 0; i < 5; i++) smear(P, [[-80 + i * 40, 460], [-60 + i * 40, 520], [-80 + i * 40, 580]], 10, RED, { seed: 103 + i });
    return;
  }
  const band = kind === 'father' ? '#2A3A44' : mix(COAT[kind], INK, .35);
  smear(P, [[70, 236], [20, 320], [-60, 410]], 58, band, { seed: 110, t0: .02, t1: .02, min: .9 });   // the jacket's collar, left over right
  smear(P, [[52, 232], [4, 316], [-72, 396]], 18, '#F6F0E2', { seed: 111, t0: .02, t1: .02, min: .9 });   // its white edge
  if (kind === 'gildong') smear(P, [[-340, 610], [0, 590], [340, 610]], 40, RED, { seed: 112 });
}

// ── figures ──
// pose: lean (whole body at the hip), head (tilt), shF/shB (front/back upper arm: 0 hanging, -1.6 straight forward, -3 straight up),
// elF/elB (elbows), hipF/hipB, kneeF/kneeB, kneel (0..1), and the face's brow, mouth, smile, eye, look, tear, turn, wind.
export const POSE = { lean: 0, head: 0, shF: .15, shB: -.1, elF: -.2, elB: -.2, hipF: 0, hipB: 0, kneeF: 0, kneeB: 0, kneel: 0, ...EXPR };
const WEAR = {
  gildong: { coat: C.indigo, legs: '#E8E0CC', wrap: '#2A2430', sash: RED },
  father: { coat: C.jade, legs: '#D8D2C0', robe: true, sash: '#6A2A1A' },
  villain: { coat: C.robe, legs: '#3A2A20', robe: true, fat: true, sash: C.gold },
  old: { coat: '#B89A70', legs: '#D8CCB0', wrap: '#8A7458' },
  woman: { coat: '#E8D4B0', legs: '#7A3A4A', skirt: true },
};
export function person(P, x, y, s = 1, pose = {}, { kind = 'gildong', look = 1, sword = false, sack = false } = {}) {
  const p = { ...POSE, ...pose }, w = WEAR[kind], sk = SKIN[kind], fat = w.fat ? 1.35 : 1;
  at(P, x, y, s, look, () => {
    const { g } = P, kneelY = p.kneel * 248;   // kneeling brings the hip down to the knees on the ground
    g.translate(0, kneelY);
    const legs = (hip, knee, side) => part(P, side * 26, -330, hip, () => {
      if (w.robe || w.skirt) return;
      daub(P, [[-40, -8], [40, -8], [46, 80], [32, 174], [-30, 174], [-46, 80]], w.legs, { seed: 200 + side, sz: 10, dir: Math.PI / 2 });   // baggy trousers
      part(P, 0, 168, knee, () => {
        daub(P, [[-32, -4], [32, -4], [24, 70], [19, 146], [-19, 146], [-26, 70]], w.legs, { seed: 202 + side, sz: 9, dir: Math.PI / 2 });
        if (w.wrap) daub(P, [[-25, 60], [25, 60], [20, 146], [-20, 146]], w.wrap, { raw: true, seed: 203 + side, sz: 7 });   // the leg wrap
        daub(P, [[-20, 136], [22, 136], [62, 158], [60, 178], [-22, 178]], '#2A1A14', { seed: 204 + side });
      });
    });
    const kneelHip = -1.2 * p.kneel, kneelKnee = 2.77 * p.kneel;   // thighs forward, shins flat on the ground behind
    const arm = (sh, el, sx, front) => part(P, sx * 74 * fat, -520, sh, () => {
      daub(P, [[-28, -14], [28, -14], [30, 60], [26, 116], [-24, 116], [-30, 60]], w.coat, { seed: 210 + front, sz: 10 });
      part(P, 0, 108, el, () => {
        daub(P, [[-27, -4], [27, -4], [24, 60], [20, 94], [-10, 104], [-34, 84], [-30, 40]], w.coat, { seed: 212 + front, sz: 9 });   // the sleeve hangs in a curve
        daub(P, [[-17, 90], [17, 90], [16, 104], [-16, 104]], '#F2ECDC', { raw: true, seed: 214 + front, rim: .5, line: 1 });
        daub(P, [[-15, 100], [15, 100], [19, 124], [8, 140], [-10, 138], [-17, 122]], sk, { seed: 216 + front });
        if (front && sword) { daub(P, [[-6, 116], [6, 116], [4, -170], [0, -204], [-4, -170]], '#E0E6F0', { raw: true, seed: 218, form: .8, rim: 1, line: 1.5 }); daub(P, [[-28, 108], [28, 108], [28, 120], [-28, 120]], C.gold, { raw: true, seed: 219 }); daub(P, [[-7, 120], [7, 120], [7, 160], [-7, 160]], '#3A1A10', { raw: true, seed: 217 }); }
        if (front && sack) riceSack(P, 0, 210, .8, 7);
      });
    });
    const body = f => { g.save(); g.translate(0, -330); g.rotate(p.lean); g.translate(0, 330); f(); g.restore(); };
    legs(p.hipB + kneelHip, p.kneeB + kneelKnee, -1);
    body(() => arm(p.shB, p.elB, -1, 0));
    legs(p.hipF + kneelHip, p.kneeF + kneelKnee, 1);
    body(() => {
      if (w.robe) daub(P, sc([[-92, -530], [92, -530], [118, -200], [134, -10 - kneelY * .5], [-134, -10 - kneelY * .5], [-118, -200]], fat, 1), w.coat, { seed: 220, sz: 16 });
      if (w.skirt) daub(P, [[-70, -420], [70, -420], [118, -200], [136, -10 - kneelY * .5], [-136, -10 - kneelY * .5], [-118, -200]], w.legs, { seed: 221, sz: 14, dir: Math.PI / 2 });
      daub(P, sc([[-70, -540], [70, -540], [96, -508], [100, -420], [94, -330], [-94, -330], [-100, -420], [-96, -508]], fat, 1), w.coat, { seed: 222, sz: 14 });
      smear(P, [[22, -540], [-4, -470], [-46, -400]], 22, kind === 'villain' ? mix(C.robe, INK, .35) : '#F6F0E2', { seed: 223, t0: .02, t1: .02, min: .9 });   // the collar
      if (w.sash) {
        smear(P, sc([[-92, -350], [0, -342], [92, -350]], fat, 1), 20, w.sash, { seed: 224, t0: .02, t1: .02, min: .9 });
        if (kind === 'gildong') { const wv = p.wind; smear(P, [[-60, -346], [-120, -300 + wv * 20], [-190, -250 + wv * 40], [-250, -230 + wv * 60]], 26, w.sash, { seed: 225, t0: .05, t1: .6, min: .3 }); }
      }
      part(P, 0, -548, p.head, () => face(P, 0, -60, .28, p, { kind }));
      arm(p.shF, p.elF, 1, 1);
    });
  });
}

// ── things ──
// a straw rice sack (가마니) tied with rope, bottom at (x, y)
export function riceSack(P, x, y, s = 1, seed = 1) {
  at(P, x, y, s, 1, () => {
    daub(P, [[-72, -128], [0, -138], [72, -128], [84, -60], [80, 0], [-80, 0], [-84, -60]], C.straw, { seed: 300 + seed, sz: 10, dir: 0 });
    for (let i = 1; i < 6; i++) smear(P, [[-80, -i * 22], [0, -i * 22 - 4], [80, -i * 22]], 3, mix(C.straw, INK, .4), { seed: 310 + i + seed, ridge: 0 });
    for (const yy of [-100, -30]) smear(P, [[-82, yy], [0, yy + 6], [82, yy]], 7, '#8A6A3A', { seed: 320 + seed + yy });
    daub(P, ell(0, -134, 50, 14, 10), '#F4F0E4', { raw: true, seed: 330 + seed, rim: .6 });   // rice heaped at the mouth
  });
}
// a puff of painted smoke (the clones appear in it): k 0..1 its life
export function puff(P, x, y, r, k, seed = 1) {
  const { g } = P, R = mulberry(seed), a = Math.sin(Math.PI * clamp(k)), rr = r * (.4 + .8 * k);
  if (a <= 0) return;
  g.save(); g.globalAlpha *= a * .9;
  for (let i = 0; i < 7; i++) { const ang = R() * 6.283, d = rr * .5 * R(); daub(P, ell(x + Math.cos(ang) * d, y + Math.sin(ang) * d * .7, rr * (.4 + R() * .3), rr * (.32 + R() * .2), 12), mix('#F2E6D8', '#B8A0C0', R() * .5), { raw: true, seed: seed + i, form: .6, line: 0 }); }
  g.restore();
}
// the moon with its glow
export function moon(P, x, y, r) { glow(P, x, y, r * 3.2, '#BFD4FF', .5); daub(P, ell(x, y, r, r, 30), '#F4EED0', { raw: true, seed: 400, form: .4, rim: .4, shadow: .4, line: 0, sz: r / 6 }); }
// a setting sun, huge, with its glow
export function sun(P, x, y, r) { glow(P, x, y, r * 2.6, '#FFB040', .7); daub(P, ell(x, y, r, r, 36), '#FFE070', { raw: true, seed: 401, form: .3, rim: 0, shadow: .3, line: 0, sz: r / 7 }); }
// a range of hills along a ridge [[x, y]…] down to y1
export function hills(P, ridge, y1, col, seed = 1) { daub(P, [...ridge, [ridge[ridge.length - 1][0], y1], [ridge[0][0], y1]], col, { seed: 410 + seed, sz: 18, form: .5 }); }
// a tiled house: wall, posts and paper doors under a great curved roof. (x, y) the middle of the ground line, about 900 wide at s = 1
export function house(P, x, y, s = 1, { lit = false } = {}) {
  at(P, x, y, s, 1, () => {
    daub(P, [[-420, -40], [420, -40], [440, 0], [-440, 0]], '#8A8278', { raw: true, seed: 420, sz: 12 });   // stone base
    daub(P, [[-380, -300], [380, -300], [380, -40], [-380, -40]], '#E6DCC6', { raw: true, seed: 421, sz: 14 });
    for (const px of [-380, -190, 0, 190, 380]) daub(P, [[px - 14, -300], [px + 14, -300], [px + 14, -40], [px - 14, -40]], '#6A3A20', { raw: true, seed: 422 + px, sz: 6 });
    for (const dx of [-95, 95]) {   // paper doors with a lattice, lamp-lit from inside or dark
      daub(P, [[dx - 80, -270], [dx + 80, -270], [dx + 80, -60], [dx - 80, -60]], lit ? '#F6D490' : '#C8BCA0', { raw: true, seed: 430 + dx, rim: .3 });
      if (lit) glow(P, dx, -165, 160, '#FFB040', .35);
      const { g } = P; g.save(); g.strokeStyle = '#5A3018'; g.lineWidth = 5;
      for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(dx - 80 + i * 40, -270); g.lineTo(dx - 80 + i * 40, -60); g.stroke(); }
      for (let j = 0; j <= 6; j++) { g.beginPath(); g.moveTo(dx - 80, -270 + j * 35); g.lineTo(dx + 80, -270 + j * 35); g.stroke(); }
      g.restore();
    }
    roof(P, 0, -300, 1);
  });
}
// a tiled roof seen from the front: the eaves sweep up at both ends. (x, y) the middle of the eave line
export function roof(P, x, y, s = 1, { col = '#2E3448', seed = 0 } = {}) {
  at(P, x, y, s, 1, () => {
    daub(P, [[-500, -40], [-430, 20], [-300, 8], [0, 0], [300, 8], [430, 20], [500, -40], [460, -60], [300, -150], [0, -170], [-300, -150], [-460, -60]], col, { seed: 440 + seed, sz: 16, dir: 0 });
    for (let i = 1; i < 5; i++) smear(P, [[-460 + i * 10, -14 - i * 30], [0, -i * 34], [460 - i * 10, -14 - i * 30]], 6, mix(col, '#9AA8C8', .35), { seed: 450 + i + seed });   // rows of tiles
    for (let i = -9; i <= 9; i++) daub(P, ell(i * 50, 4 + Math.abs(i) * Math.abs(i) * .25, 16, 12, 10), mix(col, '#B8C0D8', .25), { raw: true, seed: 460 + i + seed, line: 1 });   // round tile ends
    daub(P, [[-330, -158], [330, -158], [320, -190], [-320, -190]], mix(col, INK, .3), { raw: true, seed: 480 + seed });   // the ridge
  });
}

// standing on a roof: the ridge across at y, the tiled slope falling away toward the viewer down to y1, the ends of the ridge sweeping up
export function rooftop(P, x0, x1, y, y1, { col = '#241A30', seed = 0 } = {}) {
  const w = x1 - x0, cx = (x0 + x1) / 2;
  daub(P, [[x0, y], [x1, y], [x1 + w * .35, y1], [x0 - w * .35, y1]], col, { raw: true, seed: 490 + seed, sz: 18, dir: Math.PI / 2 });
  for (let i = -10; i <= 10; i++) { const u = i / 10; smear(P, [[cx + u * w / 2, y + 30], [cx + u * w * .7, (y + y1) / 2], [cx + u * w * .85, y1]], 16 + Math.abs(u) * 10, mix(col, '#8A90B8', .28), { seed: 491 + i + seed, t0: .05, t1: .05, min: .7 }); }   // rows of round tiles
  daub(P, [[x0 - 10, y - 46], [x1 + 10, y - 46], [x1 + 10, y + 16], [x0 - 10, y + 16]], mix(col, INK, .35), { raw: true, seed: 515 + seed, sz: 10, dir: 0 });   // the ridge
  for (let i = 0; i <= 14; i++) daub(P, ell(x0 + w * i / 14, y - 46, 16, 9, 10), mix(col, '#9AA0C8', .3), { raw: true, seed: 520 + i + seed, line: 1 });
  for (const [ex, sx] of [[x0, -1], [x1, 1]]) daub(P, [[ex, y - 50], [ex + sx * 40, y - 70], [ex + sx * 90, y - 150], [ex + sx * 70, y - 60], [ex + sx * 10, y + 16]], mix(col, INK, .3), { seed: 540 + sx + seed });   // the ends sweep up
}

// ── the billboard on the cinema front ──
// the front of the cinema at night: a wall, a canopy with bulbs over the lit doors, two searchlights, and the painted board in a wooden frame
// with chasing bulbs. board() paints the picture inside BOARD; t moves the bulbs and the searchlights
export const BOARD = [96, 236, 984, 1236];
const bulbCol = (t, i) => mix('#9A6A30', '#FFF4C6', .5 + .5 * Math.cos(6.283 * (i / 4 - t * .8)));
export function facade(P, t, board) {
  const { g } = P, [x0, y0, x1, y1] = BOARD;
  sky(P, -1000, -1000, 2080, 2400, [[0, '#060814'], [.45, '#141A3A'], [.62, '#2A1E4A'], [1, '#0A0610']], { seed: 500, n: 380, sz: 40 });
  for (const [bx, a0] of [[200, -.5], [880, .5]]) {   // searchlights sweeping slowly
    const a = a0 + Math.sin(t * .6 + bx) * .18, L = 2600; g.save(); g.translate(bx, 1500); g.rotate(a);
    const gr = g.createLinearGradient(0, 0, 0, -L); gr.addColorStop(0, 'rgba(255,240,200,.35)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-170, -L); g.lineTo(170, -L); g.lineTo(14, 0); g.closePath(); g.fill(); g.restore();
  }
  light({ dir: [0, -1], key: '#FFC070', rim: '#FFE0A0', shade: '#1A0A20' });
  daub(P, [[-200, 1180], [1280, 1180], [1280, 2400], [-200, 2400]], '#6A3A2A', { raw: true, seed: 510, sz: 22 });   // the building
  for (let i = 0; i < 7; i++) daub(P, [[-200, 1300 + i * 90], [1280, 1300 + i * 90], [1280, 1306 + i * 90], [-200, 1306 + i * 90]], '#4A2418', { raw: true, seed: 520 + i, line: 0, rim: 0 });
  daub(P, [[-40, 1420], [1120, 1420], [1060, 1520], [20, 1520]], '#1E2E5A', { raw: true, seed: 530 });   // the canopy over the doors
  for (let i = 0; i < 16; i++) { const bx = 10 + i * 70; glow(P, bx, 1470, 30, '#FFD27A', .45); daub(P, ell(bx, 1470, 8, 8, 10), bulbCol(t, i), { raw: true, seed: 540 + i, line: 0, rim: 0, shadow: 0 }); }
  for (const dx of [260, 540, 820]) { daub(P, [[dx - 110, 1560], [dx + 110, 1560], [dx + 110, 1960], [dx - 110, 1960]], '#F2C870', { raw: true, seed: 550 + dx }); glow(P, dx, 1700, 200, '#FFB040', .35); }   // lit glass doors
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); board(); grain(P, x0, y0, x1, y1, .5); g.restore();
  marquee(P, x0, y0, x1, y1, t, { bw: 50, gap: 62, r: 11 });
}

// the shared sample scene (core/sample-scene.js) painted as a billboard, for comparing styles side by side
export function sample(P) {
  const { W, H } = P;
  light({ dir: [.55, -.83], key: '#FFC060', rim: '#FFE27A', shade: '#2A1450' });
  drawSample(P, {
    sky: () => sky(P, 0, 0, W, H, [[0, '#2A1450'], [.45, '#8A2A4A'], [.7, '#D84A30'], [1, '#F6A040']], { seed: 5 }),
    moon: () => { glow(P, 770, 600, 420, '#FFE27A', .6); daub(P, ell(770, 600, 140, 140, 40), '#FFE27A', { raw: true, seed: 8, form: .3, line: 0 }); },
    mountain: S => daub(P, S, '#4A2766', { raw: true, seed: 3, sz: 18 }), hill: S => daub(P, S, '#2F1D48', { raw: true, seed: 4, sz: 16 }),
    ground: S => daub(P, S, '#C88A5A', { raw: true, seed: 6, sz: 18 }),
    house: (pt, S) => daub(P, S, { wall: '#F2DEB8', door: '#5A2A1A', win: '#FFD24A', roof: '#C7862E' }[pt], { raw: true, seed: pt.length + 20 }),
    gotgam: (x, y) => daub(P, ell(x, y, 16, 18, 12), '#FF6A1A', { raw: true, seed: x + y }),
    tiger: (S, role) => daub(P, S, { body: '#FF8A1E', legBack: '#C85A14', belly: '#FFF1D8' }[role], { raw: true, seed: role.length + 9, sz: 9 }),
    tail: S => daub(P, S, '#FF8A1E', { raw: true, seed: 21, sz: 8 }),
    stripe: (pts, w) => smear(P, pts, w * 1.2, '#1A0A06', { seed: 13 }),
    dot: ([x, y], r, role) => { if (role === 'eye') { daub(P, ell(x, y, r * 1.3, r, 12), '#FFFFFF', { raw: true, seed: 30, rim: 0 }); daub(P, ell(x + 2, y, r * .55, r * .8, 10), INK, { raw: true, seed: 31, rim: 0, line: 0 }); } else daub(P, ell(x, y, r, r * .7, 10), INK, { raw: true, seed: 32, rim: 0 }); },
  });
  grain(P);
}
