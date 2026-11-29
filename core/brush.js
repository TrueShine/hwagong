// brush.js — Korean painting toolkit for Canvas 2D: brush strokes, ink outlines, pigment fills, hanji paper, seals and
// subtitles that stay out of the Shorts UI. Pure helpers (shade, spline, strokePoly, ell, wrapLines, SAFE) also run in Node.
import { mulberry, hash, vnoise, clamp } from './lib.js';

// Shorts UI covers the bottom 20% (channel name, caption) and the right 12% (buttons). Applies when H >= W.
export const SAFE = { bottom: .20, right: .12 };

function rgb(c) {
  if (c.startsWith('rgb')) return c.match(/\d+/g).slice(0, 3).map(Number);
  const h = c.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}
// Mix a colour toward black (f < 0) or white (f > 0). Accepts '#rrggbb' or 'rgb(r,g,b)', returns '#rrggbb'.
export function shade(color, f) {
  const t = f < 0 ? 0 : 255, k = Math.abs(f);
  return '#' + rgb(color).map(v => Math.round(v + (t - v) * k).toString(16).padStart(2, '0')).join('');
}

// Catmull-Rom through the points; n samples per segment.
export function spline(pts, closed = false, n = 10) {
  const out = [], N = pts.length, get = i => closed ? pts[(i + N) % N] : pts[Math.max(0, Math.min(N - 1, i))];
  const segs = closed ? N : N - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  if (!closed) out.push(pts[N - 1]);
  return out;
}

// A brush stroke as a closed polygon: width varies with pressure noise and tapers at both ends.
export function strokePoly(P, w, { t0 = .18, t1 = .3, jit = .3, seed = 1, min = .12 } = {}) {
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const tot = L[L.length - 1] || 1, ph = hash(seed) * 50, A = [], B = [];
  for (let i = 0; i < P.length; i++) {
    const s = L[i] / tot;
    let tp = clamp(Math.min(s / t0, (1 - s) / t1)); tp = min + (1 - min) * Math.sin(tp * Math.PI / 2);
    const ww = w * tp * (1 + jit * (vnoise(s * 7 + ph) * 2 - 1)) / 2;
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    A.push([P[i][0] + nx * ww, P[i][1] + ny * ww]); B.push([P[i][0] - nx * ww, P[i][1] - ny * ww]);
  }
  return A.concat(B.reverse());
}

export const ell = (cx, cy, rx, ry, n = 14, rot = 0) =>
  Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [cx + Math.cos(a + rot) * rx, cy + Math.sin(a + rot) * ry]; });

// Break text into lines of at most maxChars, at spaces; a single word longer than maxChars is cut.
export function wrapLines(text, maxChars = 18) {
  const lines = []; let cur = '';
  for (let word of text.split(/\s+/).filter(Boolean)) {
    while (word.length > maxChars) { if (cur) { lines.push(cur); cur = ''; } lines.push(word.slice(0, maxChars)); word = word.slice(maxChars); }
    if (!word) continue;
    if (!cur) cur = word; else if (cur.length + 1 + word.length <= maxChars) cur += ' ' + word; else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ── small drawing helpers every style kit uses ──
// a polyline (or polygon when closed) as a Path2D
export const pathOf = (S, closed = true) => { const p = new Path2D(); S.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };
// how much the current transform scales: shadows, filters and line widths in screen pixels ignore the transform
export const scaleOf = g => { const m = g.getTransform(); return Math.hypot(m.a, m.b); };
// a figure at (x, y), scale s, facing look (1 right, -1 left): f draws it in its own units, feet at 0, 0
export const at = (P, x, y, s, look, f) => { const { g } = P; g.save(); g.translate(x, y); g.scale(s * look, s); f(g); g.restore(); };
// a jointed part: f draws it rotated by ang about its pivot (px, py)
export const part = (P, px, py, ang, f) => { const { g } = P; g.save(); g.translate(px, py); g.rotate(ang); f(); g.restore(); };
// an image as a pattern fixed to the screen whatever the current transform (a camera, a joint): its top-left at (dx, dy) in screen pixels
export function screenPattern(g, img, dx = 0, dy = 0) {
  const pt = g.createPattern(img, 'no-repeat'), m = g.getTransform();
  pt.setTransform(m.inverse().multiply(new DOMMatrix([1, 0, 0, 1, dx, dy])));
  return pt;
}
// mix two '#rrggbb' colours (t 0..1), and a colour with an alpha
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b), k = Math.max(0, Math.min(1, t)); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
// a kit's drawing state (a reveal level, the scene's light, a sheen) lives on the painter, not in a module global: two painters on one page
// never share it. kit(P, 'name', init) returns the same object for that painter every time, made by init() the first time.
export const kit = (P, key, init) => (P.kit ??= {})[key] ??= init();
export const rgba = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
const bbox = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of P) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };

