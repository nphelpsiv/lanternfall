// Lanternfall - the score. The main theme, its fanfares, battle music, and one looping piece per location.
// Every location loop ends on a chord that leads back into its first bar, so the seam is not heard.
// The heroic motif (D - A - A, G F# G A B...) returns in the courtyard, the throne room, the gate and the Heart.

const J = (...bars) => bars.join(' | ');

// ---------------------------------------------------------------- main theme + fanfares
const MOTIF_MAJOR = J('D4/1.5 A4/.5 A4/2', 'G4/.5 F#4/.5 G4/1 A4/1 B4/1', 'A4/1.5 F#4/.5 D4/1 E4/1', 'E4/3 r/1',
  'D4/1.5 A4/.5 A4/1 D5/1', 'C#5/1.5 B4/.5 A4/1 G4/1', 'F4/1.5 G4/.5 A4/1 Bb4/1', 'C5/1.5 Bb4/.5 C5/1 E5/1', 'D5/4');

export const TITLE = {
  name: 'title', bpm: 84, bars: 26, gain: 1,
  chords: J('Dm Dm Dm Bb Dm Gm A A', 'Dm Bb C A', 'D G D/F# A D A/C# Bb C D', 'D G A D A'),
  tracks: [
    // intro: dark strings, a lonely flute
    { type: 'pad', inst: 'strings', oct: 3, vel: 0.55, bars: [0, 8] },
    { type: 'bass', inst: 'cello', oct: 2, rhythm: 'x', vel: 0.6, bars: [0, 8] },
    { type: 'arp', inst: 'harp', oct: 3, pattern: '0 1 2 3 2 1 0 1', step: 0.5, vel: 0.4, bars: [4, 8] },
    { type: 'mel', inst: 'flute', at: 2, notes: J('D5/1.5 A5/.5 A5/2', 'G5/.5 F5/.5 G5/1 A5/1 Bb5/1', 'A5/1.5 F5/.5 D5/1 E5/1', 'D5/3 r/1', 'E5/1.5 F5/.5 E5/1 C#5/1', 'A4/4') },
    { type: 'drum', inst: 'timpani', note: 'root', oct: 2, step: 0.25, pat: '1122334455667789', bars: [7, 8], vel: 0.6 },
    // build
    { type: 'arp', inst: 'spic', oct: 3, pattern: '0 0 1 0 2 0 1 0', step: 0.25, vel: 0.7, bars: [8, 12] },
    { type: 'pad', inst: 'strings', oct: 3, vel: 0.6, bars: [8, 12] },
    { type: 'pad', inst: 'choir', oct: 4, vel: 0.45, bars: [8, 12] },
    { type: 'bass', inst: 'bass', oct: 2, rhythm: 'x.......', vel: 0.8, bars: [8, 12] },
    { type: 'mel', inst: 'horn', at: 8, notes: J('D4/1.5 A4/.5 A4/2', 'G4/.5 F4/.5 G4/1 A4/1 Bb4/1', 'C5/1.5 Bb4/.5 A4/1 G4/1', 'A4/4') },
    { type: 'drum', inst: 'timpani', note: 'root', oct: 2, step: 0.5, pat: 'X.......|X.......|X...x...|x.x.xxxx', bars: [8, 12], vel: 0.7 },
    { type: 'mel', inst: 'swell', at: 11, notes: 'C4/4', vel: 0.9 },
    // the heroic theme
    { type: 'mel', inst: ['horn', 'trumpet', 'violin'], shift: [0, 12, 12], at: 12, notes: MOTIF_MAJOR, vel: 0.95 },
    { type: 'pad', inst: 'strings', oct: 3, vel: 0.65, bars: [12, 21] },
    { type: 'pad', inst: 'choir', oct: 4, vel: 0.5, bars: [12, 21] },
    { type: 'bass', inst: 'bass', oct: 2, rhythm: 'x..xx.x.', vel: 0.85, bars: [12, 21] },
    { type: 'arp', inst: 'spic', oct: 4, pattern: '0 1 2 1', step: 0.25, vel: 0.45, bars: [12, 21] },
    { type: 'drum', inst: 'snare', step: 0.25, pat: '....X.......X.x.', vel: 0.55, bars: [12, 21] },
    { type: 'drum', inst: 'bigdrum', step: 0.25, pat: 'X.......X.......', vel: 0.7, bars: [12, 21] },
    { type: 'drum', inst: 'timpani', note: 'root', oct: 2, step: 0.25, pat: 'x.......x...x...', vel: 0.6, bars: [12, 21] },
    { type: 'mel', inst: 'crash', at: [12, 16, 20], notes: 'C4/4', vel: 0.8 },
    // gentle reprise that leads back to the dark opening
    { type: 'mel', inst: 'flute', at: 21, notes: J('A5/2 F#5/1 E5/1', 'D5/2 B4/1 D5/1', 'E5/1.5 C#5/.5 A4/2', 'F#5/1.5 E5/.5 D5/2', 'E5/2 r/2') },
    { type: 'arp', inst: 'harp', oct: 3, pattern: '0 1 2 3 4 3 2 1', step: 0.5, vel: 0.45, bars: [21, 26] },
    { type: 'pad', inst: 'strings', oct: 3, vel: 0.4, bars: [21, 26] },
    { type: 'drum', inst: 'timpani', note: 'root', oct: 2, step: 0.25, pat: '................|................|................|................|1111222233445566', bars: [21, 26], vel: 0.5 },
  ],
};

export const FANFARE_FULL = {
  name: 'fanfare', bpm: 100, bars: 5, gain: 1,
  chords: 'D Bb C D D',
  tracks: [
    { type: 'mel', inst: ['trumpet', 'horn', 'violin'], shift: [12, 0, 12], notes: J('D4/1.5 A4/.5 A4/1 D5/1', 'F4/1.5 G4/.5 A4/1 Bb4/1', 'C5/1.5 Bb4/.5 C5/1 E5/1', 'D5/4', 'r/4'), vel: 1 },
    { type: 'pad', inst: 'brass', oct: 3, vel: 0.6, bars: [0, 4] },
    { type: 'pad', inst: 'choir', oct: 4, vel: 0.55, bars: [0, 4] },
    { type: 'pad', inst: 'strings', oct: 3, vel: 0.6, bars: [0, 4] },
    { type: 'bass', inst: 'bass', oct: 2, rhythm: 'x...x.x.', vel: 0.9, bars: [0, 4] },
    { type: 'drum', inst: 'timpani', note: 'root', oct: 2, step: 0.25, pat: 'X.......x.......|X.......x...x...|X...x...x.x.xxxx|X...............', vel: 0.75, bars: [0, 4] },
    { type: 'drum', inst: 'bigdrum', step: 1, pat: 'X...|....|....|X...', vel: 0.8, bars: [0, 4] },
    { type: 'mel', inst: 'crash', at: [0, 3], notes: 'C4/4', vel: 0.9 },
    { type: 'drum', inst: 'snare', step: 0.25, pat: '................|................|........x.x.xxxx|................', vel: 0.5, bars: [0, 4] },
  ],
};

