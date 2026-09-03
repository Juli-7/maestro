"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import {
  EMPTY_PROFILE,
  EXPERIENCE_OPTIONS,
  GENRE_OPTIONS,
  GOAL_OPTIONS,
  profileSnapshot,
  profileSubscribe,
  profileServerSnapshot,
  saveProfile,
  type LearnerProfile,
} from "@/lib/profile";
import { progressSnapshot, progressSubscribe, progressServerSnapshot } from "@/lib/progress";
import { melodiesSnapshot, melodiesSubscribe, melodiesServerSnapshot } from "@/lib/savedMelodies";
import {
  intervalMastery,
  memorySnapshot,
  memorySubscribe,
  memoryServerSnapshot,
  memorySummaryText,
} from "@/lib/memory";
import { profileSummaryText } from "@/lib/profile";

const WEEKLY_OPTIONS = [15, 30, 60, 120, 300];

export default function CoachPanel() {
  const profile = useSyncExternalStore(profileSubscribe, profileSnapshot, profileServerSnapshot);
  const completed = useSyncExternalStore(progressSubscribe, progressSnapshot, progressServerSnapshot);
  const melodies = useSyncExternalStore(melodiesSubscribe, melodiesSnapshot, melodiesServerSnapshot);
  const memory = useSyncExternalStore(memorySubscribe, memorySnapshot, memoryServerSnapshot);
  const mastery = intervalMastery();

  const [editing, setEditing] = useState<LearnerProfile | null>(null);
  const [report, setReport] = useState("");
  const [busy, setBusy] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  const drills = memory.filter((e) => e.type === "drill");
  const assignmentsDone = memory.filter((e) => e.type === "assignment" && e.kind === "done").length;
  const assignmentsCreated = memory.filter((e) => e.type === "assignment" && e.kind === "created").length;
  const weak = mastery.filter((m) => m.correct / Math.max(m.total, 1) < 0.6);

  async function requestReport() {
    if (busy) return;
    setBusy(true);
    setReport("");
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lesson: "report",
          feature: "report",
          message: "Generate my weekly learning report.",
          history: [],
          profileText: profileSummaryText(profile),
          memoryText: memorySummaryText(),
        }),
      });
      if (!res.ok || !res.body) throw new Error(`Report failed (${res.status})`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n");
        buffer = parts.pop() ?? "";
        for (const part of parts) {
          acc += part;
          setReport(acc);
        }
      }
      if (buffer.trim().length > 0) acc += buffer;
      setReport(acc);
    } catch (e) {
      setReport(`Could not reach Maestro: ${e instanceof Error ? e.message : "network error"}`);
    } finally {
      setBusy(false);
    }
    requestAnimationFrame(() => {
      reportRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  return (
    <section className="overflow-hidden rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-6 dark:border-indigo-900 dark:from-indigo-950/40 dark:to-zinc-900 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-500 dark:text-indigo-400">
            Your coach
          </p>
          <h2 className="mt-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            {profile?.name ? `${profile.name}, Maestro is tracking your progress` : "Tell Maestro about you"}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-300">
            {profile
              ? `${profile.goal} · ${profile.instrument || "no instrument yet"} · ~${profile.minutesPerWeek} min/week · ${profile.favoriteGenres.join(", ")}`
              : "Your profile tunes every lesson, drill suggestion and song challenge to you. It stays on this device."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(profile ?? { ...EMPTY_PROFILE })}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
        >
          {profile ? "Edit profile" : "Set up profile"}
        </button>
      </div>

      {editing && (
        <div className="mt-6 rounded-2xl border border-indigo-200 bg-white p-5 dark:border-indigo-900 dark:bg-zinc-900">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-400">Your name</span>
              <input
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="e.g. Alex"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-400">
                Instrument / voice
              </span>
              <input
                value={editing.instrument}
                onChange={(e) => setEditing({ ...editing, instrument: e.target.value })}
                placeholder="e.g. acoustic guitar, piano, voice…"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              />
            </label>
          </div>

          <div className="mt-4">
            <span className="mb-2 block text-xs font-medium uppercase tracking-wide text-zinc-400">Experience</span>
            <div className="flex flex-wrap gap-2">
              {EXPERIENCE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setEditing({ ...editing, experience: opt.value })}
                  className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                    editing.experience === opt.value
                      ? "border-indigo-600 bg-indigo-600 text-white"
                      : "border-zinc-300 text-zinc-600 hover:border-indigo-300 dark:border-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-400">
                Main goal
              </span>
              <select
                value={editing.goal}
                onChange={(e) => setEditing({ ...editing, goal: e.target.value })}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              >
                {GOAL_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-400">
                Practice time per week
              </span>
              <select
                value={editing.minutesPerWeek}
                onChange={(e) => setEditing({ ...editing, minutesPerWeek: Number(e.target.value) })}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              >
                {WEEKLY_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    ~{m} minutes
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-4">
            <span className="mb-2 block text-xs font-medium uppercase tracking-wide text-zinc-400">
              Genres you like
            </span>
            <div className="flex flex-wrap gap-2">
              {GENRE_OPTIONS.map((g) => {
                const on = editing.favoriteGenres.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        favoriteGenres: on
                          ? editing.favoriteGenres.filter((x) => x !== g)
                          : [...editing.favoriteGenres, g].slice(0, 4),
                      })
                    }
                    className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                      on
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-zinc-300 text-zinc-600 hover:border-indigo-300 dark:border-zinc-700 dark:text-zinc-300"
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                saveProfile(editing);
                setEditing(null);
              }}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
            >
              Save profile
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
          Lessons completed: {completed.length}
        </span>
        <span className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
          Ear-training sessions: {drills.length}
        </span>
        <span className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
          Saved melodies: {melodies.length}
        </span>
        <span className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
          Songs of the week: {assignmentsDone}/{assignmentsCreated}
        </span>
        {weak.length > 0 && (
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 font-medium text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
            Working on: {weak.map((w) => w.key).join(", ")}
          </span>
        )}
        {weak.length === 0 && mastery.length > 0 && (
          <span className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            No weak intervals right now
          </span>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy || !profile}
          onClick={requestReport}
          className={`rounded-xl px-5 py-2.5 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
            busy ? "bg-indigo-400" : "bg-zinc-900 hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-300"
          }`}
        >
          {busy ? "Maestro is writing…" : "My weekly report"}
        </button>
        {!profile && <p className="text-xs text-zinc-500">Set up your profile first — the report needs it.</p>}
      </div>

      {report && (
        <div
          ref={reportRef}
          className="mt-4 whitespace-pre-wrap rounded-2xl border border-indigo-200 bg-white p-5 text-sm leading-7 text-zinc-800 dark:border-indigo-900 dark:bg-zinc-900 dark:text-zinc-200"
        >
          {report}
        </div>
      )}
    </section>
  );
}
