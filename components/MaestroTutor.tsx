"use client";

import { useEffect, useRef, useState } from "react";
import { onTutorRequest, requestSandboxLoad } from "@/lib/tutor";
import type { LessonMeta } from "@/lib/course";
import { parseStructuredReply } from "@/lib/reply";
import { ProgressionCard, MelodyCard } from "@/components/MusicCards";
import { profileSnapshot, profileSummaryText } from "@/lib/profile";
import { memorySummaryText } from "@/lib/memory";

import { useLocale } from "@/lib/locale";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface TutorPanelProps {
  meta: LessonMeta;
}

export default function MaestroTutor({ meta }: TutorPanelProps) {
  const { t, locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, draft, busy, open]);

  useEffect(() => {
    return onTutorRequest((prompt) => {
      setOpen(true);
      void send(prompt);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    const history: Message[] = messages.slice(-10);
    setMessages((m) => [...m, { role: "user", content: trimmed }]);
    setInput("");
    setBusy(true);
    setDraft("");
    setError(null);
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lesson: meta.slug,
          message: trimmed,
          history,
          locale,
          profileText: profileSummaryText(profileSnapshot()),
          memoryText: memorySummaryText(),
        }),
      });
      if (!res.ok || !res.body) {
        let detail =
          locale === "zh" ? `请求失败（${res.status}）` : `Request failed (${res.status})`;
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
      if (final.length === 0) {
        final = locale === "zh" ? "（Maestro 返回了空答案——请再试一次。）" : "(Maestro returned an empty answer — try again.)";
      }
      setMessages((m) => [...m, { role: "assistant", content: final }]);
      setDraft("");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Network error";
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content:
            locale === "zh" ? `出错了：${msg}` : `Something went wrong: ${msg}`,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-4 right-4 z-40 rounded-full bg-indigo-600 px-5 py-3 text-sm font-medium text-white shadow-lg shadow-indigo-600/25 transition-all hover:-translate-y-0.5 hover:bg-indigo-500"
        >
          {t("tutorOpen")}
        </button>
      )}

      {open && (
        <div className="fixed bottom-4 right-4 z-50 flex h-[min(72vh,36rem)] w-[min(92vw,24rem)] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
          <div className="flex items-center gap-3 border-b border-zinc-200 bg-indigo-600 px-4 py-3 text-white dark:border-zinc-700">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-sm font-bold">
              M
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-tight">Maestro</p>
              <p className="truncate text-xs text-indigo-100">{t("tutorTutoring", { title: meta.title })}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close tutor"
              className="rounded-lg p-1.5 text-indigo-100 transition-colors hover:bg-white/15 hover:text-white"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 && !busy && (
              <div className="rounded-xl bg-indigo-50 p-4 text-sm leading-6 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-100">
                <p className="font-medium">{t("tutorGreet")}</p>
                <p className="mt-1 text-indigo-800/80 dark:text-indigo-200/80">{t("tutorIntro")}</p>
              </div>
            )}
            {messages.map((m, i) => {
              if (m.role === "user") {
                return (
                  <div
                    key={i}
                    className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-indigo-600 px-4 py-2.5 text-sm leading-6 text-white"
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
                      <ProgressionCard
                        payload={parsed.payload}
                        onUse={
                          meta.track === "songwriting"
                            ? (chords) => requestSandboxLoad(chords)
                            : undefined
                        }
                      />
                    </div>
                  )}
                  {parsed.payload?.kind === "melody" && (
                    <div className="mr-auto max-w-[92%]">
                      <MelodyCard payload={parsed.payload} />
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
                <span className="sr-only">Maestro is thinking</span>
              </div>
            )}
            {error && <p className="text-xs text-red-500">{error}</p>}
            <div ref={endRef} />
          </div>

          {meta.prompts.length > 0 && messages.length < 2 && (
            <div className="border-t border-zinc-200 p-3 dark:border-zinc-700">
              <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-zinc-400">
                {t("tutorTryAsking")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {meta.prompts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    disabled={busy}
                    onClick={() => void send(p)}
                    className="rounded-full border border-indigo-200 px-3 py-1.5 text-xs text-indigo-700 transition-colors hover:bg-indigo-50 disabled:opacity-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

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
              placeholder={t("tutorPlaceholder")}
              className="min-w-0 flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
            <button
              type="submit"
              disabled={busy || input.trim().length === 0}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-40"
            >
              {t("tutorSend")}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
