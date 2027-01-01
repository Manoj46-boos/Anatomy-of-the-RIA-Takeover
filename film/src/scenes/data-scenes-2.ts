/**
 * THE FINE PRINT — the data scenes, part 2: the fund machine.
 * CV flow, CV stats, guardrail timeline, retention gauge, attrition
 * bars, custody pipes, aggregator doors, the shelf, the fee conflict,
 * the steelman cards, the synergy gauge.
 */

import { registerScene } from '../core/registry.ts';
import { P, rgba, panel, rr, face, fitText, wrap, FONT_DISPLAY, FONT_MONO, FONT_UI, mixHex } from '../core/palette.ts';
import { seg, easeOutCubic, clamp01, lerp, countUp } from '../core/easing.ts';
import { inkDrawOn, sourceTag, dustMotes, slabSide, penTrail, highlighter } from '../core/vfx.ts';
import { sceneHead, evidenceNumeral, statBar, penArrow, evidenceChip, ledgerRow, evidencePanel } from './kit.ts';

// ── 1. THE CV FLOW (the exit that isn't) ─────────────────────────────────────
registerScene('cvFlow', (g) => {
  const { ctx, W, s } = g;
  const stage = String(s.stage ?? 'mechanics');
  sceneHead(ctx, g, 'THE CONTINUATION VEHICLE · THE NEW DEFAULT EXIT', 'The seller and the buyer are the same people', { tone: 'seal', titleSize: 54, y: 110, maxW: 1360 });

  const y = 430;
  const oldX = W * 0.5 - 560, cvX = W * 0.5 + 130;

  // OLD FUND — aging, desaturated
  const p1 = seg(g.gT, 200, 800, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = p1;
  slabSide(ctx, [[oldX, y], [oldX + 350, y], [oldX + 350, y + 170], [oldX, y + 170]], 20, '#8F8776', '#5F594C');
  ctx.font = face(700, 30, FONT_UI);
  ctx.fillStyle = '#FCF9F1';
  ctx.fillText('OLD FUND', oldX + 36, y + 66);
  ctx.font = face(400, 18, FONT_MONO);
  ctx.fillStyle = rgba('#FCF9F1', 0.94);
  ctx.font = face(400, 15, FONT_MONO);
  ctx.fillText('vintage 2020–22 · near term-end', oldX + 36, y + 100);
  ctx.fillText('LPs: pensions · endowments', oldX + 36, y + 124);
  ctx.restore();

  // the asset — the firm, moves from old fund to new vehicle
  const moveP = seg(g.gT, 700, 1700, easeInOutSineLocal());
  const assetX = lerp(oldX + 150, cvX + 150, moveP);
  ctx.save();
  slabSide(ctx, [[assetX - 90, y + 260], [assetX + 90, y + 260], [assetX + 90, y + 340], [assetX - 90, y + 340]], 16, '#2E5C4A', '#1F4436');
  ctx.font = face(600, 26, FONT_UI);
  ctx.fillStyle = '#FCF9F1';
  ctx.fillText('THE FIRM', assetX - 58, y + 292);
  ctx.font = face(400, 17, FONT_MONO);
  ctx.fillStyle = rgba('#FCF9F1', 0.94);
  ctx.font = face(400, 14, FONT_MONO);
  ctx.fillText('same board ·', assetX - 84, y + 304);
  ctx.fillText('same leverage', assetX - 84, y + 321);
  ctx.restore();

  // NEW VEHICLE — same sponsor
  const p2 = seg(g.gT, 1100, 1700, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = p2;
  slabSide(ctx, [[cvX, y], [cvX + 350, y], [cvX + 350, y + 170], [cvX, y + 170]], 20, '#A8453B', '#7A2B24');
  ctx.font = face(700, 30, FONT_UI);
  ctx.fillStyle = '#FCF9F1';
  ctx.fillText('NEW VEHICLE', cvX + 36, y + 66);
  ctx.font = face(400, 18, FONT_MONO);
  ctx.fillStyle = rgba('#FCF9F1', 0.94);
  ctx.font = face(400, 15, FONT_MONO);
  ctx.fillText('managed by the SAME SPONSOR', cvX + 36, y + 100);
  ctx.font = face(400, 15, FONT_MONO);
  ctx.fillText('funded by new secondary buyers', cvX + 36, y + 124);
  ctx.restore();

  // the arrows: old LPs cash OUT; the clock resets
  const aP = seg(g.gT, 1700, 2600, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = aP;
  ctx.font = face(500, 25, FONT_MONO);
  ctx.fillStyle = P.ink;
  ctx.fillText('LPs cash out ↑', oldX + 60, y - 40);
  ctx.fillStyle = P.seal;
  ctx.fillText('the CLOCK RESETS →', cvX + 50, y - 40);
  ctx.restore();
  penArrow(ctx, oldX + 150, y - 14, oldX + 150, y - 34, seg(g.gT, 1750, 2100), P.inkSoft, 4);
  penArrow(ctx, cvX + 150, y - 14, cvX + 150, y - 34, seg(g.gT, 1950, 2300), P.seal, 4);

  if (stage === 'samepeople') {
    // the reveal: the loop closes — sponsor on both sides
    const loopP = seg(g.gT, 200, 1300, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = loopP;
    // the loop arc over both boxes
    inkDrawOn(ctx, loopP, oldX + 100, y - 148, 520, 140, (c) => {
      c.beginPath();
      c.moveTo(0, 130);
      c.quadraticCurveTo(260, 6, 520, 130);
    }, { col: P.seal, lw: 5, dir: 'ltr' });
    ctx.font = face(600, 28, FONT_UI);
    ctx.fillStyle = P.seal;
    ctx.textAlign = 'center';
    ctx.fillText('THE SAME SPONSOR', oldX + 310, y - 172);
    ctx.textAlign = 'left';
    ctx.restore();
    const vP = seg(g.gT, 1500, 2300, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = vP;
    ctx.font = face(700, 46, FONT_DISPLAY);
    ctx.fillStyle = P.ink;
    ctx.textAlign = 'center';
    ctx.fillText('"Nothing is changing." — true about the business.', W / 2, 812);
    ctx.fillStyle = P.seal;
    ctx.fillText('False about the ownership.', W / 2, 862);
    ctx.textAlign = 'left';
    ctx.restore();
  }
  sourceTag(ctx, 'Preqin · GP-led secondaries · dossier CV section', W);
  dustMotes(ctx, W, 1080, g.t, 8);
});

function easeInOutSineLocal() {
  return (t: number): number => -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
}

// ── 2. CV STATS ──────────────────────────────────────────────────────────────
registerScene('cvStats', (g) => {
  const { ctx, W } = g;
  sceneHead(ctx, g, 'THE DEFAULT · CONTINUATION VEHICLES BY SHARE', 'The exit that isn\u2019t an exit is becoming the default', { tone: 'seal', titleSize: 52, y: 108, maxW: 1420 });

  const rows = [
    { v: '52%', l: 'of the ENTIRE secondary market was GP-led — by 2021', f: 0.52, tone: P.slate, src: 'Preqin', t0: 200 },
    { v: '19%', l: 'of all PE asset sales — H1-2025', f: 0.19, tone: P.gilt, src: 'dossier CV section', t0: 700 },
    { v: '30–40%', l: 'of all PE exits projected across 2026–27', f: 0.35, tone: P.seal, src: 'Mayer Brown (2026)', t0: 1200 },
    { v: '53–68%', l: 'of CV volume is single-asset deals — exactly like Savant', f: 0.6, tone: P.verdant, src: 'dossier CV projections', t0: 1700 },
  ];
  const bx = W * 0.5 - 560;
  rows.forEach((r, i) => {
    const y = 284 + i * 126;
    evidenceNumeral(ctx, g, bx, y + 30, r.v, r.l, { size: 56, tone: 'ink', t0: r.t0, labelSize: 25, labelMaxW: 720 });
    statBar(ctx, g, bx + 760, y + 4, 380, 20, r.f, r.t0 + 200, r.tone);
  });
  const vP = seg(g.gT, 2400, 3000, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = vP;
  ctx.font = face(600, 38, FONT_DISPLAY);
  ctx.fillStyle = P.seal;
  ctx.textAlign = 'center';
  ctx.fillText('The textbook exit is no longer the dominant one.', W / 2, 806);
  ctx.textAlign = 'left';
  ctx.restore();
  sourceTag(ctx, 'Preqin · Mayer Brown (2026) · dossier CV section & projections', W);
});

// ── 3. THE GUARDRAIL TIMELINE ────────────────────────────────────────────────
registerScene('guardrailTimeline', (g) => {
  const { ctx, W, s } = g;
  const stage = String(s.stage ?? 'rule');
  sceneHead(ctx, g, 'THE GUARDRAILS · FAIRNESS, VACATED', 'The price check was deleted', { tone: 'slate', titleSize: 56, y: 110 });

  const y = 480;
  const x0 = W * 0.5 - 500, x1 = W * 0.5 + 500;
  // the rail
  inkDrawOn(ctx, seg(g.gT, 150, 700, easeOutCubic), x0, y, x1 - x0, 8, (c) => {
    c.beginPath(); c.moveTo(0, 0); c.lineTo(x1 - x0, 0);
  }, { col: P.inkSoft, lw: 4, dir: 'ltr' });

  const stops = stage === 'rule'
    ? [
        { d: 'AUG 2023', l: 'SEC adopts the fairness-opinion rule', tone: P.slate, t0: 250 },
        { d: 'JUN 2024', l: 'Fifth Circuit strikes it down — unanimous', tone: P.seal, t0: 900 },
        { d: 'NOW', l: 'what remains: §§206(1)-(2), non-waivable', tone: P.ink, t0: 1600 },
      ]
    : [
        { d: '2023', l: 'SEC v. American Infrastructure Funds — >$1.6M settlement', tone: P.seal, t0: 250 },
        { d: 'JAN 2026', l: 'ILPA disclosure template', tone: P.slate, t0: 800 },
        { d: 'MAY 2026', l: 'ILPA: rolling investors "no worse off"', tone: P.slate, t0: 1400 },
      ];
  stops.forEach((st, i) => {
    const x = x0 + 110 + i * ((x1 - x0 - 220) / (stops.length - 1));   // chronological, left → right
    const p = seg(g.gT, st.t0, st.t0 + 500, easeOutCubic);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    ctx.fillStyle = st.tone;
    ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rgba(P.paperTop, 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = face(600, 26, FONT_MONO);
    ctx.fillStyle = st.tone;
    ctx.fillText(st.d, x - 58, y - 60);
    ctx.font = face(500, 25, FONT_UI);
    ctx.fillStyle = P.ink;
    wrapFill(ctx, st.l, x - 170, y + 54, 340, 34);
    ctx.restore();
  });
  // the vacatur strike-through
  if (stage === 'rule') {
    const sp = seg(g.gT, 1100, 1500, easeOutCubic);
    if (sp > 0) {
      ctx.save();
      ctx.globalAlpha = sp;
      ctx.strokeStyle = P.seal;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x0 + 110 + ((x1 - x0 - 220) / 2) - 130, y - 46);
      ctx.lineTo(x0 + 110 + ((x1 - x0 - 220) / 2) + 130, y - 34);
      ctx.stroke();
      ctx.restore();
    }
  }
  const vP = seg(g.gT, 2400, 3000, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = vP;
  ctx.font = face(500, 36, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  ctx.textAlign = 'center';
  ctx.fillText(stage === 'rule'
    ? 'The rule that forced an independent price check was deleted.'
    : 'What protects you now: a fiduciary principle and a disclosure form.', W / 2, 756);
  ctx.textAlign = 'left';
  ctx.restore();
  sourceTag(ctx, 'SEC Private Fund Advisers rule · 5th Cir. · ILPA · SEC v. American Infrastructure Funds', W);
});

function wrapFill(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number): void {
  ctx.font = face(500, 25, FONT_UI);
  const words = text.split(' ');
  const rows: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > maxW && cur) { rows.push(cur); cur = w; } else cur = t;
  }
  if (cur) rows.push(cur);
  rows.forEach((r, i) => ctx.fillText(r, x, y + i * lh));
}

// ── 4. THE RETENTION GAUGE (LPL 90 vs 80) ────────────────────────────────────
registerScene('retentionGauge', (g) => {
  const { ctx, W } = g;
  sceneHead(ctx, g, 'THE PROMISE · LPL–COMMONWEALTH', '90% target against an 80% precedent', { tone: 'verdant', titleSize: 56, y: 110 });

  const y = 400;
  // two gauges side by side
  const gauges = [
    { label: 'THE TARGET', v: 90, tone: P.verdant, x: W * 0.5 - 420, sub: 'Steinmeier: "ambitious"', t0: 200 },
    { label: 'THE PRECEDENT', v: 80, tone: P.seal, x: W * 0.5 + 60, sub: 'the prior deal kept 80%', t0: 700 },
  ];
  for (const gd of gauges) {
    const p = seg(g.gT, gd.t0, gd.t0 + 700, easeOutCubic);
    if (p <= 0) continue;
    ctx.save();
    ctx.globalAlpha = p;
    evidencePanel(ctx, g, gd.x, y, 360, 330, { aged: gd.tone === P.verdant });
    const cx = gd.x + 180, cy = y + 190, r = 110;
    ctx.strokeStyle = rgba(P.grid, 0.9);
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
    // the arc fill
    ctx.strokeStyle = gd.tone;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * (gd.v / 100) * p);
    ctx.stroke();
    ctx.font = face(800, 74, FONT_DISPLAY);
    ctx.fillStyle = gd.tone;
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(gd.v * p)}%`, cx, cy + 26);
    ctx.textAlign = 'left';
    ctx.font = face(600, 27, FONT_UI);
    ctx.fillStyle = P.ink;
    ctx.fillText(gd.label, gd.x + 40, y + 48);
    ctx.font = face(400, 23, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    ctx.fillText(gd.sub, gd.x + 40, y + 300);
    ctx.restore();
  }
  // the gap callout
  const gp = seg(g.gT, 1700, 2400, easeOutCubic);
  if (gp > 0) {
    ctx.save();
    ctx.globalAlpha = gp;
    ctx.font = face(600, 36, FONT_DISPLAY);
    ctx.fillStyle = P.ink;
    ctx.textAlign = 'center';
    ctx.fillText('The gap is not a rounding error.', W / 2, 776);
    ctx.fillText('It is several hundred human beings deciding whether trust is transferable.', W / 2, 816);
    ctx.textAlign = 'left';
    ctx.restore();
  }
  sourceTag(ctx, 'LPL press release · RIA Biz (Aug 2025) · 90% target vs 80% prior deal', W);
});

// ── 5. THE ATTRITION BARS ────────────────────────────────────────────────────
registerScene('attritionBars', (g) => {
  const { ctx, W, s } = g;
  const stage = String(s.stage ?? 'advisors');
  sceneHead(ctx, g, 'THE DATA · WHAT ACTUALLY HAPPENS AFTER A SALE', stage === 'advisors' ? 'Advisors leave when the promise breaks' : 'Clients leave when the deal is big', { tone: 'seal', titleSize: 54, y: 110, maxW: 1400 });

  if (stage === 'advisors') {
    const rows = [
      { l: 'firms reporting "somewhat" higher advisor departures', v: '≈20%', f: 0.2, tone: P.slate, t0: 200 },
      { l: 'reporting "much higher" — a marked rise year over year', v: '≈10%', f: 0.1, tone: P.seal, t0: 600 },
    ];
    rows.forEach((r, i) => {
      const y = 330 + i * 160;
      evidenceNumeral(ctx, g, W * 0.5 - 540, y + 30, r.v, r.l, { size: 58, tone: 'ink', t0: r.t0, labelSize: 26, source: 'DeVoe & Company survey · via AdvisorHub (2026)' });
      statBar(ctx, g, W * 0.5 + 120, y + 6, 380, 22, r.f, r.t0 + 200, r.tone);   // 20 % = one fifth of the track
    });
    // the career-path gap
    const cpP = seg(g.gT, 1400, 2400, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = cpP;
    ctx.font = face(600, 32, FONT_UI);
    ctx.fillStyle = P.ink;
    ctx.fillText('68% of next-generation advisors want a defined career path.', W * 0.5 - 540, 640);
    ctx.fillText('38% of RIAs have articulated one — down from 50% in 2024.', W * 0.5 - 540, 684);
    statBar(ctx, g, W * 0.5 - 540, 704, 500, 16, 0.68, 1800, P.verdant);
    statBar(ctx, g, W * 0.5 - 540, 730, 500, 16, 0.38, 2100, P.seal);
    ctx.restore();
    const vP = seg(g.gT, 2600, 3200, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = vP;
    ctx.font = face(500, 34, FONT_DISPLAY);
    ctx.fillStyle = P.ink;
    ctx.textAlign = 'center';
    ctx.fillText('The driver is clarity, not compensation.', W / 2, 800);
    ctx.textAlign = 'left';
    ctx.restore();
  } else {
    const rows = [
      { a: '8.4%', b: '3.2%', l: 'client turnover — 2023 equity sellers vs firms that did not sell', t0: 200 },
      { a: '4.3%', b: '1.4%', l: 'turnover — firms above $1B vs below $500M', t0: 1000 },
    ];
    rows.forEach((r, i) => {
      const y = 340 + i * 210;
      const pA = seg(g.gT, r.t0, r.t0 + 800, easeOutCubic);
      const pB = seg(g.gT, r.t0 + 250, r.t0 + 1050, easeOutCubic);
      // the pair — sold vs not
      ctx.save();
      ctx.globalAlpha = pA;
      ctx.font = face(800, 82, FONT_DISPLAY);
      ctx.fillStyle = P.seal;
      ctx.fillText(r.a, W * 0.5 - 480, y);
      ctx.font = face(400, 24, FONT_MONO);
      ctx.fillStyle = P.inkSoft;
      ctx.fillText('SOLD', W * 0.5 - 470, y + 40);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = pB;
      ctx.font = face(800, 82, FONT_DISPLAY);
      ctx.fillStyle = P.inkSoft;
      ctx.fillText(r.b, W * 0.5 - 130, y);
      ctx.font = face(400, 24, FONT_MONO);
      ctx.fillStyle = P.inkFaint;
      ctx.fillText('NOT SOLD', W * 0.5 - 130, y + 40);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = seg(g.gT, r.t0 + 500, r.t0 + 1300, easeOutCubic);
      ctx.font = face(500, 28, FONT_UI);
      ctx.fillStyle = P.ink;
      wrapFill(ctx, r.l, W * 0.5 + 180, y - 20, 470, 34);
      ctx.restore();
    });
    const vP = seg(g.gT, 2200, 2800, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = vP;
    ctx.font = face(600, 38, FONT_DISPLAY);
    ctx.fillStyle = P.ink;
    ctx.textAlign = 'center';
    ctx.fillText('The bigger and more visible the deal, the more clients walk.', W / 2, 764);
    ctx.textAlign = 'left';
    ctx.restore();
    sourceTag(ctx, 'Financial Advisor Magazine · RIA Biz · post-acquisition benchmarking (2023–26)', W);
  }
});

// ── 6. CUSTODY PIPES (Vanguard–Altruist) ─────────────────────────────────────
registerScene('custodyPipes', (g) => {
  const { ctx, W } = g;
  sceneHead(ctx, g, 'THE QUIETEST CASE · THE PLUMBING BENEATH THE ADVICE', 'The custodians are buying the channel', { tone: 'gilt', titleSize: 54, y: 110, maxW: 1360 });

  // the vertical integration stack: assets → custodian → advisor → you
  const layers = [
    { l: 'YOUR ASSETS', tone: P.ink, x: W * 0.5 - 120, y: 268 },
    { l: 'THE CUSTODIAN', tone: P.gilt, x: W * 0.5 - 120, y: 372 },
    { l: 'THE ADVISOR', tone: P.slate, x: W * 0.5 - 120, y: 476 },
    { l: 'YOU', tone: P.verdant, x: W * 0.5 - 120, y: 580 },
  ];
  layers.forEach((ly, i) => {
    const p = seg(g.gT, 150 + i * 260, 750 + i * 260, easeOutCubic);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    slabSide(ctx, [[ly.x - 190, ly.y], [ly.x + 190, ly.y], [ly.x + 190, ly.y + 78], [ly.x - 190, ly.y + 78]], 16, mixHex(ly.tone, '#FFFFFF', 0.12), mixHex(ly.tone, '#000000', 0.3));
    ctx.font = face(700, 27, FONT_UI);
    ctx.fillStyle = '#FCF9F1';
    ctx.textAlign = 'center';
    ctx.fillText(ly.l, ly.x, ly.y + 47);
    ctx.textAlign = 'left';
    ctx.restore();
    if (i < layers.length - 1) {
      penArrow(ctx, ly.x, ly.y + 84, ly.x, ly.y + 116, seg(g.gT, 300 + i * 260, 800 + i * 260), rgba(P.inkSoft, 0.8), 3.4);
    }
  });
  // the acquisition arrows: Vanguard→Altruist, Schwab→Dynasty
  const aP = seg(g.gT, 1400, 2400, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = aP;
  ctx.font = face(600, 30, FONT_UI);
  ctx.fillStyle = P.seal;
  ctx.font = face(600, 27, FONT_UI);
  ctx.fillStyle = P.seal;
    ctx.font = face(600, 25, FONT_UI);
    ctx.fillText('Vanguard → Altruist: reported $4.6B — kept standalone ("the integrator chose not to integrate")', W * 0.5 - 560, 708);
    ctx.fillText('Schwab → Dynasty: minority stake, backed by BlackRock · JPMorgan · Fortress', W * 0.5 - 560, 744);
    ctx.font = face(400, 21, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    fitText(ctx, 'front-end ticket charges eliminated → the money moved to back-end revenue sharing and shelf-space fees', W * 0.5 - 560, 780, 1240, 21, 400, FONT_MONO, P.inkSoft, 15);
  ctx.restore();
  sourceTag(ctx, 'Kitces.com · "The Latest in Financial #AdvisorTech" (Sept 2026)', W);
});

// ── 7. THE DOOR MODELS ───────────────────────────────────────────────────────
registerScene('doorModels', (g) => {
  const { ctx, W } = g;
  sceneHead(ctx, g, 'THE STRUCTURE · WHICH DOOR DID YOUR ADVISOR WALK THROUGH?', 'Three kinds of owner', { tone: 'verdant', titleSize: 56, y: 110 });

  const doors = [
    { t: 'PURE AGGREGATOR', sub: 'keeps its own ADV and brand', note: 'maximum autonomy', tone: P.verdant, x: W * 0.5 - 600 },
    { t: 'INTEGRATOR', sub: 'a branch under the parent\u2019s ADV', note: 'fully absorbed', tone: P.seal, x: W * 0.5 - 160 },
    { t: 'HYBRID', sub: 'sits between the two', note: 'partial identity', tone: P.slate, x: W * 0.5 + 280 },
  ];
  doors.forEach((d, i) => {
    const p = seg(g.gT, 200 + i * 300, 900 + i * 300, easeOutCubic);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    const x = d.x, y = 268, w = i === 2 ? 300 : 340, h = 360;
    // the door — a paper panel with an engraved frame + handle
    panel(ctx, x, y, w, h, { r: 4 });
    ctx.strokeStyle = rgba(d.tone, 0.85);
    ctx.lineWidth = 5;
    rr(ctx, x + 16, y + 16, w - 32, h - 32, 3);
    ctx.stroke();
    // panels inside the door
    ctx.lineWidth = 2;
    ctx.strokeStyle = rgba(d.tone, 0.4);
    rr(ctx, x + 40, y + 44, w - 80, 130, 3); ctx.stroke();
    rr(ctx, x + 40, y + 200, w - 80, 130, 3); ctx.stroke();
    // the handle
    ctx.fillStyle = P.gilt;
    ctx.beginPath(); ctx.arc(x + w - 52, y + h / 2, 8, 0, Math.PI * 2); ctx.fill();
    // the label plate
    ctx.fillStyle = rgba(P.paperPanel, 0.95);
    rr(ctx, x + 30, y + h + 14, w - 60, 96, 6);
    ctx.fill();
    ctx.strokeStyle = rgba(P.hairline, 0.9);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = face(700, 28, FONT_UI);
    ctx.fillStyle = d.tone;
    ctx.fillText(d.t, x + 46, y + h + 48);
    ctx.font = face(400, 22, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    fitText(ctx, d.sub, x + 46, y + h + 78, w - 80, 26, 500, FONT_UI, P.inkSoft, 18);
    ctx.fillStyle = P.ink;
    ctx.font = face(600, 22, FONT_UI);
    ctx.fillText(d.note, x + 46, y + h + 102);
    ctx.restore();
  });
  const vP = seg(g.gT, 2200, 2900, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = vP;
  ctx.font = face(500, 36, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  ctx.textAlign = 'center';
  ctx.fillText('The door decides how much of the relationship is still your advisor\u2019s.', W / 2, 784);
  
  ctx.textAlign = 'left';
  ctx.restore();
  sourceTag(ctx, 'The Oasis Group · SS&C · "Not All RIA Aggregators Are Equal" · Form ADV', W);
});

// ── 8. THE SHELF (bundling) ──────────────────────────────────────────────────
registerScene('shelfBundling', (g) => {
  const { ctx, W } = g;
  sceneHead(ctx, g, 'THE SHELF · THE GROWTH PLAYBOOK IS BUNDLING', 'What appears on the shelf after a sale', { tone: 'verdant', titleSize: 56, y: 110 });

  // the shelf — two engraved boards, products filling in
  const sy = 380;
  ctx.save();
  ctx.strokeStyle = rgba(P.ink, 0.4);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(W * 0.5 - 560, sy); ctx.lineTo(W * 0.5 + 560, sy);
  ctx.moveTo(W * 0.5 - 560, sy + 190); ctx.lineTo(W * 0.5 + 560, sy + 190);
  ctx.stroke();
  ctx.restore();
  const products = ['TAX', 'TRUST', 'OCIO', 'FAMILY OFFICE', 'PRIVATE CREDIT', 'PRIVATE EQUITY'];
  products.forEach((p2, i) => {
    const row = i < 3 ? 0 : 1;
    const x = W * 0.5 - 330 + (i % 3) * 330;   // the row of books is centred on the shelves
    const y = row === 0 ? sy : sy + 190;
    const p = seg(g.gT, 300 + i * 240, 900 + i * 240, easeOutCubic);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate(0, (1 - p) * 14);
    // the product spine — a book on the shelf
    const bw = 240, bh = 140;
    ctx.fillStyle = i >= 4 ? rgba(P.seal, 0.12) : rgba(P.verdant, 0.10);
    rr(ctx, x - bw / 2, y - bh, bw, bh, 6);
    ctx.fill();
    ctx.strokeStyle = i >= 4 ? rgba(P.seal, 0.7) : rgba(P.verdant, 0.7);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.font = face(700, 26, FONT_MONO);
    ctx.fillStyle = i >= 4 ? P.seal : P.verdant;
    ctx.textAlign = 'center';
    ctx.fillText(p2, x, y - bh / 2 + 4);
    ctx.textAlign = 'left';
    ctx.restore();
  });
  // the demand stats
  evidenceNumeral(ctx, g, W * 0.5 - 560, 700, '91%', 'of advisors call private-markets access critical', { size: 76, tone: 'verdant', t0: 1800, labelSize: 25, source: 'AssetMark Advisor Insights (2026)' });
  evidenceNumeral(ctx, g, W * 0.5 + 120, 700, '68%', 'of RIAs would switch platforms to get them', { size: 76, tone: 'gilt', t0: 2100, labelSize: 25, source: 'AssetMark Advisor Insights (2026)' });
});

// ── 9. THE FEE CONFLICT ──────────────────────────────────────────────────────
registerScene('feeConflict', (g) => {
  const { ctx, W, s } = g;
  const stage = String(s.stage ?? 'carry');
  sceneHead(ctx, g, 'THE CONFLICT · STRUCTURAL, NOT ACCIDENTAL', stage === 'carry' ? 'The carry remains' : 'What the exam priorities target', { tone: 'seal', titleSize: 56, y: 110, maxW: 1400 });

  if (stage === 'carry') {
    // the two-fee flow: advisory fee (waived) + carry (remains)
    const y = 380;
    const rows = [
      { l: 'ADVISORY FEE', v: 'often WAIVED — to look clean', tone: P.inkSoft, t0: 200, waived: true },
      { l: 'CARRIED INTEREST', v: 'STAYS — the manager\u2019s performance fee', tone: P.seal, t0: 700, waived: false },
    ];
    rows.forEach((r, i) => {
      const yy = y + i * 170;
      const p = seg(g.gT, r.t0, r.t0 + 600, easeOutCubic);
      if (p <= 0) return;
      ctx.save();
      ctx.globalAlpha = p;
      evidencePanel(ctx, g, W * 0.5 - 500, yy, 1000, 120, { aged: !r.waived });
      ctx.font = face(700, 34, FONT_UI);
      ctx.fillStyle = r.waived ? P.inkSoft : P.seal;
      ctx.fillText(r.l, W * 0.5 - 460, yy + 50);
      ctx.font = face(400, 25, FONT_MONO);
      ctx.fillStyle = P.inkSoft;
      ctx.fillText(r.v, W * 0.5 - 460, yy + 86);
      if (r.waived) {
        // the waiver strike
        const sp = seg(g.gT, r.t0 + 300, r.t0 + 700, easeOutCubic);
        if (sp > 0) {
          ctx.strokeStyle = rgba(P.seal, 0.7);
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(W * 0.5 - 460, yy + 44);
          ctx.lineTo(W * 0.5 - 460 + 320 * sp, yy + 30);
          ctx.stroke();
        }
      }
      ctx.restore();
    });
    // the quiet incentive
    const qP = seg(g.gT, 1600, 2300, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = qP;
    ctx.font = face(600, 40, FONT_DISPLAY);
    ctx.fillStyle = P.ink;
    ctx.textAlign = 'center';
    ctx.fillText('The carry is a powerful, quiet incentive', W / 2, 718);
    ctx.fillStyle = P.seal;
    ctx.fillText('to recommend the internal product.', W / 2, 766);
    ctx.textAlign = 'left';
    ctx.restore();
  } else {
    // the exam priorities chips
    const items = [
      'IMPARTIALITY OF ADVICE', 'COMPLEX & ILLIQUID PRODUCTS', '"CHERRY-PICKING" TRADES',
      'UNDISCLOSED REVENUE SHARING', 'CASH-SWEEP PROGRAMS', 'HIGHER-COST SHARE CLASSES',
    ];
    items.forEach((it, i) => {
      const p = seg(g.gT, 200 + i * 220, 800 + i * 220, easeOutCubic);
      if (p <= 0) return;
      ctx.save();
      ctx.globalAlpha = p;
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = W * 0.5 - 560 + col * 380, y = 320 + row * 190;
      evidencePanel(ctx, g, x, y, 350, 150, { aged: i === 2 });
      ctx.font = face(700, 26, FONT_UI);
      ctx.fillStyle = P.seal;
      fitText(ctx, it, x + 28, y + 62, 350 - 56, 26, 700, FONT_UI, P.seal, 18);
      ctx.font = face(400, 21, FONT_MONO);
      ctx.fillStyle = P.inkSoft;
      ctx.fillText('SEC 2026 exam priorities', x + 28, y + 108);
      ctx.restore();
    });
    // the marketing rule
    const mP = seg(g.gT, 1800, 2400, easeOutCubic);
    ctx.save();
    ctx.globalAlpha = mP;
    ctx.font = face(600, 34, FONT_UI);
    ctx.fillStyle = P.ink;
    ctx.fillText('And the Marketing Rule: conflicts disclosed "clear and prominently" —', W * 0.5 - 560, 716);
    ctx.fillText('not buried behind a hyperlink.', W * 0.5 - 560, 758);
    ctx.restore();
  }
  sourceTag(ctx, 'SEC Division of Examinations · 2026 Examination Priorities · Rule 206(4)-1', W);
});

// ── 10. THE STEELMAN CARDS ───────────────────────────────────────────────────
registerScene('steelman', (g) => {
  const { ctx, W, s } = g;
  const card = String(s.card ?? 'succession');

  interface Spec { kicker: string; title: string; rows: Array<[string, string]>; tone: 'verdant' | 'gilt' | 'slate' | 'seal'; verdict: string }
  const specs: Record<string, Spec> = {
    succession: {
      kicker: 'THE STEELMAN · THE PROBLEM THE PLATFORM SOLVES',
      title: 'The quiet wind-down is the alternative',
      rows: [
        ['69%', 'of financial advisors are 55 or older'],
        ['few', 'have a viable succession plan'],
        ['one buyer', 'can keep the firm alive, staff employed, clients served'],
      ],
      tone: 'verdant',
      verdict: 'The romantic alternative — a noble boutique forever — is rarely available.',
    },
    compliance: {
      kicker: 'THE STEELMAN · COMPLIANCE IS A REAL, RISING COST',
      title: 'Scale is genuinely protective',
      rows: [
        ['$100M → $1B', 'the proposed small-entity threshold jump'],
        ['+32%', 'phishing attacks on advisory firms, year over year'],
        ['29%', 'of RIAs have fully implemented zero-trust architecture'],
      ],
      tone: 'slate',
      verdict: 'A small firm cannot afford what a platform spreads across thousands.',
    },
    capability: {
      kicker: 'THE STEELMAN · CAPABILITY',
      title: 'The tools genuinely improve',
      rows: [
        ['55%', 'of advisors rank integrated tech among the most-valued services'],
        ['68%', 'of RIAs adopted AI by 2025 — up from 42% in 2024'],
        ['$300–500 → $45–80', 'client-acquisition cost, lead brokers → owned engine'],
      ],
      tone: 'gilt',
      verdict: 'For the client: better tools, faster service, private markets they want.',
    },
    governance: {
      kicker: 'THE STEELMAN · GOVERNANCE',
      title: 'Better than the founder\u2019s kitchen table',
      rows: [
        ['5–7', 'members on a lean board'],
        ['independent', 'directors, audit, comp and risk committees'],
        ['documented', 'charters — structure de-risks the firm'],
      ],
      tone: 'verdant',
      verdict: 'Strong governance is a value driver, not a tax on the business.',
    },
  };
  const sp = specs[card];
  sceneHead(ctx, g, sp.kicker, sp.title, { tone: sp.tone, titleSize: 56, y: 110, maxW: 1360 });

  sp.rows.forEach((row, i) => {
    const y = 284 + i * 148;
    const p = seg(g.gT, 250 + i * 300, 900 + i * 300, easeOutCubic);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    evidencePanel(ctx, g, W * 0.5 - 560, y, 1120, 126, { aged: i === 1 });
    ctx.font = face(800, 60, FONT_DISPLAY);
    ctx.fillStyle = P[sp.tone];
    fitText(ctx, row[0], W * 0.5 - 510, y + 76, 520, 60, 800, FONT_DISPLAY, P[sp.tone], 34);
    ctx.font = face(500, 28, FONT_UI);
    ctx.fillStyle = P.ink;
    const lrows = wrap(ctx, row[1], 500, 26, 500, FONT_UI);
    ctx.font = face(500, lrows.length > 1 ? 23 : 27, FONT_UI);
    lrows.forEach((r, li) => ctx.fillText(r, W * 0.5 + 40, y + (lrows.length > 1 ? 54 + li * 30 : 72)));
    ctx.restore();
  });
  const vP = seg(g.gT, 2200, 2900, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = vP;
  ctx.font = face(500, 38, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  ctx.textAlign = 'center';
  fitText(ctx, sp.verdict, W / 2, 778, 1150, 38, 500, FONT_DISPLAY, P.ink, 28);
  ctx.textAlign = 'left';
  ctx.restore();
  sourceTag(ctx, 'Gorman Jones · Mercer · SEC 2026 priorities · Cerulli · Deloitte · VastAdvisor · NACD (2026)', W);
});

// ── 11. THE SYNERGY GAUGE (the $150K hire) ───────────────────────────────────
registerScene('synergyGauge', (g) => {
  const { ctx, W, s } = g;
  const stage = String(s.stage ?? 'gap');
  sceneHead(ctx, g, 'THE CASE THAT SHOULD MAKE A SKEPTIC PAUSE · POST-MERGER INTEGRATION', stage === 'gap' ? 'Sloppy integration destroys the value' : 'The fix was a person — the cheapest line item', { tone: 'gilt', titleSize: 52, y: 106, maxW: 1440 });

  const y = 360;
  // the capture bar 60% → 85%
  const frac = stage === 'gap' ? 0.6 : 0.85;
  const p = seg(g.gT, 300, 1200, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = p;
  ctx.font = face(600, 30, FONT_UI);
  ctx.fillStyle = P.ink;
  ctx.fillText('SYNERGY CAPTURE', W * 0.5 - 500, y - 30);
  ctx.restore();
  statBar(ctx, g, W * 0.5 - 500, y, 1000, 54, frac, 400, stage === 'gap' ? P.seal : P.verdant);
  ctx.font = face(800, 56, FONT_DISPLAY);
  ctx.fillStyle = stage === 'gap' ? P.seal : P.verdant;
  ctx.fillText(`${Math.round(frac * 100)}%`, W * 0.5 + 520, y + 44);

  const rows = stage === 'gap'
    ? [
        ['$600K', 'of annual EBITDA improvement, unrealized'],
        ['$6M', 'of enterprise value gone at a 10× exit multiple'],
        ['200–300bps', 'of investment-return drag'],
      ]
    : [
        ['$150–200K', 'an interim integration leader, 9–12 months'],
        ['60% → 85%', 'synergy capture, lifted by one hire'],
        ['most value', 'destroyed by integration is saveable by management'],
      ];
  rows.forEach((r, i) => {
    const ry = 480 + i * 138;
    const rp = seg(g.gT, 700 + i * 300, 1400 + i * 300, easeOutCubic);
    if (rp <= 0) return;
    ctx.save();
    ctx.globalAlpha = rp;
    evidenceNumeral(ctx, g, W * 0.5 - 500, ry + 30, r[0], r[1], { size: 58, tone: stage === 'gap' ? 'seal' : 'verdant', t0: 800 + i * 300, labelSize: 27 });
    ctx.restore();
  });
  sourceTag(ctx, 'ECA Partners · "Post-Merger Integration Leadership" (2026)', W);
});

void countUp; void ledgerRow; void FONT_MONO; void dustMotes;
