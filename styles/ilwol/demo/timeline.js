// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 34;
export const SEC = { open: [0, 6.2], plea: [6.2, 14.4], cave: [14.4, 25.4], found: [25.4, 34] };
export const SAY = [['n1', .6], ['n2', 6.5], ['h1', 10.7], ['n3', 15.0], ['n4', 19.9], ['n5', 25.7], ['n6', 29.9]];
export const TURN = 1.0;   // the panels turn over at every scene change, centred on the change
export const T = {
  unfold: [0, 2.1], title: [1.5, 2.2], titleOff: [5.45, 5.7], rise: [1.6, 3.6], descend: [2.4, 6.2],
  gift: [10.7, 11.4], days: [14.9, 19.3], leap: [17.5, 18.5], dawn: [19.9, 20.5], rise2: [20.1, 20.5], walk: [20.5, 21.5],
  near: [20.4, 21.6], morph: [21.6, 23.6], push: [23.6, 25.9], pull: [25.4, 30.4], titleEnd: [29.7, 30.4], pak: 33.4,
};
