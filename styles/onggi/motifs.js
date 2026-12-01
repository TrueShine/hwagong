// onggi motifs: jars on a jangdokdae (장독대, the stone stand for crocks in a yard) with pictures wiped into their glaze by a finger
// (glaze.js). All pictures and characters are original designs. Pictures are drawn in a figure's own units, feet (or base) at (0, 0), up
// negative; place() puts them on a jar's surface at (u0, y0), scale s, facing look (1 right, -1 left), so they curve round the jar with it.
import { ell } from '../../core/brush.js';
import { mulberry, clamp, lerp } from '../../core/lib.js';
import { drawSample, MOON, ROOF_STRAW } from '../../core/sample-scene.js';
import { GLAZE, DEEP, CLAY, CLAY_HI, ASH, SHEEN, BARE, finger, dab, drawOn, makeJar, view, jar, reglaze, surfClip, flatGlaze, flatLight } from './glaze.js';

export const PALETTE = {
  glaze: GLAZE, deep: DEEP, clay: CLAY, clayHi: CLAY_HI, ash: ASH, sheen: SHEEN, bare: BARE,
  wall: '#3B2A1E', stone: '#5A4836', dusk: '#2A1F1A', text: '#F4DEC2',
};
const C = PALETTE;
const place = (u0, y0, s, look = 1) => pts => pts.map(([x, y]) => [u0 + x * s * look, y0 + y * s]);
const arc = (cx, cy, rx, ry, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });

