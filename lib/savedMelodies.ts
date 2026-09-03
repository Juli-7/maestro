import type { MelodyNote } from "@/lib/reply";

const STORAGE_KEY = "musiccourse:melodies";
const CHANGE_EVENT = "musiccourse:melodies-change";

export interface SavedMelody {
  id: string;
  name: string;
  notes: MelodyNote[];
  createdAt: number;
}

function normalizeNote(n: unknown): MelodyNote | null {
  if (typeof n === "string") {
    return { name: n, beats: 1 };
  }
  if (typeof n === "object" && n !== null) {
    const obj = n as Record<string, unknown>;
    if (typeof obj.name !== "string") return null;
    const beats = obj.beats === 0.5 || obj.beats === 1 || obj.beats === 2 || obj.beats === 4 ? obj.beats : 1;
    return { name: obj.name, beats };
  }
  return null;
}

function read(): SavedMelody[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const list: SavedMelody[] = [];
    for (const entry of parsed) {
      if (typeof entry !== "object" || entry === null) continue;
      const e = entry as Record<string, unknown>;
      if (typeof e.id !== "string" || typeof e.name !== "string" || !Array.isArray(e.notes)) continue;
      const notes = e.notes
        .map(normalizeNote)
        .filter((n): n is MelodyNote => n !== null)
        .slice(0, 32);
      if (notes.length === 0) continue;
      list.push({
        id: e.id,
        name: e.name.slice(0, 60),
        notes,
        createdAt: typeof e.createdAt === "number" ? e.createdAt : 0,
      });
    }
    return list;
  } catch {
    return [];
  }
}

const EMPTY: SavedMelody[] = [];
let cache: SavedMelody[] | null = null;

function snapshot(): SavedMelody[] {
  if (cache === null) cache = read();
  return cache;
}

function persist(list: SavedMelody[]): void {
  cache = list;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function melodiesSubscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

export function melodiesSnapshot(): SavedMelody[] {
  return snapshot();
}

export function melodiesServerSnapshot(): SavedMelody[] {
  return EMPTY;
}

export function melodiesKey(notes: MelodyNote[]): string {
  return notes.map((n) => `${n.name}:${n.beats}`).join(" ");
}

export function savedMelodies(): SavedMelody[] {
  return read();
}

export function findSavedByNotes(notes: MelodyNote[]): SavedMelody | null {
  const key = melodiesKey(notes);
  return read().find((m) => melodiesKey(m.notes) === key) ?? null;
}

export function saveMelody(notes: MelodyNote[]): SavedMelody {
  const existing = findSavedByNotes(notes);
  if (existing) return existing;
  const list = read();
  const melody: SavedMelody = {
    id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()),
    name: `Melody ${list.length + 1}`,
    notes,
    createdAt: Date.now(),
  };
  persist([...list, melody]);
  return melody;
}

export function removeMelody(id: string): void {
  persist(read().filter((m) => m.id !== id));
}

export function renameMelody(id: string, name: string): void {
  persist(read().map((m) => (m.id === id ? { ...m, name: name.slice(0, 60) || m.name } : m)));
}

export function onMelodiesChange(handler: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}
