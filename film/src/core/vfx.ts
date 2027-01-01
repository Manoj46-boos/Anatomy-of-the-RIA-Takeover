/**
 * THE FINE PRINT — the VFX kit.
 * The previous film's effects were glow-based (motes, bokeh, light rays,
 * halos). This film's effects are PRESS-BASED — things done to paper:
 * ink that draws itself, rubber stamps, marker highlights, redaction
 * bars, wax seals, tally marks, pen-smear motion, and the light shaft
 * from the study window. All closed-form in t; scrub-safe.
 */

import { P, rgba, mixHex, rr, glowBlob } from './palette.ts';
import { clamp01, easeOutCubic, easeInOutSine, easeOutBack, hash01, invLerp, seg, lerp } from './easing.ts';
import { cam } from './camera.ts';
import { state } from './layout.ts';
import { createCanvas } from 'canvas';

// ── the paper world ──────────────────────────────────────────────────────────

/**
 * paintPaper — the base every frame shares. Warm bone wash + the walnut
 * desk band at the bottom + the study's window light from the UPPER-LEFT
 * (this film's one-light; the previous film lit from upper-right).
 * `mood` shifts the wash per chapter (law/scale/seal/steel/clock).
 */
export function paintPaper(
  ctx: CanvasRenderingContext2D, W: number, H: number,
  mood: 'paper' | 'law' | 'engine' | 'seal' | 'steel' | 'clock' | 'dark' = 'paper',
  t = 0,
  par: { dx?: number; dy?: number } = {}
): void {
  // the paper is the FAR layer: it follows the camera trucks at a third of the
  // content's rate, so a truck reads as parallax rather than a sliding image
  const px = (par.dx ?? 0) * 0.3, py = (par.dy ?? 0) * 0.3;
  // base wash
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, P.paperTop);
  g.addColorStop(1, P.paperBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // per-mood tint wash (whisper register — the paper keeps its bone)
  const tints: Record<string, [string, number]> = {
    paper: [P.gilt, 0.04],
    law: [P.slate, 0.05],
    engine: [P.verdant, 0.05],
    seal: [P.seal, 0.05],
    steel: [P.gilt, 0.06],
    clock: [P.slate, 0.06],
    dark: ['#221B13', 0.0],
  };
  const tn = tints[mood];
  if (tn) {
    ctx.fillStyle = rgba(tn[0], tn[1]);
    ctx.fillRect(0, 0, W, H);
  }

  ctx.save();
  ctx.translate(px, py);
  if (mood === 'dark') {
    // the sponsor's midnight study — deep walnut, never black
    const dg = ctx.createLinearGradient(0, 0, 0, H);
    dg.addColorStop(0, '#2B2118');
    dg.addColorStop(0.7, '#231B14');
    dg.addColorStop(1, '#1C1610');
    ctx.fillStyle = dg;
    ctx.fillRect(-40, -40, W + 80, H + 80);
    // one lamp pool from the upper-left — warm, restrained
    glowBlob(ctx, W * 0.22, H * 0.2, W * 0.34, '#E8C98F', 0.10 + 0.02 * Math.sin(t / 2600));
  } else {
    // the window light shaft — upper-left, warm, slow-breathing
    const breathe = 0.9 + 0.1 * Math.sin(t / 4200);
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const sh = ctx.createLinearGradient(0, 0, W * 0.55, H * 0.9);
    sh.addColorStop(0, rgba('#FFF7DF', 0.16 * breathe));
    sh.addColorStop(0.55, rgba('#FFF7DF', 0.05 * breathe));
    sh.addColorStop(1, rgba('#FFF7DF', 0));
    ctx.fillStyle = sh;
    ctx.fillRect(-40, -40, W + 80, H + 80);
    ctx.restore();

    // the desk band — walnut with a lit crest (where paper meets wood)
    const bandTop = H * 0.865;
    const dg = ctx.createLinearGradient(0, bandTop, 0, H);
    dg.addColorStop(0, P.deskLit);
    dg.addColorStop(0.18, P.desk);
    dg.addColorStop(1, '#241B12');
    ctx.fillStyle = dg;
    ctx.fillRect(-40, bandTop, W + 80, H - bandTop + 40);
    // the desk's lit front edge
    const eg = ctx.createLinearGradient(0, bandTop, 0, bandTop + 10);
    eg.addColorStop(0, rgba('#D9B98A', 0.34));
    eg.addColorStop(1, rgba('#D9B98A', 0));
    ctx.fillStyle = eg;
    ctx.fillRect(-40, bandTop, W + 80, 10);
    // faint wood grain
    ctx.strokeStyle = rgba('#16100A', 0.22);
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) {
      const wy = bandTop + 18 + i * ((H - bandTop - 26) / 9) + hash01(i * 3.3) * 8;
      ctx.beginPath();
      ctx.moveTo(-40, wy);
      ctx.bezierCurveTo(W * 0.3, wy + 3, W * 0.62, wy - 3, W + 40, wy + 1);
      ctx.stroke();
    }
  }
  ctx.restore();
  void easeOutCubic; void easeInOutSine; void easeOutBack; void invLerp; void mixHex;
}

