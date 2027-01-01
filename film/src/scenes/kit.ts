/**
 * THE FINE PRINT — the scene kit: shared visual grammar for every scene.
 * Kickers, display headlines, giant evidence numerals, pen arrows,
 * ledger rows, bracket pointers. Premium print grammar, not UI chrome.
 */

import { P, rgba, panel, rr, face, fitText, FONT_DISPLAY, FONT_MONO, FONT_UI, mixHex, untrack, tracked } from '../core/palette.ts';
import { clamp01, easeOutCubic, seg, countUp, microShake, stampPress } from '../core/easing.ts';
import { inkDrawOn, impactRing, highlighter, stampSlam } from '../core/vfx.ts';
import type { SceneCtx } from '../core/registry.ts';
import { state as layoutState, TITLE_MAX_W, recordRect } from '../core/layout.ts';

// ── kicker + title header (every scene opens the same way) ──────────────────
export function sceneHead(
  ctx: CanvasRenderingContext2D, s: SceneCtx,
  kicker: string, title: string,
  opts: { tone?: 'seal' | 'slate' | 'verdant' | 'gilt' | 'ink'; x?: number; y?: number; titleSize?: number; maxW?: number } = {}
): number {
  // y is floored at 140: the camera push (≤ 1.09×) lifts the kicker ~35 px, and the
  // screen-space masthead occupies y 56–98 — anything lower collides with it.
  const { tone = 'seal', x = s.W * 0.5, titleSize = 62 } = opts;
  // with the presenter on, the content column is narrower: titles wrap inside it
  const maxW = layoutState.presenter ? Math.min(opts.maxW ?? TITLE_MAX_W, TITLE_MAX_W) : (opts.maxW ?? s.W - 340);
  const y = Math.max(160, (opts.y ?? 160));   // below the masthead strip under the strongest camera push
  const inP = seg(s.gT, 80, 560, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = inP;
  ctx.textAlign = 'center';
  tracked(ctx, 26, 600, 0.28, FONT_MONO);
  ctx.fillStyle = P[tone];
  ctx.fillText(kicker.toUpperCase(), x, y);
  untrack(ctx);
  // title — display serif, auto 2-row
  ctx.font = face(600, titleSize, FONT_DISPLAY);
  const words = title.split(' ');
  const rows: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) { rows.push(cur); cur = w; } else cur = test;
  }
  if (cur) rows.push(cur);
  rows.forEach((r, i) => {
    ctx.fillStyle = P.ink;
    ctx.fillText(r, x, y + 62 + i * (titleSize * 1.16));
  });
  // the engraved underline draws on
  const uy = y + 62 + rows.length * (titleSize * 1.16) - 34;
  inkDrawOn(ctx, seg(s.gT, 260, 900, easeOutCubic), x - 150, uy, 300, 8, (c) => {
    c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(150, -2, 300, 2);
  }, { col: rgba(P[tone], 0.85), lw: 3.4, dir: 'ltr' });
  ctx.textAlign = 'left';
  ctx.restore();
  return y + 62 + rows.length * (titleSize * 1.16) + 10;
}

/** giant evidence numeral with count-up + label + optional source */
export function evidenceNumeral(
  ctx: CanvasRenderingContext2D, s: SceneCtx,
  x: number, y: number,
  value: string, label: string,
  opts: { size?: number; tone?: 'seal' | 'slate' | 'verdant' | 'gilt' | 'ink'; t0?: number; align?: CanvasTextAlign; source?: string; labelSize?: number; labelMaxW?: number } = {}
): void {
  const { size = 150, tone = 'seal', t0 = 300, align = 'left', source, labelSize = 30 } = opts;
  const p = countUp(s.gT, t0, 950);
  const display = numericCountUp(value, p);
  ctx.save();
  ctx.textAlign = align;
  const shake = microShake(s.gT, t0 + 920, 3);
  // the numeral — Spectral ExtraBold, tone-colored, engraved shadow
  ctx.font = face(800, size, FONT_DISPLAY);
  ctx.fillStyle = rgba('#3A2C18', 0.14);
  ctx.fillText(display, x + 5 + shake.dx, y + 6 + shake.dy);
  ctx.fillStyle = P[tone];
  ctx.fillText(display, x + shake.dx, y + shake.dy);
  // label
  ctx.font = face(600, labelSize, FONT_UI);
  ctx.fillStyle = P.inkSoft;
  if (opts.labelMaxW) fitText(ctx, label, x, y + 46, opts.labelMaxW, labelSize, 600, FONT_UI, P.inkSoft, 18);
  else ctx.fillText(label, x, y + 46);
  if (source) {
    ctx.font = face(400, 24, FONT_MONO);
    ctx.fillStyle = rgba(P.inkFaint, 0.95);
    ctx.fillText(source, x, y + 88);
  }
  ctx.textAlign = 'left';
  ctx.restore();
}

/** "$1.67T" / "107" / "89%" count-up: numbers ease, affixes stay */
function numericCountUp(value: string, p: number): string {
  const m = /^([^0-9]*)([0-9.,]+)(.*)$/.exec(value);
  if (!m || p >= 1) return value;
  const [, pre, num, post] = m;
  const target = parseFloat(num.replace(/,/g, ''));
  if (!isFinite(target)) return value;
  const decimals = (num.split('.')[1] ?? '').length;
  const v = target * p;
  const str = decimals ? v.toFixed(decimals) : Math.round(v).toString();
  return `${pre}${str}${post}`;
}

