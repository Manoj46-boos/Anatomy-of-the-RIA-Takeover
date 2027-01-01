/**
 * THE FINE PRINT — design system v1.0
 *
 * Where "Architecting Resilience" (the previous film) lived in a midnight
 * navy world with champagne-gold glow, this film inverts the entire value
 * structure: a WARM PAPER world — bone stock, ink, wax-seal oxblood,
 * verdigris, engraved gilt — the register of financial print journalism
 * and evidence documents. The film's subject IS a document (the
 * negative-consent letter), so the whole frame reads as a paper desk:
 * paper panels, engraved rules, stamps, highlights, redaction bars.
 *
 * Type: Spectral (editorial display serif) + Barlow (grotesque labels)
 * + IBM Plex Mono (statutes, case ids, dates, source tags — the evidence
 * register). All OFL, bundled in assets/fonts.
 */

import { recordRect, recordShape } from './layout.ts';
import { registerFont } from 'canvas';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

// ── fonts (registered once; every face ships with the repo) ─────────────────
const FONTS = [
  ['Spectral', 'Light', 300, 'Spectral-Light.ttf'],
  ['Spectral', 'Regular', 400, 'Spectral-Regular.ttf'],
  ['Spectral', 'Medium', 500, 'Spectral-Medium.ttf'],
  ['Spectral', 'SemiBold', 600, 'Spectral-SemiBold.ttf'],
  ['Spectral', 'Bold', 700, 'Spectral-Bold.ttf'],
  ['Spectral', 'ExtraBold', 800, 'Spectral-ExtraBold.ttf'],
  ['Barlow', 'Regular', 400, 'Barlow-Regular.ttf'],
  ['Barlow', 'Medium', 500, 'Barlow-Medium.ttf'],
  ['Barlow', 'SemiBold', 600, 'Barlow-SemiBold.ttf'],
  ['Barlow', 'Bold', 700, 'Barlow-Bold.ttf'],
  ['IBM Plex Mono', 'Regular', 400, 'IBMPlexMono-Regular.ttf'],
  ['IBM Plex Mono', 'Medium', 500, 'IBMPlexMono-Medium.ttf'],
  ['IBM Plex Mono', 'SemiBold', 600, 'IBMPlexMono-SemiBold.ttf'],
] as const;

let fontsReady = false;
export function loadFonts(): void {
  if (fontsReady) return;
  const dir = path.resolve(HERE, '../../assets/fonts');
  for (const [family, style, weight, file] of FONTS) {
    registerFont(path.join(dir, file), { family, style, weight: String(weight) });
  }
  fontsReady = true;
}

export const FONT_DISPLAY = 'Spectral';
export const FONT_UI = 'Barlow';
export const FONT_MONO = 'IBM Plex Mono';

/** canvas font shorthand: face(weight, size, family?) */
export type Family = typeof FONT_DISPLAY | typeof FONT_UI | typeof FONT_MONO;
export function face(weight: number, size: number, family: Family = FONT_UI, style = ''): string {
  const f = family === FONT_UI ? 'Barlow' : family === FONT_MONO ? 'IBM Plex Mono' : 'Spectral';
  return `${style}${style ? ' ' : ''}${weight} ${Math.round(size)}px "${f}"`;
}

// ── the palette ──────────────────────────────────────────────────────────────
export const P = {
  // the paper world — warm bone stock, never black
  paperTop: '#F5F0E6',
  paperBottom: '#E8DFCC',
  paperPanel: '#FCF9F1',
  paperDeep: '#DFD5BF', // recessed paper (folded, aged)
  desk: '#2E2418', // the walnut desk band at the frame bottom
  deskLit: '#54412C',

  // inks
  ink: '#221D14',
  inkSoft: '#57503E',
  inkFaint: '#9C9179',

  // engraved hardware
  hairline: '#C2B69C',
  rule: '#A79A7E',
  grid: '#C8BDA3',

  // the semantic four
  seal: '#96302A', // oxblood wax — sponsor / risk / the red line
  sealDeep: '#70211C',
  verdant: '#2E5C4A', // the client / controlled / you
  verdantDeep: '#1F4436',
  slate: '#33506B', // the law / statutes / regulation
  slateDeep: '#243B52',
  gilt: '#8C6F3F', // engraved bronze — money, hardware, clockwork
  giltBright: '#B5935A',

  // the marker
  highlight: '#F0D876',

  // paper-panel shadows (warm, never grey)
  shadow: '#241D12',
} as const;

export type Tone = 'ink' | 'seal' | 'verdant' | 'slate' | 'gilt';

export function toneMain(t: Tone): string { return P[t]; }
export function toneDeep(t: Tone): string {
  return t === 'seal' ? P.sealDeep : t === 'verdant' ? P.verdantDeep
    : t === 'slate' ? P.slateDeep : t === 'gilt' ? '#6B5228' : P.ink;
}
export function toneWash(t: Tone): string { return rgba(P[t], 0.09); }

// ── primitives ───────────────────────────────────────────────────────────────
export function rgba(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

export function mixHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (sa: number, sb: number) => Math.round(sa + (sb - sa) * t);
  return '#' + ((1 << 24) | (ch((pa >> 16) & 255, (pb >> 16) & 255) << 16)
    | (ch((pa >> 8) & 255, (pb >> 8) & 255) << 8) | ch(pa & 255, pb & 255)).toString(16).slice(1);
}

/** rounded rect path (caller fills/strokes) */
export function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  recordShape(ctx, x, y, w, h);
  const q = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q);
  ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q);
  ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}

/**
 * The PAPER PANEL — the film's card material. Aged stock with a warm
 * two-layer shadow to the LOWER-RIGHT (this film's light is upper-LEFT —
 * the opposite of the previous film's upper-right), a hairline rule, and
 * a faint deckle top-light. One light, one material, every frame.
 */
