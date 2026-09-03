const STORAGE_KEY = "musiccourse:completed";
const CHANGE_EVENT = "musiccourse:progress";

function read(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

const EMPTY: string[] = [];
let cache: string[] | null = null;

function snapshot(): string[] {
  if (cache === null) cache = read();
  return cache;
}

export function isComplete(slug: string): boolean {
  return snapshot().includes(slug);
}

export function setComplete(slug: string, done: boolean): void {
  const current = snapshot();
  const next = done
    ? Array.from(new Set([...current, slug]))
    : current.filter((s) => s !== slug);
  cache = next;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function progressSubscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

export function progressSnapshot(): string[] {
  return snapshot();
}

export function progressServerSnapshot(): string[] {
  return EMPTY;
}
