// tvtoon motifs: 90s TV-cartoon characters and sets drawn with cel.js. All characters are original designs.
// Characters take pose objects (joints) and blend with mix(); feet at (x, y), y up is negative.
import { ell, shade } from '../../core/brush.js';
import { cel, ink, dot, eye, bg } from './cel.js';

export const PALETTE = {
  paper: '#F3EAD8', line: '#1A1410', sky: '#9CC9E6', sky2: '#F6D9A8', hill: '#7FB069', hill2: '#5E9455', far: '#A9B8C9',
  thatch: '#D6B06A', wall: '#F4EEDF', skin: '#F7D2B0', coral: '#F0A27E', blue: '#6E8FCB', yellow: '#F6C945', red: '#D9452F',
  indigo: '#3F5D9A', white: '#FFFFFF', gold: '#F2C230', brown: '#8A5A34', green: '#4E8A4A',
};
const C = PALETTE;
export const mix = (a, b, t) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => {
  const x = a[k] ?? b[k], y = b[k] ?? x;
  if (typeof x === 'number' && typeof y === 'number') return [k, x + (y - x) * t];
  if (Array.isArray(x) && Array.isArray(y)) return [k, x.map((v, i) => v + ((y[i] ?? v) - v) * t)];
  return [k, t < .5 ? x : y];
}));
const P0 = (base, p) => ({ ...base, ...(typeof p === 'string' ? {} : p) });
const at = (P, x, y, s, look, f) => { const { g } = P; g.save(); g.translate(x, y); g.scale(s * look, s); f(g); g.restore(); };
const limb = (P, pts, w, col) => { const L = []; const n = pts.length; for (let i = 0; i < n; i++) L.push(pts[i]); const [ax, ay] = pts[0], [bx, by] = pts[n - 1], dx = by - ay, dy = -(bx - ax), d = Math.hypot(dx, dy) || 1, ox = dx / d * w / 2, oy = dy / d * w / 2;
  return cel(P, [[ax + ox, ay + oy], [pts[1][0] + ox, pts[1][1] + oy], [bx + ox, by + oy], [bx - ox, by - oy], [pts[1][0] - ox, pts[1][1] - oy], [ax - ox, ay - oy]], col, { line: 4 }); };

// ── sets (watercolour, no outlines)
export function skyBg(P, top = '#9CC9E6', bottom = '#F6E7C4') {
  const { g, W, H } = P, gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
}
export function hills(P, y, col = C.hill, sd = 1, w = 1400) { bg(P, [[-200, y + 400], [-200, y], [w * .2, y - 140], [w * .45, y - 40], [w * .7, y - 180], [w + 200, y - 20], [w + 200, y + 400]], col, sd); }
export function cloud(P, x, y, s = 1) { for (const [dx, dy, r] of [[-60, 10, 50], [0, -10, 64], [60, 8, 48], [110, 22, 34]]) P.wash(ell(x + dx * s, y + dy * s, r * s, r * .8 * s, 14), '#FFFFFF', { alpha: .9, blur: 4 }); }
export function moon(P, x, y, r) { P.wash(ell(x, y, r * 1.6, r * 1.6, 18), '#FFF2C0', { alpha: .25, blur: 20 }); cel(P, ell(x, y, r, r, 18), '#FFF2C0', { line: 0, noShadow: true }); }
export function tree(P, x, y, s = 1, col = C.green) {
  at(P, x, y, s, 1, () => { cel(P, [[-14, 0], [14, 0], [10, -120], [-10, -120]], C.brown, { line: 4 });
    for (const [dx, dy, r] of [[0, -190, 90], [-70, -140, 60], [70, -145, 62]]) cel(P, ell(dx, dy, r, r * .85, 12), col, { line: 4 }); });
}
export function hut(P, x, y, s = 1) {
  at(P, x, y, s, 1, () => {
    cel(P, [[-160, 0], [160, 0], [160, -130], [-160, -130]], C.wall, { raw: true, line: 5 });
    cel(P, [[-40, 0], [40, 0], [40, -100], [-40, -100]], '#6B4A2E', { raw: true, line: 4 });
    cel(P, [[-210, -110], [-150, -200], [0, -230], [150, -200], [210, -110], [0, -96]], C.thatch, { line: 5 });
    for (let i = 0; i < 6; i++) ink(P, [[-150 + i * 60, -200 + Math.abs(i - 2.5) * 8], [-170 + i * 66, -120]], 2.5, '#9B7A3E');
  });
}