// ── pictures ──
// the magic millstone (맷돌): two stone discs, the upper one turned by a wooden handle (turn: the handle's angle round the stone), a spout
// on the lower stone where what it grinds comes out (right side). Returns where the spout is, on the surface.
export function millstone(P, V, u0, y0, s = 1, { turn = .6, look = 1, w = 8 } = {}) {
  const at = place(u0, y0, s, look), W = w * s;
  finger(P, V, at(ell(0, -78, 60, 13, 16)), W, { seed: 11, closed: true });                          // the upper stone's top
  finger(P, V, at([[-60, -78], [-60, -44], ...arc(0, -44, 60, 13, Math.PI, 0, 10).slice(1), [60, -78]]), W, { seed: 12, smooth: false });
  finger(P, V, at([[-72, -38], [-72, -6], ...arc(0, -6, 72, 15, Math.PI, 0, 10).slice(1), [72, -38]]), W, { seed: 13, smooth: false });   // the lower stone
  finger(P, V, at(arc(0, -38, 72, 14, Math.PI, Math.PI * 2, 10)), W * .8, { seed: 14 });
  finger(P, V, at([[70, -22], [100, -18], [96, -6]]), W * .8, { seed: 15, smooth: false });            // the spout
  const hx = Math.sin(turn) * 54, hy = -78 + Math.cos(turn) * 11;
  finger(P, V, at([[hx, hy], [hx + 6, hy - 30], [hx + 4, hy - 56]]), W * 1.1, { seed: 16 });            // the handle
  dab(P, V, ...at([[0, -78]])[0], 6 * s);
  return at([[100, -14]])[0];
}
// a stream of grains (rice, salt) pressed in with a fingertip, running from a to b along an arc that rises by `drop` (negative: up); t moves them
export function stream(P, V, a, b, t, { n = 9, drop = -30, speed = 1.2, r = 4, light = false, a: al = 1 } = {}) {
  for (let i = 0; i < n; i++) {
    const p = (i / n + t * speed) % 1, u = a[0] + (b[0] - a[0]) * p, y = a[1] + (b[1] - a[1]) * p + drop * Math.sin(Math.PI * p);
    dab(P, V, u, y, r * (.75 + .25 * Math.sin(i * 2.1)), { light, a: al * Math.min(1, p * 6, (1 - p) * 6) });
  }
}
// a heap of grains (k 0..1 how high): a mound line and dabs inside it
export function heap(P, V, u0, y0, s, k, { light = false, seed = 5, wide = 70 } = {}) {
  if (k <= 0) return;
  const hh = 60 * k, at = place(u0, y0, s), R = mulberry(seed), n = Math.round(30 * k), hw = wide * (.5 + .5 * k);
  finger(P, V, at([[-hw, 0], [-wide * .45 * k - 6, -hh * .7], [0, -hh], [wide * .45 * k + 6, -hh * .7], [hw, 0]]), 7 * s, { seed });
  for (let i = 0; i < n; i++) { const yy = -R() * hh * .85, half = hw * (1 - Math.abs(yy) / (hh + 1)) * .85; dab(P, V, ...at([[(R() * 2 - 1) * half, yy - 4]])[0], 4.2 * s, { light }); }
}
// the thief (도둑): a bare head with a knotted headband; pose: lean, step, armF / armB (angles from straight down, + forward), mouth 0..1,
// carry (the millstone on his back), eye; look 1 right / -1 left
export const POSE = { lean: 0, step: 0, armF: .2, armB: -.2, mouth: 0, carry: 0, eye: 1 };
export function thief(P, V, u0, y0, s = 1, pose = {}, { look = 1, w = 9 } = {}) {
  const p = { ...POSE, ...pose }, at = place(u0, y0, s, look), W = w * s;
  const hip = [p.lean * 20, -82], neck = [p.lean * 62, -148], head = [p.lean * 72 + 4, -178], sh = [neck[0] + p.lean * 6, neck[1] + 10];
  const leg = a => { const knee = [hip[0] + Math.sin(a) * 40, hip[1] + Math.cos(a) * 40]; return [hip, knee, [knee[0] + Math.sin(a * .3) * 40 + 8, 0]]; };
  const arm = a => { const el = [sh[0] + Math.sin(a) * 34, sh[1] + Math.cos(a) * 34]; return [sh, el, [el[0] + Math.sin(a + .45) * 30, el[1] + Math.cos(a + .45) * 30]]; };
  if (p.carry > 0) millstone(P, V, ...at([[neck[0] - 40, neck[1] + 50]])[0], s * .42, { turn: .6, look, w: 13 });
  finger(P, V, at(arm(p.armB)), W * .9, { seed: 21 });
  finger(P, V, at(leg(-p.step * .7)), W, { seed: 22 }); finger(P, V, at(leg(p.step * .7)), W, { seed: 23 });
  finger(P, V, at([[neck[0] - 14, neck[1] + 4], [neck[0] + 14, neck[1] + 4], [hip[0] + 20, hip[1] + 2], [hip[0] - 20, hip[1] + 2]]), W * .85, { seed: 24, closed: true, smooth: false });   // the jacket
  finger(P, V, at([[hip[0] - 18, hip[1] - 12], [hip[0] + 18, hip[1] - 12]]), W * .5, { seed: 30 });                // its sash
  finger(P, V, at(ell(head[0], head[1], 21, 23, 12)), W * .8, { seed: 25, closed: true });                      // the head
  finger(P, V, at([[head[0] - 18, head[1] - 8], [head[0] + 4, head[1] - 12], [head[0] + 20, head[1] - 8]]), W * .55, { seed: 26 });   // the headband
  finger(P, V, at([[head[0] - 18, head[1] - 8], [head[0] - 36, head[1] - 2]]), W * .5, { seed: 27 }); finger(P, V, at([[head[0] - 18, head[1] - 8], [head[0] - 34, head[1] - 18]]), W * .5, { seed: 28 });
  finger(P, V, at(arm(p.armF)), W * .9, { seed: 29 });
  if (p.eye > .2) dab(P, V, ...at([[head[0] + 9, head[1] - 2]])[0], 3.4 * s);
  if (p.mouth > .15) dab(P, V, ...at([[head[0] + 13, head[1] + 10]])[0], (2.4 + 3.4 * p.mouth) * s, { light: true });
}
// a boat with a battened sail (돛) set aft of the mast, clear of the deck; the waterline at y 0, bow to the right; tilt rocks it about its middle
export function boat(P, V, u0, y0, s = 1, { tilt = 0, sail = 1, look = 1, w = 8 } = {}) {
  const c = Math.cos(tilt), sn = Math.sin(tilt), at = pts => place(u0, y0, s, look)(pts.map(([x, y]) => [x * c - y * sn, x * sn + y * c])), W = w * s;
  finger(P, V, at([[-150, -40], [-118, 6], [-40, 18], [64, 18], [124, 6], [156, -44]]), W * 1.1, { seed: 31 });   // the hull
  finger(P, V, at([[-150, -40], [-40, -30], [60, -30], [156, -44]]), W * .8, { seed: 32 });                       // the gunwale
  finger(P, V, at([[6, -32], [8, -120], [10, -214]]), W * .9, { seed: 33 });                                      // the mast
  if (sail > 0) {
    finger(P, V, at([[-2, -208], [-98, -198], [-104, -112], [-4, -106]]), W * .8, { seed: 34, closed: true, smooth: false });
    for (let i = 1; i <= 2; i++) finger(P, V, at([[-2, -208 + i * 34], [-100, -198 + i * 29]]), W * .5, { seed: 35 + i, smooth: false });
  }
}
// waves: a finger drawn along the water, swelling and falling (rows of them); phase moves them
export const waveY = (u, y, { amp = 9, len = 70, phase = 0 } = {}) => y + Math.sin(u / len * 6.283 + phase) * amp;
export function waves(P, V, u0, u1, y, { amp = 9, len = 70, phase = 0, w = 7, rows = 2, seed = 40 } = {}) {
  for (let r = 0; r < rows; r++) {
    const pts = []; for (let u = u0; u <= u1; u += 10) pts.push([u, y + r * 26 + Math.sin((u - r * 30) / len * 6.283 + phase) * amp * (1 - r * .3)]);
    finger(P, V, pts, w * (1 - r * .25), { seed: seed + r });
  }
}
// the orchid (난초), the onggi painter's own motif: long leaves swept up in one go from the root, two small flowers
export function orchid(P, V, u0, y0, s = 1, { look = 1, w = 9, flowers = true } = {}) {
  const at = place(u0, y0, s, look), W = w * s;
  [[[0, 0], [30, -62], [110, -112], [230, -122]], [[0, 0], [-12, -72], [12, -146], [84, -176]], [[0, 0], [52, -24], [150, -30], [250, -4]], [[0, 0], [-40, -40], [-96, -56]], [[0, 0], [8, -50], [-22, -96]]]
    .forEach((p, i) => finger(P, V, at(p), W * (1 - i * .1), { seed: 50 + i }));
  if (flowers) for (const [x, y, a] of [[108, -72, -.5], [146, -50, .2]]) {
    for (let k = 0; k < 3; k++) { const b = a + (k - 1) * .75 - 1.4; finger(P, V, at([[x, y], [x + Math.cos(b) * 26, y + Math.sin(b) * 26]]), W * .5, { seed: 60 + k }); }
    dab(P, V, ...at([[x, y]])[0], 3.4 * s);
  }
}
// a tuft of grass or water weed: quick strokes fanned from one root; sway bends their tips
export function grass(P, V, u0, y0, s = 1, { n = 5, sway = 0, w = 6, h = 70, seed = 70 } = {}) {
  const at = place(u0, y0, s), R = mulberry(seed);
  for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 1.3 + (R() - .5) * .2, l = h * (.6 + R() * .5); finger(P, V, at([[i * 4 - n * 2, 0], [Math.sin(a) * l * .5 + sway * .4, -l * .55], [Math.sin(a) * l + sway, -l]]), w * s, { seed: seed + i }); }
}
// a fish: a body loop, a forked tail, a fingertip eye
export function fish(P, V, u0, y0, s = 1, { look = 1, w = 6, flick = 0 } = {}) {
  const at = place(u0, y0, s, look);
  finger(P, V, at([[-40, 0], [-8, -17], [30, -10], [46, 0], [30, 10], [-8, 17]]), w * s, { seed: 80, closed: true });
  finger(P, V, at([[-40, 0], [-64, -16 + flick * 6]]), w * s, { seed: 81 }); finger(P, V, at([[-40, 0], [-64, 16 + flick * 6]]), w * s, { seed: 82 });
  dab(P, V, ...at([[28, -3]])[0], 2.8 * s);
}

