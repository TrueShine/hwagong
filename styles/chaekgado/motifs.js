// 책가도 motifs: one bookcase (BAYS) and what stands on its shelves, all drawn with shelf.js. No people stand in the shelves (the old screens
// never show any): the king is there only as his hat, his seal box and his brush. The "characters" are things with poses: a book that opens,
// a brush that lifts out of its pot, and the speaking mouth (mouthChart) whose tongue rises. Original designs, not copied from any screen.
import { ell, spline } from '../../core/brush.js';
import { mulberry, clamp, eo } from '../../core/lib.js';
import { drawSample } from '../../core/sample-scene.js';
import { INK, WOOD, DARK, BACK, WALL, FLOOR, PAPER, GOLD, RED, BRASS, rect, flat, inkLine, box3, bar, compartment, books, openBook, jamo, paintOn, backdrop } from './shelf.js';

export const PALETTE = {
  ink: INK, wood: WOOD, dark: DARK, back: BACK, wall: WALL, floor: FLOOR, paper: PAPER, gold: GOLD, red: RED, brass: BRASS,
  indigo: '#2E4E8A', blue: '#2E5A8A', green: '#3E7A4A', yellow: '#E8B83A', celadon: '#9FC0A8', vermilion: '#E8701E', skin: '#F0D2A8', tongue: '#E07A6A',
};
const C = PALETTE, LETTER = '#1E1812';

// ── the bookcase (1080x1920 design coordinates): each bay [box, dir] — dir is the side its wall shows on, so neighbours slant differently ──
export const BAYS = {
  A1: [[40, 350, 330, 600], 1], A2: [[330, 350, 720, 600], -1], A3: [[720, 350, 1040, 600], 1],
  B1: [[40, 600, 420, 1010], -1], B2: [[420, 600, 1040, 1010], 1],
  C1: [[40, 1010, 700, 1290], 1], C2: [[700, 1010, 1040, 1290], -1],
  D1: [[40, 1290, 440, 1600], 1], D2: [[440, 1290, 1040, 1600], -1],
  E1: [[40, 1700, 380, 1900], 1], E2: [[380, 1700, 700, 1900], -1], E3: [[700, 1700, 1040, 1900], 1],
};
export const obOf = id => [BAYS[id][1] * 14, -10];
const floorOf = id => BAYS[id][0][3] - 30;
// where the teaching books stand (centre x, y, open width, height) and where their letters sit [letter, x, y, size]: index.html reports these
export const BOOK = { B2: [730, 790, 520, 300], C1: [[150, 1150], [370, 1150], [590, 1150]], C1size: [190, 170], D2: [740, 1430, 560, 230], A2: [565, 470, 340, 170] };
export const GLYPH = {
  g: ['ㄱ', 860, 790, 170],
  small: [['ㅁ', 150], ['ㅅ', 370], ['ㅇ', 590]].map(([ch, x]) => [ch, x + 48, 1150, 62]),
  vowels: [['·', 507], ['ㅡ', 600], ['ㅣ', 693]].map(([ch, x]) => [ch, x, 1500, 64]),
  combos: [['ㅏ', 795, 1385], ['ㅓ', 905, 1385], ['ㅗ', 795, 1495], ['ㅜ', 905, 1495]].map(([ch, x, y]) => [ch, x, y, 78]),
  basics: [['ㄱ', 425, 430], ['ㄴ', 480, 430], ['ㅁ', 535, 430], ['ㅅ', 450, 505], ['ㅇ', 510, 505], ['·', 615, 470], ['ㅡ', 660, 470], ['ㅣ', 705, 470]].map(([ch, x, y]) => [ch, x, y, 42]),
};

// things slide in from behind the post on the side away from the bay's wall; a 0..1 (eased here)
export function slideIn(P, id, a, f) {
  if (a <= 0) return; const [[x0, , x1], dir] = BAYS[id], { g } = P;
  g.save(); g.translate(-(1 - eo(a)) * dir * (x1 - x0 + 40), 0); f(); g.restore();
}

