/**
 * THE FINE PRINT — the director. The per-frame composition.
 *
 * Paint order (one light, one material, every frame):
 *   1. the paper world (mood wash + window shaft + desk band) — the far layer
 *   2. the camera transform (design space → screen; content is shifted + scaled
 *      to make room for the presenter when the presenter is on)
 *   3. the pointing leader line (UNDER the content, so it never covers text)
 *   4. the scene drawer (from the registry)
 *   5. camera restore → screen space
 *   6. the 3D PRESENTER (pre-rendered Cycles sprite clips; screen space, the near layer)
 *      + the focal pool + focus brackets on what it points at
 *   7. chrome: masthead + folio + timecode + progress rail; source tags
 *   8. captions (word-synced)
 *   9. chapter cards — a real PAGE TURN: the card is clipped to one side of the
 *      fold, so two scenes are never seen at full strength together
 *  10. whip smear (hard cuts) · deckle vignette · paper grain · fades
 */

import { loadFonts, P, rgba, glowBlob } from './palette.ts';
import { cam, camFrame, pageTurn } from './camera.ts';
import { paintPaper, paperGrain, deckleVignette, whipSmear, dustMotes, drawSourceTags } from './vfx.ts';
import { groupIndexOf, type Timeline } from './timeline.ts';
import { getScene } from './scenes.ts';
import { drawMasthead, drawProgress, drawChapterCard, CHANNEL } from './chrome.ts';
import { drawCaptions, type CaptionLine } from './captions.ts';
import { SCRIPT, FILM_NO } from '../script/script-data.ts';
import { state as layoutState, PRESENTER_SHIFT, CONTENT_SCALE, focusFor, type Focus } from './layout.ts';
import { drawPresenter, tipPosition, handPosition, loadAtlas, clipName } from './figure3d.ts';
import {
  presenterMode, presenterState, entryState, presenterAlpha, scheduleFor,
  PRESENTER_X, PRESENTER_FEET_Y, PRESENTER_H, presenterHeight, pointClipFor, type PresenterState, type Event,
} from './presenter.ts';
import { beatBoxes, type Rect } from './probe.ts';
import { resolveTarget } from './narration.ts';
import { easeInOutSine, easeOutCubic, clamp01 } from './easing.ts';
import { installTextRecorder } from './textbox.ts';

installTextRecorder();

export interface DirectorOpts {
  width: number;
  height: number;
  showChrome?: boolean;
  dark?: boolean; // render in the dark study look (rarely; scenes decide)
}

interface GroupInfo { startMs: number; endMs: number; i0: number; i1: number }

/** precompute scene groups (consecutive beats sharing a sceneKey) */
export function computeGroups(tl: Timeline): GroupInfo[] {
  const groups: GroupInfo[] = [];
  let i = 0;
  while (i < tl.beats.length) {
    const key = tl.beats[i].beat.scene.sceneKey;
    let j = i;
    while (j + 1 < tl.beats.length && tl.beats[j + 1].beat.scene.sceneKey === key) j++;
    groups.push({ startMs: tl.beats[i].startMs, endMs: tl.beats[j].endMs, i0: i, i1: j });
    i = j + 1;
  }
  return groups;
}

const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const CARD_IN = 560;      // the fold sweeps across in…
const CARD_OUT = 640;     // …and lifts off in

