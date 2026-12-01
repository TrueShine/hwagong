// 화각공예 motifs: figures painted on the back of horn panels (horn.js). Flat bright colour inside a dark outline, the way the old box
// panels are painted; every character and set here is an original design. Figures stand with their feet at (x, y), up is negative, and
// turn only at their joints (part). look 1 faces right, -1 left.
import { ell, at, part, spline } from '../../core/brush.js';
import { mulberry, clamp, lerp, eo } from '../../core/lib.js';
import { drawSample, MOON, ROOF_STRAW } from '../../core/sample-scene.js';
import { INK, RED, YELLOW, GREEN, WHITE, BLUE, WOOD, STRIP, BONE, AMBER, SKIN, DARK, rect, flat, blob, inkLine, dot, glow, paintOn,
  grid, backdrop, boxFront, strips, panel } from './horn.js';

export const PALETTE = { ink: INK, red: RED, yellow: YELLOW, green: GREEN, white: WHITE, blue: BLUE, wood: WOOD, strip: STRIP, bone: BONE, amber: AMBER, skin: SKIN, dark: DARK };
const C = PALETTE, OCHRE = '#C98A1C', SKY = '#8FB4E0';

// ── small things ──
// a flower seen from the front: five petals, a heart, two leaves
export function flower(P, x, y, s = 1, petal = WHITE, mid = YELLOW, { leaves = true } = {}) {
  if (leaves) for (const d of [-1, 1]) flat(P, ell(x + d * 14 * s, y + 10 * s, 11 * s, 4.5 * s, 10, d * .5), GREEN, { line: 1.6 });
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 - 1.57; flat(P, ell(x + Math.cos(a) * 7 * s, y + Math.sin(a) * 7 * s, 6.5 * s, 4.5 * s, 10, a), petal, { line: 1.4 }); }
  flat(P, ell(x, y, 4 * s, 4 * s, 10), mid, { line: 1.2 });
}
// a cloud: three lobes and a curl
export function cloud(P, x, y, s = 1, col = WHITE) {
  for (const [dx, dy, r] of [[-26, 4, 17], [24, 2, 15], [0, -8, 22]]) flat(P, ell(x + dx * s, y + dy * s, r * s, r * .78 * s, 16), col, { line: 1.8 });
  inkLine(P, spline([[x - 8 * s, y - 2 * s], [x, y - 12 * s], [x + 10 * s, y - 4 * s], [x + 2 * s, y + 2 * s]], false, 6), 1.6);
}
// water: a band of blue with rows of white curling crests that flow (dir 1 right, -1 left) with t. top: a wavy top edge
export function water(P, x0, x1, y0, y1, t, { dir = 1, rows = 3, edge = true, speed = 14, col = BLUE } = {}) {
  const wv = x => y0 + Math.sin(x * .07 + t * 2.2 * dir) * 3;
  const S = edge ? [...Array.from({ length: 25 }, (_, i) => { const x = x0 + (x1 - x0) * i / 24; return [x, wv(x)]; }), [x1, y1 + 4], [x0, y1 + 4]] : rect(x0, y0, x1, y1 + 4);
  flat(P, S, col, { line: edge ? 2 : 0 });
  const step = 40, off = ((t * speed * dir) % step + step) % step;
  for (let j = 0; j < rows; j++) {
    const y = y0 + 16 + j * ((y1 - y0 - 20) / rows), sh = (j % 2) * step / 2;
    for (let i = -1; i <= Math.ceil((x1 - x0) / step); i++) {
      const cx = x0 + i * step + off + sh, r = 7;
      inkLine(P, Array.from({ length: 12 }, (_, k) => { const a = Math.PI * (1 + k / 11 * 1.6), rr = r * (1 - k / 11 * .55); return [cx + Math.cos(a) * rr * dir, y + Math.sin(a) * rr]; }), 2, WHITE);
      inkLine(P, [[cx - 22, y + 1], [cx - r - 2, y]], 2, WHITE);
    }
  }
}
// the magic bead: a white pearl with a blue swirl in a crown of red-and-yellow flames that sway with t
export function bead(P, x, y, r = 12, { t = 0, flame = true } = {}) {
  if (flame) for (let k = 0; k < 7; k++) {   // flames rise: each tongue leaves the pearl's edge and bends upward, swaying with t
    const a = Math.PI * (.05 + k / 6 * .9) + Math.PI, sway = Math.sin(t * 4 + k * 1.7) * r * .25, L = r * (1.5 + .5 * Math.sin(k * 2.1) + .15 * Math.sin(t * 5 + k));
    const bx = x + Math.cos(a) * r, by = y + Math.sin(a) * r, side = Math.cos(a);
    const tip = [bx + side * r * .35 + sway, by - L], mid = [bx + side * r * .55, by - L * .45];
    flat(P, spline([[x + Math.cos(a - .32) * r, y + Math.sin(a - .32) * r], [mid[0] - r * .3, mid[1]], tip, [mid[0] + r * .3, mid[1] + r * .1], [x + Math.cos(a + .32) * r, y + Math.sin(a + .32) * r]], true, 5), k % 2 ? YELLOW : RED, { line: 1.4 });
  }
  flat(P, ell(x, y, r, r, 18), WHITE, { line: 2 });
  inkLine(P, spline([[x - r * .5, y + r * .2], [x - r * .1, y - r * .45], [x + r * .45, y - r * .1], [x + r * .1, y + r * .3]], false, 6), Math.max(1.4, r * .16), SKY);
  dot(P, x - r * .35, y - r * .4, r * .16, '#FFFFFF');
}
// a thatched house (yellow straw) or a tiled one (blue tiles)
export function house(P, x, y, s = 1, { tiled = false } = {}) {
  at(P, x, y, s, 1, () => {
    flat(P, rect(-50, -58, 50, 0), WHITE);
    flat(P, rect(-12, -40, 12, 0), RED);
    flat(P, rect(22, -42, 42, -24), YELLOW, { line: 1.6 });
    if (tiled) { flat(P, [[-72, -54], [-50, -86], [50, -86], [72, -54], [40, -62], [-40, -62]], BLUE); for (let i = -2; i <= 2; i++) inkLine(P, [[i * 20, -84], [i * 26, -60]], 1.6); }
    else { blob(P, [[-68, -54], [-40, -92], [0, -100], [40, -92], [68, -54], [0, -60]], YELLOW); for (let i = -2; i <= 2; i++) inkLine(P, spline([[i * 16, -94], [i * 22, -76], [i * 28, -60]], false, 5), 1.4); }
  });
}
// tufts of grass and small flowers along a ground line
export function tufts(P, x0, x1, y, seed = 3, cols = [WHITE, YELLOW]) {
  const R = mulberry(seed);
  for (let x = x0 + 14; x < x1 - 10; x += 34 + R() * 20) {
    for (const d of [-1, 0, 1]) inkLine(P, [[x, y], [x + d * 6, y - 12 - R() * 6]], 2, GREEN);
    if (R() < .55) flower(P, x + 4, y - 20, .55, cols[Math.floor(R() * cols.length)], RED, { leaves: false });
  }
}

