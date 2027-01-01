/**
 * THE FINE PRINT — the camera.
 * A desk-level operator, not a drone: slow presses over documents, quiet
 * breathing drift, whip-pans with directional ink smear between folios,
 * a NEW move at every presenter gesture (retention: the frame never sits
 * still for more than ~3 s), and the film's signature transition — the
 * PAGE TURN. Per-frame closed form; scrub-safe.
 */

import { clamp01, easeInOutSine, easeOutCubic, invLerp, hash01, drift } from './easing.ts';

export interface CamState {
  dx: number; dy: number; scale: number; roll: number;
  /** whip-pan smear strength 0..1 (drives the directional streak pass) */
  smear: number;
  /** smear direction ±1 (pan axis) */
  smearDir: number;
  /** the move kinds used so far this frame (for the QA log) */
  kinds: string[];
}

export const cam: CamState = { dx: 0, dy: 0, scale: 1, roll: 0, smear: 0, smearDir: 0, kinds: [] };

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

export const EVENT_MOVE_KINDS = ['push', 'truckR', 'pull', 'truckL'] as const;
const EVENT_MOVE_DUR = 2600;

/**
 * The retention camera: one short move per presenter gesture event. The move
 * kind is chosen from the camera's state when the move starts (a push is
 * followed by a pull, a truck right by a truck left) so the frame keeps
 * moving without drifting off the content. Deterministic in the event list.
 */
export function eventMoves(tMs: number, events: number[], seed: number, pres: boolean): { dx: number; dy: number; ds: number; kinds: string[] } {
  let dx = 0, dy = 0, ds = 0;
  const kinds: string[] = [];
  const A = pres ? 0.6 : 1;
  for (let i = 0; i < events.length; i++) {
    const t0 = events[i];
    if (tMs < t0) break;
    // state at the move's start
    let sdx = 0, sds = 0;
    for (let j = 0; j < i; j++) {
      const pj = easeInOutSine(clamp01((t0 - events[j]) / EVENT_MOVE_DUR));
      const kj = kinds[j];
      if (kj === 'push') { sds += 0.035 * A * pj; } else if (kj === 'pull') { sds -= 0.03 * A * pj; }
      else if (kj === 'truckR') { sdx += 30 * A * pj; } else if (kj === 'truckL') { sdx -= 30 * A * pj; }
    }
    let kind: string;
    if (sds >= 0.055) kind = 'pull';
    else if (sds <= -0.025) kind = 'push';
    else if (sdx >= 34) kind = 'truckL';
    else if (sdx <= -34) kind = 'truckR';
    else kind = EVENT_MOVE_KINDS[(i + seed) % EVENT_MOVE_KINDS.length];
    kinds.push(kind);
    const p = easeInOutSine(clamp01((tMs - t0) / EVENT_MOVE_DUR));
    if (kind === 'push') { ds += 0.035 * A * p; dy += -6 * p; }
    else if (kind === 'pull') { ds += -0.03 * A * p; dy += 6 * p; }
    else if (kind === 'truckR') { dx += 30 * A * p; }
    else if (kind === 'truckL') { dx += -30 * A * p; }
  }
  // the frame never drifts: trucks and presses are bounded
  return { dx: Math.max(-44, Math.min(44, dx)), dy: Math.max(-16, Math.min(16, dy)), ds, kinds };
}

/**
 * The per-frame camera. `gT` = ms into the scene group, `gDur` = group
 * duration, `family` = scene family (drives personality), `cutAge` =
 * ms since the last hard cut (drives the arrival punch + whip smear),
 * `seed` = group index (deterministic direction parity).
 * `opts.events` = absolute gesture-event times; `opts.tMs` = absolute time;
 * `opts.pres` = the presenter is on (content is scaled, moves are gentler).
 */
