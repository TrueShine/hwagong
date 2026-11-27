// Jingyeong (true-view landscape) motifs drawn with brush.js: rock massifs built from vertical texture strokes (수직준),
// earth hills of wash and ink dots (미점), mist, pines, villages, water. People come from the pungsokhwa motifs.
import { spline, ell } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';
import { man, woman, POSES, SHIN, HONG, line, mix } from '../pungsokhwa/motifs.js';

export const PALETTE = {
  paper: '#EEE6D3', ink: '#1C1915', rock: '#D6D1C2', hill: '#6F8A68', hill2: '#7E9A78', water: '#A9BFC4', pine: '#2C3A2A',
  thatch: '#B79C6C', pink: '#E9B8C0', sky: '#A8C8E0', white: '#F2EEE4', skin: '#E9C39A',
};
const C = PALETTE;
export { POSES, mix };
const clamp01 = x => Math.max(0, Math.min(1, x));

// a rock massif: a jagged silhouette of several spires filled with vertical strokes — long and dark on each spire's
// shadow face, short and pale on its lit face. reveal (0..1) lays the strokes down from the top, then the outline closes
export function rockMassif(P, cx, base, w, h, sd, { lean = 0, tone = 1, spires = 5, reveal = 1 } = {}) {
  if (reveal <= 0) return;
  const R = mulberry(sd), sil = [[cx - w, base]];
  for (let k = 0; k <= spires; k++) {
    const u = k / spires, x = cx - w * .85 + u * w * 1.7, hh = h * (.45 + .55 * Math.sin(Math.PI * (.15 + .7 * u)) ** 1.5) * (.8 + R() * .3);
    sil.push([x - w * .05, base - hh * .82], [x + lean * hh * .3, base - hh], [x + w * .06, base - hh * .86]);
  }
  sil.push([cx + w, base]);
  const S = sil.slice(); S.push([cx + w, base + 30], [cx - w, base + 30]);
  P.wash(S, C.rock, { alpha: .55, blur: 2, raw: true, reveal: clamp01((reveal - .3) / .4) });
  const topAt = x => { let best = base; for (let i = 1; i < sil.length; i++) { const [ax, ay] = sil[i - 1], [bx, by] = sil[i]; if ((ax - x) * (bx - x) <= 0 && ax !== bx) best = Math.min(best, ay + (by - ay) * (x - ax) / (bx - ax)); } return best; };
  const n = Math.round(110 * tone);
  for (let i = 0; i < n; i++) {
    const x = cx - w * .92 + R() * w * 1.84, yTop = topAt(x), r1 = R(), r2 = R(), r3 = R(), r4 = R(), r5 = R(), r6 = R();
    if (yTop >= base - 10) continue;
    const local = ((x - (cx - w)) / (w * 2) * spires * 1.2) % 1, shadow = local > .5;
    const len = (base - yTop) * (shadow ? .5 + r1 * .45 : .2 + r1 * .3), y0 = yTop + 4 + r2 * 20;
    const rv = clamp01(reveal * 1.6 - (y0 - (base - h)) / h * .6);   // strokes nearer the top come first
    P.brush([[x, y0], [x + (r3 - .5) * 6, y0 + len * .5], [x + (r4 - .5) * 8, y0 + len]], (shadow ? 3 : 1.8) + r5 * 3, C.ink, { seed: sd + i, t0: .08, t1: .45, jit: .5, a: shadow ? .55 + r6 * .4 : .18 + r6 * .25, dry: .5, reveal: rv });
  }
  P.brush(sil, 4.5, C.ink, { seed: sd, t0: .03, t1: .05, jit: .5, a: .85, n: 2, reveal: clamp01((reveal - .5) / .5) });
}

// an earth hill: a soft green wash and rows of ink dots
export function earthHill(P, cx, base, w, h, sd, { col = C.hill2, reveal = 1 } = {}) {
  if (reveal <= 0) return;
  const R = mulberry(sd), pts = [[cx - w, base], [cx - w * .5, base - h * .7], [cx, base - h], [cx + w * .55, base - h * .65], [cx + w, base]];
  P.wash(pts, col, { alpha: .45, blur: 6, reveal });
  P.brush(spline(pts, false, 8), 3, C.ink, { seed: sd, t0: .1, t1: .1, jit: .3, a: .6, reveal: clamp01(reveal * 1.5) });
  for (let i = 0; i < 90; i++) {
    const x = cx - w * .9 + R() * w * 1.8, top = base - h * (1 - Math.abs(x - cx) / w) * .95, y = top + R() * (base - top) * .7, rx = 5 + R() * 4, ry = 3 + R() * 2, rot = (R() - .5) * .6, a = .35 + R() * .45;
    if (y < top + 4 || i / 90 > reveal) continue;
    P.wash(ell(x, y, rx, ry, 8, rot), C.ink, { alpha: a, blur: .8 });
  }
}

