/**
 * THE FINE PRINT — the DOCUMENT scenes.
 * The letter (cold open), the statute, the epigram slams, the
 * denominator correction, the balcony, the letter's return, the end
 * card. These scenes stage PAPER as the protagonist: sheets, highlights,
 * stamps, redactions, engraved rules.
 */

import { registerScene } from '../core/registry.ts';
import { P, rgba, panel, rr, face, fitText, wrap, FONT_DISPLAY, FONT_MONO, FONT_UI, untrack, tracked, M } from '../core/palette.ts';
import { clamp01, seg, easeOutCubic, easeInOutSine, countUp, microShake } from '../core/easing.ts';
import {
  highlighter, inkDrawOn, stampSlam, redactionBar, waxSeal, sourceTag,
  impactRing, dustMotes, penTrail,
} from '../core/vfx.ts';
import { sceneHead, evidenceNumeral, evidenceChip, evidencePanel, statBar, penArrow } from './kit.ts';
import type { SceneCtx } from '../core/registry.ts';
import { recordShape } from '../core/layout.ts';

// ── helpers local to the document family ─────────────────────────────────────

/** a typed body line — mono, justified-left, optional highlight/underline */
function bodyLine(
  ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size = 27,
  opts: { fill?: string; weight?: number } = {}
): void {
  ctx.font = face(opts.weight ?? 400, size, FONT_MONO);
  ctx.fillStyle = opts.fill ?? rgba(P.ink, 0.86);
  ctx.fillText(text, x, y);
}

function letterSheet(
  ctx: CanvasRenderingContext2D, g: SceneCtx,
  x: number, y: number, w: number, h: number,
  opts: { tilt?: number } = {}
): void {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate((opts.tilt ?? 0) * Math.PI / 180);
  ctx.translate(-(x + w / 2), -(y + h / 2));
  // the shadow the sheet casts on the desk
  ctx.fillStyle = rgba('#241B0E', 0.20);
  rr(ctx, x + 12, y + 14, w, h, 6);
  ctx.fill();
  panel(ctx, x, y, w, h, { r: 6, aged: true });
  // letterhead
  ctx.font = face(600, 24, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  ctx.fillText('MERIDIAN PRIVATE WEALTH', x + 44, y + 62);
  ctx.font = face(400, 19, FONT_MONO);
  ctx.fillStyle = rgba(P.inkFaint, 0.95);
  ctx.fillText('CLIENT NOTICE · RE: ASSIGNMENT OF YOUR ADVISORY AGREEMENT', x + 44, y + 92);
  ctx.strokeStyle = P.rule;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 44, y + 108); ctx.lineTo(x + w - 44, y + 108); ctx.stroke();
  ctx.restore();
}

const CLAUSE = '"If we do not hear from you by the date below, we will assume you consent to the assignment of your advisory agreement to the new owner of this firm."';

function drawClause(
  ctx: CanvasRenderingContext2D, g: SceneCtx,
  x: number, y: number, w: number, size = 30, t0 = 400
): void {
  ctx.font = face(500, size, FONT_DISPLAY);
  const words = CLAUSE.split(' ');
  const rows: string[] = [];
  let cur = '';
  for (const word of words) {
    const test = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(test).width > w && cur) { rows.push(cur); cur = word; } else cur = test;
  }
  if (cur) rows.push(cur);
  const lh = size * 1.5;
  rows.forEach((row, i) => {
    const ry = y + i * lh;
    // the highlight sweeps row by row like a marker in a hand
    const rowT0 = t0 + i * 170;
    const p = seg(g.gT, rowT0, rowT0 + 540, easeOutCubic);
    const rw = ctx.measureText(row).width;
    if (p > 0) highlighter(ctx, x - 8, ry - size * 0.86, rw + 16, size * 1.14, p, P.highlight);
    ctx.fillStyle = P.ink;
    ctx.fillText(row, x, ry);
  });
  return;
}

