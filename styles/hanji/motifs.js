// hanji motifs: a shadow-puppet stage cut from coloured hanji (paper.js). All characters are original designs.
// Characters are paper puppets: each part is a rigid sheet pinned at its joint and only rotates there. Feet at (x, y), up is negative.
import { ell } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';
import { layer, glow, cut, punch, DARK } from './paper.js';

export const PALETTE = {
  stage: '#141B36', stage2: '#2D2C55', moon: '#F6E7BE', glow: '#FFD98A', far: '#4B5A8E', near: '#33416F', snow: '#AEB8D8',
  wall: '#1E2340', roof: '#2A2540', window: '#FFC768', tiger: '#E98A3B', tigerDark: '#C56E2C', cream: '#F4E3C1',
  persimmon: '#E5782C', jacket: '#33407A', pants: '#5A4A3A', skin: '#E6C29A', red: '#B5481E', bundle: '#8A5A34',
  pine: '#1B2A3E', shadow: '#6B3A1A', pin: '#C9A24E', dawn: '#E8A27A',
};
const C = PALETTE;
const at = (P, x, y, s, look, f) => { const { g } = P; g.save(); g.translate(x, y); g.scale(s * look, s); f(); g.restore(); };
const part = (P, px, py, ang, f) => { const { g } = P; g.save(); g.translate(px, py); g.rotate(ang); f(); g.restore(); };
// the brass split pin (할핀) that holds a puppet joint
export function pin(P, x, y, r = 4.5) { const { g } = P; g.fillStyle = C.pin; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + 1, y + 1, r * .45, 0, 6.283); g.fill(); }

