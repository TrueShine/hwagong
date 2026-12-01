// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 34.4;
export const SEC = { open: [0, 4.8], years: [4.8, 10.4], rule: [10.4, 17.0], storm: [17.0, 22.4], rise: [22.4, 28.0], dragon: [28.0, 34.4] };
export const SAY = [['n1', .5], ['n2', 5.4], ['n3', 10.6], ['n4', 13.8], ['n5', 17.3], ['n6', 22.6], ['n7', 28.7]];
export const T = {
  drop: [0, .28], spread: [.28, 2.6], coil: [.7, 3.2], eye: [3.0, 3.5], hills: [2.6, 4.4], village: [3.2, 4.8],
  rings: [5.2, 10.2], blink: 8.2, pearl: [10.8, 11.8],
  storm: [17.2, 20.0], thunder: [18.3, 20.6], rain: [18.5, 19.3], dark: [19.6, 20.4], hush: [21.2, 22.4],
  rise: [22.4, 28.0], dragon: [28.3, 30.0], title: [30.0, 30.5],
};
// camera stops [t, zoom, x, y] (design coordinates); between stops it glides. From 22.4 to 28 it follows the head instead, then pulls back to the next stop (index.html).
export const CAM = [
  [0, 2.6, 640, 1020], [2.9, 2.6, 640, 1020], [4.8, 1, 540, 960], [10.2, 1.12, 520, 1000],
  [10.6, 1.12, 520, 1000], [11.8, 1, 560, 640], [13.4, 1, 560, 640], [14.4, 2.2, 210, 870], [16.4, 2.2, 210, 870],
  [17.8, .8, 540, 560], [22.4, .8, 540, 560],
  [29.8, 1.05, 560, -540], [34.4, 1.05, 560, -540],
];
