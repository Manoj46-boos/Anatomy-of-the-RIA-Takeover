/**
 * THE FINE PRINT — the score engine (pure DSP, no dependencies).
 *
 * The previous film's bed was piano/pad/shaker loops. This score is a
 * DOCUMENTARY-THRILLER register built around the film's own subject: a
 * clock. Its signature is a soft felt-piano motif over a low string
 * drone, a patient pulse, and — woven through everything — the tick.
 * Per-chapter moods follow the acts; the bed ducks under narration and
 * falls to near-silence in the dropOut windows (silence is the loudest
 * VFX in an underscored film).
 */

import { hash01 } from '../core/easing.ts';

export const SR = 48000;

export type Mood = 'paper' | 'law' | 'engine' | 'seal' | 'steel' | 'clock' | 'dark';

// ── instrument voices (all closed-form) ─────────────────────────────────────

/** felt piano: soft partials + exponential decay + a felt thump */
function feltNote(
  buf: { l: Float32Array; r: Float32Array }, start: number,
  freq: number, durSec: number, vel: number, pan: number
): void {
  const n = Math.floor(durSec * SR);
  const attack = Math.floor(0.008 * SR);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = i < attack ? (i / attack) : Math.exp(-t * 1.5) * Math.exp(-t * 1.1);
    const s =
      Math.sin(2 * Math.PI * freq * t) * 0.62 +
      Math.sin(2 * Math.PI * freq * 2 * t) * 0.22 * Math.exp(-t * 2.2) +
      Math.sin(2 * Math.PI * freq * 3 * t) * 0.09 * Math.exp(-t * 3.4) +
      Math.sin(2 * Math.PI * freq * 4.02 * t) * 0.045 * Math.exp(-t * 4.5);
    // the felt thump — a soft lowpassed noise knock under the attack
    const thump = i < 0.03 * SR ? (hash01(i * 0.017 + freq) - 0.5) * 0.18 * (1 - i / (0.03 * SR)) : 0;
    const v = (s + thump) * env * vel * 0.5;
    const idx = start + i;
    if (idx < 0 || idx >= buf.l.length) continue;
    const gl = Math.min(1, 1 - pan), gr = Math.min(1, 1 + pan);
    buf.l[idx] += v * gl;
    buf.r[idx] += v * gr;
  }
}

/** string drone: additive low partials + slow swell (cello-ish) */
function droneNote(
  buf: { l: Float32Array; r: Float32Array }, start: number,
  freq: number, durSec: number, vel: number, pan: number
): void {
  const n = Math.floor(durSec * SR);
  const attack = Math.floor(1.4 * SR);
  const release = Math.floor(1.2 * SR);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let env = 1;
    if (i < attack) env = i / attack;
    else if (i > n - release) env = (n - i) / release;
    env *= 0.9 + 0.1 * Math.sin(t * 0.9 + freq);
    const det = 1.003;
    const s =
      Math.sin(2 * Math.PI * freq * t) * 0.5 +
      Math.sin(2 * Math.PI * freq * det * t) * 0.34 +
      Math.sin(2 * Math.PI * freq * 2 * t + 0.7) * 0.16 +
      Math.sin(2 * Math.PI * freq * 3 * t + 1.4) * 0.06;
    // bow noise — a whisper of grit
    const grit = (hash01(i * 0.013 + freq * 7) - 0.5) * 0.015;
    const v = (s + grit) * env * vel * 0.16;
    const idx = start + i;
    if (idx < 0 || idx >= buf.l.length) continue;
    const gl = Math.min(1, 1 - pan * 0.7), gr = Math.min(1, 1 + pan * 0.7);
    buf.l[idx] += v * gl;
    buf.r[idx] += v * gr;
  }
}

/** the tick — the film's sonic signature: a wood click + a soft ping,
 *  alternating pan like a pendulum. */
function tick(
  buf: { l: Float32Array; r: Float32Array }, start: number, side: 0 | 1, vel = 1
): void {
  const clickN = Math.floor(0.004 * SR);
  for (let i = 0; i < clickN; i++) {
    const idx = start + i;
    if (idx < 0 || idx >= buf.l.length) continue;
    const v = (hash01(i * 3.7 + side * 11) - 0.5) * 0.5 * (1 - i / clickN) * vel;
    if (side === 0) buf.l[idx] += v; else buf.r[idx] += v;
  }
  const pingN = Math.floor(0.09 * SR);
  const f = side === 0 ? 1180 : 940;
  for (let i = 0; i < pingN; i++) {
    const t = i / SR;
    const idx = start + i;
    if (idx < 0 || idx >= buf.l.length) continue;
    const v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 60) * 0.11 * vel;
    if (side === 0) buf.l[idx] += v; else buf.r[idx] += v;
  }
}

/** the pulse — a muted heartbeat kick (the fund's deadline) */
function pulse(buf: { l: Float32Array; r: Float32Array }, start: number, vel = 1): void {
  const n = Math.floor(0.16 * SR);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = 62 * Math.exp(-t * 18) + 46;
    const idx = start + i;
    if (idx < 0 || idx >= buf.l.length) continue;
    const v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 24) * 0.34 * vel;
    buf.l[idx] += v; buf.r[idx] += v;
  }
}

