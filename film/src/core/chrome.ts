/**
 * THE FINE PRINT — the frame chrome: masthead, folio, progress rail,
 * chapter cards. The previous film's chrome was navy-glass pills and a
 * gold progress bar; this film's chrome is ENGRAVED PRINT hardware:
 * a mono masthead with a seal rule, a folio/timecode chip, and a ledger
 * rule progress rail with chapter ticks.
 */

import { P, rgba, rr, face, FONT_MONO, FONT_UI, FONT_DISPLAY, untrack, tracked, mixHex } from './palette.ts';
import { clamp01, easeOutCubic, seg } from './easing.ts';
import { waxSeal } from './vfx.ts';

export const CHANNEL = 'THE DATA DESK';

/** masthead — top-left: seal rule + mono caps + film folio */
export function drawMasthead(
  ctx: CanvasRenderingContext2D, W: number, filmNo: number, t: number, dark = false
): void {
  const ink = dark ? '#E7DCC4' : P.ink;
  ctx.save();
  // the seal rule
  ctx.fillStyle = P.seal;
  ctx.fillRect(64, 56, 26, 7);
  // masthead
  tracked(ctx, 27, 600, 0.22, FONT_MONO);
  ctx.fillStyle = ink;
  ctx.fillText(CHANNEL, 104, 68);
  untrack(ctx);
  // the folio — "FILM №11 · THE FINE PRINT"
  tracked(ctx, 21, 500, 0.16, FONT_MONO);
  ctx.fillStyle = rgba(dark ? '#B7A98C' : P.inkFaint, 0.95);
  const label = `FILM №${filmNo} · THE FINE PRINT`;
  ctx.fillText(label, 104, 98);
  untrack(ctx);
  // timecode chip top-right (the evidence register)
  const mm = Math.floor(t / 60000);
  const ss = Math.floor((t % 60000) / 1000);
  const cs = Math.floor((t % 1000) / 100);
  const tc = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}.${cs}`;
  ctx.font = face(500, 22, FONT_MONO);
  ctx.textAlign = 'right';
  ctx.fillStyle = rgba(dark ? '#B7A98C' : P.inkFaint, 0.9);
  ctx.fillText(tc, W - 64, 66);
  ctx.textAlign = 'left';
  // the small folio diamond
  ctx.save();
  ctx.translate(W - 76, 60);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = P.seal;
  ctx.fillRect(-5, -5, 10, 10);
  ctx.restore();
  ctx.restore();
}

/** progress rail — a ledger rule with chapter ticks + red playhead */
export function drawProgress(
  ctx: CanvasRenderingContext2D, W: number, t: number, durMs: number,
  chapterStarts: number[], dark = false
): void {
  const y = 1052;
  const x0 = 64, x1 = W - 64;
  ctx.save();
  // the rail
  ctx.strokeStyle = rgba(dark ? '#8A7B5E' : P.rule, 0.85);
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  // chapter ticks
  for (const cs of chapterStarts) {
    const x = x0 + (x1 - x0) * clamp01(cs / durMs);
    ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7); ctx.stroke();
  }
  // elapsed (ink over rule)
  const px = x0 + (x1 - x0) * clamp01(t / durMs);
  ctx.strokeStyle = dark ? '#E7DCC4' : P.ink;
  ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(px, y); ctx.stroke();
  // the playhead — a small seal diamond
  ctx.save();
  ctx.translate(px, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = P.seal;
  ctx.fillRect(-6, -6, 12, 12);
  ctx.restore();
  ctx.restore();
}

/**
 * chapter card — the act break. Full paper field, giant roman numeral
 * in engraved outline (Spectral Light, double-stroke = engraving), the
 * act title, a wax seal, and the act's date range in mono. Enters with
 * a settle; exits by fading under the incoming scene (the page turned).
 */
export function drawChapterCard(
  ctx: CanvasRenderingContext2D, W: number, H: number,
  opts: {
    numeral: string; title: string; sub: string;
    tone: 'seal' | 'slate' | 'verdant' | 'gilt' | 'ink';
    t: number; durMs: number; act: number; totalActs: number;
    /** the director clips the card to the page-turn fold — no alpha fade (no double exposure) */
    wipe?: boolean;
  }
): void {
  const { numeral, title, sub, tone, t, durMs, act, totalActs } = opts;
  const inP = seg(t, 0, 520, easeOutCubic);
  const outP = seg(t, durMs - 420, durMs);
  const alpha = opts.wipe ? 1 : Math.min(inP, 1 - outP * 0.9);

  ctx.save();
  ctx.globalAlpha = alpha;

  // the full paper field
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#F6F1E7');
  g.addColorStop(1, P.paperBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // mood wash
  ctx.fillStyle = rgba(P[tone], 0.05);
  ctx.fillRect(0, 0, W, H);

  // the giant numeral — engraved: light fill + ink outline offset
  const nSize = 300;
  ctx.font = `300 ${nSize}px "Spectral"`;
  ctx.textAlign = 'center';
  const nx = W * 0.30, ny = H * 0.47;
  ctx.fillStyle = rgba(P[tone], 0.14);
  ctx.fillText(numeral, nx + 7, ny + 9);
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.strokeStyle = rgba(P.ink, 0.85);
  ctx.lineWidth = 2.4;
  ctx.strokeText(numeral, nx, ny);
  ctx.fillStyle = rgba(P[tone], 0.30);
  ctx.fillText(numeral, nx, ny);

  // act kicker
  ctx.textAlign = 'left';
  tracked(ctx, 30, 600, 0.3, FONT_MONO);
  ctx.fillStyle = P.seal;
  ctx.fillText(`ACT ${numeral.replace('0', '')} OF ${totalActs}`, W * 0.47, H * 0.30);
  untrack(ctx);

  // the title — display serif, large, two rows max
  ctx.font = `600 88px "Spectral"`;
  ctx.fillStyle = P.ink;
  const words = title.split(' ');
  const rows: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > 760 && cur) { rows.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) rows.push(cur);
  rows.forEach((r, i) => ctx.fillText(r, W * 0.47, H * 0.42 + i * 100));

  // the engraved rule + sub
  ctx.strokeStyle = P.rule;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W * 0.47, H * 0.47 + rows.length * 88); ctx.lineTo(W * 0.47 + 520, H * 0.47 + rows.length * 88); ctx.stroke();
  ctx.font = `400 28px "IBM Plex Mono"`;
  ctx.fillStyle = P.inkSoft;
  ctx.fillText(sub, W * 0.47, H * 0.47 + rows.length * 88 + 46, W - W * 0.47 - 120);

  // the wax seal — pressed when the card lands
  const sealP = seg(t, 240, 620);
  waxSeal(ctx, W * 0.47 + 560, H * 0.30 - 12, 44, sealP, { glyph: '§' });

  // act progress — small filled diamonds
  for (let i = 0; i < totalActs; i++) {
    ctx.save();
    ctx.translate(W * 0.47 + i * 44, H * 0.86);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i <= act - 1 ? P.seal : rgba(P.ink, 0.18);
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }

  ctx.textAlign = 'left';
  ctx.restore();
}

void mixHex; void FONT_UI; void FONT_DISPLAY; void rr;
