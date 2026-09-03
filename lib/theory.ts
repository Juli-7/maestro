export const NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const;

export function midiToName(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[((midi % 12) + 12) % 12]}${octave}`;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export interface IntervalInfo {
  key: string;
  semis: number;
  name: string;
  hint: string;
}

export const INTERVALS: IntervalInfo[] = [
  { key: "P1", semis: 0, name: "Unison", hint: "same note" },
  { key: "m2", semis: 1, name: "Minor 2nd", hint: "Jaws" },
  { key: "M2", semis: 2, name: "Major 2nd", hint: "Happy Birthday" },
  { key: "m3", semis: 3, name: "Minor 3rd", hint: "Greensleeves" },
  { key: "M3", semis: 4, name: "Major 3rd", hint: "When the Saints" },
  { key: "P4", semis: 5, name: "Perfect 4th", hint: "Here Comes the Bride" },
  { key: "TT", semis: 6, name: "Tritone", hint: "The Simpsons" },
  { key: "P5", semis: 7, name: "Perfect 5th", hint: "Twinkle Twinkle" },
  { key: "m6", semis: 8, name: "Minor 6th", hint: "The Entertainer" },
  { key: "M6", semis: 9, name: "Major 6th", hint: "NBC chime" },
  { key: "m7", semis: 10, name: "Minor 7th", hint: "Star Trek" },
  { key: "M7", semis: 11, name: "Major 7th", hint: "Take On Me" },
  { key: "P8", semis: 12, name: "Octave", hint: "Somewhere Over the Rainbow" },
];

export function intervalBySemis(semis: number): IntervalInfo {
  const found = INTERVALS.find((i) => i.semis === semis);
  if (!found) throw new Error(`no interval for ${semis} semitones`);
  return found;
}

export const DEFAULT_DRILL_SELECTION = ["M2", "m3", "M3", "P4", "P5", "M6", "P8"];

export interface ChordQuality {
  key: string;
  offsets: number[];
  name: string;
}

export const CHORD_QUALITIES: Record<string, ChordQuality> = {
  major: { key: "major", offsets: [0, 4, 7], name: "Major" },
  minor: { key: "minor", offsets: [0, 3, 7], name: "Minor" },
  diminished: { key: "diminished", offsets: [0, 3, 6], name: "Diminished" },
  dominant7: { key: "dominant7", offsets: [0, 4, 7, 10], name: "Dominant 7th" },
};

export interface ChordDef {
  rootName: string;
  quality: keyof typeof CHORD_QUALITIES;
  roman?: string;
  degreeName?: string;
}

export interface MappedChord extends ChordDef {
  rootMidi: number;
  label: string;
  midis: number[];
}

const C_SCALE_MIDI: Record<string, number> = {
  C: 60,
  D: 62,
  E: 64,
  F: 65,
  G: 67,
  A: 69,
  B: 71,
};

export const C_KEY_CHORDS: MappedChord[] = [
  { rootName: "C", rootMidi: C_SCALE_MIDI.C, quality: "major", label: "C", roman: "I", degreeName: "Tonic", midis: [] },
  { rootName: "D", rootMidi: C_SCALE_MIDI.D, quality: "minor", label: "Dm", roman: "ii", degreeName: "Supertonic", midis: [] },
  { rootName: "E", rootMidi: C_SCALE_MIDI.E, quality: "minor", label: "Em", roman: "iii", degreeName: "Mediant", midis: [] },
  { rootName: "F", rootMidi: C_SCALE_MIDI.F, quality: "major", label: "F", roman: "IV", degreeName: "Subdominant", midis: [] },
  { rootName: "G", rootMidi: C_SCALE_MIDI.G, quality: "major", label: "G", roman: "V", degreeName: "Dominant", midis: [] },
  { rootName: "A", rootMidi: C_SCALE_MIDI.A, quality: "minor", label: "Am", roman: "vi", degreeName: "Submediant", midis: [] },
  { rootName: "B", rootMidi: C_SCALE_MIDI.B, quality: "diminished", label: "B°", roman: "vii°", degreeName: "Leading tone", midis: [] },
].map((c) => ({
  ...c,
  midis: CHORD_QUALITIES[c.quality].offsets.map((o) => c.rootMidi + o),
}));

export const C7_CHORD: MappedChord = {
  rootName: "G",
  rootMidi: C_SCALE_MIDI.G,
  quality: "dominant7",
  label: "G7",
  roman: "V7",
  degreeName: "Dominant 7th",
  midis: CHORD_QUALITIES.dominant7.offsets.map((o) => C_SCALE_MIDI.G + o),
};

export interface ProgressionPreset {
  name: string;
  group: string;
  mood: string;
  description: string;
  roman: string;
  labels: string[];
  midis: number[][];
}

function midisForLabels(labels: string[]): number[][] {
  const lookup = [...C_KEY_CHORDS, C7_CHORD];
  return labels.map((l) => {
    const chord = lookup.find((c) => c.label === l);
    if (!chord) throw new Error(`unknown chord label ${l}`);
    return chord.midis;
  });
}

function preset(def: {
  name: string;
  group: string;
  mood: string;
  description: string;
  roman: string;
  labels: string[];
}): ProgressionPreset {
  return { ...def, midis: midisForLabels(def.labels) };
}

export const PROGRESSION_PRESETS: ProgressionPreset[] = [
  // Upbeat & bright
  preset({
    name: "The pop classic",
    group: "Upbeat & bright",
    mood: "Confident, familiar",
    description: "The most-used progression in pop music. Constant motion, always returns home.",
    roman: "I – V – vi – IV",
    labels: ["C", "G", "Am", "F"],
  }),
  preset({
    name: "Video game hero",
    group: "Upbeat & bright",
    mood: "Playful, determined",
    description: "Steps up from home to the dominant area — bright and quest-like.",
    roman: "I – V – IV",
    labels: ["C", "G", "F"],
  }),
  preset({
    name: "Singer-songwriter",
    group: "Upbeat & bright",
    mood: "Grounded, open",
    description: "Keeps landing back on I and IV — simple, honest, strummy.",
    roman: "I – IV – V – IV",
    labels: ["C", "F", "G", "F"],
  }),
  // Warm & hopeful
  preset({
    name: "Golden hour",
    group: "Warm & hopeful",
    mood: "Soft optimism",
    description: "Starts on IV and slowly floats back to I — warm and glowing.",
    roman: "IV – I – vi – V",
    labels: ["F", "C", "Am", "G"],
  }),
  preset({
    name: "Lullaby",
    group: "Warm & hopeful",
    mood: "Tender, calm",
    description: "Almost all home chords with one gentle F — rocking-chair simple.",
    roman: "I – V – I – IV",
    labels: ["C", "G", "C", "F"],
  }),
  preset({
    name: "Fresh start",
    group: "Warm & hopeful",
    mood: "Bright, forward-moving",
    description: "Uses the tender iii chord to step upward into the bright IV — a gentle sunrise.",
    roman: "I – iii – IV – V",
    labels: ["C", "Em", "F", "G"],
  }),
  // Melancholy & wistful
  preset({
    name: "Emotional pivot",
    group: "Melancholy & wistful",
    mood: "Introspective, aching",
    description: "Starts in the relative minor and only reveals major colors later.",
    roman: "vi – IV – I – V",
    labels: ["Am", "F", "C", "G"],
  }),
  preset({
    name: "Melancholy morning",
    group: "Melancholy & wistful",
    mood: "Quietly sad",
    description: "Wanders through the sad side of C major without ever landing home.",
    roman: "vi – iii – IV – I",
    labels: ["Am", "Em", "F", "C"],
  }),
  preset({
    name: "Rainy day",
    group: "Melancholy & wistful",
    mood: "Sad but resolving",
    description: "The classic mournful ii–V–I shape, dressed in minor colors first.",
    roman: "vi – ii – V – I",
    labels: ["Am", "Dm", "G", "C"],
  }),
  preset({
    name: "Tearjerker",
    group: "Melancholy & wistful",
    mood: "Nostalgic, emotional",
    description: "Takes the pop classic but swaps F for Em — softer, more bittersweet.",
    roman: "I – V – vi – iii",
    labels: ["C", "G", "Am", "Em"],
  }),
  // Dreamy & spacious
  preset({
    name: "50s doo-wop",
    group: "Dreamy & spacious",
    mood: "Nostalgic, dreamy",
    description: "The oldies ballad — every chord feels like a slow sway.",
    roman: "I – vi – IV – V",
    labels: ["C", "Am", "F", "G"],
  }),
  preset({
    name: "Midnight drive",
    group: "Dreamy & spacious",
    mood: "Late-night, spacious",
    description: "Minor colors with a dominant 7th for a jazzy, window-down feel.",
    roman: "I – vi – V7 – IV",
    labels: ["C", "Am", "G7", "F"],
  }),
  preset({
    name: "Clouds drifting",
    group: "Dreamy & spacious",
    mood: "Floating, epic",
    description: "Walks down from Am to F over two bars — cinematic and airy.",
    roman: "vi – V – IV – I",
    labels: ["Am", "G", "F", "C"],
  }),
  preset({
    name: "Floating above",
    group: "Dreamy & spacious",
    mood: "Weightless",
    description: "Slow triads that never rush — hold each chord and let it ring.",
    roman: "I – IV – vi – V",
    labels: ["C", "F", "Am", "G"],
  }),
  // Tense & dramatic
  preset({
    name: "Epic fall",
    group: "Tense & dramatic",
    mood: "Dramatic, descending",
    description: "The root line steps down C to B to A — an emotional staircase.",
    roman: "I – vii° – vi – IV",
    labels: ["C", "B°", "Am", "F"],
  }),
  preset({
    name: "Suspense",
    group: "Tense & dramatic",
    mood: "Uneasy, expectant",
    description: "The diminished chord rubs against everything — soundtrack tension.",
    roman: "vi – vii° – ii – I",
    labels: ["Am", "B°", "Dm", "C"],
  }),
  preset({
    name: "Villain approaches",
    group: "Tense & dramatic",
    mood: "Spooky, ominous",
    description: "A classical-sounding minor crawl that keeps refusing to resolve.",
    roman: "ii – vii° – I – ii",
    labels: ["Dm", "B°", "C", "Dm"],
  }),
  // Soul, gospel & jazz
  preset({
    name: "Soul train",
    group: "Soul, gospel & jazz",
    mood: "Soulful, hopeful",
    description: "The gospel turnaround — lifts you up and leaves you believing.",
    roman: "vi – IV – V7 – I",
    labels: ["Am", "F", "G7", "C"],
  }),
  preset({
    name: "Jazz turn",
    group: "Soul, gospel & jazz",
    mood: "Smooth, sophisticated",
    description: "The essential ii–V–I: tension, more tension, then sweet release.",
    roman: "ii – V7 – I",
    labels: ["Dm", "G7", "C"],
  }),
  preset({
    name: "Barbershop",
    group: "Soul, gospel & jazz",
    mood: "Old-timey, warm",
    description: "A 7th chord leaning into resolution, the way old quartets do.",
    roman: "I – IV – I – V7 – I",
    labels: ["C", "F", "C", "G7", "C"],
  }),
];

export const PROGRESSION_GROUPS: Array<{ label: string; presets: ProgressionPreset[] }> = [
  "Upbeat & bright",
  "Warm & hopeful",
  "Melancholy & wistful",
  "Dreamy & spacious",
  "Tense & dramatic",
  "Soul, gospel & jazz",
].map((label) => ({
  label,
  presets: PROGRESSION_PRESETS.filter((p) => p.group === label),
}));

const ALL_PALETTE: MappedChord[] = [...C_KEY_CHORDS, C7_CHORD];

export function chordByLabel(label: string): MappedChord | null {
  return ALL_PALETTE.find((c) => c.label === label) ?? null;
}

export function isPaletteLabel(label: string): boolean {
  return ALL_PALETTE.some((c) => c.label === label);
}

const NOTE_TO_SEMITONE: Record<string, number> = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
};

export function noteNameToMidi(name: string): number | null {
  const match = /^([A-G](?:#|b)?)(-?\d+)$/.exec(name.trim());
  if (!match) return null;
  const semitone = NOTE_TO_SEMITONE[match[1]];
  if (semitone === undefined) return null;
  const octave = Number(match[2]);
  return (octave + 1) * 12 + semitone;
}
