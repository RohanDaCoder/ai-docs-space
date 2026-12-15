# Design: burned-in cue-level pill captions

Date: 2026-12-15
Status: approved design (pending spec review)
Episode: `2026-12-12-gta-6-30fps-city` (first implementation target; generator is episode-generic)

## Problem

GTA compositions now carry full VO narration (106 cues wired as timed `<audio>`
clips), but nothing is timed on screen: scenes show static titles/stats while the
voice speaks. Viewers watching muted (the default on Shorts feeds) get no story.

## Decisions made during brainstorming

1. **Burned-in captions** rendered into the video (not sidecar SRT/VTT). Always
   visible, works muted and on Shorts; sidecar tracks are ignored by Shorts feeds.
2. **Cue-level granularity**: one caption block per TTS cue, shown for the cue's
   exact duration. No proportional timing estimates and no word-level alignment
   (Speechify speech_marks were not captured; karaoke captions are out of scope).
3. **Pill-box style** (chosen from visual mockups): dark translucent pill, bold
   white centered text, bottom-anchored inside platform-safe areas.

## Approach: generator script, not hand edits

New `scripts/captions.ts`, exposed as `bun run captions -- <episode-id> <cut>`:

- **Inputs (source of truth, no re-measuring in v1):**
  - `tts/cues.md` via the existing `parseCues` — caption text per cue.
  - The VO `<audio>` clips already in the cut's root `project/index.html` —
    `data-start`, `data-duration`, `src` parsed per element (attribute order
    independent). Timing therefore matches the video timeline exactly, including
    after any future retiming of the audio clips.
- **Matching:** caption text is looked up by audio basename (`src` file name ==
  cue `audio`). A cue or clip without a partner is a hard error listing the
  unmatched names (fail closed; no partial output written).
- **Text hygiene:** expression tags (`<short pause>`, `<sighs>`, …) are stripped
  for display; remaining text is HTML-escaped. Numbers stay as spoken in the cue
  text, matching the audio.
- **Output:** caption clips plus one managed `<style id="captions-style">` block,
  injected between `<!-- captions:start -->` / `<!-- captions:end -->` markers
  adjacent to the VO clips (same parent element). First run creates the markers;
  later runs replace the marked region wholesale — regeneration is idempotent
  and diffs cleanly.
- **DOM shape per cue:**
  ```html
  <div class="clip caption" data-start="12.4" data-duration="8.95" data-track-index="3">
    <span class="caption-pill">Grand Theft Auto VI just had the biggest launch…</span>
  </div>
  ```
  Track 3 sits above scene graphics (track 1) and VO audio (track 2). Captions
  hard-cut in/out at cue boundaries (broadcast style). No GSAP entrance
  animation in v1; the `.clip` element itself is never animated (repo rule).

## Styling

- Pill: `background: rgba(10,10,11,.82)`, white text, `font-weight: 700`,
  `text-align: center`, `border-radius: 22px` (full 999px radius deforms on
  3-line captions; 22px keeps the pill look when wrapped).
- Font stack: `"Inter", "Noto Sans Bengali", "Noto Serif Bengali", sans-serif`
  so future Bengali cuts inherit working glyphs without redesign.
- Long-form (1920×1080): 36px, `max-width: 68%`, horizontally centered,
  `bottom: 72px` (inside the 5% title-safe margin).
- Short (1080×1920): 46px weight 800, `max-width: 84%`, centered, pill bottom
  anchored at the platform-safe line (y = 1248 of 1920, i.e. `bottom: 672px`
  for the container's bottom edge), growing upward. x stays inside 120–888.
- The two placement constants (bottom offset, max-width) live in the generator
  per aspect; the implementer adjusts them — never per-cue hand edits — until
  QA layout reports no held overlaps with existing scene text.

## Interactions

- **1.3× speed pass** (`cut.json` `speed`, Speechify-era): no caption changes
  needed. The post-render FFmpeg pass scales the finished video uniformly, so
  captions stay in sync by construction.
- **Score ducking / VO wiring**: untouched. Captions are additive DOM only.
- **Cue regeneration**: if `tts -- init` or the Speechify generator changes cue
  text/timing, re-running `bun run captions` brings captions back in sync.
  A drift guard is out of scope for v1; `tts -- check` + QA remain the gates.

## Verification

1. `bun check` (generator is strict TypeScript), `bun run playbook lint`.
2. `bun run tts -- check` both cuts; `bun run ci -- verify-files <episode>`.
3. `bun run qa -- <project>` on both cuts: 0 errors. Short-scene text collisions,
   if any, are resolved via the placement constants above. The long-form's one
   pre-existing explained warning (`composition_file_too_large`, 822 lines)
   will grow with 84 caption divs — accepted explicitly; it stays a warning,
   not an error.
4. QA snapshots with `--frames`: eyeball at least 2 caption frames per cut
   (pill fully inside safe areas, no overlap with scene text, ≤3 lines).
5. Local short draft render; ffprobe duration ≈ timeline/1.3 and a frame grab
   confirming captions render in the cooked video (not just in `check`).

## Out of scope

- Word-by-word/karaoke captions (needs Speechify speech_marks or ASR alignment).
- Sidecar SRT/VTT/ASS generation or embedded text tracks.
- Caption entrance animations, per-word reveal, speaker labels.
- Bengali caption layout tuning (stack is ready; metrics unverified until a
  Bengali cut exists).

## Risks

- **Scene-text collision on the short**: scenes place text strokes around
  52–62% height; the pill anchored at the safe line may overlap in some scenes.
  Mitigation is the placement-constant adjustment loop against QA, above.
- **Long cue overflow**: cues are splitter-capped at 26 words; estimated ≤3
  wrapped lines in both layouts. QA snapshot review is the check.
