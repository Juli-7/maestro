"use client";

import { useState } from "react";
import { chordByLabel, noteNameToMidi } from "@/lib/theory";
import { playProgression, playMelody } from "@/lib/audio";
import { findSavedByNotes, saveMelody, removeMelody } from "@/lib/savedMelodies";
import MusicNotation from "@/components/MusicNotation";
import { useLocale } from "@/lib/locale";
import type { ProgressionPayload, MelodyPayload, MelodyNote, PlaylistPayload } from "@/lib/reply";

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
  const { t } = useLocale();
  const midis = payload.chords
    .map((label) => chordByLabel(label)?.midis ?? null)
    .filter((m): m is number[] => m !== null);

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-900 dark:bg-emerald-950/40">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
        {t("cardProgression")}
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
          {t("cardPlayIt")}
        </button>
        {onUse && (
          <button
            type="button"
            onClick={() => onUse(payload.chords)}
            className="rounded-lg border border-emerald-300 px-3 py-1.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950"
          >
            {t("cardUseInProg")}
          </button>
        )}
      </div>
    </div>
  );
}

export function MelodyCard({ payload }: { payload: MelodyPayload }) {
  const { t } = useLocale();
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
        {t("cardMelody", { n: totalBeats })}
      </p>
      <div className="flex flex-wrap gap-1">
        {payload.notes.map((note, i) => (
          <span
            key={`${note.name}-${i}`}
            title={`${BEAT_LABEL[note.beats]} beat${note.beats === 1 ? "" : "s"}`}
            className="relative flex h-9 w-10 items-center justify-center rounded-md border border-indigo-200 bg-white text-sm font-semibold text-zinc-800 dark:border-indigo-800 dark:bg-zinc-900 dark:text-zinc-100"
          >
            {note.name.replace(/(\d+)$/, "")}
            <span className="absolute bottom-0.5 right-1 text-[9px] text-zinc-400">{BEAT_LABEL[note.beats]}</span>
          </span>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => playMelody(playable)}
          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
        >
          {t("cardPlayMelody")}
        </button>
        <button
          type="button"
          onClick={() => setShowNotation((v) => !v)}
          className="rounded-lg border border-indigo-300 px-3 py-1.5 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950"
        >
          {showNotation ? t("cardHideNotation") : t("cardShowNotation")}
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
          {saved ? t("cardSaved") : t("cardSave")}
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

export function PlaylistCard({
  payload,
  onAskSong,
}: {
  payload: PlaylistPayload;
  onAskSong?: (title: string, artist?: string) => void;
}) {
  const { t } = useLocale();
  const levels = [1, 2, 3, 4, 5] as const;
  const grouped = levels
    .map((level) => ({ level, songs: payload.songs.filter((s) => s.difficulty === level) }))
    .filter((g) => g.songs.length > 0);

  return (
    <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3 dark:border-teal-900 dark:bg-teal-950/40">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-400">
        {t("cardLadder", { n: payload.songs.length })}
      </p>
      <div className="space-y-3">
        {grouped.map((group) => (
          <div key={group.level}>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-teal-600 dark:text-teal-300">
              {t("cardTier", { n: group.level })}
              <span className="ml-1 font-normal text-teal-500/70 dark:text-teal-300/60">
                {"★".repeat(group.level)}
                {"☆".repeat(5 - group.level)}
              </span>
            </p>
            <div className="space-y-1.5">
              {group.songs.map((song) => (
                <div
                  key={song.title}
                  className="rounded-lg border border-teal-200/70 bg-white px-3 py-2 dark:border-teal-900 dark:bg-zinc-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
                      {song.title}
                      {song.artist ? (
                        <span className="font-normal text-zinc-400"> · {song.artist}</span>
                      ) : null}
                    </p>
                    {onAskSong && (
                      <button
                        type="button"
                        onClick={() => onAskSong(song.title, song.artist)}
                        className="shrink-0 rounded-md border border-teal-300 px-2 py-0.5 text-[11px] font-medium text-teal-700 transition-colors hover:bg-teal-100 dark:border-teal-800 dark:text-teal-300 dark:hover:bg-teal-950"
                      >
                        {t("cardStudy")}
                      </button>
                    )}
                  </div>
                  {song.why && (
                    <p className="mt-0.5 text-xs leading-5 text-zinc-600 dark:text-zinc-300">{song.why}</p>
                  )}
                  {song.concepts.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {song.concepts.map((c) => (
                        <span
                          key={c}
                          className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-medium text-teal-800 dark:bg-teal-900/60 dark:text-teal-200"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
