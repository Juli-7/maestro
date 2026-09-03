import Link from "next/link";
import { TrackSection } from "@/components/LessonCard";
import { TRACKS, lessonsInTrack } from "@/lib/course";
import CoachPanel from "@/components/CoachPanel";

export default function Home() {
  return (
    <div className="min-h-screen">
      <main className="mx-auto max-w-5xl px-6 pb-24">
        <section className="pt-20 pb-16 text-center sm:pt-28">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-500 dark:text-indigo-400">
            A hands-on beginner course
          </p>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight text-zinc-900 sm:text-6xl dark:text-zinc-50">
            Learn music by hearing it and making it
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-300">
            Two paths, built for beginners. Train your ear with interactive drills, then turn what you hear into your
            own chord progressions and songs. Maestro, your AI tutor, is with you in every lesson.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-sm">
            <a
              href="#theory"
              className="rounded-xl bg-zinc-900 px-6 py-3 font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              Start with theory
            </a>
            <a
              href="#songwriting"
              className="rounded-xl border border-zinc-300 px-6 py-3 font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Jump to songwriting
            </a>
          </div>
        </section>

        <div className="mt-4">
          <CoachPanel />
        </div>

        <section className="mt-20 space-y-20">
          {TRACKS.map((track) => (
            <TrackSection key={track.id} track={track} lessons={lessonsInTrack(track.id)} />
          ))}
        </section>

        <section className="mt-24 rounded-3xl border border-indigo-200 bg-indigo-50 p-8 text-center dark:border-indigo-900 dark:bg-indigo-950/40">
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Every lesson ends with the same promise</h2>
          <p className="mx-auto mt-3 max-w-2xl leading-7 text-zinc-600 dark:text-zinc-300">
            Theory sticks when you hear it, and writing sticks when you do it. Play with the piano, run the drills, and
            ask Maestro anything — then mark the lesson complete and move on.
          </p>
          <Link
            href="/lessons/intervals"
            className="mt-6 inline-block rounded-xl bg-indigo-600 px-6 py-3 font-medium text-white transition-colors hover:bg-indigo-500"
          >
            Begin Lesson 1: Intervals
          </Link>
        </section>
      </main>
    </div>
  );
}