// ── people ──
export const POSE = { arm: 0, head: 0, step: 0, lean: 0, joy: 0 };
// kind 'grandpa' (white clothes, topknot, beard), 'grandma' (yellow jacket, blue skirt, a bun with a pin), 'thief' (the greedy neighbour:
// green jacket, blue trousers, a red headband, running crouched)
export function person(P, x, y, s = 1, pose = {}, { kind = 'grandpa', look = 1 } = {}) {
  const p = { ...POSE, ...pose };
  at(P, x, y, s, look, () => {
    const { g } = P; g.translate(0, -60); g.rotate(p.lean); g.translate(0, 60);
    const legs = kind === 'grandma' ? null : (kind === 'thief' ? BLUE : WHITE);
    const arm = ang => part(P, 14, -98, ang, () => {
      blob(P, [[-8, -4], [12, -8], [36, 8], [32, 22], [2, 16]], kind === 'grandpa' ? WHITE : kind === 'grandma' ? YELLOW : GREEN);
      flat(P, ell(37, 16, 7, 6.5, 10), SKIN, { line: 1.8 });
    });
    if (legs) {
      for (const [lx, a] of [[-10, p.step * .6], [10, -p.step * .6]]) part(P, lx, -58, a, () => {
        flat(P, [[-13, 0], [13, 0], [14, 50], [-12, 52]], legs);
        flat(P, ell(5, 56, 13, 5, 10), INK, { line: 0 });
      });
      flat(P, [[-30, -56], [-32, -92], [-20, -108], [20, -108], [32, -92], [30, -56]], kind === 'thief' ? GREEN : WHITE);
    } else {
      flat(P, [[-36, 2], [-24, -70], [22, -70], [34, 2]], BLUE);
      for (let i = -1; i <= 1; i++) inkLine(P, [[i * 8, -66], [i * 16, 0]], 1.4);
      flat(P, [[-26, -66], [-28, -94], [-18, -108], [18, -108], [28, -94], [26, -66]], YELLOW);
    }
    blob(P, [[2, -90], [12, -70], [6, -66], [-2, -84]], RED);   // the coat string (goreum)
    inkLine(P, [[-14, -106], [4, -88], [16, -104]], 1.6);
    if (kind === 'thief') flat(P, [[-8, -110], [-4, -96], [10, -104], [14, -114]], YELLOW, { line: 1.4 });   // a bag over the shoulder
    part(P, 0, -110, p.head, () => {
      flat(P, ell(4, -20, 19, 21, 16), SKIN);
      if (kind === 'grandpa') {
        blob(P, [[-4, -10], [22, -10], [16, 10], [6, 18], [0, 6]], WHITE);
        blob(P, [[-16, -26], [-14, -40], [4, -44], [20, -36], [22, -28], [6, -34]], INK);
        flat(P, ell(-2, -46, 7, 7, 10), INK, { line: 0 });
        inkLine(P, [[8, -28], [18, -30]], 2.4, WHITE);
      } else if (kind === 'grandma') {
        blob(P, [[-16, -22], [-14, -40], [4, -44], [22, -34], [22, -26], [4, -32]], INK);
        flat(P, ell(-18, -26, 10, 9, 12), INK, { line: 0 });
        inkLine(P, [[-32, -30], [-4, -24]], 2.4, YELLOW);
      } else {
        blob(P, [[-16, -24], [-14, -40], [4, -44], [22, -34], [22, -28], [4, -32]], INK);
        flat(P, [[-17, -34], [22, -36], [22, -28], [-17, -26]], RED, { line: 1.4 });
        inkLine(P, [[-17, -30], [-28, -22]], 2.4, RED);
      }
      if (kind === 'thief') { inkLine(P, [[8, -22], [16, -20]], 2.4); dot(P, 14, -20, 2.2); inkLine(P, spline([[10, -6], [18, -4], [24, -9]], false, 5), 2); }
      else if (p.joy > .5) { inkLine(P, spline([[8, -20], [12, -23], [16, -20]], false, 5), 2); inkLine(P, spline([[10, -8], [16, -4], [21, -9]], false, 5), 2); }
      else { dot(P, 13, -20, 2.4); inkLine(P, [[12, -7], [19, -8]], 2); }
    });
    arm(p.arm);
  });
}