// ── the yard: dusk sky, a wall of mud and stones under a tiled top, two stone steps (the jangdokdae). World units, 1080 × 1920 design frame.
export function yard(P) {
  const { g } = P, R = mulberry(88);
  const sky = g.createLinearGradient(0, -400, 0, 320); sky.addColorStop(0, '#120E0C'); sky.addColorStop(1, '#3A2A20');
  g.fillStyle = sky; g.fillRect(-900, -900, 2900, 1240);
  const wl = g.createLinearGradient(0, 300, 0, 1040); wl.addColorStop(0, '#221812'); wl.addColorStop(1, C.wall);
  g.fillStyle = wl; g.fillRect(-900, 300, 2900, 760);
  for (let y = 336; y < 1000; y += 40) for (let x = -420 + R() * 60; x < 1500; x += 50 + R() * 50) {
    const rx = 16 + R() * 24, ry = 11 + R() * 9, cy = y + (R() - .5) * 14;
    g.fillStyle = R() < .5 ? '#34261B' : '#2C2017'; g.beginPath(); g.ellipse(x, cy, rx, ry, (R() - .5) * .3, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(150,110,70,.1)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, cy, rx, ry, 0, Math.PI * 1.1, Math.PI * 1.7); g.stroke();
  }
  g.fillStyle = '#17110D'; g.fillRect(-900, 262, 2900, 48);
  for (let x = -900; x < 2000; x += 36) { g.beginPath(); g.arc(x + 18, 310, 16, 0, Math.PI); g.fill(); }
  const step = (y0, y1, y2, seed) => {   // a stone step: flat stones on top (y0..y1), the front face (y1..y2)
    const Q = mulberry(seed); g.fillStyle = '#2C2219'; g.fillRect(-900, y1, 2900, y2 - y1);
    for (let x = -500; x < 1600; x += 90 + Q() * 30) { g.fillStyle = Q() < .5 ? '#3C3024' : '#33281E'; g.beginPath(); g.roundRect(x, y1 + 4 + Q() * 4, 84 + Q() * 30, y2 - y1 - 10, 10); g.fill(); }
    g.fillStyle = C.stone; g.fillRect(-900, y0, 2900, y1 - y0);
    for (let x = -500; x < 1600; x += 110 + Q() * 40) { g.fillStyle = Q() < .5 ? '#655140' : '#4E3E2E'; g.beginPath(); g.ellipse(x, (y0 + y1) / 2, 60 + Q() * 20, (y1 - y0) * .42, 0, 0, 6.283); g.fill(); }
    g.fillStyle = 'rgba(255,220,170,.08)'; g.fillRect(-900, y0, 2900, 3);
  };
  const gr = g.createLinearGradient(0, 1088, 0, 2400); gr.addColorStop(0, '#2A2018'); gr.addColorStop(1, '#0C0806');
  g.fillStyle = gr; g.fillRect(-900, 1040, 2900, 1760);   // the ground runs on under the back step: no seam of two edges at one height
  step(985, 1036, 1088, 91);
  step(1305, 1362, 1428, 92);
}
// a soft dark edge round the finished frame (screen space): the dusk closing in
export function dusk(P) {
  const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const v = g.createRadialGradient(W * .4, H * .42, Math.min(W, H) * .3, W * .5, H * .5, Math.max(W, H) * .78);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.restore();
}

