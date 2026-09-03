const STORAGE_KEY = "musiccourse:profile";
const CHANGE_EVENT = "musiccourse:profile-change";

export interface LearnerProfile {
  name: string;
  instrument: string;
  experience: "none" | "beginner" | "hobbyist";
  goal: string;
  favoriteGenres: string[];
  minutesPerWeek: number;
  updatedAt: number;
}

export const EXPERIENCE_OPTIONS: Array<{ value: LearnerProfile["experience"]; label: string }> = [
  { value: "none", label: "Completely new to music" },
  { value: "beginner", label: "A little experience" },
  { value: "hobbyist", label: "Play or sing for fun" },
];

export const GOAL_OPTIONS = [
  "Play songs I love",
  "Write my own songs",
  "Improve my musical ear",
  "Understand music theory",
  "Learn my instrument better",
];

export const GENRE_OPTIONS = ["Pop", "Rock", "R&B / Soul", "Hip-hop", "Jazz", "Classical", "Folk", "Electronic", "Other"];

export const EMPTY_PROFILE: LearnerProfile = {
  name: "",
  instrument: "",
  experience: "beginner",
  goal: GOAL_OPTIONS[1],
  favoriteGenres: [],
  minutesPerWeek: 30,
  updatedAt: 0,
};

function read(): LearnerProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LearnerProfile>;
    if (typeof parsed !== "object" || parsed === null) return null;
    return {
      ...EMPTY_PROFILE,
      ...parsed,
      name: typeof parsed.name === "string" ? parsed.name.slice(0, 40) : "",
      instrument: typeof parsed.instrument === "string" ? parsed.instrument.slice(0, 40) : "",
      favoriteGenres: Array.isArray(parsed.favoriteGenres)
        ? parsed.favoriteGenres.filter((g): g is string => typeof g === "string").slice(0, 4)
        : [],
      minutesPerWeek:
        typeof parsed.minutesPerWeek === "number" ? Math.min(Math.max(parsed.minutesPerWeek, 5), 600) : 30,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : 0,
    };
  } catch {
    return null;
  }
}

let cache: LearnerProfile | null | undefined;

function snapshot(): LearnerProfile | null {
  if (cache === undefined) cache = read();
  return cache;
}

export function saveProfile(profile: LearnerProfile): void {
  cache = { ...profile, updatedAt: Date.now() };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function profileSubscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

export function profileSnapshot(): LearnerProfile | null {
  return snapshot();
}

export function profileServerSnapshot(): LearnerProfile | null {
  return null;
}

export function profileSummaryText(profile: LearnerProfile | null): string {
  if (!profile) return "No learner profile set yet.";
  const parts = [
    profile.name ? `Name: ${profile.name}` : "",
    profile.instrument ? `Plays: ${profile.instrument}` : "",
    `Experience: ${EXPERIENCE_OPTIONS.find((o) => o.value === profile.experience)?.label ?? profile.experience}`,
    profile.goal ? `Goal: ${profile.goal}` : "",
    profile.favoriteGenres.length > 0 ? `Likes: ${profile.favoriteGenres.join(", ")}` : "",
    `Can practice about ${profile.minutesPerWeek} minutes per week.`,
  ];
  return `Learner profile: ${parts.filter(Boolean).join("; ")}.`;
}