// a band of mist: paper colour, heavily blurred. a 0..1
export function mist(P, y, h, a = .9) { P.wash([[-400, y], [P.W + 400, y - 20], [P.W + 400, y + h], [-400, y + h + 10]], C.paper, { alpha: a, blur: 22, raw: true }); }

// a clump of pines: trunk strokes and dark crowns
export function pines(P, x, y, n, s, sd) {
  const R = mulberry(sd);
  for (let i = 0; i < n; i++) {
    const px = x + i * 26 * s + (R() - .5) * 10, py = y + (R() - .5) * 14, h = (60 + R() * 40) * s, dx = (R() - .5) * 6;
    P.brush([[px, py], [px + dx, py - h]], 2.4 * s, C.ink, { seed: sd + i, a: .8 });
    for (let k = 0; k < 3; k++) P.wash(ell(px + (R() - .5) * 8, py - h * (.55 + k * .18), 16 * s * (1 - k * .2), 8 * s, 10), C.pine, { alpha: .75, blur: 1.5 });
  }
}

// a row of thatched houses
export function village(P, x, y, n, s, sd) {
  const R = mulberry(sd);
  for (let i = 0; i < n; i++) {
    const hx = x + i * 70 * s + R() * 20, hy = y + (R() - .5) * 20;
    P.wash([[hx - 26 * s, hy], [hx + 26 * s, hy], [hx + 24 * s, hy - 22 * s], [hx - 24 * s, hy - 22 * s]], C.white, { alpha: .9, blur: 1, raw: true });
    P.wash([[hx - 4 * s, hy], [hx + 6 * s, hy], [hx + 6 * s, hy - 14 * s], [hx - 4 * s, hy - 14 * s]], C.ink, { alpha: .55, blur: .5, raw: true });
    P.wash(ell(hx, hy - 26 * s, 34 * s, 14 * s, 12), C.thatch, { alpha: .8, blur: 1.5 });
    P.brush([[hx - 34 * s, hy - 24 * s], [hx, hy - 40 * s], [hx + 34 * s, hy - 24 * s]], 2, C.ink, { seed: sd + i, a: .7 });
  }
}

// a river across the frame between y0 and y1, with drawn ripples; phase (seconds) moves them
export function river(P, y0, y1, sd, phase = 0) {
  P.wash([[-400, y0], [P.W + 400, y0 - 30], [P.W + 400, y1], [-400, y1 + 20]], C.water, { alpha: .45, blur: 8, raw: true });
  for (let i = 0; i < 6; i++) { const yy = y0 + 20 + i * (y1 - y0 - 30) / 6, dx = ((phase * 40 + i * 37) % 120) - 60;
    P.brush([[80 + dx, yy + 8], [500 + dx, yy], [980 + dx, yy + 6]], 1.6, '#5E7F8A', { seed: sd + i, a: .5, t0: .2, t1: .2 }); }
}

// a waterfall: paper left bare between rocks, thin falling lines that move with phase
export function waterfall(P, x, top, bottom, w, sd, phase = 0) {
  P.wash([[x - w / 2, top], [x + w / 2, top], [x + w / 2 + 20, bottom], [x - w / 2 - 20, bottom]], C.paper, { alpha: 1, blur: 4, raw: true });
  const { g } = P; g.save(); g.beginPath(); g.rect(x - w, top, w * 2, bottom - top); g.clip();
  for (let i = 0; i < 9; i++) {
    const lx = x - w / 2 + 6 + i * (w - 12) / 8, off = ((phase * 300 + i * 97) % 220);
    for (let y = top - 220 + off; y < bottom; y += 220) P.brush([[lx, y], [lx - 2, y + 90], [lx - 4, y + 180]], 1.3, '#7D8E96', { seed: sd + i, a: .55, t0: .2, t1: .2 });
  }
  g.restore();
  P.wash(ell(x, bottom, w * 1.4, 40, 14), C.white, { alpha: .8, blur: 10 });   // spray
}

export function pond(P, x, y, rx, ry, sd = 900) {
  P.wash(ell(x, y, rx, ry, 18), C.water, { alpha: .6, blur: 5 });
  P.brush(spline(ell(x, y, rx, ry, 12), true, 4), 2.5, C.ink, { seed: sd, a: .6, t0: .05, t1: .05 });
  for (let i = 0; i < 4; i++) P.brush([[x - rx * .6, y - ry * .3 + i * ry * .2], [x + rx * .6, y - ry * .3 + i * ry * .2]], 1.2, '#5E7F8A', { seed: sd + i, a: .4 });
}