// ── the stage ──
export function moon(P, x, y, r) {
  const { g } = P; glow(P, x, y, r * 3.4, 'rgba(255,214,140,.9)', .55);
  const m = g.getTransform(); g.save(); g.shadowColor = C.glow; g.shadowBlur = 70 * Math.hypot(m.a, m.b); g.fillStyle = C.moon; g.beginPath(); g.arc(x, y, r * .97, 0, 6.283); g.fill(); g.restore();   // the halo, under the paper disc
  layer(P, ell(x, y, r, r, 40), C.moon, { depth: 0, seed: 77, amp: 1.5 });
}
export function stars(P, { seed = 5, n = 60, y1 = P.H * .52 } = {}) { const R = mulberry(seed); for (let i = 0; i < n; i++) punch(P, R() * P.W, R() * y1, 1.4 + R() * 2.2); }
// a mountain range cut as one sheet, wide enough to slide sideways (x0..x1)
export function range(P, y, col, { seed = 1, amp = 160, step = 170, x0 = -500, x1 = P.W + 620, depth = 1 } = {}) {
  const R = mulberry(seed), pts = [[x0, y + 1400]];
  for (let x = x0; x <= x1; x += step) pts.push([x, y - R() * amp]);
  pts.push([x1, y + 1400]);
  return layer(P, pts, col, { depth, seed, amp: 2.5 });
}
export function snowField(P, y, { col = C.snow, seed = 2, x0 = -500, x1 = P.W + 620, depth = .6 } = {}) {
  const R = mulberry(seed), pts = [[x0, y + 1400]];
  for (let x = x0; x <= x1; x += 220) pts.push([x, y - R() * 26]);
  pts.push([x1, y + 1400]);
  return layer(P, pts, col, { depth, seed, amp: 2 });
}
export function pine(P, x, y, s = 1, col = C.pine, seed = 9) {
  at(P, x, y, s, 1, () => {
    layer(P, [[-10, 0], [10, 0], [8, -60], [-8, -60]], col, { raw: true, depth: .6, seed });
    [[-120, -40, 0], [-95, -150, 1], [-70, -250, 2], [-45, -330, 3]].forEach(([w, yy, i]) => layer(P, [[w, yy], [0, yy - 130], [-w, yy]], col, { raw: true, depth: .7, seed: seed + i }));
  });
}
// falling snow: bits of cut paper drifting down. Depends on t only, so the same t draws the same flakes
export function snowfall(P, t, { n = 70, seed = 3, alpha = .85 } = {}) {
  const { g, W, H } = P, R = mulberry(seed);
  g.save(); g.fillStyle = '#F4EEDC'; g.globalAlpha *= alpha;
  for (let i = 0; i < n; i++) {
    const x0 = R() * W, sp = 50 + R() * 70, y0 = R() * (H + 60), r = 2.5 + R() * 3.5;
    const y = (y0 + t * sp) % (H + 60) - 30, x = x0 + Math.sin(t * .9 + i) * 22;
    g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
  g.restore();
}

// ── the hut: thatched roof, a wall with a lit paper window, strings of dried persimmons under the eave ──
// inside(P, wx, wy, ww, wh) draws the shadows on the window paper (local coordinates); lit 0..1
const HUT = {
  roof: [[-265, -180], [-195, -295], [-15, -355], [155, -315], [260, -200], [235, -165], [-245, -160]],
  wall: [[-205, -190], [205, -190], [205, 0], [-205, 0]],
  win: [0, -168, 168, 118], door: [[-155, -145], [-55, -145], [-55, 0], [-155, 0]],
};
export function hut(P, x, y, s = 1, { lit = 1, inside, gotgam = [4, 4], seed = 20 } = {}) {
  const [wx, wy, ww, wh] = HUT.win, { g } = P;
  at(P, x, y, s, 1, () => {
    if (lit > 0) {
      glow(P, wx + ww / 2, wy + wh / 2, 230, 'rgba(255,190,100,.9)', .45 * lit);
      g.save(); g.globalAlpha *= .35 + .65 * lit; g.fillStyle = C.window; g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8); g.restore();
      if (inside) { g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip(); inside(P, wx, wy, ww, wh); g.restore(); }
    } else { g.fillStyle = DARK; g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8); }
    layer(P, HUT.wall, C.wall, { raw: true, depth: 1, seed, holes: [[[wx, wy], [wx + ww, wy], [wx + ww, wy + wh], [wx, wy + wh]]] });
    layer(P, HUT.door, '#262B4C', { raw: true, depth: .3, seed: seed + 1 });
    cut(P, [[-105, -140], [-105, -5]], 4);
    const cx = wx + ww / 2, cy = wy + wh / 2;   // the window lattice: two strips of the wall paper
    [[[cx - 3, wy], [cx + 3, wy], [cx + 3, wy + wh], [cx - 3, wy + wh]], [[wx, cy - 3], [wx + ww, cy - 3], [wx + ww, cy + 3], [wx, cy + 3]]]
      .forEach((S, i) => layer(P, S, C.wall, { raw: true, depth: 0, seed: seed + 2 + i, amp: .6 }));
    layer(P, HUT.roof, C.roof, { depth: 1.4, seed: seed + 3 });
    for (let i = 0; i < 8; i++) cut(P, [[-215 + i * 60, -172], [-150 + i * 46, -250], [-90 + i * 32, -320]], 5, 'rgba(255,200,120,.28)');   // straw, a little light through
    gotgam.forEach((n, j) => {
      const sx = j ? 236 : 186; g.strokeStyle = '#0E1226'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(sx, -172); g.lineTo(sx, -150 + n * 36); g.stroke();
      for (let k = 0; k < n; k++) layer(P, ell(sx, -140 + k * 36, 13, 15, 14), C.persimmon, { depth: .5, seed: seed + 10 + j * 10 + k, fiber: .3 });
    });
  });
}
// the shadows behind the window paper: a mother rocking a crying baby, then lifting a dried persimmon to it.
// rock: -1..1, cry 0..1 (the baby's arms flail), gotgam 0..1 (her hand comes up with the persimmon)
export function windowShadows(P, wx, wy, w, h, { rock = 0, cry = 0, gotgam = 0, t = 0 } = {}) {
  const { g } = P, sh = C.shadow, m = g.getTransform(), k = Math.hypot(m.a, m.b);
  g.save(); g.filter = `blur(${2.5 * k}px)`; g.globalAlpha *= .8; g.fillStyle = sh;
  g.translate(wx + w * .42, wy + h); g.rotate(rock * .08); g.translate(-(wx + w * .42), -(wy + h));
  const X = f => wx + w * f, Y = f => wy + h * f, fill = S => { const p = new Path2D(); S.forEach(([a, b], i) => i ? p.lineTo(a, b) : p.moveTo(a, b)); p.closePath(); g.fill(p); };
  fill([[X(.1), Y(1.05)], [X(.16), Y(.66)], [X(.3), Y(.55)], [X(.5), Y(.58)], [X(.6), Y(.72)], [X(.64), Y(1.05)]]);
  fill(ell(X(.36), Y(.38), w * .09, h * .14, 16)); fill(ell(X(.27), Y(.3), w * .05, h * .08, 12));
  fill(ell(X(.6), Y(.66), w * .12, h * .1, 16)); fill(ell(X(.72), Y(.57), w * .055, h * .085, 12));
  for (const [sx, ph] of [[.7, 0], [.76, 1.7]]) { const a = -1.2 + cry * .7 * Math.sin(t * 16 + ph); g.beginPath(); g.ellipse(X(sx) + Math.cos(a) * w * .05, Y(.52) + Math.sin(a) * h * .1, w * .016, h * .08, a + 1.57, 0, 6.283); g.fill(); }
  const hx = X(.55 + .18 * gotgam), hy = Y(.78 - .32 * gotgam);
  g.lineWidth = w * .05; g.lineCap = 'round'; g.strokeStyle = sh; g.beginPath(); g.moveTo(X(.48), Y(.6)); g.lineTo(hx, hy); g.stroke();
  if (gotgam > 0) fill(ell(hx + w * .03, hy - h * .05, w * .04, h * .06, 12));
  g.restore();
}

