#!/usr/bin/env node
/**
 * qa-layout.mjs — LAYOUT QA on rendered frames.
 *
 * Renders sample frames from the REAL timeline and measures every text box the
 * engine draws (fillText is wrapped; boxes are taken in screen coordinates
 * after the camera transform). Fails (exit 1) on any of:
 *
 *   OFFSCREEN          text box outside the frame margin (x < 60 or x > W−60)
 *   TEXT_OVERLAP       two different text boxes overlapping (text on text)
 *   CAPTION_INTRUSION  scene text reaching into the caption band (bottom > 872)
 *   PRESENTER_OVERLAP  scene text entering the presenter lane (the stick man on text)
 *   STRADDLE           scene text crossing the edge of its panel / chip
 *   MASTHEAD           scene text under the masthead (top < 104)
 *
 * Usage:
 *   node tools/qa-layout.mjs [--frac 0.25,0.55,0.85] [--scale 0.5] [--types a,b]
 *                            [--json build/qa/layout.json] [--frames build/qa/frames] [--beats 0-71]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas } from 'canvas';
import { pathToFileURL, fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FILM = path.resolve(HERE, '..');
const argv = process.argv.slice(2);
const arg = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const fracs = arg('--frac', '0.25,0.55,0.85').split(',').map(Number);
const scale = parseFloat(arg('--scale', '1'));   // boxes are measured in design px: keep scale 1
const types = arg('--types', '').split(',').filter(Boolean);
const jsonOut = arg('--json', '');
const framesDir = arg('--frames', '');
const beatRange = arg('--beats', '0-71').split('-').map(Number);

const q = (p) => pathToFileURL(path.join(FILM, p)).href;
const { loadFonts } = await import(q('src/core/palette.ts'));
const { buildTimeline } = await import(q('src/core/timeline.ts'));
const { drawFrame } = await import(q('src/core/director.ts'));
const { state } = await import(q('src/core/layout.ts'));
const { presenterMode } = await import(q('src/core/presenter.ts'));

const arr = JSON.parse(fs.readFileSync(path.join(FILM, 'build/tts/manifest.json'), 'utf8'));
const lines = {};
for (const l of arr) lines[l.id] = { durationMs: l.durationMs, words: l.words };
const tl = buildTimeline({ lines }, 24);
const W = 1920, H = 1080;

const { installTextRecorder } = await import(q('src/core/textbox.ts'));
installTextRecorder();

const inter = (A, B) => {
  const w = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0), h = Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0);
  return w > 0 && h > 0 ? w * h : 0;
};
const area = (A) => Math.max(1, (A.x1 - A.x0) * (A.y1 - A.y0));
const inside = (A, B, tol) => A.x0 >= B.x0 - tol && A.x1 <= B.x1 + tol && A.y0 >= B.y0 - tol && A.y1 <= B.y1 + tol;

const canvas = createCanvas(Math.round(W * scale), Math.round(H * scale));
const ctx = canvas.getContext('2d');
loadFonts();
if (framesDir) fs.mkdirSync(framesDir, { recursive: true });

const report = { samples: 0, presenterBeats: 0, laneBeats: 0, issues: [], perBeat: [] };
const fmt = (ms) => `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;

for (const b of tl.beats) {
  if (b.beatIndex < 0) continue;
  const idx = tl.beats.indexOf(b);
  if (idx < beatRange[0] || idx > beatRange[1]) continue;
  const type = b.beat.scene.type;
  if (types.length && !types.includes(type)) continue;
  const mode = presenterMode(type);
  const beatIssues = new Set();
  for (const fr of fracs) {
    const t = b.startMs + (b.endMs - b.startMs) * fr;
    if (tl.chapterCards.some((c) => t >= c.startMs && t < c.endMs)) continue;
    state.boxes = []; state.rects = []; state.shapes = [];
    state.record = true;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save(); ctx.scale(scale, scale);
    drawFrame(ctx, tl, t, W, H);
    ctx.restore();
    state.record = false;
    report.samples++;
    if (state.lane) report.laneBeats++;
    if (state.lane || mode === 'native') beatIssues.add('__presenter');   // counted from what was actually drawn
    // dedupe (same text, same place)
    const boxes = [];
    for (const bx of state.boxes) {
      if (boxes.some((o) => o.text === bx.text && Math.abs(o.x0 - bx.x0) < 1 && Math.abs(o.y0 - bx.y0) < 1)) continue;
      boxes.push(bx);
    }
    const add = (check, bx, extra = '') => {
      const key = `${check}|${bx.text}|${extra}`;
      if (beatIssues.has(key)) return;
      beatIssues.add(key);
      report.issues.push({ check, type, beat: idx, t: Math.round(t), time: fmt(t), text: bx.text.slice(0, 60), zone: bx.zone, box: [bx.x0, bx.y0, bx.x1, bx.y1].map(Math.round), extra });
    };
    for (const bx of boxes) {
      if (bx.x0 < 60 || bx.x1 > W - 60 || bx.y0 < -2 || bx.y1 > H) add('OFFSCREEN', bx);
      if (bx.zone === 'scene') {
        if (bx.y1 > 872) add('CAPTION_INTRUSION', bx);
        // the masthead (top-left) and the timecode (top-right) own the strip above y=104
        if (bx.y0 < 104 && bx.y1 > 40 && (bx.x0 < 380 || bx.x1 > W - 380)) add('MASTHEAD', bx);
        if (state.lane && inter(bx, state.lane) > 0) add('PRESENTER_OVERLAP', bx, `lane ${JSON.stringify(state.lane)}`);
        for (const r of state.rects) {
          if (inter(bx, r) > 0 && !inside(bx, r, 3)) { add('STRADDLE', bx, `panel ${JSON.stringify([r.x0, r.y0, r.x1, r.y1].map(Math.round))}`); break; }
        }
      }
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const A = boxes[i], B = boxes[j];
      const it = inter(A, B);
      if (it <= 0) continue;
      if (A.text === B.text && it > 0.6 * Math.min(area(A), area(B))) continue;   // engraved redraw
      if (it > 0.08 * Math.min(area(A), area(B))) add('TEXT_OVERLAP', A, `↔ "${B.text.slice(0, 40)}" @${JSON.stringify([B.x0, B.y0, B.x1, B.y1].map(Math.round))}`);
    }
    if (framesDir && fr === fracs[Math.floor(fracs.length / 2)]) {
      const file = path.join(framesDir, `qa-b${String(idx).padStart(2, '0')}-${type}-${fmt(t).replace(':', 'm')}s.png`);
      fs.writeFileSync(file, canvas.toBuffer('image/png'));
    }
  }
  beatIssues.delete('__presenter');
  if (beatIssues.has('__presenter') || mode !== 'none') report.presenterBeats++;
  report.perBeat.push({ beat: idx, type, time: fmt(b.startMs), mode, issues: [...beatIssues].map((k) => k.split('|')[0]) });
}

const counts = {};
for (const i of report.issues) counts[i.check] = (counts[i.check] || 0) + 1;
console.log(`layout QA · ${report.samples} samples · ${tl.beats.length} beats`);
console.log(`  presenter on ${report.presenterBeats}/${tl.beats.length} beats (${(100 * report.presenterBeats / tl.beats.length).toFixed(0)} %)`);
console.log(`  issues: ${report.issues.length} ${JSON.stringify(counts)}`);
const byCheck = {};
for (const i of report.issues) (byCheck[i.check] ||= []).push(i);
for (const [k, v] of Object.entries(byCheck)) {
  console.log(`\n${k} (${v.length}):`);
  for (const i of v.slice(0, 40)) console.log(`  ${i.time} beat ${i.beat} ${i.type} · "${i.text}" · box ${JSON.stringify(i.box)} ${i.extra}`);
  if (v.length > 40) console.log(`  … ${v.length - 40} more`);
}
const beatSet = new Set(report.issues.map((i) => `${i.check}@${i.beat}`));
console.log(`\nDISTINCT issue/beat pairs: ${beatSet.size}`);
if (jsonOut) { fs.mkdirSync(path.dirname(jsonOut), { recursive: true }); fs.writeFileSync(jsonOut, JSON.stringify(report, null, 1)); console.log(`wrote ${jsonOut}`); }
process.exit(report.issues.length ? 1 : 0);
