/**
 * THE FINE PRINT — the staged scenes: the host frame, the kitchen table,
 * the fund clock, the case files, and THE OWNERSHIP CLOCK (the film's
 * artifact / save trigger).
 */

import { registerScene } from '../core/registry.ts';
import { P, rgba, panel, rr, face, fitText, FONT_DISPLAY, FONT_MONO, FONT_UI, mixHex } from '../core/palette.ts';
import { seg, easeOutCubic, clamp01, lerp, countUp } from '../core/easing.ts';
import { inkDrawOn, sourceTag, dustMotes, slabSide, penTrail, highlighter, waxSeal } from '../core/vfx.ts';
import { sceneHead, evidenceNumeral, statBar, evidenceChip, penArrow, evidencePanel } from './kit.ts';
import { drawPresenter, loadAtlas } from '../core/figure3d.ts';
import { PRESENTER_H } from '../core/presenter.ts';
import type { SceneCtx } from '../core/registry.ts';

// ── 1. THE HOST FRAME ────────────────────────────────────────────────────────
registerScene('hostFrame', (g) => {
  const { ctx, W, H, s } = g;
  const gesture = String(s.gesture ?? 'present');
  const headline = String(s.headline ?? '');
  const kick = String(s.kick ?? '');

  // the figure is the director's 3D presenter (the lane, screen space); the scene's
  // `gesture` prop is honoured by the presenter schedule (brace/think/shrug/present)
  void gesture;

  // the headline — right two-thirds, display serif
  const hp = seg(g.gT, 160, 760, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = hp;
  // kicker
  ctx.font = face(600, 26, FONT_MONO);
  try { (ctx as unknown as { letterSpacing?: string }).letterSpacing = '5px'; } catch { /* noop */ }
  ctx.fillStyle = P.seal;
  ctx.fillText(kick.toUpperCase(), W * 0.44, 300);
  try { (ctx as unknown as { letterSpacing?: string }).letterSpacing = '0px'; } catch { /* noop */ }
  // headline (2 rows max)
  ctx.font = face(700, 88, FONT_DISPLAY);
  const words = headline.split(' ');
  const rows: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > 760 && cur) { rows.push(cur); cur = w; } else cur = test;
  }
  if (cur) rows.push(cur);
  rows.forEach((r, i) => {
    ctx.fillStyle = i === rows.length - 1 ? P.seal : P.ink;
    ctx.fillText(r, W * 0.44, 400 + i * 104);
  });
  // the pen underline on the last row
  const lastW = ctx.measureText(rows[rows.length - 1] ?? '').width;
  inkDrawOn(ctx, seg(g.gT, 500, 1200, easeOutCubic), W * 0.44, 400 + (rows.length - 1) * 104 + 30, lastW, 8, (c) => {
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(lastW / 2, 5, lastW, 1);
  }, { col: rgba(P.seal, 0.8), lw: 3.6, dir: 'ltr' });
  ctx.restore();
  dustMotes(ctx, W, H, g.t, 10);
});