// Translated subtitles: break text into lines no wider than maxW at the context's current font, at word boundaries
// (Intl.Segmenter, so Thai, Japanese and Chinese without spaces break between words too). Punctuation stays with the word before it,
// except opening marks (「 “ ( ¡ ¿), which go with the word after them.
export function wrapWidth(g, text, maxW) {
  const lines = []; let cur = '', open = '';
  for (const { segment: s } of new Intl.Segmenter(undefined, { granularity: 'word' }).segment(text)) {
    // an opening mark goes with the next word (« Le: the space after « goes along); a quote right after a letter (no space, no comma) is closing
    // even when it looks like an opening one (German „Vater“ closes with “)
    const opening = /^[\p{Ps}\p{Pi}¡¿]+$/u.test(s) && !(/^[\p{Pi}]+$/u.test(s) && /[\p{L}\p{N}]$/u.test(cur) && !open);
    if (opening || (open && !s.trim())) { open += s; continue; }
    const word = /[\p{L}\p{N}]/u.test(s), piece = open + s; open = '';
    if (word && cur.trim() && g.measureText((cur + piece).trimEnd()).width > maxW) { lines.push(cur.trimEnd()); cur = piece; }
    else cur += piece;
  }
  cur += open;
  if (cur.trim()) lines.push(cur.trimEnd());
  return lines.map(l => l.trimStart());
}

// The lines of one subtitle, the same rule in every style: Korean breaks by characters (wrapLines, two lines at most), a translation (no
// hangul) by width (wrapWidth, three lines at most). g.font must already be the subtitle font at `measure` px; avail is the room for the text,
// whoW the speaker name's width at that size; a translation wraps as if set at `wrapAt` px. Throws when there are too many lines.
export function subtitleLines(g, text, { avail, whoW = 0, k = 1, measure = 50, wrapAt = 46 }) {
  const foreign = !/[가-힣]/.test(text);
  const lines = foreign ? wrapWidth(g, text, avail * measure / (wrapAt * k) - whoW) : wrapLines(text), most = foreign ? 3 : 2;
  if (lines.length > most) throw new Error(`subtitle: more than ${most} lines: ${text}`);
  return lines;
}
// The layout every style's subtitle panel shares (only the panel's look is the style's own): the panel runs from 6% of the width to the
// Shorts safe edge (or 6% from the right on a wide frame); the text is centred, up to `max` px (sizes are for a 1080 frame), lines `lineH`
// apart; the panel is at least `minH` tall with `padV` around the text, `inset` of room left and right; rim: how far the style draws outside
// the panel (it counts for the safe area). Throws on more than 2 (Korean) / 3 (translated) lines, on text too wide even at 30 px, and (vertical
// frames) when the panel would reach into the Shorts UI. Returns the layout for subtitleText and the panel drawing.
export function subtitleLayout(P, text, { who, y, inset = 64, max = 50, lineH = 1.35, minH = 104, padV = 40, weight = 700, rim = 0 } = {}) {
  const { g, W, H } = P, k = Math.min(W, H) / 1080, sb = P.safeBox(), x0 = Math.round(W * .06), x1 = P.vertical ? sb.x1 - 12 * k : W - x0, avail = x1 - x0 - inset * k;
  const font = px => `${weight ? weight + ' ' : ''}${px}px ${P.bodyFont}`;
  g.save(); g.font = font(50);
  try {
    const whoW = who ? g.measureText(who).width + 22 : 0, lines = subtitleLines(g, text, { avail, whoW, k });
    const widest = Math.max(...lines.map(l => g.measureText(l).width)) + whoW;
    const fs = Math.max(30 * k, Math.min(max * k, 50 * avail / widest)), lh = fs * lineH, h = Math.round(Math.max(minH * k, lines.length * lh + padV * k));
    if (widest * fs / 50 > avail + 1) throw new Error(`subtitle: too wide even at the smallest size; shorten the line or the speaker name: ${text}`);
    const top = y ?? (sb.y1 - h - 40 * k), r = rim * k;
    if (P.vertical && (top + h + r > sb.y1 || top - r < 0)) throw new Error(`subtitle: outside safe area (y ${Math.round(top - r)}..${Math.round(top + h + r)}, safe to ${sb.y1})`);
    return { x0, x1, top, h, k, fs, lh, lines, whoW, widest, font };
  } finally { g.restore(); }
}
// The text of a laid-out subtitle, centred in its panel, the speaker's name first in whoCol. Draws at the identity transform and leaves no
// state behind. Returns the panel's box, the line count and where the text ends.
export function subtitleText(P, L, { who, col, whoCol } = {}) {
  const { g } = P; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.font = L.font(L.fs); g.textAlign = 'left'; g.textBaseline = 'middle';
  const total = L.widest * L.fs / 50, tx0 = (L.x0 + L.x1) / 2 - total / 2;
  L.lines.forEach((l, i) => {
    const ly = L.top + L.h / 2 + (i - (L.lines.length - 1) / 2) * L.lh + 2 * L.k; let tx = tx0;
    if (who && i === 0) { g.fillStyle = whoCol; g.fillText(who, tx, ly); }
    if (who) tx += L.whoW * L.fs / 50;
    g.fillStyle = col; g.fillText(l, tx, ly);
  });
  g.restore();
  return { x0: L.x0, y0: L.top, x1: L.x1, y1: L.top + L.h, lines: L.lines.length, textX1: tx0 + total };
}

