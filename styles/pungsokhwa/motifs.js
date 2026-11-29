// Pungsokhwa (genre painting) motifs drawn with brush.js: ink lines over soft washes, people first, the paper left empty.
// Two brush settings: HONG (thick, fast, dry — common people, markets, humour) and SHIN (thin, even, brighter colour — women,
// gentlemen, scenery). People take a pose: a name from POSES or an object of joints, blended with mix().
import { spline, ell, kit } from '../../core/brush.js';

export const PALETTE = {
  paper: '#EFE6D2', ink: '#1E1A16', indigo: '#4E78A8', yellow: '#E8C35A', red: '#B8322A', leaf: '#7FA06A', tan: '#C9A36A',
  slate: '#C3CDD2', skin: '#E9C39A', hair: '#2B2622', white: '#F2EEE4',
};
const C = PALETTE;
export const HONG = { w: 6.5, t0: .05, t1: .55, jit: .45, dry: .35, wash: .3 };
export const SHIN = { w: 2.6, t0: .15, t1: .3, jit: .12, dry: 0, wash: .5 };

// blend two poses (names from POSES or joint objects): numbers and [arrays of numbers] are interpolated,
// a key missing on one side takes the other side's value, anything else switches at the middle
export const mix = (a, b, t) => {
  if (typeof a === 'string') a = POSES[a]; if (typeof b === 'string') b = POSES[b];
  return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => {
    const x = a[k] ?? b[k], y = b[k] ?? x;
    if (typeof x === 'number' && typeof y === 'number') return [k, x + (y - x) * t];
    if (Array.isArray(x) && Array.isArray(y)) return [k, x.map((v, i) => v + ((y[i] ?? v) - v) * t)];
    return [k, t < .5 ? x : y];
  }));
};

// While a figure is drawn with { reveal }, its ink lines are drawn first (reveal 0..0.6) and its washes come in after (0.5..1)
const clamp01 = x => Math.max(0, Math.min(1, x)), rv = P => kit(P, 'reveal', () => ({ k: 1 }));   // the figure's reveal, on the painter
const lineR = P => clamp01(rv(P).k / .6), washR = P => clamp01((rv(P).k - .5) / .5);
function revealing(P, k, f) { const R = rv(P), old = R.k; R.k = k; try { f(); } finally { R.k = old; } }
const wash = (P, pts, col, o = {}) => P.wash(pts, col, { ...o, reveal: (o.reveal ?? 1) * washR(P) });
const brushR = (P, pts, w, col, o = {}) => P.brush(pts, w, col, { ...o, reveal: (o.reveal ?? 1) * lineR(P) });

// one ink line in the given style; k scales the width
export const line = (P, pts, st, k = 1, seed = 1, reveal = 1) => P.brush(pts, st.w * k, C.ink, { seed, t0: st.t0, t1: st.t1, jit: st.jit, dry: st.dry, min: .15, reveal: reveal * lineR(P) });

// arms: [elbowX, elbowY, handX, handY] from the shoulder, in the figure's own frame (y up is negative)
export const POSES = {
  stand: { armL: [-50, -200, -42, -140], armR: [52, -200, 46, -140], head: 0, mouth: 0, smile: .3, lean: 0, step: 0 },
  point: { armL: [-50, -200, -42, -140], armR: [60, -250, 120, -290], head: 0, mouth: .2, smile: .6, lean: .03, step: 0 },
  raise: { armL: [-60, -230, -30, -160], armR: [60, -300, 70, -400], head: -.05, mouth: .5, smile: .9, lean: 0, step: 0 },
  sing: { armL: [-70, -270, -110, -330], armR: [70, -270, 110, -330], head: -.12, mouth: .9, smile: .6, lean: -.03, step: 0 },
  dance: { armL: [-80, -300, -60, -400], armR: [80, -240, 130, -220], head: .1, mouth: .7, smile: 1, lean: .08, step: 1 },
  bow: { armL: [-30, -190, 10, -170], armR: [30, -190, 20, -168], head: .3, mouth: 0, smile: .2, lean: .25, step: 0 },
  afraid: { armL: [-70, -250, -60, -320], armR: [70, -250, 60, -320], head: -.15, mouth: .8, smile: -.6, lean: -.1, step: 0 },
  read: { armL: [-40, -200, 0, -230], armR: [40, -200, 30, -232], head: .15, mouth: .3, smile: .3, lean: .04, step: 0 },
};
const pose = p => ({ ...POSES.stand, ...(typeof p === 'string' ? POSES[p] : p) });

