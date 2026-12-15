# Captions

Burned-in, cue-level pill captions generated from the VO timing already in each
composition. Spec: `docs/superpowers/specs/2026-12-15-burned-in-captions-design.md`.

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
- After generating or retiming audio, re-run this command, then `bun run qa`.
- The generated style declares `@font-face` for the Bengali fallback families
  in the pill font stack. Copy `NotoSansBengali-Variable.ttf` and
  `NotoSerifBengali-Variable.ttf` from `brand/fonts/` into the cut's
  `project/assets/fonts/` before rendering (HyperFrames rejects a named font
  family without a declaration; a Bengali cut additionally needs the files
  actually loaded).
