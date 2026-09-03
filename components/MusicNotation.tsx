"use client";

import { useEffect, useRef } from "react";
import { Renderer, Stave, StaveNote, Voice, Formatter } from "vexflow";
import type { MelodyNote } from "@/lib/reply";

const MEASURE_WIDTH = 340;
const ROW_HEIGHT = 108;
const Y_OFFSET = 14;

const VEX_DURATION: Record<number, string> = { 0.5: "8", 1: "q", 2: "h", 4: "w" };
const REST_FILL = [2, 1, 0.5];

function noteToVexKey(name: string): string | null {
  const match = /^([A-G])(#?)(\d)$/.exec(name.trim());
  if (!match) return null;
  return `${match[1].toLowerCase()}${match[2]}/${match[3]}`;
}

function restsFor(beats: number): string[] {
  const rests: string[] = [];
  let remaining = Math.round(beats * 100) / 100;
  for (const size of REST_FILL) {
    while (remaining >= size - 0.001) {
      rests.push(`${VEX_DURATION[size]}r`);
      remaining = Math.round((remaining - size) * 100) / 100;
    }
  }
  return rests;
}

export default function MusicNotation({ notes }: { notes: MelodyNote[] }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const rows: Array<{ key: string; beats: number }>[] = [];
    let current: Array<{ key: string; beats: number }> = [];
    let currentBeats = 0;
    for (const note of notes) {
      const key = noteToVexKey(note.name);
      if (!key) continue;
      const beats = note.beats;
      if (current.length > 0 && currentBeats + beats > 4) {
        rows.push(current);
        current = [];
        currentBeats = 0;
      }
      current.push({ key, beats });
      currentBeats += beats;
    }
    if (current.length > 0) rows.push(current);
    if (rows.length === 0) return;

    container.replaceChildren();

    const height = rows.length * ROW_HEIGHT + Y_OFFSET * 2;
    const renderer = new Renderer(container, Renderer.Backends.SVG);
    renderer.resize(MEASURE_WIDTH + 40, height);
    const context = renderer.getContext();

    rows.forEach((row, rowIndex) => {
      const y = Y_OFFSET + rowIndex * ROW_HEIGHT;
      const stave = new Stave(10, y, MEASURE_WIDTH + 20);
      if (rowIndex === 0) stave.addClef("treble");
      stave.addTimeSignature("4/4");
      stave.setContext(context).draw();

      const usedBeats = row.reduce((sum, n) => sum + n.beats, 0);
      const remainder = Math.round((4 - usedBeats) * 100) / 100;

      const tickables = row.map(({ key, beats }) => new StaveNote({ keys: [key], duration: VEX_DURATION[beats] }));
      for (const rest of restsFor(remainder)) {
        tickables.push(new StaveNote({ keys: ["b/4"], duration: rest }));
      }

      const voice = new Voice({ numBeats: 4, beatValue: 4 });
      voice.addTickables(tickables);
      new Formatter().joinVoices([voice]).format([voice], MEASURE_WIDTH);
      voice.draw(context, stave);
    });

    return () => {
      container.replaceChildren();
    };
  }, [notes]);

  return (
    <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white p-1">
      <div ref={containerRef} className="mx-auto w-fit" />
      {notes.length === 0 && <p className="py-6 text-center text-xs text-zinc-400">No notes to notate.</p>}
    </div>
  );
}
