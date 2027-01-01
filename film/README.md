# The Fine Print — *Who Owns Your Wealth Advisor?*

**Film № 11 · Anatomy of the RIA Takeover** — the premium canvas film engine built
on the render architecture of *Architecting Resilience* (Film № 5), with a
completely new visual identity, motion grammar, score and character system.

The film renders the full script in `src/script/script-data.ts` (the
`Who_Owns_Your_Wealth_Advisor.md` screenplay, verbatim) into a
1920×1080 · 24 fps master with neural narration (Edge TTS), a generative
documentary score, and word-synced captions.

---

## The look — "The Fine Print"

Where Film № 5 lived in a **midnight-navy world with champagne-gold glow**
(private bank at dusk), this film inverts the entire value structure:

| | Film № 5 — *Architecting Resilience* | Film № 11 — *The Fine Print* |
|---|---|---|
| World | dark navy rooms, warm horizon glow | **warm bone-paper desk, walnut wood, a study window's light shaft** (never black) |
| Palette | champagne gold + porcelain ink | **ink graphite, wax-seal oxblood, verdigris, statute slate, engraved gilt, marker yellow** |
| Type | Fraunces + Inter | **Spectral** (editorial display serif) + **Barlow** (grotesque) + **IBM Plex Mono** (statutes, case ids, dates — the evidence register) |
| VFX | glow motes, bokeh, light rays, halos | **press-based**: ink that draws itself, rubber stamps with ink bleed, marker highlights, redaction bars, wax seals, tally marks, pen trails |
| 3D | the extruded brand "K" | **3D-extruded capital-stack slabs, layered paper, the unrolled clock band** |
| Transitions | K-wipes, gold veils | **page turns, whip-pans with ink smear, stamp slams** |
| Figure | gold-vest stickman (line-built) | **tailored pen-and-ink characters** — filled suits with lapels/shirt/tie, two-tone fabric shading, real hips/knees/ankles with leather shoes, five hand glyphs, viseme mouth, brows/lids/glasses, weight-carrying walk cycle |
| Score | piano/pad/shaker loops | **documentary-thriller register**: felt piano motif over string drone, the film's signature **clock tick**, heartbeat pulse, page-flip/stamp/pen SFX, narration-ducked bed, near-silence on the payoff lines |
| Captions | karaoke pill | **printed-citation band**, sliding 7-word windows, active word in seal red with a fountain-pen underline |
| Chrome | navy pills, gold progress bar | **engraved print hardware**: seal-rule masthead, folio + timecode chip, ledger-rule progress rail with chapter ticks, wax-sealed chapter cards with roman numerals |

The film's signature artifact — **THE OWNERSHIP CLOCK** — renders as a
save-worthy one-pager: an unrolled clock face with four dated triggers,
one question and one red flag each.

## Architecture

```
film/
├── assets/fonts/          OFL fonts (Spectral, Barlow, IBM Plex Mono) — bundled
├── src/
│   ├── core/
│   │   ├── palette.ts     design tokens + paper-panel/chip/rule primitives
│   │   ├── easing.ts      deterministic easings, springs, stamp/settle curves
│   │   ├── camera.ts      desk-level camera: presses, drifts, whip smear, page turn
│   │   ├── vfx.ts         paper world, grain, stamps, highlights, redactions,
│   │   │                  wax seals, tally, ink draw-on, dust, pen trails
│   │   ├── figure3d.ts    the 3D PRESENTER — pre-rendered Cycles sprite clips (RGBA)
│   │   ├── presenter.ts   presenter direction: gesture events, pointing, clip changes
│   │   ├── narration.ts   narration-driven pointing target: what the words around a gesture name
│   │   ├── layout.ts      the layout contract: safe area, presenter lane, focus points
│   │   ├── captions.ts    word-window karaoke captions
│   │   ├── chrome.ts      masthead, folio, progress rail, chapter cards
│   │   ├── registry.ts    scene registry (cycle-free)
│   │   ├── timeline.ts    script + TTS manifest → frame-accurate edit
│   │   ├── tts.ts         Edge TTS synthesis (word timings, voStyle direction,
│   │   │                  429-aware retry + per-sentence cache)
│   │   ├── director.ts    the per-frame composition (paint order documented)
│   │   └── scenes.ts      scene-module loader
│   ├── audio/
│   │   ├── score.ts       generative score (felt piano, drones, the tick, pulse)
│   │   ├── sfx.ts         page flips, stamp thuds, pen, whooshes, dings, seals
│   │   └── mix.ts         master mix: bed + narration ducking + SFX + limiter
│   ├── script/script-data.ts   the ENTIRE film script as chapters → beats → scenes
│   └── scenes/            24 scene types across documents / data / stage modules
└── tools/
    ├── synthesize.mjs     one-time narration synthesis (cached to build/tts/)
    ├── render-clip.mjs    screening cut: frames → ffmpeg → concat + master audio
    ├── render-full.mjs    the entire film
    ├── build-atlas.mjs    the presenter's sprite atlas (Blender / bpy, Cycles CPU)
    ├── qa-layout.mjs      layout QA on rendered frames (text boxes vs lanes/panels)
    ├── qa-motion.mjs      retention QA (static stretches, per-beat change gaps)
    └── frame-dump.mjs     QA stills (works pre-TTS with a synthetic manifest)
blender/
├── character_atlas.py    the signature rigged character → sprite clips
└── film3d/               the rig, the look (materials, light rig), the Blender renderer
kaggle_run.py             the whole render on a free Kaggle session → Hugging Face Hub
```

