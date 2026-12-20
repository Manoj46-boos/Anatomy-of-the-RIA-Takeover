/**
 * THE FINE PRINT — motion primitives.
 * Deterministic, scrub-safe easings + hashing + springs. Same discipline
 * as the previous engine (every frame a pure function of t), with its own
 * dialect: print-style moves — slow presses, settle-squash, page-turn
 * arcs, stamp slams. Nothing bouncy-cute; everything weighted.
 */

export function clamp(v: number, a: number, b: number): number { return v < a ? a : v > b ? b : v; }
export function clamp01(v: number): number { return clamp(v, 0, 1); }
export function lerp(a: number, b: number, t: number): number { return a + (b - a) * t; }
export function invLerp(a: number, b: number, v: number): number { return b === a ? 0 : clamp01((v - a) / (b - a)); }

/** progress of t inside [a,b] with the named easing */
export function seg(t: number, a: number, b: number, e: (x: number) => number = easeOutCubic): number {
  return e(invLerp(a, b, t));
}

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);
export const easeOutQuint = (t: number): number => 1 - Math.pow(1 - clamp01(t), 5);
export const easeInOutSine = (t: number): number => -(Math.cos(Math.PI * clamp01(t)) - 1) / 2;
export const easeOutBack = (t: number): number => { const c = 1.35; const x = clamp01(t) - 1; return 1 + (c + 1) * x * x * x + c * x * x; };
export const easeInCubic = (t: number): number => Math.pow(clamp01(t), 3);
export const easeOutExpo = (t: number): number => t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(t));

/** deterministic hash → [0,1) */
export function hash01(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function hashRange(n: number, a: number, b: number): number { return a + hash01(n) * (b - a); }
/** smooth deterministic drift (two sines, incommensurate periods) */
export function drift(t: number, seed = 0): number {
  return Math.sin(t * 0.00031 + seed * 7.3) * 0.62 + Math.sin(t * 0.00093 + seed * 2.1) * 0.38;
}

/** settle squash after a landing (D2 grammar, this film's weights) */
export function settleSquash(dtMs: number): { sx: number; sy: number } {
  const t = clamp01(dtMs / 340);
  if (t >= 1 || t < 0) return { sx: 1, sy: 1 };
  const w = Math.sin(t * Math.PI * 2.4) * (1 - t) * 0.055;
  return { sx: 1 + w, sy: 1 - w * 0.9 };
}

/** underdamped spring — step response (per-frame closed form) */
export function spring(tMs: number, freqHz = 2.4, zeta = 0.34): number {
  const t = tMs / 1000;
  const w0 = 2 * Math.PI * freqHz;
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + (zeta * w0 / wd) * Math.sin(wd * t));
  }
  return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
}

/** the STAMP SLAM — fast press, hard land, ink-bleed settle (0..1) */
export function stampPress(t: number, t0: number): { scale: number; rot: number; bleed: number; landed: boolean } {
  const dt = t - t0;
  if (dt < 0) return { scale: 1.6, rot: -7, bleed: 0, landed: false };
  const T = 300;
  if (dt < T) {
    const p = easeInCubic(dt / T); // accelerating press
    return { scale: lerp(1.6, 1, p), rot: lerp(-7, 2, p), bleed: 0, landed: false };
  }
  const q = clamp01((dt - T) / 420);
  const settle = 1 + Math.sin(q * Math.PI * 2.2) * 0.035 * (1 - q);
  return { scale: settle, rot: lerp(2, 0, easeOutCubic(q)), bleed: easeOutCubic(q), landed: true };
}

/** micro-shake on a land/impact (decaying, deterministic) */
export function microShake(t: number, t0: number, amp = 5): { dx: number; dy: number } {
  const dt = t - t0;
  if (dt < 0 || dt > 360) return { dx: 0, dy: 0 };
  const k = (1 - dt / 360) * amp;
  return { dx: Math.sin(dt * 0.09) * k, dy: Math.cos(dt * 0.13) * k * 0.6 };
}

/** count-up easing for numerals (returns eased 0..1) */
export function countUp(t: number, t0: number, dur = 900): number {
  return easeOutQuint(invLerp(t0, t0 + dur, t));
}

/** word-accent envelope (the karaoke pulse; 0..1) */
export function wordAccent(dt: number): number {
  if (dt < 0 || dt > 300) return 0;
  return Math.sin(Math.PI * clamp01(dt / 300));
}

/** a sentence-end heartbeat (the "nod") */
export function sentenceNod(dt: number): number {
  if (dt < 0 || dt > 260) return 0;
  return Math.sin(Math.PI * clamp01(dt / 260));
}

/** gaussian-ish falloff for light pools / DOF veils */
export function falloff(x: number, mid: number, spread: number): number {
  const d = (x - mid) / spread;
  return Math.exp(-d * d);
}

/** format helpers for the evidence register */
export function fmtMoney(v: number, unit = 'T'): string {
  return `$${v.toFixed(v < 10 ? 2 : 1)}${unit}`;
}
export function fmtCompact(v: number): string {
  if (v >= 1e12) return `$${(v / 1e12).toFixed(2)}T`;
  if (v >= 1e9) return `$${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  return `$${Math.round(v)}`;
}
