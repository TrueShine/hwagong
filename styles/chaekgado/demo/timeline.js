// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 35.2;
export const SEC = { shelf: [0, 4.6], king: [4.6, 10.6], cons: [10.6, 22.3], vow: [22.3, 30.7], end: [30.7, 35.2] };
export const SAY = [['n1', .6], ['n2', 4.3], ['s1', 7.7], ['n3', 11.1], ['n4', 14.4], ['n5', 18.0], ['n6', 22.4], ['n7', 27.4], ['n8', 30.2]];
// when each bay's things slide in at the start (0.55 s each), the hard books piling up, and the camera's stops [t, zoom, x, y, screen y]
export const ARRIVE = { B2: -.3, C1: -.15, D2: 0, B1: .15, A3: .3, C2: .45, D1: .6, A2: .75, E1: .9, E2: 1.0, E3: 1.1 };   // the first ones are already moving at 0
export const CAM = [
  [0, 1, 540, 960, 960], [2.2, 1, 540, 960, 960], [4.4, 1.08, 470, 900, 960],
  [5.8, 2.15, 230, 805, 780], [10.5, 2.3, 230, 805, 780],
  [11.6, 1.62, 730, 805, 780], [17.9, 1.66, 730, 805, 780],
  [18.9, 1.5, 370, 1150, 780], [22.3, 1.53, 370, 1150, 780],
  [23.2, 1.65, 740, 1440, 780], [30.7, 1.72, 740, 1440, 780],
  [31.8, .96, 540, 990, 960], [35.2, .96, 540, 990, 960],
];
export const T = {
  pile: [.5, 3.4], title: [.3, .8], titleOff: [4.95, 5.3], lift: [7.55, 8.4],
  openB2: [11.5, 12.2], chart: [11.9, 13.3], tongue: [14.7, 15.4], glow: [15.1, 15.6], gDraw: [15.5, 16.1], gFly: [16.2, 17.0],
  small: [[18.1, 18.3], [18.8, 19.0], [19.5, 19.8]],   // each book opens (0.5 s) from the first time; its picture and letter come from the second (0.7 s)
  openD2: [22.8, 23.4], sky: [23.2, 24.0, 25.0], combo: [27.5, 27.75, 28.0, 28.25],
  openA2: [31.2, 31.8], basics: [31.7, 32.6], end: [31.8, 32.2],   // after the camera has pulled back to the whole shelf (31.8), so the title sits over no bay's picture
};
