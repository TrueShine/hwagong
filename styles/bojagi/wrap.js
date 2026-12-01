// wrap.js — bojagi (wrapping cloth) drawing for hwagong: one big cloth of plain silk fills the screen, its edge bound with a band of another
// silk (선단) and stitched to a red lining. Scenes are stitched onto the cloth: shapes cut from silk and laid on (appliqué) with a gold cord
// couched round their edge (징금수), and embroidery: satin-stitch fills (평수) whose parallel threads catch the light, stem-stitch lines
// (이음수), french-knot dots (씨앗수). The cloth folds in half (and in half again) to leave a scene and unfolds with the next one on it; the
// folds leave creases, and the folded cloth can be tied up with its own ties (끈). Weave, threads and stitch order are seeded or follow t:
// the same t draws the same picture.
import { pathOf, scaleOf, spline, kit, shade, rgba, screenPattern, subtitleLayout, subtitleText } from '../../core/brush.js';
import { mulberry, hash, clamp, seg, eio, eo } from '../../core/lib.js';

export const SILK = '#1F5446', LINING = '#C2343A', HEM = '#5B2340', GOLD = '#E2B54A', CREAM = '#F3E6C8', THREAD = '#2A1A1A', FLOOR = '#2B1F17';

// ── small geometry helpers (kept here: the kit's own) ──
const bbox = S => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of S) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
// the first fraction r of a polyline, by length
export function cut(S, r) {
  if (r >= 1) return S; if (r <= 0) return S.slice(0, 1);
  const d = [0]; for (let i = 1; i < S.length; i++) d.push(d[i - 1] + Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  const L = d[d.length - 1] * r, out = [S[0]];
  for (let i = 1; i < S.length; i++) {
    if (d[i] <= L) { out.push(S[i]); continue; }
    const u = (L - d[i - 1]) / (d[i] - d[i - 1] || 1); out.push([S[i - 1][0] + (S[i][0] - S[i - 1][0]) * u, S[i - 1][1] + (S[i][1] - S[i - 1][1]) * u]); break;
  }
  return out;
}

// ── the silk: a fine weave (warp and weft lines, a few slubs), seeded and made once per frame size, fixed to the screen ──
const WEAVE = new Map();
function weaveTex(W, H) {
  const key = `${W}x${H}`; if (WEAVE.has(key)) return WEAVE.get(key);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const t = c.getContext('2d'), R = mulberry(8181), m = Math.min(W, H) / 1080, a = W * H / (1080 * 1920);
  for (let y = 0; y < H; y += 2.4 * m) { t.fillStyle = `rgba(255,255,255,${.03 + R() * .035})`; t.fillRect(0, y, W, .9 * m); }
  for (let x = 0; x < W; x += 2.8 * m) { t.fillStyle = `rgba(0,0,0,${.035 + R() * .03})`; t.fillRect(x, 0, .9 * m, H); }
  for (let i = 0; i < 1100 * a; i++) { t.fillStyle = R() < .5 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.09)'; t.fillRect(R() * W, R() * H, (12 + R() * 46) * m, 1.3 * m); }
  WEAVE.set(key, c); return c;
}
export const weave = P => screenPattern(P.g, weaveTex(P.W, P.H));
// the floor the cloth lies on when it is folded up: dark boards (maru), seeded, made once per frame size
const BOARDS = new Map();
function boards(W, H) {
  const key = `${W}x${H}`; if (BOARDS.has(key)) return BOARDS.get(key);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const t = c.getContext('2d'), R = mulberry(2323), m = Math.min(W, H) / 1080, bw = 180 * m;
  t.fillStyle = FLOOR; t.fillRect(0, 0, W, H);
  for (let x = 0, i = 0; x < W; x += bw, i++) {
    t.fillStyle = shade(FLOOR, (R() - .5) * .18); t.fillRect(x, 0, bw, H);
    t.strokeStyle = 'rgba(0,0,0,.18)'; t.lineWidth = 1.2 * m;
    for (let k = 0; k < 7; k++) { const u = x + R() * bw; t.beginPath(); for (let y = 0; y <= H; y += 40 * m) t.lineTo(u + Math.sin(y / (90 * m) + k) * 4 * m, y); t.stroke(); }
    t.fillStyle = 'rgba(0,0,0,.45)'; t.fillRect(x, 0, 3 * m, H);
  }
  const v = t.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .2, W / 2, H / 2, Math.max(W, H) * .7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)'); t.fillStyle = v; t.fillRect(0, 0, W, H);
  BOARDS.set(key, c); return c;
}
export function floor(P) { const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(boards(W, H), 0, 0); g.restore(); }