// a face turned three-quarters to the right; smile -1..1, mouth 0..1 (open)
export function face(P, cx, cy, st, { smile = .3, mouth = 0, sd = 0, beard = false } = {}) {
  wash(P, ell(cx, cy, 27, 31, 14), C.skin, { alpha: st.wash + .15, blur: 2 });
  line(P, [[cx - 24, cy - 18], [cx - 27, cy + 8], [cx - 12, cy + 30], [cx + 10, cy + 30]], st, .45, sd + 1);
  line(P, [[cx + 2, cy - 8], [cx + 12, cy - 10 - smile * 2]], st, .35, sd + 2);
  line(P, [[cx + 16, cy - 2], [cx + 22, cy + 6], [cx + 16, cy + 8]], st, .3, sd + 3);
  if (mouth > .15) { wash(P, ell(cx + 9, cy + 17, 6, 3 + mouth * 7, 10), '#7A2A22', { alpha: .8, blur: 1 }); line(P, [[cx + 3, cy + 14], [cx + 15, cy + 14]], st, .25, sd + 4); }
  else line(P, [[cx + 2, cy + 16 - smile * 2], [cx + 10, cy + 18 + smile * 4], [cx + 16, cy + 14 - smile * 2]], st, .3, sd + 4);
  line(P, [[cx - 2, cy - 18 + Math.min(0, smile) * 3], [cx + 14, cy - 20 - Math.min(0, smile) * 4]], st, .3, sd + 5);
  if (beard) { wash(P, [[cx - 14, cy + 22], [cx + 18, cy + 22], [cx + 10, cy + 70], [cx - 4, cy + 80]], C.white, { alpha: .9, blur: 2 });
    for (let i = 0; i < 4; i++) line(P, [[cx - 8 + i * 7, cy + 26], [cx - 6 + i * 6, cy + 70 - i * 6]], { ...st, w: 1.6 }, 1, sd + 30 + i); }
}

