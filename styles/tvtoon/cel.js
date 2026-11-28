// cel.js — 90s TV cartoon drawing for hwagong: flat cel fills with one shadow tone and an even ink line,
// watercolour backgrounds, TV-style subtitles, and an old-TV screen pass. Uses brush.js for the washes and the safe area.
import { spline, wrapLines, wrapWidth, shade } from '../../core/brush.js';
import { mulberry } from '../../core/lib.js';

export const LINE = '#1A1410';
const pathOf = P => { const p = new Path2D(); P.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; };

// a cel: flat fill, a shadow crescent on the side away from the light (light from the upper left), an even outline.
// opts: raw (points already final), n (spline samples), shadow (colour, default: fill darkened), sh ([dx, dy] shadow offset),
// line (outline width, 0 = none), noShadow
export function cel(P, pts, fill, { raw = false, n = 8, shadow, sh = [10, 8], line = 5, noShadow = false } = {}) {
  const { g } = P, S = raw ? pts : spline(pts, true, n), path = pathOf(S);
  g.fillStyle = fill; g.fill(path);
  if (!noShadow) {
    g.save(); g.clip(path); g.fillStyle = shadow ?? shade(fill, -.22); g.fill(path);
    g.translate(-sh[0], -sh[1]); g.fillStyle = fill; g.fill(path); g.restore();
  }
  if (line > 0) { g.lineWidth = line; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = LINE; g.stroke(path); }
  return path;
}
// an open ink line (hair strands, mouth, folds) of even width
export function ink(P, pts, w = 4, col = LINE) {
  const { g } = P, S = spline(pts, false, 8); g.beginPath(); S.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]));
  g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col; g.stroke();
}
export function dot(P, x, y, r, col = LINE) { const { g } = P; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }

// a big shiny cartoon eye: white, iris, pupil, two highlights. look: [-1..1, -1..1], blink 0..1
export function eye(P, x, y, r, { look = [0, 0], blink = 0, iris = '#5A3A22' } = {}) {
  const { g } = P;
  if (blink > .85) { ink(P, [[x - r, y], [x, y + r * .25], [x + r, y]], r * .22); return; }
  g.save(); g.translate(x, y); g.scale(1, 1 - blink);
  cel(P, Array.from({ length: 14 }, (_, i) => [Math.cos(i / 14 * 6.283) * r * .8, Math.sin(i / 14 * 6.283) * r]), '#FFFFFF', { noShadow: true, line: r * .14 });
  dot(P, look[0] * r * .3, look[1] * r * .3, r * .55, iris); dot(P, look[0] * r * .3, look[1] * r * .3, r * .3);
  dot(P, look[0] * r * .3 - r * .2, look[1] * r * .3 - r * .25, r * .16, '#FFFFFF'); dot(P, look[0] * r * .3 + r * .18, look[1] * r * .3 + r * .2, r * .07, '#FFFFFF');
  g.restore();
}

// a watercolour background band: soft wash, no outline, a few paler strokes inside for the brush
export function bg(P, pts, col, sd = 1, { alpha = .85, blur = 6 } = {}) {
  P.wash(pts, col, { alpha, blur });
  const R = mulberry(sd), { g } = P, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  g.save(); g.clip(pathOf(spline(pts, true, 8)));
  for (let i = 0; i < 10; i++) P.wash([[x0 + R() * (x1 - x0), y0 + R() * (y1 - y0)], [x0 + R() * (x1 - x0), y0 + R() * (y1 - y0)], [x0 + R() * (x1 - x0), y0 + R() * (y1 - y0)]], shade(col, R() < .5 ? .18 : -.12), { alpha: .35, blur: 14 });
  g.restore();
}

// a TV subtitle (the painter's body font, 'TvSub' in the demo): white letters with a thick dark edge, name in yellow; same safe-area rules
// as brush.js subtitles. A translation (no hangul) breaks by width, at about 50px, up to three lines.
export function tvSubtitle(P, text, { who, y } = {}) {
  const { g, W, H } = P, F = P.bodyFont || 'TvSub';
  const sb = P.safeBox(), k = Math.min(W, H) / 1080, x0 = Math.round(W * .06), x1 = P.vertical ? sb.x1 - 12 * k : W - x0;
  g.font = `54px ${F}`;
  const whoW = who ? g.measureText(who + ' ').width : 0, foreign = !/[가-힣]/.test(text);
  const lines = foreign ? wrapWidth(g, text, (x1 - x0) * 54 / (50 * k) - whoW) : wrapLines(text);
  if (lines.length > (foreign ? 3 : 2)) throw new Error(`subtitle: more than ${foreign ? 3 : 2} lines: ${text}`);
  const widest = Math.max(...lines.map(l => g.measureText(l).width)) + whoW;
  const fs = Math.max(30 * k, Math.min(56 * k, 54 * (x1 - x0) / widest)), lh = fs * 1.3, h = lines.length * lh + 24 * k;
  if (x0 + widest * fs / 54 > x1) throw new Error(`subtitle: too wide even at the smallest size: ${text}`);
  const top = y ?? (sb.y1 - h - 40 * k);
  if (P.vertical && (top + h > sb.y1 || top < 0)) throw new Error(`subtitle: outside safe area (y ${Math.round(top)}..${Math.round(top + h)}, safe to ${sb.y1})`);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.font = `${fs}px ${F}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const total = widest * fs / 54, cx = (x0 + x1) / 2;
  lines.forEach((l, i) => {
    const ly = top + 12 * k + lh * (i + .5); let tx = cx - total / 2;
    const put = (s, col) => { g.lineWidth = fs * .22; g.strokeStyle = '#1A1410'; g.strokeText(s, tx, ly); g.fillStyle = col; g.fillText(s, tx, ly); };
    if (who && i === 0) { put(who, '#FFD23F'); }
    if (who) tx += whoW * fs / 54;
    put(l, '#FFFFFF');
  });
  g.restore();
  return { x0, y0: top, x1, y1: top + h };
}

// the old-TV pass over the finished frame: faint scanlines, a soft colour bleed, a dark vignette.
// No per-frame brightness change: at 24 fps it reads as flicker on a phone, not as an old TV (t is kept for the call shape)
export function crt(P, t) {
  const { g, W, H } = P, cv = g.canvas;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = .12; g.globalCompositeOperation = 'screen'; g.drawImage(cv, 3, 0); g.globalCompositeOperation = 'source-over';
  g.globalAlpha = .07; g.fillStyle = '#000'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1.5);
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.max(W, H) * .72);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,6,2,.45)'); g.globalAlpha = 1; g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.restore();
}
