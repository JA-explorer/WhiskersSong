import { NOTES } from '../audio/guitarEngine';

export const FILM_DURATION = 43.5;

export type CatLimb = 'fl' | 'fr' | 'bl' | 'br' | 'body';

export interface GuitarStringSpec {
  index: number;
  noteName: string;
  frequency: number;
  thickness: number;
  visualFreq: number;
  colorLight: string;
  colorMid: string;
  colorDark: string;
  symbol: string;
  isBass: boolean;
}

// Strict 1-string = 1-pitch acoustic guitar layout (Open C6/9 pentatonic-friendly tuning)
// Ordered top (thinnest treble) to bottom (thickest wound bass string).
export const GUITAR_STRINGS: GuitarStringSpec[] = [
  {
    index: 0,
    noteName: 'C5',
    frequency: NOTES.C5,
    thickness: 8.5,
    visualFreq: 62,
    colorLight: '#FFF9E6',
    colorMid: '#F2CC8A',
    colorDark: '#8F6434',
    symbol: '♬',
    isBass: false,
  },
  {
    index: 1,
    noteName: 'A4',
    frequency: NOTES.A4,
    thickness: 10,
    visualFreq: 55,
    colorLight: '#FFF6DC',
    colorMid: '#EBC078',
    colorDark: '#84592B',
    symbol: '♫',
    isBass: false,
  },
  {
    // Act 2 hero single string!
    index: 2,
    noteName: 'G4',
    frequency: NOTES.G4,
    thickness: 12,
    visualFreq: 48,
    colorLight: '#FFF3CF',
    colorMid: '#E3B065',
    colorDark: '#754C22',
    symbol: '♪',
    isBass: false,
  },
  {
    // Act 3 second string!
    index: 3,
    noteName: 'E4',
    frequency: NOTES.E4,
    thickness: 14,
    visualFreq: 42,
    colorLight: '#FFEEC0',
    colorMid: '#D89E52',
    colorDark: '#6B421A',
    symbol: '♪',
    isBass: false,
  },
  {
    index: 4,
    noteName: 'D4',
    frequency: NOTES.D4,
    thickness: 16,
    visualFreq: 37,
    colorLight: '#FCE5B0',
    colorMid: '#CC8D42',
    colorDark: '#603915',
    symbol: '♪',
    isBass: false,
  },
  {
    // Act 4 loud bass roll string!
    index: 5,
    noteName: 'C3',
    frequency: NOTES.C3,
    thickness: 21,
    visualFreq: 26,
    colorLight: '#F9DC9E',
    colorMid: '#BD7A32',
    colorDark: '#522E0F',
    symbol: '♬',
    isBass: true,
  },
];

export interface StoryChapter {
  id: string;
  number: string;
  title: string;
  startTime: number;
  endTime: number;
  caption: string;
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'tumble',
    number: '01',
    title: 'Blanket Hill Tumble',
    startTime: 0.0,
    endTime: 5.2,
    caption: 'A tiny fluffy kitten tumbles end-over-end down a soft blanket hill...',
  },
  {
    id: 'hang',
    number: '02',
    title: 'Caught on One String',
    startTime: 5.2,
    endTime: 10.2,
    caption: 'Twang! Caught hanging on a single giant string — startled by its clear ringing note, yet happy to be safe.',
  },
  {
    id: 'somersault',
    number: '03',
    title: 'Climb & Somersault',
    startTime: 10.2,
    endTime: 16.2,
    caption: 'Pulling itself up, swinging boldly, and somersaulting right onto two singing strings!',
  },
  {
    id: 'slip',
    number: '04',
    title: 'The Slip & Loud Roll',
    startTime: 16.2,
    endTime: 22.0,
    caption: 'A joyful little dance turns into a clumsy slip — rolling onto the thick lower bass string with a giant boom!',
  },
  {
    id: 'melody',
    number: '05',
    title: 'Sweet Melody & Proud Look',
    startTime: 22.0,
    endTime: 36.2,
    caption: 'Stepping and plucking one string at a time, our kitten weaves a sweet song and looks up all proud.',
  },
  {
    id: 'reveal',
    number: '06',
    title: 'The Room Reveal',
    startTime: 36.2,
    endTime: 43.5,
    caption: 'Pulling back to reveal the whole acoustic guitar, the soft quilted blanket, and the sunlit sofa in the cozy room.',
  },
];

export type AudioCueType = 'pluck' | 'puff' | 'chirp';

export interface StoryAudioCue {
  id: string;
  time: number;
  type: AudioCueType;
  stringIndex?: number; // 0..5 -> STRICTLY determines the pitch via GUITAR_STRINGS[stringIndex]
  velocity?: number;
  heavy?: boolean;
  brightness?: number;
  chirpStyle?: 'curious' | 'surprised' | 'happy' | 'proud';
  noteLabel?: string;
  limb?: CatLimb; // Which exact cat leg hits this string
}

