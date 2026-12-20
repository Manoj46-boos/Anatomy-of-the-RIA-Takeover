/**
 * THE FINE PRINT — the scene registry (cycle-free module).
 * Scene modules import registerScene from here; the director imports
 * getScene from here. No circular initialization.
 */

import type { TimelineBeat } from './timeline.ts';
import type { ChapterSpec } from '../script/script-data.ts';

export interface SceneCtx {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  /** ms since this beat started */
  t: number;
  /** ms since this scene GROUP started (entrances fire here) */
  gT: number;
  /** the group's duration */
  gDur: number;
  /** current beat */
  beat: TimelineBeat;
  /** merged scene props: group-first beat's props, overridden by the current beat's */
  s: Record<string, unknown>;
  chapter: ChapterSpec;
  chapterIdx: number;
  /** voice sync (beat-local ms) */
  speaking: boolean;
  wordTimes: number[];
  words: string[];
}

export type SceneDrawer = (g: SceneCtx) => void;

const REGISTRY = new Map<string, SceneDrawer>();

export function registerScene(type: string, fn: SceneDrawer): void {
  REGISTRY.set(type, fn);
}

export function getScene(type: string): SceneDrawer {
  const fn = REGISTRY.get(type);
  if (!fn) throw new Error(`unknown scene type: ${type}`);
  return fn;
}

export function hasScene(type: string): boolean {
  return REGISTRY.has(type);
}

export function sceneTypes(): string[] {
  return [...REGISTRY.keys()];
}
