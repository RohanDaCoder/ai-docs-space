---
episode: "000-blank"
cut: "longform-16x9"
language: en
status: silent
---

# TTS cues — 000-blank / longform-16x9

This reference cut has no narration. `status: silent` tells `bun run ci -- verify-files` to
accept an empty cue sheet.

To narrate a real cut, run `bun run tts -- init <episode-id> <cut>` after the script's `**VO:**`
blocks are written. The command splits the VO into breath groups, writes one text file per cue,
and records the style and expression in `cues.md`.