// Helper to create a strict single-string pluck cue (guarantees 1 string = 1 exact pitch!)
function pluckCue(
  id: string,
  time: number,
  stringIndex: number,
  limb: CatLimb,
  velocity = 0.82,
  options?: { heavy?: boolean; brightness?: number; noteLabel?: string }
): StoryAudioCue {
  const spec = GUITAR_STRINGS[stringIndex];
  return {
    id,
    time,
    type: 'pluck',
    stringIndex,
    limb,
    velocity,
    heavy: options?.heavy ?? spec.isBass,
    brightness: options?.brightness ?? (spec.isBass ? 0.62 : 0.74),
    noteLabel: options?.noteLabel ?? spec.symbol,
  };
}

// Precisely choreographed sound & musical cue sheet synchronized to the kitten's legs & strings
export const STORY_AUDIO_CUES: StoryAudioCue[] = [
  // ==================== ACT 1: Blanket hill tumbles ====================
  { id: 'puff1', time: 1.15, type: 'puff', velocity: 0.55 },
  { id: 'puff2', time: 2.05, type: 'puff', velocity: 0.65 },
  { id: 'chirp_tumble', time: 2.55, type: 'chirp', chirpStyle: 'happy' },
  { id: 'puff3', time: 3.1, type: 'puff', velocity: 0.72 },
  { id: 'chirp_drop', time: 4.35, type: 'chirp', chirpStyle: 'surprised' },

  // ==================== ACT 2: ONE GIANT STRING ONLY (String 2 = G4) ====================
  // Only String 2 is touched -> strictly ONLY G4 can sound!
  pluckCue('land_string', 5.2, 2, 'body', 0.96, { brightness: 0.72, noteLabel: '♪' }),
  { id: 'chirp_surprised', time: 5.58, type: 'chirp', chirpStyle: 'surprised' },
  // Tiny gentle nudge on the same string when kitten wiggles relieved
  pluckCue('hang_wiggle', 7.9, 2, 'fl', 0.34, { brightness: 0.52, noteLabel: '♪' }),
  { id: 'chirp_safe', time: 8.45, type: 'chirp', chirpStyle: 'happy' },

  // ==================== ACT 3: Climb on String 2 -> Somersault onto Strings 2 & 3 ====================
  // Still ONLY on String 2 (G4) while pulling up, swinging, and launching!
  pluckCue('climb_pull', 10.95, 2, 'fl', 0.48, { brightness: 0.56, noteLabel: '♪' }),
  pluckCue('swing_1', 12.6, 2, 'br', 0.52, { brightness: 0.62, noteLabel: '♪' }),
  pluckCue('swing_launch', 13.75, 2, 'bl', 0.68, { brightness: 0.74, noteLabel: '♪' }),

  // Lands on TWO strings (front paws on String 2 = G4, hind paws on String 3 = E4)!
  pluckCue('somersault_land_front', 14.95, 2, 'fr', 0.86, { brightness: 0.72, noteLabel: '♪' }),
  pluckCue('somersault_land_back', 15.04, 3, 'bl', 0.84, { brightness: 0.66, noteLabel: '♪' }),
  // Delighted little paw hops on the two strings (strictly G4 and E4!)
  pluckCue('delight_hop_1', 15.62, 2, 'fl', 0.74, { brightness: 0.75, noteLabel: '♪' }),
  pluckCue('delight_hop_2', 16.02, 3, 'br', 0.72, { brightness: 0.68, noteLabel: '♫' }),

  // ==================== ACT 4: Dancing on 2 Strings (2 & 3) -> Slip -> Loud Roll onto String 5 (C3 Bass!) ====================
  pluckCue('dance_1', 16.58, 2, 'fl', 0.75, { noteLabel: '♪' }),
  pluckCue('dance_2', 17.02, 3, 'br', 0.74, { noteLabel: '♪' }),
  pluckCue('dance_3', 17.46, 2, 'fr', 0.78, { noteLabel: '♫' }),
  pluckCue('dance_4', 17.9, 3, 'bl', 0.76, { noteLabel: '♪' }),
  pluckCue('dance_5', 18.3, 2, 'fl', 0.72, { noteLabel: '♪' }),
  // Hind paw slips across String 3!
  pluckCue('slip_scrape', 18.68, 3, 'br', 0.68, { brightness: 0.86, noteLabel: '♪' }),
  { id: 'chirp_slip', time: 18.88, type: 'chirp', chirpStyle: 'surprised' },

  // LOUD resonant roll onto the big thick bottom bass string (String 5 = C3 ONLY!)
  pluckCue('loud_roll_boom', 19.55, 5, 'body', 1.38, { heavy: true, brightness: 0.68, noteLabel: '♬' }),

  // ==================== ACT 5a: Plucking ONE string at a time -> Discovery! ====================
  pluckCue('discover_d4', 22.35, 4, 'fr', 0.76, { noteLabel: '♪' }),
  { id: 'chirp_curious', time: 22.72, type: 'chirp', chirpStyle: 'curious' },
  pluckCue('discover_e4', 23.1, 3, 'fl', 0.8, { noteLabel: '♪' }),
  pluckCue('discover_g4', 23.82, 2, 'fr', 0.84, { noteLabel: '♫' }),
  pluckCue('discover_a4', 24.48, 1, 'fl', 0.88, { noteLabel: '♫' }),
  pluckCue('discover_c5', 25.05, 0, 'fr', 0.92, { noteLabel: '♬' }),
  { id: 'chirp_aha', time: 25.3, type: 'chirp', chirpStyle: 'happy' },

  // ==================== ACT 5b: Sweet Original Cute Melody (100% Exact 1-String-Per-Note!) ====================
  // Phrase 1: Bright joyful skip up & down (E4 -> G4 -> A4 -> G4 -> C5 -> A4 -> G4)
  pluckCue('song_01', 25.75, 3, 'fl', 0.82, { noteLabel: '♪' }), // E4
  pluckCue('song_02', 26.08, 2, 'fr', 0.84, { noteLabel: '♪' }), // G4
  pluckCue('song_03', 26.42, 1, 'fl', 0.88, { noteLabel: '♫' }), // A4
  pluckCue('song_04', 26.76, 2, 'br', 0.8, { noteLabel: '♪' }),  // G4
  pluckCue('song_05', 27.1, 0, 'fr', 0.92, { noteLabel: '♬' }),  // C5
  pluckCue('song_06', 27.44, 1, 'fl', 0.84, { noteLabel: '♫' }), // A4
  pluckCue('song_07', 27.78, 2, 'fr', 0.82, { noteLabel: '♪' }), // G4

  // Phrase 2: Playful step down to warm bass anchor (E4 -> D4 -> E4 -> G4 -> E4 -> D4 -> C3!)
  pluckCue('song_08', 28.18, 3, 'fl', 0.8, { noteLabel: '♪' }),  // E4
  pluckCue('song_09', 28.5, 4, 'bl', 0.78, { noteLabel: '♪' }),  // D4
  pluckCue('song_10', 28.82, 3, 'fr', 0.82, { noteLabel: '♪' }), // E4
  pluckCue('song_11', 29.14, 2, 'fl', 0.86, { noteLabel: '♫' }), // G4
  pluckCue('song_12', 29.46, 3, 'br', 0.8, { noteLabel: '♪' }),  // E4
  pluckCue('song_13', 29.78, 4, 'bl', 0.78, { noteLabel: '♪' }), // D4
  pluckCue('song_14', 30.12, 5, 'br', 0.96, { heavy: false, brightness: 0.62, noteLabel: '♬' }), // C3 warm bass bounce!

  // Phrase 3: Sweet soaring climb & finale cascade across all 6 strings!
  pluckCue('song_15', 30.58, 4, 'bl', 0.8, { noteLabel: '♪' }),  // D4
  pluckCue('song_16', 30.88, 3, 'fl', 0.84, { noteLabel: '♪' }), // E4
  pluckCue('song_17', 31.18, 2, 'fr', 0.86, { noteLabel: '♫' }), // G4
  pluckCue('song_18', 31.48, 1, 'fl', 0.9, { noteLabel: '♫' }),  // A4
  pluckCue('song_19', 31.8, 0, 'fr', 0.94, { noteLabel: '♬' }),  // C5

  // Cascading paw-walk harp flourish from bass to treble (one string at a time!)
  pluckCue('fin_1', 32.35, 5, 'br', 0.88, { heavy: false, noteLabel: '♪' }), // C3
  pluckCue('fin_2', 32.5, 4, 'bl', 0.82, { noteLabel: '♪' }),                // D4
  pluckCue('fin_3', 32.65, 3, 'fr', 0.84, { noteLabel: '♪' }),               // E4
  pluckCue('fin_4', 32.8, 2, 'fl', 0.86, { noteLabel: '♫' }),                // G4
  pluckCue('fin_5', 32.95, 1, 'fr', 0.88, { noteLabel: '♫' }),               // A4
  pluckCue('fin_6', 33.12, 0, 'fl', 0.95, { noteLabel: '♬' }),               // C5!

  // Proud little meow/chirp as the kitten sits up & looks right into the camera!
  { id: 'chirp_proud', time: 34.55, type: 'chirp', chirpStyle: 'proud' },

  // One last tiny happy chirp as the full sunlit room, sofa, blanket & guitar come into view
  { id: 'chirp_room_finale', time: 40.5, type: 'chirp', chirpStyle: 'happy' },
];

export function getActiveChapter(time: number): StoryChapter {
  for (let i = STORY_CHAPTERS.length - 1; i >= 0; i--) {
    if (time >= STORY_CHAPTERS[i].startTime) {
      return STORY_CHAPTERS[i];
    }
  }
  return STORY_CHAPTERS[0];
}
