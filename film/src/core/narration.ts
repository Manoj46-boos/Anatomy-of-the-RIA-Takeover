/**
 * THE FINE PRINT — narration-driven pointing target.
 * The scene focus is fixed per scene type, so in stat-list scenes the bracket could stay on one item
 * while the narration moved on to another. For every POINT gesture this module asks what the
 * narration names around the gesture and, when the answer is unambiguous and lies OUTSIDE the event's
 * current target, brackets that element instead.
 *
 * The scoring is pure — a function of (beat words, absolute time T, the beat's probe boxes), no canvas,
 * no state — so it can be unit-tested; resolveTarget() is the director's per-event entry point (cached).
 *
 *   · spoken items: the words in [T − 1500 ms, T + LOOK_AHEAD ms], lower-cased, punctuation split;
 *     numbers are read from digit tokens and from number words ("sixty-eight" → 68,
 *     "six hundred thousand" → 600000). A word spoken from 300 ms before the gesture onward counts
 *     in full (it is said while the bracket is seen); earlier words count half (context).
 *   · elements: the scene's text boxes merged by proximity (within 14 px, iteratively); a figure and the
 *     caption line directly under it are one stat ("91%" + "of advisors call …"); a panel, row or card
 *     (rect / shape) that contains a text joins its element and carries its lines with it.
 *   · score: a spoken number that the element shows as a number ("1.4%" / "1.4 percent" → 1.4,
 *     "$600K" ↔ "six hundred thousand", "30–40%" ↔ "thirty") = 3; a spoken word of ≥ 3 letters = 2 on an
 *     exact match, 1 on a common 5-letter prefix ("trust" / "trusted"); "percent" = 2 on a "%" in the
 *     element, "dollars" = 2 on a "$". Stop-words are ignored.
 *   · an element wins when its score is ≥ 3 and ≥ 2 above the runner-up's; a winner that already lies
 *     inside the current target changes nothing (the bracket only ever moves to something the
 *     narration names outside it); the scene's kicker / headline band is never a narration target
 *     unless the current target is already there; on words alone (no number) the winner must be one
 *     of several like-sized elements on the page — a list row, a gauge, a panel — or a lone panel / row / card
 *     carrying at least two distinct words the narration says exactly ("board" + "leverage"); a lone standfirst
 *     or takeaway line that echoes the narration is never a target.
 *   · digit tie-break: when the leading candidates tie (within 1 point), the one that shows a narrated
 *     number the others do not wins and they drop out of the ranking — for "three to four-and-a-half
 *     million dollars" (3, 4.5, 1000000), "+ $3–4.5M EV" (3, 4.5) over "$3M EBITDA" (3) and the
 *     "+1.0–1.5×" card (1 ↔ million), all within 1 point; when both or neither show it, nothing changes.
 *     The numbers are read as the scorer reads them, plus "and a half" after a number ("four-and-a-half"
 *     → 4.5; the scorer alone sees 4 and the word "half").
 *   · figure over prose: an element is a FIGURE when it carries a panel / shape / rect or shows a
 *     numeral (a digit, %, $, ×) — a stat, a gauge, a card, a row — and PROSE otherwise (words only).
 *     The voice-over restates the scene's takeaway, standfirst or legend lines almost verbatim, so such
 *     a line outscores the figure it describes on words alone; prose therefore wins only when no
 *     figure scores ≥ 3 (or it outscores the best figure by ≥ 4), and a verdict / takeaway line — a
 *     centred prose line in the bottom band, a big centred standfirst, or a centred closing line below
 *     every figure — is never a target while the scene has a figure at all. A lone caption / legend line
 *     that does win takes the figure elements beside it in its row into the bracket.
 */
import type { Timeline, TimelineBeat } from './timeline.ts';
import type { Focus } from './layout.ts';
import type { TextBox } from './textbox.ts';
import { beatBoxes, type BeatBoxes, type Rect } from './probe.ts';

export const LOOK_BACK = 1500;      // ms of narration before the gesture that still counts (half weight)
export const LOOK_AHEAD = 2800;     // ms after the gesture: the phrase said while the bracket is held (the
                                   // reach takes ~540 ms and the hold 1000 ms; "Growth earnouts can run
                                   // three years" names its gauge 2.3 s after the gesture starts)