export function createPainter(g, { W, H, seed = 42, paper = '#EADBBB', ink = '#211B15', titleFont = 'Brush', bodyFont = 'Batang' }) {
  const vertical = H >= W;   // Shorts shows its UI on square videos too

  // hanji: a coloured sheet, and a texture layer (mottling, fibres, specks, vignette) multiplied over everything at the end
  const sheet = document.createElement('canvas'), tex = document.createElement('canvas');
  sheet.width = tex.width = W; sheet.height = tex.height = H;
  {
    const R = mulberry(seed), area = W * H / (1080 * 1920), t = tex.getContext('2d');
    t.fillStyle = '#fff'; t.fillRect(0, 0, W, H);
    for (let i = 0; i < 70 * area; i++) {
      const x = R() * W, y = R() * H, r = 80 + R() * 260, gr = t.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(150,120,80,${.05 + R() * .06})`); gr.addColorStop(1, 'rgba(150,120,80,0)'); t.fillStyle = gr; t.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    t.lineCap = 'round';
    for (let i = 0; i < 1400 * area; i++) {
      const x = R() * W, y = R() * H, a = R() * Math.PI * 2, l = 12 + R() * 70, bend = (R() - .5) * 30;
      t.strokeStyle = R() < .7 ? `rgba(120,90,55,${.06 + R() * .1})` : 'rgba(255,255,255,.5)'; t.lineWidth = .5 + R() * 1.1;
      t.beginPath(); t.moveTo(x, y); t.quadraticCurveTo(x + Math.cos(a) * l / 2 + bend, y + Math.sin(a) * l / 2 - bend, x + Math.cos(a) * l, y + Math.sin(a) * l); t.stroke();
    }
    for (let i = 0; i < 500 * area; i++) { t.fillStyle = `rgba(90,60,30,${.12 + R() * .3})`; t.beginPath(); t.arc(R() * W, R() * H, .4 + R() * 1.5, 0, 7); t.fill(); }
    const m = Math.max(W, H), v = t.createRadialGradient(W / 2, H / 2, m * .35, W / 2, H / 2, m * .75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(110,80,40,.22)'); t.fillStyle = v; t.fillRect(0, 0, W, H);
    const p = sheet.getContext('2d'); p.fillStyle = paper; p.fillRect(0, 0, W, H); p.globalCompositeOperation = 'multiply'; p.drawImage(tex, 0, 0);
  }

  function texture(path, col, sd, [x0, y0, x1, y1], dir) {
    const R = mulberry(sd * 13 + 1), a0 = g.globalAlpha; g.save(); g.clip(path);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.hypot(x1 - x0, y1 - y0) / 2 + 10;
    g.lineCap = 'round';
    for (let k = 0; k < 46; k++) { // brush grain across the fill
      const off = (R() * 2 - 1) * r, len = r * (.6 + R() * .9), sx = cx + Math.cos(dir + Math.PI / 2) * off, sy = cy + Math.sin(dir + Math.PI / 2) * off;
      g.strokeStyle = R() < .6 ? shade(col, -.14) : shade(col, .16); g.globalAlpha = a0 * (.07 + R() * .1); g.lineWidth = 4 + R() * 14;
      g.beginPath(); g.moveTo(sx - Math.cos(dir) * len, sy - Math.sin(dir) * len); g.lineTo(sx + Math.cos(dir) * len, sy + Math.sin(dir) * len); g.stroke();
    }
    g.globalAlpha = a0 * .28; g.strokeStyle = shade(col, -.22); g.lineWidth = 9; g.stroke(path); // pigment pooling at the edge
    g.restore();
  }

  const P = {
    g, W, H, vertical, ink, paper, titleFont, bodyFont,   // motifs and series.js need the context, the frame size and the fonts
    begin() { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(sheet, 0, 0); },
    finish() { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .55; g.drawImage(tex, 0, 0); g.restore(); },

    // opts: seed, t0, t1, jit, min, a (alpha), dry (flying white 0..1), n, reveal (0..1: how much of the stroke is drawn yet).
    // Every drawing call multiplies the caller's globalAlpha, so a figure can be faded by setting it around the call.
    brush(pts, w, col = ink, o = {}) {
      const r = o.reveal ?? 1; if (r <= 0) return;
      let S = spline(pts, false, o.n || 12);
      if (r < 1) S = S.slice(0, Math.max(2, Math.ceil(S.length * r)));
      const a0 = g.globalAlpha; g.fillStyle = col; g.globalAlpha = a0 * (o.a ?? 1); g.fill(pathOf(strokePoly(S, w, o))); g.globalAlpha = a0;
      if (o.dry) { // flying white: paper-coloured streaks along the end of the stroke
        const R = mulberry(o.seed || 7); g.strokeStyle = paper; g.lineCap = 'round';
        for (let k = 0; k < 4; k++) {
          const off = (R() - .5) * w * .7, st = Math.floor(S.length * (1 - o.dry * (.5 + R() * .5)));
          g.lineWidth = .8 + R() * 1.6; g.globalAlpha = a0 * .55; g.beginPath();
          for (let i = st; i < S.length; i++) {
            const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            const x = S[i][0] - (b[1] - a[1]) / d * off, y = S[i][1] + (b[0] - a[0]) / d * off; i === st ? g.moveTo(x, y) : g.lineTo(x, y);
          }
          g.stroke();
        }
        g.globalAlpha = a0;
      }
    },

    // closed ink outline drawn as two or three broken strokes; reveal (0..1) draws them one after another
    outline(Pts, w, sd, col = ink, reveal = 1) {
      const n = Pts.length, R = mulberry(sd), cuts = 2 + Math.floor(R() * 2), st = Math.floor(R() * n);
      g.fillStyle = col;
      for (let c = 0; c < cuts; c++) {
        const part = clamp(reveal * cuts - c); if (part <= 0) break;
        const a = st + Math.floor(n * c / cuts), b = st + Math.floor(n * (c + 1) / cuts) + 2, seg = [];
        for (let i = a; i <= b; i++) seg.push(Pts[i % n]);
        const cut = part < 1 ? seg.slice(0, Math.max(2, Math.ceil(seg.length * part))) : seg;
        if (cut.length > 2) g.fill(pathOf(strokePoly(cut, w, { t0: .06, t1: .1, jit: .35, seed: sd * 7 + c, min: .25 })));
      }
    },

    // a pigment fill with brush grain, slightly off register from its ink outline.
    // fill null = ink outline only. Points are smoothed into a curve; pass raw: true for straight edges (boxes, doors) or dense lists.
    // opts: raw, n, seed, off, tex, dir, ink, w, inkCol, reveal (0..1: the outline is drawn first, then the colour comes in)
    shape(pts, fill, o = {}) {
      const S = o.raw ? pts : spline(pts, true, o.n || 10), path = pathOf(S), sd = o.seed || 3, [ox, oy] = o.off || [2.5, 2];
      const r = o.reveal ?? 1; if (r <= 0) return path;
      const fa = clamp((r - .4) / .6), oa = clamp(r / .6);
      if (fa > 0 && fill != null) {
      g.save(); g.globalAlpha *= fa; g.translate(ox, oy); g.fillStyle = fill; g.fill(path);
      if (o.tex !== false) texture(path, fill, sd, bbox(S), o.dir ?? .4);
      g.restore();
      }
      if (o.ink !== false && (o.w ?? 5) > 0) {
        P.outline(S, o.w ?? 5, sd, o.inkCol || ink, oa);
      }
      return path;
    },

    // wash (담채): translucent colour with soft, bleeding edges and no outline. reveal (0..1) fades it in
    wash(pts, color, { alpha = .35, blur = 5, raw = false, reveal = 1, n = 10 } = {}) {
      const S = raw ? pts : spline(pts, true, n), path = pathOf(S);
      if (reveal <= 0) return path;
      const m = g.getTransform(), k = Math.hypot(m.a, m.b);   // canvas filters ignore the transform: scale the blur ourselves
      g.save(); g.filter = `blur(${blur * k}px)`; g.globalAlpha *= alpha * clamp(reveal); g.fillStyle = color; g.fill(path); g.restore();
      return path;
    },

    // red seal with up to four characters, read top to bottom, right column first
    seal(x, y, size, text, { color = '#C13A2C' } = {}) {
      P.shape([[x, y], [x + size, y + 2], [x + size - 2, y + size], [x + 2, y + size - 2]], color, { raw: true, seed: 900, ink: false, tex: false, off: [0, 0] });
      const ch = [...text].slice(0, 4), cols = ch.length > 2 ? 2 : 1, rows = Math.ceil(ch.length / cols), fs = size * (cols > 1 ? .4 : .42);
      g.fillStyle = paper; g.font = `${fs}px ${titleFont}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      ch.forEach((c, i) => { const col = Math.floor(i / rows), row = i % rows; g.fillText(c, x + size * (cols > 1 ? (col ? .28 : .72) : .5), y + size * (rows > 1 ? .3 + row * .42 : .5)); });
    },

    title(text, x, y, size, { color = ink, font = titleFont } = {}) {
      g.font = `${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = color;
      const a0 = g.globalAlpha; g.globalAlpha = a0 * .35; g.fillText(text, x + 3, y + 3); g.globalAlpha = a0; g.fillText(text, x, y);
    },

    safeBox() { return vertical ? { x0: 0, y0: 0, x1: Math.round(W * (1 - SAFE.right)), y1: Math.round(H * (1 - SAFE.bottom)) } : { x0: 0, y0: 0, x1: W, y1: H }; },

    // hanji subtitle band with an optional seal (opts.seal: its text) and speaker name (opts.who). Throws when the text needs more than two lines,
    // when it can't fit even at the smallest size, or when
    // (vertical only) the band would reach into the Shorts UI. Returns the band's box.
    subtitle(text, { who, y, seal } = {}) {
      const k = Math.min(W, H) / 1080;   // sizes are designed for a 1080-wide (or -high) frame
      const sb = P.safeBox(), x0 = Math.round(W * .06), x1 = vertical ? sb.x1 - Math.round(12 * k) : W - x0;
      const sealSz = 64 * k, textX = x0 + 28 * k + (seal ? sealSz + 22 * k : 0), avail = x1 - 24 * k - textX;
      g.font = `700 50px ${bodyFont}`;   // measure at 50px, then scale
      const whoW50 = who ? g.measureText(who).width + 20 : 0;
      const lines = subtitleLines(g, text, { avail, whoW: whoW50, k });   // the one rule: Korean by characters, a translation by width
      const widest50 = Math.max(...lines.map(l => g.measureText(l).width)) + whoW50;
      const fs = Math.max(30 * k, Math.min(50 * k, 50 * avail / widest50)), lh = fs * 1.35, h = Math.round(Math.max(110 * k, lines.length * lh + 44 * k));
      const textX1 = textX + widest50 * fs / 50;
      if (textX1 > x1 - 12 * k) throw new Error(`subtitle: too wide even at the smallest size; shorten the line or the speaker name: ${text}`);
      const top = y ?? (sb.y1 - h - 40 * k);
      if (vertical && (top + h > sb.y1 || top < 0)) throw new Error(`subtitle: outside safe area (y ${Math.round(top)}..${Math.round(top + h)}, safe to ${sb.y1})`);
      P.shape([[x0, top], [x1, top + 3 * k], [x1 - 4 * k, top + h], [x0 + 3 * k, top + h - 2 * k]], '#F4EAD2', { raw: true, seed: 950, w: 5 * k, dir: 0, off: [0, 0] });
      P.brush([[x0 + 12 * k, top + h - 12 * k], [x1 - 14 * k, top + h - 10 * k]], 2.5 * k, ink, { seed: 951, a: .8 });
      if (seal) P.seal(x0 + 24 * k, top + (h - sealSz) / 2, sealSz, seal);
      g.font = `700 ${fs}px ${bodyFont}`; g.textAlign = 'left'; g.textBaseline = 'middle';
      lines.forEach((l, i) => {
        const ly = top + h / 2 + (i - (lines.length - 1) / 2) * lh + 2 * k; let tx = textX;
        if (who && i === 0) { g.fillStyle = '#C13A2C'; g.fillText(who, tx, ly); }
        if (who) tx += whoW50 * fs / 50;
        g.fillStyle = '#2A2118'; g.fillText(l, tx, ly);
      });
      return { x0, y0: top, x1, y1: top + h, textX1 };
    },
  };
  return P;
}