export function camFrame(
  gT: number, gDur: number, family: string, cutAge: number, seed: number,
  opts: { nodAt?: number; events?: number[]; tMs?: number; pres?: boolean } = {}
): void {
  const mv = groupMove(family, seed);
  const amp = opts.pres ? 0.5 : 1;
  let scale = 1.0;
  let dx = 0, dy = 0;

  // the arrival: a 260ms settle-in (scale 1.03 → 1) — the "folio laid on
  // the desk" weight, plus a lateral truck whose direction alternates
  if (cutAge < 700) {
    const a = easeOutCubic(clamp01(cutAge / 700));
    scale *= lerpF(1.035, 1, a);
    dx += (seed % 2 === 0 ? 1 : -1) * 26 * (1 - a);
  }

  const kinds: string[] = [mv.kind];
  if (mv.kind === 'push') {
    // slow press after a 1.4s held frame (documents breathe first)
    const p = easeInOutSine(invLerp(1400, Math.max(1600, gDur * 0.9), gT));
    scale *= 1 + mv.amp * amp * p;
    dy += -8 * p;
  } else if (mv.kind === 'drift') {
    dx += drift(gT, seed) * mv.amp * amp;
    dy += Math.sin(gT / 7300 + seed) * mv.amp * 0.5 * amp;
    scale *= 1 + (0.01 + 0.008 * Math.sin(gT / 9100 + seed * 3)) * amp;
  } else if (mv.kind === 'truck') {
    // the clock truck: lateral across the artifact, eased, then back
    const p = easeInOutSine(invLerp(1200, Math.max(1800, gDur * 0.85), gT));
    dx += (seed % 2 === 0 ? 1 : -1) * mv.amp * amp * p;
    scale *= 1 + 0.05 * amp;
  } else if (mv.kind === 'pull') {
    const p = easeInOutSine(invLerp(1200, gDur * 0.85, gT));
    scale *= 1 + mv.amp * (1 - p);
  }

  // sentence nod — a 0.7% press on each sentence landing (the operator's ear)
  if (opts.nodAt !== undefined && opts.nodAt >= 0) {
    const n = 1 + 0.007 * easeOutCubic(clamp01((gT - opts.nodAt) / 260)) * (1 - clamp01((gT - opts.nodAt - 260) / 340));
    scale *= n;
  }

  // one camera move per presenter gesture
  if (opts.events && opts.events.length && opts.tMs !== undefined) {
    const em = eventMoves(opts.tMs, opts.events, seed, !!opts.pres);
    dx += em.dx; dy += em.dy; scale *= 1 + em.ds;
    for (const k of em.kinds) if (!kinds.includes(k)) kinds.push(k);
  }

  cam.scale = scale;
  cam.dx = dx;
  cam.dy = dy;
  cam.roll = 0;
  cam.kinds = kinds;

  // the whip smear: only during the first 200ms after a scene cut, on
  // alternating directions, strongest on statement→statement cuts
  const whip = clamp01(1 - cutAge / 200) * (family === 'statement' ? 1 : 0.6);
  cam.smear = whip;
  cam.smearDir = seed % 2 === 0 ? 1 : -1;
}

function lerpF(a: number, b: number, t: number): number { return a + (b - a) * t; }

/**
 * PAGE TURN — the film's chapter transition. A folio turn: the card covers
 * the frame up to the fold line `foldX`; the fold sweeps across, so at no
 * frame are two different scenes visible at full strength.
 * Returns { foldX, shade } for the transition painter.
 */
export function pageTurn(p: number): { foldX: number; shade: number; inAlpha: number; lift: number } {
  const t = clamp01(p);
  const foldX = easeInOutSine(t) * 2 - 1; // -1 … 1
  const shade = Math.sin(Math.PI * t) * 0.42;
  const inAlpha = 1;
  const lift = Math.sin(Math.PI * t) * 26;
  return { foldX, shade, inAlpha, lift };
}

/** deterministic per-group camera seed helper */
export function camSeed(groupIdx: number, chapterIdx: number): number {
  return Math.floor(hash01(groupIdx * 3.7 + chapterIdx * 11.3) * 1000) + groupIdx;
}
