// 의궤 반차도 motifs: a royal procession seen from above on a long sheet, drawn with procession.js (fine ink lines, light flat colours).
// All figures, flags, the palanquin, the gates and the bridge of boats are original designs in the manner of a record painting, not copies of
// any page. Figures stand upright whatever the road's direction (as in a record painting) and are a few world units tall: feet at (x, y).
// Walking is tied to how far a figure has gone along the road (phase = distance), so a halted procession stands still.
import { spline, ell, at, mix } from '../../core/brush.js';
import { mulberry, hash, clamp } from '../../core/lib.js';
import { drawSample } from '../../core/sample-scene.js';
import { PAPER, INK, VERM, WHITE, SILK, ROLLER, line, fill, dot, tag, water, page } from './procession.js';

export const PALETTE = {
  paper: PAPER, ink: INK, vermilion: VERM, white: WHITE, silk: SILK, roller: ROLLER,
  red: '#E3A898', blue: '#A6C0D8', green: '#B6CFA2', yellow: '#EBD596', skin: '#F3E3C8', hat: '#26221E',
  horse: '#D8C3A0', lacquer: '#B5564A', water: '#BFD4D6', wood: '#CDA97E', road: '#E4D6AE', roof: '#9AA6AA', stone: '#D9D2C2',
};
const C = PALETTE;
const FLAGS = [C.red, C.blue, C.yellow, C.white, C.green];
const GOLD = '#C9A050';

