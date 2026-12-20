/**
 * THE FINE PRINT — the audio mix.
 * Builds the full-length master: the per-chapter mood bed (tiled,
 * ducked under narration, near-silence in the dropOut windows), the
 * narration bus, and the SFX layer (page turns on chapter cards, whoosh
 * on hard cuts, stamp thuds on stamps, dings on data settles, the tick
 * accents on the Ownership Clock). Writes a 48k stereo WAV.
 */

import fs from 'node:fs';
import path from 'node:path';
import { SR, renderMood, BED_LEVEL } from './score.ts';
import { pageFlip, stampThud, whoosh, ding, sealPress, tickAccent, penScratch } from './sfx.ts';
import type { Timeline } from '../core/timeline.ts';
import type { ChapterSpec } from '../script/script-data.ts';

export interface MixInput {
  tl: Timeline;
  script: ChapterSpec[];
  voice: Map<string, { l: Float32Array; r: Float32Array; sr: number; durMs: number }>;
  /** absolute-time SFX events collected by the renderer run */
  sfx?: Array<{ t: number; kind: string; vel?: number }>;
}

function place(dst: { l: Float32Array; r: Float32Array }, src: { l: Float32Array; r: Float32Array }, startSample: number, gain = 1): void {
  const n = Math.min(src.l.length, dst.l.length - startSample);
  for (let i = 0; i < n; i++) {
    dst.l[startSample + i] += src.l[i] * gain;
    dst.r[startSample + i] += src.r[i] * gain;
  }
}

function rmsAt(buf: { l: Float32Array; r: Float32Array }, from: number, to: number): number {
  let s = 0, n = 0;
  const a = Math.max(0, from), b = Math.min(buf.l.length, to);
  for (let i = a; i < b; i += 4) { s += buf.l[i] * buf.l[i] + buf.r[i] * buf.r[i]; n += 2; }
  return n ? Math.sqrt(s / n) : 0;
}

export function renderWav(l: Float32Array, r: Float32Array, sr: number): Buffer {
  const n = l.length;
  const out = Buffer.alloc(44 + n * 4);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + n * 4, 4);
  out.write('WAVE', 8);
  out.write('fmt ', 12);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(2, 22);
  out.writeUInt32LE(sr, 24);
  out.writeUInt32LE(sr * 4, 28);
  out.writeUInt16LE(4, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const ls = Math.max(-1, Math.min(1, l[i]));
    const rs = Math.max(-1, Math.min(1, r[i]));
    out.writeInt16LE(Math.round(ls * 32767), 44 + i * 4);
    out.writeInt16LE(Math.round(rs * 32767), 44 + i * 4 + 2);
  }
  return out;
}

