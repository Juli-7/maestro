"use client";

import { useState } from "react";
import { midiToName } from "@/lib/theory";
import { playNote, stopAll } from "@/lib/audio";

const BLACK_KEYS = new Set([1, 3, 6, 8, 10]);

interface PianoProps {
  lowMidi?: number;
  highMidi?: number;
  highlightMidis?: number[];
  compact?: boolean;
}

export default function Piano({
  lowMidi = 48,
  highMidi = 84,
  highlightMidis = [],
  compact = false,
}: PianoProps) {
  const [pressed, setPressed] = useState<number | null>(null);

  const semitones: number[] = [];
  for (let m = lowMidi; m <= highMidi; m++) semitones.push(m);
  const whiteKeys = semitones.filter((m) => !BLACK_KEYS.has(m % 12));
  const blackKeys = semitones.filter((m) => BLACK_KEYS.has(m % 12));

  const whiteWidth = 100 / whiteKeys.length;
  const whiteIndex = new Map(whiteKeys.map((midi, i) => [midi, i]));

  function handleNote(midi: number) {
    playNote(midi, { dur: compact ? 0.9 : 1.6 });
    setPressed(midi);
    window.setTimeout(() => {
      setPressed((current) => (current === midi ? null : current));
    }, 250);
  }

  const blackWidth = whiteWidth * 0.62;

  return (
    <div className="select-none">
      <div className="rounded-xl bg-gradient-to-b from-zinc-600 to-zinc-700 p-2 shadow-inner dark:from-zinc-700 dark:to-zinc-800">
        <div className="relative h-36 overflow-hidden rounded-lg sm:h-44">
          {whiteKeys.map((midi) => {
            const isC = midi % 12 === 0;
            const active = pressed === midi;
            const highlighted = highlightMidis.includes(midi);
            const bg = active
              ? "#7dd3fc"
              : highlighted
                ? "#38bdf8"
                : "#ffffff";
            const borderBottom = active || highlighted ? "none" : undefined;
            return (
              <button
                key={midi}
                type="button"
                aria-label={`Play ${midiToName(midi)}`}
                onPointerDown={() => handleNote(midi)}
                className="absolute inset-y-0 cursor-pointer touch-manipulation outline-none"
                style={{
                  left: `${(whiteIndex.get(midi) ?? 0) * whiteWidth}%`,
                  width: `${whiteWidth}%`,
                  backgroundColor: bg,
                  borderRight: "1px solid #d4d4d8",
                  borderBottom,
                  borderRadius: "0 0 5px 5px",
                  boxShadow: active ? "none" : "inset 0 -9px 12px -10px rgba(0,0,0,0.45)",
                  transition: "background-color 120ms ease",
                }}
              >
                {isC && (
                  <span
                    className={`pointer-events-none absolute inset-x-0 bottom-1.5 text-center font-medium text-zinc-400 ${
                      compact ? "text-[9px]" : "text-xs"
                    }`}
                  >
                    {midiToName(midi).replace(/\d+$/, "")}
                  </span>
                )}
              </button>
            );
          })}

          {blackKeys.map((midi) => {
            const active = pressed === midi;
            const highlighted = highlightMidis.includes(midi);
            const boundaryIndex = whiteIndex.get(midi - 1);
            if (boundaryIndex === undefined) return null;
            const left = (boundaryIndex + 1) * whiteWidth - blackWidth / 2;
            const bg = "linear-gradient(180deg, #4b5563 0%, #1f2937 12%, #09090b 100%)";
            return (
              <button
                key={midi}
                type="button"
                aria-label={`Play ${midiToName(midi)}`}
                onPointerDown={() => handleNote(midi)}
                className="absolute top-0 z-10 cursor-pointer touch-manipulation outline-none"
                style={{
                  left: `${left}%`,
                  width: `${blackWidth}%`,
                  height: "62%",
                  background: bg,
                  borderRadius: "0 0 4px 4px",
                  boxShadow: "1px 3px 7px rgba(0,0,0,0.55)",
                  transition: "background-color 120ms ease",
                }}
              >
                <span
                  className={`absolute inset-0 pointer-events-none ${
                    active ? "opacity-90" : "opacity-0"
                  } ${highlighted ? "opacity-100" : ""}`}
                  style={{
                    borderRadius: "0 0 4px 4px",
                    backgroundColor: active || highlighted ? (active ? "#94a3b8" : "#0ea5e9") : undefined,
                    transition: "opacity 120ms ease",
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>
      <p className="mt-2 flex items-center justify-between text-xs text-zinc-400">
        <span>Tap keys to hear notes</span>
        <button
          type="button"
          onClick={() => {
            stopAll();
            setPressed(null);
          }}
          className="rounded px-2 py-1 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
        >
          Silence
        </button>
      </p>
    </div>
  );
}
