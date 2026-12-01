// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 35;
export const SEC = { a: [0, 8.4], b: [8.4, 15], c: [15, 26], bed: [26, 29.4], end: [29.4, 35] };
export const SAY = [['n1', .5], ['n2', 5.5], ['n3', 9.0], ['s1', 12.7], ['n4', 15.5], ['s2', 20.8], ['n5', 23.5], ['n6', 27.3], ['n7', 30.9]];
// the camera's stops [t, zoom, x, y, screen y] (world point x, y shown at design point 540, screen y); between two stops it glides
export const CAM = [
  [0, 2.0, 300, 1090, 900], [8.4, 2.12, 300, 1090, 900],
  [9.5, 2.3, 760, 720, 840], [15.0, 2.38, 760, 720, 840],
  [16.0, 2.2, 740, 1050, 800], [26.0, 2.3, 740, 1050, 800],
  [27.2, 2.4, 740, 1235, 830], [29.4, 2.45, 740, 1235, 830],
  [30.8, 1, 540, 1010, 960], [35, 1, 540, 1010, 960],
];
// how far each jar has turned [t, radians]: A turns into view at the start, B turns a long way while the boat sails round it
export const ROT = {
  A: [[0, -.6], [3.2, 0], [8.4, .12]], B: [[0, -.9], [8.4, -.9], [10.6, -.72], [12.2, .3], [15.0, 1.35]],
  C: [[0, -.1], [15, -.1], [26, .04], [30.8, .06]], D: [[0, .1], [35, .3]],
};
export const BOAT = [[12.0, 60], [15.0, 200]];   // where the boat is round jar B (u)
export const T = {
  title: [.3, 1.0], titleOff: [5.1, 5.5], end: [30.95, 31.4],   // the end title waits for the camera to settle (30.8)
  drawA: [-.3, 3.8], grind: [5.6, 8.6], rice: [5.9, 8.4],
  drawB1: [9.0, 10.6], run: [9.5, 11.2], drawB2: [10.4, 12.4], arm: [12.6, 15.0], saltB: [14.4, 15.0],
  drawC: [15.3, 17.2], saltC: [16.0, 22.6], heavy: [18.5, 22.6], panic: [19.6, 23.4], sink: [22.8, 25.8],
  bed: [26.0, 27.8], grindBed: [26.8, 27.6],
};
