// 초충도 motifs: a corner of a garden painted on silk (silkpaint.js) through the four seasons, and the small creatures that live in it.
// All plants and insects are original drawings in the grammar of Joseon grass-and-insect painting (a low ground line, plants rising from it,
// insects large in front, fine lines and thin colour); no painting's composition is copied. Seasons: 0 spring, 1 summer, 2 autumn, 3 winter.
// Figures: feet (or the point they sit on) at (x, y), up is negative, facing right; look -1 faces left. Poses are plain objects.
import { at, part, strokePoly, spline } from '../../core/brush.js';
import { mulberry, lerp } from '../../core/lib.js';
import { drawSample, ROOF_STRAW } from '../../core/sample-scene.js';
import { shape, outline, wash, dot, silk, LINE, INK } from './silkpaint.js';

export const PALETTE = {
  silk: '#E4D3A6', line: '#4E4030', ink: '#3A2A1E', leaf: '#6F9248', vine: '#5E7A3A', flower: '#F2C440', pinks: '#E07A8C',
  wing: '#F0B444', dragonfly: '#B0442A', hopper: '#8DB05A', autumn: '#C9A266', winter: '#E7E3D7', soil: '#B89A6E', mount: '#9AAA96',
};
const C = PALETTE;
// the plants' colours through the year (spring, summer, autumn, winter)
const LEAF = ['#A3C070', C.leaf, '#C4A048', '#A8916E'], VINE = ['#7FA052', C.vine, '#8C7A3C', '#8E7858'], GROUND = ['#C9CE92', '#B3BC7A', C.autumn, '#F1EFE8'];

// a rotated ellipse as points
export const oval = (cx, cy, rx, ry, rot = 0, n = 16) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]; });
// a tapered limb from a to b, w0 wide at a, w1 at b
const limb = ([ax, ay], [bx, by], w0, w1) => { const d = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / d, ny = (bx - ax) / d; return [[ax + nx * w0 / 2, ay + ny * w0 / 2], [bx + nx * w1 / 2, by + ny * w1 / 2], [bx - nx * w1 / 2, by - ny * w1 / 2], [ax - nx * w0 / 2, ay - ny * w0 / 2]]; };
const L2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
// a wandering offset for a flying insect: seeded sines, so the same t is always the same place
export function flutter(t, seed, ax = 60, ay = 40) {
  const R = mulberry(seed), p = Array.from({ length: 4 }, () => R() * 6.283), f = Array.from({ length: 4 }, () => .4 + R() * 1.2);
  return [ax * (.6 * Math.sin(t * f[0] + p[0]) + .4 * Math.sin(t * f[1] * 2.3 + p[1])), ay * (.6 * Math.sin(t * f[2] + p[2]) + .4 * Math.sin(t * f[3] * 2.9 + p[3]))];
}

// ── the garden ──
export const groundY = x => 1236 - 34 * Math.sin((x + 80) / 1240 * Math.PI);
const sway = (t, x, a = .03) => a * Math.sin(t * 1.3 + x * .013);

