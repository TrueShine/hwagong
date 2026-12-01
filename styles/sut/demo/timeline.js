// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 33.6;
export const SEC = { open: [0, 7], room: [7, 19.4], roll: [19.4, 33.6] };
export const SAY = [['n1', 2.3], ['n2', 7.5], ['o1', 10.7], ['b1', 14.3], ['o2', 20.6], ['n3', 24.85], ['n4', 28.95]];
export const T = {
  draw: [0, 1.0], man: [.05, .6], title: [.3, .9], titleOff: [6.2, 6.6],
  trip: 1.45, land: 2.0, sitUp: [3.2, 3.9], push: [4.4, 6.6],
  wipes: [7, 19.4],                                    // the eraser wipes between scenes (their middle)
  roomPush: [7.6, 12.8], pan: [12.9, 14.0], door: [13.2, 14.0], boyIn: [13.9, 14.9], finger: [15.5, 16.1], idea: [17.5, 18.4], push2: [17.5, 18.4],
  crouch: [19.95, 20.35], roll: [20.4, 25.6], sit: [25.9, 26.5], pull: [25.7, 27.2], close: [27.8, 29.5],   // pull back to the whole hill and its trail, hold, then in on him laughing at its foot
  word: [21.6, 22.0], wordOff: [24.6, 24.9], end: [29.7, 30.2],
};
