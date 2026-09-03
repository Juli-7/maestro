import Link from "next/link";
import type { LessonDef, TrackDef } from "@/lib/course";

export default function LessonCard({ lesson, accent }: { lesson: LessonDef; accent: string }) {
  const { meta, Content } = lesson;
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{meta.title}</h3>
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] ${
            Content
              ? "border-zinc-200 text-zinc-500 dark:border-zinc-700 dark:text-zinc-400"
              : "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300"
          }`}
        >
          {Content ? `Lesson ${meta.order}` : "Coming soon"}
        </span>
      </div>
      <p className={`mt-1 text-sm text-zinc-600 dark:text-zinc-300`}>{meta.summary}</p>
      {Content && (
        <p className={`mt-3 text-sm font-medium ${accent}`}>
          Start lesson <span aria-hidden>→</span>
        </p>
      )}
    </>
  );
  const classes =
    "block rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-all dark:border-zinc-800 dark:bg-zinc-900";
  return Content ? (
    <Link href={`/lessons/${meta.slug}`} className={`${classes} hover:-translate-y-0.5 hover:shadow-md`}>
      {body}
    </Link>
  ) : (
    <div className={`${classes} opacity-60`}>{body}</div>
  );
}

export function TrackSection({ track, lessons }: { track: TrackDef; lessons: LessonDef[] }) {
  return (
    <section id={track.id} className="scroll-mt-8">
      <h2 className={`text-xl font-bold sm:text-2xl ${track.accent}`}>{track.title}</h2>
      <p className="mt-1 max-w-2xl text-zinc-600 dark:text-zinc-300">{track.tagline}</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {lessons.map((lesson) => (
          <LessonCard key={lesson.meta.slug} lesson={lesson} accent={track.accent} />
        ))}
      </div>
    </section>
  );
}