// ── the animals ──
// the dog: yellow with a white belly, brown ears, a red collar, a curled tail. step: legs (walking or paddling); mouth 0..1; head turn;
// tail wag; sit
export function dog(P, x, y, s = 1, { step = 0, mouth = 0, head = 0, tail = 0, look = 1 } = {}) {
  at(P, x, y, s, look, () => {
    const leg = (lx, a, front) => part(P, lx, -48, a, () => { flat(P, [[-9, -4], [9, -4], [8, 40], [-8, 40]], front ? YELLOW : OCHRE); flat(P, ell(2, 42, 11, 5, 10), WHITE, { line: 1.6 }); });
    leg(-40, -step * .6, false); leg(28, step * .6, false);
    part(P, -52, -64, tail, () => blob(P, [[0, 4], [-20, -14], [-22, -40], [-6, -50], [4, -40], [-8, -30], [-4, -14], [8, -4]], YELLOW));
    blob(P, [[-58, -50], [-56, -76], [-20, -86], [30, -86], [56, -70], [58, -46], [30, -34], [-30, -34]], YELLOW);
    blob(P, [[-30, -40], [0, -50], [34, -46], [30, -36], [-20, -36]], WHITE);
    leg(-24, step * .6, true); leg(42, -step * .6, true);
    flat(P, [[38, -88], [56, -92], [60, -78], [42, -72]], RED, { line: 1.6 });   // the collar
    part(P, 50, -84, head, () => {
      flat(P, ell(10, -14, 24, 22, 16), YELLOW);
      flat(P, ell(30, -6, 15, 11, 14), WHITE);
      if (mouth > .05) flat(P, [[22, 2], [44, -2 + mouth * 2], [40, 6 + mouth * 12], [24, 8 + mouth * 6]], RED, { line: 1.6 });
      dot(P, 44, -10, 4.2); dot(P, 16, -20, 3);
      blob(P, [[-4, -30], [-18, -26], [-22, -2], [-12, 4], [-2, -14]], OCHRE);
    });
  });
}
// the cat: white with black patches, pointed ears, a tail up. mouth 0..1; arch 0..1 (back up, fur bristling, for the quarrel); sit; head
export function cat(P, x, y, s = 1, { mouth = 0, arch = 0, head = 0, step = 0, tail = 0, look = 1 } = {}) {
  at(P, x, y, s, look, () => {
    const up = arch * 16;
    const leg = (lx, a) => part(P, lx, -24 - up * .5, a, () => flat(P, [[-6, -2], [6, -2], [6, 24 + up * .5], [-6, 24 + up * .5]], WHITE, { line: 1.8 }));
    leg(-20, step * .5); leg(14, -step * .5);
    part(P, -30, -34 - up, tail, () => blob(P, [[0, 4], [-8, -8], [-14, -36 - arch * 6], [-6, -44 - arch * 6], [2, -34], [4, -4]], WHITE, { line: 1.8 }));
    blob(P, [[-34, -26 - up * .3], [-28, -40 - up], [0, -46 - up * 1.2], [26, -40 - up * .4], [32, -26], [10, -20], [-24, -20]], WHITE, { line: 1.8 });
    blob(P, [[-22, -38 - up], [-8, -44 - up * 1.1], [4, -40 - up], [-8, -32 - up * .6]], INK, { line: 0 });   // a patch
    if (arch > .2) for (let i = 0; i < 5; i++) { const xx = -20 + i * 9, yy = -44 - up * 1.1 + Math.abs(i - 2) * 3; inkLine(P, [[xx, yy], [xx + 2, yy - 6 * arch]], 1.4); }
    leg(-12, -step * .5); leg(22, step * .5);
    part(P, 30, -40, head, () => {
      flat(P, [[-10, -16], [-6, -34], [4, -20]], WHITE, { line: 1.6 }); flat(P, [[8, -20], [18, -34], [20, -14]], WHITE, { line: 1.6 });
      flat(P, ell(6, -8, 15, 13, 14), WHITE, { line: 1.8 });
      blob(P, [[-6, -14], [-2, -20], [6, -18], [2, -10]], INK, { line: 0 });
      if (arch > .5 || mouth > .6) { inkLine(P, [[6, -11], [12, -9]], 2); inkLine(P, [[13, -12], [17, -9]], 2); }
      else { dot(P, 9, -10, 2.6); dot(P, 16, -10, 2.2); }
      if (mouth > .05) flat(P, ell(16, 0, 4, 1 + mouth * 4, 10), RED, { line: 1.2 });
      else inkLine(P, [[12, 0], [18, 0]], 1.4);
      for (const d of [-3, 2]) inkLine(P, [[20, -2 + d], [32, -4 + d * 1.6]], 1);
    });
  });
}
// where the cat's mouth is when the cat stands at (x, y), scale s, facing look (head turn 0): to put the bead in it
export const catMouth = (x, y, s, look) => [x + look * 46 * s, y - 40 * s];
// the carp: red, yellow fins and tail, scales. mouth 0..1; swim: the tail's beat
export function fish(P, x, y, s = 1, { mouth = 0, swim = 0, look = 1, belly = 0, t = 0 } = {}) {
  at(P, x, y, s, look, () => {
    part(P, -44, 0, Math.sin(swim) * .3, () => blob(P, [[4, 0], [-22, -22], [-30, -18], [-22, 0], [-30, 18], [-22, 22]], YELLOW));
    flat(P, [[-6, -18], [10, -36], [20, -18]], YELLOW, { line: 1.6 });
    blob(P, [[-48, 0], [-20, -22], [20, -22], [46, -6], [50, 4 + mouth * 2], [20, 20], [-20, 20]], RED);
    flat(P, [[0, 16], [12, 30], [18, 14]], YELLOW, { line: 1.6 });
    for (let i = 0; i < 3; i++) for (let j = -1; j <= 1; j++) inkLine(P, spline([[-22 + i * 14, j * 10 - 5], [-16 + i * 14, j * 10], [-22 + i * 14, j * 10 + 5]], false, 4), 1.4, YELLOW);
    if (belly > 0) glow(P, -2, 6, 24, belly);
    flat(P, ell(32, -6, 6, 6, 10), WHITE, { line: 1.4 }); dot(P, 33, -6, 2.6);
    if (mouth > .05) flat(P, ell(48, 3, 3 + mouth * 3, 2 + mouth * 6, 10), DARK, { line: 1.4 });
    inkLine(P, spline([[42, 6], [36, 12], [30, 18]], false, 4), 1.2);   // barbel
  });
}
// a burst of water where something falls in: drops flying out, k 0..1
export function splash(P, x, y, k) {
  if (k <= 0 || k >= 1) return;
  const R = mulberry(71), up = Math.sin(k * Math.PI);
  for (let i = 0; i < 9; i++) { const a = -Math.PI * (.15 + .7 * i / 8), d = (14 + R() * 22) * (.4 + k), dx = Math.cos(a) * d, dy = Math.sin(a) * d * up - 4; flat(P, ell(x + dx, y + dy, 4, 6, 8, a + 1.57), WHITE, { line: 1.4 }); }
  inkLine(P, Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 6.283; return [x + Math.cos(a) * 30 * k, y + Math.sin(a) * 6 * k]; }), 2, WHITE);
}
// a quarrel: red jagged sparks between two faces, flickering with t (the same t, the same sparks)
export function sparks(P, x, y, t, k = 1) {
  if (k <= 0) return;
  const ph = Math.floor(t * 6) % 2;
  for (let i = 0; i < 4; i++) {   // four little bolts flying out from the middle, the set flipping six times a second
    const a = -Math.PI / 2 + (i - 1.5) * .7 + ph * .18, L = (30 + (i % 2) * 10) * k, c = Math.cos(a), s = Math.sin(a), nx = -s * 6, ny = c * 6;
    const p = u => [x + c * L * u, y + s * L * u];
    const [a1, a2, a3] = [p(.35), p(.6), p(1)];
    flat(P, [[x + nx * .3, y + ny * .3], [a1[0] + nx, a1[1] + ny], [a1[0] - nx * .2, a1[1] - ny * .2], [a2[0] + nx * .8, a2[1] + ny * .8], [a2[0] - nx * .4, a2[1] - ny * .4], a3, [a2[0] - nx * 1.2, a2[1] - ny * 1.2], [a2[0] + nx * .1, a2[1] + ny * .1], [a1[0] - nx * 1.1, a1[1] - ny * 1.1], [x - nx * .3, y - ny * .3]], i % 2 ? YELLOW : RED, { line: 1.6 });
  }
}
// weed under water, swaying with t
export function weed(P, x, y, h, t, ph = 0) {
  const S = Array.from({ length: 7 }, (_, i) => { const v = i / 6; return [x + Math.sin(t * 1.4 + ph + v * 2) * 8 * v, y - h * v]; });
  const L = S.map(([a, b], i) => [a - 5 * (1 - i / 6), b]), Rr = S.map(([a, b], i) => [a + 5 * (1 - i / 6), b]).reverse();
  flat(P, [...L, ...Rr], GREEN, { line: 1.6 });
}

