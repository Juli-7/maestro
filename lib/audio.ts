let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let reverbIn: GainNode | null = null;

interface ActiveVoice {
  node: AudioNode;
  gain: GainNode;
}

let voices: ActiveVoice[] = [];

export function ensureAudio(): void {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const AC: typeof AudioContext | undefined =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();

    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);

    reverbIn = ctx.createGain();
    const convolver = ctx.createConvolver();
    const wet = ctx.createGain();
    wet.gain.value = 0.16;
    convolver.buffer = buildImpulse(ctx, 1.0, 2.2);
    reverbIn.connect(convolver);
    convolver.connect(wet);
    wet.connect(master);
  }
  if (ctx.state === "suspended") void ctx.resume();
}

export function audioTimeNow(): number {
  ensureAudio();
  return ctx ? ctx.currentTime : 0;
}

function buildImpulse(context: AudioContext, seconds: number, decay: number): AudioBuffer {
  const rate = context.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = context.createBuffer(1, length, rate);
  const data = impulse.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
  }
  return impulse;
}

export function stopAll(): void {
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const v of voices) {
    try {
      v.gain.gain.cancelScheduledValues(now);
      v.gain.gain.setValueAtTime(Math.max(v.gain.gain.value, 0.0001), now);
      v.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    } catch {
      // node already stopped
    }
  }
  voices = [];
}

function register(node: AudioNode, gain: GainNode): void {
  voices.push({ node, gain });
}

function freqOf(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function connectOutput(gain: GainNode): void {
  if (master) gain.connect(master);
  if (reverbIn) gain.connect(reverbIn);
}

function routeAndStart(node: OscillatorNode, gain: GainNode, at: number, dur: number): void {
  connectOutput(gain);
  node.start(at);
  node.stop(at + dur + 0.1);
  register(node, gain);
}

/**
 * Decay envelope for one partial: fast attack, then an exponential
 * approach to silence. timeConstant is scaled by duration so short and
 * long notes both decay gracefully without a hard cut.
 */
function decayEnvelope(gain: GainNode, at: number, dur: number, timeConstant: number): void {
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(1, at + 0.004);
  gain.gain.setTargetAtTime(0.0001, at + 0.008, timeConstant);
  const fadeStart = Math.max(at + 0.05, at + dur - 0.25);
  gain.gain.setTargetAtTime(0.0001, fadeStart, 0.06);
}

const PARTIALS: Array<{ mult: number; type: OscillatorType; amp: number }> = [
  { mult: 1, type: "triangle", amp: 1 },
  { mult: 2, type: "sine", amp: 0.48 },
  { mult: 3, type: "sine", amp: 0.3 },
  { mult: 4, type: "sine", amp: 0.2 },
  { mult: 5, type: "sine", amp: 0.13 },
  { mult: 6, type: "sine", amp: 0.08 },
];

/**
 * Soft additive voice: a few harmonics of the exact note frequency, each
 * decaying at its own rate (higher partials die faster, like a real struck
 * bar or string). Always exactly in tune.
 */
function scheduleVoice(midi: number, at: number, dur: number, gain: number): void {
  ensureAudio();
  if (!ctx || !master) return;
  const f0 = freqOf(midi);
  const maxDur = Math.max(dur, 0.05);
  for (const p of PARTIALS) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = p.type;
    osc.frequency.value = f0 * p.mult;
    const peak = gain * p.amp;
    const tau = maxDur / (2.2 + 1.1 * (p.mult - 1) * 0.85);
    decayEnvelope(g, at, maxDur, tau);
    // shape partial level via envelope on a dedicated gain
    const level = ctx.createGain();
    level.gain.value = peak;
    osc.connect(level);
    level.connect(g);
    routeAndStart(osc, g, at, dur);
  }
}

function scheduleSine(midi: number, at: number, dur: number, gain: number): void {
  ensureAudio();
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freqOf(midi);
  const tau = Math.max(dur, 0.05) / 2.5;
  decayEnvelope(g, at, Math.max(dur, 0.05), tau);
  const level = ctx.createGain();
  level.gain.value = gain;
  osc.connect(level);
  level.connect(g);
  routeAndStart(osc, g, at, dur);
}

export interface PlayBlockOpts {
  when?: number;
  dur?: number;
  includeBass?: boolean;
}

export function playBlock(midis: number[], opts: PlayBlockOpts = {}): void {
  ensureAudio();
  if (!ctx) return;
  const when = opts.when ?? ctx.currentTime + 0.02;
  const dur = opts.dur ?? 1.8;
  if (opts.includeBass && midis.length > 0) {
    scheduleSine(Math.min(...midis) - 12, when, dur + 0.2, 0.16);
  }
  const perNote = midis.length > 3 ? 0.85 : 1;
  for (const midi of midis) {
    scheduleVoice(midi, when, dur, 0.11 * perNote);
  }
}

export function playNote(midi: number, opts: { dur?: number } = {}): void {
  stopAll();
  playBlock([midi], { dur: opts.dur ?? 1.6 });
}

export function playChord(midis: number[], opts: { dur?: number } = {}): void {
  stopAll();
  playBlock(midis, { dur: opts.dur ?? 2.8, includeBass: true });
}

export function playMelodicPair(low: number, high: number): void {
  stopAll();
  ensureAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  playBlock([low], { when: now + 0.03, dur: 0.7 });
  playBlock([high], { when: now + 0.74, dur: 2.0 });
}

export function playHarmonicPair(low: number, high: number): void {
  stopAll();
  playBlock([low, high], { dur: 2.4 });
}

/**
 * Schedule an entire chord progression up front at absolute times. Two
 * strums per bar (beats 1 and 3) with a root-bass octave below. Callers
 * get { start, barDur } to drive UI highlighting.
 */
export function playProgression(
  bars: number[][],
  bpm = 85
): { start: number; barDur: number } | null {
  ensureAudio();
  if (!ctx || bars.length === 0) return null;
  stopAll();
  const beat = 60 / bpm;
  const barDur = beat * 4;
  const start = ctx.currentTime + 0.08;
  bars.forEach((midis, i) => {
    const barAt = start + i * barDur;
    const root = Math.min(...midis);
    playBlock([root - 12], { when: barAt, dur: beat * 1.8 });
    playBlock([root - 12], { when: barAt + beat * 2, dur: beat * 1.8 });
    playBlock(midis, { when: barAt, dur: beat * 1.7 });
    playBlock(midis, { when: barAt + beat * 2, dur: beat * 1.7 });
  });
  return { start, barDur };
}

/** Play a monophonic melody honoring per-note beat lengths. */
export function playMelody(
  notes: Array<{ midi: number; beats: number }>,
  opts: { bpm?: number } = {}
): void {
  ensureAudio();
  if (!ctx || notes.length === 0) return;
  stopAll();
  const beatSec = 60 / (opts.bpm ?? 110);
  const start = ctx.currentTime + 0.05;
  let cursor = 0;
  for (const n of notes) {
    const dur = Math.max(0.09, n.beats * beatSec - 0.04);
    playBlock([n.midi], { when: start + cursor, dur });
    cursor += n.beats * beatSec;
  }
}
