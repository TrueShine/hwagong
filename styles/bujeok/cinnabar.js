// cinnabar.js — bujeok (talisman) drawing for hwagong: mottled yellow talisman paper with fibres and stains, and vermilion cinnabar
// (경면주사) brush lines that soak a little into the paper, draw on stroke by stroke and break up at a dry end. A double red border,
// columns of decorative strokes (ornament only: never real talisman writing or any script), and a carved seal with an abstract mark.
// Every fibre, stain, wobble and dry streak is seeded: the same t draws the same picture.
import { spline, strokePoly, wrapLines, wrapWidth } from '../../core/brush.js';
import { mulberry, hash, clamp } from '../../core/lib.js';

export const PAPER = '#E8C048', PALE = '#F4DF8C', RED = '#C0221A', DEEP = '#5A120C', SEAL = '#B01C16';
const pathOf = (S, closed = false) => { const p = new Path2D(); S.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };
const scaleOf = g => { const m = g.getTransform(); return Math.hypot(m.a, m.b); };
// points every `step` px along an open polyline (straight lines need points for the brush to wobble along)
function densify(pts, step = 14) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  out.push(pts[pts.length - 1]); return out;
}

// ── the paper: made once per frame size and fixed to the screen ──
const SHEETS = new Map();
function sheet(W, H) {
  const key = `${W}x${H}`; if (SHEETS.has(key)) return SHEETS.get(key);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const t = c.getContext('2d'), R = mulberry(2323), a = W * H / (1080 * 1920), m = Math.min(W, H) / 1080;
  t.fillStyle = PAPER; t.fillRect(0, 0, W, H);
  for (let i = 0; i < 70 * a; i++) {   // mottling: the dye took unevenly
    const x = R() * W, y = R() * H, r = (60 + R() * 220) * m, gr = t.createRadialGradient(x, y, 0, x, y, r), dark = R() < .7;
    gr.addColorStop(0, dark ? `rgba(165,110,15,${.07 + R() * .1})` : `rgba(255,238,170,${.1 + R() * .12})`); gr.addColorStop(1, 'rgba(165,110,15,0)');
    t.fillStyle = gr; t.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 6 * a; i++) {   // old stains with a darker tide line at the edge
    const cx = R() * W, cy = R() * H, r = (40 + R() * 120) * m, pts = Array.from({ length: 14 }, (_, k) => { const an = k / 14 * 6.283, rr = r * (.7 + R() * .5); return [cx + Math.cos(an) * rr, cy + Math.sin(an) * rr * (.6 + R() * .5)]; });
    const p = pathOf(spline(pts, true, 6), true);
    t.fillStyle = `rgba(150,95,10,${.05 + R() * .06})`; t.fill(p); t.lineWidth = (1.5 + R() * 2) * m; t.strokeStyle = 'rgba(130,80,10,.14)'; t.stroke(p);
  }
  t.lineCap = 'round';
  for (let i = 0; i < 1700 * a; i++) {   // fibres, mostly dark, some bright
    const x = R() * W, y = R() * H, an = R() * 6.283, l = (6 + R() * 30) * m, bend = (R() - .5) * 12 * m;
    t.strokeStyle = R() < .75 ? `rgba(120,78,10,${.08 + R() * .1})` : `rgba(255,244,200,${.25 + R() * .2})`; t.lineWidth = (.5 + R()) * m;
    t.beginPath(); t.moveTo(x, y); t.quadraticCurveTo(x + Math.cos(an) * l / 2 + bend, y + Math.sin(an) * l / 2 - bend, x + Math.cos(an) * l, y + Math.sin(an) * l); t.stroke();
  }
  for (let i = 0; i < 420 * a; i++) { t.fillStyle = `rgba(100,60,10,${.12 + R() * .3})`; t.beginPath(); t.arc(R() * W, R() * H, (.4 + R() * 1.4) * m, 0, 6.283); t.fill(); }
  for (const [x0, y0, x1, y1] of [[W / 2, 0, W / 2 + 4 * m, H], [0, H / 3, W, H / 3 - 3 * m], [0, H * 2 / 3, W, H * 2 / 3 + 2 * m]]) {   // where the sheet was once folded
    t.lineWidth = 3 * m; t.strokeStyle = 'rgba(150,100,20,.10)'; t.beginPath(); t.moveTo(x0, y0); t.lineTo(x1, y1); t.stroke();
    t.lineWidth = 1.2 * m; t.strokeStyle = 'rgba(255,240,190,.22)'; t.beginPath(); t.moveTo(x0 + 2 * m, y0 + 2 * m); t.lineTo(x1 + 2 * m, y1 + 2 * m); t.stroke();
  }
  const v = t.createRadialGradient(W / 2, H / 2, Math.max(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75);
  v.addColorStop(0, 'rgba(120,70,0,0)'); v.addColorStop(1, 'rgba(120,70,0,.2)'); t.fillStyle = v; t.fillRect(0, 0, W, H);
  SHEETS.set(key, c); return c;
}
// the yellow talisman paper over the whole frame; also starts the frame's stroke count for drawOn
export function paper(P) { const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(sheet(W, H), 0, 0); g.restore(); IDX = 0; }

// ── drawing on and off: a scene's strokes appear one after another (k 0 → 1) or are taken back (k 1 → 0) ──
// The order is the drawing order within the frame, so it is the same on every frame. n: about how many strokes the scene has (0: a seeded order).
// drawScene(k) sets the whole scene's level (a transition); drawOn(k) inside a scene draws one figure on or off on top of that level.
let ON = 1, ORDER = 0, IDX = 0, BASE = 1;
export function drawScene(k = 1) { BASE = k; ON = k; ORDER = 0; IDX = 0; }
export function drawOn(k = 1, n = 0) { ON = BASE * k; ORDER = n; IDX = 0; }
const local = r => { const i = IDX++; if (ON >= 1) return r; const h = ORDER ? Math.min(1, i / ORDER) : hash(i + 1); return Math.min(r, clamp((ON - .6 * h) / .4)); };

// one brush line of cinnabar along S (already sampled): the soak into the fibres, the line, a few hairs where the red ran along a fibre, the dry end
function line(P, S, w, { seed = 1, dry = 0, bleed = 1, a = 1, col = RED, t0 = .15, t1 = .3, jit = .3, min = .14 } = {}) {
  const { g } = P, k = scaleOf(g), a0 = g.globalAlpha, path = pathOf(strokePoly(S, w, { t0, t1, jit, seed, min }), true);
  if (bleed > 0) { g.save(); g.filter = `blur(${(1 + w * .1) * k * bleed}px)`; g.globalAlpha = a0 * a * .5; g.fillStyle = col; g.fill(path); g.restore(); }
  g.globalAlpha = a0 * a * .94; g.fillStyle = col; g.fill(path);
  if (bleed > 0 && w >= 5 && S.length > 4) {   // the red running out along a fibre here and there
    const R = mulberry(seed * 31 + 5); g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = Math.max(.6, w * .05); g.globalAlpha = a0 * a * .45; g.beginPath();
    for (let i = 0; i < S.length / 6; i++) {
      const j = 1 + Math.floor(R() * (S.length - 2)), p = S[j], q = S[j + 1], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, side = R() < .5 ? -1 : 1;
      const nx = -(q[1] - p[1]) / d * side, ny = (q[0] - p[0]) / d * side, an = (R() - .5) * 1.2, l = Math.min(9, w * (.45 + R() * .5));
      const sx = p[0] + nx * w * .4, sy = p[1] + ny * w * .4; g.moveTo(sx, sy); g.lineTo(sx + (nx * Math.cos(an) - ny * Math.sin(an)) * l, sy + (ny * Math.cos(an) + nx * Math.sin(an)) * l);
    }
    g.stroke();
  }
  if (dry > 0 && S.length > 4) {   // dry brush: the paper shows through in streaks toward the end of the stroke
    const R = mulberry(seed * 7 + 3); g.save(); g.clip(path); g.strokeStyle = PAPER; g.lineCap = 'round';
    for (let s = 0; s < 6; s++) {
      const off = (R() - .5) * w * .8, st = Math.floor(S.length * (1 - dry * (.4 + R() * .6))), en = Math.min(S.length, st + Math.floor(S.length * (.2 + R() * .5)));
      g.lineWidth = Math.max(.8, w * (.04 + R() * .08)); g.globalAlpha = a0 * (.55 + R() * .35); g.beginPath();
      for (let i = st; i < en; i++) { const p = S[Math.max(0, i - 1)], q = S[Math.min(S.length - 1, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = S[i][0] - (q[1] - p[1]) / d * off, y = S[i][1] + (q[0] - p[0]) / d * off; i === st ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
    }
    g.restore();
  }
  g.globalAlpha = a0;
}
const sampled = (pts, smooth, n, closed) => smooth ? (closed ? (S => S.concat([S[0]]))(spline(pts, true, n)) : spline(pts, false, n)) : densify(closed ? pts.concat([pts[0]]) : pts);
const cut = (S, r) => r < 1 ? S.slice(0, Math.max(2, Math.ceil(S.length * r))) : S;

// a vermilion brush stroke through pts. opts: w is the second argument; reveal (0..1, the brush moving along it), seed, dry (0..1),
// bleed (0 none, 1 normal), a (alpha), smooth (false: straight segments), closed, n (samples per segment), t0/t1 (taper), jit, min
export function stroke(P, pts, w, o = {}) {
  const r = local(o.reveal ?? 1); if (r <= 0) return;
  line(P, cut(sampled(pts, o.smooth !== false, o.n || 10, o.closed), r), w, o);
}
// a ring (eye, moon, lantern): one stroke round an ellipse, starting at angle a0
export function ring(P, cx, cy, rx, ry, w, { a0 = -1.9, n = 24, ...o } = {}) {
  stroke(P, Array.from({ length: n + 1 }, (_, i) => { const an = a0 + i / n * 6.283 * 1.04; return [cx + Math.cos(an) * rx, cy + Math.sin(an) * ry]; }), w, { t0: .08, t1: .12, min: .3, ...o });
}
// a small solid dab of cinnabar (a pupil, a lantern flame, a dot in a pattern)
export function dab(P, x, y, rx, ry = rx, { a = 1, col = RED, reveal = 1 } = {}) {
  const r = local(reveal); if (r <= 0) return;
  const { g } = P, k = scaleOf(g), a0 = g.globalAlpha;
  g.save(); g.filter = `blur(${1.2 * k}px)`; g.globalAlpha = a0 * a * .5 * r; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx * 1.1, ry * 1.1, 0, 0, 6.283); g.fill(); g.restore();
  g.globalAlpha = a0 * a * .94 * r; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fill(); g.globalAlpha = a0;
}
// diluted cinnabar (주사 물): a soft, see-through red for a shadow or a glow. Use it rarely: lines carry the picture
export function wash(P, pts, { a = .25, blur = 6, col = RED, smooth = true, reveal = 1 } = {}) {
  const r = local(reveal); if (r <= 0) return;
  const { g } = P, k = scaleOf(g); g.save(); g.filter = `blur(${blur * k}px)`; g.globalAlpha *= a * r; g.fillStyle = col; g.fill(pathOf(smooth ? spline(pts, true, 8) : pts, true)); g.restore();
}
// a flat area of paper colour (the moon's disc, a pasted strip): it comes and goes with the scene's drawing level like a stroke
export function fill(P, pts, col, { a = 1 } = {}) {
  const r = local(1); if (r <= 0) return;
  const { g } = P; g.save(); g.globalAlpha *= a * r; g.fillStyle = col; g.fill(pathOf(pts, true)); g.restore();
}
// a red light (the talisman glowing): a radial glow of cinnabar, multiplied into the paper so it stays red-on-yellow
export function glow(P, x, y, r, a = .5) {
  if (a <= 0) return;
  const { g } = P, gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(224,69,42,${a})`); gr.addColorStop(.45, `rgba(200,40,26,${a * .45})`); gr.addColorStop(1, 'rgba(200,40,26,0)');
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore();
}

// ── the talisman's own parts (fixed to the screen, not part of any scene's drawOn) ──
const own = (P, f) => { const { g } = P, keep = [ON, ORDER, IDX]; ON = 1; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); f(Math.min(P.W, P.H) / 1080); g.restore(); [ON, ORDER, IDX] = keep; };
// the double red border: a thick line and a thin one inside it, each side one stroke; reveal draws the eight sides in turn
export function border(P, { reveal = 1 } = {}) {
  own(P, k => {
    const { W, H } = P, sides = (m, w, sd) => [[[m, m], [W - m, m]], [[W - m, m], [W - m, H - m]], [[W - m, H - m], [m, H - m]], [[m, H - m], [m, m]]].map((s, i) => [s, w, sd + i]);
    [...sides(56 * k, 13 * k, 700), ...sides(84 * k, 4.5 * k, 720)].forEach(([s, w, sd], i) => {
      const r = clamp(reveal * 8 - i); if (r > 0) line(P, cut(densify(s, 16), r), w, { seed: sd, jit: .18, t0: .02, t1: .03, min: .6, dry: .35 });
    });
  });
}
// a column of decorative strokes running down from (x, y), h tall: a hat stroke, a spine, then stacked ornaments (chevrons, rings, waves,
// hooks, paired bars, dots) and a closing curl. They only look like brushwork: no letter, no real talisman sign. reveal draws them in order.
// screen: true draws in screen pixels (k = frame scale), false in the current transform (a talisman held in a hand)
export function column(P, x, y, h, { seed = 1, reveal = 1, w = 12, screen = true } = {}) {
  const draw = k => {
    const R = mulberry(seed * 97 + 11), s = w * k, X = v => x * (screen ? k : 1) + v * s, Y = v => y * (screen ? k : 1) + v * s, H = h * (screen ? k : 1) / s, list = [];
    list.push([[[X(-5), Y(1.6)], [X(-1), Y(.4)], [X(4), Y(.6)], [X(6.5), Y(2)]], 1.3, { dry: .6 }]);   // the hat
    list.push([[[X(0), Y(1.2)], [X(.4), Y(H * .45)], [X(-.3), Y(H * .8)], [X(0), Y(H - 4)]], 1.15, { dry: .8, t1: .2 }]);   // the spine
    const kinds = ['chevron', 'ring', 'wave', 'hook', 'bars', 'dots'];
    for (let v = 4.2; v < H - 9; v += 4.6 + R() * 1.6) {
      const kind = kinds[Math.floor(R() * kinds.length)], wd = 3.2 + R() * 1.6;
      if (kind === 'chevron') list.push([[[X(-wd), Y(v + 1.4)], [X(0), Y(v - .6)], [X(wd), Y(v + 1.4)]], .8, { smooth: false }]);
      if (kind === 'ring') list.push([Array.from({ length: 19 }, (_, i) => { const an = -1.6 + i / 18 * 6.4; return [X(Math.cos(an) * 1.6), Y(v + 1 + Math.sin(an) * 1.5)]; }), .55, { t0: .05, t1: .1 }]);
      if (kind === 'wave') list.push([[[X(-wd), Y(v + .8)], [X(-wd / 2), Y(v - .4)], [X(0), Y(v + .8)], [X(wd / 2), Y(v + 2)], [X(wd), Y(v + .8)]], .7, {}]);
      if (kind === 'hook') { const sd = R() < .5 ? -1 : 1; list.push([[[X(0), Y(v)], [X(sd * wd), Y(v + .4)], [X(sd * (wd + .6)), Y(v + 2)], [X(sd * (wd - 1)), Y(v + 2.6)]], .75, { dry: .5 }]); }
      if (kind === 'bars') { list.push([[[X(-wd), Y(v)], [X(wd * .9), Y(v - .3)]], .8, { smooth: false }]); list.push([[[X(-wd * .8), Y(v + 1.8)], [X(wd), Y(v + 1.6)]], .7, { smooth: false }]); }
      if (kind === 'dots') for (const sd of [-1, 1]) list.push([[[X(sd * 2.4), Y(v + .2)], [X(sd * 2.7), Y(v + 1.3)]], .9, { t0: .3, t1: .4 }]);
    }
    list.push([Array.from({ length: 26 }, (_, i) => { const an = 1.6 + i / 25 * 9, rr = 3.4 * (1 - i / 32); return [X(Math.cos(an) * rr), Y(H - 3.4 + Math.sin(an) * rr * .9)]; }), .8, { dry: .7, t1: .4 }]);   // the closing curl
    list.forEach(([pts, wk, o], i) => { const r = clamp(reveal * list.length - i); if (r > 0) line(P, cut(o.smooth === false ? densify(pts, 6) : spline(pts, false, 10), r), s * wk, { seed: seed * 50 + i, ...o }); });
  };
  if (screen) own(P, draw); else { const keep = local(1); if (keep > 0) draw(1); }
}
// the seal: a red square with a rough edge, carved with an abstract mark (a ring and nine curved rays, no letters). press 0..1 stamps it:
// it comes down from a little larger and settles. Screen pixels.
export function seal(P, x, y, size, { press = 1, seed = 5, rot = -.03 } = {}) {
  if (press <= 0) return;
  own(P, k => {
    const { g } = P, R = mulberry(seed), s = size * k, z = 1 + .25 * (1 - Math.min(1, press * 1.6)), a = Math.min(1, press * 2.2);
    g.translate(x * k + s / 2, y * k + s / 2); g.rotate(rot); g.scale(z, z); g.globalAlpha = a;
    const edge = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 10; j++) { const u = j / 10, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = c[i], q = c[(i + 1) % 4]; edge.push([(p[0] + (q[0] - p[0]) * u) * s / 2 + (R() - .5) * s * .025, (p[1] + (q[1] - p[1]) * u) * s / 2 + (R() - .5) * s * .025]); }
    const path = pathOf(edge, true);
    g.save(); g.filter = `blur(${2 * k}px)`; g.globalAlpha = a * .45; g.fillStyle = SEAL; g.fill(path); g.restore();
    g.fillStyle = SEAL; g.fill(path);
    g.save(); g.clip(path); g.strokeStyle = PAPER; g.fillStyle = PAPER; g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = s * .035; g.strokeRect(-s * .4, -s * .4, s * .8, s * .8);
    g.lineWidth = s * .05; g.beginPath(); g.arc(0, 0, s * .12, 0, 6.283); g.stroke();
    for (let i = 0; i < 9; i++) { const an = -Math.PI / 2 + (i - 4) * .3, r0 = s * .18, r1 = s * .33; g.beginPath(); g.moveTo(Math.cos(an) * r0, Math.sin(an) * r0 + s * .08); g.quadraticCurveTo(Math.cos(an + .25) * r1, Math.sin(an + .25) * r1 + s * .02, Math.cos(an + .1) * r1 * 1.05, Math.sin(an + .1) * r1 * 1.05 - s * .03); g.lineWidth = s * .03; g.stroke(); }
    for (let i = 0; i < 26; i++) { g.globalAlpha = a * (.3 + R() * .5); g.beginPath(); g.arc((R() - .5) * s, (R() - .5) * s, s * (.004 + R() * .012), 0, 6.283); g.fill(); }   // where the paste did not take
    g.restore();
  });
}
// the title brushed on in cinnabar (title font), bleeding a little; reveal wipes it on from the top as one brush goes down
export function brushTitle(P, text, x, y, size, { reveal = 1 } = {}) {
  const { g } = P, k = scaleOf(g); if (reveal <= 0) return null;
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width, box = { x0: x - w / 2, y0: y - size * .62, x1: x + w / 2, y1: y + size * .62 };
  if (reveal < 1) { g.beginPath(); g.rect(box.x0 - size, box.y0 - size, w + 2 * size, (box.y1 - box.y0 + size) * reveal + size * .5); g.clip(); }
  g.save(); g.filter = `blur(${2.4 * k}px)`; g.globalAlpha *= .5; g.fillStyle = RED; g.fillText(text, x, y); g.restore();
  g.fillStyle = RED; g.fillText(text, x, y);
  g.restore(); return box;
}

// subtitle on a strip of paler talisman paper with a double red border; text in deep red, the speaker in vermilion. Same rules as
// brush.js P.subtitle: Korean breaks by characters (two lines at most), a translation (no hangul) by width at about 46px (three lines at
// most); throws on too many lines, on text too wide even at the smallest size, and (vertical) when the strip would reach into the Shorts UI.
export function talismanSubtitle(P, text, { who, y } = {}) {
  const { g, W } = P, k = Math.min(W, P.H) / 1080, sb = P.safeBox(), x0 = Math.round(W * .06), x1 = P.vertical ? sb.x1 - 12 * k : W - x0, avail = x1 - x0 - 72 * k;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.font = `700 50px ${P.bodyFont}`;
  const whoW = who ? g.measureText(who).width + 22 : 0, foreign = !/[가-힣]/.test(text);
  const lines = foreign ? wrapWidth(g, text, avail * 50 / (46 * k) - whoW) : wrapLines(text), most = foreign ? 3 : 2;
  const fail = m => { g.restore(); throw new Error(m); };
  if (lines.length > most) fail(`subtitle: more than ${most} lines: ${text}`);
  const widest = Math.max(...lines.map(l => g.measureText(l).width)) + whoW;
  const fs = Math.max(30 * k, Math.min(50 * k, 50 * avail / widest)), lh = fs * 1.35, h = Math.round(Math.max(108 * k, lines.length * lh + 44 * k));
  if (widest * fs / 50 > avail + 1) fail(`subtitle: too wide even at the smallest size; shorten the line or the speaker name: ${text}`);
  const top = y ?? (sb.y1 - h - 40 * k);
  if (P.vertical && (top + h > sb.y1 || top < 0)) fail(`subtitle: outside safe area (y ${Math.round(top)}..${Math.round(top + h)}, safe to ${sb.y1})`);
  g.fillStyle = 'rgba(100,60,0,.18)'; g.fillRect(x0 + 5 * k, top + 7 * k, x1 - x0, h);   // the strip lifts a little off the sheet
  g.fillStyle = PALE; g.fillRect(x0, top, x1 - x0, h);
  const keep = [ON, ORDER, IDX]; ON = 1;
  const box = (m, w, sd) => [[[x0 + m, top + m], [x1 - m, top + m]], [[x1 - m, top + m], [x1 - m, top + h - m]], [[x1 - m, top + h - m], [x0 + m, top + h - m]], [[x0 + m, top + h - m], [x0 + m, top + m]]]
    .forEach((s, i) => line(P, densify(s, 16), w, { seed: sd + i, jit: .15, t0: .02, t1: .03, min: .6, bleed: .6 }));
  box(8 * k, 6 * k, 960); box(17 * k, 2.2 * k, 970);
  [ON, ORDER, IDX] = keep;
  g.font = `700 ${fs}px ${P.bodyFont}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  const total = widest * fs / 50, tx0 = (x0 + x1) / 2 - total / 2;
  lines.forEach((l, i) => {
    const ly = top + h / 2 + (i - (lines.length - 1) / 2) * lh + 2 * k; let tx = tx0;
    if (who && i === 0) { g.fillStyle = RED; g.fillText(who, tx, ly); }
    if (who) tx += whoW * fs / 50;
    g.fillStyle = DEEP; g.fillText(l, tx, ly);
  });
  g.restore();
  return { x0, y0: top, x1, y1: top + h, lines: lines.length, textX1: tx0 + total };
}
