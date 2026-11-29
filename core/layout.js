// layout.js — place a page designed for one frame (1080x1920 vertical by default) on whatever canvas it renders at.
// Rule, the same for every size: contain and centre. k = the largest scale at which the whole design frame fits; the leftover room is split
// evenly (above/below on a taller phone, left/right on a 16:9 frame, where the design becomes a centred column). Nothing designed ever falls off
// the canvas, and a box inside the design's Shorts safe area stays inside the canvas's (core/brush.js SAFE). Full-bleed fills use P.W × P.H, not box().
//   const L = fit(P); P.title('제목', ...L.at(540, 320), L.len(120)); TEXTS: { id, text, ...L.box(100, 200, 980, 400) }
export function fit(P, designW = 1080, designH = 1920) {
  const k = Math.min(P.W / designW, P.H / designH), ox = (P.W - designW * k) / 2, oy = (P.H - designH * k) / 2;
  return {
    k,
    at: (x, y) => [ox + x * k, oy + y * k],
    len: v => v * k,
    box: (x0, y0, x1, y1) => ({ x0: ox + x0 * k, y0: oy + y0 * k, x1: ox + x1 * k, y1: oy + y1 * k }),
  };
}