export const FULL_FROM = -300;      // words spoken from 300 ms before the gesture count in full
export const MERGE_PX = 14;         // text boxes this close belong to one element
export const MIN_SCORE = 3;         // a winner's score
export const MIN_MARGIN = 2;        // …and its lead over the runner-up
const TIE_SCORE = 1;                // …unless the leading candidates tie within this and the digit tie-break separates them
const TWO_WORDS = 2;                // exact words of a lone panel's / row's / card's label the narration must say for a word-only match to reach it
const PROSE_MARGIN = 4;            // …and a prose element's lead over the best figure when both reach MIN_SCORE
const CAPTION_UNDER_PX = 30;       // a caption line this far below a figure belongs to it
const MIN_WORD = 3;                // spoken words shorter than this are ignored ("old fund", "tax", "new vehicle" need three letters)
const FIGURE_RE = /^[≈~+]?\$?\d[\d.,%\s]*([–-]\d[\d.,%\s]*)?%?\s*(bps|[kmb])?$/i;   // 91%, $600K, 30–40%, 200–300bps, ≈20%
const TITLE_BAND_Y = 262;           // design px: the kicker + headline band (and a badge line under the headline) above the content
const PANEL_MAX_SHARE = 1 / 3;      // a panel larger than this share of the content box is the background
const VERDICT_Y = 680;              // design px: a centred prose line starting below this is the scene's verdict / takeaway
const BIG_LINE = 40;                // design px: centred prose set at this size or larger is a standfirst, not a figure label
const PAGE_CX = 960;                // design px: the content axis — verdict, standfirst and closing lines are centred on it
const CENTRED_PX = 40;              // …within this
const CAPTION_WORDS = 4;            // a lone text with at least this many words is a caption / legend line, not a figure's own label
const ROW_GAP = 200;                // design px: figure elements this close beside a caption line, in its row, are what it describes

const STOP = new Set(('the a an of to and in is that it you your this on for with are was be by as at or not no but if they their its has have had one s t '
  + 'isn aren wasn weren don doesn didn won can couldn shouldn wouldn ll ve re').split(' '));   // + contraction stems ("isn't" → isn, t)
const UNIT: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TEN: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const SCALE: Record<string, number> = { hundred: 100, thousand: 1e3, million: 1e6, billion: 1e9 };
const NUM_WORD = (w: string): number | null => (w in UNIT ? UNIT[w] : w in TEN ? TEN[w] : w in SCALE ? SCALE[w] : null);
const NUM_RE = /^\d+(?:\.\d+)?$/;

/** lower-case word / number tokens: decimal numbers stay whole, apostrophes and hyphens split ("fund's" → fund, s) */
export function tokenize(text: string): string[] {
  return text.toLowerCase().replace(/&amp;/g, '&').replace(/(\d),(?=\d{3}\b)/g, '$1').match(/\d+(?:\.\d+)?|[a-z]+/g) ?? [];
}

/** the numbers named by a sequence of number words / digits, in order ("sixty-eight percent" → [68]) */
export function spokenNumbers(tokens: string[]): number[] {
  const out: number[] = [];
  let total = 0, cur = 0, run = 0;
  const flush = (): void => { if (run) out.push(total + cur); total = 0; cur = 0; run = 0; };
  tokens.forEach((tk, i) => {
    if (NUM_RE.test(tk)) { flush(); out.push(parseFloat(tk)); return; }
    const v = NUM_WORD(tk);
    if (v === null) { flush(); return; }
    // "one" is an article ("one buyer") unless it continues or starts a number ("twenty-one", "one hundred")
    if (tk === 'one' && run === 0 && !(i + 1 < tokens.length && NUM_WORD(tokens[i + 1]) !== null)) { flush(); return; }
    run++;
    if (v >= 100) { cur = (cur || 1) * v; if (v >= 1000) { total += cur; cur = 0; } }
    else cur += v;
  });
  flush();
  return out;
}