export const FANFARE_SHORT = {
  name: 'fanfare-short', bpm: 108, bars: 2, gain: 1,
  chords: 'D D',
  tracks: [
    { type: 'mel', inst: ['trumpet', 'horn'], shift: [12, 0], notes: J('D4/.5 A4/.5 A4/1 D5/2', 'r/4'), vel: 1 },
    { type: 'pad', inst: 'brass', oct: 3, vel: 0.55, bars: [0, 1], op: { a: 0.02 } },
    { type: 'pad', inst: 'choir', oct: 4, vel: 0.5, bars: [0, 1] },
    { type: 'drum', inst: 'crash', step: 0.5, pat: '....X...|........', vel: 0.9 },
    { type: 'drum', inst: 'bigdrum', step: 0.5, pat: 'x...X...|........', vel: 0.8 },
    { type: 'drum', inst: 'timpani', note: 'root', oct: 2, step: 0.25, pat: 'xxxxxxxxX.......|................', vel: 0.6 },
  ],
};

export const BATTLE = {
  name: 'battle', bpm: 138, bars: 24, gain: 0.95,
  chords: J('Dm Dm Bb C Dm Dm Gm A', 'Dm Bb C A Bb C A A', 'Gm Gm Dm Dm Bb Bb A A'),
  tracks: [
    { type: 'arp', inst: 'spic', oct: 3, pattern: '0 0 1 0 2 0 1 0', step: 0.25, vel: 0.75 },
    { type: 'bass', inst: 'bass', oct: 2, rhythm: 'x.x.x.xx', vel: 0.85, bars: [0, 16] },
    { type: 'bass', inst: 'bass', oct: 2, rhythm: 'x...x...', vel: 0.75, bars: [16, 24] },
    { type: 'pad', inst: 'strings', oct: 3, vel: 0.5 },
    { type: 'mel', inst: ['brass', 'horn'], at: 0, vel: 0.9, notes: J('D4/1.5 A4/.5 A4/2', 'Bb4/.5 A4/.5 G4/1 F4/1 E4/1', 'F4/1.5 G4/.5 A4/1 Bb4/1', 'C5/1.5 Bb4/.5 A4/1 G4/1',
      'A4/1.5 D5/.5 D5/2', 'C5/.5 Bb4/.5 A4/1 G4/1 F4/1', 'G4/1.5 A4/.5 Bb4/1 D5/1', 'C#5/2 E5/2') },
    { type: 'mel', inst: ['violin', 'horn'], shift: [0, -12], at: 8, vel: 0.85, notes: J('D5/.5 E5/.5 F5/.5 A5/.5 D6/2', 'C6/.5 Bb5/.5 A5/.5 F5/.5 D5/2', 'G5/.5 A5/.5 Bb5/.5 C6/.5 E5/2', 'C#5/.5 D5/.5 E5/.5 A5/.5 C#6/2',
      'D6/1.5 C6/.5 Bb5/1 F5/1', 'E5/1.5 F5/.5 G5/1 C6/1', 'A5/2 E5/1 C#5/1', 'A4/2 r/2') },
    { type: 'mel', inst: 'horn', at: 16, vel: 0.8, notes: J('G3/2 Bb3/2', 'A3/1 G3/1 F3/1 D3/1', 'A3/4', 'r/4', 'Bb3/2 D4/2', 'C4/1 Bb3/1 A3/1 G3/1', 'A3/4', 'C#4/2 E4/2') },
    { type: 'pad', inst: 'choir', oct: 4, vel: 0.45, bars: [16, 24] },
    { type: 'drum', inst: 'snare', step: 0.25, pat: 'x...x...x...x.xx|x...x...x..xx.x.', vel: 0.55, bars: [0, 16] },
    { type: 'drum', inst: 'snare', step: 0.25, pat: '................|x.x.x.x.xxxxXXXX', vel: 0.5, bars: [22, 24] },
    { type: 'drum', inst: 'timpani', note: 'root', oct: 2, step: 0.5, pat: 'X.x.....', vel: 0.7 },
    { type: 'drum', inst: 'bigdrum', step: 0.5, pat: 'X...X...', vel: 0.7, bars: [0, 16] },
    { type: 'drum', inst: 'timpani', note: 'root', oct: 2, step: 0.25, pat: '1122334455667789', vel: 0.65, bars: [23, 24] },
    { type: 'mel', inst: 'crash', at: [0, 8], notes: 'C4/4', vel: 0.75 },
    { type: 'mel', inst: 'swell', at: 23, notes: 'C4/4', vel: 0.8 },
  ],
};

// ---------------------------------------------------------------- Hearthollow
const JIG_A = J('G4/2 B4/1 D5/2 B4/1', 'G4/2 B4/1 D5/1 C5/1 B4/1', 'C5/2 E5/1 G5/2 E5/1', 'D5/1 E5/1 F#5/1 A5/2 F#5/1',
  'G5/2 D5/1 B4/2 D5/1', 'E5/2 B4/1 G4/2 B4/1', 'A4/1 B4/1 C5/1 D5/1 E5/1 F#5/1', 'G5/2 D5/1 G4/3');
const JIG_B = J('E5/1 F#5/1 G5/1 B5/2 G5/1', 'E5/2 G5/1 B5/2 E5/1', 'D5/1 E5/1 F#5/1 A5/2 F#5/1', 'D5/2 A4/1 F#4/2 A4/1',
  'C5/1 D5/1 E5/1 G5/2 E5/1', 'D5/2 B4/1 G4/2 B4/1', 'C5/1 B4/1 A4/1 F#4/1 G4/1 A4/1', 'G4/3 r/3');
