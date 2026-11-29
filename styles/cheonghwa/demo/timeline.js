// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 32;
export const BEAT = 60 / 86;
export const SEC = { open: [0, 6.9], moon: [6.9, 24.0], sleep: [24.0, 32] };
export const SAY = [['n1', .6], ['n2', 7.6], ['r1', 14.8], ['n3', 17.6], ['n4', 24.8], ['n5', 29.0]];
export const HITS = [12.0, 12.0 + BEAT, 12.0 + 2 * BEAT, 12.0 + 3 * BEAT];   // the pestle comes down
export const T = {
  moonIn: [.1, 2.2], gardenIn: [.6, 3.0], title: [.9, 1.9], titleOff: [5.8, 6.3],
  turn1: [6.4, 7.4], push: [7.4, 14.6], word: [11.9, 15.0], cloudIn: [15.0, 16.0], cakes: [16.2, 17.2],
  tilt: [17.6, 23.0], fall: [17.6, 23.1], hush: [11.55, 11.95], hush2: [28.0, 28.8], turn2: [23.5, 24.5],
  pull: [24.0, 27.6], cake: [25.4, 26.4], smile: [26.4, 27.4], end: [29.6, 32],
};