/** the numbers an element's label shows, with their unit ("$600K" → 600000, "$1B" → 1e9, "30–40%" → 30, 40) */
export function labelNumbers(label: string): number[] {
  const out: number[] = [];
  const re = /(?<![a-z])(\d+(?:\.\d+)?)(?:\s*(k|m|b)(?![a-z]))?/g;   // "H1-2025" gives 2025 only; "300bps" gives 300
  for (const m of label.toLowerCase().replace(/(\d),(?=\d{3}\b)/g, '$1').matchAll(re)) {
    const v = parseFloat(m[1]);
    out.push(m[2] === 'k' ? v * 1e3 : m[2] === 'm' ? v * 1e6 : m[2] === 'b' ? v * 1e9 : v);
  }
  return out;
}
const sameNumber = (a: number, b: number): boolean => a === b || [1e3, 1e6, 1e9].some((k) => a === b * k || b === a * k);

export interface Spoken { t: number; wt: number; kind: 'num' | 'word' | 'percent' | 'dollar'; num: number; word: string }

/** what the narration says around T (absolute ms): numbers, words ≥ 4 letters, "percent", "dollars" */
export function spokenItems(beat: TimelineBeat, T: number): Spoken[] {
  const words = beat.sentences.flatMap((s) => s.words).filter((w) => w.t >= T - LOOK_BACK && w.t <= T + LOOK_AHEAD).sort((a, b) => a.t - b.t);
  const toks: { tk: string; t: number }[] = words.flatMap((w) => tokenize(w.w).map((tk) => ({ tk, t: w.t })));
  const items: Spoken[] = [];
  let run: { tk: string; t: number }[] = [];
  const flush = (): void => {
    if (run.length) for (const n of spokenNumbers(run.map((r) => r.tk))) items.push({ t: run[0].t, wt: run[0].t >= T + FULL_FROM ? 1 : 0.5, kind: 'num', num: n, word: '' });
    run = [];
  };
  for (const { tk, t } of toks) {
    if (NUM_RE.test(tk) || NUM_WORD(tk) !== null) { run.push({ tk, t }); continue; }
    flush();
    if (STOP.has(tk)) continue;
    const wt = t >= T + FULL_FROM ? 1 : 0.5;
    if (tk === 'percent') items.push({ t, wt, kind: 'percent', num: 0, word: tk });
    else if (tk === 'dollars' || tk === 'dollar') items.push({ t, wt, kind: 'dollar', num: 0, word: tk });
    else if (tk.length >= MIN_WORD) items.push({ t, wt, kind: 'word', num: 0, word: tk });
  }
  flush();
  return items;
}

/** the numbers the narration names around T as the digit tie-break reads them: as spokenItems does, and a number
 *  followed by "and a half" ("four-and-a-half" → 4.5) — the scorer alone sees 4 and the word "half" */
function narratedNumbers(beat: TimelineBeat, T: number): number[] {
  const words = beat.sentences.flatMap((s) => s.words).filter((w) => w.t >= T - LOOK_BACK && w.t <= T + LOOK_AHEAD).sort((a, b) => a.t - b.t);
  const toks = words.flatMap((w) => tokenize(w.w));
  const out: number[] = [];
  let i = 0;
  while (i < toks.length) {
    if (NUM_RE.test(toks[i]) || NUM_WORD(toks[i]) !== null) {
      let j = i;
      while (j < toks.length && (NUM_RE.test(toks[j]) || NUM_WORD(toks[j]) !== null)) j++;
      const before = out.length;
      out.push(...spokenNumbers(toks.slice(i, j)));
      i = j;
      if (out.length > before) {   // "and a half" / "and half" continues the number just read
        if (toks[i] === 'and') i++;
        if (toks[i] === 'a') i++;
        if (toks[i] === 'half') { out[out.length - 1] += 0.5; i++; }
      }
      continue;
    }
    i++;
  }
  return out;
}

export interface Element {
  box: Rect; boxes: Rect[]; words: Set<string>; nums: number[]; percent: boolean; dollar: boolean; texts: string[];
  figure: boolean;     // carries a panel / shape / rect or shows a numeral — a stat, gauge, card, row (else: prose)
  panel: boolean;      // joined with a probe rect / shape
  lines: number;       // text lines
  size: number;        // the largest font size in the element
}