function sleeves(P, j, st, colour, sd) {
  for (const [i, [ex, ey, hx, hy]] of [j.armL, j.armR].entries()) {
    const sx = i ? 40 : -42, sy = -262;
    wash(P, [[sx - 14, sy], [ex - 14, ey], [hx - 10, hy], [hx + 12, hy], [ex + 16, ey], [sx + 16, sy]], colour, { alpha: st.wash, blur: 3, raw: true });
    line(P, [[sx - 14, sy], [ex - 16, ey], [hx - 12, hy]], st, .8, sd + 20 + i); line(P, [[sx + 16, sy + 10], [ex + 14, ey + 4], [hx + 12, hy]], st, .6, sd + 22 + i);
    wash(P, ell(hx, hy + 8, 11, 10, 10), C.skin, { alpha: .55, blur: 2 }); line(P, [[hx - 9, hy + 4], [hx - 6, hy + 16], [hx + 6, hy + 18]], st, .35, sd + 24 + i);
  }
}
function legs(P, st, robe, step, sd) {
  const k = step * 10;
  wash(P, [[-46 - k, 0], [-6 - k, 0], [-2, -150], [-54, -150]], robe, { alpha: st.wash, blur: 4, raw: true }); wash(P, [[4 + k, 0], [42 + k, 0], [52, -150], [0, -150]], robe, { alpha: st.wash, blur: 4, raw: true });
  line(P, [[-50, -145], [-48 - k * .5, -60], [-42 - k, -4]], st, 1, sd); line(P, [[-6, -110], [-8 - k, -4]], st, .7, sd + 1); line(P, [[48, -145], [46 + k * .5, -60], [40 + k, -4]], st, 1, sd + 2);
  line(P, [[-44 - k, -14], [-8 - k, -12]], st, .5, sd + 3); line(P, [[4 + k, -12], [40 + k, -14]], st, .5, sd + 4);
  wash(P, ell(-26 - k, 4, 22, 8), '#9C7A4E', { alpha: .5, blur: 2 }); wash(P, ell(24 + k, 4, 22, 8), '#9C7A4E', { alpha: .5, blur: 2 });
}
function jacket(P, st, sd) {
  wash(P, [[-55, -140], [55, -140], [50, -250], [20, -275], [-25, -275], [-52, -250]], C.white, { alpha: st.wash, blur: 4, raw: true });
  line(P, [[-52, -250], [-56, -195], [-54, -140]], st, .9, sd + 5); line(P, [[50, -250], [55, -195], [54, -140]], st, .9, sd + 6);
  line(P, [[-25, -275], [4, -232], [30, -200]], st, .6, sd + 7); line(P, [[-54, -142], [54, -140]], st, .6, sd + 8);
}
function topknot(P, st, sd, grey = false) {
  const hc = grey ? '#8C8781' : C.hair;
  wash(P, [[-26, -336], [-14, -350], [12, -352], [30, -338], [28, -326], [-24, -326]], hc, { alpha: .8, blur: 2, raw: true });
  wash(P, ell(4, -360, 10, 12, 10), hc, { alpha: .85, blur: 1 }); line(P, [[-26, -326], [30, -328]], st, .5, sd + 40);
}
function gat(P, st, sd) {   // horsehair hat: a translucent brim and a dark crown
  wash(P, ell(4, -338, 78, 13, 18), '#3A3633', { alpha: .45, blur: 2 });
  line(P, spline([[-74, -338], [4, -350], [82, -338]], false, 6), st, .45, sd + 41); line(P, [[-74, -338], [4, -326], [82, -338]], st, .45, sd + 42);
  wash(P, [[-24, -340], [-20, -392], [28, -392], [32, -340]], C.hair, { alpha: .7, blur: 2, raw: true }); line(P, [[-22, -342], [-20, -392], [30, -392], [32, -342]], st, .5, sd + 43);
  line(P, [[-24, -332], [-30, -300], [-24, -280]], st, .25, sd + 44);
}
function frame(P, x, y, s, j, look, f, reveal = 1) { const { g } = P; g.save(); g.translate(x, y); g.scale(s * look, s); g.rotate(j.lean); revealing(P, reveal, f); g.restore(); }
const head = (P, j, f) => { const { g } = P; g.save(); g.translate(6, -290); g.rotate(j.head); g.translate(-6, 290); f(); g.restore(); };

// a man: kind 'work' (topknot, jeogori, baggy trousers) or 'gat' (long robe and horsehair hat). look -1 faces left
export function man(P, x, y, s, st, { kind = 'work', robe = '#DCD3BF', pose: p = 'stand', look = 1, sd = 10, reveal = 1 } = {}) {
  const j = pose(p);
  frame(P, x, y, s, j, look, () => {
    if (kind === 'work') { legs(P, st, robe, j.step, sd); jacket(P, st, sd); }
    else {
      wash(P, [[-70, 0], [70, 0], [60, -140], [45, -270], [-40, -270], [-60, -140]], robe, { alpha: st.wash, blur: 5, raw: true });
      line(P, [[-40, -268], [-58, -150], [-72, -4]], st, 1.1, sd); line(P, [[45, -268], [58, -150], [70, -4]], st, 1.1, sd + 1);
      line(P, [[-70, -2], [-20, 4], [30, 0], [70, -4]], st, .7, sd + 2); line(P, [[-10, -260], [-14, -120], [-20, -6]], st, .6, sd + 3);
      brushR(P, [[-30, -205], [10, -200], [40, -206]], 4, C.red, { seed: sd + 5 }); line(P, [[-38, -268], [4, -228], [36, -200]], st, .6, sd + 6);
    }
    sleeves(P, j, st, kind === 'work' ? C.white : robe, sd);
    head(P, j, () => { face(P, 6, -312, st, { smile: j.smile, mouth: j.mouth, sd: sd + 30 }); kind === 'work' ? topknot(P, st, sd) : gat(P, st, sd); });
  }, reveal);
}

