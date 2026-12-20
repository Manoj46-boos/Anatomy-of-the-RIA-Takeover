/**
 * THE FINE PRINT — the timeline. Turns the script + the TTS manifest
 * into a frame-accurate edit: beats, sentence segments with word
 * timings, chapter cards, caption lines, VO intervals, cut times and
 * the dramatic-silence windows (dropOut beats duck the bed).
 */

import { SCRIPT, type ChapterSpec, type BeatSpec } from '../script/script-data.ts';
import type { CaptionLine } from './captions.ts';

export interface SentenceSeg {
  lineId: string;
  startMs: number;
  audioDurMs: number;
  words: { t: number; d: number; w: string }[];
  text: string;
}

export interface TimelineBeat {
  chapter: number;
  chapterSpec: ChapterSpec;
  beatIndex: number;
  beat: BeatSpec;
  startMs: number;
  endMs: number;
  sentences: SentenceSeg[];
  speakStartMs: number;
  speakEndMs: number;
  sceneKey: string;
}

export interface ChapterCardT { startMs: number; endMs: number; chapter: number }

export interface Timeline {
  durationMs: number;
  fps: number;
  totalFrames: number;
  beats: TimelineBeat[];
  chapterCards: ChapterCardT[];
  chapters: { index: number; id: string; title: string; numeral: string; startMs: number; endMs: number; mood: string; tone: string; noCard: boolean }[];
  captionLines: CaptionLine[];
  voIntervals: { start: number; end: number }[];
  cutTimes: number[];
  silenceWindows: { start: number; end: number }[];
  chapterStarts: number[];
}

export interface ManifestLine { durationMs: number; words: { t: number; d: number; w: string }[] }
export interface AudioManifest { lines: Record<string, ManifestLine> }

/** punctuation-aware pause after a sentence (ms) — narrators breathe */
export function gapAfter(sentence: string): number {
  const s = sentence.replace(/[""'\u201d\u2019]+$/u, '').trim();
  let gap = 110;
  if (/[.!?]/.test(s.slice(-2))) gap += 260;
  else if (/[,;:\u2014\u2013]/.test(s.slice(-2))) gap += 90;
  if (/[.!?]$/.test(s) && /\b(asset|refinancing|headline|deadline|clock|paid|answer|structure|feeling|know)\b/i.test(s)) {
    gap += 240;
  }
  return gap;
}

const BEAT_LEAD_IN = 90;
const CHAPTER_CARD_DUR = 2300;
const END_HOLD = 300;

export function buildTimeline(manifest: AudioManifest, fps: number): Timeline {
  const beats: TimelineBeat[] = [];
  const chapterCards: ChapterCardT[] = [];
  const captionLines: CaptionLine[] = [];
  const voIntervals: Array<{ start: number; end: number }> = [];

  let now = 0;
  SCRIPT.forEach((chapter: ChapterSpec, ci: number) => {
    const chapterStart = now;
    if (ci > 0 && !chapter.noCard) {
      chapterCards.push({ startMs: now, endMs: now + CHAPTER_CARD_DUR, chapter: ci });
      now += CHAPTER_CARD_DUR;
    }
    chapter.beats.forEach((beat: BeatSpec, bi: number) => {
      const sentences: SentenceSeg[] = [];
      const chunks = beat.vo.split(/\n/).map((s) => s.trim()).filter(Boolean);
      const prefix = `${ci}-${bi}-`;
      let local = BEAT_LEAD_IN;
      let lastGap = 110;
      let k = 0;
      while (manifest.lines[`${prefix}${k}`]) {
        const entry = manifest.lines[`${prefix}${k}`];
        sentences.push({
          lineId: `${prefix}${k}`,
          startMs: now + local,
          audioDurMs: entry.durationMs,
          words: entry.words.map((w) => ({ t: now + local + w.t, d: w.d, w: w.w })),
          text: chunks[k] ?? '',
        });
        const gap = chunks[k] !== undefined ? gapAfter(chunks[k]) : 110;
        lastGap = gap;
        local += entry.durationMs + gap;
        k++;
      }
      const speakDur = Math.max(0, local - BEAT_LEAD_IN - lastGap);
      const beatDur = BEAT_LEAD_IN + speakDur + (beat.pauseAfter ?? 350) + END_HOLD;
      beats.push({
        chapter: ci,
        chapterSpec: chapter,
        beatIndex: bi,
        beat,
        startMs: now,
        endMs: now + beatDur,
        sentences,
        speakStartMs: BEAT_LEAD_IN,
        speakEndMs: BEAT_LEAD_IN + speakDur,
        sceneKey: beat.scene.sceneKey,
      });
      if (sentences.length) {
        voIntervals.push({ start: now + BEAT_LEAD_IN, end: now + BEAT_LEAD_IN + speakDur });
        for (const s of sentences) {
          if (s.words.length) {
            captionLines.push({ start: s.startMs, end: s.startMs + s.audioDurMs, words: s.words });
          }
        }
      }
      now += beatDur;
    });
    void chapterStart;
  });

  const chapters = SCRIPT.map((c, ci) => {
    const cb = beats.filter((b) => b.chapter === ci);
    return {
      index: ci, id: c.id, title: c.title, numeral: c.numeral,
      startMs: cb[0]?.startMs ?? 0,
      endMs: cb[cb.length - 1]?.endMs ?? 0,
      mood: c.mood, tone: c.tone, noCard: !!c.noCard,
    };
  });

  const durationMs = Math.ceil(now + 500);
  const cutTimes: number[] = [];
  for (let i = 0; i < beats.length; i++) {
    const prevKey = i > 0 ? beats[i - 1].beat.scene.sceneKey : null;
    if (beats[i].beat.scene.sceneKey !== prevKey && beats[i].startMs > 0) {
      cutTimes.push(beats[i].startMs);
    }
  }
  const silenceWindows: Array<{ start: number; end: number }> = [];
  for (const b of beats) {
    if (b.beat.dropOut) {
      const dur = Math.min(1400, Math.max(400, (b.speakEndMs - b.speakStartMs) * 0.35));
      const payoffStart = b.startMs + b.speakStartMs;
      silenceWindows.push({ start: Math.max(0, payoffStart - dur), end: payoffStart });
    }
  }

  return {
    durationMs,
    fps,
    totalFrames: Math.ceil((durationMs / 1000) * fps),
    beats,
    chapterCards,
    chapters,
    captionLines,
    voIntervals,
    cutTimes,
    silenceWindows,
    chapterStarts: chapters.filter((c) => !c.noCard).map((c) => c.startMs),
  };
}

/** binary search: the beat covering t */
export function beatAt(tl: Timeline, tMs: number): TimelineBeat | null {
  const bs = tl.beats;
  let lo = 0, hi = bs.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const b = bs[mid];
    if (tMs < b.startMs) hi = mid - 1;
    else if (tMs >= b.endMs) lo = mid + 1;
    else return b;
  }
  return bs[Math.min(bs.length - 1, Math.max(0, lo))];
}

/** scene-group index for camera seeds (consecutive beats sharing sceneKey) */
export function groupIndexOf(tl: Timeline, beatIdx: number): number {
  let g = 0;
  for (let i = 1; i <= beatIdx; i++) {
    if (tl.beats[i].beat.scene.sceneKey !== tl.beats[i - 1].beat.scene.sceneKey) g++;
  }
  return g;
}

export function youtubeChapters(tl: Timeline): string {
  return tl.chapters
    .filter((c) => !c.noCard)
    .map((c) => {
      const s = Math.floor(c.startMs / 1000);
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} ${c.title.replace(/[""]/g, '"')}`;
    })
    .join('\n');
}