// ── a road: a smooth path with an arc-length table, so a figure can stand at distance s along it ──
export function makeRoad(pts, n = 16) {
  const S = spline(pts, false, n), L = [0];
  for (let i = 1; i < S.length; i++) L.push(L[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const len = L[L.length - 1];
  const point = s => {
    s = clamp(s, 0, len); let a = 0, b = L.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (L[m] <= s) a = m; else b = m; }
    const u = (s - L[a]) / ((L[b] - L[a]) || 1), dx = S[b][0] - S[a][0], dy = S[b][1] - S[a][1], d = Math.hypot(dx, dy) || 1;
    return { x: S[a][0] + dx * u, y: S[a][1] + dy * u, tx: dx / d, ty: dy / d };
  };
  const sAtY = y => { for (let i = 1; i < S.length; i++) if (S[i][1] >= y) return L[i - 1] + (y - S[i - 1][1]) / ((S[i][1] - S[i - 1][1]) || 1) * (L[i] - L[i - 1]); return len; };
  return { S, L, len, point, sAtY };
}

// ── people ──
// one figure. hat: jeonrip (soldier's felt hat with a red tassel), gat (official's black hat), sa (court hat with wings), chorip (musician's
// straw hat), cap (bearer's cap). hold: flag, spear, drum, horn, fan or nothing. phase: the walking cycle; t moves the flags in the wind.
export function person(P, x, y, s = 1, { robe = C.blue, hat = 'jeonrip', hold = null, flag = C.red, phase = 0, t = 0, seed = 0 } = {}) {
  const step = Math.sin(phase), bob = Math.abs(Math.cos(phase)) * 1.1;
  at(P, x, y - bob * s, s, 1, () => {
    dot(P, -3.5, -1 + step * 1.8, 2.6, 1.5); dot(P, 3.5, -1 - step * 1.8, 2.6, 1.5);
    if (hold === 'fan') { line(P, [[7, -12], [7, -56]], 1.1); fill(P, ell(7, -62, 7.5, 7.5, 14), flag, { w: .9 }); }
    fill(P, [[-5, -27], [-9.5, -13 - step * 2], [-6, -12 - step * 2]], robe, { w: .8 });   // sleeves swing with the step
    fill(P, [[5, -27], [9.5, -13 + step * 2], [6, -12 + step * 2]], robe, { w: .8 });
    fill(P, [[-5, -27], [5, -27], [8, -3], [-8, -3]], robe, { w: 1 });
    line(P, [[-6, -17], [6, -17]], .8);
    fill(P, ell(0, -31, 4.2, 4.6, 10), C.skin, { w: .9 });
    if (hat === 'jeonrip') { fill(P, ell(0, -34.5, 8, 2.6, 12), C.hat, { w: .6 }); fill(P, ell(0, -37, 3.6, 3, 10), C.hat, { w: .6 }); dot(P, 0, -40.5, 1.6, 1.6, VERM); }
    else if (hat === 'gat') { fill(P, ell(0, -34.5, 9.5, 2.4, 12), C.hat, { w: .6 }); fill(P, [[-3.2, -35], [3.2, -35], [3, -41], [-3, -41]], C.hat, { w: .6 }); }
    else if (hat === 'sa') { fill(P, [[-4, -34], [4, -34], [3.5, -40], [-3.5, -40]], C.hat, { w: .6 }); dot(P, -6.5, -37, 3, 1.4, C.hat); dot(P, 6.5, -37, 3, 1.4, C.hat); }
    else if (hat === 'chorip') { fill(P, ell(0, -34.5, 8.5, 2.6, 12), '#CDB070', { w: .7 }); fill(P, ell(0, -37, 3.4, 2.8, 10), '#CDB070', { w: .7 }); }
    else dot(P, 0, -34.5, 4.4, 2.6, C.hat);
    if (hold === 'flag') {
      line(P, [[7, -14], [7, -68]], 1.2);
      const ph = mulberry(seed + 3)() * 6.283, wave = u => Math.sin(t * 4.5 + ph - u * 3) * 2.6 * u;   // the banner flutters with t only
      const top = [0, .25, .5, .75, 1].map(u => [7 + u * 21, -66 + wave(u)]), bot = [1, .75, .5, .25, 0].map(u => [7 + u * 21, -47 + wave(u)]);
      fill(P, top.concat(bot), flag, { w: .9 });
      line(P, [top[4], bot[0]], 2.2, { col: VERM, a: .85 }); line(P, bot, 1.6, { col: VERM, a: .8 });
      dot(P, 7, -69.5, 1.6, 1.6, GOLD);
    } else if (hold === 'spear') {
      line(P, [[7, -6], [7, -62]], 1.1);
      fill(P, [[5.4, -62], [8.6, -62], [7, -71]], WHITE, { w: .8 }); dot(P, 7, -60, 1.9, 1.9, VERM);
    } else if (hold === 'drum') {
      fill(P, ell(0, -13, 7.5, 3.8, 14), C.lacquer, { w: .9 }); fill(P, ell(0, -15, 6.2, 2.4, 12), WHITE, { w: .7 });
      line(P, [[8, -22], [3.5, -16 - Math.max(0, step) * 4]], 1);
    } else if (hold === 'horn') {
      line(P, [[4, -27], [15, -45]], 1.6, { col: '#B89A50' }); fill(P, ell(16, -47, 3, 2.2, 10, -.9), '#D8B860', { w: .7 });
    }
  });
}
// a horse seen from the side (facing right; look -1 left, between -1 and 1 while it turns), optional saddle cloth and rider
export function horse(P, x, y, s = 1, { phase = 0, look = 1, coat = C.horse, cloth = null, rider = null } = {}) {
  at(P, x, y, s, look, () => {
    for (const [lx, o] of [[-11, 0], [-7, Math.PI], [9, Math.PI], [13, 0]]) line(P, [[lx, -12], [lx + Math.sin(phase + o) * 3, -1]], 1.7);
    line(P, [[-15, -19], [-20, -13], [-19, -5]], 1.5, { smooth: true });
    fill(P, ell(0, -17, 15, 6.5, 16), coat, { w: 1 });
    fill(P, [[8, -21], [13, -30], [17, -34], [27, -29], [27, -25.5], [19, -25], [15, -15]], coat, { w: 1 });
    line(P, [[10, -23], [15, -32]], 1.6); line(P, [[16, -34], [15, -37.5]], 1.1); dot(P, 20, -30.5, .8, .8);
    if (cloth) { fill(P, [[-8, -24], [6, -24], [7, -11], [-9, -11]], cloth, { w: .9 }); fill(P, [[-5, -25], [3, -25], [3, -22], [-5, -22]], GOLD, { w: .7 }); }
    if (rider) {
      line(P, [[-1, -21], [1, -12]], 1.4);
      fill(P, [[-5, -39], [3, -39], [5, -22], [-7, -22]], rider.robe, { w: 1 });
      fill(P, ell(-1, -43, 4, 4.4, 10), C.skin, { w: .9 });
      if (rider.hat === 'sa') { fill(P, [[-5, -46], [3, -46], [2.5, -52], [-4.5, -52]], C.hat, { w: .6 }); dot(P, -8, -49, 3, 1.3, C.hat); dot(P, 6, -49, 3, 1.3, C.hat); }
      else { fill(P, ell(-1, -46.5, 8, 2.4, 12), C.hat, { w: .6 }); fill(P, ell(-1, -49, 3.4, 2.8, 10), C.hat, { w: .6 }); dot(P, -1, -52.4, 1.5, 1.5, VERM); }
    }
  });
}
// the red parasol carried behind the king's horse (a tall pole, a round canopy with a fringe)
export function parasol(P, x, y, s = 1, t = 0) {
  at(P, x, y, s, 1, () => {
    line(P, [[2, -10], [2, -78]], 1.3);
    fill(P, ell(2, -80, 17, 6.5, 18), VERM, { w: 1, a: .85 });
    for (let i = 0; i < 9; i++) { const a = Math.PI * (.08 + i / 8 * .84), fx = 2 + Math.cos(a) * 17, fy = -80 + Math.sin(a) * 6.5; line(P, [[fx, fy], [fx, fy + 5 + Math.sin(t * 3 + i) * .6]], .9, { col: VERM }); }
    dot(P, 2, -87.5, 2, 2, GOLD);
  });
}
// the palanquin (가마) of the king's mother: a lacquered box with curtains under a little roof; the poles and bearers are placed by the procession
export function palanquin(P, x, y, s = 1) {
  at(P, x, y, s, 1, () => {
    fill(P, [[-17, -34], [17, -34], [17, -6], [-17, -6]], C.lacquer, { w: 1.1 });
    fill(P, [[-12, -30], [-1.5, -30], [-1.5, -10], [-12, -10]], C.green, { w: .8 }); fill(P, [[1.5, -30], [12, -30], [12, -10], [1.5, -10]], C.green, { w: .8 });
    line(P, [[-6.7, -30], [-6.7, -10]], .6, { a: .6 }); line(P, [[6.7, -30], [6.7, -10]], .6, { a: .6 });
    fill(P, [[-23, -34], [23, -34], [26, -37], [17, -45], [-17, -45], [-26, -37]], C.lacquer, { w: 1.1 });
    line(P, [[-17, -41], [17, -41]], .7, { a: .6 }); dot(P, 0, -47.5, 2.4, 2.4, GOLD);
  });
}

// ── the procession: an ordered list of units, each `gap` long; off is how far behind the head it walks ──
// kinds: riders (two officers on horses), flag, spear, drum, horn, fan (pairs of walkers), king (the king's horse, saddled, with no rider:
// the record paints the horse, not the king), gama (the palanquin with eight bearers). tag: a name slip beside the unit (that many marks).
export const UNITS = (() => {
  const u = []; let off = 0; const add = (kind, gap, o = {}) => { u.push({ kind, off, i: u.length, ...o }); off += gap; };
  add('riders', 56, { tag: 2 }); for (let i = 0; i < 3; i++) add('flag', 40, i ? {} : { tag: 3 });
  add('spear', 40); add('spear', 40); add('drum', 40, { tag: 2 }); add('horn', 40); add('fan', 46);
  add('king', 92, { tag: 3 }); add('spear', 40); add('gama', 124, { tag: 4 }); add('riders', 56); add('riders', 56, { tag: 2 });
  for (let r = 0; r < 9; r++) { add('spear', 40); add('spear', 40); add('flag', 40, r % 3 ? {} : { tag: 2 }); add('fan', 40); add('riders', 56); add('spear', 40); }
  return u;
})();
export const OFF = Object.fromEntries(UNITS.filter(u => u.kind === 'king' || u.kind === 'gama').map(u => [u.kind, u.off]));
const WALK = { flag: { robe: C.red, hat: 'jeonrip' }, spear: { robe: C.blue, hat: 'jeonrip' }, drum: { robe: C.yellow, hat: 'chorip' }, horn: { robe: C.yellow, hat: 'chorip' }, fan: { robe: C.green, hat: 'cap' } };
// draws every unit whose place along the road (head - off) is between 0 and the road's end and inside view [y0, y1] (world units)
export function procession(P, road, head, t, { view = [-1e9, 1e9], units = UNITS, s = 1 } = {}) {
  const out = [];
  for (const u of units) {
    const sd = head - u.off; if (sd < 0 || sd > road.len) continue;
    const p = road.point(sd); if (p.y < view[0] - 120 || p.y > view[1] + 80) continue;
    out.push([p, u, sd]);
  }
  out.sort((a, b) => a[0].y - b[0].y);
  for (const [p, u, sd] of out) unit(P, p, u, sd, t, s);
}
function unit(P, { x, y, tx, ty }, u, sd, t, s) {
  const nx = -ty, ny = tx, ph = k => sd / (7.5 * s) + hash(u.i * 7 + k) * 6.283, lk = clamp((tx + .35) / .2, -1, 1), look = Math.abs(lk) < .3 ? (lk < 0 ? -.3 : .3) : lk;   // horses face right unless the road runs left; they turn (squeeze) briefly
  const side = (d, f) => [[x - nx * d, y - ny * d], [x + nx * d, y + ny * d]].sort((a, b) => a[1] - b[1]).forEach(f);   // the upper one first
  if (WALK[u.kind]) side(15 * s, ([px, py], k) => person(P, px, py, s, { ...WALK[u.kind], hold: u.kind, flag: FLAGS[(u.i + k) % FLAGS.length], phase: ph(k), t, seed: u.i * 2 + k }));
  else if (u.kind === 'riders') side(17 * s, ([px, py], k) => horse(P, px, py, s, { phase: ph(k), look, rider: { robe: (u.i + k) % 2 ? C.red : C.green, hat: (u.i + k) % 2 ? 'sa' : 'jeonrip' } }));
  else if (u.kind === 'king') {
    const groom = ([px, py], k) => person(P, px, py, s, { robe: C.blue, hat: 'cap', phase: ph(k) });
    side(21 * s, (p, k) => { if (k === 0) groom(p, k); });
    horse(P, x, y, s * 1.12, { phase: ph(2), look, cloth: VERM });
    side(21 * s, (p, k) => { if (k === 1) groom(p, k); });
    person(P, x - tx * 34 * s, y - ty * 34 * s, s, { robe: C.red, hat: 'cap', phase: ph(3) }); parasol(P, x - tx * 34 * s + 5 * s, y - ty * 34 * s, s, t);
  } else if (u.kind === 'gama') {   // bearers behind (up the sheet) first, then the poles and the box, then the bearers in front
    const bear = ([a, d], k) => person(P, x + (tx * a + nx * d) * s, y + (ty * a + ny * d) * s, s, { robe: C.green, hat: 'cap', phase: ph(k) });
    [[-36, -11], [-36, 11], [-24, -24], [-24, 24]].forEach((p, k) => bear(p, k));
    for (const d of [-9, 9]) line(P, [[x + (-tx * 46 + nx * d) * s, y + (-ty * 46 + ny * d - 16) * s], [x + (tx * 46 + nx * d) * s, y + (ty * 46 + ny * d - 16) * s]], 2.2 * s, { col: ROLLER });
    palanquin(P, x, y, s * 1.15);
    [[24, -24], [24, 24], [36, -11], [36, 11]].forEach((p, k) => bear(p, k + 4));
  }
  if (u.tag) tag(P, x - nx * 44 * s, y - ny * 44 * s - 26 * s, u.tag, u.i + 11);
}

// ── sets ──
// a tree seen from above: a few round clumps of leaves and a trunk
export function tree(P, x, y, s = 1, seed = 1) {
  const R = mulberry(seed); line(P, [[x, y], [x + (R() - .5) * 4 * s, y - 14 * s]], 1.6 * s, { col: '#6E5A44' });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + R(), r = (6 + R() * 5) * s; fill(P, ell(x + Math.cos(a) * 9 * s, y - 22 * s + Math.sin(a) * 7 * s, r, r * .85, 10), mix(C.green, '#8FB07A', R()), { w: .8 }); }
}
// a low hill as a soft green shape with two contour lines inside
export function hill(P, pts) {
  fill(P, spline(pts, true, 8), C.green, { a: .5, w: 1 });
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  for (const k of [.66, .33]) line(P, pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]), .9, { closed: true, smooth: true, a: .45 });
}
// a palace gate seen from the front: walls, a stone base, three doors under a tiled roof. (x, y): the middle of its base, where the road begins
export function palaceGate(P, x, y, s = 1) {
  at(P, x, y, s, 1, () => {
    for (const d of [-1, 1]) { fill(P, [[d * 150, -46], [d * 520, -46], [d * 520, 0], [d * 150, 0]], '#EDE3CC', { w: 1.1 }); fill(P, [[d * 150, -54], [d * 520, -54], [d * 520, -46], [d * 150, -46]], C.roof, { w: 1 }); }
    fill(P, [[-160, -8], [160, -8], [160, 0], [-160, 0]], C.stone, { w: 1 });
    fill(P, [[-138, -84], [138, -84], [138, -8], [-138, -8]], C.red, { w: 1.1 });
    for (const [cx, w, h] of [[0, 30, 62], [-80, 22, 50], [80, 22, 50]]) fill(P, [[cx - w, -8 - h], [cx + w, -8 - h], [cx + w, -8], [cx - w, -8]], '#4A403A', { w: 1 });
    for (const px of [-138, -110, -50, 50, 110, 138]) line(P, [[px, -84], [px, -8]], 1, { a: .7 });
    fill(P, [[-186, -84], [186, -84], [196, -92], [140, -128], [-140, -128], [-196, -92]], C.roof, { w: 1.2 });
    for (let i = -8; i <= 8; i++) line(P, [[i * 21, -88], [i * 16, -126]], .7, { a: .5 });
    line(P, [[-150, -130], [150, -130]], 3, { a: .8 });
  });
}
// the walls of the new city (화성) seen from the front: a stone wall across the sheet, crenellations, an arched gate under a pavilion roof.
// (x, y): the middle of the wall's foot, where the road ends
export function cityGate(P, x, y, s = 1) {
  at(P, x, y, s, 1, () => {
    fill(P, [[-526, -70], [526, -70], [526, 0], [-526, 0]], C.stone, { w: 1.2 });
    for (let r = 1; r < 4; r++) line(P, [[-526, -r * 17.5], [526, -r * 17.5]], .7, { a: .45 });
    for (let i = -12; i <= 12; i++) fill(P, [[i * 42 - 14, -86], [i * 42 + 14, -86], [i * 42 + 14, -70], [i * 42 - 14, -70]], C.stone, { w: 1 });
    fill(P, [[-120, -100], [120, -100], [120, -70], [-120, -70]], C.stone, { w: 1 });
    fill(P, [[-34, 0], [-34, -42], [-24, -58], [0, -64], [24, -58], [34, -42], [34, 0]], '#4A403A', { w: 1.1 });
    fill(P, [[-100, -150], [100, -150], [100, -100], [-100, -100]], C.red, { w: 1.1 });
    for (const px of [-100, -50, 0, 50, 100]) line(P, [[px, -150], [px, -100]], 1, { a: .7 });
    fill(P, [[-140, -150], [140, -150], [150, -158], [100, -190], [-100, -190], [-150, -158]], C.roof, { w: 1.2 });
    for (let i = -6; i <= 6; i++) line(P, [[i * 21, -154], [i * 15, -188]], .7, { a: .5 });
  });
}
// a red gate of arrow posts (홍살문) over the road: two posts, a beam with a row of spikes
export function redGate(P, x, y, half) {
  for (const d of [-1, 1]) fill(P, [[x + d * half - 3, y - 64], [x + d * half + 3, y - 64], [x + d * half + 3, y], [x + d * half - 3, y]], VERM, { w: .9, a: .85 });
  fill(P, [[x - half - 6, y - 64], [x + half + 6, y - 64], [x + half + 6, y - 58], [x - half - 6, y - 58]], VERM, { w: .9, a: .85 });
  for (let px = x - half + 8; px < x + half - 4; px += 9) line(P, [[px, y - 64], [px, y - 80]], 1.2, { col: VERM });
}
// the bridge of boats (배다리) across a river running left to right, from y0 to y1 at x. k 0..1: the boats row in from both sides one after
// another, then the planks go down across them from the near bank, then the rails and the red gates at both ends. Boats bob a little with t.
export function boatBridge(P, x, y0, y1, k, t, { n = 10, deck = 96 } = {}) {
  const span = y1 - y0, h = span / n;
  for (let i = 0; i < n; i++) {
    const a = clamp((k - i / n * .5) / .28), e = 1 - Math.pow(1 - a, 3); if (a <= 0) continue;
    const from = i % 2 ? 1 : -1, bx = x + from * (1 - e) * 760, by = y0 + h * (i + .5) + Math.sin(t * 1.3 + i * 1.7) * 1.2, L = 120 + (i % 3) * 8, B = h * .42;
    fill(P, [[bx - L, by], [bx - L + 22, by - B], [bx + L - 22, by - B], [bx + L, by], [bx + L - 22, by + B], [bx - L + 22, by + B]], C.wood, { w: 1.1 });
    line(P, [[bx - L + 30, by - B * .45], [bx + L - 30, by - B * .45]], .7, { a: .5 }); line(P, [[bx - L + 30, by + B * .45], [bx + L - 30, by + B * .45]], .7, { a: .5 });
    for (const rx of [-.55, 0, .55]) line(P, [[bx + rx * L, by - B], [bx + rx * L, by + B]], .8, { a: .6 });
    if (a < 1) line(P, [[bx + from * L * 1.05, by + B * .6], [bx + from * L * 1.6, by + B * .9]], 1, { a: .6 * (1 - a) });   // the wake while it rows in
  }
  const pk = clamp((k - .62) / .3), ny = Math.floor(span / 11 * pk);
  for (let j = 0; j < ny; j++) { const py = y0 + j * 11; fill(P, [[x - deck / 2, py], [x + deck / 2, py], [x + deck / 2, py + 9.5], [x - deck / 2, py + 9.5]], '#E3CDA4', { w: .8 }); }
  const rk = clamp((k - .9) / .1);
  if (rk > 0) {
    const { g } = P; g.save(); g.globalAlpha *= rk;
    for (const d of [-1, 1]) { line(P, [[x + d * (deck / 2 + 4), y0], [x + d * (deck / 2 + 4), y1]], 1.4); for (let py = y0 + 20; py < y1; py += 40) line(P, [[x + d * (deck / 2 + 4), py], [x + d * (deck / 2 + 4), py - 12]], 1.2); }
    for (const gy of [y0 - 4, y1 + 26]) redGate(P, x, gy, deck / 2 + 26);
    g.restore();
  }
}