export function woman(P, x, y, s, st, { pose: p = 'stand', look = 1, sd = 60, skirt = C.indigo, jacket = C.yellow, reveal = 1 } = {}) {
  const j = pose(p);
  frame(P, x, y, s, j, look, () => {
    wash(P, [[-80, 0], [80, 0], [60, -150], [32, -235], [-30, -235], [-58, -150]], skirt, { alpha: st.wash, blur: 5, raw: true });
    line(P, [[-30, -232], [-60, -150], [-82, -4]], st, 1, sd); line(P, [[32, -232], [62, -150], [82, -4]], st, 1, sd + 1); line(P, [[-82, -2], [0, 6], [82, -4]], st, .8, sd + 2);
    for (const fx of [-34, -8, 22, 48]) line(P, [[fx * .45, -226], [fx * .8, -120], [fx, -10]], st, .45, sd + fx);
    wash(P, [[-40, -230], [40, -230], [44, -262], [18, -284], [-20, -284], [-42, -262]], jacket, { alpha: st.wash + .1, blur: 3, raw: true });
    line(P, [[-40, -230], [-44, -262], [-20, -284]], st, .7, sd + 3); line(P, [[40, -230], [44, -262], [18, -284]], st, .7, sd + 4);
    brushR(P, [[10, -258], [18, -200], [12, -150]], 6, C.red, { seed: sd + 5 }); brushR(P, [[10, -258], [30, -205]], 5, C.red, { seed: sd + 6 });
    sleeves(P, j, st, jacket, sd);
    head(P, j, () => {
      face(P, 4, -312, st, { smile: j.smile, mouth: j.mouth, sd: sd + 10 });
      wash(P, ell(-2, -350, 54, 30, 18), C.hair, { alpha: .85, blur: 3 });
      for (let i = 0; i < 5; i++) line(P, [[-48 + i * 22, -366], [-40 + i * 22, -336]], { ...st, w: st.w * .6 }, .8, sd + 20 + i);
      wash(P, ell(-26, -322, 14, 16, 10), C.hair, { alpha: .8, blur: 2 });
    });
  }, reveal);
}

export function child(P, x, y, s, st, opts = {}) { man(P, x, y, s * .62, st, { kind: 'work', ...opts }); }   // opts.reveal passes through

// the old man with a lump (혹) on his cheek: lumps 0..2, lump size 0..1.4, jiggle (-1..1) shakes them while he sings
export function oldman(P, x, y, s, st, { pose: p = 'stand', look = 1, lumps = 1, lump = 1, jiggle = 0, sd = 120, robe = '#D8CFBA', reveal = 1 } = {}) {
  const j = pose(p);
  frame(P, x, y, s, j, look, () => {
    legs(P, st, robe, j.step, sd); jacket(P, st, sd); sleeves(P, j, st, C.white, sd);
    head(P, j, () => {
      face(P, 6, -312, st, { smile: j.smile, mouth: j.mouth, sd: sd + 30, beard: true });
      topknot(P, st, sd, true);
      const blob = (cx, cy, r, k) => { wash(P, ell(cx, cy, r, r * .92, 14), '#E2B48A', { alpha: .9, blur: 1.5 }); line(P, spline(ell(cx, cy, r, r * .92, 10).slice(5).concat(ell(cx, cy, r, r * .92, 10).slice(0, 4)), false, 4), st, .45, sd + 50 + k); };
      if (lumps >= 1) blob(36 + jiggle * 4, -302 + Math.abs(jiggle) * 3, 16 * lump, 0);
      if (lumps >= 2) blob(-24 - jiggle * 4, -300 + Math.abs(jiggle) * 3, 16 * lump, 1);
    });
  }, reveal);
}