// ── 2. THE KITCHEN TABLE ─────────────────────────────────────────────────────
registerScene('kitchenTable', (g) => {
  const { ctx, W, H, s } = g;
  const stage = String(s.stage ?? 'arrive');
  sceneHead(ctx, g, 'ACT FOUR · WHERE OWNERSHIP ACTUALLY LANDS', 'It arrives at the kitchen table', { tone: 'verdant', titleSize: 56, y: 108 });

  // the kitchen: two SEATED 3D figures (client left, advisor right) at a table whose
  // top sits at their hands, legs down to the floor line
  const floorY = 866;
  const tableTop = 664, tableX0 = 600, tableX1 = 1360;   // the top meets the seated hands
  const kk = PRESENTER_H / (loadAtlas().figureM * (loadAtlas().clips['seated'].h / loadAtlas().heightM));
  const seated = (x: number, flip: boolean, alpha: number) => {
    const meta = loadAtlas().clips['seated'];
    const L = meta.frames;
    const frame = 1 + (Math.floor((g.t / 1000) * 24) % L);
    drawPresenter(ctx, { clip: 'seated', yaw: 0, frame, x, feetY: floorY, height: PRESENTER_H, flip, alpha });
  };
  // the platform layer slides in BEHIND the advisor — the visual thesis
  if (stage === 'arrive') {
    const layerP = seg(g.gT, 1500, 2600, easeOutCubic);
    if (layerP > 0) {
      ctx.save();
      ctx.globalAlpha = layerP * 0.92;
      const lx = lerp(1500, 1560, layerP);
      const lw = 300, lh = 300;
      ctx.fillStyle = rgba(P.slate, 0.16);
      rr(ctx, lx - lw / 2, tableTop - lh, lw, lh, 10);
      ctx.fill();
      ctx.strokeStyle = rgba(P.slate, 0.75);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.font = face(700, 26, FONT_UI);
      ctx.fillStyle = P.slate;
      ctx.textAlign = 'center';
      ctx.fillText('THE PLATFORM', lx, tableTop - lh + 40);
      ctx.font = face(400, 21, FONT_MONO);
      ctx.fillStyle = rgba(P.inkSoft, 0.95);
      fitText(ctx, 'new product shelf', lx, tableTop - lh + 84, lw - 30, 21, 400, FONT_MONO, rgba(P.inkSoft, 0.95), 16);
      fitText(ctx, 'new fee line', lx, tableTop - lh + 116, lw - 30, 21, 400, FONT_MONO, rgba(P.inkSoft, 0.95), 16);
      fitText(ctx, 'a new voice on the phone', lx, tableTop - lh + 148, lw - 30, 21, 400, FONT_MONO, rgba(P.inkSoft, 0.95), 16);
      ctx.textAlign = 'left';
      ctx.restore();
    }
  }
  // the figures (behind the table)
  seated(760, false, 1);            // the client
  seated(1200, true, 1);            // the advisor (mirrored breathing)
  void kk;
  // the table — a walnut top with a lit front edge and four legs to the floor
  ctx.save();
  ctx.fillStyle = mixHex(P.deskLit, '#FFFFFF', 0.14);
  rr(ctx, tableX0, tableTop - 14, tableX1 - tableX0, 14, 4);
  ctx.fill();                                        // the top surface seen from above
  ctx.fillStyle = mixHex(P.desk, '#000000', 0.2);
  ctx.fillRect(tableX0, tableTop, tableX1 - tableX0, 26);   // the edge
  ctx.fillStyle = rgba('#D9B98A', 0.4);
  ctx.fillRect(tableX0, tableTop - 14, tableX1 - tableX0, 3);
  ctx.fillStyle = mixHex(P.desk, '#000000', 0.35);
  for (const lx of [tableX0 + 26, tableX1 - 54]) {
    ctx.fillRect(lx, tableTop + 26, 28, floorY - tableTop - 26);
  }
  ctx.restore();
  // two cups standing on the table
  for (const cupX of [900, 1060]) {
    ctx.save();
    ctx.fillStyle = '#FCF9F1';
    ctx.strokeStyle = rgba(P.ink, 0.6);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    rr(ctx, cupX - 22, tableTop - 14 - 40, 44, 40, 6);
    ctx.fill(); ctx.stroke();
    // the steam — two drifting curls
    ctx.strokeStyle = rgba(P.inkSoft, 0.35);
    ctx.lineWidth = 2.4;
    for (let k = 0; k < 2; k++) {
      const ph = ((g.t / 1600) + k * 0.5) % 1;
      ctx.globalAlpha = (1 - ph) * 0.5;
      ctx.beginPath();
      ctx.moveTo(cupX - 8 + k * 16, tableTop - 14 - 44 - ph * 34);
      ctx.quadraticCurveTo(cupX - 2 + k * 16 + Math.sin(ph * 6) * 6, tableTop - 14 - 58 - ph * 34, cupX - 8 + k * 16, tableTop - 14 - 70 - ph * 34);
      ctx.stroke();
    }
    ctx.restore();
  }
  // the phone on the table — the new firm's logo
  const phP = seg(g.gT, 700, 1300, easeOutCubic);
  if (phP > 0) {
    ctx.save();
    ctx.globalAlpha = phP;
    const px = 980, py = tableTop - 14;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#20242B';
    rr(ctx, -34, -64, 68, 118, 10);
    ctx.fill();
    ctx.fillStyle = '#3A4250';
    rr(ctx, -28, -12, 56, 60, 4);
    ctx.fill();
    // the new logo — a platform mark
    ctx.fillStyle = P.seal;
    ctx.beginPath(); ctx.arc(0, 18, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FCF9F1';
    ctx.font = face(700, 22, FONT_DISPLAY);
    ctx.textAlign = 'center';
    ctx.fillText('P', 0, 26);
    ctx.textAlign = 'left';
    ctx.restore();
    // the "NEW OWNER" tag
    ctx.font = face(500, 22, FONT_MONO);
    ctx.fillStyle = P.seal;
    ctx.textAlign = 'center';
    // the label sits above the table with a dotted leader down to the phone — never over a figure
    fitText(ctx, 'NEW LOGO ON THE PHONE', px, py - 236, 300, 22, 500, FONT_MONO, P.seal, 17);
    ctx.textAlign = 'left';
    ctx.textAlign = 'center';
    ctx.setLineDash([4, 7]);
    ctx.strokeStyle = rgba(P.seal, 0.55);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py - 222); ctx.lineTo(px, py - 70); ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'left';
    ctx.restore();
  }
  sourceTag(ctx, 'the shelf · the fee · the person who answers the call', W);
  void H; void slabSide; void dustMotes; void kk;
});