// ── 방울: a small dokkaebi with one horn, a red headband with a little bell, a yellow jacket and a tiny club
export const BANGUL = { armL: [-60, -150, -80, -110], armR: [60, -150, 90, -190], head: 0, mouth: .4, blink: 0, look: [0, 0], hop: 0, bell: 0, club: 0 };
export function bangul(P, x, y, s = 1, { pose = {}, look = 1 } = {}) {
  const j = P0(BANGUL, pose);
  at(P, x, y - j.hop * s, s, look, g => {
    for (const lx of [-26, 26]) { limb(P, [[lx, -100], [lx, -50], [lx, 0]], 28, C.coral); cel(P, ell(lx + 6, 0, 22, 12, 10), C.brown, { line: 4 }); }
    cel(P, [[-58, -90], [58, -90], [50, -60], [-50, -60]], C.indigo, { line: 4 });   // shorts
    cel(P, [[-60, -92], [60, -92], [54, -190], [24, -210], [-24, -210], [-54, -190]], C.yellow, { line: 5 });   // jacket
    ink(P, [[0, -200], [10, -160], [4, -120]], 7, C.red);
    for (const [i, [ex, ey, hx, hy]] of [j.armL, j.armR].entries()) { const sx = i ? 50 : -50; limb(P, [[sx, -190], [ex, ey], [hx, hy]], 26, C.yellow); cel(P, ell(hx, hy, 17, 16, 10), C.coral, { line: 4 }); }
    const [, , hx, hy] = j.armR;   // the club
    g.save(); g.translate(hx, hy); g.rotate(-.5 - j.club * 1.4); cel(P, [[-8, 0], [8, 0], [16, -90], [-16, -90]], '#B07C48', { line: 4 }); for (let k = 0; k < 3; k++) dot(P, (k % 2 ? 7 : -7), -30 - k * 22, 4); g.restore();
    g.save(); g.translate(0, -215); g.rotate(j.head);
    cel(P, ell(0, -90, 92, 86, 18), C.coral, { line: 6 });   // big round head
    for (let i = 0; i < 9; i++) { const a = -2.7 + i * .26; cel(P, [[Math.cos(a) * 70, -90 + Math.sin(a) * 66], [Math.cos(a + .13) * 108, -90 + Math.sin(a + .13) * 100], [Math.cos(a + .26) * 70, -90 + Math.sin(a + .26) * 66]], '#3A2A22', { raw: true, line: 4, noShadow: true }); }
    cel(P, [[-14, -168], [14, -168], [4, -226]], '#FFF4D6', { raw: true, line: 4 });   // one horn
    cel(P, [[-88, -150], [88, -150], [84, -128], [-84, -128]], C.red, { raw: true, line: 4 });   // headband
    g.save(); g.translate(52, -126 + Math.sin(j.bell * 18) * 3); g.rotate(Math.sin(j.bell * 18) * .4); ink(P, [[0, 0], [0, 12]], 3); cel(P, ell(0, 24, 13, 13, 12), C.gold, { line: 3 }); dot(P, 0, 30, 3); g.restore();
    eye(P, -32, -92, 26, { look: j.look, blink: j.blink }); eye(P, 32, -92, 26, { look: j.look, blink: j.blink });
    cel(P, ell(0, -66, 9, 7, 10), '#D9735A', { line: 3, noShadow: true });
    const m = j.mouth; cel(P, [[-34, -46], [34, -46], [14, -46 + 24 * m + 4], [-14, -46 + 24 * m + 4]], '#7A1F14', { line: 4, noShadow: true });
    cel(P, [[16, -46], [26, -46], [21, -32]], '#FFFFFF', { raw: true, line: 2, noShadow: true });   // one fang
    for (const cx of [-58, 58]) P.wash(ell(cx, -62, 14, 9, 10), '#F07A6A', { alpha: .5, blur: 3 });
    g.restore();
  });
}

