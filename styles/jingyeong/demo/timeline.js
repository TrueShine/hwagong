// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 62;

export const SEC = { hook: [0, 6], title: [6, 11], forest: [11, 22], pond: [22, 32], village: [32, 44], ascend: [44, 54], end: [54, 62] };

export const SAY = [['n1', .8], ['n2', 11.5], ['deer1', 15.8], ['deer2', 18.7], ['n3', 26.0], ['n4', 33.0], ['wc1', 44.8], ['n5', 49.6], ['wc2', 57.0]];

export const T = {
  descend: [.3, 5.8],                 // the camera scrolls down from the clouds, the maidens fly down
  rocksUp: [6.0, 7.6], titleWrite: [7.0, 8.0],
  deerIn: [12.0, 13.2], deerHide: [14.2, 15.0],
  hush1: [24.4, 25.8], take: 25.2,    // first silence: the robe is taken
  seasons: [32, 36, 40, 44],          // spring, autumn, winter
  giveBack: 46.0, hush2: [48.2, 49.0], rise: [49.0, 53.6],
  lookUp: [58.6, 62],                 // the camera tilts back up to the sky: the film loops
};

export const MUSIC = [
  { from: 0, to: 6, part: 'descend' }, { from: 6, to: 11, part: 'falls' }, { from: 11, to: 22, part: 'forest' },
  { from: 22, to: 32, part: 'pond' }, { from: 32, to: 44, part: 'village' }, { from: 44, to: 54, part: 'ascend' }, { from: 54, to: 62, part: 'end' },
];