// the storyteller (전기수): tanggeon cap, white beard, an open book; pose 'read' or a gesture
export function storyteller(P, x, y, s, { pose: p = 'read', look = 1, sd = 200, reveal = 1 } = {}) {
  const st = HONG, j = pose(p);
  frame(P, x, y, s, j, look, () => {
    wash(P, [[-70, 0], [70, 0], [60, -140], [45, -270], [-40, -270], [-60, -140]], '#E4DCC8', { alpha: st.wash, blur: 5, raw: true });
    line(P, [[-40, -268], [-58, -150], [-72, -4]], st, 1.1, sd); line(P, [[45, -268], [58, -150], [70, -4]], st, 1.1, sd + 1); line(P, [[-70, -2], [0, 4], [70, -4]], st, .7, sd + 2);
    sleeves(P, j, st, '#E4DCC8', sd);
    const [, , hx, hy] = j.armR;   // the book in his right hand
    wash(P, [[hx - 46, hy - 30], [hx + 30, hy - 36], [hx + 34, hy + 8], [hx - 42, hy + 14]], C.white, { alpha: .95, blur: 1, raw: true });
    line(P, [[hx - 46, hy - 30], [hx + 30, hy - 36], [hx + 34, hy + 8], [hx - 42, hy + 14], [hx - 46, hy - 30]], st, .45, sd + 60);
    line(P, [[hx - 6, hy - 33], [hx - 4, hy + 11]], st, .35, sd + 61);
    for (let i = 0; i < 4; i++) line(P, [[hx - 38 + i * 8, hy - 26], [hx - 37 + i * 8, hy + 4]], { ...st, w: 1.4 }, 1, sd + 62 + i);
    head(P, j, () => {
      face(P, 6, -312, st, { smile: j.smile, mouth: j.mouth, sd: sd + 30, beard: true });
      wash(P, [[-26, -332], [-22, -372], [30, -374], [34, -332]], C.hair, { alpha: .75, blur: 2, raw: true });   // tanggeon
      line(P, [[-26, -332], [-22, -372], [30, -374], [34, -332]], st, .45, sd + 70); line(P, [[-24, -352], [32, -354]], st, .3, sd + 71);
    });
  }, reveal);
}