// ── things on the shelves ──
export function vase(P, cx, y, h, body, deco, { feathers = 0 } = {}) {
  const pr = [[0, 0], [h * .18, -h * .02], [h * .3, -h * .35], [h * .26, -h * .7], [h * .1, -h * .86], [h * .12, -h]];
  for (let i = 0; i < feathers; i++) {   // peacock feathers standing in the vase
    const a = (i - (feathers - 1) / 2) * .32, tx = cx + Math.sin(a) * h * .9, ty = y - h - Math.cos(a) * h * .55;
    inkLine(P, [[cx, y - h * .9], [tx, ty]], 2, '#5A4A2A');
    flat(P, ell(tx, ty, h * .1, h * .14, 12, a), C.green, { line: 1.2 }); flat(P, ell(tx, ty + h * .01, h * .05, h * .07, 10, a), C.indigo, { line: 1 });
  }
  flat(P, spline([...pr, ...pr.slice().reverse().map(([x, yy]) => [-x, yy])], true, 6).map(([x, yy]) => [cx + x, y + yy]), body);
  inkLine(P, spline([[cx - h * .27, y - h * .45], [cx, y - h * .5], [cx + h * .27, y - h * .45]], false, 6), 3, deco);
  flat(P, ell(cx, y - h * .3, h * .08, h * .08, 10), deco, { line: 0 });
}
// a brush pot with four brushes; lift 0..1 draws the tallest brush up out of it, tipped ready to write
export function brushPot(P, cx, y, { lift = 0, col = '#5A7A9A' } = {}) {
  [[-18, -150], [-4, -170], [10, -160], [22, -140]].forEach(([dx, h], i) => {
    const up = i === 1 ? lift : 0, ox = -up * 30, oy = -up * 70, base = [cx + dx * .4 + ox, y - 60 + oy], top = [cx + dx + ox - up * 26, y + h + oy];
    inkLine(P, [base, top], 4, '#8A5A2A');
    const a = Math.atan2(top[1] - base[1], top[0] - base[0]) + Math.PI / 2, tip = q => [top[0] + Math.cos(a) * q[0] - Math.sin(a) * q[1], top[1] + Math.sin(a) * q[0] + Math.cos(a) * q[1]];
    flat(P, [[-5, 0], [5, 0], [2, -26], [0, -32], [-2, -26]].map(tip), '#1A1410', { line: 1 });
  });
  flat(P, [[cx - 30, y], [cx - 34, y - 80], [cx + 34, y - 80], [cx + 30, y]], col);
  inkLine(P, [[cx - 32, y - 40], [cx + 32, y - 40]], 3, PAPER); inkLine(P, [[cx - 30, y - 56], [cx + 30, y - 56]], 1.5, PAPER);
}
export function scrolls(P, x, y) {
  [[0, 0, '#C9A060'], [10, -26, '#B05A3A'], [-6, -52, '#C9A060']].forEach(([dx, dy, c]) => { flat(P, rect(x + dx, y + dy - 22, x + dx + 90, y + dy), c); flat(P, ell(x + dx, y + dy - 11, 7, 11, 10), PAPER); });
}
// pomegranates on a white dish
export function fruit(P, cx, y) {
  flat(P, [[cx - 70, y - 20], [cx + 70, y - 20], [cx + 40, y], [cx - 40, y]], '#E8E4D8');
  [[-34, -40], [0, -48], [34, -40], [-16, -70], [18, -70]].forEach(([dx, dy]) => { flat(P, ell(cx + dx, y + dy, 20, 18, 14), '#C8382A'); flat(P, [[cx + dx - 5, y + dy - 16], [cx + dx, y + dy - 24], [cx + dx + 5, y + dy - 16]], '#8A2A1E', { line: 1 }); });
}
// the king's black winged hat (익선관) on a red stand: the king is in the shelf only as his things
export function kingHat(P, cx, y) {
  flat(P, [[cx - 40, y], [cx + 40, y], [cx + 30, y - 14], [cx - 30, y - 14]], '#8A2A1E');
  flat(P, rect(cx - 6, y - 110, cx + 6, y - 14), '#8A2A1E');
  const hy = y - 104;   // the taller back crown with its two upright "wings", then the low front crown
  flat(P, spline([[cx - 34, hy], [cx - 34, hy - 70], [cx - 20, hy - 96], [cx + 20, hy - 96], [cx + 34, hy - 70], [cx + 34, hy]], true, 6), '#1E1A18', { ink: '#7A6A5A' });
  for (const s of [-1, 1]) flat(P, ell(cx + s * 19, hy - 94, 14, 15, 14), '#1E1A18', { ink: '#7A6A5A' });   // they only peek over the crown
  flat(P, spline([[cx - 48, hy], [cx - 46, hy - 30], [cx - 26, hy - 52], [cx + 26, hy - 52], [cx + 46, hy - 30], [cx + 48, hy]], true, 6), '#1E1A18', { ink: '#7A6A5A' });
  flat(P, rect(cx - 50, hy - 14, cx + 50, hy + 2), '#2A2420', { ink: '#7A6A5A' });
}
export function inkstone(P, x, y, ob) { box3(P, x, y, 110, 22, '#2A2622', ob, { top: '#4A4440' }); flat(P, ell(x + 34 + ob[0] * .5, y - 22 + ob[1] * .5, 18, 4, 10), '#101010', { line: 0 }); }
export function sealBox(P, x, y, ob) { box3(P, x, y, 96, 70, RED, ob, { top: '#D05A44' }); flat(P, rect(x + 40, y - 46, x + 56, y - 30), BRASS, { line: 1 }); inkLine(P, [[x, y - 54], [x + 96, y - 54]], 2, BRASS); }

