// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 54;

export const SEC = { hook: [0, 4.5], open: [4.5, 10.5], road: [10.5, 20], hut1: [20, 32], hut2: [32, 44], close: [44, 54] };

export const SAY = [
  ['eolssu', 1.0], ['st1', 5.3], ['st2', 11.0], ['d1', 23.6], ['o1', 26.0], ['st3', 32.4], ['d2', 39.6], ['st4', 45.0], ['eolssu2', 49.0],
];

// the old men's songs (haegeum carries the tune, the mouth follows it)
export const SONG = [{ from: .2, to: 4.4, good: true }, { from: 20.4, to: 23.4, good: true }, { from: 35.6, to: 38.4, good: false }];

export const T = {
  pullback: [.5, 4.3],
  tellerDraw: [4.6, 5.3], titleWrite: [5.4, 6.4],
  walk: [10.5, 17.0], dusk: [15.0, 18.5], hutIn: 17.5,
  pops: [21.0, 21.4, 21.8], danceA: [21.8, 23.4],
  hush1: [27.6, 28.4], swing1: 28.4, pop1: 28.6, gift: [29.2, 30.4], joy: [30.5, 32],
  pops2: [33.0, 33.3, 33.6], hush2: [41.2, 41.8], swing2: 41.8, slap: 42.0,
  faceIn: [48.6, 54],
};

export const MUSIC = [
  { from: 0, to: 4.5, bpm: 72, part: 'hook' },
  { from: 4.5, to: 10.5, bpm: 72, part: 'open' },
  { from: 10.5, to: 20, bpm: 60, part: 'road' },
  { from: 20, to: 27.6, bpm: 120, part: 'hut1' },
  { from: 28.4, to: 32, bpm: 120, part: 'joy' },
  { from: 32, to: 41.2, bpm: 120, part: 'hut2' },
  { from: 44, to: 54, bpm: 72, part: 'close' },
];
