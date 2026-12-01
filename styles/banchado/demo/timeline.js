// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 34;
export const SEC = { open: [0, 4.6], follow: [4.6, 12.8], river: [12.8, 19.6], cross: [19.6, 27.4], sheet: [27.4, 34] };
export const SAY = [['n1', .6], ['n2', 5.1], ['n3', 9.0], ['n4', 13.2], ['s1', 16.0], ['n5', 20.2], ['n6', 24.6], ['n7', 28.4]];
export const T = {
  unroll: [0, 3.2], draw: [-1.4, 3.4], title: [.6, 5.0], march: [0, 12.6], hush: [12.6, 13.1], bridge: [15.4, 19.6], go: 19.6,
  pull: [27.4, 30.0], titleEnd: [29.6, 34],
};
// how far the head of the procession has walked along the road: it halts at the river bank while the boats come, then crosses
export const HEAD = [[0, 1700], [13.4, 2936], [19.6, 2936], [25.5, 3680], [34, 4560]];
