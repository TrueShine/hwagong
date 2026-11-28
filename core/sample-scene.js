// sample-scene.js — one fixed scene for trying out a new style: a moonlit night, a thatched hut with dried persimmons (곶감) under the eaves,
// a crouching tiger in front (「호랑이와 곶감」). Every style sample in docs/spike-v06 was drawn from it, so new styles can be compared side by side.
// Geometry is for a 1080x1920 frame. A style draws it by giving the pieces its own fill/line functions:
//   drawSample(P, st) with st = { sky(), moon(pts), mountain(S, ridge), hill(S, ridge), ground(S), house(part, S), gotgam(x, y),
//                                 tiger(S, role), tail(S), stripe(pts, w), dot([x, y], r, role) }
//   roles: body, legBack, belly. part: wall, door, win, roof. Missing functions fall back to plain fills, so a style can start from one.
import { spline, strokePoly, ell } from './brush.js';

const TX = P => P.map(([x, y]) => [x - 50, y]);
const resample = (pts, step = 12) => pts.flatMap((a, i) => {
  const b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
  return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
});
export const G = {
  mtn: { s: true, pts: [[-60, 1090], [110, 910], [250, 990], [420, 830], [600, 970], [770, 880], [950, 1010], [1140, 910], [1140, 1380], [-60, 1380]] },
  hill: { s: true, pts: [[-60, 1240], [150, 1120], [330, 1180], [520, 1160], [640, 1250], [640, 1380], [-60, 1380]] },
  ground: { s: false, pts: [[-60, 1370], [1140, 1350], [1140, 1960], [-60, 1960]] },
  roof: { s: true, pts: [[540, 1195], [610, 1080], [790, 1020], [960, 1060], [1065, 1175], [1040, 1210], [560, 1215]] },
  wall: { s: false, pts: [[595, 1205], [1005, 1205], [1005, 1395], [595, 1395]] },
  door: { s: false, pts: [[645, 1250], [745, 1250], [745, 1395], [645, 1395]] },
  win: { s: false, pts: [[815, 1245], [945, 1245], [945, 1325], [815, 1325]] },
  body: { s: true, pts: TX([[150, 1300], [230, 1250], [360, 1238], [450, 1258], [505, 1300], [492, 1362], [420, 1384], [300, 1388], [190, 1382], [140, 1350]]) },
  belly: { s: true, pts: TX([[200, 1362], [320, 1352], [460, 1352], [482, 1372], [420, 1386], [300, 1390], [195, 1384]]) },
  head: { s: true, pts: TX(ell(548, 1290, 72, 62, 12)) },
  muzzle: { s: true, pts: TX(ell(592, 1312, 30, 22, 10)) },
  earL: { s: true, pts: TX([[505, 1242], [515, 1196], [548, 1230]]) },
  earR: { s: true, pts: TX([[566, 1230], [596, 1200], [606, 1246]]) },
  legF1: { s: false, pts: TX([[455, 1345], [495, 1345], [505, 1425], [538, 1432], [540, 1450], [470, 1450], [460, 1400]]) },
  legF2: { s: false, pts: TX([[405, 1350], [440, 1350], [448, 1422], [476, 1430], [478, 1448], [415, 1448], [408, 1400]]) },
  legB1: { s: false, pts: TX([[175, 1345], [235, 1350], [245, 1424], [275, 1432], [276, 1450], [205, 1450], [185, 1400]]) },
  legB2: { s: false, pts: TX([[230, 1350], [275, 1352], [285, 1420], [310, 1430], [312, 1448], [250, 1448], [238, 1400]]) },
};
export const shape = k => G[k].s ? spline(G[k].pts, true, 8) : resample(G[k].pts);
export const MOON = { x: 770, y: 600, r: 140 };
export const RIDGE = G.mtn.pts.slice(0, 8), HRIDGE = G.hill.pts.slice(0, 5);
export const GOTGAM = [962, 1025].flatMap(x => [0, 1, 2, 3].map(k => [x, 1234 + k * 40]));
export const ROOF_STRAW = Array.from({ length: 8 }, (_, i) => [[575 + i * 62, 1205], [640 + i * 50, 1120], [700 + i * 40, 1045]]);
export const STRIPES = Array.from({ length: 7 }, (_, i) => { const x = 155 + i * 42; return [[x, 1250], [x + 16, 1292], [x + 4, 1336]]; });
export const HEADSTR = [[[490, 1238], [496, 1258]], [[508, 1236], [506, 1256]], [[525, 1244], [516, 1262]], [[455, 1300], [478, 1306]], [[455, 1318], [480, 1318]]];
export const EYE = [522, 1276], NOSE = [562, 1300];
export const tailShape = () => strokePoly(spline(TX([[152, 1312], [92, 1282], [62, 1212], [82, 1150], [124, 1128]]), false, 10), 34, { t0: .05, t1: .5, seed: 3, min: .3, jit: .15 });

const pathOf = (S, closed = true) => { const p = new Path2D(); S.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };

export function drawSample(P, st = {}) {
  const { g, W, H } = P, fill = (S, c) => { g.fillStyle = c; g.fill(pathOf(S)); };
  const d = {   // plain fallbacks: flat colours, so a new style shows the whole scene before it has its own look
    sky: () => { g.fillStyle = '#1E2747'; g.fillRect(0, 0, W, H); },
    moon: S => fill(S, '#F3E7C4'), mountain: S => fill(S, '#3A4A76'), hill: S => fill(S, '#2E3B62'), ground: S => fill(S, '#E8E4DA'),
    house: (part, S) => fill(S, { wall: '#E6D9BC', door: '#6E4630', win: '#F2C15A', roof: '#C9A060' }[part]),
    gotgam: (x, y) => fill(ell(x, y, 15, 17, 12), '#D9692E'),
    tiger: (S, role) => fill(S, { body: '#E08A3E', legBack: '#B96A2C', belly: '#F3E7CC' }[role]),
    tail: S => fill(S, '#E08A3E'),
    stripe: (pts, w) => fill(strokePoly(spline(pts, false, 10), w, { seed: 5 }), '#2A1E16'),
    dot: ([x, y], r) => fill(ell(x, y, r, r * .75, 12), '#2A1E16'),
  };
  const s = { ...d, ...st };
  s.sky(); s.moon(ell(MOON.x, MOON.y, MOON.r, MOON.r, 60)); s.mountain(shape('mtn'), RIDGE); s.hill(shape('hill'), HRIDGE); s.ground(shape('ground'));
  for (const part of ['wall', 'door', 'win', 'roof']) s.house(part, shape(part));
  GOTGAM.forEach(([x, y]) => s.gotgam(x, y));
  s.tiger(shape('legB2'), 'legBack'); s.tiger(shape('legF2'), 'legBack'); s.tail(tailShape());
  s.tiger(shape('body'), 'body'); s.tiger(shape('belly'), 'belly'); STRIPES.forEach(p => s.stripe(p, 15));
  for (const k of ['legB1', 'legF1', 'earL', 'earR', 'head']) s.tiger(shape(k), 'body');
  s.tiger(shape('muzzle'), 'belly'); HEADSTR.forEach(p => s.stripe(p, 9)); s.dot(EYE, 10, 'eye'); s.dot(NOSE, 9, 'nose');
}
