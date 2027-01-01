/**
 * THE FINE PRINT — layout contract.
 * One place for the safe area, the presenter lane (the column the 3D figure
 * owns — no scene text may enter it) and the per-scene focus point the
 * presenter points at. The QA tool (tools/qa-layout.mjs) measures against
 * these same numbers.
 */

/** everything a scene draws must sit inside this box (chrome + captions own the rest) */
export const SAFE = { x0: 64, x1: 1856, y0: 104, y1: 870 } as const;

/**
 * The presenter's reserved column (screen px): the figure stands here on every scene.
 * When the presenter is on, the director shifts the content right by PRESENTER_SHIFT and
 * scales it by CONTENT_SCALE about its own centre, so a panel spanning the standard
 * evidence width (design x 340…1580) lands at screen x ≥ 573 — clear of the lane.
 */
export const LANE = { x0: 56, x1: 560, cx: 300, feetY: 866, height: 500 } as const;
export const PRESENTER_SHIFT = 190;
export const CONTENT_SCALE = 0.93;
/** widest title/kicker line in design px when the presenter is on */
export const TITLE_MAX_W = 1300;

/** per-frame layout state (set by the director, read by the scene kit, sourceTag & the QA tool) */
export const state = {
  shift: 0,
  scale: 1,
  presenter: false,
  lane: null as null | { x0: number; x1: number; y0: number; y1: number },
  /** design-space content box (x) the scenes should stay inside when the presenter is on */
  box: { x0: 340, x1: 1580 },
  /** source tags are collected here by sourceTag() and drawn by the director in screen space */
  sources: [] as string[],
  /** the camera move kinds active this frame (QA log) */
  camKinds: [] as string[],
  /** who is drawing right now: scene | chrome | sources | captions | card (read by the layout QA) */
  zone: 'scene' as 'scene' | 'chrome' | 'sources' | 'captions' | 'card',
  /** when true, fillText / panel() / chip() / rr() record their boxes (QA + leader routing) */
  record: false,
  /** text boxes (filled by core/textbox.ts) */
  boxes: [] as import('./textbox.ts').TextBox[],
  /** panels and chips — text containers, checked by the text-in-panel QA */
  rects: [] as { x0: number; y0: number; x1: number; y1: number }[],
  /** every rounded shape (bars, chips, slabs) — element bounds for the focus brackets */
  shapes: [] as { x0: number; y0: number; x1: number; y1: number }[],
};

/** record a rounded shape's bounds (bars, chips, slabs) for the focus brackets */
export function recordShape(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  if (!state.record || w <= 0 || h <= 0) return;
  const m = ctx.getTransform();
  const a = m.a ?? m.m11, b = m.b ?? m.m12, c = m.c ?? m.m21, d = m.d ?? m.m22, e = m.e ?? m.m41, f = m.f ?? m.m42;
  const pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([px, py]) => [a * px + c * py + e, b * px + d * py + f]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  state.shapes.push({ x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) });
}

/** record a design-space rect in screen coordinates (QA only) */
export function recordRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  if (!state.record) return;
  const m = ctx.getTransform();
  const a = m.a ?? m.m11, b = m.b ?? m.m12, c = m.c ?? m.m21, d = m.d ?? m.m22, e = m.e ?? m.m41, f = m.f ?? m.m42;
  const pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([px, py]) => [a * px + c * py + e, b * px + d * py + f]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  state.rects.push({ x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) });
}

/**
 * default focus (the key number / chart) per scene type, in un-shifted design px:
 * [x, y, halfWidth, halfHeight] — the box the focus brackets draw around (the corners sit
 * OUTSIDE the element's text, so a bracket never crosses a glyph).
 */
const FOCUS: Record<string, [number, number, number, number]> = {
  letterCold: [960, 400, 470, 290], statutePlate: [960, 365, 570, 160], epigram: [960, 470, 500, 120], denominators: [960, 500, 640, 110],
  balcony: [960, 502, 540, 22],   // the railing itself
  letterReturn: [1180, 300, 300, 230], endCard: [960, 500, 300, 200],
  scaleNumbers: [600, 420, 340, 220], capStack: [900, 640, 270, 140], feePipe: [1150, 560, 200, 120], considerationBars: [900, 450, 400, 90],
  multipleRamp: [1250, 440, 340, 210], rolloverCard: [960, 400, 470, 210], earnoutMeters: [600, 490, 200, 200], growthPremium: [700, 430, 250, 170],
  hostFrame: [1320, 400, 340, 85],
  cvFlow: [1250, 515, 210, 130], cvStats: [700, 565, 340, 60], guardrailTimeline: [960, 470, 420, 60],   // the dates and the stops
  retentionGauge: [780, 560, 210, 180],
  attritionBars: [600, 380, 340, 70], custodyPipes: [960, 470, 210, 150], doorModels: [960, 450, 190, 210], shelfBundling: [960, 310, 150, 70],
  feeConflict: [960, 450, 570, 130], steelman: [960, 450, 570, 70], synergyGauge: [1250, 380, 340, 70],
  fundClock: [1274, 470, 300, 50], caseFile: [1000, 450, 510, 220], clockHowTo: [960, 500, 480, 200],
  kitchenTable: [960, 500, 300, 200],
};

export interface Focus { x: number; y: number; hx: number; hy: number }

export function focusFor(type: string, s: Record<string, unknown>): Focus {
  if (type === 'ownershipClock') {
    const trig = Math.max(1, Number(s.trigger ?? 1));
    return { x: 340 + 120 + (Math.min(4, trig) - 1) * (1000 / 3), y: 396, hx: 120, hy: 44 };
  }
  if (type === 'denominators' && String(s.stage ?? 'claim') !== 'claim' && String(s.stage ?? 'claim') !== 'three') {
    // the tally stage ("honest"): the narrated element is the 7-of-10 tally (drawTallyTen at x 630…1050,
    // y 556…708) with its label at y 702…730 — not the "If someone quotes you one number…" statement above it
    return { x: 836, y: 625, hx: 230, hy: 85 };
  }
  const f = FOCUS[type] ?? [960, 460, 150, 84];
  return { x: f[0], y: f[1], hx: f[2], hy: f[3] };
}

/** the focus in frame coordinates (content is shifted/scaled when the presenter is on) */
export function focusInFrame(type: string, s: Record<string, unknown>): { x: number; y: number } {
  const f = focusFor(type, s);
  const c = 960 + state.shift;
  return { x: c + (f.x - 960) * state.scale, y: 540 + (f.y - 540) * state.scale };
}