// the cloth's face: plain silk with its weave. Call first; then the scene; then finishCloth.
export function cloth(P, col = SILK) {
  const { g, W, H } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  g.fillStyle = col; g.fillRect(0, 0, W, H); g.drawImage(weaveTex(W, H), 0, 0); g.restore();
}
// creases where the cloth was folded (across the middle, and down the middle): a light ridge with a soft shade beside it. k: how fresh
function creases(P, k) {
  if (k <= 0) return;
  const { g, W, H } = P, m = Math.min(W, H) / 1080;
  const one = (x0, y0, x1, y1, nx, ny) => {
    const gr = g.createLinearGradient(x0, y0, x0 + nx * 26 * m, y0 + ny * 26 * m);
    gr.addColorStop(0, `rgba(0,0,0,${.32 * k})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
    g.fillRect(Math.min(x0, x0 + nx * 26 * m), Math.min(y0, y0 + ny * 26 * m), Math.max(x1 - x0, Math.abs(nx) * 26 * m), Math.max(y1 - y0, Math.abs(ny) * 26 * m));
    g.strokeStyle = `rgba(255,250,235,${.3 * k})`; g.lineWidth = 2 * m; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  one(0, H / 2, W, H / 2, 0, 1); one(W / 2, 0, W / 2, H, 1, 0);
}
// over the finished scene: the silk's sheen (a broad band of light drifting slowly with t), the creases (crease 0..1), and the bound edge with
// the line of stitches that joins the cloth to its lining
export function finishCloth(P, t = 0, { crease = .25, hem = HEM } = {}) {
  const { g, W, H } = P, m = Math.min(W, H) / 1080, u = .35 + .12 * Math.sin(t * .35);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  const sh = g.createLinearGradient(0, 0, W, H);
  sh.addColorStop(clamp(u - .18), 'rgba(255,255,240,0)'); sh.addColorStop(u, 'rgba(255,255,240,.09)'); sh.addColorStop(clamp(u + .18), 'rgba(255,255,240,0)');
  g.fillStyle = sh; g.fillRect(0, 0, W, H);
  creases(P, crease);
  const b = 26 * m;
  g.lineWidth = 2 * b; g.strokeStyle = hem; g.strokeRect(0, 0, W, H);
  g.fillStyle = weave(P); g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b); g.fillRect(0, 0, b, H); g.fillRect(W - b, 0, b, H);
  g.lineWidth = 2 * m; g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeRect(b, b, W - 2 * b, H - 2 * b);
  g.setLineDash([9 * m, 7 * m]); g.strokeStyle = rgba(CREAM, .75); g.lineWidth = 2 * m; g.strokeRect(b * .5, b * .5, W - b, H - b);
  g.restore();
}

// ── stitching on: a group's pieces appear in drawing order as k goes 0 → 1 (each laid down, then its edge couched / its threads filled in).
// n: about how many pieces the group has (0: a seeded order). The level lives on the painter (kit); `r` on a piece overrides it.
const rv = P => kit(P, 'stitchOn', () => ({ on: 1, order: 0, idx: 0 }));
export function stitchOn(P, k, f, { n = 0 } = {}) {
  const R = rv(P), keep = { ...R }; Object.assign(R, { on: clamp(k), order: n, idx: 0 });
  try { f(); } finally { Object.assign(R, keep); }
}
const local = (P, force) => {
  const R = rv(P), i = R.idx++; if (force !== undefined) return clamp(force); if (R.on >= 1) return 1;
  const h = R.order ? Math.min(1, i / R.order) : hash(i + 1); return clamp((R.on - .7 * h) / .3);
};

// a couched cord (징금수) along a line: the cord itself, its twist, and the small stitches that hold it down; reveal runs along it
export function cord(P, S, { r = 1, col = GOLD, w = 3 } = {}) {
  if (r <= 0) return;
  const { g } = P, p = pathOf(cut(S, r), false);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([]); g.lineWidth = w; g.strokeStyle = col; g.stroke(p);
  g.lineCap = 'butt'; g.setLineDash([w * .45, w * .8]); g.strokeStyle = shade(col, -.35); g.lineWidth = w * .8; g.stroke(p);
  g.setLineDash([w * .3, w * 4.2]); g.strokeStyle = rgba(THREAD, .7); g.lineWidth = w * 1.9; g.stroke(p);
  g.restore();
}
// a piece of silk laid on (appliqué): a soft shadow under it, the silk's colour and sheen, the weave, then a cord couched round its edge.
// Under stitchOn it drops into place (r < .5) and the cord runs round it (r .5 → 1).
export function applique(P, pts, col, { raw = false, n = 8, edge = GOLD, w = 3, r: force, lift = 0 } = {}) {
  const r = local(P, force); if (r <= 0) return;
  const { g } = P, S = raw ? pts : spline(pts, true, n), p = pathOf(S), k = scaleOf(g), lay = eo(clamp(r * 2)), a0 = g.globalAlpha;
  g.save(); g.translate(0, -(1 - lay) * 30 - lift); g.globalAlpha = a0 * clamp(r * 6);
  g.save(); g.shadowColor = 'rgba(8,20,14,.4)'; g.shadowBlur = (4 + (1 - lay) * 16 + lift * .3) * k; g.shadowOffsetY = (3 + (1 - lay) * 14 + lift * .3) * k; g.fillStyle = col; g.fill(p); g.restore();
  const [x0, y0, x1, y1] = bbox(S), gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, 'rgba(255,255,245,.18)'); gr.addColorStop(.5, 'rgba(255,255,245,0)'); gr.addColorStop(1, 'rgba(0,0,0,.16)');
  g.fillStyle = gr; g.fill(p); g.fillStyle = weave(P); g.fill(p);
  if (edge && r > .5) cord(P, [...S, S[0]], { r: clamp((r - .5) * 2), col: edge, w });
  g.restore();
  return p;
}
// a satin-stitch fill (평수): parallel threads laid across the shape at angle ang, each catching the light a little differently, the cloth
// showing as a dark line between them. Under stitchOn (or with r) the threads go in one after another across the shape; r 1 → 0 unpicks them.
export function satin(P, pts, col, { raw = false, n = 8, ang = .7, gap = 3.2, r: force, edge = true } = {}) {
  const r = local(P, force); if (r <= 0) return;
  const { g } = P, S = raw ? pts : spline(pts, true, n), p = pathOf(S), [x0, y0, x1, y1] = bbox(S);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rad = Math.hypot(x1 - x0, y1 - y0) / 2 + gap, ca = Math.cos(ang), sa = Math.sin(ang);
  const N = Math.ceil(2 * rad / gap), shown = r >= 1 ? N : Math.floor(N * r), seed = Math.round(x0 * 3.1 + y0 * 7.3) % 997;
  if (shown <= 0) return;
  const pt = (o, l) => [cx - sa * o + ca * l, cy + ca * o + sa * l], oEnd = -rad + shown * gap;
  g.save(); g.clip(p);
  g.fillStyle = shade(col, -.42); g.fill(pathOf([pt(-rad, -rad), pt(-rad, rad), pt(oEnd, rad), pt(oEnd, -rad)]));   // between the threads
  g.lineCap = 'butt'; g.setLineDash([]); g.lineWidth = gap * .86;
  for (let i = 0; i < shown; i++) {
    const o = -rad + (i + .5) * gap, sheen = .2 * Math.sin(i * .33 + seed) + (hash(seed + i * 1.37) - .5) * .16, [ax, ay] = pt(o, -rad), [bx, by] = pt(o, rad);
    g.strokeStyle = shade(col, sheen); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
  }
  g.restore();
  if (edge && r >= 1) { g.save(); g.setLineDash([]); g.lineWidth = Math.max(.8, gap * .45); g.strokeStyle = shade(col, -.45); g.stroke(p); g.restore(); }
}
// a stem-stitch line (이음수): a twisted thread along the line, growing along it under stitchOn
export function stem(P, pts, col, w = 3, { smooth = true, closed = false, r: force } = {}) {
  const r = local(P, force); if (r <= 0) return;
  const { g } = P, S0 = smooth ? spline(pts, closed, 8) : pts, S = cut(closed ? [...S0, S0[0]] : S0, r), p = pathOf(S, false);
  g.save(); g.setLineDash([]); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = col; g.stroke(p);
  g.lineCap = 'butt'; g.setLineDash([w * .7, w * 1.1]); g.lineWidth = w * .9; g.strokeStyle = shade(col, -.32); g.stroke(p);
  g.restore();
}
// a french knot (씨앗수): a small raised dot of wound thread
export function knot(P, x, y, rad, col = THREAD, { r: force } = {}) {
  const r = local(P, force); if (r <= 0) return;
  const { g } = P, s = rad * eo(r);
  g.save(); g.setLineDash([]); g.fillStyle = shade(col, -.3); g.beginPath(); g.arc(x, y + s * .15, s * 1.08, 0, 6.283); g.fill();
  g.fillStyle = col; g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill();
  g.strokeStyle = shade(col, .45); g.lineWidth = s * .35; g.beginPath(); g.arc(x, y, s * .55, 3.6, 5.2); g.stroke();
  g.restore();
}

// ── the fold: the cloth's way of changing scene ──
// k 0 → .5: the top half folds down over the bottom (steps 2: then the right half over the left), leaving the folded cloth on the floor;
// .5 → 1: it unfolds the other way, and the face that opens up is the next scene. faceA/faceB draw a whole scene (cloth, scene, finishCloth)
// on the page; they are only called while that face shows. k = .5 is the folded cloth alone (faces not needed): the start of an opening, the
// end of a closing. The two faces are drawn first, copied, and the page is drawn again from the floor up: nothing is kept between frames.
const buf = (P, i) => kit(P, 'foldBuf' + i, () => document.createElement('canvas'));
function snap(P, i, draw) {
  const c = buf(P, i), { g, W, H } = P; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); draw(); g.restore();
  const cg = c.getContext('2d'); cg.setTransform(1, 0, 0, 1, 0, 0); cg.globalCompositeOperation = 'copy'; cg.drawImage(g.canvas, 0, 0); cg.globalCompositeOperation = 'source-over';
  return c;
}
// the lining side of a piece of the cloth: red silk, weave, the stitched edge
function lining(P, x, y, w, h, dark = 0) {
  const { g } = P, m = Math.min(P.W, P.H) / 1080;
  g.fillStyle = LINING; g.fillRect(x, y, w, h); g.fillStyle = weave(P); g.fillRect(x, y, w, h);
  if (dark) { g.fillStyle = `rgba(30,0,6,${dark})`; g.fillRect(x, y, w, h); }
  g.save(); g.setLineDash([9 * m, 7 * m]); g.lineWidth = 2 * m; g.strokeStyle = rgba(CREAM, .6); g.strokeRect(x + 13 * m, y + 13 * m, w - 26 * m, h - 26 * m); g.restore();
  g.lineWidth = 3 * m; g.strokeStyle = HEM; g.strokeRect(x, y, w, h);
}
export function fold(P, k, faceA, faceB, { steps = 1 } = {}) {
  const { g, W, H } = P, m = Math.min(W, H) / 1080, two = steps === 2;
  const ph = two ? [seg(k, 0, .25), seg(k, .25, .5), seg(k, .5, .75), seg(k, .75, 1)] : [seg(k, 0, .5), 0, 0, seg(k, .5, 1)];
  const f1 = eio(ph[0]) * (1 - eio(ph[3])), f2 = eio(ph[1]) * (1 - eio(ph[2]));   // how far the top fold and the side fold are closed
  const front = k < .5 ? faceA : faceB, F = f1 < 1 && front ? snap(P, k < .5 ? 0 : 1, front) : null;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setLineDash([]);
  floor(P);
  g.translate(W / 4 * f2, -H / 4 * f1);
  const th = Math.PI * f1, c1 = Math.cos(th), ph2 = Math.PI * f2, c2 = Math.cos(ph2);
  // the shadow on the floor, under what is left of the cloth
  const fx1 = f2 > 0 ? W / 2 + Math.max(0, c2) * W / 2 : W, fy0 = f2 > 0 ? H / 2 : H / 2 - Math.max(0, c1) * H / 2;
  g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 40 * m; g.shadowOffsetY = 18 * m; g.fillStyle = '#000'; g.fillRect(0, fy0, fx1, H - fy0); g.restore();
  if (f2 <= 0) {
    if (F) g.drawImage(F, 0, H / 2, W, H / 2, 0, H / 2, W, H / 2); else lining(P, 0, H / 2, W, H / 2);
    if (c1 < 0) {   // the flap, past upright, throws a shade on the half below it
      const e = H / 2 - c1 * H / 2, gr = g.createLinearGradient(0, e, 0, e + 60 * m);
      gr.addColorStop(0, `rgba(0,0,0,${.4 * Math.sin(th)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, e, W, 60 * m);
    }
    g.save(); g.translate(W / 2, H / 2); g.scale(1 + .05 * Math.sin(th), c1 || 1e-3); g.translate(-W / 2, -H / 2);
    if (c1 >= 0 && F) { g.drawImage(F, 0, 0, W, H / 2, 0, 0, W, H / 2); g.fillStyle = `rgba(0,0,0,${.45 * (1 - c1)})`; g.fillRect(0, 0, W, H / 2); }
    else lining(P, 0, 0, W, H / 2, .4 * (1 + c1));
    g.restore();
    const e = H / 2 - c1 * H / 2; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, H / 2 - 2 * m, W, 4 * m);   // the fold, and the flap's lit edge
    if (f1 > 0 && f1 < 1) { g.fillStyle = 'rgba(255,245,225,.55)'; g.fillRect(0, e - 2 * m, W, 3 * m); }
  } else {
    lining(P, 0, H / 2, W / 2, H / 2);
    if (c2 < 0) { const e = W / 2 + c2 * W / 2, gr = g.createLinearGradient(e, 0, e - 50 * m, 0); gr.addColorStop(0, `rgba(0,0,0,${.4 * Math.sin(ph2)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(e - 50 * m, H / 2, 50 * m, H / 2); }
    g.save(); g.translate(W / 2, H / 2); g.scale(c2 || 1e-3, 1 + .04 * Math.sin(ph2)); g.translate(-W / 2, -H / 2);
    lining(P, W / 2, H / 2, W / 2, H / 2, .4 * (1 - Math.abs(c2)));
    g.restore();
    const e = W / 2 + c2 * W / 2; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(W / 2 - 2 * m, H / 2, 4 * m, H / 2);
    if (f2 < 1) { g.fillStyle = 'rgba(255,245,225,.55)'; g.fillRect(e - 2 * m, H / 2, 3 * m, H / 2); }
  }
  g.restore();
}
// the folded cloth tied up with its own ties (끈): two bands of the edge silk round the bundle, crossing in the middle, and a bow on top.
// k 0 → 1 ties it (the bands run out from the middle, then the loops come up); 1 → 0 unties it. Drawn over fold(P, .5, …, { steps: 2 }).
export function tie(P, k) {
  if (k <= 0) return;
  const { g, W, H } = P, m = Math.min(W, H) / 1080, cx = W / 2, cy = H / 2, b = eio(seg(k, 0, .6)), l = back(seg(k, .45, 1));
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.setLineDash([]);
  const band = (x0, y0, x1, y1) => {
    g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 8 * m; g.shadowOffsetY = 4 * m; g.lineCap = 'butt'; g.lineWidth = 40 * m; g.strokeStyle = HEM;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore();
    g.lineWidth = 40 * m; g.strokeStyle = weave(P); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    cord(P, [[x0, y0], [x1, y1]], { col: GOLD, w: 3 * m });
  };
  band(cx, cy - H / 4 * b, cx, cy + H / 4 * b); band(cx - W / 4 * b, cy, cx + W / 4 * b, cy);
  if (l > 0) {
    g.save(); g.translate(cx, cy); g.scale(l * m, l * m);
    const loop = d => { const S = spline([[0, 0], [d * 60, -70], [d * 150, -64], [d * 140, -6], [d * 40, 10]], true, 8); g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10; g.shadowOffsetY = 6; g.fillStyle = HEM; g.fill(pathOf(S)); g.restore(); g.fillStyle = weave(P); g.fill(pathOf(S)); cord(P, [...S, S[0]], { w: 3 }); };
    const tail = d => { const S = spline([[0, 8], [d * 40, 60], [d * 90, 150], [d * 60, 160], [d * 10, 40]], true, 8); g.fillStyle = shade(HEM, -.1); g.fill(pathOf(S)); g.fillStyle = weave(P); g.fill(pathOf(S)); cord(P, [...S, S[0]], { w: 3 }); };
    tail(-1); tail(1); loop(-1); loop(1);
    const kn = spline([[-34, -26], [34, -26], [38, 22], [-38, 22]], true, 6); g.fillStyle = shade(HEM, .12); g.fill(pathOf(kn)); g.fillStyle = weave(P); g.fill(pathOf(kn)); cord(P, [...kn, kn[0]], { w: 3 });
    g.restore();
  }
  g.restore();
}
const back = t => { t = clamp(t); return t <= 0 ? 0 : 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2); };

// ── words ──
// subtitle on a cream silk label laid on the cloth: its edge bound in the border silk, a gold cord couched inside it; text in dark thread,
// the speaker in the lining red. The shared layout and its rules (core/brush.js: Korean two lines, translations three, never into the
// Shorts UI); only the label is this style's own.
export function wrapSubtitle(P, text, { who, y } = {}) {
  const L = subtitleLayout(P, text, { who, y, rim: 6 }), { g } = P, { x0, x1, top, h, k } = L;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.setLineDash([]);
  const p = new Path2D(); p.roundRect(x0, top, x1 - x0, h, 8 * k);
  g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 10 * k; g.shadowOffsetY = 5 * k; g.fillStyle = CREAM; g.fill(p); g.restore();
  g.fillStyle = weave(P); g.fill(p);
  g.lineWidth = 10 * k; g.strokeStyle = HEM; g.stroke(p);
  const i = 13 * k; cord(P, [[x0 + i, top + i], [x1 - i, top + i], [x1 - i, top + h - i], [x0 + i, top + h - i], [x0 + i, top + i]], { w: 2.4 * k });
  g.restore();
  return subtitleText(P, L, { who, col: THREAD, whoCol: LINING });
}
// satin threads for the title: a small tile of slanted threads, light and dark, repeated (seamless: the slant's period divides the tile)
const satinTile = P => kit(P, 'satinTile', () => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const t = c.getContext('2d');
  for (let i = -64, j = 0; i < 128; i += 4, j++) { t.strokeStyle = j % 3 === 0 ? 'rgba(0,0,0,.22)' : j % 3 === 1 ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.08)'; t.lineWidth = 2.2; t.beginPath(); t.moveTo(i, 64); t.lineTo(i + 64, 0); t.stroke(); }
  return c;
});
// the title embroidered: each letter satin-stitched from left to right in turn (reveal 0 → 1 across the letters), on a dark edge, then a cord
// couched round it. Returns the final box.
export function wrapTitle(P, text, x, y, size, { reveal = 1, col = '#F6D77A', edge = HEM, line = LINING } = {}) {
  if (reveal <= 0) return null;
  const { g } = P, ch = [...text], n = ch.length;
  g.save(); g.font = `${size}px ${P.titleFont}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.setLineDash([]);
  const w = g.measureText(text).width, x0 = x - w / 2, tile = g.createPattern(satinTile(P), 'repeat');
  ch.forEach((c, i) => {
    const r = clamp(reveal * (n * .5 + .5) - i * .5), lx = x0 + g.measureText(ch.slice(0, i).join('')).width, cw = g.measureText(c).width;
    if (r <= 0 || !c.trim()) return;
    g.save(); g.beginPath(); g.rect(lx - size * .12, y - size, (cw + size * .24) * clamp(r * 1.25), size * 2); g.clip();
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = size * .08; g.shadowOffsetY = size * .04; g.lineWidth = size * .12; g.strokeStyle = edge; g.strokeText(c, lx, y); g.restore();
    g.fillStyle = col; g.fillText(c, lx, y); g.fillStyle = tile; g.fillText(c, lx, y);
    g.restore();
    if (r > .8) { g.save(); g.globalAlpha *= clamp((r - .8) * 5); g.setLineDash([size * .05, size * .035]); g.lineWidth = size * .028; g.strokeStyle = line; g.strokeText(c, lx, y); g.restore(); }
  });
  g.restore();
  return { x0: x - w / 2 - size * .08, y0: y - size * .62, x1: x + w / 2 + size * .08, y1: y + size * .62 };
}
