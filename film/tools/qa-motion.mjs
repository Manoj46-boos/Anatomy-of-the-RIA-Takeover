#!/usr/bin/env node
/**
 * qa-motion.mjs — RETENTION QA on the rendered timeline.
 *
 * Renders the real timeline at low resolution every `--step` ms and measures
 * frame-to-frame change in the CONTENT area (chrome, caption band and progress
 * rail excluded). A sample is "static" when the mean channel change is below
 * --th. Fails (exit 1) when:
 *   · static time (stretches ≥ 4 s) exceeds --max-static % of the runtime, or
 *   · any static stretch reaches --max-stretch seconds, or
 *   · any beat has a static stretch ≥ 5 s (no visible change for 5 s).
 *
 * Usage:
 *   node tools/qa-motion.mjs [--from 0] [--to 1792000] [--step 500] [--scale 0.25]
 *                            [--th 0.004] [--max-static 10] [--max-stretch 8] [--csv build/qa/motion.csv]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas } from 'canvas';
import { pathToFileURL, fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FILM = path.resolve(HERE, '..');
const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const from = parseFloat(arg('--from', '0')), to = parseFloat(arg('--to', '1e12'));
const step = parseFloat(arg('--step', '500')), scale = parseFloat(arg('--scale', '0.25'));
const TH = parseFloat(arg('--th', '0.004')), MAX_STATIC = parseFloat(arg('--max-static', '10')), MAX_STRETCH = parseFloat(arg('--max-stretch', '8'));
const csvOut = arg('--csv', '');

const q = (p) => pathToFileURL(path.join(FILM, p)).href;
const { loadFonts } = await import(q('src/core/palette.ts'));
const { buildTimeline } = await import(q('src/core/timeline.ts'));
const { drawFrame } = await import(q('src/core/director.ts'));
const arr = JSON.parse(fs.readFileSync(path.join(FILM, 'build/tts/manifest.json'), 'utf8'));
const lines = {};
for (const l of arr) lines[l.id] = { durationMs: l.durationMs, words: l.words };
const tl = buildTimeline({ lines }, 24);
const W = 1920, H = 1080, w = Math.round(W * scale), h = Math.round(H * scale);
const canvas = createCanvas(w, h); const ctx = canvas.getContext('2d');
loadFonts();
// content area (design px): excludes the masthead (<120), the caption band (856–975) and the rail (>1030)
const x0 = Math.round(120 * scale), x1 = Math.round(1800 * scale), y0 = Math.round(120 * scale), y1 = Math.round(856 * scale);
let prev = null; const rows = [];
const t0 = Date.now();
for (let t = from; t < Math.min(to, tl.durationMs); t += step) {
  ctx.clearRect(0, 0, w, h); ctx.save(); ctx.scale(scale, scale);
  drawFrame(ctx, tl, t, W, H); ctx.restore();
  const img = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
  let m = 0;
  if (prev) { let acc = 0; for (let i = 0; i < img.length; i += 4) acc += Math.abs(img[i] - prev[i]) + Math.abs(img[i + 1] - prev[i + 1]) + Math.abs(img[i + 2] - prev[i + 2]); m = acc / (img.length / 4) / 765; }
  prev = img; rows.push([t, m]);
}
if (csvOut) { fs.mkdirSync(path.dirname(csvOut), { recursive: true }); fs.writeFileSync(csvOut, 't_ms,motion\n' + rows.map((r) => `${r[0]},${r[1].toFixed(5)}`).join('\n')); }
const stretches = [];
let start = null;
for (const [t, m] of rows) {
  if (m < TH) { if (start === null) start = t; }
  else if (start !== null) { stretches.push([start, t]); start = null; }
}
if (start !== null) stretches.push([start, rows[rows.length - 1][0] + step]);
const long = stretches.filter((s) => s[1] - s[0] >= 4000);
const staticMs = long.reduce((n, s) => n + s[1] - s[0], 0);
const runtime = rows.length * step;
const fmt = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;
const longest = stretches.reduce((m, s) => Math.max(m, s[1] - s[0]), 0);
// per-beat: the longest static stretch that touches the beat
const beatGaps = tl.beats.map((b, i) => {
  let g = 0;
  for (const s of stretches) if (s[1] > b.startMs && s[0] < b.endMs) g = Math.max(g, Math.min(s[1], b.endMs) - Math.max(s[0], b.startMs));
  return { i, type: b.beat.scene.type, time: fmt(b.startMs), gap: g };
});
const badBeats = beatGaps.filter((b) => b.gap >= 5000);
console.log(`motion QA · ${(runtime / 1000).toFixed(0)}s scanned in ${((Date.now() - t0) / 1000).toFixed(0)}s · ${rows.length} samples`);
console.log(`  static (≥4s, motion<${TH}): ${long.length} stretches · ${(staticMs / 1000).toFixed(1)}s = ${(100 * staticMs / runtime).toFixed(1)} % of runtime (limit ${MAX_STATIC} %)`);
console.log(`  longest static stretch: ${(longest / 1000).toFixed(1)}s (limit ${MAX_STRETCH}s)`);
console.log(`  beats with a ≥5s static stretch: ${badBeats.length}`);
long.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
for (const s of long.slice(0, 20)) console.log(`  ${fmt(s[0])}–${fmt(s[1])}  ${((s[1] - s[0]) / 1000).toFixed(1)}s`);
const fail = (100 * staticMs / runtime) > MAX_STATIC || longest / 1000 >= MAX_STRETCH || badBeats.length > 0;
console.log(fail ? 'motion QA: FAIL' : 'motion QA: PASS');
process.exit(fail ? 1 : 0);
