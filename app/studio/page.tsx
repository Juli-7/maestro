import Link from "next/link";
import SongStudio from "@/components/SongStudio";

export const metadata = {
  title: "Song Studio — write with Maestro",
  description:
    "Pick chords, draft lyrics, and co-write songs with Maestro — he can generate melodies and progressions you can play right on the page.",
};

export default function StudioPage() {
  return (
    <div className="min-h-screen pb-24">
      <main className="mx-auto max-w-5xl px-6 pt-10">
        <nav className="mb-6 flex items-center gap-2 text-sm text-zinc-500">
          <Link href="/" className="transition-colors hover:text-zinc-900 dark:hover:text-zinc-100">
            Course home
          </Link>
          <span aria-hidden>›</span>
          <span className="text-rose-600 dark:text-rose-400">Song Studio</span>
        </nav>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-4xl">
          Song Studio
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-300">
          The sandbox where Maestro writes <em>with</em> you. Set a chord progression, draft a lyric, and ask for
          hooks, melodies, and feedback. When he suggests a melody or progression, press play to hear it
          instantly.
        </p>
        <div className="mt-8">
          <SongStudio />
        </div>
        <div className="mt-8 rounded-2xl border border-zinc-200 bg-zinc-50 p-5 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          <p>
            Tip: melodies and progressions arrive in the chat with a <strong>Play</strong> button — generated
            music is checked against the C-major palette before it&apos;s shown, so what you hear is what the
            studio intends. Everything lives in this lesson&apos;s context; no external content.
          </p>
        </div>
      </main>
    </div>
  );
}