// ── the tiger ──
export const TIGER = { head: 0, jaw: 0, tail: 0, legs: [0, 0, 0, 0], bob: 0, eye: 1 };
const T = {
  body: [[-215, -120], [-200, -155], [-120, -195], [20, -205], [140, -190], [205, -150], [195, -98], [120, -84], [-40, -82], [-160, -88]],
  belly: [[-160, -96], [-40, -104], [120, -104], [180, -100], [150, -86], [40, -80], [-120, -84]],
  leg: [[-24, -12], [24, -12], [22, 62], [36, 78], [38, 100], [-22, 100], [-26, 60]],
  tail: [[0, -10], [-40, -25], [-75, -70], [-78, -120], [-58, -150], [-40, -140], [-55, -112], [-52, -74], [-25, -40], [6, 8]],
  head: ell(55, -5, 72, 64, 14), earL: [[10, -52], [18, -100], [50, -62]], earR: [[72, -66], [104, -94], [114, -48]],
  muzzle: ell(100, 18, 36, 26, 12), jaw: [[40, 30], [135, 26], [126, 54], [60, 58]], mouth: [[45, 24], [138, 18], [134, 62], [55, 66]],
};
const topY = x => -205 + ((x - 20) / 225) ** 2 * 50;
const STRIPES = [-170, -120, -70, -20, 30, 80, 130].map(x => [[x, topY(x) + 4], [x + 14, topY(x) + 40], [x + 2, topY(x) + 74]]);
const HEAD_STR = [[[30, -55], [34, -34]], [[50, -62], [50, -40]], [[70, -58], [64, -38]], [[-4, 0], [22, 4]], [[-2, 18], [24, 16]]];
export function tiger(P, x, y, s = 1, pose = {}, { look = 1, seed = 1 } = {}) {
  const p = { ...TIGER, ...pose };
  at(P, x, y - p.bob * s, s, look, () => {
    const L = (px, py, a, i, col) => part(P, px, py, a, () => layer(P, T.leg, col, { raw: true, depth: .8, seed: seed + i }));
    L(-110, -100, p.legs[1], 2, C.tigerDark); L(165, -100, p.legs[3], 4, C.tigerDark);
    part(P, -205, -132, p.tail, () => { layer(P, T.tail, C.tiger, { depth: 1, seed: seed + 5 }); cut(P, [[-58, -68], [-80, -74]], 9); cut(P, [[-60, -108], [-82, -102]], 9); });
    layer(P, T.body, C.tiger, { depth: 1.2, seed: seed + 6 });
    layer(P, T.belly, C.cream, { depth: .4, seed: seed + 7 });
    STRIPES.forEach(q => cut(P, q, 13));
    L(-150, -100, p.legs[0], 1, C.tiger); L(130, -100, p.legs[2], 3, C.tiger);
    [[-150, -100], [130, -100], [-205, -132]].forEach(([a, b]) => pin(P, a, b));
    part(P, 180, -150, p.head, () => {
      layer(P, T.earL, C.tiger, { depth: .7, seed: seed + 8 }); layer(P, T.earR, C.tiger, { depth: .7, seed: seed + 9 });
      if (p.jaw > 0) layer(P, T.mouth, DARK, { raw: true, depth: 0, seed: seed + 10, fiber: 0 });
      part(P, 50, 32, p.jaw * .5, () => layer(P, T.jaw.map(([a, b]) => [a - 50, b - 32]), C.cream, { raw: true, depth: .5, seed: seed + 11 }));
      layer(P, T.head, C.tiger, { depth: 1.1, seed: seed + 12 });
      layer(P, T.muzzle, C.cream, { depth: .4, seed: seed + 13 });
      HEAD_STR.forEach(q => cut(P, q, 8));
      if (p.eye > .15) { const { g } = P; g.fillStyle = C.glow; g.beginPath(); g.ellipse(78, -18, 12, 9 * p.eye, 0, 0, 6.283); g.fill(); g.fillStyle = DARK; g.beginPath(); g.ellipse(82, -18, 3, 8 * p.eye, 0, 0, 6.283); g.fill(); }
      else cut(P, [[66, -18], [90, -16]], 4);
      layer(P, [[118, -4], [140, -2], [128, 12]], DARK, { raw: true, depth: 0, seed: seed + 14, fiber: 0 });
      [[[120, 22], [165, 14]], [[120, 30], [166, 32]]].forEach(q => cut(P, q, 3));
      pin(P, 0, 0);
    });
  });
}
export const tigerRun = (t, k = 1) => { const a = Math.sin(t * 14); return { legs: [a * .55 * k, a * .4 * k, -a * .55 * k, -a * .4 * k], bob: Math.abs(Math.cos(t * 14)) * 16 * k, tail: -.35 + a * .15, head: .06 }; };
export const tigerWalk = t => { const a = Math.sin(t * 6); return { legs: [a * .3, -a * .25, -a * .3, a * .25], bob: Math.abs(Math.cos(t * 6)) * 4, tail: Math.sin(t * 2) * .15 }; };