// ── the journey sheet for the demo and the frames: from a palace gate down to the walls of 화성, across a river on boats ──
export const SHEET = { w: 1080, h: 4900, gateY: 560, river: [3060, 3470], cityY: 4640, bridgeX: 540 };
export const ROAD = makeRoad([[540, 560], [540, 760], [330, 980], [270, 1260], [470, 1520], [800, 1760], [820, 2080], [560, 2380], [540, 2700], [540, 3000], [540, 3500], [540, 3780], [330, 4060], [380, 4380], [540, 4640]]);
export const BANK = ROAD.sAtY(SHEET.river[0]);
const SCENERY = (() => {   // trees and hills, placed once from a seed, kept off the road and out of the river
  const R = mulberry(1795), trees = [], free = (x, y, d) => !ROAD.S.some(([a, b]) => Math.hypot(a - x, b - y) < d) && (y < SHEET.river[0] - 60 || y > SHEET.river[1] + 80);
  while (trees.length < 70) { const x = 60 + R() * 960, y = 700 + R() * 3850; if (free(x, y, 95)) trees.push([x, y, .8 + R() * .5, Math.floor(R() * 999)]); }
  trees.sort((a, b) => a[1] - b[1]);
  const hills = [[[30, 1500], [150, 1420], [220, 1560], [160, 1700], [30, 1720]], [[1050, 1100], [960, 1000], [880, 1130], [940, 1260], [1050, 1280]], [[40, 2400], [190, 2300], [300, 2440], [200, 2600], [40, 2620]], [[1050, 2650], [930, 2600], [860, 2760], [960, 2880], [1050, 2880]], [[1050, 3900], [900, 3820], [800, 3960], [900, 4120], [1050, 4140]]];
  return { trees, hills };
})();
// the sheet at moment t: head = how far the front of the procession has walked, bridge = boatBridge's k, view = [y0, y1] the world rows on screen
export function journey(P, { t = 0, head = 0, bridge = 1, view = [-1e9, 1e9] } = {}) {
  const [r0, r1] = SHEET.river, vis = (y, m = 120) => y > view[0] - m && y < view[1] + m;
  page(P, 0, 0, SHEET.w, SHEET.h);
  SCENERY.hills.forEach(h => { if (h.some(([, y]) => vis(y, 200))) hill(P, h); });
  const band = (a, b) => {
    const S = ROAD.S.filter(([, y]) => y >= a && y <= b); if (S.length < 2) return;
    line(P, S, 70, { col: C.road, a: .75 });
    for (const d of [-1, 1]) line(P, S.map(([x, y], i) => { const p = S[Math.max(0, i - 1)], q = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [x - (q[1] - p[1]) / l * 35 * d, y + (q[0] - p[0]) / l * 35 * d]; }), 1, { a: .55 });
  };
  band(SHEET.gateY, r0 - 10); band(r1 + 10, SHEET.cityY);
  if (vis(r0, 300) || vis(r1, 300)) {
    fill(P, [[14, r0 - 26], [SHEET.w - 14, r0 - 26], [SHEET.w - 14, r1 + 26], [14, r1 + 26]], '#EADFBE', { a: .7, w: 0 });   // sandy banks
    water(P, 14, r0, SHEET.w - 14, r1, t, { col: C.water });
    line(P, [[14, r0], [SHEET.w - 14, r0]], 1.1); line(P, [[14, r1], [SHEET.w - 14, r1]], 1.1);
    boatBridge(P, SHEET.bridgeX, r0, r1, bridge, t);
  }
  SCENERY.trees.forEach(([x, y, s, sd]) => { if (vis(y)) tree(P, x, y, s, sd); });
  procession(P, ROAD, head, t, { view });
  if (vis(SHEET.gateY, 200)) palaceGate(P, 540, SHEET.gateY);
  if (vis(SHEET.cityY, 260)) cityGate(P, 540, SHEET.cityY);
}

