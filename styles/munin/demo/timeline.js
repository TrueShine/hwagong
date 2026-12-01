// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 34.5;
// two long shots: the hat and the road (one take, the camera pulls out and pans), then the gate and the way on (one take, it pushes in and pulls far back)
export const SEC = { road: [0, 13.4], gate: [13.4, 34.5] };
export const SAY = [['n1', .5], ['n2', 5.8], ['n3', 9.0], ['n4', 13.6], ['h1', 17.8], ['k1', 21.1], ['n5', 27.0]];
export const T = {
  hat: [.15, 1.5], body: [1.3, 3.0], title: [.6, 1.4], titleOff: [5.6, 5.9], zoom: [.3, 5.6],
  pan: [5.8, 12.8], yawn: [9.5, 10.6], lift: [9.8, 10.9], undraw: [12.8, 13.4],
  gateOn: [13.4, 15.0], sun: [13.4, 14.8], kimOn: [13.9, 15.0], approach: [15.0, 16.6], knocks: [16.9, 17.25], open: [17.45, 17.8],
  slam: 20.5, laugh: [21.1, 26.4], peek: [24.0, 24.6], flush: [24.6, 25.6], seal1: 26.6,
  back: [26.8, 33.0], away: [27.2, 33.4], pathOn: [27.4, 29.0], hillsOn: [28.0, 30.0], inscribe: [29.4, 32.2], seal2: 33.0,
};
