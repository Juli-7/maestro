const STORAGE_KEY = "musiccourse:memory";
const CHANGE_EVENT = "musiccourse:memory-change";
const MAX_EVENTS = 400;

export interface DrillEvent {
  type: "drill";
  t: number;
  mode: "melodic" | "harmonic";
  right: number;
  total: number;
  intervals: Array<{ key: string; correct: number; total: number }>;
}

export interface AssignmentEvent {
  type: "assignment";
  t: number;
  kind: "created" | "done";
}

export type MemoryEvent = DrillEvent | AssignmentEvent;

type DrillInput = Omit<DrillEvent, "t"> & { t?: number };
type AssignmentInput = Omit<AssignmentEvent, "t"> & { t?: number };

function read(): MemoryEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter((e): e is MemoryEvent => {
      if (typeof e !== "object" || e === null) return false;
      const ev = e as MemoryEvent;
      if (ev.type === "drill") {
        return typeof ev.right === "number" && typeof ev.total === "number" && Array.isArray(ev.intervals);
      }
      if (ev.type === "assignment") {
        return ev.kind === "created" || ev.kind === "done";
      }
      return false;
    });
    return valid.slice(-MAX_EVENTS);
  } catch {
    return [];
  }
}

let cache: MemoryEvent[] | null = null;

function snapshot(): MemoryEvent[] {
  if (cache === null) cache = read();
  return cache;
}

export function addMemoryEvent(event: DrillInput | AssignmentInput): void {
  const entry = { ...event, t: event.t ?? Date.now() } as MemoryEvent;
  const list = [...snapshot(), entry].slice(-MAX_EVENTS);
  cache = list;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function memorySubscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

const EMPTY_EVENTS: MemoryEvent[] = [];

export function memorySnapshot(): MemoryEvent[] {
  return snapshot();
}

export function memoryServerSnapshot(): MemoryEvent[] {
  return EMPTY_EVENTS;
}

const EMPTY_INTERVALS: Array<{ key: string; correct: number; total: number }> = [];

export function aggregateIntervalMastery(
  events: MemoryEvent[]
): Array<{ key: string; correct: number; total: number }> {
  const aggregate = new Map<string, { correct: number; total: number }>();
  for (const event of events) {
    if (event.type !== "drill") continue;
    for (const entry of event.intervals) {
      const agg = aggregate.get(entry.key) ?? { correct: 0, total: 0 };
      agg.correct += entry.correct;
      agg.total += entry.total;
      aggregate.set(entry.key, agg);
    }
  }
  const list = Array.from(aggregate.entries()).map(([key, v]) => ({ key, ...v }));
  list.sort(
    (a, b) => b.total - a.total || b.correct / Math.max(b.total, 1) - a.correct / Math.max(a.total, 1)
  );
  return list.length > 0 ? list : EMPTY_INTERVALS;
}

export function intervalMastery(): Array<{ key: string; correct: number; total: number }> {
  return aggregateIntervalMastery(snapshot());
}

export function memorySummaryText(): string {
  const events = snapshot();
  const drills = events.filter((e) => e.type === "drill");
  const assignmentsCreated = events.filter((e) => e.type === "assignment" && e.kind === "created").length;
  const assignmentsDone = events.filter((e) => e.type === "assignment" && e.kind === "done").length;
  const mastery = intervalMastery();
  const drillCount = drills.length;
  const drillAccuracy =
    drillCount > 0
      ? Math.round((drills.reduce((sum, d) => sum + d.right, 0) / drills.reduce((sum, d) => sum + d.total, 0)) * 100)
      : null;
  const parts: string[] = [];
  if (drillCount > 0) {
    parts.push(
      `Interval ear-training: ${drillCount} session${drillCount === 1 ? "" : "s"} completed, overall ${drillAccuracy}% correct`
    );
    const weak = mastery.filter((m) => m.correct / Math.max(m.total, 1) < 0.6);
    const strong = mastery.filter((m) => m.correct / Math.max(m.total, 1) === 1);
    if (weak.length > 0) parts.push(`Weakest intervals: ${weak.map((w) => w.key).join(", ")}`);
    if (strong.length > 0) parts.push(`Mastered intervals: ${strong.map((s) => s.key).join(", ")}`);
  } else {
    parts.push("No ear-training sessions recorded yet.");
  }
  if (assignmentsCreated > 0) {
    parts.push(`Song assignments: ${assignmentsDone}/${assignmentsCreated} finished`);
  }
  const last = events[events.length - 1];
  if (last) {
    parts.push(`Last practice activity: ${new Date(last.t).toLocaleDateString()}`);
  }
  return `Learning history: ${parts.join(". ")}.`;
}
