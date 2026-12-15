# Captions

Burned-in pill captions generated from the VO timing already in each
composition, with a word-level highlight when word timings are available.
Spec: `docs/superpowers/specs/2026-12-15-burned-in-captions-design.md`.

```bash
bun run captions -- <episode-id> <cut>            # (re)generate caption track
bun run captions -- <episode-id> <cut> --dry-run  # count only
```

- Timing/text sources of truth: VO `<audio>` clips in the root `index.html`
  (`data-start`/`data-duration`) and `tts/cues.md` (matched by audio filename).
  Expression tags are stripped for display.
- Output lives between `<!-- captions:start/end -->` markers (style between
  `captions-style:start/end`); regeneration replaces those regions wholesale.
  Never hand-edit inside the markers.
- Layout constants per aspect live in `CAPTION_LAYOUT` in `scripts/captions.ts`
  (bottom offset, max-width, font size). Tune there against `bun run qa`
  overlap findings — never per-cue.
- Hard cuts only (no entrance animation in v1). The 1.3x speed pass in
  `render.ts` needs no caption changes.

## Numerals

Caption display text converts spelled-out numbers to digits ("thirty-two
point five million" reads as "32.5 million", "one day" as "1 day"); million
and billion stay as words after their segment, thousand folds in
("600,000"). Chained-point versions join each integer segment with a dot
and no commas or zero-padding beyond the segment's own digits ("one point
four point three" reads as "1.4.3", "zero point six point zero" as "0.6.0",
"one point one point thirty" as "1.1.30"); a chained run with an
unparseable segment stays fully spelled rather than converting partially.
Single-point decimals keep digit concatenation ("zero point three four"
reads as "0.34"). Years spoken via the thousand scale in 1000-2099 print
without a comma ("two thousand twenty-six" reads as "2026"), as do
split-form years ("twenty twenty-six"); larger magnitudes keep comma
grouping ("six hundred thousand" reads as "600,000"). Ordinals are the
deliberate exception and stay spelled ("November nineteenth",
"May twenty-sixth"). This is display-only: scripts, cue text, and audio
keep the spoken words unchanged. In the karaoke path a merged numeral —
versions included — is a single span timed from its first constituent
word's start to its last word's end, and the plain-text fallback converts
identically.

## Word-level highlight

When a cut has `tts/word-timings.json` (Speechify speech marks captured by the
TTS regen: per-cue `words: [{text, start, end}]` in cue-relative seconds), the
pill text becomes per-word spans (`<span class="w" id="w-<cueid>-<i>">`) inside
a generated script region (`<!-- captions-script:start/end -->`, inserted
immediately after the root `main` timeline script block). The script seeks the
root `main` timeline and, per word, tweens the span to the accent at
`clip data-start + word.start` and reverts it (transparent background, white
text) at the next word start or clip end — seek-safe tweens only, no class
toggles. Accents: landscape `#d2f87a` background / `#11150c` text; portrait
`#ff4d3d` / `#ffffff`. No speed math: word times are timeline seconds and the
1.3x pass is post-render. Cues whose timing entry is missing or has no words
(e.g. skipped by a quota-limited regen) keep the plain-text pill; with no
timings file at all, generation is cue-level exactly as before. Roots without
a `main` timeline script (the short) get one created and registered by the
generated script. Re-run `bun run captions` after any word-timing regen.
- After generating or retiming audio, re-run this command, then `bun run qa`.
- The generated style declares `@font-face` for the Bengali fallback families
  in the pill font stack. Copy `NotoSansBengali-Variable.ttf` and
  `NotoSerifBengali-Variable.ttf` from `brand/fonts/` into the cut's
  `project/assets/fonts/` before rendering (HyperFrames rejects a named font
  family without a declaration; a Bengali cut additionally needs the files
  actually loaded).
