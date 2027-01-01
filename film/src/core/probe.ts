/**
 * THE FINE PRINT — the layout probe.
 * Draws a beat's scene once (at its end state, with the recorder on) and keeps
 * every text box and shape the scene will draw, in design coordinates. The
 * director uses them to route the presenter's leader line around words and to
 * size the focus brackets from the element's real bounds. Cached per beat.
 */
import { createCanvas } from 'canvas';
import { state, PRESENTER_SHIFT, CONTENT_SCALE } from './layout.ts';
import { installTextRecorder, type TextBox } from './textbox.ts';
import { getScene } from './scenes.ts';
import { loadFonts } from './palette.ts';
import type { Timeline } from './timeline.ts';

export interface Rect { x0: number; y0: number; x1: number; y1: number }
export interface BeatBoxes { texts: TextBox[]; shapes: Rect[]; rects: Rect[] }

let ctx: CanvasRenderingContext2D | null = null;
const CACHE = new Map<number, BeatBoxes>();

installTextRecorder();

export function beatBoxes(tl: Timeline, i: number): BeatBoxes {
  const hit = CACHE.get(i);
  if (hit) return hit;
  const beat = tl.beats[i];
  if (!ctx) {
    loadFonts();
    ctx = createCanvas(1920, 1080).getContext('2d') as unknown as CanvasRenderingContext2D;
  }
  // the scene draws in design coordinates (no camera), in presenter mode (same title widths).
  // The frame being drawn keeps its own recorder buffers: swap them out and put them back.
  const keep = { record: state.record, boxes: state.boxes, rects: state.rects, shapes: state.shapes, zone: state.zone, presenter: state.presenter, shift: state.shift, scale: state.scale, sources: state.sources };
  state.record = true; state.boxes = []; state.rects = []; state.shapes = []; state.sources = [];
  state.zone = 'scene'; state.presenter = true; state.shift = PRESENTER_SHIFT; state.scale = CONTENT_SCALE;
  try {
    getScene(beat.beat.scene.type)({
      ctx, W: 1920, H: 1080,
      t: beat.endMs - beat.startMs - 1,
      gT: 1e6, gDur: beat.endMs - beat.startMs,
      beat,
      s: { ...beat.beat.scene },
      chapter: beat.chapterSpec,
      chapterIdx: beat.chapter,
      speaking: false,
      wordTimes: [],
      words: [],
    } as never);
  } catch {
    /* the QA run reports scene errors; the probe just carries on with what was recorded */
  }
  const out: BeatBoxes = { texts: state.boxes.slice(), shapes: state.shapes.slice(), rects: state.rects.slice() };
  Object.assign(state, keep);
  (state as unknown as { boxes: typeof keep.boxes }).boxes = keep.boxes;
  (state as unknown as { rects: typeof keep.rects }).rects = keep.rects;
  (state as unknown as { shapes: typeof keep.shapes }).shapes = keep.shapes;
  (state as unknown as { sources: typeof keep.sources }).sources = keep.sources;
  CACHE.set(i, out);
  return out;
}