// dokkaebi: an original design — one stubby horn, shaggy hair, a fur vest, a big grin, a studded club. hue: skin colour
export const DOKKAEBI = {
  stand: { armL: [-70, -170, -80, -110], armR: [70, -190, 100, -250], head: 0, mouth: .6, lean: 0, step: 0, club: 0 },
  dance: { armL: [-90, -230, -60, -300], armR: [90, -200, 130, -260], head: .15, mouth: 1, lean: .1, step: 1, club: .6 },
  laugh: { armL: [-60, -150, -20, -120], armR: [60, -150, 20, -120], head: -.2, mouth: 1, lean: -.08, step: 0, club: 0 },
  angry: { armL: [-70, -190, -40, -250], armR: [80, -230, 110, -330], head: .1, mouth: .8, lean: .05, step: 0, club: 1 },
};
export function dokkaebi(P, x, y, s, { pose: p = 'stand', look = 1, hue = '#B9573E', sd = 300, reveal = 1 } = {}) {
  revealing(P, reveal, () => dokkaebiBody(P, x, y, s, p, look, hue, sd));
}
function dokkaebiBody(P, x, y, s, p, look, hue, sd) {
  const st = HONG, j = { ...DOKKAEBI.stand, ...(typeof p === 'string' ? DOKKAEBI[p] : p) }, { g } = P;
  g.save(); g.translate(x, y); g.scale(s * look, s); g.rotate(j.lean);
  const k = j.step * 14;
  for (const [lx, sg] of [[-26, -1], [26, 1]]) {   // short bowed legs
    wash(P, [[lx - 18 + sg * k, 0], [lx + 18 + sg * k, 0], [lx + 20, -100], [lx - 20, -100]], hue, { alpha: .55, blur: 3, raw: true });
    line(P, [[lx - 18, -100], [lx - 24 + sg * k, -50], [lx - 18 + sg * k, -2]], st, .8, sd + lx); line(P, [[lx + 20, -100], [lx + 24 + sg * k, -50], [lx + 18 + sg * k, -2]], st, .8, sd + lx + 1);
  }
  wash(P, ell(0, -170, 80, 90, 16), hue, { alpha: .6, blur: 3 });   // round belly
  wash(P, [[-82, -110], [82, -110], [70, -220], [-70, -220]], '#8C6A44', { alpha: .7, blur: 3, raw: true });   // fur vest
  for (let i = 0; i < 9; i++) line(P, [[-74 + i * 18, -112], [-70 + i * 18, -100]], { ...st, w: 2.4 }, 1, sd + 10 + i);
  line(P, spline(ell(0, -170, 82, 92, 12).slice(1, 12), false, 4), st, .9, sd + 20);
  for (const [i, [ex, ey, hx, hy]] of [j.armL, j.armR].entries()) {
    const sx = i ? 66 : -66;
    wash(P, [[sx - 14, -220], [ex - 14, ey], [hx - 12, hy], [hx + 12, hy], [ex + 14, ey], [sx + 14, -220]], hue, { alpha: .6, blur: 3, raw: true });
    line(P, [[sx - 14, -220], [ex - 14, ey], [hx - 10, hy]], st, .8, sd + 30 + i); line(P, [[sx + 14, -212], [ex + 14, ey], [hx + 10, hy]], st, .6, sd + 32 + i);
    wash(P, ell(hx, hy, 15, 13, 10), hue, { alpha: .8, blur: 2 });
  }
  const [, , cx, cy] = j.armR;   // the club, swung by club (0..1)
  g.save(); g.translate(cx, cy); g.rotate(-.6 - j.club * 1.2);
  wash(P, [[-10, 0], [10, 0], [22, -150], [-22, -150]], '#9B7347', { alpha: .85, blur: 2, raw: true }); line(P, [[-10, 0], [-22, -150], [22, -150], [10, 0]], st, .6, sd + 40);
  for (let i = 0; i < 4; i++) wash(P, ell(((i % 2) * 2 - 1) * 12, -60 - i * 24, 6, 6, 8), C.ink, { alpha: .8, blur: 1 });
  g.restore();
  g.save(); g.translate(0, -265); g.rotate(j.head); g.translate(0, 265);
  wash(P, ell(0, -290, 58, 52, 16), hue, { alpha: .7, blur: 2 });
  for (let i = 0; i < 13; i++) { const a = -2.9 + i * .22; line(P, [[Math.cos(a) * 50, -300 + Math.sin(a) * 46], [Math.cos(a) * 82, -300 + Math.sin(a) * 74]], st, .7, sd + 50 + i); }   // shaggy hair
  wash(P, [[-8, -346], [10, -346], [2, -384]], '#E8DCC0', { alpha: .95, blur: 1, raw: true }); line(P, [[-8, -346], [2, -384], [10, -346]], st, .5, sd + 70);   // one stubby horn
  for (const ex of [-20, 20]) { wash(P, ell(ex, -300, 12, 12, 10), '#F6F0E2', { alpha: .95, blur: 1 }); wash(P, ell(ex + 3, -298, 5, 5, 8), C.ink, { alpha: .95, blur: .5 }); }
  line(P, [[-34, -318], [-10, -322]], st, .6, sd + 71); line(P, [[10, -322], [34, -318]], st, .6, sd + 72);
  const mh = 6 + 22 * j.mouth;
  wash(P, [[-30, -270], [30, -270], [18, -270 + mh], [-18, -270 + mh]], '#7A2A22', { alpha: .9, blur: 1, raw: true }); line(P, [[-34, -272], [0, -266], [34, -272]], st, .5, sd + 73);
  for (const fx of [-16, 16]) wash(P, [[fx - 5, -270], [fx + 5, -270], [fx, -258]], '#F6F0E2', { alpha: .95, blur: .5, raw: true });
  g.restore();
  g.restore();
}

