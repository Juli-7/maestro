import type { ComponentType } from "react";
import type { MDXComponents } from "mdx/types";

import intervalsMDX from "@/content/lessons/intervals.mdx";
import chordProgressionsMDX from "@/content/lessons/chord-progressions.mdx";

export type TrackId = "theory" | "songwriting";

export interface LessonMeta {
  slug: string;
  title: string;
  track: TrackId;
  order: number;
  summary: string;
  topics: string[];
  prompts: string[];
}

export type MDXComponentType = ComponentType<{ components?: MDXComponents }>;

export interface LessonDef {
  meta: LessonMeta;
  Content: MDXComponentType | null;
}

export interface TrackDef {
  id: TrackId;
  title: string;
  tagline: string;
  accent: string;
  chip: string;
}

export const TRACKS: TrackDef[] = [
  {
    id: "theory",
    title: "Music Theory & Ear Training",
    tagline:
      "Learn the building blocks of music — intervals, scales, chords — and train your ears with interactive drills.",
    accent: "text-sky-600 dark:text-sky-400",
    chip: "text-sky-700 bg-sky-50 border-sky-200 dark:text-sky-300 dark:bg-sky-950 dark:border-sky-900",
  },
  {
    id: "songwriting",
    title: "Songwriting & Composition",
    tagline:
      "Turn theory into songs. Experiment with progressions, hooks, melodies, and form with hands-on sandboxes.",
    accent: "text-rose-600 dark:text-rose-400",
    chip: "text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-950 dark:border-rose-900",
  },
];

interface BuiltMeta {
  meta: LessonMeta;
  Content: MDXComponentType;
}

const CONTENT: BuiltMeta[] = [
  {
    meta: {
      slug: "intervals",
      title: "Intervals: The Distances Between Notes",
      track: "theory",
      order: 1,
      summary:
        "What intervals are, how to count semitones, and an interactive drill to start recognizing them by ear.",
      topics: [
        "semitone counting",
        "interval quality (major, minor, perfect)",
        "interval names up to an octave",
        "recognizing intervals by ear",
      ],
      prompts: [
        "Explain intervals to me like I'm a total beginner",
        "Give me a mnemonic or trick to remember interval sounds",
        "Why are intervals called 'perfect' for the 4th, 5th and octave?",
        "Quiz me on intervals and tell me if I get them wrong",
      ],
    },
    Content: intervalsMDX,
  },
  {
    meta: {
      slug: "chord-progressions",
      title: "Chord Progressions: Painting with Harmony",
      track: "songwriting",
      order: 1,
      summary:
        "Triads in C major, the emotional roles of chords, and a sandbox to play and critique famous progressions.",
      topics: [
        "triads built from the C major scale",
        "roman numeral degrees I through vii°",
        "the jobs of each chord (tonic, dominant, etc.)",
        "common progressions and their feel",
      ],
      prompts: [
        "Explain what a chord progression is, simply",
        "Why does the V chord want to resolve to the I chord?",
        "What makes a progression sound sad vs happy?",
        "Critique this progression I made: C – Am – F – G",
      ],
    },
    Content: chordProgressionsMDX,
  },
];

const PLANNED: Record<string, Pick<LessonMeta, "slug" | "title" | "summary">> = {
  "the-major-scale": {
    slug: "the-major-scale",
    title: "The Major Scale",
    summary: "The musical alphabet and how melodies are built.",
  },
  "building-triads": {
    slug: "building-triads",
    title: "Building Triads",
    summary: "Stack thirds on any scale degree to create chords.",
  },
  "hearing-chords": {
    slug: "hearing-chords",
    title: "Hearing Chords",
    summary: "Ear-training drills for major, minor and 7th chords.",
  },
  "hooks-and-lyrics": {
    slug: "hooks-and-lyrics",
    title: "Hooks & Lyrics",
    summary: "Write catchy lines and turn ideas into lyrics with tutor feedback.",
  },
  "crafting-melodies": {
    slug: "crafting-melodies",
    title: "Crafting Melodies",
    summary: "Shape memorable melodies over your chord progressions.",
  },
  "song-forms": {
    slug: "song-forms",
    title: "Song Forms",
    summary: "Verse-chorus-bridge structures that keep listeners engaged.",
  },
};

const ORDER: Record<TrackId, string[]> = {
  theory: ["intervals", "the-major-scale", "building-triads", "hearing-chords"],
  songwriting: ["chord-progressions", "hooks-and-lyrics", "crafting-melodies", "song-forms"],
};

const CONTENT_BY_SLUG = new Map(CONTENT.map((c) => [c.meta.slug, c]));
const PLANNED_BY_SLUG = new Map(Object.values(PLANNED).map((p) => [p.slug, p]));

export function allSlugs(): string[] {
  return [...ORDER.theory, ...ORDER.songwriting];
}

export function lessonDef(slug: string): LessonDef | null {
  const built = CONTENT_BY_SLUG.get(slug);
  if (built) return { meta: built.meta, Content: built.Content };
  const planned = PLANNED_BY_SLUG.get(slug);
  if (planned) {
    const track: TrackId = ORDER.theory.includes(slug) ? "theory" : "songwriting";
    return {
      meta: {
        ...planned,
        track,
        order: ORDER[track].indexOf(slug) + 1,
        topics: [],
        prompts: [],
      },
      Content: null,
    };
  }
  return null;
}

export function trackDef(track: TrackId): TrackDef {
  return TRACKS.find((t) => t.id === track)!;
}

export function lessonsInTrack(track: TrackId): LessonDef[] {
  return ORDER[track]
    .map((slug) => lessonDef(slug))
    .filter((l): l is LessonDef => l !== null);
}

export function neighbors(slug: string): { prev?: LessonDef; next?: LessonDef } {
  const slugs = allSlugs();
  const idx = slugs.indexOf(slug);
  if (idx === -1) return {};
  const candidates = [idx > 0 ? lessonDef(slugs[idx - 1]) : null, idx < slugs.length - 1 ? lessonDef(slugs[idx + 1]) : null];
  return { prev: candidates[0] ?? undefined, next: candidates[1] ?? undefined };
}