// ── 깍깍이: a round cartoon magpie
export const KKAK = { beak: 0, wing: 0, hop: 0, look: [0, 0], blink: 0 };
export function kkak(P, x, y, s = 1, { pose = {}, look = 1 } = {}) {
  const j = P0(KKAK, pose);
  at(P, x, y - j.hop * s, s, look, g => {
    cel(P, [[30, -60], [150, -20], [140, 0], [30, -30]], '#203050', { line: 4 });   // tail
    cel(P, ell(0, -70, 70, 62, 16), '#1E1E28', { line: 5 });
    cel(P, ell(-10, -48, 44, 34, 14), C.white, { line: 4, noShadow: true });
    g.save(); g.translate(20, -90); g.rotate(-j.wing * 1.1); cel(P, [[0, 0], [80, 10], [70, 44], [0, 30]], '#2F4C8C', { line: 4 }); ink(P, [[18, 18], [60, 22]], 6, '#FFFFFF'); g.restore();
    eye(P, -30, -100, 20, { look: j.look, blink: j.blink });
    const b = j.beak * 14; cel(P, [[-56, -94], [-100, -86 - b * .4], [-56, -80]], '#F2B23A', { raw: true, line: 3 }); cel(P, [[-56, -78], [-92, -70 + b], [-56, -72]], '#E09A22', { raw: true, line: 3 });
    for (const lx of [-14, 14]) ink(P, [[lx, -12], [lx - 4, 10]], 5, '#E09A22');
  });
}

// ── people: kind (the good woodcutter) or greedy (the elder brother)
export const MAN = { armL: [-60, -200, -50, -130], armR: [60, -200, 50, -130], head: 0, mouth: .2, blink: 0, look: [0, 0], step: 0, smile: .5 };
export function person(P, x, y, s = 1, { pose = {}, look = 1, greedy = false, jige = false, bumps = 0 } = {}) {
  const j = P0(MAN, pose), cloth = greedy ? '#7C90C8' : C.wall;
  at(P, x, y, s, look, g => {
    if (jige) { limb(P, [[-70, -330], [-75, -160], [-80, 0]], 12, C.brown); limb(P, [[-30, -330], [-38, -160], [-44, 0]], 12, C.brown); for (let i = 0; i < 4; i++) cel(P, [[-120, -300 + i * 18], [10, -318 + i * 16], [10, -304 + i * 16], [-120, -286 + i * 18]], '#B98950', { raw: true, line: 3 }); }
    const k = j.step * 12;
    for (const [lx, sg] of [[-26, -1], [26, 1]]) { limb(P, [[lx, -150], [lx + sg * k * .5, -75], [lx + sg * k, 0]], 40, cloth); cel(P, ell(lx + sg * k + 6, 2, 24, 12, 10), '#6B4A2E', { line: 4 }); }
    cel(P, [[-62, -140], [62, -140], [58, -270], [26, -290], [-26, -290], [-58, -270]], cloth, { line: 5 });
    if (greedy) cel(P, [[-62, -150], [62, -150], [62, -170], [-62, -170]], C.red, { raw: true, line: 3, noShadow: true }), cel(P, ell(0, -200, 70, 66, 14), cloth, { line: 5 });   // a big belly
    for (const [i, [ex, ey, hx, hy]] of [j.armL, j.armR].entries()) { const sx = i ? 54 : -54; limb(P, [[sx, -270], [ex, ey], [hx, hy]], 30, cloth); cel(P, ell(hx, hy, 15, 14, 10), C.skin, { line: 4 }); }
    g.save(); g.translate(0, -290); g.rotate(j.head);
    cel(P, ell(0, -62, 60, 64, 16), C.skin, { line: 5 });
    cel(P, [[-58, -80], [-40, -126], [0, -134], [44, -124], [60, -80], [40, -100], [-40, -100]], '#2A2018', { line: 4, noShadow: true });
    cel(P, ell(0, -140, 16, 18, 10), '#2A2018', { line: 4, noShadow: true });   // topknot
    if (greedy) { eye(P, -22, -60, 13, { look: j.look, blink: Math.max(j.blink, .4) }); eye(P, 22, -60, 13, { look: j.look, blink: Math.max(j.blink, .4) }); ink(P, [[-40, -82], [-8, -74]], 5); ink(P, [[8, -74], [40, -82]], 5); ink(P, [[-30, -30], [-8, -36], [8, -36], [30, -30]], 6); }   // scowl and moustache
    else { eye(P, -22, -62, 16, { look: j.look, blink: j.blink }); eye(P, 22, -62, 16, { look: j.look, blink: j.blink }); ink(P, [[-34, -86], [-12, -90]], 4); ink(P, [[12, -90], [34, -86]], 4); }
    const m = j.mouth, sm = j.smile;
    if (m > .15) cel(P, [[-18, -24], [18, -24], [8, -24 + 18 * m], [-8, -24 + 18 * m]], '#7A1F14', { line: 3, noShadow: true });
    else ink(P, [[-16, -24 + (sm < 0 ? 6 : 0)], [0, -24 + sm * 8], [16, -24 + (sm < 0 ? 6 : 0)]], 4);
    for (const cx of [-40, 40]) P.wash(ell(cx, -40, 10, 6, 10), '#F08A7A', { alpha: .45, blur: 3 });
    for (let b = 0; b < bumps; b++) cel(P, ell(-30 + b * 34, -128 - (b % 2) * 10, 20, 18, 12), '#F2A08A', { line: 4 });   // bumps from the club
    g.restore();
  });
}