// a scroll cloud band drifting with phase
export function cloudBand(P, x, y, w, sd, phase = 0) {
  const R = mulberry(sd), dx = phase * 30;
  for (let i = 0; i < 6; i++) P.wash(ell(x + dx + (i - 2.5) * w / 6 + (R() - .5) * 30, y + (R() - .5) * 24, w / 6 + R() * 30, 26 + R() * 10, 14), C.white, { alpha: .85, blur: 6 });
  P.brush([[x + dx - w / 2, y + 22], [x + dx, y + 30], [x + dx + w / 2, y + 18]], 2, C.ink, { seed: sd, a: .35, t0: .3, t1: .3 });
}

// an ink deer: run (0..1) stretches the legs, look -1 faces left
export function deer(P, x, y, s, { look = 1, run = 0, head = 0, sd = 950 } = {}) {
  const { g } = P; g.save(); g.translate(x, y); g.scale(s * look, s);
  const st = HONG, k = run * 26;
  for (const [lx, d] of [[-50, -1], [-34, 1], [38, -1], [54, 1]]) line(P, [[lx, -70], [lx + d * k * .6, -36], [lx + d * k, 0]], st, .55, sd + lx);
  P.wash(ell(0, -88, 66, 26, 14), '#B98A5A', { alpha: .75, blur: 2 });
  line(P, spline(ell(0, -88, 66, 26, 12).slice(6).concat(ell(0, -88, 66, 26, 12).slice(0, 4)), false, 4), st, .5, sd + 1);
  for (let i = 0; i < 6; i++) P.wash(ell(-36 + i * 13, -96 + (i % 2) * 8, 3.5, 3, 6), C.white, { alpha: .9, blur: .3 });   // spots
  g.save(); g.translate(56, -100); g.rotate(head);
  line(P, [[0, 0], [14, -40], [22, -66]], st, .7, sd + 2);
  P.wash(ell(30, -70, 18, 10, 10, .3), '#B98A5A', { alpha: .8, blur: 1 }); P.wash(ell(34, -72, 2.5, 2.5, 6), C.ink, { alpha: .9, blur: .3 });
  line(P, [[22, -78], [16, -110], [6, -124]], st, .35, sd + 3); line(P, [[16, -104], [28, -118]], st, .3, sd + 4); line(P, [[26, -78], [36, -108], [46, -116]], st, .35, sd + 5);   // antlers
  g.restore();
  line(P, [[-64, -96], [-74, -104]], st, .4, sd + 6);
  g.restore();
}

// the heavenly maiden (선녀): a pungsokhwa woman in pale colours with long flying scarves (피백).
// fly (0..1) lifts her off the ground and tilts her; flutter (seconds) moves the scarves
export function nymph(P, x, y, s, { pose = 'stand', look = 1, fly = 0, flutter = 0, sd = 1000, reveal = 1, robe = true } = {}) {
  const { g } = P;
  const scarf = (side, ph) => {   // a long ribbon from the shoulders, waving behind
    const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([side * (30 + u * 190) - u * 80 * fly, -270 + u * (160 - 260 * fly) + Math.sin(ph + u * 5) * 34 * u]); }
    P.brush(pts, 24, C.sky, { seed: sd + side * 7, t0: .05, t1: .5, jit: .2, a: .75 * reveal, min: .3 });
    P.brush(pts, 2.2, C.ink, { seed: sd + side * 9, t0: .05, t1: .5, jit: .2, a: .5 * reveal });
  };
  g.save(); g.translate(x, y - fly * 120 * s); g.rotate(-.12 * fly * look); g.scale(look * s, s);
  if (robe) { scarf(-1, flutter * 6); scarf(1, flutter * 6 + 2); }
  woman(P, 0, 0, 1, SHIN, { pose, skirt: C.pink, jacket: C.white, sd, reveal });
  g.restore();
}

// the woodcutter: a pungsokhwa working man with an A-frame (jige) of firewood on his back
export function woodcutter(P, x, y, s, { pose = 'stand', look = 1, jige = true, sd = 1100, reveal = 1 } = {}) {
  const { g } = P;
  if (jige && reveal > 0) {
    g.save(); g.translate(x, y); g.scale(s * look, s);
    line(P, [[-60, -330], [-70, -10]], HONG, .9, sd + 1, reveal); line(P, [[-28, -330], [-40, -10]], HONG, .9, sd + 2, reveal);
    for (let i = 0; i < 6; i++) P.brush([[-110, -300 + i * 12], [10, -320 + i * 10]], 7, '#8C6A44', { seed: sd + 10 + i, a: .8 * reveal });   // firewood
    g.restore();
  }
  man(P, x, y, s, HONG, { kind: 'work', pose, look, sd, reveal });
}