// ── the four jars of the film and what is wiped into each ──
export const JARS = {
  A: makeJar({ x: 300, base: 1340, h: 470, R: 195, prof: 'round', seed: 3 }),
  B: makeJar({ x: 760, base: 1020, h: 600, R: 125, prof: 'tall', seed: 5 }),
  C: makeJar({ x: 740, base: 1340, h: 460, R: 215, prof: 'wide', seed: 9 }),
  D: makeJar({ x: 300, base: 1020, h: 420, R: 150, prof: 'squat', lid: true, seed: 13 }),
};
// the state of every picture: rot how far each jar has turned; a: the millstone jar (draw, turn of the handle, rice heap 0..1, flow of rice);
// b: the escape (draw1 the run, draw2 the boat, run, ubt where the boat is round the jar, arm raised, talk, salt); c: the sinking (draw, salt,
// sink px, panic, mouth, seabed, grind)
export const STATE = {
  rot: { A: 0, B: 0, C: 0, D: .2 }, t: 0,
  a: { draw: 1, turn: .6, rice: 0, flow: 0 }, b: { draw1: 1, draw2: 1, run: 0, ubt: 60, arm: 0, talk: 0, salt: 0 },
  c: { draw: 1, salt: 0, sink: 0, panic: 0, mouth: 0, seabed: 0, grind: 0 },
};
function jarA(P, V, a, t) {
  drawOn(P, a.draw, () => {
    const spout = millstone(P, V, -40, 1150, 1.3, { turn: a.turn, w: 8.5 });
    orchid(P, V, -222, 1286, .8); grass(P, V, 205, 1284, .9, { seed: 71 });
    if (a.flow > 0) stream(P, V, spout, [158, 1214], t, { n: 8, drop: -26, r: 4.6, a: a.flow });
    heap(P, V, 160, 1224, 1.15, a.rice, { seed: 6 });
  }, { n: 25 });
}
function jarB(P, V, b, t) {
  drawOn(P, b.draw1, () => {
    finger(P, V, [[-300, 752], [-200, 758], [-110, 754], [-40, 764]], 7, { seed: 90 });                    // the shore
    grass(P, V, -250, 752, .55, { seed: 73 });
    thief(P, V, -150, 756, .78, { lean: .25, step: Math.sin(t * 11) * .9 * b.run, armF: .9, armB: -.7, carry: 1 });
  }, { n: 24 });
  drawOn(P, b.draw2, () => {
    waves(P, V, -30, 470, 786, { amp: 7, len: 70, phase: t * 2.2, w: 7 });
    const u = b.ubt;
    boat(P, V, u, 790, .65, { tilt: Math.sin(t * 2.1) * .04 });
    const sp = millstone(P, V, u - 44, 770, .39, { turn: t * 5 * b.salt, w: 11 });
    thief(P, V, u + 58, 770, .55, { armF: lerp(.4, 2.6 + Math.sin(t * 6) * .2, b.arm), armB: -.3, mouth: b.talk }, { look: -1 });
    if (b.salt > 0) stream(P, V, sp, [u + 14, 796], t, { n: 5, drop: -16, r: 3.6, light: true, a: b.salt });
  }, { n: 26 });
}
export const SEA = { wl: 1090, floor: 1196, bed: 1292 };   // jar C: the waterline, the bottom of the water glazed over, the sea floor
function jarC(P, V, c, t) {
  const { wl, floor, bed } = SEA, ph = t * 1.8, sink = c.sink, rock = Math.sin(t * 1.7) * .03 + clamp(sink / 80) * .1, { g } = P;
  g.save(); surfClip(P, V, [[-420, 700], [420, 700], [420, floor], [-420, floor]]);   // whatever sinks lower than the water is gone
  drawOn(P, c.draw, () => {
    const at = place(0, wl + 4 + sink, .85), ct = Math.cos(rock), st = Math.sin(rock), deck = ([x, y]) => at([[x * ct - y * st, x * st + y * ct]])[0];
    boat(P, V, 0, wl + 4 + sink, .85, { tilt: rock });
    heap(P, V, ...deck([-44, -32]), .9, c.salt, { light: true, seed: 8, wide: 120 });
    millstone(P, V, ...deck([-44, -34]), .48, { turn: t * 6 * clamp(c.salt * 3), w: 12 });
    const pan = c.panic, wav = Math.sin(t * 15);
    thief(P, V, ...deck([96, -32]), .7, { lean: -.08 * pan, armF: lerp(.5, 2.5 + wav * .4, pan), armB: lerp(-.4, -2.5 + wav * .4, pan), mouth: c.mouth, step: .2 * pan }, { look: -1 });
    if (c.salt > .15) stream(P, V, deck([-140, -40 - 50 * c.salt]), [-210, wl + 30], t, { n: 6, drop: -20, r: 3.4, light: true, a: clamp((c.salt - .15) * 4) * (1 - clamp(sink / 60)) });
  }, { n: 24 });
  g.restore();
  // the sea: the jar glazed over again below the waterline (it swallows what sinks), the sea floor under it, the waves on top
  const top = []; for (let u = -420; u <= 420; u += 12) top.push([u, waveY(u, wl, { amp: 8, len: 80, phase: ph })]);
  reglaze(P, V, [...top, [420, floor], [-420, floor]]);
  drawOn(P, c.seabed, () => {
    finger(P, V, [[-340, bed], [-200, bed - 8], [-60, bed + 4], [80, bed - 6], [220, bed + 2], [340, bed - 6]], 7, { seed: 95 });
    grass(P, V, -190, bed - 4, 1.05, { sway: Math.sin(t * 1.4) * 10, seed: 75, h: 90 }); grass(P, V, 180, bed - 2, .95, { sway: Math.sin(t * 1.4 + 1) * 10, seed: 77, h: 80 });
    const sp = millstone(P, V, -10, bed, .85, { turn: t * 4 * clamp(c.grind * 2), w: 9.5 });
    for (let i = 0; i < 7 && c.grind > 0; i++) { const p = (i / 7 + t * .35) % 1; dab(P, V, sp[0] + 16 + p * 90 + Math.sin(p * 9 + i) * 8, sp[1] - p * 100, 4 * (1 - p * .5), { light: true, a: clamp(c.grind * 3) * Math.min(1, p * 5, (1 - p) * 4) }); }
    fish(P, V, -150 + Math.sin(t * .6) * 30, bed - 74, 1, { flick: Math.sin(t * 6) });
  }, { n: 22 });
  drawOn(P, c.draw, () => { waves(P, V, -420, 420, wl, { amp: 8, len: 80, phase: ph, w: 7.5, rows: 1, seed: 44 }); waves(P, V, -420, 420, wl + 30, { amp: 6, len: 60, phase: ph * 1.3, w: 5.5, rows: 1, seed: 46 }); }, { n: 2 });
}
function jarD(P, V) { orchid(P, V, -70, 870, .82); grass(P, V, 110, 874, .7, { seed: 79 }); orchid(P, V, 230, 880, .6, { look: -1, flowers: false }); }
// the whole jangdokdae in world units: the yard, the back row (D, B), then the front row (A, C) in front of them
export function jangdokdae(P, st = {}) {
  const s = { ...STATE, ...st, rot: { ...STATE.rot, ...st.rot } }, t = s.t;
  yard(P);
  jar(P, view(JARS.D, s.rot.D), V => jarD(P, V));
  jar(P, view(JARS.B, s.rot.B), V => jarB(P, V, { ...STATE.b, ...s.b }, t));
  jar(P, view(JARS.A, s.rot.A), V => jarA(P, V, { ...STATE.a, ...s.a }, t));
  jar(P, view(JARS.C, s.rot.C), V => jarC(P, V, { ...STATE.c, ...s.c }, t));
}

