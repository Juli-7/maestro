import Link from "next/link";
import SongStudio from "@/components/SongStudio";
import { getLocale } from "@/lib/locale-server";
import { translate } from "@/lib/i18n";

export async function generateMetadata() {
  const locale = await getLocale();
  return locale === "zh"
    ? {
        title: "歌曲工作室——和 Maestro 一起写歌",
        description: "选择和弦、起草歌词，与 Maestro 共同创作——他生成的旋律与进行可以直接播放。",
      }
    : {
        title: "Song Studio — write with Maestro",
        description:
          "Pick chords, draft lyrics, and co-write songs with Maestro — he can generate melodies and progressions you can play right on the page.",
      };
}

export default async function StudioPage() {
  const locale = await getLocale();
  const t = (key: Parameters<typeof translate>[1], vars?: Record<string, string | number>) =>
    translate(locale, key, vars);

  return (
    <div className="min-h-screen pb-24">
      <main className="mx-auto max-w-5xl px-6 pt-10">
        <nav className="mb-6 flex items-center gap-2 text-sm text-zinc-500">
          <Link href="/" className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100">
            {t("lessonBackHome")}
          </Link>
          <span aria-hidden>›</span>
          <span className="text-rose-600 dark:text-rose-400">{t("studioTitle")}</span>
        </nav>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-4xl">
          {t("studioTitle")}
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-300">
          {locale === "zh"
            ? "Maestro 和你共同创作的工作台。设置和弦进行、写下歌词灵感，请他要副歌、旋律和点评。他给出旋律或进行时，点播放即可立刻听到。"
            : "The sandbox where Maestro writes with you. Set a chord progression, draft a lyric, and ask for hooks, melodies, and feedback. When he suggests a melody or progression, press play to hear it instantly."}
        </p>
        <div className="mt-8">
          <SongStudio />
        </div>
        <div className="mt-8 rounded-2xl border border-zinc-200 bg-zinc-50 p-5 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          <p>
            {locale === "zh"
              ? "小提示：旋律与进行会以可点“播放”的卡片出现在对话中——生成内容在展示前都经过 C 大调和弦范围的校验，保证听到即所得。"
              : "Tip: melodies and progressions arrive in the chat with a Play button — generated music is checked against the C-major palette before it's shown, so what you hear is what the studio intends."}
          </p>
        </div>
      </main>
    </div>
  );
}