const gapBetween = (a: Rect, b: Rect): number => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1));
const contains = (o: Rect, b: Rect): boolean => o.x0 - 1 <= b.x0 && b.x1 <= o.x1 + 1 && o.y0 - 1 <= b.y0 && b.y1 <= o.y1 + 1;
const union = (bs: Rect[]): Rect => ({ x0: Math.min(...bs.map((b) => b.x0)), y0: Math.min(...bs.map((b) => b.y0)), x1: Math.max(...bs.map((b) => b.x1)), y1: Math.max(...bs.map((b) => b.y1)) });
const area = (r: Rect): number => Math.max(0, r.x1 - r.x0) * Math.max(0, r.y1 - r.y0);
const CONTENT_AREA = 1240 * 560;    // the design-space content box (x 340…1580, y 260…820)

/** the elements of a beat's scene: texts merged by proximity, then the panels / rows / cards that hold them */
export function buildElements(bb: BeatBoxes): Element[] {
  const texts = bb.texts.filter((b) => b.zone === 'scene' && b.text.trim());
  const parent = texts.map((_, i) => i);
  const find = (i: number): number => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  for (let pass = 0; pass < 4; pass++) {
    let merged = false;
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      if (find(i) !== find(j) && gapBetween(texts[i], texts[j]) <= MERGE_PX) { parent[find(i)] = find(j); merged = true; }
    }
    if (!merged) break;
  }
  const groups = new Map<number, { texts: TextBox[]; box: Rect; panel: boolean }>();
  texts.forEach((b, i) => {
    const g = groups.get(find(i));
    if (g) { g.texts.push(b); g.box = union([g.box, b]); } else groups.set(find(i), { texts: [b], box: { ...b }, panel: false });
  });
  // a figure and the caption line directly under it are one stat ("91%" + "of advisors call …", "$600K" +
  // "of annual EBITDA improvement"): the caption sits ~20 px below the figure, beyond the proximity merge
  for (const g of [...groups.values()]) {
    if (!g.texts.every((b) => FIGURE_RE.test(b.text.trim()))) continue;
    for (const [k, o] of [...groups.entries()]) {
      const dy = o.box.y0 - g.box.y1;
      if (o !== g && dy >= -2 && dy <= CAPTION_UNDER_PX && o.box.x0 >= g.box.x0 - 30 && o.box.x0 <= g.box.x0 + 40) {
        g.texts.push(...o.texts); g.box = union([g.box, o.box]); groups.delete(k);
        if (!g.texts.every((b) => FIGURE_RE.test(b.text.trim()))) break;
      }
    }
  }
  // a panel joins the group(s) whose texts it holds — a row / card carrying several lines merges them;
  // a panel that spans more than a third of the content is the scene's background and joins nothing
  for (const p of [...bb.rects, ...bb.shapes]) {
    if (area(p) > CONTENT_AREA * PANEL_MAX_SHARE) continue;
    const inside = [...groups.entries()].filter(([, g]) => g.texts.some((b) => contains(p, b)));
    if (!inside.length) continue;
    const [head, ...rest] = inside;
    for (const [k, g] of rest) { head[1].texts.push(...g.texts); head[1].box = union([head[1].box, g.box]); groups.delete(k); }
    head[1].box = union([head[1].box, p]);
    head[1].panel = true;
  }
  const panels = [...bb.rects, ...bb.shapes];
  return [...groups.values()].map((g) => {
    const label = g.texts.map((b) => b.text).join(' ');
    const words = new Set(tokenize(label).filter((w) => !NUM_RE.test(w)));
    // a figure carries a panel / shape / rect (its own, or one lying inside its box) or shows a numeral; prose is words only
    const figure = g.panel || /[\d%$×]/.test(label) || panels.some((p) => contains(g.box, p));
    return {
      box: g.box, boxes: g.texts.map((b) => ({ x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 })), words, nums: labelNumbers(label), percent: label.includes('%'), dollar: label.includes('$'), texts: g.texts.map((b) => b.text),
      figure, panel: g.panel, lines: g.texts.length, size: Math.max(...g.texts.map((b) => b.size)),
    };
  });
}

export interface Scored { el: Element; score: number; hits: string[]; nums: number }

