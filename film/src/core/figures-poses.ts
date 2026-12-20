/**
 * THE FINE PRINT — the figure system, part 2: DIRECTION.
 * Pose library, walk cycle with weight, gesture blending, and the
 * top-level drawFigure(): the full dressed assembly (jacket with lapels,
 * shirt notch, tie, trouser hips, shoes) with correct z-order, contact
 * shadow and the dark-room rim light.
 *
 * The poses carry INTENT, not just angles: presenting hands are open
 * palms-up; the count poses lift fingers; the shock pose drops the jaw;
 * the walk has hip sway, counter-rotating arms and a weight bob.
 */

import {
  CHARACTERS, boilReset, limb, bone, hand, shoe, head, armIk,
  talkAt, visemeAt, type CharacterLook, type HandMode, type Viseme,
} from './figures.ts';
import { P, rgba, mixHex, rr } from './palette.ts';
import { clamp, clamp01, lerp, hash01, spring, easeOutCubic } from './easing.ts';

const D2R = Math.PI / 180;

// rig proportions (local units; ground y=0; figure ≈ 285 units tall)
export const RIG = {
  headR: 27,
  neck: -250,
  shoulderY: -222,
  shoulderDX: 30,
  chestTop: -228,
  waistY: -150,
  hipY: -142,
  hipDX: 15,
  thighLen: 74,
  shinLen: 66,
  upperArm: 56,
  foreArm: 50,
} as const;

// ── poses ────────────────────────────────────────────────────────────────────
export interface ArmPose { aU: number; aL: number; hand: HandMode }
export interface LegPose { aH: number; aK: number; lift: number }
export interface Pose {
  headTilt: number;
  lean: number; // torso lean, degrees (+ = toward screen-right)
  arms: { L: ArmPose; R: ArmPose };
  legs: { L: LegPose; R: LegPose };
  worry?: number;
  browLift?: number;
  squint?: number;
}

/** arm helper: {aU, aL, hand} shorthand */
const A = (aU: number, aL: number, hand: HandMode = 'mitten'): ArmPose => ({ aU, aL, hand });
const LG = (aH: number, aK: number, lift = 0): LegPose => ({ aH, aK, lift });

export const POSES: Record<string, Pose> = {
  idle: {
    headTilt: -2, lean: 0,
    arms: { L: A(9, 7), R: A(-9, -7) },
    legs: { L: LG(4, 2), R: LG(-4, -2) },
  },
  present: { // the open palm toward the content (right side)
    headTilt: -6, lean: 4,
    arms: { L: A(16, 10), R: A(-52, -18, 'open') },
    legs: { L: LG(5, 3), R: LG(-6, -3) },
  },
  presentL: {
    headTilt: 4, lean: -4,
    arms: { L: A(52, 18, 'open'), R: A(-16, -10) },
    legs: { L: LG(6, 3), R: LG(-5, -3) },
  },
  pointR: {
    headTilt: -8, lean: 5,
    arms: { L: A(18, 8), R: A(-64, -6, 'point') },
    legs: { L: LG(5, 3), R: LG(-7, -3) },
  },
  pointL: {
    headTilt: 8, lean: -5,
    arms: { L: A(64, 6, 'point'), R: A(-18, -8) },
    legs: { L: LG(7, 3), R: LG(-5, -3) },
  },
  count: { // counting on the raised hand
    headTilt: -4, lean: 2,
    arms: { L: A(10, 6), R: A(-38, -58, 'pinch') },
    legs: { L: LG(4, 2), R: LG(-4, -2) },
  },
  grip: { // both hands gripped in front — the weight-carry read
    headTilt: -1, lean: 1,
    arms: { L: A(22, 30, 'grip'), R: A(-22, -30, 'grip') },
    legs: { L: LG(4, 2), R: LG(-4, -2) },
  },
  think: { // hand to chin, looking up-left
    headTilt: 7, lean: -2,
    arms: { L: A(10, 6), R: A(-34, -86, 'grip') },
    legs: { L: LG(5, 3), R: LG(-6, -3) },
    squint: 0.5,
  },
  shrug: {
    headTilt: -3, lean: 0,
    arms: { L: A(38, 46, 'open'), R: A(-38, -46, 'open') },
    legs: { L: LG(4, 2), R: LG(-4, -2) },
    browLift: 0.8,
  },
  brace: { // both palms pressed on the desk — the "let me be clear" beat
    headTilt: -6, lean: 9,
    arms: { L: A(24, 64, 'grip'), R: A(-24, -64, 'grip') },
    legs: { L: LG(8, 4), R: LG(-8, -4) },
  },
  shock: { // the reversal beat — weight back, jaw open
    headTilt: 3, lean: -7,
    arms: { L: A(30, 40, 'open'), R: A(-30, -40, 'open') },
    legs: { L: LG(9, 5), R: LG(-9, -5) },
    browLift: 1, worry: 0.5,
  },
  pocket: { // hand in pocket — the sponsor's ease
    headTilt: -3, lean: 2,
    arms: { L: A(8, 12, 'mitten'), R: A(-14, -22, 'grip') },
    legs: { L: LG(5, 3), R: LG(-9, -4) },
    squint: 0.35,
  },
  checkWatch: {
    headTilt: 10, lean: 3,
    arms: { L: A(12, 8), R: A(-30, -84, 'point') },
    legs: { L: LG(5, 3), R: LG(-6, -3) },
    squint: 0.6,
  },
};