const JA = 'G G C D G Em Am:3 D:3 G', JB = 'Em Em D D C G Am:3 D:3 G';
const hh_tavern = {
  name: 'hh_tavern', bpm: 270, beats: 6, bars: 40,
  chords: J(JA, JA, JB, JB, JA),
  tracks: [
    { type: 'mel', inst: 'whistle', shift: 12, at: 0, notes: JIG_A, vel: 0.7 },
    { type: 'mel', inst: 'fiddle', at: 8, notes: JIG_A, vel: 0.8 },
    { type: 'mel', inst: 'fiddle', at: [16, 24], notes: JIG_B, vel: 0.8 },
    { type: 'mel', inst: 'whistle', shift: 12, at: 24, notes: JIG_B, vel: 0.55 },
    { type: 'mel', inst: 'accordion', at: 32, notes: JIG_A, vel: 0.8 },
    { type: 'strum', inst: 'lute', oct: 3, rhythm: 'x..u..', vel: 0.55 },
    { type: 'bass', inst: 'pbass', oct: 2, rhythm: 'x..f..', vel: 0.7 },
    { type: 'drum', inst: 'frame', step: 1, pat: 'X.xx.x|X.x.xx', vel: 0.5 },
    { type: 'drum', inst: 'shaker', step: 1, pat: '.x..x.', vel: 0.4, bars: [8, 40] },
    { type: 'pad', inst: 'accordion', oct: 3, vel: 0.3, bars: [16, 32] },
  ],
};
const WALTZ_A = J('C5/1 F5/1 A5/1', 'G5/2 E5/1', 'F5/1 D5/1 A4/1', 'Bb4/2 D5/1', 'C5/1 F5/1 A5/1', 'C6/2 Bb5/1', 'A5/1 G5/1 E5/1', 'F5/3');
const WALTZ_B = J('A5/2 F5/1', 'E5/2 C#5/1', 'D5/1 F5/1 A5/1', 'G5/2 E5/1', 'F5/1 D5/1 Bb4/1', 'C5/2 A4/1', 'Bb4/1 D5/1 E5/1', 'F5/3');
const WA = 'F C Dm Bb F C Bb:2 C:1 F', WB = 'Dm A Dm C Bb F Gm:2 C:1 F';
const hh_square = {
  name: 'hh_square', bpm: 150, beats: 3, bars: 40,
  chords: J(WA, WA, WB, WA, WB),
  tracks: [
    { type: 'mel', inst: 'flute', at: [0, 24], notes: WALTZ_A, vel: 0.75 },
    { type: 'mel', inst: 'violin', at: 8, notes: WALTZ_A, vel: 0.7 },
    { type: 'mel', inst: 'violin', at: 16, notes: WALTZ_B, vel: 0.75 },
    { type: 'mel', inst: 'reed', shift: -12, at: 24, notes: WALTZ_A, vel: 0.5 },
    { type: 'mel', inst: 'reed', at: 32, notes: WALTZ_B, vel: 0.7 },
    { type: 'arp', inst: 'harp', oct: 3, pattern: '0 1 2 3 2 1', step: 0.5, vel: 0.35 },
    { type: 'strum', inst: 'pizz', oct: 4, rhythm: '.xx', vel: 0.45, spread: 0.01 },
    { type: 'bass', inst: 'pbass', oct: 2, rhythm: 'x..|f..', vel: 0.7 },
    { type: 'drum', inst: 'tri', step: 1, pat: 'x..|...|...|...', vel: 0.5 },
  ],
};
const hh_chapel = {
  name: 'hh_chapel', bpm: 66, bars: 16, gain: 0.95,
  chords: J('C F C G Am F G C', 'Am Em F C Dm G F:2 G:2 C'),
  tracks: [
    { type: 'pad', inst: 'organ', oct: 3, vel: 0.55 },
    { type: 'bass', inst: 'organ', oct: 1, rhythm: 'x', vel: 0.45 },
    { type: 'mel', inst: 'choir', at: 0, vel: 0.75, notes: J('E4/2 G4/2', 'A4/2 G4/1 F4/1', 'E4/2 C4/2', 'D4/4', 'E4/2 A4/2', 'C5/2 A4/1 F4/1', 'G4/2 B4/2', 'C5/4',
      'C5/2 B4/1 A4/1', 'G4/2 E4/2', 'F4/1 G4/1 A4/2', 'G4/4', 'A4/2 F4/2', 'G4/1 A4/1 B4/2', 'C5/2 B4/2', 'C5/4') },
    { type: 'arp', inst: 'harp', oct: 3, pattern: '0 1 2 3', step: 1, vel: 0.35, bars: [8, 16] },
    { type: 'mel', inst: 'bell', at: [0, 8], notes: 'C4/4', vel: 0.45 },
  ],
};
const hh_sewers = {
  name: 'hh_sewers', bpm: 96, bars: 24, gain: 1.5,
  chords: J('Em Em C B Em Em Am:2 B:2 Em', 'Am Em Am B C B Em Em', 'Em Em C B Em Em Am:2 B:2 Em'),
  tracks: [
    { type: 'arp', inst: 'pizz', oct: 2, pattern: '0 . 2 . 0 . 1 .', step: 0.5, vel: 0.7 },
    { type: 'mel', inst: 'bassoon', at: [0, 16], vel: 0.75, notes: J('E3/.5 r/.5 G3/.5 r/.5 B3/.5 A#3/.5 B3/1', 'r/2 G3/.5 F#3/.5 E3/1', 'C4/.5 r/.5 B3/.5 r/.5 A3/.5 G3/.5 E3/1', 'D#3/1 F#3/1 B2/2',
      'E3/.5 r/.5 G3/.5 r/.5 B3/.5 C4/.5 B3/1', 'r/1 E4/.5 D4/.5 B3/2', 'C4/1 A3/1 D#3/1 F#3/1', 'E3/2 r/2') },
    { type: 'mel', inst: 'reed', at: 8, vel: 0.65, notes: J('A4/1 C5/.5 B4/.5 A4/2', 'G4/1 B4/.5 A4/.5 G4/2', 'E4/.5 F4/.5 G4/.5 A4/.5 C5/2', 'B4/3 r/1', 'G4/1 E4/1 C5/1 B4/1', 'A4/1 F#4/1 D#4/2', 'E4/4', 'r/4') },
    { type: 'mel', inst: 'glock', at: [0, 8, 16], vel: 0.45, notes: J('r/3 B5/1', 'r/4', 'r/2 E6/2', 'r/4', 'r/1 G5/3', 'r/4', 'r/4', 'r/3 B5/1') },
    { type: 'drum', inst: 'shaker', step: 0.5, pat: '..x...x.', vel: 0.35 },
    { type: 'pad', inst: 'strings', oct: 2, vel: 0.3, bars: [8, 16] },
  ],
};

