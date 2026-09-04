# Maestro — an interactive music course with an AI coach

Learn music theory, train your ears, and write songs — guided by **Maestro**, an AI tutor who knows your
profile and progress.

## Features

- **Two learning tracks** — Music Theory & Ear Training (intervals, scales, chords) and Songwriting &
  Composition (progressions, hooks, melodies), with more lessons landing over time
- **Interactive sound everywhere** — a Web Audio piano, interval ear-training drills, a chord-progression
  sandbox with 20 mood-grouped sample progressions, and rhythm-aware melody playback (no audio files needed)
- **Song Studio** — co-write with Maestro: playable melodies and progression suggestions, sheet-music
  notation (VexFlow), a saved melody notebook, song-of-the-week assignments, and a "song ladder" that orders
  your favorite songs from easiest to hardest theory
- **Personalization** — a learner profile and learning memory (drill results, completed lessons, saved
  melodies) that Maestro uses in every lesson chat, weekly reports, and song challenges
- **Maestro chat** — streaming AI replies; suggestions come back as structured JSON that renders as cards you
  can play, load into the sandbox, or save

## Getting started

```bash
pnpm install
cp .env.example .env.local   # then add TUTOR_API_KEY (any OpenAI-compatible endpoint works)
pnpm dev
```

Open http://localhost:3000.

## Environment variables

| Variable         | Default                  | Description                                |
| ---------------- | ------------------------ | ------------------------------------------ |
| `TUTOR_API_KEY`  | —                        | API key for the LLM backend                |
| `TUTOR_BASE_URL` | `https://api.deepseek.com` | OpenAI-compatible `/chat/completions` URL |
| `TUTOR_MODEL`    | `deepseek-chat`          | Model name                                 |

## Tech

Next.js 16 (App Router, Turbopack) · Tailwind CSS v4 · MDX lessons · Web Audio API · VexFlow ·
OpenAI-compatible chat streaming. All user data (profile, progress, notebook) stays in the browser's
localStorage.