// the shared sample scene (core/sample-scene.js) as a record painting: light colours in fine lines on white paper, and a little procession
// winding along a road below the hut
export function sample(P) {
  const { g, W, H } = P, road = makeRoad([[-40, 1480], [400, 1470], [620, 1560], [420, 1660], [160, 1700], [300, 1800], [1120, 1790]]);
  drawSample(P, {
    sky: () => { g.fillStyle = C.silk; g.fillRect(0, 0, W, H); page(P, 0, 0, W, H); },
    moon: S => fill(P, S, '#F6EBC2', { w: 1.2 }),
    mountain: (S, ridge) => { fill(P, S, C.green, { a: .55, w: 1.1 }); for (let k = 1; k < 4; k++) line(P, spline(ridge.map(([x, y]) => [x, y + k * 40]), false, 8), 1, { a: .4 }); },
    hill: S => fill(P, S, '#C6D6A6', { a: .6 }),
    ground: S => { fill(P, S, '#EADFBE', { a: .45, w: 0 }); line(P, road.S, 60, { col: C.road, a: .75 }); procession(P, road, road.len - 20, 0, { units: UNITS.slice(0, 22), s: .9 }); },
    house: (part, S) => fill(P, S, { wall: '#F2EAD4', door: '#C9A888', win: C.yellow, roof: '#DCC898' }[part], { w: 1.2 }),
    gotgam: (x, y) => fill(P, ell(x, y, 12, 14, 12), '#E8A070', { w: 1 }),
    tiger: (S, role) => fill(P, S, { body: '#E8C088', legBack: '#D8AC74', belly: '#F6EEDC' }[role], { w: 1.4 }),
    tail: S => fill(P, S, '#E8C088', { w: 1.3 }),
    stripe: (p, w) => line(P, spline(p, false, 8), w * .35, { col: '#4A3A2A' }),
    dot: ([x, y], r) => dot(P, x, y, r * .6, r * .5),
  });
}