// ── the speaking mouth: a side view facing left, as the oldest explanation of the letters describes it. pose.tongue 0 at rest .. 1 the back
// of the tongue raised to close the throat (the shape ㄱ is drawn from); glow 0..1 lights that line in red.
export const MOUTH = { tongue: 0, glow: 0 };
const T_REST = [[-50, 4], [-28, 8], [0, 10], [18, 16], [30, 30], [36, 50]], T_UP = [[-50, 4], [-28, 2], [-2, -8], [22, -8], [36, 4], [38, 50]];
export function mouthChart(P, cx, cy, s = 1, pose = {}) {
  const p = { ...MOUTH, ...pose }, { g } = P, at = pts => pts.map(([x, y]) => [cx + x * s, cy + y * s]);
  flat(P, at(spline([[-30, -112], [-62, -84], [-70, -52], [-92, -36], [-70, -26], [-72, -14], [-64, -6], [-72, 4], [-66, 22], [-58, 40], [-30, 52], [-8, 58], [-4, 112], [74, 112], [80, 30], [96, -30], [70, -96], [20, -122]], true, 5)), C.skin);
  flat(P, at([[-64, -6], [-44, -14], [-10, -20], [22, -18], [40, -8], [50, 10], [50, 112], [28, 112], [28, 30], [18, 20], [-20, 14], [-50, 4]]), '#7A2A22');
  const tg = at(spline(T_REST.map(([x, y], i) => [x + (T_UP[i][0] - x) * p.tongue, y + (T_UP[i][1] - y) * p.tongue]), false, 6));
  inkLine(P, tg, 25 * s, INK); inkLine(P, tg, 21 * s, C.tongue);
  flat(P, at(ell(-60, -40, 5, 4, 8)), INK, { line: 0 });   // the eye
  if (p.glow > 0) { g.save(); g.globalAlpha *= p.glow; inkLine(P, at([[-2, -12], [37, -12], [37, 50]]), 9 * s, RED); g.restore(); }
}
// small pictures on the pages: what each letter was drawn from
export const icon = {
  lips(P, x, y, s = 1) { flat(P, spline([[-30, 0], [-14, -12], [0, -7], [14, -12], [30, 0], [14, 14], [-14, 14]].map(([u, v]) => [x + u * s, y + v * s]), true, 5), '#C8382A'); inkLine(P, [[x - 28 * s, y], [x + 28 * s, y]], 1.6); },
  tooth(P, x, y, s = 1) { flat(P, spline([[-16, -24], [16, -24], [18, 4], [10, 26], [2, 8], [-2, 8], [-10, 26], [-18, 4]].map(([u, v]) => [x + u * s, y + v * s]), true, 4), '#FBF8EE'); },
  throat(P, x, y, s = 1) { flat(P, ell(x, y, 26 * s, 26 * s, 20), C.tongue); flat(P, ell(x, y, 14 * s, 14 * s, 16), '#7A2A22'); },
  sky(P, x, y, s = 1) { flat(P, ell(x, y, 30 * s, 30 * s, 24), '#26365E'); [[-10, -8], [8, -12], [4, 10]].forEach(([u, v]) => flat(P, ell(x + u * s, y + v * s, 2.6 * s, 2.6 * s, 6), GOLD, { line: 0 })); },
  earth(P, x, y, s = 1) { flat(P, rect(x - 34 * s, y - 6 * s, x + 34 * s, y + 8 * s), '#8A7A3A'); for (let i = -3; i <= 3; i++) inkLine(P, [[x + i * 9 * s, y - 6 * s], [x + i * 9 * s + 3 * s, y - 13 * s]], 1.4, C.green); },
  person(P, x, y, s = 1) { flat(P, [[x - 16 * s, y + 30 * s], [x + 16 * s, y + 30 * s], [x + 9 * s, y - 12 * s], [x - 9 * s, y - 12 * s]], '#F2F0E8'); flat(P, ell(x, y - 23 * s, 10 * s, 11 * s, 14), C.skin); flat(P, ell(x, y - 36 * s, 5 * s, 5 * s, 8), INK, { line: 0 }); },
};