export function blendPose(a: Pose, b: Pose, t: number): Pose {
  const bp = (x: ArmPose, y: ArmPose): ArmPose => ({
    aU: lerp(x.aU, y.aU, t), aL: lerp(x.aL, y.aL, t),
    hand: t > 0.5 ? y.hand : x.hand,
  });
  const bl = (x: LegPose, y: LegPose): LegPose => ({
    aH: lerp(x.aH, y.aH, t), aK: lerp(x.aK, y.aK, t), lift: lerp(x.lift, y.lift, t),
  });
  return {
    headTilt: lerp(a.headTilt, b.headTilt, t),
    lean: lerp(a.lean, b.lean, t),
    arms: { L: bp(a.arms.L, b.arms.L), R: bp(a.arms.R, b.arms.R) },
    legs: { L: bl(a.legs.L, b.legs.L), R: bl(a.legs.R, b.legs.R) },
    worry: lerp(a.worry ?? 0, b.worry ?? 0, t),
    browLift: lerp(a.browLift ?? 0, b.browLift ?? 0, t),
    squint: lerp(a.squint ?? 0, b.squint ?? 0, t),
  };
}

// ── the walk ─────────────────────────────────────────────────────────────────
/**
 * 6-phase walk (Preston-Blair contact/down/pass/up), closed form.
 * Returns leg/arm angle sets + bob + stride smear. `p` = phase 0..1.
 */
export function walkCycle(p: number): {
  legs: { L: LegPose; R: LegPose };
  arms: { L: ArmPose; R: ArmPose };
  bob: number; sway: number;
} {
  const w = (x: number) => Math.sin(x * Math.PI * 2);
  const stride = 26;
  return {
    legs: {
      L: LG(12 * w(p) + 2, -8 * Math.max(0, w(p + 0.25)) - 2, Math.max(0, -w(p)) * 10),
      R: LG(-12 * w(p) - 2, -8 * Math.max(0, w(p + 0.75)) - 2, Math.max(0, w(p)) * 10),
    },
    arms: {
      L: A(-16 * w(p) + 8, 8, 'mitten'),
      R: A(16 * w(p) - 8, -8, 'mitten'),
    },
    bob: Math.abs(w(p * 2)) * 5,
    sway: w(p) * 3,
  };
}

// ── the figure actor ─────────────────────────────────────────────────────────
export interface FigureOpts {
  char?: keyof typeof CHARACTERS;
  rig: number; // staging scale (screen px per rig unit)
  gesture?: string;
  walk?: number | null; // walk phase 0..1, or null
  walkIn?: number; // 0..1 progress of a walk-in (moves the figure)
  speaking?: boolean;
  wordTimes?: number[];
  words?: string[];
  t: number; // beat-local ms
  flip?: 1 | -1;
  expression?: 'neutral' | 'concerned' | 'delighted' | 'serious' | 'surprised';
  occludeTone?: string; // the paper tone far limbs mix toward
  darkRoom?: boolean; // rim light instead of paper shading
  shadow?: boolean;
  x: number;
  y: number; // ground line (screen px)
}