// ── the ox thief: indigo jacket, a red headband, a bundle on his back ──
export const THIEF = { armF: .2, armB: -.2, legF: 0, legB: 0, head: 0, mouth: 0, lean: 0, eye: 1 };
const M = {
  leg: [[-16, -6], [16, -6], [14, 130], [36, 140], [36, 152], [-14, 152], [-17, 120]],
  torso: [[-42, -150], [42, -150], [48, -250], [22, -276], [-22, -276], [-48, -250]],
  arm: [[-12, -4], [12, -4], [10, 108], [-10, 108]],
};
export function thief(P, x, y, s = 1, pose = {}, { look = 1, seed = 40 } = {}) {
  const p = { ...THIEF, ...pose };
  at(P, x, y, s, look, () => {
    const { g } = P; g.translate(0, -150); g.rotate(p.lean); g.translate(0, 150);
    const limb = (px, py, a, pts, col, i, hand) => part(P, px, py, a, () => { layer(P, pts, col, { raw: true, depth: .8, seed: seed + i }); if (hand) layer(P, ell(0, 116, 13, 13, 12), C.skin, { depth: .4, seed: seed + i + 20 }); pin(P, 0, 0); });
    limb(-26, -262, p.armB, M.arm, '#283364', 1, true); limb(0, -150, p.legB, M.leg, '#4A3D30', 2);
    layer(P, ell(-58, -230, 32, 40, 14), C.bundle, { depth: 1, seed: seed + 3 }); cut(P, [[-80, -258], [-36, -262]], 5);
    limb(0, -150, p.legF, M.leg, C.pants, 4);
    layer(P, M.torso, C.jacket, { raw: true, depth: 1, seed: seed + 5 }); cut(P, [[-40, -170], [40, -170]], 5, C.red);
    part(P, 0, -276, p.head, () => {
      layer(P, ell(4, -36, 30, 34, 14), C.skin, { depth: .8, seed: seed + 6 });
      layer(P, ell(-4, -76, 10, 10, 10), '#2A2118', { depth: .4, seed: seed + 7 });
      layer(P, [[-30, -54], [34, -54], [34, -42], [-30, -42]], C.red, { raw: true, depth: .4, seed: seed + 8 });
      if (p.eye > .2) { g.fillStyle = DARK; g.beginPath(); g.ellipse(18, -36, 3.5, 4.5 * p.eye, 0, 0, 6.283); g.fill(); } else cut(P, [[12, -34], [24, -34]], 3);
      if (p.mouth > .1) { g.fillStyle = DARK; g.beginPath(); g.ellipse(22, -14, 7, 2 + 7 * p.mouth, 0, 0, 6.283); g.fill(); } else cut(P, [[14, -16], [28, -15]], 3);
      pin(P, 0, 0, 4);
    });
    limb(26, -262, p.armF, M.arm, C.jacket, 9, true);
  });
}