// ── the whole bookcase. st (all optional, numbers 0..1): arrive {bay: …} things sliding in; pile, the hard books stacking up; lift, the brush;
// open {B2, C1: [a, b, c], D2, A2} the books opening; chart, the mouth painted on; mouth {tongue, glow}; g {draw, fly} the letter ㄱ;
// small [ㅁ, ㅅ, ㅇ]; sky [·, ㅡ, ㅣ] pictures and letters; combo [ㅏ, ㅓ, ㅗ, ㅜ]; basics, the eight first letters in the top book.
export function bookcase(P, st = {}) {
  const A = id => st.arrive?.[id] ?? 1, op = st.open ?? {}, glyph = ([ch, x, y, s], r, o) => jamo(P, ch, x, y, s, { reveal: r, col: LETTER, ...o });
  const bay = (id, f) => compartment(P, BAYS[id][0], BAYS[id][1], () => slideIn(P, id, A(id), f));
  backdrop(P);
  // A1: the hard books: thick volumes piling up, too many to read; the pile leans as it grows
  bay('A1', () => {
    const n = 11, pile = st.pile ?? 1, k = pile * n, R = mulberry(31), { g } = P;
    let yy = floorOf('A1');
    for (let i = 0; i < n; i++) {
      const w = 190 + R() * 50, h = 17 + R() * 6, x = 64 + R() * 18, a = clamp(k - i); if (a <= 0) break;
      g.save(); g.translate(0, -(1 - eo(a)) * 260); g.translate(x + w / 2, yy); g.rotate((i - 4) * .006 * pile); g.translate(-x - w / 2, -yy);
      books(P, x, yy, [[w, h, [C.blue, RED, C.green, C.yellow, '#5A4A6A'][i % 5]]], obOf('A1')); g.restore();
      yy -= h;
    }
  });
  // A2: the book that holds the eight first letters (it opens at the end)
  bay('A2', () => {
    books(P, 350, floorOf('A2'), [[110, 22, C.green], [100, 18, C.yellow]], obOf('A2'));
    const [cx, cy, w, h] = BOOK.A2, r = st.basics ?? 0;
    openBook(P, cx, cy, w, h, op.A2 ?? 0, { cover: C.indigo, left: () => GLYPH.basics.slice(0, 5).forEach((q, i) => glyph(q, clamp(r * 8 - i))), right: () => GLYPH.basics.slice(5).forEach((q, i) => glyph(q, clamp(r * 8 - 5 - i), { dot: .16 })) });
  });
  bay('A3', () => { vase(P, 820, floorOf('A3'), 120, '#F2F0E8', C.indigo, { feathers: 3 }); fruit(P, 955, floorOf('A3')); });
  // B1: the king's things: his hat, his seal box on two books, an inkstone, and the brush that lifts out to write
  bay('B1', () => {
    const f = floorOf('B1'), ob = obOf('B1');
    kingHat(P, 110, f); brushPot(P, 212, f, { lift: st.lift ?? 0 });
    const top = books(P, 262, f, [[136, 26, C.indigo], [126, 22, C.yellow]], ob); sealBox(P, 274, top, ob);
  });
  // B2: the big book of consonants: the mouth on the left page, ㄱ on the right
  bay('B2', () => {
    const [cx, cy, w, h] = BOOK.B2, gd = st.g ?? {}, fly = gd.fly ?? 0;
    vase(P, 1000, floorOf('B2'), 90, C.celadon, '#2E5A4A');
    openBook(P, cx, cy, w, h, op.B2 ?? 0, {
      left: () => paintOn(P, st.chart ?? 0, () => mouthChart(P, 600, 800, 1.15, st.mouth), { n: 5 }),
      right: () => { if (fly >= 1) glyph(GLYPH.g, 1); },
    });
    if ((gd.draw ?? 0) > 0 && fly < 1) {   // the tongue's line, drawn over the mouth and carried across to its page
      const e = eo(fly), [ch, gx, gy, gs] = GLYPH.g, x0 = 600 + 15 * 1.15, y0 = 800 + 10 * 1.15, s0 = 64;
      glyph([ch, x0 + (gx - x0) * e, y0 + (gy - y0) * e, s0 + (gs - s0) * e], gd.draw, { col: fly > 0 ? LETTER : RED });
    }
  });
  // C1: three small books: ㅁ the mouth, ㅅ a tooth, ㅇ the throat
  bay('C1', () => {
    const [bw, bh] = BOOK.C1size, pics = [icon.lips, icon.tooth, icon.throat];
    BOOK.C1.forEach(([cx, cy], i) => {
      const r = st.small?.[i] ?? 0;
      openBook(P, cx, cy, bw, bh, op.C1?.[i] ?? 0, { cover: [RED, C.green, C.indigo][i], left: () => paintOn(P, r * 2, () => pics[i](P, cx - 48, cy, 1.2), { n: 3 }), right: () => glyph(GLYPH.small[i], clamp(r * 2 - .6)) });
    });
  });
  bay('C2', () => { brushPot(P, 770, floorOf('C2')); scrolls(P, 870, floorOf('C2')); books(P, 860, floorOf('C2') - 76, [[120, 20, C.yellow]], obOf('C2')); });
  bay('D1', () => { books(P, 70, floorOf('D1'), [[200, 30, C.indigo], [190, 24, RED], [196, 26, C.green]], obOf('D1')); vase(P, 340, floorOf('D1'), 230, C.celadon, '#2E5A4A'); });
  // D2: the book of vowels: round sky ·, flat earth ㅡ, standing person ㅣ; on the right page a dot joins a line: ㅏ ㅓ ㅗ ㅜ
  bay('D2', () => {
    const [cx, cy, w, h] = BOOK.D2, sk = st.sky ?? [0, 0, 0], cb = st.combo ?? [0, 0, 0, 0], pics = [icon.sky, icon.earth, icon.person];
    openBook(P, cx, cy, w, h, op.D2 ?? 0, {
      cover: C.green,
      left: () => GLYPH.vowels.forEach((q, i) => { paintOn(P, sk[i] * 2, () => pics[i](P, q[1], 1388, 1.3), { n: 3 }); glyph(q, clamp(sk[i] * 2 - .7), { dot: .16 }); }),
      right: () => GLYPH.combos.forEach((q, i) => {
        const k = cb[i]; if (k <= 0) return;
        glyph(q, Math.min(.5, k * 1.5));   // the line first
        if (k > .33) {   // then a dot hops over from the sky's · and lands beside it
          const [ch, x, y, s] = q, d = { 'ㅏ': [.24, 0], 'ㅓ': [-.24, 0], 'ㅗ': [0, -.22], 'ㅜ': [0, .22] }[ch], u = eo(clamp((k - .33) / .67)), [, sx, sy] = GLYPH.vowels[0];
          const px = sx + (x + d[0] * s - sx) * u, py = sy + (y + d[1] * s - sy) * u - Math.sin(Math.PI * u) * 60, { g } = P;
          g.fillStyle = LETTER; g.beginPath(); g.arc(px, py, s * .1, 0, 6.283); g.fill();
        }
      }),
    });
  });
  bay('E1', () => { books(P, 70, floorOf('E1'), [[220, 30, C.blue], [210, 26, RED], [216, 28, C.yellow], [200, 24, C.green]], obOf('E1')); vase(P, 330, floorOf('E1'), 150, C.celadon, '#2E5A4A'); });
  bay('E2', () => { fruit(P, 590, floorOf('E2')); brushPot(P, 450, floorOf('E2')); });
  bay('E3', () => { vase(P, 790, floorOf('E3'), 150, '#F2F0E8', RED); books(P, 870, floorOf('E3'), [[130, 30, C.green], [124, 26, C.yellow], [130, 28, RED]], obOf('E3')); });
  frame(P);
}
// the wooden frame over the bays: cornice, posts, shelves, the drawer band with brass pulls
export function frame(P) {
  const { g } = P;
  bar(P, 24, 300, 1056, 350, '#5A3420');
  for (let i = 0; i < 16; i++) { g.fillStyle = '#4A2A18'; g.fillRect(40 + i * 64, 314, 30, 24); }   // carved openings in the cornice
  bar(P, 24, 1600, 1056, 1700, '#8A5A32');
  for (const x of [40, 548]) { g.lineWidth = 2; g.strokeStyle = '#4A2A18'; g.strokeRect(x + 8, 1612, 484, 76); for (const hx of [x + 60, x + 432]) { g.fillStyle = BRASS; g.beginPath(); g.arc(hx, 1650, 13, 0, 6.283); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.4; g.stroke(); } }
  [[24, 596, 1056, 606], [24, 1005, 1056, 1015], [24, 1285, 1056, 1295], [24, 1695, 1056, 1705], [24, 1896, 1056, 1920]].forEach(b => bar(P, ...b));
  bar(P, 24, 1920, 1056, 2700, '#5A3420');   // the plinth (seen when the camera is low)
  for (const x of [80, 560]) { g.fillStyle = '#3A2418'; g.beginPath(); g.ellipse(x + 220, 1920, 200, 60, 0, 0, 3.1416); g.fill(); }
  [[24, 300, 40, 1920], [1040, 300, 1056, 1920], [326, 350, 334, 600], [716, 350, 724, 600], [416, 600, 424, 1010], [696, 1010, 704, 1290], [436, 1290, 444, 1600], [376, 1700, 384, 1900], [696, 1700, 704, 1900]].forEach(b => bar(P, ...b));
}

