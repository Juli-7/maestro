import { isPaletteLabel, noteNameToMidi } from "@/lib/theory";

export interface ProgressionPayload {
  kind: "progression";
  chords: string[];
}

export interface MelodyNote {
  name: string;
  beats: number;
}

export interface MelodyPayload {
  kind: "melody";
  notes: MelodyNote[];
}

export type MusicPayload = ProgressionPayload | MelodyPayload;

export interface ParsedReply {
  text: string;
  payload: MusicPayload | null;
}

const ALLOWED_BEATS = [0.5, 1, 2, 4] as const;
const NAME_BY_MIDI = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

function canonicalName(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  return `${NAME_BY_MIDI[((midi % 12) + 12) % 12]}${octave}`;
}

function toNote(entry: unknown): MelodyNote | null {
  if (typeof entry === "string") {
    const midi = noteNameToMidi(entry);
    if (midi === null || midi < 48 || midi > 96) return null;
    return { name: canonicalName(midi), beats: 1 };
  }
  if (typeof entry === "object" && entry !== null) {
    const obj = entry as Record<string, unknown>;
    if (typeof obj.note !== "string") return null;
    const midi = noteNameToMidi(obj.note);
    if (midi === null || midi < 48 || midi > 96) return null;
    const beats =
      obj.beats === 0.5 || obj.beats === 1 || obj.beats === 2 || obj.beats === 4
        ? obj.beats
        : 1;
    return { name: canonicalName(midi), beats };
  }
  return null;
}

function parsePayload(raw: string): MusicPayload | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null) return null;
  const obj = data as Record<string, unknown>;

  if (obj.kind === "progression" && Array.isArray(obj.chords)) {
    const chords = (obj.chords as unknown[])
      .filter((c): c is string => typeof c === "string")
      .filter(isPaletteLabel)
      .slice(0, 8);
    if (chords.length >= 2) return { kind: "progression", chords };
    return null;
  }

  if (obj.kind === "melody" && Array.isArray(obj.notes)) {
    const notes: MelodyNote[] = [];
    let totalBeats = 0;
    for (const entry of obj.notes as unknown[]) {
      const note = toNote(entry);
      if (note === null) continue;
      notes.push(note);
      totalBeats += note.beats;
      if (notes.length >= 32 || totalBeats > 64) break;
    }
    if (notes.length >= 2) return { kind: "melody", notes };
    return null;
  }

  return null;
}

/** Extract the last fenced JSON block from a Maestro reply and validate it. */
export function parseStructuredReply(content: string): ParsedReply {
  const fencePattern = /```(?:json)?\s*([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  let lastBlock: string | null = null;
  while ((match = fencePattern.exec(content)) !== null) {
    lastBlock = match[1];
  }
  if (lastBlock === null) return { text: content, payload: null };
  const payload = parsePayload(lastBlock);
  if (payload === null) return { text: content, payload: null };
  const text = content.replace(fencePattern, "").trim();
  return { text, payload };
}

export { ALLOWED_BEATS };
export type AllowedBeat = (typeof ALLOWED_BEATS)[number];