// ── grown dokkaebi for the feast: big, one horn, shaggy hair, fur vest, studded club. hue: skin colour
export const OGRE = { armL: [-90, -200, -110, -130], armR: [90, -220, 120, -300], head: 0, mouth: .6, blink: 0, step: 0, club: 0, look: [0, 0] };
export function ogre(P, x, y, s = 1, { pose = {}, look = 1, hue = '#E0674F' } = {}) {
  const j = P0(OGRE, pose);
  at(P, x, y, s, look, g => {
    const k = j.step * 14;
    for (const [lx, sg] of [[-34, -1], [34, 1]]) { limb(P, [[lx, -120], [lx + sg * k * .5, -60], [lx + sg * k, 0]], 44, hue); cel(P, ell(lx + sg * k, 2, 28, 12, 10), shade(hue, -.3), { line: 4 }); }
    cel(P, ell(0, -190, 100, 110, 16), hue, { line: 6 });
    cel(P, [[-100, -150], [100, -150], [86, -270], [-86, -270]], '#9B6B3E', { line: 5 });   // fur vest
    for (let i = 0; i < 8; i++) ink(P, [[-84 + i * 24, -150], [-80 + i * 24, -136]], 4, '#6B4626');
    for (const [i, [ex, ey, hx, hy]] of [j.armL, j.armR].entries()) { const sx = i ? 84 : -84; limb(P, [[sx, -250], [ex, ey], [hx, hy]], 40, hue); cel(P, ell(hx, hy, 22, 20, 10), hue, { line: 4 }); }
    const [, , hx, hy] = j.armR;
    g.save(); g.translate(hx, hy); g.rotate(-.4 - j.club * 1.3); cel(P, [[-12, 0], [12, 0], [24, -150], [-24, -150]], '#B07C48', { line: 5 }); for (let q = 0; q < 4; q++) dot(P, q % 2 ? 11 : -11, -50 - q * 26, 5); g.restore();
    g.save(); g.translate(0, -300); g.rotate(j.head);
    cel(P, ell(0, -60, 80, 72, 16), hue, { line: 6 });
    for (let i = 0; i < 11; i++) { const a = -2.9 + i * .26; cel(P, [[Math.cos(a) * 64, -66 + Math.sin(a) * 56], [Math.cos(a + .13) * 104, -66 + Math.sin(a + .13) * 92], [Math.cos(a + .26) * 64, -66 + Math.sin(a + .26) * 56]], '#2A1E18', { raw: true, line: 4, noShadow: true }); }
    cel(P, [[-12, -122], [12, -122], [2, -176]], '#FFF4D6', { raw: true, line: 4 });
    eye(P, -28, -66, 22, { look: j.look, blink: j.blink }); eye(P, 28, -66, 22, { look: j.look, blink: j.blink });
    ink(P, [[-50, -96], [-10, -88]], 7); ink(P, [[10, -88], [50, -96]], 7);
    const m = j.mouth; cel(P, [[-42, -28], [42, -28], [20, -28 + 30 * m + 4], [-20, -28 + 30 * m + 4]], '#7A1F14', { line: 4, noShadow: true });
    for (const fx of [-26, 26]) cel(P, [[fx - 7, -28], [fx + 7, -28], [fx, -12]], '#FFFFFF', { raw: true, line: 2, noShadow: true });
    g.restore();
  });
}

// ── props
export function hazelnut(P, x, y, s = 1) { cel(P, ell(x, y, 16 * s, 14 * s, 10), '#B07C48', { line: 3 }); cel(P, [[x - 12 * s, y - 10 * s], [x + 12 * s, y - 10 * s], [x, y - 22 * s]], '#7FB069', { raw: true, line: 3 }); }
export function gold(P, x, y, s = 1) { for (let i = 0; i < 9; i++) cel(P, ell(x + ((i * 37) % 120 - 60) * s, y - ((i * 23) % 50) * s, 20 * s, 10 * s, 10), i % 3 ? C.gold : '#DADAD2', { line: 3 }); }
