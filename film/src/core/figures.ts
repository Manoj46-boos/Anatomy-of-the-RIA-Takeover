/**
 * THE FINE PRINT — the figure system, part 1: ANATOMY.
 *
 * The previous film's figure was line-based (tapered strokes) and read
 * "K-shaped" — a torso line with two straight diagonal legs. This system
 * draws DRESSED PEOPLE in pen-and-ink: filled tailored silhouettes with
 * two-tone shading, ink contour lines that boil like hand-drawn ink,
 * real hips/knees/ankles, leather shoes with heels, five hand glyphs,
 * and a face with brows, lids, pupils, glasses and viseme mouth.
 *
 * Conventions (matching the previous engine so the motion grammar ports):
 *   • angles in degrees, 0 = straight DOWN, positive toward screen-right
 *     (x = sin(a)·len, y = cos(a)·len)
 *   • ground at y=0, up is −y; the figure stands at (x, 0) scaled by `rig`
 *   • every endpoint gets deterministic BOIL (alive ink, capped in px)
 */

import { P, rgba, mixHex, rr } from './palette.ts';
import { clamp, clamp01, hash01, lerp } from './easing.ts';
import { cam } from './camera.ts';

const D2R = Math.PI / 180;

// ── boil (alive ink) ─────────────────────────────────────────────────────────
const BOIL_MS = 100;
const BOIL_CAP_PX = 3.6;
let boilT = -1;
let boilJoint = 0;
let boilRig = 1;

export function boilReset(t: number, rig = 1): void {
  boilT = t;
  boilJoint = 0;
  boilRig = Math.max(0.5, rig);
}
export function boilOff(): { dx: number; dy: number } {
  if (boilT < 0) return { dx: 0, dy: 0 };
  const phase = Math.floor(boilT / BOIL_MS) % 3;
  const amp = Math.min(2.2, BOIL_CAP_PX / boilRig);
  const j = boilJoint++;
  const stroke = j >> 1;
  const dx = (hash01(stroke * 13.71 + phase * 7.7) - 0.5) * amp * 1.2 + (hash01(j * 17.31 + phase * 3.1) - 0.5) * amp * 0.5;
  const dy = (hash01(stroke * 29.7 + phase * 11.3 + 5) - 0.5) * amp * 1.2 + (hash01(j * 29.7 + phase * 5.9 + 5) - 0.5) * amp * 0.5;
  return { dx, dy };
}

// ── characters ───────────────────────────────────────────────────────────────
export interface CharacterLook {
  id: string;
  suit: string; suitLit: string; suitDark: string;
  trouser: string; trouserDark: string;
  shirt: string;
  tie: string; tieDark: string;
  hair: string; hairDark: string;
  skin: string;
  glasses?: string; // frame color; undefined = no glasses
  build: number; // 1 = standard; 1.14 = heavier (the sponsor)
  tieKind: 'tie' | 'open'; // open collar for the client
}

export const CHARACTERS: Record<string, CharacterLook> = {
  advisor: {
    id: 'advisor',
    suit: '#33322C', suitLit: '#4A4840', suitDark: '#22211C',
    trouser: '#2B2A25', trouserDark: '#1D1C18',
    shirt: '#F6F1E4',
    tie: '#2E5C4A', tieDark: '#1F4436',
    hair: '#4A4238', hairDark: '#332D25',
    skin: '#E9D9BC',
    glasses: '#8C6F3F',
    build: 1,
    tieKind: 'tie',
  },
  sponsor: {
    id: 'sponsor',
    suit: '#26241F', suitLit: '#3B382F', suitDark: '#181712',
    trouser: '#211F1A', trouserDark: '#151410',
    shirt: '#EFE7D4',
    tie: '#96302A', tieDark: '#70211C',
    hair: '#2E2A23', hairDark: '#1D1A15',
    skin: '#E3CFAE',
    build: 1.15,
    tieKind: 'tie',
  },
  client: {
    id: 'client',
    suit: '#5C5342', suitLit: '#736855', suitDark: '#443D30',
    trouser: '#4A4335', trouserDark: '#342F26',
    shirt: '#F6F1E4',
    tie: '#B5935A', tieDark: '#8C6F3F',
    hair: '#5A5044', hairDark: '#423A30',
    skin: '#EDDFC6',
    build: 1,
    tieKind: 'open',
  },
};

