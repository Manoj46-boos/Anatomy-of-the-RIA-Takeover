/**
 * THE FINE PRINT — the SFX kit (pure DSP).
 * Document sounds: page flips, stamp thuds, pen scratches, whip-pan
 * whooshes, data-settle dings, seal presses. Every sound closed-form,
 * deterministic, mixed dry and close.
 */

import { hash01 } from '../core/easing.ts';

export const SR = 48000;

type Buf = { l: Float32Array; r: Float32Array };

function addInto(buf: Buf, start: number, l: Float32Array, r: Float32Array, gain = 1): void {
  for (let i = 0; i < l.length; i++) {
    const idx = start + i;
    if (idx < 0 || idx >= buf.l.length) continue;
    buf.l[idx] += l[i] * gain;
    buf.r[idx] += r[i] * gain;
  }
}

/** page flip — a bandpassed noise sweep with two flutter passes */
export function pageFlip(buf: Buf, start: number, vel = 1): void {
  const n = Math.floor(0.24 * SR);
  const l = new Float32Array(n), r = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    // two airy bursts (the page leaves, the page lands)
    const env =
      Math.exp(-Math.max(0, t - 0.02) * 26) * Math.min(1, t / 0.012) +
      0.7 * Math.exp(-Math.max(0, t - 0.13) * 34) * (t > 0.125 ? 1 : 0);
    const white = hash01(i * 1.31 + 7) - 0.5;
    // bandpass-ish: one-pole HP then LP
    const hp = white - lp * 0.86;
    lp = lp + (white - lp) * 0.24;
    const v = hp * env * 0.6 * vel;
    l[i] = v * 0.9; r[i] = v;
  }
  addInto(buf, start, l, r);
}

/** stamp thud — the press: a body knock + ink smack */
export function stampThud(buf: Buf, start: number, vel = 1): void {
  const n = Math.floor(0.19 * SR);
  const l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = 130 * Math.exp(-t * 26) + 52;
    const body = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 30);
    const smack = (hash01(i * 2.17) - 0.5) * Math.exp(-t * 90) * 0.5;
    const v = (body * 0.9 + smack) * vel;
    l[i] = v; r[i] = v * 0.92;
  }
  addInto(buf, start, l, r);
}

/** pen scratch — a short dry HP noise (checks, ticks, writing) */
export function penScratch(buf: Buf, start: number, vel = 0.7, seed = 3): void {
  const n = Math.floor(0.11 * SR);
  const l = new Float32Array(n), r = new Float32Array(n);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const white = hash01(i * 2.9 + seed * 17) - 0.5;
    const hp = white - prev * 0.55;
    prev = white;
    const env = Math.min(1, t / 0.008) * Math.exp(-t * 30);
    const v = hp * env * vel * 0.34;
    l[i] = v; r[i] = v * 0.8;
  }
  addInto(buf, start, l, r);
}

/** whip whoosh — a bandpass noise sweep (the whip-pan) */
export function whoosh(buf: Buf, start: number, vel = 0.8, dir: 1 | -1 = 1): void {
  const n = Math.floor(0.3 * SR);
  const l = new Float32Array(n), r = new Float32Array(n);
  let lp = 0, lp2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const sweep = Math.sin(Math.PI * Math.min(1, t / 0.3));
    const cutoff = 0.06 + 0.3 * sweep * (dir > 0 ? 1 : 0.7);
    const white = hash01(i * 1.73 + 21) - 0.5;
    lp = lp + (white - lp) * cutoff;
    lp2 = lp2 + (lp - lp2) * cutoff * 1.4;
    const env = sweep * vel;
    const v = (lp - lp2) * env * 2.2;
    l[i] = v * (dir > 0 ? 0.85 : 0.55);
    r[i] = v * (dir > 0 ? 0.55 : 0.85);
  }
  addInto(buf, start, l, r);
}

/** data ding — the settled counter: a soft two-partial chime */
export function ding(buf: Buf, start: number, vel = 0.5, f = 1568): void {
  const n = Math.floor(0.5 * SR);
  const l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 7);
    const v = (Math.sin(2 * Math.PI * f * t) * 0.6 + Math.sin(2 * Math.PI * f * 2.76 * t) * 0.24) * env * vel * 0.4;
    l[i] = v * 0.8; r[i] = v;
  }
  addInto(buf, start, l, r);
}

/** seal press — wax: a soft squelch + knock */
export function sealPress(buf: Buf, start: number, vel = 0.8): void {
  stampThud(buf, start, vel * 0.8);
  const n = Math.floor(0.08 * SR);
  const l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const white = hash01(i * 3.1 + 33) - 0.5;
    const v = white * Math.exp(-t * 55) * 0.22 * vel;
    l[i] = v; r[i] = v * 0.85;
  }
  addInto(buf, start + Math.floor(0.02 * SR), l, r);
}

/** clock accent — a louder tick for the artifact reveal */
export function tickAccent(buf: Buf, start: number): void {
  const n = Math.floor(0.14 * SR);
  const l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const v = Math.sin(2 * Math.PI * 760 * t) * Math.exp(-t * 40) * 0.3;
    l[i] = v; r[i] = v;
  }
  addInto(buf, start, l, r);
}