// ---------------------------------------------------------------- Whisperpine
const wp_glade = {
  name: 'wp_glade', bpm: 72, bars: 16,
  chords: J('D E/D D E/D Bm E G A', 'D E/D F#m Bm G E G A'),
  tracks: [
    { type: 'arp', inst: 'harp', oct: 3, pattern: '0 1 2 4 3 2 1 2', step: 0.5, vel: 0.45 },
    { type: 'pad', inst: 'glass', oct: 4, vel: 0.5 },
    { type: 'arp', inst: 'celesta', oct: 5, pattern: '. . 4 . . 5 . . . 3 . . 6 . . .', step: 0.5, vel: 0.45 },
    { type: 'mel', inst: 'flute', at: 0, vel: 0.7, notes: J('F#5/1 A5/1 G#5/2', 'B5/2 G#5/1 E5/1', 'F#5/3 r/1', 'E5/1 F#5/1 G#5/1 B5/1', 'D6/2 B5/2', 'G#5/1 B5/1 E6/2', 'D6/1 B5/1 G5/2', 'A5/4',
      'A5/1.5 F#5/.5 D5/2', 'E5/1 G#5/1 B5/2', 'C#6/2 A5/2', 'B5/1 F#5/1 D5/2', 'G5/1 B5/1 D6/2', 'G#5/2 E5/2', 'F#5/1 G5/1 B5/2', 'A5/2 E5/2') },
    { type: 'bass', inst: 'cello', oct: 2, rhythm: 'x', vel: 0.4 },
  ],
};
const wp_oak = {
  name: 'wp_oak', bpm: 64, bars: 16,
  chords: J('Dm C Dm G Dm C Am Dm', 'F C G Dm Bb F G A'),
  tracks: [
    { type: 'mel', inst: 'cello', at: 0, vel: 0.8, notes: J('D3/2 F3/1 A3/1', 'G3/2 E3/2', 'F3/1 E3/1 D3/1 A3/1', 'B3/3 G3/1', 'A3/2 D4/2', 'C4/1 G3/1 E3/2', 'E3/1 A3/1 C4/2', 'D4/4') },
    { type: 'mel', inst: 'violin', at: 8, vel: 0.7, notes: J('A4/2 C5/2', 'E5/2 G4/2', 'B4/1 D5/1 G5/2', 'F5/4', 'D5/2 F5/2', 'C5/1 A4/1 F4/2', 'B4/1 D5/1 G4/2', 'C#5/2 E5/2') },
    { type: 'arp', inst: 'harp', oct: 3, pattern: '0 1 2 3 2 1 0 1', step: 0.5, vel: 0.4 },
    { type: 'pad', inst: 'choir', oct: 4, vel: 0.35, bars: [8, 16] },
    { type: 'bass', inst: 'bass', oct: 1, rhythm: 'x', vel: 0.5 },
    { type: 'drum', inst: 'frame', step: 0.25, pat: 'X..x............', vel: 0.45 },
  ],
};
const COT_A = J('E5/1 A5/1 C6/1', 'B5/2 G#5/1', 'A5/1 E5/1 C5/1', 'D5/2 F5/1', 'E5/1 C5/1 A4/1', 'F5/1 A5/1 C6/1', 'B5/1 G#5/1 E5/1', 'A5/3');
const CA = 'Am E Am Dm Am F E Am', CB = 'Dm Am E Am Dm Am B7:2 E:1 E';
const wp_cottage = {
  name: 'wp_cottage', bpm: 120, beats: 3, bars: 32, gain: 1.5,
  chords: J(CA, CA, CB, CA),
  tracks: [
    { type: 'mel', inst: 'musicbox', at: [0, 24], notes: COT_A, vel: 0.8 },
    { type: 'mel', inst: 'reed', shift: -12, at: 8, notes: COT_A, vel: 0.65 },
    { type: 'mel', inst: 'bassoon', at: 16, vel: 0.8, notes: J('D3/2 F3/1', 'E3/2 C3/1', 'B2/1 G#2/1 E2/1', 'A2/3', 'F3/1 A3/1 D4/1', 'C4/2 A3/1', 'D#3/1 F#3/1 G#3/1', 'E3/3') },
    { type: 'bass', inst: 'pizz', oct: 2, rhythm: 'x..', vel: 0.75 },
    { type: 'strum', inst: 'accordion', oct: 4, rhythm: '.xx', vel: 0.35, spread: 0 },
    { type: 'mel', inst: 'musicbox', shift: 12, at: 16, vel: 0.35, notes: J('r/3', 'r/2 E5/1', 'r/3', 'r/3', 'r/1 A5/2', 'r/3', 'r/2 B5/1', 'r/3') },
  ],
};

// ---------------------------------------------------------------- Goldmeadow
const FARM_A = J('E5/1 G5/1 C6/1.5 G5/.5', 'A5/1.5 G5/.5 F5/1 A5/1', 'G5/1 E5/1 C5/2', 'D5/1 E5/.5 F5/.5 G5/2', 'A5/1 C6/1 B5/1 A5/1', 'F5/1.5 G5/.5 A5/2', 'G5/1 F5/1 D5/1 B4/1', 'C5/3 r/1');
const FA = 'C F C G Am F G C';
const gm_farm = {
  name: 'gm_farm', bpm: 100, bars: 24,
  chords: J(FA, 'F C Dm G F C Dm:2 G:2 C', FA),
  tracks: [
    { type: 'mel', inst: 'whistle', at: [0, 16], notes: FARM_A, vel: 0.7 },
    { type: 'mel', inst: 'fiddle', shift: -12, at: 16, notes: FARM_A, vel: 0.55 },
    { type: 'mel', inst: 'fiddle', at: 8, vel: 0.75, notes: J('C6/1.5 A5/.5 F5/2', 'G5/1.5 E5/.5 C5/2', 'D5/1 F5/1 A5/1 F5/1', 'G5/3 r/1', 'A5/1 G5/1 F5/1 E5/1', 'E5/1 D5/1 C5/2', 'D5/1 F5/1 B4/1 D5/1', 'C5/4') },
    { type: 'strum', inst: 'guitar', oct: 3, rhythm: 'x.x.u.xu', vel: 0.5 },
    { type: 'bass', inst: 'pbass', oct: 2, rhythm: 'x...f...', vel: 0.7 },
    { type: 'drum', inst: 'shaker', step: 0.5, pat: '.x.x.x.x', vel: 0.35 },
  ],
};
const gm_stones = {
  name: 'gm_stones', bpm: 60, bars: 16, gain: 0.95,
  chords: J('Em Cmaj7 Em D Em Cmaj7 Am B', 'Em G C Am Em Cmaj7 Am B'),
  tracks: [
    { type: 'mel', inst: 'musicbox', at: 0, vel: 0.75, notes: J('B5/1 G5/1 E5/1 F#5/1', 'G5/2 B5/2', 'E6/2 D6/1 B5/1', 'A5/4', 'B5/1 G5/1 E5/1 B4/1', 'C5/1 E5/1 G5/1 B5/1', 'A5/1 C6/1 E6/1 C6/1', 'B5/4',
      'E5/2 G5/2', 'D5/2 B4/2', 'C5/1 E5/1 G5/2', 'A5/4', 'B5/1 A5/1 G5/1 E5/1', 'E5/2 B4/2', 'C5/1 E5/1 A5/2', 'F#5/2 D#5/2') },
    { type: 'pad', inst: 'choir', oct: 4, vel: 0.35 },
    { type: 'mel', inst: 'drone', notes: 'E2/64', vel: 0.7, tail: 3 },
    { type: 'drum', inst: 'zil', step: 4, pat: 'x|.|.|.', vel: 0.5 },
    { type: 'arp', inst: 'harp', oct: 3, pattern: '0 . 2 . 1 . 3 .', step: 1, vel: 0.3, bars: [8, 16] },
  ],
};
const XR_A = J('A4/.5 B4/.5 C5/.5 D5/.5 E5/1 E5/1', 'E5/.5 D5/.5 B4/.5 G#4/.5 B4/1 E4/1', 'G#4/.5 A4/.5 B4/.5 C5/.5 D5/1 B4/1', 'C5/1 A4/1 E4/2',
  'A4/.5 B4/.5 C5/.5 D5/.5 E5/1 A5/1', 'F5/1 E5/.5 D5/.5 A4/2', 'B4/.5 C5/.5 D5/.5 C5/.5 B4/1 G#4/1', 'A4/2 r/2');