// the shared sample scene (core/sample-scene.js) as one big compartment of a bookcase: flat colours inside ink lines
export function sample(P) {
  const { g } = P;
  backdrop(P);
  compartment(P, [40, 350, 1040, 1600], -1, () => {
    g.save(); const k = .82; g.translate(60 - 12 * k, 1570 - 1452 * k); g.scale(k, k);
    drawSample(P, {
      sky: () => { g.fillStyle = '#26365E'; g.fillRect(0, 0, 1080, 1452); },
      moon: S => flat(P, S, '#F4E6B8', { line: 3 }), mountain: S => flat(P, S, '#3E7468', { line: 3 }), hill: S => flat(P, S, '#2E5A4E', { line: 3 }), ground: S => flat(P, S, '#D8C08A', { line: 3 }),
      house: (part, S) => flat(P, S, { wall: '#F0E2C0', door: '#7A3A22', win: '#F2C45A', roof: '#C9A050' }[part], { line: 3 }),
      gotgam: (x, y) => flat(P, ell(x, y, 15, 17, 12), C.vermilion, { line: 2 }),
      tiger: (S, role) => flat(P, S, { body: '#E8902E', legBack: '#C06A1E', belly: '#F8ECD0' }[role], { line: 3.5 }),
      tail: S => flat(P, S, '#E8902E', { line: 3.5 }), stripe: (p, w) => inkLine(P, spline(p, false, 8), w, '#1E140C'), dot: ([x, y], r) => flat(P, ell(x, y, r * .8, r * .65, 10), '#1E140C', { line: 0 }),
    });
    g.restore();
  });
  compartment(P, [40, 1700, 1040, 1900], 1, () => { books(P, 70, 1870, [[220, 30, C.blue], [210, 26, RED]], [14, -10]); vase(P, 520, 1870, 150, C.celadon, '#2E5A4A'); fruit(P, 800, 1870); });
  frame(P);
}