export async function mix(input: MixInput, outPath: string, onProgress?: (f: number, label: string) => void): Promise<void> {
  const { tl, script, voice, sfx = [] } = input;
  const total = Math.ceil((tl.durationMs / 1000) * SR);
  const master = { l: new Float32Array(total), r: new Float32Array(total) };

  // ── 1. the narration bus ──
  onProgress?.(0.05, 'placing narration');
  for (const b of tl.beats) {
    for (const s of b.sentences) {
      const v = voice.get(s.lineId);
      if (v) place(master, v, Math.floor((s.startMs / 1000) * SR), 1.06);
    }
  }

  // ── 2. the VO envelope (for ducking) — 20ms hops ──
  const hop = Math.floor(0.02 * SR);
  const hops = Math.ceil(total / hop);
  const env = new Float32Array(hops);
  for (let h = 0; h < hops; h++) {
    env[h] = rmsAt(master, h * hop, (h + 1) * hop);
  }
  // smooth the envelope (attack fast, release slow)
  const smooth = new Float32Array(hops);
  let cur = 0;
  for (let h = 0; h < hops; h++) {
    const target = Math.min(1, env[h] * 9);
    cur = target > cur ? cur + (target - cur) * 0.5 : cur + (target - cur) * 0.06;
    smooth[h] = cur;
  }

  // ── 3. the bed — per-chapter mood tiles ──
  onProgress?.(0.2, 'composing the score');
  const tileSec = 24;
  const bedBufs = new Map<string, { l: Float32Array; r: Float32Array }>();
  for (const ch of script) {
    if (!bedBufs.has(ch.mood)) {
      bedBufs.set(ch.mood, renderMood(ch.mood as never, tileSec, ch.id.length));
    }
  }
  const tileFor = (mood: string) => bedBufs.get(mood)!;

  for (const ch of tl.chapters) {
    const tile = tileFor(ch.mood);
    const from = Math.floor((ch.startMs / 1000) * SR);
    const to = Math.min(total, Math.floor((ch.endMs / 1000) * SR));
    const base = Math.floor(BED_LEVEL * 65536) / 65536;
    for (let i = from; i < to; i += tile.l.length) {
      const n = Math.min(tile.l.length, to - i);
      for (let j = 0; j < n; j++) {
        const idx = i + j;
        const hopIdx = Math.min(hops - 1, Math.floor(idx / hop));
        const duck = 1 - smooth[hopIdx] * 0.82;
        // dropOut windows → near-silence
        let gate = 1;
        for (const w of tl.silenceWindows) {
          const w0 = (w.start / 1000) * SR, w1 = (w.end / 1000) * SR;
          if (idx >= w0 && idx <= w1) { gate = 0.06; break; }
        }
        master.l[idx] += tile.l[j] * base * duck * gate;
        master.r[idx] += tile.r[j] * base * duck * gate;
      }
    }
  }

  // ── 4. the SFX layer ──
  onProgress?.(0.6, 'placing the document sounds');
  const sfxAt = (tMs: number, fn: (b: typeof master, s: number, v?: number, d?: 1 | -1) => void, vel = 1, dir: 1 | -1 = 1): void => {
    fn(master, Math.floor((tMs / 1000) * SR), vel, dir);
  };
  // chapter cards → page flip; the cold-open stamp → thud; cuts → whoosh
  for (const card of tl.chapterCards) sfxAt(card.startMs + 60, pageFlip, 0.9);
  for (const ct of tl.cutTimes.slice(0, -1)) {
    // only hard cuts between different scene KEYS get the whip; keep it
    // sparse — every third cut, alternating direction
    const idx = tl.cutTimes.indexOf(ct);
    if (idx % 3 !== 1) continue;
    sfxAt(ct, whoosh, 0.5, idx % 2 === 0 ? 1 : -1);
  }
  for (const e of sfx) {
    const v = e.vel ?? 1;
    if (e.kind === 'stamp') sfxAt(e.t, stampThud, v);
    else if (e.kind === 'seal') sfxAt(e.t, sealPress, v);
    else if (e.kind === 'ding') sfxAt(e.t, ding, v);
    else if (e.kind === 'pen') sfxAt(e.t, penScratch, v);
    else if (e.kind === 'tick') sfxAt(e.t, tickAccent);
    else if (e.kind === 'page') sfxAt(e.t, pageFlip, v);
    else if (e.kind === 'whoosh') sfxAt(e.t, whoosh, v, (e as { dir?: 1 | -1 }).dir ?? 1);
  }

  // ── 5. master — gentle glue + normalize ──
  onProgress?.(0.85, 'mastering');
  let peak = 0;
  for (let i = 0; i < total; i++) {
    peak = Math.max(peak, Math.abs(master.l[i]), Math.abs(master.r[i]));
  }
  const target = 0.92;
  const g = peak > 0 ? target / peak : 1;
  for (let i = 0; i < total; i++) {
    master.l[i] = Math.tanh(master.l[i] * g * 1.05) * 0.96;
    master.r[i] = Math.tanh(master.r[i] * g * 1.05) * 0.96;
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, renderWav(master.l, master.r, SR));
  onProgress?.(1, `master written · ${(total / SR / 60).toFixed(1)} min`);
}