// ── the box of 「개와 고양이와 구슬」: nine panels on a wooden box front, the story read in a snake (left to right, then back, then on) ──
export const BOX = grid();
// the story's order → the cell it sits in (row-major cells); and each panel's ground and border colour
export const ORDER9 = [0, 1, 2, 5, 4, 3, 6, 7, 8];
const LOOK = [[RED, YELLOW], [YELLOW, RED], [GREEN, WHITE], [YELLOW, RED], [RED, YELLOW], [WHITE, BLUE], [BLUE, WHITE], [GREEN, WHITE], [WHITE, BLUE]];
export const cellOf = i => BOX.cells[ORDER9[i]];
export const centre = i => { const [a, b, c, d] = cellOf(i); return [(a + c) / 2, (b + d) / 2]; };
// the falling bead's path in world coordinates, k 0..1 (from the cat's mouth in panel 6, into the river, through the strip, down into panel 7)
export const SURFACE = .35;   // dropPath(SURFACE): where the bead meets the water
export function dropPath(k) {
  const [x0, y0] = DROP0(), [, cy0] = cellOf(6), endY = cy0 + 175, yWater = cellOf(5)[1] + WATER6;
  const xl = x0 - 66, yl = yWater + 22;   // it hops out of the open mouth, over the dog's neck, and drops in front of its chest
  if (k < SURFACE) { const u = k / SURFACE; return [lerp(x0, xl, u), lerp(y0, yl, u * u) - 46 * Math.sin(Math.PI * Math.min(1, u * 1.15))]; }
  const u = (k - SURFACE) / (1 - SURFACE); return [xl + Math.sin(u * 7) * 10 * (1 - u), lerp(yl, endY, u)];
}
// where the cat on the dog's back in panel 6 holds the bead
const RIDE = { x: 150, y: 300, s: 1 }, WATER6 = 248;
const riderAt = (x, y, s, look) => [x - look * 34 * s, y - 76 * s];
function DROP0() { const [a, b] = cellOf(5), [cx, cy] = riderAt(RIDE.x, RIDE.y, RIDE.s, -1); return catMouth(a + cx, b + cy, RIDE.s * .9, -1); }

