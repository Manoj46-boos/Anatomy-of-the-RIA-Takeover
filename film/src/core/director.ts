/**
 * THE FINE PRINT — the director. The per-frame composition.
 *
 * Paint order (one light, one material, every frame):
 *   1. the paper world (mood wash + window shaft + desk band)
 *   2. the camera transform (design space = canvas space)
 *   3. the scene drawer (from the registry)
 *   4. camera restore → screen space
 *   5. chrome: masthead + folio + timecode + progress rail
 *   6. captions (word-synced)
 *   7. chapter cards (full frame) + the page-turn transition
 *   8. whip smear (hard cuts) · deckle vignette · paper grain · fades
 */

import { loadFonts, P, rgba } from './palette.ts';
import { cam, camFrame } from './camera.ts';
import { paintPaper, paperGrain, deckleVignette, whipSmear, dustMotes } from './vfx.ts';
import { beatAt, groupIndexOf, type Timeline } from './timeline.ts';
import { getScene } from './scenes.ts';
import { drawMasthead, drawProgress, drawChapterCard, CHANNEL } from './chrome.ts';
import { drawCaptions, type CaptionLine } from './captions.ts';
import { SCRIPT, FILM_NO } from '../script/script-data.ts';

export interface DirectorOpts {
  width: number;
  height: number;
  showChrome?: boolean;
  dark?: boolean; // render in the dark study look (rarely; scenes decide)
}

interface GroupInfo { startMs: number; endMs: number }

/** precompute scene groups (consecutive beats sharing a sceneKey) */
export function computeGroups(tl: Timeline): GroupInfo[] {
  const groups: GroupInfo[] = [];
  let i = 0;
  while (i < tl.beats.length) {
    const key = tl.beats[i].beat.scene.sceneKey;
    let j = i;
    while (j + 1 < tl.beats.length && tl.beats[j + 1].beat.scene.sceneKey === key) j++;
    groups.push({ startMs: tl.beats[i].startMs, endMs: tl.beats[j].endMs });
    i = j + 1;
  }
  return groups;
}

