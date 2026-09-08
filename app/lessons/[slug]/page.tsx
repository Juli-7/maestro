import Link from "next/link";
import { notFound } from "next/navigation";
import type { MDXComponents } from "mdx/types";

import { lessonDef, trackDef, neighbors, allSlugs } from "@/lib/course";
import { getLocale } from "@/lib/locale-server";
import { translate } from "@/lib/i18n";
import MaestroTutor from "@/components/MaestroTutor";
import LessonProgressButton from "@/components/LessonProgressButton";

const mdxComponents: MDXComponents = {
  h1: ({ children }) => (
    <h2 className="mb-4 mt-10 text-2xl font-bold tracking-tight text-zinc-900 first:mt-0 dark:text-zinc-100">
      {children}
    </h2>
  ),
  h2: ({ children }) => (
    <h2 className="mb-3 mt-10 text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-2 mt-8 text-lg font-semibold text-zinc-900 dark:text-zinc-100">{children}</h3>
  ),
  p: ({ children }) => <p className="mb-4 leading-7 text-zinc-700 dark:text-zinc-300">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold text-zinc-900 dark:text-zinc-100">{children}</strong>,
  ul: ({ children }) => <ul className="mb-4 list-disc space-y-1.5 pl-6 text-zinc-700 dark:text-zinc-300">{children}</ul>,
  ol: ({ children }) => (
    <ol className="mb-4 list-decimal space-y-1.5 pl-6 text-zinc-700 dark:text-zinc-300">{children}</ol>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mb-4 rounded-r-xl border-l-4 border-indigo-400 bg-indigo-50 px-4 py-3 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-100">
      {children}
    </blockquote>
  ),
  table: ({ children }) => (
    <div className="mb-4 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
      <table className="w-full min-w-[28rem] text-left text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-800/60">{children}</thead>
  ),
  th: ({ children }) => (
    <th className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-zinc-500">{children}</th>
  ),
  td: ({ children }) => <td className="border-b border-zinc-100 px-4 py-2.5 dark:border-zinc-800">{children}</td>,
};

interface LessonPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return allSlugs().map((slug) => ({ slug }));
}

export default async function LessonPage({ params }: LessonPageProps) {
  const { slug } = await params;
  const locale = await getLocale();
  const def = lessonDef(slug, locale);
  if (!def) notFound();
  const { meta, Content } = def;
  const track = trackDef(meta.track, locale);
  const { prev, next } = neighbors(slug, locale);
  const t = (key: Parameters<typeof translate>[1], vars?: Record<string, string | number>) =>
    translate(locale, key, vars);

  return (
    <div className="min-h-screen">
      <main className="mx-auto max-w-3xl px-6 pb-32 pt-10">
        <nav className="mb-8 flex flex-wrap items-center gap-2 text-sm text-zinc-500">
          <Link href="/" className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100">
            {t("lessonBackHome")}
          </Link>
          <span aria-hidden>›</span>
          <Link
            href={`/#${track.id}`}
            className={`transition-colors hover:opacity-80 ${track.accent}`}
          >
            {track.title}
          </Link>
        </nav>

        <span
          className={`inline-block rounded-full border px-3 py-1 text-xs font-medium ${track.chip}`}
        >
          {track.title}
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-4xl">
          {meta.title}
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-300">{meta.summary}</p>

        {meta.topics.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {meta.topics.map((topic) => (
              <span
                key={topic}
                className="rounded-full bg-zinc-100 px-3 py-1 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
              >
                {topic}
              </span>
            ))}
          </div>
        )}

        <div className="mt-10 border-t border-zinc-200 pt-2 dark:border-zinc-800">
          {Content ? (
            <Content components={mdxComponents} />
          ) : (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
              <p className="font-semibold">{t("lessonUnderConstruction")}</p>
              <p className="mt-1 text-sm opacity-80">{meta.summary}</p>
            </div>
          )}
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-800 dark:bg-zinc-900 sm:flex-row sm:items-center">
          <LessonProgressButton key={meta.slug} slug={meta.slug} />
          <div className="flex flex-wrap gap-2">
            {prev ? (
              <Link
                href={`/lessons/${prev.meta.slug}`}
                className="rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-white dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                ← {prev.meta.title.length > 24 ? `${prev.meta.title.slice(0, 24)}…` : prev.meta.title}
              </Link>
            ) : null}
            {next ? (
              <Link
                href={`/lessons/${next.meta.slug}`}
                className="rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-300"
              >
                {next.Content ? `${t("lessonNext")}: ` : `${t("lessonUpNext")}: `}
                {next.meta.title.length > 24 ? `${next.meta.title.slice(0, 24)}…` : next.meta.title}
              </Link>
            ) : null}
          </div>
        </div>
      </main>

      <MaestroTutor meta={meta} />
    </div>
  );
}
