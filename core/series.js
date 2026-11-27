// series.js — the same opening mark and closing card on every film of a channel.
// series.json (in the project; the agent copies ~/.config/hwagong/series.json there when it exists):
//   { "channel": "…", "seal": "…", "open": { "text": "…", "seconds": 1.5 }, "close": { "text": "…", "seconds": 2.0 } }
// open/close may be null to switch them off. The channel name is the user's; nothing here names hwagong.
import { clamp, seg, ss, back } from './lib.js';

// when the marks are on screen: { open: [0, a] | null, close: [DUR - b, DUR] | null }
export function seriesWindows(cfg, DUR) {
  return {
    open: cfg?.open ? [0, cfg.open.seconds ?? 1.5] : null,
    close: cfg?.close ? [DUR - (cfg.close.seconds ?? 2), DUR] : null,
  };
}

// read the project's series.json; null when there is none (the film simply has no series marks)
export async function loadSeries(url = 'series.json') {
  try { const r = await fetch(url); return r.ok ? await r.json() : null; } catch { return null; }
}

// The marks use the painter's paper, ink, titleFont and bodyFont, so each style's own fonts and colours carry through.
// the opening mark: a small band at the top of the first shot — channel name and seal, never covering the hook.
// t: seconds since the film started
export function drawOpen(P, t, cfg) {
  const len = cfg.open?.seconds ?? 1.5; if (!cfg.open || t < 0 || t > len) return;
  const { g, W, H } = P, a = Math.min(ss(seg(t, 0, .25)), 1 - ss(seg(t, len - .3, len)));
  if (a <= 0) return;
  const k = Math.min(W, H) / 1080, y = Math.round(H * .045), h = Math.round(120 * k), x0 = Math.round(W * .06), x1 = Math.round(W * .7);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha *= a;
  P.shape([[x0, y], [x1, y + 2 * k], [x1 - 3 * k, y + h], [x0 + 2 * k, y + h - 2 * k]], P.paper, { raw: true, seed: 960, w: 4 * k, dir: 0, off: [0, 0] });
  if (cfg.seal) { const s = 84 * k, sk = back(seg(t, .1, .35), 2.4); g.save(); g.translate(x0 + 18 * k + s / 2, y + h / 2); g.scale(sk, sk); P.seal(-s / 2, -s / 2, s, cfg.seal); g.restore(); }
  const tx = x0 + (cfg.seal ? 120 : 24) * k;
  const room = x1 - 16 * k - tx, fit = (base, font, text) => { g.font = `${base}px ${font}`; const w = g.measureText(text).width; return Math.max(12, Math.floor(base * Math.min(1, room / Math.max(1, w)))); };   // long names shrink to the band
  g.font = `${fit(Math.round(64 * k), P.titleFont, cfg.channel ?? '')}px ${P.titleFont}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = P.ink;
  g.fillText(cfg.channel ?? '', tx, y + h * (cfg.open.text ? .38 : .52));
  if (cfg.open.text) { g.font = `700 ${fit(Math.round(30 * k), P.bodyFont, cfg.open.text)}px ${P.bodyFont}`; g.fillStyle = '#8A2A20'; g.fillText(cfg.open.text, tx, y + h * .78); }
  g.restore();
}

// the closing card: hanji covers the frame, the channel name is written in, the seal is stamped, one line below.
// tl: seconds since the card started
export function drawClose(P, tl, cfg) {
  if (!cfg.close || tl < 0) return;
  const { g, W, H } = P, k = Math.min(W, H) / 1080, cover = ss(seg(tl, 0, .35));
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.save(); g.globalAlpha *= cover; P.begin(); g.restore();
  const w = clamp(seg(tl, .25, 1.0)), name = cfg.channel ?? '';
  g.save(); g.beginPath(); g.rect(0, 0, W * .1 + w * W * .8, H); g.clip(); P.title(name, W / 2, H * .46, Math.round(150 * k)); g.restore();
  if (cfg.seal && tl > .9) { const s = 110 * k, sk = back(seg(tl, .9, 1.15), 2.4); g.save(); g.translate(W * .78, H * .38); g.scale(sk, sk); P.seal(-s / 2, -s / 2, s, cfg.seal); g.restore(); }
  if (cfg.close.text) { g.globalAlpha *= ss(seg(tl, 1.0, 1.3)); g.font = `700 ${Math.round(46 * k)}px ${P.bodyFont}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = P.ink; g.fillText(cfg.close.text, W / 2, H * .56); }
  g.restore();
}