/** paper grain — fibrous stock texture (deterministic; cached pattern) */
let grainTile: HTMLCanvasElement | OffscreenCanvas | null = null;
function getGrainTile(): HTMLCanvasElement | OffscreenCanvas {
  if (grainTile) return grainTile;
  const S = 224;
  const c = document_createCanvas(S, S);
  const x = c.getContext('2d')!;
  x.fillStyle = 'rgba(0,0,0,0)';
  x.fillRect(0, 0, S, S);
  // fibers: short faint strokes, two tones
  for (let i = 0; i < 560; i++) {
    const fx = hash01(i * 1.7) * S, fy = hash01(i * 3.1 + 9) * S;
    const len = 2 + hash01(i * 5.3) * 7;
    const ang = hash01(i * 7.7) * Math.PI;
    x.strokeStyle = hash01(i * 9.1) > 0.5 ? 'rgba(60,48,28,0.045)' : 'rgba(255,252,240,0.05)';
    x.lineWidth = 1;
    x.beginPath();
    x.moveTo(fx, fy);
    x.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
    x.stroke();
  }
  grainTile = c;
  return c;
}
// minimal local shim (node-canvas has no OffscreenCanvas)
function document_createCanvas(w: number, h: number): HTMLCanvasElement {
  return createCanvas(w, h) as unknown as HTMLCanvasElement;
}

export function paperGrain(ctx: CanvasRenderingContext2D, W: number, H: number, alpha = 0.5): void {
  const tile = getGrainTile();
  const pat = ctx.createPattern(tile as unknown as HTMLCanvasElement, 'repeat');
  if (!pat) return;
  // slide the grain a hair against the camera — the paper is an object
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(-((cam.dx * 0.12) % 224), -((cam.dy * 0.12) % 224));
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, W + 240, H + 240);
  ctx.restore();
}

/** deckle vignette — the print's own edge (warm, never grey) */
export function deckleVignette(ctx: CanvasRenderingContext2D, W: number, H: number, dark = false): void {
  const col = dark ? '#000000' : '#3A2C18';
  const g = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.42, W / 2, H * 0.5, H * 0.92);
  g.addColorStop(0, rgba(col, 0));
  g.addColorStop(1, rgba(col, dark ? 0.42 : 0.20));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/** dust motes in the window light — sparse, slow, warm (v1 used dense
 *  champagne motes; this is 3-4 drifting flecks, visible but quiet) */
