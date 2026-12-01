// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 35;
export const SEC = { mount: [0, 5.85], spring: [5.85, 12.0], pool: [12.0, 25.5], home: [25.5, 35] };
export const SAY = [['n1', .9], ['n2', 6.05], ['n3', 8.9], ['n4', 12.3], ['n5', 16.5], ['s1', 20.25], ['n6', 22.15], ['n7', 25.75]];
// the cloth's folds: [start, end, steps, from scene, to scene]. The opening unties and unfolds a bundle; the closing folds and ties it again.
export const FOLDS = [[5.45, 6.25, 1, 'mount', 'spring'], [11.6, 12.4, 1, 'spring', 'pool'], [25.1, 25.9, 1, 'pool', 'home']];
export const OPEN = { untie: [0, .3], unfold: [.3, 1.2] }, CLOSE = { fold: [29.35, 30.35], tie: [30.3, 30.6] };
export const T = {
  title: [1.2, 1.45], titleOff: 5.45, walk: [1.2, 5.6],
  scoop: [6.5, 7.3], sip: [7.3, 8.3], young1: [8.4, 9.9], stand1: [9.9, 10.9],
  scoop2: [12.6, 13.6], young2: [13.8, 15.2], stand2: [15.0, 15.8], pan: [15.2, 16.6], run: [15.4, 16.9], kneel3: [16.7, 17.2],
  gulp: [17.2, 20.25], shout: [20.25, 21.2], gulp2: [21.2, 21.4], push: [17.0, 18.8], shrink: [21.4, 22.75], pop: [22.6, 22.9], pull: [22.75, 23.75],
  word1: [17.2, 17.6, 20.2], word2: [22.8, 23.05, 25.1],
  wrap: [26.1, 27.6], knot: [27.6, 28.1], carry: [28.1, 29.3], titleEnd: [30.6, 30.9],
};