const XA = 'Am E E Am Am Dm E Am';
const gm_crossroads = {
  name: 'gm_crossroads', bpm: 120, bars: 32,
  chords: J(XA, XA, 'C G G C F C E Am', XA),
  tracks: [
    { type: 'mel', inst: 'fiddle', at: [0, 24], notes: XR_A, vel: 0.75 },
    { type: 'mel', inst: ['accordion', 'whistle'], shift: [0, 12], at: 8, notes: XR_A, vel: 0.7 },
    { type: 'mel', inst: 'whistle', shift: 12, at: 16, vel: 0.6, notes: J('E5/1 G5/1 E5/.5 D5/.5 C5/1', 'D5/1 B4/1 G4/2', 'D5/.5 E5/.5 F5/.5 D5/.5 B4/1 G4/1', 'C5/2 E5/2', 'F5/1 A5/1 F5/.5 E5/.5 D5/1', 'E5/1 C5/1 G4/2', 'G#4/.5 B4/.5 D5/.5 B4/.5 E5/2', 'A4/2 r/2') },
    { type: 'mel', inst: 'accordion', shift: -12, at: 24, notes: XR_A, vel: 0.45 },
    { type: 'strum', inst: 'guitar', oct: 3, rhythm: '..x...x.', vel: 0.5 },
    { type: 'bass', inst: 'pbass', oct: 2, rhythm: 'x...f...', vel: 0.75 },
    { type: 'drum', inst: 'tamb', step: 0.5, pat: '..x...x.', vel: 0.45 },
  ],
};

// ---------------------------------------------------------------- Saltmere
const SHANTY_V = J('A4/1 D5/1 D5/1.5 E5/.5', 'F5/1 E5/1 D5/2', 'C5/1 E5/1 E5/1.5 F5/.5', 'G5/1 F5/1 E5/2', 'F5/1 F5/1 A5/1 F5/1', 'E5/1 D5/1 A4/2', 'A4/1 C5/1 E5/1 G5/1', 'D5/3 r/1');
const SV = 'Dm Dm C C Dm Dm Am:2 C:2 Dm';
const sm_docks = {
  name: 'sm_docks', bpm: 92, bars: 24,
  chords: J(SV, 'F C Dm Am F C Bb:2 A:2 Dm', SV),
  tracks: [
    { type: 'mel', inst: 'accordion', at: 0, notes: SHANTY_V, vel: 0.8 },
    { type: 'mel', inst: ['choirM', 'fiddle'], shift: [-12, 0], at: 8, vel: 0.55, notes: J('A4/2 C5/2', 'G4/2 E4/2', 'F4/1 A4/1 D5/2', 'C5/2 A4/2', 'A4/1 C5/1 F5/2', 'E5/1 D5/1 C5/2', 'D5/1 Bb4/1 C#5/1 E5/1', 'D5/4') },
    { type: 'mel', inst: ['fiddle', 'accordion'], shift: [0, -12], at: 16, notes: SHANTY_V, vel: 0.75 },
    { type: 'drum', inst: 'stomp', step: 0.5, pat: 'X...X...', vel: 0.6 },
    { type: 'drum', inst: 'clap', step: 0.5, pat: '..x...x.', vel: 0.45, bars: [8, 24] },
    { type: 'bass', inst: 'pbass', oct: 2, rhythm: 'x...f...', vel: 0.7 },
    { type: 'strum', inst: 'guitar', oct: 3, rhythm: '..x...x.', vel: 0.4 },
  ],
};
const sm_lighthouse = {
  name: 'sm_lighthouse', bpm: 70, bars: 16, gain: 1.25,
  chords: J('Am F C G Am F Dm E', 'F G Em Am Dm Am F E'),
  tracks: [
    { type: 'mel', inst: 'flute', at: 0, vel: 0.7, notes: J('E5/2 A5/1 B5/1', 'C6/2 A5/2', 'G5/1 E5/1 C5/2', 'D5/3 r/1', 'E5/1 A5/1 B5/1 C6/1', 'A5/2 F5/2', 'D5/1 E5/1 F5/1 A5/1', 'G#5/4') },
    { type: 'mel', inst: 'violin', at: 8, vel: 0.7, notes: J('A5/2 C6/2', 'B5/1 A5/1 G5/2', 'E5/1 G5/1 B5/2', 'A5/4', 'F5/1 E5/1 D5/2', 'C5/1 E5/1 A5/2', 'A5/1 G5/1 F5/1 C5/1', 'B4/2 G#4/2') },
    { type: 'arp', inst: 'harp', oct: 3, pattern: '0 1 2 3 4 3 2 1', step: 0.5, vel: 0.4 },
    { type: 'pad', inst: 'strings', oct: 3, vel: 0.35 },
    { type: 'bass', inst: 'cello', oct: 2, rhythm: 'x', vel: 0.5 },
  ],
};
const sm_grotto = {
  name: 'sm_grotto', bpm: 88, bars: 24, gain: 1.3,
  chords: J('Em F Em F Dm C F Em', 'Am G F Em Am G F Em', 'Em F Em F Dm C F Em'),
  tracks: [
    { type: 'mel', inst: 'reed', at: [0, 16], vel: 0.75, notes: J('B4/1.5 C5/.5 B4/1 G4/1', 'A4/1.5 C5/.5 A4/1 F4/1', 'E4/1 G4/1 B4/1 E5/1', 'F5/2 E5/1 D5/1', 'D5/1.5 E5/.5 F5/1 D5/1', 'E5/1 C5/1 G4/2', 'A4/1 C5/1 F5/1 A4/1', 'B4/4') },
    { type: 'mel', inst: 'bassoon', at: 8, vel: 0.8, notes: J('A3/1.5 B3/.5 C4/1 E4/1', 'D4/1.5 C4/.5 B3/2', 'A3/1 C4/1 F4/2', 'E4/2 B3/2', 'C4/1 E4/1 A4/2', 'B4/1 G4/1 D4/2', 'C4/1 A3/1 F3/1 A3/1', 'E3/4') },
    { type: 'arp', inst: 'dulcimer', oct: 4, pattern: '0 1 2 1', step: 0.5, vel: 0.35, bars: [8, 24] },
    { type: 'bass', inst: 'pizz', oct: 2, rhythm: 'x..xx.x.x..xx.x.', vel: 0.75, gate: 0.6 },
    { type: 'drum', inst: 'wood', step: 0.25, pat: 'x..x..x...x.x...', vel: 0.4 },
    { type: 'mel', inst: 'glock', at: [0, 12], vel: 0.35, notes: J('r/3 E6/1', 'r/4', 'r/4', 'r/2 B5/2') },
  ],
};