/** every element against the spoken items (best first) */
export function scoreElements(els: Element[], items: Spoken[]): Scored[] {
  return els.map((el) => {
    let score = 0, nums = 0;
    const hits: string[] = [];
    for (const it of items) {
      let pts = 0;
      if (it.kind === 'num') { if (el.nums.some((n) => sameNumber(n, it.num))) { pts = 3; nums++; hits.push(String(it.num)); } }
      else if (it.kind === 'percent') { if (el.percent) pts = 2; }
      else if (it.kind === 'dollar') { if (el.dollar) pts = 2; }
      else if (el.words.has(it.word)) { pts = 2; hits.push(it.word); }
      else if (it.word.length >= 5 && [...el.words].some((w) => w.length >= 5 && w.slice(0, 5) === it.word.slice(0, 5))) { pts = 1; hits.push('~' + it.word); }
      score += pts * it.wt;
    }
    return { el, score, hits, nums };
  }).sort((a, b) => b.score - a.score);
}

/** the distinct words of an element's label that the narration says exactly (number hits and prefix matches aside) */
const exactWords = (r: Scored): number => new Set(r.hits.filter((h) => /^[a-z]/.test(h))).size;

/** digit tie-break: among the candidates tied within TIE_SCORE of the best (and reaching MIN_SCORE), the one that shows
 *  a narrated number the others do not wins and the rest of them drop out of the ranking; when none shows one, or two
 *  show equally many, the ranking stands */
function digitTieBreak(scored: Scored[], named: number[]): Scored[] {
  const top = scored[0];
  if (!top || !named.length) return scored;
  const shown = (r: Scored): number => named.filter((n) => r.el.nums.some((m) => sameNumber(m, n))).length;
  const tied = scored.filter((r) => r.score >= MIN_SCORE && top.score - r.score <= TIE_SCORE);
  const most = Math.max(...tied.map(shown));
  const leaders = tied.filter((r) => shown(r) === most);
  if (most < 1 || leaders.length !== 1) return scored;
  return [leaders[0], ...scored.filter((r) => r !== leaders[0] && !tied.includes(r))];
}

const inter = (a: Rect, b: Rect): boolean => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0;
/** another element of about the same size elsewhere on the page: the element is one of several like it (a row, a panel, a stat) */
function hasSibling(el: Element, els: Element[]): boolean {
  const w = el.box.x1 - el.box.x0, h = el.box.y1 - el.box.y0;
  return els.some((o) => o !== el && !inter(o.box, el.box) && Math.abs((o.box.y1 - o.box.y0) - h) <= 0.3 * h && Math.abs((o.box.x1 - o.box.x0) - w) <= 0.25 * w);
}

const centred = (el: Element): boolean => Math.abs((el.box.x0 + el.box.x1) / 2 - PAGE_CX) <= CENTRED_PX;

/** a verdict / takeaway line: centred prose of one or two lines in the bottom band or set as a big standfirst, or a
 *  centred closing line below every figure — the sentence the voice-over is restating, not the figure it describes */
function isVerdictLine(el: Element, lastFigureY1: number): boolean {
  if (el.figure || el.lines > 2 || !centred(el)) return false;
  return el.box.y0 > VERDICT_Y || el.size >= BIG_LINE || (el.lines === 1 && el.box.y0 >= lastFigureY1);
}

/** a lone caption / legend line: one text of several words with no panel of its own — it describes the figures beside it */
const isCaptionLine = (el: Element): boolean => !el.panel && el.lines === 1 && el.texts[0].trim().split(/\s+/).length >= CAPTION_WORDS;
const overlapY = (a: Rect, b: Rect): boolean => Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) >= 0.5 * Math.min(a.y1 - a.y0, b.y1 - b.y0);
const gapX = (a: Rect, b: Rect): number => Math.max(0, a.x0 - b.x1, b.x0 - a.x1);

/** a caption line together with the figure elements chained beside it in its row (same row, ≤ ROW_GAP apart) */
function rowBox(el: Element, els: Element[]): Rect {
  const used = new Set<Element>([el]);
  let b = el.box;
  for (let pass = 0; pass < 8; pass++) {
    const next = els.filter((o) => o.figure && !used.has(o) && overlapY(o.box, b) && gapX(o.box, b) <= ROW_GAP);
    if (!next.length) break;
    next.forEach((o) => used.add(o));
    b = union([b, ...next.map((o) => o.box)]);
  }
  return b;
}

