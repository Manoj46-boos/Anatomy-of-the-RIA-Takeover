/**
 * THE FINE PRINT — the data scenes, part 1: the money.
 * Scale numbers, the capital stack (the first hard payoff), the fee
 * pipe (how a fee becomes a coupon), the consideration split, the
 * multiple ramp, the rollover card, the earnout meters, the growth
 * premium. Evidence print: giant Spectral numerals, engraved bars,
 * 3D-extruded slabs, pen trails.
 */

import { registerScene } from '../core/registry.ts';
import { P, rgba, panel, rr, face, fitText, wrap, FONT_DISPLAY, FONT_MONO, FONT_UI, mixHex } from '../core/palette.ts';
import { clamp01, seg, easeOutCubic, easeInOutSine, countUp, microShake, lerp, spring } from '../core/easing.ts';
import { inkDrawOn, sourceTag, dustMotes, slabSide, penTrail, impactRing, highlighter } from '../core/vfx.ts';
import { sceneHead, evidenceNumeral, statBar, penArrow, evidenceChip, evidencePanel } from './kit.ts';
import type { SceneCtx } from '../core/registry.ts';

// ── 1. THE SCALE NUMBERS ─────────────────────────────────────────────────────
registerScene('scaleNumbers', (g) => {
  const { ctx, W, H, s } = g;
  const stage = String(s.stage ?? 'deals');
  sceneHead(ctx, g, 'THE SCALE · H1-2026 → Q1-2026', 'This is not a niche event.', { tone: 'seal', titleSize: 60, y: 112 });

  if (stage === 'deals') {
    // the deal tally: 107 of 120 — engraved tallies + numerals
    evidenceNumeral(ctx, g, W * 0.5 - 480, 480, '107', 'of 120 announced RIA deals carried PE money', {
      size: 210, tone: 'seal', t0: 250, source: 'PwC · US Deals 2026 midyear outlook (H1-2026)',
    });
    // the 120-tick strip — seven-segmented evidence rows
    const stripP = seg(g.gT, 600, 1500, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = stripP;
    const bx = W * 0.5 - 480, bw = 900, bh = 26;
    ctx.fillStyle = rgba(P.paperDeep as string, 0.8);
    rr(ctx, bx, 592, bw, bh, bh / 2); ctx.fill();
    ctx.fillStyle = P.seal;
    rr(ctx, bx, 592, bw * 0.89 * stripP, bh, bh / 2); ctx.fill();
    ctx.font = face(600, 26, FONT_MONO);
    ctx.fillStyle = P.ink;
    ctx.fillText('89%', bx + bw + 26, 615);
    ctx.font = face(400, 23, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    ctx.fillText('107 PE-backed · 13 other', bx, 646);
    ctx.restore();
    // the record line lands second
    const recP = seg(g.gT, 1800, 2600, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = recP;
    ctx.font = face(600, 84, FONT_DISPLAY);
    ctx.fillStyle = P.ink;
    ctx.textAlign = 'center';
    ctx.fillText('$1.67 TRILLION', W / 2, 720);
    ctx.font = face(400, 27, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    ctx.fillText('transacted assets in Q1-2026 alone — an industry record · Echelon Partners', W / 2, 764);
    ctx.textAlign = 'left';
    ctx.restore();
    if (recP > 0 && recP < 1) impactRing(ctx, W / 2, 700, g.t, 1800, P.gilt, 200, 3);
    dustMotes(ctx, W, H, g.t, 10);
    return;
  }

  // recaps — the quieter machine underneath
  evidenceNumeral(ctx, g, W * 0.5 - 470, 470, '$99B', 'in mega-RIA recapitalizations — Q1-2026, at the investor level', {
    size: 190, tone: 'gilt', t0: 250, source: 'Echelon Partners · "Mega-RIA recaps could help feed M&A records in 2026"',
  });
  // the two-level diagram: investor level vs client level
  const dp = seg(g.gT, 800, 1800, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = dp;
  const dy0 = 596;
  // investor level
  panel(ctx, W * 0.5 - 460, dy0, 920, 92, { tint: rgba(P.gilt, 0.10) });
  ctx.font = face(600, 28, FONT_UI);
  ctx.fillStyle = P.ink;
  ctx.fillText('THE INVESTOR LEVEL', W * 0.5 - 420, dy0 + 40);
  ctx.font = face(400, 23, FONT_MONO);
  ctx.fillStyle = P.inkSoft;
  ctx.fillText('sponsors recapitalizing platforms — funds swapping paper', W * 0.5 - 420, dy0 + 72);
  // client level
  panel(ctx, W * 0.5 - 460, dy0 + 160, 920, 84, {});
  ctx.font = face(600, 28, FONT_UI);
  ctx.fillStyle = P.ink;
  ctx.fillText('THE CLIENT LEVEL', W * 0.5 - 420, dy0 + 198);
  ctx.font = face(400, 23, FONT_MONO);
  ctx.fillStyle = P.inkSoft;
  ctx.fillText('your account, your fee, your advisor — untouched on the surface', W * 0.5 - 420, dy0 + 228);
  ctx.restore();
  // the $99B moves between them, not through you
  penTrail(ctx, [[W * 0.5 + 430, dy0 + 40], [W * 0.5 + 520, dy0 + 120], [W * 0.5 + 430, dy0 + 200]], dp, rgba(P.gilt, 0.9), 3.4, 4);
  ctx.save();
  ctx.globalAlpha = seg(g.gT, 2000, 2600, easeOutCubic);
  ctx.font = face(500, 36, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  ctx.textAlign = 'center';
  ctx.fillText('None of it passes through your desk. All of it resets the clock above it.', W / 2, 272);
  ctx.textAlign = 'left';
  ctx.restore();
  sourceTag(ctx, 'Echelon Partners (Q1-2026) · InvestmentNews · 401(k) Specialist', W);
});

// ── 2. THE CAPITAL STACK (first hard payoff) ─────────────────────────────────
registerScene('capStack', (g) => {
  const { ctx, W, H, s } = g;
  const stage = String(s.stage ?? 'build');
  sceneHead(ctx, g, 'THE FIRST HARD PAYOFF · THE QUEUE YOU WERE NEVER SHOWN', 'Where your advisor\u2019s shares really sit', { tone: 'seal', titleSize: 56, y: 108, maxW: 1300 });

  const cx = W * 0.5 - 60;
  const baseY = 845;
  const slabW = 560, depth = 26;

  interface Slab {
    label: string; sub: string; h: number;
    top: string; side: string; tone: string;
    t0: number; isAdvisor?: boolean;
  }
  const slabs: Slab[] = [
    { label: 'SPONSOR PREFERRED', sub: '12% compounding · cumulative', h: 132, top: '#A8453B', side: '#7A2B24', tone: P.seal, t0: 300 },
    { label: 'SENIOR DEBT', sub: 'borrowed against the firm\u2019s fees', h: 96, top: mixHex(P.gilt, '#FFFFFF', 0.18), side: mixHex(P.gilt, '#000000', 0.25), tone: P.gilt, t0: 800 },
    { label: 'ADVISOR COMMON EQUITY', sub: 'residual — whatever remains', h: 66, top: '#8F8776', side: '#5F594C', tone: P.inkSoft, t0: 1300, isAdvisor: true },
  ];

  // build from the bottom up
  let y = baseY;
  const drawSlab = (sl: Slab, grow: number): number => {
    const h = sl.h * grow;
    const pts: Array<[number, number]> = [
      [cx - slabW / 2, y], [cx + slabW / 2, y], [cx + slabW / 2, y - h], [cx - slabW / 2, y - h],
    ];
    slabSide(ctx, pts, depth, sl.top, sl.side);
    // the label rides the slab
    ctx.font = face(600, 30, FONT_UI);
    ctx.fillStyle = '#FCF9F1';
    ctx.fillText(sl.label, cx - slabW / 2 + 28, y - h / 2 - 4);
    ctx.font = face(400, 22, FONT_MONO);
    ctx.fillStyle = rgba('#FCF9F1', 0.85);
    ctx.fillText(sl.sub, cx - slabW / 2 + 28, y - h / 2 + 26);
    const topY = y - h;
    y = topY - 8;
    return topY;
  };

  if (stage === 'build' || stage === 'hurdle' || stage === 'meaning') {
    const order = stage === 'build' ? slabs : [...slabs].reverse();
    let topY = baseY;
    if (stage === 'build') {
      // bottom-up build: advisor first? No — the queue reveals top-down:
      // draw preferred (top) last so the eye reads the stack forming from
      // the advisor's residual up to the sponsor.
      const grow1 = seg(g.gT, slabs[2].t0, slabs[2].t0 + 520, easeOutCubic);
      const grow2 = seg(g.gT, slabs[1].t0, slabs[1].t0 + 520, easeOutCubic);
      const grow0 = seg(g.gT, slabs[0].t0, slabs[0].t0 + 520, easeOutCubic);
      // compute stack positions deterministically
      const yAdvisor = baseY;
      const yDebt = yAdvisor - slabs[2].h - 8;
      const yPref = yDebt - slabs[1].h - 8;
      const sl = slabs[2];
      if (grow1 >= 0) {
        const pts: Array<[number, number]> = [
          [cx - slabW / 2, yAdvisor], [cx + slabW / 2, yAdvisor], [cx + slabW / 2, yAdvisor - sl.h * grow1], [cx - slabW / 2, yAdvisor - sl.h * grow1],
        ];
        slabSide(ctx, pts, depth, sl.top, sl.side);
        slabLabel(ctx, sl, cx - slabW / 2, yAdvisor - (sl.h * grow1) / 2, yAdvisor - sl.h * grow1);
      }
      const sl2 = slabs[1];
      if (grow2 > 0) {
        const pts: Array<[number, number]> = [
          [cx - slabW / 2, yDebt], [cx + slabW / 2, yDebt], [cx + slabW / 2, yDebt - sl2.h * grow2], [cx - slabW / 2, yDebt - sl2.h * grow2],
        ];
        slabSide(ctx, pts, depth, sl2.top, sl2.side);
        slabLabel(ctx, sl2, cx - slabW / 2, yDebt - (sl2.h * grow2) / 2, yDebt - sl2.h * grow2);
      }
      const sl0 = slabs[0];
      if (grow0 > 0) {
        const pts: Array<[number, number]> = [
          [cx - slabW / 2, yPref], [cx + slabW / 2, yPref], [cx + slabW / 2, yPref - sl0.h * grow0], [cx - slabW / 2, yPref - sl0.h * grow0],
        ];
        slabSide(ctx, pts, depth, sl0.top, sl0.side);
        slabLabel(ctx, sl0, cx - slabW / 2, yPref - (sl0.h * grow0) / 2, yPref - sl0.h * grow0);
        // re-paint the advisor's label (the debt slab above it was drawn afterwards)
        if (grow1 > 0) slabLabel(ctx, slabs[2], cx - slabW / 2, yAdvisor - (slabs[2].h * grow1) / 2, yAdvisor - slabs[2].h * grow1);
        // the 12% compounding curve — drawn on the preferred slab's face
        if (stage !== 'build' || grow0 >= 1) {
          drawCompoundingCurve(ctx, g, cx + slabW / 2 + 60, yPref, stage);
        }
      }
      topY = yPref - slabs[0].h;
    } else {
      // hurdle/meaning: full stack steady, focus moves
      // SAME ORDER AS THE BUILD: advisor (bottom) → debt → preferred (top).
      let yy = baseY;
      let advisorTop = 0;
      for (const sl of [...slabs].reverse()) {
        const pts: Array<[number, number]> = [
          [cx - slabW / 2, yy], [cx + slabW / 2, yy], [cx + slabW / 2, yy - sl.h], [cx - slabW / 2, yy - sl.h],
        ];
        slabSide(ctx, pts, depth, sl.top, sl.side);
        if (sl.isAdvisor) advisorTop = yy - sl.h; else slabLabel(ctx, sl, cx - slabW / 2, yy - sl.h / 2, yy - sl.h);
        yy = yy - sl.h - 8;
      }
      topY = yy + 8;
      // the advisor's label rides ABOVE its slab and is painted LAST so nothing covers it
      slabLabel(ctx, slabs[2], cx - slabW / 2, advisorTop + slabs[2].h / 2, advisorTop);
      if (stage === 'hurdle') {
        drawCompoundingCurve(ctx, g, cx + slabW / 2 + 60, baseY - slabs[2].h - 8 - slabs[1].h - 8, stage);
      }
    }

    // the payout arrow — starts at the advisor slab, travels up, STOPS
    if (stage !== 'build' || g.gT > 1900) {
      const arrowT0 = stage === 'build' ? 1900 : 300;
      const advisorTopY = baseY - slabs[2].h;
      const prefBottomY = baseY - slabs[2].h - 8 - slabs[1].h - 8;
      const stopY = prefBottomY + 8;
      const ap = seg(g.gT, arrowT0, arrowT0 + 1400, easeOutCubic);
      const ayStart = advisorTopY - 12;
      const ayEnd = lerp(advisorTopY - 12, stopY + 30, Math.min(1, ap * 1.4));
      // the arrow rises from below and STOPS at the preferred's floor
      ctx.save();
      ctx.strokeStyle = P.seal;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      const ax = cx + slabW / 2 + 150;
      ctx.beginPath(); ctx.moveTo(ax, baseY + 26); ctx.lineTo(ax, Math.min(ayStart, ayEnd)); ctx.stroke();
      ctx.restore();
      ctx.font = face(500, 25, FONT_MONO);
      ctx.fillStyle = P.seal;
      fitText(ctx, 'your advisor\u2019s payout', ax + 18, baseY - 86, 1800 - (ax + 18), 26, 600, FONT_UI, P.ink, 18);
      if (ap >= 0.999 && stage === 'hurdle') {
        // the STOP — the hurdle wall
        const wp = seg(g.gT, arrowT0 + 1300, arrowT0 + 1700);
        if (wp > 0) {
          ctx.save();
          ctx.globalAlpha = wp;
          ctx.fillStyle = rgba(P.seal, 0.14);
          ctx.fillRect(cx - slabW / 2 - 30, stopY, slabW + 60, 12);
          ctx.font = face(700, 30, FONT_UI);
          ctx.fillStyle = P.seal;
          ctx.fillText('STOPS HERE — the preferred must be paid first', cx - slabW / 2, prefBottomY - slabs[0].h - 14);
          ctx.restore();
          impactRing(ctx, ax, stopY + 10, g.t, arrowT0 + 1300, P.seal, 140, 4);
        }
      }
    }
  }

  // the meaning lines
  if (stage === 'meaning' || stage === 'hurdle') {
    const mP = seg(g.gT, 2200, 2900, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = mP;
    ctx.font = face(500, 38, FONT_DISPLAY);
    ctx.fillStyle = P.ink;
    ctx.textAlign = 'center';
      const my = 300;
    ctx.fillText('A piece of paper whose value depends on a hurdle', W / 2, my);
    ctx.fillText('set by someone you have never met.', W / 2, my + 50);
    ctx.textAlign = 'left';
    ctx.restore();
  }
  sourceTag(ctx, 'Kitces.com (2026) · dossier "Evolution of Deal Structures" · 12% compounding cumulative preferred', W);
  dustMotes(ctx, W, H, g.t, 8);
});

function slabLabel(ctx: CanvasRenderingContext2D, sl: { label: string; sub: string; isAdvisor?: boolean }, x: number, midY: number, topY?: number): void {
  if (false && sl.isAdvisor && topY !== undefined) { // label now sits INSIDE the slab like the others (the space above it is the next slab)
    // the annotated-figure read: the advisor's label rides ABOVE its slab
    // with a leader tick — the caption band can never cover it
    ctx.font = face(700, 30, FONT_UI);
    ctx.fillStyle = P.ink;
    ctx.fillText(sl.label, x + 6, topY - 34);
    ctx.font = face(400, 22, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    ctx.fillText(sl.sub, x + 6, topY - 10);
    ctx.strokeStyle = rgba(P.ink, 0.6);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 20, topY - 6);
    ctx.lineTo(x + 20, topY + 4);
    ctx.stroke();
    return;
  }
  ctx.font = face(600, 30, FONT_UI);
  ctx.fillStyle = '#FCF9F1';
  ctx.fillText(sl.label, x + 28, midY - 4);
  ctx.font = face(400, 22, FONT_MONO);
  ctx.fillStyle = rgba('#FCF9F1', 0.94);
  ctx.fillText(sl.sub, x + 28, midY + 26);
}

/** the 12% compounding curve — the hurdle, drawn like pen on the page */
function drawCompoundingCurve(
  ctx: CanvasRenderingContext2D, g: SceneCtx, x: number, yTop: number, stage: string
): void {
  const t0 = stage === 'hurdle' ? 700 : 2100;
  const p = seg(g.gT, t0, t0 + 1300, easeOutCubic);
  if (p <= 0) return;
  const w = 360, h = 150;
  ctx.save();
  // frame
  ctx.strokeStyle = rgba(P.rule, 0.9);
  ctx.lineWidth = 2;
  ctx.strokeRect(x, yTop - h, w, h);
  // years
  ctx.font = face(400, 20, FONT_MONO);
  ctx.fillStyle = P.inkFaint;
  for (let yr = 0; yr <= 4; yr++) {
    ctx.fillText(`Y${yr}`, x + yr * (w / 4) - 8, yTop + 24);
  }
  // the compounding curve 1.12^t, drawn on
  inkDrawOn(ctx, p, x, yTop - h, w, h, (c) => {
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const v = Math.pow(1.12, t * 4);
      const px = x + t * w;
      const py = yTop - (v - 1) / (Math.pow(1.12, 4) - 1) * h;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
  }, { col: P.seal, lw: 4.4, dir: 'ltr' });
  // the label
  ctx.font = face(600, 26, FONT_MONO);
  ctx.fillStyle = P.seal;
  ctx.fillText('12% compounding', x + 10, yTop - h - 12);
  ctx.restore();
}

// ── 3. THE FEE PIPE (how a fee becomes a coupon) ─────────────────────────────
registerScene('feePipe', (g) => {
  const { ctx, W, H, s } = g;
  const stage = String(s.stage ?? 'intro');
  sceneHead(ctx, g, 'THE ENGINE · THE LEVERAGED BUYOUT OF A RECURRING FEE', 'How a fee becomes a coupon', { tone: 'verdant', titleSize: 58, y: 110 });

  const midY = 560;
  // the client's fee drops down the pipe
  const clientX = W * 0.5 - 520;
  const firmX = W * 0.5 - 100;
  const flowP = seg(g.gT, 400, 1600, easeOutCubic);

  // the client chip
  panel(ctx, clientX - 110, midY - 60, 220, 120, {});
  ctx.font = face(600, 30, FONT_UI);
  ctx.fillStyle = P.ink;
  ctx.fillText('YOUR FEE', clientX - 66, midY - 8);
  ctx.font = face(400, 22, FONT_MONO);
  ctx.fillStyle = P.inkSoft;
  ctx.fillText('every month', clientX - 62, midY + 26);

  // the firm (the platform's asset)
  const fw = 320, fh = 190;
  const fy = midY - fh / 2;
  const grow = spring(seg(g.gT, 600, 1400) * 800, 2.4, 0.4);
  ctx.save();
  ctx.translate(firmX + fw / 2, midY);
  const gg = Math.min(1, 0.5 + grow * 0.5);
  ctx.scale(gg, gg);
  ctx.translate(-(firmX + fw / 2), -midY);
  slabSide(ctx, [[firmX, fy], [firmX + fw, fy], [firmX + fw, fy + fh], [firmX, fy + fh]], 22, '#2E5C4A', '#1F4436');
  ctx.font = face(600, 32, FONT_UI);
  ctx.fillStyle = '#FCF9F1';
  ctx.fillText('THE FIRM', firmX + 34, fy + 74);
  ctx.font = face(400, 22, FONT_MONO);
  ctx.fillStyle = rgba('#FCF9F1', 0.85);
  fitText(ctx, 'recurring fees, levered', firmX + 34, fy + 110, fw - 60, 22, 400, FONT_MONO, rgba('#FCF9F1', 0.85), 15);
  ctx.restore();

  // the fee trail: client → firm
  penTrail(ctx, [[clientX + 116, midY], [clientX + 240, midY], [firmX - 8, midY]], flowP, rgba(P.verdant, 0.9), 4, 5);
  ctx.font = face(400, 23, FONT_MONO);
  ctx.fillStyle = P.verdant;
  ctx.globalAlpha = Math.min(1, flowP * 1.4);
  ctx.fillText('the coupon stream', clientX + 150, midY - 26);
  ctx.globalAlpha = 1;

  if (stage === 'coupon') {
    // the split: three streams leaving the firm
    const splitP = seg(g.gT, 300, 1500, easeOutCubic);
    const outs = [
      { label: 'DEBT SERVICE', sub: 'the loan gets paid first', y: fy - 46, tone: P.gilt },
      { label: 'PREFERRED ACCRUAL', sub: '12% compounding, every quarter', y: midY + 0, tone: P.seal },
      { label: 'RESIDUAL', sub: 'what remains, if anything', y: fy + fh + 16, tone: P.inkSoft },
    ];
    for (const o of outs) {
      const p = clamp01(splitP * 1.2);
      penTrail(ctx, [[firmX + fw + 24, midY], [firmX + fw + 100, o.y], [firmX + fw + 180, o.y]], p, rgba(o.tone, 0.9), 3.6, 4);
      ctx.font = face(600, 26, FONT_UI);
      ctx.fillStyle = o.tone;
      fitText(ctx, o.label, firmX + fw + 196, o.y - 4, 300, 26, 600, FONT_UI, o.tone, 20);
      fitText(ctx, o.sub, firmX + fw + 196, o.y + 26, 300, 21, 400, FONT_MONO, P.inkSoft, 14);
    }
    // the coupon verdict
    const vP = seg(g.gT, 1600, 2300, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = vP;
    ctx.font = face(700, 44, FONT_DISPLAY);
    ctx.fillStyle = P.ink;
    ctx.textAlign = 'center';
    ctx.fillText('Your fee is no longer compensation for advice.', W / 2, 748);
    ctx.fillStyle = P.seal;
    ctx.fillText('It is the coupon on someone else\u2019s leverage.', W / 2, 798);
    ctx.textAlign = 'left';
    ctx.restore();
  } else {
    // intro: the LBO label
    const lP = seg(g.gT, 1700, 2400, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = lP;
    ctx.font = face(600, 40, FONT_DISPLAY);
    ctx.fillStyle = P.ink;
    ctx.textAlign = 'center';
    ctx.fillText('The model is older than wealth management:', W / 2, 726);
    ctx.fillStyle = P.verdant;
    ctx.fillText('the leveraged buyout, applied to your fee.', W / 2, 776);
    ctx.textAlign = 'left';
    ctx.restore();
  }
  sourceTag(ctx, 'dossier consideration table · DeVoe & Company 2025 Deal Book · Mercer Capital', W);
  dustMotes(ctx, W, H, g.t, 8);
});

// ── 4. THE CONSIDERATION BARS ────────────────────────────────────────────────
registerScene('considerationBars', (g) => {
  const { ctx, W } = g;
  sceneHead(ctx, g, 'THE PURCHASE PRICE · ASSEMBLED IN THREE LAYERS', 'What the founder actually receives', { tone: 'verdant', titleSize: 56, y: 110, maxW: 1300 });

  const rows = [
    { label: 'CASH AT CLOSING', range: '60–70%', sub: 'frequently borrowed — senior debt against the firm itself', frac: 0.65, tone: P.gilt, t0: 250, bar: 0.66 },
    { label: 'ROLLOVER EQUITY', range: '15–25%', sub: 'shares instead of cash — gains deferred under IRC §721', frac: 0.20, tone: P.slate, t0: 700, bar: 0.34 },
    { label: 'EARNOUT', range: '10–20%', sub: 'a promise to pay more later, if certain things happen', frac: 0.15, tone: P.verdant, t0: 1150, bar: 0.22 },
  ];
  const bx = W * 0.5 - 560, bw = 760, by = 452, bh = 64;
  // ONE stacked bar — the three layers are shares of the same price and sum to the track length
  let acc = 0;
  rows.forEach((r) => {
    const p = seg(g.gT, r.t0, r.t0 + 600, easeOutCubic);
    if (p > 0) {
      const sx = bx + bw * acc, sw = bw * r.frac;
      ctx.save();
      ctx.globalAlpha = p;
      ctx.fillStyle = r.tone;
      rr(ctx, sx + 1, by, Math.max(0, (sw - 2) * p), bh, 4);
      ctx.fill();
      ctx.restore();
    }
    acc += r.frac;
  });
  ctx.save();
  ctx.strokeStyle = rgba(P.ink, 0.35);
  ctx.lineWidth = 2;
  rr(ctx, bx, by, bw, bh, 5);
  ctx.stroke();
  ctx.restore();
  // the legend — one row per layer, in stack order
  rows.forEach((r, i) => {
    const p = seg(g.gT, r.t0 + 250, r.t0 + 800, easeOutCubic);
    if (p <= 0) return;
    const y = 612 + i * 76;
    ctx.save();
    ctx.globalAlpha = p;
    ctx.fillStyle = r.tone;
    ctx.fillRect(bx, y - 24, 22, 22);
    ctx.font = face(700, 44, FONT_DISPLAY);
    ctx.fillStyle = P.ink;
    ctx.fillText(r.range, bx + 40, y);
    ctx.font = face(600, 24, FONT_UI);
    ctx.fillStyle = P.inkSoft;
    ctx.fillText(r.label, bx + 215, y - 4);
    ctx.font = face(400, 21, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    fitText(ctx, r.sub, bx + 215, y + 24, bw - 215, 21, 400, FONT_MONO, P.inkSoft, 15);
    ctx.restore();
  });
  // the annotation: the cash layer's borrowed mark (above the cash segment)
  const markP = seg(g.gT, 1900, 2500, easeOutCubic);
  if (markP > 0) {
    ctx.save();
    ctx.globalAlpha = markP;
    ctx.font = face(500, 27, FONT_MONO);
    ctx.fillStyle = P.seal;
    ctx.fillText('↑ the cash layer is the borrowed layer', bx + bw * 0.02, by - 26);
    ctx.restore();
  }
  sourceTag(ctx, 'DeVoe & Company 2025 Deal Book · Mercer Capital · IRC §721', W);
});

// ── 5. THE MULTIPLE RAMP ─────────────────────────────────────────────────────
registerScene('multipleRamp', (g) => {
  const { ctx, W } = g;
  sceneHead(ctx, g, 'THE PRICE OF A FIRM · MEDIAN EBITDA MULTIPLE', '8.0× → 11.6× in five years', { tone: 'gilt', titleSize: 58, y: 110 });

  const x0 = W * 0.5 - 560, y0 = 380, w = 1120, h = 330;
  // the frame + gridlines
  panel(ctx, x0 - 40, y0 - 56, w + 80, h + 118, {});
  ctx.save();
  ctx.strokeStyle = rgba(P.grid, 0.8);
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 4; i++) {
    const gy = y0 + h - (h * i) / 4;
    ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x0 + w, gy); ctx.stroke();
    ctx.font = face(400, 22, FONT_MONO);
    ctx.fillStyle = P.inkFaint;
    ctx.fillText(`${(6 + i * 2).toFixed(0)}×`, x0 - 30, gy + 8);
  }
  ctx.restore();
  // the ramp — the pen draws the line
  const p = seg(g.gT, 400, 1600, easeOutCubic);
  inkDrawOn(ctx, p, x0, y0, w, h, (c) => {
    c.beginPath();
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      // eased climb 8.0 → 11.6 with a steeper 2024-25 kick
      const v = 8 + 3.6 * Math.pow(t, 1.55) + 0.35 * Math.max(0, t - 0.7);
      const px = x0 + t * w;
      const py = y0 + h - ((v - 6) / 8) * h;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
  }, { col: P.gilt, lw: 7, dir: 'ltr' });
  // endpoints
  ctx.font = face(700, 44, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  ctx.fillText('8.0×', x0 - 12, y0 + h + 48);
  const endP = seg(g.gT, 1500, 2000, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = endP;
  ctx.fillStyle = P.gilt;
  ctx.fillText('11.6×', x0 + w - 120, y0 + 150);
  ctx.restore();
  // the EBITDA explainer chip
  const eP = seg(g.gT, 1800, 2400, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = eP;
  evidenceChip(ctx, 'EBITDA = operating profit before the accountants get clever', W * 0.5 - 380, 792, { tone: P.gilt, size: 26 });
  ctx.restore();
  // the 12× line
  ctx.setLineDash([8, 10]);
  ctx.strokeStyle = rgba(P.seal, 0.7);
  ctx.lineWidth = 3;
  const ty = y0 + h - ((12 - 6) / 8) * h;
  ctx.beginPath(); ctx.moveTo(x0, ty); ctx.lineTo(x0 + w, ty); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = face(500, 24, FONT_MONO);
  ctx.fillStyle = P.seal;
  ctx.fillText('the next buyer must be willing to pay 12×', x0 + 20, ty - 14);
  sourceTag(ctx, 'Mercer Capital RIA valuation updates · 2020 → 2025 medians', W);
});

// ── 6. THE ROLLOVER CARD ─────────────────────────────────────────────────────
registerScene('rolloverCard', (g) => {
  const { ctx, W } = g;
  sceneHead(ctx, g, 'THE ROLLOVER EQUITY · THE FOUNDER\u2019S PAPER', 'Valued by the buyer\u2019s own formula', { tone: 'slate', titleSize: 56, y: 110, maxW: 1300 });

  const items = [
    { t: 'PROPRIETARY VALUATION', sub: 'a multiple of the buyer\u2019s own EBITDA — unverifiable by the seller' },
    { t: 'SUBORDINATION', sub: 'sits behind the sponsor\u2019s 12% preferred' },
    { t: 'TRANSFER RESTRICTIONS', sub: 'operating agreements cage the shares' },
    { t: 'UNILATERAL REPURCHASE', sub: 'the buyer holds the buyback right' },
    { t: 'FORFEITURE ON EXIT', sub: 'leave the firm — the shares can be wiped out' },
  ];
  const x0 = W * 0.5 - 520;
  items.forEach((it, i) => {
    const y = 278 + i * 88;
    const p = seg(g.gT, 200 + i * 260, 800 + i * 260, easeOutCubic);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    // the numbered fold
    ctx.fillStyle = rgba(P.slate, 0.10);
    rr(ctx, x0, y, 1040, 74, 8);
    ctx.fill();
    ctx.fillStyle = P.slate;
    ctx.beginPath(); ctx.arc(x0 + 46, y + 42, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FCF9F1';
    ctx.font = face(600, 26, FONT_MONO);
    ctx.fillText(String(i + 1), x0 + 38, y + 51);
    ctx.font = face(700, 30, FONT_UI);
    ctx.fillStyle = P.ink;
    ctx.fillText(it.t, x0 + 90, y + 38);
    ctx.font = face(400, 24, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    ctx.fillText(it.sub, x0 + 90, y + 70);
    ctx.restore();
  });
  // the alignment verdict
  const vP = seg(g.gT, 2200, 2800, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = vP;
  ctx.font = face(500, 38, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  ctx.textAlign = 'center';
    ctx.fillText('The founder is aligned — to the platform\u2019s exit,', W / 2, 744);
    ctx.fillText('on the platform\u2019s terms, on the platform\u2019s timetable.', W / 2, 790);
  ctx.textAlign = 'left';
  ctx.restore();
  sourceTag(ctx, 'Kitces.com · "Assessing Valuation and Illiquidity of an Acquirer\u2019s Equity" (2026)', W);
});

// ── 7. THE EARNOUT METERS ────────────────────────────────────────────────────
registerScene('earnoutMeters', (g) => {
  const { ctx, W, s } = g;
  const stage = String(s.stage ?? 'windows');
  sceneHead(ctx, g, 'THE EARNOUT · WHAT YOUR ADVISOR IS PAID TO DO RIGHT NOW', 'Retention pays first. Growth pays later.', { tone: 'verdant', titleSize: 54, y: 110, maxW: 1300 });

  const meters = [
    { label: 'RETENTION', win: '12–24 MONTHS', sub: 'keep clients intact through the transition', tone: P.verdant, x: W * 0.5 - 470, dollar: 1.0 },
    { label: 'GROWTH', win: 'UP TO 3 YEARS', sub: 'net new assets or recurring revenue', tone: P.slate, x: W * 0.5 + 60, dollar: 0.55 },
  ];
  meters.forEach((m, i) => {
    const y = 320;
    const p = seg(g.gT, 250 + i * 300, 900 + i * 300, easeOutCubic);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    evidencePanel(ctx, g, m.x, y, 410, 330, { aged: i === 0 });
    // the dial
    const cx = m.x + 205, cy = y + 170, r = 92;
    ctx.strokeStyle = rgba(P.grid, 0.9);
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.86, Math.PI * 2.14); ctx.stroke();
    // ticks
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI * 0.86 + (k / 8) * Math.PI * 1.28;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8));
      ctx.lineTo(cx + Math.cos(a) * (r + 2), cy + Math.sin(a) * (r + 2));
      ctx.stroke();
    }
    // the needle — sweeps on
    const sweep = seg(g.gT, 600 + i * 300, 1500 + i * 300, easeOutCubic);
    const a0 = Math.PI * 0.86, a1 = Math.PI * 2.14;
    const a = a0 + (a1 - a0) * (0.35 + 0.6 * sweep);
    ctx.strokeStyle = m.tone;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14));
    ctx.stroke();
    ctx.fillStyle = P.ink;
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
    // the window label
    ctx.font = face(700, 40, FONT_MONO);
    ctx.fillStyle = m.tone;
    ctx.fillText(m.win, m.x + 44, y + 286);
    ctx.font = face(600, 28, FONT_UI);
    ctx.fillStyle = P.ink;
    ctx.fillText(m.label, m.x + 44, y + 46);
    ctx.restore();
  });
  // the subs under the dials
  if (stage !== 'rotate') {
    ctx.save();
    ctx.globalAlpha = seg(g.gT, 1100, 1700, easeOutCubic);
    ctx.font = face(400, 24, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    ctx.fillText('keep clients through the transition', meters[0].x + 20, 690);
    ctx.fillText('net new assets or recurring revenue', meters[1].x + 20, 690);
    ctx.restore();
  }

  if (stage === 'rotate') {
    // the probability-weighted dollar comparison
    const dp = seg(g.gT, 200, 1300, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = dp;
    ctx.font = face(600, 34, FONT_UI);
    ctx.fillStyle = P.ink;
    ctx.fillText('A dollar of RETENTION is worth more than a dollar of GROWTH —', W * 0.5 - 560, 700);
    ctx.fillText('keeping a client is predictable; winning one is not.', W * 0.5 - 560, 738);
    ctx.restore();
    // the two dollar bills — one row, then ONE short line (was 5 stacked lines)
    ctx.font = face(700, 40, FONT_DISPLAY);
    ctx.fillStyle = P.verdant;
    ctx.fillText('retention $1.00', W * 0.5 - 560, 786);
    ctx.fillStyle = P.slate;
    ctx.fillText('growth ≈$0.55', W * 0.5 - 240, 786);
    ctx.font = face(500, 24, FONT_MONO);
    ctx.fillStyle = P.seal;
    ctx.fillText('year 1–2: paid to KEEP you · year 3+: paid to GATHER', W * 0.5 - 560, 824);
  }
  sourceTag(ctx, 'dossier earnout section · Mercer Capital · retention 12–24 mo · growth ≤ 3 yr', W);
});

// ── 8. THE GROWTH PREMIUM ────────────────────────────────────────────────────
registerScene('growthPremium', (g) => {
  const { ctx, W, s } = g;
  const stage = String(s.stage ?? 'premium');
  sceneHead(ctx, g, 'THE UNDERWRITING QUESTION · "IS THIS GROWTH REPEATABLE WITHOUT THE FOUNDER?"', 'The market pays for a machine, not charm', { tone: 'verdant', titleSize: 52, y: 106, maxW: 1420 });

  if (stage === 'premium') {
    // the 200% premium — two firm cards
    const y0 = 350;
    // without engine
    evidencePanel(ctx, g, W * 0.5 - 560, y0, 460, 300, {});
    ctx.font = face(700, 32, FONT_UI);
    ctx.fillStyle = P.ink;
    ctx.fillText('WITHOUT AN ENGINE', W * 0.5 - 520, y0 + 50);
    ctx.font = face(400, 24, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    wrap(ctx, 'growth depends on the founder\u2019s charm', 390, 22, 400, FONT_MONO).forEach((r, i) => ctx.fillText(r, W * 0.5 - 520, y0 + 88 + i * 30));
    ctx.font = face(400, 22, FONT_MONO);
    ctx.fillStyle = P.inkFaint;
    ctx.fillText('the peer multiple', W * 0.5 - 520, y0 + 220);
    // with engine
    evidencePanel(ctx, g, W * 0.5 + 100, y0, 460, 300, { aged: true, tint: mixHex(P.paperPanel, P.verdant, 0.16) });
    ctx.font = face(700, 32, FONT_UI);
    ctx.fillStyle = P.verdant;
    ctx.fillText('WITH A SYSTEM', W * 0.5 + 140, y0 + 50);
    ctx.font = face(400, 24, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    wrap(ctx, 'strangers become clients without the founder in the room', 390, 22, 400, FONT_MONO).forEach((r, i) => ctx.fillText(r, W * 0.5 + 140, y0 + 88 + i * 30));
    // the premium bridge
    const bp = seg(g.gT, 900, 1900, easeOutCubic);
    penArrow(ctx, W * 0.5 - 90, y0 + 150, W * 0.5 + 90, y0 + 150, bp, P.verdant, 5);
    ctx.save();
    ctx.globalAlpha = seg(g.gT, 1300, 1900, easeOutCubic);
    ctx.font = face(800, 64, FONT_DISPLAY);
    ctx.fillStyle = P.verdant;
    ctx.textAlign = 'center';
    ctx.fillText('+200%', W / 2, y0 - 36);
    ctx.font = face(400, 24, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    ctx.fillText('valuation premium · WealthManagement.com · Mercer Capital (2026)', W / 2, y0 + 320);
    ctx.textAlign = 'left';
    ctx.restore();
  } else {
    // math — the turns of EBITDA
    const y0 = 340;
    evidenceNumeral(ctx, g, W * 0.5 - 540, y0 + 96, '+1.0–1.5×', 'turns of EBITDA — growth >10% vs peers <3%', {
      size: 96, tone: 'verdant', t0: 250, source: 'three-year organic growth, net of market movement',
    });
    // the EV waterfall
    const wp = seg(g.gT, 700, 1800, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = wp;
    const bx = W * 0.5 - 400, bw = 800, bh = 60;
    ctx.fillStyle = rgba(P.paperDeep as string, 0.8);
    rr(ctx, bx, y0 + 220, bw, bh, 10); ctx.fill();
    ctx.fillStyle = P.ink;
    rr(ctx, bx, y0 + 220, bw * 0.66 * wp, bh, 10); ctx.fill();
    ctx.fillStyle = P.verdant;
    rr(ctx, bx + bw * 0.66 * wp, y0 + 220, bw * 0.15 * wp, bh, 10); ctx.fill();
    ctx.font = face(600, 27, FONT_UI);
    ctx.fillStyle = '#FCF9F1';
    ctx.fillText('$3M EBITDA', bx + 20, y0 + 260);
    ctx.fillStyle = P.verdant;
    ctx.fillText('+ $3–4.5M EV', bx + bw + 24, y0 + 260);
    ctx.font = face(400, 23, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    ctx.fillText('created not by better advice — by a better sales machine', bx, y0 + 320);
    ctx.restore();
  }
  sourceTag(ctx, 'WealthManagement.com · Mercer Capital · "Organic Growth Is Becoming the RIA Valuation Differentiator"', W);
});

void FONT_UI; void FONT_MONO; void FONT_DISPLAY; void microShake; void countUp; void highlighter; void mixHex; void clamp01;
