// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 34.5;
export const SEC = { open: [0, 7.8], think: [7.8, 13.6], night: [13.6, 22.4], meet: [22.4, 34.5] };
export const SAY = [['n1', .8], ['n2', 4.4], ['h1', 8.1], ['a1', 11.1], ['n3', 14.4], ['n4', 19.6], ['n5', 22.8], ['h2', 27.0], ['n6', 29.1]];
export const T = {
  unwrap: [0, 1.3], knot: [0, .35], title: [.5, 1.7], titleOff: [6.0, 6.5],
  sewHouse: [.9, 2.0], sewStack: [1.4, 2.7], sewMen: [2.0, 3.5], sixth: [5.2, 5.9],   // the 6th sheaf on the elder's stack at 5.2, the younger's at 5.9
  home: [12.8, 13.7], dusk1: [13.6, 14.5], crescent: [14.0, 14.6],
  elder: { out: [14.5, 15.2], lift: 15.25, cross: [15.35, 16.35], drop: 16.4, back: [16.5, 17.4] },
  younger: { out: [17.0, 17.6], lift: 17.65, cross: [17.75, 18.75], drop: 18.8, back: [18.9, 19.75] },
  dawn: [19.6, 20.4], sun: [20.0, 20.6], morning: [20.2, 20.9], puzzle: [21.0, 22.4],
  dusk2: [22.4, 23.2], sunOff: [22.4, 22.8], fullMoon: [22.9, 23.7], come: [23.2, 23.9], take: 24.0, walk: [24.2, 26.2], hush: [25.7, 26.2], bump: 26.2,
  drop2: 28.0, hug: [28.6, 29.2], seam: [28.8, 30.8], titleEnd: [31.0, 31.8], wrap: [32.6, 33.9], knotEnd: [33.9, 34.4],
};
