// The one source of timing for picture, voice, music, sound and subtitles. Seconds. Hits fall on the words of the narration
// (voice/words.json: 펑 19.3, 미끌 21.08, 콕 22.58, 쿵 24.42, 돌돌 26.26, 영차 27.88, 풍덩 29.28).
export const DUR = 34.6;
export const SEC = { open: [0, 4.6], kitchen: [4.6, 14.6], night: [14.6, 18.8], trap: [18.8, 28.9], river: [28.9, 31.4], end: [31.4, 34.6] };
export const SAY = [['t1', .3], ['n1', 4.7], ['h1', 7.6], ['n2', 10.5], ['t2', 15.2], ['n3', 19.0], ['n3b', 22.1], ['n4', 24.0], ['n5', 27.4], ['g1', 31.6]];
// helpers hop in from the doorway and land at these times (n2 names them one by one)
export const ARRIVE = { egg: 7.0, awl: 10.5, dung: 11.36, millstone: 12.18, mat: 12.94, jige: 13.72 };
export const HIT = { pop: 19.3, slip: 21.08, jab: 22.58, thud: 24.42, roll: 26.26, heave: 27.88, splash: 29.28 };
// scene changes: the next scene's slip is brushed over the old one in d seconds, finishing at t0
export const SWEEPS = [[4.6, .7], [14.6, .7], [18.8, .7], [28.9, .5], [31.4, .5]];
export const T = { title: [.4, 1.4], titleEnd: [31.0, 32.0], roar: [15.2, 16.1], walk: [14.6, 18.8] };
