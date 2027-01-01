/**
 * THE FINE PRINT — the presenter direction.
 * Decides WHAT the 3D presenter is doing at every millisecond: which clip,
 * which frame, and what it points at. Pure function of (timeline, t) — any
 * frame can be rendered in any order (scrub-safe).
 *
 * Retention grammar (one visible change every 3–5 s):
 *   · a GESTURE EVENT roughly every 3.2 s, snapped to a spoken word onset
 *   · between events the figure talks (talk loop) or breathes (idle loop)
 *   · on drop-out beats (the bed ducks) the figure REACTS on the payoff word
 *   · clip changes never pop: the previous clip plays back to its rest frame
 *     before the next one starts (every atlas clip begins at rest)
 */
import type { Timeline, TimelineBeat } from './timeline.ts';
import { loadAtlas, ONE_SHOT } from './figure3d.ts';
import { focusFor, type Focus } from './layout.ts';

export const PRESENTER_X = 300;
export const PRESENTER_FEET_Y = 866;
export const PRESENTER_H = 500;
/** the host frame is a closer shot of the presenter */
export function presenterHeight(type: string): number { return type === 'hostFrame' ? 600 : PRESENTER_H; }
const FPS = 24;
const EVENT_GAP = 3200;        // ms — the target spacing between gestures
const MIN_GAP = 2400;
const HOLD_MS = 1000;          // how long a gesture is held before returning to the loop
const REV_FRAMES = 10;         // the back-play that joins any two clips

export type PresenterMode = 'lane' | 'native' | 'none';
export function presenterMode(type: string): PresenterMode {
  if (type === 'kitchenTable') return 'native';
  if (type === 'endCard') return 'none';
  return 'lane';
}

export interface Event { t: number; clip: string; target: Focus | null }
export interface Schedule { events: Event[]; loop: string }

const GESTURE_CYCLE = ['point', 'present', 'point', 'think', 'point', 'shrug'];

function holdFrames(clip: string): number {
  const a = loadAtlas();
  const key = clip.startsWith('point') ? 'point_0_y+25' : `${clip}_y+25`;
  const meta = a.clips[key] ?? a.clips[clip];
  return meta ? meta.hold : 16;
}

const SCHEDULES = new Map<number, Schedule>();
export function scheduleFor(tl: Timeline, i: number): Schedule {
  const hit = SCHEDULES.get(i);
  if (hit) return hit;
  const beat = tl.beats[i];
  const type = beat.beat.scene.type;
  const s = beat.beat.scene as Record<string, unknown>;
  const dur = beat.endMs - beat.startMs;
  const onsets: number[] = [];
  for (const sent of beat.sentences) for (const w of sent.words) onsets.push(w.t - beat.startMs);
  // the host frame points at its own headline: size the bracket box from the headline text
  const focus = type === 'hostFrame'
    ? (() => {
        const h = String(s.headline ?? '');
        const rows = Math.max(1, Math.ceil(h.length / 16));
        const w = Math.min(760, h.length * 46 + 40);
        return { x: 845 + w / 2, y: 400 + ((rows - 1) * 104) / 2, hx: w / 2 + 30, hy: 52 + ((rows - 1) * 104) / 2 + 16 };
      })()
    : focusFor(type, s);
  const title: [number, number] = [960, 236];
  const loop = type === 'letterCold' ? 'hold' : 'talk';

  const events: Event[] = [];
  let entryClip = 'present';
  let entryT = 500;
  if (type === 'hostFrame') {
    const g = String(s.gesture ?? 'present');
    entryClip = ({ brace: 'brace', grip: 'brace', think: 'think', checkWatch: 'think', shrug: 'shrug', point: 'point' } as Record<string, string>)[g] ?? 'present';
  }
  if (type === 'letterCold') entryClip = 'point';
  if (beat.beat.dropOut) { entryClip = 'react'; entryT = Math.max(300, beat.speakStartMs); }
  events.push({ t: entryT, clip: entryClip, target: focus });

  let k = 0;
  let next = entryT + (entryClip === 'react' ? 900 : EVENT_GAP);
  const end = dur - 700;
  while (next < end && events.length < 40) {
    // snap to the nearest spoken-word onset (±1.4 s) so the gesture lands ON a word
    let t = next;
    let best = 1400;
    for (const o of onsets) {
      const d = Math.abs(o - next);
      if (o >= events[events.length - 1].t + MIN_GAP && d < best) { best = d; t = o; }
    }
    if (t < events[events.length - 1].t + MIN_GAP) t = events[events.length - 1].t + MIN_GAP;
    let clip = GESTURE_CYCLE[k % GESTURE_CYCLE.length];
    if (clip === 'shrug' && beat.beat.dropOut) clip = 'react';
    const target: Focus | null = clip === 'point' ? (k % 2 === 0 ? focus : { x: title[0], y: title[1], hx: 560, hy: 60 }) : null;
    events.push({ t, clip, target });
    k++;
    next = t + EVENT_GAP;
  }
  const sc: Schedule = { events, loop };
  SCHEDULES.set(i, sc);
  return sc;
}

export interface PresenterState {
  clip: string; frame: number;
  phase: 'rev' | 'fwd' | 'hold' | 'revout' | 'loop';
  event: Event | null;
}

