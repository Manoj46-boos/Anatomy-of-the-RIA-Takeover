/**
 * THE FINE PRINT — text-box recorder.
 * Wraps fillText once so that every text box the engine draws (in current
 * coordinates) can be recorded: the layout QA measures them, and the director
 * uses them to route the presenter's leader line around words and to size
 * the focus brackets from the element's real bounds.
 */
import { CanvasRenderingContext2D } from 'canvas';
import { state } from './layout.ts';

export interface TextBox { text: string; zone: typeof state.zone; size: number; x0: number; y0: number; x1: number; y1: number }

let installed = false;
export function installTextRecorder(): void {
  if (installed) return;
  installed = true;
  const proto = CanvasRenderingContext2D.prototype as unknown as { fillText: (this: CanvasRenderingContext2D, text: string | number, x: number, y: number, maxWidth?: number) => void; __patched?: boolean };
  const orig = proto.fillText;
  proto.fillText = function patchedFillText(this: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth?: number) {
    if (state.record && String(text).trim() && this.globalAlpha >= 0.35) {
      const fm = /(\d+(?:\.\d+)?)px/.exec(String(this.font));
      const size = fm ? parseFloat(fm[1]) : 16;
      const m = this.measureText(String(text));
      const w = maxWidth ? Math.min(m.width, maxWidth) : m.width;
      const asc = Number.isFinite(m.actualBoundingBoxAscent) ? m.actualBoundingBoxAscent : size * 0.82;
      const desc = Number.isFinite(m.actualBoundingBoxDescent) ? m.actualBoundingBoxDescent : size * 0.22;
      const align = this.textAlign || 'left';
      const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      const t = this.getTransform();
      const a = t.a ?? t.m11, b = t.b ?? t.m12, c = t.c ?? t.m21, d = t.d ?? t.m22, e = t.e ?? t.m41, f = t.f ?? t.m42;
      const pts = [[x0, y - asc], [x0 + w, y - asc], [x0, y + desc], [x0 + w, y + desc]]
        .map(([px, py]) => [a * px + c * py + e, b * px + d * py + f]);
      state.boxes.push({
        text: String(text), zone: state.zone, size,
        x0: Math.min(...pts.map((p) => p[0])), y0: Math.min(...pts.map((p) => p[1])),
        x1: Math.max(...pts.map((p) => p[0])), y1: Math.max(...pts.map((p) => p[1])),
      });
    }
    return orig.call(this, text, x, y, maxWidth);
  };
}