// ── the tapered, outlined limb ───────────────────────────────────────────────

/** a single fabric bone: filled tapered quad + ink contour + lit spine */
export function bone(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, ex: number, ey: number,
  w0: number, w1: number, fill: string, lit: string, ink: string,
  bow = 0
): void {
  const mx = (x + ex) / 2, my = (y + ey) / 2;
  const dx = ex - x, dy = ey - y;
  const L = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / L) * bow, cy = my + (dx / L) * bow;
  const SEG = 10;
  const qx: number[] = [], qy: number[] = [], tx: number[] = [], ty: number[] = [], ww: number[] = [];
  for (let i = 0; i <= SEG; i++) {
    const k = i / SEG;
    const ax = lerp(x, cx, k), ay = lerp(y, cy, k);
    const bx = lerp(cx, ex, k), by = lerp(cy, ey, k);
    qx.push(lerp(ax, bx, k)); qy.push(lerp(ay, by, k));
    const vx = lerp(2 * (cx - x), 2 * (ex - cx), k), vy = lerp(2 * (cy - y), 2 * (ey - cy), k);
    const vl = Math.hypot(vx, vy) || 1;
    tx.push(vx / vl); ty.push(vy / vl);
    ww.push(Math.max(lerp(w0, w1, k), 1));
  }
  // fill the ribbon
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i <= SEG; i++) {
    const nx = -ty[i], ny = tx[i], hw = ww[i] / 2;
    if (i === 0) ctx.moveTo(qx[i] + nx * hw, qy[i] + ny * hw);
    else ctx.lineTo(qx[i] + nx * hw, qy[i] + ny * hw);
  }
  const endA = Math.atan2(ty[SEG], tx[SEG]);
  ctx.arc(qx[SEG], qy[SEG], ww[SEG] / 2, endA + Math.PI / 2, endA - Math.PI / 2, true);
  for (let i = SEG; i >= 0; i--) {
    const nx = -ty[i], ny = tx[i], hw = ww[i] / 2;
    ctx.lineTo(qx[i] - nx * hw, qy[i] - ny * hw);
  }
  const stA = Math.atan2(ty[0], tx[0]);
  ctx.arc(x, y, ww[0] / 2, stA - Math.PI / 2, stA + Math.PI / 2, true);
  ctx.closePath();
  ctx.fill();
  // the ink contour — the drawn line that makes it an illustration
  const b1 = boilOff(), b2 = boilOff();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= SEG; i++) {
    const nx = -ty[i], ny = tx[i], hw = ww[i] / 2;
    const jx = i === 0 ? b1.dx : i === SEG ? b2.dx : 0;
    const jy = i === 0 ? b1.dy : i === SEG ? b2.dy : 0;
    const px = qx[i] + nx * hw + jx, py = qy[i] + ny * hw + jy;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  for (let i = SEG; i >= 0; i--) {
    const nx = -ty[i], ny = tx[i], hw = ww[i] / 2;
    const jx = i === 0 ? b1.dx : i === SEG ? b2.dx : 0;
    const jy = i === 0 ? b1.dy : i === SEG ? b2.dy : 0;
    ctx.lineTo(qx[i] - nx * hw + jx, qy[i] - ny * hw + jy);
  }
  ctx.closePath();
  ctx.stroke();
  // the lit spine — the fabric's lit side (light is upper-left: offset -x)
  ctx.strokeStyle = rgba(lit, 0.6);
  ctx.lineWidth = Math.max(1.6, w1 * 0.22);
  ctx.beginPath();
  for (let i = 0; i <= SEG; i++) {
    const nx = -ty[i], ny = tx[i], hw = ww[i] * 0.2;
    const px = qx[i] - nx * hw - Math.abs(nx) * 2, py = qy[i] - ny * hw;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

/**
 * limb — two bones + joint. Returns the end point (wrist/ankle).
 * `occlude` = far limb: the whole limb draws in an occlusion tone
 * (mixed toward the paper) — a VALUE step, not alpha.
 */
export function limb(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  aU: number, aL: number,
  lenU: number, lenL: number,
  w0: number, wJ: number, w1: number,
  look: { fill: string; lit: string; dark: string; ink: string },
  opts: { occlude?: string; kneeK?: number } = {}
): { ex: number; ey: number } {
  const fill = opts.occlude ? mixHex(look.fill, opts.occlude, 0.42) : look.fill;
  const lit = opts.occlude ? mixHex(look.lit, opts.occlude, 0.5) : look.lit;
  const dark = opts.occlude ? mixHex(look.dark, opts.occlude, 0.42) : look.dark;
  const ink = opts.occlude ? mixHex(look.ink, opts.occlude, 0.5) : look.ink;
  const mx = x + Math.sin(aU * D2R) * lenU;
  const my = y + Math.cos(aU * D2R) * lenU;
  const ex = mx + Math.sin(aL * D2R) * lenL;
  const ey = my + Math.cos(aL * D2R) * lenL;
  const jx = mx + boilOff().dx, jy = my + boilOff().dy;
  const vx1 = jx - x, vy1 = jy - y, vx2 = ex - jx, vy2 = ey - jy;
  const L1 = Math.hypot(vx1, vy1) || 1, L2 = Math.hypot(vx2, vy2) || 1;
  const bend = Math.min(1, Math.max(0.14, Math.abs((vx1 * vy2 - vy1 * vx2) / (L1 * L2))));
  const BOW = Math.max(2.6 * bend, 1.2);
  const n1x = -vy1 / L1, n1y = vx1 / L1;
  const side1 = (n1x * vx2 + n1y * vy2) < 0 ? 1 : -1;
  const n2x = -vy2 / L2, n2y = vx2 / L2;
  const side2 = (n2x * vx1 + n2y * vx1 * 0) < 0 ? 1 : -1;
  bone(ctx, x, y, jx, jy, w0, wJ, fill, lit, ink, side1 * BOW);
  bone(ctx, jx, jy, ex, ey, wJ, w1, fill, lit, ink, side2 * BOW);
  // the joint mass — a hinge, not a pad
  if (bend > 0.16) {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(jx, jy, wJ * 0.34 * (opts.kneeK ?? 1), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(jx, jy, wJ * 0.34 * (opts.kneeK ?? 1), 0, Math.PI * 2);
    ctx.stroke();
  }
  return { ex, ey };
}

/** two-bone IK solve (the contact verbs) — same solver shape as the
 *  previous engine; the hand always points AT the object. */
export function armIk(
  sx: number, sy: number, tx: number, ty: number,
  lenU: number, lenL: number, bend: number
): { aU: number; aL: number } {
  const dx = tx - sx, dy = ty - sy;
  const d = Math.max(12, Math.min(lenU + lenL - 2, Math.hypot(dx, dy)));
  const base = Math.atan2(dx, dy);
  const cosA = Math.max(-1, Math.min(1, (lenU * lenU + d * d - lenL * lenL) / (2 * lenU * d)));
  const A = Math.acos(cosA);
  const aU = base + bend * A;
  const ex = sx + Math.sin(aU) * lenU;
  const ey = sy + Math.cos(aU) * lenU;
  const aL = Math.atan2(tx - ex, ty - ey);
  return { aU: (aU * 180) / Math.PI, aL: (aL * 180) / Math.PI };
}

// ── hands (five glyphs) ──────────────────────────────────────────────────────
export type HandMode = 'mitten' | 'point' | 'open' | 'grip' | 'pinch';

export function hand(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, foreAng: number, s: number,
  mode: HandMode, skin: string, ink: string, rigScale = 1
): void {
  s = Math.max(s, 11 / Math.max(0.6, rigScale));
  const a = foreAng * D2R;
  const px = Math.sin(a), py = Math.cos(a);
  const nx = Math.sin(a + Math.PI / 2), ny = Math.cos(a + Math.PI / 2);
  ctx.save();
  ctx.fillStyle = skin;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';

  const fingerBar = (fx: number, fy: number, fl: number, fa: number, fw: number): void => {
    const dx2 = Math.sin(fa), dy2 = Math.cos(fa);
    const bx = fx - nx * fw / 2, by = fy - ny * fw / 2;
    const tipx = fx + dx2 * fl, tipy = fy + dy2 * fl;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(tipx - nx * fw * 0.32, tipy - ny * fw * 0.32);
    ctx.quadraticCurveTo(tipx + dx2 * fw * 0.4, tipy + dy2 * fw * 0.4, tipx + nx * fw * 0.32, tipy + ny * fw * 0.32);
    ctx.lineTo(bx + nx * fw / 2, by + ny * fw / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  if (mode === 'grip') {
    // closed mass + thumb bar
    ctx.beginPath();
    ctx.ellipse(x + px * s * 0.18, y + py * s * 0.18, s * 0.52, s * 0.46, a * D2R, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.beginPath();
    ctx.moveTo(x - px * s * 0.1 + nx * s * 0.34, y - py * s * 0.1 + ny * s * 0.34);
    ctx.quadraticCurveTo(x + px * s * 0.5, y + py * s * 0.5, x + px * s * 0.34 - nx * s * 0.3, y + py * s * 0.34 - ny * s * 0.3);
    ctx.stroke();
  } else if (mode === 'point') {
    // palm mass + one extended index (two phalanges)
    ctx.beginPath();
    ctx.ellipse(x + px * s * 0.1, y + py * s * 0.1, s * 0.5, s * 0.42, a * D2R, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    const kx = x + px * s * 0.62, ky = y + py * s * 0.62;
    const tx2 = x + px * s * 1.18, ty2 = y + py * s * 1.18;
    ctx.lineWidth = s * 0.3;
    ctx.strokeStyle = skin;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + px * s * 0.2, y + py * s * 0.2); ctx.lineTo(kx, ky); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(tx2, ty2); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ink;
    ctx.beginPath(); ctx.moveTo(x + px * s * 0.2 - nx * s * 0.16, y + py * s * 0.2 - ny * s * 0.16); ctx.lineTo(tx2 - nx * s * 0.14, ty2 - ny * s * 0.14); ctx.stroke();
    // folded pair
    fingerBar(x + nx * s * 0.3, y + ny * s * 0.3, s * 0.4, a + 0.5, s * 0.2);
  } else if (mode === 'open') {
    // palm + three separated fingers + thumb
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.42, s * 0.4, a * D2R, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    for (let f = 0; f < 3; f++) {
      const off = (f - 1) * 0.24;
      fingerBar(x + nx * s * 0.16 * Math.cos(off), y + ny * s * 0.16 * Math.cos(off), s * 0.72, a + off * 0.6, s * 0.2);
    }
    fingerBar(x - nx * s * 0.36, y - ny * s * 0.36, s * 0.5, a - 0.95, s * 0.22);
  } else if (mode === 'pinch') {
    // thumb + index meeting — the "exactly this" hand
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.44, s * 0.4, a * D2R, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    fingerBar(x + px * s * 0.2, y + py * s * 0.2, s * 0.8, a - 0.34, s * 0.2);
    fingerBar(x - nx * s * 0.1, y - ny * s * 0.1, s * 0.62, a + 0.5, s * 0.22);
  } else {
    // mitten — the resting hand
    ctx.beginPath();
    ctx.ellipse(x + px * s * 0.12, y + py * s * 0.12, s * 0.5, s * 0.4, a * D2R, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // thumb lobe
    fingerBar(x - nx * s * 0.28, y - ny * s * 0.28, s * 0.42, a - 0.9, s * 0.2);
  }
  ctx.restore();
}

/** the leather shoe — a wedge with a heel, grounded flat */
export function shoe(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, ang: number, s: number,
  col: string, dark: string, ink: string, flip = 1
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang * D2R * 0.4);
  ctx.scale(flip, 1);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-s * 0.16, -s * 0.34);
  ctx.quadraticCurveTo(s * 0.34, -s * 0.4, s * 0.58, -s * 0.1);
  ctx.quadraticCurveTo(s * 0.66, 0, s * 0.62, s * 0.02);
  ctx.lineTo(-s * 0.2, s * 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  // heel
  ctx.fillStyle = dark;
  ctx.fillRect(-s * 0.16, s * 0.02, s * 0.24, s * 0.12);
  ctx.beginPath();
  ctx.moveTo(-s * 0.16, s * 0.14);
  ctx.lineTo(s * 0.62, s * 0.14);
  ctx.stroke();
  ctx.restore();
}

// ── the head ─────────────────────────────────────────────────────────────────

export type Viseme = 'X' | 'A' | 'B' | 'C' | 'E' | 'H';

const VIS_BY_LETTER: Record<string, Viseme> = {
  b: 'A', m: 'A', p: 'A',
  k: 'B', s: 'B', t: 'B', g: 'B', z: 'B', c: 'B',
  e: 'C', a: 'C',
  o: 'E',
  i: 'H', y: 'H', u: 'E', w: 'E',
};

export function visemeAt(t: number, wordTimes: number[], words: string[]): Viseme {
  let idx = -1, last = -1;
  for (let i = 0; i < wordTimes.length; i++) {
    if (wordTimes[i] <= t && t < wordTimes[i] + 280) idx = i;
    if (wordTimes[i] + 280 <= t) last = i;
    if (wordTimes[i] > t + 50) break;
  }
  const k = idx >= 0 ? idx : (last >= 0 && t - (wordTimes[last] + 280) < 380 ? last : -1);
  if (k < 0 || k >= words.length) return 'X';
  const w = words[k].toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 'X';
  if (w.startsWith('th')) return 'B';
  if (w.startsWith('sh') || w.startsWith('ch')) return 'B';
  const v = VIS_BY_LETTER[w[0]];
  return v ?? 'C';
}

/** talk envelope — deterministic, closed-form (peak at syllable onset) */
export function talkAt(t: number, wordTimes: number[]): number {
  let open = 0;
  let lastEnd = -1e9;
  for (const wt of wordTimes) {
    const a = t - wt;
    if (a >= -30 && a <= 300) {
      const p = Math.max(0, a) / 260;
      open = Math.max(open, Math.sin(Math.PI * Math.min(1, p * 1.18)));
    }
    if (wt + 260 <= t) lastEnd = Math.max(lastEnd, wt + 260);
    if (wt > t + 300) break;
  }
  if (open === 0 && lastEnd > -1e8) {
    const d = t - lastEnd;
    if (d >= 0 && d < 200) open = (1 - d / 200) * 0.5;
  }
  return open;
}

export interface FaceOpts {
  r: number;
  look: CharacterLook;
  browLift?: number; // -1 frown … 1 raised
  squint?: number; // 0..1
  blink?: number; // 0..1 (1 = closed)
  talk?: number; // 0..1 envelope
  viseme?: Viseme;
  flip?: number; // -1 faces left
  ink: string;
  occlude?: string;
  worry?: number; // 0..1 — the concern brow (inner ends up)
}

export function head(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number, o: FaceOpts
): void {
  const { r, look, flip = 1, ink } = o;
  const skin = o.occlude ? mixHex(look.skin, o.occlude, 0.42) : look.skin;
  const hair = o.occlude ? mixHex(look.hair, o.occlude, 0.42) : look.hair;
  const hairDark = o.occlude ? mixHex(look.hairDark, o.occlude, 0.42) : look.hairDark;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(flip, 1);

  // the skull — slightly egg-shaped, jaw narrower
  ctx.fillStyle = skin;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.82, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // ear
  ctx.beginPath();
  ctx.ellipse(-r * 0.66, r * 0.1, r * 0.16, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fillStyle = mixHex(skin, '#C9A87E', 0.35);
  ctx.fill();
  ctx.stroke();

  // the hair mass — a side-part sweep (the advisor) / cropped (sponsor)
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.moveTo(-r * 0.86, -r * 0.18);
  ctx.quadraticCurveTo(-r * 0.9, -r * 0.95, -r * 0.05, -r * 1.02);
  ctx.quadraticCurveTo(r * 0.72, -r * 1.04, r * 0.84, -r * 0.4);
  ctx.quadraticCurveTo(r * 0.6, -r * 0.62, r * 0.1, -r * 0.6);
  ctx.quadraticCurveTo(-r * 0.42, -r * 0.58, -r * 0.5, -r * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // the part line + shade
  ctx.strokeStyle = hairDark;
  ctx.lineWidth = r * 0.09;
  ctx.beginPath();
  ctx.moveTo(r * 0.16, -r * 0.98);
  ctx.quadraticCurveTo(-r * 0.05, -r * 0.72, -r * 0.18, -r * 0.4);
  ctx.stroke();

  // brows — worry lifts the inner ends
  const worry = o.worry ?? 0;
  const lift = (o.browLift ?? 0) * r * 0.12;
  ctx.strokeStyle = mixHex(hairDark, '#000000', 0.2);
  ctx.lineWidth = r * 0.11;
  ctx.lineCap = 'round';
  const by = -r * 0.3;
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, by + lift + worry * r * 0.1);
  ctx.quadraticCurveTo(-r * 0.18, by - r * 0.08 + lift - worry * r * 0.14, r * 0.05, by + lift + worry * r * 0.16);
  ctx.stroke();

  // eyes — lids, pupils; squint narrows
  const lidOpen = 1 - 0.85 * (o.blink ?? 0) - 0.45 * (o.squint ?? 0);
  const eyeY = -r * 0.08;
  for (const ex of [-r * 0.3, r * 0.14]) {
    ctx.fillStyle = '#FCFAF2';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, r * 0.17, r * 0.11 * Math.max(0.12, lidOpen), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (lidOpen > 0.25) {
      ctx.fillStyle = '#26211A';
      ctx.beginPath();
      ctx.ellipse(ex + r * 0.03, eyeY, r * 0.07, r * 0.07 * lidOpen, 0, 0, Math.PI * 2);
      ctx.fill();
      // the glint
      ctx.fillStyle = rgba('#FFFFFF', 0.9);
      ctx.beginPath();
      ctx.arc(ex + r * 0.06, eyeY - r * 0.03, r * 0.025, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // glasses (the advisor's identity)
  if (look.glasses) {
    ctx.strokeStyle = look.glasses;
    ctx.lineWidth = r * 0.075;
    for (const ex of [-r * 0.3, r * 0.14]) {
      ctx.beginPath();
      ctx.roundRect?.(ex - r * 0.24, eyeY - r * 0.16, r * 0.48, r * 0.36, r * 0.1);
      if (!(ctx as unknown as { roundRect?: unknown }).roundRect) {
        rr(ctx, ex - r * 0.24, eyeY - r * 0.16, r * 0.48, r * 0.36, r * 0.1);
      }
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-r * 0.06, eyeY - r * 0.02);
    ctx.lineTo(r * -0.1, eyeY - r * 0.02);
    ctx.stroke();
  }

  // nose — a short drawn stroke
  ctx.strokeStyle = mixHex(ink, skin, 0.35);
  ctx.lineWidth = r * 0.07;
  ctx.beginPath();
  ctx.moveTo(r * 0.12, eyeY + r * 0.14);
  ctx.quadraticCurveTo(r * 0.22, r * 0.16, r * 0.08, r * 0.2);
  ctx.stroke();

  // the mouth — four registers on the viseme class
  const talk = o.talk ?? 0;
  const vis = o.viseme ?? 'X';
  const mx = r * 0.02, my = r * 0.42;
  ctx.strokeStyle = mixHex(ink, '#5B3A2E', 0.4);
  ctx.lineCap = 'round';
  if (vis !== 'X' && talk > 0.08) {
    const amp = talk;
    if (vis === 'A') {
      ctx.lineWidth = r * 0.1;
      ctx.beginPath();
      ctx.moveTo(mx - r * 0.22, my);
      ctx.lineTo(mx + r * 0.22, my);
      ctx.stroke();
    } else if (vis === 'C' || vis === 'H') {
      const rw = r * (vis === 'H' ? 0.3 : 0.24) * (0.6 + 0.4 * amp);
      const rh = r * (vis === 'H' ? 0.26 : 0.18) * amp;
      ctx.fillStyle = '#3A2A24';
      ctx.beginPath();
      ctx.ellipse(mx, my, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba('#FFFFFF', 0.85);
      ctx.beginPath();
      ctx.ellipse(mx, my - rh * 0.42, rw * 0.6, rh * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (vis === 'E') {
      ctx.fillStyle = '#3A2A24';
      ctx.beginPath();
      ctx.ellipse(mx, my, r * 0.15, r * 0.2 * amp, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // B — the small-open slot
      ctx.fillStyle = '#3A2A24';
      ctx.beginPath();
      ctx.ellipse(mx, my, r * 0.2, r * 0.09 * amp, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // the rest mouth — a composed, thoughtful line (this film never grins)
    ctx.lineWidth = r * 0.085;
    ctx.beginPath();
    ctx.moveTo(mx - r * 0.2, my);
    ctx.quadraticCurveTo(mx + r * 0.02, my + r * 0.045, mx + r * 0.24, my - r * 0.02);
    ctx.stroke();
  }

  // jaw shade
  ctx.fillStyle = rgba(mixHex(skin, '#B08F62', 0.4), 0.4);
  ctx.beginPath();
  ctx.ellipse(0, r * 0.72, r * 0.4, r * 0.16, 0, 0, Math.PI);
  ctx.fill();

  ctx.restore();
}

export { clamp, clamp01, lerp, mixHex, rgba, rr, P };