// st: { t, paint: [9 levels 0..1], beadHome 0..1, joy, run, swim, lift, talk (the dog's mouth), answer (the cat's mouth), drop 0..1 (-1 not
// yet), splash 0..1, fish 0..1 (swimming in), gulp 0..1, fight 0..1, pop 0..1 (the bead out of the fish), hold 0..1 }
export function hornBox(P, st) {
  const { g } = P, t = st.t ?? 0, pt = st.paint ?? Array(9).fill(1), sw = Math.sin(t * 6);
  const corners = (w, col) => { for (const x of [22, w - 22]) flower(P, x, 22, .55, col, RED, { leaves: false }); };
  const local5 = ([x, y]) => [x - cellOf(5)[0], y - cellOf(5)[1]];
  boxFront(P, BOX);
  const S = [
    // 1 — the old couple and the bead, at home
    (w, h) => {
      cloud(P, 222, 66, .8); house(P, 70, 176, .8);
      blob(P, [[-10, 292], [80, 284], [200, 290], [300, 282], [300, 370], [-10, 370]], GREEN); tufts(P, 0, w, 296, 5);
      const b = st.beadHome ?? 1, j = st.joy ?? 0, sad = 1 - b;
      person(P, 78, 318, 1.15, { arm: lerp(-.35, .55, sad) - j * 1.1, head: sad * .25 - j * .15, joy: j }, { kind: 'grandpa' });
      person(P, 212, 318, 1.1, { arm: lerp(-.35, .55, sad) - j * 1.1, head: sad * .25 - j * .15, joy: j }, { kind: 'grandma', look: -1 });
      if (b > 0) { glow(P, 145, 196, 80 * b, b * (.75 + .25 * Math.sin(t * 3))); bead(P, 145, 196 - (1 - b) * 20, 15 * b, { t }); }
    },
    // 2 — the greedy neighbour runs off with it
    (w, h) => {
      house(P, 34, 206, .6); cloud(P, 210, 60, .6);
      blob(P, [[-10, 296], [120, 290], [200, 300], [300, 290], [300, 370], [-10, 370]], GREEN);
      water(P, 170, 300, 318, h, t, { rows: 1 });
      tufts(P, 0, 160, 300, 9);
      const r = st.run ?? 0, x = lerp(70, 176, r), stride = r > 0 && r < 1 ? Math.sin(t * 12) : .4;
      for (let i = 0; i < 3; i++) { const k = ((t * 2 + i / 3) % 1); if (r > 0 && r < 1) cloud(P, x - 56 - k * 40, 306 - i * 8, .25 + k * .2); }
      person(P, x, 318, 1.1, { step: stride, lean: .28, arm: -.15, head: -.1 }, { kind: 'thief' });
      bead(P, x + 56, 208, 12, { t });
    },
    // 3 — the dog swims the river with the cat on its back
    (w, h) => {
      cloud(P, 70, 70, .7); house(P, 226, 150, .55, { tiled: true });
      water(P, 0, w, 196, h, t, { rows: 4 });
      const x = lerp(84, 156, st.swim ?? 0), y = 300 + sw * 2;
      dog(P, x, y, 1, { step: Math.sin(t * 7), head: -.1, tail: .2 });
      cat(P, ...riderAt(x, y, 1, 1), .9, { head: -.1 });
      water(P, 0, w, WATER6, h, t + 1.3, { rows: 2 });
    },
    // 4 — at the neighbour's house the cat has the bead back
    (w, h) => {
      house(P, 214, 236, .9, { tiled: true }); cloud(P, 76, 64, .7);
      blob(P, [[-10, 290], [100, 284], [200, 292], [300, 286], [300, 370], [-10, 370]], GREEN); tufts(P, 0, w, 296, 11, [WHITE, RED]);
      const l = st.lift ?? 0, hop = Math.sin(Math.PI * clamp(l * 1.4)) * 18;
      dog(P, 62, 318, .95, { tail: Math.sin(t * 9) * .3, head: -.15, mouth: .3 });
      const cy = 318 - hop; cat(P, 222, cy, 1.1, { head: -.35 * l, look: -1 });
      const [mx, my] = catMouth(222, cy, 1.1, -1); bead(P, mx - 8, my + 2 - 6 * l, 11, { t });
    },
    // 5 — swimming home: "have you got it?"
    (w, h) => {
      cloud(P, 214, 60, .7); cloud(P, 60, 96, .5);
      water(P, 0, w, 196, h, t, { rows: 4, dir: -1 });
      const x = 158, y = 300 + sw * 2;
      dog(P, x, y, 1, { step: Math.sin(t * 7), mouth: st.talk ?? 0, head: .1 - .25 * (st.ask ?? 0), look: -1, tail: .2 });
      const [cx, cy] = riderAt(x, y, 1, -1); cat(P, cx, cy, .9, { look: -1 });
      const [mx, my] = catMouth(cx, cy, .9, -1); bead(P, mx, my, 10, { t });
      water(P, 0, w, WATER6, h, t + 1.3, { rows: 2, dir: -1 });
    },
    // 6 — "yes!" and the bead falls
    (w, h) => {
      cloud(P, 200, 64, .7);
      water(P, 0, w, 196, h, t, { rows: 3, dir: -1 });
      const x = RIDE.x, y = RIDE.y + sw * 2 * (1 - clamp((st.drop ?? -1) + 1));
      const after = clamp(((st.drop ?? -1) - SURFACE) * 4);
      dog(P, x, y, RIDE.s, { step: Math.sin(t * 7) * (1 - after * .7), head: .1 - .5 * after, mouth: after * .7, look: -1, tail: .2 });
      const [cx, cy] = riderAt(x, y, RIDE.s, -1); cat(P, cx, cy, RIDE.s * .9, { look: -1, mouth: st.answer ?? 0, head: .25 * after });
      if ((st.drop ?? -1) < 0) { const [mx, my] = catMouth(cx, cy, RIDE.s * .9, -1); bead(P, mx, my, 10, { t }); }
      water(P, 0, w, WATER6, h, t + 1.3, { rows: 2, dir: -1 });
    },
    // 7 — under the water: the bead sinks, a carp swallows it
    (w, h) => {
      for (let j = 0; j < 6; j++) inkLine(P, Array.from({ length: 13 }, (_, i) => [i * 24, 40 + j * 52 + Math.sin(i * .9 + t * 1.5 + j) * 4]), 1.6, SKY);
      flat(P, [[-10, 330], [80, 322], [180, 332], [300, 320], [300, 370], [-10, 370]], YELLOW);
      for (const [x, y, r] of [[40, 336, 9], [120, 340, 7], [230, 334, 10], [262, 344, 6]]) flat(P, ell(x, y, r, r * .7, 10), WHITE, { line: 1.6 });
      for (const [x, hh, ph] of [[24, 110, 0], [52, 80, 1], [250, 120, 2], [272, 76, 3]]) weed(P, x, 334, hh, t, ph);
      for (let i = 0; i < 4; i++) { const k = (t * .35 + i / 4) % 1; flat(P, ell(200 + i * 14 + Math.sin(k * 9) * 4, 320 - k * 300, 3 + i % 2, 3 + i % 2, 8), WHITE, { line: 1.2 }); }
      const f = st.fish ?? 0, gp = st.gulp ?? 0;
      const bx = dropPath(1)[0] - cellOf(6)[0] + 44;   // the fish's mouth comes to the bead
      if (f > 0) fish(P, lerp(380, bx, f) - eo(gp) * 30, 200 + gp * 12, .95, { look: -1, swim: t * 8, mouth: f > .7 && gp < .25 ? Math.sin(clamp((f - .7) / .3 + gp * 4) * Math.PI) : 0, belly: gp > .2 ? .6 * (.7 + .3 * Math.sin(t * 3)) : 0, t });
    },
    // 8 — on the bank they blame each other
    (w, h) => {
      water(P, 0, w, 44, 104, t, { rows: 1 });
      flat(P, [[-10, 104], [300, 104], [300, 96], [-10, 96]], GREEN, { line: 2 });
      blob(P, [[-10, 296], [110, 288], [200, 298], [300, 290], [300, 370], [-10, 370]], YELLOW); tufts(P, 0, w, 300, 17, [WHITE, RED]);
      const f = st.fight ?? 0, a = Math.sin(t * 8) > 0;
      dog(P, 60, 316, .95, { mouth: f * (a ? .9 : .2), head: -.1 + (a ? -.08 : 0) * f, tail: -.3 * f, step: f * .2 });
      cat(P, 238, 318, 1.1, { look: -1, arch: f, mouth: f * (a ? .2 : .9), tail: .3 * f });
      sparks(P, 168, 200, t, f);
    },
    // 9 — the cat finds the bead in a fish's belly
    (w, h) => {
      cloud(P, 210, 62, .7); flower(P, 250, 250, .8, RED, YELLOW);
      flat(P, [[-10, 262], [300, 256], [300, 300], [-10, 304]], GREEN);
      water(P, 0, w, 298, h, t, { rows: 1 });
      tufts(P, 0, 120, 268, 23, [RED, YELLOW]);
      const p = st.pop ?? 0, hd = st.hold ?? 0;
      fish(P, 200, 266, .95, { look: -1, mouth: .2 });
      const cy = 274 - Math.sin(Math.PI * clamp(hd * 1.3)) * 14; cat(P, 80, cy, 1.1, { head: -.3 * hd, mouth: p > 0 && hd < .5 ? .3 : 0 });
      if (p > 0) {
        const [mx, my] = catMouth(80, cy, 1.1, 1), u = clamp(p), bx = lerp(196, mx + 8, u), by = lerp(270, my + 2, u) - Math.sin(Math.PI * u) * 70;
        glow(P, bx, by, 60, .8 + .2 * Math.sin(t * 3)); bead(P, bx, by, 11, { t });
      }
    },
  ];
  S.forEach((f, i) => {
    const [ground, border] = LOOK[i];
    panel(P, cellOf(i), ground, (w, h) => {
      paintOn(P, 1, () => corners(w, ground === WHITE ? RED : WHITE));
      paintOn(P, pt[i], () => f(w, h), { n: 70 });
      if ((i === 5 || i === 6) && (st.drop ?? -1) >= 0 && (st.drop ?? -1) < 1 && !(i === 6 && (st.gulp ?? 0) > .25)) {   // the falling bead, in both panels it passes
        const [x, y] = dropPath(st.drop), [a, b] = cellOf(i); bead(P, x - a, y - b, 10, { t, flame: st.drop < SURFACE });
      }
      if (i === 5) splash(P, ...local5(dropPath(SURFACE)), st.splash ?? 0);
      if (i === 6 && (st.drop ?? -1) >= 1 && (st.gulp ?? 0) <= .25) { const [x, y] = dropPath(1), [a, b] = cellOf(6); bead(P, x - a, y - b, 10, { t, flame: false }); }
    }, { border, seed: i + 1, t });
  });
  strips(P, BOX);
}