// ── 3. THE FUND CLOCK (act three's spine) ────────────────────────────────────
registerScene('fundClock', (g) => {
  const { ctx, W, H } = g;
  sceneHead(ctx, g, 'THE FUND\u2019S LIFESPAN · THE DEADLINE BEHIND YOUR ADVISOR', 'A fund is a ten-year clock', { tone: 'seal', titleSize: 56, y: 110 });

  const x0 = W * 0.5 - 560, x1 = W * 0.5 + 560, y = 470;
  // the fund-life bar fills toward the red fund-end line
  const p = seg(g.gT, 250, 1600, easeOutCubic);
  ctx.save();
  ctx.fillStyle = rgba(P.paperDeep as string, 0.85);
  rr(ctx, x0, y, x1 - x0, 54, 27);
  ctx.fill();
  // the fill — vintage 2020–22 brackets inside
  const fillW = (x1 - x0) * 0.72 * p;
  ctx.fillStyle = P.gilt;
  rr(ctx, x0, y, fillW, 54, 27);
  ctx.fill();
  // the fund-end line — red, engraved
  const endX = x0 + (x1 - x0) * 0.78;
  const endP = seg(g.gT, 1400, 1900, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = endP;
  ctx.strokeStyle = P.seal;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(endX, y - 46); ctx.lineTo(endX, y + 100); ctx.stroke();
  ctx.font = face(700, 28, FONT_MONO);
  ctx.fillStyle = P.seal;
  ctx.fillText('FUND END', endX - 60, y - 62);
  ctx.restore();
  // vintage chips
  for (const [vx, label] of [[x0 + 40, '2020'], [x0 + 230, '2021'], [x0 + 420, '2022']] as const) {
    ctx.fillStyle = '#FCF9F1';
    rr(ctx, vx, y + 12, 176, 30, 15);
    ctx.fill();
    ctx.strokeStyle = rgba(P.ink, 0.4);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = face(600, 22, FONT_MONO);
    ctx.fillStyle = P.ink;
    ctx.fillText(`vintage ${label}`, vx + 8, y + 33);
  }
  // the dotted extension — the CV's reset (the second life)
  const dotP = seg(g.gT, 2000, 2700, easeOutCubic);
  if (dotP > 0) {
    ctx.save();
    ctx.globalAlpha = dotP;
    ctx.setLineDash([10, 12]);
    ctx.strokeStyle = P.slate;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(endX + 10, y + 27);
    ctx.lineTo(endX + (x1 - x0) * 0.18 * dotP, y + 27);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = face(500, 24, FONT_MONO);
    ctx.fillStyle = P.slate;
    ctx.fillText('the CV\u2019s reset clock', endX + 20, y + 92);
    ctx.restore();
  }
  ctx.restore();
  // the LP labels above
  const lpP = seg(g.gT, 700, 1400, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = lpP;
  ctx.font = face(400, 25, FONT_MONO);
  ctx.fillStyle = P.inkSoft;
  ctx.fillText('the promise: return capital to the LPs — pensions · endowments · family offices', x0, y - 92);
  ctx.restore();
  // the verdict
  const vP = seg(g.gT, 2800, 3400, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = vP;
  ctx.font = face(600, 40, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  ctx.textAlign = 'center';
  ctx.fillText('It was never meant to be a permanent owner.', W / 2, 756);
  ctx.textAlign = 'left';
  ctx.restore();
  sourceTag(ctx, 'Preqin · fund life ≈ 10 years · 2020–22 vintages now maturing', W);
  dustMotes(ctx, W, H, g.t, 8);
});

// ── 4. THE CASE FILE (universal — parameterized) ─────────────────────────────
registerScene('caseFile', (g) => {
  const { ctx, W, H, s } = g;
  const which = String(s.case ?? 'savant');

  interface Spec {
    tab: string; title: string; sub: string;
    rows: Array<[string, string]>;
    stamp: string; stampSub: string;
    verdict: string; tone: 'seal' | 'slate' | 'verdant' | 'gilt'; src: string;
  }
  const specs: Record<string, Spec> = {
    savant: {
      tab: 'CASE FILE 01', title: 'Savant Wealth Management', sub: '× Hamilton Lane · the $270M continuation vehicle',
      rows: [
        ['THE TEXTBOOK MOVE', 'sell Savant to the next buyer'],
        ['WHAT HAPPENED', 'Hamilton Lane funded a continuation vehicle ≈ $270M'],
        ['WHO CASHED OUT', 'the original fund\u2019s investors'],
        ['WHO ROLLED FORWARD', 'Savant itself — invested in its own growth'],
      ],
      stamp: 'REFINANCED', stampSub: 'not sold',
      verdict: 'The "exit" was a refinancing of the same promise — new money, new clock.',
      tone: 'seal', src: 'Hamilton Lane–Savant announcement · InvestmentNews (2026)',
    },
    lpl: {
      tab: 'CASE FILE 02', title: 'LPL Financial', sub: '× Commonwealth Financial Network · closed August 2025',
      rows: [
        ['THE TARGET', '90% advisor retention — "ambitious"'],
        ['THE PRECEDENT', 'the prior deal kept 80%'],
        ['THE MARKET', 'LPL\u2019s shares fell on close'],
        ['THE FRICTION', 'Fidelity clearing migration: two extra quarters'],
      ],
      stamp: 'MARGIN', stampSub: '≈ $415M run-rate EBITDA',
      verdict: 'Removing an intermediary layer — that is what consolidation buys.',
      tone: 'verdant', src: 'LPL press release · RIA Biz (Aug 2025)',
    },
    lpl2: {
      tab: 'CASE FILE 02 · B', title: 'The Regulatory Headwind', sub: 'why staying independent gets more expensive',
      rows: [
        ['THE PROPOSAL', 'SEC "small entity" threshold: $100M → $1B'],
        ['THE EFFECT', 'staying independent costs more'],
        ['THE PUSH', 'more advisors stay inside a corporate structure'],
      ],
      stamp: 'HEADCOUNT', stampSub: 'leverage by regulation',
      verdict: 'The retention bet is tied to the regulatory map.',
      tone: 'slate', src: 'SEC proposal · Kitces.com (2026)',
    },
    vanguard: {
      tab: 'CASE FILE 03', title: 'Vanguard', sub: '× Altruist · reported $4.6B — the custodian buys the advisor',
      rows: [
        ['THE MOVE', 'vertical integration — own the plumbing beneath advice'],
        ['THE TELLING DETAIL', 'Altruist kept STANDALONE — the tech was the point'],
        ['THE READ', 'the integrator chose not to integrate'],
      ],
      stamp: 'PLUMBING', stampSub: 'owned, not rented',
      verdict: 'When the technology is the prize, absorption is optional.',
      tone: 'gilt', src: 'Kitces.com · "Financial #AdvisorTech" (Sept 2026)',
    },
  };
  const sp = specs[which];
  sceneHead(ctx, g, 'THE CASE FILE · PRIMARY DOCUMENTS ON SCREEN', `${sp.title} — ${sp.sub}`, { tone: sp.tone, titleSize: 50, y: 104, maxW: 1460 });

  // the folder spread
  const fx = W * 0.5 - 500, fy = 330, fw = 1000, fh = 400;
  // folder tab
  ctx.save();
  ctx.fillStyle = mixHex(P.paperDeep, '#FFFFFF', 0.1);
  rr(ctx, fx + 40, fy - 34, 280, 40, 8);
  ctx.fill();
  ctx.strokeStyle = rgba(P.hairline, 0.9);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = face(600, 22, FONT_MONO);
  ctx.fillStyle = P[sp.tone];
  ctx.fillText(sp.tab, fx + 62, fy - 8);
  ctx.restore();
  evidencePanel(ctx, g, fx, fy, fw, fh, { aged: true, tint: '#FBF6EA' });
  // the ruled rows — their text never runs under the stamp, nor under the stamp's sub-label: it is centred on the
  // stamp and can be wider than the stamp itself ("≈ $415M run-rate EBITDA"), so the reserve follows its real width
  ctx.font = face(500, 20, FONT_MONO);
  const stampReserve = 206 + Math.max(140, ctx.measureText(sp.stampSub).width / 2) + 14;   // stamp centre → its left edge → a 14 px gap
  sp.rows.forEach((row, i) => {
    const p = seg(g.gT, 250 + i * 280, 850 + i * 280, easeOutCubic);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    const y = fy + 58 + i * 86;
    ctx.font = face(600, 24, FONT_MONO);
    ctx.fillStyle = P[sp.tone];
    ctx.fillText(row[0], fx + 60, y);
    fitText(ctx, row[1], fx + 60, y + 40, fw - 60 - stampReserve, 30, 500, FONT_DISPLAY, P.ink, 20);   // never runs under the stamp or its sub-label
    ctx.strokeStyle = rgba(P.rule, 0.8);
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(fx + 60, y + 54); ctx.lineTo(fx + fw - 60, y + 54); ctx.stroke();
    ctx.restore();
  });
  // the stamp
  const stT0 = 400 + sp.rows.length * 280;
  const dt = g.t - stT0;
  if (dt > 0) {
    const pr = {
      scale: 1, rot: 0, bleed: 0, landed: false,
    };
    if (dt < 300) {
      const q = dt / 300;
      pr.scale = 1.6 - 0.6 * q * q * q; pr.rot = -7 + 9 * q;
    } else {
      const q = clamp01((dt - 300) / 420);
      pr.scale = 1 + Math.sin(q * Math.PI * 2.2) * 0.035 * (1 - q);
      pr.rot = 2 - 2 * easeOutCubic(q);
      pr.bleed = easeOutCubic(q);
      pr.landed = true;
    }
    ctx.save();
    ctx.translate(fx + fw - 206, fy + fh - 60);
    ctx.rotate(pr.rot * Math.PI / 180);
    ctx.scale(pr.scale, pr.scale);
    ctx.strokeStyle = rgba(P[sp.tone], pr.landed ? lerp(0.82, 1, pr.bleed) : 0.9);
    ctx.lineWidth = 6;
    rr(ctx, -140, -44, 280, 88, 10);
    ctx.stroke();
    ctx.fillStyle = rgba(P[sp.tone], 0.9);
    ctx.font = face(700, 40, FONT_MONO);
    ctx.textAlign = 'center';
    ctx.fillText(sp.stamp, 0, 2);
    ctx.font = face(500, 20, FONT_MONO);
    ctx.fillText(sp.stampSub, 0, 30);
    ctx.textAlign = 'left';
    ctx.restore();
    waxSeal(ctx, fx + fw - 70, fy + 70, 30, seg(g.gT, stT0 + 200, stT0 + 600), {});
  }
  // the verdict
  const vP = seg(g.gT, stT0 + 500, stT0 + 1200, easeOutCubic);
  ctx.save();
  ctx.globalAlpha = vP;
  ctx.font = face(600, 40, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  ctx.textAlign = 'center';
  fitText(ctx, sp.verdict, W / 2, 780, 1150, 40, 600, FONT_DISPLAY, P.ink, 30);
  ctx.textAlign = 'left';
  ctx.restore();
  sourceTag(ctx, sp.src, W);
  dustMotes(ctx, W, H, g.t, 10);
});

// ── 5. THE OWNERSHIP CLOCK (the artifact) ────────────────────────────────────
registerScene('ownershipClock', (g) => {
  const { ctx, W, H, s } = g;
  const trigger = Number(s.trigger ?? 0);
  sceneHead(ctx, g, 'THE OWNERSHIP CLOCK · A 10-MINUTE OWNERSHIP DUE-DILIGENCE TABLE', 'Four dates that decide your advisor\u2019s next move', { tone: 'slate', titleSize: 50, y: 102, maxW: 1440 });

  // the unrolled clock band — a horizontal axis with four stations
  const x0 = W * 0.5 - 540, x1 = W * 0.5 + 540, y = 366;
  inkDrawOn(ctx, seg(g.gT, 150, 800, easeOutCubic), x0, y, x1 - x0, 8, (c) => {
    c.beginPath(); c.moveTo(0, 0); c.lineTo(x1 - x0, 0);
  }, { col: P.ink, lw: 4.5, dir: 'ltr' });
  // the unrolled clock-face ends
  ctx.save();
  ctx.font = face(600, 20, FONT_MONO);
  ctx.fillStyle = P.inkFaint;
  ctx.fillText('XII', x0 - 58, y + 7);
  ctx.fillText('VI', x1 + 26, y + 7);
  ctx.restore();

  interface Station {
    d: string; q: string; flag: string; tone: 'seal' | 'slate' | 'verdant' | 'gilt';
    mini: string;
  }
  const stations: Station[] = [
    { d: 'FUND EXPIRY', q: '"What year does your owner\u2019s fund end?"', flag: 'they cannot answer — or will not', tone: 'seal', mini: 'vintage + ≈10 years' },
    { d: 'PREFERRED HURDLE', q: '"What must be paid before my advisor\u2019s equity has value?"', flag: 'they cannot describe the stack above them', tone: 'gilt', mini: 'the 12% compounding' },
    { d: 'EARNOUT WINDOW', q: '"Are you paid to keep me, or to grow?"', flag: 'growth targets tied to the platform\u2019s products', tone: 'verdant', mini: '12–24 mo · ≤ 3 yr' },
    { d: 'NEXT EVENT', q: '"At the next sale — what changes, and do I get a vote?"', flag: '"nothing will change," without writing', tone: 'slate', mini: 'sale · CV · recap' },
  ];
  const stationX = (i: number): number => x0 + 120 + i * ((x1 - x0 - 240) / 3);

  stations.forEach((st, i) => {
    const active = trigger === i + 1;
    const built = trigger >= i + 1;
    const p = seg(g.gT, active ? 150 : 100 + i * 120, (active ? 750 : 700 + i * 120), easeOutCubic);
    const x = stationX(i);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    // the station marker — a clock-face tick
    const r = active ? 15 : 11;
    ctx.fillStyle = active || built ? P[st.tone] : rgba(P.inkFaint, 0.7);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rgba(P.paperTop, 0.9);
    ctx.lineWidth = 3;
    ctx.stroke();
    if (active) {
      const rp = seg(g.gT, 750, 1500, easeOutCubic);
      if (rp > 0 && rp < 1) {
        ctx.strokeStyle = rgba(P[st.tone], (1 - rp) * 0.6);
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, r + rp * 26, 0, Math.PI * 2); ctx.stroke();
      }
    }
    // the two-line label ABOVE the marker — narrow enough never to collide
    ctx.textAlign = 'center';
    ctx.font = face(600, 19, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    ctx.fillText('DATE ' + (i + 1), x, y - 76);
    ctx.font = face(700, 25, FONT_UI);
    ctx.fillStyle = built ? P[st.tone] : rgba(P.inkFaint, 0.8);
    ctx.fillText(st.d, x, y - 48);
    ctx.font = face(400, 18, FONT_MONO);
    ctx.fillStyle = rgba(P.inkFaint, 0.95);
    ctx.fillText(st.mini, x, y + 44);
    ctx.textAlign = 'left';
    ctx.restore();
  });

  // the feature card — the ACTIVE station, in full, below the rail
  const ai = Math.max(0, trigger - 1);
  const st = stations[ai];
  if (st && trigger >= 1) {
    const cp = seg(g.gT, 400, 1100, easeOutCubic);
    if (cp > 0) {
      ctx.save();
      ctx.globalAlpha = cp;
      const cx = x0 + 30, cy = y + 96, cw = x1 - x0 - 60, ch = 258;
      panel(ctx, cx, cy, cw, ch, { aged: false });
      ctx.font = face(700, 24, FONT_MONO);
      ctx.fillStyle = P[st.tone];
      ctx.fillText('DATE ' + (ai + 1) + ' · ' + st.d, cx + 44, cy + 52);
      ctx.font = face(600, 40, FONT_DISPLAY);
      ctx.fillStyle = P.ink;
      const q = st.q.replace(/"/g, '');
      fitText(ctx, '\u201C' + q + '\u201D', cx + 44, cy + 112, cw - 88, 40, 600, FONT_DISPLAY, P.ink, 28);
      ctx.font = face(600, 19, FONT_MONO);
      ctx.fillStyle = P.seal;
      ctx.fillText('RED FLAG', cx + 44, cy + 164);
      ctx.font = face(500, 26, FONT_UI);
      ctx.fillStyle = P.inkSoft;
      ctx.fillText(st.flag, cx + 168, cy + 166);
      ctx.strokeStyle = rgba(P.inkFaint, 0.8);
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 8]);
      ctx.beginPath();
      ctx.moveTo(cx + 44, cy + ch - 34);
      ctx.lineTo(cx + cw - 44, cy + ch - 34);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // the artifact frame line — "save-worthy" print framing
  ctx.save();
  ctx.globalAlpha = seg(g.gT, 400, 1200, easeOutCubic);
  ctx.strokeStyle = rgba(P.rule, 0.8);
  ctx.lineWidth = 2;
  rr(ctx, x0 - 40, 240, x1 - x0 + 80, 500, 4);
  ctx.stroke();
  ctx.font = face(500, 21, FONT_MONO);
  ctx.fillStyle = P.inkFaint;
  ctx.fillText('THE OWNERSHIP CLOCK — one page · four dates · four questions · four red flags', x0 - 24, 262);
  ctx.restore();
  sourceTag(ctx, 'Preqin · Mayer Brown · Kitces.com · Mercer Capital · Echelon · Advisers Act §205(a)(2)', W);
  dustMotes(ctx, W, H, g.t, 10);
});

function wrapFillLocal(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number): void {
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

// ── 6. HOW TO USE THE CLOCK ──────────────────────────────────────────────────
registerScene('clockHowTo', (g) => {
  const { ctx, W, H } = g;
  sceneHead(ctx, g, 'TEN MINUTES · FOUR QUESTIONS · ONE LINE', 'You do not need to be a PE analyst', { tone: 'slate', titleSize: 56, y: 110 });

  // the four questions as a copyable list — typeset like a note
  const fx = W * 0.5 - 470, fy = 320, fw = 940;
  evidencePanel(ctx, g, fx, fy, fw, 372, { aged: true, tint: '#FBF6EA' });
  const items = [
    '1. Fund expiry — "What year does your owner\u2019s fund end?"',
    '2. Preferred hurdle — "What is the rate, and is it compounding?"',
    '3. Earnout basis — "Keep me, or grow — and until when?"',
    '4. Next-sale plan — "What changes, and do I get a vote?"',
  ];
  items.forEach((it, i) => {
    const p = seg(g.gT, 200 + i * 260, 800 + i * 260, easeOutCubic);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = p;
    ctx.font = face(500, 31, FONT_DISPLAY);
    ctx.fillStyle = P.ink;
    fitText(ctx, it, fx + 50, fy + 72 + i * 78, fw - 100, 31, 500, FONT_DISPLAY, P.ink, 24);
    // the pen answer-line
    ctx.strokeStyle = rgba(P.inkFaint, 0.8);
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 8]);
    ctx.beginPath();
    ctx.moveTo(fx + 50, fy + 94 + i * 78);
    ctx.lineTo(fx + fw - 50, fy + 94 + i * 78);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  });
  // the schedule line — the answers plotted
  const plotP = seg(g.gT, 1400, 2400, easeOutCubic);
  const py = 768;
  inkDrawOn(ctx, plotP, W * 0.5 - 500, py, 1000, 8, (c) => {
    c.beginPath(); c.moveTo(0, 0); c.lineTo(1000, 0);
  }, { col: P.ink, lw: 3.6, dir: 'ltr' });
  const marks: Array<[string, string]> = [
    ['exit pressure peaks', 'P.seal'], ['retention expires', 'P.verdant'],
    ['growth quota begins', 'P.gilt'], ['the next letter lands', 'P.slate'],
  ];
  marks.forEach((mk, i) => {
    const mp = seg(g.gT, 1700 + i * 240, 2300 + i * 240, easeOutCubic);
    if (mp <= 0) return;
    const mx = W * 0.5 - 360 + i * 240;
    ctx.save();
    ctx.globalAlpha = mp;
    ctx.translate(mx, py);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = [P.seal, P.verdant, P.gilt, P.slate][i];
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = mp;
    ctx.font = face(400, 22, FONT_MONO);
    ctx.fillStyle = P.inkSoft;
    ctx.textAlign = 'center';
    fitText(ctx, mk[0], mx, py + 34 + (i % 2) * 34, 300, 22, 400, FONT_MONO, P.inkSoft, 17);
    ctx.textAlign = 'left';
    ctx.restore();
  });
  ctx.save();
  ctx.globalAlpha = seg(g.gT, 2900, 3500, easeOutCubic);
  ctx.font = face(600, 38, FONT_DISPLAY);
  ctx.fillStyle = P.ink;
  ctx.textAlign = 'center';
  ctx.fillText('A schedule of the pressures acting on your relationship.', W / 2, 730);
  ctx.textAlign = 'left';
  ctx.restore();
  void penTrail; void countUp;
});
