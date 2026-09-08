import type { ComponentType } from "react";
import type { MDXComponents } from "mdx/types";

import intervalsMDX from "@/content/lessons/intervals.mdx";
import chordProgressionsMDX from "@/content/lessons/chord-progressions.mdx";
import intervalsZhMDX from "@/content/lessons/zh/intervals.mdx";
import chordProgressionsZhMDX from "@/content/lessons/zh/chord-progressions.mdx";
import type { Locale } from "@/lib/i18n";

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

const TRACKS_ZH: Record<TrackId, Pick<TrackDef, "title" | "tagline">> = {
  theory: {
    title: "乐理与练耳",
    tagline: "学习音乐的基本构件——音程、音阶、和弦——并用互动训练练出好耳朵。",
  },
  songwriting: {
    title: "写歌与作曲",
    tagline: "把乐理变成歌曲：用沙盒动手实验和弦进行、乐句、旋律与曲式。",
  },
};

const PLANNED_ZH: Record<string, Pick<LessonMeta, "title" | "summary">> = {
  "the-major-scale": { title: "大调音阶", summary: "音乐的字母表，以及旋律是如何建立的。" },
  "building-triads": { title: "构建三和弦", summary: "在音阶任意一级上叠三度，创造出和弦。" },
  "hearing-chords": { title: "听辨和弦", summary: "大、小三和弦与七和弦的练耳训练。" },
  "hooks-and-lyrics": { title: "记忆点与歌词", summary: "写出抓耳的乐句，把灵感变成歌词并获得导师反馈。" },
  "crafting-melodies": { title: "创作旋律", summary: "在你的和弦进行之上，塑造难忘的旋律。" },
  "song-forms": { title: "歌曲曲式", summary: "主歌—副歌—桥段的经典结构，牢牢抓住听众。" },
};

const CONTENT_ZH: Partial<Record<string, Pick<LessonMeta, "title" | "summary" | "topics">>> = {
  intervals: {
    title: "音程：音与音之间的距离",
    summary: "什么是音程、如何数半音，以及用互动训练开始用耳朵辨认音程。",
    topics: ["半音数数", "音程性质（大、小、纯）", "八度以内的音程名称", "凭听觉辨认音程"],
  },
  "chord-progressions": {
    title: "和弦进行：用和声作画",
    summary: "C 大调的三和弦、每个和弦的情绪角色，以及用于试听经典进行的沙盒。",
    topics: ["由 C 大调音阶构建的三和弦", "罗马数字 I 到 vii°", "每个和弦的“工作”（主、属等）", "常见进行及其听感"],
  },
};

const CONTENT_ZH_PROMPTS: Partial<Record<string, string[]>> = {
  intervals: [
    "像对待完全零基础的人一样给我讲音程",
    "给我一个记住音程音色的口诀或技巧",
    "为什么纯四度、纯五度和八度叫“纯”？",
    "考考我音程，答错了要告诉我",
  ],
  "chord-progressions": [
    "简单讲讲什么是和弦进行",
    "为什么 V 级和弦总想解决到 I 级？",
    "什么样的进行听起来悲伤，什么样听起来快乐？",
    "帮我评价这段进行：C – Am – F – G",
  ],
};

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
const CONTENT_ZH_MDX: Record<string, MDXComponentType> = {
  intervals: intervalsZhMDX,
  "chord-progressions": chordProgressionsZhMDX,
};

function localizedMeta(meta: LessonMeta, locale: Locale): LessonMeta {
  if (locale !== "zh") return meta;
  const zh = CONTENT_ZH[meta.slug];
  const zhPrompts = CONTENT_ZH_PROMPTS[meta.slug];
  return {
    ...meta,
    title: zh?.title ?? meta.title,
    summary: zh?.summary ?? meta.summary,
    topics: zh?.topics ?? meta.topics,
    prompts: zhPrompts ?? meta.prompts,
  };
}

export function allSlugs(): string[] {
  return [...ORDER.theory, ...ORDER.songwriting];
}

export function lessonDef(slug: string, locale: Locale = "en"): LessonDef | null {
  const built = CONTENT_BY_SLUG.get(slug);
  if (built) {
    return {
      meta: localizedMeta(built.meta, locale),
      Content: locale === "zh" ? (CONTENT_ZH_MDX[slug] ?? built.Content) : built.Content,
    };
  }
  const planned = PLANNED_BY_SLUG.get(slug);
  if (planned) {
    const track: TrackId = ORDER.theory.includes(slug) ? "theory" : "songwriting";
    const zhPlanned = PLANNED_ZH[slug];
    return {
      meta: {
        ...planned,
        track,
        order: ORDER[track].indexOf(slug) + 1,
        topics: [],
        prompts: [],
        ...(locale === "zh" && zhPlanned ? { title: zhPlanned.title, summary: zhPlanned.summary } : {}),
      },
      Content: null,
    };
  }
  return null;
}

export function trackDef(track: TrackId, locale: Locale = "en"): TrackDef {
  const def = TRACKS.find((t) => t.id === track)!;
  if (locale === "zh") {
    const zh = TRACKS_ZH[track];
    return { ...def, title: zh.title, tagline: zh.tagline };
  }
  return def;
}

export function lessonsInTrack(track: TrackId, locale: Locale = "en"): LessonDef[] {
  return ORDER[track]
    .map((slug) => lessonDef(slug, locale))
    .filter((l): l is LessonDef => l !== null);
}

export function neighbors(slug: string, locale: Locale = "en"): { prev?: LessonDef; next?: LessonDef } {
  const slugs = allSlugs();
  const idx = slugs.indexOf(slug);
  if (idx === -1) return {};
  const candidates = [
    idx > 0 ? lessonDef(slugs[idx - 1], locale) : null,
    idx < slugs.length - 1 ? lessonDef(slugs[idx + 1], locale) : null,
  ];
  return { prev: candidates[0] ?? undefined, next: candidates[1] ?? undefined };
}
