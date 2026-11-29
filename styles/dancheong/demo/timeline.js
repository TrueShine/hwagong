// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 34.6;
export const SEC = { palace: [0, 6.4], shore: [6.4, 13.0], sea: [13.0, 16.2], hall: [16.2, 27.2], back: [27.2, 34.6] };
export const SAY = [['n1', .6], ['z1', 6.7], ['n2', 10.3], ['k1', 16.6], ['t1', 20.6], ['k2', 24.1], ['n3', 27.5], ['t2', 30.7]];
export const WIPE = .45, PAINT = 1.1;   // a fresh base coat brushed down over the old scene, then the new one laid from the outside in
export const T = {
  frame: [0, 1.3], open: [0, 1.6], title: [.9, 1.6], titleOff: 6.0,
  pop: [7.1, 8.1], hop: [11.3, 12.1], dive: [12.2, 13.0],
  tilt: [13.0, 14.3], swim: [13.0, 16.2], hush: [15.9, 16.55],
  shock: 18.8, tale: [21.2, 22.6], taleOff: [24.0, 24.7], point: 24.2, leave: [25.6, 27.2],
  arrive: [27.2, 28.4], leap: [28.7, 29.5], word: [28.9, 31.3], mock: [30.7, 33.2], sink: [32.9, 34.4],
};