// ── harmony ──────────────────────────────────────────────────────────────────
const N = (semi: number): number => 440 * Math.pow(2, (semi - 9) / 12); // semi: midi-ish offset from A4=440

// the motif — four falling dates (A4 G4 F4 E4 in D minor context)
const MOTIF = [0, -2, -4, -5];

interface MoodSpec {
  root: number;          // drone root (midi offset from A4)
  droneVel: number;
  droneFifth?: number;   // a second drone a fifth above
  bpm: number;
  tickEvery: number;     // beats between ticks (0 = none)
  pulse: boolean;
  pianoNotes: number[];  // chord tones (midi offsets from A4) the motif picks from
  pianoEvery: number;    // beats between piano notes
  pianoVel: number;
  brightness: number;    // 0..1 — how high the piano register rides
}

const MOODS: Record<Mood, MoodSpec> = {
  paper: { root: -24, droneVel: 0.7, bpm: 60, tickEvery: 2, pulse: false, pianoNotes: [12, 15, 19, 24], pianoEvery: 6, pianoVel: 0.5, brightness: 0.5 },
  law: { root: -26, droneVel: 0.85, droneFifth: -19, bpm: 60, tickEvery: 4, pulse: false, pianoNotes: [15, 19, 22, 27], pianoEvery: 8, pianoVel: 0.4, brightness: 0.4 },
  engine: { root: -24, droneVel: 0.8, droneFifth: -17, bpm: 66, tickEvery: 2, pulse: true, pianoNotes: [12, 16, 19, 21], pianoEvery: 4, pianoVel: 0.5, brightness: 0.55 },
  seal: { root: -28, droneVel: 1.0, bpm: 60, tickEvery: 3, pulse: false, pianoNotes: [10, 13, 17, 22], pianoEvery: 7, pianoVel: 0.45, brightness: 0.35 },
  steel: { root: -22, droneVel: 0.75, droneFifth: -15, bpm: 63, tickEvery: 0, pulse: false, pianoNotes: [16, 19, 23, 28], pianoEvery: 5, pianoVel: 0.5, brightness: 0.7 },
  clock: { root: -26, droneVel: 0.9, droneFifth: -19, bpm: 72, tickEvery: 1, pulse: true, pianoNotes: [12, 15, 17, 20], pianoEvery: 3, pianoVel: 0.4, brightness: 0.45 },
  dark: { root: -30, droneVel: 0.9, bpm: 60, tickEvery: 6, pulse: false, pianoNotes: [8, 10, 15], pianoEvery: 10, pianoVel: 0.35, brightness: 0.25 },
};

/**
 * renderMood — a seamless loop of `lenSec` seconds for a mood.
 * Deterministic (hash-seeded). Returns stereo f32 at SR.
 */
export function renderMood(mood: Mood, lenSec: number, seed = 0): { l: Float32Array; r: Float32Array } {
  const spec = MOODS[mood];
  const total = Math.floor(lenSec * SR);
  const buf = { l: new Float32Array(total), r: new Float32Array(total) };
  const beat = 60 / spec.bpm;
  const beats = Math.floor(lenSec / beat);

  // the drone — one long swell across the whole tile
  droneNote(buf, 0, N(spec.root), lenSec, spec.droneVel, -0.15);
  if (spec.droneFifth !== undefined) {
    droneNote(buf, Math.floor(beat * SR * 2), N(spec.droneFifth), lenSec - beat * 2, spec.droneVel * 0.6, 0.2);
  }

  // the tick — the pendulum
  if (spec.tickEvery > 0) {
    let side: 0 | 1 = 0;
    for (let b = 0; b < beats; b += spec.tickEvery) {
      tick(buf, Math.floor(b * beat * SR), side, 0.8);
      side = side === 0 ? 1 : 0;
    }
  }

  // the pulse
  if (spec.pulse) {
    for (let b = 0; b < beats; b += 4) pulse(buf, Math.floor(b * beat * SR), 0.7);
  }

  // the piano — the motif wandering the chord
  if (spec.pianoEvery > 0) {
    let mi = Math.floor(hash01(seed * 3.3) * MOTIF.length);
    for (let b = 0; b < beats; b += spec.pianoEvery) {
      const pick = spec.pianoNotes[Math.floor(hash01(b * 1.7 + seed * 5.1) * spec.pianoNotes.length)];
      const useMotif = hash01(b * 2.9 + seed) > 0.62;
      const note = useMotif ? MOTIF[mi % MOTIF.length] : pick;
      mi += 1 + Math.floor(hash01(b * 3.7 + seed) * 2);
      const oct = hash01(b * 4.3 + seed * 2) > spec.brightness ? 0 : 12;
      feltNote(buf, Math.floor(b * beat * SR), N(note + oct), Math.min(4.5, lenSec - b * beat), spec.pianoVel, (hash01(b * 5.9 + seed) - 0.5) * 0.8);
    }
  }

  return buf;
}

/** master soft-clip for the bed bus */
export function softClipBus(buf: { l: Float32Array; r: Float32Array }, ceiling = 0.9): void {
  for (let i = 0; i < buf.l.length; i++) {
    buf.l[i] = Math.tanh(buf.l[i] * 1.2) * ceiling * 0.8;
    buf.r[i] = Math.tanh(buf.r[i] * 1.2) * ceiling * 0.8;
  }
}

export const BED_LEVEL = 0.34; // the bed rides well under the voice
