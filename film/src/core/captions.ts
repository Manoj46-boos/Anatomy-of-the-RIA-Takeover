/**
 * THE FINE PRINT — word-synced captions.
 * The previous film used a karaoke pill. This film sets captions as a
 * PRINTED CITATION line: Barlow SemiBold ink on a translucent paper
 * band with a hairline top rule; the ACTIVE word turns seal-red with a
 * fountain-pen underline drawing under it. No bubble chrome.
 */

import { P, rgba, face, FONT_UI, untrack, tracked } from './palette.ts';
import { clamp01, hash01 } from './easing.ts';
import { inkDrawOn } from './vfx.ts';

export interface CaptionWord { t: number; d: number; w: string }
export interface CaptionLine { start: number; end: number; words: CaptionWord[] }

const MAX_ROW_W = 1080;
const TWO_ROW_W = 1380;

/** build display rows from a caption line (clause-aware, 1–2 rows) */
/**
 * WORD-WINDOW KARAOKE — the v1 grammar that survives long sentences:
 * the line displays as a sliding window of ≤ 7 words; the active word
 * turns seal-red with the pen underline. Rows never overflow.
 */
export function captionRows(
  ctx: CanvasRenderingContext2D, line: CaptionLine, size = 42
): { words: CaptionWord[]; text: string; width: number; start: number; end: number }[][] {
  const words = line.words;
  let s = size;
  const windows: { words: CaptionWord[]; text: string; width: number; start: number; end: number }[] = [];
  ctx.font = face(700, s, FONT_UI); // measure at the heaviest weight so the row never re-flows
  let cur: CaptionWord[] = [];
  let curText = '';
  const flush = () => {
    if (!cur.length) return;
    windows.push({
      words: cur, text: curText,
      width: ctx.measureText(curText).width,
      start: cur[0].t, end: cur[cur.length - 1].t + Math.max(260, cur[cur.length - 1].d),
    });
    cur = []; curText = '';
  };
  for (const w of words) {
    const test = curText ? `${curText} ${w.w}` : w.w;
    if (cur.length >= 7 || (cur.length > 0 && ctx.measureText(test).width > 1240)) flush();
    cur.push(w);
    curText = curText ? `${curText} ${w.w}` : w.w;
  }
  flush();
  return windows.map((w2) => [w2]);
}

/**
 * drawCaptions — the full caption pass for time `t`.
 */
export function drawCaptions(
  ctx: CanvasRenderingContext2D, W: number, lines: CaptionLine[], t: number
): void {
  // find the active line
  let active: CaptionLine | null = null;
  for (const l of lines) {
    if (t >= l.start - 120 && t <= l.end + 240) { active = l; break; }
  }
  if (!active) return;

  const windows = captionRows(ctx, active, 42);
  // the window whose span contains t (or the nearest upcoming)
  let win = windows[windows.length - 1][0];
  for (const [w2] of windows) {
    if (t >= w2.start - 150 && t <= w2.end + 200) { win = w2; break; }
  }

  const size = 42;
  const age = t - active.start;
  const inP = clamp01(age / 200);
  const outP = clamp01((t - (active.end + 60)) / 240);
  const bandAlpha = inP * (1 - outP);

  ctx.save();
  ctx.globalAlpha = bandAlpha;
  ctx.font = face(600, size, FONT_UI);

  const rowH = size * 1.42;
  const baseY = 942;
  const bandW = win.width;
  const bx = (W - bandW) / 2 - 42;
  const bandTop = baseY - rowH - 4;
  ctx.fillStyle = rgba('#F6F1E4', 0.85);
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(bx, bandTop, bandW + 84, rowH + 18, 8)
    : ctx.rect(bx, bandTop, bandW + 84, rowH + 18);
  ctx.fill();
  ctx.strokeStyle = rgba(P.hairline, 0.9);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(bx + 12, bandTop);
  ctx.lineTo(bx + bandW + 72, bandTop);
  ctx.stroke();

  // window progress: words before the active word draw in full ink
  let x = (W - win.width) / 2;
  for (const cw of win.words) {
    const isActive = t >= cw.t && t < cw.t + Math.max(160, cw.d);
    const spoken = t >= cw.t;
    ctx.font = face(isActive ? 700 : 600, size, FONT_UI);
    ctx.font = face(700, size, FONT_UI);          // stable advance for every word
    const wWidth = ctx.measureText(cw.w + ' ').width;
    ctx.font = face(isActive ? 700 : 600, size, FONT_UI);
    ctx.fillStyle = isActive ? P.seal : spoken ? P.ink : rgba(P.inkSoft, 0.6);
    ctx.fillText(cw.w, x, baseY);
    if (isActive) {
      const wp = clamp01((t - cw.t) / Math.max(200, cw.d));
      inkDrawOn(ctx, wp, x, baseY + 10, wWidth * 0.92, 8, (c) => {
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(wWidth * 0.46, 3, wWidth * 0.92, 1);
      }, { col: P.seal, lw: 3.2, dir: 'ltr' });
    }
    x += wWidth;
  }
  ctx.restore();
  untrack(ctx);
}

/** collect all caption lines from the timeline (imported by timeline.ts) */
export function collectCaptions(beats: Array<{
  startMs: number; sentences: { startMs: number; audioDurMs: number; words: { t: number; d: number; w: string }[] }[];
}>): CaptionLine[] {
  const out: CaptionLine[] = [];
  for (const b of beats) {
    for (const s of b.sentences) {
      if (s.words.length) {
        out.push({ start: s.startMs, end: s.startMs + s.audioDurMs, words: s.words });
      }
    }
  }
  return out;
}

void tracked; void hash01;