export function dustMotes(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, n = 14): void {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const life = 11000 + hash01(i * 7.7) * 6000;
    const ph = ((t / life) + hash01(i * 3.3)) % 1;
    const depth = 0.35 + hash01(i * 5.1) * 0.6;
    const x = (W * 0.12 + hash01(i * 9.7) * W * 0.5 + Math.sin(t / 5200 + i * 2.7) * 40 * depth - cam.dx * 0.3 * depth + W) % W;
    const y = H * 0.1 + ph * H * 0.55 + Math.sin(t / 6800 + i) * 24 * depth - cam.dy * 0.3 * depth;
    const fade = Math.sin(ph * Math.PI);
    ctx.globalAlpha = 0.16 * fade * depth;
    ctx.fillStyle = '#E9D9AE';
    ctx.beginPath();
    ctx.arc(x, y, (1.4 + hash01(i * 2.3) * 1.8) * depth, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ── press-based VFX ──────────────────────────────────────────────────────────

/**
 * inkDrawOn — a stroke that draws itself like a fountain pen.
 * `p` = 0..1 progress. The `pathFn` receives a ctx already configured;
 * it should build the FULL path; we clip to a sweeping rect along the
 * path's bounding box so the reveal direction matches the pen.
 */
export function inkDrawOn(
  ctx: CanvasRenderingContext2D, p: number,
  x: number, y: number, w: number, h: number,
  pathFn: (c: CanvasRenderingContext2D) => void,
  opts: { col?: string; lw?: number; dir?: 'ltr' | 'rtl' | 'ttb' } = {}
): void {
  if (p <= 0) return;
  const { col = P.ink, lw = 3, dir = 'ltr' } = opts;
  ctx.save();
  ctx.beginPath();
  if (dir === 'ltr') ctx.rect(x, y, w * clamp01(p), h);
  else if (dir === 'rtl') ctx.rect(x + w * (1 - clamp01(p)), y, w * clamp01(p), h);
  else ctx.rect(x, y, w, h * clamp01(p));
  ctx.clip();
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pathFn(ctx);
  ctx.stroke();
  ctx.restore();
  // the pen nib — a tiny ink bead riding the reveal edge
  if (p < 1) {
    ctx.fillStyle = col;
    const nx = dir === 'rtl' ? x + w * (1 - p) : x + w * p;
    const ny = dir === 'ttb' ? y + h * p : y + h * 0.5;
    ctx.beginPath(); ctx.arc(nx, ny, lw * 0.75, 0, Math.PI * 2); ctx.fill();
  }
}

/**
 * stampSlam — the rubber stamp. Frame, caps text, rotation, ink bleed
 * that darkens unevenly after the press. `pr` from stampPress().
 */
export function stampSlam(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, text: string, w: number,
  col: string, pr: { scale: number; rot: number; bleed: number; landed: boolean },
  opts: { sub?: string; alpha?: number } = {}
): void {
  const { sub, alpha = 1 } = opts;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(pr.rot * Math.PI / 180);
  ctx.scale(pr.scale, pr.scale);
  const h = sub ? 118 : 92;
  // the stamp's ink body — uneven alpha for the bleed
  const inkAlpha = pr.landed ? lerp(0.82, 1, pr.bleed) : 0.9;
  ctx.strokeStyle = rgba(col, inkAlpha);
  ctx.lineWidth = 7;
  rr(ctx, -w / 2, -h / 2, w, h, 12);
  ctx.stroke();
  // inner rule
  ctx.lineWidth = 2.5;
  rr(ctx, -w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 7);
  ctx.stroke();
  // the text, tracked, stamp-face
  ctx.fillStyle = rgba(col, inkAlpha);
  ctx.textAlign = 'center';
  ctx.font = `600 ${Math.round(h * 0.42)}px "IBM Plex Mono"`;
  try { (ctx as unknown as { letterSpacing?: string }).letterSpacing = '6px'; } catch { /* noop */ }
  ctx.fillText(text, 0, sub ? -4 : h * 0.16);
  if (sub) {
    ctx.font = `500 ${Math.round(h * 0.2)}px "IBM Plex Mono"`;
    try { (ctx as unknown as { letterSpacing?: string }).letterSpacing = '3px'; } catch { /* noop */ }
    ctx.fillStyle = rgba(col, inkAlpha * 0.85);
    ctx.fillText(sub, 0, h * 0.3);
  }
  try { (ctx as unknown as { letterSpacing?: string }).letterSpacing = '0px'; } catch { /* noop */ }
  ctx.textAlign = 'left';
  // bleed speckle — ink pressed unevenly (deterministic)
  if (pr.landed) {
    for (let i = 0; i < 26; i++) {
      const sx = (hash01(i * 13.7) - 0.5) * w;
      const sy = (hash01(i * 7.3 + 5) - 0.5) * h;
      ctx.globalAlpha = alpha * 0.2 * pr.bleed * hash01(i * 3.1);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(sx, sy, 1 + hash01(i * 5.9) * 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * highlighter — the marker sweep across text already on the paper.
 * Sweeps left→right behind the glyph row; slight skew, rounded ends.
 */
export function highlighter(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, p: number,
  col: string = P.highlight
): void {
  if (p <= 0) return;
  const pw = w * clamp01(p);
  ctx.save();
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = col;
  ctx.beginPath();
  // a marker band with soft rounded caps and a 2° skew (a hand held it)
  ctx.moveTo(x, y + h * 0.14);
  ctx.lineTo(x + pw, y);
  ctx.lineTo(x + pw, y + h * 0.9);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** redaction bar — the document's censored strip (slate-ink, slides in) */
export function redactionBar(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, p: number
): void {
  if (p <= 0) return;
  const pw = w * easeOutCubic(clamp01(p));
  ctx.save();
  ctx.fillStyle = rgba('#1B1611', 0.88);
  rr(ctx, x, y, pw, h, 3);
  ctx.fill();
  ctx.restore();
}

/**
 * tallyMarks — the deal-count register: groups of five engraved strokes.
 * n = marks to show (0..~40), each draws on in sequence.
 */
export function tallyMarks(
  ctx: CanvasRenderingContext2D, x: number, y: number, n: number,
  col: string = P.ink, scale = 1, seed = 0
): { width: number; height: number } {
  const gap = 16 * scale, groupGap = 34 * scale;
  const sw = 30 * scale, sh = 26 * scale;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  ctx.lineWidth = 4.5 * scale;
  let drawn = 0;
  const groups = Math.ceil(n / 5);
  for (let g = 0; g < groups; g++) {
    const inGroup = Math.min(5, n - g * 5);
    const gx = x + g * groupGap;
    for (let k = 0; k < inGroup; k++) {
      const jitter = (hash01((g * 5 + k) * 3.1 + seed) - 0.5) * 4;
      const ang = k === 4 ? -0.9 : 0.06 * jitter; // the fifth crosses
      ctx.save();
      ctx.translate(gx + k * gap * 0.62, y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, -sh / 2);
      ctx.lineTo(0, sh / 2);
      ctx.stroke();
      ctx.restore();
      drawn++;
    }
    if (inGroup === 5) {
      // the diagonal close
      ctx.beginPath();
      ctx.moveTo(gx - 6 * scale, y + sh / 2);
      ctx.lineTo(gx + 4 * gap * 0.62 + 6 * scale, y - sh / 2);
      ctx.stroke();
    }
  }
  ctx.restore();
  return { width: groups * groupGap, height: sh };
}

/**
 * waxSeal — the pressed wax seal (the oxblood marker on case files).
 * p = press progress 0..1; grows from the press impact outward.
 */
export function waxSeal(
  ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, p: number,
  opts: { glyph?: '§' | '¶' | '№' | 'F' } = {}
): void {
  if (p <= 0) return;
  const s = 0.4 + 0.6 * easeOutBack(clamp01(p * 1.4));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // the wax disc — oxblood with a hot center
  const g = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#B0453C');
  g.addColorStop(0.7, P.seal);
  g.addColorStop(1, P.sealDeep);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  // the scalloped edge — pressed wax irregularity
  ctx.strokeStyle = rgba(P.sealDeep, 0.8);
  ctx.lineWidth = r * 0.07;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const wr = r * (0.96 + hash01(i * 3.7) * 0.06);
    ctx.beginPath();
    ctx.arc(0, 0, wr, a, a + 0.34);
    ctx.stroke();
  }
  // the glyph
  if (opts.glyph) {
    ctx.fillStyle = rgba('#F7E9D2', 0.85);
    ctx.font = `600 ${Math.round(r * 0.9)}px "Spectral"`;
    ctx.textAlign = 'center';
    ctx.fillText(opts.glyph, 0, r * 0.32);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

/** impact ring — the quiet press ripple (thinner + warmer than v1's) */
export function impactRing(
  ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number, t0: number,
  col: string = P.seal, maxR = 90, lw = 3
): void {
  const dt = t - t0;
  if (dt < 0 || dt > 460) return;
  const p = easeOutCubic(dt / 460);
  ctx.save();
  ctx.globalAlpha = (1 - p) * 0.5;
  ctx.strokeStyle = col;
  ctx.lineWidth = lw * (1 - p * 0.6);
  ctx.beginPath();
  ctx.ellipse(cx, cy, maxR * p, maxR * p * 0.62, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** engraved hatch fill — the print-economist shading (diagonal fine lines) */
export function hatchFill(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number,
  col: string, alpha = 0.5, gap = 9, grow = 1
): void {
  if (grow <= 0) return;
  ctx.save();
  ctx.beginPath(); rr(ctx, x, y, w, h, 3); ctx.clip();
  ctx.strokeStyle = rgba(col, alpha);
  ctx.lineWidth = 2;
  const span = (w + h) * grow;
  for (let d = -h; d < span; d += gap) {
    ctx.beginPath();
    ctx.moveTo(x + Math.max(0, d), y + Math.max(0, -d) * 0 + (d < 0 ? -d : 0));
    // simple 45° lines clipped by the rect
    const x0 = x + (d < 0 ? 0 : d);
    const y0 = y + (d < 0 ? -d : 0);
    const x1 = x + Math.min(w, d + h);
    const y1 = y0 + (x1 - x0);
    if (y1 > y + h) {
      const over = y1 - (y + h);
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1 - over, y + h);
    } else {
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** whip smear — the directional ink streak pass after a hard cut */
export function whipSmear(
  ctx: CanvasRenderingContext2D, W: number, H: number, smear: number, dir: number
): void {
  if (smear <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = smear * 0.5;
  ctx.globalCompositeOperation = 'multiply';
  const g = ctx.createLinearGradient(
    dir > 0 ? W * 0.25 : W * 0.75, 0, dir > 0 ? W : 0, 0
  );
  g.addColorStop(0, rgba('#F1E9D8', 1));
  g.addColorStop(1, rgba('#D8CDB4', 1));
  ctx.fillStyle = g;
  // three soft streak bands
  for (const [yc, hh, a] of [[0.3, 0.16, 0.5], [0.52, 0.24, 0.7], [0.74, 0.14, 0.4]] as const) {
    ctx.globalAlpha = smear * 0.35 * a;
    const bg = ctx.createLinearGradient(0, H * (yc - hh / 2), 0, H * (yc + hh / 2));
    bg.addColorStop(0, rgba('#F1E9D8', 0));
    bg.addColorStop(0.5, rgba('#D8CDB4', 1));
    bg.addColorStop(1, rgba('#F1E9D8', 0));
    ctx.fillStyle = bg;
    ctx.fillRect(dir > 0 ? W * 0.2 : 0, H * (yc - hh / 2), W * 0.8, H * hh);
  }
  ctx.restore();
}

/**
 * penTrail — a dotted ink trail a point travels along (used by flows:
 * the fee pipe, the CV wiring). p in 0..1.
 */
export function penTrail(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>, p: number,
  col: string = P.inkSoft, lw = 3, dot = 5
): void {
  if (p <= 0) return;
  // total polyline length
  let total = 0;
  const lens: number[] = [];
  for (let i = 1; i < pts.length; i++) {
    const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    lens.push(L); total += L;
  }
  const show = total * clamp01(p);
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const L = lens[i - 1];
    if (acc >= show) break;
    const frac = Math.min(1, (show - acc) / L);
    const ex = lerp(ax, bx, frac), ey = lerp(ay, by, frac);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke();
    // the traveling nib bead
    ctx.beginPath(); ctx.arc(ex, ey, dot, 0, Math.PI * 2); ctx.fill();
    acc += L;
  }
  ctx.restore();
}

/** the extrusion helper for this film's 3D grammar — a slab's side face */
export function slabSide(
  ctx: CanvasRenderingContext2D,
  pts: Array<[number, number]>, depth: number,
  topCol: string, sideCol: string
): void {
  if (state.record && pts.length) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const m = ctx.getTransform();
    const a = m.a ?? m.m11, b = m.b ?? m.m12, c = m.c ?? m.m21, d = m.d ?? m.m22, e = m.e ?? m.m41, f = m.f ?? m.m42;
    const q = [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]].map(([px, py]) => [a * px + c * py + e, b * px + d * py + f]);
    state.rects.push({ x0: q[0][0], y0: q[0][1], x1: q[1][0], y1: q[1][1] });
  }
  // top face
  ctx.fillStyle = topCol;
  ctx.beginPath();
  pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.closePath();
  ctx.fill();
  // extruded side (down-right, the desk light reads the right face)
  ctx.fillStyle = sideCol;
  ctx.beginPath();
  pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  const n = pts.length;
  ctx.lineTo(pts[n - 1][0] + depth, pts[n - 1][1] + depth);
  ctx.lineTo(pts[0][0] + depth, pts[0][1] + depth);
  ctx.closePath();
  ctx.fill();
}

/** motion-contrast helper: compute a scene's frame "freshness" score */
export function freshness(gT: number): number {
  // the first 900ms of a group are its most novel; decays to a floor
  return Math.max(0.25, 1 - gT / 9000);
}

/** the ARIA of act entries — a wash that breathes in with the chapter card */
export function actBreath(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, t0: number): void {
  const p = seg(t, t0, t0 + 900, easeInOutSine);
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha = (1 - p) * 0.5;
  ctx.fillStyle = '#F1E7D2';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/** source tag — the evidence register's citation line (mono, bottom-right).
 * Scenes call this inside the camera transform; it only RECORDS the text. The
 * director draws the collected tags in screen space after the presenter, so a
 * citation never slides under the 3D figure or off the right edge of the frame. */
export function sourceTag(ctx: CanvasRenderingContext2D, text: string, W: number, y = 1006): void {
  void ctx; void W; void y;
  if (!state.sources.includes(text)) state.sources.push(text);
}

/** draw the frame's source tags in screen space (called by the director) */
export function drawSourceTags(ctx: CanvasRenderingContext2D, W: number): void {
  let y = 1010;   // two lines fit between the caption band (≤ 962) and the progress rail (1052)
  for (let i = state.sources.length - 1; i >= 0; i--) {
    ctx.save();
    ctx.font = `400 24px "IBM Plex Mono"`;
    ctx.textAlign = 'right';
    // the register sits on the walnut desk band: light ink on dark wood (contrast ≥ 4.5:1)
    ctx.fillStyle = '#E6DAC0';
    const text = state.sources[i];
    const w = ctx.measureText(text).width;
    ctx.fillText(text, W - 64, y);
    ctx.fillStyle = rgba(P.giltBright, 0.95);
    ctx.fillRect(W - 64 - w - 18, y - 15, 6, 6);
    ctx.textAlign = 'left';
    ctx.restore();
    y -= 26;
  }
}

export { invLerp, seg, mixHex, rr };