/** index of the beat covering t, or of the next beat (clamped) */
export function beatIndexAt(tl: Timeline, tMs: number): number {
  const bs = tl.beats;
  let lo = 0, hi = bs.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const b = bs[mid];
    if (tMs < b.startMs) hi = mid - 1;
    else if (tMs >= b.endMs) lo = mid + 1;
    else return mid;
  }
  return Math.min(bs.length - 1, Math.max(0, lo));
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  tl: Timeline,
  tMs: number,
  W: number,
  H: number,
  opts: DirectorOpts = { width: W, height: H }
): void {
  loadFonts();
  layoutState.sources.length = 0;
  layoutState.rects.length = 0;

  // ── which beat, and what the chapter card reveals ──
  const card = tl.chapterCards.find((c) => tMs >= c.startMs && tMs < c.endMs) ?? null;
  let beatIdx = beatIndexAt(tl, tMs);
  let sceneT = tMs;
  let cardP = -1; // 0..1 through the card's life
  if (card) {
    const ct = tMs - card.startMs;
    const nextIdx = Math.max(0, tl.beats.findIndex((b) => b.chapter === card.chapter));
    if (ct < CARD_IN) { beatIdx = Math.max(0, nextIdx - 1); sceneT = card.startMs - 1; }   // the outgoing scene, frozen
    else beatIdx = Math.min(tl.beats.length - 1, nextIdx);                                 // the incoming scene, building
    cardP = ct / (card.endMs - card.startMs);
  }
  const beat = tl.beats[beatIdx];
  if (!beat) return;
  const chapter = beat.chapterSpec;
  const chapterIdx = beat.chapter;
  const groups = computeGroups(tl);
  const beatGroupIdx = groupIndexOf(tl, beatIdx);
  const grp = groups[Math.min(beatGroupIdx, groups.length - 1)];
  const gT = Math.max(0, sceneT - grp.startMs);
  const gDur = grp.endMs - grp.startMs;
  const cutAge = sceneT - grp.startMs;

  // word sync (beat-local)
  const wordTimes: number[] = [];
  const words: string[] = [];
  for (const sent of beat.sentences) {
    for (const w of sent.words) {
      wordTimes.push(Math.max(0, w.t - beat.startMs));
      words.push(w.w);
    }
  }
  const speaking = sceneT >= beat.startMs + beat.speakStartMs && sceneT < beat.startMs + beat.speakEndMs;

  // the sentence nod anchor (the most recent sentence onset)
  let nodAt = -1;
  for (const s of beat.sentences) {
    const local = s.startMs - beat.startMs;
    if (local <= sceneT - beat.startMs) nodAt = Math.max(nodAt, local);
  }

  // ── the presenter plan (before anything is drawn) ──
  const type = beat.beat.scene.type;
  const mode = presenterMode(type);
  const pres = mode === 'lane';
  const tLocal = sceneT - beat.startMs;
  const pAlpha = presenterAlpha(tl, beatIdx, tLocal, mode);
  const pst: PresenterState = pres ? presenterState(tl, beatIdx, Math.max(0, tLocal), entryState(tl, beatIdx - 1)) : { clip: 'idle', frame: 1, phase: 'loop', event: null };
  const gesturing = pres && pst.event !== null && pst.phase !== 'loop';

  // ── 1/2. the camera, then the paper (the paper follows the trucks: parallax) ──
  const mood = (chapter.mood as 'paper' | 'law' | 'engine' | 'seal' | 'steel' | 'clock' | 'dark') ?? 'paper';
  const evAbs: number[] = [];
  for (let j = grp.i0; j <= grp.i1; j++) for (const e of scheduleFor(tl, j).events) evAbs.push(tl.beats[j].startMs + e.t);
  camFrame(gT, gDur, cameraFamily(type), cutAge, beatGroupIdx + chapterIdx, { nodAt: nodAt >= 0 ? nodAt : undefined, events: evAbs, tMs: sceneT, pres: mode !== 'none' });
  paintPaper(ctx, W, H, mood, tMs, { dx: cam.dx, dy: cam.dy });

  const C = W / 2 + (pres ? PRESENTER_SHIFT : 0);
  const k = (pres ? CONTENT_SCALE : 1) * cam.scale;
  const toScreen = (d: { x: number; y: number }) => ({ x: C + cam.dx + (d.x - W / 2) * k, y: H / 2 + cam.dy + (d.y - H / 2) * k });
  const toDesign = (p: { x: number; y: number }) => ({ x: W / 2 + (p.x - C - cam.dx) / k, y: H / 2 + (p.y - H / 2 - cam.dy) / k });
  layoutState.shift = pres ? PRESENTER_SHIFT : 0;
  layoutState.scale = k;
  layoutState.presenter = pres;
  layoutState.camKinds = cam.kinds;
  layoutState.lane = null;

  // the pointing target (screen) and the elevation clip that aims at it
  let clip = pst.clip;
  let target: { x: number; y: number } | null = null;
  let focusBox = { hx: 150, hy: 84 };
  let focus: Focus | null = null;   // the design-space region the brackets enclose
  if (pres && clip === 'point') {
    // what the gesture points at: the element the narration names at this moment, else the event's scene focus
    focus = (pst.event && resolveTarget(tl, beatIdx, pst.event)) || focusFor(type, beat.beat.scene as Record<string, unknown>);
    focusBox = { hx: focus.hx, hy: focus.hy };
    target = toScreen({ x: focus.x, y: focus.y });
    const pm = loadAtlas().clips['point_0_y+25'];
    const kk = presenterHeight(type) / (loadAtlas().figureM * (pm.h / loadAtlas().heightM));
    const shoulder = { x: PRESENTER_X - (pm.w * kk) / 2 + pm.shoulder![0] * kk, y: PRESENTER_FEET_Y - pm.feetY * kk + pm.shoulder![1] * kk };
    if (clip === 'point') clip = pointClipFor(shoulder, target);
  }
  // the leader and brackets appear as the arm REACHES (frame 9 of 16), never before the arm moves;
  // on the back-play they fade out within the first half of the retract (frame 15 → 11), so nothing
  // stays on screen once the hand has left it
  const pointP = gesturing && pst.event?.clip === 'point'
    ? pst.phase === 'fwd' ? clamp01((pst.frame - 8) / 5) : pst.phase === 'hold' ? 1 : pst.phase === 'revout' ? clamp01((pst.frame - 11) / 4) : 0
    : 0;
  // the fingertip on THIS frame (it follows the hand through the reach and the back-play)
  const tip = pres && pointP > 0 && target ? tipNow(clip, pst.frame, presenterHeight(type)) : null;

  const outer = ctx.getTransform();   // what the caller had (the QA tools pre-scale the context)
  ctx.save();
  ctx.translate(C + cam.dx, H / 2 + cam.dy);
  ctx.scale(k, k);
  ctx.rotate(cam.roll * Math.PI / 180);
  ctx.translate(-W / 2, -H / 2);

  // ── 4. the scene ──
  layoutState.zone = 'scene';
  try {
    const drawer = getScene(type);
    drawer({
      ctx, W, H,
      t: sceneT - beat.startMs,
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
    ctx.fillRect(560, 420, W - 700, 240);
    ctx.strokeStyle = rgba(P.seal, 0.7);
    ctx.lineWidth = 2;
    ctx.strokeRect(560, 420, W - 700, 240);
    ctx.fillStyle = P.ink;
    ctx.font = '600 40px "Spectral"';
    const firstVo = beat.beat.vo.split('\n')[0] ?? '';
    wrap(ctx, firstVo, W - 800, 600, 470, 46);
    ctx.font = '400 24px "IBM Plex Mono"';
    ctx.fillStyle = P.inkSoft;
    ctx.fillText(`scene fallback · ${type}`, 600, 640);
    ctx.restore();
    if (process.env.FILM_DEBUG) console.error(`[scene ${type}]`, err);
  }

  ctx.restore();
  // a scene that threw may have left state on the stack: re-assert screen space explicitly
  ctx.setTransform(outer);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'rgba(0,0,0,0)';
  ctx.setLineDash([]);

  // ── 6. the presenter (screen space) ──
  if (pres && pAlpha > 0) {
    const bbox = drawPresenter(ctx, { clip, yaw: 25, frame: pst.frame, x: PRESENTER_X, feetY: PRESENTER_FEET_Y, height: presenterHeight(type), alpha: pAlpha });
    // the figure's body + pointing arm, for the layout QA (text must never enter this box)
    layoutState.lane = { x0: Math.max(0, PRESENTER_X - 115), x1: LANE_RIGHT_ARM(clip), y0: bbox.y0, y1: bbox.y1 };
  }

  // when the host braces on the desk, the desk is there: a lectern whose top meets the hands
  if (pres && clip === 'brace' && pst.phase !== 'rev' && pAlpha > 0) {
    const topY = PRESENTER_FEET_Y - (0.96 / 1.72) * presenterHeight(type);
    ctx.save();
    ctx.globalAlpha = pAlpha;
    ctx.fillStyle = '#4A3A2A';
    ctx.fillRect(96, topY + 14, 440, PRESENTER_FEET_Y - topY - 14);
    ctx.fillStyle = '#B8946A';
    ctx.fillRect(96, topY, 440, 14);
    ctx.fillStyle = rgba('#E3C89A', 0.55);
    ctx.fillRect(96, topY, 440, 3);
    ctx.restore();
  }

  // the focal pool — one warm pool of light on what is being pointed at (multiply: it tints, never veils)
  // + focus brackets sized from the element's REAL bounds + a leader routed around every word
  if (target && pointP > 0 && pres && focus) {
    const bb = beatBoxes(tl, beatIdx);
    const R = focus;
    const B = unionBox({ x0: R.x - R.hx, y0: R.y - R.hy, x1: R.x + R.hx, y1: R.y + R.hy }, bb);
    const c = toScreen({ x: (B.x0 + B.x1) / 2, y: (B.y0 + B.y1) / 2 });
    const hx = ((B.x1 - B.x0) / 2) * k, hy = ((B.y1 - B.y0) / 2) * k;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    const pulse = 0.9 + 0.1 * Math.sin(tMs / 900);
    glowBlob(ctx, c.x, c.y, Math.max(300, hx * 1.1), '#C9A24A', 0.55 * pointP * pulse);
    ctx.restore();
    // focus brackets — corner marks around the whole element. The box is drawn at its FINAL size from the
    // first frame it is visible (never scaled about its centre, so no stroke ever crosses the enclosed
    // text): the corner arms grow out of the corners and the faint outline fades in with them.
    const bx0 = toScreen({ x: B.x0, y: 0 }).x;   // the bracket's left edge (screen)
    // ONE threshold for "the finger is at the bracket": within LEADER_MIN_GAP of the left edge the finger
    // already touches the bracket — no leader is drawn and the left side is left open so it enters it
    const openLeft = !!tip && tip.x > bx0 - LEADER_MIN_GAP;
    // the arms grow out of the corners on the reach only — the back-play keeps the full bracket and just fades it
    const arm = 22 * (pst.phase === 'fwd' ? easeOutCubic(clamp01(pointP)) : 1);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(P.seal, 0.9 * pointP);
    // the faint outline: all four sides, or three (top, right, bottom) when the finger sits on the left edge
    ctx.globalAlpha = 0.32 * pointP;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (openLeft) { ctx.moveTo(-hx, -hy); ctx.lineTo(hx, -hy); ctx.lineTo(hx, hy); ctx.lineTo(-hx, hy); }
    else ctx.rect(-hx, -hy, hx * 2, hy * 2);
    ctx.stroke();
    // the corner marks: each arm runs along the box edge, from the corner inwards
    ctx.globalAlpha = 1;
    ctx.lineWidth = 3;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      ctx.beginPath();
      ctx.moveTo(sx * hx - sx * arm, sy * hy);
      ctx.lineTo(sx * hx, sy * hy);
      if (!(openLeft && sx < 0)) ctx.lineTo(sx * hx, sy * hy - sy * arm);   // open left: horizontal arms only
      ctx.stroke();
    }
    ctx.restore();
    // the leader — a dashed line from the finger to the bracket edge, routed around every
    // text box of the scene (the lane is text-free, so the first stretch is always clear)
    const gap = tip ? (bx0 - tip.x) : Infinity;
    if (tip && gap >= LEADER_MIN_GAP) {   // closer than this the finger already touches the bracket: no leader needed
      const obstacles = bb.texts.filter((b) => b.zone === 'scene' && !insideBox(b, B)).map((b) => grow(b, 10));
      const route = routeLeader(toDesign(tip), B, obstacles);
      if (route) {
        const pts = route.map(toScreen);
        const total = polyLen(pts);
        // full length from the end of the reach: on the back-play the leader fades where it lies (never short of the bracket)
        const want = total * easeOutCubic(pst.phase === 'fwd' ? clamp01(pointP * 1.3) : 1);
        ctx.save();
        ctx.strokeStyle = rgba(P.seal, 0.8 * pointP);   // fades with the bracket on the back-play
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.setLineDash([9, 9]);
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        let acc = 0, last = pts[0], dir = { x: 1, y: 0 };
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          const len = Math.hypot(b.x - a.x, b.y - a.y);
          dir = { x: (b.x - a.x) / (len || 1), y: (b.y - a.y) / (len || 1) };
          if (acc + len <= want) { ctx.lineTo(b.x, b.y); last = b; acc += len; }
          else { const f = (want - acc) / (len || 1); const m = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }; ctx.lineTo(m.x, m.y); last = m; acc = want; break; }
        }
        ctx.stroke();
        ctx.setLineDash([]);
        if (want >= total - 1) {   // the arrowhead lands on the bracket edge
          ctx.beginPath();
          ctx.moveTo(last.x, last.y);
          ctx.lineTo(last.x - dir.x * 14 - dir.y * 6, last.y - dir.y * 14 + dir.x * 6);
          ctx.moveTo(last.x, last.y);
          ctx.lineTo(last.x - dir.x * 14 + dir.y * 6, last.y - dir.y * 14 - dir.x * 6);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // the held letter (cold open): in every clip except the reading loop the 3D letter is not
  // in the sprite, so the engine parks the paper on the figure's wrist — it never pops away
  if (pres && type === 'letterCold' && clip !== 'hold' && pAlpha > 0) {
    const hp = handPosition({ clip, yaw: 25, frame: pst.frame, x: PRESENTER_X, feetY: PRESENTER_FEET_Y, height: presenterHeight(type) });
    if (hp) {
      ctx.save();
      ctx.globalAlpha = pAlpha;
      ctx.translate(hp.x, hp.y - 24);
      ctx.rotate(-0.16);
      ctx.fillStyle = 'rgba(36,29,18,0.28)';
      ctx.fillRect(-30, -19, 66, 48);
      ctx.fillStyle = '#F6F0E2';
      ctx.fillRect(-33, -22, 66, 48);
      ctx.strokeStyle = 'rgba(60,48,28,0.55)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-33, -22, 66, 48);
      ctx.fillStyle = 'rgba(60,48,28,0.35)';
      for (let i = 0; i < 4; i++) ctx.fillRect(-24, -10 + i * 8, 44 - (i % 2) * 14, 2);
      ctx.restore();
    }
  }

  // ── 7. screen-space chrome ──
  const dark = mood === 'dark';
  layoutState.zone = 'chrome';
  if (opts.showChrome !== false) {
    drawMasthead(ctx, W, FILM_NO, tMs, dark);
    drawProgress(ctx, W, tMs, tl.durationMs, tl.chapterStarts, dark);
  }
  layoutState.zone = 'sources';
  drawSourceTags(ctx, W);

  // ── 8. captions ──
  layoutState.zone = 'captions';
  drawCaptions(ctx, W, tl.captionLines as CaptionLine[], tMs);

  // ── 9. the chapter card — a page turn ──
  layoutState.zone = 'card';
  if (card) {
    const ct = tMs - card.startMs;
    const durMs = card.endMs - card.startMs;
    const outP = clamp01((ct - (durMs - CARD_OUT)) / CARD_OUT);
    const inP = clamp01(ct / CARD_IN);
    // the fold line: sweeps right across the entry, then lifts off left→right on the exit
    const edge = outP > 0 ? easeInOutSine(outP) * W : easeOutCubic(inP) * W;
    const pt = pageTurn(outP > 0 ? outP : inP);
    ctx.save();
    ctx.beginPath();
    if (outP > 0) ctx.rect(edge, 0, W - edge + 1, H); else ctx.rect(0, 0, edge + 1, H);
    ctx.clip();
    drawChapterCard(ctx, W, H, {
      numeral: ROMAN[card.chapter] ?? String(card.chapter),
      title: SCRIPT[card.chapter].title,
      sub: SCRIPT[card.chapter].sub,
      tone: SCRIPT[card.chapter].tone,
      t: ct,
      durMs,
      act: card.chapter,
      totalActs: SCRIPT.length - 1,
      wipe: true,
    });
    ctx.restore();
    // the fold: a curled lit edge on the card side, its shadow on the revealed side
    if (edge > 1 && edge < W - 1) {
      const dir = outP > 0 ? -1 : 1; // the card lies on the `dir` side of the edge
      const sh = ctx.createLinearGradient(edge, 0, edge - dir * 170, 0);
      sh.addColorStop(0, rgba('#2A2118', 0.26 + 0.2 * Math.sin(Math.PI * pt.foldX * 0.5 + Math.PI / 2)));
      sh.addColorStop(1, rgba('#2A2118', 0));
      ctx.save();
      ctx.fillStyle = sh;
      ctx.fillRect(dir > 0 ? edge - 170 : edge, 0, 170, H);
      ctx.strokeStyle = rgba('#FFF9EA', 0.9);
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(edge, 0); ctx.lineTo(edge, H); ctx.stroke();
      ctx.strokeStyle = rgba('#2A2118', 0.35);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(edge + dir * 5, 0); ctx.lineTo(edge + dir * 5, H); ctx.stroke();
      ctx.restore();
    }
  }

  // ── 10. the cut whip + finish ──
  if (cutAge < 200 && grp.startMs > 0 && !card) {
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

// ── focus geometry (design coordinates) ───────────────────────────────────────
type Box = { x0: number; y0: number; x1: number; y1: number };
/** screen px between the fingertip and the bracket's left edge at which the finger counts as touching the bracket:
 *  no leader below it, and the bracket's left side is drawn open */
const LEADER_MIN_GAP = 24;
const grow = (b: Box, m: number): Box => ({ x0: b.x0 - m, y0: b.y0 - m, x1: b.x1 + m, y1: b.y1 + m });
const inter = (a: Box, b: Box) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0;
const insideBox = (a: Box, b: Box) => a.x0 >= b.x0 - 2 && a.x1 <= b.x1 + 2 && a.y0 >= b.y0 - 2 && a.y1 <= b.y1 + 2;
const unionOf = (bs: Box[]): Box => ({ x0: Math.min(...bs.map((b) => b.x0)), y0: Math.min(...bs.map((b) => b.y0)), x1: Math.max(...bs.map((b) => b.x1)), y1: Math.max(...bs.map((b) => b.y1)) });

/** the bracket box: the union of every text box / shape / panel that meets the focus region, then
 *  widened until stable — any text within 22 px of the union (the 12 px pad + a 10 px clearance) and
 *  (and the panel that carries such a line with it) — then padded 12 px: no edge can fall between
 *  two close lines or sit within 10 px of a glyph box */
function unionBox(R: Box, bb: { texts: (Box & { zone: string })[]; shapes: Box[]; rects: Box[] }): Box {
  const texts = bb.texts.filter((b) => b.zone === 'scene');
  const panels: Box[] = [...bb.shapes, ...bb.rects];
  const hit = allHits(R, texts, panels);
  let U = hit.length ? unionOf(hit) : { ...R };
  for (let pass = 0; pass < 12; pass++) {
    // proximity is measured from texts and panels only — faint drop shadows and curves do not pull lines in
    const core = unionOf(hit.filter((b) => !bb.shapes.includes(b)));
    const nearT = texts.filter((b) => !hit.includes(b) && inter(b, grow(core, 22)));
    // a panel joins only when it carries a line that is already inside (its slab), never by mere proximity
    const inside = texts.filter((b) => hit.includes(b));
    const nearP = panels.filter((b) => !hit.includes(b) && inside.some((t) => insideBox(t, b)));
    if (!nearT.length && !nearP.length) break;
    hit.push(...nearT, ...nearP);
    U = unionOf(hit);
  }
  // final guard: no glyph box may sit within 12 px (design) of the bracket's stroke centreline, whatever drew
  // it in — a text box outside the union is absorbed unless it clears the union by 24 px (12 pad + 12)
  for (let pass = 0; pass < 12; pass++) {
    const tight = texts.filter((b) => !hit.includes(b) && inter(b, grow(U, 12 + 12)));
    if (!tight.length) break;
    hit.push(...tight);
    U = unionOf(hit);
  }
  return grow(U, 12);
}
function allHits(R: Box, texts: Box[], panels: Box[]): Box[] {
  return [...texts, ...panels].filter((b) => inter(b, R));
}

/** does segment p→q cross any obstacle? (Liang–Barsky) */
function segHits(p: { x: number; y: number }, q: { x: number; y: number }, obs: Box[]): boolean {
  for (const b of obs) {
    let t0 = 0, t1 = 1;
    const dx = q.x - p.x, dy = q.y - p.y;
    const clip = (num: number, den: number): boolean => {
      // Liang–Barsky: den < 0 is an ENTERING boundary (raises t0), den > 0 a LEAVING one (lowers t1)
      if (den === 0) return num >= 0;
      const t = num / den;
      if (den < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
      return true;
    };
    // clip(q, p): left, right, top, bottom boundaries
    if (clip(p.x - b.x0, -dx) && clip(b.x1 - p.x, dx) && clip(p.y - b.y0, -dy) && clip(b.y1 - p.y, dy)) return true;
  }
  return false;
}

/** the first polyline from the finger to the bracket box that crosses no text (design coordinates).
 *  The presenter's lane is text-free, so every route starts with a vertical or horizontal stretch
 *  inside it; then it runs to the bracket's left edge or over/under the element to its top edge. */
function routeLeader(tipD: { x: number; y: number }, B: Box, obs: Box[]): { x: number; y: number }[] | null {
  const L = { x: B.x0, y: (B.y0 + B.y1) / 2 }, T = { x: (B.x0 + B.x1) / 2, y: B.y0 }, Bo = { x: T.x, y: B.y1 };
  const near = { x: Math.max(B.x0, Math.min(B.x1, tipD.x)), y: Math.max(B.y0, Math.min(B.y1, tipD.y)) };
  const cands: { x: number; y: number }[][] = [
    [tipD, near],
    [tipD, { x: tipD.x, y: L.y }, L],
    [tipD, { x: B.x0 - 36, y: tipD.y }, { x: B.x0 - 36, y: L.y }, L],
    [tipD, { x: B.x0 - 12, y: L.y }, L],
  ];
  for (const off of [40, 64, 96, 140]) {
    if (T.x > tipD.x + 60) cands.push([tipD, { x: T.x, y: tipD.y }, T]);
    cands.push([tipD, { x: tipD.x, y: B.y0 - off }, { x: T.x, y: B.y0 - off }, T]);            // over the top
    cands.push([tipD, { x: tipD.x, y: B.y1 + off }, { x: Bo.x, y: B.y1 + off }, Bo]);          // under the bottom
    cands.push([tipD, { x: B.x0 - off, y: tipD.y }, { x: B.x0 - off, y: L.y }, L]);            // wider elbow
  }
  for (const path of cands) {
    let ok = true;
    for (let i = 1; i < path.length && ok; i++) ok = !segHits(path[i - 1], path[i], obs);
    if (ok) return path;
  }
  // nothing is clear: only the stretch inside the presenter's lane (always text-free)
  return [tipD, { x: Math.max(tipD.x + 20, Math.min(B.x0 - 12, 520)), y: tipD.y }];   // stays inside the lane
}

function polyLen(pts: { x: number; y: number }[]): number {
  let n = 0;
  for (let i = 1; i < pts.length; i++) n += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  return n;
}

/** the fingertip of a point clip on a given frame (screen): the clip's wrist on THAT frame plus the
 *  finger's reach at the held pose — the atlas records the wrist on every frame, the finger's end on
 *  the hold frame. Falls back to the held fingertip for clips without per-frame wrists. */
function tipNow(clip: string, frame: number, height: number): { x: number; y: number } | null {
  const a = loadAtlas();
  const m = a.clips[clipName(clip, 25)];
  if (!m?.tip || !m.hand?.length) return tipPosition({ clip, yaw: 25, x: PRESENTER_X, feetY: PRESENTER_FEET_Y, height });
  const k = height / (a.figureM * (m.h / a.heightM));
  const h = m.hand[Math.min(m.hand.length - 1, Math.max(0, frame - 1))];
  const hf = m.hand[m.hand.length - 1];
  const left = PRESENTER_X - (m.w * k) / 2, top = PRESENTER_FEET_Y - m.feetY * k;
  return { x: left + (h[0] + (m.tip[0] - hf[0])) * k, y: top + (h[1] + (m.tip[1] - hf[1])) * k };
}

/** where the pointing arm reaches on screen (the lane's right edge for wide clips) */
function LANE_RIGHT_ARM(clip: string): number {
  return clip.startsWith('point') || clip === 'present' || clip === 'shrug' || clip === 'react' ? 545 : 470;
}

function cameraFamily(sceneType: string): string {
  if (sceneType === 'letterCold' || sceneType === 'epigram') return 'letter';
  if (sceneType === 'hostFrame' || sceneType === 'kitchenTable') return 'figure';
  if (sceneType === 'ownershipClock' || sceneType === 'clockHowTo') return 'clock';
  if (sceneType === 'caseFile' || sceneType === 'statutePlate') return 'data';
  return 'data';
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number, x: number, y0: number, size: number): void {
  const words = text.split(' ');
  const rows: string[] = [];
  let cur = '';
  for (const w of words) {
    const t2 = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t2).width > maxW && cur) { rows.push(cur); cur = w; } else cur = t2;
  }
  if (cur) rows.push(cur);
  rows.slice(0, 4).forEach((r, i) => ctx.fillText(r, x + 40, y0 + 30 + i * 52));
}
