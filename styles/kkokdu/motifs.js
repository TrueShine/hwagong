// kkokdu motifs: the sets and puppets of a string-puppet stage (puppet.js). All puppets and painted scenery are original designs.
// A puppet is carved parts on brass pins (joint), hung on strings (rig, hook); its feet are at (x, y), up is negative, about 600px tall at s = 1.
import { ell, spline, strokePoly } from '../../core/brush.js';
import { mulberry, clamp, seg, eo } from '../../core/lib.js';
import { drawSample } from '../../core/sample-scene.js';
import { wood, paint, stroke, pin, joint, hook, rig, blend, backdrop, floor, proscenium, STAGE, NIGHT, RED, DEEP, GOLD, DARK, CREAM, BOARD } from './puppet.js';

export const PALETTE = {
  night: NIGHT, red: RED, deep: DEEP, gold: GOLD, dark: DARK, cream: CREAM, board: BOARD,
  skin: '#F3DCC0', sick: '#D9C85A', cheek: '#E0505A', yellow: '#F2C94C', crimson: '#C8303A', blue: '#4A7DB8', jade: '#5FA58A',
  purple: '#8E5A9A', navy: '#2E3F6E', ramie: '#E8E2D2', ochre: '#B07A3A', pear: '#E8C35A', leaf: '#5C8A3E', sky: '#A9CBDC',
};
const C = PALETTE;
const HAIR = '#1E140E';