// ---------------------------------------------------------------- Sunscar
const BZ_A = J('D4/.5 Eb4/.5 F#4/1 G4/.5 F#4/.5 Eb4/1', 'D4/.5 Eb4/.5 F#4/.5 G4/.5 A4/2', 'G4/.5 Bb4/.5 A4/.5 G4/.5 F#4/.5 G4/.5 Eb4/1', 'D4/4',
  'G4/.5 A4/.5 Bb4/1 A4/.5 G4/.5 F#4/1', 'Eb4/.5 F#4/.5 G4/1 C5/2', 'Bb4/.5 A4/.5 G4/.5 F#4/.5 Eb4/1 F#4/1', 'D4/4');
const BA = 'D D Cm D Gm Cm D D';
const ss_bazaar = {
  name: 'ss_bazaar', bpm: 104, bars: 24,
  chords: J(BA, 'Gm Gm Eb D Cm D Eb D', BA),
  tracks: [
    { type: 'mel', inst: ['oud', 'dulcimer'], shift: [0, 12], at: 0, notes: BZ_A, vel: 0.8, dblVel: 0.5 },
    { type: 'mel', inst: 'ney', at: 8, vel: 0.75, notes: J('D5/2 Bb4/1 A4/1', 'G4/4', 'G4/1 Bb4/1 Eb5/2', 'D5/4', 'C5/1.5 Bb4/.5 A4/1 G4/1', 'F#4/2 A4/2', 'G4/1 F#4/1 Eb4/1 F#4/1', 'D4/4') },
    { type: 'mel', inst: ['oud', 'ney'], shift: [0, 12], at: 16, notes: BZ_A, vel: 0.75, dblVel: 0.55 },
    { type: 'drum', inst: 'dum', step: 0.5, pat: 'X...x...', vel: 0.65 },
    { type: 'drum', inst: 'tek', step: 0.5, pat: '.x.x..x.|.x.x..xx', vel: 0.5 },
    { type: 'drum', inst: 'tamb', step: 0.5, pat: '..x.x..x', vel: 0.3 },
    { type: 'drum', inst: 'zil', step: 4, pat: 'x|.', vel: 0.4 },
    { type: 'mel', inst: 'drone', notes: 'D2/96', vel: 0.55, tail: 3 },
    { type: 'bass', inst: 'pbass', oct: 2, rhythm: 'x...x...', vel: 0.6 },
  ],
};
const ss_dunes = {
  name: 'ss_dunes', bpm: 60, bars: 16, gain: 0.95,
  chords: J('E F E Dm E F G:2 F:2 E', 'Am Dm E E Am F E E'),
  tracks: [
    { type: 'mel', inst: 'ney', at: 0, vel: 0.75, notes: J('B4/2 C5/1 B4/1', 'A4/2 C5/1 A4/1', 'G#4/1 F4/1 E4/2', 'F4/2 D4/1 E4/1', 'E4/1 G#4/1 B4/2', 'C5/3 A4/1', 'B4/1 D5/1 C5/1 A4/1', 'G#4/4',
      'A4/2 C5/1 E5/1', 'D5/1 F5/1 D5/2', 'E5/1 D5/1 C5/1 B4/1', 'G#4/4', 'C5/1 B4/1 A4/2', 'F4/1 A4/1 C5/2', 'B4/1 A4/1 G#4/1 F4/1', 'E4/4') },
    { type: 'mel', inst: 'drone', notes: 'E2/64', vel: 0.7, tail: 3 },
    { type: 'pad', inst: 'choir', oct: 4, vel: 0.3, bars: [8, 16] },
    { type: 'arp', inst: 'dulcimer', oct: 4, pattern: '0 . 1 . 2 . . .', step: 0.5, vel: 0.3 },
    { type: 'drum', inst: 'frame', step: 0.5, pat: 'X..x....', vel: 0.45 },
    { type: 'drum', inst: 'zil', step: 4, pat: 'x|.', vel: 0.35 },
  ],
};
const ss_tomb = {
  name: 'ss_tomb', bpm: 76, bars: 20, gain: 0.95,
  chords: J('Em F Em F Em Dm F Em', 'C F Em Em Dm F Em F', 'Em F Em F'),
  tracks: [
    { type: 'arp', inst: 'pizz', oct: 2, pattern: '0 1 0 2 0 1 0 3', step: 0.5, vel: 0.65 },
    { type: 'mel', inst: 'reed', at: 0, vel: 0.7, notes: J('r/2 B4/1 C5/1', 'A4/3 r/1', 'G4/1 F4/1 E4/2', 'F4/1 A4/1 C5/2', 'B4/2 G4/2', 'A4/1 F4/1 D4/2', 'C5/1 A4/1 F4/1 G4/1', 'E4/4',
      'E5/2 C5/2', 'F5/1 E5/1 C5/2', 'B4/4', 'r/4', 'D5/1 F5/1 A5/2', 'G5/1 F5/1 C5/2', 'B4/2 E5/2', 'F5/4') },
    { type: 'drum', inst: 'timpani', note: 'root', oct: 1, step: 0.25, pat: 'x...............', vel: 0.55 },
    { type: 'drum', inst: 'wood', step: 0.5, pat: '...x...x', vel: 0.3 },
    { type: 'pad', inst: 'glass', oct: 4, vel: 0.4, bars: [8, 16] },
    { type: 'pad', inst: 'strings', oct: 2, vel: 0.3, bars: [16, 20] },
  ],
};

