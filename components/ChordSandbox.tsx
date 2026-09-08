"use client";

import { useEffect, useRef, useState } from "react";
import { C_KEY_CHORDS, C7_CHORD, PROGRESSION_GROUPS, type MappedChord, type ProgressionPreset } from "@/lib/theory";
import { ensureAudio, stopAll, playChord, playProgression, audioTimeNow } from "@/lib/audio";
import { askTutor, onSandboxLoad } from "@/lib/tutor";
import { useLocale } from "@/lib/locale";
import { DEGREE_NAMES_ZH, ZH_PRESET_GROUPS, ZH_PRESET_META } from "@/lib/i18n";

const MAX_BARS = 8;
const ALL_CHORDS: MappedChord[] = [...C_KEY_CHORDS, C7_CHORD];

export default function ChordSandbox() {
  const { t, locale } = useLocale();
  const [sequence, setSequence] = useState<MappedChord[]>([]);
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const [flashIndex, setFlashIndex] = useState<number | null>(null);
  const uiTimerRef = useRef<number | null>(null);
  const runIdRef = useRef(0);

  useEffect(
    () => () => {
      if (uiTimerRef.current) window.clearInterval(uiTimerRef.current);
      stopAll();
    },
    []
  );

  useEffect(() => {
    return onSandboxLoad((labels) => {
      const chords = labels
        .map((label) => ALL_CHORDS.find((c) => c.label === label))
        .filter((c): c is MappedChord => c !== undefined)
        .slice(0, MAX_BARS);
      if (chords.length === 0) return;
      runIdRef.current += 1;
      if (uiTimerRef.current) {
        window.clearInterval(uiTimerRef.current);
        uiTimerRef.current = null;
      }
      setPlayingIndex(null);
      setFlashIndex(chords.length - 1);
      setSequence(chords);
      window.setTimeout(() => setFlashIndex(null), 600);
    });
  }, []);

  function stopPlayback() {
    runIdRef.current += 1;
    if (uiTimerRef.current) {
      window.clearInterval(uiTimerRef.current);
      uiTimerRef.current = null;
    }
    setPlayingIndex(null);
    stopAll();
  }

  function handlePlay() {
    ensureAudio();
    if (sequence.length === 0) return;
    runIdRef.current += 1;
    const runId = runIdRef.current;
    if (uiTimerRef.current) {
      window.clearInterval(uiTimerRef.current);
      uiTimerRef.current = null;
    }
    const info = playProgression(sequence.map((c) => c.midis));
    if (!info) return;
    const totalDur = sequence.length * info.barDur;
    setPlayingIndex(0);
    uiTimerRef.current = window.setInterval(() => {
      if (runIdRef.current !== runId) return;
      const elapsed = audioTimeNow() - info.start;
      if (elapsed >= totalDur - 0.05) {
        if (uiTimerRef.current) window.clearInterval(uiTimerRef.current);
        uiTimerRef.current = null;
        setPlayingIndex(null);
        return;
      }
      const idx = Math.min(Math.floor(elapsed / info.barDur), sequence.length - 1);
      setPlayingIndex(idx);
    }, 100);
  }

  function addChord(chord: MappedChord) {
    ensureAudio();
    if (sequence.length >= MAX_BARS) return;
    stopPlayback();
    playChord(chord.midis);
    setFlashIndex(sequence.length);
    setSequence((s) => [...s, chord]);
    window.setTimeout(() => setFlashIndex(null), 350);
  }

  function loadPreset(preset: ProgressionPreset) {
    const chords = preset.labels.map((label) => ALL_CHORDS.find((c) => c.label === label)!);
    stopPlayback();
    setSequence(chords);
  }

  function playPreset(preset: ProgressionPreset) {
    loadPreset(preset);
    ensureAudio();
    playProgression(preset.midis);
  }

  function presetName(preset: ProgressionPreset) {
    return locale === "zh" ? (ZH_PRESET_META[preset.name]?.name ?? preset.name) : preset.name;
  }

  function presetMood(preset: ProgressionPreset) {
    return locale === "zh" ? (ZH_PRESET_META[preset.name]?.mood ?? preset.mood) : preset.mood;
  }

  function explainPreset(preset: ProgressionPreset) {
    if (locale === "zh") {
      const zh = ZH_PRESET_META[preset.name];
      askTutor(
        `我载入了「${zh?.name ?? preset.name}」进行——${preset.labels.join(" – ")}（${preset.roman}）。它的情绪被描述为「${zh?.mood ?? preset.mood}」。请用初学者听得懂的语言讲解：这个和弦序列具体如何营造出这种感觉？每个和弦的“职能”是什么，哪些共同的音和倾向拉着音乐往前走，紧张感最终在哪里解决？`
      );
    } else {
      askTutor(
        `I loaded the "${preset.name}" progression — ${preset.labels.join(" – ")} (${preset.roman}). Its mood is described as "${preset.mood}". Explain in beginner-friendly terms how this exact sequence creates that feeling: what "job" each chord does, which shared notes or movements pull us along, and where the tension resolves.`
      );
    }
  }

  function roleName(chord: MappedChord) {
    if (!chord.degreeName) return "";
    return locale === "zh" ? (DEGREE_NAMES_ZH[chord.degreeName] ?? chord.degreeName) : chord.degreeName;
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{t("sandboxTitle")}</h3>
        <span className="text-xs text-zinc-500">{t("sandboxKeyOfC", { a: sequence.length, b: MAX_BARS })}</span>
      </div>

      <div className="mb-5 grid grid-cols-4 gap-2 sm:grid-cols-8">
        {ALL_CHORDS.map((chord) => (
          <button
            key={chord.label}
            type="button"
            onClick={() => addChord(chord)}
            title={roleName(chord)}
            className="group rounded-xl border border-zinc-300 px-1 py-3 text-center transition-all hover:-translate-y-0.5 hover:border-rose-400 hover:shadow-sm dark:border-zinc-700 dark:hover:border-rose-500"
          >
            <span className="block text-base font-semibold text-zinc-900 dark:text-zinc-100">{chord.label}</span>
            <span className="mt-0.5 block text-[11px] font-medium text-zinc-500 group-hover:text-rose-500">
              {chord.roman}
            </span>
            <span className="block text-[10px] leading-tight text-zinc-400">{roleName(chord)}</span>
          </button>
        ))}
      </div>

      <div className="mb-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-400">{t("sandboxTapHint")}</p>
        {sequence.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-300 px-4 py-6 text-center text-sm text-zinc-400 dark:border-zinc-700">
            {t("sandboxEmpty")}
          </div>
        ) : (
          <div className="flex min-h-[3rem] flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-800/40">
            {sequence.map((chord, i) => {
              const playing = playingIndex === i;
              const flashing = flashIndex === i;
              return (
                <span
                  key={`${chord.label}-${i}`}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors ${
                    playing
                      ? "border-rose-500 bg-rose-500 text-white"
                      : flashing
                        ? "border-rose-300 bg-rose-100 text-rose-700 dark:border-rose-700 dark:bg-rose-900/40 dark:text-rose-300"
                        : "border-zinc-300 bg-white text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                  }`}
                >
                  {chord.label}
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handlePlay}
          disabled={sequence.length === 0}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {t("sandboxPlay")}
        </button>
        <button
          type="button"
          onClick={() => {
            stopPlayback();
            setSequence((s) => s.slice(0, -1));
          }}
          disabled={sequence.length === 0}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          {t("sandboxUndo")}
        </button>
        <button
          type="button"
          onClick={() => {
            stopPlayback();
            setSequence([]);
          }}
          disabled={sequence.length === 0}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          {t("sandboxClear")}
        </button>
        {sequence.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const names = sequence.map((c) => c.label).join(" – ");
              if (locale === "zh") {
                askTutor(
                  `我在 C 大调里搭了一个和弦进行：${names}。它带来什么情绪？怎么改进会更好？请用中文回答。`
                );
              } else {
                askTutor(
                  `I built a chord progression in C major: ${names}. What mood does it create and how can I improve it?`
                );
              }
            }}
            className="ml-auto rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-500"
          >
            {t("sandboxAskMaestro")}
          </button>
        )}
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-400">{t("sandboxSamples")}</p>
        <div className="space-y-4">
          {PROGRESSION_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                {locale === "zh" ? (ZH_PRESET_GROUPS[group.label] ?? group.label) : group.label}
              </p>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {group.presets.map((preset) => {
                  const zh = locale === "zh" ? ZH_PRESET_META[preset.name] : undefined;
                  return (
                    <div
                      key={preset.name}
                      className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-800/40"
                    >
                      <button
                        type="button"
                        onClick={() => loadPreset(preset)}
                        title={zh?.description ?? preset.description}
                        className="min-w-0 flex-1 text-left"
                      >
                        <span className="block truncate text-sm font-semibold text-zinc-800 hover:text-rose-600 dark:text-zinc-100 dark:hover:text-rose-400">
                          {presetName(preset)}
                        </span>
                        <span className="block truncate text-[11px] text-zinc-500">
                          {preset.roman} · {presetMood(preset)}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => playPreset(preset)}
                        aria-label={`${t("sandboxPlayShort")} ${presetName(preset)}`}
                        title={t("sandboxPlayShort")}
                        className="shrink-0 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-white dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
                      >
                        {t("sandboxPlayShort")}
                      </button>
                      <button
                        type="button"
                        onClick={() => explainPreset(preset)}
                        aria-label={`${t("sandboxExplain")} ${presetName(preset)}`}
                        title={t("sandboxExplain")}
                        className="shrink-0 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950"
                      >
                        {t("sandboxExplain")}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
