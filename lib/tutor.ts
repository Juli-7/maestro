export const TUTOR_EVENT = "musiccourse:tutor";
export const SANDBOX_LOAD_EVENT = "musiccourse:sandbox-load";

export function askTutor(prompt: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(TUTOR_EVENT, { detail: { prompt } }));
}

export function onTutorRequest(
  handler: (prompt: string) => void
): () => void {
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<{ prompt?: string }>).detail;
    if (detail?.prompt) handler(detail.prompt);
  };
  window.addEventListener(TUTOR_EVENT, listener);
  return () => window.removeEventListener(TUTOR_EVENT, listener);
}

export function requestSandboxLoad(chords: string[]): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(SANDBOX_LOAD_EVENT, { detail: { chords } }));
}

export function onSandboxLoad(handler: (chords: string[]) => void): () => void {
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<{ chords?: string[] }>).detail;
    if (Array.isArray(detail?.chords) && detail.chords.length > 0) handler(detail.chords);
  };
  window.addEventListener(SANDBOX_LOAD_EVENT, listener);
  return () => window.removeEventListener(SANDBOX_LOAD_EVENT, listener);
}