// ---------------------------------------------------------------- Frostfang
const ff_hold = {
  name: 'ff_hold', bpm: 80, bars: 20,
  chords: J('Gm Gm Eb F Gm Gm Cm:2 D:2 Gm', 'Eb Bb F Gm Eb Bb Cm:2 D:2 Gm', 'Gm Eb D D'),
  tracks: [
    { type: 'mel', inst: 'horn', at: 0, vel: 0.85, notes: J('G3/1.5 Bb3/.5 D4/2', 'C4/1 Bb3/1 A3/1 G3/1', 'Bb3/1.5 G3/.5 Eb3/2', 'F3/1 A3/1 C4/2', 'D4/1.5 G4/.5 G4/2', 'F4/1 D4/1 Bb3/2', 'C4/1 Eb4/1 D4/1 F#4/1', 'G4/4') },
    { type: 'mel', inst: ['choirM', 'brass'], at: 8, vel: 0.8, dblVel: 0.5, notes: J('G3/2 Bb3/2', 'F3/2 Bb3/2', 'A3/2 C4/2', 'Bb3/4', 'Bb3/1 G3/1 Eb4/2', 'D4/1 C4/1 Bb3/2', 'C4/2 A3/2', 'G3/4') },
    { type: 'mel', inst: 'brass', at: 16, vel: 0.7, notes: J('D4/4', 'Eb4/4', 'D4/4', 'F#4/2 A4/2') },
    { type: 'bass', inst: 'bassoon', oct: 2, rhythm: 'x...x...', vel: 0.7 },
    { type: 'pad', inst: 'strings', oct: 3, vel: 0.4 },
    { type: 'drum', inst: 'bigdrum', step: 1, pat: 'X.x.', vel: 0.6 },
    { type: 'drum', inst: 'anvil', step: 1, pat: 'x...|..x.|....|.x.x', vel: 0.45 },
  ],
};
const ff_pass = {
  name: 'ff_pass', bpm: 84, bars: 20,
  chords: J('Dm Dm Bb Bb Gm Gm A A', 'Dm C Bb A Gm Dm Gm A', 'Dm Bb Gm A'),
  tracks: [
    { type: 'mel', inst: 'horn', at: 0, vel: 0.85, notes: J('D4/2 F4/1 A4/1', 'A4/3 G4/.5 F4/.5', 'F4/2 D4/2', 'Bb3/4', 'G4/2 Bb4/1 D5/1', 'D5/3 C5/.5 Bb4/.5', 'A4/2 C#5/2', 'A4/4') },
    { type: 'mel', inst: 'violin', at: 8, vel: 0.8, notes: J('A5/1.5 F5/.5 D5/2', 'E5/1.5 G5/.5 C6/2', 'D6/1 C6/1 Bb5/1 F5/1', 'E5/2 C#5/2', 'D5/1 G5/1 Bb5/2', 'A5/1 F5/1 D5/2', 'Bb5/1 A5/1 G5/1 D5/1', 'C#5/2 E5/2') },
    { type: 'mel', inst: 'cello', at: 16, vel: 0.75, notes: J('D3/2 A2/2', 'Bb2/4', 'G2/2 Bb2/2', 'A2/4') },
    { type: 'arp', inst: 'spic', oct: 3, pattern: '0 0 1 1 2 2 1 1', step: 0.25, vel: 0.4 },
    { type: 'pad', inst: 'strings', oct: 3, vel: 0.45 },
    { type: 'bass', inst: 'cello', oct: 1, rhythm: 'x...', vel: 0.6, bars: [0, 16] },
    { type: 'drum', inst: 'timpani', note: 'root', oct: 2, step: 0.5, pat: 'X.......', vel: 0.55 },
  ],
};
const CV_A = J('E5/1 A5/1 C#6/1', 'D#6/2 B5/1', 'C#6/1 B5/1 A5/1', 'F#5/2 D#5/1', 'C#5/1 F#5/1 A5/1', 'B5/2 D#6/1', 'D6/1 A5/1 F#5/1', 'E5/3');
const CV_B = J('G#5/1 E5/1 C#5/1', 'A5/2 C#6/1', 'B5/1 F#5/1 D#5/1', 'E5/2 G#5/1', 'A5/1 C#6/1 E6/1', 'F#6/2 D6/1', 'D#6/1 B5/1 F#5/1', 'G#5/3');
const VA = 'A B/A A B/A F#m B D E', VB = 'C#m F#m B E A D B E';
const ff_caverns = {
  name: 'ff_caverns', bpm: 96, beats: 3, bars: 32, gain: 1.3,
  chords: J(VA, VA, VB, VB),
  tracks: [
    { type: 'mel', inst: 'celesta', at: 0, notes: CV_A, vel: 0.8 },
    { type: 'mel', inst: 'musicbox', at: 8, notes: CV_A, vel: 0.75 },
    { type: 'mel', inst: 'glock', at: 16, notes: CV_B, vel: 0.7 },
    { type: 'mel', inst: ['celesta', 'glock'], shift: [0, -12], at: 24, notes: CV_B, vel: 0.7, dblVel: 0.5 },
    { type: 'arp', inst: 'pizz', oct: 3, pattern: '0 1 2', step: 1, vel: 0.5 },
    { type: 'bass', inst: 'pizz', oct: 2, rhythm: 'x..', vel: 0.6 },
    { type: 'pad', inst: 'glass', oct: 4, vel: 0.4 },
    { type: 'mel', inst: 'bassoon', at: [3, 19], notes: J('A2/5 r/1'), vel: 0.5 },                     // the wyrm's snore
  ],
};

// ---------------------------------------------------------------- Brightspire
const MARCH_A = J('D5/1.5 A5/.5 A5/2', 'B5/1 A5/1 G5/1 B5/1', 'A5/1.5 F#5/.5 D5/2', 'E5/3 r/1', 'D5/1.5 A5/.5 A5/1 D6/1', 'B5/1.5 A5/.5 G5/1 B5/1', 'A5/1 C#6/1 E6/1 C#6/1', 'D6/3 r/1');
const MA = 'D G D A D G A D';
const bs_courtyard = {
  name: 'bs_courtyard', bpm: 108, bars: 24,
  chords: J(MA, 'G D Em A G D Em:2 A:2 D', MA),
  tracks: [
    { type: 'mel', inst: 'trumpet', at: 0, notes: MARCH_A, vel: 0.8 },
    { type: 'mel', inst: ['violin', 'horn'], shift: [0, -12], at: 8, vel: 0.75, notes: J('B4/1 D5/1 G5/2', 'F#5/1 E5/1 D5/2', 'E5/1 G5/1 B5/1 G5/1', 'A5/3 r/1', 'G5/1 B5/1 D6/1 B5/1', 'A5/1 F#5/1 D5/2', 'E5/1 G5/1 C#5/1 E5/1', 'D5/4') },
    { type: 'mel', inst: ['trumpet', 'violin'], at: 16, notes: MARCH_A, vel: 0.8, dblVel: 0.6 },
    { type: 'pad', inst: 'strings', oct: 3, vel: 0.45 },
    { type: 'bass', inst: 'bass', oct: 2, rhythm: 'x.x.x.x.', vel: 0.65 },
    { type: 'drum', inst: 'snare', step: 0.25, pat: 'x..xx...x.x.x...', vel: 0.45 },
    { type: 'drum', inst: 'timpani', note: 'root', oct: 2, step: 0.5, pat: 'X...X...', vel: 0.5 },
    { type: 'mel', inst: 'crash', at: [0, 8, 16], notes: 'C4/4', vel: 0.55 },
  ],
};
const bs_throne = {
  name: 'bs_throne', bpm: 66, bars: 16,
  chords: J('Dm Bb Gm A Dm Bb C A', 'Gm Dm Bb F Gm Dm Bb A'),
  tracks: [
    { type: 'mel', inst: 'violin', at: 0, vel: 0.75, notes: J('D5/1.5 A5/.5 A5/2', 'Bb5/.5 A5/.5 G5/1 F5/1 D5/1', 'D5/1.5 Bb4/.5 G4/2', 'A4/3 r/1', 'F5/1.5 A5/.5 A5/1 D6/1', 'D6/1 C6/1 Bb5/1 F5/1', 'E5/1 G5/1 C6/2', 'C#6/4') },
    { type: 'mel', inst: 'horn', at: 8, vel: 0.8, notes: J('G4/2 Bb4/2', 'A4/2 F4/2', 'F4/1 Bb4/1 D5/2', 'C5/4', 'Bb4/1.5 A4/.5 G4/2', 'F4/1 E4/1 D4/2', 'D4/2 F4/2', 'E4/2 C#4/2') },
    { type: 'arp', inst: 'harp', oct: 3, pattern: '0 1 2 3 4 3 2 1', step: 0.5, vel: 0.4 },
    { type: 'pad', inst: 'choir', oct: 4, vel: 0.35 },
    { type: 'bass', inst: 'cello', oct: 2, rhythm: 'x', vel: 0.55 },
  ],
};
const bs_dungeon = {
  name: 'bs_dungeon', bpm: 84, bars: 20, gain: 0.95,
  chords: J('Cm Cm Ab G Cm Fm G G', 'Ab Fm Cm G Ab Db G G', 'Cm Cm Ab G'),
  tracks: [
    { type: 'arp', inst: 'pizz', oct: 2, pattern: '0 . 2 . 1 . 2 .', step: 0.5, vel: 0.7 },
    { type: 'drum', inst: 'timpani', note: 'root', oct: 1, step: 0.25, pat: 'X..x............', vel: 0.55 },
    { type: 'mel', inst: 'bassoon', at: 0, vel: 0.8, notes: J('C3/1 Eb3/1 G3/2', 'Ab3/1 G3/1 Eb3/2', 'Ab3/1 C4/1 Eb4/2', 'D4/1 B3/1 G3/2', 'G3/1.5 Ab3/.5 G3/1 Eb3/1', 'F3/1 Ab3/1 C4/2', 'B3/1 D4/1 F4/1 D4/1', 'B3/4') },
    { type: 'mel', inst: 'reed', at: 8, vel: 0.7, notes: J('C5/2 Eb5/2', 'F5/1 Eb5/1 C5/2', 'G4/1 C5/1 Eb5/2', 'D5/4', 'Eb5/1 C5/1 Ab4/2', 'Db5/2 F4/2', 'B4/1 D5/1 G5/2', 'F5/2 D5/2') },
    { type: 'pad', inst: 'strings', oct: 3, vel: 0.3 },
    { type: 'mel', inst: 'glock', at: [16], vel: 0.35, notes: J('r/3 G5/1', 'r/4', 'r/2 Eb6/2', 'r/4') },
  ],
};