// the ground: a wash of soil from the ground line down (seen in cross-section below), the season's ground colour along the top, tufts of grass,
// pebbles and roots in the soil; in winter a band of snow
export function ground(P, season = 1, { t = 0 } = {}) {
  const top = []; for (let x = -300; x <= 1380; x += 40) top.push([x, groundY(x)]);
  wash(P, [...top, [1380, 2700], [-300, 2700]], C.soil, { a: .6, n: 0, edge: 0, fade: [1200, 2100] });
  const R = mulberry(61);
  for (let i = 0; i < 26; i++) { const x = R() * 1300 - 110, y = groundY(x) + 90 + R() * 520, r = 6 + R() * 16; shape(P, oval(x, y, r, r * .7, R() * 3, 10), '#A89A86', { a: .6, w: 1.2, n: 0 }); }
  for (const [x, len] of [[175, 260], [610, 180], [830, 220], [990, 160]]) {   // roots
    const y0 = groundY(x); for (let k = -1; k <= 1; k++) outline(P, [[x, y0 + 4], [x + k * 22, y0 + len * .4], [x + k * 40 + 6, y0 + len * .8], [x + k * 30, y0 + len]], 1.2, { a: .5 });
  }
  wash(P, [...top, ...top.slice().reverse().map(([x, y], i) => [x, y + 54 + 10 * Math.sin(i * 1.7)])], GROUND[season], { a: .8, n: 0, edge: .2 });
  outline(P, top, 1.8, { n: 0 });
  if (season === 3) { wash(P, [...top.map(([x, y]) => [x, y - 12]), ...top.slice().reverse().map(([x, y], i) => [x, y + 22 + 6 * Math.sin(i * 2.3)])], '#FBFAF5', { a: .95, n: 0, edge: .1 }); return; }
  const G = mulberry(62);
  for (let i = 0; i < 30; i++) {   // tufts of grass
    const x = G() * 1250 - 80, y = groundY(x) + 6, h = (season === 0 ? 30 : 46) + G() * 40, lean = (G() - .5) * .8 + sway(t, x, .12);
    for (let b = -1; b <= 1; b++) shape(P, [[x + b * 6 - 3, y], [x + b * 10 + Math.sin(lean + b * .4) * h * .6, y - h * .6], [x + b * 14 + Math.sin(lean + b * .4) * h, y - h * (.9 + .1 * b)], [x + b * 6 + 3, y]], LEAF[season], { a: .8, w: 1.1, n: 0 });
  }
}
// a rock in the old way: a pale blue-grey wash, a fine contour, a few texture dots; snow on top in winter
export function rock(P, x, y, s = 1, season = 1) {
  at(P, x, y, s, 1, () => {
    shape(P, [[-90, 0], [-84, -50], [-40, -96], [20, -104], [70, -70], [92, -20], [96, 0]], '#9DA8A4', { a: .7, w: 2.2 });
    outline(P, [[-40, -96], [-20, -50], [-34, -10]], 1.4); outline(P, [[20, -104], [34, -60], [60, -30]], 1.4);
    const R = mulberry(5); for (let i = 0; i < 12; i++) dot(P, -70 + R() * 150, -80 + R() * 70, 2 + R() * 2, 2, INK, .55);
    if (season === 3) shape(P, [[-86, -46], [-40, -100], [20, -110], [74, -72], [40, -78], [0, -86], [-44, -78]], '#FBFAF5', { a: .95, w: 1.2 });
  });
}
// a cucumber leaf: five soft lobes and veins
export function leaf(P, x, y, r, rot, col, { curl = 0 } = {}) {
  at(P, x, y, 1, 1, () => {
    P.g.rotate(rot); P.g.scale(1, 1 - curl * .5);
    const S = Array.from({ length: 30 }, (_, i) => { const a = i / 30 * 6.283, rr = r * (.74 + .26 * Math.abs(Math.cos(a * 2.5))) * (1 - .2 * Math.cos(a)); return [Math.cos(a) * rr, Math.sin(a) * rr * .88]; });
    shape(P, S, col, { a: .88, w: 1.6, n: 3 });
    for (let k = 0; k < 5; k++) { const a = (k - 2) * .62; outline(P, [[-r * .45, 0], [Math.cos(a) * r * .3 - r * .1, Math.sin(a) * r * .3], [Math.cos(a) * r * .8, Math.sin(a) * r * .74]], 1.1, { a: .7 }); }
  });
}
const flower5 = (P, x, y, r, col, core = '#B0702A') => { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - 1.57; shape(P, oval(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .52, r * .36, a, 12), col, { a: .92, w: 1.2 }); } dot(P, x, y, r * .2, r * .2, core); };
const tendril = (P, x, y, s) => outline(P, [[x, y], [x + 10 * s, y - 30], [x + 34 * s, y - 34], [x + 34 * s, y - 14], [x + 20 * s, y - 14]], 1.6, { col: '#4F6A30' });
// a cucumber: a long tapered fruit with a paler stripe and little dark warts
function cucumber(P, pts, w, col, { warts = true, seed = 3 } = {}) {
  const S = spline(pts, false, 8), R = mulberry(seed);
  shape(P, strokePoly(S, w, { t0: .3, t1: .3, min: .45, jit: .05, seed }), col, { a: .95, w: 1.5, n: 0 });
  wash(P, strokePoly(S, w * .35, { t0: .3, t1: .3, min: .4, seed: seed + 1 }), '#E6E0A0', { a: .4, n: 0, edge: 0 });
  if (warts) S.forEach(([x, y], i) => i % 3 || dot(P, x + (R() - .5) * w * .5, y + (R() - .5) * w * .5, 2.2, 2.2, '#2E3A1C', .75));
}
// a bamboo stake with a cucumber vine climbing it. Spring: a young vine half way up; summer: big leaves, yellow flowers, two cucumbers;
// autumn: yellowed leaves and one fat old cucumber (노각); winter: a dry vine with a few curled leaves, snow on the top of the stake
export function vine(P, x = 175, season = 1, { t = 0 } = {}) {
  const y0 = groundY(x), top = 520, reach = season === 0 ? .48 : 1;
  shape(P, [[x - 6, y0], [x - 5, top], [x + 5, top], [x + 6, y0]], '#C8B27A', { a: .8, w: 1.4, n: 0 });   // the stake
  for (let y = y0 - 140; y > top + 20; y -= 150) outline(P, [[x - 6, y], [x + 6, y - 3]], 2.2, { n: 0 });
  if (season === 3) shape(P, [[x - 12, top + 6], [x - 4, top - 10], [x + 8, top - 10], [x + 14, top + 6]], '#FBFAF5', { a: .95, w: 1 });
  const ytop = lerp(y0, top + 30, reach), sw = sway(t, x, 6) * 6, stem = [];
  for (let i = 0; i <= 14; i++) { const u = i / 14, y = lerp(y0, ytop, u); stem.push([x + Math.sin(u * 14) * 16 + sw * u, y]); }
  outline(P, stem, 2.6, { col: VINE[season] }); outline(P, stem.map(([a, b]) => [a + 1.5, b]), 1, { col: LINE, a: .5 });
  const R = mulberry(17), col = LEAF[season];
  stem.slice(1).forEach(([sx, sy], i) => {
    if (i % 2) return;
    const side = (i / 2) % 2 ? 1 : -1, r = (season === 0 ? 36 + i * 2 : 62 + R() * 26) * (season === 3 ? .6 : 1), rot = side * (.5 + R() * .4) + sway(t, sx + i * 40, .06);
    const lx = sx + side * r * .9, ly = sy + 6;
    outline(P, [[sx, sy], [lx - side * r * .45, ly]], 1.6, { col: VINE[season] });
    if (season === 3 && i % 4) return;
    leaf(P, lx, ly, r, rot, season === 2 && i % 4 === 0 ? '#B07A3A' : col, { curl: season === 3 ? .7 : season === 2 ? .2 : 0 });
    if (season === 1 && i % 4 === 2) flower5(P, sx - side * 30, sy - 26, 26, C.flower);
    if (season < 3 && i % 3 === 1) tendril(P, sx, sy - 10, -side);
  });
  if (season === 1) { cucumber(P, [[x + 14, ytop + 420], [x + 40, ytop + 520], [x + 66, ytop + 600], [x + 70, ytop + 650]], 40, '#6C8E45', { seed: 3 }); cucumber(P, [[x - 10, ytop + 200], [x - 36, ytop + 290], [x - 40, ytop + 360]], 32, '#6C8E45', { seed: 9 }); }
  if (season === 2) cucumber(P, [[x + 14, ytop + 430], [x + 50, ytop + 540], [x + 70, ytop + 640], [x + 66, ytop + 690]], 66, '#D6A64A', { warts: false, seed: 5 });
  if (season === 0) flower5(P, stem[stem.length - 1][0] + 20, ytop - 10, 18, C.flower);
}
// a fringed pink (패랭이꽃): pink petals with a toothed edge and a dark ring
function pinkFlower(P, x, y, r, col = C.pinks) {
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 6.283 - 1.57, ca = Math.cos(a), sa = Math.sin(a), pts = [[x, y]];
    for (let k = 0; k <= 6; k++) { const b = a - .55 + k / 6 * 1.1, rr = r * (k % 2 ? .82 : 1); pts.push([x + Math.cos(b) * rr, y + Math.sin(b) * rr]); }
    shape(P, pts, col, { a: .92, w: 1.1, n: 0 }); outline(P, [[x + ca * r * .25, y + sa * r * .25], [x + ca * r * .45, y + sa * r * .45]], 1.6, { col: '#8A2A3A' });
  }
  dot(P, x, y, r * .14, r * .14, '#F4E9D0');
}
// a clump of pinks: three stems with narrow paired leaves. Spring: short, buds; summer: in flower; autumn: seed heads; winter: dry stems.
// Returns where each stem's tip is (for an insect to sit on)
export function pinks(P, x = 830, season = 1, { t = 0 } = {}) {
  const y0 = groundY(x), R = mulberry(23), grow = season === 0 ? .55 : 1, stemCol = [VINE[0], '#5E7A3A', '#8C7A3C', '#9C8868'][season], tips = [];
  for (let s = 0; s < 3; s++) {
    const h = (380 + s * 90) * grow, lean = (s - 1) * .18 + sway(t, x + s * 60, .05), tipX = x + Math.sin(lean) * h, tipY = y0 - Math.cos(lean) * h;
    const S = [[x + (s - 1) * 10, y0], [x + (s - 1) * 10 + Math.sin(lean) * h * .5 + 8, y0 - h * .5], [tipX, tipY]];
    outline(P, S, 2.4, { col: stemCol }); tips.push([tipX, tipY]);
    for (let k = 1; k <= 2; k++) {
      const [lx, ly] = L2(S[0], S[2], k / 3.2);
      if (season === 3 && k > 1) continue;
      for (const d of [-1, 1]) shape(P, strokePoly([[lx, ly], [lx + d * 40, ly - 22 - R() * 10], [lx + d * 74, ly - 18 + R() * 16]], 9, { t0: .1, t1: .9, min: .2, seed: s * 10 + k }), LEAF[season], { a: .85, w: 1.1, n: 0 });
    }
    if (season === 0) shape(P, oval(tipX, tipY - 8, 9, 16, lean, 10), '#8FA85A', { a: .9, w: 1.2 });
    if (season === 1) pinkFlower(P, tipX, tipY, 30 + s * 3);
    if (season === 2) { shape(P, oval(tipX, tipY - 6, 9, 18, lean, 10), '#A8844E', { a: .9, w: 1.2 }); outline(P, [[tipX - 6, tipY - 22], [tipX, tipY - 30], [tipX + 6, tipY - 22]], 1.2); }
  }
  return tips;
}
// foxtail grass (강아지풀): nodding fuzzy heads on thin stems. Spring: blades only; summer green; autumn gold; winter pale and bare
export function foxtail(P, x, season = 1, { t = 0, n = 4, seed = 31 } = {}) {
  const y0 = groundY(x), R = mulberry(seed), col = ['#9DB868', '#8FAA5A', '#D2A850', '#C8B894'][season];
  for (let i = 0; i < n; i++) {
    const h = (season === 0 ? 120 : 230 + R() * 140), lean = (R() - .5) * .6 + sway(t, x + i * 30, .08), bx = x + (R() - .5) * 40;
    const tip = [bx + Math.sin(lean) * h, y0 - Math.cos(lean) * h], S = [[bx, y0], [bx + Math.sin(lean) * h * .6, y0 - h * .62], tip];
    if (season === 0) { shape(P, strokePoly(S, 10, { t0: .05, t1: .9, min: .1, seed: seed + i }), col, { a: .85, w: 1.1, n: 0 }); continue; }
    outline(P, S, 1.6, { col: '#6E7A40' });
    if (season === 3) continue;
    const dir = Math.sign(lean || 1), head = Array.from({ length: 8 }, (_, k) => [tip[0] + dir * k * 9, tip[1] + k * k * 1.6]);   // the head nods over
    shape(P, strokePoly(head, 22, { t0: .2, t1: .5, min: .3, seed: seed + i }), col, { a: .85, w: 1.2, n: 0 });
    head.forEach(([hx, hy], k) => { for (const d of [-1, 1]) outline(P, [[hx, hy], [hx + d * 14 - dir * 4, hy - 10 + k]], .8, { a: .6, n: 0 }); });
  }
}
// cockscomb (맨드라미): an autumn flower, a crimson crest on a thick stem
export function cockscomb(P, x, { t = 0 } = {}) {
  const y0 = groundY(x), lean = sway(t, x, .03), tip = [x + Math.sin(lean) * 330, y0 - 330];
  shape(P, strokePoly([[x, y0], [x + 4, y0 - 170], tip], 14, { t0: .05, t1: .1, min: .5, seed: 41 }), '#7A8A3A', { a: .85, w: 1.2, n: 0 });
  for (const [k, d] of [[.3, -1], [.5, 1], [.68, -1]]) { const [lx, ly] = L2([x, y0], tip, k); shape(P, strokePoly([[lx, ly], [lx + d * 50, ly - 30], [lx + d * 96, ly - 10]], 26, { t0: .1, t1: .9, min: .15, seed: 42 + k * 10 }), '#9AA048', { a: .85, w: 1.1, n: 0 }); }
  const [cx, cy] = tip, crest = Array.from({ length: 24 }, (_, i) => { const a = Math.PI + i / 23 * Math.PI, r = 62 + 12 * Math.sin(i * 2.1); return [cx + Math.cos(a) * r * 1.1, cy + Math.sin(a) * r * .8]; });
  shape(P, [...crest, [cx + 50, cy + 30], [cx - 50, cy + 30]], '#B8323A', { a: .9, w: 1.6, n: 2 });
  for (let i = 0; i < 6; i++) outline(P, [[cx - 50 + i * 20, cy + 20], [cx - 56 + i * 22, cy - 20 - 10 * Math.sin(i)], [cx - 50 + i * 20, cy - 46]], 1, { a: .6 });
}
// a dandelion: a yellow flower in spring, a seed puff in summer
export function dandelion(P, x, season = 0, { t = 0 } = {}) {
  if (season > 1) return;
  const y0 = groundY(x), h = season ? 190 : 120, tip = [x + sway(t, x, 10), y0 - h];
  for (const d of [-1, 1]) shape(P, strokePoly([[x, y0], [x + d * 40, y0 - 16], [x + d * 76, y0 - 8]], 16, { t0: .1, t1: .9, min: .15, seed: 50 + d }), LEAF[season], { a: .85, w: 1.1, n: 0 });
  outline(P, [[x, y0], [x + 4, y0 - h * .5], tip], 2, { col: '#7A9A4A' });
  if (!season) { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; shape(P, oval(tip[0] + Math.cos(a) * 14, tip[1] + Math.sin(a) * 10, 14, 4, a, 8), C.flower, { a: .9, w: .8 }); } dot(P, tip[0], tip[1], 7, 6, '#D9A020'); return; }
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; outline(P, [tip, [tip[0] + Math.cos(a) * 34, tip[1] + Math.sin(a) * 34]], .7, { a: .6, n: 0 }); dot(P, tip[0] + Math.cos(a) * 36, tip[1] + Math.sin(a) * 36, 2.5, 2.5, '#FFFFFF', .8); }
}
// a tree trunk at the edge of the garden (the cicada's tree): bark lines; its leaves are off the picture
export function trunk(P, x = 1010, season = 1) {
  const y0 = groundY(x), S = [[x - 30, -60], [x - 40, 400], [x - 30, 900], [x - 50, y0 + 6], [x + 90, y0 + 6], [x + 70, 900], [x + 60, 400], [x + 50, -60]];
  shape(P, S, ['#9C8A68', '#8C7A58', '#94805C', '#A0937C'][season], { a: .75, w: 2.2, n: 4 });
  const R = mulberry(71); for (let i = 0; i < 16; i++) { const y = R() * (y0 - 60), xx = x - 20 + R() * 60; outline(P, [[xx, y], [xx + (R() - .5) * 10, y + 40 + R() * 40]], 1.2, { a: .6, n: 0 }); }
  if (season === 3) shape(P, [[x - 40, 400], [x - 36, 380], [x + 62, 380], [x + 60, 400]], '#FBFAF5', { a: .9, w: 1 });
}
// a pale autumn moon
export function moon(P, x, y, r) { shape(P, oval(x, y, r, r, 0, 40), '#F4EED8', { a: .9, w: 1.6, edge: .15 }); }
// falling snow: seeded flakes drifting down with t (world coordinates)
export function snow(P, t, { n = 70, seed = 81, x0 = -100, x1 = 1180, y0 = -100, y1 = 2500, a = 1 } = {}) {
  if (a <= 0) return;
  const { g } = P, R = mulberry(seed); g.save(); g.fillStyle = '#FFFFFF';
  for (let i = 0; i < n; i++) {
    const sp = 50 + R() * 60, ph = R() * 6.283, x = x0 + R() * (x1 - x0) + Math.sin(t * .9 + ph) * 18, y = y0 + (R() * (y1 - y0) + t * sp) % (y1 - y0), r = 3 + R() * 4;
    g.globalAlpha = a * (.65 + R() * .3); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
  g.restore();
}
// the whole garden in one season (insects are drawn on top by the film). Returns the pinks' stem tips
export function garden(P, season = 1, { t = 0 } = {}) {
  silk(P, season);
  trunk(P, 1010, season);
  ground(P, season, { t });
  rock(P, 660, groundY(660) + 8, .9, season);
  foxtail(P, 600, season, { t, n: 4, seed: 31 }); foxtail(P, 940, season, { t, n: 3, seed: 37 });
  if (season === 2) cockscomb(P, 330, { t });
  dandelion(P, 540, season, { t });
  const tips = pinks(P, 830, season, { t });
  vine(P, 175, season, { t });
  return tips;
}

// ── creatures ──
export const HOP = { kick: 0, tilt: 0, ant: 0, bob: 0 };
// the long-headed grasshopper (방아깨비), the narrator: a green spindle with a pointed head, flat short antennae, wings longer than the body,
// very long hind legs. kick 0 crouched … 1 legs thrown out behind (a hop); tilt turns the body; ant moves the antennae; young: a nymph
export function hopper(P, x, y, s = 1, pose = {}, { look = 1, young = false } = {}) {
  const p = { ...HOP, ...pose }, green = young ? '#A8C878' : C.hopper;
  at(P, x, y - p.bob * 6, s, look, () => {
    part(P, 0, -40, p.tilt, () => {
      P.g.translate(0, 40);
      const hip = [6, -40], knee = L2([-74, -94], [-112, -58], p.kick), foot = L2([-118, -2], [-214, -28], p.kick);
      const hind = (dx, dy, col) => {
        const h = [hip[0] + dx, hip[1] + dy], k = [knee[0] + dx, knee[1] + dy], f = [foot[0] + dx, foot[1] + dy];
        shape(P, limb(h, k, 15, 7), col, { a: .9, w: 1.3, n: 0 }); shape(P, limb(k, f, 4.5, 3), '#7A9448', { a: .95, w: 1, n: 0 });
        for (let i = 1; i < 6; i++) { const [cx, cy] = L2(h, k, i / 6); outline(P, [[cx - 4, cy - 4], [cx, cy], [cx - 4, cy + 4]], .8, { a: .6, n: 0 }); }   // the herringbone on the thigh
      };
      hind(12, -3, '#7E9E4C');
      outline(P, [[30, -34], [24, -16], [14, 0]], 2.2); outline(P, [[62, -38], [70, -18], [82, 0]], 2.2);
      const body = young ? [[108, -64], [92, -74], [60, -66], [20, -58], [-40, -50], [-80, -44], [-82, -36], [-40, -32], [20, -32], [64, -36], [94, -48]]
        : [[124, -64], [104, -74], [72, -66], [30, -58], [-30, -52], [-100, -46], [-150, -42], [-150, -36], [-100, -32], [-30, -30], [30, -32], [70, -36], [100, -48]];
      shape(P, body, green, { a: .92, w: 1.6, n: 5 });
      outline(P, [[70, -64], [66, -38]], 1.2, { a: .7 });   // the edge of the pronotum
      if (!young) { shape(P, [[36, -60], [-120, -52], [-172, -44], [-120, -40], [36, -47]], '#C4CC90', { a: .55, w: 1.2, n: 4 }); outline(P, [[30, -54], [-150, -45]], .8, { a: .5 }); }
      const hx = young ? 108 : 124, hy = -66, a = .25 + p.ant;
      for (const d of [0, 1]) shape(P, [[hx - 2, hy - 2 + d * 3], [hx + 30 * Math.cos(-a - d * .15), hy + 30 * Math.sin(-a - d * .15) + d * 3], [hx + 36 * Math.cos(-a - d * .15), hy + 34 * Math.sin(-a - d * .15) + d * 3], [hx + 2, hy + 2 + d * 3]], '#7A9448', { a: .9, w: 1, n: 0 });
      dot(P, hx - 22, -62, 4.5, 6.5, '#6A5A30');
      dot(P, hx - 21, -64, 1.4, 1.8, '#F4EED8');
      hind(0, 0, green);
    });
  });
}
// a butterfly seen from above: kind 'yellow' (a swallowtail) or 'white'; flap is a phase (the wings close as |cos| falls); rot turns it
export function butterfly(P, x, y, s = 1, { flap = 0, rot = 0, kind = 'yellow' } = {}) {
  const [c1, c2, mark] = kind === 'yellow' ? [C.wing, '#EBD47E', INK] : ['#F5F2E8', '#EFE9DA', '#4A4A44'], open = .18 + .82 * Math.abs(Math.cos(flap));
  at(P, x, y, s, 1, () => {
    P.g.rotate(rot);
    for (const d of [-1, 1]) {
      P.g.save(); P.g.scale(d * open, 1);
      shape(P, oval(36, -24, 40, 28, -.5, 18), c1, { a: .92, w: 1.3 });
      shape(P, kind === 'yellow' ? [[6, 6], [46, 8], [50, 34], [34, 46], [26, 74], [18, 44], [6, 26]] : oval(26, 22, 26, 21, .4, 16), c2, { a: .92, w: 1.3, n: kind === 'yellow' ? 3 : 8 });
      if (kind === 'yellow') { outline(P, [[16, -40], [60, -46], [72, -24]], 4, { col: mark, a: .7 }); outline(P, [[20, -20], [50, -30]], 1.4, { a: .6 }); dot(P, 38, 30, 5, 4, '#4A6A9A', .7); }
      else dot(P, 60, -38, 8, 6, mark, .75);
      P.g.restore();
    }
    shape(P, oval(0, 0, 5, 30, 0, 10), '#4A3A28', { a: 1, w: 1 });
    outline(P, [[-2, -28], [-14, -58], [-24, -66]], 1.3); outline(P, [[2, -28], [14, -58], [24, -66]], 1.3);
    dot(P, -24, -66, 2.4, 2.4, INK); dot(P, 24, -66, 2.4, 2.4, INK);
  });
}
// a red dragonfly seen from above; buzz 0..1 blurs the wings a little (it hovers)
export function dragonfly(P, x, y, s = 1, { rot = 0, buzz = 0, t = 0 } = {}) {
  at(P, x, y, s, 1, () => {
    P.g.rotate(rot);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy], i) => {
      const w = 1 - buzz * .35 * Math.abs(Math.sin(t * 40 + i));
      shape(P, oval(dx * 46, dy * 10 - 4, 46, 10 * w, dy * .12 * dx, 16), '#E6ECEE', { a: .4, w: 1 });
      outline(P, [[dx * 6, dy * 10 - 4], [dx * 86, dy * 10 - 4 + dy * 2]], .7, { a: .5, n: 0 });
      dot(P, dx * 76, dy * 8 - 6, 3, 2, '#8A3A20', .6);
    });
    shape(P, strokePoly([[0, -10], [0, 30], [0, 96]], 10, { t0: .1, t1: .9, min: .3, seed: 7 }), C.dragonfly, { a: .95, w: 1, n: 0 });
    for (let i = 0; i < 6; i++) outline(P, [[-4, 30 + i * 11], [4, 30 + i * 11]], .8, { a: .5, n: 0 });
    shape(P, oval(0, -16, 10, 9, 0, 12), '#7A3020', { a: 1, w: 1 });
    dot(P, -6, -20, 4, 4, '#3A1A10'); dot(P, 6, -20, 4, 4, '#3A1A10');
  });
}
// a cicada seen from above, head up, clinging to a trunk; sing 0..1 pumps the body and shakes the wings a little
export function cicada(P, x, y, s = 1, { sing = 0, t = 0 } = {}) {
  at(P, x, y, s, 1, () => {
    const pump = sing * .05 * Math.sin(t * 50);
    for (const d of [-1, 1]) {
      shape(P, [[d * 4, -24], [d * (34 + pump * 40), 26], [d * 28, 70], [d * 6, 34]], '#DCE6E2', { a: .4, w: 1.1, n: 3 });
      outline(P, [[d * 6, -18], [d * 24, 30], [d * 24, 60]], .7, { a: .5 }); outline(P, [[d * 12, 4], [d * 30, 34]], .7, { a: .5 });
    }
    P.g.save(); P.g.scale(1 + pump, 1 - pump);
    shape(P, oval(0, 4, 15, 32, 0, 14), '#5A4A2A', { a: .95, w: 1.3 });
    P.g.restore();
    for (let i = 0; i < 4; i++) outline(P, [[-11, 12 + i * 7], [11, 12 + i * 7]], .8, { a: .5, n: 0 });
    shape(P, oval(0, -30, 19, 11, 0, 12), '#6A5A34', { a: .95, w: 1.2 });
    dot(P, -16, -32, 4, 4, '#2A2016'); dot(P, 16, -32, 4, 4, '#2A2016');
    outline(P, [[-10, -36], [-6, -24], [6, -24], [10, -36]], .8, { a: .6 });
  });
}
// the praying mantis on a stem, facing right: a long raised neck, a three-cornered head, the front legs folded like hands.
// head turns the head, sway rocks the whole insect from its feet, reach 0..1 opens the front legs
export function mantis(P, x, y, s = 1, { head = 0, sway: sw = 0, reach = 0 } = {}, { look = 1 } = {}) {
  at(P, x, y, s, look, () => {
    part(P, 0, 0, sw, () => {
      outline(P, [[-8, -42], [10, -20], [16, 0]], 2); outline(P, [[-34, -38], [-62, -16], [-74, 0]], 2); outline(P, [[-26, -38], [-44, -14], [-48, 0]], 2, { a: .6 });
      shape(P, [[-12, -48], [-60, -44], [-120, -36], [-150, -30], [-146, -24], [-110, -26], [-50, -32], [-10, -36]], '#97B862', { a: .9, w: 1.5, n: 5 });   // the abdomen
      shape(P, [[-6, -48], [-90, -46], [-140, -36], [-92, -38], [-6, -40]], '#BCCB8A', { a: .6, w: 1.1, n: 4 });   // folded wings
      shape(P, limb([-6, -44], [42, -122], 12, 8), C.hopper, { a: .92, w: 1.4, n: 0 });   // the long neck (prothorax)
      const fx = [42, -116], el = L2([60, -82], [96, -112], reach), hand = L2([72, -104], [128, -118], reach);
      shape(P, limb(fx, el, 10, 8), '#88AA56', { a: .92, w: 1.3, n: 0 });
      shape(P, limb(el, hand, 9, 5), '#88AA56', { a: .92, w: 1.3, n: 0 });
      for (let i = 1; i < 5; i++) { const [sx, sy] = L2(el, hand, i / 5); outline(P, [[sx, sy], [sx - 3, sy + 6]], .8, { n: 0 }); }
      part(P, 44, -124, head, () => {
        shape(P, [[-12, -2], [16, -18], [30, -2], [10, 10]], '#9CBE66', { a: .95, w: 1.3, n: 0 });
        dot(P, 16, -12, 5, 5, '#6A7A3A'); dot(P, 17, -13, 1.6, 1.6, '#F4EED8');
        outline(P, [[18, -16], [44, -48], [70, -60]], .9); outline(P, [[14, -16], [34, -54], [52, -72]], .9);
      });
    });
  });
}
// a cricket, side view, facing right: dark brown, very long antennae; sing 0..1 lifts the wings and shakes them (it rubs them to sing)
export function cricket(P, x, y, s = 1, { sing = 0, t = 0 } = {}) {
  at(P, x, y, s, 1, () => {
    outline(P, [[-6, -22], [-40, -60], [-72, -2]], 3); outline(P, [[20, -18], [26, -6], [32, 0]], 2); outline(P, [[38, -18], [46, -6], [54, 0]], 2);
    shape(P, oval(0, -26, 48, 20, 0, 18), '#5A3E24', { a: .95, w: 1.5 });
    outline(P, [[-46, -26], [-78, -34]], 1.4); outline(P, [[-44, -22], [-76, -18]], 1.4);
    const lift = sing * (.34 + .08 * Math.sin(t * 60));
    part(P, 30, -42, -lift, () => shape(P, [[0, 0], [-76, 2], [-80, 12], [0, 12]], '#7A5A34', { a: .85, w: 1.3, n: 0 }));
    shape(P, limb([-4, -24], [-46, -58], 18, 9), '#6A4A2A', { a: .95, w: 1.3, n: 0 });
    shape(P, limb([-46, -58], [-70, -2], 5, 4), '#5A3E24', { a: .95, w: 1, n: 0 });
    shape(P, oval(50, -30, 19, 18, 0, 14), '#4A321C', { a: .95, w: 1.3 });
    dot(P, 58, -34, 3.5, 3.5, '#1E140C');
    outline(P, [[62, -42], [40, -110], [-40, -150], [-140, -130]], .9); outline(P, [[60, -44], [60, -120], [10, -170], [-80, -176]], .9);
  });
}
// fine sound lines spreading from a singing insect: three arcs going out from (x, y) toward dir (radians), the phase moving with t
export function song(P, x, y, t, { dir = -1.2, rate = 2.4, r = 70, a = 1 } = {}) {
  if (a <= 0) return;
  for (let i = 0; i < 3; i++) {
    const u = (t * rate + i / 3) % 1, rr = r * (.35 + .65 * u), al = a * Math.sin(Math.PI * u), sp = .3 + .15 * u;
    outline(P, Array.from({ length: 7 }, (_, k) => { const an = dir - sp + k / 6 * 2 * sp; return [x + Math.cos(an) * rr, y + Math.sin(an) * rr]; }), 3, { a: al, col: '#6A4A2A' });
  }
}
// grasshopper eggs in the soil: a curved pod cut open to show the eggs in a row
export function eggPod(P, x, y, s = 1, rot = 0) {
  at(P, x, y, s, 1, () => {
    P.g.rotate(rot);
    shape(P, [[-10, -80], [14, -76], [20, 0], [8, 70], [-12, 72], [-20, 0]], '#A8865A', { a: .85, w: 1.5, n: 4 });
    for (let i = 0; i < 7; i++) shape(P, oval((i % 2 ? 4 : -4), -60 + i * 19, 6, 11, (i % 2 ? .3 : -.3), 10), '#EADBB0', { a: .95, w: .9 });
  });
}
// a mantis egg case on a stem: a foamy brown oval with bands
export function eggCase(P, x, y, s = 1) {
  at(P, x, y, s, 1, () => {
    shape(P, [[-26, -10], [-14, -34], [16, -36], [30, -12], [22, 18], [-18, 18]], '#C4A272', { a: .9, w: 1.4, n: 4 });
    for (let i = 0; i < 5; i++) outline(P, [[-20 + i * 10, -28], [-18 + i * 10, 14]], .9, { a: .6 });
  });
}