// the shared sample scene (core/sample-scene.js) wiped into a flat glazed surface, for comparing styles side by side
export function sample(P) {
  const { g } = P, fill = (S, col, a) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); S.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); g.globalAlpha = 1; };
  const loop = S => [...S, S[0], S[1]];
  flatGlaze(P);
  drawSample(P, {
    sky: () => {},
    moon: S => { fill(S, '#6A3A1C', .45); finger(P, null, loop(S), 24, { seed: 3, smooth: false }); finger(P, null, Array.from({ length: 11 }, (_, k) => [MOON.x + Math.cos(k * .55) * (96 - k * 6.5), MOON.y + Math.sin(k * .55) * (96 - k * 6.5)]), 16, { seed: 4 }); },
    mountain: (S, ridge) => { fill(S, DEEP, .3); finger(P, null, ridge, 28, { seed: 5 }); finger(P, null, ridge.map(([x, y]) => [x, y + 46]).slice(1, -1), 13, { seed: 6 }); },
    hill: (S, ridge) => { fill(S, DEEP, .35); finger(P, null, ridge, 22, { seed: 7 }); },
    ground: () => finger(P, null, [[-40, 1392], [300, 1380], [700, 1398], [1120, 1384]], 16, { seed: 8 }),
    house: (part, S) => {
      if (part === 'wall') fill(S, '#5E3420', .5);
      if (part === 'roof') { fill(S, '#6E3E20', .55); finger(P, null, loop(S), 20, { seed: 9, smooth: false }); ROOF_STRAW.forEach((p, i) => finger(P, null, p, 9, { seed: 20 + i })); }
      else finger(P, null, loop(S), part === 'win' ? 11 : 15, { seed: part.length + 10, smooth: false });
    },
    gotgam: (x, y) => dab(P, null, x, y, 13, { light: true }),
    tiger: (S, role) => { if (role === 'belly') { fill(S, '#A06A3A', .45); return; } fill(S, role === 'legBack' ? '#4A2614' : '#6E3C1E', .8); finger(P, null, loop(S), role === 'legBack' ? 12 : 16, { seed: S.length, smooth: false }); },
    tail: S => { fill(S, '#6E3C1E', .8); finger(P, null, loop(S), 12, { seed: 31, smooth: false }); },
    stripe: (p, w) => finger(P, null, p, w * 1.1, { seed: (33 + p[0][0]) | 0 }),
    dot: ([x, y], r) => dab(P, null, x, y, r, { light: true }),
  });
  orchid(P, null, 250, 1860, 2.2);
  flatLight(P);
}