// the shared sample scene (core/sample-scene.js) painted on horn panels: a row of small flower-and-bird panels above and below, the scene
// on one tall panel between, on a wooden front
export function sample(P) {
  const { g, W, H } = P, G = { box: [24, 40, W - 24, H - 40], cells: [], strip: 12 };
  backdrop(P);
  const top = [0, 1, 2, 3].map(c => [48 + c * 252, 64, 48 + c * 252 + 240, 230]), bot = [0, 1, 2, 3].map(c => [48 + c * 252, 1620, 48 + c * 252 + 240, 1856]);
  G.cells = [...top, [48, 242, 1032, 1608], ...bot];
  g.fillStyle = WOOD; g.fillRect(24, 40, W - 48, H - 80);
  const deco = [[RED, WHITE], [GREEN, YELLOW], [YELLOW, RED], [BLUE, WHITE]];
  [...top, ...bot].forEach((c, i) => panel(P, c, deco[i % 4][0], (w, h) => { flower(P, w * .3, h * .5, 2, deco[i % 4][1], RED); cloud(P, w * .72, h * .36, .8); }, { border: deco[i % 4][1], seed: 30 + i }));
  const S = (pts, col) => flat(P, pts, col, { line: 3 });
  panel(P, G.cells[4], RED, () => {
    g.translate(-48, -242);
    drawSample(P, {
      sky: () => { cloud(P, 230, 560, 3); cloud(P, 420, 760, 2); },
      moon: pts => { S(pts, WHITE); S(ell(MOON.x, MOON.y, 102, 102, 40), YELLOW); },
      mountain: (Sh, ridge) => { S(Sh, GREEN); for (let k = 1; k < 4; k++) inkLine(P, spline(ridge.map(([x, y]) => [x, y + k * 34]), false, 8), 3, WHITE); },
      hill: (Sh, ridge) => { S(Sh, '#1F6A3C'); inkLine(P, spline(ridge.map(([x, y]) => [x, y + 30]), false, 8), 3, YELLOW); },
      ground: Sh => S(Sh, YELLOW),
      house: (pt, Sh) => { S(Sh, { wall: WHITE, door: RED, win: YELLOW, roof: '#E09A2A' }[pt]); if (pt === 'roof') ROOF_STRAW.forEach(p => inkLine(P, spline(p, false, 6), 1.8)); },
      gotgam: (x, y) => { S(ell(x, y, 15, 17, 12), '#E8501E'); },
      tiger: (Sh, role) => S(Sh, { body: YELLOW, legBack: '#D8961E', belly: WHITE }[role]),
      tail: Sh => S(Sh, YELLOW),
      stripe: (pts, w) => inkLine(P, spline(pts, false, 8), w * .8),
      dot: ([x, y], r, role) => role === 'eye' ? (S(ell(x, y, r * 1.3, r, 12), WHITE), dot(P, x + 2, y, r * .6)) : dot(P, x, y, r),
    });
  }, { border: YELLOW, seed: 40 });
  strips(P, { ...G, cells: [G.cells[4]] });
}