function evState(ev: Event, dt: number, prev: { clip: string; frame: number }, loop: string): PresenterState {
  const H = holdFrames(ev.clip);
  const rIn = Math.min(REV_FRAMES, Math.max(0, prev.frame - 1));
  const n = Math.floor((dt * FPS) / 1000);
  if (n < rIn) return { clip: prev.clip, frame: prev.frame - n, phase: 'rev', event: ev };
  const m = n - rIn;
  if (m < H - 1) return { clip: ev.clip, frame: 1 + m, phase: 'fwd', event: ev };
  const holdF = Math.round((HOLD_MS * FPS) / 1000);
  if (m < H - 1 + holdF) return { clip: ev.clip, frame: H, phase: 'hold', event: ev };
  const rOut = Math.min(REV_FRAMES, H - 1);
  const q = m - (H - 1 + holdF);
  if (q < rOut) return { clip: ev.clip, frame: H - q - 1, phase: 'revout', event: ev };
  const L = loadAtlas().clips[`${loop}_y+25`]?.frames ?? 48;
  const z = q - rOut;
  return { clip: loop, frame: 1 + (z % L), phase: 'loop', event: ev };
}

/** the previous event's clip/frame at the moment event k starts (never in its own reverse-in: dt ≥ MIN_GAP) */
function prevStateAt(sc: Schedule, k: number, entry: { clip: string; frame: number }): { clip: string; frame: number } {
  if (k === 0) return entry;
  const p = sc.events[k - 1];
  const st = evState(p, sc.events[k].t - p.t, { clip: sc.loop, frame: 1 }, sc.loop);
  return { clip: st.clip, frame: st.frame };
}

/** state of beat i at local time t (ms since the beat start) */
export function presenterState(tl: Timeline, i: number, t: number, entry: { clip: string; frame: number }): PresenterState {
  const sc = scheduleFor(tl, i);
  let k = -1;
  for (let j = 0; j < sc.events.length; j++) if (t >= sc.events[j].t) k = j;
  if (k < 0) {
    // before the first event: back-play the incoming pose into the loop
    const rIn = Math.min(REV_FRAMES, Math.max(0, entry.frame - 1));
    const n = Math.floor((t * FPS) / 1000);
    if (n >= 0 && n < rIn) return { clip: entry.clip, frame: entry.frame - n, phase: 'rev', event: null };
    const L = loadAtlas().clips[`${sc.loop}_y+25`]?.frames ?? 48;
    const z = Math.max(0, n - rIn);
    return { clip: sc.loop, frame: 1 + (z % L), phase: 'loop', event: null };
  }
  const ev = sc.events[k];
  return evState(ev, t - ev.t, prevStateAt(sc, k, entry), sc.loop);
}

const ENTRIES = new Map<number, { clip: string; frame: number }>();

/** the state at the END of beat i (what the next beat inherits) — cached per beat */
export function entryState(tl: Timeline, i: number): { clip: string; frame: number } {
  if (i < 0) {
    const sc0 = scheduleFor(tl, 0);
    return { clip: sc0.loop, frame: 1 };
  }
  const hit = ENTRIES.get(i);
  if (hit) return hit;
  const st = presenterState(tl, i, tl.beats[i].endMs - tl.beats[i].startMs - 1, entryState(tl, i - 1));
  const out = { clip: st.clip, frame: st.frame };
  ENTRIES.set(i, out);
  return out;
}

/** 0..1 — the presenter fades where it leaves/enters the frame */
export function presenterAlpha(tl: Timeline, i: number, t: number, mode: PresenterMode): number {
  if (mode !== 'lane') return 0;
  const beat = tl.beats[i];
  const prevMode = i > 0 ? presenterMode(tl.beats[i - 1].beat.scene.type) : 'lane';
  const nextMode = i < tl.beats.length - 1 ? presenterMode(tl.beats[i + 1].beat.scene.type) : 'lane';
  let a = 1;
  if (prevMode !== 'lane' && t < 420) a = Math.min(a, Math.max(0, t / 420));
  const left = beat.endMs - beat.startMs - t;
  if (nextMode !== 'lane' && left < 420) a = Math.min(a, Math.max(0, left / 420));
  return a;
}

export function isOneShot(clip: string): boolean { return ONE_SHOT.has(clip) || clip === 'think' || clip === 'brace'; }

// ── pointing calibration ─────────────────────────────────────────────────────
const POINT_DEFS = ['point_m30', 'point_m20', 'point_m10', 'point_0', 'point_p10', 'point_p20', 'point_p30'];
let ANGLES: { clip: string; deg: number }[] | null = null;

/** measured pointing angle of every point clip (from the atlas tip/shoulder metadata) */
export function pointAngles(): { clip: string; deg: number }[] {
  if (ANGLES) return ANGLES;
  const a = loadAtlas();
  ANGLES = POINT_DEFS.filter((c) => a.clips[`${c}_y+25`]).map((c) => {
    const m = a.clips[`${c}_y+25`];
    const deg = (Math.atan2(m.shoulder![1] - m.tip![1], m.tip![0] - m.shoulder![0]) * 180) / Math.PI;
    return { clip: c, deg };
  });
  return ANGLES!;
}

/** the clip whose finger best aims from the shoulder at a screen-space target */
export function pointClipFor(shoulder: { x: number; y: number }, target: { x: number; y: number }): string {
  const deg = (Math.atan2(shoulder.y - target.y, Math.max(40, target.x - shoulder.x)) * 180) / Math.PI;
  const tbl = pointAngles();
  let best = tbl[0], d = 1e9;
  for (const r of tbl) { const dd = Math.abs(r.deg - deg); if (dd < d) { d = dd; best = r; } }
  return best.clip;
}

/** every distinct visual event on a beat (gestures) — used by the motion QA log */
export function beatEvents(tl: Timeline, i: number): Event[] { return scheduleFor(tl, i).events; }
export type { TimelineBeat };