Every frame is a pure function of `(timeline, tMs)` — scrub-safe and
deterministic, same law as Film № 5.

## The 3D presenter

The host is a rigged Blender figure (`blender/`, armature with hand/foot IK
targets and pole targets, squash on the spine, a face rig) rendered once with
Cycles into transparent sprite clips — `idle · talk · hold · think · brace ·
seated` (loops) and `present · point_m30…p30 · shrug · react` (one-shots).
Every loop begins and ends in the rest pose, so the engine can join any two
clips by playing the previous one back to its first frame — no pops, no
cross-fade ghosts. On every beat the presenter stands in a reserved lane on the
left (no scene text may enter it — `tools/qa-layout.mjs` fails the build if it
does), the content is shifted and scaled into the remaining column, and the
figure gestures roughly every 3.2 s, snapped to spoken word onsets: it points
at the element the narration names at that moment (`core/narration.ts` — else
at the scene's focus; the finger clip is chosen so the tip lies on the
shoulder→target line), presents, thinks, reacts on pay-off lines, and talks or
breathes in between. Each gesture also starts a new camera move.

## Render it

```bash
cd film
npm install

# 1. narration (one-time, ~3 min, cached; needs network for Edge TTS)
node tools/synthesize.mjs

# 1b. the 3D presenter's sprite atlas (one-time; Blender or `pip install bpy`)
npm run atlas

# QA — layout (text boxes vs the presenter lane, panels, captions, each other)
#      and retention (static stretches); both exit non-zero on a violation
npm run qa

# 2a. the screening cut (~8 min: cold open → payoff → Savant → PMI → Clock → close)
node tools/render-clip.mjs --cut screening

# 2b. or the entire film (~27 min source; ~50 min render on a modern laptop)
node tools/render-full.mjs

# QA stills at any timestamp (no TTS needed)
node tools/frame-dump.mjs --at 4000,134000,1390000
```

Output lands in `../../download/` as `*.mp4` (H.264 CRF 17, AAC 192k,
faststart).

On a free Kaggle CPU session (no manual editing, no tokens in code): add a
Kaggle secret `HF_TOKEN`, then `!cd film && python kaggle_run.py --repo YOU/REPO`
— it installs Node + ffmpeg, synthesizes the narration, builds the atlas,
renders the film and uploads the master to the Hugging Face Hub. Chapter list for YouTube is produced by
`node -e "import('./src/core/timeline.ts').then(async m => console.log(m.youtubeChapters(m.buildTimeline(require('./build/tts/manifest.json') && {lines:[]}, 24))))"`
— or simply copy the chapter list from the script's packaging section.

## Voices

| Style | Voice | Direction |
|---|---|---|
| neutral / calm / urgent / reveal | `en-US-AndrewMultilingualNeural` | rate −13 %…+6 %, pitch −4…+2 Hz per beat style |
| quote | `en-US-BrianMultilingualNeural` | the clause reads slightly lighter |

## Facts

Every spoken figure traces to the research dossier — the film script's
evidence register (33 sources: PwC, Echelon, Mercer, DeVoe, Kitces, Preqin,
Mayer Brown, ILPA, SEC, Hamilton Lane–Savant, LPL–Commonwealth,
Vanguard–Altruist, ECA Partners…) renders as on-screen mono citations.
