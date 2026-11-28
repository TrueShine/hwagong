// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 50;
export const SEC = { hook: [0, 9.2], spring: [9.2, 17], harvest: [17, 29.4], greedy: [29.4, 43], close: [43, 50] };
export const SAY = [['n1', .6], ['o1', 5.4], ['n2', 9.6], ['h1', 14.2], ['n3', 17.4], ['h2', 22.0], ['n4', 25.6], ['o2', 29.8], ['n5', 36.8], ['k1', 39.9], ['n6', 43.4]];
export const T = {
  title: 1.0, leave: [5.6, 9.2], rolls: [9.2, 17, 29.4, 43],
  bandage: [11.0, 13.2], grow: [17.4, 20.6], sawStart: 21.4, saw: [21.6, 25.0], split: 25.0,
  snap: 31.8, saw2: [33.2, 36.2], split2: 36.2, swings: [40.2, 41.2, 42.2], titleEnd: 46.4,
};
