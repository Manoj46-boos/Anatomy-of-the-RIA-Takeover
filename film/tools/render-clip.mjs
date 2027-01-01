/**
 * render-clip.mjs — the renderer. Draws real frames with node-canvas and
 * pipes them to ffmpeg (libx264), muxed with the mixed master audio.
 *
 *   --cut screening   the benchmark screening cut (selected scene groups)
 *   --cut full        the entire film
 *   --fps 24          (default 24 — the cinematic master)
 *   --scale 1         render scale (0.5 = 960×540 fast preview)
 *
 * Steps: TTS manifest (cached) → timeline → master audio mix (WAV, once)
 * → segment frame pipes → concat → download/.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { createCanvas } from 'canvas';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

function arg(name, dflt) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : dflt;
}

const CUT = arg('--cut', 'screening');
const FPS = parseInt(arg('--fps', '24'), 10);
const SCALE = parseFloat(arg('--scale', '1'));
const W = Math.round(1920 * SCALE), H = Math.round(1080 * SCALE);
const OUT_DIR = path.resolve(ROOT, arg('--out', 'build/render'));
const FINAL_DIR = path.resolve(ROOT, '../../download');
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(FINAL_DIR, { recursive: true });

// ── 1. the timeline ──
console.log('loading the timeline…');
const { buildTimeline } = await import('../src/core/timeline.ts');
const { SCRIPT } = await import('../src/script/script-data.ts');
const { loadManifest, decodeVoicePcm, BUILD } = await import('../src/core/tts.ts');
const { loadFonts } = await import('../src/core/palette.ts');
const { drawFrame } = await import('../src/core/director.ts');
const { mix } = await import('../src/audio/mix.ts');

let manifest;
try {
  manifest = loadManifest();
} catch {
  console.error('no TTS manifest — run `node tools/synthesize.mjs` first');
  process.exit(1);
}
function manifestToLines(m) {
  const lines = {};
  for (const [id, l] of m) lines[id] = { durationMs: l.durationMs, words: l.words };
  return lines;
}
const tl = buildTimeline({ lines: manifestToLines(manifest) }, FPS);
console.log(`timeline: ${(tl.durationMs / 60000).toFixed(1)} min · ${tl.beats.length} beats · ${tl.totalFrames} frames @ ${FPS}fps`);

// ── 2. the master audio (once for the whole film; segments trim it) ──
const masterWav = path.join(BUILD, 'master.wav');
if (!fs.existsSync(masterWav) || fs.statSync(masterWav).mtimeMs < fs.statSync(path.join(BUILD, 'tts', 'manifest.json')).mtimeMs) {
  console.log('mixing the master audio…');
  const voice = await decodeVoicePcm();
  // SFX events derived from the timeline (stamps, seals, dings, ticks)
  const sfx = [];
  for (const b of tl.beats) {
    const type = b.beat.scene.type;
    const speakAt = b.startMs + b.speakStartMs;
    if (type === 'caseFile' || type === 'statutePlate') sfx.push({ t: speakAt + 120, kind: 'stamp', vel: 0.9 });
    if (type === 'scaleNumbers' || type === 'capStack' || type === 'multipleRamp') sfx.push({ t: b.startMs + 1500, kind: 'ding', vel: 0.4 });
    if (type === 'ownershipClock') sfx.push({ t: b.startMs + 300, kind: 'tick', vel: 1 });
    if (type === 'letterCold' || type === 'clockHowTo' || type === 'letterReturn') sfx.push({ t: speakAt + 300, kind: 'pen', vel: 0.5 });
  }
  await mix({ tl: tl, script: SCRIPT, voice, sfx }, masterWav, (f, label) => {
    if (Math.round(f * 100) % 20 === 0) console.log(`  mix ${(f * 100).toFixed(0)}% · ${label}`);
  });
}

// ── 3. the cut: segments = maximal runs of included scene keys ──
const SCREENING_KEYS = [
  'c0-letter', 'c1-statute', 'c1-scale', 'c1-capstack', 'c1-epigram',
  'c2-stake', 'c3-savant', 'c3-epigram', 'c5-pmi', 'c6-clock', 'c6-epigram', 'c6-end',
];
const segments = [];
{
  let i = 0;
  const beats = tl.beats;
  while (i < beats.length) {
    const key = beats[i].beat.scene.sceneKey;
    const include = CUT === 'full' || SCREENING_KEYS.some((k) => key === k);
    let j = i;
    while (j + 1 < beats.length && beats[j + 1].beat.scene.sceneKey === key) j++;
    if (include) segments.push({ startMs: beats[i].startMs, endMs: beats[j].endMs, key });
    i = j + 1;
  }
}
const totalSegMs = segments.reduce((n, s) => n + (s.endMs - s.startMs), 0);
console.log(`cut: ${segments.length} segments · ${(totalSegMs / 60000).toFixed(1)} min · ~${Math.ceil((totalSegMs / 1000) * FPS)} frames`);

// ── 4. render each segment ──
loadFonts();
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');

async function renderSegment(seg, idx) {
  const outFile = path.join(OUT_DIR, `seg-${String(idx).padStart(2, '0')}-${seg.key}.mp4`);
  const frames = Math.ceil(((seg.endMs - seg.startMs) / 1000) * FPS);
  const ff = spawn('ffmpeg', [
    '-y', '-v', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', `${W}x${H}`, '-r', String(FPS), '-i', 'pipe:0',
    '-ss', (seg.startMs / 1000).toFixed(3), '-t', ((seg.endMs - seg.startMs) / 1000).toFixed(3),
    '-i', masterWav,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-movflags', '+faststart', '-shortest',
    outFile,
  ], { stdio: ['pipe', 'ignore', 'inherit'] });

  const t0 = Date.now();
  for (let f = 0; f < frames; f++) {
    const tMs = seg.startMs + (f / FPS) * 1000;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (SCALE !== 1) ctx.scale(SCALE, SCALE);
    drawFrame(ctx, tl, tMs, 1920, 1080);
    ctx.restore();
    const buf = canvas.toBuffer('raw');
    if (!ff.stdin.write(buf)) {
      await new Promise((res) => ff.stdin.once('drain', res));
    }
    if (f % 200 === 0) {
      const pct = ((f / frames) * 100).toFixed(0);
      console.log(`  seg ${idx + 1}/${segments.length} ${seg.key} · ${pct}% · frame ${f}/${frames}`);
    }
  }
  ff.stdin.end();
  await new Promise((res) => ff.on('close', res));
  console.log(`  seg ${idx + 1} done · ${frames} frames · ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  return outFile;
}

const parts = [];
const fromIdx = parseInt(arg('--from', '0'), 10);
const toIdx = arg('--to') !== undefined ? parseInt(arg('--to'), 10) : segments.length - 1;
for (let i = 0; i < segments.length; i++) {
  if (i < fromIdx || i > toIdx) {
    // partial run: reuse the already-encoded segment files
    parts.push(path.join(OUT_DIR, `seg-${String(i).padStart(2, '0')}-${segments[i].key}.mp4`));
    continue;
  }
  parts.push(await renderSegment(segments[i], i));
}

// ── 5. concat ──
const listFile = path.join(OUT_DIR, 'concat.txt');
fs.writeFileSync(listFile, parts.map((p) => `file '${p}'`).join('\n'));
// a partial run (--from/--to) only produces the master when every segment file exists
const missing = parts.filter((p) => !fs.existsSync(p));
if (missing.length) {
  console.log(`\nPARTIAL: ${parts.length - missing.length}/${parts.length} segments encoded; still to render: ${missing.map((p) => path.basename(p)).join(', ')}`);
  console.log('re-run with the remaining --from/--to ranges (same --out), then with none to concat.');
  process.exit(0);
}
const stamp = CUT === 'full' ? 'who-owns-your-wealth-advisor' : 'the-fine-print-screening';
const finalName = `${stamp}-${FPS}fps.mp4`;
const finalPath = path.join(FINAL_DIR, finalName);
spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', listFile,
  '-c', 'copy', '-movflags', '+faststart', finalPath], { stdio: 'inherit' });
console.log(`\nMASTER: ${finalPath}`);
console.log(`  ${(fs.statSync(finalPath).size / 1e6).toFixed(1)} MB · ${CUT} cut · ${FPS}fps · ${(totalSegMs / 60000).toFixed(1)} min`);