// ── puppets ──
// pose: head, lean, spin (the whole puppet turning round its head strings), arms [shoulder, elbow] and legs [hip, knee] in radians
// (0 hanging down, negative swings toward the way it faces), mouth 0..1, skirt sway, sick 0..1 (a yellowed face), prop 'pole' | 'silk'
export const POSE = { head: 0, lean: 0, spin: 0, armB: [.12, -.15], armF: [.12, -.15], legB: [0, 0], legF: [0, 0], mouth: 0, skirt: 0, sick: 0, prop: null };
export const KIND = {
  bride: { coat: C.yellow, low: C.crimson, tie: '#B0222C', hair: HAIR, skirt: true, saekdong: true, cheeks: 'yeonji' },
  mother: { coat: C.purple, low: C.navy, tie: C.crimson, hair: '#9A948C', skirt: true, pinCol: '#DADADA' },
  father: { coat: C.ramie, low: '#D6CDB6', tie: '#7A6A50', hair: HAIR, robe: true, hat: 'gat', beard: true },
  son: { coat: C.blue, low: '#EDE4CC', tie: '#2E4E80', hair: HAIR, hat: 'sangtu' },
  merchant: { coat: C.ochre, low: '#D8CDB0', tie: '#6A4A20', hair: HAIR, hat: 'paeraengi', mustache: true, bundle: true },
  peddler: { coat: C.jade, low: '#D8CDB0', tie: '#2E5A40', hair: HAIR, hat: 'paeraengi', mustache: true },
};
const SEED = { bride: 10, mother: 40, father: 70, son: 100, merchant: 130, peddler: 160 };
export function puppet(P, kind, x, y, s = 1, pose = {}, { look = 1, bar = [x, 60], tilt = 0 } = {}) {
  const p = { ...POSE, ...pose }, K = KIND[kind], { g } = P;
  let sd = SEED[kind]; const n = () => ++sd;   // a fixed seed for every part, in drawing order
  const skin = blend(C.skin, C.sick, p.sick);
  rig(P, bar, () => {
    g.save(); g.translate(x, y); g.scale(s * look, s);
    g.translate(0, -560); g.rotate(p.spin); g.translate(0, 560);
    g.translate(0, -250); g.rotate(p.lean); g.translate(0, 250);
    const arm = (sx, [a, b], slot) => joint(P, sx, -398, a, () => {
      wood(P, [[-17, -8], [17, -8], [24, 104], [-22, 104]], K.coat, { smooth: false, seed: n() });
      joint(P, 0, 100, b, () => {
        const sl = wood(P, [[-23, 0], [23, 0], [27, 66], [-25, 70]], K.coat, { smooth: false, seed: n() });
        if (K.saekdong) { g.save(); g.clip(sl); ['#C8303A', '#F2C94C', '#3E8A5A', '#4A7DB8', '#F4EEE0', '#C8303A'].forEach((c, i) => { g.fillStyle = c; g.fillRect(-30, 6 + i * 11, 60, 11); }); g.restore(); g.strokeStyle = DARK; g.lineWidth = 2.4; g.stroke(sl); }
        if (p.prop === 'pole' && slot > 0) wood(P, [[-6, 30], [6, 30], [5, 420], [-5, 420]], '#9A6A3A', { smooth: false, seed: 501 });
        wood(P, ell(0, 86, 15, 18, 12), skin, { seed: n(), grain: .4 });
        if (p.prop === 'silk' && slot > 0) { wood(P, [[-56, 74], [56, 74], [56, 104], [-56, 104]], '#3E6EA8', { smooth: false, seed: 502, grain: .2 }); for (let i = 0; i < 6; i++) paint(P, ell(-45 + i * 18, 89, 4, 4, 8), GOLD); stroke(P, [[-56, 74], [-56, 104]], '#F4EEE0', 5, false); }
        hook(P, 0, 86, slot);
      }, 4.5);
    }, 5.5);
    const leg = (hx, [a, b], slot) => joint(P, hx, -252, a, () => {
      wood(P, [[-21, -4], [21, -4], [19, 120], [-19, 120]], K.low, { smooth: false, seed: n() });
      joint(P, 0, 116, b, () => {
        wood(P, [[-18, 0], [18, 0], [15, 108], [-15, 108]], K.low, { smooth: false, seed: n() });
        wood(P, [[-16, 100], [30, 102], [38, 124], [-18, 124]], '#F4EEE0', { seed: n(), grain: .3 });
      }, 4.5);
      hook(P, 0, 110, slot);
    }, 5);
    // behind the body
    if (K.bundle) wood(P, [[-100, -404], [-36, -418], [-26, -300], [-70, -262], [-108, -320]], '#3E6EA8', { seed: n(), grain: .3 });
    arm(-40, p.armB, -1);
    if (K.skirt) {
      for (const [fx, l] of [[-24, p.legB], [22, p.legF]]) { const up = Math.max(0, -l[0]) * 30; wood(P, [[fx - 18, -6 - up], [fx + 26, -8 - up], [fx + 32, 4 - up], [fx - 20, 4 - up]], '#F4EEE0', { seed: n(), grain: .3 }); }
      joint(P, 0, -342, p.skirt, () => {
        wood(P, [[-44, -6], [0, -10], [44, -6], [70, 120], [96, 318], [60, 336], [0, 340], [-60, 336], [-96, 318], [-70, 120]], K.low, { seed: n(), grain: .5 });
        for (let i = -3; i <= 3; i++) stroke(P, [[i * 10, 14], [i * 26, 330]], blend(K.low, '#000000', .25), 2, false);
        paint(P, [[-46, -10], [46, -10], [48, 12], [-48, 12]], '#F4EEE0', { smooth: false, line: 1.5 });
      }, 0);
    } else { leg(-22, p.legB, -.55); leg(22, p.legF, .55); }
    // the body
    const bot = K.skirt ? -334 : -248;
    wood(P, [[-40, -422], [0, -426], [40, -422], [54, -380], [58, bot], [0, bot + 6], [-58, bot], [-54, -380]], K.coat, { seed: n() });
    if (K.robe) wood(P, [[-48, -420], [48, -420], [64, -300], [84, -118], [0, -110], [-84, -118], [-64, -300]], K.coat, { seed: n() });
    stroke(P, [[-26, -420], [6, -374], [28, -420]], DARK, 9, false); stroke(P, [[-26, -420], [6, -374], [28, -420]], '#FBF7EC', 5, false);   // the white collar
    for (const [dx, len] of [[2, 88], [12, 70]]) wood(P, [[dx - 5, -368], [dx + 5, -368], [dx + 7 + (dx - 6) * .3, -368 + len], [dx - 5 + (dx - 6) * .3, -368 + len]], K.tie, { smooth: false, seed: n(), grain: 0, edge: 1.5 });
    wood(P, ell(6, -370, 10, 8, 10), K.tie, { seed: n(), grain: 0, edge: 1.5 });
    if (K.robe) stroke(P, [[-60, -250], [62, -254]], K.tie, 6, false);
    joint(P, 0, -412, p.head, () => head(P, K, kind, p, skin, n), 5);
    arm(40, p.armF, 1);
    g.restore();
  }, { tilt });
}
function head(P, K, kind, p, skin, n) {
  const { g } = P, fx = 10;
  if (K.skirt) {   // the bun at the back, with its long pin
    wood(P, [[-98, -60], [-24, -55], [-24, -48], [-98, -53]], K.pinCol || GOLD, { smooth: false, seed: n(), grain: 0, edge: 1.5 });
    wood(P, ell(-60, -54, 24, 19, 14), K.hair, { seed: n(), grain: .4 });
  }
  wood(P, ell(-44, -58, 10, 15, 10), skin, { seed: n(), grain: 0 });
  wood(P, ell(6, -62, 56, 64, 22), skin, { seed: n(), grain: .35 });
  wood(P, [[-56, -56], [-58, -96], [-32, -126], [8, -132], [44, -120], [60, -90], [58, -70], [30, -98], [2, -102], [-30, -92], [-48, -66]], K.hair, { seed: n(), grain: .4 });
  if (K.skirt) stroke(P, [[2, -128], [4, -102]], '#3A2A20', 2.5, false);
  // the painted face
  const brow = K.beard ? '#F4EEE0' : '#1E140E', bw = K.beard ? 6 : 3.5;
  stroke(P, [[fx - 26, -80], [fx - 16, -86], [fx - 4, -82]], brow, bw); stroke(P, [[fx + 12, -82], [fx + 24, -86], [fx + 34, -80]], brow, bw);
  for (const ex of [fx - 15, fx + 23]) { paint(P, ell(ex, -68, 5.5, 6.5, 10), '#1A1008'); paint(P, ell(ex + 2, -70, 1.6, 1.6, 6), '#FFFFFF'); }
  stroke(P, [[fx + 5, -62], [fx + 9, -46], [fx + 3, -43]], blend(skin, '#000000', .3), 2.5);
  if (K.cheeks === 'yeonji') { for (const cx of [fx - 30, fx + 38]) paint(P, ell(cx, -42, 10, 10, 14), C.cheek); paint(P, ell(fx + 4, -96, 6, 6, 10), C.cheek); }
  else { g.save(); g.globalAlpha *= .35; for (const cx of [fx - 28, fx + 36]) paint(P, ell(cx, -40, 12, 8, 12), C.cheek); g.restore(); }
  if (K.mustache) stroke(P, [[fx - 14, -32], [fx + 4, -36], [fx + 22, -32]], '#1E140E', 4);
  if (p.mouth > .06) { paint(P, ell(fx + 4, -22, 9 + 4 * p.mouth, 2 + 10 * p.mouth, 14), '#6A1418'); paint(P, ell(fx + 4, -22 + 6 * p.mouth, 5 + 2 * p.mouth, 1 + 3 * p.mouth, 10), '#D8606A'); }
  else stroke(P, [[fx - 6, -24], [fx + 4, -19], [fx + 14, -24]], '#B02A30', 3.5);
  if (K.beard) { wood(P, [[fx - 8, -10], [fx + 16, -10], [fx + 12, 26], [fx + 3, 42], [fx - 4, 24]], '#F4EEE0', { seed: n(), grain: .8 }); stroke(P, [[fx - 18, -30], [fx + 4, -34], [fx + 26, -30]], '#F4EEE0', 6); }
  // headgear, and the head strings
  if (K.hat === 'gat') {
    g.save(); g.globalAlpha *= .93; wood(P, [[-26, -112], [38, -112], [34, -182], [-22, -182]], '#17100C', { smooth: false, seed: n(), grain: .3 }); g.restore();
    wood(P, ell(6, -114, 108, 17, 30), '#1A120C', { seed: n(), grain: .2 });
    for (let i = 0; i < 10; i++) paint(P, ell(-50 + i * 2.5, -100 + i * 11, 3.2, 3.2, 8), '#C98A3A');   // the hat's bead string
    hook(P, -90, -116, -.4); hook(P, 100, -116, .4);
  } else {
    if (K.hat === 'sangtu') { wood(P, ell(8, -136, 15, 17, 12), K.hair, { seed: n(), grain: .3 }); stroke(P, [[-8, -140], [24, -142]], GOLD, 3, false); stroke(P, [[-56, -90], [8, -104], [60, -92]], '#0E0A08', 11); }
    if (K.hat === 'paeraengi') {   // a peddler's bamboo hat with its cotton tufts
      wood(P, [[-26, -118], [40, -120], [18, -172], [-4, -172]], '#C9A26A', { seed: n(), grain: 1.2 });
      wood(P, ell(7, -116, 76, 13, 24), '#B88E52', { seed: n(), grain: .8 });
      for (const [cx, cy] of [[-30, -134], [-42, -122], [-20, -124]]) wood(P, ell(cx, cy, 11, 10, 12), '#FBF7EC', { seed: n(), grain: 0, edge: 1.2 });
    }
    hook(P, -40, -118, -.4); hook(P, 50, -118, .4);
  }
}

