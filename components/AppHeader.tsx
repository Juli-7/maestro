"use client";

import Link from "next/link";
import { useLocale, setLocaleCookie, type Locale } from "@/lib/locale";

export default function AppHeader() {
  const { t, locale } = useLocale();
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-background/80 backdrop-blur dark:border-zinc-800">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
        <Link href="/" className="font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {t("brand")}
        </Link>
        <nav className="flex items-center gap-5 text-sm text-zinc-500">
          <Link href="/#theory" className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100">
            {t("navTheory")}
          </Link>
          <Link href="/#songwriting" className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100">
            {t("navSongwriting")}
          </Link>
          <Link
            href="/studio"
            className="font-medium text-rose-600 transition-colors hover:text-rose-500 dark:text-rose-400"
          >
            {t("navStudio")}
          </Link>
          <div className="ml-2 flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 p-0.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
            {(["en", "zh"] as Locale[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLocaleCookie(l)}
                className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                  locale === l
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                }`}
                title={t("uiLanguage")}
              >
                {l === "en" ? "EN" : "中文"}
              </button>
            ))}
          </div>
        </nav>
      </div>
    </header>
  );
}
