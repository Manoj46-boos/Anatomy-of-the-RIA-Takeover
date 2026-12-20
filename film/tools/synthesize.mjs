/**
 * synthesize.mjs — one-time narration synthesis (Edge TTS neural voices
 * with word-boundary timings). Caches mp3 + manifest to build/tts/.
 * Run: node tools/synthesize.mjs
 */

import { synthesizeScript } from '../src/core/tts.ts';

console.log('synthesizing narration (Edge TTS · Andrew main · Brian quotes)…');
const t0 = Date.now();
const manifest = await synthesizeScript();
let ms = 0;
for (const l of manifest.values()) ms += l.durationMs;
console.log(`done: ${manifest.size} sentences · ${(ms / 60000).toFixed(1)} min of narration · ${((Date.now() - t0) / 1000).toFixed(0)}s`);
