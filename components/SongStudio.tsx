"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { C_KEY_CHORDS, C7_CHORD, chordByLabel, noteNameToMidi } from "@/lib/theory";
import { playProgression, playMelody, stopAll } from "@/lib/audio";
import { parseStructuredReply } from "@/lib/reply";
import { ProgressionCard, MelodyCard, PlaylistCard } from "@/components/MusicCards";
import MusicNotation from "@/components/MusicNotation";
import {
  melodiesSubscribe,
  melodiesSnapshot,
  melodiesServerSnapshot,
  removeMelody,
  renameMelody,
} from "@/lib/savedMelodies";
import { profileSnapshot, profileSummaryText } from "@/lib/profile";
import {
  addMemoryEvent,
  memorySnapshot,
  memorySubscribe,
  memoryServerSnapshot,
  memorySummaryText,
} from "@/lib/memory";
import { useLocale } from "@/lib/locale";

const ALL_CHORDS = [...C_KEY_CHORDS, C7_CHORD];
const MAX_CHORDS = 6;

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function SongStudio() {
  const { t, locale } = useLocale();
  const [chords, setChords] = useState<string[]>(["C", "G", "Am", "F"]);
  const [lyrics, setLyrics] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [openNotation, setOpenNotation] = useState<string | null>(null);
  const [songInput, setSongInput] = useState("");
  const [songList, setSongList] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const chatWrapRef = useRef<HTMLDivElement>(null);
  const notebook = useSyncExternalStore(melodiesSubscribe, melodiesSnapshot, melodiesServerSnapshot);
  const memory = useSyncExternalStore(memorySubscribe, memorySnapshot, memoryServerSnapshot);
  const assignmentsCreated = memory.filter((e) => e.type === "assignment" && e.kind === "created").length;
  const assignmentsDone = memory.filter((e) => e.type === "assignment" && e.kind === "done").length;

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const apply = () => {
      const wrap = chatWrapRef.current;
      const left = leftColRef.current;
      if (!wrap || !left) return;
      if (mq.matches) {
        wrap.style.height = `${Math.max(left.offsetHeight, 320)}px`;
      } else {
        wrap.style.height = "";
      }
    };
    apply();
    const ro = new ResizeObserver(apply);
    if (leftColRef.current) ro.observe(leftColRef.current);
    mq.addEventListener("change", apply);
    window.addEventListener("resize", apply);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", apply);
      window.removeEventListener("resize", apply);
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, draft, busy]);

  const zh = locale === "zh";
  const QUICK_ACTIONS = zh
    ? [
        { label: "写一句主歌开头", prompt: "根据我的进行和情绪，写一句抓耳的开头。" },
        { label: "作一段旋律", prompt: "在我的进行上作一段 4 小节、容易哼唱的旋律。" },
        { label: "点评我的歌词", prompt: "点评我下面写的歌词，并给出具体修改建议。" },
        { label: "给个歌名", prompt: "根据我的歌词与进行，给出 3 个歌名建议。" },
      ]
    : [
        { label: "Write a hook line", prompt: "Write a strong opening hook line that fits my progression and mood." },
        { label: "Compose a melody", prompt: "Compose a simple 4-bar melody over my progression that I could hum." },
        { label: "Critique my lyrics", prompt: "Critique the lyrics I wrote below and suggest specific improvements." },
        { label: "Suggest a title", prompt: "Suggest 3 song titles based on my lyrics and progression." },
      ];

  async function send(text: string, feature: "studio" | "assignment" | "curriculum" = "studio") {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    const history = messages.slice(-10);
    setMessages((m) => [...m, { role: "user", content: trimmed }]);
    setInput("");
    setBusy(true);
    setDraft("");
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lesson: "studio",
          feature,
          message: trimmed,
          history,
          chords,
          lyrics,
          locale,
          profileText: profileSummaryText(profileSnapshot()),
          memoryText: memorySummaryText(),
        }),
      });
      if (!res.ok || !res.body) {
        let detail = zh ? `请求失败（${res.status}）` : `Request failed (${res.status})`;
        try {
          const data = (await res.json()) as { error?: string };
          if (data.error) detail = data.error;
        } catch {
          // non-json body
        }
        setMessages((m) => [...m, { role: "assistant", content: detail }]);
        setBusy(false);
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let final = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n");
        buffer = parts.pop() ?? "";
        for (const part of parts) {
          if (part.length === 0) continue;
          final += part;
          setDraft(final);
        }
      }
      if (buffer.trim().length > 0) final += buffer;
      if (final.length === 0) final = zh ? "（Maestro 返回了空答案——请再试一次。）" : "(Maestro returned an empty answer — try again.)";
      setMessages((m) => [...m, { role: "assistant", content: final }]);
      setDraft("");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "network error";
      setMessages((m) => [...m, { role: "assistant", content: zh ? `出错了：${msg}` : `Something went wrong: ${msg}` }]);
    } finally {
      setBusy(false);
    }
  }

  function toggleChord(label: string) {
    setChords((c) =>
      c.includes(label) ? c.filter((x) => x !== label) : c.length >= MAX_CHORDS ? c : [...c, label]
    );
  }

  function playCurrentChords() {
    const midis = chords
      .map((label) => chordByLabel(label)?.midis ?? null)
      .filter((m): m is number[] => m !== null);
    if (midis.length > 0) playProgression(midis);
  }

  function newSongOfWeek() {
    addMemoryEvent({ type: "assignment", kind: "created" });
    void send(
      zh
        ? `请为我设计本周的“歌曲任务”。难度和风格请参考我的档案与学习记录，并以我当前的进行（${chords.join(
            " – "
          )}）为基础。给出具体任务：副歌或歌词目标、旋律要求，以及 3-4 条自查清单。`
        : `Design my personalized song of the week for this week. Base the difficulty and style on my profile and learning history, and work with my current progression (${chords.join(
            " – "
          )}). Give me a concrete assignment: hook or lyric goal, melody constraint, and a 3-4 item self-check list.`,
      "assignment"
    );
  }

  function finishAssignment() {
    addMemoryEvent({ type: "assignment", kind: "done" });
    void send(
      zh
        ? `我完成了本周歌曲任务。我的进行是 ${chords.join(" – ")}${lyrics.trim() ? `，歌词如下："""${lyrics}"""` : "（还没有写下歌词）"}。请按教练打分方式点评：哪些做得好、要改哪里、下一步具体改一个什么。`
        : `I finished this week's song assignment. My progression was ${chords.join(
            " – "
          )}${lyrics.trim() ? ` and here are my lyrics: """${lyrics}"""` : " (I did not write down lyrics yet)"}. Coach me with rubric-style feedback: what worked, what to fix, and one concrete next edit.`,
      "studio"
    );
  }

  function analyzeSong() {
    const title = songInput.trim();
    if (!title) return;
    setSongInput("");
    void send(
      zh
        ? `把「${title}」当作学习练习来分析：它的调性/曲式/和声手法，对应到我学的 C 大调罗马数字概念（I – V – vi – IV 等），以及里面用到了哪些课程知识点。不要复述歌词——只讲结构与手法。`
        : `Analyze "${title}" as a learning exercise for a beginner: what key/form/harmonic moves does it use, mapped to the C-major roman-numeral ideas I'm learning (I – V – vi – IV etc.), and which of my course concepts appear in it. Do not reproduce any lyrics — describe structure and technique only.`,
      "studio"
    );
  }

  function buildSongLadder() {
    const lines = songList
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    void send(
      zh
        ? `下面是我喜欢并想用来学乐理的歌：\n${lines.join(
            "\n"
          )}\n\n请把它们按乐理难度从易到难排成一个学习阶梯（用你的五个难度等级），并把排序结果放进 JSON 块，让我能渲染成卡片。`
        : `Here are songs I love and want to learn music theory from:\n${lines.join(
            "\n"
          )}\n\nArrange them as a learning ladder from easiest to hardest theory, using your five difficulty tiers. Return the ordered playlist in your JSON block so it renders as a card.`,
      "curriculum"
    );
  }

  function askSongDeepDive(title: string, artist?: string) {
    void send(
      zh
        ? `深入拆解「${title}${artist ? `（${artist}）` : ""}」作为学习素材：它教你哪些课程概念？第一次听该注意什么？最容易卡住的一个难点是什么？只讲结构，绝不复述歌词。`
        : `Deep-dive "${title}"${artist ? ` by ${artist}` : ""} as a study exercise: which course concepts does it teach, what should I listen for first, and what is the one barrier I should expect? Keep it structure-only — never reproduce lyrics.`,
      "studio"
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{t("studioTitle")}</h2>
        <p className="mt-0.5 text-sm text-zinc-500">{t("studioDesc")}</p>
      </div>

      <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div ref={leftColRef} className="space-y-5">
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-400">
              {t("studioYourProg", { a: chords.length, b: MAX_CHORDS })}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {ALL_CHORDS.map((chord) => {
                const on = chords.includes(chord.label);
                return (
                  <button
                    key={chord.label}
                    type="button"
                    onClick={() => toggleChord(chord.label)}
                    className={`rounded-lg border px-1 py-2 text-center transition-colors ${
                      on
                        ? "border-rose-500 bg-rose-500 text-white"
                        : "border-zinc-300 text-zinc-700 hover:border-rose-300 dark:border-zinc-700 dark:text-zinc-200"
                    }`}
                  >
                    <span className="block text-sm font-semibold">{chord.label}</span>
                    <span className={`block text-[10px] ${on ? "text-rose-100" : "text-zinc-400"}`}>
                      {chord.roman}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 min-h-[1.25rem] text-sm font-medium text-zinc-700 dark:text-zinc-200">
              {chords.length > 0 ? chords.join("  –  ") : t("studioChordsEmpty")}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={playCurrentChords}
                disabled={chords.length < 2}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-300"
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M8 5v14l11-7z" />
                </svg>
                {t("studioPlayChords")}
              </button>
              <button
                type="button"
                onClick={stopAll}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                {t("studioStop")}
              </button>
              <span className="ml-auto text-xs text-zinc-400">C – G – Am – F</span>
            </div>
          </div>

          <div>
            <label
              htmlFor="lyrics"
              className="mb-2 block text-xs font-medium uppercase tracking-wide text-zinc-400"
            >
              {t("studioLyrics")}
            </label>
            <textarea
              id="lyrics"
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              rows={5}
              placeholder={zh ? "例如：星期天的早晨，洒了一地咖啡……" : "e.g. Sunday morning, coffee on the floor…"}
              className="w-full resize-y rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-rose-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
            <p className="mt-1 text-xs text-zinc-400">{t("studioLyricsNote")}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {QUICK_ACTIONS.map((a) => (
              <button
                key={a.label}
                type="button"
                disabled={busy}
                onClick={() => void send(a.prompt)}
                className="rounded-full border border-zinc-300 px-3 py-1.5 text-xs text-zinc-600 transition-colors hover:border-rose-400 hover:text-rose-600 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-rose-500 dark:hover:text-rose-400"
              >
                {a.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 dark:border-indigo-900 dark:bg-indigo-950/30">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-indigo-500 dark:text-indigo-400">
              {t("studioCoachTools")}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={newSongOfWeek}
                className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-50"
              >
                {t("studioNewAssignment")}
              </button>
              <button
                type="button"
                disabled={busy || assignmentsCreated === 0 || assignmentsDone >= assignmentsCreated}
                onClick={finishAssignment}
                className="rounded-lg border border-indigo-300 px-3 py-2 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950"
              >
                {t("studioDoneFeedback")}
              </button>
              <span className="inline-flex items-center rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-medium text-indigo-700 dark:border-indigo-800 dark:bg-zinc-900 dark:text-indigo-300">
                {t("studioCountDone", { a: assignmentsDone, b: assignmentsCreated })}
              </span>
            </div>
            <p className="mt-2 text-xs leading-5 text-indigo-800/80 dark:text-indigo-200/80">
              {t("studioCoachNote")}
            </p>
          </div>

          <div>
            <label
              htmlFor="song-analysis"
              className="mb-2 block text-xs font-medium uppercase tracking-wide text-zinc-400"
            >
              {t("studioAnalyzeSong")}
            </label>
            <div className="flex gap-2">
              <input
                id="song-analysis"
                value={songInput}
                onChange={(e) => setSongInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") analyzeSong();
                }}
                placeholder={zh ? "例如：Someone Like You — Adele" : "e.g. Someone Like You — Adele"}
                className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
              <button
                type="button"
                disabled={busy || songInput.trim().length === 0}
                onClick={analyzeSong}
                className="rounded-lg border border-indigo-300 px-3 py-2 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100 disabled:opacity-40 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950"
              >
                {t("studioAnalyze")}
              </button>
            </div>
            <p className="mt-1 text-xs text-zinc-400">{t("studioAnalyzeHint")}</p>
          </div>

          <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-3 dark:border-teal-900 dark:bg-teal-950/30">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-teal-600 dark:text-teal-400">
              {t("studioLadderTitle")}
            </p>
            <p className="mb-2 text-xs leading-5 text-zinc-600 dark:text-zinc-300">{t("studioLadderHint")}</p>
            <textarea
              value={songList}
              onChange={(e) => setSongList(e.target.value)}
              rows={4}
              placeholder={"Someone Like You — Adele\nHappy — Pharrell\nBohemian Rhapsody — Queen"}
              className="w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-teal-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
            <button
              type="button"
              disabled={busy || songList.trim().length === 0}
              onClick={buildSongLadder}
              className="mt-2 rounded-lg bg-teal-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-500 disabled:opacity-40"
            >
              {t("studioArrange")}
            </button>
          </div>
        </div>

        <div
          ref={chatWrapRef}
          className="flex h-[26rem] flex-col overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 sm:h-[30rem] lg:h-auto"
        >
          <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 && !busy && (
              <div className="rounded-xl bg-rose-50 p-4 text-sm leading-6 text-rose-900 dark:bg-rose-950/50 dark:text-rose-100">
                <p className="font-medium">{t("studioChatGreet")}</p>
                <p className="mt-1 text-rose-800/80 dark:text-rose-200/80">{t("studioChatIntro")}</p>
              </div>
            )}
            {messages.map((m, i) => {
              if (m.role === "user") {
                return (
                  <div
                    key={i}
                    className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-rose-600 px-4 py-2.5 text-sm leading-6 text-white"
                  >
                    {m.content}
                  </div>
                );
              }
              const parsed = parseStructuredReply(m.content);
              return (
                <div key={i} className="space-y-2">
                  {parsed.text.length > 0 && (
                    <div className="mr-auto max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-md border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm leading-6 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
                      {parsed.text}
                    </div>
                  )}
                  {parsed.payload?.kind === "progression" && (
                    <div className="mr-auto max-w-[92%]">
                      <ProgressionCard payload={parsed.payload} onUse={setChords} />
                    </div>
                  )}
                  {parsed.payload?.kind === "melody" && (
                    <div className="mr-auto max-w-[92%]">
                      <MelodyCard payload={parsed.payload} />
                    </div>
                  )}
                  {parsed.payload?.kind === "playlist" && (
                    <div className="mr-auto max-w-[92%]">
                      <PlaylistCard payload={parsed.payload} onAskSong={askSongDeepDive} />
                    </div>
                  )}
                </div>
              );
            })}
            {busy && (
              <div className="mr-auto max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-md border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm leading-6 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
                {draft}
                {draft.length === 0 && (
                  <span className="inline-flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:120ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:240ms]" />
                  </span>
                )}
              </div>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
            className="flex gap-2 border-t border-zinc-200 p-3 dark:border-zinc-700"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("studioPlaceholder")}
              className="min-w-0 flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-rose-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
            <button
              type="submit"
              disabled={busy || input.trim().length === 0}
              className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-500 disabled:opacity-40"
            >
              {t("studioSend")}
            </button>
          </form>
        </div>
      </div>

      <div className="border-t border-zinc-200 p-5 dark:border-zinc-800">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{t("studioNotebook")}</h3>
            <p className="text-xs text-zinc-500">{t("studioNotebookHint")}</p>
          </div>
          <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            {notebook.length}
          </span>
        </div>

        {notebook.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-6 text-center text-sm text-zinc-400 dark:border-zinc-700">
            {t("studioNotebookEmpty")}
          </p>
        ) : (
          <ul className="space-y-3">
            {notebook.map((item) => {
              const playable = item.notes
                .map((n) => ({ midi: noteNameToMidi(n.name), beats: n.beats }))
                .filter((x): x is { midi: number; beats: number } => x.midi !== null);
              const notationOpen = openNotation === item.id;
              const totalBeats = item.notes.reduce((sum, n) => sum + n.beats, 0);
              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3 dark:border-zinc-800 dark:bg-zinc-800/30"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={item.name}
                      onChange={(e) => renameMelody(item.id, e.target.value)}
                      aria-label="Melody name"
                      className="w-44 min-w-0 rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-medium text-zinc-900 outline-none transition-colors hover:border-zinc-300 focus:border-rose-400 focus:bg-white dark:text-zinc-100 dark:focus:bg-zinc-900"
                    />
                    <span className="text-xs text-zinc-400">
                      {t("studioNotesBeats", {
                        n: item.notes.length,
                        b: totalBeats,
                        d: new Date(item.createdAt).toLocaleDateString(zh ? "zh-CN" : "en-US"),
                      })}
                    </span>
                    <span className="ml-auto flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => playMelody(playable)}
                        className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-300"
                      >
                        {t("studioPlay")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setOpenNotation(notationOpen ? null : item.id)}
                        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-white dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      >
                        {notationOpen ? t("cardHideNotation") : t("cardShowNotation")}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeMelody(item.id)}
                        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 dark:border-zinc-700 dark:text-red-400 dark:hover:bg-red-950"
                      >
                        {t("studioDelete")}
                      </button>
                    </span>
                  </div>
                  {notationOpen && (
                    <div className="mt-3 rounded-lg bg-white p-2">
                      <MusicNotation notes={item.notes} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