export function panel(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  opts: { r?: number; alpha?: number; border?: string; tint?: string; aged?: boolean } = {}
): void {
  const { r = 10, alpha = 1, border = P.hairline, tint, aged = false } = opts;
  recordRect(ctx, x, y, w, h);
  ctx.save();
  ctx.globalAlpha = alpha;
  // warm shadow pool — two passes to the lower-right (light from upper-left)
  ctx.fillStyle = rgba(P.shadow, 0.16);
  rr(ctx, x + 7, y + 10, w, h, r); ctx.fill();
  ctx.fillStyle = rgba(P.shadow, 0.10);
  rr(ctx, x + 4, y + 5, w, h, r); ctx.fill();
  // the stock
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, tint ?? P.paperPanel);
  g.addColorStop(1, aged ? mixHex(tint ?? P.paperPanel, P.paperDeep, 0.45) : mixHex(tint ?? P.paperPanel, P.paperDeep, 0.14));
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, r); ctx.fill();
  if (aged) {
    // faint age speckle along the lower edge
    ctx.fillStyle = rgba(P.gilt, 0.05);
    rr(ctx, x + 6, y + h - 10, w - 12, 8, 4); ctx.fill();
  }
  // the engraved hairline
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = border;
  rr(ctx, x, y, w, h, r); ctx.stroke();
  // top-light deckle — paper catching the window from the upper-left
  const tg = ctx.createLinearGradient(x, y, x, y + Math.min(h, 34));
  tg.addColorStop(0, rgba('#FFFDF4', 0.5));
  tg.addColorStop(1, rgba('#FFFDF4', 0));
  ctx.fillStyle = tg;
  rr(ctx, x + 1, y + 1, w - 2, Math.min(h, 34), r - 1); ctx.fill();
  ctx.restore();
}

/** tracked caps label (kickers, chips) */
export function tracked(ctx: CanvasRenderingContext2D, size: number, weight = 600, trackEm = 0.14, family: Family = FONT_UI): void {
  ctx.font = face(weight, size, family);
  try { (ctx as unknown as { letterSpacing?: string }).letterSpacing = `${(size * trackEm).toFixed(2)}px`; } catch { /* old engine */ }
}
export function untrack(ctx: CanvasRenderingContext2D): void {
  try { (ctx as unknown as { letterSpacing?: string }).letterSpacing = '0px'; } catch { /* noop */ }
}

/** text that auto-shrinks into maxW (floor-guarded) */
export function fitText(
  ctx: CanvasRenderingContext2D, text: string, x: number, y: number,
  maxW: number, size: number, weight = 600, family: Family = FONT_UI,
  fill: string = P.ink, floor = 22
): number {
  let s = size;
  ctx.font = face(weight, s, family);
  while (ctx.measureText(text).width > maxW && s > floor) {
    s -= 2;
    ctx.font = face(weight, s, family);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  return s;
}

/** measured wrap → rows */
export function wrap(
  ctx: CanvasRenderingContext2D, text: string, maxW: number, size: number,
  weight = 500, family: Family = FONT_UI
): string[] {
  ctx.font = face(weight, size, family);
  const words = text.split(/\s+/);
  const rows: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width <= maxW || !cur) cur = t;
    else { rows.push(cur); cur = w; }
  }
  if (cur) rows.push(cur);
  return rows;
}

/** pill chip — the paper label material (used sparingly; v1 was chip-heavy) */
export function chip(
  ctx: CanvasRenderingContext2D, text: string, x: number, y: number,
  opts: { size?: number; padX?: number; padY?: number; bg?: string; fg?: string; border?: string; weight?: number; mono?: boolean } = {}
): number {
  const { size = 30, padX = 20, padY = 11, bg = P.paperPanel, fg = P.ink, border = P.hairline, weight = 600, mono = false } = opts;
  tracked(ctx, size, weight, 0.08, mono ? FONT_MONO : FONT_UI);
  const tw = ctx.measureText(text).width;
  recordRect(ctx, x, y - size - padY, tw + padX * 2, size + padY * 2);
  const w = tw + padX * 2, h = size + padY * 2;
  ctx.save();
  ctx.fillStyle = rgba(P.shadow, 0.10);
  rr(ctx, x + 4, y + 6, w, h, h / 2); ctx.fill();
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = border;
  rr(ctx, x, y, w, h, h / 2); ctx.stroke();
  ctx.fillStyle = fg;
  ctx.fillText(text, x + padX, y + h / 2 + size * 0.36);
  ctx.restore();
  untrack(ctx);
  return w;
}

/** engraved horizontal rule with terminal serif ticks */
export function engravedRule(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number,
  opts: { grow?: number; col?: string; lw?: number; ticks?: boolean } = {}
): void {
  const { grow = 1, col = P.rule, lw = 2, ticks = true } = opts;
  if (grow <= 0) return;
  const wx = w * grow;
  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + wx, y); ctx.stroke();
  if (ticks) {
    ctx.beginPath();
    ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5);
    ctx.moveTo(x + wx, y - 5); ctx.lineTo(x + wx, y + 5);
    ctx.stroke();
  }
  ctx.restore();
}

/** soft warm glow blob (the window light pool; used sparingly on paper) */
export function glowBlob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.6, rgba(color, alpha * 0.35));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

// ── layout metrics (1920×1080 design grid) ───────────────────────────────────
export const M = {
  marginX: 120,
  titleY: 168,
  kickerY: 106,
  sourceY: 1006,
  captionY: 948,
  folioY: 74,
} as const;

/** everything below this Y belongs to captions + progress rail */
export const CAPTION_ZONE_TOP = 812;