const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  tl: Timeline,
  tMs: number,
  W: number,
  H: number,
  opts: DirectorOpts = { width: W, height: H }
): void {
  loadFonts();
  const beat = beatAt(tl, tMs);
  if (!beat) return;
  const chapter = beat.chapterSpec;
  const chapterIdx = beat.chapter;
  const groups = computeGroups(tl);
  const beatGroupIdx = groupIndexOf(tl, tl.beats.indexOf(beat));
  const grp = groups[Math.min(beatGroupIdx, groups.length - 1)];
  const gT = Math.max(0, tMs - grp.startMs);
  const gDur = grp.endMs - grp.startMs;

  // the previous cut: how long ago did this scene group start?
  const cutAge = tMs - grp.startMs;

  // word sync (beat-local)
  const wordTimes: number[] = [];
  const words: string[] = [];
  for (const sent of beat.sentences) {
    for (const w of sent.words) {
      wordTimes.push(Math.max(0, w.t - beat.startMs));
      words.push(w.w);
    }
  }
  const speaking = tMs >= beat.startMs + beat.speakStartMs && tMs < beat.startMs + beat.speakEndMs;

  // the sentence nod anchor (the most recent sentence onset)
  let nodAt = -1;
  for (const s of beat.sentences) {
    const local = s.startMs - beat.startMs;
    if (local <= tMs - beat.startMs) nodAt = Math.max(nodAt, local);
  }

  // ── 1. the paper world ──
  const mood = (chapter.mood as 'paper' | 'law' | 'engine' | 'seal' | 'steel' | 'clock' | 'dark') ?? 'paper';
  paintPaper(ctx, W, H, mood, tMs);

  // ── 2. the camera ──
  const family = cameraFamily(beat.beat.scene.type);
  camFrame(gT, gDur, family, cutAge, beatGroupIdx + chapterIdx, { nodAt: nodAt >= 0 ? nodAt : undefined });

  ctx.save();
  ctx.translate(W / 2 + cam.dx, H / 2 + cam.dy);
  ctx.scale(cam.scale, cam.scale);
  ctx.rotate(cam.roll * Math.PI / 180);
  ctx.translate(-W / 2, -H / 2);

  // ── 3. the scene ──
  try {
    const drawer = getScene(beat.beat.scene.type);
    drawer({
      ctx, W, H,
      t: tMs - beat.startMs,
      gT,
      gDur,
      beat,
      s: { ...beat.beat.scene },
      chapter,
      chapterIdx,
      speaking,
      wordTimes,
      words,
    });
  } catch (err) {
    // a scene throw must never kill the render — draw the designed fallback
    ctx.save();
    ctx.fillStyle = rgba(P.paperPanel, 0.94);
    ctx.fillRect(120, 420, W - 240, 240);
    ctx.strokeStyle = rgba(P.seal, 0.7);
    ctx.lineWidth = 2;
    ctx.strokeRect(120, 420, W - 240, 240);
    ctx.fillStyle = P.ink;
    ctx.font = '600 40px "Spectral"';
    const firstVo = beat.beat.vo.split('\n')[0] ?? '';
    wrap(ctx, firstVo, W - 320, 470, 46);
    ctx.font = '400 24px "IBM Plex Mono"';
    ctx.fillStyle = P.inkSoft;
    ctx.fillText(`scene fallback · ${beat.beat.scene.type}`, 160, 640);
    ctx.restore();
    if (process.env.FILM_DEBUG) console.error(`[scene ${beat.beat.scene.type}]`, err);
  }

  ctx.restore();

  // ── 4/5. screen-space chrome ──
  const dark = mood === 'dark';
  if (opts.showChrome !== false) {
    drawMasthead(ctx, W, FILM_NO, tMs, dark);
    drawProgress(ctx, W, tMs, tl.durationMs, tl.chapterStarts, dark);
  }

  // ── 6. captions ──
  drawCaptions(ctx, W, tl.captionLines as CaptionLine[], tMs);

  // ── 7. chapter cards + the page turn ──
  for (const card of tl.chapterCards) {
    if (tMs >= card.startMs && tMs < card.endMs) {
      drawChapterCard(ctx, W, H, {
        numeral: ROMAN[card.chapter] ?? String(card.chapter),
        title: SCRIPT[card.chapter].title,
        sub: SCRIPT[card.chapter].sub,
        tone: SCRIPT[card.chapter].tone,
        t: tMs - card.startMs,
        durMs: card.endMs - card.startMs,
        act: card.chapter,
        totalActs: SCRIPT.length - 1,
      });
      // the page-turn shadow sweeps during the card's entry
      const turnP = (tMs - card.startMs) / 420;
      if (turnP < 1) {
        ctx.save();
        ctx.globalAlpha = (1 - turnP) * 0.5;
        const g = ctx.createLinearGradient(0, 0, W * turnP, 0);
        g.addColorStop(0, rgba('#2A2118', 0.4));
        g.addColorStop(1, rgba('#2A2118', 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W * turnP + 2, H);
        ctx.restore();
      }
    }
  }

  // ── 8. the cut whip + finish ──
  if (cutAge < 200 && grp.startMs > 0 && !inChapterCard(tl, tMs)) {
    whipSmear(ctx, W, H, cam.smear, cam.smearDir);
  }
  deckleVignette(ctx, W, H, dark);
  paperGrain(ctx, W, H, 0.5);

  // the global open/close fades — frame 0 opens on the paper itself
  const fadeIn = Math.min(1, tMs / 600);
  const fadeOut = Math.min(1, (tl.durationMs - tMs) / 900);
  const f = Math.min(fadeIn, fadeOut);
  if (f < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - f;
    ctx.fillStyle = '#EFE7D6';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  dustMotes(ctx, W, H, tMs, 6);
  void CHANNEL;
}

function cameraFamily(sceneType: string): string {
  if (sceneType === 'letterCold' || sceneType === 'epigram') return 'letter';
  if (sceneType === 'hostFrame' || sceneType === 'kitchenTable') return 'figure';
  if (sceneType === 'ownershipClock' || sceneType === 'clockHowTo') return 'clock';
  if (sceneType === 'caseFile' || sceneType === 'statutePlate') return 'data';
  return 'data';
}

function inChapterCard(tl: Timeline, tMs: number): boolean {
  return tl.chapterCards.some((c) => tMs >= c.startMs && tMs < c.endMs);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number, x: number, size: number): void {
  const words = text.split(' ');
  const rows: string[] = [];
  let cur = '';
  for (const w of words) {
    const t2 = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t2).width > maxW && cur) { rows.push(cur); cur = w; } else cur = t2;
  }
  if (cur) rows.push(cur);
  rows.slice(0, 4).forEach((r, i) => ctx.fillText(r, x + 40, 500 + i * 52));
}
