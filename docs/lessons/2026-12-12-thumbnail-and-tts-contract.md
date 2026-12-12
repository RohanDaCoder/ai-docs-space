# Lesson — thumbnail prompts and manual TTS cues

Date: 2026-12-12
Version: 0.2

## Observation

Two production steps were being described loosely, which made them impossible to review:

1. "Make a thumbnail" did not say what the prompt must contain, which aspect ratio to use, or
   where the title space goes. Image models also render lettering badly, so a prompt that asks
   for text produces a cover that has to be thrown away.
2. "Generate the voice" assumed an automated engine. The operator converts TTS manually, with
   expression tags such as `<sighs>` and a named voice style such as `Narration`. Without a cue
   sheet, the script text, the style, the filename, and the saved audio drift apart.

## Change

- Every cut now carries `thumbnail.md` with the ratio, master size, a story-specific prompt, a
  negative prompt, a rationale, and alt text. `bun run thumbnail -- scaffold` writes a valid
  base; `check` enforces the ratio and prompt structure; `prompt` prints the paste-ready text.
- Every cut now carries `tts/cues.md` and `tts/segments/sNNN.txt`. `bun run tts -- init` splits
  the script's `**VO:**` blocks into 26-word breath groups and records one style and one
  expression per cue. `check` validates the tag list, style list, filenames, word counts, and
  segment text.
- `bun run ci -- verify-files <episode>` runs both checks for every cut. A silent cut uses
  `tts/cues.md` with `status: silent`.

## Evidence

The contracts are written down in `docs/thumbnails.md` and `docs/tts.md`. The canonical tag and
style lists live in `scripts/spec.ts`, so documentation and validation cannot drift silently.
The worked Plassey examples in `docs/thumbnails.md` show the expected level of detail: one
subject, the preset palette, explicit title space, and an explicit aspect ratio.

## Rules affected

- `PLAYBOOK.md` section 3, rules 4–8: cue sheet, breath groups, styles, tags, manual conversion.
- `PLAYBOOK.md` section 4, rules 7–8: thumbnail prompt package, no baked lettering.
- `PLAYBOOK.md` section 7, rule 8: release needs a ready thumbnail.

## Open question

The short cover target is 1080×1920, but some platforms crop the bottom further than the 320 px
safe band. Re-check the Shorts safe area after the first real cover is generated.
