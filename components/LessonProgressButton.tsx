"use client";

import { useSyncExternalStore } from "react";
import { setComplete, progressSubscribe, progressSnapshot, progressServerSnapshot } from "@/lib/progress";
import { useLocale } from "@/lib/locale";

export default function LessonProgressButton({ slug }: { slug: string }) {
  const { t } = useLocale();
  const completed = useSyncExternalStore(progressSubscribe, progressSnapshot, progressServerSnapshot);
  const done = completed.includes(slug);

  return (
    <button
      type="button"
      onClick={() => setComplete(slug, !done)}
      className={`inline-flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-medium transition-colors ${
        done
          ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
          : "border-zinc-300 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
      }`}
    >
      <span
        className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
          done ? "border-emerald-500 bg-emerald-500" : "border-zinc-400"
        }`}
      >
        {done && (
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        )}
      </span>
      {done ? t("lessonCompleted") : t("lessonComplete")}
    </button>
  );
}