// ── 1. THE LETTER (cold open) ────────────────────────────────────────────────
registerScene('letterCold', (g) => {
  const { ctx, W, H, s } = g;
  const stage = String(s.stage ?? 'desk');
  const sheetW = 880, sheetH = 560;
  const sx = (W - sheetW) / 2, sy = 150;
  const tilt = stage === 'desk' ? -1.2 : 0;

  // a sheet further back for depth (the desk is a stack of paper)
  ctx.save();
  ctx.globalAlpha = 0.5;
  panel(ctx, sx + 30, sy + 22, sheetW, sheetH, { r: 6, tint: '#F3ECDd'.toLowerCase(), aged: true });
  ctx.restore();

  letterSheet(ctx, g, sx, sy, sheetW, sheetH, { tilt });

  if (stage === 'desk') {
    // the opening: only the letterhead + the paragraph shape (redacted rows)
    for (let i = 0; i < 5; i++) {
      const rw = 620 - (i % 3) * 60;
      redactionBar(ctx, sx + 44, sy + 150 + i * 44, rw, 15, seg(g.gT, 120 + i * 130, 560 + i * 130, easeOutCubic));
    }
    bodyLine(ctx, 'GENTLE READER —', sx + 44, sy + 448, 24, { fill: rgba(P.inkFaint, 0.9) });
    dustMotes(ctx, W, H, g.t, 12);
    return;
  }

  // the clause text
  const clauseIn = seg(g.gT, 100, 500, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = clauseIn;
  drawClause(ctx, g, sx + 46, sy + 196, sheetW - 92, 29, 260);
  ctx.restore();

  // the annotation label beneath (honest, small)
  ctx.font = face(400, 21, FONT_MONO);
  ctx.fillStyle = rgba(P.inkFaint, 0.95);
  fitText(ctx, 'Representative language, illustrative. Mechanism: Investment Advisers Act §205(a)(2).', sx + 46, sy + sheetH - 52, sheetW - 92, 21, 400, FONT_MONO, rgba(P.inkFaint, 0.95), 15);

  // the date line the clause refers to
  ctx.font = face(500, 24, FONT_MONO);
  ctx.fillStyle = rgba(P.inkSoft, 0.9);
  ctx.fillText('Date below: ____________        Signed: ____________', sx + 46, sy + sheetH - 96);

  if (stage === 'clause') {
    // the red ASSIGNMENT stamp slams into the corner
    folioStampLocal(ctx, g, sx + sheetW - 170, sy + sheetH - 166, 'ASSIGNMENT', 300, 900);   // clear of the date line
    return;
  }

  if (stage === 'explain') {
    // the two annotations: what it is, what the default is
    const a1 = seg(g.gT, 500, 1100, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = a1;
    evidenceChip(ctx, 'THIS IS A NEGATIVE-CONSENT LETTER', sx + 46, sy + sheetH + 26, { tone: P.slate });
    ctx.restore();
    const a2 = seg(g.gT, 1300, 1900, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = a2;
    // the pen note on the desk, right of the sheet
    ctx.font = face(500, 40, FONT_DISPLAY);
    ctx.fillStyle = P.seal;
    fitText(ctx, 'Silence = yes.', sx + sheetW + 40, sy + 200, 200, 36, 500, FONT_DISPLAY, P.seal, 28);
    inkDrawOn(ctx, seg(g.gT, 1450, 2100, easeOutCubic), sx + sheetW + 60, sy + 222, 250, 8, (c) => {
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(125, 5, 250, 2);
    }, { col: rgba(P.seal, 0.8), lw: 3, dir: 'ltr' });
    // the pen that wrote it
    drawPen(ctx, sx + sheetW + 330, sy + 236, 28, seg(g.gT, 1450, 2100));
    ctx.restore();
    // redact everything EXCEPT "consent" and "assignment" on the last beat
    dustMotes(ctx, W, H, g.t, 10);
    return;
  }

  if (stage === 'close') {
    // redaction passes over the letter; the sentence about the clock rides
    for (let i = 0; i < 3; i++) {
      redactionBar(ctx, sx + 44, sy + 340 + i * 38, sheetW - 96 - (i % 2) * 120, 14, seg(g.gT, 100 + i * 150, 700 + i * 150, easeOutCubic));
    }
    const focus = seg(g.gT, 800, 1400, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = focus;
    ctx.font = face(600, 54, FONT_DISPLAY);
    ctx.fillStyle = P.ink;
    ctx.textAlign = 'center';
    ctx.fillText('…and about the clock running behind it.', W / 2, sy + sheetH + 120);
    ctx.textAlign = 'left';
    // the tiny unrolled clock hint — the film's artifact, first appearance
    drawClockHint(ctx, W / 2 + 560, sy + sheetH + 100, g.gT);
    ctx.restore();
    dustMotes(ctx, W, H, g.t, 10);
  }
});

/** the rubber-stamp helper bound to this module (kit's folioStamp needs ctx+s) */
function folioStampLocal(
  ctx: CanvasRenderingContext2D, g: SceneCtx,
  cx: number, cy: number, text: string, w: number, t0: number, col = P.seal, sub?: string
): void {
  const pr = {
    scale: 1, rot: 0, bleed: 0, landed: false,
  };
  const dt = g.t - t0;
  if (dt < 0) return;
  if (dt < 300) {
    const p = easeInLocal(dt / 300);
    pr.scale = 1.6 - 0.6 * p; pr.rot = -7 + 9 * p; pr.landed = false;
  } else {
    const q = clamp01((dt - 300) / 420);
    pr.scale = 1 + Math.sin(q * Math.PI * 2.2) * 0.035 * (1 - q);
    pr.rot = 2 - 2 * easeOutCubic(q);
    pr.bleed = easeOutCubic(q);
    pr.landed = true;
  }
  stampSlam(ctx, cx, cy, text, w, col, pr, { sub });
  if (pr.landed && dt < 80) impactRing(ctx, cx, cy, g.t, t0, col, 130);
}
const easeInLocal = (t: number): number => t * t * t;

/** the fountain pen — a drawn nib (the film's writing implement) */
function drawPen(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, p: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5 + (1 - p) * 0.4);
  ctx.fillStyle = '#1C1812';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len * 1.1, -len * 0.18);
  ctx.lineTo(len * 1.1, len * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = P.giltBright;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-len * 0.34, -len * 0.14);
  ctx.lineTo(-len * 0.34, len * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** the tiny unrolled clock face — the artifact's first cameo */
function drawClockHint(ctx: CanvasRenderingContext2D, x: number, y: number, gT: number): void {
  const p = seg(gT, 900, 1600, easeOutCubic);
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha = p;
  const r = 34;
  ctx.strokeStyle = rgba(P.slate, 0.9);
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  // four date ticks
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 8), y + Math.sin(a) * (r - 8));
    ctx.lineTo(x + Math.cos(a) * (r + 2), y + Math.sin(a) * (r + 2));
    ctx.stroke();
  }
  // the sweep hand draws on
  const a = -Math.PI / 2 + p * Math.PI * 2;
  ctx.strokeStyle = P.seal;
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 10), y + Math.sin(a) * (r - 10)); ctx.stroke();
  ctx.restore();
}

