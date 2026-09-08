import Link from "next/link";
import { TrackSection } from "@/components/LessonCard";
import { lessonsInTrack, trackDef } from "@/lib/course";
import CoachPanel from "@/components/CoachPanel";
import { getLocale } from "@/lib/locale-server";
import { translate } from "@/lib/i18n";

export default async function Home() {
  const locale = await getLocale();
  const t = (key: Parameters<typeof translate>[1], vars?: Record<string, string | number>) =>
    translate(locale, key, vars);

  return (
    <div className="min-h-screen">
      <main className="mx-auto max-w-5xl px-6 pb-24">
        <section className="pt-20 pb-16 text-center sm:pt-28">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-500 dark:text-indigo-400">
            {t("heroEyebrow")}
          </p>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight text-zinc-900 sm:text-6xl dark:text-zinc-50">
            {t("heroTitle")}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-300">
            {t("heroSubtitle")}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-sm">
            <a
              href="#theory"
              className="rounded-xl bg-zinc-900 px-6 py-3 font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              {t("heroStartTheory")}
            </a>
            <a
              href="#songwriting"
              className="rounded-xl border border-zinc-300 px-6 py-3 font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {t("heroJumpSongwriting")}
            </a>
          </div>
        </section>

        <div className="mt-4">
          <CoachPanel />
        </div>

        <section className="mt-20 space-y-20">
          {(["theory", "songwriting"] as const).map((trackId) => {
            const track = trackDef(trackId, locale);
            return (
              <TrackSection
                key={trackId}
                id={trackId}
                title={track.title}
                tagline={track.tagline}
                lessons={lessonsInTrack(trackId, locale)}
                accent={track.accent}
                locale={locale}
              />
            );
          })}
        </section>

        <section className="mt-24 rounded-3xl border border-indigo-200 bg-indigo-50 p-8 text-center dark:border-indigo-900 dark:bg-indigo-950/40">
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {locale === "zh" ? "每一课最后都许下同一个承诺" : "Every lesson ends with the same promise"}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl leading-7 text-zinc-600 dark:text-zinc-300">
            {locale === "zh"
              ? "乐理靠听才会记住，创作靠动手才会进步。玩转钢琴、坚持训练、随时问 Maestro——完成后标记“已完成”，继续下一课。"
              : "Theory sticks when you hear it, and writing sticks when you do it. Play with the piano, run the drills, and ask Maestro anything — then mark the lesson complete and move on."}
          </p>
          <Link
            href="/lessons/intervals"
            className="mt-6 inline-block rounded-xl bg-indigo-600 px-6 py-3 font-medium text-white transition-colors hover:bg-indigo-500"
          >
            {locale === "zh" ? "开始第 1 课：音程" : "Begin Lesson 1: Intervals"}
          </Link>
        </section>
      </main>
    </div>
  );
}
