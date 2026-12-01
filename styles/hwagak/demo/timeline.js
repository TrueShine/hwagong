// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 34.8;
export const SAY = [['n1', .5], ['n2', 5.0], ['n3', 8.3], ['d1', 12.3], ['c1', 14.2], ['n4', 16.1], ['n5', 20.6], ['n6', 25.2]];
// the camera's stops [t, zoom, x, y, screen y]: between two stops it glides (eased). Panels are visited in story order (a snake through
// the 3×3 grid); during the bead's fall it pushes in slowly, then tilts down after the bead into the panel below.
export const CAM = [
  [0, .9, 540, 960, 800], [1.2, .9, 540, 960, 800],
  [2.4, 3, 238, 586, 760], [4.6, 3.06, 238, 586, 760],     // 1 the old couple
  [5.3, 3, 540, 586, 760], [8.0, 3.06, 540, 586, 760],     // 2 the thief
  [8.7, 3, 842, 586, 760], [10.0, 3, 842, 586, 760],       // 3 crossing over
  [10.7, 3, 842, 960, 760], [11.5, 3, 842, 960, 760],      // 4 the bead back
  [12.2, 3, 540, 960, 760], [13.4, 3, 540, 960, 760],      // 5 "have you got it?"
  [14.1, 3, 238, 960, 760], [14.4, 3, 238, 960, 760],      // 6 "yes!"
  [16.1, 3.4, 226, 990, 760], [16.7, 3.4, 226, 990, 760],  //   the slow push while the bead falls
  [17.7, 3, 238, 1334, 760], [20.2, 3.04, 238, 1334, 760], // 7 under the water
  [20.9, 3, 540, 1334, 760], [24.8, 3.06, 540, 1334, 760], // 8 the quarrel
  [25.5, 3, 842, 1334, 760], [28.4, 3.06, 842, 1334, 760], // 9 the fish's belly
  [29.8, .9, 540, 960, 800], [DUR, .9, 540, 960, 800],     // the whole box again
];
// each panel's figures paint on (story order 1..9)
export const PAINT = [[.2, 1.4], [4.7, 5.5], [8.1, 8.9], [10.1, 10.9], [11.5, 12.2], [13.3, 14.0], [16.9, 17.7], [20.3, 21.1], [24.9, 25.7]];
export const T = {
  title: [.3, .8], titleOff: [4.85, 5.2], gone: [4.9, 5.3], run: [5.4, 7.9], swim: [8.7, 10.1], lift: [10.9, 11.6], ask: [12.2, 12.6],
  answer: [14.2, 14.7], fall: [14.35, 16.1], sink: [16.1, 18.6], splash: [16.1, 16.9], word: [16.1, 16.4, 18.4],
  fish: [18.2, 19.4], gulp: [19.4, 20.2], fight: [20.8, 21.3], pop: [26.4, 27.2], hold: [27.2, 28.2],
  home: [29.9, 30.4], end: [30.2, 30.6],
};
