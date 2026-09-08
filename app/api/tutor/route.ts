import { lessonDef } from "@/lib/course";
import { isPaletteLabel } from "@/lib/theory";

export const runtime = "nodejs";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface TutorRequest {
  lesson?: string;
  message?: string;
  history?: ChatMessage[];
  feature?: "general" | "studio" | "assignment" | "report" | "curriculum";
  chords?: string[];
  lyrics?: string;
  profileText?: string;
  memoryText?: string;
  locale?: string;
}

function streamText(text: string): Response {
  const encoder = new TextEncoder();
  const readable = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(text));
      controller.close();
    },
  });
  return new Response(readable, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

const RULES = `Rules:
- Answer in plain text with light formatting only (short paragraphs, occasional dashes). No headings, no bold markers, no tables, no emoji, no markdown links or code fences — EXCEPT the JSON block described below.
- Keep answers under ~220 words unless the student asks for depth.
- Prefer Socratic hints over direct answers when the student asks for drill answers.
- Be accurate: if unsure about a music-theory fact, say so rather than guessing.
- Do not claim to play audio or see the page.
- Match the student's language.
- Personalize to the learner profile and learning history provided: calibrate explanations to their experience, point out how new ideas connect to their goal and favorite genres, and reference their recorded strengths and weak spots when relevant.
- If asked to analyze a specific song (title and artist): discuss its form, harmony, melody contour and technique in plain terms using C-major and roman-numeral analogies from this course. NEVER reproduce lyrics — describe structure and style only. Keep it under ~150 words unless asked for more.`;

const STRUCTURED_INSTRUCTIONS = `Structured replies (important):
- When the student asks for an alternative/improved chord progression or a variation of a progression, END your reply with a fenced JSON block like:
\`\`\`json
{"kind": "progression", "chords": ["C", "G", "Am", "F"]}
\`\`\`
- When the student asks you to compose or write a melody (2-16 notes), END your reply with a fenced JSON block:
\`\`\`json
{"kind": "melody", "notes": [{"note": "E4", "beats": 1}, {"note": "G4", "beats": 2}, "E4"]}
\`\`\`
  Inside "notes", each entry is either a plain note name (means 1 beat) or an object {"note": "...", "beats": N} where N is the note's length in beats — only 0.5, 1, 2 or 4.
- Make melodies rhythmically interesting: mix quarter notes with some halves and eighths; strong beats (1 and 3 of each bar) should usually carry longer notes or chord tones. Keep the total length near 16 beats for a 4-bar phrase.
- Progression chords MUST only come from this C-major palette: C, Dm, Em, F, G, Am, B° (write it as "B°"), G7. Use 2-8 chords. Roman-numeral order must actually match the labels you output.
- Melody notes: 2-16 notes between C4 and C6. Use sharps for black keys (C#4, F#4...). Keep the melody singable: mostly stepwise motion (moving by small gaps), ending notes that fit the harmony, and a simple repeating shape.
- Explain your musical reasoning in the prose BEFORE the JSON block. Put reasoning first, JSON last, nothing after it.
- Never output more than one JSON block per reply. If you have no concrete suggestion, skip the JSON block.`;

function lessonPrompt(meta: {
  title: string;
  track: "theory" | "songwriting";
  summary: string;
  topics: string[];
}): string {
  return [
    "You are Maestro, an encouraging, beginner-friendly music tutor inside an interactive course website.",
    `You are tutoring the lesson "${meta.title}" in the ${meta.track === "theory" ? "Music Theory & Ear Training" : "Songwriting & Composition"} track.`,
    `Lesson summary: ${meta.summary}`,
    meta.topics.length > 0 ? `Concepts in this lesson: ${meta.topics.join(", ")}.` : "",
    "The page already has interactive sound: a playable piano, ear-training drills, and a chord-progression sandbox.",
    RULES,
  ]
    .filter(Boolean)
    .join("\n");
}

function studioPrompt(chords: string[], lyrics: string): string {
  const lyricBlock =
    lyrics.length > 0
      ? `The student's current lyric draft is:\n"""\n${lyrics.slice(0, 1400)}\n"""`
      : "The student has not shared lyric drafts yet. Invite them to paste some lines if relevant to their request.";
  return [
    "You are Maestro, a songwriting co-writer and music coach inside a Song Studio for a beginner musician.",
    "The student is working in the key of C major. The chord palette available is: C, Dm, Em, F, G, Am, B° (write it as \"B°\"), G7.",
    chords.length > 0
      ? `The student's current chord progression in the studio is: ${chords.join(", ")}.`
      : "The student has not picked chords yet.",
    lyricBlock,
    "Help them write hooks, lyrics, and melodies over their progression. Be specific and concrete: suggest actual words/syllables or actual note choices, not just abstract advice.",
    "If they ask for a melody, write one that fits their chord progression: strong chord tones on strong beats, mostly stepwise motion, resolution to C or E or G at phrase ends.",
    "Lyric advice: point out rhythm and syllable count (a line must fit the melody), end-rhyme and internal rhyme, concrete imagery over abstractions, and repetition of a hook.",
    RULES,
    STRUCTURED_INSTRUCTIONS,
  ]
    .filter(Boolean)
    .join("\n");
}

const PLAYLIST_INSTRUCTIONS = `Song ladder output (important):
- The student listed songs they like and wants them arranged as a learning path from easiest to hardest music theory.
- END your reply with a fenced JSON block:
\`\`\`json
{"kind": "playlist", "songs": [{"title": "...", "artist": "...", "difficulty": 1, "concepts": ["chord I and IV", "4/4 rhythm"], "why": "one sentence of reasoning"}]}
\`\`\`
- Include every song from the student's list that you are confident analyzing. If a song is obscure or you are unsure of its harmony, leave it out and say so in the prose before the JSON.
- Sort the JSON array from easiest (difficulty 1) to hardest (difficulty 5). difficulty tiers: 1 = two or three simple major/minor chords, 2 = the classic I–V–vi–IV style majors and simple minors, 3 = relative-minor feel, ii or V7 usage, 4 = borrowed/modal chords, extended 7ths, key changes, 5 = advanced jazz/prog/classical harmony or ambiguous tonality.
- "concepts": 1-4 short terms naming the actual theory in the song (e.g. "I–V–vi–IV", "minor key feel", "V7 tension", "ii–V–I"). "why": a one-sentence beginner-friendly reason this song teaches that concept well.
- Keep prose under ~180 words: explain the learning path idea (what each tier teaches) and note any songs you excluded. JSON last, nothing after it.`;

function curriculumPrompt(): string {
  return [
    "You are Maestro, a music theory coach. The student listed songs they like and wants them arranged as an ordered learning path from easiest to hardest theory, so they can learn the underlying concepts step by step in the C-major/roman-numeral style this course teaches.",
    "Map each song's harmony, form and rhythm to beginner concepts (chords, degrees, keys, common progressions, tension and resolution). The student is a beginner/hobbyist — the value is in clear, achievable steps, not exhaustive analysis.",
    RULES,
    PLAYLIST_INSTRUCTIONS,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function POST(req: Request) {
  let body: TutorRequest;
  try {
    body = (await req.json()) as TutorRequest;
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const slug = typeof body.lesson === "string" ? body.lesson.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 2000) : "";
  const feature: "general" | "studio" | "assignment" | "report" | "curriculum" =
    body.feature === "studio" ||
    body.feature === "assignment" ||
    body.feature === "report" ||
    body.feature === "curriculum"
      ? body.feature
      : "general";
  const history: ChatMessage[] = Array.isArray(body.history)
    ? body.history
        .filter(
          (m): m is ChatMessage =>
            (m.role === "user" || m.role === "assistant") && typeof m.content === "string"
        )
        .map((m) => ({
          role: m.role,
          content: m.content
            .replace(/```json[\s\S]*?```/g, "")
            .replace(/```[\s\S]*?```/g, "")
            .trim()
            .slice(0, 2000),
        }))
        .filter((m) => m.content.length > 0)
        .slice(-12)
    : [];

  if (!message) {
    return Response.json({ error: "Missing message." }, { status: 400 });
  }

  const validChords = Array.isArray(body.chords)
    ? body.chords.filter((c): c is string => typeof c === "string" && isPaletteLabel(c)).slice(0, 8)
    : [];
  const lyrics = typeof body.lyrics === "string" ? body.lyrics.slice(0, 2000) : "";
  const profileText = typeof body.profileText === "string" ? body.profileText.trim().slice(0, 700) : "";
  const memoryText = typeof body.memoryText === "string" ? body.memoryText.trim().slice(0, 1000) : "";
  const locale = body.locale === "zh" ? "zh" : "en";
  const personalization =
    profileText.length > 0 || memoryText.length > 0
      ? `\n--- Learner context ---\n${profileText.length > 0 ? profileText + "\n" : ""}${
          memoryText.length > 0 ? memoryText : ""
        }`
      : "";

  let system: string;
  if (feature === "studio") {
    system = studioPrompt(validChords, lyrics);
  } else if (feature === "curriculum") {
    system = curriculumPrompt();
  } else if (feature === "assignment") {
    system = [
      "You are Maestro, a songwriting coach. The student asked for their personalized \"song of the week\" challenge.",
      "Design ONE concrete songwriting assignment sized to the learner profile and history below: a suggested chord progression (or let them reuse theirs), a hook/lyric goal with a syllable-count hint, a simple melody constraint, and a success checklist (3-4 items) they can self-check.",
      "Keep total response under ~240 words. Make the challenge slightly stretching but achievable.",
      RULES,
      STRUCTURED_INSTRUCTIONS,
    ]
      .filter(Boolean)
      .join("\n");
  } else if (feature === "report") {
    system = [
      "You are Maestro, the student's personal music coach.",
      "Write their weekly learning report based on the learner profile and learning history provided below. Structure it as plain text with short dashes: (1) what they've done, (2) clear strengths, (3) the 2-3 weakest points with the specific fix, (4) a suggested focus for the coming week matching their weekly practice time and goal, (5) one encouraging, concrete next step they can do today.",
      "Be specific — reference actual intervals, lessons, and assignment counts. No JSON blocks. Under ~300 words.",
      RULES,
    ]
      .filter(Boolean)
      .join("\n");
  } else {
    const def = lessonDef(slug);
    if (!def) {
      return Response.json({ error: "Unknown lesson." }, { status: 404 });
    }
    system = [
      lessonPrompt(def.meta),
      def.meta.track === "songwriting" ? STRUCTURED_INSTRUCTIONS : "",
    ]
      .filter(Boolean)
      .join("\n");
    if (def.meta.track === "songwriting" && validChords.length > 0) {
      system += `\nThe student's current progression in their sandbox is: ${validChords.join(", ")}.`;
    }
  }
  system += personalization;
  if (locale === "zh") {
    system += `\nIMPORTANT: The student uses the Chinese interface. You MUST reply in Simplified Chinese (简体中文), including any JSON payload strings (note names like C4 and chord symbols stay in latin notation).`;
  }

  const apiKey = process.env.TUTOR_API_KEY;
  const baseUrl = (process.env.TUTOR_BASE_URL ?? "https://api.deepseek.com").replace(/\/+$/, "");
  const model = process.env.TUTOR_MODEL ?? "deepseek-chat";

  if (!apiKey) {
    return streamText(
      "Maestro is not configured yet. Add a TUTOR_API_KEY (plus optionally TUTOR_BASE_URL and TUTOR_MODEL) to your .env.local file and restart the dev server, then I'll be able to answer. See .env.example."
    );
  }

  const payload = {
    model,
    stream: true,
    temperature: 0.7,
    messages: [
      { role: "system", content: system },
      ...history.map((h) => ({ role: h.role, content: h.content })),
      { role: "user", content: message },
    ],
  };

  let upstream: Response;
  try {
    upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: req.signal,
    });
  } catch (e) {
    const reason = e instanceof Error ? e.message : "unknown error";
    return streamText(`I couldn't reach my language model. Error: ${reason}`);
  }

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    return streamText(`The tutor service returned an error (${upstream.status}). ${detail.slice(0, 300)}`);
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = upstream.body.getReader();

  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      let closed = false;
      const close = () => {
        if (!closed) {
          closed = true;
          controller.close();
        }
      };
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (data === "[DONE]") {
              close();
              return;
            }
            try {
              const parsed = JSON.parse(data) as {
                error?: { message?: string };
                choices?: Array<{ delta?: { content?: string } }>;
              };
              if (parsed.error?.message) {
                controller.enqueue(encoder.encode(`\n(Error from model: ${parsed.error.message})`));
                close();
                return;
              }
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) controller.enqueue(encoder.encode(content));
            } catch {
              // ignore partial JSON fragments
            }
          }
        }
        close();
      } catch (e) {
        const reason = e instanceof Error ? e.message : "stream error";
        if (!closed) {
          try {
            controller.enqueue(encoder.encode(`\n(The stream ended early: ${reason})`));
          } catch {
            // controller already closed
          }
          close();
        }
      }
    },
    cancel() {
      void reader.cancel();
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
