// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 32;
export const SEC = { open: [0, 5.2], spring: [5.2, 10.2], summer: [10.2, 18.6], autumn: [18.6, 24], winter: [24, 28.6], again: [28.6, 32] };
export const SAY = [['n1', .7], ['n2', 5.6], ['n3', 10.8], ['n4', 14.8], ['n5', 19.2], ['n6', 24.5], ['n7', 29.1]];
// blooms: [start, length, where the new season lands (screen x, y as a share of the frame)]
export const T = {
  paint: [0, 2.6], hopperOn: [0, 1.3], title: [.3, 4.6], seal: 2.4, hop: [2.0, 2.6], hop2: [7.4, 8.0],
  land: [8.0, 8.6], dragon: [10.9, 12.4], cicada: [11.6, 14.4], push: [14.2, 16.2], cricket: [19.5, 23.6], hush: [23.6, 24.8],
  down: [25.2, 27.6], up: [28.8, 31.4], hatch: [29.3, 30.0], babyHop: [30.0, 30.7],
  blooms: [[10.2, 1.3, .85, .15], [18.6, 1.3, .1, .8], [24.0, 1.3, .5, -.05], [28.6, 1.3, .3, .55]],
};
