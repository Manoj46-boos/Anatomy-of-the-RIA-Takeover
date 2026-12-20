/**
 * THE FINE PRINT — the voice pipeline.
 * Synthesizes every sentence with Edge TTS (neural, word-boundary
 * timings included), caches mp3 + JSON to build/tts/, and emits the
 * manifest the timeline consumes. Per-beat vocal direction: each
 * voStyle rides a rate/pitch delta so the read has emotional contour —
 * the same discipline as the previous film, re-voiced for this one.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { EdgeTTS } from '@andresaya/edge-tts';
import { SCRIPT } from '../script/script-data.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const BUILD = path.resolve(HERE, '../../build');
const TTS_DIR = path.join(BUILD, 'tts');

const VOICE_MAIN = 'en-US-AndrewMultilingualNeural';
const VOICE_QUOTE = 'en-US-BrianMultilingualNeural';

/** per-style vocal direction (rate %, pitch Hz) */
export const VO_STYLE: Record<string, { rate: string; pitch: string }> = {
  neutral: { rate: '+0%', pitch: '+0Hz' },
  calm: { rate: '-8%', pitch: '-2Hz' },
  urgent: { rate: '+6%', pitch: '+2Hz' },
  reveal: { rate: '-13%', pitch: '-4Hz' },
  quote: { rate: '-3%', pitch: '+1Hz' },
};

export interface TtsLine {
  id: string;
  file: string;
  durationMs: number;
  words: { t: number; d: number; w: string }[];
}

/** split a beat's vo into sentence chunks (newline = explicit break) */
export function sentenceChunks(vo: string): string[] {
  return vo.split(/\n/).map((s) => s.trim()).filter(Boolean);
}

export async function synthesizeScript(): Promise<Map<string, TtsLine>> {
  fs.mkdirSync(TTS_DIR, { recursive: true });
  const manifestPath = path.join(TTS_DIR, 'manifest.json');
  if (fs.existsSync(manifestPath)) {
    const cached = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as TtsLine[];
    return new Map(cached.map((l) => [l.id, l]));
  }

  const out: TtsLine[] = [];
  let n = 0;
  let total = 0;
  for (const ch of SCRIPT) total += ch.beats.length;

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  /** one generate with 429-aware backoff (Edge TTS rate-limits bursts) */
  async function generateWithRetry(text: string, voice: string, rate: string, pitch: string) {
    let delay = 1500;
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        const tts = new EdgeTTS();
        return await tts.generate(text, voice, { rate, pitch } as never);
      } catch (err) {
        const msg = String((err as Error).message ?? err);
        const retriable = msg.includes('429') || msg.includes('HANDSHAKE') || msg.includes('ECONNRESET');
        if (!retriable || attempt === 5) throw err;
        await sleep(delay + Math.random() * 800);
        delay *= 2; // 1.5s → 3s → 6s → 12s → 24s
      }
    }
    throw new Error('unreachable');
  }

  for (let ci = 0; ci < SCRIPT.length; ci++) {
    const ch = SCRIPT[ci];
    for (let bi = 0; bi < ch.beats.length; bi++) {
      const beat = ch.beats[bi];
      const style = VO_STYLE[beat.voStyle ?? 'neutral'] ?? VO_STYLE.neutral;
      const voice = beat.voStyle === 'quote' ? VOICE_QUOTE : VOICE_MAIN;
      const chunks = sentenceChunks(beat.vo);
      for (let si = 0; si < chunks.length; si++) {
        const id = `${ci}-${bi}-${si}`;
        const file = path.join(TTS_DIR, `${id}.mp3`);
        const metaFile = path.join(TTS_DIR, `${id}.json`);
        if (fs.existsSync(file) && fs.existsSync(metaFile)) {
          // cached from a previous run — resume without the network
          out.push(JSON.parse(fs.readFileSync(metaFile, 'utf8')) as TtsLine);
          continue;
        }
        // ONE generate per sentence: the audio and the word boundaries ride
        // the same deterministic call, so the cached mp3 always matches.
        const r = await generateWithRetry(chunks[si], voice, style.rate, style.pitch);
        fs.writeFileSync(file, r.audio);
        // duration via ffprobe
        const dur = parseFloat(
          execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
            '-of', 'csv=p=0', file]).toString().trim()
        ) * 1000;
        const ticks = 10_000; // 100ns ticks → ms
        const words = (r.wordBoundaries ?? []).map((wb: { offset: number; duration: number; text: string }) => ({
          t: Math.round(wb.offset / ticks),
          d: Math.round(wb.duration / ticks),
          w: wb.text,
        }));
        const line: TtsLine = { id, file: path.relative(BUILD, file), durationMs: Math.round(dur), words };
        fs.writeFileSync(metaFile, JSON.stringify(line));
        out.push(line);
        await sleep(320); // pacing — the polite client
      }
      n++;
      if (n % 6 === 0) console.log(`  tts ${n}/${total} beats`);
    }
  }
  fs.writeFileSync(manifestPath, JSON.stringify(out, null, 1));
  return new Map(out.map((l) => [l.id, l]));
}

/** load the manifest only (for renders after synthesis) */
export function loadManifest(): Map<string, TtsLine> {
  const manifestPath = path.join(TTS_DIR, 'manifest.json');
  if (!fs.existsSync(manifestPath)) throw new Error('no tts manifest — run synthesis first');
  const cached = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as TtsLine[];
  return new Map(cached.map((l) => [l.id, l]));
}

/** decode every cached mp3 to raw 48k stereo f32 for the mixer */
export async function decodeVoicePcm(): Promise<Map<string, { l: Float32Array; r: Float32Array; sr: number; durMs: number }>> {
  const manifest = loadManifest();
  const out = new Map<string, { l: Float32Array; r: Float32Array; sr: number; durMs: number }>();
  for (const [id, line] of manifest) {
    const raw = path.join(TTS_DIR, path.basename(line.file).replace('.mp3', '.f32'));
    if (!fs.existsSync(raw)) {
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(BUILD, line.file),
        '-f', 'f32le', '-acodec', 'pcm_f32le', '-ac', '2', '-ar', '48000', raw]);
    }
    const buf = fs.readFileSync(raw);
    const frames = Math.floor(buf.length / 8);
    const l = new Float32Array(frames);
    const r = new Float32Array(frames);
    for (let i = 0; i < frames; i++) {
      l[i] = buf.readFloatLE(i * 8);
      r[i] = buf.readFloatLE(i * 8 + 4);
    }
    out.set(id, { l, r, sr: 48000, durMs: line.durationMs });
  }
  return out;
}

/** measure a beat's spoken duration from its cached lines */
export function beatSpokenMs(ci: number, bi: number, vo: string): number {
  const chunks = sentenceChunks(vo);
  let ms = 0;
  for (let si = 0; si < chunks.length; si++) {
    const f = path.join(TTS_DIR, `${ci}-${bi}-${si}.mp3`);
    if (!fs.existsSync(f)) return 0;
    const d = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
      '-of', 'csv=p=0', f]).toString().trim()) * 1000;
    ms += d;
  }
  return ms;
}
