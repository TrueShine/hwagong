// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 66;

export const SEC = {
  hook: [0, 5], title: [5, 11], pass: [11, 25.5], night: [25.5, 39], rope: [39, 51], peak: [51, 58.5], close: [58.5, 66],
};

// voice lines: id (lines.json), start time
export const SAY = [
  ['hook', 1.0], ['intro', 8.0], ['n1', 11.4], ['n2', 16.2], ['n3', 25.9], ['door', 31.4], ['paw', 36.2],
  ['pray', 41.2], ['n4', 47.0], ['n5', 52.4], ['moral', 59.2], ['gag', 62.0],
];

// picture beats
export const T = {
  roar: .35, pullback: [.6, 4.6], momIn: 3.4,
  titleDraw: [5.0, 6.6], titleWrite: [6.3, 7.3], magpieIn: 7.4,
  passes: [15.0, 17.4, 19.8],            // each: tiger in, then a cake taken 1.0 s later
  hush: [21.4, 23.6],                    // first silence: empty basket, push in
  nightTurn: [23.6, 25.5],               // colour drains, moon rises
  knock: [31.0, 31.35], tear: 35.8,
  climb: [39.0, 41.0], ropeDown: [43.6, 45.2], rise: [45.6, 48.4], oldRope: 46.4, snap: 48.6, thud: 49.6,
  hush2: [50.2, 51.2],                   // second silence before the peak
  bloom: [51.2, 53.4],
  closeFace: [64.0, 66.0],
};

// music: tempo per section and the cues the score hits
export const MUSIC = [
  { from: 0, to: 5, bpm: 84, part: 'hook' },
  { from: 5, to: 11, bpm: 84, part: 'title' },
  { from: 11, to: 21.4, bpm: 108, part: 'pass' },          // speeds up with each pass (jajinmori feel)
  { from: 23.6, to: 39, bpm: 66, part: 'night' },
  { from: 39, to: 50.2, bpm: 96, part: 'rope' },
  { from: 51.2, to: 58.5, bpm: 60, part: 'peak' },
  { from: 58.5, to: 66, bpm: 84, part: 'close' },
];