/** the element the narration names at T when that is unambiguous and lies outside `current` (design px) */
function pick(beat: TimelineBeat, T: number, bb: BeatBoxes, current: Focus): { focus: Focus; ranked: Scored[] } | null {
  const items = spokenItems(beat, T);
  if (!items.length) return null;
  const cur = { x0: current.x - current.hx, y0: current.y - current.hy, x1: current.x + current.hx, y1: current.y + current.hy };
  const els = buildElements(bb);
  // the kicker / headline band is scene furniture: never a narration target unless the bracket is already there
  const scored = digitTieBreak(scoreElements(els, items).filter((r) => !(r.el.boxes.every((b) => b.y1 <= TITLE_BAND_Y) && current.y > TITLE_BAND_Y)), narratedNumbers(beat, T));
  const best = scored[0];
  if (best && inter(best.el.box, cur)) return null;   // the best-named element is already inside the bracket: the target is right
  // words alone are weaker evidence than a number: they move the bracket only to one of several like elements
  // (a list row, a gauge, a panel), or to a lone panel / row / card carrying TWO_WORDS the narration says exactly —
  // never to a lone kicker, standfirst or takeaway line that echoes the narration, on one word or several (a prose
  // line, digit-bearing or not, still needs like-sized siblings); such lines are left out of the ranking, so they
  // neither win nor crowd out the element the narration does name
  // figure over prose: a prose element (words only) wins only when no figure reaches MIN_SCORE, or when it outscores
  // the best figure by PROSE_MARGIN; a verdict / takeaway line is never a target while the scene has a figure at all
  const figBest = scored.find((r) => r.el.figure);   // scored is best first
  const lastFigureY1 = Math.max(...els.filter((e) => e.figure).map((e) => e.box.y1));
  const proseWins = (r: Scored): boolean => !figBest || figBest.score < MIN_SCORE || r.score >= figBest.score + PROSE_MARGIN;
  const ranked = scored.filter((r) => (r.nums > 0 || hasSibling(r.el, els) || (r.el.panel && exactWords(r) >= TWO_WORDS))
    && (r.el.figure || (proseWins(r) && !(figBest && isVerdictLine(r.el, lastFigureY1)))));
  const top = ranked[0], second = ranked[1];
  if (!top || top.score < MIN_SCORE || top.score - (second ? second.score : 0) < MIN_MARGIN) return null;
  if (inter(top.el.box, cur)) return null;
  const b = isCaptionLine(top.el) ? rowBox(top.el, els) : top.el.box;   // a caption / legend line takes its row with it
  return { focus: { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, hx: (b.x1 - b.x0) / 2, hy: (b.y1 - b.y0) / 2 }, ranked };
}

// ── per-event resolution (cached: a schedule's events are stable objects) ─────────────────────────
const PICKS = new WeakMap<object, Focus>();

/** the target a point event points at: the narrated element when there is one, else the event's own target */
export function resolveTarget(tl: Timeline, beatIdx: number, ev: { t: number; target: Focus | null }): Focus | null {
  const own = ev.target;
  if (!own) return own;
  const hit = PICKS.get(ev);
  if (hit) return hit;
  const beat = tl.beats[beatIdx];
  const T = beat.startMs + ev.t;
  const p = pick(beat, T, beatBoxes(tl, beatIdx), own);
  if (process.env.FILM_NARRATION_DEBUG) {
    const ranked = p ? p.ranked : scoreElements(buildElements(beatBoxes(tl, beatIdx)), spokenItems(beat, T)).slice(0, 3);
    console.error(`[narration ${beat.beat.scene.type} ${T / 1000}s] ${p ? 'MOVE -> ' + ranked[0].el.texts.join(' | ').slice(0, 70) : 'keep'}  | ${ranked.slice(0, 3).map((r) => r.score.toFixed(1) + ':' + r.el.texts[0].slice(0, 26) + (r.hits.length ? ' (' + r.hits.slice(0, 5).join(',') + ')' : '')).join('  /  ')}`);
  }
  const out = p ? p.focus : own;
  PICKS.set(ev, out);
  return out;
}