/** the pen arrow — a drawn arrow that travels (p: 0..1) */
export function penArrow(
  ctx: CanvasRenderingContext2D,
  x1: number, y1: number, x2: number, y2: number, p: number,
  col: string = P.seal, lw = 4
): void {
  if (p <= 0) return;
  const ex = x1 + (x2 - x1) * clamp01(p);
  const ey = y1 + (y2 - y1) * clamp01(p);
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(ex, ey); ctx.stroke();
  if (p >= 1) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - Math.cos(a - 0.42) * 18, ey - Math.sin(a - 0.42) * 18);
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - Math.cos(a + 0.42) * 18, ey - Math.sin(a + 0.42) * 18);
    ctx.stroke();
  }
  ctx.restore();
}

/** a ledger row — label left, value right, hairline rule beneath */
export function ledgerRow(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number,
  label: string, value: string,
  opts: { tone?: string; size?: number; mono?: boolean; p?: number; sub?: string } = {}
): void {
  const { tone = P.ink, size = 34, mono = false, p = 1, sub } = opts;
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha = p;
  ctx.font = face(600, size, FONT_UI);
  ctx.fillStyle = P.inkSoft;
  ctx.fillText(label, x, y);
  ctx.font = face(mono ? 600 : 700, size + 2, mono ? FONT_MONO : FONT_UI);
  ctx.fillStyle = tone;
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w, y);
  ctx.textAlign = 'left';
  ctx.strokeStyle = rgba(P.rule, 0.7);
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x, y + 16); ctx.lineTo(x + w * p, y + 16); ctx.stroke();
  if (sub) {
    ctx.font = face(400, 24, FONT_MONO);
    ctx.fillStyle = rgba(P.inkFaint, 0.95);
    ctx.fillText(sub, x, y + 46);
  }
  ctx.restore();
}

/** the folio stamp — used on case files and statutes */
export function folioStamp(
  ctx: CanvasRenderingContext2D, s: SceneCtx,
  cx: number, cy: number, text: string, w: number,
  t0: number, col: string = P.seal, sub?: string
): void {
  const pr = stampPress(s.t, t0);
  if (s.t < t0) return;
  stampSlam(ctx, cx, cy, text, w, col, pr, { sub });
  if (pr.landed && s.t - t0 < 60) impactRing(ctx, cx, cy, s.t, t0, col, 120);
}

/** a small paper tag with mono text (the evidence chip) */
export function evidenceChip(
  ctx: CanvasRenderingContext2D, text: string, x: number, y: number,
  opts: { tone?: string; size?: number } = {}
): number {
  const { tone = P.inkSoft, size = 26 } = opts;
  ctx.save();
  ctx.font = face(500, size, FONT_MONO);
  const w = ctx.measureText(text).width + 34;
  ctx.fillStyle = rgba(P.paperPanel, 0.92);
  rr(ctx, x, y, w, size + 22, 6);
  ctx.fill();
  recordRect(ctx, x, y, w, size + 22);
  ctx.strokeStyle = rgba(P.hairline, 0.9);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // the tone tick
  ctx.fillStyle = tone;
  ctx.fillRect(x + 12, y + (size + 22) / 2 - 8, 5, 16);
  ctx.fillStyle = P.ink;
  ctx.fillText(text, x + 26, y + (size + 22) / 2 + size * 0.36);
  ctx.restore();
  return w;
}

/** highlight a text row (the marker sweep) — returns the row's metrics */
export function highlightRow(
  ctx: CanvasRenderingContext2D, s: SceneCtx,
  text: string, x: number, y: number, size: number, t0: number,
  opts: { col?: string; weight?: number; family?: typeof FONT_DISPLAY | typeof FONT_UI | typeof FONT_MONO; fill?: string } = {}
): void {
  const { col = P.highlight, weight = 500, family = FONT_DISPLAY, fill = P.ink } = opts;
  ctx.font = face(weight, size, family);
  const w = ctx.measureText(text).width;
  const p = seg(s.gT, t0, t0 + 620, easeOutCubic);
  if (p > 0) highlighter(ctx, x - 6, y - size * 0.82, w + 12, size * 1.1, p, col);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

/** scene-level paper panel with entrance */
export function evidencePanel(
  ctx: CanvasRenderingContext2D, s: SceneCtx,
  x: number, y: number, w: number, h: number,
  opts: { r?: number; tint?: string; aged?: boolean; t0?: number; drop?: number } = {}
): void {
  const { t0 = 0, drop = 26 } = opts;
  const p = seg(s.gT, t0, t0 + 560, easeOutCubic);
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha = p;
  ctx.translate(0, (1 - p) * drop);
  panel(ctx, x, y, w, h, opts);
  ctx.restore();
}

/** the reusable stat bar (horizontal, engraved, with pen draw-on) */
export function statBar(
  ctx: CanvasRenderingContext2D, s: SceneCtx,
  x: number, y: number, w: number, h: number,
  frac: number, t0: number,
  fill: string, trackCol = rgba(P.paperDeep as string, 0.7)
): void {
  const p = seg(s.gT, t0, t0 + 900, easeOutCubic);
  ctx.fillStyle = trackCol;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (p > 0) {
    ctx.fillStyle = fill;
    rr(ctx, x, y, Math.max(4, w * frac * p), h, h / 2);
    ctx.fill();
    // the engraved end tick
    ctx.fillStyle = rgba('#FFFFFF', 0.25);
    rr(ctx, x, y, Math.max(4, w * frac * p), h * 0.42, h / 4);
    ctx.fill();
  }
}

void mixHex; void FONT_MONO; void stampSlam; void clamp01;
