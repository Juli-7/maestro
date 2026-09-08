"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  EMPTY_PROFILE,
  profileSnapshot,
  profileSubscribe,
  profileServerSnapshot,
  saveProfile,
  type LearnerProfile,
} from "@/lib/profile";
import { progressSnapshot, progressSubscribe, progressServerSnapshot } from "@/lib/progress";
import { melodiesSnapshot, melodiesSubscribe, melodiesServerSnapshot } from "@/lib/savedMelodies";
import { aggregateIntervalMastery, memorySnapshot, memorySubscribe, memoryServerSnapshot, memorySummaryText } from "@/lib/memory";
import { useLocale, type TranslationKey } from "@/lib/locale";

const WEEKLY_OPTIONS = [15, 30, 60, 120, 300];
const GOAL_KEYS: Array<{ value: string; key: TranslationKey }> = [
  { value: "Play songs I love", key: "goalPlay" },
  { value: "Write my own songs", key: "goalWrite" },
  { value: "Improve my musical ear", key: "goalEar" },
  { value: "Understand music theory", key: "goalTheory" },
  { value: "Learn my instrument better", key: "goalInstrument" },
];
const GENRE_KEYS: Array<{ value: string; key: TranslationKey }> = [
  { value: "Pop", key: "genrePop" },
  { value: "Rock", key: "genreRock" },
  { value: "R&B / Soul", key: "genreRnB" },
  { value: "Hip-hop", key: "genreHiphop" },
  { value: "Jazz", key: "genreJazz" },
  { value: "Classical", key: "genreClassical" },
  { value: "Folk", key: "genreFolk" },
  { value: "Electronic", key: "genreElectronic" },
  { value: "Other", key: "genreOther" },
];

