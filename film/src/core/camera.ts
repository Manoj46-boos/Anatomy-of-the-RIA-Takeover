/**
 * THE FINE PRINT — the camera.
 * A desk-level operator, not a drone: slow presses over documents, quiet
 * breathing drift, whip-pans with directional ink smear between folios,
 * and the film's signature transition — the PAGE TURN. Per-frame closed
 * form; scrub-safe.
 */

import { clamp01, easeInOutSine, easeOutCubic, invLerp, hash01, drift } from './easing.ts';

export interface CamState {
  dx: number; dy: number; scale: number; roll: number;
  /** whip-pan smear strength 0..1 (drives the directional streak pass) */
  smear: number;
  /** smear direction ±1 (pan axis) */
  smearDir: number;
}

export const cam: CamState = { dx: 0, dy: 0, scale: 1, roll: 0, smear: 0, smearDir: 0 };

/** depth parallax: how much a layer at `depth` (0 = far … 1 = near) slides */
export function depthShift(depth: number): { dx: number; dy: number; scale: number } {
  return { dx: cam.dx * 0.5 * depth, dy: cam.dy * 0.5 * depth, scale: 1 + (cam.scale - 1) * 0.6 * depth };
}

interface MoveSpec {
  kind: 'push' | 'drift' | 'pull' | 'truck' | 'still';
  amp: number; // scale delta for push/pull, px for truck
  px?: number;
  py?: number;
}

/** scene-group personality: quiet evidence gets a slow press; statements
 *  get a held frame then a dolly-in; wide desk shots breathe. */
export function groupMove(kind: string, seed: number): MoveSpec {
  switch (kind) {
    case 'letter': return { kind: 'push', amp: 0.16 };       // Ken Burns over the letter
    case 'data': return { kind: 'push', amp: 0.09 };
    case 'statement': return { kind: 'push', amp: 0.13 };
    case 'wide': return { kind: 'drift', amp: 22 };
    case 'figure': return { kind: 'push', amp: 0.11 };
    case 'clock': return { kind: 'truck', amp: 64 };
    default: return { kind: 'drift', amp: 14 };
  }
}

/**
 * The per-frame camera. `gT` = ms into the scene group, `gDur` = group
 * duration, `family` = scene family (drives personality), `cutAge` =
 * ms since the last hard cut (drives the arrival punch + whip smear),
 * `seed` = group index (deterministic direction parity).
 */
export function camFrame(
  gT: number, gDur: number, family: string, cutAge: number, seed: number,
  opts: { nodAt?: number } = {}
): void {
  const mv = groupMove(family, seed);
  let scale = 1.0;
  let dx = 0, dy = 0;

  // the arrival: a 260ms settle-in (scale 1.03 → 1) — the "folio laid on
  // the desk" weight, plus a lateral truck whose direction alternates
  if (cutAge < 700) {
    const a = easeOutCubic(clamp01(cutAge / 700));
    scale *= lerpF(1.035, 1, a);
    dx += (seed % 2 === 0 ? 1 : -1) * 26 * (1 - a);
  }

  if (mv.kind === 'push') {
    // slow press after a 1.4s held frame (documents breathe first)
    const p = easeInOutSine(invLerp(1400, Math.max(1600, gDur * 0.9), gT));
    scale *= 1 + mv.amp * p;
    dy += -8 * p;
  } else if (mv.kind === 'drift') {
    dx += drift(gT, seed) * mv.amp;
    dy += Math.sin(gT / 7300 + seed) * mv.amp * 0.5;
    scale *= 1.01 + 0.008 * Math.sin(gT / 9100 + seed * 3);
  } else if (mv.kind === 'truck') {
    // the clock truck: lateral across the artifact, eased, then back
    const p = easeInOutSine(invLerp(1200, Math.max(1800, gDur * 0.85), gT));
    dx += (seed % 2 === 0 ? 1 : -1) * mv.amp * p;
    scale *= 1.05;
  } else if (mv.kind === 'pull') {
    const p = easeInOutSine(invLerp(1200, gDur * 0.85, gT));
    scale *= 1 + mv.amp * (1 - p);
  }

  // sentence nod — a 0.7% press on each sentence landing (the operator's ear)
  if (opts.nodAt !== undefined && opts.nodAt >= 0) {
    const n = 1 + 0.007 * easeOutCubic(clamp01((gT - opts.nodAt) / 260)) * (1 - clamp01((gT - opts.nodAt - 260) / 340));
    scale *= n;
  }

  cam.scale = scale;
  cam.dx = dx;
  cam.dy = dy;
  cam.roll = 0;

  // the whip smear: only during the first 200ms after a scene cut, on
  // alternating directions, strongest on statement→statement cuts
  const whip = clamp01(1 - cutAge / 200) * (family === 'statement' ? 1 : 0.6);
  cam.smear = whip;
  cam.smearDir = seed % 2 === 0 ? 1 : -1;
}

function lerpF(a: number, b: number, t: number): number { return a + (b - a) * t; }

/**
 * PAGE TURN — the film's chapter transition. A 3D-approximated folio
 * turn: the outgoing frame folds away (horizontal squeeze + skew +
 * shading), the incoming settles. Closed form over `p` (0..1).
 * Returns { foldX, shade, inAlpha } for the transition painter.
 */
export function pageTurn(p: number): { foldX: number; shade: number; inAlpha: number; lift: number } {
  const t = clamp01(p);
  // fold sweeps left→right; the shading follows the crease
  const foldX = easeInOutSine(t) * 2 - 1; // -1 … 1
  const shade = Math.sin(Math.PI * t) * 0.42;
  const inAlpha = clamp01((t - 0.42) / 0.3);
  const lift = Math.sin(Math.PI * t) * 26;
  return { foldX, shade, inAlpha, lift };
}

/** deterministic per-group camera seed helper */
export function camSeed(groupIdx: number, chapterIdx: number): number {
  return Math.floor(hash01(groupIdx * 3.7 + chapterIdx * 11.3) * 1000) + groupIdx;
}