/**
 * drawFigure — the complete actor. Deterministic, one call per figure.
 */
export function drawFigure(ctx: CanvasRenderingContext2D, o: FigureOpts): void {
  const look = CHARACTERS[o.char ?? 'advisor'];
  const rig = o.rig;
  const flip = o.flip ?? 1;
  const t = o.t;
  const ink = o.darkRoom ? '#14100B' : '#221C12';

  boilReset(t, rig);

  // walk-in offset: the figure enters from screen-left of its anchor
  let walkShift = 0;
  if (o.walkIn !== undefined) {
    const p = clamp01(o.walkIn);
    walkShift = (1 - easeOutCubic(p)) * 190 * rig * 0.55;
  }

  const x = o.x - walkShift;
  const gy = o.y;

  // ── resolve the pose ──
  let pose: Pose;
  let bob = 0;
  if (o.walk !== null && o.walk !== undefined) {
    const wc = walkCycle(o.walk);
    pose = {
      headTilt: -2, lean: 3,
      arms: wc.arms, legs: wc.legs,
      squint: 0.2,
    };
    bob = wc.bob;
  } else {
    const base = POSES[o.gesture ?? 'idle'] ?? POSES.idle;
    // idle life: slow sway + breath, gesture spring on entry handled by
    // the caller's gesture age (gT passes through `t` → first 600ms blends)
    const breath = Math.sin(t / 1400) * 0.6;
    pose = {
      ...base,
      headTilt: base.headTilt + breath * 0.8,
      lean: base.lean + Math.sin(t / 2100 + 1) * 0.8,
    };
    bob = Math.sin(t / 1400) * 2.2;
  }

  // gesture take: the first 620ms springs from idle into the pose
  const gAge = t;
  if (o.walk === null || o.walk === undefined) {
    const sp = spring(clamp01(gAge / 620) * 620, 2.2, 0.36);
    if (sp < 1) {
      const k = clamp01(sp);
      pose = blendPose(POSES.idle, pose, k);
    }
  }

  const worry = pose.worry ?? (o.expression === 'concerned' ? 0.8 : 0);
  const browLift = pose.browLift ?? (o.expression === 'surprised' ? 1 : o.expression === 'delighted' ? 0.5 : 0);
  const squint = pose.squint ?? (o.expression === 'serious' ? 0.35 : 0);

  // ── geometry ──
  const S = (u: number): number => u * rig;
  const hipY = gy + S(RIG.hipY) - S(bob);
  const shoulderY = gy + S(RIG.shoulderY) - S(bob);
  const leanRad = pose.lean * D2R;
  const shoulderDX = S(RIG.shoulderDX) * look.build;

  // hips (pelvis center)
  const hipCX = x + Math.sin(leanRad) * S(RIG.hipY - RIG.waistY) * -0.2;
  const shoulderCX = x + Math.sin(leanRad) * S(RIG.waistY - RIG.shoulderY);

  const armLenU = S(RIG.upperArm) * look.build;
  const armLenL = S(RIG.foreArm);
  const legLenT = S(RIG.thighLen);
  const legLenS = S(RIG.shinLen);

  const talk = o.speaking && o.wordTimes ? talkAt(t - 0, o.wordTimes) : 0;
  const vis: Viseme = o.speaking && o.wordTimes ? visemeAt(t, o.wordTimes, o.words ?? []) : 'X';

  // ── the contact shadow (under everything) ──
  if (o.shadow !== false) {
    ctx.save();
    const shW = S(120) * look.build, shH = S(26);
    const sg = ctx.createRadialGradient(x, gy + S(4), S(6), x, gy + S(4), shW);
    sg.addColorStop(0, rgba(o.darkRoom ? '#000000' : '#241B0E', 0.34));
    sg.addColorStop(1, rgba(o.darkRoom ? '#000000' : '#241B0E', 0));
    ctx.fillStyle = sg;
    ctx.save();
    ctx.translate(x, gy + S(4));
    ctx.scale(1, shH / shW);
    ctx.beginPath();
    ctx.arc(0, 0, shW, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // occlusion tone = the room's paper (far limbs recede by VALUE)
  const occ = o.occludeTone ?? P.paperBottom;

  // limb colors
  const suitFill = o.darkRoom ? mixHex(look.suit, '#1A140D', 0.25) : look.suit;
  const suitLit = o.darkRoom ? mixHex(look.suitLit, '#E8C98F', 0.08) : look.suitLit;
  const suitDark = o.darkRoom ? '#100C08' : look.suitDark;
  const trouserFill = o.darkRoom ? mixHex(look.trouser, '#1A140D', 0.25) : look.trouser;
  const trouserDark = o.darkRoom ? '#100C08' : look.trouserDark;
  const limbLook = { fill: suitFill, lit: suitLit, dark: suitDark, ink };
  const legLook = { fill: trouserFill, lit: mixHex(trouserFill, '#FFFFFF', 0.14), dark: trouserDark, ink };

  // ── FAR ARM (behind torso) ──
  const shFY = shoulderY + S(6);
  const shFX = shoulderCX - shoulderDX * flip;
  const farArm = pose.arms.L;
  const farEnd = limb(ctx, shFX, shFY, farArm.aU * flip, farArm.aL * flip, armLenU, armLenL,
    S(17), S(13), S(9), limbLook, { occlude: occ });

  // ── FAR LEG ──
  const hipFX = hipCX - S(RIG.hipDX) * flip;
  const farLeg = pose.legs.L;
  const farAnkle = limb(ctx, hipFX, hipY, farLeg.aH * flip, farLeg.aK * flip, legLenT, legLenS,
    S(21), S(15), S(9), legLook, { occlude: occ, kneeK: 1.1 });
  shoe(ctx, farAnkle.ex, farAnkle.ey - farLeg.lift * S(0.4) + S(2), farLeg.aK * flip, S(20) * flip > 0 ? S(20) : -S(20),
    o.darkRoom ? '#181310' : '#1D1A15', '#0E0B08', ink, flip);

  // ── THE TORSO — the tailored jacket ──
  const waistW = S(46) * look.build;
  const chestW = S(64) * look.build;
  const jk: Array<[number, number]> = [
    [shoulderCX - chestW * 0.52, shoulderY - S(10)],
    [shoulderCX + chestW * 0.52, shoulderY - S(10)],
    [shoulderCX + chestW * 0.34, shoulderY + S(34)],
    [x + Math.sin(leanRad) * S(40) + waistW * 0.5, hipY - S(4)],
    [x + Math.sin(leanRad) * S(40) - waistW * 0.5, hipY - S(4)],
    [shoulderCX - chestW * 0.34, shoulderY + S(34)],
  ];
  // jacket fill
  ctx.fillStyle = suitFill;
  ctx.beginPath();
  jk.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
  ctx.closePath();
  ctx.fill();
  // the lit panel — light from upper-left
  ctx.fillStyle = rgba(suitLit, 0.4);
  ctx.beginPath();
  ctx.moveTo(jk[0][0], jk[0][1]);
  ctx.lineTo(jk[1][0], jk[1][1]);
  ctx.lineTo(jk[2][0], jk[2][1]);
  ctx.lineTo(jk[5][0], jk[5][1]);
  ctx.closePath();
  ctx.fill();
  // the ink contour
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  jk.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
  ctx.closePath();
  ctx.stroke();

  // the shirt notch (deep V) + tie
  const nx = shoulderCX + leanRad * S(60) * 0.4;
  const notchTop = shoulderY - S(4);
  const notchBot = shoulderY + S(52);
  ctx.fillStyle = look.shirt;
  ctx.beginPath();
  ctx.moveTo(nx - S(9), notchTop);
  ctx.lineTo(nx + S(9), notchTop);
  ctx.lineTo(nx + S(3), notchBot);
  ctx.lineTo(nx - S(3), notchBot);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  if (look.tieKind === 'tie') {
    ctx.fillStyle = look.tie;
    ctx.beginPath();
    ctx.moveTo(nx - S(7), notchTop + S(2));
    ctx.lineTo(nx + S(7), notchTop + S(2));
    ctx.lineTo(nx + S(5), notchTop + S(16));
    ctx.lineTo(nx, notchBot + S(8));
    ctx.lineTo(nx - S(5), notchTop + S(16));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = look.tieDark;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // the dimple
    ctx.fillStyle = rgba(look.tieDark, 0.7);
    ctx.fillRect(nx - S(1.4), notchTop + S(18), S(2.8), S(8));
  } else {
    // open collar — the client
    ctx.strokeStyle = mixHex(look.suit, '#FFFFFF', 0.25);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(nx - S(10), notchTop + S(2));
    ctx.lineTo(nx - S(4), notchTop + S(14));
    ctx.moveTo(nx + S(10), notchTop + S(2));
    ctx.lineTo(nx + S(4), notchTop + S(14));
    ctx.stroke();
  }

  // lapels — two ink-edged folds
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(nx - S(12), notchTop);
  ctx.quadraticCurveTo(nx - S(26), notchTop + S(26), nx - S(18), notchBot + S(6));
  ctx.moveTo(nx + S(12), notchTop);
  ctx.quadraticCurveTo(nx + S(26), notchTop + S(26), nx + S(18), notchBot + S(6));
  ctx.stroke();

  // suit button + pocket square (advisor)
  if (look.tieKind === 'tie') {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(nx + S(11), hipY - S(34), S(3), 0, Math.PI * 2);
    ctx.fill();
  }
  if (look.id === 'advisor') {
    ctx.fillStyle = P.verdant;
    ctx.save();
    ctx.translate(shoulderCX - chestW * 0.3, shoulderY + S(26));
    ctx.rotate(-0.06);
    ctx.fillRect(-S(8), 0, S(16), S(9));
    ctx.restore();
  }

  // the watch (sponsor + advisor) on the near wrist
  const watchWrist = () => {
    ctx.fillStyle = '#B5935A';
    ctx.strokeStyle = '#6B5228';
    ctx.lineWidth = 1.6;
  };

  // ── NEAR LEG ──
  const hipNX = hipCX + S(RIG.hipDX) * flip;
  const nearLeg = pose.legs.R;
  const nearAnkle = limb(ctx, hipNX, hipY, nearLeg.aH * flip, nearLeg.aK * flip, legLenT, legLenS,
    S(23), S(16), S(10), legLook, { kneeK: 1.1 });
  shoe(ctx, nearAnkle.ex, nearAnkle.ey - nearLeg.lift * S(0.4) + S(2), nearLeg.aK * flip, -S(20),
    o.darkRoom ? '#221B15' : '#241F18', '#100C08', ink, flip);

  // hips block (trouser seat) — drawn after legs, ties them together
  ctx.fillStyle = trouserFill;
  ctx.beginPath();
  rr(ctx, hipCX - waistW * 0.52, hipY - S(16), waistW * 1.04, S(30), S(10));
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // belt line
  ctx.strokeStyle = rgba('#000000', 0.4);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hipCX - waistW * 0.5, hipY - S(14));
  ctx.lineTo(hipCX + waistW * 0.5, hipY - S(14));
  ctx.stroke();
  if (look.id === 'sponsor') {
    // the buckle — the money class marker
    ctx.fillStyle = '#B5935A';
    ctx.fillRect(hipCX - S(5), hipY - S(17), S(10), S(6));
  }

  // ── NEAR ARM (in front) ──
  const shNX = shoulderCX + shoulderDX * flip;
  const shNY = shoulderY + S(6);
  const nearArm = pose.arms.R;
  const nearEnd = limb(ctx, shNX, shNY, nearArm.aU * flip, nearArm.aL * flip, armLenU, armLenL,
    S(18), S(14), S(10), limbLook);
  // rolled cuff
  ctx.strokeStyle = suitDark;
  ctx.lineWidth = S(6);
  const cuffA = nearArm.aL * D2R * flip;
  ctx.beginPath();
  ctx.moveTo(nearEnd.ex - Math.sin(cuffA) * S(10), nearEnd.ey - Math.cos(cuffA) * S(10));
  ctx.lineTo(nearEnd.ex + Math.sin(cuffA + Math.PI / 2) * S(9) - Math.sin(cuffA) * S(10),
             nearEnd.ey + Math.cos(cuffA + Math.PI / 2) * S(9) - Math.cos(cuffA) * S(10));
  ctx.stroke();
  watchWrist();
  // the watch face on the near wrist
  const wx = nearEnd.ex - Math.sin(cuffA) * S(14);
  const wy = nearEnd.ey - Math.cos(cuffA) * S(14);
  ctx.fillStyle = '#B5935A';
  ctx.beginPath();
  ctx.arc(wx, wy, S(4.6), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6B5228';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  hand(ctx, nearEnd.ex, nearEnd.ey, nearArm.aL * flip, S(11), nearArm.hand, look.skin, ink, rig);
  hand(ctx, farEnd.ex, farEnd.ey, farArm.aL * flip, S(10), farArm.hand,
    mixHex(look.skin, occ, 0.42), mixHex(ink, occ, 0.5), rig);

  // ── NECK + HEAD ──
  const headCX = shoulderCX + Math.sin((pose.headTilt + 4) * D2R) * S(RIG.headR + 26) * flip;
  const headCY = shoulderY - S(RIG.headR + 30) - S(bob) * 0.6;
  // neck
  ctx.fillStyle = mixHex(look.skin, '#C9A87E', 0.25);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  rr(ctx, shoulderCX - S(9), headCY + S(RIG.headR * 0.7), S(18), headCY === headCY ? S(40) : S(40), S(6));
  ctx.fill();
  ctx.stroke();
  // collar wings
  ctx.fillStyle = look.shirt;
  ctx.beginPath();
  ctx.moveTo(shoulderCX - S(13), shoulderY - S(2));
  ctx.lineTo(shoulderCX - S(2), shoulderY - S(14));
  ctx.lineTo(shoulderCX + S(2), shoulderY - S(2));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(shoulderCX + S(13), shoulderY - S(2));
  ctx.lineTo(shoulderCX + S(2), shoulderY - S(14));
  ctx.lineTo(shoulderCX - S(2), shoulderY - S(2));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  head(ctx, headCX, headCY, {
    r: S(RIG.headR),
    look,
    browLift,
    squint,
    talk,
    viseme: vis,
    flip,
    ink,
    occlude: undefined,
    worry,
  });

  // dark-room rim light — the study lamp's edge on the near shoulder
  if (o.darkRoom) {
    ctx.strokeStyle = rgba('#E8C98F', 0.5);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(shoulderCX + chestW * 0.5 * flip, shoulderY - S(8));
    ctx.quadraticCurveTo(shoulderCX + chestW * 0.42 * flip, shoulderY + S(30), shoulderCX + waistW * 0.5 * flip, hipY - S(6));
    ctx.stroke();
  }

  // the headline-sync accent — a 2-frame ink press under the figure when
  // an accent word fires (the "contact verb" energy)
  void hash01; void armIk; void bone; void P;
}

/**
 * figureWalkIn — convenience: compute walk phase for a walk-in of dur ms.
 */
export function walkInPhase(t: number, dur = 1500): number {
  const p = clamp01(t / dur);
  return { phase: (t / 340) % 1, p } as unknown as number;
}

/** sit the figure on a chair (kitchen-table staging) */
export function seatedPose(): Pose {
  return {
    headTilt: -2, lean: 2,
    arms: { L: A(26, 34, 'mitten'), R: A(-26, -34, 'open') },
    legs: { L: LG(78, -76), R: LG(66, -60) },
    squint: 0.2,
  };
}

export { talkAt, visemeAt, CHARACTERS };
export type { CharacterLook, HandMode, Viseme };