// ── props and effects ──
export const PEARS = [[-150, -720], [-70, -640], [10, -790], [90, -690], [160, -620], [-110, -560], [40, -580], [140, -770], [-30, -700]];
// a pear: a little carved fruit with a stem and one leaf
export function pear(P, x, y, s = 1, seed = 1) {
  const { g } = P; g.save(); g.translate(x, y); g.scale(s, s);
  stroke(P, [[0, -30], [4, -44]], '#5A3A1A', 4, false); wood(P, [[4, -40], [22, -50], [10, -36]], C.leaf, { seed: seed + 50, grain: 0, edge: 1.2 });
  wood(P, [[0, -34], [12, -26], [18, -6], [22, 12], [12, 26], [-12, 26], [-22, 12], [-18, -6], [-12, -26]], C.pear, { seed, grain: .3 });
  g.restore();
}
// where a dropped pear is τ seconds after it lets go: it falls h px, bounces twice and rolls a little. [dx, dy]
function fall(h, tau, r) {
  const gr = 2800, roll = (r - .5) * 160, dt = 1 / 240; let y = 0, v = 0, s = 0;
  while (s < tau) { v += gr * dt; y += v * dt; if (y > h) { y = h; v = -v * .32; if (Math.abs(v) < 60) v = 0; } s += dt; }
  return [roll * clamp(tau / .9), y];
}
// the pear tree: a flat painted board on a stand, its pears hung on pins. shake 0..1 rocks it; drop = seconds since the pears let go (−1 none)
export function pearTree(P, x, y, s = 1, { t = 0, shake = 0, drop = -1 } = {}) {
  const { g } = P;
  g.save(); g.translate(x, y); g.scale(s, s);
  wood(P, [[-90, -10], [90, -10], [96, 8], [-96, 8]], '#6A4022', { smooth: false, seed: 601 });
  g.save(); g.rotate(Math.sin(t * 34) * shake * .05);
  wood(P, [[-26, 0], [26, 0], [20, -300], [60, -420], [44, -430], [6, -340], [-10, -460], [-30, -456], [-16, -320], [-56, -400], [-70, -390], [-22, -280]], '#7A4A2A', { seed: 602 });
  wood(P, [[-250, -640], [-200, -800], [-80, -880], [60, -890], [190, -820], [260, -680], [220, -540], [100, -470], [-40, -480], [-190, -510]], C.leaf, { seed: 603, grain: .6 });
  const R = mulberry(604);
  for (let i = 0; i < 40; i++) { const a = R() * 6.28, r = R(), lx = Math.cos(a) * r * 200, ly = -680 + Math.sin(a) * r * 160; paint(P, ell(lx, ly, 18, 9, 10, R() * 3), R() < .5 ? '#7FAA54' : '#3E6A2C'); }
  for (const [i, [px, py]] of PEARS.entries()) if (drop < i * .06) { pear(P, px, py, 1.1, 610 + i); pin(P, px + 4, py - 44, 4); }
  g.restore();
  for (const [i, [px, py]] of PEARS.entries()) {
    const tau = drop - i * .06; if (drop < 0 || tau < 0) continue;
    const [dx, dy] = fall(-py - 24 + (i % 3) * 10, tau, mulberry(700 + i)());
    pear(P, px + dx, py + dy, 1.1, 610 + i);
  }
  g.restore();
}
// a puff (the fart, as a stage cloud of painted cotton): k seconds since it burst; it blooms toward dir (radians) and thins away by 1.9s
export function puff(P, x, y, k, { dir = Math.PI, size = 1, seed = 81 } = {}) {
  if (k < 0 || k > 2) return;
  const { g } = P, R = mulberry(seed), grow = eo(k / .45), fade = 1 - seg(k, 1.1, 1.9);
  g.save(); g.globalAlpha *= Math.min(1, fade * 2.5);   // it thins by shrinking, so the blobs never turn into see-through rings
  for (let i = 0; i < 16; i++) {
    const a = dir + (R() - .5) * 1.3, d = (40 + R() * 420) * size * grow, r = (36 + R() * 58) * size * (.35 + .65 * grow) * (1 + k * .25) * (.15 + .85 * fade), up = R();
    const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d * .7 - k * 30 * up;
    paint(P, ell(cx, cy, r, r * .86, 16), blend('#F4ECC4', '#DCD58E', up * .6), { line: 2.2 });
    paint(P, ell(cx - r * .28, cy - r * .3, r * .32, r * .22, 10), 'rgba(255,255,245,.7)');
  }
  g.restore();
}
// gust lines: curling strokes blown along dir from (x, y), k seconds after the burst
export function gust(P, x, y, k, { dir = Math.PI, n = 7, seed = 91, len = 520 } = {}) {
  if (k < 0 || k > 1.2) return;
  const R = mulberry(seed), cs = Math.cos(dir), sn = Math.sin(dir), a = 1 - seg(k, .6, 1.2);
  P.g.save(); P.g.globalAlpha *= a;
  for (let i = 0; i < n; i++) {
    const off = (R() - .5) * 320, d0 = len * eo(k / .5) * (.5 + R() * .6), d1 = d0 * .45, curl = (R() - .5) * 60;
    const pt = d => [x + cs * d - sn * off, y + sn * d + cs * off], [ax, ay] = pt(d1), [bx, by] = pt((d0 + d1) / 2), [ex, ey] = pt(d0);
    stroke(P, [[ax, ay], [bx, by + curl], [ex, ey], [ex - cs * 20, ey + 22]], 'rgba(255,248,225,.9)', 5);
  }
  P.g.restore();
}