// ---------------------------------------------------------------- Gloamreach
const gr_wastes = {
  name: 'gr_wastes', bpm: 60, bars: 16, gain: 0.95,
  chords: J('Am Am F F Dm Dm E E', 'Am F C G Dm Am F E'),
  tracks: [
    { type: 'mel', inst: 'celesta', at: 0, vel: 0.7, notes: J('A4/1.5 E5/.5 E5/2', 'r/4', 'D5/.5 C5/.5 D5/1 E5/1 F5/1', 'r/4', 'E5/1.5 C5/.5 A4/1 B4/1', 'r/4', 'G#4/4', 'r/4') },
    { type: 'mel', inst: 'flute', at: 8, vel: 0.65, notes: J('E5/2 A5/2', 'G5/1 F5/1 C5/2', 'E5/2 G5/2', 'D5/4', 'F5/1.5 E5/.5 D5/2', 'C5/1 B4/1 A4/2', 'A4/2 C5/2', 'B4/2 G#4/2') },
    { type: 'pad', inst: 'glass', oct: 4, vel: 0.45 },
    { type: 'mel', inst: 'drone', notes: 'A1/64', vel: 0.8, tail: 3 },
    { type: 'arp', inst: 'harp', oct: 3, pattern: '0 . . 2 . . 1 .', step: 0.5, vel: 0.3, bars: [8, 16] },
  ],
};
const gr_gate = {
  name: 'gr_gate', bpm: 72, bars: 16,
  chords: J('Dm Dm Eb Eb Dm Dm Bb A', 'Gm Eb Dm A Gm Eb Eb A'),
  tracks: [
    { type: 'mel', inst: 'brass', at: 0, vel: 0.85, notes: J('D3/1.5 A3/.5 A3/2', 'r/4', 'Eb3/1.5 Bb3/.5 Bb3/2', 'r/4', 'D3/1.5 A3/.5 A3/1 D4/1', 'F4/1.5 E4/.5 D4/2', 'D4/2 F4/2', 'E4/2 C#4/2') },
    { type: 'mel', inst: 'choir', at: 8, vel: 0.8, notes: J('G4/2 Bb4/2', 'Bb4/1.5 G4/.5 Eb4/2', 'D4/1.5 A4/.5 A4/2', 'A4/2 C#5/2', 'D5/2 Bb4/2', 'G4/2 Eb4/2', 'Bb4/2 G4/2', 'A4/4') },
    { type: 'arp', inst: 'spic', oct: 2, pattern: '0 . 0 0 0 . 0 0', step: 0.5, vel: 0.55 },
    { type: 'pad', inst: 'strings', oct: 2, vel: 0.45 },
    { type: 'drum', inst: 'bigdrum', step: 0.5, pat: 'X.......', vel: 0.6 },
    { type: 'mel', inst: 'swell', at: [7, 15], notes: 'C4/4', vel: 0.6 },
    { type: 'mel', inst: 'drone', notes: 'D2/64', vel: 0.6, tail: 3 },
  ],
};
const gr_heart = {
  name: 'gr_heart', bpm: 58, bars: 16, gain: 0.95,
  chords: J('D G D A', 'D G D/F# A D A/C# Bb C D', 'Bb Gm A'),
  tracks: [
    { type: 'arp', inst: 'harp', oct: 3, pattern: '0 1 2 3 4 3 2 1', step: 0.5, vel: 0.4 },
    { type: 'mel', inst: 'musicbox', shift: 12, at: 4, notes: MOTIF_MAJOR, vel: 0.85 },
    { type: 'pad', inst: 'choir', oct: 4, vel: 0.35, bars: [4, 13] },
    { type: 'pad', inst: 'glass', oct: 4, vel: 0.4 },
    { type: 'mel', inst: 'drone', notes: 'D2/64', vel: 0.55, tail: 3 },
    { type: 'mel', inst: 'celesta', at: 13, vel: 0.5, notes: J('D6/2 F6/2', 'D6/2 Bb5/2', 'A5/2 C#6/2') },
  ],
};

export const LOCATION_SONGS = {
  hh_tavern, hh_square, hh_chapel, hh_sewers,
  wp_glade, wp_oak, wp_cottage,
  gm_farm, gm_stones, gm_crossroads,
  sm_docks, sm_lighthouse, sm_grotto,
  ss_bazaar, ss_dunes, ss_tomb,
  ff_hold, ff_pass, ff_caverns,
  bs_courtyard, bs_throne, bs_dungeon,
  gr_wastes, gr_gate, gr_heart,
};
export const ALL_SONGS = { title: TITLE, battle: BATTLE, fanfare: FANFARE_FULL, fanfare_short: FANFARE_SHORT, ...LOCATION_SONGS };