// the shared sample scene (core/sample-scene.js) as a grass-and-insect painting on silk, for comparing styles side by side
export function sample(P) {
  const fo = (S, col, a = .85) => shape(P, S, col, { a, n: 0 });
  drawSample(P, {
    sky: () => silk(P, 1),
    moon: S => fo(S, '#F5EDD3', .9),
    mountain: S => fo(S, '#9DAE98', .55), hill: S => fo(S, '#AEBB86', .6), ground: S => wash(P, S, '#D8C496', { a: .4, n: 0 }),
    house: (pt, S) => { fo(S, { wall: '#EBDDBC', door: '#9A7A58', win: '#EED49A', roof: '#C9AE78' }[pt], .9); if (pt === 'roof') ROOF_STRAW.forEach(p => outline(P, p, 1, { a: .5 })); },
    gotgam: (x, y) => { outline(P, [[x, y - 20], [x, y - 14]], 1.2, { n: 0 }); fo(oval(x, y, 13, 15, 0, 14), '#D98A48', .95); },
    tiger: (S, role) => fo(S, { body: '#D9A462', legBack: '#BF8C50', belly: '#F3E6C6' }[role], .92),
    tail: S => fo(S, '#D9A462', .92),
    stripe: (p, w) => wash(P, strokePoly(spline(p, false, 8), w * .6, { seed: 5, jit: .2 }), '#4A3626', { a: .9, n: 0, edge: 0 }),
    dot: ([x, y], r) => dot(P, x, y, r * .7, r * .6, INK),
  });
  butterfly(P, 260, 640, 1.3, { flap: .6, rot: -.3 }); dragonfly(P, 900, 860, 1.1, { rot: -.3 });
  hopper(P, 640, 1520, 1.2, { tilt: -.05 });
}
