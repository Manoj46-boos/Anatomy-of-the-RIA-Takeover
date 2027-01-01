/**
 * THE FINE PRINT — the 3D presenter.
 * The signature character is a rigged Blender figure (blender/character_atlas.py)
 * pre-rendered with Cycles into RGBA sprite clips; this module draws those
 * frames so every scene has a lit, shaded 3D figure at 2D render speed.
 *
 * Clip grammar (24 fps):
 *   loops     idle · talk · brace · think · hold · seated     — play forever
 *   one-shots present · point_m15/0/p15 · shrug · react        — play once, hold the last frame,
 *                                                               play in reverse before the next clip
 */
import fs from 'node:fs';
import path from 'node:path';
import { Image } from 'canvas';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export function atlasDir(): string {
  return process.env.FILM_ATLAS || path.resolve(HERE, '../../build/figure3d');
}

export interface ClipMeta { dir: string; frames: number; loop: boolean; yaw: number; w: number; h: number; feetY: number; tip: [number, number] | null; shoulder: [number, number] | null; hold: number; hand?: [number, number][] }
export interface Atlas { fps: number; heightM: number; figureM: number; clips: Record<string, ClipMeta> }

let META: Atlas | null = null;
const CACHE = new Map<string, Image[]>();

export function loadAtlas(): Atlas {
  if (META) return META;
  const dir = atlasDir();
  const mp = path.join(dir, 'meta.json');
  if (!fs.existsSync(mp)) {
    throw new Error(`3D presenter atlas missing at ${dir}.\n  Build it once (≈25 min on a laptop, free tools only):\n    cd film && blender -b --python blender/character_atlas.py -- --out build/figure3d --samples 4\n  (or: npm run atlas)`);
  }
  META = JSON.parse(fs.readFileSync(mp, 'utf8')) as Atlas;
  return META;
}

export function clipName(clip: string, yaw: number): string {
  const a = loadAtlas();
  const exact = yaw === 0 ? clip : `${clip}_y${yaw > 0 ? '+' : ''}${yaw}`;
  if (a.clips[exact]) return exact;
  // fall back to the nearest available yaw for that clip
  const cands = Object.keys(a.clips).filter((k) => k === clip || k.startsWith(clip + '_y'));
  if (!cands.length) throw new Error(`clip ${clip} not in atlas`);
  cands.sort((p, q) => Math.abs(a.clips[p].yaw - yaw) - Math.abs(a.clips[q].yaw - yaw));
  return cands[0];
}

function frames(dir: string): Image[] {
  let arr = CACHE.get(dir);
  if (arr) return arr;
  arr = [];
  for (let f = 1; f <= 400; f++) {
    const p = path.join(atlasDir(), dir, `f_${String(f).padStart(4, '0')}.png`);
    if (!fs.existsSync(p)) break;
    const img = new Image();
    img.src = fs.readFileSync(p);
    arr.push(img);
  }
  if (!arr.length) throw new Error(`no frames in ${path.join(atlasDir(), dir)}`);
  CACHE.set(dir, arr);
  return arr;
}

export const ONE_SHOT = new Set(['present', 'point_m15', 'point_0', 'point_p15', 'shrug', 'react']);

/** pick the point clip whose finger elevation best aims at the target */
export function pointClipFor(shoulderY: number, targetY: number, targetX: number, shoulderX: number): string {
  const dz = (shoulderY - targetY) / 279;          // px → metres at the presenter's on-screen scale (480 px ≈ 1.72 m)
  const dx = Math.max(0.3, (targetX - shoulderX) / 279);
  const deg = (Math.atan2(dz, dx) * 180) / Math.PI;
  return deg > 8 ? 'point_p15' : deg < -8 ? 'point_m15' : 'point_0';
}

export interface PresenterDraw {
  clip: string; yaw: number; frame: number;        // frame 1-based
  x: number; feetY: number; height: number;        // feet anchor + on-screen figure height (px)
  flip?: boolean; alpha?: number;
}

/** draw one presenter frame; returns the figure's bounding box in frame coords */
export function drawPresenter(ctx: CanvasRenderingContext2D, d: PresenterDraw): { x0: number; x1: number; y0: number; y1: number } {
  const a = loadAtlas();
  const name = clipName(d.clip, d.yaw);
  const meta = a.clips[name];
  const imgs = frames(meta.dir);
  const img = imgs[Math.min(imgs.length - 1, Math.max(0, d.frame - 1))];
  const k = d.height / (a.figureM * (meta.h / a.heightM));   // sprite px → screen px
  const w = meta.w * k, h = meta.h * k;
  const dx = d.x - w / 2, dy = d.feetY - meta.feetY * k;
  // contact shadow — the figure stands ON the desk line
  ctx.save();
  const sg = ctx.createRadialGradient(d.x, d.feetY + 3, 4, d.x, d.feetY + 3, w * 0.42);
  sg.addColorStop(0, 'rgba(36,29,18,0.34)');
  sg.addColorStop(1, 'rgba(36,29,18,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.ellipse(d.x, d.feetY + 3, w * 0.42, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = d.alpha ?? 1;
  if (d.flip) {
    ctx.translate(d.x, 0);
    ctx.scale(-1, 1);
    ctx.translate(-d.x, 0);
  }
  ctx.drawImage(img as unknown as CanvasImageSource, dx, dy, w, h);
  ctx.restore();
  return { x0: dx, x1: dx + w, y0: dy, y1: d.feetY };
}

/** the left wrist in frame coords on a given frame (the held letter rides on it) */
export function handPosition(d: PresenterDraw & { clip: string }): { x: number; y: number } | null {
  const a = loadAtlas();
  const meta = a.clips[clipName(d.clip, d.yaw)];
  const h = meta.hand?.[Math.min(meta.hand.length - 1, Math.max(0, d.frame - 1))];
  if (!h) return null;
  const k = d.height / (a.figureM * (meta.h / a.heightM));
  const left = d.x - (meta.w * k) / 2;
  return { x: left + h[0] * k, y: d.feetY - meta.feetY * k + h[1] * k };
}

/** finger tip in frame coords for a point clip at its final frame */
export function tipPosition(d: Omit<PresenterDraw, 'clip' | 'frame'> & { clip: string }): { x: number; y: number } | null {
  const a = loadAtlas();
  const meta = a.clips[clipName(d.clip, d.yaw)];
  if (!meta.tip) return null;
  const k = d.height / (a.figureM * (meta.h / a.heightM));
  const tx = meta.tip[0] * k, ty = meta.tip[1] * k;
  const left = d.x - (meta.w * k) / 2;
  return { x: d.flip ? d.x + (d.x - (left + tx)) : left + tx, y: d.feetY - meta.feetY * k + ty };
}

export type { Atlas as AtlasMeta };