// ── painted scenery (each paints the cloth once; backdrop() hangs it) ──
function daub(c, S, col, seed, { line = 'rgba(58,34,20,.75)', lw = 3, smooth = true } = {}) {
  const pts = smooth ? spline(S, true, 8) : S, p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath();
  c.fillStyle = col; c.fill(p); c.save(); c.clip(p);
  const R = mulberry(seed); let a = 1e9, b = 1e9, e = -1e9, f = -1e9; for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); e = Math.max(e, x); f = Math.max(f, y); }
  c.lineCap = 'round';
  for (let i = 0, N = Math.min(400, 10 + (e - a) * (f - b) / 3000); i < N; i++) {   // the scene painter's brush strokes
    const x = a + R() * (e - a), y = b + R() * (f - b), l = 20 + R() * 70;
    c.strokeStyle = R() < .55 ? 'rgba(255,250,235,.10)' : 'rgba(60,30,0,.05)'; c.lineWidth = 6 + R() * 16;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y + (R() - .5) * 14); c.stroke();
  }
  c.restore();
  if (line) { c.strokeStyle = line; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(p); }
}
function cloth(c, w, h, top, bottom) {
  const sk = c.createLinearGradient(0, 0, 0, h); sk.addColorStop(0, top); sk.addColorStop(1, bottom); c.fillStyle = sk; c.fillRect(0, 0, w, h);
  const R = mulberry(5); c.fillStyle = 'rgba(80,60,30,.035)';   // the weave of the cotton
  for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1);
  for (let i = 0; i < 50; i++) { c.fillStyle = `rgba(120,90,40,${.015 + R() * .02})`; c.beginPath(); c.arc(R() * w, R() * h, 20 + R() * 80, 0, 6.283); c.fill(); }
}
function clouds(c, list, seed) { list.forEach(([x, y, s], i) => daub(c, [[x - 80 * s, y], [x - 50 * s, y - 34 * s], [x, y - 50 * s], [x + 54 * s, y - 36 * s], [x + 86 * s, y], [x + 30 * s, y + 14 * s], [x - 40 * s, y + 14 * s]], '#FFFDF4', seed + i, { line: 'rgba(150,140,120,.45)', lw: 2.5 })); }
// the house: a tiled roof with upturned eaves, white walls in wooden frames, paper doors, stone walls and the yard
export function paintHouse(c, w, h) {
  cloth(c, w, h, '#CFE4E6', '#F8ECCB');
  clouds(c, [[180, 150, 1], [720, 110, .8]], 21);
  daub(c, [[-20, 560], [120, 470], [260, 520], [420, 430], [600, 500], [780, 440], [960, 520], [960, 700], [-20, 700]], '#9DB4A0', 22);
  daub(c, [[-20, 820], [960, 820], [960, h], [-20, h]], '#D9C290', 23, { smooth: false });
  daub(c, [[110, 640], [830, 640], [830, 900], [110, 900]], '#F3ECDA', 24, { smooth: false });
  for (const x of [110, 290, 470, 650, 830]) daub(c, [[x - 12, 620], [x + 12, 620], [x + 12, 910], [x - 12, 910]], '#8A5A34', 25 + x, { smooth: false });
  for (const x0 of [310, 490]) {
    daub(c, [[x0, 680], [x0 + 140, 680], [x0 + 140, 890], [x0, 890]], '#F8F1DC', 30 + x0, { smooth: false });
    c.strokeStyle = 'rgba(110,70,40,.75)'; c.lineWidth = 3;
    for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(x0 + k * 35, 680); c.lineTo(x0 + k * 35, 890); c.stroke(); }
    for (let k = 1; k < 6; k++) { c.beginPath(); c.moveTo(x0, 680 + k * 35); c.lineTo(x0 + 140, 680 + k * 35); c.stroke(); }
  }
  daub(c, [[60, 900], [880, 900], [900, 940], [40, 940]], '#7A5030', 40, { smooth: false });
  daub(c, [[30, 640], [80, 560], [200, 520], [470, 500], [740, 520], [860, 560], [910, 640], [820, 610], [470, 600], [120, 610]], '#4E5A6A', 41);
  c.strokeStyle = 'rgba(25,30,40,.55)'; c.lineWidth = 3;
  for (let x = 120; x < 830; x += 22) { c.beginPath(); c.moveTo(x, 512 + Math.abs(x - 470) * .08); c.lineTo(x + (x - 470) * .06, 606); c.stroke(); }
  daub(c, [[20, 650], [120, 616], [470, 610], [820, 616], [920, 650], [470, 640]], '#3A4452', 42);
  for (const [x0, x1] of [[-20, 120], [820, 960]]) {
    daub(c, [[x0, 860], [x1, 860], [x1, 990], [x0, 990]], '#C9B89A', 43 + x0, { smooth: false });
    const R = mulberry(44 + x0); for (let k = 0; k < 9; k++) daub(c, ell(x0 + 20 + R() * (x1 - x0 - 40), 880 + R() * 90, 22, 16, 10), '#A89878', 45 + k + x0);
  }
}
// the road: hills under a wide sky, a winding path, a far village
export function paintRoad(c, w, h) {
  cloth(c, w, h, '#B4D8EA', '#F6EFD4');
  clouds(c, [[200, 170, 1.1], [640, 260, .9], [820, 120, .7]], 51);
  daub(c, [[-20, 620], [160, 520], [340, 580], [560, 470], [760, 540], [960, 480], [960, 760], [-20, 760]], '#8FB08A', 52);
  for (const [x, y] of [[600, 500], [650, 510], [700, 495]]) { daub(c, [[x - 22, y], [x + 22, y], [x + 22, y + 26], [x - 22, y + 26]], '#E8DCC0', x, { smooth: false, lw: 2 }); daub(c, [[x - 30, y + 2], [x, y - 22], [x + 30, y + 2]], '#8A6A4A', x + 1, { smooth: false, lw: 2 }); }
  daub(c, [[-20, 740], [200, 660], [420, 720], [700, 640], [960, 700], [960, h], [-20, h]], '#6E9A5E', 53);
  daub(c, [[380, 660], [470, 656], [560, 760], [520, 880], [700, h], [260, h], [430, 860], [440, 760]], '#E2CC98', 54);
  const R = mulberry(55);
  for (let i = 0; i < 26; i++) { const x = R() * w, y = 720 + R() * 300; if (x > 300 && x < 620) continue; c.strokeStyle = 'rgba(60,90,40,.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 6, y - 16); c.moveTo(x, y); c.lineTo(x + 6, y - 18); c.stroke(); }
}

// the shared sample scene (core/sample-scene.js) as a puppet stage: the night scene painted on the cloth, the tiger a jointed wooden puppet
export function sample(P) {
  const { g, W, H } = P;
  g.fillStyle = NIGHT; g.fillRect(0, 0, W, H);
  const none = () => {};
  backdrop(P, 'sample', c => {
    c.translate(-STAGE.x0, -STAGE.top - 150);
    const f = (S, col, seed) => daub(c, S, col, seed, { smooth: false });
    drawSample({ g: c, W: 1080, H: 1920 }, {
      sky: () => cloth(c, 1080, 1920, '#24305A', '#4A5A86'), moon: S => f(S, '#F2E2A8', 1), mountain: S => f(S, '#34406C', 2), hill: S => f(S, '#2A3460', 3), ground: none,
      house: (part, S) => f(S, { wall: '#D9C8A2', door: '#6A3A22', win: '#E8B84A', roof: '#B08A48' }[part], 4), gotgam: (x, y) => f(ell(x, y, 14, 16, 12), '#D9692E', 5),
      tiger: none, tail: none, stripe: none, dot: none,
    });
  });
  floor(P);
  g.save(); g.translate(0, -110);
  rig(P, [380, 280], () => {
    drawSample(P, {
      sky: none, moon: none, mountain: none, hill: none, ground: none, house: none, gotgam: none,
      tiger: (S, role) => wood(P, S, { body: '#D98A3A', legBack: '#B06A2A', belly: '#F0DDB8' }[role], { seed: S.length + role.length * 7, smooth: false }),
      tail: S => wood(P, S, '#D98A3A', { seed: 9, smooth: false }),
      stripe: (pts, w) => paint(P, strokePoly(spline(pts, false, 8), w * .9, { seed: 15 }), '#2A1A10', { smooth: false }),
      dot: ([x, y], r, role) => { paint(P, ell(x, y, r, r * .8, 12), role === 'eye' ? '#F8F0E0' : '#2A1A10'); if (role === 'eye') paint(P, ell(x + 2, y, r * .45, r * .6, 10), '#2A1A10'); },
    });
    for (const [x, y, s] of [[200, 1300, -1], [450, 1310, 1], [500, 1240, .3]]) { pin(P, x, y, 7); hook(P, x, y, s); }
  });
  g.restore();
  proscenium(P);
}
