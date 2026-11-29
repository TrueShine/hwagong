// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 34.5;
// front: the willow by day; night: the back of the vase, the temple; end: the front again. The pot turns between them (T.turn1, T.turn2).
export const SEC = { front: [0, 9.9], night: [9.9, 30], end: [30, 34.5] };
export const SAY = [['n1', .6], ['n2', 5.2], ['n3', 10.0], ['s1', 14.9], ['n4', 24.6], ['n5', 30.1]];
export const T = {
  bands: [.2, 1.6], title: [.5, 1.4], titleOff: [5.5, 6.1], climb: [.3, 6.6], walk: [4.0, 6.2], raise: [6.2, 6.7], retreat: [7.0, 8.4], parents: [7.2, 8.8],
  turn1: [8.9, 9.9], coil: [10.2, 13.4], push: [13.9, 15.3], tilt: [17.6, 19.0], strikes: [19.0, 20.9, 22.8], fall: [23.0, 24.4],
  release: [23.2, 24.4], pull: [23.2, 24.8], dawn: [23.8, 26.6], stand: [24.8, 25.3], walk2: [25.3, 26.9], kneel: [26.9, 27.5],
  turn2: [29.0, 30.0], rise: [30.2, 34.2], glint: 33.6,
};
