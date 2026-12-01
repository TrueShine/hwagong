// ilwol motifs: the sets and characters of a royal screen of the sun, the moon and five peaks, all in flat mineral pigment inside fine dark
// lines (screen.js). The characters are original designs. Figures are jointed: each part turns at its joint. Feet at (x, y), up is negative.
import { ell, spline, at, part, pathOf } from '../../core/brush.js';
import { clamp } from '../../core/lib.js';
import { drawSample } from '../../core/sample-scene.js';
import { LINE, pig, layered, line, peaks, disc, falls, pine, hill, rock, waves } from './screen.js';

export const PALETTE = {
  night: '#16284A', sky: '#2E5A6E', day: '#5A96A8', peak: '#3FA08A', azure: '#1E4E6A', jade: '#7CC4A4', sun: '#D8301E', moon: '#F4F1E4',
  pine: '#A2402A', needle: '#1F4A2E', hill: '#4E7A3E', earth: '#B79A5A', sea: '#245488', foam: '#F2F6F4', lacquer: '#4A1410', gold: '#D8B060',
  line: '#12302A', silk: '#F2E8CE', red: '#B8321E', bear: '#4A3226', tiger: '#D88A2E', skin: '#F0D2B0',
};
const C = PALETTE;
const hex = c => c.match(/\w\w/g).map(v => parseInt(v, 16));
const mixc = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * clamp(k))).join(',')})`; };

// ── the sky and the screen's world ──
// the sky between the frame lines: night blue at the top to the sky's own blue-green; light 0..1 brightens it toward day
export function sky(P, { light = 0, y1 = 1400 } = {}) {
  const { g } = P, gr = g.createLinearGradient(0, 0, 0, y1);
  gr.addColorStop(0, mixc(C.night, '#3A6E8A', light)); gr.addColorStop(1, mixc(C.sky, '#9CCAC8', light));
  g.fillStyle = gr; g.fillRect(-2000, -2000, 5080, y1 + 2000);
}
// the whole royal screen: sky, the moon (left) and the sun (right), five peaks, two waterfalls, hills with red pines on both sides, an earth
// bank in the middle (bank: true) and the sea of scale waves. sunY / moonY: where the discs stand (they rise from behind the peaks).
export function world(P, t = 0, { sunY = 520, moonY = 520, light = 0, bank = false, sway = 0 } = {}) {
  sky(P, { light });
  disc(P, 230, moonY, 84, 'moon'); disc(P, 850, sunY, 84, 'sun');
  peaks(P, { base: 1200, top: 600 });
  falls(P, 398, 960, 1196, 30, t); falls(P, 682, 960, 1196, 30, t);
  hill(P, [[-60, 1150], [120, 1110], [300, 1190], [420, 1250]], 1420);
  hill(P, [[660, 1250], [780, 1190], [960, 1110], [1140, 1150]], 1420);
  pine(P, 92, 1290, 1.0, { dir: 1, seed: 3, sway: Math.sin(t * .8) * .02 + sway }); pine(P, 250, 1300, .62, { dir: -1, seed: 5, sway: Math.sin(t * .8 + 1) * .02 });
  pine(P, 988, 1290, 1.0, { dir: -1, seed: 4, sway: Math.sin(t * .8 + .5) * .02 + sway }); pine(P, 830, 1300, .62, { dir: 1, seed: 6, sway: Math.sin(t * .8 + 2) * .02 });
  waves(P, -60, 1140, 1250, 1960, t);
  if (bank) {   // a green knoll standing in the sea; the lower rows of waves roll over its foot
    hill(P, [[240, 1480], [300, 1340], [410, 1294], [670, 1294], [780, 1340], [840, 1480]], 1480, { top: '#8AB060', base: C.hill, earth: C.earth });
    waves(P, -60, 1140, 1250 + 4 * 46 * .9, 1960, t, { j0: 4 });
  }
}

// ── people ──
export const POSE = { armF: .2, armB: -.1, head: 0, lean: 0, eye: 1, mouth: 0, step: 0, bow: 0 };
// kind 'hwanung' (환웅: the son of heaven, a white robe with gold bands, a gold crown, red sashes in the wind), 'ungnyeo' (웅녀: a green
// jacket, a long red skirt, hair in a knot with a gold pin), 'dangun' (단군: the first king, a red robe, a gold belt and crown, a short beard).
// hold 'gift': mugwort and garlic in the front hand. bow 0..1 bends the whole figure forward from the feet.
export function person(P, x, y, s = 1, pose = {}, { kind = 'hwanung', look = 1, t = 0, hold } = {}) {
  const p = { ...POSE, ...pose }, robe = { hwanung: C.moon, ungnyeo: C.red, dangun: C.red }[kind], trim = kind === 'dangun' ? C.gold : kind === 'hwanung' ? C.gold : C.moon;
  at(P, x, y, s, look, () => {
    const { g } = P; g.rotate(p.bow * .32 + p.lean);
    const sleeve = kind === 'ungnyeo' ? '#5EA88A' : robe, cuff = kind === 'ungnyeo' ? C.moon : trim;
    const arm = (px, a, front) => part(P, px, -246, a, () => {
      pig(P, [[-17, -6], [17, -6], [30, 84], [-26, 92]], sleeve, { raw: true });
      pig(P, [[-26, 82], [30, 76], [31, 90], [-25, 98]], cuff, { raw: true, lw: 2 });
      pig(P, ell(2, 104, 10, 11, 10), C.skin, { raw: true, lw: 2 });
      if (front && hold === 'gift') gift(P, 6, 108, .8);
    });
    if (kind === 'hwanung') for (const [sx, ph, l] of [[-34, 0, 1], [-20, 1.7, .8]]) {   // the sashes stream back in the wind of heaven
      const w = k => Math.sin(t * 2.4 + ph + k * 1.3) * 8;
      pig(P, [[sx, -192], [sx - 34 * l, -150 + w(0)], [sx - 56 * l, -100 + w(1)], [sx - 74 * l, -50 + w(2)], [sx - 62 * l, -46 + w(2)], [sx - 44 * l, -102 + w(1)], [sx - 22 * l, -150 + w(0)], [sx + 10, -190]], C.red, { lw: 2 });
    }
    arm(-28, p.armB, false);
    if (kind === 'ungnyeo') {
      pig(P, [[-76, 0], [76, 0], [52, -120], [34, -200], [-34, -200], [-52, -120]], robe);
      for (let i = -2; i <= 2; i++) line(P, [[i * 8, -190], [i * 26, -6]], 1.6, { col: '#7A1A10', a: .7 });
      pig(P, [[-40, -196], [40, -196], [36, -262], [-36, -262]], '#5EA88A', { raw: true });
      line(P, [[-14, -262], [12, -216]], 6, { col: C.moon }); line(P, [[-14, -262], [12, -216]], 1.5);
      pig(P, [[10, -218], [20, -214], [18, -168], [8, -172]], '#9A2A1E', { raw: true, lw: 1.5 });   // the coat string (고름)
    } else {
      const fl = kind === 'hwanung' ? Math.sin(t * 2) * 6 : 0;
      pig(P, [[-70 - fl, 0], [-20, 4], [70 + fl, 0], [52, -140], [40, -250], [20, -268], [-20, -268], [-40, -250], [-52, -140]], robe, { raw: true });
      pig(P, [[-70 - fl, 0], [70 + fl, 0], [68 + fl, -16], [-68 - fl, -16]], trim, { raw: true, lw: 2 });
      line(P, [[-16, -264], [16, -200]], 7, { col: trim }); line(P, [[-16, -264], [16, -200]], 1.5);
      pig(P, [[-46, -196], [46, -196], [47, -180], [-47, -180]], kind === 'dangun' ? C.gold : '#5EA88A', { raw: true, lw: 2 });
      for (const fx of [-24, 24]) line(P, [[fx, -170], [fx * 1.4, -24]], 1.6, { col: kind === 'dangun' ? '#6A1A10' : '#A8A492', a: .7 });
    }
    part(P, 0, -268, p.head, () => {
      if (kind !== 'ungnyeo') pig(P, [[-22, -60], [-34, -20], [-30, 20], [-12, 30], [-6, -40]], '#1A1410', { raw: true, lw: 0 });   // hair falling behind
      pig(P, ell(4, -34, 26, 30, 14), C.skin, { raw: true, lw: 2.2 });
      if (kind === 'ungnyeo') {
        pig(P, [[-28, -34], [-24, -60], [2, -70], [28, -58], [30, -48], [4, -54], [-14, -40]], '#1A1410', { raw: true, lw: 1.5 });
        pig(P, ell(-30, -48, 16, 14, 12), '#1A1410', { raw: true, lw: 1.5 }); line(P, [[-54, -54], [-8, -46]], 3.4, { col: C.gold, smooth: false });
      } else {
        pig(P, [[-24, -40], [-20, -62], [4, -70], [28, -60], [28, -48], [0, -54]], '#1A1410', { raw: true, lw: 1.5 });
        const crown = kind === 'dangun' ? [[-22, -60], [-24, -96], [-12, -80], [0, -104], [12, -80], [24, -96], [22, -60]] : [[-20, -60], [-24, -90], [26, -90], [22, -60]];
        pig(P, crown, C.gold, { raw: true, lw: 2 });
        pig(P, ell(2, kind === 'dangun' ? -76 : -76, 5, 5, 8), kind === 'dangun' ? C.red : '#5EA88A', { raw: true, lw: 1.2 });
        if (kind === 'dangun') pig(P, [[6, -10], [26, -12], [22, 6], [12, 10]], '#1A1410', { raw: true, lw: 0 });
      }
      g.fillStyle = LINE; g.beginPath(); g.ellipse(16, -38, 3, 3.6 * p.eye + .4, 0, 0, 6.283); g.fill();
      line(P, [[8, -48], [24, -50]], 2.2, { smooth: false });
      if (p.mouth > .1) { g.fillStyle = '#5A1A10'; g.beginPath(); g.ellipse(20, -14, 5, 1.4 + 5 * p.mouth, 0, 0, 6.283); g.fill(); } else line(P, [[14, -15], [24, -14]], 2, { smooth: false });
    });
    arm(28, p.armF, true);
  });
}
// mugwort and garlic (쑥과 마늘): a sprig of jagged grey-green leaves and three garlic bulbs, held or set down
export function gift(P, x, y, s = 1) {
  const { g } = P; g.save(); g.translate(x, y); g.scale(s, s);
  for (const [a, l] of [[-1.9, 70], [-1.45, 84], [-1.1, 66]]) {
    const ex = Math.cos(a) * l, ey = Math.sin(a) * l; line(P, [[0, 0], [ex, ey]], 3, { col: '#3E6A3A', smooth: false });
    for (let k = 1; k <= 3; k++) { const u = k / 3.4, cx = ex * u, cy = ey * u; for (const sd of [-1, 1]) pig(P, [[cx, cy], [cx + sd * 18, cy - 6], [cx + sd * 12, cy + 2], [cx + sd * 22, cy + 6], [cx, cy + 6]], '#8AAE88', { raw: true, lw: 1.4, line: '#2E4A2A' }); }
  }
  for (const [dx, dy] of [[-16, 10], [12, 12], [-2, 22]]) { pig(P, [[dx, dy - 22], [dx + 16, dy], [dx + 10, dy + 14], [dx - 10, dy + 14], [dx - 16, dy]], '#F2EEE2', { lw: 1.8 }); line(P, [[dx, dy - 18], [dx + 2, dy + 12]], 1.2, { col: '#A89A8A' }); }
  g.restore();
}
// the bear, upright like a person: sit 0..1 settles it on its haunches, arms at the shoulders (together in front: a prayer), bow from the feet
export function bear(P, x, y, s = 1, { sit = 0, head = 0, armF = -.5, armB = -.4, step = 0, bow = 0, eye = 1 } = {}, { look = 1 } = {}) {
  const col = C.bear, out = '#1A0E08';
  at(P, x, y, s, look, () => {
    const { g } = P; g.rotate(bow * .38);
    if (sit < .5) for (const [lx, a] of [[-26, step * .4], [26, -step * .4]]) part(P, lx, -76, a, () => pig(P, [[-22, 0], [22, 0], [26, 76], [-26, 76]], col, { line: out, raw: true }));
    g.translate(0, sit * 50);
    const arm = (px, a) => part(P, px, -226, a, () => { pig(P, [[-17, 0], [17, 0], [18, 92], [-18, 92]], col, { line: out }); pig(P, ell(0, 96, 18, 13, 10), '#2A1A12', { raw: true, line: out }); });
    arm(-40, armB);
    pig(P, [[-72, -60], [-82, -160], [-58, -244], [0, -276], [58, -244], [82, -160], [72, -60], [0, -30]], col, { line: out });
    pig(P, ell(12, -146, 38, 62, 14), '#6A4A34', { raw: true, lw: 0 });
    if (sit >= .5) { pig(P, ell(30, -62, 58, 36, 14), col, { raw: true, line: out }); pig(P, ell(84, -32, 26, 14, 10), '#2A1A12', { raw: true, line: out }); }
    part(P, 0, -262, head, () => {
      for (const ex of [-30, 30]) pig(P, ell(ex, -76, 17, 16, 12), col, { raw: true, line: out });
      pig(P, ell(6, -40, 52, 44, 16), col, { raw: true, line: out });
      pig(P, ell(40, -28, 22, 16, 12), '#8A6A4A', { raw: true, line: out });
      pig(P, ell(58, -34, 7, 5, 8), '#0E0806', { raw: true, lw: 0 });
      g.fillStyle = '#0E0806'; g.beginPath(); g.ellipse(22, -52, 4, 4.5 * eye + .3, 0, 0, 6.283); g.fill();
    });
    arm(40, armF);
  });
}
// the tiger, side on (facing right): crouch 0..1 low to the ground, leap 0..1 stretched in the air, step swings the legs, tail curls up
export function tiger(P, x, y, s = 1, { crouch = 0, leap = 0, head = 0, step = 0, mouth = 0, eye = 1 } = {}, { look = 1, t = 0 } = {}) {
  const col = C.tiger, out = '#2A1408';
  at(P, x, y, s, look, () => {
    const { g } = P; g.translate(0, crouch * 34); g.rotate(-leap * .22);
    const leg = (lx, a, front) => part(P, lx, -96, a, () => { const h = 88 - crouch * 30; pig(P, [[-15, -6], [15, -6], [11, h], [-11, h]], col, { raw: true, line: out }); pig(P, ell(front ? 6 : 2, h + 2, 17, 10, 10), col, { raw: true, line: out }); });
    leg(-110, step * .5 + leap * .9, false); leg(96, -step * .5 - leap * 1.1, true);
    const tail = [[-150, -110], [-196, -130], [-214, -186 + Math.sin(t * 2) * 8], [-196, -230 + Math.sin(t * 2 + 1) * 10], [-170, -236]];
    line(P, tail, 17, { col: out }); line(P, tail, 12, { col });
    const body = [[-152, -92], [-128, -150], [0, -164], [112, -152], [156, -112], [134, -70], [0, -62], [-130, -70]], bp = pathOf(spline(body, true, 8));
    pig(P, body, col, { line: out });
    g.save(); g.clip(bp); for (let k = 0; k < 8; k++) { const sx = -130 + k * 34; line(P, [[sx, -168], [sx + 12, -128], [sx - 2, -94]], 9, { col: '#2A1A0A' }); } g.restore();
    pig(P, ell(0, -68, 104, 12, 14), '#F4EAD0', { raw: true, lw: 0 });
    leg(-80, -step * .5 + leap * .7, false); leg(124, step * .5 - leap * 1.2, true);
    part(P, 140, -128, head, () => {
      for (const ex of [14, 56]) pig(P, ell(ex, -44, 15, 15, 10), col, { raw: true, line: out });
      pig(P, [[-4, -24], [-14, 8], [6, 30], [-2, 10]], '#F4EAD0', { raw: true, line: out });
      pig(P, ell(40, -6, 54, 46, 16), col, { raw: true, line: out });
      pig(P, ell(70, 10, 28, 19, 12), '#F4EAD0', { raw: true, line: out });
      for (const [a, b] of [[[22, -44], [30, -26]], [[40, -48], [42, -30]], [[4, -12], [20, -8]]]) line(P, [a, b], 5, { col: '#2A1A0A', smooth: false });
      pig(P, ell(92, 2, 7, 5, 8), '#2A1A0A', { raw: true, lw: 0 });
      g.fillStyle = '#2A1A0A'; g.beginPath(); g.ellipse(48, -14, 4, 4.4 * eye + .3, 0, 0, 6.283); g.fill();
      if (mouth > .1) pig(P, [[60, 22], [94, 20], [86, 22 + mouth * 18], [66, 24 + mouth * 14]], '#7A1A10', { raw: true, lw: 1.5, line: out });
    });
  });
}

// ── places ──
// the cave: a blue-green rock mound with a dark mouth. inside() draws what sits in the dark (in the same coordinates as the cave's
// caller), dark 0..1 how deep the dark is over it; light 0..1 lets dawn into the mouth.
export function cave(P, x, y, s = 1, { inside, dark = .8, light = 0 } = {}) {
  const { g } = P, mound = [[-310, 0], [-292, -150], [-210, -300], [-70, -362], [80, -352], [224, -282], [296, -150], [310, 0]];
  const mouth = (Q => Q.map(([a, b]) => [x + a * s, y + b * s]))([[-150, 4], [-142, -140], [-84, -224], [0, -240], [84, -224], [142, -140], [150, 4]]);
  rock(P, mound.map(([a, b]) => [x + a * s, y + b * s]), { seed: 8 });
  const mp = pathOf(spline(mouth, true, 8));
  g.save(); g.clip(mp);
  const gr = g.createLinearGradient(0, y - 240 * s, 0, y); gr.addColorStop(0, '#05080A'); gr.addColorStop(1, mixc('#121A16', '#8A7A50', light)); g.fillStyle = gr; g.fill(mp);
  if (inside) inside();
  g.fillStyle = `rgba(4,8,10,${dark * (1 - light * .7)})`; g.fill(mp);
  g.restore();
  g.save(); g.lineWidth = 4 * s; g.strokeStyle = LINE; g.stroke(mp); g.restore();
  line(P, [[x - 160 * s, y + 6 * s], [x + 160 * s, y + 6 * s]], 3);
}

// the shared sample scene (core/sample-scene.js) in mineral pigment on silk, for comparing styles side by side
export function sample(P) {
  const { g } = P;
  drawSample(P, {
    sky: () => { sky(P); disc(P, 230, 420, 70, 'sun'); },
    moon: S => pig(P, S, C.moon, { raw: true, line: '#9A968A' }),
    mountain: () => peaks(P, { base: 1250, top: 760, s: .9 }),
    hill: S => layered(P, S, ['#6E9A4E', C.hill], 1120, 1380, { raw: true }),
    ground: S => { layered(P, S, ['#C8AE70', C.earth], 1350, 1500, { raw: true }); waves(P, -60, 1140, 1480, 1960, 0, { r: 40 }); },
    house: (pt, S) => pig(P, S, { wall: '#EEE2C4', door: '#7A3A22', win: '#F2C45A', roof: '#C9A050' }[pt], { raw: true }),
    gotgam: (x, y) => pig(P, ell(x, y, 15, 17, 12), '#E8701E', { raw: true, lw: 1.5 }),
    tiger: (S, role) => pig(P, S, { body: C.tiger, legBack: '#B86E22', belly: '#F4EAD0' }[role], { raw: true, line: '#2A1408' }),
    tail: S => pig(P, S, C.tiger, { raw: true, line: '#2A1408' }),
    stripe: (pts, w) => line(P, pts, w * .8, { col: '#2A1A0A' }),
    dot: ([x, y], r) => { g.fillStyle = '#2A1A0A'; g.beginPath(); g.ellipse(x, y, r * .8, r * .65, 0, 0, 6.283); g.fill(); },
  });
  pine(P, 1000, 1360, .55, { dir: -1, seed: 9 });
}
