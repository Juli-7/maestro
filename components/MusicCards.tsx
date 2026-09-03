"use client";

import { useState } from "react";
import { chordByLabel, noteNameToMidi } from "@/lib/theory";
import { playProgression, playMelody } from "@/lib/audio";
import { findSavedByNotes, saveMelody, removeMelody } from "@/lib/savedMelodies";
import MusicNotation from "@/components/MusicNotation";
import type { ProgressionPayload, MelodyPayload, MelodyNote } from "@/lib/reply";

const BEAT_LABEL: Record<number, string> = { 0.5: "½", 1: "1", 2: "2", 4: "4" };

function toPlayable(notes: MelodyNote[]): Array<{ midi: number; beats: number }> {
  return notes
    .map((n) => ({ midi: noteNameToMidi(n.name), beats: n.beats }))
    .filter((n): n is { midi: number; beats: number } => n.midi !== null && n.midi >= 48 && n.midi <= 96);
}

export function ProgressionCard({
  payload,
  onUse,
}: {
  payload: ProgressionPayload;
  onUse?: (chords: string[]) => void;
}) {
  const midis = payload.chords
    .map((label) => chordByLabel(label)?.midis ?? null)
    .filter((m): m is number[] => m !== null);

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-900 dark:bg-emerald-950/40">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
        Progression suggestion
      </p>
      <div className="flex flex-wrap gap-1.5">
        {payload.chords.map((label, i) => {
          const chord = chordByLabel(label);
          return (
            <span
              key={`${label}-${i}`}
              className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-sm font-semibold text-zinc-800 dark:border-emerald-800 dark:bg-zinc-900 dark:text-zinc-100"
            >
              {label}
              {chord?.roman ? (
                <span className="ml-1 text-xs font-normal text-zinc-400">{chord.roman}</span>
              ) : null}
            </span>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => playProgression(midis)}
          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-500"
        >
          Play it
        </button>
        {onUse && (
          <button
            type="button"
            onClick={() => onUse(payload.chords)}
            className="rounded-lg border border-emerald-300 px-3 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950"
          >
            Use in my progression
          </button>
        )}
      </div>
    </div>
  );
}

export function MelodyCard({ payload }: { payload: MelodyPayload }) {
  const playable = toPlayable(payload.notes);
  const [saved, setSaved] = useState<boolean>(() => findSavedByNotes(payload.notes) !== null);
  const [showNotation, setShowNotation] = useState(false);

  function toggleSave() {
    if (saved) {
      const existing = findSavedByNotes(payload.notes);
      if (existing) removeMelody(existing.id);
      setSaved(false);
    } else {
      saveMelody(payload.notes);
      setSaved(true);
    }
  }

  const totalBeats = payload.notes.reduce((sum, n) => sum + n.beats, 0);

  return (
    <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 dark:border-indigo-900 dark:bg-indigo-950/40">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-400">
        Melody suggestion · {totalBeats} beats
      </p>
      <div className="flex flex-wrap gap-1">
        {payload.notes.map((note, i) => (
          <span
            key={`${note.name}-${i}`}
            title={`${BEAT_LABEL[note.beats]} beat${note.beats === 1 ? "" : "s"}`}
            className="relative flex h-9 w-10 items-center justify-center rounded-md border border-indigo-200 bg-white text-sm font-semibold text-zinc-800 dark:border-indigo-800 dark:bg-zinc-900 dark:text-zinc-100"
          >
            {note.name.replace(/(\d+)$/, "")}
            <span className="absolute bottom-0.5 right-1 text-[9px] text-zinc-400">
              {BEAT_LABEL[note.beats]}
            </span>
          </span>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => playMelody(playable)}
          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
        >
          Play melody
        </button>
        <button
          type="button"
          onClick={() => setShowNotation((v) => !v)}
          className="rounded-lg border border-indigo-300 px-3 py-1.5 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950"
        >
          {showNotation ? "Hide notation" : "Show notation"}
        </button>
        <button
          type="button"
          onClick={toggleSave}
          className={`ml-auto rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
            saved
              ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
              : "border-indigo-300 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950"
          }`}
        >
          {saved ? "Saved" : "Save to notebook"}
        </button>
      </div>
      {showNotation && (
        <div className="mt-3 rounded-lg border border-indigo-200 bg-white p-2">
          <MusicNotation notes={payload.notes} />
        </div>
      )}
    </div>
  );
}