export function willow(P, x, y, st, sd) {
  line(P, [[x, y], [x + 10, y + 200], [x - 6, y + 420]], st, 2.4, sd);
  for (let i = 0; i < 9; i++) { const bx = x + 10 + i * 34, by = y + 20 + i * 18; brushR(P, [[bx, by], [bx + 30, by + 120], [bx + 40, by + 320 + i * 20]], 2.2, '#5E7D4E', { seed: sd + i, t0: .05, t1: .5, a: .8 });
    for (let k = 0; k < 6; k++) wash(P, ell(bx + 30 + k * 2, by + 140 + k * 40, 5, 12, 6, .3), C.leaf, { alpha: .5, blur: 1 }); }
}
// an ink pine: a bent trunk, a few branches and fan-shaped pads of needles in dark wash
export function pine(P, x, y, h, st, sd) {
  line(P, [[x, y], [x + 30, y - h * .4], [x - 10, y - h * .7], [x + 20, y - h]], st, 3.2, sd);
  for (let i = 0; i < 5; i++) {
    const side = i % 2 ? 1 : -1, by = y - h * (.42 + i * .12), bx = x + 10 + side * 20, ex = bx + side * (70 + (i * 23) % 40);
    line(P, [[bx, by + 10], [(bx + ex) / 2, by - 6], [ex, by - 12]], st, 1.2, sd + 10 + i);
    wash(P, ell(ex, by - 22, 62, 24, 12), '#3F5A3A', { alpha: .55, blur: 3 });
    for (let k = 0; k < 9; k++) { const a = Math.PI + .2 + k * .34; line(P, [[ex, by - 8], [ex + Math.cos(a) * 58, by - 8 + Math.sin(a) * 30]], { ...st, w: 1.6 }, 1, sd + 30 + i * 10 + k); }
  }
}
export function stream(P, x0, y0, x1, y1, sd, n = 5) {
  for (let i = 0; i < n; i++) brushR(P, [[x0, y0 + i * 24], [(x0 + x1) / 2, y0 + i * 26 - 10], [x1, y1 + i * 22]], 2, '#6F8FAE', { seed: sd + i, a: .6, t0: .2, t1: .2 });
}
// a lonely hut in the hills: a sagging thatch, a dark doorway; night darkens it
export function hut(P, x, y, s, st, { night = false, sd = 400 } = {}) {
  const { g } = P; g.save(); g.translate(x, y); g.scale(s, s);
  wash(P, [[-200, 0], [200, 0], [190, -170], [-190, -170]], night ? '#9C9484' : '#DCD3BF', { alpha: .5, blur: 4, raw: true });
  line(P, [[-200, 0], [-192, -170]], st, 1, sd); line(P, [[200, 0], [190, -170]], st, 1, sd + 1); line(P, [[-210, 2], [210, 0]], st, .8, sd + 2);
  wash(P, [[-50, 0], [50, 0], [50, -130], [-50, -130]], '#2B2622', { alpha: night ? .85 : .6, blur: 2, raw: true }); line(P, [[-50, 0], [-50, -130], [50, -130], [50, 0]], st, .7, sd + 3);
  const roof = [[-235, -140], [-200, -250], [-90, -320], [0, -332], [90, -320], [200, -250], [235, -140]];
  wash(P, [...roof, [0, -118]], C.tan, { alpha: .6, blur: 3 });
  line(P, spline(roof, false, 8), st, 1.2, sd + 4); line(P, [[-235, -140], [0, -120], [235, -140]], st, .8, sd + 5);
  for (let i = 0; i < 9; i++) { const xx = -190 + i * 47; line(P, [[xx * .6, -320 + Math.abs(i - 4) * 14], [xx, -138]], { ...st, w: 1.6 }, 1, sd + 10 + i); }
  line(P, [[-60, -300], [-40, -250]], { ...st, w: 1.4 }, 1, sd + 30); line(P, [[70, -296], [40, -244]], { ...st, w: 1.4 }, 1, sd + 31);   // the thatch sags and splits
  g.restore();
}
export function moon(P, x, y, r, st, sd = 500) { wash(P, ell(x, y, r, r, 18), '#F6F0D8', { alpha: .9, blur: 4 }); line(P, spline(ell(x, y, r, r, 12), true, 4), { ...st, w: 2 }, 1, sd); }
// a sack of treasure: open mouth, gold and silver spilling
export function treasure(P, x, y, s, st, sd = 600) {
  const { g } = P; g.save(); g.translate(x, y); g.scale(s, s);
  wash(P, [[-60, 0], [60, 0], [70, -70], [30, -110], [-30, -110], [-70, -70]], C.tan, { alpha: .7, blur: 3, raw: true });
  line(P, [[-60, 0], [-72, -70], [-30, -110]], st, .8, sd); line(P, [[60, 0], [72, -70], [30, -110]], st, .8, sd + 1); line(P, [[-30, -110], [30, -110]], st, .6, sd + 2);
  for (let i = 0; i < 7; i++) wash(P, ell(-50 + i * 17, -116 - (i % 3) * 8, 12, 7, 10), i % 2 ? '#E8C35A' : '#D8D8D0', { alpha: .95, blur: 1 });
  for (let i = 0; i < 4; i++) wash(P, ell(70 + i * 22, -4 + (i % 2) * 6, 11, 6, 10), '#E8C35A', { alpha: .95, blur: 1 });
  g.restore();
}
