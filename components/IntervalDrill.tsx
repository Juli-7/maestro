"use client";

import { useEffect, useRef, useState } from "react";
import Piano from "@/components/Piano";
import { INTERVALS, DEFAULT_DRILL_SELECTION, type IntervalInfo } from "@/lib/theory";
import { ensureAudio, playMelodicPair, playHarmonicPair, stopAll } from "@/lib/audio";
import { askTutor } from "@/lib/tutor";
import { addMemoryEvent } from "@/lib/memory";
import { useLocale } from "@/lib/locale";
import { intervalName } from "@/lib/i18n";

const DRILL_INTERVALS = INTERVALS.filter((i) => i.semis > 0);
const SESSION_SIZE = 10;

type Mode = "melodic" | "harmonic";

interface Question {
  rootMidi: number;
  interval: IntervalInfo;
  mode: Mode;
}

function randomQuestion(pool: IntervalInfo[], mode: Mode): Question {
  const interval = pool[Math.floor(Math.random() * pool.length)];
  const rootMidi = 60 + Math.floor(Math.random() * 9);
  return { rootMidi, interval, mode };
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function IntervalDrill() {
  const { t, locale } = useLocale();
  const [pool, setPool] = useState<string[]>(DEFAULT_DRILL_SELECTION);
  const [mode, setMode] = useState<Mode>("melodic");
  const [question, setQuestion] = useState<Question>(() =>
    randomQuestion(DRILL_INTERVALS.filter((i) => DEFAULT_DRILL_SELECTION.includes(i.key)), "melodic")
  );
  const [options, setOptions] = useState<IntervalInfo[]>([]);
  const [answered, setAnswered] = useState<boolean>(false);
  const [correctKey, setCorrectKey] = useState<string | null>(null);
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const [position, setPosition] = useState(1);
  const [right, setRight] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [started, setStarted] = useState(false);
  const [intervalStats, setIntervalStats] = useState<Record<string, { total: number; correct: number }>>({});
  const timeoutRef = useRef<number | null>(null);

  const enabledPool = DRILL_INTERVALS.filter((i) => pool.includes(i.key));

  function displayName(info: IntervalInfo): string {
    return intervalName(locale, info.key, info.name);
  }

  function nextQuestion() {
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    const q = randomQuestion(enabledPool, mode);
    setQuestion(q);
    setOptions(shuffle([...enabledPool.filter((i) => i.key !== q.interval.key), q.interval]).slice(0, 4));
    setAnswered(false);
    setCorrectKey(null);
    setPickedKey(null);
    setPosition((p) => p + 1);
  }

  function start() {
    ensureAudio();
    setStarted(true);
    setPosition(1);
    setRight(0);
    setStreak(0);
    setBest(0);
    setIntervalStats({});
    setQuestion(randomQuestion(enabledPool, mode));
    setOptions(shuffle(DRILL_INTERVALS.filter((i) => pool.includes(i.key))).slice(0, 4));
    setAnswered(false);
    setCorrectKey(null);
    setPickedKey(null);
  }

  useEffect(() => {
    if (!started) return;
    if (question.mode === "melodic") {
      playMelodicPair(question.rootMidi, question.rootMidi + question.interval.semis);
    } else {
      playHarmonicPair(question.rootMidi, question.rootMidi + question.interval.semis);
    }
  }, [question, started]);
  useEffect(
    () => () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      stopAll();
    },
    []
  );

  function choose(key: string) {
    if (answered) return;
    setPickedKey(key);
    setAnswered(true);
    const wasRight = key === question.interval.key;
    const intervalKey = question.interval.key;
    setCorrectKey(intervalKey);
    const nextStats = {
      ...intervalStats,
      [intervalKey]: {
        total: (intervalStats[intervalKey]?.total ?? 0) + 1,
        correct: (intervalStats[intervalKey]?.correct ?? 0) + (wasRight ? 1 : 0),
      },
    };
    setIntervalStats(nextStats);
    if (wasRight) {
      const s = streak + 1;
      setStreak(s);
      setBest((b) => Math.max(b, s));
      setRight((r) => r + 1);
    } else {
      setStreak(0);
    }
    if (position >= SESSION_SIZE) {
      addMemoryEvent({
        type: "drill",
        mode,
        right: right + (wasRight ? 1 : 0),
        total: SESSION_SIZE,
        intervals: Object.entries(nextStats).map(([key, s]) => ({ key, correct: s.correct, total: s.total })),
      });
    }
    timeoutRef.current = window.setTimeout(() => {
      if (position >= SESSION_SIZE) {
        setStarted(false);
      } else {
        nextQuestion();
      }
    }, 1500);
  }

  function togglePool(key: string) {
    setPool((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));
    if (started) {
      setStarted(false);
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    }
  }

  const total = position - 1;
  const correctRatio = total > 0 ? Math.round((right / total) * 100) : 0;
  const questionMidis =
    question && started && !answered ? [question.rootMidi, question.rootMidi + question.interval.semis] : [];

  function askPlan() {
    const lines = Object.entries(intervalStats)
      .map(([key, s]) => {
        const info = DRILL_INTERVALS.find((i) => i.key === key);
        return `${info ? `${displayName(info)} (${key})` : key}: ${s.correct}/${s.total} ${locale === "zh" ? "答对" : "correct"}`;
      })
      .join(locale === "zh" ? "；" : "; ");
    if (locale === "zh") {
      askTutor(
        `我刚完成一轮音程练耳，共 ${right}/${total} 答对。各音程结果：${lines}。请给我一个简短具体的练习计划：下一步重点练哪些音程、关掉哪些，以及最弱音程的听辨策略。`
      );
    } else {
      askTutor(
        `I just finished an interval ear-training session and got ${right}/${total} correct. Results per interval — ${lines}. Please build me a short, concrete practice plan: which intervals should I focus on next, which ones should I switch off, and what listening strategy should I use for my weakest ones?`
      );
    }
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{t("drillTitle")}</h3>
        <div className="flex gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800">
          {(["melodic", "harmonic"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-md px-3 py-1 text-sm capitalize transition-colors ${
                mode === m
                  ? "bg-white font-medium text-zinc-900 shadow-sm dark:bg-zinc-600 dark:text-white"
                  : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              }`}
            >
              {m === "melodic" ? t("drillMelodic") : t("drillHarmonic")}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5">
        <Piano compact highlightMidis={questionMidis} lowMidi={52} highMidi={84} />
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {DRILL_INTERVALS.map((i) => {
          const on = pool.includes(i.key);
          return (
            <button
              key={i.key}
              type="button"
              onClick={() => togglePool(i.key)}
              title={displayName(i)}
              className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                on
                  ? "border-sky-600 bg-sky-600 text-white"
                  : "border-zinc-300 text-zinc-500 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-400"
              }`}
            >
              {i.key}
            </button>
          );
        })}
      </div>

      {!started ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          {total > 0 ? (
            <>
              <div className="w-full rounded-xl bg-zinc-50 p-4 text-left dark:bg-zinc-800/40">
                <p className="text-sm text-zinc-600 dark:text-zinc-300">
                  {t("drillLastSession", { r: right, t: total, p: correctRatio, b: best })}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {Object.entries(intervalStats).map(([key, s]) => {
                    const info = DRILL_INTERVALS.find((i) => i.key === key);
                    const rate = s.correct / s.total;
                    const color =
                      rate === 1
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : rate >= 0.5
                          ? "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          : "border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300";
                    return (
                      <span
                        key={key}
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${color}`}
                        title={info ? displayName(info) : key}
                      >
                        {key} {s.correct}/{s.total}
                      </span>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={askPlan}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-500"
              >
                {t("drillPlanBtn")}
              </button>
            </>
          ) : null}
          <button
            type="button"
            onClick={start}
            className="rounded-xl bg-sky-600 px-6 py-3 font-medium text-white shadow-sm transition-colors hover:bg-sky-500"
          >
            {t("drillStart", { n: SESSION_SIZE })}
          </button>
          <p className="max-w-sm text-xs text-zinc-500">{t("drillHint")}</p>
        </div>
      ) : (
        <div>
          <div className="mb-2 flex items-center justify-between text-xs text-zinc-500">
            <span>{t("drillQuestion", { a: position, b: SESSION_SIZE })}</span>
            <span>
              {t("drillStreak", { n: streak })} <span className="text-zinc-300">|</span>{" "}
              {t("drillBest", { n: best })}
            </span>
          </div>
          <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-sky-600 transition-all"
              style={{ width: `${((position - 1) / SESSION_SIZE) * 100}%` }}
            />
          </div>

          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {question.mode === "melodic" ? t("drillSeqPrompt") : t("drillSimPrompt")}
            </p>
            <button
              type="button"
              onClick={() => {
                if (question.mode === "melodic") {
                  playMelodicPair(question.rootMidi, question.rootMidi + question.interval.semis);
                } else {
                  playHarmonicPair(question.rootMidi, question.rootMidi + question.interval.semis);
                }
              }}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {t("drillPlayAgain")}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {options.map((opt) => {
              const isCorrect = answered && opt.key === correctKey;
              const isPicked = opt.key === pickedKey;
              const tone = isCorrect
                ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                : isPicked && !isCorrect
                  ? "border-red-400 bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
                  : "border-zinc-300 hover:border-zinc-400 dark:border-zinc-700 dark:hover:border-zinc-500";
              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={answered}
                  onClick={() => choose(opt.key)}
                  className={`rounded-xl border px-3 py-3 text-sm font-medium transition-colors disabled:cursor-default ${tone}`}
                >
                  {opt.key} <span className="block text-xs font-normal text-zinc-500">{displayName(opt)}</span>
                </button>
              );
            })}
          </div>

          {answered && (
            <p
              className={`mt-4 rounded-lg px-4 py-3 text-sm ${
                pickedKey === correctKey
                  ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                  : "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
              }`}
            >
              {pickedKey === correctKey
                ? t("drillCorrect", {
                    name: displayName(question.interval),
                    n: question.interval.semis,
                    s: question.interval.semis === 1 ? "" : "s",
                  })
                : t("drillWrong", {
                    name: displayName(question.interval),
                    n: question.interval.semis,
                    s: question.interval.semis === 1 ? "" : "s",
                  })}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
