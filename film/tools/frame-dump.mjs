/**
 * frame-dump.mjs — render stills at chosen times for visual QA.
 * Usage: node tools/frame-dump.mjs --at 3000,9000,15000 [--out dir] [--scale 0.5]
 * Works WITHOUT the TTS manifest (a synthetic word-timing manifest is
 * built from word counts) so layout QA can run before narration exists.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createCanvas } from 'canvas';
import { loadFonts } from '../src/core/palette.ts';
import { buildTimeline } from '../src/core/timeline.ts';
import { drawFrame } from '../src/core/director.ts';
import { SCRIPT, totalBeats } from '../src/script/script-data.ts';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

function arg(name, dflt) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : dflt;
}

const W = 1920, H = 1080;
const scale = parseFloat(arg('--scale', '1'));
const outDir = path.resolve(ROOT, arg('--out', 'build/frames'));
fs.mkdirSync(outDir, { recursive: true });

/** synthetic manifest: 380ms per word + 450ms punctuation breath */
function syntheticManifest() {
  const lines = {};
  SCRIPT.forEach((ch, ci) => {
    ch.beats.forEach((b, bi) => {
      b.vo.split(/\n/).map((s) => s.trim()).filter(Boolean).forEach((sentence, si) => {
        const words = sentence.split(/\s+/);
        let t = 120;
        const wb = words.map((w) => {
          const d = Math.round(190 + w.length * 24);
          const entry = { t, d, w: w.replace(/[^\w'-]/g, '') || w };
          t += d + 40;
          return entry;
        });
        lines[`${ci}-${bi}-${si}`] = { durationMs: t + 260, words: wb };
      });
    });
  });
  return lines;
}

const manifest = { lines: syntheticManifest() };
const tl = buildTimeline(manifest, 30);

console.log(`timeline: ${(tl.durationMs / 60000).toFixed(1)} min · ${tl.beats.length} beats · ${totalBeats()} spoken beats`);

const at = (arg('--at', '3000') || '').split(',').map(Number);
const canvas = createCanvas(Math.round(W * scale), Math.round(H * scale));
const ctx = canvas.getContext('2d');

for (const tMs of at) {
  const t = Math.min(tMs, tl.durationMs - 1);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(scale, scale);
  drawFrame(ctx, tl, t, W, H);
  ctx.restore();
  const label = `${String(Math.floor(t / 60000)).padStart(2, '0')}m${String(Math.floor((t % 60000) / 1000)).padStart(2, '0')}s`;
  const file = path.join(outDir, `frame-${label}-${t}.png`);
  fs.writeFileSync(file, canvas.toBuffer('image/png'));
  console.log('wrote', path.relative(ROOT, file));
}