export default function CoachPanel() {
  const { t, locale } = useLocale();
  const profile = useSyncExternalStore(profileSubscribe, profileSnapshot, profileServerSnapshot);
  const completed = useSyncExternalStore(progressSubscribe, progressSnapshot, progressServerSnapshot);
  const melodies = useSyncExternalStore(melodiesSubscribe, melodiesSnapshot, melodiesServerSnapshot);
  const memory = useSyncExternalStore(memorySubscribe, memorySnapshot, memoryServerSnapshot);
  const mastery = useMemo(() => aggregateIntervalMastery(memory), [memory]);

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
          message:
            locale === "zh" ? "请为我生成本周学习报告。" : "Generate my weekly learning report.",
          history: [],
          locale,
          profileText:
            profileSummary(profile, locale),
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
      setReport(
        locale === "zh"
          ? `无法连接 Maestro：${e instanceof Error ? e.message : "网络错误"}`
          : `Could not reach Maestro: ${e instanceof Error ? e.message : "network error"}`
      );
    } finally {
      setBusy(false);
    }
    requestAnimationFrame(() => {
      reportRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  const profileSummaryLine =
    profile && profile.updatedAt > 0
      ? `${profile.goal} · ${profile.instrument || t("coachInstrument")} · ${t("mWeekMin", {
          n: profile.minutesPerWeek,
        })} · ${profile.favoriteGenres.join(", ")}`
      : "";

  return (
    <section className="overflow-hidden rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-6 dark:border-indigo-900 dark:from-indigo-950/40 dark:to-zinc-900 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-500 dark:text-indigo-400">
            {t("coachEyebrow")}
          </p>
          <h2 className="mt-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            {profile && profile.updatedAt > 0
              ? t("coachTitleWithName", { name: profile.name || "朋友" })
              : t("coachTitleEmpty")}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-300">
            {profile && profile.updatedAt > 0
              ? profileSummaryLine
              : t("coachSubtitleEmpty")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(profile ?? { ...EMPTY_PROFILE })}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
        >
          {profile && profile.updatedAt > 0 ? t("coachEdit") : t("coachSetup")}
        </button>
      </div>

      {editing && (
        <div className="mt-6 rounded-2xl border border-indigo-200 bg-white p-5 dark:border-indigo-900 dark:bg-zinc-900">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-400">
                {t("coachName")}
              </span>
              <input
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder={locale === "zh" ? "例如：小明" : "e.g. Alex"}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-400">
                {t("coachInstrument")}
              </span>
              <input
                value={editing.instrument}
                onChange={(e) => setEditing({ ...editing, instrument: e.target.value })}
                placeholder={locale === "zh" ? "例如：吉他、钢琴、人声…" : "e.g. acoustic guitar, piano, voice…"}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              />
            </label>
          </div>

          <div className="mt-4">
            <span className="mb-2 block text-xs font-medium uppercase tracking-wide text-zinc-400">
              {t("coachExperience")}
            </span>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: "none", key: "expNone" },
                  { value: "beginner", key: "expBeginner" },
                  { value: "hobbyist", key: "expHobbyist" },
                ] as Array<{ value: LearnerProfile["experience"]; key: TranslationKey }>
              ).map((opt) => (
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
                  {t(opt.key)}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-400">
                {t("coachGoal")}
              </span>
              <select
                value={editing.goal}
                onChange={(e) => setEditing({ ...editing, goal: e.target.value })}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              >
                {GOAL_KEYS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {locale === "zh" ? t(g.key) : g.value}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-zinc-400">
                {t("coachPracticeTime")}
              </span>
              <select
                value={editing.minutesPerWeek}
                onChange={(e) => setEditing({ ...editing, minutesPerWeek: Number(e.target.value) })}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
              >
                {WEEKLY_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {t("mWeekMin", { n: m })}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-4">
            <span className="mb-2 block text-xs font-medium uppercase tracking-wide text-zinc-400">
              {t("coachGenres")}
            </span>
            <div className="flex flex-wrap gap-2">
              {GENRE_KEYS.map((g) => {
                const on = editing.favoriteGenres.includes(g.value);
                const label = locale === "zh" ? t(g.key) : g.value;
                return (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        favoriteGenres: on
                          ? editing.favoriteGenres.filter((x) => x !== g.value)
                          : [...editing.favoriteGenres, g.value].slice(0, 4),
                      })
                    }
                    className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                      on
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-zinc-300 text-zinc-600 hover:border-indigo-300 dark:border-zinc-700 dark:text-zinc-300"
                    }`}
                  >
                    {label}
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
              {t("coachSave")}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {t("coachCancel")}
            </button>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
          {t("coachLessonsDone", { n: completed.length })}
        </span>
        <span className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
          {t("coachDrills", { n: drills.length })}
        </span>
        <span className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
          {t("coachMelodies", { n: melodies.length })}
        </span>
        <span className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
          {t("coachAssignments", { a: assignmentsDone, b: assignmentsCreated })}
        </span>
        {weak.length > 0 && (
          <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 font-medium text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
            {t("coachWeak", { list: weak.map((w) => w.key).join(", ") })}
          </span>
        )}
        {weak.length === 0 && mastery.length > 0 && (
          <span className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 font-medium text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            {t("coachNoWeak")}
          </span>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy || !profile || profile.updatedAt === 0}
          onClick={requestReport}
          className={`rounded-xl px-5 py-2.5 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
            busy
              ? "bg-indigo-400"
              : "bg-zinc-900 hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-300"
          }`}
        >
          {busy ? t("coachReportBusy") : t("coachReportBtn")}
        </button>
        {(!profile || profile.updatedAt === 0) && (
          <p className="text-xs text-zinc-500">{t("coachReportNeedsProfile")}</p>
        )}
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

function profileSummary(profile: LearnerProfile | null, locale: "en" | "zh"): string {
  if (!profile || profile.updatedAt === 0) return "No learner profile set yet.";
  const parts = [
    profile.name ? (locale === "zh" ? `名字：${profile.name}` : `Name: ${profile.name}`) : "",
    profile.instrument ? (locale === "zh" ? `乐器：${profile.instrument}` : `Plays: ${profile.instrument}`) : "",
    locale === "zh" ? `经验：${profile.experience}` : `Experience: ${profile.experience}`,
    profile.goal ? (locale === "zh" ? `目标：${profile.goal}` : `Goal: ${profile.goal}`) : "",
    profile.favoriteGenres.length > 0
      ? `${locale === "zh" ? "喜欢：" : "Likes: "}${profile.favoriteGenres.join(", ")}`
      : "",
    locale === "zh"
      ? `每周大约能练习 ${profile.minutesPerWeek} 分钟。`
      : `Can practice about ${profile.minutesPerWeek} minutes per week.`,
  ];
  return locale === "zh" ? `学习者档案：${parts.filter(Boolean).join("；")}。` : `Learner profile: ${parts.filter(Boolean).join("; ")}.`;
}
