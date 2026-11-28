// The one source of timing for picture, voice, music, sound and subtitles. Seconds.
export const DUR = 32;
export const SEC = { face: [0, 3.7], yard: [3.7, 6.7], father: [6.7, 9.3], card: [9.3, 12.2], greed: [12.2, 17.2], roof: [17.2, 22], rice: [22, 27], board: [27, 32] };
export const SAY = [['g1', .35], ['n1', 3.95], ['f1', 6.85], ['n2', 12.25], ['v1', 14.4], ['g2', 17.9], ['n3', 22.15], ['p1', 25.3], ['n4', 27.7]];
export const T = {
  wipes: [3.7, 22, 27],            // the painter's stroke sweeps across (centred on these, 0.9 s long)
  cuts: [6.7, 12.2, 17.2],         // hard cuts on a drum
  slam: 9.45,                      // the card's lettering drops in, after a beat of silence (9.3–9.45)
  raise: [17.5, 18.2],             // the hero lifts his sword
  clones: [19.9, .24, 6],          // first, gap, how many
  cheer: [25.1, 25.5],             // the villagers throw up their arms
  pull: [27, 28.2],
  hush: [9.3, 17.2],               // subtitles end at these cuts (the beats of silence before the card and the roof)                // the camera pulls back from the face to the whole cinema front
};