// ── 2. THE STATUTE ───────────────────────────────────────────────────────────
registerScene('statutePlate', (g) => {
  const { ctx, W, s } = g;
  sceneHead(ctx, g, 'THE LAW · INVESTMENT ADVISERS ACT OF 1940', 'Section 205(a)(2)', { tone: 'slate', titleSize: 66, y: 112 });
  const py = 300;
  evidencePanel(ctx, g, W * 0.5 - 560, py, 1120, 288, { aged: true, tint: '#FBF6EA' });
  // the statute text
  ctx.save();
  ctx.globalAlpha = seg(g.gT, 260, 760, easeOutCubic);
  ctx.font = face(500, 33, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  const lines = [
    'An advisory contract cannot be assigned — handed from',
    'one owner to another — without the client\u2019s consent.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W * 0.5 - 500, py + 74 + i * 56));
  // the consent lock — engraved
  ctx.strokeStyle = P.slate;
  ctx.lineWidth = 4;
  const lx = W * 0.5 + 380, ly = py + 200;
  ctx.beginPath();
  ctx.arc(lx, ly - 8, 22, Math.PI, Math.PI * 2);
  ctx.moveTo(lx - 26, ly - 8);
  ctx.lineTo(lx + 26, ly - 8);
  ctx.lineTo(lx + 26, ly + 34);
  ctx.lineTo(lx - 26, ly + 34);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = P.slate;
  ctx.beginPath(); ctx.arc(lx, ly + 10, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // wax seal
  waxSeal(ctx, W * 0.5 + 460, py + 96, 44, seg(g.gT, 700, 1200), { glyph: '§' });

  // the assignment flow — your contract travels to a new principal
  const fy = 652;
  const flowP = seg(g.gT, 900, 2200, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = seg(g.gT, 850, 1400, easeOutCubic);
  panel(ctx, W * 0.5 - 560, fy - 54, 1120, 182, { r: 10 });
  ctx.font = face(600, 27, FONT_UI);
  ctx.fillStyle = P.ink;
  ctx.fillText('YOUR CONTRACT', W * 0.5 - 480, fy + 6);
  ctx.font = face(400, 22, FONT_MONO);
  ctx.fillStyle = rgba(P.inkSoft, 0.9);
  ctx.fillText('with the firm you chose', W * 0.5 - 480, fy + 40);
  ctx.fillText('↓  assigned  ↓', W * 0.5 - 70, fy + 30);
  ctx.font = face(600, 27, FONT_UI);
  ctx.fillStyle = P.seal;
  ctx.fillText('A NEW PRINCIPAL', W * 0.5 + 120, fy + 6);
  ctx.font = face(400, 22, FONT_MONO);
  ctx.fillStyle = rgba(P.inkSoft, 0.9);
  ctx.fillText('the platform you have never met', W * 0.5 + 120, fy + 40);
  ctx.restore();
  penArrow(ctx, W * 0.5 - 210, fy + 16, W * 0.5 + 90, fy + 16, flowP, P.seal, 4.4);
  // the consent ask rides the arrow
  ctx.font = face(500, 24, FONT_MONO);
  ctx.fillStyle = P.slate;
  ctx.globalAlpha = flowP;
  ctx.fillText('the law says someone must ask you', W * 0.5 - 96, fy + 100);
  ctx.globalAlpha = 1;

  // the letter's verdict line
  const vP = seg(g.gT, 2400, 3000, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = vP;
  ctx.font = face(600, 42, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  ctx.textAlign = 'center';
  ctx.fillText('The industry\u2019s way of asking: silence means agreement.', W / 2, 826);
  ctx.textAlign = 'left';
  ctx.restore();
  sourceTag(ctx, 'Investment Advisers Act of 1940, §205(a)(2)', W);
});

// ── 3. THE EPIGRAM SLAM ──────────────────────────────────────────────────────
registerScene('epigram', (g) => {
  const { ctx, W, H, s } = g;
  const lines = (s.lines as string[] | undefined) ?? [];
  const punch = Number(s.punch ?? lines.length);
  const size = lines.length >= 3 ? 76 : 92;
  const startY = H * 0.44 - (lines.length - 1) * size * 0.72;

  // the ghost folio mark — a giant § behind the type
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.font = face(600, 640, FONT_DISPLAY);
  ctx.fillStyle = P.seal;
  ctx.textAlign = 'center';
  ctx.fillText('§', W * 0.74, H * 0.62);   // inside the content column
  ctx.textAlign = 'left';
  ctx.restore();

  ctx.textAlign = 'center';
  lines.forEach((line, i) => {
    const inP = seg(g.gT, 140 + i * 380, 760 + i * 380, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = inP;
    ctx.fillStyle = i === punch - 1 ? P.seal : P.ink;
    fitText(ctx, line, W / 2, startY + i * size * 1.28, 1120, size, i === punch - 1 ? 800 : 500, FONT_DISPLAY, i === punch - 1 ? P.seal : P.ink, size * 0.8);
    ctx.textAlign = 'center';
    // the pen underline draws under the punch line
    if (i === punch - 1) {
      const w2 = ctx.measureText(line).width;
      inkDrawOn(ctx, seg(g.gT, 380 + i * 380, 1100 + i * 380, easeOutCubic),
        W / 2 - w2 / 2, startY + i * size * 1.28 + 26, w2, 10, (c) => {
          c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(w2 / 2, 6, w2, 1);
        }, { col: rgba(P.seal, 0.85), lw: 4, dir: 'ltr' });
    }
    ctx.restore();
  });
  ctx.textAlign = 'left';

  // the quiet seal diamond — the film's punctuation
  const dp = seg(g.gT, 400 + lines.length * 300, 900 + lines.length * 300, easeOutCubic);
  if (dp > 0) {
    ctx.save();
    ctx.globalAlpha = dp;
    ctx.translate(W / 2, startY + lines.length * size * 1.28 + 60);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = P.gilt;
    ctx.fillRect(-9, -9, 18, 18);
    ctx.restore();
  }
});

// ── 4. THE DENOMINATORS (the self-correction) ────────────────────────────────
registerScene('denominators', (g) => {
  const { ctx, W, s } = g;
  const stage = String(s.stage ?? 'claim');
  sceneHead(ctx, g, 'THE SELF-CORRECTION · PRECISION OVER HEADLINES', 'One number is circulating. It collapses three measurements.', { tone: 'seal', titleSize: 54, y: 112, maxW: 1380 });

  if (stage === 'claim') {
    // the circulating headline on a scrap, with the stamp of doubt
    evidencePanel(ctx, g, W * 0.5 - 420, 330, 840, 190, { aged: true, t0: 150 });
    ctx.save();
    ctx.globalAlpha = seg(g.gT, 400, 800, easeOutCubic);
    ctx.font = face(700, 62, FONT_DISPLAY);
    ctx.fillStyle = P.ink;
    ctx.textAlign = 'center';
    fitText(ctx, '"PE backs ~90% of all RIA deals"', W / 2, 445, 780, 62, 700, FONT_DISPLAY, P.ink, 48);
    ctx.textAlign = 'center';
    ctx.textAlign = 'left';
    ctx.restore();
    folioStampLocal(ctx, g, W * 0.5 + 290, 352, 'COLLAPSED', 220, 1100);   // inside the scrap's edge
    ctx.font = face(400, 28, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    ctx.fillText('deals · dollars · periods — three denominators wearing one headline', W * 0.5 - 420, 590);
    return;
  }

  if (stage === 'three') {
    const cards = [
      { pct: '72%', of: 'of 2025 transactions', what: 'DEAL COUNT · full year', src: 'Mercer Capital', tone: 'slate' as const },
      { pct: '92%', of: 'of Q4-2025 transacted assets', what: 'DOLLARS · one quarter', src: 'Mercer Capital', tone: 'verdant' as const },
      { pct: '89%', of: 'of H1-2026 announced deals', what: 'DEAL COUNT · half year', src: 'PwC US Deals', tone: 'seal' as const },
    ];
    const cw = 400, gapX = 40;   // three cards inside the content column (clear of the presenter lane)
    const x0 = W / 2 - (cw * 3 + gapX * 2) / 2;
    cards.forEach((c, i) => {
      const x = x0 + i * (cw + gapX);
      evidencePanel(ctx, g, x, 320, cw, 366, { t0: 150 + i * 260, aged: i === 1 });
      evidenceNumeral(ctx, g, x + 40, 320 + 170, c.pct, c.of, {
        size: 128, tone: c.tone, t0: 300 + i * 260, source: c.src, labelMaxW: cw - 70,
      });
      // the denominator bar — the fraction's own shape
      statBar(ctx, g, x + 40, 320 + 262, cw - 80, 16, [0.72, 0.92, 0.89][i], 420 + i * 260, rgba(P[c.tone], 0.9));
      ctx.font = face(500, 23, FONT_MONO);
      ctx.fillStyle = rgba(P.inkSoft, 0.95);
      ctx.fillText(c.what, x + 40, 320 + 318);
      ctx.font = face(600, 25, FONT_UI);
      ctx.fillStyle = P.ink;
      ctx.fillText(`denominator ${i + 1}`, x + 40, 320 + 60);
    });
    // the verdict line
    const vP = seg(g.gT, 1500, 2100, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = vP;
    ctx.font = face(500, 40, FONT_DISPLAY);
    ctx.fillStyle = P.ink;
    ctx.textAlign = 'center';
    ctx.fillText('Three denominators. Three periods. One honest sentence:', W / 2, 744);
    ctx.font = face(800, 48, FONT_DISPLAY);
    ctx.fillStyle = P.seal;
    ctx.fillText('seven in ten deals by count — far more of the dollars.', W / 2, 796);
    ctx.textAlign = 'left';
    ctx.restore();
    return;
  }

  // honest — the tally
  ctx.save();
  ctx.globalAlpha = seg(g.gT, 150, 700, easeOutCubic);
  ctx.font = face(500, 46, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  ctx.textAlign = 'center';
  ctx.fillText('If someone quotes you one number for all of it,', W / 2, 400);
  ctx.fillText('they are selling you a headline.', W / 2, 470);
  ctx.textAlign = 'left';
  ctx.restore();
  // the tally: 7 of 10 filled, engraved
  const tally = countUp(g.gT, 800, 1200);
  drawTallyTen(ctx, W / 2 - 330, 560, Math.round(tally * 10), P.slate);
  ctx.font = face(500, 30, FONT_MONO);
  ctx.fillStyle = P.inkSoft;
  ctx.textAlign = 'center';
  ctx.fillText('≈ 7 of 10 deals by COUNT — the DOLLARS run far higher', W / 2, 724);
  ctx.textAlign = 'left';
  void statBar; void evidenceChip; void penArrow;
});

function drawTallyTen(ctx: CanvasRenderingContext2D, x: number, y: number, n: number, col: string): void {
  // the tally block's bounds (both rows + the diagonal closes, stroke width included) are an element the focus
  // brackets can enclose — the strokes are paths, so nothing else records them
  recordShape(ctx, x - 14, y - 4, 438, 148);
  ctx.save();
  for (let i = 0; i < 10; i++) {
    const cx = x + (i % 5) * 92 + Math.floor(i / 5) * 40;
    const cy = y + Math.floor(i / 5) * 86;
    ctx.strokeStyle = i < n ? col : rgba(P.inkFaint, 0.5);
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 4, cy + 56);
    ctx.stroke();
    if (i === 4 || i === 9) {
      // the diagonal close for each five
      ctx.beginPath();
      ctx.moveTo(x + (i === 4 ? 0 : 40) - 10, y + Math.floor(i / 5) * 86 + 58);
      ctx.lineTo(x + (i === 4 ? 0 : 40) + 4 * 92 + 12, y + Math.floor(i / 5) * 86 + 4);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ── 5. THE BALCONY (the thin railing) ────────────────────────────────────────
registerScene('balcony', (g) => {
  const { ctx, W, H } = g;
  sceneHead(ctx, g, 'THE BACKSTOP · WHAT REMAINS AFTER THE RULE WAS DELETED', 'A thin railing on a high balcony.', { tone: 'seal', titleSize: 58, y: 112, maxW: 1300 });
  const by = 300;
  // the skyline silhouette — engraved ink
  ctx.save();
  ctx.globalAlpha = seg(g.gT, 150, 700, easeOutCubic);
  ctx.fillStyle = rgba(P.ink, 0.10);
  const bldgs = [[80, 420], [240, 520], [420, 380], [620, 470], [820, 420], [1020, 500], [1220, 360], [1420, 460], [1620, 400]];
  for (const [bx, bh] of bldgs) {
    ctx.fillRect(bx, by + 380 - bh, 150, bh);
  }
  // the balcony floor — its front edge is the drop: the shadow below is the fall
  const dropG = ctx.createLinearGradient(0, by + 342, 0, by + 520);
  dropG.addColorStop(0, rgba(P.ink, 0.42));
  dropG.addColorStop(0.5, rgba(P.ink, 0.18));
  dropG.addColorStop(1, rgba(P.ink, 0));
  ctx.fillStyle = dropG;
  ctx.fillRect(300, by + 342, 1320, 180);
  ctx.fillStyle = rgba(P.ink, 0.22);
  ctx.fillRect(300, by + 320, 1320, 22);
  // the verticals of the balcony
  ctx.strokeStyle = rgba(P.ink, 0.30);
  ctx.lineWidth = 4;
  for (let i = 0; i < 22; i++) {
    const vx = 330 + i * 60;
    ctx.beginPath(); ctx.moveTo(vx, by + 320); ctx.lineTo(vx, by + 320 - 120); ctx.stroke();
  }
  ctx.restore();
  // the railing — the thin line, drawn on in seal
  inkDrawOn(ctx, seg(g.gT, 900, 2000, easeOutCubic), 330, by + 200, 1260, 10, (c) => {
    c.beginPath(); c.moveTo(0, 0); c.lineTo(1260, 0);
  }, { col: P.seal, lw: 5, dir: 'ltr' });
  // the labels
  const lP = seg(g.gT, 2100, 2700, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = lP;
  ctx.font = face(600, 30, FONT_UI);
  ctx.fillStyle = P.ink;
  ctx.fillText('what protects you now: §206(1)-(2) fiduciary duty + a voluntary disclosure template', 360, by + 112);
  ctx.font = face(400, 25, FONT_MONO);
  ctx.fillStyle = P.inkSoft;
  ctx.fillText('what was deleted: the independent fairness opinion (Aug 2023 rule → June 2024 vacatur)', 360, by + 148);
  ctx.restore();
  // the fall line — dotted, from the rail past the floor edge into the shadow, with a pen arrowhead
  const flP = seg(g.gT, 2300, 3000, easeOutCubic);
  if (flP > 0) {
    ctx.save();
    ctx.globalAlpha = flP;
    ctx.setLineDash([6, 10]);
    ctx.strokeStyle = rgba(P.seal, 0.6);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(700, by + 205);
    ctx.lineTo(700, by + 205 + 300 * flP);
    ctx.stroke();
    ctx.setLineDash([]);
    if (flP >= 1) {
      const ay = by + 505;
      ctx.beginPath();
      ctx.moveTo(700, ay); ctx.lineTo(689, ay - 16); ctx.moveTo(700, ay); ctx.lineTo(711, ay - 16);
      ctx.stroke();
    }
    ctx.restore();
  }
  sourceTag(ctx, 'SEC rule (Aug 2023) · Fifth Circuit vacatur (Jun 2024) · ILPA template (Jan 2026)', W);
  dustMotes(ctx, W, H, g.t, 8);
});

// ── 6. THE LETTER RETURNS (callback) ─────────────────────────────────────────
registerScene('letterReturn', (g) => {
  const { ctx, W, H } = g;
  const sheetW = 760, sheetH = 470;
  const sx = W * 0.5 - sheetW / 2 - 130, sy = 170;
  letterSheet(ctx, g, sx, sy, sheetW, sheetH, { tilt: 0 });
  ctx.save();
  ctx.globalAlpha = seg(g.gT, 100, 500, easeOutCubic);
  drawClause(ctx, g, sx + 40, sy + 180, sheetW - 80, 25, 200);
  ctx.restore();
  // the four date annotations around the letter — the clock, resolved
  const dates = [
    { l: 'FUND EXPIRY', d: 'the exit window' },
    { l: 'PREFERRED', d: 'the 12% hurdle' },
    { l: 'EARNOUT', d: 'keep vs grow' },
    { l: 'NEXT EVENT', d: 'the next letter' },
  ];
  dates.forEach((dt, i) => {
    const p = seg(g.gT, 500 + i * 300, 1100 + i * 300, easeOutCubic);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    const ax = sx + sheetW + 90, ay = sy + 60 + i * 100;
    // the connector
      penTrail(ctx, [[sx + sheetW + 12, sy + 150 + i * 60], [ax - 14, ay + 24]], p, rgba(P.slate, 0.8), 2.4, 3);
    ctx.fillStyle = P.slate;
    ctx.beginPath(); ctx.arc(ax + 6, ay + 18, 8, 0, Math.PI * 2); ctx.fill();
    ctx.font = face(600, 27, FONT_MONO);
    ctx.fillStyle = P.ink;
    ctx.fillText(dt.l, ax + 30, ay + 12);
    ctx.font = face(400, 23, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    ctx.fillText(dt.d, ax + 30, ay + 42);
    ctx.restore();
  });
  // the verdict line
  const vP = seg(g.gT, 2000, 2700, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = vP;
  ctx.font = face(600, 46, FONT_DISPLAY);
  ctx.fillStyle = P.seal;
  ctx.textAlign = 'center';
  fitText(ctx, 'The default answer — silence — is the one the structure is built to receive.', W / 2, 724, 1300, 46, 600, FONT_DISPLAY, P.seal, 34);
  ctx.font = face(500, 34, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  ctx.fillText('You can still say yes. You will just know who needs to get paid, and when.', W / 2, 774);
  ctx.textAlign = 'left';
  ctx.restore();
  sourceTag(ctx, '§205(a)(2) · the four dates · the ownership clock', W);
  dustMotes(ctx, W, H, g.t, 10);
});

// ── 7. THE END CARD ──────────────────────────────────────────────────────────
registerScene('endCard', (g) => {
  const { ctx, W, H, s } = g;
  const stage = String(s.stage ?? 'intro');

  // the masthead lockup — the film's own colophon
  const inP = seg(g.gT, 80, 600, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = inP;
  ctx.fillStyle = P.seal;
  ctx.fillRect(W / 2 - 210, 136, 26, 7);
  tracked(ctx, 30, 600, 0.24, FONT_MONO);
  ctx.fillStyle = P.ink;
  ctx.fillText('THE DATA DESK', W / 2 - 170, 148);
  untrack(ctx);
  ctx.font = face(600, 54, FONT_DISPLAY);
  ctx.fillText('The Fine Print · Film №11', W / 2 - 250, 218);
  ctx.font = face(400, 26, FONT_MONO);
  ctx.fillStyle = P.inkSoft;
  ctx.fillText('WHO OWNS YOUR WEALTH ADVISOR — THE PRIVATE-EQUITY CLOCK BEHIND THE LOGO', W / 2 - 420, 262);
  ctx.restore();

  if (stage === 'intro') return;

  // the two question cards
  const cards = stage === 'q1'
    ? [{
        k: 'QUESTION ONE · A TRADE-OFF WITH A REAL COST',
        lines: ['Advisor A owns 15% and answers to a sponsor', 'whose fund expires in 2029.'],
        lines2: ['Advisor B owns 100%, answers to no one, is 61,', 'and has no successor.'],
        q: 'Which relationship is riskier for your family\u2019s next twenty years?',
      }]
    : [{
        k: 'QUESTION TWO · ONLY YOUR PAPERWORK CAN ANSWER',
        lines: ['Find the assignment clause in your advisory agreement.'],
        lines2: ['What happens to your contract when the firm is sold?'],
        q: 'Have you ever actually been asked to consent?',
      }];
  const c = cards[0];
  const cp = seg(g.gT, 100, 800, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = cp;
  evidencePanel(ctx, g, W / 2 - 560, 300, 1120, 420, { aged: true, tint: '#FBF6EA' });
  ctx.font = face(600, 24, FONT_MONO);
  tracked(ctx, 24, 600, 0.14, FONT_MONO);
  ctx.fillStyle = P.seal;
  ctx.fillText(c.k, W / 2 - 500, 356);
  untrack(ctx);
  ctx.font = face(500, 36, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  c.lines.forEach((l, i) => ctx.fillText(l, W / 2 - 500, 420 + i * 48));
  ctx.font = face(500, 36, FONT_DISPLAY);
  ctx.fillStyle = P.inkSoft;
  c.lines2.forEach((l, i) => ctx.fillText(l, W / 2 - 500, 420 + c.lines.length * 48 + 16 + i * 48));
  // the question — highlighted
  let qs = 42;
  ctx.font = face(700, qs, FONT_DISPLAY);
  while (ctx.measureText(c.q).width > 1000 && qs > 30) { qs -= 2; ctx.font = face(700, qs, FONT_DISPLAY); }
  const qw = ctx.measureText(c.q).width;
  highlighter(ctx, W / 2 - 500 - 8, 610, qw + 16, 54, seg(g.gT, 700, 1400, easeOutCubic), P.highlight);
  ctx.fillStyle = P.seal;
  ctx.fillText(c.q, W / 2 - 500, 652);
  ctx.restore();

  // the ownership clock strip — the artifact, always on the end card
  const sp = seg(g.gT, 900, 1600, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = sp;
  ctx.font = face(500, 26, FONT_MONO);
  ctx.fillStyle = P.inkSoft;
  fitText(ctx, 'the four dates: fund expiry · preferred hurdle · earnout window · next liquidity event', W / 2 - 480, 742, 1240, 26, 500, FONT_MONO, P.inkSoft, 20);
  // the strip
  ctx.strokeStyle = P.rule;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(W / 2 - 480, 780); ctx.lineTo(W / 2 + 480, 780); ctx.stroke();
  const ticks = ['2020s fund', '12% preferred', '12–24 mo', 'next event'];
  ticks.forEach((tt, i) => {
    const tx = W / 2 - 360 + i * 240;
    ctx.fillStyle = [P.slate, P.gilt, P.verdant, P.seal][i];
    ctx.beginPath(); ctx.arc(tx, 780, 9, 0, Math.PI * 2); ctx.fill();
    ctx.font = face(400, 23, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    ctx.fillText(tt, tx - 52, 814);
  });
  ctx.restore();

  // the closing colophon
  const ep = seg(g.gT, 1600, 2300, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = ep;
  ctx.font = face(400, 22, FONT_MONO);
  ctx.fillStyle = rgba(P.inkFaint, 0.9);
  ctx.textAlign = 'center';
    // the citations ride the director's screen-space source register (never in the caption band)
    sourceTag(ctx, 'sources: PwC · Echelon Partners · Mercer Capital · DeVoe & Company · Kitces.com · Preqin', W);
    sourceTag(ctx, 'Mayer Brown · ILPA · SEC · Hamilton Lane–Savant · LPL · Vanguard', W);
  ctx.textAlign = 'left';
  ctx.restore();
  dustMotes(ctx, W, H, g.t, 14);
});

void M; void evidenceNumeral; void rr; void FONT_UI; void easeInOutSine; void microShake; void penTrail;
